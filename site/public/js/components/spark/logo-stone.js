/**
 * The logo's dot as the second stone. A copy of it flies in a small arc from the logo to the
 * theme switch, strikes the switch's stone (once, or a few times for the intro) and flies home;
 * meanwhile the dot's place in the logo stays empty, so it reads as the dot itself leaving.
 *
 * The copy flies in a layer of its own over the page (`.stone-flight`, css/components/
 * spark-toggle.css), which the theme's reveal keeps live (css/base/theme-transition.css).
 * Only transforms are animated. Callers check for reduced motion first.
 */
import { h } from '../../lib/dom.js'
import { arcPoints, strikeFlight } from './flight.js'

const FLY = {
  /** Into the strike it speeds up; home it eases out and in. */
  outEasing: 'cubic-bezier(0.55, 0, 1, 0.45)',
  homeEasing: 'cubic-bezier(0.45, 0, 0.25, 1)',
  /** The flight home takes a little longer than the strike. */
  homeShare: 1.2,
  /** It rests against the stone a moment before leaving. */
  holdMs: 90,
  /** Each further touch (the intro's tak-tak): it draws back this far and taps again. */
  backOffPx: 6,
  tapMs: 200,
  /** Home, the dot settles into the logo with a small squash. */
  landMs: 280,
}

const centreOf = (box) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 })

const toFrames = (points) =>
  points.map((point) => ({ transform: `translate(${point.x}px, ${point.y}px)` }))

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Fly the logo's `dot` to strike `stone`. `onTouch(index)` is called each time they touch
 * (`touches` times). Returns where they touch (`origin`, in viewport px, and `contact`, from the
 * stone's centre), the flight's `direction` and `finished` (a promise: the dot is home), or null
 * when the dot is not shown (nothing to fly).
 */
export function strikeWithLogoDot(dot, stone, { touches = 1, onTouch = () => {} } = {}) {
  const dotBox = dot.getBoundingClientRect()
  const stoneBox = stone.getBoundingClientRect()
  if (!dotBox.width || !stoneBox.width) return null

  const stoneCentre = centreOf(stoneBox)
  const flight = strikeFlight(centreOf(dotBox), stoneCentre, {
    flyer: dotBox.width / 2,
    stone: stoneBox.width / 2,
  })
  const flyer = h('span', {
    class: 'logo-stone',
    style: `left: ${dotBox.left}px; top: ${dotBox.top}px; width: ${dotBox.width}px; height: ${dotBox.height}px`,
  })
  const layer = h('span', { class: 'stone-flight', 'aria-hidden': 'true' }, flyer)
  document.body.append(layer)
  dot.classList.add('is-away')

  const finished = fly(flyer, flight, touches, onTouch).finally(() => {
    layer.remove()
    dot.classList.remove('is-away')
    land(dot, flight.direction)
  })
  return {
    origin: { x: stoneCentre.x + flight.contact.x, y: stoneCentre.y + flight.contact.y },
    contact: flight.contact,
    direction: flight.direction,
    finished,
  }
}

/** Out in an arc, the touches, a moment's rest, and home along the same arc. */
async function fly(flyer, flight, touches, onTouch) {
  const path = arcPoints(flight.stop, flight.apex)
  const hold = { fill: 'forwards' }
  await flyer.animate(toFrames(path), {
    ...hold,
    duration: flight.durationMs,
    easing: FLY.outEasing,
  }).finished
  onTouch(0)

  const drawnBack = {
    x: flight.stop.x - flight.direction.x * FLY.backOffPx,
    y: flight.stop.y - flight.direction.y * FLY.backOffPx,
  }
  for (let touch = 1; touch < touches; touch += 1) {
    await flyer.animate(toFrames([flight.stop, drawnBack, flight.stop]), {
      ...hold,
      duration: FLY.tapMs,
      easing: 'ease-in-out',
    }).finished
    onTouch(touch)
  }

  await wait(FLY.holdMs)
  await flyer.animate(toFrames([...path].reverse()), {
    ...hold,
    duration: flight.durationMs * FLY.homeShare,
    easing: FLY.homeEasing,
  }).finished
}

/** Back in its place, the dot squashes a little along the way it came in, and settles. */
function land(dot, direction) {
  const across = Math.abs(direction.x) >= Math.abs(direction.y)
  const squash = across ? 'scale(0.82, 1.12)' : 'scale(1.12, 0.82)'
  dot.animate([{ transform: squash }, { transform: 'none' }], {
    duration: FLY.landMs,
    easing: 'cubic-bezier(0.3, 1.6, 0.5, 1)',
  })
}
