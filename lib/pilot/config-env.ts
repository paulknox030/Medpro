export const SAFETY_ENV_KEYS = [
  "DEMO_MODE",
  "ANALYTICS_ENABLED",
  "INTAKE_ENDPOINT",
  "SUPPORT_URL",
  "CONTACT_URL",
  "CORPORATE_URL",
  "PILOT_READINESS_FILE",
] as const;

type SafetyEnvKey = (typeof SAFETY_ENV_KEYS)[number];
export type SafetyEnvironment = Partial<Record<SafetyEnvKey, string>>;

export function parseSafetyEnvironment(source: string): SafetyEnvironment {
  const parsed: SafetyEnvironment = {};
  for (const rawLine of source.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) {
      continue;
    }
    const match = /^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/.exec(
      line,
    );
    if (!match || !SAFETY_ENV_KEYS.includes(match[1] as SafetyEnvKey)) {
      continue;
    }
    let value = match[2].trim();
    if (
      value.length >= 2 &&
      ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'")))
    ) {
      value = value.slice(1, -1);
    } else {
      value = value.replace(/\s+#.*$/, "").trim();
    }
    parsed[match[1] as SafetyEnvKey] = value;
  }
  return parsed;
}

/**
 * Mirrors Next.js precedence for safety keys only: inherited process values
 * win, then env files are considered from highest to lowest priority.
 */
export function mergeSafetyEnvironment(
  processEnvironment: Readonly<Record<string, string | undefined>>,
  fileLayersHighToLow: readonly SafetyEnvironment[],
): Readonly<Record<string, string | undefined>> {
  const merged: Record<string, string | undefined> = {
    ...processEnvironment,
  };
  for (const layer of fileLayersHighToLow) {
    for (const key of SAFETY_ENV_KEYS) {
      if (merged[key] === undefined && layer[key] !== undefined) {
        merged[key] = layer[key];
      }
    }
  }
  return merged;
}
