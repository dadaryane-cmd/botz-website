/**
 * The home hero's background: a calm grid of the logo's dot that now and then twists into a
 * swirl and settles back (the maths is in twist-field.js). Twists start on their own beside or
 * below the copy, and the mouse twists the grid where it moves.
 *
 * Drawn on a 2D canvas. The animation pauses while the hero is off-screen or the tab is hidden,
 * and with reduced motion one still twist is drawn instead.
 */
import { prefersReducedMotion } from '../../lib/animation.js'
import { h } from '../../lib/dom.js'
import { getTheme } from '../../lib/theme.js'
import { envelope, freeAreas, gridPoints, pickSpot, twistPoint } from './twist-field.js'

const TUNING = {
  /** Space between dots (px); heroes narrower than `narrowWidth` get a finer grid. */
  spacing: 28,
  narrowSpacing: 22,
  narrowWidth: 760,
  /** Dot radius (px), and how much larger a fully twisted dot grows. */
  dotRadius: 1.6,
  twistGrowth: 1.4,
  /** A twist starts on its own every `gap` seconds and takes `duration` to wind and unwind. */
  gap: 2.6,
  duration: 3.6,
  /** Its radius (px, scaled down on narrow heroes) and largest turn (radians). */
  minRadius: 150,
  maxRadius: 240,
  minAngle: 1.8,
  maxAngle: 2.8,
  /** Room kept between a twist's centre and the copy or the hero's edge (px). */
  margin: 80,
  /** The mouse twist: its radius, how far each pixel the mouse moves turns it, and its limit. */
  pointerRadius: 170,
  pointerTurn: 0.006,
  maxPointerAngle: 2.2,
  /** Per frame: how fast it follows the mouse, and how much of its turn it keeps when still. */
  pointerFollow: 0.18,
  pointerHold: 0.93,
  /** Longest step between frames (s), so a paused tab does not make the twists jump. */
  maxFrameStep: 0.05,
  /** Pixel density beyond this is not worth drawing for dots this small. */
  maxPixelRatio: 2,
}

/** The brand's colours (css/base/tokens.css): charcoal or white dots, twisting into red. */
const COLOURS = {
  light: { grid: 'rgb(30 34 37 / 0.24)', twist: '#931c16' },
  dark: { grid: 'rgb(255 255 255 / 0.2)', twist: '#e0473b' },
}

/** `text` is the hero's copy: twists start on their own only where it is not. */
export function renderDotTwist(text) {
  const canvas = h('canvas', { class: 'dot-twist-canvas' })
  const layer = h('div', { class: 'dot-twist', 'aria-hidden': 'true' }, canvas)
  const context = canvas.getContext('2d')
  if (context) animate({ layer, canvas, context, text })
  return layer
}

function animate({ layer, canvas, context, text }) {
  const state = {
    width: 0,
    height: 0,
    points: [],
    areas: [],
    time: 0,
    nextTwist: 0.6,
    twists: [],
    pointer: { x: 0, y: 0, targetX: 0, targetY: 0, angle: 0, targetAngle: 0, seen: false },
    last: 0,
    frame: 0,
    visible: true,
    mounted: false,
    destroyed: false,
    drawnStill: false,
  }
  const cleanups = []
  const isRemoved = () => state.mounted && !layer.isConnected
  /** Event listener that tears everything down once the hero has been removed from the page. */
  const listen = (target, type, handler, options) => {
    const guarded = (event) => {
      if (isRemoved()) destroy()
      else handler(event)
    }
    target.addEventListener(type, guarded, options)
    cleanups.push(() => target.removeEventListener(type, guarded, options))
  }

  function measure() {
    const box = layer.getBoundingClientRect()
    state.width = box.width
    state.height = box.height
    const ratio = Math.min(window.devicePixelRatio || 1, TUNING.maxPixelRatio)
    canvas.width = Math.max(1, Math.round(box.width * ratio))
    canvas.height = Math.max(1, Math.round(box.height * ratio))
    context.setTransform(ratio, 0, 0, ratio, 0, 0)
    const narrow = box.width < TUNING.narrowWidth
    state.points = gridPoints(box.width, box.height, narrow ? TUNING.narrowSpacing : TUNING.spacing)
    state.areas = freeAreas(box.width, box.height, textBox(box), TUNING.margin)
  }

  /** The box around the copy's words and buttons (not its full-width block), hero-relative. */
  function textBox(hero) {
    const range = document.createRange()
    range.selectNodeContents(text)
    const box = range.getBoundingClientRect()
    return { right: box.right - hero.left, bottom: box.bottom - hero.top }
  }

  const sizeScale = () => (state.width < TUNING.narrowWidth ? 0.7 : 1)

  function startTwist() {
    const spot = pickSpot(state.areas, Math.random)
    const between = (low, high) => low + Math.random() * (high - low)
    state.twists.push({
      ...spot,
      start: state.time,
      radius: between(TUNING.minRadius, TUNING.maxRadius) * sizeScale(),
      maxAngle: between(TUNING.minAngle, TUNING.maxAngle) * (Math.random() < 0.5 ? -1 : 1),
    })
  }

  /** The twists as they are now: their current turn, the finished ones dropped. */
  function currentTwists() {
    state.twists = state.twists.filter((twist) => state.time - twist.start < TUNING.duration)
    const twists = state.twists.map((twist) => ({
      x: twist.x,
      y: twist.y,
      radius: twist.radius,
      angle: twist.maxAngle * envelope((state.time - twist.start) / TUNING.duration),
    }))
    const { pointer } = state
    if (Math.abs(pointer.angle) > 0.002) {
      twists.push({
        x: pointer.x,
        y: pointer.y,
        radius: TUNING.pointerRadius,
        angle: pointer.angle,
      })
    }
    return twists
  }

  function draw(twists) {
    const colours = COLOURS[getTheme()]
    context.clearRect(0, 0, state.width, state.height)
    const twisted = []
    context.fillStyle = colours.grid
    context.beginPath()
    for (const point of state.points) {
      const placed = twists.length > 0 ? twistPoint(point, twists) : { ...point, influence: 0 }
      if (placed.influence > 0.02) twisted.push(placed)
      else dot(placed, TUNING.dotRadius)
    }
    context.fill()
    // Twisted dots turn red and grow with the twist's strength.
    context.fillStyle = colours.twist
    for (const placed of twisted) {
      context.globalAlpha = Math.min(1, 0.25 + placed.influence)
      context.beginPath()
      dot(placed, TUNING.dotRadius * (1 + TUNING.twistGrowth * placed.influence))
      context.fill()
    }
    context.globalAlpha = 1
  }

  function dot({ x, y }, radius) {
    context.moveTo(x + radius, y)
    context.arc(x, y, radius, 0, Math.PI * 2)
  }

  function tick(now) {
    // The hero is rebuilt when the language changes: stop and free the old canvas.
    if (isRemoved()) {
      destroy()
      return
    }
    if (layer.isConnected && !state.mounted) {
      state.mounted = true
      measure()
    }
    const elapsed = Math.min(TUNING.maxFrameStep, (now - state.last) / 1000)
    state.last = now
    state.time += elapsed
    if (state.time >= state.nextTwist) {
      startTwist()
      state.nextTwist = state.time + TUNING.gap
    }
    followPointer()
    draw(currentTwists())
    if (state.visible) state.frame = requestAnimationFrame(tick)
  }

  function followPointer() {
    const { pointer } = state
    pointer.x += (pointer.targetX - pointer.x) * TUNING.pointerFollow
    pointer.y += (pointer.targetY - pointer.y) * TUNING.pointerFollow
    pointer.angle += (pointer.targetAngle - pointer.angle) * TUNING.pointerFollow
    pointer.targetAngle *= TUNING.pointerHold
  }

  /** Reduced motion: the grid with one twist held at its fullest, so the idea still shows. */
  function drawStill() {
    measure()
    const spot = pickSpot(state.areas, () => 0.5)
    draw([{ ...spot, radius: TUNING.maxRadius * sizeScale(), angle: TUNING.maxAngle }])
    state.drawnStill = true
  }

  function start() {
    cancelAnimationFrame(state.frame)
    if (prefersReducedMotion()) {
      requestAnimationFrame(drawStill)
      return
    }
    state.last = performance.now()
    state.frame = requestAnimationFrame(tick)
  }

  function setVisible(visible) {
    if (isRemoved()) {
      destroy()
      return
    }
    state.visible = visible
    if (visible) start()
    else cancelAnimationFrame(state.frame)
  }

  function destroy() {
    if (state.destroyed) return
    state.destroyed = true
    cancelAnimationFrame(state.frame)
    cleanups.forEach((cleanup) => cleanup())
  }

  const resizeObserver = new ResizeObserver(() => {
    measure()
    if (prefersReducedMotion()) drawStill()
  })
  resizeObserver.observe(layer)
  cleanups.push(() => resizeObserver.disconnect())

  const intersectionObserver = new IntersectionObserver(([entry]) =>
    setVisible(entry.isIntersecting && !document.hidden),
  )
  intersectionObserver.observe(layer)
  cleanups.push(() => intersectionObserver.disconnect())

  listen(document, 'visibilitychange', () => setVisible(!document.hidden))
  // The still frame follows the theme (the lamp switches it without reloading).
  const themeObserver = new MutationObserver(() => {
    if (state.drawnStill) drawStill()
  })
  themeObserver.observe(document.documentElement, { attributeFilter: ['data-theme'] })
  cleanups.push(() => themeObserver.disconnect())

  if (window.matchMedia('(pointer: fine)').matches && !prefersReducedMotion()) {
    listen(window, 'pointermove', (event) => movePointer(event), { passive: true })
  }

  function movePointer(event) {
    if (event.pointerType !== 'mouse') return
    const { pointer } = state
    const box = layer.getBoundingClientRect()
    const x = event.clientX - box.left
    const y = event.clientY - box.top
    if (pointer.seen) {
      const moved = Math.hypot(x - pointer.targetX, y - pointer.targetY)
      const angle = pointer.targetAngle + moved * TUNING.pointerTurn
      pointer.targetAngle = Math.min(TUNING.maxPointerAngle, angle)
    } else {
      pointer.x = x
      pointer.y = y
      pointer.seen = true
    }
    pointer.targetX = x
    pointer.targetY = y
  }

  start()
}
