import { h, richText } from '../../lib/dom.js'
import { markDotWord } from '../../lib/dot-word.js'
import { hasText, t } from '../../lib/i18n.js'
import { inlineLogo, matchLogoLetters } from '../logo.js'
import { renderSnapshots } from '../snapshots.js'
import { buttonRow, lead } from './section.js'

/**
 * Page title: the headline enters word by word. The home variant fills the first screen with
 * large type alone, the logo's dot above it.
 */
export function renderHero(config) {
  const text = h(
    'div',
    { class: 'hero-text' },
    hasText(config.heading) && title(config.heading),
    lead(config.subheading),
    buttonRow(config.buttons),
    facts(config.facts),
  )

  if (config.variant !== 'home') {
    // "compact": a smaller title, so the content (e.g. the contact form) starts near the top.
    const classes = config.variant === 'compact' ? 'hero hero-compact' : 'hero'
    // With snapshots (About): the story beside the founders' photos (hero.css `.hero-story`).
    const snapshots = renderSnapshots(config.snapshots)
    return h(
      'section',
      { class: snapshots ? `${classes} hero-story` : classes },
      h('div', { class: 'container' }, text, snapshots),
    )
  }
  return h(
    'section',
    { class: 'hero hero-home' },
    h('div', { class: 'container container-wide' }, text),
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
