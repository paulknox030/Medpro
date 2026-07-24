import { describe, expect, it } from "vitest";
import {
  scanClaims,
  scanDestinations,
  scanPiiLeakage,
} from "../checks/static";

describe("prohibited claim scanner", () => {
  it.each([
    "Only $49.99.",
    "Save 25% on disposal.",
    "SKU: MP-200",
    "Container measures 12 in x 8 in x 6 in.",
    "A 2 gallon container.",
    "A 2-gallon container.",
    "Return it with UPS.",
    "Available nationwide.",
    "Ships within 2 business days.",
    "Available in all 50 states.",
    "We carry $2 million in insurance.",
    "This guarantees compliance.",
    "This is 100% compliant.",
    "You are eligible for Mailback.",
  ])("detects %s", (copy) => {
    expect(scanClaims(copy).length).toBeGreaterThan(0);
  });

  it.each([
    "A specialist will confirm current pricing.",
    "Available options must be confirmed for your situation.",
    "Availability may vary by location and must be confirmed.",
    "A specialist will explain the next steps.",
    "This tool does not determine legal or regulatory compliance.",
    "Urgent or within two business days",
    "Follow the approved instructions provided with the confirmed system.",
  ])("allows controlling safe wording: %s", (copy) => {
    expect(scanClaims(copy)).toEqual([]);
  });
});

describe("dead destination scanner", () => {
  it.each([
    '<a href="#">Help</a>',
    '<a href="">Help</a>',
    '<a href="javascript:void(0)">Help</a>',
    '<a href="https://example.test/TODO">Help</a>',
  ])("detects a definitely dead literal destination", (source) => {
    expect(scanDestinations(source).length).toBeGreaterThan(0);
  });

  it.each([
    '<a href="/mailback/check">Check my options</a>',
    '<a href="/mailback#how-it-works">How it works</a>',
    "<Link href={supportUrl}>Existing customer support</Link>",
  ])("does not guess that a viable or dynamic destination is dead", (source) => {
    expect(scanDestinations(source)).toEqual([]);
  });
});

describe("static PII leakage scanner", () => {
  it("detects console logging of PII-bearing fields", () => {
    expect(
      scanPiiLeakage("console.log({ email, service_zip, request_note });"),
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ rule: "PII-CONSOLE" }),
      ]),
    );
  });

  it("detects analytics object keys and PII URL literals", () => {
    const findings = scanPiiLeakage(`
      analytics.track("event", { business_name: businessName });
      const next = "/mailback?email=person";
    `);
    expect(findings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ rule: "PII-ANALYTICS" }),
        expect.objectContaining({ rule: "PII-URL-LITERAL" }),
      ]),
    );
  });

  it("detects PII keys passed to URLSearchParams", () => {
    expect(
      scanPiiLeakage(
        "const query = new URLSearchParams({ email, service_zip });",
      ),
    ).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ rule: "PII-URL" }),
      ]),
    );
  });

  it("detects localStorage and allows sessionStorage", () => {
    expect(scanPiiLeakage('localStorage.setItem("state", value);')).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ rule: "PII-LOCAL-STORAGE" }),
      ]),
    );
    expect(scanPiiLeakage('sessionStorage.setItem("state", value);')).toEqual([]);
  });

  it("does not report safe enumerated analytics", () => {
    expect(
      scanPiiLeakage(`
        dispatcher.dispatch("mb_fit_answer_selected", {
          question_id: "Q-01",
          option_ids: ["NEW"]
        });
      `),
    ).toEqual([]);
  });
});
