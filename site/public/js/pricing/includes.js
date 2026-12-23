/** How a package card splits its "What's included" list between shown and folded away. */

/** How many items a card shows before "Show all" on a larger screen. */
export const INCLUDES_SHOWN = 4

/**
 * The number of items shown at once. On a phone (`compact`) none: the whole list opens under one
 * button, so a card is its name, price and buttons and the four cards stay short. A wide card on a
 * larger screen has the room for all of them.
 */
export function includesShown({ total, wide = false, compact = false }) {
  if (compact) return 0
  if (wide) return total
  return Math.min(total, INCLUDES_SHOWN)
}
