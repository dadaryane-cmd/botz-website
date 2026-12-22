/**
 * A stone flying to strike another: a copy of the theme switch's stone flies in a small arc to
 * the logo's dot, strikes it (once, or a few times for the intro) and flies home; meanwhile the
 * stone's place stays empty, so it reads as the stone itself leaving.
 *
 * The copy flies in the page-wide stone layer (stone-layer.js). Only transforms are animated.
 * Callers check for reduced motion first.
 */
import { arcPoints, strikeFlight } from './flight.js'
import { stoneLayer } from './stone-layer.js'

const FLY = {
  /** Into the strike it speeds up; home it eases out and in. */
  outEasing: 'cubic-bezier(0.55, 0, 1, 0.45)',
  homeEasing: 'cubic-bezier(0.45, 0, 0.25, 1)',
  /** The flight home takes a little longer than the strike. */
  homeShare: 1.2,
  /** It rests against the other stone a moment before leaving. */
  holdMs: 90,
  /** Each further touch (the intro's tak-tak): it draws back this far and taps again. */
  backOffPx: 6,
  tapMs: 200,
  /** Home, the stone settles into its place with a small squash. */
  landMs: 280,
}

const centreOf = (box) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 })

const toFrames = (points) =>
  points.map((point) => ({ transform: `translate(${point.x}px, ${point.y}px)` }))

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Fly `stone` to strike `target`. `onTouch(index, point)` is called each time they touch
 * (`touches` times), with the point where they touch (viewport px). Returns that point
 * (`origin`), the flight's `direction` and `finished` (a promise: the stone is home), or null
 * when either is not shown (nothing to fly).
 */
export function flyToStrike(stone, target, { touches = 1, onTouch = () => {} } = {}) {
  const stoneBox = stone.getBoundingClientRect()
  const targetBox = target.getBoundingClientRect()
  if (!stoneBox.width || !targetBox.width) return null

  const targetCentre = centreOf(targetBox)
  const flight = strikeFlight(centreOf(stoneBox), targetCentre, {
    flyer: stoneBox.width / 2,
    stone: targetBox.width / 2,
  })
  const origin = { x: targetCentre.x + flight.contact.x, y: targetCentre.y + flight.contact.y }

  // A copy flies (it looks the same and changes colour with the theme); the stone's place stays empty.
  const copy = stone.cloneNode(true)
  copy.style.cssText = `left: ${stoneBox.left}px; top: ${stoneBox.top}px; width: ${stoneBox.width}px; height: ${stoneBox.height}px`
  stoneLayer().append(copy)
  stone.classList.add('is-away')

  const finished = fly(copy, flight, touches, (index) => onTouch(index, origin)).finally(() => {
    copy.remove()
    stone.classList.remove('is-away')
    land(stone, flight.direction)
  })
  return { origin, direction: flight.direction, finished }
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

/** Back in its place, the stone squashes a little along the way it came in, and settles. */
function land(stone, direction) {
  const across = Math.abs(direction.x) >= Math.abs(direction.y)
  const squash = across ? 'scale(0.82, 1.12)' : 'scale(1.12, 0.82)'
  stone.animate([{ transform: squash }, { transform: 'none' }], {
    duration: FLY.landMs,
    easing: 'cubic-bezier(0.3, 1.6, 0.5, 1)',
  })
}
