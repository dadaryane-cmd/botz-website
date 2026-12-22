import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { splitDotWord } from '../public/js/lib/dot-word.js'

describe('the word a heading’s dot follows', () => {
  it('is the first word when the text has no {dot}', () => {
    assert.deepEqual(splitDotWord('Creative agency'), {
      before: '',
      word: 'Creative',
      after: ' agency',
    })
    assert.deepEqual(splitDotWord('Blog'), { before: '', word: 'Blog', after: '' })
  })

  it('is the word just before {dot}, and the mark itself is dropped', () => {
    assert.deepEqual(splitDotWord('Straight to the specialist{dot}'), {
      before: 'Straight to the ',
      word: 'specialist',
      after: '',
    })
    assert.deepEqual(splitDotWord('People often ask{dot} us'), {
      before: 'People often ',
      word: 'ask',
      after: ' us',
    })
    assert.equal(splitDotWord('Հաճախ մեզ հարցնում{dot} են').word, 'հարցնում')
  })

  it('keeps punctuation after the word outside it', () => {
    assert.equal(splitDotWord('Strategy, creativity').word, 'Strategy')
    assert.equal(splitDotWord('Ինչու SMM՝ BOTZ-ի հետ').word, 'Ինչու')
    assert.equal(splitDotWord('Ռազմավարություն՝ համեմված').word, 'Ռազմավարություն')
  })

  it('keeps what joins a word inside it', () => {
    assert.equal(splitDotWord("Let's discuss").word, "Let's")
    assert.equal(splitDotWord('SMM-ի և SEO-ի').word, 'SMM-ի')
    assert.equal(splitDotWord('Չգիտե՞ք՝ որ փաթեթն').word, 'Չգիտե՞ք')
    assert.equal(splitDotWord('Ask about SEO-ի{dot}').word, 'SEO-ի')
  })

  it('keeps leading spaces before the first word', () => {
    assert.deepEqual(splitDotWord('  Креативное агентство'), {
      before: '  ',
      word: 'Креативное',
      after: ' агентство',
    })
  })

  it('finds no word when there is none, and still drops the mark', () => {
    assert.deepEqual(splitDotWord('— note'), { before: '', word: '', after: '— note' })
    assert.equal(splitDotWord('').word, '')
    assert.deepEqual(splitDotWord('{dot} Agency'), { before: '', word: '', after: ' Agency' })
  })
})
