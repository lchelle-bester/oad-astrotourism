# Phase 13 checklist: Community page (1 Dec 2026)

## A. What Claude ran (headless Chrome and Node, all passing)

Run with a stand-in Sanity answer (nothing written to Sanity) holding the fill script's wording; the photo was borrowed from the Online course page only to test the layout.

- 20 content tests on `build/community.js`: past sessions newest first; a session dated today is Upcoming and moves to Past the next day; the empty Upcoming box; news post links go to our own article pages (`/news/<address>/`); own link words or "Read the event post"; each link names its session for screen readers; both Discord buttons go to the invite and say they open Discord; an upcoming outside link says it opens another site; no sessions at all; a bad web address, fewer than three reasons and a broken Discord link each stop the build with a clear message; hostile markup and a typed `{{placeholder}}` stay as text.
- Browser: one h1, no skipped heading levels, no duplicate ids, every section labelled, every link named, the photo has alt text, the header marks Resources and Community as current, every link to this site exists; no sideways scroll and every text line below the top band passes contrast (52 lines, lowest 7.61:1) at 12 widths from 1920 to 320; the top band measured on the real photo pixels at 1920, 1440, 1024, 920, 390 and 320, every line passes after three fixes (the credit 11.7:1 or better inside its backing); real Tab presses reach the Discord button, the three session links and the last button, each with a visible ring; reduced motion; no console errors.
- The Studio schema validates; the fill script's dry run finds all three news posts.

## B. What only you can do

1. From the `studio` folder: `npx sanity exec scripts/fill-community-page.js --with-user-token` (dry run), then `$env:WRITE=1; npx sanity exec scripts/fill-community-page.js --with-user-token`.
2. In the Studio, Pages, Community page: upload the photo with alt text (and a credit if known), drag the hotspot onto the people, publish.
3. `node build/build.js`, Live Server, `/resources/community/` at desktop width and on a phone.
4. Check the look, a real phone, and a screen reader.

## C. For Ram and Joy

See the design record: the photo and consent, the Goldsmith talk, the Discord invite, the Quick Guide.

## Not run

The page with the real photo, a real screen reader, Firefox and Safari, real devices, Slow 4G.
