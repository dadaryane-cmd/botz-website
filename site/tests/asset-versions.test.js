import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { fingerprint, importMap, withVersions } from '../scripts/asset-versions.js'

const versions = {
  'js/main.js': 'aaaaaaaaaa',
  'js/lib/dom.js': 'bbbbbbbbbb',
  'css/site.css': 'cccccccccc',
  'favicon.ico': 'dddddddddd',
  'images/apple-touch-icon.png': 'eeeeeeeeee',
}

const page = [
  '<head>',
  '    <base href="/" />',
  '    <link rel="icon" href="favicon.ico" sizes="any" />',
  '    <link rel="apple-touch-icon" href="images/apple-touch-icon.png" />',
  '    <link rel="stylesheet" href="css/site.css" />',
  '    <link rel="modulepreload" href="js/lib/dom.js" />',
  '    <link rel="preload" href="content/ui.json" as="fetch" crossorigin />',
  '</head>',
  '<body>',
  '    <a href="pricing.html">Prices</a>',
  '    <script type="module" src="js/main.js"></script>',
  '</body>',
].join('\n')

describe('fingerprint', () => {
  it('is short, the same for the same content and different for other content', () => {
    assert.equal(fingerprint('a').length, 10)
    assert.equal(fingerprint('a'), fingerprint('a'))
    assert.notEqual(fingerprint('a'), fingerprint('b'))
  })
})

describe('importMap', () => {
  it('sends each module from its address to its versioned one, not the stylesheet', () => {
    const json = importMap(versions).match(/<script type="importmap">(.*)<\/script>/)[1]
    assert.deepEqual(JSON.parse(json), {
      imports: {
        './js/main.js': './js/main.js?v=aaaaaaaaaa',
        './js/lib/dom.js': './js/lib/dom.js?v=bbbbbbbbbb',
      },
    })
  })
})

describe('withVersions', () => {
  const html = withVersions(page, versions)

  it('versions the stylesheet, the module preloads and the page script', () => {
    assert.ok(html.includes('href="css/site.css?v=cccccccccc"'))
    assert.ok(html.includes('href="js/lib/dom.js?v=bbbbbbbbbb"'))
    assert.ok(html.includes('src="js/main.js?v=aaaaaaaaaa"'))
  })

  it('versions the tab and home-screen icons, so a new icon is fetched', () => {
    assert.ok(html.includes('href="favicon.ico?v=dddddddddd"'))
    assert.ok(html.includes('href="images/apple-touch-icon.png?v=eeeeeeeeee"'))
  })

  it('leaves content files and links alone', () => {
    assert.ok(html.includes('href="content/ui.json"'))
    assert.ok(html.includes('href="pricing.html"'))
  })

  it('puts the import map after the base and before the first module', () => {
    const map = html.indexOf('<script type="importmap">')
    assert.ok(map > html.indexOf('<base href="/" />'))
    assert.ok(map < html.indexOf('rel="modulepreload"'))
  })

  it('leaves a page without modules (a redirect) as it is', () => {
    const redirect = '<head><meta http-equiv="refresh" content="0; url=/" /></head>'
    assert.equal(withVersions(redirect, versions), redirect)
  })

  it('leaves files it has no version for alone', () => {
    const other = '<script type="module" src="js/unknown.js"></script>'
    assert.ok(withVersions(other, versions).includes('src="js/unknown.js"'))
  })
})
