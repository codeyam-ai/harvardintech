// Scenario data for HeroDonateForm's isolation pages (generated route, custom navy
// ground — see .codeyam/tmp/isolate-form.json). Register each key at
// /isolated-components/HeroDonateForm[/<Key>].
//
// No Givebutter account exists yet, so the widget element is never defined in
// the preview and the card shows its loading state — the state every visitor
// sees for the moment before Givebutter's script draws the form.
export const scenarios: Record<string, Record<string, unknown>> = {
  Default: { widgetId: 'example-form' },
};

// The card's real column width beside the hero copy.
export const captureWidth: number | undefined = 520;
