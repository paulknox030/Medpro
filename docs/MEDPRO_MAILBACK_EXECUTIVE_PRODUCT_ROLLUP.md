# MedPro Mailback

## Executive Product and Development Rollup

**Document status:** Current-state product reference  
**Snapshot date:** July 23, 2026  
**Application:** MedPro Mailback  
**Build version:** `MB-BUILD-001`  
**Fit logic version:** `MB-FIT-001`  
**Copy version:** `MB-COPY-001`

---

## 1. Purpose of this document

This document is the complete, user-facing rollup of the MedPro Mailback
application as it exists today. It explains:

- What the product is intended to do.
- Who it serves.
- Every customer route and major screen.
- The guided assessment and its possible outcomes.
- The post-quote sales experience.
- The specialist-request and confirmation workflows.
- Accessibility, privacy, safety, and recovery behavior.
- What is working in demo mode.
- What is required before live customer intake can be activated.
- What has intentionally not been built.

The intended readers are executives, sales leaders, marketing, operations,
compliance, product owners, developers, QA, and anyone who needs a shared
understanding of the current product.

---

## 2. Executive summary

MedPro Mailback is a mobile-first web experience that helps two different types
of prospects:

1. **Visitors who are unsure which disposal path fits their business.**  
   These users complete an eight-question guided check and receive one of three
   likely next steps: Mailback may be worth exploring, another service path may
   fit better, or a specialist should review the situation.

2. **Prospects who have already spoken with a MedPro specialist and received a
   quote.**  
   These users can go directly to a focused post-quote sales page, learn how
   Mailback works, review common objections, and signal that they are ready to
   move forward without repeating the guided assessment.

Both journeys converge on a shared specialist-request form. The form preserves
the appropriate context so a MedPro specialist can continue the conversation
without making the prospect start over.

The application is currently:

- Complete as a polished, responsive demonstration experience.
- Built with a fail-closed path for a future approved live pilot.
- Deployment-ready on Vercel in demo mode.
- Protected by automated unit, integration, accessibility, responsive, privacy,
  and prohibited-claim checks.
- Not yet authorized to send real customer submissions because the operational
  pilot-readiness record remains intentionally open.

### Executive value

The product creates a structured front door for Mailback demand while avoiding
three common problems:

- Sending every prospect into a generic contact form with no context.
- Forcing already-qualified buyers to repeat discovery questions.
- Presenting automated output as a final compliance, eligibility, pricing, or
  product determination.

---

## 3. Product goals

### Primary goals

- Help uncertain prospects understand the likely service path.
- Route uncertainty and higher-risk situations to a human specialist.
- Preserve prospect context through the handoff.
- Give already-quoted prospects a confident, sales-oriented next step.
- Reduce friction between recommendation, quote, and follow-up.
- Keep the experience safe, privacy-conscious, and easy to use on mobile.

### Supporting goals

- Provide a shared visual and interaction foundation for future Mailback work.
- Create versioned, deterministic fit logic that can be tested and audited.
- Establish a strict intake payload for future operational integration.
- Prepare a privacy-safe analytics contract without enabling unapproved
  tracking.
- Prevent a live pilot from being activated without complete operational and
  compliance evidence.

### What the application does not claim

The application does not:

- Make a legal or regulatory determination.
- Approve a customer, product, material, or service.
- Guarantee compliance.
- Guarantee product capacity or container fit.
- Display or calculate pricing.
- Replace a MedPro specialist.

---

## 4. Audience and journey model

| Audience | Starting point | Primary need | Intended outcome |
|---|---|---|---|
| New or uncertain prospect | `/mailback` | Understand the likely disposal-service path | Complete the guided check and send context to a specialist |
| Existing MedPro Mailback customer | Guided check question one or support links | Tracking, documents, replacement, reorder, or account help | Go directly to existing-customer support |
| Prospect who wants human help immediately | Homepage or any guided screen | Skip the assessment and speak with someone | Open the direct specialist-request form |
| Already-quoted prospect | Homepage post-quote prompt, representative link, or `/mailback/quote` | Validate the recommendation and decide whether to proceed | Enter the request workflow with quoted-and-ready context preserved |
| MedPro specialist or operator | Submitted intake context | Continue the customer conversation | Review the request outside the product and confirm the final path |

### Journey overview

```text
Uncertain visitor
    |
    v
Mailback homepage
    |
    v
Eight-question guided check
    |
    +--> Existing customer ----------> Existing customer support
    |
    +--> Likely Mailback ------------> Specialist request
    |
    +--> Likely another path --------> Specialist request
    |
    +--> Needs human review ---------> Specialist request
                                          |
                                          v
                                      Confirmation

Already-quoted prospect
    |
    v
Post-quote sales page
    |
    v
Quoted-ready specialist request
    |
    v
Confirmation
```

---

## 5. Application map

The customer experience consists of six primary Mailback routes plus a
server-side intake endpoint.

| Route | User-facing purpose | Access model |
|---|---|---|
| `/` | Redirects to the Mailback homepage | Public |
| `/mailback` | Main Mailback orientation and guided-journey entry point | Public |
| `/mailback/check` | Eight-question guided service-path check | Public |
| `/mailback/result` | Displays the likely next step and supporting reasons | Requires a valid completed guided check |
| `/mailback/request` | Shared specialist-request form | Requires guided context or explicit direct-entry mode |
| `/mailback/confirmation` | Demo or pilot submission confirmation | Requires a valid confirmation state |
| `/mailback/quote` | Post-quote sales and objection-handling page | Public |
| `/api/mailback/intake` | Validated server-side pilot submission relay | Pilot mode only |

All Mailback pages reuse the same:

- MedPro logo treatment.
- Header and responsive mobile menu.
- Footer and external support destinations.
- Typography, color system, spacing, focus states, and controls.
- Skip link and route-focus behavior.
- Error and status presentation patterns.

---

## 6. Main Mailback homepage

**Route:** `/mailback`

### User-facing role

The homepage is the starting point for visitors who need help identifying the
right disposal-service direction. It intentionally begins with the business
need rather than a specific Mailback product.

### Primary message

The page invites the visitor to answer a few questions about:

- The general material category.
- Service frequency and volume.
- Preferred service style.
- Urgency.
- Location.

The visitor is told that uncertain situations will be routed to a specialist.

### Primary actions

| Action | Destination | Purpose |
|---|---|---|
| **Check my options** | `/mailback/check` | Starts the guided assessment |
| **Talk to a specialist** | `/mailback/request?mode=direct` | Bypasses the assessment and opens a direct request |
| **Already received a quote? Learn more about your recommended Mailback system** | `/mailback/quote` | Sends already-quoted prospects to the post-quote experience |

The post-quote prompt is deliberately secondary so it does not compete with the
main guided journey.

### Supporting content

The homepage explains three expectations:

1. Describe the need.
2. See the likely path.
3. Keep the selected context when requesting specialist help.

It also explains that:

- Mailback is one possible service model.
- Final availability, handling requirements, pricing, product details, and
  service fit must be confirmed by MedPro.
- The tool does not determine compliance or eligibility.

### Homepage FAQ

The expandable FAQ answers:

- What Mailback is.
- Whether the tool recommends a specific container.
- Whether pricing is shown.
- Whether a result means the business is approved.
- Where existing Mailback customers should go.

---

## 7. Guided service-path check

**Route:** `/mailback/check`

### User-facing role

The guided check organizes a prospect's situation into a safe, explainable
handoff. It does not recommend an exact container or make a final determination.

### Interaction model

- Eight steps.
- One required question per step.
- Visible step count and progress bar.
- Back and Continue controls.
- Inline validation when an answer is missing.
- A persistent option to request human help.
- A confirmed “Start over” action.
- Same-tab answer recovery.

### The eight questions

| Step | Question | What it establishes |
|---|---|---|
| 1 | Are you already a MedPro Mailback customer? | Routes existing customers to support and separates new needs |
| 2 | What do you need help disposing of? | Captures the general waste category |
| 3 | Does the material include anything that may need special handling? | Routes higher-risk or uncertain materials to human review |
| 4 | How many locations need service? | Distinguishes one-site from multi-site needs |
| 5 | What best describes the need? | Captures occasional, regular, high-throughput, or uncertain patterns |
| 6 | Which service style are you looking for? | Captures return-shipping, pickup, comparison, or uncertainty preference |
| 7 | How soon do you need help? | Captures general urgency without promising service timing |
| 8 | Where is the service location? | Captures the state, outside-US status, or location uncertainty |

### Existing-customer bypass

If the visitor says they are already a Mailback customer, the product does not
continue through prospect qualification. It presents:

- **Open Existing customer support**
- **I'm asking about a new need**

Existing-customer support is intended for:

- Tracking.
- Documents.
- Replacement.
- Reorder.
- Account questions.

Choosing “I'm asking about a new need” clears the existing-customer branch and
continues the guided check without stale state.

### Special-handling behavior

The special-handling question includes:

- Controlled substances or DEA-regulated medication.
- Chemotherapy, pathological, chemical, hazardous, or other special material.
- Mixed materials.
- None of these.
- “I'm not sure.”

“None of these” and “I'm not sure” cannot be combined with other selections.
Special-handling selections take priority and route to specialist review.

### Resume and start-over behavior

Answers are saved in the current browser tab. If a visitor refreshes or returns
within that tab, the application can offer:

- **Continue**
- **Start over**

Starting over requires confirmation. Cancelling preserves the answers.
Confirming clears guided answers, request-form state, result state, submission
identity, and confirmation reference.

### Invalid-state recovery

If stored data is missing, corrupt, stale, or inconsistent:

- The application does not fabricate a result.
- Invalid saved state is removed.
- The visitor receives a clear recovery message.
- The flow returns to the appropriate safe starting point.

---

## 8. Fit logic and result outcomes

**Route:** `/mailback/result`

### User-facing role

The result page explains the likely next step and why the visitor received it.
It also shows the complete answer summary and allows editing or starting over.

### Outcome one: Mailback may be worth exploring

This outcome is used for the approved Mailback-oriented pattern supported by the
current fit logic.

Typical characteristics include:

- A new need.
- A known supported general category.
- No selected special-handling condition.
- One location.
- A lower, occasional, or otherwise supported pattern.
- A return-shipping preference.
- No urgent escalation.
- A supported location that does not require human review.

Primary action:

- **Send this to a Mailback specialist**

Internal handoff:

- `MAILBACK_REVIEW`

### Outcome two: Another service path may fit better

This outcome is used when the visitor selects scheduled or on-site pickup and
no higher-priority review condition applies.

Primary action:

- **Request a service review**

Internal handoff:

- `SERVICE_PATH_REVIEW`

The copy does not position pickup as inferior. It presents pickup and Mailback
as different service models for different needs.

### Outcome three: A specialist should review this

Human review takes priority when the situation includes uncertainty or
conditions that should not be automatically routed.

Review triggers include:

- The customer is unsure about their existing-customer status.
- Unknown waste category.
- Material that may require special handling.
- More than one location.
- Unknown service frequency.
- Large or high-throughput need.
- A request to compare Mailback and pickup.
- Urgent need.
- Location uncertainty or an outside-US location.
- Any answer combination that does not match an approved rule.

Primary action:

- **Send my answers for review**

Internal handoff:

- `HUMAN_REVIEW`

### Result transparency

Every result includes:

- A clear headline.
- Plain-language reasons derived from the visitor's answers.
- A visible limitation statement.
- A complete answer summary.
- **Edit my answers**
- **Start over**
- A direct human-help path.

Editing an answer invalidates the previous result and recomputes it. The
application does not leave a stale result visible after an answer changes.

---

## 9. Post-quote sales experience

**Route:** `/mailback/quote`

### User-facing role

The post-quote page is for prospects who:

- Already spoke with a MedPro specialist.
- Already received a system recommendation or quote.
- Are deciding whether to proceed.
- May still have questions about service structure, shipping, documentation,
  contracts, convenience, or the return process.

This page does not repeat the eight-question assessment.

### Core positioning

The page leads with:

> The simpler way to handle medical waste—without another pickup contract

It reinforces that:

- The specialist already completed the difficult recommendation step.
- Moving forward is straightforward.
- Mailback can avoid unnecessary recurring pickup complexity.
- The quote remains the authoritative source for the exact configuration.

### Primary actions

| Action | Destination | Preserved context |
|---|---|---|
| **Move forward with my quote** | `/mailback/request?mode=direct&source=POST_QUOTE_READY` | Already quoted, ready to proceed, originated from the post-quote page |
| **See how Mailback works** | In-page process section | Scrolls to the four-step explanation |
| **Yes, I'm ready to move forward** | Same quoted-ready request path | Same post-quote context |
| **I still have a question** | Existing MedPro contact destination | Opens the specialist-contact path |

### Immediate value strip

The page highlights:

- Prepaid return shipping.
- Purchase only when needed.
- No contracts or monthly fees.
- Certificate of destruction.

### Why businesses choose Mailback

The benefits section explains:

- No scheduled pickup contract.
- No monthly, pickup, or fuel fees.
- A convenient return process.
- Compliance tracking and notifications.
- Certificate of destruction.
- Multiple system sizes.
- A practical option for businesses that do not need recurring pickup.

No unverified savings percentage, guarantee, testimonial, logo, or invented
statistic is used.

### Four-step Mailback process

1. **Receive your system**  
   MedPro ships the appropriate system and return materials.

2. **Use or fill the system**  
   The customer follows the instructions for the quoted system and eligible
   waste.

3. **Prepare the prepaid return**  
   The customer closes and prepares the package using the included return
   materials.

4. **Track completion**  
   MedPro provides tracking, notifications, and a certificate of destruction.

The page does not promise an exact delivery, return, or destruction timeline.

### What can be included

The page explains that a Mailback system can include:

- The applicable container or return system.
- Outbound shipping.
- Prepaid return shipping.
- Return instructions and applicable manifest materials.
- Compliance tracking and notifications.
- Certificate of destruction.

Exact contents are explicitly tied back to the specialist's quote.

### Mailback versus recurring pickup

| Comparison | Mailback | Recurring pickup |
|---|---|---|
| Purchase model | Purchase as needed | Recurring service schedule |
| Service structure | No monthly contract | Ongoing service agreement |
| Return model | Prepaid return shipping | Scheduled truck pickup |
| Container model | Multiple system sizes | Recurring container service |
| Often a fit for | Lower or predictable volume | Higher-volume recurring needs |

The page treats both as valid MedPro service models.

### Product confidence and safety boundaries

The page explains that:

- One-quart and two-gallon Sharps Disposal Systems are designed for sharps and
  syringe waste.
- Five-, eighteen-, and twenty-eight-gallon return systems can accommodate
  closed sharps containers.
- Eligible medical waste can be supported by quoted configurations.
- Smaller through larger-volume requirements are available.

The page also preserves the following safety boundaries:

- Loose sharps cannot go directly into the five-, eighteen-, or
  twenty-eight-gallon return systems.
- The twenty-eight-gallon system is not available in Florida.
- Capacity is an estimate based on container dimensions and is not guaranteed.
- Weight limits apply.
- Overweight fees may apply.
- Exact eligibility and configuration remain subject to the specialist's quote.

### Post-quote FAQ

The FAQ answers:

- What the quoted price can include.
- Whether contracts or monthly fees apply.
- How the system is returned.
- What documentation is provided.
- Whether loose sharps can go into every Mailback system.
- What to do with questions about the quoted system.
- What happens after the prospect says they are ready.

---

## 10. Shared specialist-request workflow

**Route:** `/mailback/request`

### Entry modes

The same form supports three customer situations:

| Entry mode | Context shown to the user | Context carried internally |
|---|---|---|
| Guided result | Guided-check summary and answer context | Result, rule, reason codes, answers, and appropriate handoff |
| Direct help | No fabricated assessment answers | Direct human-review request |
| Post-quote ready | Quote follow-up summary and no repeated assessment | `POST_QUOTE_READY` source with direct human-review handoff |

### Post-quote request treatment

Quoted prospects see:

- **Move forward with your Mailback quote**
- A statement that the recommendation is already complete.
- A **Quote follow-up** summary.
- Confirmation that the guided assessment does not need to be repeated.
- **Confirm I'm ready to move forward**
- **Back to my quote**

Post-quote form state uses a separate context signature so it is not confused
with a generic direct-request draft.

### Form fields

| Field | Requirement |
|---|---|
| First name | Required, maximum 50 characters |
| Last name | Required, maximum 50 characters |
| Work email | Required, valid email, maximum 254 characters |
| Phone | Optional unless phone is the preferred contact method |
| Preferred contact method | Required: email or phone |
| Business name | Required, maximum 120 characters |
| Business type | Required |
| Service state | Required |
| ZIP code | Required, five digits |
| Additional context | Optional, maximum 500 characters |
| Contact consent | Required |

### Business-type options

- Dental practice.
- Tattoo or piercing business.
- Medical clinic.
- Medical spa.
- Pharmacy or medication-related business.
- Other.
- “I'm not sure.”

### Privacy guidance

The form tells the visitor not to enter:

- Patient names.
- Medical record numbers.
- Prescription information.
- Payment information.
- Other sensitive personal information.

### Validation behavior

- Validation occurs before submission.
- Field-level errors are associated with the relevant controls.
- A submission-level error summary links back to invalid fields.
- Invalid submission preserves the visitor's input.
- Phone becomes required only when phone is selected as the preferred contact
  method.
- The consent checkbox is required before submission.

### Offline and failure behavior

If the browser is offline:

- The page states that submission is unavailable.
- The visitor's entered information remains in the current tab.
- The visitor can retry when back online.

If submission fails:

- The form is preserved.
- The same submission identity is preserved for a safe retry.
- A retry option is shown.
- After repeated failure, the configured MedPro contact path can be shown.

### Duplicate behavior

If the receiving system reports a duplicate:

- The application states that the request was already received.
- It does not claim that a second request was created.
- The existing reference is preserved.
- The customer can continue to the confirmation.

---

## 11. Demo and pilot submission behavior

### Demo mode

Demo mode is the current default.

In demo mode:

- The form requires synthetic contact information.
- Email must use a `.test` domain.
- A supplied phone number must use a `555` demo exchange.
- No request is sent to an intake endpoint.
- No real customer data is stored by the application.
- A deterministic demo reference is generated locally.
- Confirmation explicitly states that nothing was submitted.

Demo mode is designed to make the complete user journey testable without
creating accidental operational side effects.

### Pilot mode

Pilot mode is implemented but blocked until approved evidence and configuration
are present.

In an authorized pilot:

- The browser sends the validated request to `/api/mailback/intake`.
- The server validates the exact payload structure.
- The server requires `PILOT` submission mode.
- The idempotency header must match the submission identity.
- The server forwards the request only to the approved intake endpoint.
- The server accepts only a valid `RECEIVED` or `DUPLICATE` response.
- Unexpected endpoint behavior becomes a safe submission failure.

### Fail-closed activation

Setting `DEMO_MODE=false` is not enough to enable live intake.

The pilot-readiness gate also requires approved evidence for:

- Intake endpoint and endpoint testing.
- Notification destination and testing.
- Primary and backup ownership.
- Escalation path.
- Verified support, contact, and corporate destinations.
- Consent, privacy, retention, deletion, and incident-response policies.
- PII-free measurement controls.
- Pilot cohort, cap, duration, and stop owner.
- Five defined pilot stop conditions.
- All operational decisions O-01 through O-09.

Missing, malformed, or inconsistent evidence blocks the build or runtime from
entering pilot mode.

---

## 12. Confirmation experience

**Route:** `/mailback/confirmation`

### Demo confirmation

The demo confirmation displays:

- **Demo complete—nothing was submitted**
- A clear explanation that no real customer data was sent or stored.
- A generated demo reference.
- **Run another scenario**
- **Return to Mailback**

### Pilot confirmation

An approved live submission displays:

- **Your request has been sent for review**
- A request reference.
- A statement that a specialist will use the supplied information and preferred
  contact method.
- A reminder that confirmation is not a product, service, shipping, or
  compliance approval.
- **Return to Mailback**
- Existing-customer support when configured.

### Data clearing

After a successful or duplicate response:

- Guided answers are cleared.
- Contact-form data is cleared.
- Temporary notices are cleared.
- The validated confirmation reference is retained for the confirmation page.

Data is not cleared when a submission fails, allowing the customer to retry
without re-entering the form.

---

## 13. Navigation and external destinations

### Header

The shared header provides:

- MedPro logo linking to `/mailback`.
- How it works.
- Check my options.
- Existing customer support.
- A keyboard-accessible mobile menu below the desktop breakpoint.

### Footer

The shared footer provides:

- MedPro Disposal corporate site.
- Contact MedPro.
- Existing customer support.
- A visible guidance limitation statement.

### Demo destination defaults

The demo currently uses:

- Corporate: `https://www.medprodisposal.com/`
- Mailback contact: `https://mailback.medprodisposal.com/pages/contact-us`
- Existing-customer support: `https://www.medprodisposal.com/customers/`

Pilot mode requires approved HTTPS destination values and does not silently fall
back to unapproved production destinations.

---

## 14. Design system and responsive behavior

### Brand foundation

The application uses the observed MedPro visual language:

- Deep teal as the primary brand color.
- Green as the conversion and status accent.
- White and soft gray surface layers.
- Poppins-compatible system font stack.
- Consistent heading, body, eyebrow, button, form, card, alert, and dialog
  styles.

### Responsive behavior

The product is designed mobile-first and has verified layouts at:

- 320px.
- 479px.
- 480px.
- 767px.
- 768px.
- 979px.
- 980px.
- 1440px.

Responsive behavior includes:

- Mobile navigation drawer.
- Stacked CTAs on narrow screens.
- Reflowing card grids.
- Mobile-friendly process steps.
- Comparison cards replacing the desktop comparison table.
- Single-column forms and answer summaries.
- No horizontal page overflow at 320 CSS pixels.

### Post-quote visual treatment

The quote page includes custom interface-based visuals rather than unrelated
stock imagery:

- Specialist-recommended quote card.
- Mailback return package representation.
- Documentation sheet and completion symbol.
- Benefit icon system.
- Four-step timeline.
- System-size silhouettes.
- Responsive comparison presentation.

---

## 15. Accessibility

Accessibility is treated as a product requirement, not a visual add-on.

### Built features

- Skip-to-content link.
- Semantic header, main, footer, navigation, sections, headings, forms, and
  fieldsets.
- One page-level heading per route.
- Programmatic labels and descriptions for controls.
- Visible keyboard focus.
- Minimum 44-by-44 CSS-pixel interactive targets.
- Keyboard-operable mobile menu, accordions, dialogs, questions, forms, and
  recovery actions.
- Route and result focus management.
- Live-region announcements for step changes, errors, result states, and
  confirmations.
- Reduced-motion behavior.
- Forced-colors support.
- Logo text fallback if the image fails.
- Valid color contrast verified by automated WCAG scanning.

### Accessibility verification

Automated coverage includes:

- WCAG 2 A and AA scans.
- Heading and landmark checks.
- Field labels and group semantics.
- Keyboard focus behavior.
- Touch-target measurement.
- Responsive reflow.
- Reduced-motion behavior.
- Mobile-menu focus restoration.

The repository also includes a manual verification protocol for:

- Keyboard-only route completion.
- Screen-reader announcements.
- Browser zoom at 200% and 400%.
- OS forced-colors behavior.
- Visual focus and brand review.

---

## 16. Privacy, security, and data handling

### Browser storage

The application uses `sessionStorage`, not `localStorage`.

This means:

- Guided answers and form data are scoped to the current browser tab.
- Closing the tab ends the normal persistence window.
- The product can recover from a refresh without creating long-lived browser
  storage.

### Stored state

The tab may temporarily hold:

- Guided-check progress and answers.
- Result context.
- Specialist-request form values.
- Submission identity and failure count.
- Confirmation reference.
- One-time route notices.

Every stored object has a version and is validated before reuse.

### Submission protection

- Exact top-level and nested payload keys are required.
- Result data is recomputed and checked against the submitted answers.
- Direct requests cannot fabricate guided-check answers.
- Customer fields are normalized and validated.
- Server-side idempotency prevents accidental duplicate processing.
- Demo mode performs no intake network request.
- Live intake is unavailable unless the pilot configuration passes.

### Analytics privacy contract

The codebase contains a strict analytics allowlist that rejects:

- Names.
- Email addresses.
- Phone numbers.
- Business names.
- ZIP codes.
- Free-text request notes.
- Consent text.
- Patient or medical-record information.
- Raw URLs.
- Payment or card information.
- Unapproved fields or event names.

Analytics is disabled by default. The event contract and funnel model are built,
but an approved production transport and complete customer-surface trigger
integration are not enabled.

### Secret handling

- `.env` files are ignored by Git.
- Secrets are not intended to appear in browser code.
- The Mailback application does not use OpenAI.
- No chatbot or AI feature is part of the current product.

---

## 17. Analytics and funnel readiness

The measurement design defines the following funnel:

1. Qualified landing view.
2. Guided check started.
3. Guided check completed.
4. Result viewed by category.
5. Intake started.
6. Valid submission attempted.
7. Submission succeeded.
8. Specialist disposition outside the product.

The analytics contract currently defines allowlisted events for:

- Landing and CTA activity.
- Guided-question views and answer changes.
- Back, resume, start-over, and abandonment behavior.
- Result views and answer editing.
- Existing-customer support.
- Intake start, validation, attempt, failure, duplicate, and success.
- Demo completion.
- Confirmation viewing.
- FAQ expansion.

### Current analytics state

- Contract: built.
- Privacy validation: built and tested.
- Funnel definition: built.
- Production transport: not approved or enabled.
- Analytics default: disabled.
- Specialist disposition: intentionally outside the product.

---

## 18. Error handling and resilience

The product includes defined handling for:

- Missing guided answers.
- Invalid or corrupt browser state.
- Direct access to protected result and confirmation routes.
- Missing required form fields.
- Invalid email, phone, ZIP code, or consent.
- Offline status.
- Network failure.
- Duplicate submission.
- Disabled submission due to incomplete configuration.
- Route-level rendering errors.
- Logo-loading failure.

The global Mailback error state provides:

- **Try again**
- **Return to Mailback**

Customer input is preserved through recoverable request failures.

---

## 19. Technical architecture

### Platform

- Next.js 16 App Router.
- React 19.
- TypeScript.
- CSS Modules and shared global design tokens.
- Server route for controlled pilot intake.
- Session-scoped browser state.
- Vercel-compatible production build.

### Architecture principles

- Public content is server-rendered or statically generated where appropriate.
- Interactive journeys use focused client components.
- Secret-bearing intake behavior stays server-side.
- Fit decisions are deterministic and versioned.
- Payloads are exact and validated.
- Demo and pilot behavior use separate adapters.
- Live behavior fails closed.
- UI state and operational state are kept separate.

### Important code areas

| Area | Responsibility |
|---|---|
| `app/mailback` | All customer-facing routes and shared Mailback components |
| `app/mailback/_lib/fit-engine.ts` | Eight questions and deterministic fit logic |
| `app/mailback/_lib/storage.ts` | Session state, recovery, and clearing |
| `app/mailback/_lib/payload.ts` | Exact operational payload construction and validation |
| `app/api/mailback/intake/route.ts` | Server-side approved-pilot intake relay |
| `lib/analytics` | Privacy-safe analytics contract and funnel |
| `lib/pilot` | Pilot-readiness evaluation |
| `lib/safety` | Demo-versus-pilot network boundary |
| `config/pilot-readiness.json` | Intentionally open operational evidence record |
| `quality` | Unit, integration, accessibility, responsive, and traceability coverage |

---

## 20. Quality and verification

### Current automated results

- Production build: passed.
- Fresh dependency install and build without `.env`: passed.
- TypeScript: passed.
- Unit tests: 132 passed.
- Traceability tests: 4 passed.
- Full end-to-end browser tests: 53 passed.
- Post-quote focused tests: 6 passed.
- Static claim, dead-destination, and PII checks: passed.
- WCAG automated scanning: passed.
- Responsive checks: passed.

### What is tested

The automated suite covers:

- All guided outcomes.
- Special-handling priority.
- Existing-customer bypass.
- Invalid-state recovery.
- Edit and recompute behavior.
- Resume and start over.
- Form validation.
- Demo data restrictions.
- Exact pilot payload behavior through synthetic fixtures.
- Failure, retry, idempotency, and duplicate handling.
- Direct requests without fabricated answers.
- Post-quote CTA destinations and assessment bypass.
- Desktop and mobile reflow.
- Keyboard focus and target sizing.
- Accessibility semantics and announcements.
- Prohibited claims and unsafe destinations.
- Fail-closed pilot configuration.

---

## 21. Deployment status

### Ready now

The application is ready to deploy to Vercel in demo mode.

Expected Vercel settings:

- Framework: Next.js.
- Root directory: repository root.
- Install command: Vercel default or `npm install`.
- Build command: `npm run build`.
- Output directory: Next.js default.

### Demo deployment behavior

With no Mailback pilot environment variables:

- The build passes.
- All routes render.
- The guided and post-quote journeys work.
- The request form uses synthetic demo data only.
- No live intake request is sent.
- Analytics remains disabled.

### Not ready for live intake

A public demo deployment is not the same as an authorized live pilot.

Live intake remains blocked until:

- O-01 through O-09 are approved.
- Operational ownership and escalation are defined.
- Policies and evidence are complete.
- The intake and notification paths are tested.
- Production URLs are approved.
- The pilot cohort and stop conditions are approved.
- Matching Vercel environment variables are configured.

The build gate is designed to reject an incomplete live configuration.

---

## 22. What has intentionally not been built

The following items are outside the current product:

- Checkout.
- Payment collection.
- Shopify integration.
- Automated pricing.
- A betting, prediction, or recommendation model.
- AI or chatbot functionality.
- OpenAI integration.
- Exact product-selection automation.
- Automated compliance approval.
- Automatic legal or regulatory determination.
- Customer login or account management.
- Existing-customer document retrieval.
- Real-time shipment tracking inside this application.
- Live production analytics transport.
- Unapproved live intake.
- CRM synchronization.
- Email or SMS automation.
- Specialist disposition inside the product.

These omissions are deliberate scope and safety boundaries, not unfinished UI
placeholders.

---

## 23. Current limitations and executive decisions still needed

### Operational decisions

- Approve the real intake destination.
- Name the primary and backup intake owners.
- Define the escalation path.
- Approve notification behavior.
- Approve support, contact, and corporate URLs for production.
- Approve consent and privacy language.
- Approve retention and deletion rules.
- Approve incident response.
- Approve the pilot cohort, cap, duration, and stop conditions.

### Product decisions

- Decide whether the post-quote page becomes a standard representative link,
  campaign destination, or both.
- Decide whether quote identifiers may be safely passed or matched in a future
  version.
- Decide whether the request form should integrate directly with a CRM or
  order-management process.
- Decide which funnel metrics should be activated after analytics approval.
- Decide when live pricing or product configuration can be introduced, if ever.

### Customer-experience decisions

- Confirm the production response-time language, if any.
- Confirm final support and contact destinations.
- Complete the documented manual screen-reader and OS accessibility review.
- Confirm whether the post-quote page should be indexed by search engines or
  used primarily through direct representative links.

---

## 24. Recommended launch sequence

### Phase one: executive demo

- Deploy the current application in demo mode.
- Review the complete guided and post-quote journeys.
- Confirm copy, brand, sales, and operational expectations.
- Use synthetic demo contact information only.

### Phase two: operational preparation

- Complete the readiness record.
- Approve policies, destinations, owners, and stop conditions.
- Configure an approved test intake endpoint.
- Run the complete automated and manual quality gates.

### Phase three: bounded pilot

- Enable pilot mode only after the readiness gate passes.
- Limit participation to the approved cohort.
- Monitor failures, duplicate behavior, and operational load.
- Keep analytics off unless separately approved.
- Stop the pilot if any approved stop condition occurs.

### Phase four: production decision

- Review pilot outcomes.
- Confirm intake reliability and specialist workflow.
- Confirm privacy, compliance, accessibility, and analytics evidence.
- Decide whether to expand, revise, or stop.

---

## 25. Executive scorecard

| Area | Current status |
|---|---|
| Guided prospect journey | Built and tested |
| Existing-customer routing | Built and tested |
| Result explanation | Built and tested |
| Direct specialist request | Built and tested |
| Post-quote sales journey | Built and tested |
| Quoted-ready context preservation | Built and tested |
| Shared request form | Built and tested |
| Demo confirmation | Built and tested |
| Pilot server endpoint | Built and fail-closed |
| Mobile responsiveness | Built and tested |
| Accessibility automation | Built and passing |
| Privacy and PII controls | Built and tested |
| Analytics contract | Built; transport disabled |
| Vercel demo deployment | Build-ready |
| Live intake | Blocked pending approvals and evidence |
| Checkout and payment | Not in scope |
| AI or chatbot | Not in scope |

---

## 26. A-to-Z feature index

| Letter | Capability |
|---|---|
| A | Accessibility-first navigation, forms, focus, announcements, and reflow |
| B | Brand-consistent MedPro visual system |
| C | Confirmation states for demo, success, and duplicate outcomes |
| D | Direct specialist-request path without a questionnaire |
| E | Existing-customer bypass to the correct support destination |
| F | Fail-closed pilot activation and deterministic fit logic |
| G | Guided eight-question service-path check |
| H | Human-review routing for uncertainty and special handling |
| I | Idempotent request identity and duplicate protection |
| J | Journey-state recovery, resume, edit, and start-over behavior |
| K | Keyboard-operable menus, accordions, dialogs, questions, and forms |
| L | Location capture across US states plus outside-US and uncertain states |
| M | Mobile-first layouts and responsive navigation |
| N | No-contract, purchase-as-needed Mailback sales positioning |
| O | Offline preservation and retry behavior |
| P | Post-quote sales page and quoted-ready source context |
| Q | Quote-focused objection handling and FAQ |
| R | Result transparency with reasons and answer summaries |
| S | Secure server-side pilot intake relay |
| T | Tracking, notifications, and certificate-of-destruction explanation |
| U | User-friendly validation and linked error summaries |
| V | Versioned copy, fit logic, payload, and stored state |
| W | Waste-category and special-handling guardrails |
| X | Exact payload validation with no extra fields accepted |
| Y | “Yes, I'm ready” conversion path that bypasses reassessment |
| Z | Zero live submissions or analytics in default demo mode |

---

## 27. Bottom line

MedPro Mailback now has a complete front-end product foundation for both
early-stage prospect qualification and post-quote conversion.

The product is intentionally designed to:

- Guide without overclaiming.
- Sell without creating unsupported promises.
- Preserve context without collecting unnecessary data.
- Recover safely from errors.
- Demonstrate the full experience without sending live customer information.
- Block live activation until MedPro has completed the required operational,
  compliance, privacy, and ownership decisions.

The current build is suitable for executive review, sales review, usability
review, and a Vercel-hosted demo. The remaining work required for a live pilot
is operational approval and integration readiness—not completion of the
customer-facing application.
