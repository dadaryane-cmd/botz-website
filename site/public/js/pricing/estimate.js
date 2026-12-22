/** Human-readable estimate: package titles, a plain-text summary and a shareable link. */
import { catalog } from '../content/index.js'
import { routes } from '../content/routes.js'
import { formatAmd, formatMonths } from '../lib/format.js'
import { getLanguage, t, ui } from '../lib/i18n.js'
import { whatsappHref } from '../lib/links.js'
import { localizeHref } from '../lib/urls.js'
import { isRecurring, quote } from './engine.js'
import { getSelection, toParams } from './selection.js'
import { whatsappEstimateMessage } from './whatsapp-message.js'

/** The short prefix of a package's name: "SMM", "SEO", "SMM + SEO". */
export const categoryLabel = (category) => ui('pricing', `cat_${category}`)

/** A package group in plain words, for buttons and headings: "Social media", "Google search". */
export const categoryName = (category) => ui('pricing', `group_${category}`)

/**
 * "SMM Growth", "SEO Local": the monthly packages of different groups share names. One-time
 * packages (Launch Month, Maps Setup, websites) have names of their own.
 */
export const packageTitle = (pkg) =>
  isRecurring(pkg) ? `${categoryLabel(pkg.category)} ${t(pkg.name)}` : t(pkg.name)

const currentQuote = () => quote(catalog, getSelection())

/** Plain text for the inquiry email and WhatsApp messages; empty when nothing is selected. */
export function estimateSummary(totals = currentQuote()) {
  if (totals.isEmpty) return ''
  const lines = []
  if (totals.recurring) {
    const { months, monthly } = totals.recurring
    const term = formatMonths(months)
    lines.push(
      `${packageTitle(totals.pkg)}, ${term} — ${formatAmd(monthly)} ${ui('pricing', 'perMonth')}`,
    )
  } else if (totals.pkg) {
    const price = formatAmd(totals.packageOneTime)
    lines.push(`${packageTitle(totals.pkg)} — ${price} ${ui('pricing', 'oneTime')}`)
  }
  for (const line of totals.monthlyAddons) {
    const term = formatMonths(line.months)
    const monthly = `${formatAmd(line.monthly)} ${ui('pricing', 'perMonth')}`
    lines.push(`${t(line.addon.name)}, ${term} — ${monthly}`)
  }
  for (const line of totals.oneTimeAddons) {
    lines.push(`${t(line.addon.name)} ×${line.quantity} — ${formatAmd(line.total)}`)
  }
  const from = totals.isMinimum ? `${ui('pricing', 'from')} ` : ''
  lines.push(`${ui('pricing', 'combinedEstimate')}: ${from}${formatAmd(totals.total)}`)
  return lines.join('\n')
}

/** A WhatsApp chat that opens naming the chosen package and add-ons (empty without a choice). */
export const estimateWhatsappHref = (totals = currentQuote()) =>
  whatsappHref(whatsappEstimateMessage(estimateSummary(totals)))

/** A WhatsApp chat about one package at this contract length, whatever else is selected. */
export const packageWhatsappHref = (pkg, months) =>
  estimateWhatsappHref(quote(catalog, { packageKey: pkg.key, months, addons: {} }))

/** Absolute link that reopens the pricing tool with this selection (to send in a message). */
export function estimateLink(selection = getSelection()) {
  const url = new URL(localizeHref('pricing.html', getLanguage(), routes), document.baseURI)
  url.search = toParams(selection)
  url.hash = 'pricing'
  return url.href
}

/**
 * The same, as a link within the site (/en/pricing/?pkg=…#pricing): without the server's address,
 * so a page drawn when publishing (scripts/prerender.js) links to the site it is published on.
 */
export function estimatePath(selection) {
  const url = new URL(estimateLink(selection))
  return url.pathname + url.search + url.hash
}
