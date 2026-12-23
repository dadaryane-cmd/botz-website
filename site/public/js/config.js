/** Site-wide constants. */

/** Pages with a content file in /content/pages, by their <html data-page> value. */
export const PAGES = [
  'home',
  'services',
  'smm',
  'seo',
  'website',
  'pricing',
  'audit',
  'about',
  // The founders' own pages (people.json `page`).
  'mariam',
  'edgar',
  'blog',
  'contact',
]

/** The article page (post.html, written as post-<slug>.html for each article when publishing). */
export const ARTICLE_PAGE = 'post'

/** Site-wide content files in /content, loaded on every page (and preloaded in its HTML). */
export const SITE_CONTENT = ['site', 'people', 'navigation', 'catalog', 'finder', 'ui']

export const LANGUAGES = ['hy', 'en', 'ru']
export const DEFAULT_LANGUAGE = 'hy'
export const LANGUAGE_LABELS = { hy: 'Հայ', en: 'Eng', ru: 'Рус' }
/** Each language's name in that language (the language menu, the editor's fields). */
export const LANGUAGE_NAMES = { hy: 'Հայերեն', en: 'English', ru: 'Русский' }

/**
 * Contract lengths in months, as offered in the price list. There is no 1-month contract:
 * social media and search take a few months to show results. The longest is "6 months or more":
 * a longer contract keeps its price.
 */
export const CONTRACT_LENGTHS = [3, 6]
/** The shortest contract first: its price is the one longer contracts show their saving against. */
export const DEFAULT_CONTRACT_LENGTH = 3
export const MAX_ADDON_QUANTITY = 20

/**
 * Phones: below this width the pricing tool folds its long lists and the comparison shows one
 * contract length at a time (pricing.css, comparison.css use the same width).
 */
export const PHONE_QUERY = '(max-width: 720px)'

/**
 * Packages taken off the price list, and the one an old estimate link or saved choice opens
 * instead (pricing review, December 2026).
 */
export const REPLACED_PACKAGES = {
  'smm-dominance': 'smm-gold',
  'seo-fundamental': 'maps-setup',
  ultra: 'business-boost',
}

export const PACKAGE_CATEGORIES = ['smm', 'seo', 'bundle', 'website']
/** What an inquiry can be about, in the order of the Services page; founders handle these too. */
export const INQUIRY_SERVICES = ['smm', 'seo', 'website', 'strategy', 'bundle', 'addon', 'other']

/** Social networks the footer has icons for (content/site.json → social). */
export const SOCIAL_NETWORKS = ['instagram', 'threads', 'facebook', 'tiktok']

export const STORAGE_PREFIX = 'botz.'
/** Inquiry delivery: Web3Forms first, FormSubmit if it fails (js/services/send-inquiry.js). */
export const WEB3FORMS_ENDPOINT = 'https://api.web3forms.com/submit'
export const FORMSUBMIT_ENDPOINT = 'https://formsubmit.co/ajax/'
/** HubSpot's form submissions API; the account and form ids follow in the address. */
export const HUBSPOT_FORMS_ENDPOINT = 'https://api.hsforms.com/submissions/v3/integration/submit'
/** How long one service may take before the next one is tried. */
export const SEND_TIMEOUT_MS = 15000
