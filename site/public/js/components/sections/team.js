/**
 * The founders, from content/people.json: on the About page a large card each (photo or
 * initial, name, role and bio); on the home page a compact card. Each opens the person's page.
 */
import { people } from '../../content/index.js'
import { h } from '../../lib/dom.js'
import { hasText, t, ui } from '../../lib/i18n.js'
import { REVEAL } from '../../lib/reveal.js'
import { picture } from '../picture.js'
import { heading, lead, section } from './section.js'

/** The portrait files' size in px (square; team.css draws them smaller, as a circle). */
const PORTRAIT_SIZE = 200

/**
 * The founders. Variant "compact" (home page): photo, name and role only, with a link to the
 * full cards on the About page.
 */
export function renderTeam(config) {
  const compact = config.variant === 'compact'
  const card = compact ? (person) => personCard(person) : founderCard
  return section(
    config,
    heading(config.heading),
    lead(config.intro),
    h(
      'div',
      { class: 'grid grid-2 founders' },
      people.map((person) => linkedCard(person, card(person))),
    ),
    config.link?.href &&
      h('a', { class: 'text-link founders-link', href: config.link.href }, t(config.link.label)),
  )
}

/**
 * The photo (AVIF when there is one, else WebP/JPEG) or, without a photo, the first letter.
 * Loaded when scrolled to, unless `loading` says otherwise (a founder's own page).
 */
export const portrait = (person, className, { loading = 'lazy' } = {}) =>
  person.photo
    ? picture({
        class: `${className} has-photo`,
        src: person.photo,
        avif: person.photoAvif,
        alt: '',
        // The photo files are square; the size keeps the page from moving as they load.
        width: PORTRAIT_SIZE,
        height: PORTRAIT_SIZE,
        loading,
        decoding: 'async',
      })
    : h('span', { class: className, 'aria-hidden': 'true' }, t(person.name).charAt(0))

/**
 * The portrait as a sticker (sticker.css): on white paper with a peeled corner. Founders
 * alternate their tilt, so side by side they look stuck on by hand.
 */
export function sticker(person, className, options) {
  const tilt = people.indexOf(person) % 2 === 0 ? 'sticker-left' : 'sticker-right'
  return h(
    'span',
    { class: `sticker ${tilt}` },
    h('span', { class: 'sticker-paper' }, portrait(person, className, options)),
  )
}

/** The whole card opens the person's own page, when they have one. */
const linkedCard = (person, card) =>
  person.page
    ? h('a', { class: 'founder-link', href: person.page, ...REVEAL }, card)
    : h('div', REVEAL, card)

function founderCard(person) {
  return h(
    'article',
    { class: 'card founder-card' },
    sticker(person, 'avatar avatar-large'),
    h('h3', null, t(person.name)),
    h('p', { class: 'founder-role' }, t(person.role)),
    hasText(person.bio) && h('p', { class: 'muted' }, t(person.bio)),
    // Not a link of its own: the whole card is one. No name in it, as Russian would decline it.
    person.page && h('span', { class: 'text-link founder-more' }, `${ui('team', 'more')} →`),
  )
}

/** Avatar, name and role (the home page's compact cards). */
export const personCard = (person, attributes = {}) =>
  h(
    'article',
    { class: 'card person-card', ...attributes },
    portrait(person, 'avatar'),
    // Name and role, not a heading: the small card sits under different headings (or none).
    h(
      'div',
      null,
      h('p', { class: 'person-name' }, t(person.name)),
      h('p', { class: 'muted' }, t(person.role)),
    ),
  )
