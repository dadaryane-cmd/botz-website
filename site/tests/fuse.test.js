import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { fuseHalves, fuseRunMs } from '../public/js/components/spark/fuse-run.js'

describe('the header line as a fuse', () => {
  it('runs faster than the eye can wait across a wide screen', () => {
    assert.ok(fuseRunMs(1200) <= 520)
  })

  it('takes longer the farther it runs', () => {
    assert.ok(fuseRunMs(900) > fuseRunMs(600))
  })

  it('still shows on a short stretch', () => {
    assert.equal(fuseRunMs(0), fuseRunMs(40))
    assert.ok(fuseRunMs(0) >= 150)
  })

  it('splits the line where it is lit, one half to each edge', () => {
    const [left, right] = fuseHalves(150, 390)
    assert.deepEqual([left.from, left.length, left.origin], [0, 150, '100% 50%'])
    assert.deepEqual([right.from, right.length, right.origin], [150, 240, '0 50%'])
    assert.ok(right.ms >= left.ms)
  })

  it('keeps the point on the line', () => {
    const [left, right] = fuseHalves(-20, 390)
    assert.equal(left.length, 0)
    assert.equal(right.length, 390)
  })
})
