import { people } from '../../content/index.js'
import { fromMarkup, h } from '../../lib/dom.js'
import { hasText, t, ui } from '../../lib/i18n.js'
import { REVEAL } from '../../lib/reveal.js'
import { heading, lead, section } from './section.js'
import { portrait } from './team.js'

/** A tick (static, trusted markup), drawn with the text colour. */
const CHECK_ICON = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none"
  stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"
  aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>`

/**
 * A statement with its explanation and its key points. By default the points are cards side by
 * side below; variant "promises" sets them as a signed sheet beside the statement ("everything
 * we promise is written down").
 */
export const renderSplit = (config) =>
  config.variant === 'promises' ? promiseSheet(config) : pointCards(config)

const intro = (config) =>
  h('div', { class: 'split-intro' }, heading(config.statement), lead(config.body))

function pointCards(config) {
  return section(
    config,
    intro(config),
    config.points?.length > 0 &&
      h(
        'ul',
        { class: 'points' },
        config.points.map((point) =>
          h(
            'li',
            { ...REVEAL, class: 'point' },
            h('h3', { class: 'point-title' }, t(point.title)),
            h('p', { class: 'point-text' }, t(point.text)),
          ),
        ),
      ),
  )
}

function promiseSheet(config) {
  return section(
    config,
    h(
      'div',
      { class: 'promises' },
      intro(config),
      h(
        'div',
        { class: 'promise-sheet', ...REVEAL },
        hasText(config.sheetTitle) &&
          h('p', { class: 'promise-sheet-title' }, t(config.sheetTitle)),
        h('ul', { class: 'promise-list' }, (config.points ?? []).map(promise)),
        signature(),
      ),
    ),
  )
}

const promise = (point) =>
  h(
    'li',
    { class: 'promise' },
    h('span', { class: 'promise-check' }, fromMarkup(CHECK_ICON)),
    h(
      'div',
      null,
      h('h3', { class: 'promise-title' }, t(point.title)),
      h('p', { class: 'promise-text' }, t(point.text)),
    ),
  )

/** The founders under the promises, as if they had signed them. */
const signature = () =>
  h(
    'div',
    { class: 'promise-signature' },
    h(
      'span',
      { class: 'promise-avatars' },
      people.map((person) => portrait(person, 'avatar avatar-small')),
    ),
    h(
      'p',
      null,
      h('strong', null, people.map((person) => t(person.name)).join(' · ')),
      h('span', { class: 'promise-signed' }, ui('team', 'signed')),
    ),
  )
