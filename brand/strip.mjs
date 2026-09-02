// Strip the proofing layers (#guides, #dieline) so the SVG shows what actually
// prints. Also crops the extra annotation space off the bottom.
import { readFileSync, writeFileSync } from 'node:fs'
const [, , inp, out] = process.argv
let s = readFileSync(inp, 'utf8')
for (const id of ['dieline', 'guides']) {
  const i = s.indexOf(`<g id="${id}"`)
  if (i < 0) continue
  const j = s.indexOf('</g>', s.lastIndexOf('<g', s.indexOf('</svg>')) === i ? i : i)
  // groups here are flat: find the matching close by scanning nesting depth
  let depth = 0, k = i
  while (k < s.length) {
    if (s.startsWith('<g', k)) depth++
    else if (s.startsWith('</g>', k)) { depth--; if (depth === 0) { k += 4; break } }
    k++
  }
  s = s.slice(0, i) + s.slice(k)
}
// crop to the die line itself: drop the annotation strip and the bleed, and
// round the corners the way the cut label actually comes off the press
const vb = /viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)"/.exec(s)
const [, x, , w, h] = vb.map(Number)
const bleed = -x
const LW = +(w - bleed * 2).toFixed(3)
const LH = +(h - 17 - bleed * 2).toFixed(3)
s = s.replace(vb[0], `viewBox="0 0 ${LW} ${LH}"`)
   .replace(/width="[\d.]+mm"/, `width="${LW}mm"`)
   .replace(/height="[\d.]+mm"/, `height="${LH}mm"`)
   .replace('<g id="artwork"', `<clipPath id="cut"><rect x="0" y="0" width="${LW}" height="${LH}" rx="2"/></clipPath>\n  <g clip-path="url(#cut)"><g id="artwork"`)
   .replace('</svg>', '</g>\n</svg>')
writeFileSync(out, s)
console.log('stripped ->', out)
