/**
 * Sizes for a title set as a block (the home title): every line as wide as the others, each in
 * its own size, so a short word comes out large and a long one small.
 *
 * Each line comes as its width at a font size of 1 (in em) and `hang`, how far a mark after it
 * (the brand dot) reaches past that width, also in em. The dot hangs past the block's right
 * edge, so the letters of every line end together, and the block leaves room for it.
 *
 * The sizes come back as CSS values that hold at any column width: the block fills its column
 * (`cqi`, the share of the column's width), but its largest line is never larger than `maxRem`.
 */

/** Rounded down, so rounding never pushes a line past the column. */
const floorTo = (value, places) => Math.floor(value * 10 ** places) / 10 ** places

export function fitLineSizes(lines, maxRem) {
  if (lines.length === 0) return []
  // The block's width as a share of the column: what is left once the widest hang has room.
  const share = Math.min(...lines.map((line) => line.width / (line.width + line.hang)))
  // The narrowest line gets the largest size, so it sets the block's widest width.
  const narrowest = Math.min(...lines.map((line) => line.width))
  return lines.map((line) => {
    const cqi = floorTo((100 * share) / line.width, 2)
    const rem = floorTo((maxRem * narrowest) / line.width, 3)
    return { cqi, rem, fontSize: `min(${cqi}cqi, ${rem}rem)` }
  })
}
