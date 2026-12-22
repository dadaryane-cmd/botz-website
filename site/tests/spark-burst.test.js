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

  it('starts every spark at the strike, heading the way it was thrown, at full speed', () => {
    const [spark] = sparkTrails(1, () => 0)
    assert.deepEqual(spark.points[0], { x: 0, y: 0, angle: -160, pace: 1 })
    assert.equal(spark.points.length, 13)
    assert.deepEqual(
      { length: spark.length, duration: spark.duration, delay: spark.delay },
      { length: 8, duration: 450, delay: 0 },
    )
  })

  it('pulls every spark down: it ends lower than the highest point of its flight', () => {
    for (const spark of sparkTrails(100, seeded(42))) {
      const highest = Math.min(...spark.points.map((point) => point.y))
      assert.ok(spark.points.at(-1).y > highest)
    }
  })

  it('keeps sparks near the strike', () => {
    for (const spark of sparkTrails(200, seeded(42))) {
      for (const point of spark.points) {
        assert.ok(Math.abs(point.x) <= 95)
        assert.ok(point.y >= -60 && point.y <= 140)
      }
      assert.ok(spark.length >= 8 && spark.length <= 16)
      assert.ok(spark.duration >= 450 && spark.duration <= 800)
      assert.ok(spark.delay >= 0 && spark.delay <= 60)
    }
  })

  it('bounces sparks off the floor and never lets them through it', () => {
    const sparks = sparkTrails(100, seeded(3), { floor: 30 })
    assert.ok(sparks.some((spark) => spark.bounced))
    for (const spark of sparks) {
      for (const point of spark.points) assert.ok(point.y <= 30)
    }
  })

  it('lets sparks fall freely without a floor', () => {
    const sparks = sparkTrails(100, seeded(3))
    assert.ok(sparks.every((spark) => !spark.bounced))
  })
})
