/**
 * The theme switch: two dots, like two flint stones. Switching to light mode, one strikes the
 * other, sparks fly and the light spreads from the spark. Switching to dark mode they part and
 * cool down while the dark closes in on them (a quiet placeholder until that switch is designed).
 *
 * The dots move with the Web Animations API (transform and opacity only); the colours are CSS
 * (css/components/spark-toggle.css). Visitors who ask for less motion get an instant switch.
 */
import { prefersReducedMotion } from '../../lib/animation.js'
import { h } from '../../lib/dom.js'
import { ui } from '../../lib/i18n.js'
import { getTheme, setTheme } from '../../lib/theme.js'
import { sparkTrails } from './spark-burst.js'
import { FIRST_TIP_STRIKE, strikeReaction } from './strike-play.js'
import { showNextTip } from './tip-card.js'

const TIMING = {
  strikeMs: 420,
  /** Share of the strike at which the dots meet: the sparks fly from there. */
  impactAt: 0.5,
  /** The sparks glow in the dark for a moment before the light catches. */
  catchMs: 70,
  partMs: 380,
  flashMs: 260,
  sayingMs: 2600,
}

/** More sparks on the strike that brings the first tip. */
const SPARK_COUNT = { usual: 9, celebration: 18 }

/*
 * The keyframes leave out the first and last frame, so each move starts from and returns to the
 * dot's resting place, whatever CSS puts it at (it leans in a little on hover).
 * The striker (right dot) winds up, comes down across the other and settles back.
 */
const STRIKER_FRAMES = [
  { offset: 0.32, transform: 'translate(4px, -5px)', easing: 'cubic-bezier(0.6, 0, 1, 1)' },
  { offset: TIMING.impactAt, transform: 'translate(-4px, 1px)', easing: 'ease-out' },
  { offset: 0.62, transform: 'translate(-3px, 4px)', easing: 'cubic-bezier(0.2, 0, 0.2, 1)' },
]

/** The anvil (left dot) braces, takes the hit and rocks back. */
const ANVIL_FRAMES = [
  { offset: 0.32, transform: 'translate(-2px, 0)' },
  { offset: TIMING.impactAt, transform: 'translate(2px, 0)' },
  { offset: 0.66, transform: 'translate(-1px, 0)' },
]

/** Switching to dark: the dots drift apart and come back to rest. */
const partFrames = (direction) => [{ offset: 0.4, transform: `translate(${direction * 4}px, 0)` }]

/** Where the dots touch, from the switch's centre (px): see the impact frames above. */
const CONTACT = { x: -1, y: 0 }

export function renderSparkToggle() {
  const anvil = h('span', { class: 'spark-dot' })
  const striker = h('span', { class: 'spark-dot' })
  const burst = h('span', { class: 'spark-burst' })
  const button = h(
    'button',
    { type: 'button', class: 'spark-toggle' },
    h('span', { class: 'spark-dots', 'aria-hidden': 'true' }, anvil, striker, burst),
  )
  const tip = h('span', { class: 'spark-tip', 'aria-hidden': 'true' }, ui('trust', 'themeTooltip'))
  // Its lines when someone keeps switching ("One more time?").
  const saying = h('span', { class: 'spark-saying', 'aria-hidden': 'true' })

  let strikes = 0
  let busy = false
  let sayingTimer = null

  /** `theme`: the one being switched to (the page commits it a moment later, after a snapshot). */
  const updateLabel = (theme = getTheme()) => {
    const isLight = theme === 'light'
    button.setAttribute('aria-label', ui('common', isLight ? 'switchToDark' : 'switchToLight'))
    button.setAttribute('aria-pressed', String(isLight))
  }

  /** The contact point in viewport px: where the new theme starts spreading from. */
  function contactPoint() {
    const box = button.getBoundingClientRect()
    return { x: box.left + box.width / 2 + CONTACT.x, y: box.top + box.height / 2 + CONTACT.y }
  }

  /** A short flash and a spray of sparks from the contact point; each removes itself. */
  function throwSparks(count) {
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

  /** Dark → light: the strike; the theme changes at the moment the dots meet. */
  function strike() {
    busy = true
    const origin = contactPoint() // measured before anything moves
    const celebrate = strikes + 1 === FIRST_TIP_STRIKE
    anvil.animate(ANVIL_FRAMES, { duration: TIMING.strikeMs })
    striker.animate(STRIKER_FRAMES, { duration: TIMING.strikeMs }).onfinish = () => {
      busy = false
    }
    const impactMs = TIMING.strikeMs * TIMING.impactAt
    setTimeout(() => {
      throwSparks(celebrate ? SPARK_COUNT.celebration : SPARK_COUNT.usual)
    }, impactMs)
    setTimeout(() => {
      setTheme('light', { origin })
      afterSwitch('light')
    }, impactMs + TIMING.catchMs)
  }

  /** Light → dark: the dots part while the dark closes in on them. */
  function part() {
    busy = true
    const options = { duration: TIMING.partMs, easing: 'ease-in-out' }
    anvil.animate(partFrames(-1), options)
    striker.animate(partFrames(1), options).onfinish = () => {
      busy = false
    }
    setTheme('dark', { origin: contactPoint() })
    afterSwitch('dark')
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
      part()
    }
  }

  /** After every switch: the new label, and a line or a tip when someone keeps switching. */
  function afterSwitch(theme) {
    updateLabel(theme)
    strikes += 1
    const reaction = strikeReaction(strikes)
    if (reaction === 'tip') {
      showNextTip()
    } else if (reaction) {
      say(ui('lamp', reaction))
    }
  }

  /** Show one of the lines for a moment (the hover tooltip steps aside meanwhile). */
  function say(text) {
    saying.textContent = text
    saying.classList.add('is-visible')
    tip.classList.add('is-suppressed')
    clearTimeout(sayingTimer)
    sayingTimer = setTimeout(() => {
      saying.classList.remove('is-visible')
      tip.classList.remove('is-suppressed')
    }, TIMING.sayingMs)
  }

  button.addEventListener('click', toggle)
  updateLabel()
  // The texts sit beside the button, not in it, so they are not read as part of its name.
  return h('span', { class: 'spark-switch' }, button, tip, saying)
}
