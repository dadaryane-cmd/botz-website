/**
 * IndexNow: after a publish, tells Bing, Yandex and the other engines that take part which pages
 * changed, so they read them again within hours instead of days (Google does not take part; it
 * reads the sitemap). Run by .github/workflows/pages.yml in two steps:
 *
 *   node scripts/indexnow.js changed   (before the deploy) finds the sitemap's addresses whose
 *                                      built page differs from the live one, or is new, and
 *                                      writes them as JSON to the step's output `urls`
 *   node scripts/indexnow.js submit    (after the deploy) sends the addresses in $CHANGED_URLS
 *
 * The key is the name of a file in verification/ (<key>.txt, holding the key), published at the
 * site's root, which shows the engines the notice comes from the site itself. A failed notice
 * never stops a publish; the pages are still found through the sitemap.
 */
import { appendFileSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SITE_DIR = fileURLToPath(new URL('../', import.meta.url))
const DIST_DIR = join(SITE_DIR, 'dist')
const VERIFICATION_DIR = join(SITE_DIR, 'verification')
const ENDPOINT = 'https://api.indexnow.org/indexnow'
/** Live pages fetched at once while comparing. */
const AT_ONCE = 8

/** The IndexNow key: the name of the verification file made of 32 hex digits and ".txt". */
export function keyOf(fileNames) {
  const keyFile = fileNames.find((name) => /^[0-9a-f]{32}\.txt$/.test(name))
  return keyFile ? keyFile.slice(0, -'.txt'.length) : null
}

/** Every page address in a sitemap. */
export const sitemapUrls = (xml) =>
  [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1])

/** The built file of a page address: https://botz.am/ru/o-nas/ → ru/o-nas/index.html. */
export function builtFileOf(url, siteUrl) {
  const path = decodeURIComponent(url.slice(siteUrl.length))
  return path === '' || path.endsWith('/') ? `${path}index.html` : path
}

/** What IndexNow is sent: the site, its key and where the key file is, and the addresses. */
export function indexNowRequest({ siteUrl, key, urls }) {
  return {
    host: new URL(siteUrl).host,
    key,
    keyLocation: new URL(`${key}.txt`, siteUrl).href,
    urlList: urls,
  }
}

/** The live page's text, or null when it is not there yet (a new page). */
async function livePage(url) {
  const response = await fetch(url, { cache: 'no-store' })
  return response.ok ? response.text() : null
}

/** The sitemap's addresses whose built page is not the live one. */
async function changedUrls() {
  const xml = readFileSync(join(DIST_DIR, 'sitemap.xml'), 'utf8')
  const urls = sitemapUrls(xml)
  const siteUrl = new URL('/', urls[0]).href
  const changed = []
  const queue = [...urls]
  const worker = async () => {
    for (let url = queue.shift(); url; url = queue.shift()) {
      const built = readFileSync(join(DIST_DIR, builtFileOf(url, siteUrl)), 'utf8')
      if ((await livePage(url)) !== built) changed.push(url)
    }
  }
  await Promise.all(Array.from({ length: AT_ONCE }, worker))
  // In the sitemap's order, so the list reads the same from one run to the next.
  return urls.filter((url) => changed.includes(url))
}

async function submit(urls) {
  if (urls.length === 0) {
    console.log('IndexNow: no page changed')
    return
  }
  const key = keyOf(readdirSync(VERIFICATION_DIR))
  if (!key) throw new Error('IndexNow: no <key>.txt in verification/')
  const siteUrl = new URL('/', urls[0]).href
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(indexNowRequest({ siteUrl, key, urls })),
  })
  // 200: received; 202: received, the key file is still being checked.
  if (!response.ok) {
    throw new Error(`IndexNow answered ${response.status}: ${await response.text()}`)
  }
  console.log(`IndexNow: ${urls.length} changed pages sent (${response.status})`)
}

async function main(command) {
  if (command === 'changed') {
    const urls = await changedUrls()
    console.log(`IndexNow: ${urls.length} pages changed`, urls)
    // GitHub Actions' step output, read by the job that sends them after the deploy.
    if (process.env.GITHUB_OUTPUT) {
      appendFileSync(process.env.GITHUB_OUTPUT, `urls=${JSON.stringify(urls)}\n`)
    }
    return
  }
  if (command === 'submit') {
    await submit(JSON.parse(process.env.CHANGED_URLS || '[]'))
    return
  }
  throw new Error('usage: node scripts/indexnow.js changed | submit')
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main(process.argv[2]).catch((error) => {
    // A warning on the workflow's page; the publish itself has already succeeded.
    console.log(`::warning::${error.message}`)
  })
}
