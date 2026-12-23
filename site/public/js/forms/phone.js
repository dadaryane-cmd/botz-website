/**
 * A phone or WhatsApp number as people type it: digits with spaces, brackets or dashes, and an
 * optional + in front ("+374 91 003099", "(091) 00-30-99").
 */
const PHONE = /^\+?[0-9 ()-]{6,20}$/

/**
 * Digits a number has, whatever its spacing: at least a short local number, at most the longest
 * international one (15), so "------" or "(( ))" is never taken for a number.
 */
const MIN_DIGITS = 6
const MAX_DIGITS = 15

export function isPhone(value) {
  if (!PHONE.test(value)) return false
  const digits = value.replace(/\D/g, '').length
  return digits >= MIN_DIGITS && digits <= MAX_DIGITS
}
