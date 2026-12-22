import { LANGUAGE_LABELS, LANGUAGE_NAMES, LANGUAGES } from '../../config.js'
import { navigation, site } from '../../content/index.js'
import { h } from '../../lib/dom.js'
import { getLanguage, rememberLanguage, t, ui } from '../../lib/i18n.js'
import { phoneHref } from '../../lib/links.js'
import { currentFile, currentPageIn } from '../../lib/page.js'
import { headerLogo } from '../logo.js'
import { button } from '../sections/section.js'
import { renderSparkToggle } from '../spark/spark-toggle.js'
import { renderThemeRow } from '../spark/theme-row.js'
import { whatsappIcon, whatsappLinkAttributes } from '../whatsapp-link.js'

/** From this width the full navigation shows and the phone menu is not used (header.css). */
const WIDE_NAV_MIN_PX = 1120

const isWideScreen = () => window.matchMedia(`(min-width: ${WIDE_NAV_MIN_PX}px)`).matches

/**
 * Logo, navigation (with a "Services" submenu) and the offer button (a free audit), WhatsApp,
 * the language menu and the phone menu button, with the theme switch (a dot the logo's dot
 * strikes) in the middle. On phones the menu fills the screen and also holds a labelled theme
 * row, the languages and call / WhatsApp buttons.
 */
export function renderHeader(header) {
  // The logo's dot is the second stone: the theme switch's stone flies to strike it.
  const logo = headerLogo()
  // The theme switch and its labelled row in the phone menu, kept in step.
  const themeRow = renderThemeRow(() => themeSwitch.toggle())
  const themeSwitch = renderSparkToggle({ onSwitch: themeRow.update, logoDot: logo.dot })

  // Wide screens: the pages in two halves, either side of the theme switch in the middle.
  const pages = navigation.header.map(navItem)
  const firstHalf = Math.ceil(pages.length / 2)

  const nav = h(
    'nav',
    { class: 'nav', id: 'site-nav', 'aria-label': ui('common', 'menu') },
    h('ul', { class: 'nav-links nav-links-start' }, pages.slice(0, firstHalf)),
    h(
      'div',
      { class: 'nav-end' },
      h('ul', { class: 'nav-links nav-links-end' }, pages.slice(firstHalf)),
      // The offer (a free audit): its note prefills the contact form's message.
      button(navigation.cta, { size: 'small' }),
    ),
    // Phone menu only (header.css): the theme row, languages and direct contact at the bottom.
    h(
      'div',
      { class: 'nav-extras' },
      themeRow.element,
      languageSwitch(),
      h(
        'div',
        { class: 'nav-contact' },
        h('a', { class: 'btn btn-secondary', href: phoneHref }, ui('contact', 'call')),
        h(
          'a',
          { class: 'btn btn-secondary', ...whatsappLinkAttributes() },
          ui('contact', 'whatsapp'),
        ),
      ),
    ),
  )

  const menuToggle = h(
    'button',
    {
      type: 'button',
      class: 'icon-button menu-toggle',
      'aria-controls': 'site-nav',
      'aria-expanded': 'false',
      'aria-label': ui('common', 'menu'),
      onclick: () => setMenuOpen(header, !header.classList.contains('is-open')),
    },
    h('span', { class: 'burger', 'aria-hidden': 'true' }),
  )

  setMenuOpen(header, false)
  header.replaceChildren(
    h(
      'div',
      { class: 'container container-wide header-bar' },
      // Both logos are rendered; CSS shows the one for the current theme, so a theme change
      // never re-renders the header (and never interrupts the switch's animation).
      h('a', { class: 'logo', href: 'index.html' }, logo.element),
      nav,
      // The switch is placed in the middle of the header by CSS (spark-toggle.css).
      h(
        'div',
        { class: 'header-tools' },
        whatsappLink(),
        languageMenu(),
        themeSwitch.element,
        menuToggle,
      ),
    ),
  )
}

/** Wide screens: WhatsApp at a glance beside the offer (phones have it in the bottom bar). */
const whatsappLink = () =>
  h(
    'a',
    {
      class: 'icon-button header-whatsapp',
      ...whatsappLinkAttributes(),
      'aria-label': `${ui('contact', 'whatsapp')} ${site.phoneDisplay}`,
      title: `${ui('contact', 'whatsapp')} ${site.phoneDisplay}`,
    },
    whatsappIcon(),
  )

/**
 * Wide screens: the language as one small button ("Eng ▾") that opens the three, each named
 * in its own language. A language is picked once, so it need not take the header's room.
 */
function languageMenu() {
  return h(
    'details',
    { class: 'language-menu' },
    h(
      'summary',
      { 'aria-label': `${ui('common', 'language')}: ${LANGUAGE_NAMES[getLanguage()]}` },
      LANGUAGE_LABELS[getLanguage()],
    ),
    h(
      'div',
      { class: 'language-menu-list' },
      LANGUAGES.map((language) => languageLink(language, LANGUAGE_NAMES[language])),
    ),
  )
}

/**
 * This page in `language` (mer-masin/, en/about/, ru/o-nas/): a real link, so search engines
 * find every language too. The choice is remembered for the next visit.
 */
const languageLink = (language, label) =>
  h(
    'a',
    {
      href: currentPageIn(language) + location.search + location.hash,
      hreflang: language,
      lang: language,
      'aria-current': language === getLanguage() ? 'true' : null,
      onclick: () => rememberLanguage(language),
    },
    label,
  )

/** Phone menu: the three languages side by side, each named in full (there is room there). */
const languageSwitch = () =>
  h(
    'div',
    { class: 'language-switch', role: 'group', 'aria-label': ui('common', 'language') },
    LANGUAGES.map((language) => languageLink(language, LANGUAGE_NAMES[language])),
  )

/* ---------- menu items ---------- */

const navLink = (link, className = null) =>
  h(
    'a',
    {
      class: className,
      href: link.href,
      'aria-current': link.href === currentFile() ? 'page' : null,
    },
    t(link.label),
  )

/** A link, or a group with a submenu when the item has `children`. */
function navItem(item, index) {
  if (item.children?.length) return navGroup(item, `nav-group-${index}`)
  return h('li', null, navLink(item))
}

/**
 * Wide screens: a button that opens a small dropdown. Phone menu: the group's name as a label
 * with its links always listed under it (header.css shows one or the other).
 */
function navGroup(item, id) {
  const isCurrent = item.children.some((child) => child.href === currentFile())

  // A mouse opens it on hover; touch and keyboard use the button. One state for both.
  let openedByHover = false
  const hover = (open) => (event) => {
    if (event.pointerType !== 'mouse' || !isWideScreen()) return
    openedByHover = open
    setGroupOpen(group, open)
  }
  // The click that usually follows a hover-open keeps it open instead of closing it.
  const toggle = () => {
    const isOpen = group.classList.contains('is-open')
    const keepOpen = openedByHover && isOpen
    openedByHover = false
    if (!keepOpen) setGroupOpen(group, !isOpen)
  }

  const group = h(
    'li',
    { class: 'nav-group', onpointerenter: hover(true), onpointerleave: hover(false) },
    h(
      'button',
      {
        type: 'button',
        class: isCurrent ? 'nav-group-toggle is-current' : 'nav-group-toggle',
        'aria-expanded': 'false',
        'aria-controls': id,
        onclick: toggle,
      },
      t(item.label),
    ),
    // Phone menu: the group's name links to its own page ("Services" to the overview) when it
    // has one, so the dropdown's link to that page is left out there (header.css).
    item.href
      ? navLink(item, 'nav-group-link')
      : h('span', { class: 'nav-group-label' }, t(item.label)),
    h(
      'ul',
      { class: 'nav-submenu', id },
      item.children.map((child) =>
        h('li', { class: child.href === item.href ? 'is-group-page' : null }, navLink(child)),
      ),
    ),
  )
  return group
}

function setGroupOpen(group, open) {
  group.classList.toggle('is-open', open)
  group.querySelector('.nav-group-toggle').setAttribute('aria-expanded', String(open))
}

/* ---------- open and close ---------- */

/** Open or close the phone menu; while it is open the page behind it does not scroll. */
function setMenuOpen(header, open) {
  header.classList.toggle('is-open', open)
  document.documentElement.classList.toggle('menu-open', open)
  header.querySelector('.menu-toggle')?.setAttribute('aria-expanded', String(open))
}

function closeGroups(header, except = null) {
  for (const group of header.querySelectorAll('.nav-group.is-open')) {
    if (group !== except) setGroupOpen(group, false)
  }
}

/** Close the language menu, unless the click was inside it (`except`). */
function closeLanguageMenu(header, except = null) {
  const menu = header.querySelector('.language-menu[open]')
  if (menu && menu !== except) menu.open = false
}

/** Escape: close the language menu and keep keyboard focus on its button. */
function dismissLanguageMenu(header) {
  const menu = header.querySelector('.language-menu[open]')
  if (!menu) return
  if (menu.contains(document.activeElement)) menu.querySelector('summary').focus()
  menu.open = false
}

/** Escape: close every submenu and keep keyboard focus on its button. */
function dismissGroups(header) {
  for (const group of header.querySelectorAll('.nav-group.is-open')) {
    if (group.contains(document.activeElement)) group.querySelector('.nav-group-toggle').focus()
  }
  closeGroups(header)
}

/**
 * Close the phone menu when a link is chosen, on Escape, and when the screen becomes wide
 * enough for the full navigation; close open submenus on Escape or a click elsewhere.
 * Attached once; survives re-renders of the header.
 */
export function setUpMobileMenu(header) {
  const closeMenu = () => setMenuOpen(header, false)
  header.addEventListener('click', (event) => {
    if (event.target.closest('#site-nav a')) closeMenu()
  })
  document.addEventListener('click', (event) => {
    closeGroups(header, event.target.closest('.nav-group'))
    closeLanguageMenu(header, event.target.closest('.language-menu'))
  })
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return
    dismissGroups(header)
    dismissLanguageMenu(header)
    if (header.classList.contains('is-open')) closeMenu()
  })
  window.matchMedia(`(min-width: ${WIDE_NAV_MIN_PX}px)`).addEventListener('change', (event) => {
    if (event.matches) closeMenu()
  })
}
