/**
 * The logo's dot flying to strike the theme switch: where it stops (just touching the stone),
 * the top of the small arc it flies in, the point where the two touch, and how long the flight
 * takes (longer across a wide header, within limits). Pure: positions in, numbers out.
 */

const FLIGHT = {
  /** The arc rises by this share of the distance, at most `maxLift` px. */
  liftShare: 0.12,
  maxLift: 16,
  /** Duration: a base plus a little per px, kept between the limits. */
  baseMs: 160,
  msPerPx: 0.3,
  minMs: 240,
  maxMs: 450,
}

const ORIGIN = { x: 0, y: 0 }
const STILL = { stop: ORIGIN, apex: ORIGIN, contact: ORIGIN, direction: ORIGIN, durationMs: 0 }

/**
 * `from` and `to` are the centres of the flying dot and of the stone (viewport px); `radii` their
 * radii ({ flyer, stone }). Returns the moves as offsets from `from` (`stop`, `apex`), the contact
 * point as an offset from the stone's centre, the `direction` of flight (a unit vector: the stone
 * is knocked that way) and the duration in ms.
 */
export function strikeFlight(from, to, radii) {
  const dx = to.x - from.x
  const dy = to.y - from.y
  const distance = Math.hypot(dx, dy)
  if (distance === 0) return STILL

  const unit = { x: dx / distance, y: dy / distance }
  const travel = Math.max(0, distance - radii.flyer - radii.stone)
  const stop = { x: unit.x * travel, y: unit.y * travel }
  const lift = Math.min(FLIGHT.maxLift, travel * FLIGHT.liftShare)
  const apex = { x: stop.x / 2, y: stop.y / 2 - lift }
  const contact = { x: -unit.x * radii.stone, y: -unit.y * radii.stone }
  const durationMs = Math.round(
    Math.min(FLIGHT.maxMs, Math.max(FLIGHT.minMs, FLIGHT.baseMs + travel * FLIGHT.msPerPx)),
  )
  return { stop, apex, contact, direction: unit, durationMs }
}

/**
 * Points along the arc from where the dot starts (0, 0) through `apex` to `stop`, `count` + 1 of
 * them, evenly spaced in time: a quadratic curve whose middle passes through the apex. As
 * keyframes they make the dot fly in a curve rather than a straight line.
 */
export function arcPoints(stop, apex, count = 10) {
  // The curve's control point, so that the curve's middle (t = 0.5) lands on the apex.
  const control = { x: 2 * apex.x - stop.x / 2, y: 2 * apex.y - stop.y / 2 }
  return Array.from({ length: count + 1 }, (_slot, step) => {
    const t = step / count
    const pull = 2 * (1 - t) * t
    return { x: pull * control.x + t * t * stop.x, y: pull * control.y + t * t * stop.y }
  })
}

/**
 * How the stone looks at each point of its flight, like a drawn cartoon: it points the way it is
 * heading (`angle`, degrees, 0 = right) and stretches along it with speed (`stretch`, 1 = round;
 * it thins across as much, so it keeps its size). `speed` says where it is fastest: 'end' for a
 * throw that speeds up into the strike, 'middle' for a flight that eases out and in.
 */
export function flightFrames(points, { maxStretch = 1.3, speed = 'end' } = {}) {
  const last = points.length - 1
  return points.map((point, i) => {
    const before = points[Math.max(0, i - 1)]
    const after = points[Math.min(last, i + 1)]
    const angle = (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI
    const t = last === 0 ? 0 : i / last
    const pace = speed === 'end' ? t * t : Math.sin(Math.PI * t)
    return { ...point, angle, stretch: 1 + (maxStretch - 1) * pace }
  })
}
