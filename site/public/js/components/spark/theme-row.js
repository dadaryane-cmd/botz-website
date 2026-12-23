/**
 * The phone menu's row for the theme switch: the two stones and what striking them does
 * ("Strike the stones", "Switch to dark mode"). On phones there is no hover to explain the
 * header's dots, so the menu spells it out. Tapping the row strikes the stones in the header,
 * which stay in view above the menu.
 */
import { h } from '../../lib/dom.js'
import { ui } from '../../lib/i18n.js'
import { getTheme } from '../../lib/theme.js'

const actionText = (theme) => ui('common', theme === 'light' ? 'switchToDark' : 'switchToLight')

/** `onToggle` switches the theme; call `update(theme)` with the theme being switched to. */
export function renderThemeRow(onToggle) {
  const action = h('span', { class: 'nav-theme-action' }, actionText(getTheme()))
  const element = h(
    'button',
    { type: 'button', class: 'nav-theme', onclick: onToggle },
    h(
      'span',
      { class: 'nav-theme-stones', 'aria-hidden': 'true' },
      h('span', { class: 'spark-dot' }),
      h('span', { class: 'spark-dot' }),
    ),
    h(
      'span',
      { class: 'nav-theme-text' },
      h('span', { class: 'nav-theme-title' }, ui('common', 'strikeStones')),
      action,
    ),
  )
  const update = (theme) => {
    action.textContent = actionText(theme)
  }
  return { element, update }
}
