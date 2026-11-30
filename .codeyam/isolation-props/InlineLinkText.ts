// Scenario data for InlineLinkText's isolation pages. It lives here, under
// `.codeyam/`, rather than in the app's source tree — anything under the app's
// source tree ships with the app. The pages that render it are generated and
// gitignored; `codeyam-editor editor isolate --all` rebuilds them from this file.
//
// One page per key: `Default` is served at /isolated-components/InlineLinkText, every
// other key at /isolated-components/InlineLinkText/<Scenario>. Register each with:
//   codeyam-editor editor register '{"name":"InlineLinkText - <Scenario>","componentName":"InlineLinkText","url":"/isolated-components/InlineLinkText/<Scenario>","dimensions":["Desktop"]}'
// The state matrix reads each scenario's props from this map, so a scenario
// registered against one of these URLs needs no hand-written demonstratesState.
//
// SEED data that exercises the component — populate lists with realistic rows,
// fill optional fields. All-empty props render an empty shell and is a bug; put
// empty / loading / error in their own keys.
export const scenarios: Record<string, Record<string, unknown>> = {
  // The hero subhead: one in-page anchor link mid-sentence.
  Default: { text: "Support Harvard Alumni in Tech\u2019s (HIT) first fundraising campaign to build and steward the future of technology through furthering innovation, developing ethical leaders, connecting alumni, and supporting local communities. All donations are 501(c)3 tax-deductible ([details](#fiscal-sponsorship))." },
  // The fiscal note: an outside link (new tab) and a mailto in one line.
  ExternalAndMailto: { text: "Harvard Alumni in Tech: Leadership for Good Initiative is fiscally sponsored by the [Do Good Foundation](https://dogoodnaas.com/). Do Good Foundation is a registered 501(c)(3). All donations are tax-deductible as allowed by law. If you would like to support the Momentum Fund through your donor-advised fund, please [contact us](mailto:donations@harvardintech.com) for assistance with arranging your contribution" },
};

// Capture width, in pixels, or `undefined` for a full-width surface. Match the
// component's real container, read from its usage site — never a fabricated
// width. Centering is handled by the generated page.
export const captureWidth: number | undefined = 680;
