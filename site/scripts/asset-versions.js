/**
 * Versioned addresses for the published site's scripts, stylesheet and icons
 * (`js/main.js?v=3f9a1c0b2e`).
 *
 * GitHub Pages lets browsers keep a file for 10 minutes, and the addresses never changed from one
 * publish to the next: a phone that had kept some of the previous publish's modules and fetched
 * the others new drew a broken page (the old lamp switch with the new texts). Each address now
 * names its file's content, so a publish never mixes with what a browser kept from the one before,
 * and a file that did not change keeps its address (and stays cached).
 *
 * The scripts' own imports stay as they are written (`./lib/dom.js`): the page's import map sends
 * each module's address to its versioned one. Content JSON needs nothing; it is always re-checked
 * (js/content/load.js).
 */
import { createHash } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, sep } from 'node:path'

/** Hex digits of the content's SHA-256 kept in the address: plenty to tell versions apart. */
const HASH_LENGTH = 10

/** The folders whose files are versioned, from the site's root. */
const VERSIONED_FOLDERS = ['js', 'css']

/**
 * The tab and home-screen icons. Browsers keep these far longer than other files (Safari for
 * weeks), so a new icon showed only once its address changed too.
 */
const ICON_FILES = [
  'favicon.ico',
  'images/icon-48.png',
  'images/icon-96.png',
  'images/icon-192.png',
  'images/apple-touch-icon.png',
]

/** A short name for the bytes' content. */
export const fingerprint = (bytes) =>
  createHash('sha256').update(bytes).digest('hex').slice(0, HASH_LENGTH)

/** The versioned address of a file at `path`, from `versions`. */
const versioned = (path, versions) => `${path}?v=${versions[path]}`

/**
 * Every script, stylesheet and icon of the built site and its fingerprint:
 * { 'js/main.js': '3f9a…', 'favicon.ico': '…' }.
 */
export function assetVersions(distDir) {
  const versions = {}
  for (const folder of VERSIONED_FOLDERS) {
    for (const name of readdirSync(join(distDir, folder), { recursive: true })) {
      if (!/\.(js|css)$/.test(name)) continue
      const path = `${folder}/${name.split(sep).join('/')}`
      versions[path] = fingerprint(readFileSync(join(distDir, path)))
    }
  }
  for (const path of ICON_FILES.filter((icon) => existsSync(join(distDir, icon)))) {
    versions[path] = fingerprint(readFileSync(join(distDir, path)))
  }
  return versions
}

/**
 * The import map: each module's address, as the scripts' relative imports reach it from the
 * site's root (<base href>), sent to its versioned address.
 */
export function importMap(versions) {
  const modules = Object.keys(versions).filter((path) => path.endsWith('.js'))
  const imports = Object.fromEntries(
    modules.map((path) => [`./${path}`, `./${versioned(path, versions)}`]),
  )
  return `<script type="importmap">${JSON.stringify({ imports })}</script>`
}

/**
 * The page with its stylesheet, module, preload and icon addresses versioned and the import map
 * before its first module (a browser reads an import map only before it starts loading modules).
 * A page without modules (a redirect) is left as it is.
 */
export function withVersions(html, versions) {
  const firstModule = html.search(/<link rel="modulepreload"|<script type="module"/)
  if (firstModule === -1) return html
  const withMap = `${html.slice(0, firstModule)}${importMap(versions)}\n    ${html.slice(firstModule)}`
  return withMap.replace(/(href|src)="([^"?#]+\.(?:js|css|ico|png))"/g, (attribute, name, path) =>
    versions[path] ? `${name}="${versioned(path, versions)}"` : attribute,
  )
}
