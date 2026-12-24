import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { endsReachingRight, hasPlainWord, splitDotWord } from '../public/js/lib/dot-word.js'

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
    assert.equal(splitDotWord('Ռազմավարություն, կրեատիվ').word, 'Ռազմավարություն')
  })

  it('keeps what joins a word inside it', () => {
    assert.equal(splitDotWord("Let's discuss").word, "Let's")
    assert.equal(splitDotWord('SMM-ի և SEO-ի').word, 'SMM-ի')
    assert.equal(splitDotWord('Չգիտե՞ք{dot}՝ որ փաթեթն').word, 'Չգիտե՞ք')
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

describe('a dot clear of the raised Armenian marks', () => {
  it('passes over a word with ՝ after it or ՞ in it, without {dot}', () => {
    assert.deepEqual(splitDotWord('Չգիտե՞ք՝ որ փաթեթն է'), {
      before: 'Չգիտե՞ք՝ ',
      word: 'որ',
      after: ' փաթեթն է',
    })
    assert.equal(splitDotWord('Ռազմավարություն՝ համեմված').word, 'համեմված')
    assert.equal(splitDotWord('Ինչու՞ մենք').word, 'մենք')
  })

  it('keeps the first word when every word has a mark', () => {
    assert.equal(splitDotWord('Ինչու՞').word, 'Ինչու՞')
  })

  it('follows {dot} even on a word with a mark', () => {
    assert.equal(splitDotWord('Ինչու՞{dot} մենք').word, 'Ինչու՞')
  })

  it('tells whether a text has a word clear of marks', () => {
    assert.equal(hasPlainWord('Չգիտե՞ք՝ '), false)
    assert.equal(hasPlainWord('որ '), true)
  })
})

describe('a dot clear of a letter that reaches out', () => {
  it('gives more room after "մ" and "f"', () => {
    assert.equal(endsReachingRight('հարցնում'), true)
    assert.equal(endsReachingRight('Brief'), true)
  })

  it('keeps the usual distance after other letters', () => {
    assert.equal(endsReachingRight('Կրեատիվ'), false)
    assert.equal(endsReachingRight('մասնագետի'), false)
    assert.equal(endsReachingRight('specialist'), false)
  })
})
