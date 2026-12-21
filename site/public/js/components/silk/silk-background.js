/**
 * Moving red silk behind the home hero.
 *
 * Layers, from first paint to best available: a CSS poster image → a live WebGL canvas (without
 * WebGL, or without a graphics card, the poster stays). The animation pauses while the hero is
 * off-screen or the tab is hidden, calms as the visitor scrolls, drifts slightly toward the
 * mouse, and shows a single still frame when reduced motion is preferred.
 */
import { prefersReducedMotion } from '../../lib/animation.js'
import { h } from '../../lib/dom.js'
import { getTheme, isThemeChanging } from '../../lib/theme.js'
import { FRAGMENT_SHADER, VERTEX_SHADER } from './shaders.js'

const TUNING = {
  /** Animation speed (1 = slow, like cloth in a light breeze). */
  speed: 1,
  /** How high the silk reaches on the right, as a share of the hero: beside the title, under the
   * copy. Heroes narrower than `narrowWidth` (their copy spans the width) get a strip below it,
   * with its own poster (hero.css, js/head.js). */
  height: 0.85,
  narrowHeight: 0.28,
  narrowWidth: 1000,
  /** How strongly the folds bend (0.5 straight – 1.6 crumpled). */
  folds: 1,
  /** Max sideways drift toward the cursor and how fast it follows. */
  maxPull: 0.15,
  pullEase: 0.03,
  /** Silk's sheen and hem need full sharpness (at half resolution they looked blurry). Pixel
   * density counts up to `maxPixelRatio`: beyond it the difference is hard to see but costly. */
  renderScale: 1,
  maxPixelRatio: 1.5,
  maxRenderWidth: 2560,
  /** Shader time used for the poster image and the reduced-motion still frame. */
  stillTime: 14,
  /** Scrolling this share of the hero's height slows the silk down by `scrollCalm`. */
  calmDistance: 0.85,
  scrollCalm: 0.6,
  /** Longest step between frames (s), so a paused tab does not make the silk jump. */
  maxFrameStep: 0.05,
}

export function renderSilkBackground() {
  const canvas = h('canvas', { class: 'silk-canvas' })
  const layer = h(
    'div',
    { class: 'silk-background', 'data-mode': 'poster', 'aria-hidden': 'true' },
    canvas,
  )

  const gl = webGlContext(canvas)
  if (!gl) return layer
  // Without a graphics card the processor would draw every frame and slow the whole page down
  // (also in speed tests such as PageSpeed Insights): keep the still picture instead.
  if (drawsWithoutGraphicsCard(gl)) {
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return layer
  }
  const silk = createWebGlSilk(gl, canvas, layer)
  if (silk) {
    layer.dataset.mode = 'webgl'
    silk.start()
  }
  return layer
}

function webGlContext(canvas) {
  try {
    return canvas.getContext('webgl', {
      premultipliedAlpha: true,
      alpha: true,
      antialias: false,
      powerPreference: 'low-power',
    })
  } catch {
    return null
  }
}

/** True when WebGL is rendered in software (SwiftShader, llvmpipe…), not by a graphics card. */
function drawsWithoutGraphicsCard(gl) {
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const renderer = info
    ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
    : gl.getParameter(gl.RENDERER)
  return /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(renderer))
}

/** Compile the shaders and return `{ start }`, or null when they do not compile. */
function createWebGlSilk(gl, canvas, layer) {
  try {
    const program = linkProgram(gl)
    gl.useProgram(program)
    // One oversized triangle covers the whole canvas.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const position = gl.getAttribLocation(program, 'aPos')
    gl.enableVertexAttribArray(position)
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0)
    return animate(gl, program, canvas, layer)
  } catch {
    return null
  }
}

function linkProgram(gl) {
  const compile = (type, source) => {
    const shader = gl.createShader(type)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      throw new Error(gl.getShaderInfoLog(shader))
    }
    return shader
  }
  const program = gl.createProgram()
  gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX_SHADER))
  gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT_SHADER))
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program))
  }
  return program
}

function animate(gl, program, canvas, layer) {
  const uniform = Object.fromEntries(
    ['uRes', 'uTime', 'uPull', 'uHeight', 'uFolds', 'uLight'].map((name) => [
      name,
      gl.getUniformLocation(program, name),
    ]),
  )
  const state = {
    time: TUNING.stillTime,
    pull: 0,
    pullTarget: 0,
    visible: true,
    mounted: false,
    destroyed: false,
    last: 0,
    frame: 0,
    /** The theme of the last frame drawn (only the light theme casts a shadow under the hem). */
    drawnTheme: null,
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

  function resize() {
    const { width, height } = layer.getBoundingClientRect()
    const scale = Math.min(
      TUNING.renderScale * Math.min(window.devicePixelRatio || 1, TUNING.maxPixelRatio),
      TUNING.maxRenderWidth / Math.max(width, 1),
    )
    const pixelWidth = Math.max(1, Math.round(width * scale))
    const pixelHeight = Math.max(1, Math.round(height * scale))
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth
      canvas.height = pixelHeight
      gl.viewport(0, 0, pixelWidth, pixelHeight)
    }
  }

  /** 0 at the top of the page, 1 once the hero has mostly scrolled away. */
  const scrollProgress = () =>
    Math.min(1, Math.max(0, window.scrollY / ((layer.offsetHeight || 1) * TUNING.calmDistance)))

  const silkHeight = () =>
    layer.offsetWidth < TUNING.narrowWidth ? TUNING.narrowHeight : TUNING.height

  function draw() {
    gl.uniform2f(uniform.uRes, canvas.width, canvas.height)
    gl.uniform1f(uniform.uTime, state.time)
    gl.uniform1f(uniform.uPull, state.pull)
    gl.uniform1f(uniform.uHeight, silkHeight())
    gl.uniform1f(uniform.uFolds, TUNING.folds)
    state.drawnTheme = getTheme()
    gl.uniform1f(uniform.uLight, state.drawnTheme === 'light' ? 1 : 0)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  function tick(now) {
    // The hero is rebuilt when the language changes: stop and free the old canvas.
    if (isRemoved()) {
      destroy()
      return
    }
    if (layer.isConnected && !state.mounted) {
      state.mounted = true
      resize()
    }
    const elapsed = Math.min(TUNING.maxFrameStep, (now - state.last) / 1000)
    state.last = now
    // While the theme changes, one frame in the new theme is enough: the silk holds still so the
    // light spreading from the bulb has the graphics card to itself.
    if (holdForThemeChange()) {
      state.frame = requestAnimationFrame(tick)
      return
    }
    state.time += elapsed * TUNING.speed * (1 - TUNING.scrollCalm * scrollProgress())
    state.pull += (state.pullTarget - state.pull) * TUNING.pullEase
    draw()
    if (state.visible) state.frame = requestAnimationFrame(tick)
  }

  const holdForThemeChange = () => isThemeChanging() && state.drawnTheme === getTheme()

  function stillFrame() {
    state.time = TUNING.stillTime
    draw()
  }

  function start() {
    cancelAnimationFrame(state.frame)
    if (prefersReducedMotion()) {
      requestAnimationFrame(() => {
        resize()
        stillFrame()
      })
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
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }

  const resizeObserver = new ResizeObserver(() => {
    resize()
    if (prefersReducedMotion()) stillFrame()
  })
  resizeObserver.observe(layer)
  cleanups.push(() => resizeObserver.disconnect())

  const intersectionObserver = new IntersectionObserver(([entry]) =>
    setVisible(entry.isIntersecting && !document.hidden),
  )
  intersectionObserver.observe(layer)
  cleanups.push(() => intersectionObserver.disconnect())

  listen(document, 'visibilitychange', () => setVisible(!document.hidden))
  if (window.matchMedia('(pointer: fine)').matches) {
    listen(
      window,
      'pointermove',
      (event) => {
        if (event.pointerType !== 'mouse') return
        const { left, width } = layer.getBoundingClientRect()
        const offset = (event.clientX - left) / width - 0.5
        state.pullTarget = Math.max(-1, Math.min(1, offset * 2)) * TUNING.maxPull
      },
      { passive: true },
    )
    listen(document, 'pointerleave', () => {
      state.pullTarget = 0
    })
  }

  return { start }
}
