// One-off fill of the Resources page (Phase 14, 8 Dec 2026), so the editors start from the approved wording in
// docs/resources/resources-design.md (its appendix) instead of an empty form. Also uploads the three guide photos
// from docs/resources/ (alt text and focal points as in the mock-up; no credit, because none is known).
//
// Differences from the appendix, all on purpose:
//  - The introduction is ONE field, with the shorter (phone) wording for everyone (the spec's lean, decision 7).
//  - The "Keep exploring" course card says "Ten modules, free, with a Statement of Participation." The appendix
//    said "Nine self-paced modules with a certificate", which the real course page contradicts (ten modules,
//    a Statement of Participation, checked 25 Nov 2026).
//  - The third card links to the project directory (the Astrotourism Fund no longer exists, 8 Dec 2026).
//  - Not entered: the mock-up's "Get funding" card.
//
// Never overwrites: if the document already exists it stops. Only prints what it would do unless started with
// WRITE=1. Uses your own Sanity login (--with-user-token), so no token is ever put in a file. From the studio
// folder, in PowerShell:
//
//   npx sanity exec scripts/fill-resources-page.js --with-user-token                   (dry run)
//   $env:WRITE=1; npx sanity exec scripts/fill-resources-page.js --with-user-token     (does it)
import fs from 'node:fs'
import path from 'node:path'
import {getCliClient} from 'sanity/cli'

const client = getCliClient({apiVersion: '2024-01-01'})
const write = process.env.WRITE === '1'

let n = 0
const key = () => `k${(++n).toString(36)}${Math.random().toString(36).slice(2, 6)}`
const keyed = (type, items) => items.map((item) => ({_type: type, _key: key(), ...item}))
const items = (texts) => keyed('listItem', texts.map((t) => (typeof t === 'string' ? {text: t} : t)))
const stepList = (heading, texts) => ({_type: 'stepList', _key: key(), heading, items: items(texts)})
const strings = (list) => list

const PHOTOS = {
  rural: {file: 'community-villagers-telescope.jpg', alt: 'Villagers gather round a telescope at night in Ladakh', x: 0.5, y: 0.5},
  business: {file: 'course-starry-safaris-guides.jpg', alt: 'Three tour guides stand by a large telescope', x: 0.5, y: 0.3},
  observatory: {file: 'survey-observatory.jpg', alt: 'A guide inside an observatory dome points up while children in hard hats look on', x: 0.5, y: 0.35},
}

const docsDir = path.resolve(process.cwd(), '..', 'docs', 'resources')
for (const p of Object.values(PHOTOS)) {
  if (!fs.existsSync(path.join(docsDir, p.file))) throw new Error(`Photo not found: ${path.join(docsDir, p.file)}`)
}

async function photo(p) {
  if (!write) return {_type: 'image', alt: p.alt}
  const asset = await client.assets.upload('image', fs.createReadStream(path.join(docsDir, p.file)), {filename: p.file})
  return {
    _type: 'image',
    asset: {_type: 'reference', _ref: asset._id},
    hotspot: {_type: 'sanity.imageHotspot', x: p.x, y: p.y, width: 0.6, height: 0.6},
    alt: p.alt,
  }
}

const persian = (url) => ({label: 'فارسی', lang: 'fa', rtl: true, url})
const spanish = (url) => ({label: 'Español', lang: 'es', rtl: false, url})

const stages = keyed('stage', [
  {
    name: 'Get ready',
    steps: keyed('step', [
      {
        title: 'Find your location and what makes it special',
        label: 'Your place',
        lead: 'Check your night sky and note what makes your place special: dark skies, culture, nature and heritage. Bring the community into the story from the start.',
        lists: [
          stepList('Before you settle on a site', [
            'Check your night sky with a tool like the Light Pollution Map. For radio telescopes, check for radio interference too.',
            'Consult local authorities and get their consent.',
            'Make sure the site is safe and politically stable.',
            'Make sure there are good roads to the nearest towns or villages.',
            "Choose a spot that won't harm the ecosystem or get in the way of local cultural life.",
          ]),
        ],
        note: {label: 'Why it matters', text: 'Conflict can stop the work: one site in Burkina Faso had to move after terror attacks.'},
      },
      {
        title: 'Get to know your audience',
        label: 'Your audience',
        lead: 'Schools, tourists or amateur astronomers? Think about access, infrastructure and what visitors need. Then find out what the people around you need, so the project helps them too.',
        lists: [
          stepList('Questions to ask', [
            'What facilities already exist nearby, and can they support you?',
            'Are there schools nearby? What are the literacy rates and the ages of the people?',
            'Can the initiative attract visitors and create local jobs?',
          ]),
        ],
        terms: {
          heading: 'Tools that help',
          items: keyed('term', [
            {term: 'Surveys', meaning: 'formal or informal, including what people would be willing to pay'},
            {term: 'PESTLE', meaning: 'political, economic, social, technological, legal and environmental factors'},
            {term: 'SWOT', meaning: 'strengths, weaknesses, opportunities and threats'},
          ]),
        },
      },
      {
        title: 'Design the experience',
        label: 'The experience',
        lead: 'Decide what your initiative is mainly about, education, tourism or both, and design activities to match.',
        paragraph: 'Some ideas to start from: stargazing sessions and star parties, storytelling and night walks, solar telescope demos, astrophotography or cultural sky lore.',
        columns: keyed('column', [
          {
            heading: 'Mainly education',
            items: [
              'Keep the site open to the public so it becomes a meeting point for science.',
              'Make a special effort to reach girls and under-represented groups.',
              'For university teaching, agree the science goals with a university, ideally a local one, and pick a site with good sky quality. A 10 to 14 inch telescope with a CCD camera works well.',
            ],
          },
          {
            heading: 'Mainly astrotourism',
            items: [
              'Take stock: your sky quality, knowledge, people and services.',
              'Choose the experiences and services you will offer, with a PESTLE and SWOT.',
              'Plan activities, data collection, conservation, new ideas, partners, fundraising, guide training and promotion.',
            ],
          },
        ]),
      },
    ]),
  },
  {
    name: 'Set up',
    steps: keyed('step', [
      {
        title: 'Build partnerships',
        label: 'Partners',
        lead: 'Work with tourism boards, traditional leaders and guides, and with schools, observatories and hospitality providers. Learn from people who have done it before.',
        lists: [
          stepList('Who to approach', [
            'Tourism boards and travel agencies.',
            'Traditional leaders and local guides.',
            'Schools, colleges or universities, if you include education.',
            'Other observatories and research institutions.',
            'Government or private agencies that can help with electricity and water.',
          ]),
          stepList('Keep the community involved', ['Hold regular meetings.', 'Give local people places on the project team.', 'Create forums where the community can have its say.']),
        ],
        note: {label: 'Example', text: 'In South West Asia, the IAU regional office and the Byurakan Astrophysical Observatory ran site visits, conferences and science camps together. The result was a booklet on the observatory and websites linking tour agencies to astronomy sites.'},
      },
      {
        title: 'Choose a business or project model',
        label: 'Business model',
        lead: 'Run it as a community co-op, a social enterprise or a business, funded by grants, donations or ticketed events.',
        lists: [
          stepList('Before you commit', [
            'Check the project is practical.',
            'Look at the returns: projects that earn money, or have measurable benefits such as less drug abuse among young people, are more likely to last.',
            'Estimate demand from survey data and indicators such as the Human Development Index and education levels.',
          ]),
        ],
      },
      {
        title: 'Plan your equipment',
        label: 'Equipment',
        lead: 'Start small: a telescope, binoculars, red lights and a laser pointer are enough for your first nights. Add seating, star maps, a projector or a solar scope later, as you grow.',
      },
    ]),
  },
  {
    name: 'Launch and grow',
    steps: keyed('step', [
      {
        title: 'Market your initiative',
        label: 'Marketing',
        lead: 'A simple website or social media page is enough to start. List your experience on platforms like TripAdvisor and Airbnb Experiences, and share stories, videos and what your visitors say.',
      },
      {
        title: 'Make it sustainable',
        label: 'Sustainability',
        lead: 'Link your initiative to the UN Sustainable Development Goals, include local youth and women, and keep checking what it does for the community.',
        lists: [
          stepList('Track your impact', [
            'Set up a steering committee to supervise activities and run the project.',
            'Use it to check, regularly, what the project is doing for the community.',
            {text: "Read the OAD's guide to monitoring and evaluation.", url: 'https://astro4dev.org/monitoring-evaluation/'},
          ]),
        ],
        note: {label: 'Watch out', text: 'Growth can also bring a higher cost of living, worker exploitation or more light pollution. Raise these early and work with local authorities on them.'},
      },
      {
        title: 'Connect with the community',
        label: 'Community',
        lead: 'You are not doing this alone. Share your journey with the OAD astrotourism community, work with other initiatives, and apply for OAD support when you are ready.',
      },
    ]),
  },
])

const project = (name, points, figureValue, figureLabel, source) => ({
  name,
  points,
  ...(figureValue ? {figureValue, figureLabel, ...source} : {}),
})
const PDF = 'https://drive.google.com/file/d/1j6vhyDnh_JAf7SgEJvXc6LYh011M2hSQ/view'
const pdfSource = (what) => ({sourceText: `OAD, Sustainable Local Socio-Economic Development Through Astronomy (2025, updated 15 January 2025): ${what}`, sourceUrl: PDF, checkedOn: '2026-12-02'})

const lessons = keyed('lesson', [
  {
    title: 'Listen first',
    oneLine: 'Find out what the community needs before you decide what to build.',
    whatToDo: 'Talk to people, survey them and gather local data. It takes time and people, but it builds trust and makes the project fit.',
    projects: keyed('lessonProject', [
      project('Timor Observatory, Indonesia', [
        'Partly funded by the OAD, working with the Indonesian Institute for Energy Economics.',
        'By 2016 a survey, interviews and population data had shown what nearby communities needed.',
        'The team then trained public officers in financial management and teachers in science.',
        'Public talks and joining local festivities built trust.',
      ]),
      project('SALT, Sutherland, South Africa', [
        'Before the programme began, the team consulted communities, stakeholders and the municipality.',
        'That pointed to the real local problems: unemployment, alcohol and drug abuse, and teenage pregnancy.',
        'The programme was shaped around them.',
      ]),
    ]),
  },
  {
    title: 'Share the benefits',
    oneLine: 'Make sure local people earn from astrotourism, not only outsiders.',
    whatToDo: 'The money tends to go to people who already have money to start a business, and visitors may never meet local people. Plan from the start so local people, including those with the least, earn directly and meet the visitors.',
    projects: keyed('lessonProject', [
      project(
        'SALT, Sutherland, South Africa',
        [
          'Places to stay in the town grew sharply.',
          'By 2017 about 6% of the town worked directly for the observatory and 20% said they benefited indirectly.',
          'But much of the tourism money went to wealthier residents and outsiders, and few locals met the tourists.',
        ],
        '50,300',
        'visitors to Sutherland, 2015 to 2018',
        pdfSource('50,300 visitors 2015 to 2018; 6% directly employed and 20% indirect benefit in 2017, from a 2019 study the PDF cites (Vorster and Eigelaar-Meets, "Sutherland: Socio-economic characteristics"). Joy to confirm OAD is happy to show the 6% and 20%'),
      ),
      project(
        'Himalayan villages, India',
        [
          'Set up with the Global Himalayan Expedition.',
          'Solar micro-grids brought power, and local women were trained in tourism and hospitality.',
          'Visitors stay with families and stargaze with them, and the families earn directly.',
        ],
        '55',
        'astro-homestays in villages without electricity',
        pdfSource('55 astro-homestays (the PDF also gives "135,000 in revenue" with no currency, so it is left out)'),
      ),
    ]),
  },
  {
    title: 'Train the teachers',
    oneLine: 'Put the schools around you first, and train their teachers.',
    whatToDo: 'Reach both learners and teachers. Teachers trained in astronomy keep students interested in science long after a visit is over.',
    projects: keyed('lessonProject', [
      project(
        'SALT, South Africa',
        ['Over 46,000 learners were reached through workshops in 2016 alone.', 'School visits and job shadowing too, run from a Community Development Centre in Sutherland.'],
        '1,800+',
        'teachers in multi-day training workshops',
        pdfSource('1,800+ teachers and 46,000+ learners (2016)'),
      ),
      project(
        'ALMA, Chile',
        ["Its science and English programmes at a local school, run with specialists, improved students' national test results.", 'It works with local museums on an ethno-astronomy project in Spanish and English.'],
        '80%',
        "of ALMA's staff are Chilean",
        pdfSource('80% of ALMA staff are Chilean'),
      ),
    ]),
  },
])

const tool = (title, description, url) => ({title, description, url})
const toolGroups = keyed('toolGroup', [
  {
    title: 'Dark skies and light pollution',
    links: keyed('toolLink', [
      tool('Light Pollution Map', 'Check how dark the sky is where you are', 'https://www.lightpollutionmap.info/'),
      tool('Using a Sky Quality Meter (SQM-L)', 'Measure your night sky', 'https://drive.google.com/open?id=1boKgl1lwfi-lFRf8eKfF8KlJU2ZLmXDU'),
      tool("Outdoor lighting audits: teacher's guide", 'Survey the lights in your area', 'https://drive.google.com/open?id=10uU-expeKRnFdgTHXIjCZiDQaaOSAzBg'),
      tool('Outdoor lighting zones', 'What each lighting zone means', 'https://drive.google.com/open?id=1BJ93DHlbNVtmcIDlAYz3YacBZ9KNxy8D'),
    ]),
  },
  {
    title: 'Designing and running experiences',
    links: keyed('toolLink', [
      tool('A Design Manual for Astrotourism Experiences', 'Improve the quality and variety of your experiences', 'https://drive.google.com/file/d/1bne99-uam8ev7xlMK_PJo7hmBv0La2qX/view'),
      tool('Implementation guide for the Carnarvon Astro-Guides', 'How a guide programme was set up in South Africa', 'https://drive.google.com/open?id=1V8FVo-1obiHMu8dPa4tJh90DOrwenv4a'),
      tool('Harnessing Dark Skies for Socioeconomic Development in Rural Areas', 'The case for rural night sky tourism', 'https://drive.google.com/open?id=1Qt7D7ByRNVU1sHde6UzhvCMXbbDv5l2K'),
    ]),
  },
  {
    title: 'Hands-on activities',
    links: keyed('toolLink', [
      tool('Build a planetarium box', 'A low-cost activity for visitors and schools', 'https://drive.google.com/file/d/1bUhpuOZJJ2LaY_3Q5mkwlrBnUgGg6dln/view'),
      tool('Build an optical telescope', 'Step-by-step construction guide', 'https://drive.google.com/open?id=1WnwfVTr8BJpVa3mFgHkrVxzt6wESfzU_'),
      tool('Quick reference guide to astronomy', 'The basics to share with guests', 'https://drive.google.com/open?id=1tRLG8kUVJi57vVnmiFB9JFMLKdlFUfkF'),
    ]),
  },
  {
    title: 'Culture and the sky',
    links: keyed('toolLink', [tool('Notes on cultural astronomy in Africa', 'Sky stories and knowledge', 'https://drive.google.com/file/d/1mVxaN5kEcmh63ypcIZ1XCedMuLVqlJlg/view')]),
  },
])

const doc = {
  _id: 'resourcesPage',
  _type: 'resourcesPage',

  intro: 'Everything you need to start a night sky tourism initiative.',
  sourceNote:
    'The nine steps come from the Resources page on astrotourism.astro4dev.org ("Step-by-Step Guide to Starting Your Own Astrotourism Initiative"), with the advice from OAD\'s "Sustainable Local Socio-Economic Development Through Astronomy" (updated 15 January 2025, the guidelines PDF) worked in. Who each guide is for was checked against OAD\'s live Resources page on 2 Dec 2026. The stage names and short labels are new on this page.',
  checkedOn: '2026-12-02',

  guidesIntro: 'Three guides, each written for a different starting point. Pick the one that sounds most like you.',
  guides: keyed('guide', [
    {
      audience: 'I live in a rural community',
      title: 'Night Sky Tourism: A Quick Start Guide + Workbook',
      url: 'https://doi.org/10.5281/zenodo.15870920',
      translations: keyed('translation', [spanish('https://zenodo.org/records/17194808'), persian('https://doi.org/10.5281/zenodo.17582372')]),
      photo: await photo(PHOTOS.rural),
    },
    {
      audience: 'I run a tourism business',
      title: 'A Night Sky Tourism Guide for Tourism Businesses',
      url: 'https://doi.org/10.5281/zenodo.15871078',
      translations: keyed('translation', [spanish('https://zenodo.org/records/17194949'), persian('https://zenodo.org/records/17582152')]),
      photo: await photo(PHOTOS.business),
    },
    {
      audience: 'I work at an observatory',
      title: 'Night Sky Tourism for Communities around Observatories',
      url: 'https://doi.org/10.5281/zenodo.15871175',
      translations: keyed('translation', [spanish('https://zenodo.org/records/17195018'), persian('https://doi.org/10.5281/zenodo.17582281')]),
      photo: await photo(PHOTOS.observatory),
    },
  ]),

  stepsIntro: "In three stages, from finding what makes your place special to joining the community. Each step includes the advice from OAD's guidelines.",
  checklistUrl: 'https://drive.google.com/file/d/10NjNNq9s8ogqCGdm44EKCV0xVQdfq9SN/view',
  guidelinesUrl: PDF,
  stages,

  lessonsIntro: 'What past projects learned about using astronomy for development. Open each lesson to learn more.',
  lessons,
  lessonsSourceText: 'OAD, Sustainable Local Socio-Economic Development Through Astronomy (2025)',
  lessonsSourceUrl: PDF,

  toolGroups,
  overviewText: 'Overview of all OAD astrotourism resources',
  overviewUrl: 'https://zenodo.org/records/17462016',

  exploreCards: keyed('exploreCard', [
    {label: 'Free course', title: 'Astrotourism online course', text: 'Ten modules, free, with a Statement of Participation.', page: '/resources/online-course/'},
    {label: 'Community', title: 'Join the community of practice', text: 'Ask questions and join live sessions on Discord.', page: '/resources/community/'},
    {label: 'Projects', title: 'Browse the project directory', text: 'See what funded projects have done around the world.', page: '/projects/directory/'},
  ]),
}

const existing = await client.fetch('*[_id in ["resourcesPage", "drafts.resourcesPage"]]{_id}')
console.log(write ? 'WRITING' : 'DRY RUN (nothing is changed)')
if (existing.length) {
  console.log(`The Resources page document already exists (${existing.map((d) => d._id).join(', ')}). Nothing to do: this script never overwrites.`)
} else {
  const stepCount = doc.stages.reduce((total, s) => total + s.steps.length, 0)
  console.log(`Would create: ${doc.guides.length} guides (3 photos to upload), ${doc.stages.length} stages with ${stepCount} steps, ${doc.lessons.length} lessons, ${doc.toolGroups.length} tool groups with ${doc.toolGroups.reduce((t, g) => t + g.links.length, 0)} links, ${doc.exploreCards.length} cards.`)
  if (write) {
    await client.createIfNotExists(doc)
    console.log('Created and published. Open Pages, Resources page in the Studio to read it over.')
  } else {
    console.log('To do it, run again with WRITE=1.')
  }
}
