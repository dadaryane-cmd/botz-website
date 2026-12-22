import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { sparkTrails } from '../public/js/components/spark/spark-burst.js'

/** A repeatable stand-in for Math.random. */
function seeded(seed) {
  let value = seed
  return () => {
    value = (value * 16807) % 2147483647
    return value / 2147483647
  }
}

describe('spark burst', () => {
  it('throws as many sparks as asked', () => {
    assert.equal(sparkTrails(9).length, 9)
    assert.equal(sparkTrails(0).length, 0)
  })

  it('throws the same sparks for the same random numbers', () => {
    assert.deepEqual(sparkTrails(5, seeded(7)), sparkTrails(5, seeded(7)))
  })

  it('keeps the lowest values at the start of every range', () => {
    const [spark] = sparkTrails(1, () => 0)
    assert.deepEqual(spark, { angle: -25, x: 22, y: -4, length: 8, duration: 450, delay: 0 })
  })

  it('keeps every spark near the switch, within its ranges', () => {
    for (const spark of sparkTrails(200, seeded(42))) {
      assert.ok(spark.angle >= -25 && spark.angle <= 205)
      assert.ok(Math.abs(spark.x) <= 70)
      // At most 25° upwards; downwards the flight plus the drop.
      assert.ok(spark.y >= -24 && spark.y <= 92)
      assert.ok(spark.length >= 8 && spark.length <= 18)
      assert.ok(spark.duration >= 450 && spark.duration <= 800)
      assert.ok(spark.delay >= 0 && spark.delay <= 60)
    }
  })

  it('throws most sparks downwards, the way the striking dot moves', () => {
    const sparks = sparkTrails(200, seeded(3))
    const falling = sparks.filter((spark) => spark.y > 0).length
    assert.ok(falling > sparks.length * 0.7)
  })
})
