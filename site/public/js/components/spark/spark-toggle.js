/**
 * The theme switch: one dot just after the logo, a flint stone. The logo's dot is the other
 * stone. Switching to light mode, the switch's stone flies to the logo and strikes its dot
 * (spark/stone-flight.js): sparks fly and the light spreads from where they touch, and the stone
 * flies back. Switching to dark mode the fire goes out: the stone glows like an ember, cools to
 * grey and gives off a wisp of smoke while the dark closes in on it.
 *
 * The page's picture for the theme change is taken on the click, before anything moves, so the
 * moment it takes never stops the motion; the new theme spreads when the stones touch.
 *
 * Everything moves with the Web Animations API (transform and opacity only: the ember is a
 * glowing layer over the stone that fades); the colours are CSS (css/components/spark-toggle.css).
 * Visitors who ask for less motion get an instant switch. A mouse over the switch shows the
 * stone's path (aim-arc.js); a finger holds the switch to aim and lets go to throw (slingshot.js).
 */
import { prefersReducedMotion } from '../../lib/animation.js'
import { fromMarkup, h } from '../../lib/dom.js'
import { ui } from '../../lib/i18n.js'
import { load, save } from '../../lib/storage.js'
import { getTheme, setTheme } from '../../lib/theme.js'
import { showAim } from './aim-arc.js'
import { holdLook } from './held-look.js'
import { addSlingshot } from './slingshot.js'
import { throwSparks } from './sparks.js'
import { prepareStrike } from './stone-flight.js'
import { FIRST_TIP_STRIKE, strikeReaction } from './strike-play.js'
import { showNextTip } from './tip-card.js'

/*
 * Slow enough to be seen at the size of a dot: each moment (the sparks in the dark, the ember at
 * its brightest) lasts long enough for the eye to catch it.
 */
const TIMING = {
  /** The sparks glow in the dark for a moment before the light catches. */
  catchMs: 140,
  /** Without a flight, a new click is taken once the light has spread a little. */
  afterLightMs: 300,
  /** Without a flight, the stone gives a little where it is, and how far (px). */
  knockMs: 320,
  knockPx: 4,
  /** The ember's glow, and when the dark starts closing in (at its brightest). */
  emberMs: 1600,
  darkAfterMs: 420,
  /** A new click is taken once the dark has mostly closed in; the ember fades on regardless. */
  emberLockMs: 800,
  /** The smoke rises once the ember starts to cool; the second wisp a little later. */
  smokeMs: 1900,
  smokeAfterMs: 560,
  smokeStaggerMs: 180,
  sayingMs: 2600,
}

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * The stone lies on the header's bottom line and the logo's dot is near its top, so the stone is
 * thrown up close to the header's top edge (this many px below it): over the menu's words, not
 * through them.
 */
const THROW_PEAK_PX = 7

/** More sparks on the strike that brings the first tip; a few on each tap of the intro. */
const SPARK_COUNT = { usual: 14, celebration: 26, tap: 6 }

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

/** The stone flares up like a coal, swelling a little, then cools (its ember layer fades). */
const EMBER_FRAMES = [
  { opacity: 0, transform: 'scale(1)' },
  { opacity: 1, transform: 'scale(1.4)', offset: 0.14, easing: 'ease-in-out' },
  { opacity: 1, transform: 'scale(1.25)', offset: 0.3 },
  { opacity: 0.85, transform: 'scale(1.1)', offset: 0.5 },
  { opacity: 0, transform: 'scale(1)' },
]

/** The warm halo behind the stone while it glows; it breathes once as the coal cools. */
const HALO_FRAMES = [
  { opacity: 0, transform: 'scale(0.5)' },
  { opacity: 1, transform: 'scale(1)', offset: 0.18 },
  { opacity: 0.7, transform: 'scale(0.9)', offset: 0.4 },
  { opacity: 0, transform: 'scale(1.2)' },
]

/** A wisp of smoke: it rises from the stone, stretching a little, and thins away. */
const SMOKE_FRAMES = [
  { opacity: 0, transform: 'translateY(4px) scaleY(0.7)' },
  { opacity: 0.85, offset: 0.3 },
  { opacity: 0, transform: 'translateY(-16px) scaleY(1.2)' },
]

/** Two thin curls (static, trusted markup). */
const SMOKE_SVG = `
<svg class="spark-smoke" viewBox="0 0 22 24" focusable="false">
  <path d="M9 23c-3-3 2.5-5 0-9s2-6 0-10" />
  <path d="M13.5 23c2-3-2-4.5.5-8s-1.5-5 .5-8" />
</svg>`

/**
 * The switch for the header: `element` to place, `toggle` to switch from elsewhere.
 * `onSwitch(theme)` is called with the theme being switched to; `logoDot` is the logo's dot, the
 * stone that is struck (without it the switch's stone sparks where it is).
 */
export function renderSparkToggle({ onSwitch, logoDot } = {}) {
  // The stone (or the lit brand dot) with an ember layer over it, hidden until it glows.
  const ember = h('span', { class: 'spark-ember' })
  const stone = h('span', { class: 'spark-dot' }, ember)
  const halo = h('span', { class: 'spark-halo' })
  const smoke = fromMarkup(SMOKE_SVG)
  const dots = h(
    'span',
    { class: 'spark-dots', 'aria-hidden': 'true' },
    stone,
    h('span', { class: 'spark-shadow' }),
    halo,
    smoke,
  )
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

  /** Sparks bounce off the header's bottom edge. */
  const sparksAt = (count, point, options = {}) =>
    throwSparks(count, point, {
      ...options,
      floorY: header()?.getBoundingClientRect().bottom,
    })

  /**
   * Dark → light: the stone flies to the logo and strikes its dot; the light spreads from where
   * they touch. If it cannot (on its way back from the intro, or the logo is not shown), it
   * sparks where it is.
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
    // Shown live during the change, the logo's dot keeps its night colour until the light comes.
    const releaseDot = holdLook(logoDot)
    const ready = setTheme('light', {
      origin: plan.origin,
      startWhen: () =>
        plan.touched
          .then(() => wait(TIMING.catchMs))
          .then(() => {
            releaseDot()
            afterSwitch('light')
          }),
    })
    plan
      .fly({ launchWhen: ready, onTouch: (_index, point) => sparksAt(sparkCount, point) })
      // A new click is taken once the stone is back in the switch.
      .then(() => {
        flying = false
        busy = false
      })
  }

  function strikeInPlace(sparkCount) {
    const point = stoneCentre()
    const ready = setTheme('light', {
      origin: point,
      startWhen: () => wait(TIMING.catchMs).then(() => afterSwitch('light')),
    })
    ready.then(() => {
      knock(stone)
      sparksAt(sparkCount, point)
    })
    setTimeout(() => {
      busy = false
    }, TIMING.catchMs + TIMING.afterLightMs)
  }

  /** Struck where it is, the stone gives a little downwards and comes back. */
  function knock(element) {
    element.animate([{ offset: 0.3, transform: `translateY(${TIMING.knockPx}px)` }], {
      duration: TIMING.knockMs,
      easing: 'ease-out',
    })
  }

  /**
   * Light → dark: the fire goes out. The ember flares and cools; the dark closes in at its
   * brightest, so the stone turns grey under the fading glow; then the smoke rises.
   */
  function emberOut() {
    busy = true
    const origin = stoneCentre() // measured before anything moves
    // Shown live during the change, the stone stays lit until the dark comes (under the ember).
    const releaseStone = holdLook(stone)
    const ready = setTheme('dark', {
      origin,
      startWhen: () =>
        wait(TIMING.darkAfterMs).then(() => {
          releaseStone()
          afterSwitch('dark')
        }),
    })
    ready.then(() => {
      ember.animate(EMBER_FRAMES, { duration: TIMING.emberMs, easing: 'linear' })
      halo.animate(HALO_FRAMES, { duration: TIMING.emberMs * 0.9, easing: 'ease-out' })
      smoke.querySelectorAll('path').forEach((wisp, i) => {
        wisp.animate(SMOKE_FRAMES, {
          duration: TIMING.smokeMs,
          delay: TIMING.smokeAfterMs + i * TIMING.smokeStaggerMs,
          easing: 'ease-out',
          fill: 'backwards',
        })
      })
      setTimeout(() => {
        busy = false
      }, TIMING.emberLockMs)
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
      emberOut()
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

  function playIntro() {
    if (!button.isConnected) return
    markIntroSeen()
    say(ui('common', 'strikeHint'), INTRO.visibleMs)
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
