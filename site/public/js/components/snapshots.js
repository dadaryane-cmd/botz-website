/**
 * Founders' photos as instant photos (Polaroids) on a red square, beside a page's story (the
 * `snapshots` field of a page title): white frames laid down at a slant, each captioned with the
 * person's name and role, each opening the person's page (snapshots.css).
 */
import { people } from '../content/index.js'
import { h } from '../lib/dom.js'
import { t } from '../lib/i18n.js'
import { photographed } from '../lib/people.js'
import { picture } from './picture.js'

/** The photo files' size in px (square). */
const PHOTO_SIZE = 200

export function renderSnapshots(keys) {
  const shown = photographed(people, keys)
  if (shown.length === 0) return null
  return h('div', { class: 'snapshots' }, shown.map(snapshot))
}

function snapshot(person) {
  const frame = h(
    'figure',
    { class: 'snapshot' },
    picture({
      class: 'snapshot-photo',
      src: person.photo,
      avif: person.photoAvif,
      // The caption names the person.
      alt: '',
      width: PHOTO_SIZE,
      height: PHOTO_SIZE,
      decoding: 'async',
    }),
    h('figcaption', { class: 'snapshot-caption' }, `${t(person.name)} — ${t(person.role)}`),
  )
  if (!person.page) return h('div', { class: 'snapshot-item' }, frame)
  return h('a', { class: 'snapshot-item', href: person.page }, frame)
}
