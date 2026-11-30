// Scenario data for HeroPhotoPanel's isolation pages. It lives here, under
// `.codeyam/`, rather than in the app's source tree — anything under the app's
// source tree ships with the app. The pages that render it are generated and
// gitignored; `codeyam-editor editor isolate --all` rebuilds them from this file.
//
// One page per key: `Default` is served at /isolated-components/HeroPhotoPanel, every
// other key at /isolated-components/HeroPhotoPanel/<Scenario>. Register each with:
//   codeyam-editor editor register '{"name":"HeroPhotoPanel - <Scenario>","componentName":"HeroPhotoPanel","url":"/isolated-components/HeroPhotoPanel/<Scenario>","dimensions":["Desktop"]}'
// The state matrix reads each scenario's props from this map, so a scenario
// registered against one of these URLs needs no hand-written demonstratesState.
//
// SEED data that exercises the component — populate lists with realistic rows,
// fill optional fields. All-empty props render an empty shell and is a bug; put
// empty / loading / error in their own keys.
export const scenarios: Record<string, Record<string, unknown>> = {
  // The wide-screen panel: the group photo filling the right of the band,
  // dissolving into navy at its left edge. Captured inside a navy hero-height
  // frame (the panel is absolutely positioned against its section).
  Default: { image: '/images/untitled-design-4.webp' },
  // With a backdrop video set: the photo stays as poster and fallback.
  WithVideo: { image: '/images/untitled-design-4.webp', video: '/videos/sample-backdrop.mp4' },
};

// Capture width, in pixels, or `undefined` for a full-width surface. Match the
// component's real container, read from its usage site — never a fabricated
// width. Centering is handled by the generated page.
export const captureWidth: number | undefined = 1280;
