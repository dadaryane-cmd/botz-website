/**
 * The last part of publishing (scripts/build-site.js): every page of the built site is opened
 * once in headless Chrome and the parts its script draws are saved into its file
 * (prerender-html.js). Crawlers that do not run JavaScript (Bing in part, Yandex, AI tools, SEO
 * audits) then read the whole page; visitors see it before the script has run, and the script
 * draws it again on load as before. Addresses stay as they are: ru/o-nas/ is still
 * ru/o-nas/index.html.
 *
 * Chrome is drawn with reduced motion, so the page is drawn at rest, and with its own clock run
 * fast (--virtual-time-budget), waiting for the content files the page fetches. GitHub's build
 * machines have Chrome; without it the pages stay as the build wrote them, except on CI, where
 * the publish stops.
 */
import { execFile } from 'node:child_process'
import { createReadStream, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { stat } from 'node:fs/promises'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'
import { promisify } from 'node:util'
import { drawnPageProblem, withDrawnParts } from './prerender-html.js'

const run = promisify(execFile)

const CHROME_PATHS = [
  '/usr/bin/google-chrome',
  '/usr/bin/google-chrome-stable',
  '/usr/bin/chromium',
  '/usr/bin/chromium-browser',
]

/** Pages drawn at once; each is a Chrome of its own, with a fresh profile it removes itself. */
const AT_ONCE = 4

/** Chrome's clock may run this far (ms) for a page; the page is usually drawn within a second. */
const DRAW_BUDGET_MS = 8000

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
}

const findChrome = () =>
  [process.env.CHROME_PATH, ...CHROME_PATHS].find((path) => path && existsSync(path))

/** Serves `distDir` at `rootPath` (/ or /preview/), as GitHub Pages will. */
function serve(distDir, rootPath) {
  const server = createServer(async (request, response) => {
    const urlPath = decodeURIComponent(new URL(request.url, 'http://localhost').pathname)
    const inside = urlPath.startsWith(rootPath) ? urlPath.slice(rootPath.length) : null
    let file = inside === null ? null : normalize(join(distDir, inside))
    if (file && (await stat(file).catch(() => null))?.isDirectory()) file = join(file, 'index.html')
    if (!file?.startsWith(distDir) || !existsSync(file)) {
      response.writeHead(404)
      response.end()
      return
    }
    response.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' })
    createReadStream(file).pipe(response)
  })
  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => resolve(server))
  })
}

/** The page at `url` as Chrome drew it (its whole document). */
async function drawPage(chrome, url) {
  const { stdout } = await run(
    chrome,
    [
      '--headless',
      '--no-sandbox',
      '--disable-gpu',
      '--no-first-run',
      '--disable-component-update',
      '--disable-background-networking',
      '--force-prefers-reduced-motion',
      '--window-size=1280,800',
      `--virtual-time-budget=${DRAW_BUDGET_MS}`,
      '--dump-dom',
      url,
    ],
    { maxBuffer: 32 * 1024 * 1024, timeout: 60_000 },
  )
  return stdout
}

/** The address of a page's file: ru/o-nas/index.html → ru/o-nas/, index.html → the root. */
const addressOf = (file) => file.replace(/(^|\/)index\.html$/, '$1')

/** Draw every page in `files` (paths in `distDir`) and save the drawn parts into it. */
export async function prerenderPages({ distDir, rootPath, files }) {
  const chrome = findChrome()
  if (!chrome) {
    if (process.env.CI) throw new Error('Chrome not found: the pages cannot be prerendered')
    console.warn('Chrome not found: pages left as the script draws them (no prerender)')
    return
  }
  const server = await serve(distDir, rootPath)
  const origin = `http://127.0.0.1:${server.address().port}`
  const queue = [...files]
  const worker = async () => {
    for (let file = queue.shift(); file; file = queue.shift()) {
      const drawn = await drawPage(chrome, origin + rootPath + addressOf(file))
      const problem = drawnPageProblem(drawn, origin)
      if (problem) throw new Error(`Not published: ${file} drawn wrong, ${problem}`)
      const path = join(distDir, file)
      writeFileSync(path, withDrawnParts(readFileSync(path, 'utf8'), drawn))
    }
  }
  try {
    await Promise.all(Array.from({ length: AT_ONCE }, worker))
  } finally {
    server.close()
  }
  console.log(`Prerendered ${files.length} pages with ${chrome}`)
}
