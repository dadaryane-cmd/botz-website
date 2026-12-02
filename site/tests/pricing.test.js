import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { catalog } from '../public/js/content/index.js'
import { CONTRACT_LENGTHS } from '../public/js/config.js'
import {
  baseMonthlyPrice,
  findPackage,
  priceFor,
  quote,
  shortPrice,
} from '../public/js/pricing/engine.js'
import { categoryFromSearch, fromParams, toParams } from '../public/js/pricing/selection.js'

const pkg = (key) => findPackage(catalog, key)

/** Every package on the price list is offered for every length, so this one is made up. */
const notForAYear = { key: 'test', category: 'seo', prices: { m3: 100000, m6: 95000, m12: null } }

describe('contract lengths', () => {
  it('start at 3 months: there is no 1-month contract', () => {
    assert.equal(CONTRACT_LENGTHS[0], 3)
    for (const item of catalog.packages) {
      assert.equal(item.prices?.m1, undefined, `${item.key} still has a 1-month price`)
    }
  })

  it('cost less per month the longer they are', () => {
    for (const item of catalog.packages) {
      const rates = CONTRACT_LENGTHS.map((months) => item.prices?.[`m${months}`]).filter(
        (rate) => typeof rate === 'number',
      )
      rates.slice(1).forEach((rate, index) => assert.ok(rate < rates[index], item.key))
    }
  })
})

describe('priceFor', () => {
  it('returns monthly fee, total and savings against the 3-month rate', () => {
    assert.deepEqual(priceFor(pkg('smm-start'), 6), {
      months: 6,
      monthly: 75000,
      total: 450000,
      savings: 24000,
    })
  })

  it('has no savings on the shortest contract', () => {
    assert.equal(priceFor(pkg('smm-gold'), 3).savings, 0)
  })

  it('returns null for a contract length the package is not offered for', () => {
    assert.equal(priceFor(notForAYear, 12), null)
    assert.equal(priceFor(pkg('smm-start'), 1), null)
  })
})

describe('shortPrice', () => {
  it('gives the monthly price for the contract length, or the one-time price', () => {
    assert.deepEqual(shortPrice(pkg('smm-start'), 12), { kind: 'monthly', amount: 71000 })
    assert.deepEqual(shortPrice(pkg('website-creation'), 6), { kind: 'oneTime', amount: 299000 })
    assert.deepEqual(shortPrice(pkg('seo-fundamental'), 6), { kind: 'oneTime', amount: 249000 })
  })

  it('says when a package is not offered for that length', () => {
    assert.deepEqual(shortPrice(notForAYear, 12), { kind: 'unavailable', amount: null })
  })
})

/*
 * The price list follows one rule (pricing review, November 2026): 6 months 5 % and 12 months
 * 10 % below the 3-month price, and a bundle 10 % below its two packages; rounded to 1,000 ֏.
 */
describe('price list rules', () => {
  const roundedThousands = (amount) => Math.round(amount / 1000) * 1000
  const recurring = catalog.packages.filter((item) => item.prices)

  it('prices 6 and 12 months 5 % and 10 % below the 3-month price', () => {
    for (const item of recurring) {
      const { m3, m6, m12 } = item.prices
      assert.equal(m6, roundedThousands(m3 * 0.95), `${item.key}, 6 months`)
      assert.equal(m12, roundedThousands(m3 * 0.9), `${item.key}, 12 months`)
    }
  })

  it('prices every bundle 10 % below its two packages', () => {
    for (const bundle of recurring.filter((item) => item.components)) {
      const separately = bundle.components.reduce((sum, key) => sum + pkg(key).prices.m3, 0)
      assert.equal(bundle.prices.m3, roundedThousands(separately * 0.9), bundle.key)
    }
  })
})

describe('baseMonthlyPrice', () => {
  it('is the shortest contract’s rate, the base for the savings', () => {
    const start = pkg('smm-start')
    const sixMonths = priceFor(start, 6)
    assert.equal(baseMonthlyPrice(start), 79000)
    assert.equal(baseMonthlyPrice(start) - sixMonths.monthly, sixMonths.savings / 6)
  })

  it('is null for one-time packages', () => {
    const website = catalog.packages.find((item) => item.category === 'website')
    assert.equal(baseMonthlyPrice(website), null)
  })
})

describe('quote', () => {
  it('adds recurring fees and one-time add-ons', () => {
    const totals = quote(catalog, { packageKey: 'seo-vision', months: 12, addons: { reel: 2 } })
    assert.equal(totals.recurring.total, 314000 * 12)
    assert.equal(totals.oneTimeTotal, 50000)
    assert.equal(totals.total, 314000 * 12 + 50000)
    assert.equal(totals.isMinimum, false)
  })

  it('treats website creation as a one-time price', () => {
    const totals = quote(catalog, { packageKey: 'website-creation', months: 6, addons: {} })
    assert.equal(totals.recurring, null)
    assert.equal(totals.total, 299000)
  })

  it('marks totals with "from" add-ons as a minimum', () => {
    assert.equal(
      quote(catalog, { packageKey: null, months: 6, addons: { article: 1 } }).isMinimum,
      true,
    )
  })

  it('ignores unknown add-ons and zero quantities', () => {
    const totals = quote(catalog, { packageKey: null, months: 6, addons: { nope: 3, reel: 0 } })
    assert.equal(totals.isEmpty, true)
    assert.equal(totals.total, 0)
  })
})

describe('shareable selection links', () => {
  it('round-trips a selection through URL parameters', () => {
    const selection = {
      packageKey: 'smm-gold',
      months: 12,
      addons: { reel: 2, 'landing-page': 1 },
      note: null,
    }
    assert.deepEqual(fromParams(toParams(selection)), selection)
  })

  it('drops unknown values and clamps quantities', () => {
    const parsed = fromParams(
      new URLSearchParams('pkg=nope&months=7&addons=reel:99,fake:1,article:0'),
    )
    assert.equal(parsed.packageKey, null)
    assert.equal(parsed.months, 3)
    assert.deepEqual(parsed.addons, { reel: 20 })
  })
})

describe('categoryFromSearch', () => {
  it('reads a known package group from ?cat=', () => {
    assert.equal(categoryFromSearch('?cat=seo'), 'seo')
    assert.equal(categoryFromSearch('?lang=en&cat=bundle'), 'bundle')
  })

  it('ignores missing or unknown groups', () => {
    assert.equal(categoryFromSearch(''), null)
    assert.equal(categoryFromSearch('?cat=strategy'), null)
  })
})

describe('catalog', () => {
  it('lists what every SMM, SEO and combined package includes, in all three languages', () => {
    for (const item of catalog.packages.filter((entry) => entry.category !== 'website')) {
      assert.ok(item.includes?.length > 0, `${item.key} has no "includes"`)
      for (const text of item.includes) assert.ok(text.hy && text.en && text.ru, item.key)
    }
  })
})
