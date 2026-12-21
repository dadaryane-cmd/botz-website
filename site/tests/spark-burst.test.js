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
    assert.deepEqual(spark, { angle: -25, x: 16, y: -4, length: 6, duration: 320, delay: 0 })
  })

  it('keeps every spark near the switch, short and quick', () => {
    for (const spark of sparkTrails(200, seeded(42))) {
      assert.ok(spark.angle >= -25 && spark.angle <= 205)
      assert.ok(Math.abs(spark.x) <= 52)
      // At most 25° upwards; downwards the flight plus the drop.
      assert.ok(spark.y >= -22 && spark.y <= 68)
      assert.ok(spark.length >= 6 && spark.length <= 14)
      assert.ok(spark.duration >= 320 && spark.duration <= 560)
      assert.ok(spark.delay >= 0 && spark.delay <= 40)
    }
  })

  it('throws most sparks downwards, the way the striking dot moves', () => {
    const sparks = sparkTrails(200, seeded(3))
    const falling = sparks.filter((spark) => spark.y > 0).length
    assert.ok(falling > sparks.length * 0.7)
  })
})
