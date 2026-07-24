import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";

const sources = {
  landing: await readFile("app/mailback/page.tsx", "utf8"),
  header: await readFile("app/mailback/_components/Header.tsx", "utf8"),
  footer: await readFile("app/mailback/_components/Footer.tsx", "utf8"),
  faq: await readFile("app/mailback/_components/Faq.tsx", "utf8"),
  tokens: await readFile("app/globals.css", "utf8"),
  config: await readFile("app/mailback/_lib/foundation-config.ts", "utf8"),
};

const requiredLandingCopy = [
  "Find the right disposal path for your business",
  "Start with the need—not a product",
  "Describe the need",
  "See the likely path",
  "Keep your context",
  "How it works",
  "Answer the guided questions",
  "Review the result and reasons",
  "Send the context for review",
  "A likely path is not a final determination",
  "Frequently asked questions",
];

for (const text of requiredLandingCopy) {
  assert.ok(sources.landing.includes(text), `Missing landing copy: ${text}`);
}

for (const question of [
  "What is Mailback?",
  "Will this tool recommend a specific container?",
  "Will I see pricing?",
  "Does the result mean my business is approved?",
  "I already use MedPro Mailback. Where do I go?",
]) {
  assert.ok(sources.faq.includes(question), `Missing FAQ: ${question}`);
}

for (const destination of [
  "/mailback#how-it-works",
  "/mailback/check",
  "/mailback/request?mode=direct",
]) {
  assert.ok(
    sources.landing.includes(destination) || sources.header.includes(destination),
    `Missing internal destination: ${destination}`,
  );
}

for (const route of [
  "app/mailback/page.tsx",
  "app/mailback/check/page.tsx",
  "app/mailback/result/page.tsx",
  "app/mailback/request/page.tsx",
  "app/mailback/confirmation/page.tsx",
]) {
  await access(route);
}

for (const token of [
  "--color-brand-primary: var(--medpro-observed-teal-900)",
  "--color-brand-accent: var(--medpro-observed-green-500)",
  "--color-focus-ring: var(--medpro-observed-green-500)",
  "--container-max-width: 1200px",
  "--touch-target-min: 44px",
]) {
  assert.ok(sources.tokens.includes(token), `Missing token contract: ${token}`);
}

for (const safetyDefault of [
  'process.env.DEMO_MODE !== "false"',
  'process.env.ANALYTICS_ENABLED === "true"',
]) {
  assert.ok(
    sources.config.includes(safetyDefault),
    `Missing safe configuration default: ${safetyDefault}`,
  );
}

const customerFacingFoundation = [
  sources.landing,
  sources.header,
  sources.footer,
  sources.faq,
].join("\n");

for (const prohibitedPattern of [
  /\$\d/,
  /\b\d+%\b/,
  /\bSKU\b/i,
  /\bguaranteed\b/i,
  /\bapproved for your business\b/i,
  /\bcompliant with all\b/i,
]) {
  assert.equal(
    prohibitedPattern.test(customerFacingFoundation),
    false,
    `Prohibited foundation claim matched: ${prohibitedPattern}`,
  );
}

console.log("Foundation verification passed.");
