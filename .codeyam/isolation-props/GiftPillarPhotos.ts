// Scenario data for GiftPillarPhotos's isolation pages. It lives here, under
// `.codeyam/`, rather than in the app's source tree — anything under the app's
// source tree ships with the app. The pages that render it are generated and
// gitignored; `codeyam-editor editor isolate --all` rebuilds them from this file.
//
// One page per key: `Default` is served at /isolated-components/GiftPillarPhotos, every
// other key at /isolated-components/GiftPillarPhotos/<Scenario>. Register each with:
//   codeyam-editor editor register '{"name":"GiftPillarPhotos - <Scenario>","componentName":"GiftPillarPhotos","url":"/isolated-components/GiftPillarPhotos/<Scenario>","dimensions":["Desktop"]}'
// The state matrix reads each scenario's props from this map, so a scenario
// registered against one of these URLs needs no hand-written demonstratesState.
//
// SEED data that exercises the component — populate lists with realistic rows,
// fill optional fields. All-empty props render an empty shell and is a bug; put
// empty / loading / error in their own keys.
export const scenarios: Record<string, Record<string, unknown>> = {
  // Three photos in the grid card: one wide frame over two smaller ones.
  Default: { photos: ["/images/events/sf-engineering-panel-2026/sf-engineering-panel-2026-01.webp", "/images/events/sf-engineering-panel-2026/sf-engineering-panel-2026-02.webp", "/images/events/sf-engineering-panel-2026/sf-engineering-panel-2026-03.webp"], caption: 'Connections at community gatherings', altFallback: 'Create conversations that matter' },
  // The rows layout: one large frame beside two stacked smaller ones.
  Horizontal: { photos: ["/images/events/sf-engineering-panel-2026/sf-engineering-panel-2026-01.webp", "/images/events/sf-engineering-panel-2026/sf-engineering-panel-2026-02.webp", "/images/events/sf-engineering-panel-2026/sf-engineering-panel-2026-03.webp"], caption: 'Connections at community gatherings', altFallback: 'Create conversations that matter', horizontal: true },
  // Two photos: side by side, neither spanning; no caption.
  TwoPhotos: { photos: ["/images/events/sf-engineering-panel-2026/sf-engineering-panel-2026-01.webp", "/images/events/sf-engineering-panel-2026/sf-engineering-panel-2026-02.webp"], altFallback: 'Create conversations that matter' },
};

// Capture width, in pixels, or `undefined` for a full-width surface. Match the
// component's real container, read from its usage site — never a fabricated
// width. Centering is handled by the generated page.
export const captureWidth: number | undefined = 640;
