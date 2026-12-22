import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { drawnPageProblem, findElement, withDrawnParts } from '../scripts/prerender-html.js'

/** A page shell as the build writes it: the parts the script draws are empty. */
const shell = [
  '<html lang="en"><head><title>Pricing | BOTZ</title></head><body>',
  '<a class="skip-link" href="#main">Skip to content</a>',
  '<header id="site-header" class="site-header"></header>',
  '<main id="main" tabindex="-1"><noscript><p>This website needs JavaScript.</p></noscript></main>',
  '<footer id="site-footer" class="site-footer"></footer>',
  '<nav id="mobile-bar" class="mobile-bar" aria-label="Quick contact"></nav>',
  '</body></html>',
].join('\n')

/** The same page as Chrome drew it (with what its script adds to <html> and <head>). */
const drawn = [
  '<html lang="en" data-theme="dark" class="reveal-ready"><head><title>Changed</title></head>',
  '<body><a class="skip-link" href="/en/pricing/#main">Skip to content</a>',
  '<header id="site-header" class="site-header"><div class="header-bar">',
  '<nav class="nav" id="site-nav"><ul><li><a href="/en/services/">Services</a></li></ul></nav>',
  '</div></header>',
  '<main id="main" tabindex="-1"><section><header><h1>Prices</h1></header></section></main>',
  '<footer id="site-footer" class="site-footer"><p>© BOTZ</p></footer>',
  '<nav id="mobile-bar" class="mobile-bar" aria-label="Quick contact"><a href="tel:1">Call</a></nav>',
  '<div class="live-layer"></div></body></html>',
].join('')

describe('prerendered pages', () => {
  it('find a whole element, with elements of the same tag inside it', () => {
    const header = findElement(drawn, 'header', 'id="site-header"')
    assert.ok(drawn.slice(header.start, header.end).endsWith('</div></header>'))
    const main = findElement(drawn, 'main', 'id="main"')
    assert.ok(drawn.slice(main.start, main.end).endsWith('</section></main>'))
    assert.equal(findElement(drawn, 'aside', 'id="main"'), null)
  })

  it('take the drawn parts into the page and keep everything else as it was', () => {
    const page = withDrawnParts(shell, drawn)
    assert.ok(page.includes('<h1>Prices</h1>'))
    assert.ok(page.includes('<a href="/en/services/">Services</a>'))
    assert.ok(page.includes('href="/en/pricing/#main"'))
    assert.ok(page.includes('<a href="tel:1">Call</a>'))
    // The head and <html> are the build's, never the browser's state (theme, reveals, layers).
    assert.ok(page.startsWith('<html lang="en"><head><title>Pricing | BOTZ</title></head>'))
    assert.ok(!page.includes('data-theme') && !page.includes('live-layer'))
    assert.ok(!page.includes('needs JavaScript'))
  })

  it('stop when a part is missing', () => {
    assert.throws(() => withDrawnParts(shell, '<html><body></body></html>'), /no <a/)
  })

  it('are only published with their content, and never with the local address', () => {
    const origin = 'http://127.0.0.1:4000'
    assert.equal(drawnPageProblem(drawn, origin), null)
    assert.match(drawnPageProblem(shell, origin), /main heading/)
    const local = drawn.replace('/en/services/', `${origin}/en/services/`)
    assert.match(drawnPageProblem(local, origin), /127\.0\.0\.1/)
  })
})
