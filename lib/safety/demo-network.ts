/**
 * Integration seam for submission adapters.
 *
 * Workstream 3 should call pilot-only network operations through this guard.
 * A DEMO call rejects before the operation is invoked, which gives tests a
 * deterministic zero-network assertion without depending on a specific HTTP
 * client.
 */
export async function runPilotOnly<T>(
  mode: "DEMO" | "PILOT",
  operation: () => Promise<T>,
): Promise<T> {
  if (mode !== "PILOT") {
    throw new DemoNetworkBlockedError();
  }
  return operation();
}

export class DemoNetworkBlockedError extends Error {
  constructor() {
    super("Network submission is blocked in demo mode.");
    this.name = "DemoNetworkBlockedError";
  }
}
