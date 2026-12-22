/**
 * A strike's flash and spray of sparks at a point on the screen (viewport px), drawn in the
 * page-wide stone layer. Each spark, and the burst itself, removes itself when done.
 * Callers check for reduced motion first.
 */
import { h } from '../../lib/dom.js'
import { sparkTrails } from './spark-burst.js'
import { stoneLayer } from './stone-layer.js'

const FLASH_MS = 380

export function throwSparks(count, point) {
  const burst = h('span', { class: 'spark-burst', style: `left: ${point.x}px; top: ${point.y}px` })
  stoneLayer().append(burst)

  const flash = h('span', { class: 'spark-flash' })
  burst.append(flash)
  const animations = [
    flash.animate(
      [
        { transform: 'scale(0.2)', opacity: 1 },
        { transform: 'scale(1.6)', opacity: 0 },
      ],
      { duration: FLASH_MS, easing: 'ease-out' },
    ),
  ]

  for (const trail of sparkTrails(count)) {
    const spark = h('span', { class: 'spark', style: `width: ${trail.length}px` })
    burst.append(spark)
    const turn = `rotate(${trail.angle}deg)`
    animations.push(
      spark.animate(
        [
          { transform: `translate(0, 0) ${turn} scaleX(0.3)`, opacity: 1 },
          {
            offset: 0.4,
            transform: `translate(${trail.x * 0.6}px, ${trail.y * 0.45}px) ${turn}`,
            opacity: 1,
          },
          { transform: `translate(${trail.x}px, ${trail.y}px) ${turn} scaleX(0.4)`, opacity: 0 },
        ],
        {
          duration: trail.duration,
          delay: trail.delay,
          easing: 'cubic-bezier(0.2, 0.7, 0.4, 1)',
          fill: 'backwards',
        },
      ),
    )
  }

  // Gone once every spark has burnt out (or was cancelled).
  Promise.allSettled(animations.map((animation) => animation.finished)).then(() => burst.remove())
}
