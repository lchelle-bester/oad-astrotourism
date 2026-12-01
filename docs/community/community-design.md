# Community page: design record (Phase 13, 1 Dec 2026)

Address: `/resources/community/` (already in the nav and the footer). Mock-ups by L'chelle: `Chosen, desktop@1x.png` and `Chosen, phone@1x.png` in this folder.

## What the page is

Five bands: the top (title, introduction, Discord button, a photo on the right, across the top on a phone), Why join (paragraph, a big figure, five reasons), Live sessions (navy band: how sessions work and three steps to join), Community sessions (an Upcoming box and the past sessions with links to their news posts), and a teal closing band with the Discord button again.

## Where the content comes from

One Sanity document, "Community page" (Pages folder in the Studio), holds the editors' wording, the photo, the Discord invite link, the figure (with a source that is never shown), the reasons, the three steps, the sessions list and the closing band. The title, the section headings and labels, the step numbers and the words "Upcoming" and "Past sessions" are fixed in `build/community.js`, as on the other pages.

Sessions (L'chelle's choice, 1 Dec 2026): a list in that document. Each has a date, a place (Discord, Zoom, Online or In person), a title, one line, and an optional link to a news post (picked from a dropdown) or a web address, with optional link words ("Read the event post" if empty). At every build the page compares each date with the day: today or later goes under Upcoming (soonest first), earlier under Past sessions (newest first). With nothing upcoming, the box shows the editors' "No sessions are scheduled right now." line. A session therefore moves from Upcoming to Past on the first rebuild after its day (until the Sanity webhook exists, that means the next deploy).

## Facts checked (1 Dec 2026)

- Discord invite: `https://discord.gg/QTeSbEteCM`, the only Discord link on OAD's live community page. The SDGs session post also contains an older invite (`discord.gg/7U44dAHaGD`), not used.
- 150+: the news post "Building a Global Astrotourism Community of Practice Through Astronomy for Development" (16 Jul 2026) says more than 150 participants from Africa, Asia, Europe, the Middle East and Latin America joined the Community Exchange 2026. OAD's community page itself gives no number.
- 27 May 2026, the Community Exchange: online, case studies from India, Greece and South Africa (its news post). "Read what came out of it" links to the July post above.
- 16 Oct 2025: the first live Community of Practice session, on Discord, on Astrotourism and the SDGs, with Cuauhtémoc Méndez Rosas of TRIBU cultura astronómica. The "not a webinar, a conversation" line and the three joining steps come from its post.
- 22 Oct 2025: Dr John Goldsmith, "Astrophotography Inspiring a Creative World". This was an Astro4Dev Full Moon Mashup with Zoom registration, not a Discord Community of Practice session. The mock-up said Discord; L'chelle chose to keep it, marked Zoom.
- The five reasons are OAD's own "Why join our CoP?" list (Networking, Resource Access, Collaboration, Learning Opportunities, Stay Updated), reworded in the mock-up. The Night Sky Tourism Quick Guide is named there but not linked anywhere on OAD's page.

## Claude's choices where the mock-ups were silent

- The Discord buttons are as wide as their words on phones (the phone mock-up has them full width; L'chelle chose this for the Online course page).
- On desktop a dark shade sits under the text column and fades out just after it, so the words stay readable over any photo at any width (between 920 and 1100px the photo reaches under the words).
- The photo's credit, when entered, sits on a small dark backing at the bottom right.
- An upcoming session is shown as a card in the Upcoming box: date and place, title, line, and its link (for example registration).

## For Ram and Joy

- The photo in the mock-up (two people with mugs under a projected Moon): where it is from, and the agreement of the people in it.
- That the Goldsmith talk is listed as a community session.
- Which Discord invite is current (the page uses the one on OAD's live page).
- The Night Sky Tourism Quick Guide: if it exists as a file, it could be linked.
