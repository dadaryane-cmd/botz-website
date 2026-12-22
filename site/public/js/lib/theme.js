/**
 * Light/dark theme on <html data-theme>. head.js sets it before first paint (the saved
 * choice, else light, the brand's red on white); a choice made with the switch is saved and wins
 * from then on.
 */
import { h } from './dom.js'
import { liveLayer } from './live-layer.js'
import { save } from './storage.js'

const root = document.documentElement

const REVEAL = {
  onMs: 800,
  offMs: 700,
  easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
  /*
   * The glowing edge: a ring drawn once at EDGE_SIZE px and scaled with the circle (a scaled
   * picture costs the graphics card nothing, where a soft mask would be redrawn every frame).
   * Its brightest line sits at this share of its radius, on the circle's edge.
   */
  edgeSize: 200,
  edgePeak: 0.88,
  /** Crossfade used where View Transitions are not supported. */
  fadeMs: 300,
}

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
 * Switch to `theme`. With `origin` ({ x, y } in viewport px) the new theme spreads from that point
 * as a circle (View Transitions API); otherwise, or where unsupported, colours crossfade.
 *
 * The browser takes a picture of the page first, which can hold the screen still for a moment.
 * So that this never stops something moving, take it before the motion starts: the returned
 * promise says the picture is taken, and the new theme spreads once `startWhen()` (called then)
 * resolves. Meanwhile the old page shows; what moves belongs in the live layer (lib/live-layer.js).
 */
export function setTheme(theme, { origin, animate = true, startWhen = () => {} } = {}) {
  const commit = () => {
    root.dataset.theme = theme
    save('theme', theme)
    syncThemeColor()
  }
  if (!animate) {
    commit()
    return Promise.resolve()
  }
  if (document.startViewTransition && origin) {
    return revealFrom(origin, theme === 'light', commit, startWhen)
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
 * Light grows out of the origin when turning on; darkness closes into it when turning off. The
 * circle is a crisp clip; the glowing ring along its edge gives it a soft look.
 */
function revealFrom({ x, y }, turningOn, commit, startWhen) {
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
  // Big enough that the edge's glow has left the screen at the end.
  const reach = radius / REVEAL.edgePeak + REVEAL.edgeSize
  const edge = h('span', {
    class: `theme-edge ${turningOn ? 'is-on' : 'is-off'}`,
    style: `left: ${x}px; top: ${y}px; width: ${REVEAL.edgeSize}px; height: ${REVEAL.edgeSize}px`,
  })
  liveLayer().append(edge)

  root.dataset.vt = turningOn ? 'on' : 'off'
  const transition = document.startViewTransition(commit)
  latestTransition = transition
  const ready = transition.ready
    .then(() => {
      const options = {
        duration: turningOn ? REVEAL.onMs : REVEAL.offMs,
        easing: REVEAL.easing,
        fill: 'both',
      }
      const [small, large] = [`circle(0px at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`]
      const circle = root.animate(
        { clipPath: turningOn ? [small, large] : [large, small] },
        {
          ...options,
          pseudoElement: turningOn ? '::view-transition-new(root)' : '::view-transition-old(root)',
        },
      )
      // The ring grows (or shrinks) with the circle and fades once it has done its work.
      const scale = reach / ((REVEAL.edgeSize / 2) * REVEAL.edgePeak)
      const [none, full] = ['scale(0)', `scale(${scale})`]
      edge.animate(
        [
          { transform: turningOn ? none : full, opacity: 1 },
          { opacity: 1, offset: turningOn ? 0.6 : 0.75 },
          { transform: turningOn ? full : none, opacity: 0 },
        ],
        options,
      )
      // Held at its first frame (the old page) until it is time; the transition waits for it.
      const animations = [circle, ...edge.getAnimations()]
      animations.forEach((animation) => animation.pause())
      whenToStart(startWhen).then(() => animations.forEach((animation) => animation.play()))
    })
    // The browser may skip the transition (e.g. the tab is hidden); the theme still changes.
    .catch(() => {})
  transition.finished.finally(() => {
    edge.remove()
    // A quick second switch starts a new transition and cuts this one short: leave its state be.
    if (transition !== latestTransition) return
    delete root.dataset.vt
  })
  return ready
}
