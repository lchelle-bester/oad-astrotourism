// One-off fill of the Community page (Phase 13, 1 Dec 2026), so the editors start from the wording in L'chelle's
// mock-ups (docs/community/) instead of an empty form. Not set here: the photo (add it in the Studio with alt text,
// once OAD has agreed it can be shown).
//
// Facts checked on 1 Dec 2026:
//  - Discord invite: https://discord.gg/QTeSbEteCM, the only Discord link on OAD's live community page
//    (astrotourism.astro4dev.org/community/). The SDGs session post also has an older one (discord.gg/7U44dAHaGD).
//  - "150+": the news post "Building a Global Astrotourism Community of Practice Through Astronomy for Development"
//    (16 Jul 2026) says "more than 150 participants from across Africa, Asia, Europe, the Middle East, and Latin
//    America" at the Astrotourism Community Exchange 2026, with case studies from India, Greece and South Africa.
//  - The Exchange: 27 May 2026, online (news post "Astrotourism Community Exchange 2026").
//  - 16 Oct 2025: the first live session of the Community of Practice, on Discord, on Astrotourism and the SDGs,
//    speaker Cuauhtemoc Mendez Rosas of TRIBU cultura astronomica (its news post). The joining steps and "not just
//    a webinar, it's a conversation" are from that post.
//  - 22 Oct 2025: Dr John Goldsmith, "Astrophotography Inspiring a Creative World", an Astro4Dev Full Moon Mashup
//    with Zoom registration (its news post). The mock-up said Discord; L'chelle chose to keep it, marked Zoom.
//  - The five reasons follow OAD's own "Why join our CoP?" list on the live community page, reworded in the mock-up.
//
// It never overwrites: if the document already exists it stops. It only prints what it would do unless you start it
// with WRITE=1. It uses your own Sanity login (--with-user-token), so no token is ever put in a file. From the studio
// folder, in PowerShell:
//
//   npx sanity exec scripts/fill-community-page.js --with-user-token                   (dry run)
//   $env:WRITE=1; npx sanity exec scripts/fill-community-page.js --with-user-token     (does it)
import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2024-01-01'})
const write = process.env.WRITE === '1'

let n = 0
const key = () => `k${(++n).toString(36)}${Math.random().toString(36).slice(2, 6)}`
const list = (items) => items.map((item) => ({...item, _key: key()}))

// The news posts the past sessions link to, found by their web address
const slugs = {
  exchangeResults: 'building-a-global-astrotourism-community-of-practice-through-astronomy-for-development',
  goldsmith: 'astrophotography-inspiring-a-creative-world-astro4dev-full-moon-mashups',
  sdgs: 'astrotourism-the-sdgs-join-our-first-live-community-engagement',
}
const found = await client.fetch('*[_type == "post" && !(_id in path("drafts.**")) && slug.current in $s]{_id, "slug": slug.current}', {s: Object.values(slugs)})
const idOf = (slug) => found.find((p) => p.slug === slug)?._id
const ref = (slug) => (idOf(slug) ? {_type: 'reference', _ref: idOf(slug), _weak: true} : undefined)

const doc = {
  _id: 'communityPage',
  _type: 'communityPage',

  intro: 'A global community of practice on Discord for astronomers, tourism operators, rural communities and anyone who wants to use the night sky for good.',
  discordUrl: 'https://discord.gg/QTeSbEteCM',
  buttonLabel: 'Join the community on Discord',

  whyText: 'Astronomers, tourism operators, rural communities and enthusiasts sharing ideas and resources to grow sustainable astrotourism, with a focus on dark skies, culture and local communities.',
  figure: {
    _type: 'object',
    value: '150+',
    sentence: 'people from Africa, Asia, Europe, the Middle East and Latin America joined the 2026 Community Exchange',
    sourceText: 'OAD news post "Building a Global Astrotourism Community of Practice Through Astronomy for Development" (16 Jul 2026): "more than 150 participants". The link is the preprint the post links to (the paper itself was not read)',
    sourceUrl: 'https://arxiv.org/abs/2606.00303',
    checkedOn: '2026-12-01',
  },
  reasons: list([
    {_type: 'reason', title: 'Meet people doing the work', text: 'Connect with guides, researchers, tourism businesses and community projects around the world.'},
    {_type: 'reason', title: 'Find resources', text: 'Practical tools and guides, including the Night Sky Tourism Quick Guide.'},
    {_type: 'reason', title: 'Work together', text: "Find partners for projects, share ideas and learn from each other's experience."},
    {_type: 'reason', title: 'Keep learning', text: 'Webinars, workshops and question-and-answer sessions.'},
    {_type: 'reason', title: 'Stay up to date', text: 'Keep up with trends, funding opportunities and new ideas in astrotourism.'},
  ]),

  sessionsText: 'Open to everyone, from seasoned practitioners to curious newcomers in tourism, education, conservation or science communication. Bring a case study, a slide or two, or just your questions.',
  steps: list([
    {_type: 'step', title: 'Join the Discord server', text: 'If you are not a member yet. It is free.'},
    {_type: 'step', title: 'Find the Astrotourism Stage', text: 'In the left panel, under the Astrotourism Community of Practice. You can enter at the scheduled time.'},
    {_type: 'step', title: 'Listen, or raise your hand', text: 'You join as audience. Raise your hand to speak, and a moderator will invite you onto the Stage.'},
  ]),
  sessions: list([
    {_type: 'session', date: '2026-05-27', platform: 'Online', title: 'Astrotourism Community Exchange 2026', summary: 'More than 150 people from five regions shared case studies from India, Greece and South Africa.', post: ref(slugs.exchangeResults), linkLabel: 'Read what came out of it'},
    {_type: 'session', date: '2025-10-22', platform: 'Zoom', title: 'Astrophotography Inspiring a Creative World', summary: 'Dr John Goldsmith on combining astrophotography with art, culture and community in Western Australia.', post: ref(slugs.goldsmith)},
    {_type: 'session', date: '2025-10-16', platform: 'Discord', title: 'Astrotourism and the SDGs', summary: 'The first live community session, with Cuauhtémoc Méndez Rosas of TRIBU cultura astronómica.', post: ref(slugs.sdgs)},
  ]),
  noUpcomingTitle: 'No sessions are scheduled right now.',
  noUpcomingText: 'Join the Discord server so you do not miss the next one.',

  ctaHeading: 'Come and say hello',
  ctaText: 'Free to join, and open to anyone working with or curious about astrotourism.',
}

const existing = await client.fetch('*[_id in ["communityPage", "drafts.communityPage"]]{_id}')
console.log(`${write ? 'WRITING' : 'DRY RUN (nothing is changed)'}`)
console.log(`News posts found for the sessions: ${found.length} of ${Object.keys(slugs).length}${found.length < 3 ? ' (a session without its post is listed without a link)' : ''}`)
if (existing.length) {
  console.log(`The Community page document already exists (${existing.map((d) => d._id).join(', ')}). Nothing to do: this script never overwrites.`)
} else {
  console.log(`Would create: ${doc.reasons.length} reasons, ${doc.steps.length} steps, ${doc.sessions.length} sessions (${doc.sessions.map((s) => `${s.date} ${s.platform}${s.post ? ', linked' : ''}`).join('; ')}).`)
  if (write) {
    await client.createIfNotExists(doc)
    console.log('Created and published. Open Pages, Community page in the Studio to read it over and add the photo.')
  } else {
    console.log('To do it, run again with WRITE=1.')
  }
}
