/**
 * The home title as a block of lines of the same width, each in its own size
 * (js/lib/fit-lines.js, css/components/hero.css). Every word is a line of its own, except words
 * joined by a no-break space in content ("Digital Marketing"), which share one.
 *
 * The lines are measured once the fonts have loaded; their sizes are set in container units, so
 * they keep the block even at any screen width without measuring again. Until then (and without
 * the script) the title keeps its plain sizes.
 */
import { h } from '../lib/dom.js'
import { fitLineSizes } from '../lib/fit-lines.js'

/** The largest a line may be, in rem. */
const MAX_REM = 8
/** The size the lines are measured at, large enough that rounding does not matter. */
const MEASURE_PX = 100
const NO_BREAK_SPACE = /^\u00a0+$/u

const isWord = (node) => node.nodeType === Node.ELEMENT_NODE && node.classList.contains('word')
const joinsWords = (node) => node.nodeType === Node.TEXT_NODE && NO_BREAK_SPACE.test(node.data)

/** Wraps the words of `parent` (the title, or its highlighted `<em>`) into line elements. */
function wrapLines(parent) {
  const lines = []
  let line = null
  for (const node of [...parent.childNodes]) {
    if (isWord(node)) {
      if (!line) {
        line = h('span', { class: 'fit-line' })
        node.before(line)
        lines.push(line)
      }
      line.append(node)
    } else if (line && joinsWords(node)) {
      line.append(node)
    } else {
      line = null
    }
  }
  return lines
}

/** How far the brand dot after a line's word reaches past it, in em (0 without one). */
function hangOf(line, size) {
  const word = line.querySelector('.dot-word')
  if (!word) return 0
  const dot = getComputedStyle(word, '::after')
  return (parseFloat(dot.width) + parseFloat(dot.marginLeft)) / size
}

/**
 * Each line's width and hang at a font size of 1, measured at `sizes` (px, one per line). Letters
 * do not grow exactly in step with the size, so the lines are measured again at their own sizes.
 */
function measure(lines, sizes) {
  lines.forEach((line, i) => {
    line.style.fontSize = `${sizes[i]}px`
  })
  return lines.map((line, i) => ({
    width: line.getBoundingClientRect().width / sizes[i],
    hang: hangOf(line, sizes[i]),
  }))
}

/** The sizes in px that the CSS values give, for the second measuring pass. */
const pixelSizes = (lines) => lines.map((line) => parseFloat(getComputedStyle(line).fontSize))

export function fitLines(heading) {
  const lines = [heading, ...heading.querySelectorAll('em')].flatMap(wrapLines)
  if (lines.length < 2) return heading

  const setSizes = (measured) => {
    const sizes = fitLineSizes(measured, MAX_REM)
    lines.forEach((line, i) => {
      line.style.fontSize = sizes[i].fontSize
    })
  }
  const apply = () => {
    if (!heading.isConnected) return
    const firstGuess = lines.map(() => MEASURE_PX)
    setSizes(measure(lines, firstGuess))
    setSizes(measure(lines, pixelSizes(lines)))
    heading.classList.add('is-fitted')
  }
  // After the fonts load, and after the title is on the page (the frame after it is added).
  document.fonts.ready.then(() => requestAnimationFrame(apply))
  return heading
}
