// Classic script in <head>, run before the page paints (block-scoped: no globals).
// 1. Theme: the saved choice, else dark, set now so the page never flashes the other theme.
// 2. Early fetches for the first screen, which the browser would otherwise find only once the
//    script has drawn the page: the fonts its text uses in the page's language and, on the home
//    page, the fire picture for this theme. Fonts that arrive after the text is drawn re-wrap it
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
  const theme = savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : 'dark'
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

  // The header and first section in each language (css/base/fonts.css): page titles (Degular
  // Display Black in English; Inter Tight in Russian, and Noto Sans Armenian with Inter Tight for
  // Latin words in Armenian), body text (IBM Plex Sans) and the buttons (IBM Plex Mono). Each font
  // with a sample letter, which picks the right piece of it (Latin, Cyrillic or Armenian), and the
  // titles' weight, which picks Degular's Black file.
  const FIRST_SCREEN_FONTS = {
    hy: [
      ['Noto Sans Armenian', 'Ա', 800],
      ['Inter Tight', 'A', 800],
      ['IBM Plex Sans', 'A'],
      ['IBM Plex Mono', 'A'],
    ],
    en: [
      ['Degular Display', 'A', 800],
      // The buttons' font (the header's "Free audit" is on the first screen).
      ['Inter Tight', 'A', 600],
      ['IBM Plex Sans', 'A'],
      ['IBM Plex Mono', 'A'],
    ],
    ru: [
      ['Inter Tight', 'Б', 800],
      ['Inter Tight', 'A', 800],
      ['IBM Plex Sans', 'Б'],
      ['IBM Plex Sans', 'A'],
      ['IBM Plex Mono', 'Б'],
    ],
  }
  for (const [family, sample, weight = 400] of FIRST_SCREEN_FONTS[language]) {
    // Loading through the font set (not a <link> preload) lets main.js wait on document.fonts.
    document.fonts.load(`${weight} 1em "${family}"`, sample).catch(() => {})
  }

  // The home page's first screen is the fire picture (a CSS background). Browsers without AVIF
  // skip it (`type`).
  if (root.dataset.page === 'home') {
    preload(`images/hero-flame-poster-${theme}.avif`, 'image', {
      type: 'image/avif',
      fetchPriority: 'high',
    })
  }
}
