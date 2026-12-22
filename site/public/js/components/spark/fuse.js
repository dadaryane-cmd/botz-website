/**
 * The header's line as a fuse: lit at one point, a line of colour runs from there to both edges
 * of the screen along the header's bottom edge; then the new theme opens from it (lib/theme.js).
 * Drawn in the live layer (lib/live-layer.js), so it keeps moving while the page is a snapshot.
 * Only transforms and opacity are animated. Callers check for reduced motion first.
 */
import { h } from '../../lib/dom.js'
import { liveLayer } from '../../lib/live-layer.js'
import { fuseHalves } from './fuse-run.js'

const FUSE = { easing: 'cubic-bezier(0.3, 0, 0.3, 1)', fadeMs: 220 }

/**
 * Light the line `y` (viewport px) at `x`, running to both edges in `kind`'s colour ('on': the
 * fire in the dark, 'off': the dark on a light page; spark-toggle.css). Returns `lit` (a promise:
 * it has reached both edges) and `fadeAway()`, which lets it go once the new theme has opened.
 */
export function lightFuse({ x, y, kind }) {
  const halves = fuseHalves(x, innerWidth)
  const lines = halves.map(({ from, length, origin }) =>
    h('span', {
      class: `theme-fuse is-${kind}`,
      style: `left: ${from}px; top: ${y}px; width: ${length}px; transform-origin: ${origin}`,
    }),
  )
  liveLayer().append(...lines)

  const runs = lines.map((line, i) =>
    line.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], {
      duration: halves[i].ms,
      easing: FUSE.easing,
      fill: 'forwards',
    }),
  )
  const lit = Promise.allSettled(runs.map((run) => run.finished))

  function fadeAway() {
    const fades = lines.map((line) =>
      line.animate([{ opacity: 1 }, { opacity: 0 }], { duration: FUSE.fadeMs, fill: 'forwards' }),
    )
    Promise.allSettled(fades.map((fade) => fade.finished)).then(() => {
      lines.forEach((line) => line.remove())
    })
  }

  return { lit, fadeAway }
}
