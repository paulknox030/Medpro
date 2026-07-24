import { readFile, readdir } from "node:fs/promises";
import { extname, join, relative } from "node:path";
import ts from "typescript";

export type QualityFinding = {
  readonly check: "claims" | "destinations" | "pii";
  readonly file: string;
  readonly line: number;
  readonly rule: string;
  readonly message: string;
};

type TextRule = {
  readonly id: string;
  readonly pattern: RegExp;
  readonly message: string;
};

const claimRules: readonly TextRule[] = [
  {
    id: "CLAIM-PRICE",
    pattern: /(?:\$\s*\d|\bUSD\s*\d|\b(?:costs?|priced?)\s+(?:only\s+)?\d)/gi,
    message: "Numeric price claim is prohibited.",
  },
  {
    id: "CLAIM-SAVINGS",
    pattern: /(?:save|savings?)\D{0,24}\d+(?:\.\d+)?\s*%/gi,
    message: "Savings percentage claim is prohibited.",
  },
  {
    id: "CLAIM-SKU",
    pattern: /\bSKU\s*(?:#|:|is)?\s*[A-Z0-9][A-Z0-9_-]{2,}\b/gi,
    message: "Customer-facing SKU claim is prohibited.",
  },
  {
    id: "CLAIM-DIMENSION",
    pattern:
      /\b\d+(?:\.\d+)?\s*(?:in|inch|inches|cm)\s*[x×]\s*\d+(?:\.\d+)?\s*(?:in|inch|inches|cm)(?:\s*[x×]\s*\d+(?:\.\d+)?\s*(?:in|inch|inches|cm))?/gi,
    message: "Product dimension claim is prohibited.",
  },
  {
    id: "CLAIM-CAPACITY",
    pattern:
      /\b\d+(?:\.\d+)?[\s-]*(?:gallon|gallons|gal|quart|quarts|liter|liters|litre|litres|pound|pounds|lb|lbs)\b/gi,
    message: "Numeric product capacity claim is prohibited.",
  },
  {
    id: "CLAIM-CARRIER",
    pattern: /\b(?:USPS|UPS|FedEx|DHL|United Parcel Service)\b/g,
    message: "Named carrier claim is prohibited.",
  },
  {
    id: "CLAIM-FULFILLMENT-TIME",
    pattern:
      /\b(?:ship|ships|shipped|deliver|delivers|delivered|arrive|arrives|receive|received|fulfill|fulfilled)\D{0,36}\b(?:within|in)\s+\d+\s+(?:hours?|business days?|days?|weeks?)\b/gi,
    message: "Fulfillment-time promise is prohibited.",
  },
  {
    id: "CLAIM-STATES-SERVED",
    pattern:
      /\b(?:(?:available|serves?|serving|service)\s+(?:in\s+)?(?:all\s+)?(?:the\s+)?(?:50|fifty)\s+states|(?:available\s+)?nationwide)\b/gi,
    message: "States-served claim is prohibited.",
  },
  {
    id: "CLAIM-INSURANCE",
    pattern:
      /\b(?:insured|insurance|coverage)\D{0,24}(?:\$\s*\d|\d+(?:\.\d+)?\s*(?:million|M)\b)/gi,
    message: "Insurance amount claim is prohibited.",
  },
  {
    id: "CLAIM-COMPLIANCE-GUARANTEE",
    pattern:
      /\b(?:100%\s+compliant|guaranteed compliant|compliance guaranteed|guarantees? compliance|ensures? compliance|you are (?:approved|eligible|compliant)|approved for mailback|eligible for mailback)\b/gi,
    message: "Compliance or eligibility guarantee is prohibited.",
  },
];

const sourceExtensions = new Set([".ts", ".tsx", ".js", ".jsx", ".mdx", ".html"]);
const ignoredDirectories = new Set([
  ".git",
  ".next",
  "node_modules",
  "coverage",
  "quality",
]);

function lineForIndex(text: string, index: number): number {
  return text.slice(0, index).split(/\r?\n/).length;
}

async function collectFiles(root: string): Promise<string[]> {
  const files: string[] = [];
  async function visit(path: string): Promise<void> {
    let entries;
    try {
      entries = await readdir(path, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.isDirectory() && ignoredDirectories.has(entry.name)) {
        continue;
      }
      const fullPath = join(path, entry.name);
      if (entry.isDirectory()) {
        await visit(fullPath);
      } else if (sourceExtensions.has(extname(entry.name))) {
        files.push(fullPath);
      }
    }
  }
  await visit(root);
  return files;
}

export function scanClaims(text: string, file = "<text>"): QualityFinding[] {
  const findings: QualityFinding[] = [];
  for (const rule of claimRules) {
    rule.pattern.lastIndex = 0;
    for (const match of text.matchAll(rule.pattern)) {
      findings.push({
        check: "claims",
        file,
        line: lineForIndex(text, match.index ?? 0),
        rule: rule.id,
        message: rule.message,
      });
    }
  }
  return findings;
}

export function scanDestinations(
  text: string,
  file = "<text>",
): QualityFinding[] {
  const findings: QualityFinding[] = [];
  const literalDestinationPattern =
    /(?:href|action)\s*=\s*(?:\{\s*)?["'`]([^"'`]*)["'`](?:\s*\})?/g;

  for (const match of text.matchAll(literalDestinationPattern)) {
    const destination = match[1].trim();
    const unsafe =
      destination === "" ||
      destination === "#" ||
      /^javascript:/i.test(destination) ||
      /(?:todo|tbd|placeholder|example\.(?:com|org|net|test))/i.test(destination);
    if (unsafe) {
      findings.push({
        check: "destinations",
        file,
        line: lineForIndex(text, match.index ?? 0),
        rule: "DEST-DEFINITELY-DEAD",
        message: "Literal customer destination is empty or unverified.",
      });
    }
  }

  return findings;
}

const piiIdentifierPattern =
  /\b(?:first_name|last_name|email|phone|business_name|service_zip|request_note|contact_consent|patient|medical_record|prescription|payment|card_number|formData|payload|customer|contact|intake|submission)\b/i;

function getPropertyName(node: ts.Node): string | undefined {
  if (ts.isIdentifier(node) || ts.isStringLiteral(node)) {
    return node.text;
  }
  return undefined;
}

export function scanPiiLeakage(
  text: string,
  file = "<text>",
): QualityFinding[] {
  const findings: QualityFinding[] = [];
  const source = ts.createSourceFile(
    file,
    text,
    ts.ScriptTarget.Latest,
    true,
    file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );

  function add(node: ts.Node, rule: string, message: string): void {
    const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
    findings.push({
      check: "pii",
      file,
      line: line + 1,
      rule,
      message,
    });
  }

  function visit(node: ts.Node): void {
    if (
      ts.isPropertyAccessExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === "console" &&
      ts.isCallExpression(node.parent)
    ) {
      if (piiIdentifierPattern.test(node.parent.getText(source))) {
        add(
          node.parent,
          "PII-CONSOLE",
          "A console call references a prohibited PII-bearing field.",
        );
      }
    }

    if (
      ts.isIdentifier(node) &&
      node.text === "localStorage" &&
      (!ts.isPropertyAccessExpression(node.parent) ||
        node.parent.expression === node)
    ) {
      add(
        node,
        "PII-LOCAL-STORAGE",
        "localStorage is prohibited for the V1 fit and intake journey.",
      );
    }

    if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
      const callName = node.expression.getText(source);
      const isAnalyticsCall =
        /(?:dispatch|track|analytics|capture)$/i.test(callName);
      const isUrlBuilder = callName === "URLSearchParams";

      if (isAnalyticsCall || isUrlBuilder) {
        const inspect = (child: ts.Node): void => {
          if (ts.isPropertyAssignment(child) || ts.isShorthandPropertyAssignment(child)) {
            const key = getPropertyName(child.name);
            if (key && piiIdentifierPattern.test(key)) {
              add(
                child,
                isAnalyticsCall ? "PII-ANALYTICS" : "PII-URL",
                isAnalyticsCall
                  ? "Analytics payload includes a prohibited field."
                  : "URL parameters include a prohibited field.",
              );
            }
          }
          child.forEachChild(inspect);
        };
        node.arguments?.forEach(inspect);
      }
    }

    if (
      ts.isStringLiteralLike(node) &&
      /[?&](?:email|phone|business_name|service_zip|request_note|consent)=/i.test(
        node.text,
      )
    ) {
      add(
        node,
        "PII-URL-LITERAL",
        "A literal URL contains a prohibited PII query parameter.",
      );
    }

    ts.forEachChild(node, visit);
  }

  visit(source);
  return findings;
}

export async function scanCustomerFacingSource(
  workspaceRoot: string,
): Promise<QualityFinding[]> {
  const roots = [
    join(workspaceRoot, "app"),
    join(workspaceRoot, "components"),
    join(workspaceRoot, "src", "app"),
    join(workspaceRoot, "src", "components"),
  ];
  const files = (
    await Promise.all(roots.map((root) => collectFiles(root)))
  ).flat();
  const findings: QualityFinding[] = [];

  for (const path of files) {
    const text = await readFile(path, "utf8");
    const file = relative(workspaceRoot, path).replaceAll("\\", "/");
    findings.push(
      ...scanClaims(text, file),
      ...scanDestinations(text, file),
      ...scanPiiLeakage(text, file),
    );
  }

  return findings;
}
