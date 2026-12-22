/**
 * The word a heading's brand dot follows, the way the logo's dot follows its "B"
 * (css/components/dot.css). In content, `{dot}` right after a word puts the dot there
 * ("Straight to the specialist{dot}"); without it the dot follows the first word.
 *
 * A word is letters and digits with what joins them: hyphens, apostrophes and the Armenian marks
 * written inside a word (՛ ՜ ՞). Punctuation after it (a comma, the Armenian ՝ or ։) stays outside,
 * so the dot sits on the word itself.
 */
export const DOT_MARK = '{dot}'

const WORD = "[\\p{L}\\p{M}\\p{N}][\\p{L}\\p{M}\\p{N}'’\\-\\u055B\\u055C\\u055E]*"
const FIRST_WORD = new RegExp(`^(\\s*)(${WORD})`, 'u')
const LAST_WORD = new RegExp(`(${WORD})$`, 'u')

/**
 * `text` as { before, word, after }, without the mark: the word just before `{dot}`, or else the
 * first word. `word` is empty when there is none (the text then comes back whole in `after`).
 */
export function splitDotWord(text) {
  const markAt = text.indexOf(DOT_MARK)
  if (markAt !== -1) {
    const head = text.slice(0, markAt)
    const word = head.match(LAST_WORD)?.[1] ?? ''
    return {
      before: head.slice(0, head.length - word.length),
      word,
      after: text.slice(markAt + DOT_MARK.length),
    }
  }
  const match = text.match(FIRST_WORD)
  if (!match) return { before: '', word: '', after: text }
  const [whole, before, word] = match
  return { before, word, after: text.slice(whole.length) }
}

/**
 * Wrap the dot's word inside `element` in `<span class="dot-word">`, wherever it sits (in an
 * `<em>`, or a word span of the entrance animation): the word before `{dot}`, or the first word.
 */
export function markDotWord(element) {
  const texts = []
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.data.trim()) texts.push(node)
  }
  const target = texts.find((node) => node.data.includes(DOT_MARK)) ?? texts[0]
  if (!target) return element

  const { before, word, after } = splitDotWord(target.data)
  if (!word) {
    target.data = before + after
    return element
  }
  const marked = document.createElement('span')
  marked.className = 'dot-word'
  marked.textContent = word
  target.replaceWith(before, marked, after)
  return element
}
