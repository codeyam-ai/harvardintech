// Scenario data for MomentumHero's isolation pages. It lives here, under
// `.codeyam/`, rather than in the app's source tree — anything under the app's
// source tree ships with the app. The pages that render it are generated and
// gitignored; `codeyam-editor editor isolate --all` rebuilds them from this file.
//
// One page per key: `Default` is served at /isolated-components/MomentumHero, every
// other key at /isolated-components/MomentumHero/<Scenario>. Register each with:
//   codeyam-editor editor register '{"name":"MomentumHero - <Scenario>","componentName":"MomentumHero","url":"/isolated-components/MomentumHero/<Scenario>","dimensions":["Desktop"]}'
// The state matrix reads each scenario's props from this map, so a scenario
// registered against one of these URLs needs no hand-written demonstratesState.
//
// SEED data that exercises the component — populate lists with realistic rows,
// fill optional fields. All-empty props render an empty shell and is a bug; put
// empty / loading / error in their own keys.
export const scenarios: Record<string, Record<string, unknown>> = {
  // Giving CLOSED (production today): no Donate Now, Learn More takes the white pill.
  Default: {
    headlineNamed: '{name}, help us build the next chapter',
    headlineGeneric: 'Help Us Build the Next Chapter',
    subhead: "Support Harvard Alumni in Tech\u2019s (HIT) first fundraising campaign to build and steward the future of technology through furthering innovation, developing ethical leaders, connecting alumni, and supporting local communities. All donations are 501(c)3 tax-deductible ([details](#fiscal-sponsorship)).",
    image: '/images/untitled-design-4.webp',
    ctaLabel: 'Donate Now',
    learnMoreLabel: 'Learn More',
    learnMoreHref: '#mission',
    email: 'info@harvardintech.com',
    campaignName: 'The Momentum Fund',
  },
  // Giving OPEN: Donate Now (solid) beside Learn More (outline).
  GivingOpen: {
    headlineNamed: '{name}, help us build the next chapter',
    headlineGeneric: 'Help Us Build the Next Chapter',
    subhead: "Support Harvard Alumni in Tech\u2019s (HIT) first fundraising campaign to build and steward the future of technology through furthering innovation, developing ethical leaders, connecting alumni, and supporting local communities. All donations are 501(c)3 tax-deductible ([details](#fiscal-sponsorship)).",
    image: '/images/untitled-design-4.webp',
    ctaLabel: 'Donate Now',
    learnMoreLabel: 'Learn More',
    learnMoreHref: '#mission',
    donateUrl: 'https://givebutter.com/momentum-fund',
    email: 'info@harvardintech.com',
    campaignName: 'The Momentum Fund',
  },
  // A subscriber arriving from the campaign email with ?name=Nicole.
  NamedGreeting: {
    headlineNamed: '{name}, help us build the next chapter',
    headlineGeneric: 'Help Us Build the Next Chapter',
    subhead: "Support Harvard Alumni in Tech\u2019s (HIT) first fundraising campaign to build and steward the future of technology through furthering innovation, developing ethical leaders, connecting alumni, and supporting local communities. All donations are 501(c)3 tax-deductible ([details](#fiscal-sponsorship)).",
    image: '/images/untitled-design-4.webp',
    ctaLabel: 'Donate Now',
    learnMoreLabel: 'Learn More',
    learnMoreHref: '#mission',
    donateUrl: 'https://givebutter.com/momentum-fund',
    email: 'info@harvardintech.com',
    previewName: 'Nicole',
  },
  // No photo chosen: the copy sits alone on the navy field.
  NoPhoto: {
    headlineNamed: '{name}, help us build the next chapter',
    headlineGeneric: 'Help Us Build the Next Chapter',
    subhead: "Support Harvard Alumni in Tech\u2019s (HIT) first fundraising campaign to build and steward the future of technology through furthering innovation, developing ethical leaders, connecting alumni, and supporting local communities. All donations are 501(c)3 tax-deductible ([details](#fiscal-sponsorship)).",
    learnMoreLabel: 'Learn More',
    learnMoreHref: '#mission',
    email: 'info@harvardintech.com',
  },
  // The board doc's "donate widget at the top like apexforyouth.org/donate":
  // Givebutter's donation form card beside the copy, the photo moved to a band
  // below. No Givebutter account exists yet, so the card shows its loading state
  // here; with a real account the form draws inside it.
  WithDonateForm: {
    headlineNamed: '{name}, help us build the next chapter',
    headlineGeneric: 'Help Us Build the Next Chapter',
    subhead: "Support Harvard Alumni in Tech’s (HIT) first fundraising campaign to build and steward the future of technology through furthering innovation, developing ethical leaders, connecting alumni, and supporting local communities. All donations are 501(c)3 tax-deductible ([details](#fiscal-sponsorship)).",
    image: '/images/untitled-design-4.webp',
    ctaLabel: 'Donate Now',
    learnMoreLabel: 'Learn More',
    learnMoreHref: '#mission',
    email: 'info@harvardintech.com',
    donateWidgetId: 'example-form',
  },
};

// Capture width, in pixels, or `undefined` for a full-width surface. Match the
// component's real container, read from its usage site — never a fabricated
// width. Centering is handled by the generated page.
export const captureWidth: number | undefined = 1280;
