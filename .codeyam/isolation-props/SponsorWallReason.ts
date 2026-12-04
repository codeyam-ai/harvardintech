// Scenario data for SponsorWallReason's isolation pages. It lives here, under
// `.codeyam/`, rather than in the app's source tree — anything under the app's
// source tree ships with the app. The pages that render it are generated and
// gitignored; `codeyam-editor editor isolate --all` rebuilds them from this file.
//
// One page per key: `Default` is served at /isolated-components/SponsorWallReason, every
// other key at /isolated-components/SponsorWallReason/<Scenario>. Register each with:
//   codeyam-editor editor register '{"name":"SponsorWallReason - <Scenario>","componentName":"SponsorWallReason","url":"/isolated-components/SponsorWallReason/<Scenario>","dimensions":["Desktop"]}'
// The state matrix reads each scenario's props from this map, so a scenario
// registered against one of these URLs needs no hand-written demonstratesState.
//
// SEED data that exercises the component — populate lists with realistic rows,
// fill optional fields. All-empty props render an empty shell and is a bug; put
// empty / loading / error in their own keys.
export const scenarios: Record<string, Record<string, unknown>> = {
  // A reason with its supporting sentence, as the first shipped reason reads.
  Default: {
    title: 'Reach 10,000+ alumni in tech',
    text: 'Founders, operators, investors, and engineers from across the Harvard alumni network.',
  },
  // The sentence is optional in the CMS: a title-only reason keeps the red rule
  // and drops the second line without leaving a gap.
  TitleOnly: { title: 'Keep the community running' },
};

// Capture width, in pixels, or `undefined` for a full-width surface. Match the
// component's real container, read from its usage site — never a fabricated
// width. Centering is handled by the generated page.
// One of three columns in the invite panel: 1124px wrap less the panel's 24px
// side padding, split three ways around two 24px gaps.
export const captureWidth: number | undefined = 342;
