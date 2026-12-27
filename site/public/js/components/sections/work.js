import { h } from '../../lib/dom.js'
import { hasText, t, ui } from '../../lib/i18n.js'
import { external } from '../../lib/links.js'
import { REVEAL } from '../../lib/reveal.js'
import { picture } from '../picture.js'
import { heading, lead, section } from './section.js'

/** Client work: the goal and the result for each client, beside stills from the Reels we made. */
export const renderWork = (config) =>
  section(config, heading(config.heading), lead(config.intro), config.items.map(project))

function project(item) {
  return h(
    'article',
    { class: 'project' },
    h(
      'div',
      { class: 'project-text' },
      h('h3', null, t(item.client)),
      h('p', { class: 'project-service' }, t(item.service)),
      part(ui('work', 'goal'), item.goal, 'project-goal'),
      part(ui('work', 'result'), item.result, 'project-result'),
      item.link?.href &&
        h(
          'a',
          { class: 'btn btn-secondary', href: item.link.href, ...external },
          t(item.link.label),
        ),
    ),
    h('div', { class: 'project-stills', ...REVEAL }, item.stills.map(still)),
  )
}

/** "The goal" or "The result" and its text; nothing while the text is empty. */
const part = (label, text, className) =>
  hasText(text) ? h('div', { class: className }, h('h4', null, label), h('p', null, t(text))) : null

/** One moment of a Reel and its caption ("Before", "Cleaning", "After"). */
function still({ image, caption, alt }) {
  const file = `images/work/${image}`
  return h(
    'figure',
    { class: 'project-still' },
    picture({
      avif: `${file}.avif`,
      src: `${file}.webp`,
      alt: t(alt),
      // The files' size in px keeps the page from moving as they load.
      width: 600,
      height: 833,
      loading: 'lazy',
      decoding: 'async',
    }),
    h('figcaption', null, t(caption)),
  )
}
