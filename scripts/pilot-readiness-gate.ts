import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  mergeSafetyEnvironment,
  parseSafetyEnvironment,
  type SafetyEnvironment,
} from "../lib/pilot/config-env";
import {
  evaluateRuntimeMode,
  type PilotReadinessRecord,
} from "../lib/pilot/readiness";

async function main() {
  const environmentArgument = process.argv.indexOf("--environment");
  const nextEnvironment =
    environmentArgument >= 0
      ? process.argv[environmentArgument + 1]
      : "development";
  if (!["development", "production", "test"].includes(nextEnvironment)) {
    throw new Error(
      "Pilot gate environment must be development, production, or test.",
    );
  }

  const envFiles = [
    `.env.${nextEnvironment}.local`,
    ...(nextEnvironment === "test" ? [] : [".env.local"]),
    `.env.${nextEnvironment}`,
    ".env",
  ];
  const layers: SafetyEnvironment[] = [];
  for (const envFile of envFiles) {
    try {
      layers.push(
        parseSafetyEnvironment(
          await readFile(resolve(process.cwd(), envFile), "utf8"),
        ),
      );
    } catch {
      layers.push({});
    }
  }
  const effectiveEnvironment = mergeSafetyEnvironment(process.env, layers);

  const readinessPath = resolve(
    process.cwd(),
    effectiveEnvironment.PILOT_READINESS_FILE ||
      "config/pilot-readiness.json",
  );

  let record: PilotReadinessRecord | undefined;
  try {
    record = JSON.parse(
      await readFile(readinessPath, "utf8"),
    ) as PilotReadinessRecord;
  } catch {
    // Demo mode does not require a live readiness record. Pilot mode fails closed.
  }

  const result = evaluateRuntimeMode(effectiveEnvironment, record);

  if (!result.ready) {
    process.stderr.write(
      [
        `PILOT READINESS GATE: BLOCKED (${result.mode})`,
        ...result.failures.map((failure) => `- ${failure}`),
        "",
      ].join("\n"),
    );
    process.exitCode = 1;
  } else {
    process.stdout.write(
      result.mode === "DEMO"
        ? "PILOT READINESS GATE: PASS — demo mode is isolated; live intake and analytics are disabled.\n"
        : "PILOT READINESS GATE: PASS — all pilot evidence is present and approved.\n",
    );
  }
}

void main();
