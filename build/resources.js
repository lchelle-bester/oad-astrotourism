// The Resources page (Phase 14, 8 Dec 2026; design in docs/resources/resources-design.md, L'chelle's mock-ups). Loads
// the one published "Resources page" document from Sanity, checks it, and draws the page (/resources/) the way
// community.js and course.js do for their pages. It replaces three pages of the signed-off plan.
//
// Fixed here, not in Sanity: the h1 "Astrotourism resources", the four jump links, the section headings, the stage
// and step numbers, and the words that are the same for everyone ("Download the guide", "Also in", "Checklist
// (PDF)", "Guidelines (PDF)", "Source:", "Keep exploring"). Colours belong to the positions (in the stylesheet).
// The heading "Three lessons from four projects" is worked out from the data (how many lessons, how many different
// projects), so it cannot say something the lessons do not. Every piece of text from Sanity goes through escapeHtml.
//
// The nine steps are written twice, on purpose: once as the route line with a panel (desktop, from 920px) and once
// as a plain list that opens one step at a time (phones). main.js shows one of them; without JavaScript only the
// list shows, with every step open, so the whole guide reads as a list. The two copies use different ids.

const {picture} = require('./news-article')

const PHOTO = '{alt, credit, hotspot, crop, "url": asset->url, "assetId": asset->_id, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}'

const QUERY =
  '*[_id == "resourcesPage"][0]{intro, guidesIntro, ' +
  'guides[]{audience, title, url, translations[]{label, lang, rtl, url}, "photo": photo' + PHOTO + '}, ' +
  'stepsIntro, checklistUrl, guidelinesUrl, ' +
  'stages[]{name, steps[]{title, label, lead, paragraph, lists[]{heading, items[]{text, url}}, terms{heading, items[]{term, meaning}}, columns[]{heading, items}, note{label, text}}}, ' +
  'lessonsIntro, lessons[]{title, oneLine, whatToDo, projects[]{name, figureValue, figureLabel, points}}, lessonsSourceText, lessonsSourceUrl, ' +
  'toolGroups[]{title, links[]{title, description, url}}, overviewText, overviewUrl, ' +
  'exploreCards[]{label, title, text, page, url}}'

const PAGE_FILE = 'resources/index.html'
const PAGE_PATH = '/resources/'
const STAGE_KEYS = ['yellow', 'sand', 'sage']
// the labels of the cards at the end: yellow, light sage, sand (in that order, as in the mock-up)
const CARD_KEYS = ['yellow', 'sage', 'sand']
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']

const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim()
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1)
// "Timor Observatory, Indonesia" -> "Timor Observatory"
const shortName = (name) => clean(name).split(',')[0].trim()
// ["A", "B", "C"] -> "A, B and C"
const andList = (names) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`)

// Reads the page and checks it. Returns null if it has not been published (the page is then left out and the build
// says so). Stops the build with a clear message if it is published but cannot be drawn.
async function loadResources({sanityQuery, safeUrl, pageAddresses}) {
  const row = await sanityQuery(QUERY)
  if (!row) return null
  const fail = (message) => {
    throw new Error(`Resources page: ${message}`)
  }
  const need = (value, what) => {
    if (!clean(value)) fail(`${what} is empty. Fill it in in the Studio.`)
    return clean(value)
  }
  const https = (value, what) => {
    const url = safeUrl(value, ['https:'])
    if (!url) fail(`${what} is not a web address starting with https://.`)
    return url
  }
  const arr = (value) => (Array.isArray(value) ? value : [])

  if (arr(row.guides).length !== 3) fail('it needs exactly three guides.')
  if (arr(row.stages).length !== 3) fail('it needs exactly three stages.')
  if (arr(row.lessons).length !== 3) fail('it needs exactly three lessons.')
  if (!arr(row.toolGroups).length) fail('it needs at least one group of tools.')
  if (arr(row.exploreCards).length < 2 || arr(row.exploreCards).length > 4) fail('"Keep exploring" needs two to four cards.')

  const guides = row.guides.map((g, i) => {
    const where = `guide ${i + 1}`
    let photo = null
    if (g.photo && g.photo.url && g.photo.assetId) {
      if (!clean(g.photo.alt)) fail(`the photo of ${where} has no alt text. Add it in the Studio.`)
      photo = g.photo
    }
    return {
      audience: need(g.audience, `the "who it is for" line of ${where}`),
      title: need(g.title, `the title of ${where}`),
      url: https(g.url, `the download link of ${where}`),
      translations: arr(g.translations).map((t, j) => ({
        label: need(t.label, `the language name ${j + 1} of ${where}`),
        lang: need(t.lang, `the language code ${j + 1} of ${where}`),
        rtl: Boolean(t.rtl),
        url: https(t.url, `the link of language ${j + 1} of ${where}`),
      })),
      photo,
    }
  })

  let n = 0
  const stages = row.stages.map((stage, si) => {
    if (arr(stage.steps).length !== 3) fail(`stage ${si + 1} needs exactly three steps.`)
    return {
      name: need(stage.name, `the name of stage ${si + 1}`),
      steps: stage.steps.map((s) => {
        n += 1
        const where = `step ${n}`
        const lists = arr(s.lists).map((l) => ({
          heading: need(l.heading, `a list heading in ${where}`),
          items: arr(l.items).map((item) => ({
            text: need(item.text, `a list item in ${where}`),
            url: clean(item.url) ? https(item.url, `a list link in ${where}`) : null,
          })),
        }))
        const terms = s.terms && arr(s.terms.items).length
          ? {heading: clean(s.terms.heading), items: s.terms.items.map((t) => ({term: need(t.term, `a term in ${where}`), meaning: need(t.meaning, `the meaning of a term in ${where}`)}))}
          : null
        const columns = arr(s.columns)
        if (columns.length && columns.length !== 2) fail(`${where} has ${columns.length} column(s). Use exactly two, or none.`)
        const note = s.note && clean(s.note.text) ? {label: need(s.note.label, `the side note label in ${where}`), text: clean(s.note.text)} : null
        return {
          n,
          title: need(s.title, `the title of ${where}`),
          label: need(s.label, `the short label of ${where}`),
          lead: need(s.lead, `the lead of ${where}`),
          paragraph: clean(s.paragraph),
          lists,
          terms,
          columns: columns.map((c) => ({heading: need(c.heading, `a column heading in ${where}`), items: arr(c.items).map(clean).filter(Boolean)})),
          note,
        }
      }),
    }
  })

  const lessons = row.lessons.map((l, i) => {
    const where = `lesson ${i + 1}`
    if (!arr(l.projects).length) fail(`${where} needs at least one project.`)
    return {
      title: need(l.title, `the title of ${where}`),
      oneLine: need(l.oneLine, `the one line of ${where}`),
      whatToDo: need(l.whatToDo, `"what to do" of ${where}`),
      projects: l.projects.map((p) => ({
        name: need(p.name, `a project name in ${where}`),
        figureValue: clean(p.figureValue),
        figureLabel: clean(p.figureLabel),
        points: arr(p.points).map(clean).filter(Boolean),
      })),
    }
  })
  // A figure with no label would be a bare number
  for (const l of lessons) for (const p of l.projects) if (p.figureValue && !p.figureLabel) fail(`the figure ${p.figureValue} of "${p.name}" says nothing about what it counts.`)
  const projectNames = []
  for (const l of lessons) for (const p of l.projects) if (!projectNames.includes(shortName(p.name))) projectNames.push(shortName(p.name))

  const toolGroups = row.toolGroups.map((g, i) => ({
    title: need(g.title, `the name of tool group ${i + 1}`),
    links: arr(g.links).map((l, j) => ({
      title: need(l.title, `the title of link ${j + 1} in "${clean(g.title)}"`),
      description: need(l.description, `the description of link ${j + 1} in "${clean(g.title)}"`),
      url: https(l.url, `the link ${j + 1} in "${clean(g.title)}"`),
    })),
  }))
  for (const g of toolGroups) if (!g.links.length) fail(`the tool group "${g.title}" has no links.`)

  const exploreCards = row.exploreCards.map((c, i) => {
    const where = `card ${i + 1} of "Keep exploring"`
    let href = null
    if (clean(c.page)) {
      if (!pageAddresses.includes(c.page)) fail(`${where} points at ${c.page}, which is not a page of this site (see studio/schemaTypes/sitePages.mjs).`)
      href = c.page
    } else {
      href = https(c.url, `the address of ${where}`)
    }
    return {label: need(c.label, `the label of ${where}`), title: need(c.title, `the title of ${where}`), text: need(c.text, `the text of ${where}`), href, external: /^https:/.test(href)}
  })

  return {
    intro: need(row.intro, 'the introduction'),
    guidesIntro: need(row.guidesIntro, 'the introduction of the guides'),
    guides,
    stepsIntro: need(row.stepsIntro, 'the introduction of the nine steps'),
    checklistUrl: https(row.checklistUrl, 'the checklist link'),
    guidelinesUrl: https(row.guidelinesUrl, 'the guidelines link'),
    stages,
    lessonsIntro: need(row.lessonsIntro, 'the introduction of the lessons'),
    lessons,
    projectNames,
    lessonsSourceText: need(row.lessonsSourceText, 'the words of the source line'),
    lessonsSourceUrl: https(row.lessonsSourceUrl, 'the link of the source line'),
    toolGroups,
    overview: {text: need(row.overviewText, 'the overview link words'), url: https(row.overviewUrl, 'the overview link')},
    exploreCards,
  }
}

const OUTSIDE = '<span class="visually-hidden"> (opens another site)</span>'
const ARROW_OUT = '<span class="rs-arrow" aria-hidden="true">&nearr;</span>'

function renderHead(c, h) {
  const links = [['guides', 'Free guides'], ['steps', 'Nine steps'], ['lessons', 'Lessons from past projects'], ['tools', 'More tools']]
    .map(([id, label]) => `<li><a class="rs-pill" href="#${id}">${label}</a></li>`)
    .join('')
  return `
    <header class="rs-head">
      <div class="rs-wrap">
        <h1 class="rs-head__title" id="rs-title">Astrotourism resources</h1>
        <p class="rs-head__intro">${h.escapeHtml(c.intro)}</p>
        <nav class="rs-jump" aria-label="On this page"><ul role="list">${links}</ul></nav>
      </div>
    </header>`
}

function renderGuides(c, h, images) {
  const panels = c.guides
    .map((g, i) => {
      const image = images[i]
      const picturehtml = image
        ? picture(image, h, {sizes: '(min-width: 57.5em) 34vw, 84vw', lazy: i > 0, className: 'rs-guide__img', style: `object-position: ${image.position}`})
        : ''
      const also = g.translations.length
        ? `
          <p class="rs-guide__also">Also in ${g.translations
            .map((t) => `<a href="${h.escapeHtml(t.url)}"><span lang="${h.escapeHtml(t.lang)}"${t.rtl ? ' dir="rtl"' : ''}>${h.escapeHtml(t.label)}</span><span class="visually-hidden">: ${h.escapeHtml(g.title)}, opens another site</span></a>`)
            .join(' &middot; ')}</p>`
        : ''
      return `
        <li class="rs-guide rs-guide--${i + 1}${image ? '' : ' rs-guide--nophoto'}">${picturehtml}
          <div class="rs-guide__text">
            <span class="rs-guide__bar" aria-hidden="true"></span>
            <h3 class="rs-guide__audience">${h.escapeHtml(g.audience)}</h3>
            <p class="rs-guide__title">${h.escapeHtml(g.title)}</p>
            <a class="rs-button" href="${h.escapeHtml(g.url)}">Download the guide ${ARROW_OUT}<span class="visually-hidden">: ${h.escapeHtml(g.title)}</span>${OUTSIDE}</a>${also}
          </div>
        </li>`
    })
    .join('')
  return `
    <section class="rs-section rs-guides" id="guides" aria-labelledby="rs-guides-title">
      <div class="rs-wrap">
        <h2 class="rs-heading" id="rs-guides-title">Free guides</h2>
        <p class="rs-intro">${h.escapeHtml(c.guidesIntro)}</p>
      </div>
      <div class="rs-guides__rail">
        <ul class="rs-guides__list" role="list" aria-label="The three guides">${panels}
        </ul>
      </div>
      <div class="rs-wrap"><p class="rs-guides__hint">Three guides. Swipe to see them all &rarr;</p></div>
    </section>`
}

// ---- The nine steps

const itemHtml = (item, h) => (item.url ? `<a href="${h.escapeHtml(item.url)}">${h.escapeHtml(item.text)}</a>` : h.escapeHtml(item.text))

// The blocks inside a step, in the fixed order: paragraph, lists, terms, two columns. The side note is separate.
// level: the heading level of the block headings (4 under the panel title, 5 under a step heading in the phone list)
function stepBlocks(step, h, level = 4) {
  const parts = []
  if (step.paragraph) parts.push(`<p class="rs-block rs-block__paragraph">${h.escapeHtml(step.paragraph)}</p>`)
  for (const list of step.lists) {
    parts.push(`<div class="rs-block"><h${level} class="rs-block__heading">${h.escapeHtml(list.heading)}</h${level}><ul class="rs-list">${list.items.map((i) => `<li>${itemHtml(i, h)}</li>`).join('')}</ul></div>`)
  }
  if (step.terms) {
    parts.push(`<div class="rs-block">${step.terms.heading ? `<h${level} class="rs-block__heading">${h.escapeHtml(step.terms.heading)}</h${level}>` : ''}<ul class="rs-list rs-list--terms">${step.terms.items.map((t) => `<li><strong>${h.escapeHtml(t.term)}</strong>, ${h.escapeHtml(t.meaning)}</li>`).join('')}</ul></div>`)
  }
  if (step.columns.length) {
    parts.push(`<div class="rs-block rs-columns">${step.columns.map((col) => `<div class="rs-column"><h${level} class="rs-block__heading">${h.escapeHtml(col.heading)}</h${level}><ul class="rs-list">${col.items.map((i) => `<li>${h.escapeHtml(i)}</li>`).join('')}</ul></div>`).join('')}</div>`)
  }
  return parts.join('')
}

const stepNote = (step, h) =>
  step.note ? `<aside class="rs-note"><p class="rs-note__label">${h.escapeHtml(step.note.label)}</p><p class="rs-note__text">${h.escapeHtml(step.note.text)}</p></aside>` : ''

function renderRoute(c, h, steps) {
  const total = steps.length
  const stageNames = c.stages.map((s, i) => `<p class="rs-route__stage rs-route__stage--${STAGE_KEYS[i]}">${h.escapeHtml(s.name)}</p>`).join('')
  const tabs = steps
    .map((s) => {
      const selected = s.n === 1
      return `<button class="rs-tab rs-tab--${STAGE_KEYS[s.stage]}" type="button" role="tab" id="rs-tab-${s.n}" aria-selected="${selected}" aria-controls="rs-panel-${s.n}"${selected ? '' : ' tabindex="-1"'} aria-label="Step ${s.n} of ${total}: ${h.escapeHtml(s.label)}, ${h.escapeHtml(c.stages[s.stage].name)}"><span class="rs-tab__dot" aria-hidden="true"></span><span class="rs-tab__n" aria-hidden="true">${s.n}</span><span class="rs-tab__label" aria-hidden="true">${h.escapeHtml(s.label)}</span></button>`
    })
    .join('')
  const panels = steps
    .map((s) => {
      const prev = steps[s.n - 2]
      const next = steps[s.n]
      const back = prev
        ? `<button class="rs-arrow-button rs-arrow-button--back" type="button" data-step="${prev.n}" aria-label="Previous step: ${h.escapeHtml(prev.label)}"><span aria-hidden="true">&larr;</span></button>`
        : '<span class="rs-arrow-button rs-arrow-button--back rs-arrow-button--off" aria-hidden="true"><span>&larr;</span></span>'
      const forward = next
        ? `<button class="rs-arrow-button rs-arrow-button--next" type="button" data-step="${next.n}" aria-label="Next step: ${h.escapeHtml(next.label)}"><span aria-hidden="true">&rarr;</span></button>`
        : '<span class="rs-arrow-button rs-arrow-button--next rs-arrow-button--off" aria-hidden="true"><span>&rarr;</span></span>'
      return `
        <div class="rs-panel rs-panel--${STAGE_KEYS[s.stage]}" role="tabpanel" id="rs-panel-${s.n}" aria-labelledby="rs-tab-${s.n}"${s.n === 1 ? '' : ' hidden'}>
          <span class="rs-panel__num" aria-hidden="true">${s.n}</span>
          <div class="rs-panel__main">
            <p class="rs-panel__kicker">Step ${s.n} of ${total} &middot; ${h.escapeHtml(c.stages[s.stage].name)}</p>
            <h3 class="rs-panel__title">${h.escapeHtml(s.title)}</h3>
            <p class="rs-panel__lead">${h.escapeHtml(s.lead)}</p>
            <div class="rs-panel__cols"><div class="rs-blocks">${stepBlocks(s, h)}</div>${stepNote(s, h)}</div>
          </div>
          <div class="rs-panel__arrows">${back}${forward}</div>
        </div>`
    })
    .join('')
  return `
        <div class="rs-route" hidden>
          <div class="rs-route__stages" aria-hidden="true">${stageNames}</div>
          <div class="rs-route__tabs" role="tablist" aria-label="The nine steps">${tabs}</div>${panels}
        </div>`
}

function renderStageList(c, h) {
  return `
        <ol class="rs-stages" role="list">${c.stages
          .map(
            (stage, si) => `
          <li class="rs-stage rs-stage--${STAGE_KEYS[si]}">
            <h3 class="rs-stage__name">${h.escapeHtml(stage.name)}</h3>
            <ol class="rs-stage__steps" role="list">${stage.steps
              .map(
                (s) => `
              <li class="rs-step">
                <h4 class="rs-step__heading" id="rs-step-${s.n}-heading"><span class="rs-step__dot" aria-hidden="true"></span><span class="rs-step__n" aria-hidden="true">${s.n}</span><span class="rs-step__title">${h.escapeHtml(s.title)}</span></h4>
                <div class="rs-step__body" id="rs-step-${s.n}-body">
                  <p class="rs-step__lead">${h.escapeHtml(s.lead)}</p>
                  <div class="rs-blocks">${stepBlocks(s, h, 5)}</div>${stepNote(s, h)}
                </div>
              </li>`,
              )
              .join('')}
            </ol>
          </li>`,
          )
          .join('')}
        </ol>`
}

function renderSteps(c, h) {
  const steps = c.stages.flatMap((stage, si) => stage.steps.map((s) => ({...s, stage: si})))
  return `
    <section class="rs-section rs-steps" id="steps" aria-labelledby="rs-steps-title">
      <div class="rs-wrap">
        <div class="rs-steps__head">
          <div class="rs-steps__headtext">
            <h2 class="rs-heading" id="rs-steps-title">Start in nine steps</h2>
            <p class="rs-intro rs-intro--wide">${h.escapeHtml(c.stepsIntro)}<span class="rs-steps__hint" hidden data-click=" Click a step to read it." data-tap=" Tap a step to read it."></span></p>
          </div>
          <p class="rs-steps__pdfs rs-steps__pdfs--top">
            <a class="rs-pill rs-pill--strong" href="${h.escapeHtml(c.checklistUrl)}">Checklist (PDF) ${ARROW_OUT}${OUTSIDE}</a>
            <a class="rs-pill rs-pill--strong" href="${h.escapeHtml(c.guidelinesUrl)}">Guidelines (PDF) ${ARROW_OUT}${OUTSIDE}</a>
          </p>
        </div>${renderRoute(c, h, steps)}
        <div class="rs-steps__list">${renderStageList(c, h)}
        </div>
        <p class="rs-steps__pdfs rs-steps__pdfs--bottom">
          <a class="rs-textlink" href="${h.escapeHtml(c.checklistUrl)}">Download the checklist (PDF)${OUTSIDE}</a>
          <a class="rs-textlink" href="${h.escapeHtml(c.guidelinesUrl)}">Download the guidelines (PDF)${OUTSIDE}</a>
        </p>
      </div>
    </section>`
}

// ---- Lessons

function renderLessons(c, h) {
  const heading = `${cap(WORDS[c.lessons.length] || String(c.lessons.length))} lessons from ${WORDS[c.projectNames.length] || c.projectNames.length} projects`
  const items = c.lessons
    .map((l, i) => {
      const from = andList(
        l.projects.map((p) => shortName(p.name)).filter((name, j, all) => all.indexOf(name) === j),
      )
      const projects = l.projects
        .map(
          (p) => `
              <div class="rs-lesson__project">
                <h3 class="rs-lesson__project-name">${h.escapeHtml(p.name)}</h3>${p.figureValue ? `
                <p class="rs-lesson__figure"><span class="rs-lesson__figure-value">${h.escapeHtml(p.figureValue)}</span><span class="rs-lesson__figure-label">${h.escapeHtml(p.figureLabel)}</span></p>` : ''}${p.points.length ? `
                <ul class="rs-lesson__points">${p.points.map((pt) => `<li>${h.escapeHtml(pt)}</li>`).join('')}</ul>` : ''}
              </div>`,
        )
        .join('')
      return `
        <li class="rs-lesson">
          <details class="rs-lesson__details">
            <summary class="rs-lesson__summary"><span class="rs-lesson__n" aria-hidden="true">${i + 1}</span><span class="rs-lesson__heading"><span class="rs-lesson__title">${h.escapeHtml(l.title)}</span><span class="rs-lesson__from">From ${h.escapeHtml(from)}</span></span><span class="rs-chevron" aria-hidden="true"></span></summary>
            <div class="rs-lesson__open">
              <div class="rs-lesson__what">
                <p class="rs-lesson__line">${h.escapeHtml(l.oneLine)}</p>
                <p class="rs-lesson__todo">${h.escapeHtml(l.whatToDo)}</p>
              </div>
              <div class="rs-lesson__projects">${projects}
              </div>
            </div>
          </details>
        </li>`
    })
    .join('')
  return `
    <section class="rs-lessons" id="lessons" aria-labelledby="rs-lessons-title">
      <div class="rs-wrap">
        <h2 class="rs-heading rs-heading--lessons" id="rs-lessons-title">${heading}</h2>
        <p class="rs-intro rs-intro--lessons">${h.escapeHtml(c.lessonsIntro)}</p>
        <ol class="rs-lessons__list" role="list">${items}
        </ol>
        <p class="rs-lessons__source">Source: <a href="${h.escapeHtml(c.lessonsSourceUrl)}">${h.escapeHtml(c.lessonsSourceText)}</a>${OUTSIDE}.</p>
      </div>
    </section>`
}

// ---- More tools

function renderTools(c, h) {
  const groups = c.toolGroups
    .map(
      (g) => `
          <li class="rs-tools__group">
            <details class="rs-tools__details">
              <summary class="rs-tools__summary"><span class="rs-tools__name">${h.escapeHtml(g.title)}</span><span class="rs-chevron" aria-hidden="true"></span></summary>
              <ul class="rs-tools__links" role="list">${g.links
                .map(
                  (l) => `
                <li><a class="rs-tools__link" href="${h.escapeHtml(l.url)}"><span class="rs-tools__link-text"><span class="rs-tools__link-title">${h.escapeHtml(l.title)}</span><span class="rs-tools__link-desc">${h.escapeHtml(l.description)}</span></span>${ARROW_OUT}${OUTSIDE}</a></li>`,
                )
                .join('')}
              </ul>
            </details>
          </li>`,
    )
    .join('')
  return `
    <section class="rs-section rs-tools" id="tools" aria-labelledby="rs-tools-title">
      <div class="rs-wrap">
        <h2 class="rs-heading" id="rs-tools-title">More tools</h2>
        <ul class="rs-tools__list" role="list">${groups}
        </ul>
        <p class="rs-overview"><a class="rs-textlink" href="${h.escapeHtml(c.overview.url)}">${h.escapeHtml(c.overview.text)}${OUTSIDE}</a></p>
      </div>
    </section>`
}

function renderExplore(c, h) {
  const cards = c.exploreCards
    .map(
      (card, i) => `
          <li class="rs-card rs-card--${CARD_KEYS[i] || 'yellow'}">
            <a class="rs-card__link" href="${h.escapeHtml(card.href)}">
              <span class="rs-card__label">${h.escapeHtml(card.label)}</span>
              <span class="rs-card__title">${h.escapeHtml(card.title)} <span aria-hidden="true">&rarr;</span></span>
              <span class="rs-card__text">${h.escapeHtml(card.text)}</span>${card.external ? OUTSIDE : ''}
            </a>
          </li>`,
    )
    .join('')
  return `
    <section class="rs-explore" aria-labelledby="rs-explore-title">
      <div class="rs-wrap">
        <h2 class="rs-heading rs-heading--explore" id="rs-explore-title">Keep exploring</h2>
        <ul class="rs-explore__list" role="list">${cards}
        </ul>
      </div>
    </section>`
}

// images: the three guide photos as downloaded by build.js (null where a guide has no photo)
function renderResourcesPage(c, h, {images}) {
  return {
    file: PAGE_FILE,
    page: {
      title: 'Resources | Astrotourism',
      description: c.intro,
      canonical: `${h.siteUrl}${PAGE_PATH}`,
      body: renderHead(c, h) + renderGuides(c, h, images) + renderSteps(c, h) + renderLessons(c, h) + renderTools(c, h) + renderExplore(c, h),
    },
  }
}

module.exports = {loadResources, renderResourcesPage}
