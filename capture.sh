#!/usr/bin/env bash
set -euo pipefail
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"
: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an output directory outside the project.}"
case "$CAPTURE_DIR/" in
  "$PROJECT_DIR/"*) echo 'CAPTURE_DIR must be outside the project source.' >&2; exit 1 ;;
esac
/usr/bin/time -p mkdir -p "$CAPTURE_DIR"
/usr/bin/time -p node --input-type=module <<'NODE'
import { createRequire } from 'node:module'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const started = Date.now()
const log = (label, from = started) => console.log(`${label}: ${(Date.now() - from) / 1000}s`)
const runtime = join(process.env.HOME, '.local/share/omgithub-playwright')
const require = createRequire(join(runtime, 'package.json'))
let chromium, config
try {
  chromium = require('playwright').chromium
  config = JSON.parse(readFileSync(join(runtime, process.platform === 'darwin' ? 'metal.json' : 'linux.json'), 'utf8'))
  if (process.platform === 'linux') process.env.DISPLAY ||= ':' + readFileSync(join(runtime, 'display'), 'utf8').trim()
} catch (error) {
  console.error(`Browser setup unavailable: ${error.message}`)
  process.exit(75)
}
const url = process.env.CAPTURE_URL
const output = process.env.CAPTURE_DIR
const transient = error => Object.assign(error, { exitCode: 75 })
let browser
try {
  let phase = Date.now()
  browser = await chromium.launch({ ...config.browser.launchOptions, timeout: 30000 }).catch(error => { throw transient(error) })
  log('Browser launch', phase)
  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    phase = Date.now()
    const page = await browser.newPage({ viewport: { width, height } }).catch(error => { throw transient(error) })
    page.setDefaultTimeout(30000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const response = await page.goto(url, { waitUntil: 'load', timeout: 45000 }).catch(error => { throw transient(error) })
    if (!response?.ok()) {
      const status = response?.status()
      throw Object.assign(new Error(`Preview navigation returned HTTP ${status ?? 'no response'}`), {
        exitCode: !status || [408, 429, 500, 502, 503, 504].includes(status) ? 75 : 1
      })
    }
    log(`${name} navigation`, phase)
    phase = Date.now()
    await page.locator('#veil').waitFor({ state: 'visible', timeout: 30000 })
    await page.locator('#begin').click()
    await page.waitForFunction(() => {
      const canvas = document.querySelector('canvas')
      return canvas && canvas.width > 0 && canvas.height > 0 && document.querySelector('#hud')?.classList.contains('on')
    }, { timeout: 30000 })
    await page.waitForTimeout(1400)
    if (errors.length) throw new Error(`Application rendering error: ${errors.join('; ')}`)
    log(`${name} rendered`, phase)
    phase = Date.now()
    await page.screenshot({ path: join(output, `final-${name}.png`), timeout: 30000 })
    log(`${name} screenshot`, phase)
    await page.close()
  }
} catch (error) {
  console.error(error)
  process.exitCode = error.exitCode || 1
} finally {
  if (browser) {
    const phase = Date.now()
    try { await browser.close() } catch (error) { console.error(error); process.exitCode ||= 75 }
    log('Browser close', phase)
  }
  log('Capture total')
}
NODE
