/**
 * The home page's picture show (the `scenes` field of the page title): one photo per service on
 * the same red set, filling the first screen. The same café stands in the same place in every
 * photo, so a change looks as if only the life around it was swapped (scenes.css).
 *
 * It changes by itself until the visitor picks a service; it waits while they point at the line or
 * the service names, while it is off the screen or in a hidden tab, and never starts with reduced
 * motion.
 */
import { h } from '../lib/dom.js'
import { prefersReducedMotion } from '../lib/animation.js'
import { t, ui } from '../lib/i18n.js'

const CHANGE_MS = 4000
/** Below this width the photo stands under the text and has its own, squarer version. */
const PHONE = '(max-width: 999px)'

/** `{ photos, captions }`, the two parts the page title places, or null without scenes. */
export function renderScenes(scenes = []) {
  if (scenes.length === 0) return null

  const photos = scenes.map((scene, index) => photo(scene, index === 0))
  const lines = scenes.map((scene) =>
    h('a', { class: 'scene-line', href: scene.href }, t(scene.caption)),
  )
  let stop = null
  const buttons = scenes.map((scene, index) =>
    h('button', { type: 'button', onclick: () => pick(index) }, t(scene.label)),
  )

  let shown = 0
  const show = (index) => {
    shown = index
    photos.forEach((element, i) => element.classList.toggle('is-shown', i === index))
    lines.forEach((element, i) => element.classList.toggle('is-shown', i === index))
    buttons.forEach((element, i) => element.setAttribute('aria-pressed', String(i === index)))
  }
  const pick = (index) => {
    stop?.()
    show(index)
  }
  show(0)

  const photosElement = h('div', { class: 'scenes' }, photos)
  const captions = h(
    'div',
    { class: 'scene-captions' },
    h('div', { class: 'scene-lines' }, lines),
    h('div', { class: 'scene-tabs', role: 'group', 'aria-label': ui('hero', 'scenes') }, buttons),
  )
  if (scenes.length > 1 && !prefersReducedMotion()) {
    stop = playScenes(photosElement, captions, () => show((shown + 1) % scenes.length))
  }
  return { photos: photosElement, captions }
}

/** The photo in both shapes; decoration, since the caption and the button name the service. */
function photo(scene, isFirst) {
  const file = (shape, format) => `images/hero/${t(scene.image)}-${shape}.${format}`
  const source = (shape, format, media) =>
    h('source', { type: `image/${format}`, media, srcset: file(shape, format) })
  return h(
    'picture',
    { class: 'scene' },
    source('phone', 'avif', PHONE),
    source('phone', 'webp', PHONE),
    source('wide', 'avif'),
    h('img', {
      src: file('wide', 'webp'),
      alt: '',
      decoding: 'async',
      // The first photo is the first thing seen; the others can come after the page's own files.
      fetchpriority: isFirst ? 'high' : 'low',
    }),
  )
}

/** Calls `next` every few seconds while the show can be seen and is left alone. Returns a stop. */
function playScenes(photos, captions, next) {
  let isPointedAt = false
  let isOnScreen = true
  const observer =
    'IntersectionObserver' in window &&
    new IntersectionObserver((entries) => {
      isOnScreen = entries.at(-1).isIntersecting
    })

  const watchPointing = (event) => {
    isPointedAt = ['pointerenter', 'focusin'].includes(event.type)
  }
  const stop = () => {
    clearInterval(timer)
    if (observer) observer.disconnect()
  }
  const timer = setInterval(() => {
    // The page was drawn again without this show.
    if (!photos.isConnected) return stop()
    if (!isPointedAt && isOnScreen && !document.hidden) next()
    return undefined
  }, CHANGE_MS)

  if (observer) observer.observe(photos)
  for (const event of ['pointerenter', 'focusin', 'pointerleave', 'focusout']) {
    captions.addEventListener(event, watchPointing)
  }
  return stop
}
