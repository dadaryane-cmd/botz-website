/**
 * The sparks one strike throws. Each flies out from the point where the two dots meet, mostly
 * sideways and down (the way the striking dot scrapes past), and drops a little as it slows.
 * Pure: pass Math.random, or a fixed sequence in tests.
 */

const RANGES = {
  /** Direction in degrees: 0 = right, 90 = down (screen y grows downwards). */
  angle: [-25, 205],
  /** Straight-line flight in px, then the extra drop of a spark slowing down. */
  distance: [18, 52],
  fall: [4, 16],
  /** Length of the glowing streak, px. */
  length: [6, 14],
  duration: [320, 560],
  delay: [0, 40],
}

const between = ([low, high], random) => low + (high - low) * random()

/** `count` sparks: where each ends (x, y from the impact point), its streak and its timing. */
export function sparkTrails(count, random = Math.random) {
  return Array.from({ length: count }, () => {
    const angle = between(RANGES.angle, random)
    const distance = between(RANGES.distance, random)
    const fall = between(RANGES.fall, random)
    const radians = (angle * Math.PI) / 180
    return {
      angle: Math.round(angle),
      x: Math.round(Math.cos(radians) * distance),
      y: Math.round(Math.sin(radians) * distance + fall),
      length: Math.round(between(RANGES.length, random)),
      duration: Math.round(between(RANGES.duration, random)),
      delay: Math.round(between(RANGES.delay, random)),
    }
  })
}
