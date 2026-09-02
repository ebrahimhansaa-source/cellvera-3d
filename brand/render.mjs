// Render SVG/HTML files to PNG for visual proofing.
// usage: node render.mjs <file.svg|file.html> <out.png> [width] [height] [bg]
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const [, , input, out, w = '1200', h = '0', bg = '#ffffff'] = process.argv
const file = resolve(input)
const browser = await chromium.launch({ args: ['--no-sandbox'] })
const page = await browser.newPage({
  viewport: { width: +w, height: +h || 800 },
  deviceScaleFactor: 2,
})
if (file.endsWith('.svg')) {
  const svg = readFileSync(file, 'utf8')
  await page.setContent(
    `<body style="margin:0;background:${bg === 'transparent' ? 'transparent' : bg};display:flex;align-items:center;justify-content:center">
       <div style="width:${w}px">${svg.replace(/<svg /, '<svg style="width:100%;height:auto;display:block" ')}</div>
     </body>`,
  )
} else {
  await page.goto('file://' + file)
}
await page.waitForTimeout(350)
const el = await page.$('body')
await el.screenshot({ path: resolve(out), omitBackground: bg === 'transparent' })
await browser.close()
console.log('rendered ->', out)
