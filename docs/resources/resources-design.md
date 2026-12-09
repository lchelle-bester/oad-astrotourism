# Phase N: the Resources page (/resources/)

Use the next phase number in CLAUDE.md.

Read CLAUDE.md first, then docs/news-page/news-page-design.md (for how a phase spec looks), studio/schemaTypes/sitePages.mjs, studio/schemaTypes/pillarsSection.js, studio/schemaTypes/impactFigure.js, build/build.js, build/navigation.js, site/partials/header.html, site/partials/footer.html, and the pillars tabs code in site/js/main.js (the tabs pattern is reused here). Work the way CLAUDE.md says: one step at a time, explain what and why, I make the design decisions, and stop for me at the end of each step.

I approved the design on a canvas you can't open, so everything you need is written below, plus screenshots in docs/resources/ (I'm adding them: desktop 1440 and phone 390, the page as it loads, step 3 open, and lesson 2 open). Measurements are from those mock-ups. They are a target, not a pixel contract: build fluid and check every width.

Don't push to GitHub at any point in this phase (Netlify credits). I push when I say so.

## What this phase includes

One page at /resources/ that replaces three pages in the signed-off plan: "Which resource is right for you", "The three resources" and "Practical guidelines". It holds, in this order:

1. Page head with jump links.
2. Free guides: the three OAD guides as photo panels.
3. Start in nine steps: the step-by-step guide with OAD's seven guidelines worked into the steps, as a route line you click through.
4. Three lessons from four projects: a terracotta band of drop-downs.
5. More tools: a short library of drop-downs and a feedback panel.
6. Keep exploring: a teal band linking to the course, the community and funding.

Not in this phase: the online course page, the community page, the funding page, any resource chooser quiz.

This is a sitemap change. Ram and Joy signed off three separate pages. I'll tell them; you help me write that message at step a.

## Step a: write the spec and get my decisions

Save this whole prompt as docs/resources/resources-design.md (a new folder like the other phases), then bring me options with trade-offs for each open decision below. Don't build until I answer.

### Open decisions

1. **Address and nav.** Options: (a) the page lives at /resources/ and the Resources dropdown becomes three items: Resources (this page), Online course, Community; (b) it lives at /resources/guidelines/ and the old item names point at anchors on it; (c) another option you suggest. Whatever I choose, sitePages.mjs, build/navigation.js, the header and footer, and any pillar links in Sanity that point at /resources/which-resource/, /resources/the-three-resources/ or /resources/guidelines/ must be updated in step. List every place that needs changing before changing any.
2. **Sanity model.** Options: (a) one `resourcesPage` document holding everything in arrays (like pillarsSection: exact counts enforced, one place to edit); (b) a `guide` document type (reusable later by a chooser or the homepage) plus one `resourcesPage` for the rest; (c) your suggestion. Say what the editor sees in each.
3. **How a step's content is stored.** Each step has a lead, then some of: a list with a heading, questions, short terms with definitions, a paragraph, two columns of lists, and an optional side note. Options: (a) fixed optional fields per step (simple forms, the layout stays under our control); (b) a small Portable Text body per step with a few custom blocks (flexible, but editors can break the look); (c) your suggestion. I lean to (a).
4. **PDFs.** The checklist and guidelines PDFs are Google Drive links now; the guides are Zenodo DOIs. Options: (a) keep them as links; (b) upload the two PDFs to Sanity and download them at build time like the photos (the CLAUDE.md rule for resource downloads). Zenodo DOIs stay links either way.
5. **Light sage #8da9a5.** Used for stage 3 and the third guide. It is outside the CI palette. It is 6.9:1 on the night colour, so it passes as text; CI sage #72896b is only 4.5:1 there. Options: keep it as a named token (like --color-night), or use CI sage only for the line and bars and white for its text.
6. **Phone accordion.** On phones the steps open one at a time (opening one closes the other). Confirm, or allow several open.
7. **Phone intro wording.** The page intro is shorter on phones (see the appendix). One field shortened for both, or two fields?

## The page

Dark navy page (#0f1b2b, --color-night). Content max 1312px, side margin --gutter. Shared header and footer partials. Mark Resources as the current section in the header (as Projects and impact is on the directory).

### Page head

- Background: linear-gradient(180deg, #1e3551 0%, #1e3551 45%, #0f1b2b 100%), behind the header too, so the heading sits on solid navy and fades into the page.
- h1 "Astrotourism resources": Space Grotesk 600, 72px, line-height 1, letter-spacing -0.03em. Phones 40px. 72px below the header on desktop, 28px on phones.
- Intro: Barlow 21px (phones 18px), line-height 1.5, white at 90%, max 680px, 20px below (phones 14px).
- Jump links, 32px below (phones 24px): `<nav aria-label="On this page">` with a list of pills. Each pill: min-height 40px, padding 0 16px (phones 14px), 1px border white at 35%, fully rounded, Barlow 15px (phones 14px), white. 8px apart, wrapping. Bottom padding of the head 88px (phones 48px).
- Phones: the pills take three rows. Fine for now.

### Free guides

- h2 "Free guides" (44px, phones 30px, line-height 1.06), intro 16px white 86%, max 560px, 10px below. 32px top padding (phones 24px).
- Three panels, a `<ul>`. Desktop: three equal columns, 16px gap, each at least 540px tall. Phones: one row that scrolls sideways (scroll-snap-type x mandatory, each panel 84% of the width, 440px tall, 12px gap, 20px padding at the start), then the hint line "Three guides. Swipe to see them all →" (14px, white 62%).
- Each panel: the photo fills it (object-fit cover, focal point from Sanity's hotspot), rounded 6px, with a fade over it: transparent at 30%, #0f1b2b at 85% by 64%, solid #0f1b2b at the bottom. Text at the bottom, 28px padding (phones 20px): a 40 by 4px bar in the guide's colour, the audience line as an h3 (Space Grotesk 28px, phones 23px, line-height 1.15, 14px below the bar), the guide title (Barlow 15px, white 88%, 8px below), a yellow "Download the guide ↗" button (Space Grotesk 600 14px, navy text, min-height 44px, padding 0 16px, fully rounded, 16px below), and "Also in Español · فارسی" (14px, white 75%, links white and underlined, 12px below).
- Desktop hover: the panel lifts 8px with a shadow (0 20px 40px rgba(0,0,0,.45)), 0.25s. Also on :focus-within, so keyboard users get it. Only under @media (hover: hover) and (prefers-reduced-motion: no-preference).
- Photos come from Sanity and are downloaded at build time like the pillar photos (600 and 1100 wide, WebP with JPG fallback). Lazy-load the second and third on phones.

### Start in nine steps

- Section 88px below the guides (phones 64px). Heading row: h2 "Start in nine steps" and the intro (max 820px) on the left; on the right, two outlined pill links "Checklist (PDF) ↗" and "Guidelines (PDF) ↗" (1px border white 60%, 14px). On phones those two are plain underlined text links under the steps.

**Desktop: the route line** (from 920px, or your suggestion):
- Three stage columns, 24px apart. Each: the stage name (13px, uppercase, letter-spacing 0.12em, in the stage colour), then a 4px line in the stage colour at 55% opacity running through three stops. The line of stages 1 and 2 runs 24px past its column so the line looks continuous.
- Each stop: a 22px circle (3px border in the stage colour, night fill), the number (Space Grotesk 20px, stage colour) and the short label (15px, white 75%). The selected stop's circle fills with its colour and grows (scale 1.3), its label turns white and 600.
- Build it as the tabs pattern, like the pillars: role tablist, each stop a tab (one Tab stop, arrow keys move along the line, Home and End), the panel below a tabpanel. Step 1 is selected on load.
- The panel: 36px below the line, 32px top padding, 1px top line white 14%. Grid: 104px for the number, the content, then the arrows. The number is the step number drawn as an outline: Space Grotesk 600, 128px, line-height 0.8, color transparent, -webkit-text-stroke 2px in the stage colour, aria-hidden. Content: "Step 1 of 9 · Get ready" (15px, 600, stage colour), the title as an h3 (28px, 6px below), the lead (18px, line-height 1.6, white, max 960px, 10px below), then the step's blocks (below).
- Arrows on the right, 12px apart: two 52px circles. Back: 2px border white 60%, white arrow. Forward: yellow fill, navy arrow. On step 1 the back arrow and on step 9 the forward arrow are faded (border or fill white 15% and 8%, arrow white 25%) and not buttons. They are real buttons with accessible names ("Previous step: Your place", "Next step: Partners") that change the selected tab. Hover scales them to 1.08.
- The panel's height changes from step to step. That's accepted.

**Phones: a vertical line** (below 920px):
- For each stage: the stage name (13px uppercase, stage colour), then the steps down a vertical 4px line at 50% opacity, 8px from the left. Each step is a button (min-height 44px, aria-expanded, aria-controls) with a 20px circle on the line, the number in the stage colour and the full title (Space Grotesk 17px, white 80%; white when open). The open step's circle fills.
- The open step's content sits under it, 34px from the left (right of the line), 20px below: the lead (17px), then the blocks in one column, 20px apart, then the side note last.
- Without JavaScript every step is open, so the whole guide reads as a list. main.js closes all but step 1 when it starts.

**The blocks inside a step** (same on both, one column on phones):
- Lead: as above.
- Block heading: Barlow 600 16px, white, sentence case, 8px below. No uppercase labels inside the steps.
- List: a real `<ul>`. Items 16px (15px in two columns), line-height 1.55, white 85%, 8px apart, with a 5px dot in the stage colour, 18px indent.
- Questions: the same list (they are questions, the text says so).
- Terms (step 2): each a line with the term in bold white and its meaning after a comma.
- Paragraph: 16px, white 85%.
- Two columns (step 3): two lists side by side, each with its heading, 28px apart, a 1px line white 14% between them on desktop. Stacked on phones.
- Side note (steps 1, 4 and 8): an `<aside>`. Desktop: a 260px column on the right of the blocks, 40px gap. Phones: after the blocks. Top line 2px in the stage colour, 12px padding above, the label in bold white on its own line ("Why it matters", "Example", "Watch out"), the text 15px white 80%.
- Steps with no side note use the full width for their blocks.

### Three lessons from four projects

- A full-width terracotta (#af5a4c) band, 88px below the steps (phones 64px), padding 88px top and 72px bottom (phones 40px and 32px). The content inside lines up with the page.
- h2 "Three lessons from four projects" (40px, phones 28px), the intro on one line on desktop (16px white, max 1000px; max 640px on phones).
- Three drop-downs (`<details>`/`<summary>`, so they work without JavaScript), in an `<ol>`, 28px below (phones 20px), 1px lines white 40% between and around them.
- Summary: min-height 88px (phones 72px). The number (Space Grotesk 48px, phones 36px, white, aria-hidden, fixed width 36px, phones 26px) then the title (Space Grotesk 26px, phones 21px) with "From Timor Observatory and SALT" under it (14px, white 90%), and a white chevron on the right that turns when open.
- Open: indented to line up with the title (58px, phones 40px). Desktop: two columns, 4fr and 7fr, 48px gap.
  - Left: the lesson in one line (Space Grotesk 22px, phones 20px, white, line-height 1.3), then "what to do" (16px white, line-height 1.6, 12px below).
  - Right: the projects, side by side in two columns, 48px gap, no lines above them. Each project: its name as an h4 (Space Grotesk 19px, phones 18px), then if it has one, the figure (Space Grotesk 52px, phones 40px) with its label on the next line (Barlow 600 16px), then short points (15px, white dots). On phones the projects stack with a 1px line white 35% between them.
- Contrast on terracotta: white is 4.8:1, so all text here is white. Nothing in navy or sand as text on terracotta.
- Under the drop-downs: the source line (14px, link underlined white).
- Every figure needs a source, source link and checked-on date in Sanity, never shown (reuse impactFigure's idea).

### More tools

- 88px below the band (phones 64px). h2 "More tools", no intro.
- Four drop-downs (details/summary), rows min-height 56px, Space Grotesk 18px, 1px lines white 14%. No counts beside the names.
- Inside: link rows (min-height 52px): the title (16px white) and a short description (14px white 62%) on the left, ↗ on the right. All outside links say "(opens another site)" for screen readers. No new tabs.
- Feedback panel, 32px below: white at 6% background, rounded 8px, padding 24px 28px (phones 22px 20px). "Used one of these resources?" (Space Grotesk 22px, phones 20px) with the line under it (16px white 75%), and on the right (below on phones) a yellow "Tell us what worked ↗" button. It's a link to a Google Form, not an embed.
- 18px below: "Overview of all OAD astrotourism resources" as an underlined link, 15px white 75%.
- 104px of space before the band below.

### Keep exploring

- Full-width deep teal (#1a524b) band, padding 72px (phones 44px 20px). h2 "Keep exploring" (40px, phones 28px).
- Three links in a row (one column on phones with 1px lines white 25% between, 18px padding): a small label in its colour (13px uppercase: yellow, light sage, sand; all pass on teal: 5.5, 3.5 and 4.6:1. Light sage at 3.5:1 is under 4.5, so make that label bigger or bold enough to count as large, or use white: tell me what you pick), the title (Space Grotesk 21px with →), the text (15px white 85%). The whole item is the link.
- Then the shared footer.

## Contrast (calculated for the mock-up, re-check as you build)

On night #0f1b2b: white 75% 10.1:1, white 62% 7.3:1, yellow 10.7:1, sand 8.9:1, light sage 6.9:1, CI sage 4.5:1. On terracotta: white 4.8:1, night 3.6:1 (not used as text). On teal: white 8.9:1, white 85% 7.0:1, yellow 5.5:1, sand 4.6:1, light sage 3.5:1.

## Breakpoints

Use the existing switches: header at 1240px, phone layout below 920px. Check 1440, 1280, 1024, 920, 768, 390 and 320. Between 920 and 1240 the route line has 9 stops in about 800px: check the labels fit (they may need to wrap to two lines, or the label text gets smaller; bring me options if it doesn't fit).

## Steps (stop after each one, tell me what to check, suggest a commit message)

a. Save the spec, get my decisions, and draft the note to Ram and Joy about the three pages becoming one.
b. Sanity schema (from decisions 2, 3 and 4), with validation and required alt text and credits. Then I enter the content from the appendix (or you write me an import script that does a dry run first, like the projects import; tell me which you suggest).
c. build.js: fetch the page, download the photos, write /resources/ as plain HTML with no new CSS, in the order above. Escape everything. Nav and sitePages changes from decision 1.
d. CSS for the page head, guides and More tools, desktop then phone (a new numbered section in styles.css).
e. The route line on desktop (tabs in main.js) and the vertical accordion on phones, with the no-JavaScript fallback.
f. The lessons band and Keep exploring.
g. Phase-end checklist: every width above, keyboard only (the tablist, arrows, accordion, drop-downs, swipe row), screen reader order and landmarks, 200% zoom, reduced motion (no hover lift), JavaScript off (every step visible, drop-downs still work), contrast, no sideways scroll (the guides row scrolls inside itself only), no console errors, weight on Slow 4G at 390px, and a build where the page document is missing (it must still succeed).

When the phase is done, update CLAUDE.md: current state, decisions log and open decisions, including that "The three resources", "Which resource is right for you" and "Practical guidelines" became one page.

## Appendix: content to enter in Sanity

This is the wording I approved in the mock-up. Enter it as written. Most of it is OAD's text shortened or reworded (meaning kept), so Ram and Joy review it afterwards, as usual. Lines marked "source" go in the schema's source fields, not on the page.

### Page head

- h1: Astrotourism resources
- Intro, desktop and tablet: Everything you need to start a night sky tourism initiative in your community.
- Intro, phones: Everything you need to start a night sky tourism initiative.
  (Two versions because I wanted the phone line shorter. Decide in step a whether that is two Sanity fields or one field and a fixed phone version; I lean to one field and I'll shorten it to the phone wording if that is simpler.)
- Jump links: Free guides, Nine steps, Lessons from past projects, More tools

### Free guides

- h2: Free guides
- Intro: Three guides, each written for a different starting point. Pick the one that sounds most like you.
- Phone hint under the row: Three guides. Swipe to see them all →
- Who each guide is for was checked against OAD's live Resources page (2 Dec 2026).

**I live in a rural community**
- Guide title (OAD's exact title): Night Sky Tourism: A Quick Start Guide + Workbook
- English download: https://doi.org/10.5281/zenodo.15870920
- Spanish (Español, lang="es"): https://zenodo.org/records/17194808
- Persian (فارسی, lang="fa" and dir="rtl" on the link): https://doi.org/10.5281/zenodo.17582372
- Accent bar: yellow #f9c434
- Photo: community-villagers-telescope.jpg (probably "AHLC 3" in the Drive, check). Alt text: "Villagers gather round a telescope at night in Ladakh". Focal point in the mock-up: 50% 50%.

**I run a tourism business**
- Guide title (OAD's exact title): A Night Sky Tourism Guide for Tourism Businesses
- English download: https://doi.org/10.5281/zenodo.15871078
- Spanish (Español, lang="es"): https://zenodo.org/records/17194949
- Persian (فارسی, lang="fa" and dir="rtl" on the link): https://zenodo.org/records/17582152
- Accent bar: terracotta #af5a4c
- Photo: course-starry-safaris-guides.jpg ("Starry Safaris 1"). Alt text: "Three tour guides stand by a large telescope". Focal point in the mock-up: 50% 30%.

**I work at an observatory**
- Guide title (OAD's exact title): Night Sky Tourism for Communities around Observatories
- English download: https://doi.org/10.5281/zenodo.15871175
- Spanish (Español, lang="es"): https://zenodo.org/records/17195018
- Persian (فارسی, lang="fa" and dir="rtl" on the link): https://doi.org/10.5281/zenodo.17582281
- Accent bar: light sage #8da9a5 (see decision 5)
- Photo: survey-observatory.jpg (probably "Amanar 12", check). Alt text: "A guide inside an observatory dome points up while children in hard hats look on". Focal point in the mock-up: 50% 35%.

The Persian observatory guide on OAD's live page links to zenodo.org/uploads/17582281, which is Zenodo's private editing page. Use the public record above (checked 1 Dec 2026) and tell Joy about the broken link on the live site.

### Nine steps

- h2: Start in nine steps
- Intro: In three stages, from finding what makes your place special to joining the community. Each step includes the advice from OAD's guidelines. Click a step to read it. ("Tap" on phones. Without JavaScript every step shows, so leave the last sentence out then; see the route line.)
- Checklist PDF: https://drive.google.com/file/d/10NjNNq9s8ogqCGdm44EKCV0xVQdfq9SN/view
- Guidelines PDF: https://drive.google.com/file/d/1j6vhyDnh_JAf7SgEJvXc6LYh011M2hSQ/view
- Stage names (Get ready, Set up, Launch and grow) and the short stop labels are my wording, new on this page.
- Sources: the nine steps come from the current Resources page on astrotourism.astro4dev.org ("Step-by-Step Guide to Starting Your Own Astrotourism Initiative"), the advice worked into them from OAD, "Sustainable Local Socio-Economic Development Through Astronomy", updated 15 January 2025 (the guidelines PDF). All seven guidelines are used: site selection in step 1, community analysis in 2, choosing a focus in 3, partnerships and community engagement in 4, feasibility in 5, monitoring and evaluation in 8.

**Stage 1: Get ready** (colour yellow #f9c434)

Step 1. **Find your location and what makes it special** (stop label: Your place)
- Lead: Check your night sky and note what makes your place special: dark skies, culture, nature and heritage. Bring the community into the story from the start.
- List, heading "Before you settle on a site":
  - Check your night sky with a tool like the Light Pollution Map. For radio telescopes, check for radio interference too.
  - Consult local authorities and get their consent.
  - Make sure the site is safe and politically stable.
  - Make sure there are good roads to the nearest towns or villages.
  - Choose a spot that won't harm the ecosystem or get in the way of local cultural life.
- Side note "Why it matters": Conflict can stop the work: one site in Burkina Faso had to move after terror attacks.

Step 2. **Get to know your audience** (stop label: Your audience)
- Lead: Schools, tourists or amateur astronomers? Think about access, infrastructure and what visitors need. Then find out what the people around you need, so the project helps them too.
- Questions, heading "Questions to ask":
  - What facilities already exist nearby, and can they support you?
  - Are there schools nearby? What are the literacy rates and the ages of the people?
  - Can the initiative attract visitors and create local jobs?
- Terms, heading "Tools that help":
  - Surveys: formal or informal, including what people would be willing to pay
  - PESTLE: political, economic, social, technological, legal and environmental factors
  - SWOT: strengths, weaknesses, opportunities and threats

Step 3. **Design the experience** (stop label: The experience)
- Lead: Decide what your initiative is mainly about, education, tourism or both, and design activities to match.
- Paragraph: Some ideas to start from: stargazing sessions and star parties, storytelling and night walks, solar telescope demos, astrophotography or cultural sky lore.
- Two columns:
  - Column "Mainly education":
    - Keep the site open to the public so it becomes a meeting point for science.
    - Make a special effort to reach girls and under-represented groups.
    - For university teaching, agree the science goals with a university, ideally a local one, and pick a site with good sky quality. A 10 to 14 inch telescope with a CCD camera works well.
  - Column "Mainly astrotourism":
    - Take stock: your sky quality, knowledge, people and services.
    - Choose the experiences and services you will offer, with a PESTLE and SWOT.
    - Plan activities, data collection, conservation, new ideas, partners, fundraising, guide training and promotion.

**Stage 2: Set up** (colour sand #d9b487)

Step 4. **Build partnerships** (stop label: Partners)
- Lead: Work with tourism boards, traditional leaders and guides, and with schools, observatories and hospitality providers. Learn from people who have done it before.
- List, heading "Who to approach":
  - Tourism boards and travel agencies.
  - Traditional leaders and local guides.
  - Schools, colleges or universities, if you include education.
  - Other observatories and research institutions.
  - Government or private agencies that can help with electricity and water.
- List, heading "Keep the community involved":
  - Hold regular meetings.
  - Give local people places on the project team.
  - Create forums where the community can have its say.
- Side note "Example": In South West Asia, the IAU regional office and the Byurakan Astrophysical Observatory ran site visits, conferences and science camps together. The result was a booklet on the observatory and websites linking tour agencies to astronomy sites.

Step 5. **Choose a business or project model** (stop label: Business model)
- Lead: Run it as a community co-op, a social enterprise or a business, funded by grants, donations or ticketed events.
- List, heading "Before you commit":
  - Check the project is practical.
  - Look at the returns: projects that earn money, or have measurable benefits such as less drug abuse among young people, are more likely to last.
  - Estimate demand from survey data and indicators such as the Human Development Index and education levels.

Step 6. **Plan your equipment** (stop label: Equipment)
- Lead: Start small: a telescope, binoculars, red lights and a laser pointer are enough for your first nights. Add seating, star maps, a projector or a solar scope later, as you grow.

**Stage 3: Launch and grow** (colour light sage #8da9a5)

Step 7. **Market your initiative** (stop label: Marketing)
- Lead: A simple website or social media page is enough to start. List your experience on platforms like TripAdvisor and Airbnb Experiences, and share stories, videos and what your visitors say.

Step 8. **Make it sustainable** (stop label: Sustainability)
- Lead: Link your initiative to the UN Sustainable Development Goals, include local youth and women, and keep checking what it does for the community.
- List, heading "Track your impact":
  - Set up a steering committee to supervise activities and run the project.
  - Use it to check, regularly, what the project is doing for the community.
  - Read the OAD's guide to monitoring and evaluation (https://astro4dev.org/monitoring-evaluation/).
- Side note "Watch out": Growth can also bring a higher cost of living, worker exploitation or more light pollution. Raise these early and work with local authorities on them.

Step 9. **Connect with the community** (stop label: Community)
- Lead: You are not doing this alone. Share your journey with the OAD astrotourism community, work with other initiatives, and apply for OAD support when you are ready.

### Three lessons from four projects

- h2: Three lessons from four projects
- Intro: What past projects learned about using astronomy for development. Open each lesson to learn more.
- Source line: "Source: OAD, Sustainable Local Socio-Economic Development Through Astronomy (2025)", linking to https://drive.google.com/file/d/1j6vhyDnh_JAf7SgEJvXc6LYh011M2hSQ/view
- "From <projects>" under each title is made by the build from the project names, in order, short form (the part before the first comma), without repeats.

**1. Listen first**
- Lesson in one line: Find out what the community needs before you decide what to build.
- What to do: Talk to people, survey them and gather local data. It takes time and people, but it builds trust and makes the project fit.
- Project: Timor Observatory, Indonesia | no figure
  - Partly funded by the OAD, working with the Indonesian Institute for Energy Economics.
  - By 2016 a survey, interviews and population data had shown what nearby communities needed.
  - The team then trained public officers in financial management and teachers in science.
  - Public talks and joining local festivities built trust.
- Project: SALT, Sutherland, South Africa | no figure
  - Before the programme began, the team consulted communities, stakeholders and the municipality.
  - That pointed to the real local problems: unemployment, alcohol and drug abuse, and teenage pregnancy.
  - The programme was shaped around them.

**2. Share the benefits**
- Lesson in one line: Make sure local people earn from astrotourism, not only outsiders.
- What to do: The money tends to go to people who already have money to start a business, and visitors may never meet local people. Plan from the start so local people, including those with the least, earn directly and meet the visitors.
- Project: SALT, Sutherland, South Africa | figure: 50,300 | figure label: visitors to Sutherland, 2015 to 2018
  - Places to stay in the town grew sharply.
  - By 2017 about 6% of the town worked directly for the observatory and 20% said they benefited indirectly.
  - But much of the tourism money went to wealthier residents and outsiders, and few locals met the tourists.
- Project: Himalayan villages, India | figure: 55 | figure label: astro-homestays in villages without electricity
  - Set up with the Global Himalayan Expedition.
  - Solar micro-grids brought power, and local women were trained in tourism and hospitality.
  - Visitors stay with families and stargaze with them, and the families earn directly.

**3. Train the teachers**
- Lesson in one line: Put the schools around you first, and train their teachers.
- What to do: Reach both learners and teachers. Teachers trained in astronomy keep students interested in science long after a visit is over.
- Project: SALT, South Africa | figure: 1,800+ | figure label: teachers in multi-day training workshops
  - Over 46,000 learners were reached through workshops in 2016 alone.
  - School visits and job shadowing too, run from a Community Development Centre in Sutherland.
- Project: ALMA, Chile | figure: 80% | figure label: of ALMA's staff are Chilean
  - Its science and English programmes at a local school, run with specialists, improved students' national test results.
  - It works with local museums on an ethno-astronomy project in Spanish and English.

Figures, all from the 2025 PDF (record each as the source): SALT 50,300 visitors (2015 to 2018); 6% of Sutherland directly employed and 20% indirect benefit (2017, from a 2019 study the PDF cites: Vorster and Eigelaar-Meets, "Sutherland: Socio-economic characteristics"); 1,800+ teachers and 46,000+ learners (2016); Himalayan villages 55 astro-homestays; ALMA 80% Chilean staff. The PDF also gives the homestays "135,000 in revenue" with the currency missing from its text, so it is left out. Joy should confirm OAD is happy to show the 6% and 20% before launch.

### More tools

- h2: More tools (no intro line)

**Dark skies and light pollution**
- Light Pollution Map | Check how dark the sky is where you are | https://www.lightpollutionmap.info/
- Using a Sky Quality Meter (SQM-L) | Measure your night sky | https://drive.google.com/open?id=1boKgl1lwfi-lFRf8eKfF8KlJU2ZLmXDU
- Outdoor lighting audits: teacher's guide | Survey the lights in your area | https://drive.google.com/open?id=10uU-expeKRnFdgTHXIjCZiDQaaOSAzBg
- Outdoor lighting zones | What each lighting zone means | https://drive.google.com/open?id=1BJ93DHlbNVtmcIDlAYz3YacBZ9KNxy8D

**Designing and running experiences**
- A Design Manual for Astrotourism Experiences | Improve the quality and variety of your experiences | https://drive.google.com/file/d/1bne99-uam8ev7xlMK_PJo7hmBv0La2qX/view
- Implementation guide for the Carnarvon Astro-Guides | How a guide programme was set up in South Africa | https://drive.google.com/open?id=1V8FVo-1obiHMu8dPa4tJh90DOrwenv4a
- Harnessing Dark Skies for Socioeconomic Development in Rural Areas | The case for rural night sky tourism | https://drive.google.com/open?id=1Qt7D7ByRNVU1sHde6UzhvCMXbbDv5l2K

**Hands-on activities**
- Build a planetarium box | A low-cost activity for visitors and schools | https://drive.google.com/file/d/1bUhpuOZJJ2LaY_3Q5mkwlrBnUgGg6dln/view
- Build an optical telescope | Step-by-step construction guide | https://drive.google.com/open?id=1WnwfVTr8BJpVa3mFgHkrVxzt6wESfzU_
- Quick reference guide to astronomy | The basics to share with guests | https://drive.google.com/open?id=1tRLG8kUVJi57vVnmiFB9JFMLKdlFUfkF

**Culture and the sky**
- Notes on cultural astronomy in Africa | Sky stories and knowledge | https://drive.google.com/file/d/1mVxaN5kEcmh63ypcIZ1XCedMuLVqlJlg/view

Feedback panel: heading "Used one of these resources?", line "Tell us what worked and what didn't, so we can improve them.", button "Tell us what worked" to https://forms.gle/6f56CufxujLdWsG1A (a Google Form: a plain link, never an embed).
Under it: "Overview of all OAD astrotourism resources" to https://zenodo.org/records/17462016

### Keep exploring (teal band)

- h2: Keep exploring
- Free course (yellow label): Astrotourism online course → | Nine self-paced modules with a certificate. | /resources/online-course/
- Community (light sage label): Join the community of practice → | Ask questions and join live sessions on Discord. | /resources/community/
- Funding (sand label): Get funding → | The Astrotourism Fund and the OAD call for proposals. | /funding/
Check the course description ("nine self-paced modules with a certificate") against the course page before entering it; I have not re-checked it for this page.