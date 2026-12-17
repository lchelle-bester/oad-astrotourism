# OAD Astrotourism site

The astrotourism subdomain of the IAU Office of Astronomy for Development (OAD): https://astrotourism.astro4dev.org.
It is a proof of concept for rebuilding the main OAD site (https://astro4dev.org), so everything is built as a reusable template.
The full plan is the "Astrotourism Site Plan" Google Doc (shared with Ram and Joy, who are commenting on it). Brand rules come from `Corporate_Identity_2021.pdf`.

## About me and how to work with me

- I'm L'chelle, an engineering student. I know C and Java and I'm new to web development. I'm doing this unpaid, alongside exams (finished mid-November).
- **Teach me as we go.** Explain what you change and why, in plain language. Introduce new concepts one at a time.
- **I make the design decisions.** When there is a real choice, give me 2 or 3 options with trade-offs and let me choose. Never decide for me and then present it as done.
- **Verify before you state.** Check claims against the live site, the real documents or the actual file before saying them as fact. If you haven't checked, say so. Never invent figures, links, quotes or project details.
- **Work in small steps.** One section or fix at a time. Don't rewrite files wholesale.
- **Respect my edits.** I edit files myself. Always read the current file before changing it.
- **Check the site plan, not just the live site.** When deciding what to link to or build, evaluate against the site plan's structure (the pages that will exist), not only the pages on the current live site.
- **Debug by elimination.** Confirm the cause before fixing, and change one thing at a time.
- After each change, tell me what to check in the browser and suggest a commit message. Check what is really in a commit (`git show`) rather than trusting the message.
- Writing style: no em dashes (or en dashes), and nothing that reads as AI-written. This applies to the site copy, comments in code, commit messages and anything I might send to Ram or Joy.
- I'm on Windows, using VS Code, PowerShell, Live Server and Git.

## People and timeline

- **Ram (Ramasamy Venugopal) and Joy (Joyful Mdhluli)** run OAD's comms and website. They are the content owners and sign off on structure, design and what content stays. Joy is the astrotourism contact. Their comments on the site plan doc are the record of what they have agreed.
- The sitemap was signed off by Ram and Joy (about 17 Oct 2026). There is no mood board. Nothing structural gets built that they haven't seen.
- Exams end mid-November. Target: finished by the end of the year, live by January.
- OAD's office is closed about 21 December to 4 January, so anything needing their input or review must be done before then.
- OAD's big event is 15 February at NEX.
- Current OAD site: self-hosted WordPress, updated by hand by Ram and Joy. Domain from Network Solutions, DNS/hosting through IntelyHost.

## Tech setup

**Stack: plain HTML, CSS and JavaScript.** No front-end framework. A small Node script pulls content from Sanity at build time (agreed 12 Oct 2026, see Sanity rules). What is already decided:

- A custom-built static site, not WordPress. No plugins, no database on the public server.
- **Sanity is a hard requirement.** It is the CMS, so Ram and Joy can edit content without touching code. Every piece of content that OAD staff may need to change must live in Sanity, never be hard-coded into the HTML. Reviews before publishing by the other person are wanted.
- **The Impact page map is a plain SVG map, not MapLibre** (decided 21 Nov 2026, see the decisions log): a drawing of the land made by `build/make-world-map.js` from Natural Earth, with one button per country. **MapLibre GL JS** with **OpenFreeMap** tiles (open source, no account, no API key, no usage cap) is still the choice if a zoomable map is ever wanted. Do not use Mapbox or Google Maps.
- The concept homepage (plain HTML/CSS/JS, deployed on Netlify at oad-iau.netlify.app, code on GitHub) is the starting point for look and feel.
- Hosting and deploy: the demo is on Netlify via GitHub (Netlify runs the build script and publishes `dist/`; Node version pinned in `netlify.toml`). The live site goes on IntelliHost, built by GitHub Actions (`.github/workflows/deploy.yml`) and uploaded over FTPS (decided Dec 2026). The Netlify notes below apply to the demo only.

### Sanity rules

- **Account timing.** Create the Sanity account and project in Phase 0, before any hero code is written, so that the hero's text and image are designed as Sanity fields from the start instead of being hard-coded and moved later. Creating a project needs a free account (I'll sign up myself, with my own login, and then invite Ram and Joy as editors). Node.js must be installed on my machine for the Sanity tooling, so check with `node -v` first.
- **Free plan limits** (read from sanity.io/pricing on 10 Oct 2026, recheck before relying on them): 20 seats, 2 datasets (public only), 250k API requests a month, 1 million CDN requests a month, 100 GB asset storage, 100 GB bandwidth a month, and no way to buy extra on Free.
- **Public dataset.** Because free datasets are public, treat everything in Sanity as readable by anyone. Never store private data there (for example personal details of survey respondents).
- **Content model first.** Before building a section, agree its Sanity schema with me (which fields, which are required, what the editor sees). Typical types: hero, project or initiative (with location, country, year, category), resource card (with who it is for), news post, impact figure, case study, partner logo, site settings (contact details, social links).
- **Digital assets.** Everything an editor may swap goes through Sanity: photos, resource downloads (PDFs), partner logos. Use the Sanity image type with a **required alt text field**, and load images through Sanity's image CDN URLs with width and format parameters so pages stay light. Fixed brand and design files live in the repo instead: the OAD logo files, decorative SVG motifs and icons. The hero video lives in the repo (decided, see decisions log), not in Sanity.
- **Never commit secrets.** Sanity project ID and dataset name are not secret. API tokens are. Tokens go in a `.env` file that `.gitignore` excludes. Read-only public content needs no token.
- **How content reaches the page: at build time (decided 12 Oct 2026).** `build/build.js` fetches published content from Sanity's query API (public dataset, no token) and writes it into the HTML before anyone visits. When an editor publishes, a Sanity webhook POSTs to a Netlify build hook, which rebuilds and redeploys. Free Sanity plan allows 2 webhooks, so use at most one for this. Chosen for speed, search and screen readers, and because the hero must never be blank on a slow connection.
- **Escape everything** that comes from Sanity before it goes into HTML, even though editors are trusted.
- **Browser loading is only for interactive parts** (map, filterable directory), where JavaScript is needed anyway. Add the site's addresses to Sanity's CORS origins when that starts.
- **Review gate.** The plan wants a second person to review before updates go live. Build-time deploys give a place to add that gate. What Sanity's free plan offers for review workflows has not been checked.
- **Images from Sanity.** Downloaded at build time and served from this site, not linked to Sanity's image CDN (decided 27 Oct 2026, first used for the pillar photos).

### Repo and GitHub

- Code lives in a GitHub repository, with Netlify deploying from it. Keep `.gitignore` for `node_modules`, `.env`, `dist/` and the full-size originals folder.
- Commit small, one change per commit, with a message that says what changed and why.
- The repo is public, so nothing secret is ever committed, not even briefly.
- Netlify free plan: 300 credits a month, 15 per production deploy (every push to main), hard limit that pauses all sites when used up (checked in Netlify's docs, 24 Oct 2026). Commit freely, preview locally, and push to main as rarely as possible: only when the live site needs updating. Never push without me asking.

### Folder structure

The website and the Sanity Studio are kept apart. `site/` is the source we edit. The build script turns it into `dist/`, and Netlify publishes only `dist/` (set in `netlify.toml`), so the Studio is never part of the public site.

```
oad-astrotourism/
├── CLAUDE.md
├── .gitignore
├── netlify.toml          build command runs build/build.js, publish = "dist", Node version pinned
├── credits.md            source and licence of every image, video and font
├── build/
│   └── build.js          fetches content from Sanity, fills the templates, copies site/ to dist/
├── studio/               Sanity Studio (JavaScript)
├── site/                 source for the public website (templates with placeholders)
│   ├── index.html
│   ├── 404.html          shown by Netlify at any address with no page
│   ├── partials/         shared pieces inserted with {{> name}}, e.g. header.html (not copied to dist/)
│   ├── css/styles.css    design tokens at the top, sections numbered in comments
│   ├── js/main.js
│   └── assets/           images/, video/, fonts/ (fixed brand files, hero video and poster)
└── dist/                 generated by the build, never edited, git-ignored
```

To preview locally: run `node build/build.js`, then start Live Server ("Go Live"). `.vscode/settings.json` makes Live Server serve `dist/` as the site root, so paths starting with `/` work. All paths in pages start with `/` so they work at any address. Live Server does not show `404.html` for missing addresses; Netlify does.

Keep `credits.md` listing the source and licence of every image, video and font. Full-size originals live outside the site folder and out of git. Resize photos to about 1200px wide and under 250 KB before use.

## Design brief

**Brand palette** (from the 2021 Corporate Identity document, hex values checked against the PDF). Define all of them as CSS variables in `:root`. Contrast ratios were calculated, not guessed.

| Colour | Hex | Contrast | Role |
|---|---|---|---|
| Deep navy | `#1e3551` | white on it 12.5:1 | Primary dark background |
| Sand | `#d9b487` | 6.4:1 on navy | Accent, OK as text on navy |
| Yellow | `#f9c434` | 7.7:1 on navy | Accent, buttons, key figures |
| Terracotta | `#af5a4c` | white on it 4.8:1 | Blocks and panels. As text on navy only 2.6:1, so never |
| Sage | `#72896b` | white on it **3.8:1** | Large text and graphics only. Fails AA for normal text |
| Deep teal | `#1a524b` | white on it 8.9:1 | Blocks and panels. As text on navy only 1.4:1, so never |

- The identity document allows screening each colour to 75%, 50% and 25% for tints, backgrounds and dividers.
- Navy text on sand is 6.4:1 and on yellow 7.7:1, so those work for buttons.
- The site plan says white text on terracotta, sage and teal blocks. Sage fails for normal text, so that needs a decision (see Open decisions).
- Re-check contrast whenever a new colour pairing is introduced. Minimum 4.5:1 for normal text, 3:1 for large text and UI components.

**Typography.** Headings in Overpass 600 (changed from Space Grotesk on 9 Dec 2026, see decisions log), body in Barlow 400 and 600. Both are open-licence (SIL OFL) and self-hosted in `site/assets/fonts/`, so visitors' browsers never contact Google. Only load weights that are used. The brand font, DIN 2014, is available to OAD through its Adobe Fonts kit, but we are not using it for now (see decisions log). The live OAD sites actually render headings in Lato, checked in the browser on 11 Oct 2026.

**Look and feel.** Same sky-and-awe spirit as the concept homepage (spacex.com style simplicity, charity: water's real people), with night-sky video in the hero. Restraint: one idea per screen, minimal text, lots of space. Motion only when it helps tell the story. At most one video.

**Relationship to the main OAD site.** This site should feel like an extension of the main OAD site, but visitors must be able to tell it is a different site and not get confused between the two. Until the main site is rebuilt, the concept homepage (oad-iau.netlify.app) is the reference. Share the skeleton: headings in a bold sans (Overpass here, Space Grotesk on the concept site), left-aligned hero, sky video, the same header and card patterns, restraint and space. Distinguish through three things, all agreed on 12 Oct 2026: the astrotourism palette, the imagery (a different video clip, which I am sourcing), and an "Astrotourism" name beside the OAD logo.

**Brand constraints**
- The OAD logo is never changed, recoloured or redrawn. Official files only.
- Show the "Part of the IAU Office of Astronomy for Development" link home in the header and the footer, both linking to astro4dev.org. (The plan's third place, the About section, no longer exists.)
- Logo source files are in the Google Drive folder "OAD Logo" (inside the astro-tourism photos drive). They are PNG and JPG only, no SVG. Use the official files unaltered, and confirm which one has light text for dark backgrounds before using it. The "04_OAD_full_transparent" file also contains partner logos (DSI, NRF, SAAO), so it suits a footer partner band, not the header.
- Same typefaces and logo treatment as the main OAD site. Astrotourism takes its own emphasis from within the official palette.

## Structure (from the signed-off site plan, see docs/)

A PDF copy of the site plan is kept in `docs/` but not committed, because it contains Ram's and Joy's email addresses and the repo is public.

Organised by audience, not department. Nothing important more than two clicks deep.

- **Audiences:** A) people starting an initiative, B) the tourism industry, C) funders, policymakers and partners.
- **Sections:** Home, Resources (one page at /resources/, plus the Online course and Community pages), Projects and impact, News. There is no About page (removed 29 Oct 2026) and no Get funding page (removed 8 Dec 2026, the Astrotourism Fund no longer exists), see decisions log.
- **Homepage order:** hero, the case (statistics), the four pillars (six until 6 Nov 2026) as clickable cards, proof, news and updates, get involved, footer. "Three paths" was cut on 29 Oct 2026 (see decisions log).
- **Interactive pieces:** map of funded projects (a section of the Impact page, not a page of its own, 20 Nov 2026), searchable and filterable project directory (country, category, year), resource chooser, clickable pillars.
- **Removed:** the Team page (one OAD-wide team page instead, Joy's details go on the contact page).
- **Theory of Change:** rebuilt as a real page, with the diagram downloadable and a text equivalent.

## Content and data rules

- The site holds only relevant, current content. It is not a Drive for everything OAD has ever done. When in doubt, ask Ram and Joy whether something stays.
- Every project and initiative is structured data with a location, stored in Sanity, so the map, directory and any later ideas all read from one source.
- Statistics must trace to a source. Checked so far (see decisions log): 8 in 10 under light-polluted skies (Falchi et al. 2016), 62% of travellers considering darker sky destinations (Booking.com, 2024), $2.2bn astro tourism market in 2025 (Growth Market Reports, a commercial estimate; Joy to see before launch). Proof headline figure: shown as "€111,000+ across 17 countries" (L'chelle's choice, 29 Oct 2026), which no single source says: OAD's Impact page (copied 28 Oct 2026) says around €111,000 across 14 countries, Joy's June 2026 paper says over €100,000 across 17 countries. Joy to confirm once the homepage is built. Still to verify: five case studies, seven guidelines. Check each one before it goes on a page and record the source.
- The funded-projects data is NOT the spreadsheet any more (`Astrotourism Funded Projects.xlsx` is unusable: one comma-separated cell per row, long summaries split across rows, about 15 records of which 7 parse cleanly, damaged text). The source is the public table at https://astro4dev.org/projects-search/ (20 projects tagged astrotourism, checked 10 Nov 2026), read by an importer and then edited only in Sanity (decided 10 Nov 2026, see Phase 8). Never import survey contact details (names, emails, phones) into Sanity. The exception is the contact person (name and email only) that OAD already shows on each project's own astro4dev.org page: Ram and Joy agreed on 11 Nov 2026 that it can be shown on the project pages.
- Project copy from OAD's existing site is their writing. Don't paraphrase it in ways that change meaning. Text does not need approval before it is written into the site: flag what changed and Ram and Joy review it afterwards (decided 12 Oct 2026).
- Consent: get OAD's confirmation before using named people or photos.

## Accessibility, performance, privacy

- Standard: **WCAG 2.2 Level AA**, built into the markup. No accessibility overlay widget. One known exception: the hero video has no pause control (see decisions log).
- Semantic HTML (real headings, lists, buttons, landmarks). Full keyboard use with a visible focus indicator. Skip-to-content link. Works at 200% zoom.
- Alt text on every meaningful image, decorative images marked so screen readers skip them. Text rather than pictures of text.
- Respect `prefers-reduced-motion`. Forms have proper labels and announce errors, not only with colour.
- Performance is an accessibility issue: much of the audience is on slow or expensive mobile data. Compress images, keep page weight and scripts minimal, test on a throttled connection. Set a page-weight budget once the stack is chosen.
- Test every change at desktop width and 390px (phone).
- Privacy (GDPR and POPIA): no reCAPTCHA. Use a honeypot field plus rate limiting for forms. Keep third-party scripts to a minimum and say what each one is before adding it.

## Open decisions (mine to make, bring options when we reach them)

1. **White text on sage.** Fails AA at normal size. Options: use large text only, darken sage, or put navy text on a light sage tint.
2. **Resource chooser.** Planned but needs Ram and Joy to say who each resource is for.
3. **Scope.** Whether to narrow the scope or take on the content restructure fully, now the job includes moving project data out of Drive folders and spreadsheets into Sanity.
4. **Order of the phases after the hero.** See Build phases.
5. **Hero button.** None for now. Add one once the rest of the site exists and we know what to link to, judged against the site plan structure. The fund is gone (8 Dec 2026), so an "Apply" button is no longer a candidate.
6. **Rebuild cost of Sanity edits.** Each Sanity publish triggers a Netlify deploy (15 credits), so the free plan allows only about 20 deploys a month in total. Must be solved before Ram and Joy edit regularly: a paid Netlify plan, OAD paying, batching rebuilds, or another host (limits not yet checked). When the webhook is made, it must fire for every document type, including news posts (no type filter).
7. **Landscape phone layout.** Phones held sideways show only sky on the first screen. Left as is for now (24 Oct 2026); a compact desktop-style layout sized by height is the likely fix.

## Build phases

**One phase at a time.** Finish, review and commit a phase before starting the next. Don't start building ahead, and don't touch sections that belong to a later phase. At the start of each phase: state what it includes, what Sanity content it needs, and what decisions I need to make. At the end: a checklist of what to test (desktop, 390px, keyboard, reduced motion, contrast) before it counts as done.

- **Phase 0, setup.** Git repo on GitHub, folder structure, `.gitignore`, `credits.md`, design tokens (colours and fonts) in CSS, Sanity account and project, Netlify connected.
- **Phase 1, hero.** Header with the ‘Part of OAD’ link home, night-sky video, headline, subheading and affiliation line. No hero button for now.
- **Phase 2 onwards.** Order to be agreed with me one phase at a time, following the homepage order in the structure above (the case, the four pillars, proof, news, get involved, footer), then the inner pages.

## Current state (17 Dec 2026)

Every page of the signed-off site plan that is still wanted is built, from the data in Sanity: the homepage (hero, the case, the four pillars, proof, news, footer), the News list and article pages, the project directory and project pages, Theory of Change, Impact (with the map), Online course, Community, Guides and toolkit (/resources/) and the Global Survey Report. The detail of each phase is in `docs/project-history.md` (phases 0 to 6) and `docs/decisions-log.md` (everything since, with the reasons).

Hosting: the demo is on Netlify (https://astrotourism.netlify.app, kept as it is). The live site is going to IntelliHost at https://astrotourism.astro4dev.org, built by GitHub Actions (`.github/workflows/deploy.yml`: it runs `node build/build.js` with `SITE_URL` set, then uploads `dist/` over FTPS; it starts by hand or when Sanity publishes, through a `sanity-publish` repository dispatch). It is still a dry run to `./test/`: change `dry-run` and `server-dir` when IntelliHost is ready. `site/.htaccess` (404 page, compression, caching) is for that Apache server and was not tested on it. The build also writes `sitemap.xml` and `robots.txt`.

Checks run 17 Dec 2026 (repo audit, results in the decisions log): no broken internal links, no images without alt text, every page has one h1, a title and a language. Still to do before launch: check that a Sanity webhook really sends `sanity-publish` to GitHub (the workflow listens for it; not checked whether the webhook exists; open decision 6 now means GitHub Actions minutes and upload time, not Netlify credits), run `studio/scripts/remove-impact-figure-places.js` (the 14 Impact figures still hold an old `place` value), and the review items for Ram and Joy listed in the decisions log.

## Decisions log

The log (every decision with its date and reason, newest last) is in `docs/decisions-log.md`. Read it when a question is about why something is the way it is, and add a dated entry at the END of that file whenever a decision is made. It is not loaded here because it is far larger than the rest of this file.

## Known gotchas (carried over from the concept build)

- Removing HTML that JS depends on breaks the JS silently. Check the browser Console (F12), and clean up the JS when you remove an element.
- `overflow: hidden` on any ancestor silently stops `position: sticky` working.
- A solid `background-color` on a section hides a shared background behind it.
- Chrome effects that blur or blend over playing video (such as `backdrop-filter`) can cause jitter on Windows.
- Headless browsers may not play H.264, so test video in real Chrome. Headless Chrome can't go narrower than about 504px, so test 390px inside a 390px `<iframe>`.
- `vector-effect` is not inherited in SVG, so put it on each `<path>`.
- To find what makes a page too wide, compare `document.documentElement.scrollWidth` with `clientWidth`, then look for elements whose `getBoundingClientRect().right` exceeds the window.

## Keeping this file current

Keep Current state and Open decisions up to date as decisions are made, and add decisions to `docs/decisions-log.md`. Write the changes directly, without asking first, and tell me what changed (decided 24 Oct 2026; the log moved to docs/ on 17 Dec 2026).
