// Scenario data for MomentumAccomplishments's isolation pages. It lives here, under
// `.codeyam/`, rather than in the app's source tree — anything under the app's
// source tree ships with the app. The pages that render it are generated and
// gitignored; `codeyam-editor editor isolate --all` rebuilds them from this file.
//
// One page per key: `Default` is served at /isolated-components/MomentumAccomplishments, every
// other key at /isolated-components/MomentumAccomplishments/<Scenario>.
//
// The figures are the real published entries in src/content/accomplishments/.
const items = [
  {
    value: '825+',
    label: 'Alumni in our global WhatsApp community',
    body: 'Built and grew a WhatsApp community where alumni ask, answer, and introduce each other every day.',
  },
  {
    value: '8,000+',
    label: 'LinkedIn followers',
    body: 'Grew our LinkedIn following into the widest reach this community has had to date.',
  },
  {
    value: '150+',
    label: 'Events hosted since 2013',
    body: 'Hosted and co-hosted high-impact events, from founder dinners to panels with alumni technologists and operators.',
  },
  {
    value: '8,500+',
    label: 'Newsletter subscribers',
    body: 'Built a newsletter that reaches more Harvard Alumni in Tech than any room we could fill.',
  },
];

const DONATE_URL =
  'https://givebutter.com/the-network-that-gives-back-to-the-network-dxidie/donate?amount=100&frequency=once';

export const scenarios: Record<string, Record<string, unknown>> = {
  // The strip with no giving button — every band reads this way unless it asks for one.
  Default: {
    kicker: "What we've accomplished so far",
    title: 'Let’s go further together',
    items,
  },
  // As /donate draws it now giving is open: the outline (secondary) Donate pill under
  // the strip, so it does not stack a second solid ask beside the solid one above.
  WithDonateCta: {
    kicker: "What we've accomplished so far",
    title: 'Let’s go further together',
    items,
    ctaLabel: 'Donate',
    ctaStyle: 'secondary',
    donateUrl: DONATE_URL,
    campaignName: 'The Momentum Fund',
  },
};

// Full-width band on the page.
export const captureWidth: number | undefined = undefined;
