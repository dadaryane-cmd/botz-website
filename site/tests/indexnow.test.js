import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { describe, it } from 'node:test'
import { builtFileOf, indexNowRequest, keyOf, sitemapUrls } from '../scripts/indexnow.js'

const verificationDir = new URL('../verification/', import.meta.url)

describe('IndexNow', () => {
  it('finds its key among the verification files, and the key file holds the key', () => {
    assert.equal(keyOf(['google1.html', 'notes.txt']), null)
    const key = keyOf(readdirSync(verificationDir))
    assert.match(key, /^[0-9a-f]{32}$/)
    assert.equal(readFileSync(new URL(`${key}.txt`, verificationDir), 'utf8').trim(), key)
  })

  it('reads the addresses of a sitemap', () => {
    const xml =
      '<urlset><url><loc>https://botz.am/</loc></url><url><loc>https://botz.am/ru/</loc></url></urlset>'
    assert.deepEqual(sitemapUrls(xml), ['https://botz.am/', 'https://botz.am/ru/'])
  })

  it('finds the built file of each address', () => {
    const site = 'https://botz.am/'
    assert.equal(builtFileOf('https://botz.am/', site), 'index.html')
    assert.equal(builtFileOf('https://botz.am/ru/o-nas/', site), 'ru/o-nas/index.html')
    assert.equal(
      builtFileOf('https://botz.am/en/blog/what-is-smm/', site),
      'en/blog/what-is-smm/index.html',
    )
  })

  it('names the site, the key and where the key file is', () => {
    const request = indexNowRequest({
      siteUrl: 'https://botz.am/',
      key: 'abc',
      urls: ['https://botz.am/ru/'],
    })
    assert.deepEqual(request, {
      host: 'botz.am',
      key: 'abc',
      keyLocation: 'https://botz.am/abc.txt',
      urlList: ['https://botz.am/ru/'],
    })
  })
})
