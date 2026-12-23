/**
 * Light/dark theme on <html data-theme>. head.js sets it before first paint (the saved
 * choice, else the device's light or dark setting); a choice made with the switch is saved and
 * wins from then on.
 */
import { isLowPowerDevice } from './low-power.js'
import { save } from './storage.js'

const root = document.documentElement

const REVEAL = {
  /** The new theme opens from the line to the top and bottom of the screen. */
  openMs: 620,
  easing: 'cubic-bezier(0.5, 0, 0.2, 1)',
  /** Crossfade used where View Transitions are not supported, and on weak devices. */
  fadeMs: 300,
}

/** How long the new theme takes to cover the screen once it starts (ms). */
export const THEME_OPEN_MS = REVEAL.openMs

/** The most recent reveal; only it may clean up after itself. */
let latestTransition = null

export const getTheme = () => (root.dataset.theme === 'dark' ? 'dark' : 'light')

/**
 * Phone browsers colour their bar with <meta name="theme-color">: give it the page's background
 * (css/base/tokens.css), so the bar matches the theme the visitor sees.
 */
export function syncThemeColor() {
  const meta = document.querySelector('meta[name="theme-color"]')
  const background = getComputedStyle(root).getPropertyValue('--bg').trim()
  if (meta && background) meta.content = background
}

/** True while the new theme is spreading from the switch (a view transition is running). */
export const isThemeChanging = () => 'vt' in root.dataset

/**
 * Switch to `theme`. With `lineY` (viewport px: the header's bottom line, lit by the theme
 * switch) the new theme opens from that line up and down over the page (View Transitions API),
 * or on a weak device (lib/low-power.js) fades in over the old one; otherwise, or where
 * unsupported, colours crossfade.
 *
 * The browser takes a picture of the page first, which can hold the screen still for a moment.
 * So that this never stops something moving, take it before the motion starts: the returned
 * promise says the picture is taken, and the new theme opens once `startWhen()` (called then)
 * resolves. Meanwhile the old page shows; what moves belongs in the live layer (lib/live-layer.js).
 */
export function setTheme(theme, { lineY, animate = true, startWhen = () => {} } = {}) {
  const commit = () => {
    root.dataset.theme = theme
    save('theme', theme)
    syncThemeColor()
  }
  if (!animate) {
    commit()
    return Promise.resolve()
  }
  if (document.startViewTransition && lineY !== undefined) {
    return openFrom(lineY, theme === 'light', commit, startWhen)
  }
  whenToStart(startWhen).then(() => crossfade(commit))
  return Promise.resolve()
}

/** `startWhen()`, but never later than START_LIMIT_MS: the page must not stay half switched. */
const START_LIMIT_MS = 3000

function whenToStart(startWhen) {
  const limit = new Promise((resolve) => setTimeout(resolve, START_LIMIT_MS))
  return Promise.race([Promise.resolve(startWhen()), limit]).catch(() => {})
}

function crossfade(commit) {
  root.classList.add('theme-fade')
  commit()
  setTimeout(() => root.classList.remove('theme-fade'), REVEAL.fadeMs + 50)
}

/**
 * The new page's picture lies over the old one, cut to nothing at `lineY`, and opens up and down
 * from it with a crisp edge. A weak device gets a plain fade instead: changing the opacity of one
 * picture costs it almost nothing, where the moving clip can make it stutter.
 */
function openFrom(lineY, turningOn, commit, startWhen) {
  root.dataset.vt = turningOn ? 'on' : 'off'
  const transition = document.startViewTransition(commit)
  latestTransition = transition
  const ready = transition.ready
    .then(() => {
      const animation = isLowPowerDevice(navigator) ? fadeAnimation() : lineAnimation(lineY)
      // Held at its first frame (the old page) until it is time; the transition waits for it.
      animation.pause()
      whenToStart(startWhen).then(() => animation.play())
    })
    // The browser may skip the transition (e.g. the tab is hidden); the theme still changes.
    .catch(() => {})
  transition.finished.finally(() => {
    // A quick second switch starts a new transition and cuts this one short: leave its state be.
    if (transition !== latestTransition) return
    delete root.dataset.vt
  })
  return ready
}

const NEW_PAGE = '::view-transition-new(root)'

function lineAnimation(lineY) {
  const line = Math.round(lineY)
  const shut = `inset(${line}px 0 ${Math.max(0, innerHeight - line)}px 0)`
  return root.animate(
    { clipPath: [shut, 'inset(0 0 0 0)'] },
    { duration: REVEAL.openMs, easing: REVEAL.easing, fill: 'both', pseudoElement: NEW_PAGE },
  )
}

function fadeAnimation() {
  return root.animate(
    { opacity: [0, 1] },
    { duration: REVEAL.fadeMs, easing: REVEAL.easing, fill: 'both', pseudoElement: NEW_PAGE },
  )
}
