// Scenario data for SponsorWallInvite's isolation pages. It lives here, under
// `.codeyam/`, rather than in the app's source tree — anything under the app's
// source tree ships with the app. The pages that render it are generated and
// gitignored; `codeyam-editor editor isolate --all` rebuilds them from this file.
//
// One page per key: `Default` is served at /isolated-components/SponsorWallInvite, every
// other key at /isolated-components/SponsorWallInvite/<Scenario>. Register each with:
//   codeyam-editor editor register '{"name":"SponsorWallInvite - <Scenario>","componentName":"SponsorWallInvite","url":"/isolated-components/SponsorWallInvite/<Scenario>","dimensions":["Desktop"]}'
// The state matrix reads each scenario's props from this map, so a scenario
// registered against one of these URLs needs no hand-written demonstratesState.
//
// SEED data that exercises the component — populate lists with realistic rows,
// fill optional fields. All-empty props render an empty shell and is a bug; put
// empty / loading / error in their own keys.
import SPONSOR_COPY from '../../src/data/sponsorPage.json';

export const scenarios: Record<string, Record<string, unknown>> = {
  // The shipped invitation, read from the committed /sponsor copy so this page
  // follows any wording change: message, three reasons, one button to #inquire.
  Default: {
    message: SPONSOR_COPY.wallEmptyMessage,
    reasons: SPONSOR_COPY.wallEmptyReasons,
    actionLabel: SPONSOR_COPY.wallEmptyActionLabel,
  },
  // An editor who removed every reason in the CMS AND in the committed copy:
  // the panel shrinks to the message and the button rather than an empty grid.
  NoReasons: {
    message: SPONSOR_COPY.wallEmptyMessage,
    reasons: [],
    actionLabel: SPONSOR_COPY.wallEmptyActionLabel,
  },
};

// Capture width, in pixels, or `undefined` for a full-width surface. Match the
// component's real container, read from its usage site — never a fabricated
// width. Centering is handled by the generated page.
// The wall's .wrap: 1220px content width less 48px padding each side.
export const captureWidth: number | undefined = 1124;
