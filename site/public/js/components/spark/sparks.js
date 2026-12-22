/**
 * A strike's flash and spray of sparks at a point on the screen (viewport px), drawn in the live
 * layer (lib/live-layer.js). The sparks fly in falling curves (spark-burst.js), bounce off the
 * header's bottom edge, and cool as they go: white-hot, yellow, orange, a dull red. Each burst
 * removes itself when done. Callers check for reduced motion first.
 */
import { h } from '../../lib/dom.js'
import { liveLayer } from '../../lib/live-layer.js'
import { sparkTrails } from './spark-burst.js'

const FLASH_MS = 380

/** The colours a spark cools through, evenly over its life (the streak is drawn in its colour). */
const COOLING = ['#fffbe8', '#ffe27a', '#ffad33', '#f26a0f', '#b3240d']

/** It burns at full strength until this share of its life, then dims away. */
const FADE_FROM = 0.65

/** The streak's length follows its speed, never shorter than this share. */
const MIN_STREAK = 0.35

/**
 * `floorY`: where sparks bounce (viewport px), e.g. the header's bottom edge. `flash`: false for
 * a spark or two with no flash (the stone's idle glint).
 */
export function throwSparks(count, point, { floorY, flash = true } = {}) {
  const burst = h('span', { class: 'spark-burst', style: `left: ${point.x}px; top: ${point.y}px` })
  liveLayer().append(burst)

  const animations = []
  if (flash) {
    const light = h('span', { class: 'spark-flash' })
    burst.append(light)
    animations.push(
      light.animate(
        [
          { transform: 'scale(0.2)', opacity: 1 },
          { transform: 'scale(1.6)', opacity: 0 },
        ],
        { duration: FLASH_MS, easing: 'ease-out' },
      ),
    )
  }

  const floor = floorY == null ? null : floorY - point.y
  for (const trail of sparkTrails(count, Math.random, { floor })) {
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
