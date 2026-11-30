// Scenario data for HeroActions's isolation pages. It lives here, under
// `.codeyam/`, rather than in the app's source tree — anything under the app's
// source tree ships with the app. The pages that render it are generated and
// gitignored; `codeyam-editor editor isolate --all` rebuilds them from this file.
//
// One page per key: `Default` is served at /isolated-components/HeroActions, every
// other key at /isolated-components/HeroActions/<Scenario>. Register each with:
//   codeyam-editor editor register '{"name":"HeroActions - <Scenario>","componentName":"HeroActions","url":"/isolated-components/HeroActions/<Scenario>","dimensions":["Desktop"]}'
// The state matrix reads each scenario's props from this map, so a scenario
// registered against one of these URLs needs no hand-written demonstratesState.
//
// SEED data that exercises the component — populate lists with realistic rows,
// fill optional fields. All-empty props render an empty shell and is a bug; put
// empty / loading / error in their own keys.
export const scenarios: Record<string, Record<string, unknown>> = {
  // Giving closed: only Learn More, as the primary white pill.
  Default: { ctaLabel: 'Donate', learnMoreLabel: 'Learn More', learnMoreHref: '#mission', email: 'info@harvardintech.com' },
  // Giving open: Donate solid, Learn More outline.
  GivingOpen: { ctaLabel: 'Donate', learnMoreLabel: 'Learn More', learnMoreHref: '#mission', donateUrl: 'https://givebutter.com/the-network-that-gives-back-to-the-network-dxidie/donate?amount=100&frequency=once', email: 'info@harvardintech.com', campaignName: 'The Momentum Fund' },
};

// Capture width, in pixels, or `undefined` for a full-width surface. Match the
// component's real container, read from its usage site — never a fabricated
// width. Centering is handled by the generated page.
export const captureWidth: number | undefined = 640;
