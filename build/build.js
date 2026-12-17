// Build script: fetches content from Sanity, fills the placeholders in the
// templates in site/ and writes the finished site to dist/.

const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')
const {pathToFileURL} = require('node:url')
const {renderNewsListPages, postsNeedingFeaturePhoto} = require('./news-pages')
const {renderArticle, picture} = require('./news-article')
const {loadProjects, renderDirectoryPage, renderProjectPage, renderSearchIndex} = require('./projects')
const {loadTheory, renderTheoryPage} = require('./theory')
const {loadImpact, renderImpactPage} = require('./impact')
const {loadCourse, renderCoursePage} = require('./course')
const {loadSurvey, renderSurveyPage} = require('./survey')
const {loadCommunity, renderCommunityPage} = require('./community')
const {loadResources, renderResourcesPage} = require('./resources')

const ROOT = path.join(__dirname, '..')
const SITE_DIR = path.join(ROOT, 'site')
const DIST_DIR = path.join(ROOT, 'dist')

// Sanity project ID and dataset name are not secret (see CLAUDE.md).
const PROJECT_ID = 'gwz91d96'
const DATASET = 'production'
const API_VERSION = '2025-02-19'

// fetch, tried up to three times. The connection to Sanity sometimes drops in
// the middle of a build ("fetch failed"); a second try almost always works.
async function fetchWithRetry(url, tries = 3) {
  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(url)
    } catch (error) {
      if (attempt >= tries) throw error
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt))
    }
  }
}

// Runs a GROQ query against Sanity's public query API and returns the result.
async function sanityQuery(groq) {
  const url =
    `https://${PROJECT_ID}.api.sanity.io/v${API_VERSION}/data/query/${DATASET}` +
    `?query=${encodeURIComponent(groq)}`

  const response = await fetchWithRetry(url)
  if (!response.ok) {
    throw new Error(`Sanity returned ${response.status} ${response.statusText}`)
  }
  const body = await response.json()
  return body.result
}

// Makes text safe to put inside HTML, so that characters like < and & are shown
// as text and never treated as code. Everything from Sanity goes through this.
function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\{/g, '&#123;') // so text from Sanity can never look like a {{placeholder}}
}

function lookup(data, key, match) {
  const value = key.split('.').reduce((obj, part) => (obj == null ? undefined : obj[part]), data)
  if (value === undefined || value === null) {
    throw new Error(`Template placeholder ${match} has no value in the Sanity data.`)
  }
  return value
}

// Replaces each {{name.field}} in the template with the matching value from
// data, escaped. An unknown placeholder stops the build, so typos are caught.
// {{{name.field}}} (three braces) inserts HTML that this script has built itself
// from escaped parts, such as the pillar cards. Never use it for Sanity text directly.
function renderTemplate(template, data) {
  return template
    .replace(/\{\{\{\s*([\w.]+)\s*\}\}\}/g, (match, key) => String(lookup(data, key, match)))
    .replace(/\{\{\s*([\w.]+)\s*\}\}/g, (match, key) => escapeHtml(lookup(data, key, match)))
}

// Replaces each {{> name}} with the contents of site/partials/name.html, so shared
// pieces such as the header are written once and appear on every page.
function insertPartials(template) {
  return template.replace(/\{\{>\s*([\w-]+)\s*\}\}/g, (match, name) => {
    const file = path.join(SITE_DIR, 'partials', `${name}.html`)
    if (!fs.existsSync(file)) {
      throw new Error(`Partial ${match} not found: expected site/partials/${name}.html`)
    }
    return fs.readFileSync(file, 'utf8').trimEnd()
  })
}

// THE FOUR PILLARS (six until 6 Nov 2026)
// The ring's segment shapes, drawn by build/make-pillars-ring.js (the original six-segment
// drawing is kept in docs/pillars/pillars-ring.svg).
const RING_POINTS = [...fs.readFileSync(path.join(__dirname, 'pillars-ring.svg'), 'utf8')
  .matchAll(/<polygon id="segment-(\d)"[^>]* points="([^"]+)"/g)]
  .sort((a, b) => a[1] - b[1])
  .map((m) => m[2])

const pillarId = (i) => `pillar-${i + 1}`

// The segments of the ring: one real button per pillar, holding its own shape
// (only the painted shape reacts to the pointer) and its name. Hidden until
// main.js turns the list of cards into the ring.
function renderPillarTabs(pillars) {
  return pillars.map((pillar, i) => `
          <button class="pillar-tab" id="${pillarId(i)}-tab" type="button" role="tab" aria-selected="false" aria-controls="${pillarId(i)}" tabindex="-1">
            <svg class="pillar-tab__shape" viewBox="0 0 640 640" aria-hidden="true" focusable="false"><polygon points="${RING_POINTS[i]}"/></svg>
            <span class="pillar-tab__label">${escapeHtml(pillar.name.trim())}</span>
          </button>`).join('')
}

// PILLAR PHOTOS (decided 27 Oct 2026: downloaded at build time, served from this
// site, so visitors' browsers never contact Sanity). Each photo is fetched from
// Sanity's image service in two widths and two formats, then written into
// dist/assets/images/pillars/. The file name includes part of the image's id, so
// a replaced photo gets a new name and browsers never show a stale copy.
const PHOTO_WIDTHS = [600, 1100]
const PHOTO_DIR = 'assets/images/pillars'

async function fetchPillarPhotos(pillars) {
  const files = [] // {name, data}, written into dist/ after it is created
  const photos = []
  for (const [i, pillar] of pillars.entries()) {
    const photo = pillar.photo
    if (!photo || !photo.url) {
      photos.push(null)
      continue
    }
    if (!photo.alt || !photo.credit) {
      throw new Error(`Pillar "${pillar.name}": the photo needs alt text and a credit in the Studio.`)
    }
    const id = photo.assetId.split('-')[1].slice(0, 10)
    // Respect a crop set in the Studio: rect=left,top,width,height in pixels
    let rect = ''
    if (photo.crop && photo.width && photo.height) {
      const {left = 0, top = 0, right = 0, bottom = 0} = photo.crop
      const x = Math.round(left * photo.width)
      const y = Math.round(top * photo.height)
      const w = Math.round((1 - left - right) * photo.width)
      const h = Math.round((1 - top - bottom) * photo.height)
      rect = `&rect=${x},${y},${w},${h}`
    }
    const sources = {}
    for (const format of ['webp', 'jpg']) {
      sources[format] = []
      for (const width of PHOTO_WIDTHS) {
        const name = `${pillarId(i)}-${id}-${width}.${format}`
        const url = `${photo.url}?w=${width}&fit=max&fm=${format}&q=${format === 'webp' ? 72 : 78}${rect}`
        const response = await fetchWithRetry(url)
        if (!response.ok) throw new Error(`Could not download the photo for "${pillar.name}" (${response.status}).`)
        files.push({name, data: Buffer.from(await response.arrayBuffer())})
        sources[format].push(`/${PHOTO_DIR}/${name} ${width}w`)
      }
    }
    // The focus point chosen in the Studio (hotspot), as a CSS position, so the
    // important part stays in view however the photo area is shaped
    const hx = Math.round((photo.hotspot?.x ?? 0.5) * 100)
    const hy = Math.round((photo.hotspot?.y ?? 0.5) * 100)
    photos.push({...photo, sources, position: `${hx}% ${hy}%`, fallback: sources.jpg.at(-1).split(' ')[0]})
  }
  return {files, photos}
}

function renderPhoto(photo) {
  if (!photo) {
    // No photo yet: the placeholder, a soft gradient with a mountain line
    return `
          <div class="pillar-card__photo" aria-hidden="true">
            <svg viewBox="0 0 600 240" preserveAspectRatio="none" focusable="false"><path d="M0,190 C90,150 160,175 250,150 C340,125 420,170 500,140 C550,122 580,135 600,128 L600,240 L0,240 Z"/></svg>
          </div>`
  }
  const sizes = '(min-width: 57.5em) 36vw, 100vw'
  return `
          <figure class="pillar-card__photo pillar-card__photo--real">
            <picture>
              <source type="image/webp" srcset="${photo.sources.webp.join(', ')}" sizes="${sizes}">
              <img src="${photo.fallback}" srcset="${photo.sources.jpg.join(', ')}" sizes="${sizes}" alt="${escapeHtml(photo.alt.trim())}" loading="lazy" decoding="async" style="object-position: ${photo.position}">
            </picture>
            <figcaption class="pillar-card__credit">${escapeHtml(photo.credit.trim())}</figcaption>
          </figure>`
}

// The cards: the plain list everyone gets without JavaScript, which becomes the
// panel beside the ring. A pillar without a photo shows the placeholder.
function renderPillarCards(pillars, photos = []) {
  return pillars.map((pillar, i) => {
    const links = (pillar.links || []).map((link) => {
      const href = link.page || link.url
      if (!/^(\/|https?:\/\/)/.test(href || '')) {
        throw new Error(`Pillar "${pillar.name}": link "${link.label}" needs a page or a web address.`)
      }
      return `
              <li><a href="${escapeHtml(href)}">${escapeHtml(link.label.trim())} <span aria-hidden="true">&rarr;</span></a></li>`
    }).join('')
    return `
        <article class="pillar-card" id="${pillarId(i)}" aria-labelledby="${pillarId(i)}-name">${renderPhoto(photos[i])}
          <div class="pillar-card__body">
            <h3 class="pillar-card__name" id="${pillarId(i)}-name">${escapeHtml(pillar.name.trim())}</h3>
            <p class="pillar-card__text">${escapeHtml(pillar.description.trim())}</p>
            <p class="pillar-card__find">Find it on this site</p>
            <ul class="pillar-card__links">${links}
            </ul>
          </div>
        </article>`
  }).join('')
}

// PROOF (the impact figures)
// A figure as it is shown, for example "€111,000+": the number gets its thousands
// comma here, so editors type 111000 in the Studio.
function formatFigure(figure) {
  const number = new Intl.NumberFormat('en-GB').format(figure.value)
  return `${(figure.prefix || '').trim()}${number}${(figure.suffix || '').trim()}`
}

// The three results. Each item reads as one sentence, number first, then the tag
// and place (the CSS shows the tag above the sentence). The dot between tag and
// place is hidden from screen readers, which hear a comma instead.
function renderImpactResults(results) {
  return results.map((result) => `
          <li class="proof__result">
            <p class="proof__result-text"><span class="proof__result-number">${escapeHtml(formatFigure(result))}</span> <span class="proof__result-label">${escapeHtml(result.label.trim())}</span></p>
            <p class="proof__result-tag">${escapeHtml(result.tag.trim())}<span aria-hidden="true"> · </span><span class="visually-hidden">, </span>${escapeHtml(result.place.trim())}</p>
          </li>`).join('')
}

// NEWS AND UPDATES (docs/news/news-design.md)
// The three newest published posts. Their photos are downloaded at build time,
// like the pillar photos, wide (15 by 8) for the desktop cards and the first
// phone card, cut around the hotspot the editor set in the Studio. On phones
// posts 2 and 3 show no photo (the CSS hides it, and as it is lazy-loaded the
// phone never downloads it).

// The category codes stored in Sanity and their labels. Keep in step with
// postCategories in studio/schemaTypes/post.js.
const POST_CATEGORIES = {news: 'News', events: 'Events', 'oad-projects': 'OAD projects'}
const NEWS_DIR = 'assets/images/news'
const PROJECT_DIR = 'assets/images/projects'
const IMPACT_DIR = 'assets/images/impact'
const COURSE_DIR = 'assets/images/course'
const COMMUNITY_DIR = 'assets/images/community'
const RESOURCES_DIR = 'assets/images/resources'
// One shape: wide (15 by 8). The square shape for the phone rows was dropped on
// 30 Oct 2026, when the photos of posts 2 and 3 were taken off phones.
// feature (16 by 9, was 16 by 10 until 6 Nov 2026) is the big photo of the newest post
// on the News page.
const NEWS_SHAPES = {
  wide: {ratio: 15 / 8, widths: [480, 820, 1240]},
  feature: {ratio: 16 / 9, widths: [640, 960, 1400]},
}

// The part of the photo to keep for a shape, in the original's pixels: inside
// the editor's crop, as large as possible, and centred on the hotspot (moved
// back inside the crop if centring would run off its edge).
function cropForShape(photo, ratio) {
  const {left = 0, top = 0, right = 0, bottom = 0} = photo.crop || {}
  const area = {
    x: left * photo.width,
    y: top * photo.height,
    w: (1 - left - right) * photo.width,
    h: (1 - top - bottom) * photo.height,
  }
  const w = Math.min(area.w, area.h * ratio)
  const h = w / ratio
  const centreX = (photo.hotspot?.x ?? 0.5) * photo.width
  const centreY = (photo.hotspot?.y ?? 0.5) * photo.height
  const x = Math.min(Math.max(centreX - w / 2, area.x), area.x + area.w - w)
  const y = Math.min(Math.max(centreY - h / 2, area.y), area.y + area.h - h)
  return {x: Math.round(x), y: Math.round(y), w: Math.round(w), h: Math.round(h)}
}

// The news photos already downloaded by an earlier build, so a build only
// fetches photos that are new or changed (added 6 Nov 2026, after the build
// grew to 41 posts). Lives in .cache/ (git-ignored) on this machine. Files not
// used by this build are deleted at the end, so the folder never grows.
const CACHE_DIR = path.join(ROOT, '.cache', 'news-photos')
const cacheUsed = new Set()

async function downloadCached(url, title, hash, format) {
  const file = path.join(CACHE_DIR, `${hash}.${format}`)
  cacheUsed.add(file)
  if (fs.existsSync(file)) return fs.readFileSync(file)
  const response = await fetchWithRetry(url)
  if (!response.ok) throw new Error(`Could not download the photo for "${title}" (${response.status}).`)
  const data = Buffer.from(await response.arrayBuffer())
  fs.mkdirSync(CACHE_DIR, {recursive: true})
  fs.writeFileSync(file, data)
  return data
}

function pruneCache() {
  if (!fs.existsSync(CACHE_DIR)) return
  for (const name of fs.readdirSync(CACHE_DIR)) {
    const file = path.join(CACHE_DIR, name)
    if (!cacheUsed.has(file)) fs.rmSync(file)
  }
}

// Downloads one post's photo in every shape, width and format. Widths bigger
// than the kept part of the photo are skipped (never blown up), but the
// smallest is always made. Returns the files to write and the srcset lists.
async function fetchNewsPhoto(post, {withFeature = true} = {}) {
  const photo = post.photo
  if (!photo?.url) throw new Error(`News post "${post.title}" has no photo. Add one in the Studio.`)
  const id = photo.assetId.split('-')[1].slice(0, 10)
  const files = []
  const shapes = {}
  for (const [shape, {ratio, widths}] of Object.entries(NEWS_SHAPES)) {
    if (shape === 'feature' && !withFeature) continue
    const rect = cropForShape(photo, ratio)
    const usable = widths.filter((w, i) => i === 0 || w <= rect.w)
    shapes[shape] = {webp: [], jpg: [], width: usable.at(-1), height: Math.round(usable.at(-1) / ratio)}
    for (const format of ['webp', 'jpg']) {
      for (const width of usable) {
        const height = Math.round(width / ratio)
        const url = `${photo.url}?rect=${rect.x},${rect.y},${rect.w},${rect.h}&w=${width}&h=${height}&fit=crop` +
          `&fm=${format}&q=${format === 'webp' ? 72 : 78}`
        // The address holds the asset, the crop, the size and the format, so its
        // hash changes whenever an editor swaps the photo or moves the crop or hotspot.
        // The hash is in the file name too, so browsers never keep an old picture.
        const hash = crypto.createHash('sha1').update(url).digest('hex').slice(0, 8)
        const name = `${post.slug.replace(/[^a-z0-9-]/g, '')}-${id}-${shape}-${width}-${hash}.${format}`
        files.push({name, data: await downloadCached(url, `${post.title}`, hash, format)})
        shapes[shape][format].push(`/${NEWS_DIR}/${name} ${width}w`)
      }
    }
  }
  return {files, shapes}
}

// THE PHOTOS ON ARTICLE PAGES (Phase 7, step e, 6 Nov 2026): the main photo, single
// photos and photos in a row. Like the card photos they are downloaded at build time,
// WebP with a JPG fallback, never enlarged past the original, and served from this site.
// ratio null: the photo's own shape (the editor's crop, no hotspot cut); a ratio
// (such as 3 / 2): cut to that shape around the hotspot. Returns the image as the page
// needs it, and adds the files to write to `files`.
// `dir` is the folder in dist/ the files go to (the project photos use their own, added 10 Nov 2026).
// `native`: also make the photo at its own full width when that falls between the listed widths
// (added 21 Nov 2026 for the Impact page, after the 1200px banner was sent as an 800px file because
// 1280 was too big for it, and was then stretched to 1920 by the browser). Still never enlarged.
// `quality`: the compression of the WebP and the JPG, higher for a big photo that is shown large.
async function fetchArticleImage(photo, post, files, {tag, widths, ratio = null, formats = ['webp', 'jpg'], dir = NEWS_DIR, native = false, quality = {webp: 72, jpg: 78}}) {
  if (!photo || !photo.url || !photo.assetId) return null
  const id = photo.assetId.split('-')[1].slice(0, 10)
  let rect
  if (ratio) {
    rect = cropForShape(photo, ratio)
  } else {
    const {left = 0, top = 0, right = 0, bottom = 0} = photo.crop || {}
    rect = {
      x: Math.round(left * photo.width),
      y: Math.round(top * photo.height),
      w: Math.round((1 - left - right) * photo.width),
      h: Math.round((1 - top - bottom) * photo.height),
    }
  }
  const shape = rect.w / rect.h
  const usable = widths.filter((w, i) => i === 0 || w <= rect.w)
  if (native && usable.at(-1) < rect.w && rect.w < Math.max(...widths)) usable.push(rect.w)
  const image = {
    webp: [], jpg: [], width: usable.at(-1), height: Math.round(usable.at(-1) / shape),
    ratio: shape,
    alt: (photo.alt || '').trim(), caption: (photo.caption || '').trim(), credit: (photo.credit || '').trim(),
    position: `${Math.round((photo.hotspot?.x ?? 0.5) * 100)}% ${Math.round((photo.hotspot?.y ?? 0.5) * 100)}%`,
  }
  for (const format of formats) {
    for (const width of usable) {
      const height = Math.round(width / shape)
      const url = `${photo.url}?rect=${rect.x},${rect.y},${rect.w},${rect.h}&w=${width}` +
        (ratio ? `&h=${height}&fit=crop` : '&fit=max') + `&fm=${format}&q=${quality[format]}`
      const hash = crypto.createHash('sha1').update(url).digest('hex').slice(0, 8)
      const name = `${post.slug.replace(/[^a-z0-9-]/g, '')}-${id}-${tag.replace(/[^a-z0-9-]/gi, '')}-${width}-${hash}.${format}`
      files.push({name, data: await downloadCached(url, post.title, hash, format)})
      image[format].push(`/${dir}/${name} ${width}w`)
    }
  }
  image.src = image.jpg.at(-1).split(' ')[0]
  return image
}

// YOUTUBE STILLS (Phase 7, step f): the picture a video shows before anyone presses play.
// Downloaded at build time from YouTube's image server, so visitors' browsers contact
// YouTube only when they press play. Not every video has every size, so the biggest that
// exists is used (the first two sizes are 16 by 9, the 4 by 3 ones have black bars that
// the CSS crops off). One file per video, WebP, kept in the same cache as the photos.
// A video with no still at all (removed or private) gets a plain card instead.
const YOUTUBE_STILLS = [['maxresdefault', 1280, 720], ['sddefault', 640, 480], ['hqdefault', 480, 360], ['mqdefault', 320, 180]]
const youtubeStills = new Map()

async function findYoutubeStill(id) {
  for (const [size, width, height] of YOUTUBE_STILLS) {
    const name = `youtube-${id}-${size}.webp`
    const file = path.join(CACHE_DIR, name)
    cacheUsed.add(file)
    if (fs.existsSync(file)) return {name, data: fs.readFileSync(file), width, height}
    try {
      const response = await fetchWithRetry(`https://i.ytimg.com/vi_webp/${id}/${size}.webp`)
      if (!response.ok) continue
      const data = Buffer.from(await response.arrayBuffer())
      fs.mkdirSync(CACHE_DIR, {recursive: true})
      fs.writeFileSync(file, data)
      return {name, data, width, height}
    } catch {
      // the connection failed: try the next size, and in the end show the card
    }
  }
  return null
}

// The stills for one article's YouTube videos, found by block key (a playlist has no
// still image). Adds the files to write to `files`.
// `dir` is the folder in dist/ the files go to (news by default; the project pages use their own)
async function fetchYoutubeStills(post, media, files, dir = NEWS_DIR) {
  const stills = {}
  for (const block of post.body || []) {
    if (block._type !== 'youtube') continue
    const source = media.youtubeSource(block.url)
    if (!source || source.kind !== 'video') continue
    if (!youtubeStills.has(source.id)) youtubeStills.set(source.id, await findYoutubeStill(source.id))
    const still = youtubeStills.get(source.id)
    if (!still) continue
    files.push({name: still.name, data: still.data})
    stills[block._key] = {src: `/${dir}/${still.name}`, width: still.width, height: still.height}
  }
  return stills
}

// Every photo one article needs: the main photo and each photo in its text, found by
// the block's key. A row of three is cut square, a row of two 3 by 2.
async function fetchArticleImages(post, files, dir = NEWS_DIR) {
  const images = {
    main: await fetchArticleImage(post.photo, post, files, {tag: 'main', widths: [800, 1312, 2000], dir}),
    // The picture shown when the article is shared (the og:image): the main photo, 1200 wide
    share: await fetchArticleImage(post.photo, post, files, {tag: 'share', widths: [1200], formats: ['jpg'], dir}),
    byKey: {},
  }
  for (const block of post.body || []) {
    if (block._type === 'image') {
      images.byKey[block._key] = await fetchArticleImage(block, post, files, {tag: `photo-${block._key}`, widths: [800, 1312, 2000], dir})
    } else if (block._type === 'imageRow') {
      const ratio = (block.images || []).length === 3 ? 1 : 3 / 2
      for (const photo of block.images || []) {
        images.byKey[photo._key] = await fetchArticleImage(photo, post, files, {tag: `row-${photo._key}`, widths: [480, 960], ratio, dir})
      }
    }
  }
  return images
}

// The address the site is at, for the canonical links, the share pictures, the sitemap and robots.txt
// (they must be full addresses, no slash at the end). The site goes live on IntelliHost at
// https://astrotourism.astro4dev.org (changed 17 Dec 2026, it was the Netlify demo address); the GitHub
// workflow sets SITE_URL too. Set SITE_URL to build for another address, for example a test copy.
const SITE_URL = (process.env.SITE_URL || 'https://astrotourism.astro4dev.org').replace(/\/+$/, '')

// The picture shown when a page with no photo of its own is shared: the hero poster (1920 x 1082).
const DEFAULT_SHARE = {
  shareImage: `${SITE_URL}/assets/video/hero-poster.jpg`,
  shareImageWidth: 1920,
  shareImageHeight: 1082,
  shareImageAlt: 'The Milky Way over a mountain ridge at night',
}

// sitemap.xml and robots.txt, written last from the pages that really exist in dist/ (added 17 Dec 2026), so
// they can never list a page that is not there. The 404 page is left out (it is a message, not a page to find).
function writeSearchFiles() {
  const urls = []
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.html')) urls.push(path.relative(DIST_DIR, full).split(path.sep).join('/'))
    }
  }
  walk(DIST_DIR)
  const addresses = urls
    .filter((file) => file !== '404.html')
    .map((file) => `${SITE_URL}/${file.replace(/(^|\/)index\.html$/, '$1')}`)
    .sort()
  const xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    addresses.map((address) => `  <url><loc>${escapeHtml(address)}</loc></url>`).join('\n') + '\n</urlset>\n'
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), xml)
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`)
  return addresses.length
}

// "2026-07-21" as "21 July 2026"
function formatPostDate(date) {
  return new Date(`${date}T12:00:00Z`).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC'})
}

// The photo for a card. Empty alt text: the title beside it already names the
// post, and the photo is inside the card's link area (alt text stays required
// in Sanity for the article pages).
// The defaults are the homepage card; the News page's featured post passes its
// own shape, class and sizes.
function renderNewsPhoto(shapes, {shape = 'wide', className = 'news-card__photo', sizes = '(min-width: 57.5em) 30vw, 100vw', lazy = true} = {}) {
  const photo = shapes[shape]
  return `
            <picture class="${className}">
              <source type="image/webp" srcset="${photo.webp.join(', ')}" sizes="${sizes}">
              <img src="${photo.jpg.at(-1).split(' ')[0]}" srcset="${photo.jpg.join(', ')}" sizes="${sizes}" width="${photo.width}" height="${photo.height}" alt=""${lazy ? ' loading="lazy"' : ''} decoding="async">
            </picture>`
}

// The cards. In the HTML the title comes before the category and date, so
// screen readers hear the title first; the CSS shows the category and date
// above it. The title link is stretched over the whole card by the CSS, so each
// post is one link.
// The homepage section is the default. The News page passes its own list item
// class, no "lead" card (every card keeps its photo on phones there) and h2
// titles (its h1 is the page title).
function renderNewsCards(posts, {itemClass = 'news__item', lead = true, level = 3} = {}) {
  return posts.map((post, i) => {
    const category = POST_CATEGORIES[post.category]
    if (!category) throw new Error(`News post "${post.title}" has an unknown category "${post.category}".`)
    return `
        <li class="${itemClass}">
          <article class="news-card${lead && i === 0 ? ' news-card--lead' : ''}">${renderNewsPhoto(post.shapes)}
            <div class="news-card__text">
              <h${level} class="news-card__title"><a href="/news/${escapeHtml(post.slug)}/">${escapeHtml(post.title.trim())}</a></h${level}>
              <p class="news-card__meta"><span class="news-card__category">${escapeHtml(category)}</span><span class="news-card__dot" aria-hidden="true">·</span><time datetime="${escapeHtml(post.publishedAt)}">${escapeHtml(formatPostDate(post.publishedAt))}</time></p>
            </div>
          </article>
        </li>`
  }).join('')
}

// SITE SETTINGS (the footer's contact details, social links and partner logos)
const PARTNER_DIR = 'assets/images/partners'
const PARTNER_HEIGHT = 104 // twice the tallest display height (52px on desktop)

// A link from Sanity is only used if it is a full https address (or, where
// allowed, a mailto one). Anything else (javascript:, relative, a typo) is dropped.
function safeUrl(value, schemes = ['https:']) {
  try {
    const url = new URL(String(value))
    return schemes.includes(url.protocol) ? url.href : null
  } catch {
    return null
  }
}

// The Theory of Change diagram file (a PDF or a picture uploaded in the Studio), downloaded at
// build time and served from this site like every other Sanity file (Phase 9, 19 Nov 2026). The
// name on disk holds part of the asset's id, so a replaced file gets a new address and nobody is
// shown a stale copy; the name a visitor's browser saves it under stays the same.
const DOWNLOAD_DIR = 'assets/downloads'
const diagramFiles = [] // {name, data}, written into dist/ once it exists

async function fetchDiagram(diagram) {
  const response = await fetchWithRetry(diagram.url)
  if (!response.ok) throw new Error(`Could not download the Theory of Change diagram file (${response.status}).`)
  const data = Buffer.from(await response.arrayBuffer())
  const ext = String(diagram.extension || path.extname(diagram.url).slice(1) || 'file').toLowerCase().replace(/[^a-z0-9]/g, '')
  const id = String(diagram._id).split('-')[1]?.slice(0, 10) || 'file'
  const name = `astrotourism-theory-of-change-${id}.${ext}`
  diagramFiles.push({name, data})
  return {href: `/${DOWNLOAD_DIR}/${name}`, downloadName: `astrotourism-theory-of-change.${ext}`, ext, size: data.length}
}

// Reads and cleans the site settings, and downloads the partner logos. Never
// throws because the settings are missing: the footer then leaves out whatever
// has no content (no social row, no partners band) and the build carries on.
async function fetchSiteSettings() {
  const raw = await sanityQuery(
    '*[_id == "siteSettings"][0]{contactEmail, homeLinkLabel, homeLinkUrl, socialLinks[]{platform, url}, ' +
      'partners[]{name, url, "alt": logo.alt, "logo": logo.asset->{url, _id, "width": metadata.dimensions.width, "height": metadata.dimensions.height}}}',
  )
  if (!raw) console.warn('No published siteSettings document: the footer will leave out its contact details, social links and partners.')
  const settings = raw || {}

  const social = (settings.socialLinks || [])
    .map((link) => ({platform: link.platform, url: safeUrl(link.url)}))
    .filter((link) => link.platform && link.url)

  const partners = []
  const files = []
  for (const partner of settings.partners || []) {
    if (!partner.logo?.url || !partner.name) continue
    const id = partner.logo._id.split('-')[1].slice(0, 10)
    const name = `${partner.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40)}-${id}.png`
    // PNG keeps the transparent background. fit=max never enlarges past the original.
    const response = await fetchWithRetry(`${partner.logo.url}?h=${PARTNER_HEIGHT}&fit=max&fm=png`)
    if (!response.ok) throw new Error(`Could not download the logo for "${partner.name}" (${response.status}).`)
    const data = Buffer.from(await response.arrayBuffer())
    files.push({name, data})
    // The same logo as WebP, which keeps the transparent background and is about a third of the size (9 Dec 2026,
    // low-data check: the DSTI logo was 59 KB as PNG, 19 KB as WebP). Browsers that know WebP take it; the PNG stays
    // as the fallback for the very old ones.
    const webpName = name.replace(/.png$/, '.webp')
    const webpResponse = await fetchWithRetry(`${partner.logo.url}?h=${PARTNER_HEIGHT}&fit=max&fm=webp&q=80`)
    if (!webpResponse.ok) throw new Error(`Could not download the WebP logo for "${partner.name}" (${webpResponse.status}).`)
    files.push({name: webpName, data: Buffer.from(await webpResponse.arrayBuffer())})
    // The downloaded file is PARTNER_HEIGHT tall (or the original's height if smaller)
    const height = Math.min(PARTNER_HEIGHT, partner.logo.height)
    const width = Math.round((partner.logo.width * height) / partner.logo.height)
    partners.push({name: partner.name, alt: partner.alt || partner.name, width, height, src: `/${PARTNER_DIR}/${name}`, srcWebp: `/${PARTNER_DIR}/${webpName}`, url: safeUrl(partner.url, ['https:', 'http:'])})
  }

  return {
    year: new Date().getFullYear(),
    email: /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']+$/.test(settings.contactEmail || '') ? settings.contactEmail : '',
    homeLinkLabel: settings.homeLinkLabel || 'Part of the IAU Office of Astronomy for Development',
    homeLinkUrl: safeUrl(settings.homeLinkUrl) || 'https://astro4dev.org/',
    social,
    partners,
    files,
  }
}

// THE FOOTER
const NAVIGATION = require('./navigation')
const SOCIAL_ICONS = require('./social-icons')
const SOCIAL_NAMES = {facebook: 'Facebook', instagram: 'Instagram', tiktok: 'TikTok', youtube: 'YouTube', linkedin: 'LinkedIn', x: 'X'}

// The footer's parts as HTML built here from escaped values. A part with no
// content comes back as an empty string, so it is left out of the page.
function renderFooter(settings) {
  const e = escapeHtml

  // Contact: heading, email, social icons
  const social = settings.social.filter((link) => SOCIAL_ICONS[link.platform])
  let contact = ''
  if (settings.email || social.length) {
    const email = settings.email
      ? `
          <p class="footer-contact__email"><a href="mailto:${e(settings.email)}">${e(settings.email)}</a></p>`
      : ''
    const icons = social.length
      ? `
          <ul class="footer-social">${social
          .map((link) => {
            const icon = SOCIAL_ICONS[link.platform]
            return `
            <li><a class="footer-social__link" href="${e(link.url)}" aria-label="OAD on ${SOCIAL_NAMES[link.platform]}"><svg viewBox="${icon.viewBox}" aria-hidden="true" focusable="false"><path fill="currentColor" d="${icon.path}"/></svg></a></li>`
          })
          .join('')}
          </ul>`
      : ''
    contact = `        <div class="footer-contact">
          <h2 class="footer-contact__heading">Contact us</h2>${email}${icons}
        </div>`
  }

  // The site's sections. Every list is written visible: without JavaScript nothing
  // is hidden. A section with pages is a heading, never a link (L'chelle, 9 Dec 2026): plain words on
  // desktop and a button that opens the list on phones (set up by main.js); CSS shows one of them.
  const groups = NAVIGATION.map((section, i) => {
    const id = `footer-group-${i}`
    if (!section.pages) {
      return `          <div class="footer-group footer-group--link">
            <h2 class="footer-group__title"><a class="footer-group__link" href="${e(section.href)}">${e(section.title)}<span class="footer-group__arrow" aria-hidden="true">&rarr;</span></a></h2>${section.subpages ? `
            <ul class="footer-group__list footer-group__subpages">${section.subpages.map((page) => `
              <li><a href="${e(page.href)}">${e(page.title)}</a></li>`).join('')}
            </ul>` : ''}
          </div>`
    }
    return `          <div class="footer-group">
            <h2 class="footer-group__title">
              <span class="footer-group__link">${e(section.title)}</span>
              <button class="footer-group__toggle" type="button" aria-expanded="true" aria-controls="${id}">${e(section.title)}<span class="footer-group__sign" aria-hidden="true"></span></button>
            </h2>
            <ul class="footer-group__list" id="${id}">
${section.pages
                .map((page) => `
              <li><a href="${e(page.href)}">${e(page.title)}</a></li>`)
                .join('')}
            </ul>
          </div>`
  }).join('\n')
  const nav = `        <nav class="footer-nav" aria-label="Footer">
${groups}
        </nav>`

  // The OAD symbol beside the link home, the same file as in the header. Empty alt
  // text: the link's words already name the OAD, so a screen reader hears it once.
  const home = `      <p class="footer-home"><a href="${e(settings.homeLinkUrl)}"><img class="footer-home__logo" src="/assets/images/logos/oad-symbol-colour-transparent-for-dark-bg-300.png" alt="" width="300" height="300" loading="lazy" decoding="async"><span>${e(settings.homeLinkLabel)} <span aria-hidden="true">&#8599;</span></span></a></p>`

  // Partner logos: the band is left out if there are none
  const partners = settings.partners.length
    ? `    <section class="footer-partners" aria-labelledby="footer-partners-title">
      <h2 class="visually-hidden" id="footer-partners-title">Our partners</h2>
      <ul class="footer-partners__list">${settings.partners
        .map((partner) => {
          const img = `<picture><source type="image/webp" srcset="${e(partner.srcWebp)}"><img src="${e(partner.src)}" alt="${e(partner.alt)}" width="${partner.width}" height="${partner.height}" loading="lazy" decoding="async"></picture>`
          return `
        <li>${partner.url ? `<a href="${e(partner.url)}">${img}</a>` : img}</li>`
        })
        .join('')}
      </ul>
    </section>`
    : ''

  return {contact, nav, home, partners}
}

async function main() {
  const hero = await sanityQuery(
    '*[_id == "hero"][0]{headlineWord, headlineRest, subheading, affiliation}',
  )
  if (!hero) {
    throw new Error('No published hero document found in Sanity. Publish it in the Studio.')
  }

  // The case is designed for exactly three statistics (Sanity also enforces this).
  // The source link and checked-on date are records for editors, not shown on the page.
  const caseSection = await sanityQuery(
    '*[_id == "caseSection"][0]{heading, stats[]{value, label, sourceText}}',
  )
  if (!caseSection || !Array.isArray(caseSection.stats) || caseSection.stats.length !== 3) {
    throw new Error('"The case" needs exactly three published statistics. Check it in the Studio.')
  }

  // The four pillars, in order round the circle (Sanity enforces exactly four)
  const pillarsSection = await sanityQuery(
    '*[_id == "pillarsSection"][0]{heading, helper, helperPhone, pillars[]{name, description, links[]{label, page, url}, ' +
      '"photo": photo{alt, credit, hotspot, crop, "url": asset->url, "assetId": asset->_id, ' +
      '"width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}}}',
  )
  if (!pillarsSection || !Array.isArray(pillarsSection.pillars) || pillarsSection.pillars.length !== RING_POINTS.length) {
    throw new Error(`"What we do" needs exactly ${RING_POINTS.length} published pillars (the ring has ${RING_POINTS.length} segments). Check it in the Studio.`)
  }
  pillarsSection.tabs = renderPillarTabs(pillarsSection.pillars)
  pillarsSection.dots = pillarsSection.pillars.map(() => '<i></i>').join('')
  const pillarPhotos = await fetchPillarPhotos(pillarsSection.pillars)
  pillarsSection.cards = renderPillarCards(pillarsSection.pillars, pillarPhotos.photos)

  // Proof: one headline figure and exactly three results (Sanity enforces this).
  // The source fields are records for editors, so they are not fetched.
  const impactSection = await sanityQuery(
    '*[_id == "impactSection"][0]{eyebrow, heading, headline{prefix, value, suffix, label}, ' +
      'results[]{prefix, value, suffix, label, tag, place}, button{label, page, url}}',
  )
  if (!impactSection || !impactSection.headline || !Array.isArray(impactSection.results) || impactSection.results.length !== 3) {
    throw new Error('"Impact (proof)" needs a headline figure and exactly three published results. Check it in the Studio.')
  }
  impactSection.headlineNumber = formatFigure(impactSection.headline)
  impactSection.results = renderImpactResults(impactSection.results)
  const buttonHref = impactSection.button?.page || impactSection.button?.url
  if (!/^(\/|https?:\/\/)/.test(buttonHref || '')) {
    throw new Error('"Impact (proof)": the button needs a page or a web address.')
  }
  impactSection.buttonHref = buttonHref

  // News: every published post, fetched once and used by the homepage (the
  // three newest), the News page and its category pages, and the article pages.
  // Published only: the filter leaves out drafts (their ids start with "drafts."),
  // on top of the public API never showing drafts to a request without a token.
  // Same date: created later first. The body is fetched now for the article pages.
  const allPosts = await sanityQuery(
    '*[_type == "post" && !(_id in path("drafts.**")) && defined(slug.current)] | order(publishedAt desc, _createdAt desc)' +
      '{title, "slug": slug.current, publishedAt, category, "projects": projects[]->{title, "slug": slug.current}, ' +
      // The article: every photo (and every photo in a row) gets its address and size
      'body[]{..., _type == "image" => {"url": asset->url, "assetId": asset->_id, ' +
      '"width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}, ' +
      '_type == "imageRow" => {images[]{..., "url": asset->url, "assetId": asset->_id, ' +
      '"width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}}}, ' +
      '"photo": mainImage{alt, credit, hotspot, crop, "url": asset->url, ' +
      '"assetId": asset->_id, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height}}',
  )
  // The link rules for videos and podcasts, shared with the Studio (which checks the same links)
  const media = await import(pathToFileURL(path.join(ROOT, 'studio', 'schemaTypes', 'mediaLinks.mjs')).href)
  // The button colours and the page list come from the Studio's own files, so the Studio
  // and the articles never disagree about what a colour or a page is
  const buttonColours = await import(pathToFileURL(path.join(ROOT, 'studio', 'schemaTypes', 'buttonColours.mjs')).href)
  const sitePages = await import(pathToFileURL(path.join(ROOT, 'studio', 'schemaTypes', 'sitePages.mjs')).href)
  const buttons = {colours: buttonColours.buttonColours, pages: sitePages.sitePages}
  const newsFiles = []
  // The big "feature" photo is only used by the newest post of each list (see news-pages.js)
  const featureSlugs = postsNeedingFeaturePhoto(allPosts, POST_CATEGORIES)
  for (const post of allPosts) {
    const photo = await fetchNewsPhoto(post, {withFeature: featureSlugs.has(post.slug)})
    post.shapes = photo.shapes
    newsFiles.push(...photo.files)
    post.images = await fetchArticleImages(post, newsFiles)
    post.images.youtube = await fetchYoutubeStills(post, media, newsFiles)
  }
  const posts = allPosts.slice(0, 3)
  // No posts: the section is left out of the page altogether
  const newsSection = {cards: renderNewsCards(posts), html: ''}
  if (posts.length) {
    const partial = insertPartials(fs.readFileSync(path.join(SITE_DIR, 'partials', 'news.html'), 'utf8').trimEnd())
    newsSection.html = renderTemplate(partial, {newsSection})
  }

  // The project directory: every published project, checked before anything is written
  const projects = await loadProjects({sanityQuery, safeUrl, root: ROOT})
  // A project's photo, at its own shape (the editor's crop). The cards cut it to a wide strip
  // with CSS around the hotspot; the project page uses the same files, so the widest is bigger.
  // The news of each project (10 Nov 2026): the posts in OAD projects that name it, newest
  // first (allPosts already is). A post whose category is not OAD projects is ignored, and so
  // is a link to a project that is gone or not published.
  const projectSlugs = new Set(projects.map((p) => p.slug))
  const newsByProject = new Map()
  for (const post of allPosts) {
    post.projectLinks = post.category === 'oad-projects'
      ? (post.projects || []).filter((p) => p && p.slug && projectSlugs.has(p.slug))
      : []
    for (const link of post.projectLinks) {
      if (!newsByProject.has(link.slug)) newsByProject.set(link.slug, [])
      newsByProject.get(link.slug).push(post)
    }
  }
  const projectFiles = []
  for (const project of projects) {
    if (project.photo) project.image = await fetchArticleImage(project.photo, project, projectFiles, {tag: 'photo', widths: [640, 1000, 1400, 2000], dir: PROJECT_DIR})
    // The photos and video stills in the page content (11 Nov 2026), the same way as for an article.
    // The wide photo above is fetched once, so the stand-in has none.
    if (project.body) {
      const content = {slug: project.slug, title: project.title, photo: null, body: project.body}
      project.bodyImages = await fetchArticleImages(content, projectFiles, PROJECT_DIR)
      project.bodyImages.youtube = await fetchYoutubeStills(content, media, projectFiles, PROJECT_DIR)
    }
  }

  // The Impact page (Phase 10): the banner photo and one photo per chapter, at their own shape (the
  // editor's crop). The CSS cuts them to fit around the hotspot, so the widest is bigger than the
  // widest place they are shown. Left out, with a note, until the document is published.
  const impact = await loadImpact({sanityQuery})
  const impactFiles = []
  const impactImages = {hero: null, chapters: []}
  if (impact) {
    const stand = {slug: 'impact', title: 'Impact page'}
    // native: the photo at its own full width too; the banner also at a higher quality (it is shown
    // across the whole screen, and the original is only 1200px wide, so every bit of it counts)
    if (impact.heroPhoto) impactImages.hero = await fetchArticleImage(impact.heroPhoto, stand, impactFiles, {tag: 'banner', widths: [800, 1280, 1920, 2560], dir: IMPACT_DIR, native: true, quality: {webp: 84, jpg: 88}})
    for (const chapter of impact.chapters) {
      impactImages.chapters.push(chapter.photo ? await fetchArticleImage(chapter.photo, stand, impactFiles, {tag: `chapter-${chapter.number}`, widths: [640, 1000, 1500, 2000], dir: IMPACT_DIR, native: true, quality: {webp: 78, jpg: 82}}) : null)
    }
  }

  // The Online course page (Phase 11): its optional photo, the backdrop of the top band (at its own shape; the
  // stylesheet cuts it around the editor's hotspot and darkens it). Left out, with a note, until the document is published.
  const course = await loadCourse({sanityQuery, safeUrl, root: ROOT})
  const courseFiles = []
  let courseImage = null
  if (course && course.photo) {
    courseImage = await fetchArticleImage(course.photo, {slug: 'online-course', title: 'Online course page'}, courseFiles, {tag: 'hero', widths: [800, 1280, 1920, 2560], dir: COURSE_DIR, native: true, quality: {webp: 78, jpg: 82}})
  }

  // The preview video's thumbnail, downloaded now and served from this site (same code as the news videos).
  // Without one (a private or removed video) the card is plain navy.
  let courseVideoStill = null
  if (course && course.video) {
    if (!youtubeStills.has(course.video.id)) youtubeStills.set(course.video.id, await findYoutubeStill(course.video.id))
    const still = youtubeStills.get(course.video.id)
    if (still) {
      courseFiles.push({name: still.name, data: still.data})
      courseVideoStill = {src: `/${COURSE_DIR}/${still.name}`, width: still.width, height: still.height}
    }
  }

  // The Community page (Phase 13): its optional photo, at its own shape (the stylesheet cuts it around the editor's
  // hotspot). Sessions are sorted by today's date (UTC; BUILD_DATE=YYYY-MM-DD overrides it for testing). Left out,
  // with a note, until the document is published.
  const today = /^\d{4}-\d{2}-\d{2}$/.test(process.env.BUILD_DATE || '') ? process.env.BUILD_DATE : new Date().toISOString().slice(0, 10)
  const community = await loadCommunity({sanityQuery, safeUrl, today})
  const communityFiles = []
  let communityImage = null
  if (community && community.photo) {
    communityImage = await fetchArticleImage(community.photo, {slug: 'community', title: 'Community page'}, communityFiles, {tag: 'hero', widths: [800, 1280, 1920, 2560], dir: COMMUNITY_DIR, native: true, quality: {webp: 78, jpg: 82}})
  }

  // The Resources page (Phase 14): the three guide photos, cut 4 by 5 around the editor's hotspot (the panels are
  // taller than wide). Left out, with a note, until the document is published.
  const sitePagesModule = await import(pathToFileURL(path.join(ROOT, 'studio', 'schemaTypes', 'sitePages.mjs')).href)
  const resources = await loadResources({sanityQuery, safeUrl, pageAddresses: sitePagesModule.sitePages.map((p) => p.value)})
  const resourcesFiles = []
  const resourcesImages = []
  if (resources) {
    for (const [i, guide] of resources.guides.entries()) {
      resourcesImages.push(await fetchArticleImage(guide.photo, {slug: `resources-guide-${i + 1}`, title: `Resources page, guide ${i + 1}`}, resourcesFiles, {tag: 'guide', widths: [480, 800, 1100], ratio: 4 / 5, dir: RESOURCES_DIR, quality: {webp: 76, jpg: 80}}))
    }
  }

  const siteSettings = await fetchSiteSettings()

  const footer = renderFooter(siteSettings)

  // newsCurrent marks "News" in the header on the News section's pages
  const data = {hero, caseSection, pillarsSection, impactSection, newsSection, siteSettings, footer, nav: {homeCurrent: '', newsCurrent: '', projectsCurrent: '', directoryCurrent: '', theoryCurrent: '', impactCurrent: '', resourcesCurrent: '', resourcesPageCurrent: '', courseCurrent: '', surveyCurrent: '', communityCurrent: ''}}

  // Start from a clean dist/ and copy everything from site/ into it,
  // apart from the partials, which only exist to be inserted into pages.
  fs.rmSync(DIST_DIR, {recursive: true, force: true})
  fs.cpSync(SITE_DIR, DIST_DIR, {
    recursive: true,
    filter: (source) => !source.startsWith(path.join(SITE_DIR, 'partials')) && !source.startsWith(path.join(SITE_DIR, 'templates')),
  })

  // The pillar photos downloaded from Sanity
  fs.mkdirSync(path.join(DIST_DIR, PHOTO_DIR), {recursive: true})
  for (const file of pillarPhotos.files) {
    fs.writeFileSync(path.join(DIST_DIR, PHOTO_DIR, file.name), file.data)
  }

  // The news photos downloaded from Sanity
  fs.mkdirSync(path.join(DIST_DIR, NEWS_DIR), {recursive: true})
  for (const file of newsFiles) {
    fs.writeFileSync(path.join(DIST_DIR, NEWS_DIR, file.name), file.data)
  }

  // The project photos downloaded from Sanity
  fs.mkdirSync(path.join(DIST_DIR, PROJECT_DIR), {recursive: true})
  for (const file of projectFiles) {
    fs.writeFileSync(path.join(DIST_DIR, PROJECT_DIR, file.name), file.data)
  }

  // The Impact page photos downloaded from Sanity
  if (impactFiles.length) {
    fs.mkdirSync(path.join(DIST_DIR, IMPACT_DIR), {recursive: true})
    for (const file of impactFiles) fs.writeFileSync(path.join(DIST_DIR, IMPACT_DIR, file.name), file.data)
  }

  // The Online course page photo downloaded from Sanity
  if (courseFiles.length) {
    fs.mkdirSync(path.join(DIST_DIR, COURSE_DIR), {recursive: true})
    for (const file of courseFiles) fs.writeFileSync(path.join(DIST_DIR, COURSE_DIR, file.name), file.data)
  }

  // The Community page photo downloaded from Sanity
  if (communityFiles.length) {
    fs.mkdirSync(path.join(DIST_DIR, COMMUNITY_DIR), {recursive: true})
    for (const file of communityFiles) fs.writeFileSync(path.join(DIST_DIR, COMMUNITY_DIR, file.name), file.data)
  }

  // The Resources page photos downloaded from Sanity
  if (resourcesFiles.length) {
    fs.mkdirSync(path.join(DIST_DIR, RESOURCES_DIR), {recursive: true})
    for (const file of resourcesFiles) fs.writeFileSync(path.join(DIST_DIR, RESOURCES_DIR, file.name), file.data)
  }

  // The partner logos downloaded from Sanity
  fs.mkdirSync(path.join(DIST_DIR, PARTNER_DIR), {recursive: true})
  for (const file of siteSettings.files) {
    fs.writeFileSync(path.join(DIST_DIR, PARTNER_DIR, file.name), file.data)
  }

  // The homepage's search description and share tags: the hero's subheading and affiliation line (both
  // editable in Sanity), so the description can never disagree with the page.
  const endSentence = (text) => (/[.!?]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`)
  const homePage = {
    title: 'Astrotourism | IAU Office of Astronomy for Development',
    description: `${endSentence(hero.subheading)} ${endSentence(hero.affiliation)}`,
    canonical: `${SITE_URL}/`,
    ...DEFAULT_SHARE,
  }

  // Every page at the top of site/ (index.html, 404.html, ...): insert the
  // partials, then fill the placeholders, overwriting the copies in dist/.
  const pages = fs.readdirSync(DIST_DIR).filter((name) => name.endsWith('.html'))
  for (const name of pages) {
    const page = path.join(DIST_DIR, name)
    const html = insertPartials(fs.readFileSync(page, 'utf8'))
    // the homepage marks "Home" in the phone menu as the current page, and has head tags made from the hero's own words
    const pageData = name === 'index.html' ? {...data, nav: {...data.nav, homeCurrent: ' aria-current="page"'}, page: homePage} : data
    fs.writeFileSync(page, renderTemplate(html, pageData))
  }

  // The News section's list pages: one template, filled in once per page
  const listTemplate = insertPartials(fs.readFileSync(path.join(SITE_DIR, 'templates', 'news-list.html'), 'utf8'))
  const listPages = renderNewsListPages(allPosts, {
    escapeHtml, renderNewsCards, renderNewsPhoto, formatPostDate, POST_CATEGORIES,
    siteUrl: SITE_URL, share: DEFAULT_SHARE,
  })
  for (const {file, page} of listPages) {
    const target = path.join(DIST_DIR, file)
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.writeFileSync(target, renderTemplate(listTemplate, {...data, page, nav: {...data.nav, newsCurrent: ' aria-current="page"'}}))
  }

  console.log(`Built ${pages.join(', ')} with hero:`, hero.headlineWord, hero.headlineRest)
  // One page per post. Blocks the renderer does not draw yet (photos, buttons, videos,
  // podcasts: steps e to g of Phase 7) are counted here so nothing goes missing unseen.
  const articleTemplate = insertPartials(fs.readFileSync(path.join(SITE_DIR, 'templates', 'news-article.html'), 'utf8'))
  const notDrawn = {}
  for (const post of allPosts) {
    const {file, page, skipped} = renderArticle(post, {escapeHtml, safeUrl, formatPostDate, POST_CATEGORIES, media, buttons, allPosts, renderNewsCards, siteUrl: SITE_URL})
    const target = path.join(DIST_DIR, file)
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.writeFileSync(target, renderTemplate(articleTemplate, {...data, page}))
    for (const [type, count] of Object.entries(skipped)) notDrawn[type] = (notDrawn[type] || 0) + count
  }

  // The project directory page and one page per project
  const projectTemplate = insertPartials(fs.readFileSync(path.join(SITE_DIR, 'templates', 'project.html'), 'utf8'))
  const directoryTemplate = insertPartials(fs.readFileSync(path.join(SITE_DIR, 'templates', 'project-directory.html'), 'utf8'))
  // Buttons in the page content sit on the dark page: a colour that is under 3:1 against it gets a white edge
  const projectHelpers = {escapeHtml, picture, formatPostDate, newsByProject, safeUrl, media, buttons, buttonBackdrop: '#0f1b2b', buttonEdge: '#ffffff', siteUrl: SITE_URL}
  const directory = renderDirectoryPage(projects, projectHelpers)
  const projectPages = projects.map((project) => renderProjectPage(project, projects, projectHelpers))
  // Blocks in a project's page content that the page could not draw (a button with no address, and so on)
  const notDrawnInProjects = {}
  for (const {skipped} of projectPages) for (const [type, count] of Object.entries(skipped || {})) notDrawnInProjects[type] = (notDrawnInProjects[type] || 0) + count
  // The header marks "Projects and impact" as the section on all of these pages, and the
  // directory page itself as the current page
  const projectNav = {...data.nav, projectsCurrent: ' aria-current="true"'}
  const directoryNav = {...projectNav, directoryCurrent: ' aria-current="page"'}
  for (const [template, nav, {file, page}] of [[directoryTemplate, directoryNav, directory], ...projectPages.map((p) => [projectTemplate, projectNav, p])]) {
    const target = path.join(DIST_DIR, file)
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.writeFileSync(target, renderTemplate(template, {...data, nav, page}))
  }

  // The words the directory's search looks in, fetched only when someone searches
  fs.writeFileSync(path.join(DIST_DIR, 'projects', 'directory', 'search.json'), renderSearchIndex(projects))

  // The Theory of Change page (Phase 9). Left out, with a note, until the document is published.
  const theory = await loadTheory({sanityQuery, safeUrl, root: ROOT})
  if (theory) {
    const diagramFile = theory.diagram ? await fetchDiagram(theory.diagram) : null
    if (diagramFiles.length) {
      fs.mkdirSync(path.join(DIST_DIR, DOWNLOAD_DIR), {recursive: true})
      for (const file of diagramFiles) fs.writeFileSync(path.join(DIST_DIR, DOWNLOAD_DIR, file.name), file.data)
    }
    const sdgDir = path.join(SITE_DIR, 'assets', 'images', 'sdg')
    const iconFiles = fs.existsSync(sdgDir) ? fs.readdirSync(sdgDir) : []
    const {file, page} = renderTheoryPage(theory, {escapeHtml, siteUrl: SITE_URL}, {diagramFile, iconFiles})
    const theoryTemplate = insertPartials(fs.readFileSync(path.join(SITE_DIR, 'templates', 'theory-of-change.html'), 'utf8'))
    const target = path.join(DIST_DIR, file)
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.writeFileSync(target, renderTemplate(theoryTemplate, {...data, nav: {...data.nav, projectsCurrent: ' aria-current="true"', theoryCurrent: ' aria-current="page"'}, page}))
    console.log(`Theory of Change page: written, ${theory.pathways.length} pathways, ${theory.goals.length} goals, ${diagramFile ? `diagram for download (${diagramFile.ext})` : 'no diagram file uploaded, so no download button'}, ${iconFiles.length ? `${iconFiles.length} SDG icon files` : 'no SDG icon files (number tiles are shown)'}`)
  } else {
    console.log('Theory of Change page: not published in Sanity yet, so the page is not written.')
  }

  // The Impact page (Phase 10)
  if (impact) {
    const {file, page} = renderImpactPage(impact, {escapeHtml, siteUrl: SITE_URL}, {images: impactImages, projects})
    const impactTemplate = insertPartials(fs.readFileSync(path.join(SITE_DIR, 'templates', 'impact.html'), 'utf8'))
    const target = path.join(DIST_DIR, file)
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.writeFileSync(target, renderTemplate(impactTemplate, {...data, nav: {...data.nav, projectsCurrent: ' aria-current="true"', impactCurrent: ' aria-current="page"'}, page}))
    const figures = impact.chapters.flatMap((c) => c.figures)
    console.log(`Impact page: written, ${impact.chapters.length} chapters, ${figures.length} figures,${impactFiles.length} photo files, ${impactImages.hero ? 'banner photo' : 'no banner photo (plain night sky)'}`)
  } else {
    console.log('Impact page: not published in Sanity yet, so the page is not written.')
  }

  // The Online course page (Phase 11)
  if (course) {
    const {file, page} = renderCoursePage(course, {escapeHtml, siteUrl: SITE_URL}, {image: courseImage, videoStill: courseVideoStill})
    const courseTemplate = insertPartials(fs.readFileSync(path.join(SITE_DIR, 'templates', 'online-course.html'), 'utf8'))
    const target = path.join(DIST_DIR, file)
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.writeFileSync(target, renderTemplate(courseTemplate, {...data, nav: {...data.nav, resourcesCurrent: ' aria-current="true"', courseCurrent: ' aria-current="page"'}, page}))
    const modules = course.parts.reduce((sum, p) => sum + p.modules.length, 0)
    console.log(`Online course page: written, ${course.parts.length} parts, ${modules} modules, ${course.outcomes.length} outcomes, ${course.video ? (courseVideoStill ? 'preview video with thumbnail' : 'preview video (no thumbnail found, plain card)') : 'no preview video (block left out)'}, ${courseImage ? 'photo' : 'no photo'}`)
  } else {
    console.log('Online course page: not published in Sanity yet, so the page is not written.')
  }

  // The Community page (Phase 13)
  if (community) {
    const {file, page} = renderCommunityPage(community, {escapeHtml, siteUrl: SITE_URL}, {image: communityImage})
    const communityTemplate = insertPartials(fs.readFileSync(path.join(SITE_DIR, 'templates', 'community.html'), 'utf8'))
    const target = path.join(DIST_DIR, file)
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.writeFileSync(target, renderTemplate(communityTemplate, {...data, nav: {...data.nav, resourcesCurrent: ' aria-current="true"', communityCurrent: ' aria-current="page"'}, page}))
    console.log(`Community page: written, ${community.reasons.length} reasons, ${community.upcoming.length} upcoming and ${community.past.length} past sessions, ${communityImage ? 'photo' : 'no photo'}`)
  } else {
    console.log('Community page: not published in Sanity yet, so the page is not written.')
  }

  // The Resources page (Phase 14)
  if (resources) {
    const {file, page} = renderResourcesPage(resources, {escapeHtml, siteUrl: SITE_URL}, {images: resourcesImages})
    const resourcesTemplate = insertPartials(fs.readFileSync(path.join(SITE_DIR, 'templates', 'resources.html'), 'utf8'))
    const target = path.join(DIST_DIR, file)
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.writeFileSync(target, renderTemplate(resourcesTemplate, {...data, nav: {...data.nav, resourcesCurrent: ' aria-current="true"', resourcesPageCurrent: ' aria-current="page"'}, page}))
    const stepCount = resources.stages.reduce((sum, st) => sum + st.steps.length, 0)
    console.log(`Resources page: written, ${resources.guides.length} guides (${resourcesImages.filter(Boolean).length} with a photo), ${stepCount} steps, ${resources.lessons.length} lessons, ${resources.toolGroups.length} tool groups, ${resources.exploreCards.length} cards`)
  } else {
    console.log('Resources page: not published in Sanity yet, so the page is not written.')
  }

  // The Global Survey Report page (Phase 12): counted from the survey response documents. Left out, with a note,
  // until the page document is published and there is at least one response.
  const survey = await loadSurvey({sanityQuery, safeUrl, root: ROOT})
  if (survey && survey.stats) {
    const {file, page} = renderSurveyPage(survey, {escapeHtml, siteUrl: SITE_URL})
    const surveyTemplate = insertPartials(fs.readFileSync(path.join(SITE_DIR, 'templates', 'survey-report.html'), 'utf8'))
    const target = path.join(DIST_DIR, file)
    fs.mkdirSync(path.dirname(target), {recursive: true})
    fs.writeFileSync(target, renderTemplate(surveyTemplate, {...data, nav: {...data.nav, projectsCurrent: ' aria-current="true"', surveyCurrent: ' aria-current="page"'}, page}))
    const s = survey.stats
    console.log(`Global Survey Report page: written, ${s.n} responses, ${s.countryCount} countries${s.regionCount ? ` and ${s.regionCount} region` : ''}, ${s.continents.filter((c) => c.count > 0).length} continents`)
  } else if (survey) {
    console.log('Global Survey Report page: published, but there are no survey responses in Sanity yet, so the page is not written.')
  } else {
    console.log('Global Survey Report page: not published in Sanity yet, so the page is not written.')
  }

  pruneCache()
  console.log(`Sitemap: ${writeSearchFiles()} pages in sitemap.xml, robots.txt written (site address ${SITE_URL})`)
  console.log(`Projects: ${projects.length} published projects, 1 directory page, ${projectPages.length} project pages`)
  if (Object.keys(notDrawnInProjects).length) console.log('Blocks not drawn on project pages (check the content):', JSON.stringify(notDrawnInProjects))
  console.log(`Project pages with page content: ${projects.filter((p) => p.body).length}`)
  console.log(`Project photos: ${projects.filter((p) => p.image).length}; news linked to projects: ${[...newsByProject.values()].reduce((n, posts) => n + posts.length, 0)} links on ${newsByProject.size} project pages`)
  console.log(`News:${allPosts.length} published posts, ${listPages.length} list pages, ${allPosts.length} article pages`)
  if (Object.keys(notDrawn).length) console.log('Blocks not drawn in articles (check the posts):', JSON.stringify(notDrawn))
  console.log(`Site settings: ${siteSettings.social.length} social links, ${siteSettings.partners.length} partner logos`)
}

// Only run the build when this file is started directly (node build/build.js),
// so the functions above can also be loaded and tested on their own.
if (require.main === module) {
  main().catch((error) => {
    console.error('Build failed:', error.message)
    process.exit(1)
  })
}

module.exports = {escapeHtml, renderTemplate, insertPartials}
