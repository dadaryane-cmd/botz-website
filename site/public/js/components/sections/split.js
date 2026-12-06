import { h } from '../../lib/dom.js'
import { t } from '../../lib/i18n.js'
import { REVEAL } from '../../lib/reveal.js'
import { heading, lead, section } from './section.js'

/** A statement with its explanation, and the key points side by side below as cards. */
export const renderSplit = (config) =>
  section(
    config,
    h('div', { class: 'split-intro' }, heading(config.statement), lead(config.body)),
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
