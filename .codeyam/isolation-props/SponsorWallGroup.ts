// Scenario data for SponsorWallGroup's isolation pages. It lives here, under
// `.codeyam/`, rather than in the app's source tree — anything under the app's
// source tree ships with the app. The pages that render it are generated and
// gitignored; `codeyam-editor editor isolate --all` rebuilds them from this file.
//
// One page per key: `Default` is served at /isolated-components/SponsorWallGroup, every
// other key at /isolated-components/SponsorWallGroup/<Scenario>. Register each with:
//   codeyam-editor editor register '{"name":"SponsorWallGroup - <Scenario>","componentName":"SponsorWallGroup","url":"/isolated-components/SponsorWallGroup/<Scenario>","dimensions":["Desktop"]}'
// The state matrix reads each scenario's props from this map, so a scenario
// registered against one of these URLs needs no hand-written demonstratesState.
//
// SEED data that exercises the component — populate lists with realistic rows,
// fill optional fields. All-empty props render an empty shell and is a bug; put
// empty / loading / error in their own keys.
export const scenarios: Record<string, Record<string, unknown>> = {
  // One level with real partners: two linked, one name-only (no logo yet).
  Default: {
    name: 'Chapter Partner',
    sponsors: [
      { slug: 'beacon-labs', name: 'Beacon Labs', tier: 'chapter', url: 'https://example.com/beacon' },
      { slug: 'harbor-ventures', name: 'Harbor Ventures', tier: 'chapter', url: 'https://example.com/harbor' },
      { slug: 'quincy-works', name: 'Quincy Works', tier: 'chapter' },
    ],
  },
  // Sample entries while partners are pending: dashed, tagged, never links.
  Placeholders: {
    name: 'Event Partner',
    sponsors: [
      { slug: 'example-event', name: 'Example Event Partner', tier: 'event', placeholder: true },
      { slug: 'example-event-2', name: 'Example Event Partner', tier: 'event', placeholder: true },
    ],
  },
};

// Capture width, in pixels, or `undefined` for a full-width surface. Match the
// component's real container, read from its usage site — never a fabricated
// width. Centering is handled by the generated page.
// The wall's .wrap: 1220px content width less 48px padding each side.
export const captureWidth: number | undefined = 1124;
