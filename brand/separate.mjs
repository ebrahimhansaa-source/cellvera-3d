// Split a sticker SVG into press-ready separations, keeping the full bleed box.
//   press  artwork + foil + die line   (position/visual reference)
//   die    die line only               (the cut path)
//   foil   foil only                   (the stamping die artwork)
//   ink    artwork only                (what the press prints)
// usage: node separate.mjs <sticker.svg> <outDir> <basename>
import { readFileSync, writeFileSync } from 'node:fs'

const [, , inp, dir, base] = process.argv
const src = readFileSync(inp, 'utf8')

const grab = (id) => {
  const i = src.indexOf(`<g id="${id}"`)
  if (i < 0) return ''
  let depth = 0, k = i
  while (k < src.length) {
    if (src.startsWith('<g', k)) depth++
    else if (src.startsWith('</g>', k)) { depth--; if (!depth) { k += 4; break } }
    k++
  }
  return src.slice(i, k)
}
const defs = /<defs>[\s\S]*?<\/defs>/.exec(src)?.[0] ?? ''
const vb = /viewBox="(-?[\d.]+) (-?[\d.]+) ([\d.]+) ([\d.]+)"/.exec(src)
const [, x, y, w, h] = vb.map(Number)
const bleed = -x
const H = +(h - 17).toFixed(3)            // drop the annotation strip, keep the bleed
const W = +w.toFixed(3)

const layers = { ink: grab('artwork'), foil: grab('foil'), die: grab('dieline') }
const wrap = (body, bg) => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${H}mm"
     viewBox="${x} ${y} ${W} ${H}">
  ${defs}
${bg ? `  <rect x="${x}" y="${y}" width="${W}" height="${H}" fill="${bg}"/>` : ''}
${body}
</svg>
`
const out = {
  press: wrap(layers.ink + '\n' + layers.foil + '\n' + layers.die),
  ink:   wrap(layers.ink),
  // the foil page is what a die-maker cuts from: solid, on white
  foil:  wrap(layers.foil.replace(/#C8A24A/gi, '#000000'), '#FFFFFF'),
  die:   wrap(layers.die),
}
for (const [k, v] of Object.entries(out)) writeFileSync(`${dir}/${base}-${k}.svg`, v)
console.log(`${base}: ${W} x ${H} mm (incl. ${bleed}mm bleed) -> press / ink / foil / die`)
