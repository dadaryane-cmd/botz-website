import { CONTRACT_LENGTHS } from '../config.js'
import { getLanguage, ui } from './i18n.js'

/** Between an amount and its currency sign, so "79 000 ֏" never wraps onto two lines. */
const NO_BREAK_SPACE = ' '

/**
 * Thousands apart by a narrow no-break space in every language, never a comma (the owner's
 * choice): the Russian number format groups digits that way.
 */
const AMOUNT_FORMAT = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 })

/** `79 000 ֏`. */
export const formatAmd = (amount) => `${AMOUNT_FORMAT.format(Math.round(amount))}${NO_BREAK_SPACE}֏`

/** "3 months"; the longest contract length is "6+ months", as a longer one costs the same. */
export function formatMonths(months) {
  if (months === 1) return ui('pricing', 'month1')
  if (months === CONTRACT_LENGTHS.at(-1)) return ui('pricing', 'monthsOrMore', { n: months })
  return ui('pricing', 'monthsN', { n: months })
}

const DATE_LOCALES = { en: 'en-GB', ru: 'ru-RU' }

/**
 * Armenian month names (genitive, as in dates). Written out because browsers such as Chrome have
 * no Armenian date format built in and fall back to English.
 */
const ARMENIAN_MONTHS = [
  'հունվարի',
  'փետրվարի',
  'մարտի',
  'ապրիլի',
  'մայիսի',
  'հունիսի',
  'հուլիսի',
  'օգոստոսի',
  'սեպտեմբերի',
  'հոկտեմբերի',
  'նոյեմբերի',
  'դեկտեմբերի',
]

/** "2 November 2026" for "2026-11-02", in the page's language (read as a calendar day, no time zone). */
export function formatDate(isoDate, language = getLanguage()) {
  const date = new Date(`${isoDate}T00:00:00Z`)
  if (Number.isNaN(date.getTime())) return isoDate
  if (language === 'hy') {
    const month = ARMENIAN_MONTHS[date.getUTCMonth()]
    return `${date.getUTCDate()} ${month}, ${date.getUTCFullYear()} թ.`
  }
  return new Intl.DateTimeFormat(DATE_LOCALES[language] ?? 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}
