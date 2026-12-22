/**
 * The first word of a heading, so the brand dot can follow it the way the logo's dot follows
 * its "B" (css/components/dot.css). A word is letters and digits with what joins them: hyphens,
 * apostrophes and the Armenian marks written inside a word (՛ ՜ ՞). Punctuation after it (a comma,
 * the Armenian ՝ or ։) stays outside, so the dot sits on the word itself.
 */
const FIRST_WORD = /^(\s*)([\p{L}\p{M}\p{N}][\p{L}\p{M}\p{N}'’\-\u055B\u055C\u055E]*)/u

/** `text` as { before, word, after }; `word` is empty when the text starts with no word. */
export function splitFirstWord(text) {
  const match = text.match(FIRST_WORD)
  if (!match) return { before: '', word: '', after: text }
  const [whole, before, word] = match
  return { before, word, after: text.slice(whole.length) }
}

/**
 * Wrap the first word inside `element` in `<span class="first-word">`: the first piece of text
 * it holds, wherever it sits (in an `<em>`, or a word span of the entrance animation).
 */
export function markFirstWord(element) {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (!node.data.trim()) continue
    const { before, word, after } = splitFirstWord(node.data)
    if (!word) return element
    const marked = document.createElement('span')
    marked.className = 'first-word'
    marked.textContent = word
    node.replaceWith(before, marked, after)
    return element
  }
  return element
}
