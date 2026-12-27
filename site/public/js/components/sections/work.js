import { h } from '../../lib/dom.js'
import { hasText, t } from '../../lib/i18n.js'
import { external } from '../../lib/links.js'
import { REVEAL } from '../../lib/reveal.js'
import { picture } from '../picture.js'
import { heading, lead, section } from './section.js'

/** The two shapes on Instagram, in px: they keep the page from moving as the pictures load. */
const SHAPES = { post: [512, 640], reel: [360, 640] }

/** Client work: what was done for each client beside a few of the posts and Reels themselves. */
export const renderWork = (config) =>
  section(config, heading(config.heading), lead(config.intro), config.items.map(project))

function project(item) {
  return h(
    'article',
    { class: 'project' },
    h(
      'div',
      { class: 'project-text' },
      h('p', { class: 'project-service' }, t(item.service)),
      h('h3', null, t(item.client)),
      h('p', null, t(item.text)),
      h(
        'ul',
        { class: 'dot-list project-points' },
        item.points.filter(hasText).map((point) => h('li', null, t(point))),
      ),
      item.link?.href &&
        h(
          'a',
          { class: 'btn btn-secondary', href: item.link.href, ...external },
          t(item.link.label),
        ),
    ),
    h('div', { class: 'project-pictures', ...REVEAL }, item.pictures.map(tile)),
  )
}

function tile({ image, shape, alt }) {
  const file = `images/work/${image}`
  const [width, height] = SHAPES[shape]
  return picture({
    avif: `${file}.avif`,
    src: `${file}.webp`,
    alt: t(alt),
    width,
    height,
    loading: 'lazy',
    decoding: 'async',
  })
}
