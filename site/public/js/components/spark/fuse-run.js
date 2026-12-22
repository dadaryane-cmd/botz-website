/**
 * How the fire runs along the header's line (spark/fuse.js): from the point where it is lit, one
 * half to the left edge and one to the right, each taking a time that grows with its length.
 * Pure: tested in tests/fuse.test.js.
 */

const RUN = {
  /** How fast the fire runs along the line (px per ms), and the shortest run. */
  pxPerMs: 2.4,
  minMs: 160,
}

/** How long the fire takes to run `distance` px along the line. */
export const fuseRunMs = (distance) => Math.max(RUN.minMs, Math.round(distance / RUN.pxPerMs))

/**
 * The two halves of a line `width` px long lit at `x`: where each starts, how long it is, which
 * end it grows from (a CSS transform-origin) and how long it takes.
 */
export function fuseHalves(x, width) {
  const at = Math.min(Math.max(x, 0), width)
  return [
    { from: 0, length: at, origin: '100% 50%', ms: fuseRunMs(at) },
    { from: at, length: width - at, origin: '0 50%', ms: fuseRunMs(width - at) },
  ]
}
