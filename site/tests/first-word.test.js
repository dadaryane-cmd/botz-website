import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { splitFirstWord } from '../public/js/lib/first-word.js'

describe('first word of a heading', () => {
  it('splits off the first word', () => {
    assert.deepEqual(splitFirstWord('Creative agency'), {
      before: '',
      word: 'Creative',
      after: ' agency',
    })
    assert.deepEqual(splitFirstWord('Blog'), { before: '', word: 'Blog', after: '' })
  })

  it('keeps punctuation after the word outside it', () => {
    assert.equal(splitFirstWord('Strategy, creativity').word, 'Strategy')
    assert.equal(splitFirstWord('Ինչու SMM՝ BOTZ-ի հետ').word, 'Ինչու')
    assert.equal(splitFirstWord('Ռազմավարություն՝ համեմված').word, 'Ռազմավարություն')
  })

  it('keeps what joins a word inside it', () => {
    assert.equal(splitFirstWord("Let's discuss").word, "Let's")
    assert.equal(splitFirstWord('SMM-ի և SEO-ի').word, 'SMM-ի')
    assert.equal(splitFirstWord('Չգիտե՞ք՝ որ փաթեթն').word, 'Չգիտե՞ք')
  })

  it('keeps leading spaces before the word', () => {
    assert.deepEqual(splitFirstWord('  Креативное агентство'), {
      before: '  ',
      word: 'Креативное',
      after: ' агентство',
    })
  })

  it('finds no word in text that starts with none', () => {
    assert.deepEqual(splitFirstWord('— note'), { before: '', word: '', after: '— note' })
    assert.equal(splitFirstWord('').word, '')
  })
})
