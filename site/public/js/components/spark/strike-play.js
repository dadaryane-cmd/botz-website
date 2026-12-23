/**
 * What the spark switch does as a visitor keeps striking it on one page: it says something at the
 * 3rd and 6th strike, and from the 10th strike on it shows a marketing tip, a new one every strike.
 */

/** Strike number → key of the line in ui.json (`lamp` group). */
const SAYINGS = { 3: 'oneMore', 6: 'likePlaying' }

export const FIRST_TIP_STRIKE = 10

/** 'tip', the key of a saying, or null for an ordinary strike. */
export function strikeReaction(strikes) {
  if (strikes >= FIRST_TIP_STRIKE) return 'tip'
  return SAYINGS[strikes] ?? null
}

/** The tip after `previous` (remembered from an earlier visit), starting over after the last. */
export function nextTipIndex(previous, count) {
  if (!Number.isInteger(previous) || previous < 0) return 0
  return (previous + 1) % count
}
