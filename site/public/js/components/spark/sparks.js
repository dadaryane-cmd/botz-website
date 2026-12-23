/**
 * A strike's ring and spray of sparks at a point on the screen (viewport px), drawn in the live
 * layer (lib/live-layer.js). Flat and sharp like the logo, never soft glows: a thin ring opens
 * from the point, and short streaks fly in falling curves (spark-burst.js), bounce off the
 * header's bottom edge and cool as they go: white-hot, yellow, orange, red. Each burst removes
 * itself when done. Callers check for reduced motion first.
 */
import { h } from '../../lib/dom.js'
import { liveLayer } from '../../lib/live-layer.js'
import { firstLanding, sparkTrails } from './spark-burst.js'

const RING_MS = 320

/** The colours a spark cools through, evenly over its life (the streak is drawn in its colour). */
const COOLING = ['#fff3c4', '#ffd23f', '#ff9a1f', '#e8461f', '#c42d22']

/** It burns at full strength until this share of its life, then dims away. */
const FADE_FROM = 0.65

/** The streak's length follows its speed, never shorter than this share. */
const MIN_STREAK = 0.35

/**
 * `floorY`: where sparks bounce (viewport px), e.g. the header's bottom edge. `flash`: false for
 * a spark or two with no ring (the stone's idle glint). `ranges`: see sparkTrails. Returns where
 * and when the first spark lands on the floor ({ x } viewport px, `ms` from now), or null.
 */
export function throwSparks(count, point, { floorY, flash = true, ranges } = {}) {
  const burst = h('span', { class: 'spark-burst', style: `left: ${point.x}px; top: ${point.y}px` })
  liveLayer().append(burst)

  const animations = []
  if (flash) {
    const ring = h('span', { class: 'spark-ring' })
    burst.append(ring)
    animations.push(
      ring.animate(
        [
          { transform: 'scale(0.3)', opacity: 1 },
          { transform: 'scale(1.5)', opacity: 0 },
        ],
        { duration: RING_MS, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)', fill: 'forwards' },
      ),
    )
  }

  const floor = floorY == null ? null : floorY - point.y
  const trails = sparkTrails(count, Math.random, { floor, ranges })
  for (const trail of trails) {
    const spark = h('span', { class: 'spark', style: `width: ${trail.length}px` })
    burst.append(spark)
    animations.push(
      spark.animate(sparkFrames(trail), {
        duration: trail.duration,
        delay: trail.delay,
        // The path already speeds and slows like a real spark: play it as it is.
        easing: 'linear',
        fill: 'backwards',
      }),
    )
  }

  // Gone once every spark has burnt out (or was cancelled).
  Promise.allSettled(animations.map((animation) => animation.finished)).then(() => burst.remove())

  const landing = firstLanding(trails)
  return landing && { x: point.x + landing.x, ms: landing.ms }
}

/** One keyframe per point of its path: where it is, which way it heads, its colour and glow. */
function sparkFrames(trail) {
  const last = trail.points.length - 1
  return trail.points.map((point, i) => {
    const t = i / last
    const streak = MIN_STREAK + (1 - MIN_STREAK) * Math.min(1, point.pace)
    const colour = COOLING[Math.min(COOLING.length - 1, Math.round(t * (COOLING.length - 1)))]
    return {
      offset: t,
      transform: `translate(${point.x}px, ${point.y}px) rotate(${point.angle}deg) scaleX(${streak.toFixed(2)})`,
      color: colour,
      opacity: t <= FADE_FROM ? 1 : (1 - t) / (1 - FADE_FROM),
    }
  })
}
