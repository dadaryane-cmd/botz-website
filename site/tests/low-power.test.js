import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isLowPowerDevice } from '../public/js/lib/low-power.js'

describe('isLowPowerDevice', () => {
  it('counts a budget phone as weak', () => {
    assert.equal(isLowPowerDevice({ deviceMemory: 2, hardwareConcurrency: 8 }), true)
  })

  it('counts a phone with few cores as weak', () => {
    assert.equal(isLowPowerDevice({ deviceMemory: 4, hardwareConcurrency: 2 }), true)
  })

  it('counts Data Saver as a wish for a lighter page', () => {
    const connection = { saveData: true }
    assert.equal(isLowPowerDevice({ deviceMemory: 8, hardwareConcurrency: 8, connection }), true)
  })

  it('counts an ordinary phone or computer as capable', () => {
    assert.equal(isLowPowerDevice({ deviceMemory: 4, hardwareConcurrency: 8 }), false)
    assert.equal(isLowPowerDevice({ deviceMemory: 8, hardwareConcurrency: 4 }), false)
  })

  it('counts a browser that tells little as capable', () => {
    assert.equal(isLowPowerDevice({ hardwareConcurrency: 6 }), false)
    assert.equal(isLowPowerDevice({}), false)
    assert.equal(isLowPowerDevice(), false)
  })
})
