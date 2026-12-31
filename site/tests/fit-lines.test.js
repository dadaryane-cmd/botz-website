import { test } from 'node:test'
import assert from 'node:assert/strict'
import { fitLineSizes } from '../public/js/lib/fit-lines.js'

// The Armenian home title, measured in em: "Կրեատիվ" with its dot, then two long words.
const title = [
  { width: 4.65, hang: 0.26 },
  { width: 8.04, hang: 0 },
  { width: 8.33, hang: 0 },
]

test('every line is as wide as the others', () => {
  const widths = fitLineSizes(title, 8).map((size, i) => size.cqi * title[i].width)
  for (const width of widths) assert.ok(Math.abs(width - widths[0]) < 0.05)
})

test('the block and the dot after it fit inside the column', () => {
  const [first] = fitLineSizes(title, 8)
  const reach = (first.cqi * (title[0].width + title[0].hang)) / 100
  assert.ok(reach <= 1, `reaches ${reach} of the column`)
  assert.ok(reach > 0.99)
})

test('the shortest line is the largest, up to the size limit', () => {
  const sizes = fitLineSizes(title, 8)
  assert.equal(sizes[0].rem, 8)
  assert.ok(sizes[1].rem < sizes[0].rem && sizes[2].rem < sizes[1].rem)
  assert.equal(sizes[0].fontSize, `min(${sizes[0].cqi}cqi, 8rem)`)
})

test('no lines, no sizes', () => {
  assert.deepEqual(fitLineSizes([], 8), [])
})
