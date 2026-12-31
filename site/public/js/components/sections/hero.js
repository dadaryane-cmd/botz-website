import { h, richText } from '../../lib/dom.js'
import { markDotWord } from '../../lib/dot-word.js'
import { hasText, t } from '../../lib/i18n.js'
import { fitLines } from '../fit-lines.js'
import { inlineLogo, matchLogoLetters } from '../logo.js'
import { renderScenes } from '../scenes.js'
import { renderSnapshots } from '../snapshots.js'
import { buttonRow, lead } from './section.js'

/**
 * Page title: the headline enters word by word. The home variant fills the first screen: with a
 * photo for each service beside it (`scenes`), or with large type alone.
 */
export function renderHero(config) {
  const heading = hasText(config.heading) && title(config.heading)
  // The home title is a block of lines of the same width, each in its own size.
  if (heading && config.variant === 'home') fitLines(heading)
  const text = h(
    'div',
    { class: 'hero-text' },
    heading,
    lead(config.subheading),
    buttonRow(config.buttons),
    facts(config.facts),
  )

  if (config.variant !== 'home') {
    const snapshots = renderSnapshots(config.snapshots)
    const classes = [
      'hero',
      // A smaller title, so the content (e.g. the contact form) starts near the top.
      config.variant === 'compact' && 'hero-compact',
      // The story beside the founders' photos (About, hero.css).
      snapshots && 'hero-story',
      config.background && `bg-${config.background}`,
    ]
    return h(
      'section',
      { class: classes.filter(Boolean).join(' ') },
      h('div', { class: 'container' }, text, snapshots),
    )
  }
  const show = renderScenes(config.scenes)
  const classes = [
    'hero hero-home',
    show && 'hero-scenes',
    config.background && `bg-${config.background}`,
  ]
  return h(
    'section',
    { class: classes.filter(Boolean).join(' ') },
    h('div', { class: 'container' }, text, show),
  )
}

/** Short facts under the buttons (how to start, how fast we reply), each after a brand dot. */
function facts(items = []) {
  const shown = items.filter(hasText)
  if (shown.length === 0) return null
  return h(
    'ul',
    { class: 'hero-facts dot-list' },
    shown.map((item) => h('li', {}, t(item))),
  )
}

/**
 * The page title, word by word; `{logo}` shows the logo, and the words after it match it. On the
 * home page the brand dot follows the word marked `{dot}`, or the first word (dot.css).
 */
function title(heading) {
  const element = h(
    'h1',
    { class: 'heading' },
    richText(heading, { words: true, tokens: { logo: inlineLogo } }),
  )
  matchLogoLetters(element)
  return markDotWord(element)
}
