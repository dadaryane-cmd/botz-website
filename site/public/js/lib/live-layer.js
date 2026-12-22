/**
 * One layer over the whole page for what moves while the theme changes: the switch's stone on
 * its way to the logo, the sparks of a strike and the glowing edge of the spreading light. It is
 * fixed, empty most of the time and never catches a click. The theme's reveal shows it live, so
 * nothing in it freezes while the rest of the page is a snapshot
 * (css/base/theme-transition.css). Made on first use, then kept.
 */
import { h } from './dom.js'

let layer = null

export function liveLayer() {
  if (!layer?.isConnected) {
    layer = h('div', { class: 'live-layer', 'aria-hidden': 'true' })
    document.body.append(layer)
  }
  return layer
}
