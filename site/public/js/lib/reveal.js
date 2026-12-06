/**
 * Scroll reveals: cards and rows marked with `REVEAL` fade up slightly as they approach the
 * viewport, all together (css/base/reveal.css). Headings and text are never hidden: they are
 * there to be read at once. Content is only hidden once this has run, so it stays visible if
 * JavaScript fails; anything already on screen is shown at once and never blinks.
 */
import { prefersReducedMotion } from './animation.js'

/** Attributes for a revealed card or row. */
export const REVEAL = Object.freeze({ 'data-reveal': true })

/**
 * Landmarks watched besides the cards. The observer only reports what crosses the screen's edge:
 * a card that a jump (a reload, a link to #contact, a fast scroll) carried from below the screen
 * to above it is never reported, and would wait, hidden, until scrolled back to. Once any card or
 * landmark is reached, everything above it on the page has been too, and is shown with it.
 */
const LANDMARKS = 'section, footer'

let observer = null

export function startReveals() {
  observer?.disconnect()
  const root = document.documentElement
  let pending = [...document.querySelectorAll('[data-reveal]:not(.is-in)')]
  if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
    pending.forEach(show)
    return
  }

  // Positions come from the observer, measured with the browser's own layout: reading them here
  // would force an extra layout of the whole page before the first paint. Until its first report
  // nothing is hidden (no `reveal-ready`), so what is on screen never fades in or blinks.
  root.classList.remove('reveal-ready')
  observer = new IntersectionObserver(
    (entries) => {
      const reached = entries.filter(isReached).map((entry) => entry.target)
      const [due, waiting] = partition(pending, (element) => isAtOrAbove(element, reached))
      due.forEach(show)
      pending = waiting
      if (pending.length === 0) observer.disconnect()
      root.classList.add('reveal-ready')
    },
    // Start a quarter of a screen before the element scrolls into view, from above or below.
    { rootMargin: '25% 0px' },
  )
  pending.forEach((element) => observer.observe(element))
  document.querySelectorAll(LANDMARKS).forEach((landmark) => observer.observe(landmark))
}

const show = (element) => element.classList.add('is-in')

/** In view, nearly (rootMargin), or already scrolled past (e.g. opened at #contact). */
const isReached = (entry) => entry.isIntersecting || entry.boundingClientRect.top < 0

/** The element is one of the reached ones, or comes before one of them on the page. */
const isAtOrAbove = (element, reached) =>
  reached.some(
    (target) =>
      target === element ||
      Boolean(target.compareDocumentPosition(element) & Node.DOCUMENT_POSITION_PRECEDING),
  )

function partition(items, test) {
  const passed = []
  const failed = []
  for (const item of items) {
    if (test(item)) passed.push(item)
    else failed.push(item)
  }
  return [passed, failed]
}
