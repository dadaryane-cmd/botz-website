// Classic script in <head>, run before the page paints (block-scoped: no globals).
// 1. Theme: the saved choice, else light (the brand's red on white), set now so the page never flashes the other theme.
// 2. Early fetches for the first screen, which the browser would otherwise find only once the
//    script has drawn the page: the fonts its text uses in the page's language and, on the home
//    page, the silk picture for this theme. Fonts that arrive after the text is drawn re-wrap it
//    and everything below jumps (a layout shift): main.js waits briefly for these to load.
//    (The stylesheets have been read when this runs, so the fonts are known by name.)
{
  const root = document.documentElement
  const readSaved = (key) => {
    try {
      return JSON.parse(localStorage.getItem(`botz.${key}`))
    } catch {
      return null // storage unavailable
    }
  }
  const preload = (href, as, extra) => {
    const link = Object.assign(document.createElement('link'), { rel: 'preload', href, as }, extra)
    document.head.append(link)
  }

  const savedTheme = readSaved('theme')
  const theme = savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'light'
  root.dataset.theme = theme

  // The language is the address's (js/lib/urls.js): the en/ and ru/ folders under the site's
  // root (<base href>), Armenian elsewhere. An Armenian address opens in the language the visitor
  // chose earlier with the language switch, and an old link with ?lang=en in English: the page
  // names its other languages' addresses (hreflang links, written when publishing). (Never by
  // the browser's language: search engines must be able to read the Armenian pages.)
  const LANGUAGES = ['hy', 'en', 'ru']
  const params = new URLSearchParams(location.search)
  const sitePath = location.pathname.slice(new URL(document.baseURI).pathname.length)
  const folder = sitePath.split('/')[0]
  const language = folder !== 'hy' && LANGUAGES.includes(folder) ? folder : 'hy'
  const wanted = [params.get('lang'), language === 'hy' ? readSaved('lang') : null].find((code) =>
    LANGUAGES.includes(code),
  )
  const alternate =
    wanted && wanted !== language
      ? document.querySelector(`link[rel="alternate"][hreflang="${wanted}"]`)
      : null
  if (alternate) {
    params.delete('lang')
    const search = params.toString() ? `?${params}` : ''
    location.replace(alternate.href + search + location.hash)
  }

  // The header and first section in each language are all Mardoto (css/base/fonts.css): page
  // titles in Black (800), the menu and buttons in Bold (600 and 700) and body text in Regular.
  // A sample letter picks the file for the page's script (Latin, Armenian, or Roboto's Cyrillic,
  // one variable file for every weight).
  const FIRST_SCREEN_FONTS = {
    hy: [
      ['Mardoto', 'Ա', 800],
      ['Mardoto', 'Ա', 700],
      ['Mardoto', 'Ա'],
      ['Mardoto', 'A'],
    ],
    en: [
      ['Mardoto', 'A', 800],
      ['Mardoto', 'A', 700],
      ['Mardoto', 'A'],
    ],
    ru: [
      ['Mardoto', 'Б'],
      ['Mardoto', 'A', 800],
      ['Mardoto', 'A', 700],
      ['Mardoto', 'A'],
    ],
  }
  for (const [family, sample, weight = 400] of FIRST_SCREEN_FONTS[language]) {
    // Loading through the font set (not a <link> preload) lets main.js wait on document.fonts.
    document.fonts.load(`${weight} 1em "${family}"`, sample).catch(() => {})
  }

  // The home page's first screen is the silk picture (a CSS background; phones and tablets have
  // their own, as in hero.css). Browsers without AVIF skip it (`type`).
  if (root.dataset.page === 'home') {
    const shape = window.matchMedia('(max-width: 999px)').matches ? 'narrow' : 'wide'
    preload(`images/hero-silk-${theme}-${shape}.avif`, 'image', {
      type: 'image/avif',
      fetchPriority: 'high',
    })
  }
}
