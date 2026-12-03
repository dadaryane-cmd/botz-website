/**
 * The visitor's chosen package, contract length and add-ons. Shared by the pricing tool,
 * the package finder and the inquiry form, and kept across pages in localStorage.
 */
import {
  CONTRACT_LENGTHS,
  DEFAULT_CONTRACT_LENGTH,
  MAX_ADDON_QUANTITY,
  PACKAGE_CATEGORIES,
  REPLACED_PACKAGES,
} from '../config.js'
import { catalog } from '../content/index.js'
import { load, save } from '../lib/storage.js'
import { findAddon, findPackage } from './engine.js'

const empty = () => ({ packageKey: null, months: DEFAULT_CONTRACT_LENGTH, addons: {}, note: null })

let selection = empty()
const listeners = new Set()

/** Saved selection, replaced by a shared estimate link (?pkg=…&months=…&addons=…) when present. */
export function initSelection(search = '') {
  const params = new URLSearchParams(search)
  selection =
    params.has('pkg') || params.has('addons')
      ? fromParams(params)
      : upToDate({ ...empty(), ...load('selection') })
  return selection
}

export const getSelection = () => selection

export function updateSelection(changes) {
  selection = { ...selection, ...changes }
  save('selection', selection)
  listeners.forEach((listener) => listener(selection))
}

export const clearSelection = () => updateSelection(empty())

/** Call `listener` on every change while `element` is on the page. */
export function subscribe(element, listener) {
  const whileOnPage = (value) => {
    if (element.isConnected) listener(value)
    else listeners.delete(whileOnPage)
  }
  listeners.add(whileOnPage)
}

/* ---------- shareable links ---------- */

export function toParams(value) {
  const params = new URLSearchParams()
  if (value.packageKey) params.set('pkg', value.packageKey)
  params.set('months', value.months)
  const addons = Object.entries(value.addons ?? {}).map(([key, quantity]) => `${key}:${quantity}`)
  if (addons.length) params.set('addons', addons.join(','))
  return params
}

/** The package group a link asks the pricing tool to open on (`?cat=seo`), or null. */
export function categoryFromSearch(search = '') {
  const category = new URLSearchParams(search).get('cat')
  return PACKAGE_CATEGORIES.includes(category) ? category : null
}

export function fromParams(params) {
  const addons = {}
  for (const pair of (params.get('addons') ?? '').split(',')) {
    const [key, quantity] = pair.split(':')
    addons[key] = Number(quantity)
  }
  return {
    ...empty(),
    packageKey: knownPackageKey(params.get('pkg')),
    months: contractLength(Number(params.get('months'))),
    addons: knownAddons(addons),
  }
}

/** A saved or linked choice made before the price list changed, brought up to date. */
function upToDate(saved) {
  return {
    ...saved,
    packageKey: knownPackageKey(saved.packageKey),
    months: contractLength(saved.months),
    addons: knownAddons(saved.addons ?? {}),
  }
}

/** The package's key if it is on the price list, the one that replaced it, or null. */
function knownPackageKey(key) {
  return findPackage(catalog, REPLACED_PACKAGES[key] ?? key)?.key ?? null
}

/**
 * An offered contract length: a longer one than offered is the longest ("6+ months", so an old
 * 12-month link keeps a long contract), anything else the default.
 */
function contractLength(months) {
  if (CONTRACT_LENGTHS.includes(months)) return months
  const longest = CONTRACT_LENGTHS.at(-1)
  return months > longest ? longest : DEFAULT_CONTRACT_LENGTH
}

/** Known add-ons with whole quantities of at least 1; a monthly one is taken once at most. */
function knownAddons(quantities) {
  const addons = {}
  for (const [key, quantity] of Object.entries(quantities)) {
    const addon = findAddon(catalog, key)
    if (!addon || !(quantity >= 1)) continue
    const most = addon.perMonth ? 1 : MAX_ADDON_QUANTITY
    addons[key] = Math.min(most, Math.floor(quantity))
  }
  return addons
}
