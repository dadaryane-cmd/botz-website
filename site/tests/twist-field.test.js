import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  envelope,
  freeAreas,
  gridPoints,
  pickSpot,
  twistPoint,
} from '../public/js/components/dots/twist-field.js'

describe('twist field', () => {
  it('fills the area with an evenly spaced grid, centred', () => {
    const points = gridPoints(100, 50, 20)
    assert.equal(points.length, 6 * 3)
    assert.deepEqual(points[0], { x: 0, y: 5 })
    assert.deepEqual(points.at(-1), { x: 100, y: 45 })
  })

  it('winds a twist up and back down to nothing', () => {
    assert.equal(envelope(0), 0)
    assert.equal(envelope(1), 0)
    assert.equal(envelope(0.5), 1)
    assert.ok(envelope(0.25) > 0 && envelope(0.25) < 1)
  })

  it('leaves dots outside every twist where they are', () => {
    const twist = { x: 0, y: 0, radius: 50, angle: 2 }
    assert.deepEqual(twistPoint({ x: 80, y: 0 }, [twist]), { x: 80, y: 0, influence: 0 })
    assert.deepEqual(twistPoint({ x: 10, y: 0 }, [{ ...twist, angle: 0 }]), {
      x: 10,
      y: 0,
      influence: 0,
    })
  })

  it('turns dots around the centre, more near it, without moving them closer or further', () => {
    const twist = { x: 0, y: 0, radius: 100, angle: 2 }
    const near = twistPoint({ x: 20, y: 0 }, [twist])
    const far = twistPoint({ x: 80, y: 0 }, [twist])
    assert.ok(Math.abs(Math.hypot(near.x, near.y) - 20) < 1e-9)
    assert.ok(Math.atan2(near.y, near.x) > Math.atan2(far.y, far.x))
    assert.ok(near.influence > far.influence)
    assert.ok(near.influence <= 1)
  })

  it('starts twists beside and below the copy, leaving out the parts with no room', () => {
    assert.deepEqual(freeAreas(1000, 800, { right: 600, bottom: 500 }, 40), [
      { left: 640, top: 40, right: 960, bottom: 760 },
      { left: 40, top: 540, right: 960, bottom: 760 },
    ])
    // A phone: the copy spans the width, so only the part below it is left.
    assert.deepEqual(freeAreas(390, 700, { right: 370, bottom: 540 }, 40), [
      { left: 40, top: 580, right: 350, bottom: 660 },
    ])
    // No room at all: anywhere in the hero.
    assert.deepEqual(freeAreas(390, 560, { right: 390, bottom: 560 }, 40), [
      { left: 0, top: 0, right: 390, bottom: 560 },
    ])
  })

  it('picks a spot inside one of the areas', () => {
    const areas = [
      { left: 0, top: 0, right: 10, bottom: 10 },
      { left: 100, top: 100, right: 200, bottom: 200 },
    ]
    assert.deepEqual(
      pickSpot(areas, () => 0),
      { x: 0, y: 0 },
    )
    // The larger area takes almost every pick.
    assert.deepEqual(
      pickSpot(areas, () => 0.5),
      { x: 150, y: 150 },
    )
  })
})
