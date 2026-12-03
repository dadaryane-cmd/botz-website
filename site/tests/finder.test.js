import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { catalog, finder } from '../public/js/content/index.js'
import { recommend } from '../public/js/pricing/finder.js'

const answers = (overrides) => ({
  goal: 'social',
  website: 'yes',
  social: 'active',
  production: 'none',
  budget: 'unsure',
  term: 'm6',
  ...overrides,
})

describe('recommend', () => {
  it('suggests a website when that is the goal', () => {
    assert.equal(
      recommend(finder, catalog, answers({ goal: 'site' })).best.pkg.key,
      'website-creation',
    )
  })

  it('suggests a combined plan for social and search', () => {
    const result = recommend(finder, catalog, answers({ goal: 'both', budget: 'b700' }))
    assert.equal(result.best.pkg.key, 'business-boost')
    assert.equal(result.best.total, 349000 * 6)
  })

  it('suggests SMM and local SEO together when the website is not ready for more', () => {
    const result = recommend(
      finder,
      catalog,
      answers({ goal: 'both', website: 'outdated', budget: 'b400' }),
    )
    assert.equal(result.best.pkg.key, 'local-growth')
  })

  it('offers Launch Month, paid once, beside the monthly package to a business new to social media', () => {
    const result = recommend(finder, catalog, answers({ social: 'none', production: 'photo' }))
    assert.equal(result.best.pkg.key, 'smm-gold')
    const [launch] = result.alternatives
    assert.equal(launch.pkg.key, 'launch-month')
    assert.equal(launch.total, 99000)
  })

  it('names only packages that are on the price list', () => {
    for (const rule of finder.rules) {
      assert.ok(
        catalog.packages.some((pkg) => pkg.key === rule.packageKey),
        rule.key,
      )
    }
  })

  it('suggests SEO Local for search on a small budget', () => {
    const result = recommend(finder, catalog, answers({ goal: 'search', budget: 'b200' }))
    assert.equal(result.best.pkg.key, 'seo-local')
  })

  it('prefers packages within budget', () => {
    const result = recommend(finder, catalog, answers({ goal: 'social', budget: 'b100' }))
    assert.equal(result.best.pkg.key, 'smm-start')
    assert.ok(result.best.monthly <= 100000)
  })

  it('suggests a custom plan when nothing fits the budget', () => {
    const result = recommend(finder, catalog, answers({ goal: 'both', budget: 'b100' }))
    assert.equal(result.best, null)
    assert.equal(result.suggestCustom, true)
  })

  it('prices an unavailable contract length at the longest one offered', () => {
    // Every package on the price list is offered for every length, so this one is made up.
    const limited = { key: 'limited', category: 'seo', prices: { m3: 100000, m6: null } }
    const rule = { key: 'r', packageKey: 'limited', points: 1, reason: {} }
    const result = recommend(
      { ...finder, rules: [{ ...rule, when: [{ question: 'goal', values: ['search'] }] }] },
      { packages: [limited], addons: [] },
      answers({ goal: 'search', term: 'm6' }),
    )
    const option = [result.best, ...result.alternatives].find((item) => item?.pkg.key === 'limited')
    assert.equal(option.lengthAvailable, false)
    assert.equal(option.months, 3)
  })
})
