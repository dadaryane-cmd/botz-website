/**
 * The word a heading's brand dot follows, the way the logo's dot follows its "B"
 * (css/components/dot.css). In content, `{dot}` right after a word puts the dot there
 * ("Straight to the specialist{dot}"); without it the dot follows the first word.
 *
 * A word is letters and digits with what joins them: hyphens, apostrophes and the Armenian marks
 * written inside a word (՛ ՜ ՞). Punctuation after it (a comma, the Armenian ՝ or ։) stays outside,
 * so the dot sits on the word itself.
 *
 * Without `{dot}`, a word with a raised Armenian mark on it (՛ ՜ ՞) or right after it (the comma ՝)
 * is passed over: the dot, raised too, would crowd the mark ("Չգիտե՞ք՝"). The dot then follows
 * the next word without one, or the first word when every word has one.
 */
export const DOT_MARK = '{dot}'

const WORD = "[\\p{L}\\p{M}\\p{N}][\\p{L}\\p{M}\\p{N}'’\\-\\u055B\\u055C\\u055E]*"
const WORDS = new RegExp(WORD, 'gu')
const LAST_WORD = new RegExp(`(${WORD})$`, 'u')
/** The Armenian marks written above the line: ՛ ՜ ՝ ՞ (U+055B–U+055E). */
const RAISED_MARK = /[\u055B-\u055E]/u

/**
 * Letters that reach out to the right at the dot's height: the hook of the Armenian "մ" (and the
 * arm of "f") would all but touch a dot set at the usual distance, so it sits a little further.
 */
const REACHES_RIGHT = /[մf]$/u

/** Whether the dot after `word` needs the extra room (css/components/dot.css). */
export const endsReachingRight = (word) => REACHES_RIGHT.test(word)

/** The word clear of raised marks, in and right after it. */
const isPlain = (text, match) =>
  !RAISED_MARK.test(match[0]) && !RAISED_MARK.test(text.charAt(match.index + match[0].length))

/**
 * The first word of `text` clear of raised marks, else its first word (a match); null when the
 * text does not start with a word ("— note").
 */
function dotMatch(text) {
  const words = [...text.matchAll(WORDS)]
  if (words.length === 0 || text.slice(0, words[0].index).trim() !== '') return null
  return words.find((match) => isPlain(text, match)) ?? words[0]
}

/** Whether `text` has a word clear of raised marks (markDotWord looks for one across the nodes). */
export const hasPlainWord = (text) =>
  [...text.matchAll(WORDS)].some((match) => isPlain(text, match))

/**
 * `text` as { before, word, after }, without the mark: the word just before `{dot}`, or else the
 * first word clear of raised marks. `word` is empty when there is none (the text then comes back
 * whole in `after`).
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
  const match = dotMatch(text)
  if (!match) return { before: '', word: '', after: text }
  const [word] = match
  return {
    before: text.slice(0, match.index),
    word,
    after: text.slice(match.index + word.length),
  }
}

/**
 * Wrap the dot's word inside `element` in `<span class="dot-word">`, wherever it sits (in an
 * `<em>`, or a word span of the entrance animation): the word before `{dot}`, or else the first
 * word clear of raised marks.
 */
export function markDotWord(element) {
  const texts = []
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.data.trim()) texts.push(node)
  }
  const target =
    texts.find((node) => node.data.includes(DOT_MARK)) ??
    texts.find((node) => hasPlainWord(node.data)) ??
    texts[0]
  if (!target) return element

  const { before, word, after } = splitDotWord(target.data)
  if (!word) {
    target.data = before + after
    return element
  }
  const marked = document.createElement('span')
  marked.className = endsReachingRight(word) ? 'dot-word dot-word-roomy' : 'dot-word'
  marked.textContent = word
  target.replaceWith(before, marked, after)
  return element
}
