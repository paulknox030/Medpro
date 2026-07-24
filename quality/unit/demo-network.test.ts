import { describe, expect, it, vi } from "vitest";
import {
  DemoNetworkBlockedError,
  runPilotOnly,
} from "../../lib/safety/demo-network";

describe("demo network guard", () => {
  it("rejects before invoking a demo operation", async () => {
    const operation = vi.fn(async () => ({ status: "RECEIVED" }));
    await expect(runPilotOnly("DEMO", operation)).rejects.toBeInstanceOf(
      DemoNetworkBlockedError,
    );
    expect(operation).not.toHaveBeenCalled();
  });

  it("allows an injected pilot operation only in pilot mode", async () => {
    const operation = vi.fn(async () => ({ status: "RECEIVED" }));
    await expect(runPilotOnly("PILOT", operation)).resolves.toEqual({
      status: "RECEIVED",
    });
    expect(operation).toHaveBeenCalledTimes(1);
  });
});
