/**
 * One service explained (Services page): the title and what it solves across the top, then how
 * we work on the left and what is included on the right, with a quiet link to its prices. No
 * package cards here: prices live on the Pricing page.
 */
import { h } from '../../lib/dom.js'
import { hasText, t, ui } from '../../lib/i18n.js'
import { REVEAL } from '../../lib/reveal.js'
import { heading, lead, section } from './section.js'

export const renderServiceDetail = (config) =>
  section(
    config,
    heading(config.title),
    lead(config.problem),
    h(
      'div',
      { class: 'service-detail' },
      hasText(config.approach) &&
        h(
          'div',
          { class: 'service-detail-story' },
          h('p', { class: 'label' }, ui('servicesPage', 'approachLabel')),
          h('p', null, t(config.approach)),
        ),
      h(
        'div',
        { class: 'card service-detail-includes', ...REVEAL },
        h('p', { class: 'label' }, ui('servicesPage', 'includesLabel')),
        h(
          'ul',
          { class: 'check-list' },
          (config.deliverables ?? []).map((text) => h('li', null, t(text))),
        ),
        config.link?.href &&
          h('a', { class: 'text-link', href: config.link.href }, t(config.link.label)),
      ),
    ),
  )
