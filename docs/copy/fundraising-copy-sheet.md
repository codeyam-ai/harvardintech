# /sponsor copy sheet — DRAFT for Nicole and Ben

**Status (2026-12-02): draft, not final.** The "Draft" column below was written
from what we already had: the old /sponsor wording, the partnership levels in
the CMS, and the facts and voice of the approved /donate copy. It is already on
the hidden /sponsor page, so you can read it in place. The page is still
unlisted: not in search, not in the sitemap, not in the menu, and nothing on the
site links to it.

/donate is not in this sheet. Its copy shipped with the 2026-11-30 relaunch.

How to use it: put your wording in the **Final** column, or write "keep" to keep
the draft as it is. A blank Final cell means "keep the draft", never "make this
empty". Then hand the sheet back and it gets applied in one pass.

## Decisions needed from Nicole/Ben

1. **Does /sponsor ship?** If so, when? The page stays hidden until you say so.
2. **Show "Ways to partner"?** The four partnership levels (draft wording below)
   were hidden at launch because they were not ready to show a prospective
   sponsor. Bring them back, rework them, or keep the page as a "start a
   conversation" page with no levels?
3. **How do visitors find the page?** At launch, the homepage's three sponsor
   cards and its "Sponsor or host" button were removed (wording at the bottom of
   this sheet). Bring them back as they were, reword them, or link some other
   way (for example a "Get involved" menu with Volunteer and Sponsor)?
4. **Where do inquiries go?** There is no sponsorship form yet. Until there is
   one, the button reads "Email us about sponsorship" (or "Message us on
   LinkedIn" if no email is set). Is a Google Form coming, and what is its link?
5. **Harvard Alumni Association wording.** Does the HAA require specific wording
   for a Shared Interest Group on this page? (This was an open question for Ben
   from 2026-09-16.) The disclaimer may be reworded, but it must still say that
   contributions are not gifts to Harvard University.
6. **Does sponsorship money go through Do Good Points Foundation** (the fiscal
   sponsor named on /donate)? If so, do we say so here? The draft says nothing
   about tax treatment on purpose. Sponsorships are usually not tax-deductible
   gifts, so check before adding anything.
7. **Fix the "See partnership levels" link.** While no partners are listed, the
   partner box shows a "See partnership levels" link. That section is hidden
   (decision 2), so the link currently goes nowhere. If the levels stay hidden,
   the link should come out. This is a code change, not copy.
8. **The numbers.** The draft uses the /donate figures: since 2013, 150+ events,
   10,000+ attendees. The newsletter (8,500+) and WhatsApp (825+) figures appear
   only in the hidden levels. Confirm they are still current.

## What's on the page now (visible)

Shown in page order. "Phone" is how the line fits at 390 px wide.

| Where on the page | Source (file → field) | Old text | Draft (on the page now) | Final | Limits |
|---|---|---|---|---|---|
| Opening block, small label above the headline | `src/content/sponsorPage/sponsor.md` → `kicker` | Partner with us | *(unchanged)* Partner with us | | One short line. |
| Opening block, headline | `sponsor.md` → `headline` | Reach the Harvard alumni building in tech. | Partner with the Harvard alumni building what comes next. | | Big serif text. Keep it under about 60 characters, or it runs to 4+ lines on a phone. |
| Opening block, paragraph | `sponsor.md` → `intro` | Harvard Alumni in Tech is a volunteer-led community of founders, operators, investors, and technologists across four city chapters and growing, plus a global community. Sponsorship is what turns a volunteer calendar into consistent programming — and it puts your organization in the room with the people building what comes next. | Since 2013, Harvard Alumni in Tech has brought founders, operators, investors, and technologists together at more than 150 events for over 10,000 attendees, in four city chapters and a global community online. We are volunteer-led, so partners are what turn a volunteer calendar into consistent programming — and they meet the people shaping technology in the room where it happens. | | One paragraph. Keep it about this length; much longer pushes the photo below the fold on a phone. Keep the chapter count spelled out ("four city chapters"): a site test checks it matches the number of active chapters. |
| Opening block, photo | `sponsor.md` → `heroImage` | SF event room photo | *(unchanged)* | | Nicole's resized photos (Drive folder from 2026-09-16) were to replace this. Not copy, but still open. |
| Partner wall, heading | `sponsor.md` → `wallTitle` | Our partners | *(unchanged)* Our partners | | |
| Partner wall, small label and box heading | set in code | THANK YOU · No partners listed yet. | *(unchanged)* | | Ask if you want these changed. |
| Partner wall, buttons in the empty box | set in code | Become a partner · See partnership levels | *(unchanged)* | | "See partnership levels" points at the hidden levels. See decision 7. |
| Partner wall, shown while no partners are listed | `sponsor.md` → `wallEmptyMessage` | We are lining up partners for the year ahead. If you would like your organization to be the first one listed here, we would love to talk. | Our partner program opens this year. Be among the first organizations listed here, alongside the alumni community you help bring together. | | One or two sentences. Disappears once the first partner is added in the CMS. |
| Get in touch, heading | `sponsor.md` → `inquiryTitle` | Start a conversation | *(unchanged)* Start a conversation | | The small "Get in touch" label above it is fixed in the code. Ask if you want it changed. |
| Get in touch, paragraph | `sponsor.md` → `inquiryBody` | Tell us a little about what you have in mind and we will come back to you with what it would take. There is no minimum, and no obligation to decide anything on the first call. | Host an evening in your space, back a city chapter, or support the whole community — tell us what you have in mind and we will come back with options sized to it. There is no minimum, and no commitment on the first call. | | One paragraph. |
| Get in touch, button | set in code from the form link (decision 4) | Email us about sponsorship | *(unchanged)* | | Becomes the embedded form once a form link exists. |
| Get in touch, small print | `sponsor.md` → `disclaimer` | Harvard Alumni in Tech is a Shared Interest Group of the Harvard Alumni Association. It is independently governed and financed. Contributions and sponsorships support Harvard Alumni in Tech and are not gifts to Harvard University. | *(unchanged, see decision 5)* | | **Required:** must still say contributions are not gifts to Harvard University. |
| Search and share snippet (not on the page) | `src/pages/sponsor.astro` → `description` | Partner with Harvard Alumni in Tech. Sponsor an event, back a city chapter, or host us in your space — and reach the Harvard alumni building in tech. | Partner with Harvard Alumni in Tech. Host an evening, back a city chapter, or support the global community — and meet the Harvard alumni building what comes next. | | About 155 characters max, or Google cuts it off. |

Every `sponsor.md` field has a twin with the same name in `src/data/sponsorPage.json`.
Both are updated together.

## "Ways to partner" — hidden (see decision 2)

These are in the CMS (`src/content/sponsorLevels/*.md`) but not shown. The
draft keeps the current wording. Rewrite only if you decide to show them.

| Level | Field | Current text | Final | Limits |
|---|---|---|---|---|
| Section | `sponsor.md` → `levelsTitle` | Ways to partner | | |
| Section | `sponsor.md` → `levelsIntro` | Every partnership is scoped to what it underwrites, so we can size it to a single evening or a full year. Tell us what you have in mind and we will put real numbers against it. | | |
| Chapter Partner | `chapter.md` → `summary` | Back one city's calendar for the year — San Francisco, New York, London or Boston. | | Cards sit side by side on desktop. Keep summaries to 1–2 lines. |
| Chapter Partner | `benefits` | Recognition at every event that chapter runs, and on its chapter page · Introductions to that city's chapter leads and their alumni network · A speaking or panel slot at a chapter event during the year · First look at the chapter's calendar before it is announced · Or back the global community instead, if no one city is the right fit | | One line each. Adding or removing a bullet changes card heights. |
| Global Community Partner | `global.md` → `summary` | Back the community that has no address — the newsletter, the WhatsApp network and the global calls. | | |
| Global Community Partner | `benefits` | Recognition in the newsletter, which reaches 8,500+ alumni in tech · Recognition in the global WhatsApp community, 825+ alumni and growing · Sponsor the AI community's regular global calls for the year · Reaches the alumni who are outside our chapter cities — which is most of them | | Numbers: see decision 8. |
| Event Partner | `event.md` → `summary` | Sponsor a single event — a panel, a founder dinner, a mixer. | | |
| Event Partner | `benefits` | Recognition in the event listing, on the night, and in the follow-up · The chance to open or close the event with a short welcome · Attendee-facing presence on the night, from signage to a table · The single easiest way to start — most partnerships begin here | | |
| Community Partner | `community.md` → `summary` | Support us in kind: host us in your space, send a speaker, or share what you are hiring for. | | |
| Community Partner | `benefits` | Host an event in your office and meet the community on your own ground · Put a leader from your team on a panel or in a fireside conversation · Share open roles with a network of alumni technologists · No budget required — this is how a lot of our best partnerships start | | |

Level names (Chapter Partner, etc.) can be reworded. The file names behind them
are not copy: the partner wall uses them to group partners.

## Homepage links — return with the relaunch (see decision 3)

Removed on 2026-11-16 when /sponsor was hidden. Listed so the wording is ready.
Nothing here is applied until the page ships.

| Where | Wording before launch | Final |
|---|---|---|
| "Support us" cards (homepage), card 1 | Sponsor an event — Start a conversation → | |
| "Support us" cards, card 2 | Host us in your space — Start a conversation → | |
| "Support us" cards, card 3 | Share job opportunities — Start a conversation → | |
| "Get involved" band, second button | Sponsor or host | |
