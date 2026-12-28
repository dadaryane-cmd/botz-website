/**
 * The top of a founder's own page (section type "profile"): the photo, the name as the page
 * title, the role, the buttons and the full story (Markdown; else the short bio). The
 * person comes from content/people.json, so the About page and this page never disagree.
 */
import { people } from '../../content/index.js'
import { h } from '../../lib/dom.js'
import { hasText, t } from '../../lib/i18n.js'
import { renderMarkdown } from '../blog/markdown.js'
import { buttonRow, lead } from './section.js'
import { sticker } from './team.js'

export function renderProfile(config) {
  const person = people.find((member) => member.key === config.person)
  if (!person) return null
  return h(
    'section',
    { class: 'section profile' },
    h(
      'div',
      { class: 'container profile-layout' },
      // The first thing on the page: loaded at once, not when scrolled to.
      sticker(person, 'avatar profile-photo', { loading: 'eager' }),
      h(
        'div',
        { class: 'profile-text' },
        h('h1', { class: 'heading profile-name' }, t(person.name)),
        h('p', { class: 'profile-role' }, t(person.role)),
        // The buttons before the long story, so they are on the first screen.
        buttonRow(config.buttons),
        // The full story when there is one; else the short bio from the About page.
        hasText(person.about)
          ? h('div', { class: 'profile-about' }, renderMarkdown(t(person.about)))
          : lead(person.bio),
      ),
    ),
  )
}
