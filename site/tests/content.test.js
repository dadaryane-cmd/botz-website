import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, it } from 'node:test'
import { fileURLToPath } from 'node:url'
import { ARTICLE_PAGE, PAGES } from '../public/js/config.js'
import { catalog, finder, navigation, people } from '../public/js/content/index.js'
import { loadJson } from '../public/js/content/load.js'
import { interpolate, t, ui } from '../public/js/lib/i18n.js'
import { RETIRED_PAGES, RETIRED_ROUTES } from '../scripts/build-site.js'

const publicDir = fileURLToPath(new URL('../public/', import.meta.url))
const htmlFile = (key) => (key === 'home' ? 'index.html' : `${key}.html`)
const pages = Object.fromEntries(
  await Promise.all(PAGES.map(async (key) => [key, await loadJson(`pages/${key}.json`)])),
)
const SECTION_TYPES = [
  'audit',
  'blogList',
  'comparison',
  'contact',
  'cta',
  'faq',
  'finder',
  'hero',
  'packagePreview',
  'pricing',
  'process',
  'profile',
  'samples',
  'work',
  'serviceDetail',
  'servicePackages',
  'services',
  'sign',
  'split',
  'team',
]

/** Every { en, hy, ru } value inside `value`. */
function* translations(value) {
  if (value && typeof value === 'object') {
    if ('en' in value && 'hy' in value && 'ru' in value) yield value
    else for (const child of Object.values(value)) yield* translations(child)
  }
}

describe('content', () => {
  it('has an HTML file for every page, and a page for every HTML file', () => {
    // Retired pages stay as redirects, so old links still lead somewhere.
    const isRedirect = (file) =>
      readFileSync(join(publicDir, file), 'utf8').includes('http-equiv="refresh"')
    const htmlFiles = readdirSync(publicDir).filter(
      (file) => file.endsWith('.html') && file !== '404.html' && !isRedirect(file),
    )
    const keys = [...PAGES, ARTICLE_PAGE]
    assert.deepEqual(keys.map(htmlFile).sort(), htmlFiles.sort())
    for (const key of keys) {
      const html = readFileSync(join(publicDir, htmlFile(key)), 'utf8')
      assert.ok(
        html.includes(`data-page="${key}"`),
        `${htmlFile(key)} should have data-page="${key}"`,
      )
    }
  })

  it('redirects every retired page to a page (and section) that exists', () => {
    for (const [file, target] of Object.entries(RETIRED_PAGES)) {
      const [pageFile, section] = target.split('#')
      const key = PAGES.find((name) => htmlFile(name) === pageFile)
      assert.ok(key, `${file} should redirect to one of the pages`)
      const isPageAgain = PAGES.some((name) => htmlFile(name) === file)
      assert.ok(!isPageAgain, `${file} is a page again: remove it from RETIRED_PAGES`)
      if (!section) continue
      const ids = pages[key].sections.map((part) => part.id)
      assert.ok(ids.includes(section), `${file} should redirect to a section of ${pageFile}`)
    }
  })

  it('redirects every page and article taken off the site to a page, and none is back', () => {
    for (const [key, { target }] of Object.entries(RETIRED_ROUTES.pages)) {
      assert.ok(!PAGES.includes(key), `${key} is a page again: remove it from RETIRED_ROUTES`)
      assert.ok(
        PAGES.some((name) => htmlFile(name) === target),
        `${key} should lead to a page`,
      )
    }
    const articles = readdirSync(join(publicDir, 'content/posts'))
    for (const [id, { target }] of Object.entries(RETIRED_ROUTES.posts)) {
      assert.ok(!articles.includes(`${id}.json`), `${id} is an article again`)
      assert.ok(
        PAGES.some((name) => htmlFile(name) === target),
        `${id} should lead to a page`,
      )
    }
  })

  it('gives each founder with a page of their own a page that is about them', () => {
    for (const person of people.filter((member) => member.page)) {
      const key = PAGES.find((name) => htmlFile(name) === person.page)
      assert.ok(key, `${person.key}: ${person.page} should be one of the pages`)
      const profile = pages[key].sections.find((part) => part.type === 'profile')
      assert.equal(profile?.person, person.key, `${person.page} should be about ${person.key}`)
    }
    // And every profile names a founder.
    const profiles = PAGES.flatMap((key) => pages[key].sections).filter(
      (part) => part.type === 'profile',
    )
    for (const profile of profiles) {
      assert.ok(
        people.some((member) => member.key === profile.person),
        profile.person,
      )
    }
  })

  it('has a file for every founder photo', () => {
    for (const file of people.flatMap((person) => [person.photo, person.photoAvif])) {
      if (file) assert.ok(existsSync(publicDir + file), `missing ${file}`)
    }
  })

  it('has every photo of the home page show, in each language', () => {
    const scenes = pages.home.sections.flatMap((section) => section.scenes ?? [])
    assert.ok(scenes.length > 0)
    for (const name of new Set(scenes.flatMap((scene) => Object.values(scene.image)))) {
      for (const file of ['avif', 'webp']) {
        const path = `images/hero/${name}.${file}`
        assert.ok(existsSync(publicDir + path), `missing ${path}`)
      }
    }
  })

  it('has both files of every picture of our work', () => {
    const items = pages.home.sections.flatMap((section) =>
      section.type === 'work' ? section.items : [],
    )
    for (const { image } of items.flatMap((item) => item.pictures)) {
      for (const format of ['avif', 'webp']) {
        const path = `images/work/${image}.${format}`
        assert.ok(existsSync(publicDir + path), `missing ${path}`)
      }
    }
  })

  it('has a WebP fallback next to every AVIF image', () => {
    const images = join(publicDir, 'images')
    for (const file of readdirSync(images).filter((name) => name.endsWith('.avif'))) {
      // An animated logo falls back to the still logo: as WebP it would weigh ten times more.
      const webp = file.replace(/(-animated)?\.avif$/, '.webp')
      assert.ok(existsSync(join(images, webp)), `images/${file} has no images/${webp}`)
    }
  })

  it('only uses known section types', () => {
    for (const [key, page] of Object.entries(pages)) {
      for (const section of page.sections) {
        assert.ok(SECTION_TYPES.includes(section.type), `${key}: ${section.type}`)
      }
    }
  })

  it('links only to pages and files that exist', () => {
    const links = [
      // A menu group ("Services") holds its links in `children`.
      ...navigation.header.flatMap((item) => item.children ?? [item]),
      navigation.cta,
      ...navigation.footerColumns.flatMap((group) => group.links),
    ]
    // Every "href" and "file" value in the page content.
    const pageLinks = JSON.stringify(pages)
      .match(/"(?:href|file)":"[^"#]+/g)
      .map((match) => match.split(':"')[1])
    // An article's page is written when publishing (post-<id>.html), so it has no file.
    const articlePages = readdirSync(join(publicDir, 'content/posts'))
      .filter((file) => file.endsWith('.json') && file !== 'index.json')
      .map((file) => `post-${file.replace('.json', '')}.html`)
    for (const href of [...links.map((link) => link.href), ...pageLinks]) {
      if (/^(https?:|mailto:|tel:|#)/.test(href)) continue
      // The file part only: without "?cat=…" and "#section".
      const file = href.split(/[?#]/)[0]
      const exists = articlePages.includes(file) || existsSync(publicDir + file)
      assert.ok(exists, `missing ${href}`)
    }
  })

  it('loads only stylesheets and images that exist (url() is relative to each CSS file)', () => {
    const visit = (cssFile) => {
      for (const [, ref] of readFileSync(cssFile, 'utf8').matchAll(/url\('([^']+)'\)/g)) {
        if (/^(https?:|data:)/.test(ref)) continue
        const target = join(dirname(cssFile), ref)
        assert.ok(existsSync(target), `${cssFile}: missing ${ref}`)
        if (target.endsWith('.css')) visit(target)
      }
    }
    visit(join(publicDir, 'css/main.css'))
  })

  it('refers only to packages in the catalog', () => {
    const keys = new Set(catalog.packages.map((pkg) => pkg.key))
    for (const rule of finder.rules) assert.ok(keys.has(rule.packageKey), rule.packageKey)
    for (const pkg of catalog.packages) {
      for (const key of pkg.components ?? []) assert.ok(keys.has(key), key)
    }
  })

  it('has every text in all three languages', async () => {
    const lampTips = await loadJson('lamp-tips.json')
    assert.ok(lampTips.tips.length > 0, 'lamp-tips.json has no tips')
    for (const value of translations({ pages, catalog, finder, navigation, lampTips })) {
      for (const language of ['en', 'hy', 'ru']) {
        assert.ok(value[language]?.trim(), `${value.en} → ${language}`)
      }
    }
  })
})

describe('i18n', () => {
  it('fills placeholders and keeps unknown ones', () => {
    assert.equal(interpolate('{a} and {b}', { a: 1 }), '1 and {b}')
  })

  it('picks the default language (Armenian)', () => {
    assert.equal(t({ en: 'Yes', hy: 'Այո', ru: 'Да' }), 'Այո')
  })

  it('falls back to the key for missing interface text', () => {
    assert.equal(ui('pricing', 'noSuchKey'), 'noSuchKey')
  })
})
