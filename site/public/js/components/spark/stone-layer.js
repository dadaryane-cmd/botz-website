/**
 * One layer over the whole page for what flies outside the theme switch: the switch's stone on
 * its way to the logo, and the sparks of a strike. It is fixed, empty most of the time and never
 * catches a click; the theme's reveal keeps it live, so nothing in it freezes during the reveal
 * (css/base/theme-transition.css). Made on first use, then kept.
 */
import { h } from '../../lib/dom.js'

let layer = null

export function stoneLayer() {
  if (!layer?.isConnected) {
    layer = h('div', { class: 'stone-layer', 'aria-hidden': 'true' })
    document.body.append(layer)
  }
  return layer
}
