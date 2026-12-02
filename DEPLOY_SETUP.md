# GitHub Pages Deploy Setup

The build agent will ask which setup applies to your project.

## Today: harvardintech.com is live (since 2026-11-16)

`main` builds the public site at **https://harvardintech.com**, served from the
domain root. Strikingly is retired.

| Branch | Origin | Gate | Drafts | `/admin` | Sitemap |
| --- | --- | --- | --- | --- | --- |
| `main` | harvardintech.com | none on public pages | hidden | served, behind the admin passphrase screen | yes |

The build sets `PAGES_SITE=https://harvardintech.com` and no `DEPLOY_BASE_PATH`,
`PREVIEW_GATE` or `INCLUDE_DRAFTS`. `src/lib/deployTracks.test.ts` fails the
deploy if any of those come back.

**REQUIRED SECRET — `ADMIN_PASSPHRASE`.** The CMS at `/admin` shows a passphrase
screen; only a SHA-256 hash of this secret is written into the pages
(`src/lib/adminGate.ts`). A build without it fails rather than ship an open CMS.
Change it with `gh secret set ADMIN_PASSPHRASE --repo codeyam-ai/harvardintech`
(it takes effect on the next deploy). The screen is a deterrent: saving an edit
still needs a GitHub token.

**Unlisted pages.** `src/lib/unlistedPages.ts` lists pages that are built and
reachable by URL but kept out of sight: `/admin` and `/sponsor`. They carry
`noindex`, robots.txt disallows them, the sitemap omits them, and nothing links
to them. `/donate` relaunched publicly on 2026-11-30 (indexed, in the sitemap,
under "Get involved" in the menu, and linked from the homepage Momentum Fund
band). **To bring Sponsor back:** remove `/sponsor` from that list, remove
`noindex` from `src/pages/sponsor.astro`, add a Sponsorship entry to the "Get
involved" dropdown in `src/data/nav.json`, and restore the sponsor cards/button
in `SupportUs.astro` and `GetInvolved.astro` (each has a comment marking what
was withdrawn).

**DNS (GoDaddy).** Apex `@` A records → `185.199.108.153`, `185.199.109.153`,
`185.199.110.153`, `185.199.111.153`; `www` CNAME → `codeyam-ai.github.io`. The
custom domain is set in Settings → Pages with HTTPS enforced. Email is Zoho:
never change the MX, the SPF TXT (and its `dc-…._spfm` include), `_dmarc`, the
`mail` A record or the `k2`/`k3._domainkey` (Mailchimp) records.

**Content edits land on `main`.** The CMS commits to the branch named in
`src/data/cms.json`, which is `main`, so a save from `/admin` is on the site about
two minutes later. Drafts are not shown on any public page; use the CMS's
Preview links to review unpublished changes.

The sections below describe the pre-launch setup and are kept as history.

### Why there used to be two, and what replaced it

Until 2026-09-12 a second branch, `staging`, published to
`nseldeib.github.io/harvardintech-staging` and took every commit, while `main`
moved only when someone ran a Promote. It was meant to keep the reviewed link
still. It did not work: every `staging` build had failed since 2026-08-20 on an
unquoted preview timestamp the schema rejected, so the editor's saves reached no
site at all, and Promote was blocked besides because the branches had diverged.

What the second branch was for is now done by **drafts** — per-entry, controlled
in the editor, finer-grained than a branch. The timestamp bug itself is fixed in
`src/lib/previewFieldsSchema.ts`.

**The second repository is kept**, along with its `REVIEW_DEPLOY_KEY` secret,
because launch day reuses both — see below.

The CMS is deliberately not behind the passphrase; it has its own GitHub-token
sign-in and is `noindex, nofollow`. See [docs/nicole-review.md](docs/nicole-review.md).

## The /donate goal meter syncs from Givebutter, hourly

`.github/workflows/sync-goal-meter.yml` runs `scripts/sync-givebutter.mjs` every
hour. It reads the campaign total from Givebutter's API and rewrites `raised` and
`percent` in `src/content/momentumSections/goal-meter.md`. It commits only when
those change, then dispatches a deploy (a `GITHUB_TOKEN` push does not trigger
one by itself). The goal is never synced, because it is also typed into the
band's heading; the run warns if Givebutter's goal differs.

- **Needs the `GIVEBUTTER_API_KEY` secret.** Without it the run does nothing and
  stays green.
- **Which campaign:** the one the site's Donate link (`donateUrl` in
  `src/data/donatePage.json`) points at. Override it with a repository
  *variable* `GIVEBUTTER_CAMPAIGN` (an id or code).
- **Failures never blank the meter.** A network error is skipped quietly. A
  rejected key or a campaign that can't be found fails the run so it gets
  noticed, and the last figures stay on the page.
- Run it by hand from the Actions tab ("Sync goal meter from Givebutter").

## Events come from Luma, nightly

Events are not typed into the site. `scripts/import-luma.mjs` reads the Harvard
Alumni in Tech calendar from Luma's public API and writes any event not already
in the collection to `src/content/events/`. The deploy workflow runs it on a
nightly `schedule:` (07:10 UTC), commits whatever it imported back to `main`,
and then builds — so an event created on Luma is on the site the next morning
with nobody re-typing it.

Three things worth knowing:

- **It never overwrites.** An entry already in the collection is left exactly as
  it is, so a title, location or description corrected in `/admin` is not
  reverted by the next run. Deduplication is on the Luma slug inside each
  entry's `link`, not on the filename, so an entry filed under a slightly
  different date is still recognised as the same event.
- **It fails soft when Luma is unreachable, and loud when Luma refuses.** In
  both cases nothing is written and the site is still published with the events
  already committed. A network error (Luma could not be reached) leaves the run
  green. An HTTP error from Luma (it answered, but refused: "too many
  requests", "server error") marks the run **failed** after the site is
  published. If the Actions tab shows a red run whose last step is "Fail the run
  if Luma refused the feed", new events are not reaching the site; the build
  job's "Import events from Luma" step names the HTTP status.
- **GitHub disables a scheduled workflow after 60 days of repository
  inactivity.** A quiet stretch after launch therefore stops the nightly import
  with no notice. Any push, or one manual run from the Actions tab
  (`Run workflow` on Deploy to GitHub Pages), starts it again.

To run it by hand: `node scripts/import-luma.mjs --past` (`--dry-run` to see
what it would do, `--force` to let Luma's version win over what is committed).

## When the site stops updating itself

Organizers rely on the site updating on its own and do not read the Actions
tab, so after every run on `main` the deploy workflow's `notify` job keeps a
GitHub issue open for as long as either of these is true:

- **"The site has stopped publishing changes"** (label
  `site-alert: publishing stopped`): the tests, the build or the Pages deploy
  failed. The site stays up on its last good version; saves made in `/admin`
  meanwhile are kept and go out once it publishes again.
- **"New events from Luma are not reaching the site"** (label
  `site-alert: event import refused`): Luma answered the import with an HTTP
  error. The site still publishes; only new Luma events are missing.

There is one issue per problem, never one per run. While a problem continues,
each run that hits it adds a short "still happening" comment. The first run
where things work again comments "working again" and closes the issue. A run
cancelled by a newer push changes nothing. The notifier itself never fails a
run; if it cannot reach GitHub it prints a warning and the deploy result
stands. The wording organizers read lives in `src/lib/siteAlert.js`.

**Who hears about it.** Everyone watching the repository (GitHub → the
repository's **Watch** button → *All activity*, or *Custom* → *Issues*) is
emailed by GitHub when the issue opens. To mention named organizers directly,
set a repository variable: GitHub → **Settings** → **Secrets and variables** →
**Actions** → **Variables** tab → **New repository variable**, name
`SITE_ALERT_MENTIONS`, value their GitHub usernames separated by commas (e.g.
`alice, bob`). They need to have access to the repository to be notified.

**What it cannot catch.** If GitHub disables the nightly schedule after 60 days
of inactivity (above), no run happens, so nothing can raise an alert. Any push
or one manual run starts it again.

## Launch day checklist

What it takes to make `main` the public harvardintech.com, in order. None of it
has been done; harvardintech.com stays on Strikingly until the owner says go. The
cutover runbook (`/cutover-runbook/` on the preview) is the step-by-step version.

1. In `.github/workflows/deploy.yml`, `build` job: set `PAGES_SITE` to
   `https://harvardintech.com`. `CANONICAL_ORIGIN` then matches it and can be
   deleted.
2. In the same job, drop `DEPLOY_BASE_PATH`, so the base is `/`.
3. Remove `PREVIEW_GATE` and `INCLUDE_DRAFTS` from the public build — **only in
   the same change that stands up the private editor site (item 5)**, never on
   its own, or nothing is left protected. In that same change, flip the
   `gates both tracks while neither is meant to be public` case in
   `src/lib/deployTracks.test.ts`.
4. In `codeyam-ai/harvardintech` → **Settings → Pages**: confirm **Source** is
   **GitHub Actions** (on 2026-09-14 it was *Deploy from a branch*, which starts a
   failing built-in Jekyll build on every push), add the custom domain
   `harvardintech.com`, wait for GitHub's certificate, then tick **Enforce HTTPS**.
5. Stand up the private editor site: a gated build of `main` with `/admin`, at
   `review.harvardintech.com`, as described in the parked plan
   `.codeyam/plans/one-site-content-edits-publish-straight-to-main.md`.
6. Create a new `PREVIEW_GATE_PASSPHRASE` secret for the private editor site,
   different from the preview's, and share it only through the password manager.
7. DNS — the GoDaddy account owner is Ben. He changes the apex `A` records and the
   `www` `CNAME` (→ `codeyam-ai.github.io`) from Strikingly to GitHub Pages, and
   adds the `review` record. **Leave `MX`, the `mail.` host record and every
   `TXT` alone.**
8. Redirects from old Strikingly URLs live in another plan. Confirm it has shipped
   before the DNS change.
9. After the deploy, verify:
   - `robots.txt` says `Allow: /` and points at
     `https://harvardintech.com/sitemap-index.xml`;
   - the sitemap holds no `/isolated-components`, `/review`, `/design-review-*` or
     `/donor-network.html` URLs, and each of those paths returns 404;
   - `/admin` returns 404;
   - a page's canonical link and `og:url` start with `https://harvardintech.com/`.

### The build variables, per track

There is no per-track code — the difference is environment variables read by
`astro.config.mjs`, `src/lib/canonicalUrl.ts`, `src/lib/previewGate.ts` and
`src/lib/draftVisibility.ts`:

Both of the launch-day builds come from `main`. They differ only in these values,
which is the whole reason one branch is enough:

| Variable | `main` today | `main` public (launch) | `main` private editor build (launch) |
| --- | --- | --- | --- |
| `DEPLOY_BASE_PATH` | `/harvardintech` | unset — base `/` | unset — base `/` |
| `PAGES_SITE` | `https://codeyam-ai.github.io` | `https://harvardintech.com` | `https://review.harvardintech.com` |
| `CANONICAL_ORIGIN` | `https://harvardintech.com` | unset — falls back to `PAGES_SITE` | `https://harvardintech.com` |
| `PREVIEW_GATE` | `1` | unset | `1` |
| `PREVIEW_GATE_PASSPHRASE` | the secret | unused | the secret |
| `INCLUDE_DRAFTS` | `1` | unset | `1` |

`PAGES_SITE` is where a build is really hosted. `CANONICAL_ORIGIN` is what its
pages advertise — canonical links, share cards, structured data, `llms.txt` and
the `robots.txt` sitemap line — so the gated preview never names itself.

Internal files never reach the public build: `INTERNAL_PATHS` in
`src/lib/publishTrack.ts` (the component screenshot pages, the redesign gallery,
the status page and the donor deck) are removed from `dist/` after the build and
kept out of the sitemap.

`@codeyam/cms` **0.2.1** added base-path support, so the dashboard runs correctly
under a subpath — which is what makes the gated site above possible.
Before 0.2.1 the admin pages built to the right place but every link inside them
pointed at the origin root, so the CMS was unreachable on a project site. If you
ever see admin links 404 while the pages themselves load, that is the symptom of
an older version; check the installed one before debugging anything else.

There is no promotion step. `promote.yml` was deleted with the one-site change on
2026-09-17; content is held back with drafts instead.

## Two Base Modes (Chosen at Setup)

Depending on whether your site uses a custom domain or a default subpath, select the correct branch in `astro.config.mjs`:

### Path A: Custom Domain (e.g., harvardintech.com)

1. Set `site` and `base` in `astro.config.mjs`:
   ```javascript
   site: 'https://harvardintech.com', // Your custom domain
   base: '/',
   ```
2. Create a file named `public/CNAME` in your project and write your custom domain name there (e.g., `harvardintech.com` without any protocol).
3. Update your DNS provider with the following records pointing to GitHub's servers:
   - A records:
     - `185.199.108.153`
     - `185.199.109.153`
     - `185.199.110.153`
     - `185.199.111.153`
   - CNAME record pointing to `<your-username>.github.io`

### Path B: Default GitHub Pages Subpath (e.g., user.github.io/repo)

1. Set `site` and `base` in `astro.config.mjs`:
   ```javascript
   site: 'https://<username>.github.io',
   base: '/<repo-name>/', // Must end with a trailing slash!
   ```

---

## Configuring GitHub Pages

**It's automatic.** Pushing to the default branch runs `.github/workflows/deploy.yml`,
whose build job enables GitHub Pages for you (Source: **GitHub Actions**) via
`actions/configure-pages` with `enablement: true`. There is no manual
Settings → Pages toggle in the common case — the first deploy creates the site
and publishes it.

### If the first deploy 404s

Some org/permission policies block token-based enablement, so the first run can
still fail with `HttpError: Not Found (404) ... Ensure GitHub Pages has been
enabled`. To recover, do **either**:

- Run the helper once (requires the authenticated `gh` CLI):
  ```bash
  ./scripts/enable-pages.sh
  ```
- **Or** toggle it in the UI: repo **Settings** > **Pages** > **Build and
  deployment** > **Source** → **GitHub Actions**.

Then re-run the workflow:
```bash
gh workflow run "Deploy to GitHub Pages" --ref <default-branch>
```

---

## Second-repository setup (kept for launch day)

**Nothing here runs today.** The one-site change on 2026-09-17 removed the job
that pushed to this repository; there is no second track any more. It is
documented and the repository is KEPT because launch day reuses it: that is where
the private editor build of `main` is published, behind
`review.harvardintech.com`.

One GitHub repo hosts exactly one Pages site, so a second origin genuinely
requires a second repo. It holds only generated output; there is no source in it.

1. ✅ **Create the staging repo** — `nseldeib/harvardintech-staging`. **Done, and
   it is PUBLIC.** It has to be: Pages on a private repo requires a paid plan, and
   this account is on the free tier — the API rejects it with *"Your current plan
   does not support GitHub Pages for this repository."* Public costs no privacy
   here, because the repo holds only **generated output** built from
   `codeyam-ai/harvardintech`, which is itself already public. (The source repo
   moved from `nseldeib` to `codeyam-ai`; this hosting repo did not.) The privacy is
   carried by the passphrase gate and `noindex`, not by repo visibility (see the
   note below).

2. ✅ **Generate a deploy key** and install both halves. **Done** — a write-access
   deploy key titled *github-actions staging deploy* on the staging repo, with the
   private half stored here as the **`REVIEW_DEPLOY_KEY`** secret. To rotate it:
   ```bash
   ssh-keygen -t ed25519 -C 'harvardintech-staging deploy' -f review_deploy_key -N ''
   gh repo deploy-key add review_deploy_key.pub -R nseldeib/harvardintech-staging -w
   gh secret set REVIEW_DEPLOY_KEY -R codeyam-ai/harvardintech < review_deploy_key
   rm -f review_deploy_key review_deploy_key.pub
   ```
   A deploy key rather than a personal access token: it is scoped to exactly one
   repo and carries no person's identity, so it survives staff changes.

3. ~~**Create the `staging` branch** off `main` and push it.~~ **Removed
   2026-10-01.** This step belonged to the two-branch model the one-site decision
   replaced on 2026-09-12: nothing has built from `staging` since 2026-08-20, the
   content editor commits to `main`, and the launch-day review site is a second
   build of `main` rather than a second branch. The branch was deleted once every
   edit on it was confirmed present on `main`; its seven CMS commits are kept at
   the tag `archive/staging` and can be restored with
   `git push origin archive/staging:refs/heads/staging`.

4. ✅ **Enable Pages on the staging repo** — **Done.** **Settings → Pages →
   Source: Deploy from a branch**, branch **`gh-pages`**, folder `/ (root)`, or:
   ```bash
   gh api -X POST repos/nseldeib/harvardintech-staging/pages \
     -f 'source[branch]=gh-pages' -f 'source[path]=/'
   ```
   **This must come after the first build has pushed to that repo** — the API
   refuses with *"The gh-pages branch must exist before GitHub Pages can be
   built"* until then. (`gh-pages` here is a branch of the hosting repo
   `nseldeib/harvardintech-staging`, written by the deploy; it has nothing to do
   with the deleted `staging` branch of this repo.)

Then visit `https://nseldeib.github.io/harvardintech-staging/` — the passphrase
overlay should appear. The passphrase is the `PREVIEW_GATE_PASSPHRASE` secret
(see *The preview passphrase* below).

> **How private is this, really?** The passphrase is a **deterrent, not
> authentication** — it ships in the client bundle, and the admin pages embed
> draft markdown in fetchable HTML. It keeps both gated sites out of search
> results and away from casual visitors. If the content is genuinely sensitive,
> host the gated track on **Cloudflare Pages behind Cloudflare Access** instead
> (free for up to 50 users): per-person email one-time-PIN, individually
> revocable, and the raw-markdown exposure stops mattering. Only the publish step
> of the deploy workflow changes; everything else in this repo is identical.

---

## The preview passphrase

The passphrase lives in exactly one place: the **`PREVIEW_GATE_PASSPHRASE`**
Actions secret on `codeyam-ai/harvardintech`. It is shared privately — through the
password manager, never in this repo, its docs, chat or email.

```bash
gh secret set PREVIEW_GATE_PASSPHRASE -R codeyam-ai/harvardintech
```

- **There is no default.** A gated build without the secret fails with a message
  naming it, rather than shipping a gate anyone can open. Create the secret
  before the first deploy that carries this rule.
- The site's gate reads it at build time. The two raw `public/` pages with their
  own gate (`review/index.html` and `donor-network.html`) carry a
  `__PREVIEW_GATE_PASSPHRASE__` placeholder that the build fills in.
- Under `astro dev` those two pages are served unfilled, so locally the
  placeholder itself unlocks them. The site's own gate is off in dev.
- **Rotating** = set a new secret value, re-run the deploy, send the new value to
  reviewers. The passphrase used until September 2026 is in git history, so it
  must never come back.
