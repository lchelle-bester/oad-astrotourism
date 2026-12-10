// OAD Astrotourism: main.js


// NAV
// Dropdowns (desktop) and sections of the phone menu are buttons with
// aria-expanded; the CSS shows the list after a button whose value is "true".
// The phone menu button opens the whole nav as a full-screen panel.

const header = document.querySelector('.site-header')
const nav = document.querySelector('.site-nav')
const menuButton = document.querySelector('.menu-button')
const navToggles = document.querySelectorAll('.site-nav__toggle')
const main = document.querySelector('main')

function isOpen(button) {
  return button.getAttribute('aria-expanded') === 'true'
}

// Closes every open section, apart from the one passed in (if any)
function closeSections(except) {
  navToggles.forEach((toggle) => {
    if (toggle !== except) toggle.setAttribute('aria-expanded', 'false')
  })
}

function setMenu(open) {
  menuButton.setAttribute('aria-expanded', String(open))
  menuButton.setAttribute('aria-label', open ? 'Close menu' : 'Menu')
  header.classList.toggle('is-menu-open', open)
  document.documentElement.classList.toggle('no-scroll', open)
  // inert: while the menu covers the page, nothing behind it can get focus
  main.inert = open
  if (!open) closeSections()
}

if (header && nav && menuButton && main) {
  // One section open at a time
  navToggles.forEach((toggle) => {
    toggle.addEventListener('click', () => {
      const wasOpen = isOpen(toggle)
      closeSections(toggle)
      toggle.setAttribute('aria-expanded', String(!wasOpen))
    })
  })

  menuButton.addEventListener('click', () => setMenu(!isOpen(menuButton)))

  // Escape closes the menu, or else the open dropdown, and puts focus back
  // on the button that opened it
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return
    const openToggle = [...navToggles].find(isOpen)
    if (isOpen(menuButton)) {
      setMenu(false)
      menuButton.focus()
    } else if (openToggle) {
      closeSections()
      openToggle.focus()
    }
  })

  // A click outside the nav closes any open dropdown
  document.addEventListener('click', (event) => {
    if (!nav.contains(event.target)) closeSections()
  })

  // Tabbing out of the nav closes any open dropdown
  nav.addEventListener('focusout', (event) => {
    if (!nav.contains(event.relatedTarget)) closeSections()
  })

  // Widening the window to the desktop header resets the phone menu
  window.matchMedia('(min-width: 77.5em)').addEventListener('change', () => setMenu(false))

  // The phone menu button stays fixed while the page scrolls. Once the logo
  // row has scrolled away it gets a navy circle behind it, so it shows over
  // whatever is underneath.
  const homeLink = header.querySelector('.site-home')
  // At the bottom of the page the button goes away (30 Oct 2026), so it never
  // sits on top of the footer: once the footer's top edge has scrolled up past
  // the middle of the screen. (Not the button itself: on a phone the page ends
  // before the footer's top can reach the button.) The footer has the site's
  // links anyway.
  const pageFooter = document.querySelector('.site-footer')
  function updateMenuButton() {
    const pastHeader = homeLink ? homeLink.getBoundingClientRect().bottom < 0 : window.scrollY > 100
    menuButton.classList.toggle('menu-button--floating', pastHeader)
    const atFooter = pageFooter ? pageFooter.getBoundingClientRect().top < window.innerHeight / 2 : false
    menuButton.classList.toggle('menu-button--away', atFooter && !isOpen(menuButton))
  }
  window.addEventListener('scroll', updateMenuButton, {passive: true})
  window.addEventListener('resize', updateMenuButton)
  updateMenuButton()
}


// HERO VIDEO
// The video has no autoplay attribute and preload="none", so it downloads nothing
// until this code starts it. It only plays when the visitor has not asked their
// device to reduce motion, the current layout shows the video, and the visitor is not
// saving data (9 Dec 2026, low-data check): the video is about 1.2 MB on a phone, more
// than the rest of the home page together, so it is not started when the browser says
// "data saver" is on or the connection is as slow as 2G. Otherwise the poster image
// underneath stays visible. (Only some browsers tell pages this; the others get the video.)
// No pause button, by decision (see decisions log): this fails WCAG 2.2.2.

const heroVideo = document.querySelector('.hero__video')

if (heroVideo) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const reduceData = window.matchMedia('(prefers-reduced-data: reduce)')
  const connection = navigator.connection

  function savingData() {
    if (reduceData.matches) return true
    if (!connection) return false
    // Only the visitor's own Data Saver choice counts. The connection label (effectiveType) was dropped on
    // 9 Dec 2026: Chrome reports real 3G, and DevTools' Slow 3G, as "2g" or "slow-2g", so 3G users lost the video.
    return Boolean(connection.saveData)
  }

  function updateHeroVideo() {
    const shown = getComputedStyle(heroVideo).display !== 'none'

    if (shown && !reduceMotion.matches && !savingData()) {
      // play() can be refused, for example in a phone's low power mode.
      // Then the poster simply stays.
      heroVideo.play().catch(() => {})
    } else {
      heroVideo.pause()
    }
  }

  reduceMotion.addEventListener('change', updateHeroVideo)
  reduceData.addEventListener('change', updateHeroVideo)
  if (connection && connection.addEventListener) connection.addEventListener('change', updateHeroVideo)
  window.addEventListener('resize', updateHeroVideo) // the layout decides whether the video is shown
  updateHeroVideo()
}


// THE CASE: TRAIL AND STATS MOTION
// The trail draws itself as the section scrolls past, and each waypoint dot lights
// up when the line reaches it. Once drawn it stays, also when scrolling back up. On desktop the heading and each stat also fade up once (CSS does the
// fade; IntersectionObserver says when). On phones only the trail moves.
// Nothing is hidden until this code runs, and it does nothing with reduced motion.

const caseSection = document.querySelector('.case')

if (caseSection) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
  const stage = caseSection.querySelector('.case__stage')
  const trail = caseSection.querySelector('#case-trail')
  const trailMask = caseSection.querySelector('.case__trail-mask')
  const waypoints = [...caseSection.querySelectorAll('.case__waypoint')]
  const intro = caseSection.querySelector('.case__intro')
  const stats = [...caseSection.querySelectorAll('.case__stat')]

  // Points along the trail, used to find how far along the path each dot is
  const length = trail.getTotalLength()
  const samples = []
  for (let i = 0; i <= 200; i++) {
    const p = trail.getPointAtLength((length * i) / 200)
    samples.push({at: i / 200, y: p.y})
  }
  const waypointAt = waypoints.map((g) => {
    const cy = +g.querySelector('circle').getAttribute('cy')
    return samples.reduce((best, s) => (Math.abs(s.y - cy) < Math.abs(best.y - cy) ? s : best)).at
  })

  // The page scrolled to the very bottom: draw everything (otherwise the end of the
  // trail could never be reached)
  function atBottom() {
    return window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
  }

  const clamp = (n) => Math.min(1, Math.max(0, n))

  // The trail only ever grows: once drawn, scrolling back up leaves it there.
  let drawnDesktop = 0

  // Desktop: one SVG trail, drawn through its mask. The amount drawn follows
  // distance along the trail, not height on screen, so an even amount of
  // scrolling draws an even length of line (the first stretch is almost flat).
  // Drawing starts when the stage's top passes 85% down the screen and ends
  // when its bottom does.
  function drawDesktop() {
    const box = stage.getBoundingClientRect()
    const start = window.innerHeight * 0.85
    const progress = atBottom() ? 1 : clamp((start - box.top) / box.height)
    drawnDesktop = Math.max(drawnDesktop, progress)
    trailMask.style.strokeDashoffset = String(1 - drawnDesktop)
    waypoints.forEach((g, i) => {
      if (drawnDesktop >= waypointAt[i] - 0.005) g.classList.add('is-lit')
    })
  }

  // Single column: one trail piece per gap between dots, each clipped by --reveal.
  // The dots are 36px below the top of each stat (the middle of the number).
  // The tip follows a line 70% down the screen; pieces only ever grow.
  const revealed = new Map()

  function grow(el, value) {
    const v = Math.max(revealed.get(el) || 0, value)
    revealed.set(el, v)
    el.style.setProperty('--reveal', v)
  }

  function drawColumn() {
    const line = atBottom() ? Infinity : window.innerHeight * 0.7
    const top = caseSection.getBoundingClientRect().top
    const dots = stats.map((li) => li.getBoundingClientRect().top + 36)
    grow(intro, clamp((line - top) / (dots[0] - top)))
    stats.forEach((li, i) => {
      const end = i < stats.length - 1 ? dots[i + 1] : caseSection.getBoundingClientRect().bottom
      grow(li, clamp((line - dots[i]) / (end - dots[i])))
      if (line >= dots[i]) li.classList.add('is-lit')
    })
  }

  const isDesktop = window.matchMedia('(min-width: 78em)')
  let queued = false

  function update() {
    queued = false
    if (isDesktop.matches) drawDesktop()
    else drawColumn()
  }

  // A passive listener promises not to block scrolling; requestAnimationFrame
  // waits for the next frame, so the work is done at most once per frame
  function onScroll() {
    if (!queued) {
      queued = true
      requestAnimationFrame(update)
    }
  }

  // IntersectionObserver: the browser reports when each block comes into view.
  // It is revealed once, then no longer watched.
  const revealer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed')
          revealer.unobserve(entry.target)
        }
      }
    },
    {rootMargin: '0px 0px -10% 0px'},
  )

  function start() {
    caseSection.classList.add('case--animated')
    trail.setAttribute('mask', 'url(#case-trail-reveal)')
    for (const el of [intro, ...stats]) {
      el.classList.add('will-reveal')
      revealer.observe(el)
    }
    window.addEventListener('scroll', onScroll, {passive: true})
    window.addEventListener('resize', onScroll)
    update()
  }

  // Reduced motion (also if it is switched on later): everything drawn and shown
  function stop() {
    window.removeEventListener('scroll', onScroll)
    window.removeEventListener('resize', onScroll)
    revealer.disconnect()
    caseSection.classList.remove('case--animated')
    trail.removeAttribute('mask')
    trailMask.style.strokeDashoffset = '0'
    for (const el of [intro, ...stats]) {
      el.classList.remove('will-reveal')
      el.style.removeProperty('--reveal')
    }
  }

  if (!reduceMotion.matches) start()
  reduceMotion.addEventListener('change', () => (reduceMotion.matches ? stop() : start()))
}


// THE FOUR PILLARS
// The page arrives as a plain list of cards (what visitors without JavaScript
// see). This turns it into the ring: one segment per pillar acting as a tab, and one card
// beside the ring (below it on phones) showing the open pillar.
// Tabs: only the open segment is a Tab stop; the arrow keys move round the circle
// (wrapping at the ends), Home and End go to the first and last.

const pillarsSection = document.querySelector('.pillars')

if (pillarsSection) {
  const stage = pillarsSection.querySelector('.pillars__stage')
  const ring = pillarsSection.querySelector('.pillars__ring')
  const tablist = pillarsSection.querySelector('.pillars__tabs')
  const tabs = [...pillarsSection.querySelectorAll('.pillar-tab')]
  const cards = [...pillarsSection.querySelectorAll('.pillar-card')]
  const cardsBox = pillarsSection.querySelector('.pillars__cards')
  const pager = pillarsSection.querySelector('.pillars__pager')
  const dots = [...pillarsSection.querySelectorAll('.pillars__dots i')]
  const steps = [...pillarsSection.querySelectorAll('.pillars__step')]
  const drawing = pillarsSection.querySelector('.pillars__drawing')
  const drawingScale = pillarsSection.querySelector('.pillars__drawing-scale')
  const trailPath = pillarsSection.querySelector('.pillars__trail')
  const connector = pillarsSection.querySelector('.pillars__connector')
  const isDesktop = window.matchMedia('(min-width: 57.5em)')
  const names = tabs.map((tab) => tab.textContent.trim())
  let open = 0

  // Switch on ring mode
  pillarsSection.classList.add('pillars--ring')
  ring.hidden = false
  pager.hidden = false
  pillarsSection.querySelectorAll('.pillars__helper').forEach((p) => (p.hidden = false))
  cards.forEach((card, i) => {
    card.setAttribute('role', 'tabpanel')
    card.setAttribute('aria-labelledby', tabs[i].id)
  })

  function select(i, moveFocus = false) {
    open = (i + tabs.length) % tabs.length
    tabs.forEach((tab, j) => {
      tab.setAttribute('aria-selected', String(j === open))
      tab.tabIndex = j === open ? 0 : -1
    })
    cards.forEach((card, j) => card.classList.toggle('is-open', j === open))
    pillarsSection.dataset.open = String(open) // the colour bar on desktop follows it
    dots.forEach((dot, j) => dot.classList.toggle('is-open', j === open))
    steps[0].setAttribute('aria-label', `Previous pillar: ${names[(open + tabs.length - 1) % tabs.length]}`)
    steps[1].setAttribute('aria-label', `Next pillar: ${names[(open + 1) % tabs.length]}`)
    if (moveFocus) tabs[open].focus()
    draw()
  }

  tabs.forEach((tab, i) => tab.addEventListener('click', () => select(i)))
  steps.forEach((step) => step.addEventListener('click', () => select(open + Number(step.dataset.step))))

  tablist.addEventListener('keydown', (event) => {
    const moves = {ArrowRight: open + 1, ArrowDown: open + 1, ArrowLeft: open - 1, ArrowUp: open - 1, Home: 0, End: tabs.length - 1}
    if (event.key in moves) {
      event.preventDefault()
      select(moves[event.key], true)
    }
  })

  // DRAWING: the incoming trail and, on desktop, the connector from the open
  // segment to the card. Desktop works in mock-up units (1440 wide), scaled to
  // the stage; phones work in screen pixels.
  // Sizes on the 640-unit ring drawing (the ring box is scaled to fit the screen,
  // so the code measures where the ring actually is)
  const OUTER = 304 // outer radius of the ring
  const POP = 12 // how far the open segment moves out
  const AROUND = 328 // the connector's path round the far side of the ring
  const BAR_GAP = 48 // the connector stops this far (mock-up px) before the text
  const toUnits = (px, box, r) => ({
    left: (r.left - box.left) / px, right: (r.right - box.left) / px,
    top: (r.top - box.top) / px, bottom: (r.bottom - box.top) / px,
  })

  function connectorPath(px, box) {
    const ringBox = toUnits(px, box, ring.getBoundingClientRect())
    const k = (ringBox.right - ringBox.left) / 640 // ring drawing units to mock-up units
    const centre = {x: (ringBox.left + ringBox.right) / 2, y: (ringBox.top + ringBox.bottom) / 2}
    const at = (r, deg) => {
      const a = (deg * Math.PI) / 180
      return {x: centre.x + r * k * Math.sin(a), y: centre.y - r * k * Math.cos(a)}
    }
    const xy = (p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`
    const card = toUnits(px, box, cards[open].parentElement.getBoundingClientRect())
    const cardLeft = card.left - BAR_GAP
    const clampY = (y) => Math.min(card.bottom - 40, Math.max(card.top + 40, y))
    const angle = (open * 360) / tabs.length // 0, 90, 180 or 270 with four pillars
    const start = at(OUTER + POP, angle)
    // Segments facing the text (top, right, bottom): straight across
    if (angle <= 180) {
      return `M${xy(start)} L${cardLeft.toFixed(1)},${clampY(start.y).toFixed(1)}`
    }
    // The far side (the left segment): out a little, round the outside of the ring
    // clockwise over the top to the 0 degree point, then straight across, so the
    // line never crosses the ring
    const target = 0
    const clockwise = 1
    const out = at(AROUND, angle)
    const end = at(AROUND, target)
    const r = (AROUND * k).toFixed(1)
    return `M${xy(start)} L${xy(out)} A${r},${r} 0 0 ${clockwise} ${xy(end)} L${cardLeft.toFixed(1)},${clampY(end.y).toFixed(1)}`
  }

  // The trail: from the top centre, where The case's trail leaves, curving left to
  // end just after the heading "What we do". The case's trail arrives heading down
  // and to the left (its last control point is 40 left and 35 up from its end), so
  // this one starts in that same direction (80 left, 70 down) and the two read as
  // one continuous line.
  function desktopTrail(px, box) {
    const h = toUnits(px, box, pillarsSection.querySelector('.pillars__heading').getBoundingClientRect())
    const r = document.createRange()
    r.selectNodeContents(pillarsSection.querySelector('.pillars__heading'))
    const text = toUnits(px, box, r.getBoundingClientRect())
    const endX = text.right + 27
    const endY = (h.top + h.bottom) / 2
    return `M720,0 C 640,70 ${(endX + 190).toFixed(1)},${endY.toFixed(1)} ${endX.toFixed(1)},${endY.toFixed(1)}`
  }

  // Straight down the left, in line with The case's trail when that is a single
  // column (the side margin plus 16px, so x 36 on a 390 screen), ending level
  // with the middle of the heading. In drawing units (screen px / scale).
  const caseIsColumn = window.matchMedia('not all and (min-width: 78em)')
  function columnTrail(box, scale) {
    const heading = pillarsSection.querySelector('.pillars__heading').getBoundingClientRect()
    // The case's column trail runs 36px left of its text column, so measure that
    const caseText = document.querySelector('.case__intro')
    const lineX = caseText
      ? caseText.getBoundingClientRect().left - 36
      : pillarsSection.getBoundingClientRect().left + parseFloat(getComputedStyle(pillarsSection).paddingLeft) + 16
    const x = (lineX - box.left) / scale
    const top = (pillarsSection.getBoundingClientRect().top - box.top) / scale
    const end = (heading.top + heading.height / 2 - box.top) / scale
    return `M${x.toFixed(1)},${top.toFixed(1)} L${x.toFixed(1)},${end.toFixed(1)}`
  }

  function draw() {
    const box = stage.getBoundingClientRect()
    drawing.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`)
    let d
    if (isDesktop.matches) {
      const px = box.width / 1440
      drawingScale.setAttribute('transform', `scale(${px})`)
      // The open pillar's text block runs from the top of the helper line
      // ("Four pillars that feed into each other...") to the bottom of the ring
      // (its outer edge is 16 of the ring box's 640 above the box's bottom)
      const helper = pillarsSection.querySelector('.pillars__helper--wide').getBoundingClientRect()
      const ringRect = ring.getBoundingClientRect()
      const blockTop = helper.top - box.top
      const blockBottom = ringRect.bottom - (ringRect.width * 16) / 640 - box.top
      cardsBox.style.top = `${blockTop}px`
      cardsBox.style.height = `${blockBottom - blockTop}px`
      // Below 1248px The case is a single column with its trail down the left,
      // so this trail carries straight on down the left, as on phones
      d = caseIsColumn.matches ? columnTrail(box, px) : desktopTrail(px, box)
      // One dot pattern across both sections (a 2-unit dot every 14 units): The
      // case's pattern is shifted so its trail ends in the middle of a gap (8
      // units into the pattern), and this trail starts at that same point. No
      // half dot at the join, and the spacing carries on evenly.
      if (caseTrail) {
        caseTrail.style.strokeDashoffset = String((8 - (caseTrail.getTotalLength() % 14) + 14) % 14)
        trailPath.style.strokeDashoffset = '8'
      }
      connector.setAttribute('d', connectorPath(px, box))
    } else {
      drawingScale.removeAttribute('transform')
      cardsBox.style.top = ''
      cardsBox.style.height = ''
      trailPath.style.strokeDashoffset = ''
      d = columnTrail(box, 1)
      connector.setAttribute('d', '')
    }
    trailPath.setAttribute('d', d)
    trailMask.setAttribute('d', d)
    revealTrail()
  }

  // THE TRAIL DRAWS ITSELF, carrying on from The case's trail at the same pace,
  // and stays drawn once drawn. Nothing is hidden without JavaScript or with
  // reduced motion.
  const trailMask = pillarsSection.querySelector('.pillars__trail-mask')
  const caseTrail = document.getElementById('case-trail')
  const caseMask = document.querySelector('.case__trail-mask')
  const reduceMotionPillars = window.matchMedia('(prefers-reduced-motion: reduce)')
  let trailDrawn = 0
  let waitingForCase = false

  // The case's desktop trail eases into place over 0.2s (CSS), so after a fast
  // scroll it can still be drawing on screen when this trail's turn comes. This
  // reads what is actually on screen at this moment, not where it is heading.
  // (The case's single-column trail has no easing, so it is never behind.)
  function caseStillDrawing() {
    if (!caseMask || caseIsColumn.matches) return false
    return parseFloat(getComputedStyle(caseMask).strokeDashoffset) > 0.001
  }

  function revealTrail() {
    if (reduceMotionPillars.matches) {
      trailPath.removeAttribute('mask')
      return
    }
    trailPath.setAttribute('mask', 'url(#pillars-trail-reveal)')
    const box = stage.getBoundingClientRect()
    const length = trailPath.getTotalLength()
    let progress
    if (isDesktop.matches && !caseIsColumn.matches) {
      // The case's trail finishes when its stage's bottom (this stage's top)
      // passes 85% down the screen; this one starts there. The case draws its
      // whole length over its 800-unit-tall stage: use the same length per unit.
      const px = box.width / 1440
      const pace = caseTrail ? caseTrail.getTotalLength() / 800 : 2
      const scrolled = (window.innerHeight * 0.85 - box.top) / px
      progress = (scrolled * pace) / length
    } else {
      // Whenever The case is a single column (phones, and screens up to 1247px
      // wide): the tip follows a line 70% down the screen, as in The case, so it
      // starts exactly when The case's trail ends. From 920px the drawing is
      // scaled to the stage, so its length is converted to screen pixels.
      const scale = isDesktop.matches ? box.width / 1440 : 1
      const top = pillarsSection.getBoundingClientRect().top
      progress = (window.innerHeight * 0.7 - top) / (length * scale)
    }
    trailDrawn = Math.max(trailDrawn, Math.min(1, Math.max(0, progress)))
    // Wait for The case's trail to arrive at its end on screen, checking again
    // every frame, so the two always draw one after the other, as one line
    if (trailDrawn > 0 && caseStillDrawing()) {
      if (!waitingForCase) {
        waitingForCase = true
        requestAnimationFrame(() => {
          waitingForCase = false
          revealTrail()
        })
      }
      return
    }
    trailMask.style.strokeDashoffset = String(1 - trailDrawn)
  }

  let trailQueued = false
  window.addEventListener('scroll', () => {
    if (!trailQueued) {
      trailQueued = true
      requestAnimationFrame(() => {
        trailQueued = false
        revealTrail()
      })
    }
  }, {passive: true})
  reduceMotionPillars.addEventListener('change', revealTrail)

  // Redraw when anything changes size (screen, fonts loading, text wrapping)
  new ResizeObserver(draw).observe(stage)
  isDesktop.addEventListener('change', draw)

  select(0)
}


// PROOF: THE HEADLINE FIGURE ROLLS INTO PLACE
// Only the big figure moves (decided 29 Oct 2026). Like an odometer: each digit
// is a window onto a strip of digits that spins upwards and stops on its final
// digit, blurred up and down while it moves. Digits on the left spin less and
// land first. The real final number is in the HTML, so screen readers, search
// engines and anyone without JavaScript always get it. This only animates over
// it, once:
// - if it is already on screen when the page loads it is left as it is, so
//   nobody sees it jump back to zero
// - otherwise it is set to all zeros while still off screen, then rolls once
//   60% of it is in view
// - while rolling, screen readers hear a hidden copy of the final number, and
//   the figure keeps its final width
// With reduced motion nothing happens; turning it on mid-way finishes at once.

// The Impact page's two big figures (the first of chapters 1 and 2) roll the same way (21 Nov 2026,
// L'chelle: "big figures only"), so they are picked up here too and use the same .proof__char classes.
const proofNumbers = [...document.querySelectorAll('.proof__headline-number, .impact-figure--big .impact-figure__value')]
const reduceMotionProof = window.matchMedia('(prefers-reduced-motion: reduce)')

if (proofNumbers.length && 'IntersectionObserver' in window && 'animate' in Element.prototype && !reduceMotionProof.matches) {
  const ROLL_TIME = 1400     // the leftmost digit, in milliseconds
  const ROLL_STAGGER = 140   // each digit to its right takes this much longer
  const MAX_BLUR = 0.08      // strongest up-and-down blur, as a share of the text size
  const SPACING = 1.25       // distance between digits on a strip, in em (matches the CSS)
  const SVG = 'http://www.w3.org/2000/svg'

  const counters = proofNumbers
    .filter((el) => /\d/.test(el.textContent))
    .map((el) => ({el, final: el.textContent, state: 'new'}))

  // Turns the figure into one box per character, all showing zeros. Each digit
  // box holds a strip of digits counting up from 0 and ending on its final digit,
  // and gets its own blur filter that only blurs up and down. The other
  // characters (€ , +) stay still.
  function prepare(c) {
    c.el.style.minWidth = c.el.getBoundingClientRect().width + 'px'
    c.el.setAttribute('aria-hidden', 'true')
    c.spoken = document.createElement('span')
    c.spoken.className = 'visually-hidden'
    c.spoken.textContent = c.final
    c.el.after(c.spoken)

    // First one box per character showing the final text, to measure each
    // digit's width, so every box keeps exactly the width it ends with
    const boxes = [...c.final.trim()].map((ch) => {
      const box = document.createElement('span')
      box.className = 'proof__char'
      box.textContent = ch
      return box
    })
    c.el.replaceChildren(...boxes)

    c.filters = document.createElementNS(SVG, 'svg')
    c.filters.setAttribute('class', 'proof__roll-filters')
    c.filters.setAttribute('aria-hidden', 'true')
    c.filters.setAttribute('focusable', 'false')
    c.columns = []
    for (const box of boxes) {
      const ch = box.textContent
      if (!/\d/.test(ch)) continue
      const i = c.columns.length
      // The final digit's width, plus the extra room the CSS gives each side
      box.style.width = `calc(${box.getBoundingClientRect().width}px + 0.3em)`
      box.classList.add('proof__char--digit')
      const strip = document.createElement('span')
      strip.className = 'proof__strip'
      const steps = 10 * (1 + Math.floor(i / 2)) + Number(ch) // more spins further right
      for (let n = 0; n <= steps; n++) {
        const digit = document.createElement('span')
        digit.textContent = n % 10
        strip.append(digit)
      }
      box.replaceChildren(strip)

      const filter = document.createElementNS(SVG, 'filter')
      filter.id = `proof-roll-blur-${i}`
      filter.setAttribute('x', '-20%')
      filter.setAttribute('y', '-10%')
      filter.setAttribute('width', '140%')
      filter.setAttribute('height', '120%')
      const blur = document.createElementNS(SVG, 'feGaussianBlur')
      blur.setAttribute('stdDeviation', '0 0')
      filter.append(blur)
      c.filters.append(filter)
      strip.style.filter = `url(#${filter.id})`

      c.columns.push({strip, steps, blur, duration: ROLL_TIME + i * ROLL_STAGGER})
    }
    document.body.append(c.filters)
    c.state = 'waiting'
  }

  function finish(c) {
    if (c.state === 'done') return
    c.state = 'done'
    ;(c.columns || []).forEach((col) => col.animation && col.animation.cancel())
    c.el.textContent = c.final
    c.el.style.minWidth = ''
    c.el.removeAttribute('aria-hidden')
    if (c.spoken) c.spoken.remove()
    if (c.filters) c.filters.remove()
    observer.unobserve(c.el)
  }

  // Spins every strip up to its final digit, easing out, and sets each
  // column's blur from how fast its strip moved since the last frame
  function count(c) {
    c.state = 'counting'
    const size = parseFloat(getComputedStyle(c.el).fontSize)
    for (const col of c.columns) {
      col.animation = col.strip.animate(
        [{transform: 'translateY(0)'}, {transform: `translateY(${-col.steps * SPACING}em)`}],
        {duration: col.duration, easing: 'cubic-bezier(0.2, 0.65, 0.25, 1)', fill: 'forwards'},
      )
      col.last = col.strip.getBoundingClientRect().top
    }
    let lastTime = performance.now()
    function step(now) {
      if (c.state !== 'counting') return
      const frames = Math.max((now - lastTime) / 16.7, 0.5) // speed per 60th of a second
      lastTime = now
      let moving = false
      for (const col of c.columns) {
        const top = col.strip.getBoundingClientRect().top
        const speed = Math.abs(top - col.last) / frames
        col.last = top
        const amount = Math.min(speed * 0.3, MAX_BLUR * size)
        col.blur.setAttribute('stdDeviation', `0 ${amount.toFixed(2)}`)
        if (col.animation.playState !== 'finished') moving = true
      }
      if (moving) requestAnimationFrame(step)
      else finish(c)
    }
    requestAnimationFrame(step)
  }

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const c = counters.find((item) => item.el === entry.target)
      if (!c) continue
      if (c.state === 'new') {
        // The first report says where each number is when the page loads
        if (entry.isIntersecting) finish(c)
        else prepare(c)
      } else if (c.state === 'waiting' && entry.intersectionRatio >= 0.6) {
        count(c)
      }
    }
  }, {threshold: [0, 0.6]})

  counters.forEach((c) => observer.observe(c.el))
  reduceMotionProof.addEventListener('change', () => {
    if (reduceMotionProof.matches) counters.forEach(finish)
  })
}


// IMPACT PAGE: THE MAP (21 Nov 2026)
// The HTML lists every country's projects one after the other, and the map is hidden, so without
// JavaScript nothing is lost. Here the map, the arrows and the hint are shown, and only one country
// is shown at a time. The dots are a radio group (one Tab stop, the arrow keys move between them,
// Home and End jump to the first and last), as the pillars are a tab list; the arrow buttons in the
// panel do the same for touch and mouse. The dots and the groups are in the same order (west to
// east), so index k is the same country in both. Moving with an arrow button keeps the focus on
// that button, because each group has its own pair and the old one is hidden. The country is
// announced through a hidden status line.

const impactMap = document.querySelector('.impact-map')

if (impactMap) {
  const mapBox = impactMap.querySelector('.impact-map__map')
  const panel = impactMap.querySelector('.impact-map__panel')
  const groups = [...impactMap.querySelectorAll('.impact-map__group')]
  const dots = [...impactMap.querySelectorAll('.impact-map__dot')]
  const status = document.getElementById('impact-map-status')

  function selectCountry(index, {announce = true, focusDot = false, focusArrow = null} = {}) {
    groups.forEach((group, k) => { group.hidden = k !== index })
    dots.forEach((dot, k) => {
      dot.setAttribute('aria-checked', String(k === index))
      dot.tabIndex = k === index ? 0 : -1
    })
    if (focusDot) dots[index].focus()
    if (focusArrow) groups[index].querySelector(`[data-step="${focusArrow}"]`).focus()
    if (announce && status) status.textContent = dots[index].getAttribute('aria-label')
  }

  const currentIndex = () => dots.findIndex((dot) => dot.getAttribute('aria-checked') === 'true')

  mapBox.hidden = false
  panel.classList.add('impact-map__panel--live')
  impactMap.querySelectorAll('.impact-map__arrows, .impact-map__hint').forEach((el) => { el.hidden = false })
  selectCountry(Math.max(0, groups.findIndex((group) => group.hasAttribute('data-start'))), {announce: false})

  dots.forEach((dot, k) => dot.addEventListener('click', () => selectCountry(k)))

  dots.forEach((dot, k) => dot.addEventListener('keydown', (event) => {
    const last = dots.length - 1
    const target = {ArrowRight: k === last ? 0 : k + 1, ArrowDown: k === last ? 0 : k + 1, ArrowLeft: k === 0 ? last : k - 1, ArrowUp: k === 0 ? last : k - 1, Home: 0, End: last}[event.key]
    if (target === undefined) return
    event.preventDefault()
    selectCountry(target, {focusDot: true})
  }))

  impactMap.querySelectorAll('.impact-map__arrow').forEach((button) => button.addEventListener('click', () => {
    const step = Number(button.dataset.step)
    selectCountry((currentIndex() + step + groups.length) % groups.length, {focusArrow: String(step)})
  }))
}


// NEWS: PAUSE THE STAR TRAILS OFF SCREEN
// The trails grow by CSS animation. Redrawing them costs a little work every
// frame, so they pause while the section is out of view (saves battery on
// phones) and carry on from where they were when it comes back.

const newsSection = document.querySelector('.news')

if (newsSection && 'IntersectionObserver' in window) {
  new IntersectionObserver((entries) => {
    newsSection.classList.toggle('news--paused', !entries[0].isIntersecting)
  }).observe(newsSection)
}


// BACK TO TOP
// The arrow fades in once the hero has scrolled completely out of view (its
// bottom edge above the top of the screen). On pages without a hero, such as the
// 404 page, it appears once the page has scrolled one screen down.

const toTop = document.querySelector('.to-top')

if (toTop) {
  const hero = document.querySelector('.hero')

  function updateToTop() {
    const past = hero ? hero.getBoundingClientRect().bottom <= 0 : window.scrollY > window.innerHeight
    toTop.classList.toggle('is-visible', past)
  }

  window.addEventListener('scroll', updateToTop, {passive: true})
  window.addEventListener('resize', updateToTop)
  updateToTop()
}


// FOOTER
// On phones (below 64em, the same width as the footer's CSS) the sections that
// have pages under them fold open. Each title is a button with aria-expanded,
// and aria-controls names the list it opens; "hidden" on the list is what hides
// it (a hidden element is also skipped by Tab and by screen readers). The
// HTML is written with every list open, so without JavaScript nothing is hidden:
// the script only closes them when it starts, on a phone. At desktop width it
// opens them all again and removes .site-footer--folding, which is what makes the
// CSS show the buttons and the overview links.

const siteFooter = document.querySelector('.site-footer')

if (siteFooter) {
  const footerToggles = siteFooter.querySelectorAll('.footer-group__toggle')
  const footerIsPhone = window.matchMedia('not all and (min-width: 64em)')

  function setFooterGroup(toggle, open) {
    toggle.setAttribute('aria-expanded', String(open))
    document.getElementById(toggle.getAttribute('aria-controls')).hidden = !open
  }

  // Runs once at start and again whenever the window crosses 64em. All start closed on a
  // phone, and opening one closes the others (10 Dec 2026, L'chelle: one open at a time).
  function layoutFooter() {
    siteFooter.classList.toggle('site-footer--folding', footerIsPhone.matches)
    footerToggles.forEach((toggle) => setFooterGroup(toggle, !footerIsPhone.matches))
  }

  footerToggles.forEach((toggle) => {
    toggle.addEventListener('click', () => {
      const opening = toggle.getAttribute('aria-expanded') !== 'true'
      if (opening) footerToggles.forEach((other) => { if (other !== toggle) setFooterGroup(other, false) })
      setFooterGroup(toggle, opening)
    })
  })

  footerIsPhone.addEventListener('change', layoutFooter)
  layoutFooter()
}

// THEORY OF CHANGE PAGE: THE FOLD-OPEN PARTS
// Two kinds of button, all written hidden in the HTML (build/theory.js), with every part open,
// so without JavaScript nothing is hidden and nothing is lost:
//  - "Show" on the assumptions panel opens the assumptions behind each stage,
//  - "Show" on the two lists in "Who it serves", on phones only (below 57.5em, the CSS width):
//    side by side on a wider screen both lists are always open and the button stays hidden.
// aria-controls names what the button opens (one or several ids); "hidden" on those parts is
// what hides them (a hidden part is also skipped by Tab and by screen readers). The button's
// visible words change with the state, and so does aria-expanded.

const theoryPage = document.querySelector('.toc')

if (theoryPage) {
  function setTheoryFold(button, open) {
    button.setAttribute('aria-expanded', String(open))
    button.querySelector('.toc-fold__label').textContent = open ? button.dataset.openLabel : button.dataset.closedLabel
    button.getAttribute('aria-controls').split(' ').forEach((id) => {
      const part = document.getElementById(id)
      if (part) part.hidden = !open
    })
  }

  // Opening one of the two lists in "Who it serves" (phones) closes the other (10 Dec 2026, L'chelle).
  // The assumptions panel is a section of its own, so it never closes them.
  theoryPage.querySelectorAll('.toc-fold').forEach((button) => {
    button.addEventListener('click', () => {
      const opening = button.getAttribute('aria-expanded') !== 'true'
      if (opening && button.classList.contains('toc-fold--group')) {
        theoryPage.querySelectorAll('.toc-fold--group').forEach((other) => { if (other !== button) setTheoryFold(other, false) })
      }
      setTheoryFold(button, opening)
    })
  })

  // The assumptions panel starts closed, at every width
  theoryPage.querySelectorAll('.toc-fold--assumptions').forEach((button) => {
    button.hidden = false
    setTheoryFold(button, false)
  })

  // The two lists start closed on a phone and open (with no button) on a wider screen
  const theoryGroups = theoryPage.querySelectorAll('.toc-fold--group')
  const theoryIsPhone = window.matchMedia('not all and (min-width: 57.5em)')

  function layoutTheoryGroups() {
    theoryGroups.forEach((button) => {
      button.hidden = !theoryIsPhone.matches
      setTheoryFold(button, !theoryIsPhone.matches)
    })
  }

  theoryIsPhone.addEventListener('change', layoutTheoryGroups)
  layoutTheoryGroups()
}

// VIDEOS, PLAYLISTS AND PODCASTS IN ARTICLES (click to load)
// In the page each one is a plain link to YouTube or Spotify, so it works without
// JavaScript. This turns the link into a button; pressing it swaps the button for the
// player. YouTube and Spotify are only contacted at that moment (decided 30 Oct 2026),
// and YouTube in its privacy-enhanced mode (youtube-nocookie.com). The player's address
// comes from the build; this only accepts addresses on these two hosts.
const EMBED_HOSTS = ['https://www.youtube-nocookie.com/embed/', 'https://open.spotify.com/embed/']

document.querySelectorAll('.embed__frame[data-embed-src]').forEach((frame) => {
  const link = frame.querySelector('a.embed__trigger')
  const src = frame.dataset.embedSrc
  if (!link || !EMBED_HOSTS.some((host) => src.startsWith(host))) return

  const title = frame.dataset.embedTitle
  const button = document.createElement('button')
  button.type = 'button'
  button.className = link.className
  button.setAttribute('aria-label', `Play ${frame.dataset.embedLabel}: ${title} (loads ${frame.dataset.embedHost})`)
  button.append(...link.childNodes)
  link.replaceWith(button)

  button.addEventListener('click', () => {
    const player = document.createElement('iframe')
    player.className = 'embed__iframe'
    player.src = src
    player.title = title
    // fullscreen is allowed here; a separate allowFullscreen setting would only repeat it
    // (and Chrome warns that the allow list wins)
    player.allow = 'autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture'
    player.referrerPolicy = 'strict-origin-when-cross-origin'
    if (frame.dataset.embedHeight) player.style.height = `${frame.dataset.embedHeight}px`
    frame.replaceChildren(player)
    player.focus() // keyboard users land on the player, where they can carry on
  })
})

// COPY LINK on article pages
// The buttons are in the page with the hidden attribute, and are only shown when the
// browser can copy to the clipboard, so nobody gets a button that does nothing. Pressing
// one copies the page's address and, for two seconds, the button says "Link copied" (a
// polite live region announces it to screen readers too). No third-party scripts.
const copyButtons = [...document.querySelectorAll('[data-copy-link]')]
const copyStatus = document.getElementById('copy-status')

if (copyButtons.length && navigator.clipboard && navigator.clipboard.writeText) {
  let copyTimer
  const label = copyButtons[0].getAttribute('aria-label')

  function showCopied(done) {
    copyButtons.forEach((button) => {
      button.classList.toggle('is-copied', done)
      button.setAttribute('aria-label', done ? 'Link copied' : label)
    })
    if (copyStatus) copyStatus.textContent = done ? 'Link copied' : ''
  }

  copyButtons.forEach((button) => {
    button.hidden = false
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(window.location.origin + window.location.pathname)
      } catch {
        if (copyStatus) copyStatus.textContent = 'Could not copy the link'
        return
      }
      showCopied(true)
      clearTimeout(copyTimer)
      copyTimer = setTimeout(() => showCopied(false), 2000)
    })
  })
}

// PROJECT DIRECTORY: SEARCH AND FILTERS (Phase 8)
// The directory page is a plain list of every project, so it works without JavaScript. The
// search box and the filters are in the HTML with the hidden attribute, and this shows them.
// Choices in one group (India or Brazil) are alternatives; between groups they add up
// (India and 2023); every word typed in the search has to be found. A project that does not
// match is hidden (the hidden attribute), so it is also skipped by Tab and by screen
// readers. The count line is a polite live region and says the new number after every change.
// The full words of the projects are in a separate file, loaded the first time someone
// searches; until it arrives the search looks in the title, years and countries on the cards.
const projectDirectory = document.querySelector('.project-directory')
const projectFilters = projectDirectory && projectDirectory.querySelector('[data-project-filters]')

if (projectFilters) {
  const searchForm = projectDirectory.querySelector('[data-project-search]')
  const searchInput = searchForm.querySelector('input')
  const filtersToggle = searchForm.querySelector('[data-filters-toggle]')
  const countLine = projectDirectory.querySelector('[data-count]')
  const noneMessage = projectDirectory.querySelector('[data-none]')
  const projectCards = [...projectDirectory.querySelectorAll('.project-card')]
  const filterGroups = [...projectFilters.querySelectorAll('[data-group]')]
  const wide = window.matchMedia('(min-width: 68.75em)') // the same width as the CSS: filters beside the cards
  const projectList = projectDirectory.querySelector('.project-list')
  const sortBox = projectDirectory.querySelector('[data-project-sort]')
  const sortSelect = projectDirectory.querySelector('#project-sort-select')
  const moreWrap = projectDirectory.querySelector('[data-more-wrap]')
  const moreButton = moreWrap.querySelector('button')
  const moreStatus = moreWrap.querySelector('[data-more-status]')

  // How many projects show at first, and how many each press of "Show more projects" adds.
  // The mock-up shows five. A setting: change this one number to change it.
  const PAGE_SIZE = 5
  let shownLimit = PAGE_SIZE

  // The names of the data attributes on a card for each group
  const cardData = {country: 'countries', year: 'year', goal: 'goals'}
  // Lower case and without accents, so "cote" finds "Côte d'Ivoire"
  const fold = (text) => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')

  let searchIndex = null
  let searchIndexLoading = false
  function loadSearchIndex() {
    if (searchIndex || searchIndexLoading) return
    searchIndexLoading = true
    fetch('/projects/directory/search.json')
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('no search file'))))
      .then((index) => {
        searchIndex = Object.fromEntries(Object.entries(index).map(([slug, text]) => [slug, fold(text)]))
        applyProjectFilters(true)
      })
      .catch(() => {
        searchIndexLoading = false // the search keeps working on what the cards show
      })
  }

  function cardMatches(card, picks, words) {
    for (const [group, values] of Object.entries(picks)) {
      if (!values.length) continue
      const have = (card.dataset[cardData[group]] || '').split(' ')
      if (!values.some((value) => have.includes(value))) return false
    }
    if (!words.length) return true
    const text = searchIndex && searchIndex[card.dataset.slug] ? searchIndex[card.dataset.slug] : fold(card.textContent)
    return words.every((word) => text.includes(word))
  }

  // The three orders. "Newest first" is the order the build wrote the cards in (data-order).
  const cardTitle = (card) => card.querySelector('.project-card__title').textContent
  const sorters = {
    newest: (a, b) => a.dataset.order - b.dataset.order,
    oldest: (a, b) => a.dataset.year - b.dataset.year || cardTitle(a).localeCompare(cardTitle(b)),
    title: (a, b) => cardTitle(a).localeCompare(cardTitle(b)),
  }
  const sortNames = {newest: 'newest first', oldest: 'oldest first', title: 'by title A to Z'}

  // Works out which projects match, shows the first shownLimit of them (the rest are hidden,
  // like the ones that do not match), and updates the count and the Show more button. Any
  // change to the search, a filter or the sort starts again from the first few; pressing
  // Show more calls it with keepLimit set.
  function applyProjectFilters(keepLimit) {
    if (keepLimit !== true) shownLimit = PAGE_SIZE
    const picks = {}
    filterGroups.forEach((group) => {
      picks[group.dataset.group] = [...group.querySelectorAll('input:checked')].map((input) => input.value)
    })
    const words = fold(searchInput.value).split(/\s+/).filter(Boolean)
    const matching = projectCards.filter((card) => cardMatches(card, picks, words))
    const shown = Math.min(shownLimit, matching.length)
    projectCards.forEach((card) => {
      card.hidden = true
    })
    matching.slice(0, shown).forEach((card) => {
      card.hidden = false
    })

    // The count says how many match, not how many are showing. The sort is part of it, but
    // only read out. Written only when it changed, so nothing is announced for nothing.
    const total = matching.length === 0 ? 'No projects' : `${matching.length} project${matching.length === 1 ? '' : 's'}`
    const summary = `${total}, ${sortNames[sortSelect.value]}`
    if (countLine.textContent !== summary) {
      const note = document.createElement('span')
      note.className = 'visually-hidden'
      note.textContent = `, ${sortNames[sortSelect.value]}`
      countLine.replaceChildren(total, note)
    }
    noneMessage.hidden = matching.length > 0
    moreWrap.hidden = matching.length <= shown
    moreStatus.textContent = ` (showing ${shown} of ${matching.length})`
  }

  sortSelect.addEventListener('change', () => {
    projectCards.sort(sorters[sortSelect.value])
    projectList.append(...projectCards)
    applyProjectFilters()
  })

  // Show more projects: five more, and the keyboard lands on the first new one
  moreButton.addEventListener('click', () => {
    const before = projectCards.filter((card) => !card.hidden).length
    shownLimit += PAGE_SIZE
    applyProjectFilters(true)
    const firstNew = projectCards.filter((card) => !card.hidden)[before]
    if (firstNew) firstNew.querySelector('a').focus()
  })

  // "Show all 20 countries": the first few are shown; a choice that is already ticked stays
  // visible when the list is folded again
  function setExpanded(group, expanded) {
    const button = group.querySelector('[data-more]')
    group.querySelectorAll('[data-extra]').forEach((item) => {
      item.hidden = !expanded && !item.querySelector('input').checked
    })
    if (button) {
      button.setAttribute('aria-expanded', String(expanded))
      button.textContent = expanded ? button.dataset.lessLabel : button.dataset.moreLabel
    }
  }

  filterGroups.forEach((group) => {
    const button = group.querySelector('[data-more]')
    if (button) button.addEventListener('click', () => setExpanded(group, button.getAttribute('aria-expanded') !== 'true'))
  })

  projectFilters.addEventListener('change', applyProjectFilters)

  // The search: after the last key (so a screen reader is not told the count at every
  // letter). Enter does nothing more: there is nothing to submit.
  let searchTimer
  searchInput.addEventListener('input', () => {
    clearTimeout(searchTimer)
    searchTimer = setTimeout(applyProjectFilters, 250)
  })
  searchInput.addEventListener('focus', loadSearchIndex)
  searchForm.addEventListener('submit', (event) => event.preventDefault())

  // Clear all: both the one in the filter column and the one under "No projects match"
  projectDirectory.querySelectorAll('[data-clear]').forEach((button) => {
    button.addEventListener('click', () => {
      projectFilters.querySelectorAll('input:checked').forEach((input) => {
        input.checked = false
      })
      searchInput.value = ''
      filterGroups.forEach((group) => {
        const more = group.querySelector('[data-more]')
        if (more) setExpanded(group, more.getAttribute('aria-expanded') === 'true')
      })
      applyProjectFilters()
      if (button.closest('[data-none]')) searchInput.focus() // the message has just gone: keep the keyboard somewhere sensible
    })
  })

  // Wide screens: the filters are beside the cards. Narrower: a button next to the search
  // opens and closes them above the cards.
  function syncFilters() {
    projectFilters.hidden = wide.matches ? false : filtersToggle.getAttribute('aria-expanded') !== 'true'
  }
  filtersToggle.addEventListener('click', () => {
    filtersToggle.setAttribute('aria-expanded', String(filtersToggle.getAttribute('aria-expanded') !== 'true'))
    syncFilters()
  })
  wide.addEventListener('change', syncFilters)

  // The long placeholder does not fit a phone, so there it is the short one (as in the phone mock-up)
  const searchWide = window.matchMedia('(min-width: 57.5em)')
  const setSearchPlaceholder = () => {
    searchInput.placeholder = searchWide.matches ? 'Search by name, country or keyword' : 'Search projects'
  }
  searchWide.addEventListener('change', setSearchPlaceholder)
  setSearchPlaceholder()

  searchForm.hidden = false
  sortBox.hidden = false
  syncFilters()
  applyProjectFilters() // only the first few show, from the start
}


// THE GLOBAL SURVEY REPORT PAGE: the label on the rings
// Hovering a slice shows its words (from data-label) at once, just above the pointer (L'chelle, 28 Nov 2026:
// the browser's own tooltip waited about a second). Mouse only: the list beside each ring has the same facts
// for everyone else, so the label is hidden from screen readers.

document.querySelectorAll('.survey-donut').forEach((ring) => {
  const tip = ring.querySelector('.survey-donut__tip')
  if (!tip) return
  ring.querySelectorAll('.survey-donut__slice').forEach((slice) => {
    slice.addEventListener('pointermove', (event) => {
      if (event.pointerType !== 'mouse') return
      const box = ring.getBoundingClientRect()
      tip.textContent = slice.dataset.label
      tip.style.left = `${event.clientX - box.left}px`
      tip.style.top = `${event.clientY - box.top}px`
      tip.hidden = false
    })
    slice.addEventListener('pointerleave', () => {
      tip.hidden = true
    })
  })
})


// THE GLOBAL SURVEY REPORT PAGE: the label on the map
// Pointing at a dot shows the country and the number of initiatives (from data-label) just above it
// (L'chelle, 29 Nov 2026). It is hidden from screen readers: the dots' own names and the panel say the same.

const surveyMap = document.querySelector('.survey-map__frame')
if (surveyMap) {
  const mapTip = surveyMap.querySelector('.survey-map__tip')

  function showMapTip(dot) {
    const frame = surveyMap.getBoundingClientRect()
    const box = dot.getBoundingClientRect()
    mapTip.textContent = dot.dataset.label
    mapTip.hidden = false
    // above the middle of the dot, kept inside the map's edges
    const half = mapTip.offsetWidth / 2
    const middle = box.left + box.width / 2 - frame.left
    mapTip.style.left = `${Math.min(Math.max(middle, half), frame.width - half)}px`
    mapTip.style.top = `${box.top - frame.top}px`
  }

  surveyMap.addEventListener('pointerover', (event) => {
    const dot = event.target.closest('.survey-map__dot')
    if (dot && event.pointerType === 'mouse') showMapTip(dot)
  })
  surveyMap.addEventListener('pointerout', (event) => {
    if (event.target.closest('.survey-map__dot') && event.pointerType === 'mouse') mapTip.hidden = true
  })
  // The label on a click is for a mouse only: on a touch screen the tap chooses the country and the panel shows it
  surveyMap.addEventListener('click', (event) => {
    const dot = event.target.closest('.survey-map__dot')
    if (dot && event.pointerType === 'mouse') showMapTip(dot)
    else mapTip.hidden = true
  })
  document.addEventListener('click', (event) => {
    if (!surveyMap.contains(event.target)) mapTip.hidden = true
  })
}

// DROP-DOWNS OF THE SAME KIND: ONE OPEN AT A TIME (10 Dec 2026, L'chelle)
// Every <details> that belongs to a group has the same data-accordion value (and the same name, which
// makes modern browsers do this by themselves, even without JavaScript). This does it for browsers that
// ignore name: when one opens, the others of its group close.
document.querySelectorAll('details[data-accordion]').forEach((details) => {
  details.addEventListener('toggle', () => {
    if (!details.open) return
    document.querySelectorAll('details[data-accordion="' + details.dataset.accordion + '"]').forEach((other) => {
      if (other !== details) other.open = false
    })
  })
})

// THE RESOURCES PAGE: THE LESSONS (9 Dec 2026)
// Each lesson is a <details>. A click or tap anywhere in its open area closes it, not only on the title row.
// Links are left alone, and so is a click that ends a text selection, so the words can still be copied.
// The title row (summary) is already a button of its own, so it is not touched. Keyboard use is unchanged.
document.querySelectorAll('.rs-lesson__open').forEach((open) => {
  open.addEventListener('click', (event) => {
    if (event.target.closest('a')) return
    const selection = window.getSelection()
    if (selection && !selection.isCollapsed) return
    const details = open.closest('details')
    if (!details) return
    details.open = false
    const summary = details.querySelector('summary')
    if (summary) summary.focus({ preventScroll: true })
  })
})

// THE RESOURCES PAGE: THE NINE STEPS (Phase 14, 8 Dec 2026)
// The steps are written twice in the HTML (build/resources.js): a route line with a panel (desktop) and a plain
// list (phones). Without JavaScript only the list shows, with every step open. This shows one of the two for the
// width (920px, 57.5em, like the other pages), makes the route line a tab list (one Tab stop, arrow keys, Home and
// End, like the pillars) and the list a drop-down for each step: all closed when the page loads, one open at a
// time. A step opened in the list stays the selected one on the route line if the window is widened past 920px.
const resourcesSteps = document.querySelector('.rs-steps')
if (resourcesSteps) {
  const route = resourcesSteps.querySelector('.rs-route')
  const list = resourcesSteps.querySelector('.rs-steps__list')
  const tabs = [...resourcesSteps.querySelectorAll('.rs-tab')]
  const panels = [...resourcesSteps.querySelectorAll('.rs-panel')]
  const headings = [...resourcesSteps.querySelectorAll('.rs-step__heading')]
  const isWide = window.matchMedia('(min-width: 57.5em)')
  let current = 0 // the selected step on the route line (desktop), step 1 when the page loads
  let opened = -1 // the open step in the phone list: none when the page loads (9 Dec 2026, L'chelle)

  // The words that tell people the steps can be opened (without JavaScript they cannot, and the page leaves them out)
  const hint = resourcesSteps.querySelector('.rs-steps__hint')
  function setHint() {
    if (!hint) return
    hint.textContent = isWide.matches ? hint.dataset.click : hint.dataset.tap
    hint.hidden = false
  }

  // THE ROUTE LINE (tabs)
  function selectTab(index, focus) {
    current = index
    tabs.forEach((tab, i) => {
      const selected = i === index
      tab.setAttribute('aria-selected', String(selected))
      tab.tabIndex = selected ? 0 : -1
      panels[i].hidden = !selected
    })
    if (focus) tabs[index].focus()
  }

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => selectTab(i, false))
    tab.addEventListener('keydown', (event) => {
      let next = null
      if (event.key === 'ArrowRight') next = (i + 1) % tabs.length
      else if (event.key === 'ArrowLeft') next = (i + tabs.length - 1) % tabs.length
      else if (event.key === 'Home') next = 0
      else if (event.key === 'End') next = tabs.length - 1
      if (next === null) return
      event.preventDefault()
      selectTab(next, true)
    })
  })

  // The arrows in a panel move to the next or previous step. The panel that was pressed is hidden by that, so
  // focus goes to the same arrow in the new panel (or, at the end of the line, to the one arrow that is left).
  resourcesSteps.querySelectorAll('button.rs-arrow-button').forEach((button) => {
    button.addEventListener('click', () => {
      const target = Number(button.dataset.step) - 1
      const forward = button.classList.contains('rs-arrow-button--next')
      selectTab(target, false)
      const here = panels[target]
      const same = here.querySelector(forward ? 'button.rs-arrow-button--next' : 'button.rs-arrow-button--back')
      const other = here.querySelector('button.rs-arrow-button')
      ;(same || other || tabs[target]).focus()
    })
  })

  // THE LIST (accordion, one step open at a time). Each heading's contents move into a button.
  const toggles = headings.map((heading, i) => {
    const body = document.getElementById(heading.id.replace('-heading', '-body'))
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'rs-step__toggle'
    button.setAttribute('aria-controls', body.id)
    while (heading.firstChild) button.appendChild(heading.firstChild)
    // the chevron that makes each step look like a drop-down; it turns when the step is open
    const chevron = document.createElement('span')
    chevron.className = 'rs-chevron'
    chevron.setAttribute('aria-hidden', 'true')
    button.appendChild(chevron)
    heading.appendChild(button)
    button.addEventListener('click', () => openStep(button.getAttribute('aria-expanded') === 'true' ? -1 : i))
    return {button, body}
  })

  function openStep(index) {
    toggles.forEach((t, i) => {
      const open = i === index
      t.button.setAttribute('aria-expanded', String(open))
      t.body.hidden = !open
    })
    opened = index
  }

  // WHICH LAYOUT: the route line from 920px, the list below
  function layout() {
    route.hidden = !isWide.matches
    list.hidden = isWide.matches
    // A step opened in the list is the one shown on the route line, and the other way round is not carried over:
    // the list always starts closed
    if (isWide.matches) selectTab(opened >= 0 ? opened : current, false)
    else openStep(opened)
    setHint()
  }

  isWide.addEventListener('change', layout)
  layout()
}

// THE HERO'S LARGE WORD (desktop, 9 Dec 2026)
// On desktop the word is sized to fill the page from margin to margin (CSS: --word-size). The CSS knows how wide
// "Astrotourism" is in Overpass; this measures the real word the Studio gives, so a different word still fills
// the width. The numbers match the CSS (Overpass 600, letter spacing -0.045em), so for "Astrotourism" nothing moves.
const heroWordBox = document.querySelector('.hero__word')
if (heroWordBox && document.fonts) {
  document.fonts.ready.then(() => {
    const context = document.createElement('canvas').getContext('2d')
    if (!('letterSpacing' in context)) return // an old browser: keep the CSS numbers
    const style = getComputedStyle(heroWordBox)
    context.font = style.fontWeight + ' 100px ' + style.fontFamily
    context.letterSpacing = '-4.5px'
    const measured = context.measureText(heroWordBox.textContent.trim())
    const ink = (measured.actualBoundingBoxRight + measured.actualBoundingBoxLeft) / 100
    const bearing = -measured.actualBoundingBoxLeft / 100
    if (ink > 1 && Math.abs(ink - 5.4155) > 0.01) {
      heroWordBox.closest('.hero__content').style.setProperty('--word-ink', ink.toFixed(4))
      heroWordBox.closest('.hero__content').style.setProperty('--word-bearing', bearing.toFixed(4))
    }
  })
}

// THE GLOBAL SURVEY REPORT PAGE: THE INITIATIVES BY COUNTRY (9 Dec 2026)
// The HTML has one list (continents, then each country as a drop-down with its initiatives), which everyone gets
// without JavaScript. With JavaScript, at every width, this hides the list, makes the dots on the map choosable
// and shows the chosen country in the panel (beside the map from 1100px, under it below that), copied from the
// list, so the words exist once. Phones (L'chelle, 9 Dec 2026, after the list-first version did not work for her):
// a tap anywhere on the map chooses the nearest dot, even a near miss, because the dots there are only a few
// pixels wide; and a country picker (the phone's own list) chooses any country by name. The dots are a radio
// group, like the Impact map: one Tab stop, the arrow keys move west to east and back, Home and End jump to the
// ends; the panel's arrows do the same and keep the focus on the pressed arrow. A hidden status line says the
// country. The country in data-start (South Africa) is chosen when the page opens.
const surveyExplore = document.querySelector('.survey-explore')
if (surveyExplore) {
  const frame = surveyExplore.querySelector('.survey-map__frame')
  const panel = surveyExplore.querySelector('.survey-panel')
  const places = document.querySelector('.survey-places')
  const select = panel.querySelector('.survey-panel__select')
  const status = document.getElementById('survey-panel-status')
  const dots = [...frame.querySelectorAll('.survey-map__dot')].sort((a, b) => parseFloat(a.style.left) - parseFloat(b.style.left))
  const placeOf = (dot) => places && places.querySelector(`.survey-place[data-country="${dot.dataset.country}"]`)
  const nameOf = (dot) => (placeOf(dot) ? placeOf(dot).querySelector('.survey-place__name').textContent : dot.dataset.country)
  const countOf = (dot) => (placeOf(dot) ? placeOf(dot).querySelector('.survey-place__count').textContent : '')
  // a tap counts for the nearest dot if it is within this distance of the dot's edge (CSS px)
  const TAP_REACH = 28

  if (dots.length && places) {
    // The map opens on the country in data-start (South Africa); if that has no dot, on the country with the most answers
    const startDot = dots.findIndex((dot) => dot.dataset.country === panel.dataset.start)
    let chosen = startDot >= 0 ? startDot : dots.reduce((best, dot, k) => (parseFloat(dot.style.getPropertyValue('--d')) > parseFloat(dots[best].style.getPropertyValue('--d')) ? k : best), 0)

    function show(index, {announce = true, focusDot = false, focusArrow = null, reveal = false} = {}) {
      chosen = index
      dots.forEach((dot, k) => {
        dot.setAttribute('aria-checked', String(k === index))
        dot.tabIndex = k === index ? 0 : -1
      })
      const place = placeOf(dots[index])
      panel.querySelector('.survey-panel__title').textContent = nameOf(dots[index])
      panel.querySelector('.survey-panel__count').textContent = countOf(dots[index])
      if (place) {
        const body = place.querySelector('.survey-place__body').cloneNode(true)
        panel.querySelector('.survey-panel__body').replaceChildren(...body.childNodes)
      }
      select.value = String(index)
      if (focusDot) dots[index].focus()
      if (focusArrow) panel.querySelector(`.survey-panel__arrow[data-step="${focusArrow}"]`).focus()
      if (announce && status) status.textContent = `${nameOf(dots[index])}, ${countOf(dots[index])}`
      // After a tap on a phone, bring the panel's title into view if it is below the screen
      if (reveal) {
        const head = panel.querySelector('.survey-panel__head').getBoundingClientRect()
        if (head.top > window.innerHeight - 80) {
          const smooth = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
          panel.scrollIntoView({block: 'start', behavior: smooth ? 'smooth' : 'auto'})
        }
      }
    }

    // The picker: every country with a dot, A to Z
    dots
      .map((dot, k) => ({k, name: nameOf(dot)}))
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach(({k, name}) => select.add(new Option(`${name} (${countOf(dots[k])})`, String(k))))
    select.addEventListener('change', () => show(Number(select.value)))

    // Turn the map into the chooser and swap the list for the panel
    places.hidden = true
    panel.hidden = false
    frame.classList.add('survey-map__frame--live')
    frame.setAttribute('role', 'radiogroup')
    frame.setAttribute('aria-label', 'Countries that answered: choose one to see its initiatives')
    dots.forEach((dot) => {
      dot.setAttribute('role', 'radio')
      dot.setAttribute('aria-label', `${nameOf(dot)}, ${countOf(dot)}`)
    })
    show(chosen, {announce: false})

    // A click or tap anywhere on the map chooses, among the dots within reach of it, the one whose middle is
    // closest. Not simply the dot on top: a small dot drawn over a big one (Uruguay over Argentina) would
    // otherwise win when the big one's middle is tapped.
    frame.addEventListener('click', (event) => {
      // a click with no position (from a script or an assistive tool) chooses the dot it was sent to
      const direct = dots.indexOf(event.target.closest('.survey-map__dot'))
      if (event.detail === 0 && direct >= 0) {
        show(direct)
        return
      }
      let k = -1
      let closest = Infinity
      dots.forEach((dot, i) => {
        const r = dot.getBoundingClientRect()
        const toMiddle = Math.hypot(event.clientX - (r.left + r.width / 2), event.clientY - (r.top + r.height / 2))
        if (toMiddle - r.width / 2 > TAP_REACH) return
        if (toMiddle < closest) { closest = toMiddle; k = i }
      })
      if (k >= 0) show(k, {reveal: true})
    })
    frame.addEventListener('keydown', (event) => {
      const k = dots.indexOf(event.target.closest('.survey-map__dot'))
      if (k < 0) return
      const last = dots.length - 1
      const target = {ArrowRight: k === last ? 0 : k + 1, ArrowDown: k === last ? 0 : k + 1, ArrowLeft: k === 0 ? last : k - 1, ArrowUp: k === 0 ? last : k - 1, Home: 0, End: last}[event.key]
      if (target === undefined) return
      event.preventDefault()
      show(target, {focusDot: true})
    })
    panel.querySelectorAll('.survey-panel__arrow').forEach((button) => button.addEventListener('click', () => {
      const step = Number(button.dataset.step)
      show((chosen + step + dots.length) % dots.length, {focusArrow: String(step)})
    }))
  }
}

// THE ONLINE COURSE PAGE: THE FOUR PARTS (9 Dec 2026)
// Below 920px (57.5em) the four parts are a row that scrolls sideways (CSS). A scrolling area needs a way in for
// the keyboard, so then it becomes one Tab stop with a name (arrow keys scroll it); from 920px it is a plain grid
// and none of this is set.
const courseParts = document.querySelector('.course-parts')
if (courseParts) {
  const narrow = window.matchMedia('not all and (min-width: 57.5em)')
  function setCourseParts() {
    if (narrow.matches) {
      courseParts.tabIndex = 0
      courseParts.setAttribute('role', 'region')
      courseParts.setAttribute('aria-label', 'The four parts of the course, scroll sideways')
    } else {
      courseParts.removeAttribute('tabindex')
      courseParts.removeAttribute('role')
      courseParts.removeAttribute('aria-label')
    }
  }
  narrow.addEventListener('change', setCourseParts)
  setCourseParts()
}

// PHOTOS FADE IN AS THEY LOAD (9 Dec 2026)
// A photo that is still on its way when this runs is hidden and fades in when it arrives, instead of popping in
// (smoother on a slow connection too). Photos that are already there are never touched, so nothing flickers; the
// hero pictures are left out; nothing happens with reduced motion or without JavaScript, so no photo can stay hidden
// because of this. A photo that fails to load is simply shown (its alt text).
if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.querySelectorAll('main img').forEach((img) => {
    if (img.closest('.hero') || (img.complete && img.naturalWidth > 0)) return
    img.classList.add('is-fading')
    img.addEventListener('load', () => {
      img.classList.remove('is-fading')
      img.classList.add('is-fading-in')
      img.addEventListener('animationend', () => img.classList.remove('is-fading-in'), {once: true})
    }, {once: true})
    img.addEventListener('error', () => img.classList.remove('is-fading'), {once: true})
  })
}

// THE GLOBAL SURVEY REPORT MAP: THE DOTS APPEAR (9 Dec 2026)
// The map itself is always there; when it scrolls into view the dots pop in one by one, in a scattered order like
// stars coming out (CSS does the animation, each dot has its own moment in --r). Once only. The CSS hides the dots
// before this runs only when scripts are on and motion is allowed (@media scripting: enabled), and shows them by
// themselves after 5 seconds if this never runs, so they can never stay hidden. With reduced motion nothing is
// hidden or moved.
const surveyDrawMap = document.querySelector('.survey-map')
if (surveyDrawMap) {
  surveyDrawMap.classList.add('js-map')
  const canDraw = window.matchMedia('(scripting: enabled) and (prefers-reduced-motion: no-preference)').matches
  if (!canDraw || !('IntersectionObserver' in window)) {
    surveyDrawMap.classList.add('is-drawn')
  } else {
    const drawWatcher = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return
      surveyDrawMap.classList.add('is-drawn')
      drawWatcher.disconnect()
    }, {threshold: 0.35})
    drawWatcher.observe(surveyDrawMap)
  }
}
