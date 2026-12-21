import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  FIRST_TIP_STRIKE,
  nextTipIndex,
  strikeReaction,
} from '../public/js/components/spark/strike-play.js'

describe('strike play', () => {
  it('stays quiet on ordinary strikes', () => {
    for (const strikes of [1, 2, 4, 5, 7, 8, 9]) assert.equal(strikeReaction(strikes), null)
  })

  it('says something on the 3rd and 6th strike', () => {
    assert.equal(strikeReaction(3), 'oneMore')
    assert.equal(strikeReaction(6), 'likePlaying')
  })

  it('shows a tip from the 10th strike on', () => {
    assert.equal(FIRST_TIP_STRIKE, 10)
    for (const strikes of [10, 11, 25]) assert.equal(strikeReaction(strikes), 'tip')
  })

  it('starts with the first tip when none was seen', () => {
    for (const previous of [null, undefined, -1, 'x', 1.5]) {
      assert.equal(nextTipIndex(previous, 10), 0)
    }
  })

  it('moves to the next tip and starts over after the last', () => {
    assert.equal(nextTipIndex(0, 10), 1)
    assert.equal(nextTipIndex(9, 10), 0)
    // The list got shorter since the last visit.
    assert.equal(nextTipIndex(12, 10), 3)
  })
})
