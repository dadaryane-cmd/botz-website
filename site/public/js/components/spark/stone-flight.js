/**
 * A stone flying to strike another, moving like a drawn cartoon: a copy of the theme switch's
 * stone winds up (draws back, squashing), flies in a small arc to the logo's dot, stretching with
 * speed, squashes against it and holds still a moment (the hit), strikes it once (or a few times
 * for the intro) and flies home. Meanwhile the stone's place stays empty, so it reads as the
 * stone itself leaving.
 *
 * The copy flies in the live layer (lib/live-layer.js). Only transforms are animated. Callers
 * check for reduced motion first.
 */
import { liveLayer } from '../../lib/live-layer.js'
import { arcPoints, flightFrames, strikeFlight } from './flight.js'
import { holdLook } from './held-look.js'

const FLY = {
  /** The wind-up: how far it draws back and how long it takes. */
  windUpPx: 3,
  windUpMs: 150,
  /** Into the strike it speeds up; home it eases out and in. */
  outEasing: 'cubic-bezier(0.55, 0, 1, 0.45)',
  homeEasing: 'cubic-bezier(0.45, 0, 0.25, 1)',
  /** Longest along the way it flies, at full speed (it thins as much across). */
  outStretch: 1.35,
  homeStretch: 1.15,
  /** The flight home takes a little longer than the strike. */
  homeShare: 1.2,
  /** The hit: both stones squash this much (along the blow) and everything holds a moment. */
  squash: 0.72,
  hitStopMs: 70,
  /** Then it rests against the other stone a moment before leaving. */
  holdMs: 110,
  /** Each further touch (the intro's tak-tak): it draws back this far and taps again. */
  backOffPx: 6,
  tapMs: 200,
  /** Home, the stone settles into its place with a small squash. */
  landMs: 280,
}

const centreOf = (box) => ({ x: box.left + box.width / 2, y: box.top + box.height / 2 })

/** A pose: where the stone is, turned the way it moves, stretched along it. */
const pose = ({ x, y, angle = 0, stretch = 1 }) => ({
  transform: `translate(${x}px, ${y}px) rotate(${angle}deg) scale(${stretch}, ${1 / stretch})`,
})

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Plan `stone`'s strike on `target` (thrown up to `peakY`, viewport px, if given; flight.js):
 * where they will touch (`origin`, viewport px), which way the
 * blow goes (`direction`), `touched` (a promise: they have touched for the first time) and
 * `fly(options)`, which sends the stone and returns a promise that it is home. Null when either
 * is not shown (nothing to fly).
 *
 * fly options: `touches` (how many times it strikes), `onTouch(index, point)` (each time they
 * touch) and `launchWhen` (a promise: the stone leaves once it resolves, e.g. once the page's
 * picture is taken for the theme change, so the flight never stops on the way).
 */
export function prepareStrike(stone, target, { peakY } = {}) {
  const stoneBox = stone.getBoundingClientRect()
  const targetBox = target.getBoundingClientRect()
  if (!stoneBox.width || !targetBox.width) return null

  const targetCentre = centreOf(targetBox)
  const flight = strikeFlight(
    centreOf(stoneBox),
    targetCentre,
    { flyer: stoneBox.width / 2, stone: targetBox.width / 2 },
    { peakY },
  )
  const origin = { x: targetCentre.x + flight.contact.x, y: targetCentre.y + flight.contact.y }

  let markTouched = () => {}
  const touched = new Promise((resolve) => {
    markTouched = resolve
  })

  function fly({ touches = 1, onTouch = () => {}, launchWhen } = {}) {
    // A copy flies (it looks the same); the stone's place stays empty.
    const copy = stone.cloneNode(true)
    copy.style.left = `${stoneBox.left}px`
    copy.style.top = `${stoneBox.top}px`
    copy.style.width = `${stoneBox.width}px`
    copy.style.height = `${stoneBox.height}px`
    liveLayer().append(copy)
    stone.classList.add('is-away')
    // It keeps its look until it strikes, when it lights up (during a theme change it is shown
    // live, so it would take the new theme's colour at once).
    const releaseLook = holdLook(copy)

    const touch = (index) => {
      if (index === 0) {
        releaseLook()
        markTouched()
      }
      onTouch(index, origin)
    }
    return Promise.resolve(launchWhen)
      .then(() => flyOut(copy, target, flight, touches, touch))
      .finally(() => {
        copy.remove()
        stone.classList.remove('is-away')
        land(stone, flight.direction)
      })
  }

  return { origin, direction: flight.direction, touched, fly }
}

/** The wind-up, out in an arc, the hit, the touches, a moment's rest, and home. */
async function flyOut(flyer, target, flight, touches, touch) {
  const keep = { fill: 'forwards' }
  const angle = (Math.atan2(flight.direction.y, flight.direction.x) * 180) / Math.PI
  const drawBack = (px) => ({
    x: flight.stop.x - flight.direction.x * px,
    y: flight.stop.y - flight.direction.y * px,
  })

  // Wind-up: it draws back from where it is going and squashes, ready to throw itself.
  const windUp = {
    x: -flight.direction.x * FLY.windUpPx,
    y: -flight.direction.y * FLY.windUpPx,
    angle,
    stretch: 0.85,
  }
  await flyer.animate([pose({ x: 0, y: 0, angle }), pose(windUp)], {
    ...keep,
    duration: FLY.windUpMs,
    easing: 'cubic-bezier(0.3, 0, 0.3, 1)',
  }).finished

  const path = arcPoints(flight.stop, flight.apex)
  path[0] = { x: windUp.x, y: windUp.y }
  const out = flightFrames(path, { maxStretch: FLY.outStretch, speed: 'end' })
  await flyer.animate(out.map(pose), {
    ...keep,
    duration: flight.durationMs,
    easing: FLY.outEasing,
  }).finished

  // The hit: both squash along the blow, and everything holds still for a moment.
  hit(flyer, target, flight, angle)
  touch(0)
  await wait(FLY.hitStopMs)

  for (let index = 1; index < touches; index += 1) {
    const back = drawBack(FLY.backOffPx)
    await flyer.animate(
      [pose({ ...flight.stop, angle }), pose({ ...back, angle }), pose({ ...flight.stop, angle })],
      { ...keep, duration: FLY.tapMs, easing: 'ease-in-out' },
    ).finished
    hit(flyer, target, flight, angle)
    touch(index)
    await wait(FLY.hitStopMs)
  }

  await wait(FLY.holdMs)
  const home = flightFrames([...arcPoints(flight.stop, flight.apex)].reverse(), {
    maxStretch: FLY.homeStretch,
    speed: 'middle',
  })
  await flyer.animate(home.map(pose), {
    ...keep,
    duration: flight.durationMs * FLY.homeShare,
    easing: FLY.homeEasing,
  }).finished
}

/**
 * The moment of the blow: the flying stone flattens against the other, which flattens too and
 * gives a little the way it was hit; both spring back after the hit-stop.
 */
function hit(flyer, target, flight, angle) {
  const flat = `rotate(${angle}deg) scale(${FLY.squash}, ${1 / FLY.squash}) rotate(${-angle}deg)`
  const springBack = {
    duration: FLY.hitStopMs + 230,
    easing: 'cubic-bezier(0.3, 1.5, 0.5, 1)',
  }
  // The flyer's own squash, on top of where it stopped.
  const at = `translate(${flight.stop.x}px, ${flight.stop.y}px)`
  flyer.animate(
    [
      { transform: `${at} ${flat}` },
      { transform: `${at} ${flat}`, offset: FLY.hitStopMs / springBack.duration },
      { transform: `${at} rotate(${angle}deg)` },
    ],
    { ...springBack, fill: 'forwards' },
  )
  const pushed = `translate(${flight.direction.x * 3}px, ${flight.direction.y * 3}px)`
  target.animate(
    [
      { transform: `${pushed} ${flat}` },
      { transform: `${pushed} ${flat}`, offset: FLY.hitStopMs / springBack.duration },
      { transform: 'none' },
    ],
    springBack,
  )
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
