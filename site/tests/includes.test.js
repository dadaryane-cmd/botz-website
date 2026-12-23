import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { INCLUDES_SHOWN, includesShown } from '../public/js/pricing/includes.js'

describe("what's included on a package card", () => {
  it('shows the first few items on a larger screen', () => {
    assert.equal(includesShown({ total: 8 }), INCLUDES_SHOWN)
  })

  it('shows a short list whole', () => {
    assert.equal(includesShown({ total: 3 }), 3)
  })

  it('shows every item on a wide card', () => {
    assert.equal(includesShown({ total: 9, wide: true }), 9)
  })

  it('folds the whole list away on a phone, wide card or not', () => {
    assert.equal(includesShown({ total: 8, compact: true }), 0)
    assert.equal(includesShown({ total: 9, wide: true, compact: true }), 0)
  })
})
