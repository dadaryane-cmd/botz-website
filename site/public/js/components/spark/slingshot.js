/**
 * Slingshot, for fingers (and pens), where there is no mouse to aim with: press and hold the
 * theme switch and the aim arc appears; drag and the stone rolls back along the ground a little,
 * away from the logo, like a stone pulled back in a sling; let go and it is thrown. A quick tap still just switches (the
 * button's own click), and moving the finger before the hold scrolls the page as usual.
 */
import { prefersReducedMotion } from '../../lib/animation.js'

const SLING = {
  /** How long a press must last to aim (a tap is shorter). */
  holdMs: 220,
  /** How far the stone rolls back with the finger (px). */
  maxPullPx: 8,
  /** A click that follows a throw or a swipe is the same press: it is ignored for this long. */
  clickAfterMs: 500,
  /** A finger that moves this far before the hold is scrolling, not aiming (px). */
  swipePx: 10,
}

/**
 * Add the slingshot to the switch `button`; `pulled` is what rolls back (the stone and its
 * shadow; the logo is to its left). `canAim()` says whether a throw may start now; `aim()` shows
 * the arc and returns a function that hides it; `release()` throws (switches the theme).
 */
export function addSlingshot(button, pulled, { canAim, aim, release }) {
  let press = null
  let hideAim = null
  let ignoreClickUntil = 0

  const isAiming = () => hideAim !== null

  function end() {
    clearTimeout(press?.timer)
    press = null
    hideAim?.()
    hideAim = null
    pulled.style.translate = ''
  }

  function onPointerDown(event) {
    if (event.pointerType === 'mouse' || !event.isPrimary || !canAim()) return
    end()
    const start = { x: event.clientX, y: event.clientY }
    const timer = setTimeout(() => startAiming(event.pointerId), SLING.holdMs)
    press = { start, timer }
  }

  function startAiming(pointerId) {
    if (!press || !canAim()) return
    // The finger's moves keep coming here even once it leaves the button.
    button.setPointerCapture(pointerId)
    hideAim = aim()
  }

  function onPointerMove(event) {
    if (press && !isAiming()) {
      checkForSwipe(event)
      return
    }
    if (!isAiming() || prefersReducedMotion()) return
    // Only to the right, away from the logo: on the ground, never into it.
    const drag = event.clientX - press.start.x
    const pull = Math.min(Math.max(drag, 0), SLING.maxPullPx)
    pulled.style.translate = `${pull}px 0`
  }

  /** Moving before the hold is a swipe: no aiming, and no switch when the finger lifts. */
  function checkForSwipe(event) {
    const moved = Math.hypot(event.clientX - press.start.x, event.clientY - press.start.y)
    if (moved < SLING.swipePx) return
    end()
    ignoreClickUntil = performance.now() + SLING.clickAfterMs
  }

  function onPointerUp() {
    if (!isAiming()) {
      // A tap: the button's click switches.
      end()
      return
    }
    end()
    ignoreClickUntil = performance.now() + SLING.clickAfterMs
    release()
  }

  /** Aiming, the finger must not scroll the page. */
  function onTouchMove(event) {
    if (isAiming()) event.preventDefault()
  }

  /** The click that the browser sends after a throw is the same press. */
  function onClickCapture(event) {
    if (performance.now() > ignoreClickUntil) return
    ignoreClickUntil = 0
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  button.addEventListener('pointerdown', onPointerDown)
  button.addEventListener('pointermove', onPointerMove)
  button.addEventListener('pointerup', onPointerUp)
  // The browser took the touch over (to scroll), or the capture ended: no throw.
  button.addEventListener('pointercancel', end)
  button.addEventListener('lostpointercapture', () => {
    if (press) end()
  })
  button.addEventListener('touchmove', onTouchMove, { passive: false })
  // A long press would otherwise open the phone's menu for the button.
  button.addEventListener('contextmenu', (event) => {
    if (press) event.preventDefault()
  })
  button.addEventListener('click', onClickCapture, { capture: true })
}
