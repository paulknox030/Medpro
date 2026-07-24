# MedPro Mailback manual accessibility verification

Use synthetic demo data only. Record tester, date, browser/assistive technology,
route, viewport/zoom, result, and evidence reference for every run. A failed or
unrecorded item blocks the integrated acceptance gate.

## Keyboard

Run P-01 through P-05 with a keyboard only in Chrome on Windows.

- The skip link is first and moves focus to `main`.
- Tab order follows the visual order; no positive `tabindex` exists.
- Header drawer: focus enters the first link, remains inside, Escape closes it,
  and focus returns to the menu button.
- FAQ buttons work with Enter and Space and expose the correct state.
- Every question can be answered; Back and Continue are reachable and focused.
- Edit answers, Start over, dialog cancel/confirm, retry, direct help, result
  CTA, form controls, error links, submit, duplicate, and confirmation actions
  all work without a pointer.
- No focus is hidden, clipped, or trapped outside the open drawer.
- Every focus indicator is visibly at least a 2 px ring with 2 px offset.

## Screen readers and announcements

Run NVDA with Chrome on Windows and VoiceOver with Safari on iOS or macOS.

- Each route has one H1 and logical heading levels and landmarks.
- Each question is a fieldset with a legend; helper/error text is associated.
- Progress announces the current step and maximum.
- Step changes, resume, result, online restoration, and confirmation use polite
  announcements and occur exactly once.
- New error summary and submission failure announce assertively exactly once.
- Moving through existing content does not replay old announcements.
- Error-summary links identify and focus the relevant field.
- Required/optional state, selected state, result, and status do not rely on
  color.
- Logo name is meaningful; decorative images have empty alternative text.

## Visual and contrast

- Measure every foreground/background token pair. Normal text is at least
  4.5:1; large text is at least 3:1; controls, boundaries, and focus are at
  least 3:1 against adjacent colors.
- Confirm `#808285` is not used below 16 CSS px without a passing measurement.
- Confirm ASSET-001 retains its own fill and is not recolored.
- Block the logo request and verify visible text `MedPro Disposal` remains.
- Confirm selected, warning, error, and success states have text or icon cues.

## Motion and forced colors

- Enable Windows **Show animations off** or browser `prefers-reduced-motion`.
  Drawer and accordion transitions become effectively instant, and no
  information or focus movement is lost.
- Enable Windows High Contrast/forced colors. Native controls remain visible;
  focus and selected states use system colors and remain distinguishable.
- Confirm there is no flashing, auto-rotation, or animation-dependent content.

## Zoom and reflow

- At 200% browser zoom, complete the journey without obscured controls.
- At 400% browser zoom from a 1280 CSS px desktop viewport, verify the effective
  320 CSS px layout: no horizontal page scroll, clipped text, or fixed-height
  containers.
- Verify the exact widths 320, 479, 480, 767, 768, 979, 980, and 1440 px.
- Below 980 px the header is collapsed; at 980 px it is desktop navigation.
- Hero actions stack below 480 px.
- Cards are 1 column below 768 px, 2 columns from 768–979 px, and 3 columns at
  980 px and wider.
- Guided check and forms stay one column. Answer rows and footer stack below
  768 px. Body text never drops below 16 CSS px.

## Manual evidence outcome

Classify every item as `PASS`, `FAIL`, or `BLOCKED`. `NOT RUN` is not a pass.
Attach screenshots only if they contain synthetic data and no secrets or PII.
