import { catalog } from '../../content/index.js'
import { h } from '../../lib/dom.js'
import { formatAmd } from '../../lib/format.js'
import { t, ui } from '../../lib/i18n.js'
import { REVEAL } from '../../lib/reveal.js'
import { startingPrice } from '../../pricing/engine.js'
import { heading, lead, section } from './section.js'

/**
 * The services as rows on one shared grid (css/components/services.css), like a printed menu:
 * the name, what it includes, and the starting price from the price list. The whole row links
 * to the service's page or section.
 */
export function renderServices(config) {
  // Without a heading above them, the services are the page's next headings after its title.
  const nameLevel = config.heading ? 'h3' : 'h2'
  return section(
    config,
    heading(config.heading),
    lead(config.intro),
    h(
      'ul',
      { class: 'service-list' },
      config.items.map((item) => serviceRow(item, nameLevel)),
    ),
  )
}

function serviceRow(item, nameLevel) {
  const content = [
    h('div', { class: 'service-name' }, h(nameLevel, null, t(item.title))),
    // A middle dot keeps each item's capital letter readable ("Posts and stories · Meta ads").
    h('p', { class: 'service-includes' }, item.highlights.map((text) => t(text)).join(' · ')),
    servicePrice(item),
  ]
  const row = item.link?.href
    ? h('a', { class: 'service-row', href: item.link.href }, content)
    : h('div', { class: 'service-row' }, content)
  return h('li', REVEAL, row)
}

/**
 * "from 79,000 ֏ / per month"; nothing for a service that is not on the price list. The content
 * can set its own "from" amount (`priceFrom`), shown with the price list's term.
 */
function servicePrice(item) {
  const listed = startingPrice(catalog, item.service)
  if (!listed) return null
  const price = item.priceFrom ? { ...listed, amount: item.priceFrom } : listed
  const term = price.kind === 'monthly' ? ui('pricing', 'perMonth') : ui('pricing', 'oneTime')
  return h(
    'p',
    { class: 'service-price' },
    h('span', { class: 'service-price-from' }, `${ui('pricing', 'from')} `),
    h('span', { class: 'service-price-amount' }, formatAmd(price.amount)),
    // The space keeps "֏ per month" apart when read aloud; on screen the term has its own line.
    h('span', { class: 'service-price-term' }, ` ${term}`),
  )
}
