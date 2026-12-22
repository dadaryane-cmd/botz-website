/**
 * Aiming: while the mouse is over the theme switch, a faint dotted arc shows the path its stone
 * will fly to the logo's dot, so a visitor sees what a click will do. The dots drift towards the
 * logo (they stay still for visitors who ask for less motion). Drawn in the live layer
 * (lib/live-layer.js); the arc's shape comes from flight.js.
 */
import { prefersReducedMotion } from '../../lib/animation.js'
import { liveLayer } from '../../lib/live-layer.js'
import { aimPath } from './flight.js'

const SVG_NS = 'http://www.w3.org/2000/svg'

const AIM = {
  /** One dot every `gap` px along the path. */
  gap: 7,
  fadeMs: 220,
  /** The dots move one gap along in this time. */
  driftMs: 420,
}

const centreOf = (box) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 })

function svgElement(name, attributes) {
  const element = document.createElementNS(SVG_NS, name)
  for (const [key, value] of Object.entries(attributes)) element.setAttribute(key, value)
  return element
}

/**
 * Show the arc from `stone` to `target` (both elements), thrown up to `peakY` like the flight.
 * Returns a function that takes it away
 * (safe to call more than once); nothing is shown when either is hidden.
 */
export function showAim(stone, target, { peakY } = {}) {
  const stoneBox = stone.getBoundingClientRect()
  const targetBox = target.getBoundingClientRect()
  if (!stoneBox.width || !targetBox.width) return () => {}

  const points = aimPath(
    centreOf(stoneBox),
    centreOf(targetBox),
    { flyer: stoneBox.width / 2, stone: targetBox.width / 2 },
    { peakY },
  )
  if (points.length < 2) return () => {}

  const line = points.map((point, i) => `${i === 0 ? 'M' : 'L'}${point.x} ${point.y}`).join(' ')
  const path = svgElement('path', { d: line, 'stroke-dasharray': `0 ${AIM.gap}` })
  const arc = svgElement('svg', { class: 'aim-arc', 'aria-hidden': 'true' })
  arc.append(path)
  liveLayer().append(arc)

  arc.animate([{ opacity: 0 }, { opacity: 1 }], { duration: AIM.fadeMs, easing: 'ease-out' })
  if (!prefersReducedMotion()) {
    path.animate([{ strokeDashoffset: 0 }, { strokeDashoffset: -AIM.gap }], {
      duration: AIM.driftMs,
      iterations: Infinity,
    })
  }

  let shown = true
  return function hide() {
    if (!shown) return
    shown = false
    const fade = arc.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: AIM.fadeMs / 2,
      fill: 'forwards',
    })
    const remove = () => arc.remove()
    fade.finished.then(remove, remove)
  }
}
