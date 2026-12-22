/**
 * Keep a stone looking as it does now while the theme changes under it: shown live during the
 * theme's reveal, it would otherwise take the new theme's colours at once, before the new theme
 * has reached it. `release()` lets it follow the theme again.
 */
export function holdLook(element) {
  const look = getComputedStyle(element)
  element.style.backgroundColor = look.backgroundColor
  element.style.backgroundImage = look.backgroundImage
  return function release() {
    element.style.removeProperty('background-color')
    element.style.removeProperty('background-image')
  }
}
