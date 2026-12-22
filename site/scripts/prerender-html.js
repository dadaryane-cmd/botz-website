/**
 * The text work of the prerender step (scripts/prerender.js), kept pure so it is tested
 * (tests/prerender.test.js): the parts the page's script draws (header, content, footer, the
 * phone's contact bar and the skip link) are taken from the page as a browser drew it and put
 * into the published file in place of the empty shells. Everything else in the file, the <head>
 * above all (search-engine tags, preloads, theme script), stays exactly as the build wrote it.
 */

/** The parts the page's script draws, each named by its tag and an attribute only it has. */
export const DRAWN_PARTS = [
  { tag: 'a', attribute: 'class="skip-link"' },
  { tag: 'header', attribute: 'id="site-header"' },
  { tag: 'main', attribute: 'id="main"' },
  { tag: 'footer', attribute: 'id="site-footer"' },
  { tag: 'nav', attribute: 'id="mobile-bar"' },
]

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Where the element `<tag … attribute …>` starts and ends in `html` (end: just after its closing
 * tag), counting elements of the same tag nested inside it; null when it is not there.
 */
export function findElement(html, tag, attribute) {
  const opening = new RegExp(`<${tag}\\b[^>]*\\s${escapeRegExp(attribute)}[^>]*>`)
  const match = opening.exec(html)
  if (!match) return null
  const sameTag = new RegExp(`<${tag}[\\s>]|</${tag}>`, 'g')
  sameTag.lastIndex = match.index + match[0].length
  let depth = 1
  for (let found = sameTag.exec(html); found; found = sameTag.exec(html)) {
    depth += found[0].startsWith('</') ? -1 : 1
    if (depth === 0) return { start: match.index, end: found.index + found[0].length }
  }
  return null
}

/** The published page with each drawn part copied from `drawn`, the page as a browser drew it. */
export function withDrawnParts(page, drawn) {
  let result = page
  for (const { tag, attribute } of DRAWN_PARTS) {
    const from = findElement(drawn, tag, attribute)
    const into = findElement(result, tag, attribute)
    if (!from || !into) throw new Error(`no <${tag} ${attribute}> to copy`)
    result =
      result.slice(0, into.start) + drawn.slice(from.start, from.end) + result.slice(into.end)
  }
  return result
}

/**
 * What would make a drawn page wrong to publish, or null: no main heading (the content did not
 * load), or an address of the local server it was drawn on left in it.
 */
export function drawnPageProblem(html, serverOrigin) {
  const content = findElement(html, 'main', 'id="main"')
  if (!content || !/<h1[\s>]/.test(html.slice(content.start, content.end))) {
    return 'its content has no main heading'
  }
  if (html.includes(serverOrigin)) return `it links to ${serverOrigin}`
  return null
}
