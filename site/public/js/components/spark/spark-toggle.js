/**
 * The theme switch: one dot at the header's right end, a flint stone. The logo's dot is the other
 * stone. Switching to light mode, the switch's stone flies to the logo and strikes its dot
 * (spark/stone-flight.js) and flies back. Sparks fall onto the header's bottom line, which burns
 * along like a fuse from where the first lands (spark/fuse.js), and the light opens from the line
 * up and down over the page. Switching to dark mode, the stone hops and the dark runs along the
 * line from it, then opens the same way; the stone goes out (turns grey with a small shrink).
 * Flat and sharp like the logo, never soft glows.
 *
 * The page's picture for the theme change is taken on the click, before anything moves, so the
 * moment it takes never stops the motion; the new theme opens once the line is lit.
 *
 * Everything moves with the Web Animations API (transform and opacity only); the colours are CSS
 * (css/components/spark-toggle.css).
 * Visitors who ask for less motion get an instant switch. A mouse over the switch shows the
 * stone's path (aim-arc.js); a finger holds the switch to aim and lets go to throw (slingshot.js).
 */
import { prefersReducedMotion } from '../../lib/animation.js'
import { h } from '../../lib/dom.js'
import { ui } from '../../lib/i18n.js'
import { load, save } from '../../lib/storage.js'
import { getTheme, setTheme, THEME_OPEN_MS } from '../../lib/theme.js'
import { showAim } from './aim-arc.js'
import { lightFuse } from './fuse.js'
import { holdLook } from './held-look.js'
import { addSlingshot } from './slingshot.js'
import { throwSparks } from './sparks.js'
import { prepareStrike } from './stone-flight.js'
import { FIRST_TIP_STRIKE, strikeReaction } from './strike-play.js'
import { showNextTip } from './tip-card.js'

/*
 * Slow enough to be seen at the size of a dot: each moment (the sparks in the dark, the stone
 * going out) lasts long enough for the eye to catch it.
 */
const TIMING = {
  /** Where no spark reaches the line, it catches this long after the strike. */
  catchMs: 260,
  /** Without a flight, the stone gives a little where it is, and how far (px). */
  knockMs: 320,
  knockPx: 4,
  /** Switching off, the stone hops this high (px) before the dark runs from it. */
  hopMs: 300,
  hopPx: 6,
  /** Then it goes out. */
  goOutMs: 380,
  sayingMs: 2600,
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** A promise, and the function that resolves it, for a moment that comes later. */
function later() {
  let resolve = () => {}
  const promise = new Promise((done) => {
    resolve = done
  })
  return { promise, resolve }
}

/**
 * The stone lies on the header's bottom line and the logo's dot is near its top, so the stone is
 * thrown up close to the header's top edge (this many px below it): over the menu's words, not
 * through them.
 */
const THROW_PEAK_PX = 7

/** More sparks on the strike that brings the first tip; a few on each tap of the intro. */
const SPARK_COUNT = { usual: 6, celebration: 12, tap: 4 }

/**
 * The strike's sparks are thrown up to the right, away from the logo, and fall heavily enough to
 * land on the header's line (sparkTrails' ranges).
 */
const FUSE_SPARKS = { angle: [-75, -15], speed: [45, 85], gravity: [120, 170] }

/** Switching off, the stone hops: up, and a small squash as it lands. */
const HOP_FRAMES = [
  { transform: 'none' },
  { transform: `translateY(-${TIMING.hopPx}px) scale(0.9, 1.1)`, offset: 0.5, easing: 'ease-in' },
  { transform: 'scale(1.2, 0.8)', offset: 0.85 },
  { transform: 'none' },
]

/**
 * The stones introduce themselves once per visitor: a moment after the page opens the switch's
 * stone flies to the logo and taps its dot twice (tak-tak, a few sparks, nothing switches), and a
 * bubble says what they do.
 */
const INTRO = { storageKey: 'stonesIntro', delayMs: 2200, touches: 2, visibleMs: 5000 }

/** Once per page load too: a new header after a language change does not play it again. */
let introOnThisPage = false

/**
 * Until a visitor first uses the switch, the stone now and then gives off a spark or two and
 * glints, like a flint that wants to be struck (every 8-12 s, while the page is in view).
 */
const IDLE = { storageKey: 'stoneUsed', everyMs: [8000, 12000], sparks: 2, glintMs: 500 }

/** Going out: the stone shrinks a little and settles back, as the dark closes in on it. */
const GO_OUT_FRAMES = [
  { transform: 'scale(1)' },
  { transform: 'scale(0.6)', offset: 0.35, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
  { transform: 'scale(1)' },
]

/**
 * The switch for the header: `element` to place, `toggle` to switch from elsewhere.
 * `onSwitch(theme)` is called with the theme being switched to; `logoDot` is the logo's dot, the
 * stone that is struck (without it the switch's stone sparks where it is).
 */
export function renderSparkToggle({ onSwitch, logoDot } = {}) {
  const stone = h('span', { class: 'spark-dot' })
  const dots = h('span', { class: 'spark-dots', 'aria-hidden': 'true' }, stone)
  const button = h('button', { type: 'button', class: 'spark-toggle' }, dots)
  const tip = h('span', { class: 'spark-tip', 'aria-hidden': 'true' }, ui('trust', 'themeTooltip'))
  // Its lines when someone keeps switching ("One more time?").
  const saying = h('span', { class: 'spark-saying', 'aria-hidden': 'true' })

  let strikes = 0
  /** A switch is under way: clicks wait. */
  let busy = false
  /** The stone is away from the switch: a strike meanwhile is made where it is. */
  let flying = false
  let sayingTimer = null

  /** `theme`: the one being switched to (the page commits it a moment later, after a snapshot). */
  const updateLabel = (theme = getTheme()) => {
    const isLight = theme === 'light'
    button.setAttribute('aria-label', ui('common', isLight ? 'switchToDark' : 'switchToLight'))
    button.setAttribute('aria-pressed', String(isLight))
  }

  /** The stone's centre in viewport px. */
  function stoneCentre() {
    const box = stone.getBoundingClientRect()
    return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  }

  const header = () => button.closest('.site-header')

  /** How high the stone is thrown (viewport px; undefined without a header). */
  const throwPeak = () => {
    const box = header()?.getBoundingClientRect()
    return box ? box.top + THROW_PEAK_PX : undefined
  }

  /** The header's bottom line (viewport px), where sparks bounce and the fuse burns. */
  const lineY = () => header()?.getBoundingClientRect().bottom

  /** Sparks bounce off the header's bottom line; returns where the first lands (or null). */
  const sparksAt = (count, point, options = {}) =>
    throwSparks(count, point, { ...options, floorY: lineY() })

  /**
   * The line is lit where `catching` (a promise of { x, ms }) says, once it is time. `lit`: it
   * has burnt to both edges; `fadeLater()` lets it go once the new theme has opened.
   */
  function burnLine(catching, kind) {
    let fuse = null
    const lit = catching
      .then((spot) => wait(spot.ms).then(() => spot.x))
      .then((x) => {
        fuse = lightFuse({ x, y: lineY(), kind })
        return fuse.lit
      })
    const fadeLater = () => wait(THEME_OPEN_MS).then(() => fuse?.fadeAway())
    return { lit, fadeLater }
  }

  /** Where the sparks thrown at `point` first land, or a little to the right of it. */
  const landingOf = (landing, point) => landing ?? { x: point.x + 24, ms: TIMING.catchMs }

  /** Switch to `theme` once `fuse` has burnt; `onOpen` runs as the new theme starts to open. */
  function openWhenLit(theme, fuse, onOpen) {
    const ready = setTheme(theme, {
      lineY: lineY(),
      startWhen: () =>
        fuse.lit.then(() => {
          onOpen()
          afterSwitch(theme)
          fuse.fadeLater()
        }),
    })
    // A new click is taken once the new theme has opened.
    const opened = fuse.lit.then(() => wait(THEME_OPEN_MS))
    return { ready, opened }
  }

  /**
   * Dark → light: the stone flies to the logo and strikes its dot; the sparks light the line. If
   * it cannot fly (on its way back from the intro, or the logo is not shown), it sparks where it
   * is.
   */
  function strike() {
    busy = true
    const sparkCount =
      strikes + 1 === FIRST_TIP_STRIKE ? SPARK_COUNT.celebration : SPARK_COUNT.usual
    const plan = logoDot && !flying ? prepareStrike(stone, logoDot, { peakY: throwPeak() }) : null
    if (!plan) {
      strikeInPlace(sparkCount)
      return
    }
    flying = true
    // Shown live during the change, both stones keep their night colours until the light comes.
    const releaseDot = holdLook(logoDot)
    const releaseStone = holdLook(stone)
    const touch = later()
    const fuse = burnLine(touch.promise, 'on')
    const { ready, opened } = openWhenLit('light', fuse, () => {
      releaseDot()
      releaseStone()
    })
    const thrown = plan.fly({
      launchWhen: ready,
      onTouch: (_index, point) => {
        const landing = sparksAt(sparkCount, point, { ranges: FUSE_SPARKS })
        touch.resolve(landingOf(landing, point))
      },
    })
    Promise.all([thrown, opened]).then(() => {
      flying = false
      busy = false
    })
  }

  function strikeInPlace(sparkCount) {
    const point = stoneCentre()
    const touch = later()
    const fuse = burnLine(touch.promise, 'on')
    const { ready, opened } = openWhenLit('light', fuse, () => {})
    ready.then(() => {
      knock(stone)
      const landing = sparksAt(sparkCount, point, { ranges: FUSE_SPARKS })
      touch.resolve(landingOf(landing, point))
    })
    opened.then(() => {
      busy = false
    })
  }

  /** Struck where it is, the stone gives a little downwards and comes back. */
  function knock(element) {
    element.animate([{ offset: 0.3, transform: `translateY(${TIMING.knockPx}px)` }], {
      duration: TIMING.knockMs,
      easing: 'ease-out',
    })
  }

  /**
   * Light → dark: the stone hops, the dark runs along the line from it and opens over the page;
   * as it does, the stone goes out (turns grey with a small shrink).
   */
  function goOut() {
    busy = true
    const { x } = stoneCentre() // measured before anything moves
    // Shown live during the change, the stone stays lit until the dark comes.
    const releaseStone = holdLook(stone)
    const hop = later()
    const fuse = burnLine(
      hop.promise.then(() => ({ x, ms: 0 })),
      'off',
    )
    const { ready, opened } = openWhenLit('dark', fuse, () => {
      releaseStone()
      stone.animate(GO_OUT_FRAMES, { duration: TIMING.goOutMs })
    })
    ready
      .then(() => stone.animate(HOP_FRAMES, { duration: TIMING.hopMs }).finished)
      .catch(() => {})
      .then(hop.resolve)
    opened.then(() => {
      busy = false
    })
  }

  function toggle() {
    if (busy) return
    const toLight = getTheme() === 'dark'
    if (prefersReducedMotion()) {
      const next = toLight ? 'light' : 'dark'
      setTheme(next, { animate: false })
      afterSwitch(next)
      return
    }
    if (toLight) {
      strike()
    } else {
      goOut()
    }
  }

  /** After every switch: the new label, and a line or a tip when someone keeps switching. */
  function afterSwitch(theme) {
    updateLabel(theme)
    onSwitch?.(theme)
    strikes += 1
    const reaction = strikeReaction(strikes)
    if (reaction === 'tip') {
      showNextTip()
    } else if (reaction) {
      say(ui('lamp', reaction))
    }
  }

  /** Show one of the lines for a moment (the hover tooltip steps aside meanwhile). */
  function say(text, visibleMs = TIMING.sayingMs) {
    saying.textContent = text
    saying.classList.add('is-visible')
    tip.classList.add('is-suppressed')
    clearTimeout(sayingTimer)
    sayingTimer = setTimeout(() => {
      saying.classList.remove('is-visible')
      tip.classList.remove('is-suppressed')
    }, visibleMs)
  }

  /* ---------- the stones introduce themselves (first visit only) ---------- */

  let introTimer = null

  /** Seen: the intro never plays again for this visitor (also once they used the switch). */
  function markIntroSeen() {
    clearTimeout(introTimer)
    save(INTRO.storageKey, true)
  }

  /** The stone taps the logo's dot twice, a few sparks each time; the theme stays. */
  function tapTwice() {
    if (!logoDot || busy || flying) return
    const plan = prepareStrike(stone, logoDot, { peakY: throwPeak() })
    if (!plan) return
    flying = true
    plan
      .fly({
        touches: INTRO.touches,
        onTouch: (_index, point) => sparksAt(SPARK_COUNT.tap, point),
      })
      .then(() => {
        flying = false
      })
  }

  /** On a wide screen the home page's photo (scenes.css) starts right under the switch. */
  const hintCoversPhoto = () =>
    matchMedia('(min-width: 1000px)').matches && Boolean(document.querySelector('.scenes'))

  function playIntro() {
    if (!button.isConnected) return
    markIntroSeen()
    if (!hintCoversPhoto()) say(ui('common', 'strikeHint'), INTRO.visibleMs)
    if (!prefersReducedMotion()) tapTwice()
  }

  if (!introOnThisPage && !load(INTRO.storageKey)) {
    introOnThisPage = true
    introTimer = setTimeout(playIntro, INTRO.delayMs)
  }

  /* ---------- aiming (a mouse over the switch, or a finger) and the idle glint ---------- */

  let hideAim = () => {}
  /*
   * After a click, no aiming for a while: the mouse is still there, and when the theme's change
   * ends the browser reports it entering the switch again.
   */
  const AIM_PAUSE_MS = 3000
  let aimAfter = 0

  function stopAiming() {
    hideAim()
    hideAim = () => {}
  }

  function startAiming(event) {
    if (event.pointerType !== 'mouse' || !logoDot || busy || flying) return
    if (performance.now() < aimAfter) return
    stopAiming()
    hideAim = showAim(stone, logoDot, { peakY: throwPeak() })
    // The arc is drawn where things are now; scrolling would leave it behind.
    addEventListener('scroll', stopAiming, { once: true, passive: true })
  }

  function scheduleGlint() {
    const [soonest, latest] = IDLE.everyMs
    setTimeout(glint, soonest + Math.random() * (latest - soonest))
  }

  /** A spark or two from the top of the stone, which brightens for a moment. */
  function glint() {
    // Gone (a new header after a language change) or used: no more glints.
    if (!button.isConnected || load(IDLE.storageKey)) return
    const box = stone.getBoundingClientRect()
    const resting = !busy && !flying && !document.hidden && box.width > 0
    if (resting && !prefersReducedMotion()) {
      const top = { x: box.left + box.width / 2, y: box.top + box.height * 0.3 }
      sparksAt(IDLE.sparks, top, { flash: false })
      stone.animate(
        [{ filter: 'none' }, { filter: 'brightness(1.7)', offset: 0.2 }, { filter: 'none' }],
        { duration: IDLE.glintMs, easing: 'ease-out' },
      )
    }
    scheduleGlint()
  }

  if (!load(IDLE.storageKey)) scheduleGlint()

  function onClick() {
    markIntroSeen()
    save(IDLE.storageKey, true)
    stopAiming()
    aimAfter = performance.now() + AIM_PAUSE_MS
    toggle()
  }

  button.addEventListener('click', onClick)
  button.addEventListener('pointerenter', startAiming)
  button.addEventListener('pointerleave', stopAiming)
  addSlingshot(button, dots, {
    canAim: () => Boolean(logoDot) && !busy && !flying,
    aim: () => showAim(stone, logoDot, { peakY: throwPeak() }),
    release: onClick,
  })
  updateLabel()
  return {
    // The texts sit beside the button, not in it, so they are not read as part of its name.
    element: h('span', { class: 'spark-switch' }, button, tip, saying),
    /** Switch from elsewhere (the phone menu's row): the stones here do the strike. */
    toggle: onClick,
  }
}
