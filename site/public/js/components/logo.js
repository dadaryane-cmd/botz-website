/**
 * The Botz logo for both themes: red letters by day, white at night (images/botz-logo-*.svg,
 * vector, so one file is sharp at every size). Both images are rendered; CSS shows the one for
 * the current theme (header.css), so a theme change never re-renders anything.
 */
import { site } from '../content/index.js'
import { h } from '../lib/dom.js'
import { t } from '../lib/i18n.js'
import { splitLetters } from '../lib/letters.js'

/** The logo's proportions (the SVG's viewBox), so its space is kept before the file arrives. */
const LOGO_WIDTH = 1062
const LOGO_HEIGHT = 357

/** The file of one theme's logo: `theme` is the page theme it is drawn for. */
export const logoSource = (theme) => `images/botz-logo-${theme}.svg`

/** One theme's logo; `attributes` (class, alt, loading …) are added to the image. */
export const logoPicture = (theme, attributes = {}) =>
  h('img', {
    class: `logo-${theme}`,
    src: logoSource(theme),
    width: LOGO_WIDTH,
    height: LOGO_HEIGHT,
    ...attributes,
  })

/**
 * The header logo: the letters (one picture per theme, images/botz-logo-*-no-dot.svg) with the
 * logo's dot drawn on top as an element of its own, in exactly its place (header.css), so the
 * dot can leave the logo: it flies off to strike the theme switch (spark/spark-toggle.js).
 */
export function headerLogo() {
  const letters = ['light', 'dark'].map((theme) =>
    logoPicture(theme, { src: `images/botz-logo-${theme}-no-dot.svg`, alt: t(site.name) }),
  )
  const dot = h('span', { class: 'logo-dot', 'aria-hidden': 'true' })
  return { element: h('span', { class: 'logo-mark' }, letters, dot), dot }
}

/**
 * Words right after the logo in a heading take the logo's proportions: a capital first letter
 * stays as tall as the logo's B, and the other letters are drawn as tall as its "otz"
 * (`.logo-letters` in hero.css). "We are {logo} Team." → T as tall as B, "eam." as tall as otz.
 */
export function matchLogoLetters(heading) {
  const logo = heading.querySelector('.inline-logo')
  if (!logo) return
  let word = (logo.closest('.word') ?? logo).nextElementSibling
  while (word?.classList.contains('word')) {
    const [first = '', ...others] = splitLetters(word.textContent)
    const isCapital = first !== first.toLowerCase()
    const rest = isCapital ? others.join('') : first + others.join('')
    word.replaceChildren(isCapital ? first : '', h('span', { class: 'logo-letters' }, rest))
    word = word.nextElementSibling
  }
}

/**
 * The logo inside a headline (`{logo}` in content), read as "BOTZ". The image hidden by the
 * theme is skipped by screen readers, so each one can carry the word.
 */
export const inlineLogo = () =>
  h(
    'span',
    { class: 'inline-logo' },
    ['light', 'dark'].map((theme) => logoPicture(theme, { alt: 'BOTZ' })),
  )
