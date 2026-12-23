import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  aimPath,
  arcPoints,
  flightFrames,
  strikeFlight,
} from '../public/js/components/spark/flight.js'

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

describe('aim path', () => {
  const from = { x: 500, y: 60 }
  const to = { x: 60, y: 30 }

  it('runs from just outside the stone to where it will touch the other', () => {
    const path = aimPath(from, to, radii)
    const first = path[0]
    const last = path.at(-1)
    assert.ok(Math.hypot(first.x - from.x, first.y - from.y) >= 9)
    const flight = strikeFlight(from, to, radii)
    near(last.x, from.x + flight.stop.x)
    near(last.y, from.y + flight.stop.y)
  })

  it('rises over the straight line between them, like the flight', () => {
    const path = aimPath(from, to, radii)
    const middle = path[Math.floor(path.length / 2)]
    const lineY = from.y + ((middle.x - from.x) / (to.x - from.x)) * (to.y - from.y)
    assert.ok(middle.y < lineY)
  })

  it('is empty when there is nowhere to fly', () => {
    assert.deepEqual(aimPath(from, from, radii), [])
  })
})

describe('a thrown flight (peakY)', () => {
  const from = { x: 640, y: 67 }
  const to = { x: 145, y: 20 }

  it('rises exactly to the peak, then comes down onto the other stone', () => {
    const flight = strikeFlight(from, to, radii, { peakY: 6 })
    const points = arcPoints(flight.stop, flight.apex, 400)
    const highest = Math.min(...points.map((point) => point.y))
    near(Math.round(highest * 1000) / 1000, Math.round((6 - from.y) * 1000) / 1000)
    assert.ok(points.at(-1).y > highest)
    assert.deepEqual(points.at(-1), flight.stop)
  })

  it('also peaks where asked over level ground', () => {
    const flight = strikeFlight({ x: 0, y: 50 }, { x: 200, y: 50 }, radii, { peakY: 20 })
    near(flight.apex.y, -30)
  })

  it('keeps the low arc when the peak is not above both ends', () => {
    const low = strikeFlight(from, to, radii)
    assert.deepEqual(strikeFlight(from, to, radii, { peakY: 40 }), low)
  })
})

describe('a thrown flight leaves steeply', () => {
  it('climbs most of the way to its peak in the first fifth of the way across', () => {
    const from = { x: 640, y: 67 }
    const flight = strikeFlight(from, { x: 145, y: 20 }, radii, { peakY: 6 })
    const points = arcPoints(flight.stop, flight.apex, 400)
    const fifthAcross = points.find((point) => point.x <= flight.stop.x / 5)
    assert.ok(fifthAcross.y < (6 - from.y) * 0.75)
  })
})
