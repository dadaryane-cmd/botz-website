/**
 * Price calculations. Pure functions over the catalog in content/catalog.json,
 * so they run the same in the browser and in the unit tests.
 */
import { CONTRACT_LENGTHS } from '../config.js'

export const findPackage = (catalog, key) => catalog.packages.find((pkg) => pkg.key === key) ?? null
export const findAddon = (catalog, key) => catalog.addons.find((addon) => addon.key === key) ?? null

/** Contract lengths with a monthly price; a missing price means "not offered". */
export const availableLengths = (pkg) =>
  CONTRACT_LENGTHS.filter((months) => typeof pkg.prices?.[`m${months}`] === 'number')

/**
 * Monthly packages have prices per contract length; one-time packages (websites, Launch Month,
 * Maps Setup) have a `oneTimePrice` instead.
 */
export const isRecurring = (pkg) => availableLengths(pkg).length > 0

/**
 * The monthly rate on the shortest contract the package is offered for, which longer contracts
 * are compared with; null for one-time packages.
 */
export function baseMonthlyPrice(pkg) {
  const [shortest] = availableLengths(pkg)
  return shortest ? pkg.prices[`m${shortest}`] : null
}

/**
 * Monthly fee, total and savings (against the shortest contract's rate) for a contract length,
 * or null when the package is not offered for that length.
 */
export function priceFor(pkg, months) {
  const monthly = pkg.prices?.[`m${months}`]
  if (typeof monthly !== 'number') return null
  return {
    months,
    monthly,
    total: monthly * months,
    savings: Math.max(0, (baseMonthlyPrice(pkg) - monthly) * months),
  }
}

/**
 * A package's price in one line for `months`: monthly, one-time (websites), or unavailable when
 * the package is not offered for that length. `amount` is null when unavailable.
 */
export function shortPrice(pkg, months) {
  if (!isRecurring(pkg)) return { kind: 'oneTime', amount: pkg.oneTimePrice }
  const price = priceFor(pkg, months)
  if (!price) return { kind: 'unavailable', amount: null }
  return { kind: 'monthly', amount: price.monthly }
}

/**
 * A package's lowest price, for "from …" on its card on a service page: a monthly plan's lowest
 * monthly rate (that of its longest contract), or what a one-time package costs.
 */
export function packageStartingPrice(pkg) {
  if (!isRecurring(pkg)) return { kind: 'oneTime', amount: pkg.oneTimePrice }
  const rates = availableLengths(pkg).map((months) => pkg.prices[`m${months}`])
  return { kind: 'monthly', amount: Math.min(...rates) }
}

/**
 * The lowest price in a category, for "from …" next to a service. A category with monthly plans
 * shows their lowest monthly rate (a one-time way in, like Launch Month, is not what it costs to
 * keep going); otherwise its lowest one-time price. Null when the category has no packages.
 */
export function startingPrice(catalog, category) {
  const packages = catalog.packages.filter((pkg) => pkg.category === category)
  const recurring = packages.filter(isRecurring)
  if (recurring.length > 0) {
    const rates = recurring.map((pkg) => packageStartingPrice(pkg).amount)
    return { kind: 'monthly', amount: Math.min(...rates) }
  }
  if (packages.length === 0) return null
  return { kind: 'oneTime', amount: Math.min(...packages.map((pkg) => pkg.oneTimePrice)) }
}

/**
 * One add-on in a quote. Most are paid once; a monthly one (`perMonth`, such as ads management)
 * is paid every month of the contract, so its `total` covers `months`.
 */
function addonLine(addon, quantity, months) {
  const amount = addon.price * quantity
  if (!addon.perMonth) return { addon, quantity, monthly: null, months: null, total: amount }
  return { addon, quantity, monthly: amount, months, total: amount * months }
}

const sumOfTotals = (lines) => lines.reduce((sum, line) => sum + line.total, 0)

/**
 * The short price for the phone's estimate bar, from `quote()`. With a monthly package: the price
 * per month, monthly extras (ads management) included, and apart what is paid once (a Reel, a
 * shoot). Otherwise everything is paid once: the total.
 */
export function barAmounts(totals) {
  if (!totals.recurring) return { monthly: null, oneTime: totals.total }
  const monthlyExtras = totals.monthlyAddons.reduce((sum, line) => sum + line.monthly, 0)
  return { monthly: totals.recurring.monthly + monthlyExtras, oneTime: totals.oneTimeTotal }
}

/**
 * Totals for a selection `{ packageKey, months, addons: { key: quantity } }`.
 * Unknown keys and quantities below 1 are ignored.
 */
export function quote(catalog, selection) {
  const pkg = selection.packageKey ? findPackage(catalog, selection.packageKey) : null
  const recurring = pkg && isRecurring(pkg) ? priceFor(pkg, selection.months) : null
  const packageOneTime = pkg && !isRecurring(pkg) ? (pkg.oneTimePrice ?? 0) : 0

  const addons = Object.entries(selection.addons ?? {})
    .map(([key, quantity]) => ({ addon: findAddon(catalog, key), quantity }))
    .filter(({ addon, quantity }) => addon && quantity >= 1)
    .map(({ addon, quantity }) => addonLine(addon, quantity, selection.months))
  const monthlyAddons = addons.filter((line) => line.monthly !== null)
  const oneTimeAddons = addons.filter((line) => line.monthly === null)

  const recurringTotal = (recurring?.total ?? 0) + sumOfTotals(monthlyAddons)
  const oneTimeTotal = packageOneTime + sumOfTotals(oneTimeAddons)
  return {
    pkg,
    recurring,
    packageOneTime,
    addons,
    monthlyAddons,
    oneTimeAddons,
    recurringTotal,
    oneTimeTotal,
    total: recurringTotal + oneTimeTotal,
    // "From" prices make the total a minimum.
    isMinimum: addons.some(({ addon }) => addon.priceIsFrom),
    isEmpty: !pkg && addons.length === 0,
  }
}
