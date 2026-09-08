// Render an SVG to a vector PDF at exact physical size via Chromium.
// usage: node topdf.mjs <in.svg> <out.pdf> <widthMm> <heightMm> [--fonts]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const [, , inp, out, wMm, hMm, ...flags] = process.argv
const svg = readFileSync(resolve(inp), 'utf8')
const fonts = flags.includes('--fonts')

const html = `<!doctype html><meta charset="utf-8">
${fonts ? '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&display=swap">' : ''}
<style>
  @page { size: ${wMm}mm ${hMm}mm; margin: 0; }
  html,body { margin:0; padding:0; }
  svg { display:block; width:${wMm}mm; height:${hMm}mm; }
</style>
${svg}`

const b = await chromium.launch({ args: ['--no-sandbox'] })
const p = await b.newPage()
await p.setContent(html, { waitUntil: 'networkidle' })
if (fonts) await p.evaluate(() => document.fonts.ready)
await p.pdf({ path: resolve(out), width: `${wMm}mm`, height: `${hMm}mm`,
              printBackground: true, margin: { top: 0, right: 0, bottom: 0, left: 0 },
              preferCSSPageSize: true })
await b.close()
console.log(`${out}  ${wMm} x ${hMm} mm`)
