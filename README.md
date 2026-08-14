# MedPro Mailback

MedPro Mailback V1 is a six-route, mobile-first guided fit, intake, and
post-quote experience. It defaults to isolated demo behavior: live intake and
analytics are disabled unless the pilot-readiness gate is explicitly
satisfied.

## Product documentation

See the
[Executive Product and Development Rollup](docs/MEDPRO_MAILBACK_EXECUTIVE_PRODUCT_ROLLUP.md)
for the complete user-facing description of the guided journey, post-quote
experience, request workflow, safeguards, deployment state, and launch
requirements.

## Local development

Install dependencies and start the development server:

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Production build

```bash
npm run build
npm start
```

## Verification

```bash
npm run quality:isolated
npm run quality:integration:status
npm run quality:integration
node scripts/verify-foundation.mjs
```

## Customer-facing foundation

The shared shell, responsive navigation, footer, route-focus behavior, design
tokens, logo fallback, alerts, presentation patterns, and `/mailback` landing
experience live under `app/mailback`.

Demo mode uses the public destinations observed during this build:

- Corporate: `https://www.medprodisposal.com/`
- Mailback contact: `https://mailback.medprodisposal.com/pages/contact-us`
- Existing-customer support: `https://www.medprodisposal.com/customers/`

These demo fallbacks do not close specification decision O-05. Pilot mode
requires approved HTTPS values for `CORPORATE_URL`, `CONTACT_URL`, and
`SUPPORT_URL` and fails closed when they are absent.

`DEMO_MODE` defaults to true, `ANALYTICS_ENABLED` defaults to false,
`SHOW_DEMO_ANNOTATIONS` defaults to false, and the demo path has no live intake
endpoint.
