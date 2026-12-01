// The Community page (Phase 13, 1 Dec 2026; design in docs/community/, from L'chelle's two mock-ups). Loads the one
// published "Community page" document from Sanity, checks it, and draws the page (/resources/community/) the way
// course.js does for the Online course page.
//
// Fixed here, not in Sanity: the h1 "Astrotourism community", the section headings and small labels, the step
// numbers and the words "Upcoming" and "Past sessions". The sessions are a list in the document: the build compares
// each date with today (UTC, or BUILD_DATE for testing) and puts the ones from today on under Upcoming (soonest
// first) and the earlier ones under Past sessions (newest first). Every piece of text from Sanity goes through
// escapeHtml.

const {picture} = require('./news-article')

const PHOTO_FIELDS =
  '{alt, credit, hotspot, crop, "url": asset->url, "assetId": asset->_id, ' +
  '"width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}'

const QUERY =
  '*[_id == "communityPage"][0]{intro, discordUrl, buttonLabel, "heroPhoto": heroPhoto' + PHOTO_FIELDS + ', ' +
  'whyText, figure{value, sentence}, reasons[]{title, text}, sessionsText, steps[]{title, text}, ' +
  'sessions[]{date, platform, title, summary, url, linkLabel, "postSlug": post->slug.current}, ' +
  'noUpcomingTitle, noUpcomingText, ctaHeading, ctaText}'

const PAGE_FILE = 'resources/community/index.html'
const PAGE_PATH = '/resources/community/'
const PLATFORMS = ['Discord', 'Zoom', 'Online', 'In person']
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']

const clean = (value) => String(value ?? '').replace(/\s+/g, ' ').trim()
const paragraphs = (value) => String(value ?? '').split(/\n\s*\n/).map(clean).filter(Boolean)
const isDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || ''))
// "2026-05-27" -> "27 May 2026"
const longDate = (s) => {
  const [y, m, d] = s.split('-').map(Number)
  return `${d} ${MONTHS[m - 1]} ${y}`
}

// Reads the page and checks it. Returns null if it has not been published (the page is then left out and the build
// says so). Stops the build with a clear message if it is published but cannot be drawn.
async function loadCommunity({sanityQuery, safeUrl, today}) {
  const row = await sanityQuery(QUERY)
  if (!row) return null
  const fail = (message) => {
    throw new Error(`Community page: ${message}`)
  }
  const need = (value, what) => {
    if (!clean(value)) fail(`${what} is empty. Fill it in in the Studio.`)
    return clean(value)
  }
  const discordUrl = safeUrl(row.discordUrl, ['https:'])
  if (!discordUrl) fail('the Discord invite link is not a web address starting with https://.')

  const reasons = Array.isArray(row.reasons) ? row.reasons : []
  if (reasons.length < 3 || reasons.length > 6) fail('it needs three to six reasons to join.')
  const steps = Array.isArray(row.steps) ? row.steps : []
  if (steps.length !== 3) fail('it needs exactly three steps under "How to join a session".')
  if (!row.figure) fail('the big figure is missing.')

  let photo = null
  if (row.heroPhoto && row.heroPhoto.url && row.heroPhoto.assetId) {
    if (!clean(row.heroPhoto.alt)) fail('the photo has no alt text. Add it in the Studio.')
    photo = row.heroPhoto
  }

  const sessions = (Array.isArray(row.sessions) ? row.sessions : []).map((s, i) => {
    const where = `session ${i + 1}`
    if (!isDate(s.date)) fail(`${where} has no date.`)
    if (!PLATFORMS.includes(s.platform)) fail(`${where} ("${clean(s.title)}") has no valid place (Discord, Zoom, Online or In person).`)
    let href = null
    // a news post: only if it is published (an unpublished post has no slug here)
    if (s.postSlug) href = `/news/${s.postSlug}/`
    else if (clean(s.url)) {
      href = safeUrl(s.url, ['https:'])
      if (!href) fail(`${where} ("${clean(s.title)}") has a web address that does not start with https://.`)
    }
    return {
      date: s.date,
      platform: s.platform,
      title: need(s.title, `the title of ${where}`),
      summary: need(s.summary, `the line about ${where}`),
      href,
      external: Boolean(href && /^https?:/.test(href)),
      linkLabel: clean(s.linkLabel) || 'Read the event post',
    }
  })
  const upcoming = sessions.filter((s) => s.date >= today).sort((a, b) => a.date.localeCompare(b.date))
  const past = sessions.filter((s) => s.date < today).sort((a, b) => b.date.localeCompare(a.date))

  return {
    intro: need(row.intro, 'the introduction'),
    discordUrl,
    buttonLabel: need(row.buttonLabel, 'the button words'),
    photo,
    whyText: paragraphs(need(row.whyText, 'the "why join" paragraph')),
    figure: {value: need(row.figure.value, 'the big number'), sentence: need(row.figure.sentence, 'the line under the big number')},
    reasons: reasons.map((r, i) => ({title: need(r.title, `the title of reason ${i + 1}`), text: need(r.text, `the sentence of reason ${i + 1}`)})),
    sessionsText: paragraphs(need(row.sessionsText, 'the live sessions paragraph')),
    steps: steps.map((s, i) => ({title: need(s.title, `the title of step ${i + 1}`), text: need(s.text, `the sentence of step ${i + 1}`)})),
    upcoming,
    past,
    noUpcomingTitle: need(row.noUpcomingTitle, 'the "nothing coming up" heading'),
    noUpcomingText: need(row.noUpcomingText, 'the "nothing coming up" line'),
    ctaHeading: need(row.ctaHeading, 'the heading of the last section'),
    ctaText: need(row.ctaText, 'the sentence of the last section'),
  }
}

// The Discord button, used twice. External, so it says so to screen readers and has no new tab (as everywhere).
function renderButton(c, h) {
  return `<a class="cm-button" href="${h.escapeHtml(c.discordUrl)}">${h.escapeHtml(c.buttonLabel)}<span class="cm-button__arrow" aria-hidden="true">&nearr;</span><span class="visually-hidden"> (opens Discord)</span></a>`
}

function renderHero(c, image, h) {
  const photo = image
    ? `
      <figure class="cm-hero__photo">
        ${picture(image, h, {sizes: '(min-width: 57.5em) 66vw, 100vw', lazy: false, className: 'cm-hero__img', style: `object-position: ${image.position}`})}${clean(image.credit) ? `
        <figcaption class="cm-hero__credit">Photo: ${h.escapeHtml(clean(image.credit))}</figcaption>` : ''}
      </figure>`
    : ''
  return `
    <section class="cm-hero${image ? ' cm-hero--photo' : ''}" aria-labelledby="cm-title">${photo}
      <div class="cm-hero__text">
        <h1 class="cm-hero__title" id="cm-title">Astrotourism community</h1>
        <p class="cm-hero__intro">${h.escapeHtml(c.intro)}</p>
        ${renderButton(c, h)}
      </div>
    </section>`
}

function renderWhy(c, h) {
  const reasons = c.reasons
    .map((r, i) => `
          <li class="cm-reason" data-n="${(i % 5) + 1}"><h3 class="cm-reason__title">${h.escapeHtml(r.title)}</h3><p class="cm-reason__text">${h.escapeHtml(r.text)}</p></li>`)
    .join('')
  return `
    <section class="cm-section cm-why" aria-labelledby="cm-why-title">
      <div class="cm-why__text">
        <p class="cm-eyebrow">Why join</p>
        <h2 class="cm-heading" id="cm-why-title">A place to share what works</h2>
        ${c.whyText.map((p) => `<p class="cm-prose">${h.escapeHtml(p)}</p>`).join('\n        ')}
        <p class="cm-figure"><span class="cm-figure__value">${h.escapeHtml(c.figure.value)}</span> <span class="cm-figure__sentence">${h.escapeHtml(c.figure.sentence)}</span></p>
      </div>
      <ul class="cm-reasons" role="list">${reasons}
      </ul>
    </section>`
}

function renderLive(c, h) {
  const steps = c.steps
    .map((s, i) => `
            <li class="cm-step"><span class="cm-step__num" aria-hidden="true">${i + 1}</span><div class="cm-step__body"><h4 class="cm-step__title">${h.escapeHtml(s.title)}</h4><p class="cm-step__text">${h.escapeHtml(s.text)}</p></div></li>`)
    .join('')
  return `
    <section class="cm-live" aria-labelledby="cm-live-title">
      <div class="cm-live__inner">
        <div class="cm-live__text">
          <p class="cm-eyebrow cm-eyebrow--yellow">Live sessions on Discord</p>
          <h2 class="cm-heading" id="cm-live-title">A conversation, not a webinar</h2>
          ${c.sessionsText.map((p) => `<p class="cm-prose">${h.escapeHtml(p)}</p>`).join('\n          ')}
        </div>
        <div class="cm-live__how">
          <h3 class="cm-subheading">How to join a session</h3>
          <ol class="cm-steps" role="list">${steps}
          </ol>
        </div>
      </div>
    </section>`
}

function sessionLink(s, h, extraClass = '') {
  if (!s.href) return ''
  const external = s.external ? '<span class="visually-hidden"> (opens another site)</span>' : ''
  return `<a class="cm-session__link${extraClass}" href="${h.escapeHtml(s.href)}">${h.escapeHtml(s.linkLabel)} <span aria-hidden="true">&rarr;</span><span class="visually-hidden">: ${h.escapeHtml(s.title)}</span>${external}</a>`
}

function renderSessions(c, h) {
  const upcoming = c.upcoming.length
    ? c.upcoming
        .map((s) => `
        <div class="cm-upcoming">
          <p class="cm-eyebrow">Upcoming</p>
          <p class="cm-upcoming__meta">${longDate(s.date)} · ${h.escapeHtml(s.platform)}</p>
          <h3 class="cm-upcoming__title">${h.escapeHtml(s.title)}</h3>
          <p class="cm-upcoming__text">${h.escapeHtml(s.summary)}</p>${s.href ? `
          ${sessionLink(s, h)}` : ''}
        </div>`)
        .join('')
    : `
        <div class="cm-upcoming">
          <p class="cm-eyebrow">Upcoming</p>
          <h3 class="cm-upcoming__title">${h.escapeHtml(c.noUpcomingTitle)}</h3>
          <p class="cm-upcoming__text">${h.escapeHtml(c.noUpcomingText)}</p>
        </div>`
  const past = c.past.length
    ? `
        <h3 class="cm-subheading cm-past__title">Past sessions</h3>
        <ul class="cm-past" role="list">${c.past
          .map(
            (s) => `
          <li class="cm-session">
            <p class="cm-session__meta">${longDate(s.date)} · ${h.escapeHtml(s.platform)}</p>
            <div class="cm-session__body"><h4 class="cm-session__title">${h.escapeHtml(s.title)}</h4><p class="cm-session__text">${h.escapeHtml(s.summary)}</p></div>
            ${sessionLink(s, h)}
          </li>`,
          )
          .join('')}
        </ul>`
    : ''
  return `
    <section class="cm-section cm-sessions" aria-labelledby="cm-sessions-title">
      <h2 class="cm-heading cm-sessions__heading" id="cm-sessions-title">Community sessions</h2>
      <div class="cm-sessions__list">${upcoming}${past}
      </div>
    </section>`
}

function renderCta(c, h) {
  return `
    <section class="cm-cta" aria-labelledby="cm-cta-title">
      <div class="cm-cta__inner">
        <div class="cm-cta__text">
          <h2 class="cm-cta__heading" id="cm-cta-title">${h.escapeHtml(c.ctaHeading)}</h2>
          <p class="cm-cta__sentence">${h.escapeHtml(c.ctaText)}</p>
        </div>
        ${renderButton(c, h)}
      </div>
    </section>`
}

// image: the photo as downloaded by build.js (or null)
function renderCommunityPage(c, h, {image}) {
  return {
    file: PAGE_FILE,
    page: {
      title: 'Community | Astrotourism',
      description: c.intro,
      canonical: `${h.siteUrl}${PAGE_PATH}`,
      body: renderHero(c, image, h) + renderWhy(c, h) + renderLive(c, h) + renderSessions(c, h) + renderCta(c, h),
    },
  }
}

module.exports = {loadCommunity, renderCommunityPage, longDate}
