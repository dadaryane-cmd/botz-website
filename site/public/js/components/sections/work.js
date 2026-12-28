import { h } from '../../lib/dom.js'
import { hasText, t, ui } from '../../lib/i18n.js'
import { external } from '../../lib/links.js'
import { heading, lead, section } from './section.js'

/** Client work: who the client is, the goal they came with and the result. */
export const renderWork = (config) =>
  section(config, heading(config.heading), lead(config.intro), config.items.map(project))

function project(item) {
  return h(
    'article',
    { class: 'project' },
    h(
      'div',
      { class: 'project-client' },
      h('h3', null, t(item.client)),
      h('p', { class: 'project-service' }, t(item.service)),
      item.link?.href &&
        h(
          'a',
          { class: 'btn btn-secondary', href: item.link.href, ...external },
          t(item.link.label),
        ),
    ),
    h(
      'div',
      { class: 'project-story' },
      part(ui('work', 'goal'), item.goal, 'project-goal'),
      part(ui('work', 'result'), item.result, 'project-result'),
    ),
  )
}

/** "The goal" or "The result" and its text; nothing while the text is empty. */
const part = (label, text, className) =>
  hasText(text) ? h('div', { class: className }, h('h4', null, label), h('p', null, t(text))) : null
