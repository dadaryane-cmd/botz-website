/**
 * The sparks one strike throws, flying like real ones: thrown out from the point where the two
 * stones touch, slowed by the air and pulled down by gravity, so each falls in a curve. One that
 * reaches the `floor` (px below the strike: the header's bottom edge) bounces off it, weaker.
 * Pure: pass Math.random, or a fixed sequence in tests.
 */

const RANGES = {
  /** Direction thrown, degrees: 0 = right, -90 = up (screen y grows downwards). */
  angle: [-160, 20],
  /** How far it would fly in its lifetime without air or gravity, px. */
  speed: [40, 95],
  /** How far gravity pulls it down over its lifetime, px. */
  gravity: [70, 130],
  /** Length of the glowing streak at full speed, px. */
  length: [8, 16],
  duration: [450, 800],
  delay: [0, 60],
}

const PHYSICS = {
  /** Steps of the flight worked out, and how many become keyframes. */
  steps: 48,
  frames: 12,
  /** Share of its speed the air takes per lifetime. */
  drag: 0.9,
  /** A bounce keeps this much of the fall's speed, and of the speed along the floor. */
  bounceKeep: 0.35,
  slideKeep: 0.65,
}

const between = ([low, high], random) => low + (high - low) * random()

/** The path of one spark: `frames` + 1 points, evenly spaced in time, each with its heading. */
function flightPath({ angle, speed, gravity }, floor) {
  const dt = 1 / PHYSICS.steps
  const radians = (angle * Math.PI) / 180
  const velocity = { x: Math.cos(radians) * speed, y: Math.sin(radians) * speed }
  const position = { x: 0, y: 0 }
  const every = PHYSICS.steps / PHYSICS.frames
  const points = []
  let bounced = false

  const record = () => {
    const heading = (Math.atan2(velocity.y, velocity.x) * 180) / Math.PI
    const pace = Math.hypot(velocity.x, velocity.y) / speed
    points.push({
      x: Math.round(position.x * 10) / 10,
      y: Math.round(position.y * 10) / 10,
      angle: Math.round(heading),
      pace: Math.round(pace * 100) / 100,
    })
  }

  record()
  for (let step = 1; step <= PHYSICS.steps; step += 1) {
    velocity.y += gravity * 2 * dt
    velocity.x -= velocity.x * PHYSICS.drag * dt
    velocity.y -= velocity.y * PHYSICS.drag * dt
    position.x += velocity.x * dt
    position.y += velocity.y * dt
    if (floor != null && position.y > floor && velocity.y > 0) {
      position.y = floor
      velocity.y *= -PHYSICS.bounceKeep
      velocity.x *= PHYSICS.slideKeep
      bounced = true
    }
    if (step % every === 0) record()
  }
  return { points, bounced }
}

/**
 * `count` sparks: each one's path (points from the strike, with the heading and the share of its
 * starting speed), whether it bounced, its streak length and its timing.
 */
export function sparkTrails(count, random = Math.random, { floor = null } = {}) {
  return Array.from({ length: count }, () => {
    const throwing = {
      angle: between(RANGES.angle, random),
      speed: between(RANGES.speed, random),
      gravity: between(RANGES.gravity, random),
    }
    return {
      ...flightPath(throwing, floor),
      length: Math.round(between(RANGES.length, random)),
      duration: Math.round(between(RANGES.duration, random)),
      delay: Math.round(between(RANGES.delay, random)),
    }
  })
}
