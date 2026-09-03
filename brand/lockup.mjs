// Lockup generator. Every relationship is expressed as a multiple of the
// wordmark cap height C, so the lockups stay proportional at any size and a
// change to one number rebuilds the whole system.
//
// usage: node lockup.mjs <horizontal|stacked|mark> <markFile> <wordFile> <out.svg> [--clearspace]
import { readFileSync, writeFileSync } from 'node:fs'

const [, , kind, markFile, wordFile, out, ...flags] = process.argv
const showClear = flags.includes('--clearspace')

const inner = (s) => s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '').trim()
const vbW = (s) => parseFloat(/viewBox="0 0 ([\d.]+)/.exec(s)[1])

const markSrc = readFileSync(markFile, 'utf8')
const wordSrc = readFileSync(wordFile, 'utf8')

const C = 100                       // wordmark cap height, the system's unit
const MARK = 2.2 * C                // mark reads larger than the type
const GAP_H = 0.62 * C              // horizontal gap, optically tuned
const GAP_V = 0.60 * C              // stacked gap
const CLEAR = 0.5 * MARK            // clear space on all sides
const wordW = vbW(wordSrc) * (C / 100)
const n = (v) => +v.toFixed(2)

const mark = (x, y, h) => `  <g transform="translate(${n(x)} ${n(y)}) scale(${n(h / 256)})">
${inner(markSrc)}
  </g>`
const word = (x, y) => `  <g transform="translate(${n(x)} ${n(y)}) scale(${n(C / 100)})">
${inner(wordSrc)}
  </g>`

let W, H, body
if (kind === 'horizontal') {
  W = MARK + GAP_H + wordW; H = MARK
  body = [mark(0, 0, MARK), word(MARK + GAP_H, (MARK - C) / 2)]
} else if (kind === 'stacked') {
  W = Math.max(MARK, wordW); H = MARK + GAP_V + C
  body = [mark((W - MARK) / 2, 0, MARK), word((W - wordW) / 2, MARK + GAP_V)]
} else {
  W = MARK; H = MARK; body = [mark(0, 0, MARK)]
}

const guides = showClear ? `
  <g id="clearspace" fill="none" stroke="#FF00FF" stroke-width="2" stroke-dasharray="10 7" opacity="0.85">
    <rect x="${n(-CLEAR)}" y="${n(-CLEAR)}" width="${n(W + CLEAR * 2)}" height="${n(H + CLEAR * 2)}"/>
    <rect x="0" y="0" width="${n(W)}" height="${n(H)}" stroke-dasharray="4 5" opacity="0.5"/>
  </g>` : ''

const pad = showClear ? CLEAR : 0
writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(-pad)} ${n(-pad)} ${n(W + pad * 2)} ${n(H + pad * 2)}">
${body.join('\n')}${guides}
</svg>
`)
console.log(`${kind.padEnd(10)} -> ${out}  ${n(W)} x ${n(H)}  (aspect ${n(W / H)})`)
