/**
 * The theme switch: one dot, a flint stone. The logo's dot is the other stone. Switching to
 * light mode, the logo's dot flies over and strikes it (spark/logo-stone.js): sparks fly and the
 * light spreads from where they touch, and the dot flies home. Switching to dark mode the fire
 * goes out: the stone glows like an ember, cools to grey and gives off a wisp of smoke while the
 * dark closes in on it.
 *
 * Everything moves with the Web Animations API (transform and opacity only: the ember is a
 * glowing layer over the stone that fades); the colours are CSS (css/components/spark-toggle.css).
 * Visitors who ask for less motion get an instant switch.
 */
import { prefersReducedMotion } from '../../lib/animation.js'
import { fromMarkup, h } from '../../lib/dom.js'
import { ui } from '../../lib/i18n.js'
import { load, save } from '../../lib/storage.js'
import { getTheme, setTheme } from '../../lib/theme.js'
import { strikeWithLogoDot } from './logo-stone.js'
import { sparkTrails } from './spark-burst.js'
import { FIRST_TIP_STRIKE, strikeReaction } from './strike-play.js'
import { showNextTip } from './tip-card.js'

/*
 * Slow enough to be seen at the size of a dot: each moment (the sparks in the dark, the ember at
 * its brightest) lasts long enough for the eye to catch it.
 */
const TIMING = {
  /** The sparks glow in the dark for a moment before the light catches. */
  catchMs: 140,
  /** A new click is taken once the light has spread a little (the dot may still fly home). */
  afterLightMs: 300,
  /** The stone, knocked by the strike, and how far (px). */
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
  flashMs: 380,
  sayingMs: 2600,
}

/** More sparks on the strike that brings the first tip; a few on each tap of the intro. */
const SPARK_COUNT = { usual: 14, celebration: 26, tap: 6 }

/**
 * The stones introduce themselves once per visitor: a moment after the page opens the logo's dot
 * flies over and taps the switch twice (tak-tak, a few sparks, nothing switches), and a bubble
 * says what they do.
 */
const INTRO = { storageKey: 'stonesIntro', delayMs: 2200, touches: 2, visibleMs: 5000 }

/** Once per page load too: a new header after a language change does not play it again. */
let introOnThisPage = false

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
 * stone that strikes (without it the switch's stone sparks on its own).
 */
export function renderSparkToggle({ onSwitch, logoDot } = {}) {
  // The stone (or the lit brand dot) with an ember layer over it, hidden until it glows.
  const ember = h('span', { class: 'spark-ember' })
  const stone = h('span', { class: 'spark-dot' }, ember)
  const halo = h('span', { class: 'spark-halo' })
  const smoke = fromMarkup(SMOKE_SVG)
  const burst = h('span', { class: 'spark-burst' })
  const button = h(
    'button',
    { type: 'button', class: 'spark-toggle' },
    h('span', { class: 'spark-dots', 'aria-hidden': 'true' }, stone, halo, smoke, burst),
  )
  const tip = h('span', { class: 'spark-tip', 'aria-hidden': 'true' }, ui('trust', 'themeTooltip'))
  // Its lines when someone keeps switching ("One more time?").
  const saying = h('span', { class: 'spark-saying', 'aria-hidden': 'true' })

  let strikes = 0
  /** A switch is under way: clicks wait. */
  let busy = false
  /** The logo's dot is away from the logo: a strike meanwhile is made without it. */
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

  /** The stone gives a little the way it was hit, and comes back. */
  function knock(direction) {
    const shift = `translate(${direction.x * TIMING.knockPx}px, ${direction.y * TIMING.knockPx}px)`
    stone.animate([{ offset: 0.3, transform: shift }], {
      duration: TIMING.knockMs,
      easing: 'ease-out',
    })
  }

  /** A short flash and a spray of sparks from `at` (px from the stone's centre); each removes itself. */
  function throwSparks(count, at) {
    burst.style.transform = `translate(${at.x}px, ${at.y}px)`
    const flash = h('span', { class: 'spark-flash' })
    burst.append(flash)
    flash.animate(
      [
        { transform: 'scale(0.2)', opacity: 1 },
        { transform: 'scale(1.6)', opacity: 0 },
      ],
      { duration: TIMING.flashMs, easing: 'ease-out' },
    ).onfinish = () => flash.remove()

    for (const trail of sparkTrails(count)) {
      const spark = h('span', { class: 'spark', style: `width: ${trail.length}px` })
      burst.append(spark)
      const turn = `rotate(${trail.angle}deg)`
      spark.animate(
        [
          { transform: `translate(0, 0) ${turn} scaleX(0.3)`, opacity: 1 },
          {
            offset: 0.4,
            transform: `translate(${trail.x * 0.6}px, ${trail.y * 0.45}px) ${turn}`,
            opacity: 1,
          },
          { transform: `translate(${trail.x}px, ${trail.y}px) ${turn} scaleX(0.4)`, opacity: 0 },
        ],
        {
          duration: trail.duration,
          delay: trail.delay,
          easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)',
          fill: 'backwards',
        },
      ).onfinish = () => spark.remove()
    }
  }

  /** The stones touch: a knock, the sparks, and the light catches from the spark. */
  function impact(hit, sparkCount) {
    knock(hit.direction)
    throwSparks(sparkCount, hit.contact)
    setTimeout(() => {
      setTheme('light', { origin: hit.origin })
      afterSwitch('light')
      setTimeout(() => {
        busy = false
      }, TIMING.afterLightMs)
    }, TIMING.catchMs)
  }

  /**
   * Dark → light: the logo's dot flies over and strikes the stone. If it cannot (still on its way
   * home from the last strike, or not shown), the stone is struck where it is.
   */
  function strike() {
    busy = true
    const sparkCount =
      strikes + 1 === FIRST_TIP_STRIKE ? SPARK_COUNT.celebration : SPARK_COUNT.usual
    // `onTouch` is called once the dot arrives, long after `flight` is set.
    const flight =
      logoDot && !flying
        ? strikeWithLogoDot(logoDot, stone, { onTouch: () => impact(flight, sparkCount) })
        : null
    if (!flight) {
      impact(
        { origin: stoneCentre(), contact: { x: 0, y: 0 }, direction: { x: 0, y: 1 } },
        sparkCount,
      )
      return
    }
    flying = true
    flight.finished.then(() => {
      flying = false
    })
  }

  /**
   * Light → dark: the fire goes out. The ember flares and cools; the dark closes in at its
   * brightest, so the stone turns grey under the fading glow; then the smoke rises.
   */
  function emberOut() {
    busy = true
    const origin = stoneCentre() // measured before anything moves
    ember.animate(EMBER_FRAMES, { duration: TIMING.emberMs, easing: 'linear' })
    setTimeout(() => {
      busy = false
    }, TIMING.emberLockMs)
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
      setTheme('dark', { origin })
      afterSwitch('dark')
    }, TIMING.darkAfterMs)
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

  /** The logo's dot taps the stone twice, a few sparks each time; the theme stays. */
  function tapTwice() {
    if (!logoDot || busy || flying) return
    // `onTouch` is called once the dot arrives, long after `flight` is set.
    const flight = strikeWithLogoDot(logoDot, stone, {
      touches: INTRO.touches,
      onTouch: () => {
        knock(flight.direction)
        throwSparks(SPARK_COUNT.tap, flight.contact)
      },
    })
    if (!flight) return
    flying = true
    flight.finished.then(() => {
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

  function onClick() {
    markIntroSeen()
    toggle()
  }

  button.addEventListener('click', onClick)
  updateLabel()
  return {
    // The texts sit beside the button, not in it, so they are not read as part of its name.
    element: h('span', { class: 'spark-switch' }, button, tip, saying),
    /** Switch from elsewhere (the phone menu's row): the stones here do the strike. */
    toggle: onClick,
  }
}
