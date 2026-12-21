/**
 * The maths of the home hero's dot grid (dot-twist.js), free of the DOM so it can be tested.
 *
 * The grid is the logo's dot repeated: order, a plan. A twist turns the dots around a centre,
 * most at the centre and fading to nothing at its radius, so the grid never tears and every dot
 * returns to its place when the twist unwinds: strategy, with a creative twist.
 */

/** A twist of this angle (radians) or more shows its dots at full strength. */
const FULL_TURN = 2

/** Grid points filling `width` × `height`, `spacing` apart, centred so the margins match. */
export function gridPoints(width, height, spacing) {
  const columns = Math.floor(width / spacing) + 1
  const rows = Math.floor(height / spacing) + 1
  const left = (width - (columns - 1) * spacing) / 2
  const top = (height - (rows - 1) * spacing) / 2
  const points = []
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      points.push({ x: left + column * spacing, y: top + row * spacing })
    }
  }
  return points
}

/** 0 → 1 → 0 as `progress` goes 0 → 1: a twist winds up, turns, and unwinds, easing both ways. */
export function envelope(progress) {
  if (progress <= 0 || progress >= 1) return 0
  return Math.sin(Math.PI * progress) ** 2
}

/**
 * Where a dot lands under the twists (`{ x, y, radius, angle }`), and how strongly it was turned:
 * `influence` is 0 for an untouched dot and 1 at the centre of a full twist.
 */
export function twistPoint(point, twists) {
  let { x, y } = point
  let influence = 0
  for (const twist of twists) {
    const offsetX = x - twist.x
    const offsetY = y - twist.y
    const distance = Math.hypot(offsetX, offsetY)
    if (twist.angle === 0 || distance >= twist.radius) continue
    const falloff = (1 - distance / twist.radius) ** 2
    const turn = twist.angle * falloff
    x = twist.x + offsetX * Math.cos(turn) - offsetY * Math.sin(turn)
    y = twist.y + offsetX * Math.sin(turn) + offsetY * Math.cos(turn)
    const strength = Math.min(1, Math.abs(twist.angle) / FULL_TURN)
    influence = Math.max(influence, falloff * strength)
  }
  return { x, y, influence }
}

/**
 * The parts of the hero where twists may start on their own: right of the copy when there is
 * room, and below it. Rectangles `{ left, top, right, bottom }` relative to the hero; `text` is
 * the box around the copy's text. Too-small parts are left out; with none left, the whole hero.
 */
export function freeAreas(width, height, text, margin) {
  const areas = [
    { left: text.right + margin, top: margin, right: width - margin, bottom: height - margin },
    { left: margin, top: text.bottom + margin, right: width - margin, bottom: height - margin },
  ].filter((area) => area.right - area.left >= margin * 2 && area.bottom - area.top >= margin)
  return areas.length > 0 ? areas : [{ left: 0, top: 0, right: width, bottom: height }]
}

/** A spot in one of the areas, larger areas picked more often. `random` returns 0 ≤ n < 1. */
export function pickSpot(areas, random) {
  const sizes = areas.map((area) => (area.right - area.left) * (area.bottom - area.top))
  let pick = random() * sizes.reduce((sum, size) => sum + size, 0)
  let area = areas[areas.length - 1]
  for (let i = 0; i < areas.length; i++) {
    if (pick < sizes[i]) {
      area = areas[i]
      break
    }
    pick -= sizes[i]
  }
  return {
    x: area.left + random() * (area.right - area.left),
    y: area.top + random() * (area.bottom - area.top),
  }
}
