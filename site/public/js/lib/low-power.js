/**
 * Whether this device is likely too weak for heavy effects, such as the theme's circle spreading
 * over the whole page (lib/theme.js), from what the browser tells about it (pass `navigator`):
 * - Data Saver on: the visitor asked for a lighter page.
 * - Under 4 GB of memory (Chrome rounds it down to 0.5, 1, 2, 4 or 8): a budget phone.
 * - Fewer than 4 processor cores.
 * A browser that tells nothing (Safari tells only the cores) counts as capable.
 */
export function isLowPowerDevice({ deviceMemory, hardwareConcurrency, connection } = {}) {
  if (connection?.saveData) return true
  if (deviceMemory !== undefined && deviceMemory < 4) return true
  return hardwareConcurrency !== undefined && hardwareConcurrency < 4
}
