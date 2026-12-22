import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { arcPoints, flightFrames, strikeFlight } from '../public/js/components/spark/flight.js'

const radii = { flyer: 5, stone: 5 }
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual}`)

describe('strike flight', () => {
  it('stops with the two dots just touching', () => {
    const flight = strikeFlight({ x: 0, y: 0 }, { x: 100, y: 0 }, radii)
    assert.deepEqual(flight.stop, { x: 90, y: 0 })
    // The contact is on the stone's edge facing the flying dot.
    assert.deepEqual(flight.contact, { x: -5, y: -0 })
    assert.deepEqual(flight.direction, { x: 1, y: 0 })
  })

  it('flies along the line between them, whatever the direction', () => {
    const flight = strikeFlight({ x: 10, y: 10 }, { x: 40, y: 50 }, radii)
    // 50 px apart, 40 px to travel along (0.6, 0.8).
    near(flight.stop.x, 24)
    near(flight.stop.y, 32)
    near(flight.contact.x, -3)
    near(flight.contact.y, -4)
  })

  it('rises in a small arc halfway, never more than 16 px', () => {
    const short = strikeFlight({ x: 0, y: 0 }, { x: 110, y: 0 }, radii)
    assert.deepEqual(short.apex, { x: 50, y: -12 })
    const long = strikeFlight({ x: 0, y: 0 }, { x: 1110, y: 0 }, radii)
    assert.deepEqual(long.apex, { x: 550, y: -16 })
  })

  it('takes longer across a wide header, within limits', () => {
    const phone = strikeFlight({ x: 0, y: 0 }, { x: 150, y: 0 }, radii)
    const laptop = strikeFlight({ x: 0, y: 0 }, { x: 600, y: 0 }, radii)
    const wide = strikeFlight({ x: 0, y: 0 }, { x: 1800, y: 0 }, radii)
    assert.equal(phone.durationMs, 240)
    assert.equal(laptop.durationMs, 337)
    assert.equal(wide.durationMs, 450)
  })

  it('stays put when the two are in the same place', () => {
    const flight = strikeFlight({ x: 5, y: 5 }, { x: 5, y: 5 }, radii)
    assert.deepEqual(flight.stop, { x: 0, y: 0 })
    assert.equal(flight.durationMs, 0)
  })
})

describe('arc points', () => {
  it('starts at the dot, passes the apex halfway and ends at the stop', () => {
    const stop = { x: 100, y: 20 }
    const apex = { x: 50, y: -5 }
    const points = arcPoints(stop, apex, 10)
    assert.equal(points.length, 11)
    assert.deepEqual(points[0], { x: 0, y: 0 })
    near(points[5].x, apex.x)
    near(points[5].y, apex.y)
    near(points[10].x, stop.x)
    near(points[10].y, stop.y)
  })

  it('curves above the straight line between start and stop', () => {
    const points = arcPoints({ x: 100, y: 0 }, { x: 50, y: -12 }, 4)
    for (const point of points.slice(1, -1)) assert.ok(point.y < 0)
  })
})

describe('flight frames', () => {
  const straight = arcPoints({ x: 100, y: 0 }, { x: 50, y: 0 }, 4)

  it('points the stone the way it flies', () => {
    for (const frame of flightFrames(straight)) assert.equal(frame.angle, 0)
    const back = flightFrames([...straight].reverse())
    for (const frame of back) assert.equal(Math.abs(frame.angle), 180)
  })

  it('stretches most where it is fastest: into the strike, or halfway home', () => {
    const throwFrames = flightFrames(straight, { maxStretch: 1.3 })
    assert.equal(throwFrames[0].stretch, 1)
    near(throwFrames.at(-1).stretch, 1.3)
    assert.ok(throwFrames[2].stretch < throwFrames[3].stretch)

    const homeFrames = flightFrames(straight, { maxStretch: 1.2, speed: 'middle' })
    near(homeFrames[0].stretch, 1)
    near(homeFrames[2].stretch, 1.2)
    near(homeFrames[4].stretch, 1)
  })

  it('keeps the points it was given', () => {
    const frames = flightFrames(straight)
    assert.deepEqual(
      frames.map(({ x, y }) => ({ x, y })),
      straight,
    )
  })
})
