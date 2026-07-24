import { scanCustomerFacingSource } from "../quality/checks/static";

async function main() {
  const findings = await scanCustomerFacingSource(process.cwd());

  if (findings.length === 0) {
    process.stdout.write(
      "STATIC QUALITY: PASS — no definite prohibited claims, dead literal destinations, or static PII leaks found.\n",
    );
  } else {
    process.stderr.write(
      [
        `STATIC QUALITY: FAIL — ${findings.length} finding(s).`,
        ...findings.map(
          (finding) =>
            `- ${finding.file}:${finding.line} [${finding.rule}] ${finding.message}`,
        ),
        "",
      ].join("\n"),
    );
    process.exitCode = 1;
  }
}

void main();
