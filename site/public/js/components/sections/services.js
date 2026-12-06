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
export const renderServices = (config) =>
  section(
    config,
    heading(config.heading),
    lead(config.intro),
    h('ul', { class: 'service-list' }, config.items.map(serviceRow)),
  )

function serviceRow(item) {
  const content = [
    h('div', { class: 'service-name' }, h('h3', null, t(item.title))),
    // A middle dot keeps each item's capital letter readable ("Posts and stories · Meta ads").
    h('p', { class: 'service-includes' }, item.highlights.map((text) => t(text)).join(' · ')),
    servicePrice(item.service),
  ]
  const row = item.link?.href
    ? h('a', { class: 'service-row', href: item.link.href }, content)
    : h('div', { class: 'service-row' }, content)
  return h('li', REVEAL, row)
}

/** "from 79,000 ֏ / per month"; nothing for a service that is not on the price list. */
function servicePrice(category) {
  const price = startingPrice(catalog, category)
  if (!price) return null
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
