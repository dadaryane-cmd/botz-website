import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { firstLanding, sparkTrails } from '../public/js/components/spark/spark-burst.js'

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
      { length: 6, duration: 350, delay: 0 },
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
        assert.ok(Math.abs(point.x) <= 75)
        assert.ok(point.y >= -60 && point.y <= 140)
      }
      assert.ok(spark.length >= 6 && spark.length <= 11)
      assert.ok(spark.duration >= 350 && spark.duration <= 600)
      assert.ok(spark.delay >= 0 && spark.delay <= 40)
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
    assert.ok(sparks.every((spark) => !spark.bounced && spark.landed === null))
  })

  it('throws within the ranges it is given', () => {
    const ranges = { angle: [-75, -15] }
    for (const spark of sparkTrails(50, seeded(5), { ranges })) {
      assert.ok(spark.points[0].angle >= -75 && spark.points[0].angle <= -15)
    }
  })

  it('says where each spark first landed on the floor', () => {
    for (const spark of sparkTrails(100, seeded(3), { floor: 30 })) {
      if (!spark.bounced) continue
      assert.ok(spark.landed.share > 0 && spark.landed.share <= 1)
      // It landed where its path meets the floor, along the way it flew.
      const xs = spark.points.map((point) => point.x)
      assert.ok(spark.landed.x >= Math.min(...xs) - 0.1 && spark.landed.x <= Math.max(...xs) + 0.1)
    }
  })

  it('finds the spark that lands first, in ms after the strike', () => {
    const trails = [
      { landed: null, delay: 0, duration: 500 },
      { landed: { x: 30, share: 0.5 }, delay: 20, duration: 600 },
      { landed: { x: -12, share: 0.4 }, delay: 0, duration: 500 },
    ]
    assert.deepEqual(firstLanding(trails), { x: -12, ms: 200 })
    assert.equal(firstLanding([{ landed: null, delay: 0, duration: 400 }]), null)
    assert.equal(firstLanding([]), null)
  })
})
