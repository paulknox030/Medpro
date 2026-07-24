import { access } from "node:fs/promises";
import { join } from "node:path";

async function main() {
  const routes = [
    ["P-01", "mailback"],
    ["P-02", "mailback/check"],
    ["P-03", "mailback/result"],
    ["P-04", "mailback/request"],
    ["P-05", "mailback/confirmation"],
  ] as const;

  const missing: string[] = [];
  for (const [pageId, route] of routes) {
    const candidates = [
      join(process.cwd(), "app", route, "page.tsx"),
      join(process.cwd(), "src", "app", route, "page.tsx"),
    ];
    let found = false;
    for (const candidate of candidates) {
      try {
        await access(candidate);
        found = true;
        break;
      } catch {
        // Try the next supported App Router root.
      }
    }
    if (!found) {
      missing.push(`${pageId} /${route}`);
    }
  }

  if (missing.length > 0) {
    process.stdout.write(
      [
        "INTEGRATION QUALITY: BLOCKED UNTIL INTEGRATION",
        ...missing.map((route) => `- Missing route surface: ${route}`),
        "- Run npm run quality:integration only after all five routes are connected.",
        "",
      ].join("\n"),
    );
    process.exitCode = 2;
  } else {
    process.stdout.write(
      "INTEGRATION QUALITY: READY TO RUN — all five route surfaces are present.\n",
    );
  }
}

void main();
