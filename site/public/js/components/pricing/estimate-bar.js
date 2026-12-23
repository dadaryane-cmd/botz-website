/**
 * Phones only (css/components/pricing.css): a slim bar that stays at the bottom of the screen
 * while the visitor looks through the packages, with the chosen package, its price and the next
 * step. It is sticky at the end of the pricing tool, so it rests under the estimate when reached.
 */
import { catalog } from '../../content/index.js'
import { h } from '../../lib/dom.js'
import { formatAmd } from '../../lib/format.js'
import { ui } from '../../lib/i18n.js'
import { sectionHref } from '../../lib/page.js'
import { barAmounts, quote } from '../../pricing/engine.js'
import { packageTitle } from '../../pricing/estimate.js'

export function estimateBar(selection) {
  const totals = quote(catalog, selection)
  if (totals.isEmpty) return null

  const title = totals.pkg ? packageTitle(totals.pkg) : ui('pricing', 'addonsTitle')
  const from = totals.isMinimum ? `${ui('pricing', 'from')} ` : ''
  // The extras count too, as in the estimate: "159 000 ֏ per month", and under it
  // "+ 39 000 ֏ one-time" for what is paid once beside a monthly package.
  const { monthly, oneTime } = barAmounts(totals)
  const price = monthly
    ? `${from}${formatAmd(monthly)} ${ui('pricing', 'perMonth')}`
    : `${from}${formatAmd(oneTime)}`
  const extra = monthly && oneTime > 0 && `+ ${formatAmd(oneTime)} ${ui('pricing', 'oneTime')}`

  return h(
    'div',
    { class: 'estimate-bar' },
    h(
      'p',
      { class: 'estimate-bar-text' },
      h('strong', null, title),
      h('span', null, price),
      extra && h('span', { class: 'estimate-bar-extra' }, extra),
    ),
    h(
      'a',
      { class: 'btn btn-primary btn-small', href: sectionHref('contact', 'contact.html') },
      ui('pricing', 'requestProposal'),
    ),
  )
}
