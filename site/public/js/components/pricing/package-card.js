/** One package in the pricing tool: name, price for the chosen length and a select button. */
import { catalog } from '../../content/index.js'
import { h } from '../../lib/dom.js'
import { formatAmd, formatMonths } from '../../lib/format.js'
import { hasText, t, ui } from '../../lib/i18n.js'
import { external } from '../../lib/links.js'
import { availableLengths, findPackage, isRecurring, priceFor } from '../../pricing/engine.js'
import { packageTitle, packageWhatsappHref } from '../../pricing/estimate.js'
import { updateSelection } from '../../pricing/selection.js'
import { animatedAmount } from '../animated-amount.js'
import { whatsappIcon } from '../whatsapp-link.js'

/** How many "What's included" items a card shows before "Show all". */
const INCLUDES_SHOWN = 4

/** Packages whose full list is open; the tool re-renders on every change and keeps them open. */
const openLists = new Set()

/**
 * `wide`: the card spans its row, with what's included on the left and the price on the right
 * (Launch Month above the monthly packages).
 */
export function packageCard(pkg, selection, { wide = false } = {}) {
  const isSelected = selection.packageKey === pkg.key
  const price = isRecurring(pkg) ? priceFor(pkg, selection.months) : null
  const classes = [
    'card',
    'package-card',
    wide && 'is-wide',
    isSelected && 'is-selected',
    pkg.recommended && 'is-recommended',
    isRecurring(pkg) && !price && 'is-unavailable',
  ]

  return h(
    'article',
    // data-package: the cursor's price tip finds the package by it (components/cursor/price-tip.js).
    { class: classes.filter(Boolean).join(' '), 'data-package': pkg.key },
    pkg.recommended && h('span', { class: 'badge badge-accent' }, ui('pricing', 'recommended')),
    h(
      'div',
      { class: 'package-about' },
      // The full name ("SMM Growth"): SMM and SEO share Growth, and a screenshot of one card must
      // still say which. Browser translation must not turn "Growth" into "Рост".
      h('h3', { translate: 'no' }, packageTitle(pkg)),
      h('p', { class: 'muted' }, t(pkg.tagline)),
      pkg.includes?.length > 0
        ? includedList(pkg, wide)
        : pkg.components?.length > 0 && bundleNote(pkg),
    ),
    h('div', { class: 'package-buy' }, buyingDetails(pkg, selection, price, isSelected)),
  )
}

/** The price, the select and WhatsApp buttons, and the free audit for the undecided. */
function buyingDetails(pkg, selection, price, isSelected) {
  const unavailable = isRecurring(pkg) && !price
  return [
    h('div', { class: 'package-price' }, priceDetails(pkg, price)),
    h(
      'button',
      {
        type: 'button',
        class: isSelected ? 'btn btn-primary' : 'btn btn-secondary',
        'data-key': `package-${pkg.key}`,
        'aria-pressed': String(isSelected),
        disabled: unavailable,
        onclick: () => updateSelection({ packageKey: isSelected ? null : pkg.key }),
      },
      isSelected ? `✓ ${ui('pricing', 'selected')}` : ui('pricing', 'select'),
    ),
    // People here message far more readily than they fill in forms: the chat opens already
    // naming this package and its price.
    !unavailable &&
      h(
        'a',
        {
          class: 'btn btn-secondary package-whatsapp',
          href: packageWhatsappHref(pkg, selection.months),
          ...external,
          // The button shows the icon and "WhatsApp" only, to fit narrow cards.
          'aria-label': ui('pricing', 'askWhatsapp'),
          title: ui('pricing', 'askWhatsapp'),
        },
        whatsappIcon(),
        'WhatsApp',
      ),
    h(
      'p',
      { class: 'small muted package-audit' },
      `${ui('pricing', 'auditNotSure')} `,
      h('a', { class: 'text-link', href: 'audit.html' }, ui('pricing', 'auditLink')),
    ),
  ]
}

/**
 * What the package includes each month (content/catalog.json), with its note if any. The first
 * few items show at once; the rest open under "Show all", so the cards stay short and even. A wide
 * card has the room to show them all.
 */
function includedList(pkg, wide) {
  const count = wide ? pkg.includes.length : INCLUDES_SHOWN
  const shown = pkg.includes.slice(0, count)
  const more = pkg.includes.slice(count)
  const items = (texts) =>
    h(
      'ul',
      { class: 'check-list' },
      texts.map((text) => h('li', null, t(text))),
    )
  return h(
    'div',
    { class: 'package-includes' },
    h('p', { class: 'label' }, ui('pricing', 'includedTitle')),
    items(shown),
    more.length > 0 &&
      h(
        'details',
        {
          class: 'package-more',
          open: openLists.has(pkg.key),
          ontoggle: (event) => {
            if (event.target.open) openLists.add(pkg.key)
            else openLists.delete(pkg.key)
          },
        },
        h('summary', null, ui('pricing', 'showAllIncluded', { n: pkg.includes.length })),
        items(more),
      ),
    hasText(pkg.note) && h('p', { class: 'muted small' }, t(pkg.note)),
  )
}

/** "SMM Max + SEO Max" for packages that combine others. */
function bundleNote(pkg) {
  const list = pkg.components.map((key) => packageTitle(findPackage(catalog, key))).join(' + ')
  return h('p', { class: 'muted small' }, ui('pricing', 'bundleOf', { list }))
}

function priceDetails(pkg, price) {
  if (!isRecurring(pkg)) {
    return [
      h('p', { class: 'price' }, formatAmd(pkg.oneTimePrice)),
      h('p', { class: 'muted small' }, ui('pricing', 'oneTime')),
    ]
  }
  if (!price) {
    const list = availableLengths(pkg).map(formatMonths).join(', ')
    return [
      h('p', { class: 'price price-unavailable' }, ui('pricing', 'unavailableShort')),
      h('p', { class: 'muted small' }, ui('pricing', 'availableFor', { list })),
    ]
  }
  const totalLabel = ui('pricing', 'totalFor', { n: price.months })
  return [
    h(
      'p',
      { class: 'price' },
      animatedAmount(`${pkg.key}-monthly`, price.monthly),
      h('small', null, ` ${ui('pricing', 'perMonth')}`),
    ),
    h(
      'p',
      { class: 'small' },
      `${totalLabel}: `,
      h('strong', null, animatedAmount(`${pkg.key}-total`, price.total)),
    ),
    savingsLine(pkg, price),
  ]
}

/** "You save {amount}", with a counting amount in place of the placeholder. */
function savingsLine(pkg, price) {
  if (!price.savings) return h('p', { class: 'small muted' }, ui('pricing', 'noSavings'))
  const [before, after] = ui('pricing', 'youSave', { amount: '{amount}' }).split('{amount}')
  return h(
    'p',
    { class: 'small saving' },
    before,
    animatedAmount(`${pkg.key}-savings`, price.savings),
    after,
  )
}
