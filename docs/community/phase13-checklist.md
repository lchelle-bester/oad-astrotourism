# Phase 13 checklist: Community page (1 Dec 2026)

## A. What Claude ran (headless Chrome and Node, 2 Dec 2026, on the REAL published page with L'chelle's photo)

All passing after the fixes below.

- **Content against the real Sanity document and the real news posts:** the page is published with no draft waiting; the Discord invite is the one on OAD's live page; the three sessions have the right dates and places (the Goldsmith talk is on 22 Oct 2025 and marked Zoom, the SDGs session 16 Oct 2025 on Discord, the Exchange 27 May 2026); each links to a published news post published within 90 days of its date; the figure has its never-shown source, link and date; today there are 0 upcoming and 3 past sessions.
- **Earlier stand-in tests (20):** sorting by date, today counts as upcoming and moves to past the next day, the empty Upcoming box, bad entries stop the build with a clear message, hostile text stays as text.
- **Structure:** one h1, no skipped heading levels, no duplicate ids, every section labelled, every link named, title, description, canonical, og tags, language and skip link, header marks Resources and Community as current, every link to this site exists, no dashes or placeholder words in the page text.
- **Contrast:** every text line below the top band passes at 12 widths from 1920 to 320 (52 lines, lowest 7.61:1). The top band (title, introduction, credit, header and strip links) measured on the real photo's pixels at 1920, 1440, 1024, 920, 390 and 320: all pass.
- **Layout:** no sideways scroll at 12 widths and at the 200%, 250% and 400% zoom widths; nothing clipped with loosened text spacing (WCAG 1.4.12) at 1440, 768 and 390; buttons at least 44px tall and every link at least 24px tall.
- **Keyboard and settings:** real Tab presses reach the Discord button, the three session links and the last button, each with a visible ring; JavaScript off (all five links and the full text are there); reduced motion; forced colours (text and button stay readable).
- **Privacy and weight:** before any click the page contacts only this site (nothing from Discord or any third party); about 470 KB at 390px and 610 KB at 1440px (uncompressed, local); on Slow 4G (1.6 Mbps, 150 ms) first paint is about 3.6 s at 390px with a 4x slower CPU and about 3.6 s at 1440px, the same as the Online course page. The 245 KB stylesheet is what blocks the first paint on every page (Netlify compresses it); no page-weight budget is set yet.
- **Joins between the coloured bands:** scanned at 11 widths and pixel densities (1 to 3), 44 edges: no light or foreign colour shows at any join (only one-pixel anti-aliased blends).
- **No secrets** in the new files; the Studio schema validates; a plain build with the page unpublished leaves it out cleanly.

### Found and fixed by these checks

1. Over the real photo, the "Projects and impact" button in the header measured 4.32:1 at 1440px (the borrowed test photo had hidden this): the shade at the top of the photo is deeper behind the header, now 7.2:1 or better at six sizes.
2. The three "Read the event post" links were 21px tall, under the 24px target size (WCAG 2.5.8): 4px of padding above and below.
3. (Earlier, with the stand-in photo) the title and introduction over the photo between 920 and 1024px, and the photo credit on phones: dark shade under the text column and a backing behind the credit.

## B. What only you can do

1. From the `studio` folder: `npx sanity exec scripts/fill-community-page.js --with-user-token` (dry run), then `$env:WRITE=1; npx sanity exec scripts/fill-community-page.js --with-user-token`.
2. In the Studio, Pages, Community page: upload the photo with alt text (and a credit if known), drag the hotspot onto the people, publish.
3. `node build/build.js`, Live Server, `/resources/community/` at desktop width and on a phone.
4. Check the look, a real phone, and a screen reader.

## C. For Ram and Joy

See the design record: the photo and consent, the Goldsmith talk, the Discord invite, the Quick Guide.

## Not run

A real screen reader (Narrator or NVDA), Firefox and Safari, real phones, a real high-contrast theme, a clean-copy Netlify build, and judging the look. Content for you: the photo's alt text reads "Two people sitting having coffee"; it is accurate but thin, and a fuller one would help (for example the mugs, blankets and the projected Moon surface behind them); the photo has no credit entered.
