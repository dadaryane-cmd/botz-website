import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { catalog } from '../public/js/content/index.js'
import { CONTRACT_LENGTHS } from '../public/js/config.js'
import {
  barAmounts,
  baseMonthlyPrice,
  findPackage,
  packageStartingPrice,
  priceFor,
  quote,
  shortPrice,
  startingPrice,
} from '../public/js/pricing/engine.js'
import { categoryFromSearch, fromParams, toParams } from '../public/js/pricing/selection.js'

const pkg = (key) => findPackage(catalog, key)

/** Every package on the price list is offered for every length, so this one is made up. */
const notForLonger = { key: 'test', category: 'seo', prices: { m3: 100000, m6: null } }

describe('contract lengths', () => {
  it('start at 3 months: there is no 1-month contract', () => {
    assert.equal(CONTRACT_LENGTHS[0], 3)
    for (const item of catalog.packages) {
      assert.equal(item.prices?.m1, undefined, `${item.key} still has a 1-month price`)
    }
  })

  it('never cost more per month the longer they are', () => {
    for (const item of catalog.packages) {
      const rates = CONTRACT_LENGTHS.map((months) => item.prices?.[`m${months}`]).filter(
        (rate) => typeof rate === 'number',
      )
      rates.slice(1).forEach((rate, index) => assert.ok(rate <= rates[index], item.key))
    }
  })
})

describe('priceFor', () => {
  it('returns monthly fee, total and savings against the 3-month rate', () => {
    assert.deepEqual(priceFor(pkg('smm-start'), 6), {
      months: 6,
      monthly: 79000,
      total: 474000,
      savings: 60000,
    })
  })

  it('has no savings on the shortest contract', () => {
    assert.equal(priceFor(pkg('smm-gold'), 3).savings, 0)
  })

  it('returns null for a contract length the package is not offered for', () => {
    assert.equal(priceFor(notForLonger, 6), null)
    assert.equal(priceFor(pkg('smm-start'), 12), null)
  })
})

describe('shortPrice', () => {
  it('gives the monthly price for the contract length, or the one-time price', () => {
    assert.deepEqual(shortPrice(pkg('smm-start'), 6), { kind: 'monthly', amount: 79000 })
    assert.deepEqual(shortPrice(pkg('website-creation'), 6), { kind: 'oneTime', amount: 299000 })
    assert.deepEqual(shortPrice(pkg('launch-month'), 3), { kind: 'oneTime', amount: 99000 })
  })

  it('says when a package is not offered for that length', () => {
    assert.deepEqual(shortPrice(notForLonger, 6), { kind: 'unavailable', amount: null })
  })
})

/*
 * The shape of the price list (pricing review, December 2026): three monthly packages per group
 * with the recommended one in the middle, a one-time way in beside SMM and SEO, and bundles that
 * cost less than their two packages bought separately.
 */
describe('price list rules', () => {
  const recurring = catalog.packages.filter((item) => item.prices)
  const inGroup = (category, list) => list.filter((item) => item.category === category)

  it('offers three monthly packages per group, the recommended one in the middle', () => {
    for (const category of ['smm', 'seo', 'bundle']) {
      const monthly = inGroup(category, recurring)
      assert.equal(monthly.length, 3, category)
      assert.deepEqual(
        monthly.map((item) => Boolean(item.recommended)),
        [false, true, false],
        category,
      )
    }
  })

  it('has a one-time way in for social media and for search', () => {
    const oneTime = catalog.packages.filter((item) => item.oneTimePrice)
    assert.deepEqual(
      inGroup('smm', oneTime).map((item) => item.key),
      ['launch-month'],
    )
    assert.deepEqual(
      inGroup('seo', oneTime).map((item) => item.key),
      ['maps-setup'],
    )
  })

  it('prices every bundle below its two packages bought separately, for every length', () => {
    for (const bundle of recurring.filter((item) => item.components)) {
      for (const months of CONTRACT_LENGTHS) {
        const separately = bundle.components.reduce(
          (sum, key) => sum + priceFor(pkg(key), months).monthly,
          0,
        )
        assert.ok(priceFor(bundle, months).monthly < separately, `${bundle.key}, ${months}`)
      }
    }
  })
})

describe('baseMonthlyPrice', () => {
  it('is the shortest contract’s rate, the base for the savings', () => {
    const start = pkg('smm-start')
    const sixMonths = priceFor(start, 6)
    assert.equal(baseMonthlyPrice(start), 89000)
    assert.equal(baseMonthlyPrice(start) - sixMonths.monthly, sixMonths.savings / 6)
  })

  it('is null for one-time packages', () => {
    const website = catalog.packages.find((item) => item.category === 'website')
    assert.equal(baseMonthlyPrice(website), null)
  })
})

describe('packageStartingPrice', () => {
  it("gives a monthly plan's lowest monthly rate", () => {
    assert.deepEqual(packageStartingPrice({ prices: { m3: 90000, m6: 80000 } }), {
      kind: 'monthly',
      amount: 80000,
    })
  })

  it('gives what a one-time package costs', () => {
    assert.deepEqual(packageStartingPrice({ oneTimePrice: 150000 }), {
      kind: 'oneTime',
      amount: 150000,
    })
  })
})

describe('startingPrice', () => {
  const madeUp = {
    packages: [
      { key: 'way-in', category: 'smm', oneTimePrice: 10000 },
      { key: 'basic', category: 'smm', prices: { m3: 90000, m6: 80000 } },
      { key: 'big', category: 'smm', prices: { m3: 150000, m6: 140000 } },
      { key: 'landing', category: 'website', oneTimePrice: 150000 },
      { key: 'site', category: 'website', oneTimePrice: 300000 },
    ],
  }

  it('is the lowest monthly rate when a category has monthly plans, not a one-time way in', () => {
    assert.deepEqual(startingPrice(madeUp, 'smm'), { kind: 'monthly', amount: 80000 })
  })

  it('is the lowest one-time price when a category has only one-time packages', () => {
    assert.deepEqual(startingPrice(madeUp, 'website'), { kind: 'oneTime', amount: 150000 })
  })

  it('is null for a service with nothing on the price list', () => {
    assert.equal(startingPrice(madeUp, 'strategy'), null)
  })

  it('has a price for every category on the real price list', () => {
    for (const item of catalog.packages) {
      assert.ok(startingPrice(catalog, item.category)?.amount > 0, item.category)
    }
  })
})

describe('quote', () => {
  it('adds recurring fees and one-time add-ons', () => {
    const totals = quote(catalog, { packageKey: 'seo-vision', months: 6, addons: { reel: 2 } })
    assert.equal(totals.recurring.total, 229000 * 6)
    assert.equal(totals.oneTimeTotal, 78000)
    assert.equal(totals.total, 229000 * 6 + 78000)
    assert.equal(totals.isMinimum, false)
  })

  it('charges a monthly add-on for every month of the contract', () => {
    const totals = quote(catalog, {
      packageKey: 'website-creation',
      months: 3,
      addons: { 'meta-ads': 1, shoot: 1 },
    })
    assert.deepEqual(
      totals.monthlyAddons.map((line) => [line.addon.key, line.monthly, line.total]),
      [['meta-ads', 69000, 69000 * 3]],
    )
    assert.equal(totals.recurringTotal, 69000 * 3)
    assert.equal(totals.oneTimeTotal, 299000 + 59000)
    assert.equal(totals.total, 69000 * 3 + 299000 + 59000)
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

describe("the phone's estimate bar", () => {
  const addon = (key) => catalog.addons.find((item) => item.key === key)
  const bar = (selection) => barAmounts(quote(catalog, { months: 3, addons: {}, ...selection }))
  const growth = priceFor(pkg('smm-gold'), 3).monthly

  it('shows a monthly package at its price per month', () => {
    assert.deepEqual(bar({ packageKey: 'smm-gold' }), { monthly: growth, oneTime: 0 })
  })

  it('keeps one-time extras apart from the price per month', () => {
    assert.deepEqual(bar({ packageKey: 'smm-gold', addons: { reel: 1 } }), {
      monthly: growth,
      oneTime: addon('reel').price,
    })
  })

  it('adds monthly extras to the price per month', () => {
    assert.deepEqual(bar({ packageKey: 'smm-gold', addons: { 'meta-ads': 1 } }), {
      monthly: growth + addon('meta-ads').price,
      oneTime: 0,
    })
  })

  it('shows the total when everything is paid once', () => {
    const launch = pkg('launch-month').oneTimePrice
    assert.deepEqual(bar({ packageKey: 'launch-month', addons: { reel: 1 } }), {
      monthly: null,
      oneTime: launch + addon('reel').price,
    })
  })
})

describe('shareable selection links', () => {
  it('round-trips a selection through URL parameters', () => {
    const selection = {
      packageKey: 'smm-gold',
      months: 6,
      addons: { reel: 2, 'landing-page': 1 },
      note: null,
    }
    assert.deepEqual(fromParams(toParams(selection)), selection)
  })

  it('drops unknown values and clamps quantities', () => {
    const parsed = fromParams(
      new URLSearchParams('pkg=nope&months=2&addons=reel:99,fake:1,article:0'),
    )
    assert.equal(parsed.packageKey, null)
    assert.equal(parsed.months, 3)
    assert.deepEqual(parsed.addons, { reel: 20 })
  })

  it('opens a link from the old price list on what replaced it', () => {
    const parsed = fromParams(
      new URLSearchParams('pkg=smm-dominance&months=12&addons=meta-ads:3,reel:1'),
    )
    assert.equal(parsed.packageKey, 'smm-gold')
    // 12 months is a contract of "6 months or more".
    assert.equal(parsed.months, 6)
    // Ads management is paid monthly and taken once.
    assert.deepEqual(parsed.addons, { 'meta-ads': 1, reel: 1 })
    assert.equal(fromParams(new URLSearchParams('pkg=seo-fundamental')).packageKey, 'maps-setup')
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
