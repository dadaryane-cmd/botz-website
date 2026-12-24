/** Pricing tool: category and contract-length filters, package cards, add-ons and a live estimate. */
import { catalog } from '../../content/index.js'
import { h, renderInto } from '../../lib/dom.js'
import { ui } from '../../lib/i18n.js'
import { findPackage, isRecurring } from '../../pricing/engine.js'
import {
  categoryFromSearch,
  getSelection,
  subscribe,
  updateSelection,
} from '../../pricing/selection.js'
import { addonList } from '../pricing/addon-list.js'
import { estimateBar } from '../pricing/estimate-bar.js'
import { estimatePanel } from '../pricing/estimate-panel.js'
import { pricingFilters } from '../pricing/filters.js'
import { packageCard } from '../pricing/package-card.js'
import { heading, section } from './section.js'

export function renderPricing(config) {
  const selected = findPackage(catalog, getSelection().packageKey)
  let category = startCategory(config, selected)
  // Nothing chosen yet: start at the contract length this page suggests.
  if (!selected && config.defaultDuration > 1) {
    updateSelection({ months: config.defaultDuration })
  }

  const body = h('div', { class: 'pricing' })
  const showCategory = (next) => {
    category = next
    render()
  }

  function render() {
    const selection = getSelection()
    const packages = catalog.packages.filter((pkg) => pkg.category === category)
    // A one-time package beside monthly ones (Launch Month, Maps Setup) is the way in: it gets a
    // row of its own, so the monthly packages stay side by side.
    const hasMonthly = packages.some(isRecurring)
    const isWayIn = (pkg) => hasMonthly && !isRecurring(pkg)
    renderInto(body, [
      pricingFilters({
        lockCategory: config.lockCategory,
        category,
        months: selection.months,
        savingsPackage: savingsPackage(packages, selection),
        onCategory: showCategory,
      }),
      // The cards take the full width, so three fit side by side with room to read; the estimate
      // sits beside the notes and add-ons under them, and the bar shows it while choosing.
      h(
        'div',
        { class: 'grid package-grid' },
        packages.map((pkg) => packageCard(pkg, selection, { wide: isWayIn(pkg) })),
      ),
      h(
        'div',
        { class: 'pricing-layout' },
        h(
          'div',
          null,
          // The free first step for the undecided: said once under the cards, not on each.
          h(
            'p',
            { class: 'pricing-audit' },
            `${ui('pricing', 'auditNotSure')} `,
            h('a', { class: 'text-link', href: 'audit.html' }, ui('pricing', 'auditLink')),
          ),
          h('p', { class: 'muted small pricing-scope' }, ui('pricing', 'scopeInProposal')),
          // Said up front, so the monthly fee is never mistaken for the advertising budget.
          category !== 'website' && h('p', { class: 'muted small' }, ui('pricing', 'adSpend')),
          config.showAddons && addonList(selection),
        ),
        estimatePanel(selection),
      ),
      estimateBar(selection),
    ])
  }

  render()
  subscribe(body, render)
  return section(config, heading(config.heading), body)
}

/** The package whose saving the contract-length buttons show: the chosen one, else the recommended. */
function savingsPackage(packages, selection) {
  return (
    packages.find((pkg) => pkg.key === selection.packageKey) ??
    packages.find((pkg) => pkg.recommended) ??
    packages[0]
  )
}

/**
 * The group shown first: the page's own when it shows one group only; otherwise the one a link
 * asks for (`?cat=seo`), then the selected package's, then the page's default.
 */
function startCategory(config, selected) {
  if (config.lockCategory) return config.defaultCategory
  return categoryFromSearch(location.search) ?? selected?.category ?? config.defaultCategory
}
