// Print-ready wrap-label generator for a peptide injection pen.
//
// Every dimension here traces to the pen-geometry and label-production research
// in brand/SPEC.md. The generator refuses to emit a label whose content does not
// fit the pen's real label zone, because a layout that overflows is not a design
// problem you discover at the printer.
//
// Emits one SVG in real millimetres with three separable layers:
//   #artwork  the printed graphic, knocked out where the aperture falls
//   #dieline  outer cut + aperture cut, as CutContour (100% magenta) hairlines
//   #guides   bleed / safe / seam / laminate-free lane / dimensions — PROOF ONLY
//
// usage: node sticker.mjs <config.json> <out.svg>
import { readFileSync, writeFileSync } from 'node:fs'

const [, , cfgPath, out] = process.argv
const cfg = JSON.parse(readFileSync(cfgPath, 'utf8'))

const {
  penDia,                    // MEASURED barrel OD over the rear body, mm
  labelH,                    // label height along the pen axis, mm
  overlap = 5,               // wrap overlap; 4–5 mm working, 3 mm floor
  bleed = 3,                 // outer bleed
  endClear = 7,              // leading strip hides under the tail; keep type out
  windowW, windowH,          // the pen's REAL dose window, mm
  clearance = 3,             // aperture clearance per side (see SPEC)
  apertureR = 2,             // R2.0 minimum — square corners tear
  windowCentreFromTop,       // measured: label's rear edge to window centre, mm
  markFile, markSize, wordFile, wordCap,
  name, colorway, product = '', productCap = 4.4, fields = [],
} = cfg

const C = Math.PI * penDia
const W = +(C + overlap).toFixed(2)
const H = labelH
const front = +(C / 2).toFixed(3)          // front face, seam 180° opposite
const apW = windowW + clearance * 2
const apH = windowH + clearance * 2
const apY = +(windowCentreFromTop - apH / 2).toFixed(3)
const apX = +(front - apW / 2).toFixed(3)

// --- production rules that are not negotiable ------------------------------
const violations = []
if (clearance < 1) violations.push(`aperture clearance ${clearance}mm is below the 1.0mm absolute floor`)
if (apertureR < 2) violations.push(`aperture radius ${apertureR}mm — R2.0 minimum, square corners tear`)
if (overlap < 3) violations.push(`overlap ${overlap}mm is below the 3mm floor`)
if (apY < 3) violations.push(`only ${apY.toFixed(1)}mm of web above the aperture — 3mm minimum, 4–5 preferred`)
if (H - (apY + apH) < 3) violations.push(`only ${(H - apY - apH).toFixed(1)}mm of web below the aperture — 3mm minimum`)
if (apX < 5) violations.push(`aperture sits ${apX.toFixed(1)}mm from the seam — 5mm minimum`)
// only ~120–140° of the barrel is legible head-on; anything wider wraps away
const READABLE = 20
if (apW + 2 > READABLE) violations.push(`aperture + keyline is ${(apW + 2).toFixed(1)}mm wide — over the ${READABLE}mm readable band`)

const PAL = {
  noir:     { bg: '#0B0B0C', fg: '#C8A24A', ink: '#F2EFE8', sub: '#8A8378', rule: '#33302B', band: null },
  clinical: { bg: '#F1EFEA', fg: '#0B0B0C', ink: '#0B0B0C', sub: '#5E646B', rule: '#BFBCB5', band: '#0B0B0C' },
  obsidian: { bg: '#0B0B0C', fg: '#EDE9E1', ink: '#EDE9E1', sub: '#78736C', rule: '#2A2A2E', band: null, ghost: '#191A1D' },
}[colorway]

const inner = (s) => s.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
const vbW = (s) => parseFloat(/viewBox="0 0 ([\d.]+)/.exec(s)[1])
const recolour = (s, c) => s.replace(/#000000/gi, c)
const mm = (v) => +v.toFixed(3)

const markSrc = readFileSync(markFile, 'utf8')
const markScale = markSize / 256
const wordSrc = readFileSync(wordFile, 'utf8')
const wordW = vbW(wordSrc) * (wordCap / 100)
const wordScale = wordCap / 100

const FONT = `font-family="${cfg.typeface || 'Archivo, Helvetica, Arial, sans-serif'}"`
const TYPE = { label: 2.3, foot: 2.25 }    // ≥6pt — the reverse-out print floor
const capW = (s, size, ls) => s.length * (size * 0.70 + ls)

// --- layout ----------------------------------------------------------------
// The aperture's position is fixed by the pen. On most pens the dose window
// sits high on the fixed body, so there is rarely room for the symbol above it;
// the lockup then goes horizontal below the window instead.
const above = apY - 2.5 - 1.5
const crestAbove = above >= markSize + 1.5
const bodyTop = apY + apH + 4.0
const footTop = H - 9.4
const measure = W - endClear * 2

const lockH = crestAbove ? wordCap : markSize + 1.3 + wordCap
const fieldPitch = 4.0
// lockup, 3.0 gap, rule, 2.4 gap, product cap, 1.5 tail
const productBlock = product ? 6.9 + productCap : 0
const needBody = lockH + (product ? 0 : 2.8) + productBlock + fields.length * fieldPitch
if (footTop - bodyTop < needBody) {
  violations.push(`content needs ${needBody.toFixed(1)}mm below the aperture, label offers ${(footTop - bodyTop).toFixed(1)}mm` +
    ` — raise labelH, or drop a field (currently ${fields.length})`)
}
if (violations.length) {
  console.error(`\n${colorway}: cannot build this label\n  - ${violations.join('\n  - ')}\n`)
  process.exit(1)
}

const T = []            // printed ink
const F = []            // foil separation — gold is metal, never a CMYK build
// Hot foil is stamped LAST, on top of the cured black, so it needs no knockout.
// (Cold foil is laid first and would need the black knocked out and registered
// to it — at a 0.43mm stroke that is a guaranteed halo. Hot foil, not cold.)
const METALLIC = colorway === 'noir'
const put = (el, gold) => (gold && METALLIC ? F : T).push(el)
if (colorway === 'obsidian') {
  const gs = (H * 0.46) / 256
  T.push(`    <g transform="translate(${mm(front - (256 * gs) / 2)} ${mm(bodyTop - 1)}) scale(${mm(gs)})">
${recolour(inner(markSrc), PAL.ghost)}
    </g>`)
}

let y = bodyTop
if (crestAbove) {
  T.push(`    <g transform="translate(${mm(front - markSize / 2)} ${mm(apY - 2.5 - markSize)}) scale(${mm(markScale)})">
${recolour(inner(markSrc), PAL.fg)}
    </g>`)
  T.push(`    <g transform="translate(${mm(front - wordW / 2)} ${mm(y)}) scale(${mm(wordScale)})">
${recolour(inner(wordSrc), colorway === 'noir' ? PAL.fg : PAL.ink)}
    </g>`)
  y += wordCap
} else {
  // stacked lockup, centred on the front face
  put(`    <g transform="translate(${mm(front - markSize / 2)} ${mm(y)}) scale(${mm(markScale)})">
${recolour(inner(markSrc), PAL.fg)}
    </g>`, true)
  put(`    <g transform="translate(${mm(front - wordW / 2)} ${mm(y + markSize + 1.3)}) scale(${mm(wordScale)})">
${recolour(inner(wordSrc), colorway === 'noir' ? PAL.fg : PAL.ink)}
    </g>`, true)
  y += markSize + 1.3 + wordCap
}

// contrast band so the dialled number reads against a dark ground
if (PAL.band) {
  T.push(`    <rect x="${-bleed}" y="${mm(apY - 3.6)}" width="${mm(W + bleed * 2)}" height="${mm(apH + 7.2)}" fill="${PAL.band}"/>`)
}
// keyline 1mm outside the cut, so a registration error lands inside a frame the
// eye reads as a design element rather than as a mistake
put(`    <rect x="${mm(apX - 1)}" y="${mm(apY - 1)}" width="${mm(apW + 2)}" height="${mm(apH + 2)}"
      rx="${mm(apertureR + 1)}" fill="none" stroke="${PAL.fg}" stroke-width="0.3"/>`, true)

// --- fields ----------------------------------------------------------------
if (product) {
  y += 3.0
  T.push(`    <rect x="${mm(front - 12)}" y="${mm(y)}" width="24" height="0.16" fill="${PAL.rule}"/>`)
  y += 2.4 + productCap
  T.push(`    <text x="${front}" y="${mm(y)}" text-anchor="middle" fill="${PAL.ink}" ${FONT}
      font-size="${mm(productCap / 0.717)}" font-weight="500" letter-spacing="${mm(productCap * 0.07)}">${product}</text>`)
  y += 1.5
}

y += 3.0
const gutter = fields.length ? Math.max(...fields.map((f) => capW(f, TYPE.label, 0.4))) + 2.4 : 0
const spread = Math.max(fieldPitch, (footTop - 3.4 - y) / Math.max(1, fields.length - 1))
for (const label of fields) {
  T.push(`    <text x="${endClear}" y="${mm(y)}" fill="${PAL.sub}" ${FONT}
      font-size="${TYPE.label}" letter-spacing="0.4">${label}</text>`)
  T.push(`    <rect x="${mm(endClear + gutter)}" y="${mm(y - 0.7)}" width="${mm(measure - gutter)}" height="0.18" fill="${PAL.rule}"/>`)
  y += spread
}

// --- foot ------------------------------------------------------------------
const L1 = 'STORE 2–8 °C · DO NOT FREEZE'
const L2 = 'FOR RESEARCH USE ONLY'
const f1 = (() => { let s = TYPE.foot; while (s > 1.9 && capW(L1, s, 0.26) > measure) s -= 0.05; return +s.toFixed(2) })()
T.push(`    <rect x="${endClear}" y="${mm(footTop)}" width="${mm(measure)}" height="0.18" fill="${PAL.rule}"/>`)
T.push(`    <text x="${endClear}" y="${mm(footTop + 3.0)}" fill="${PAL.sub}" ${FONT} font-size="${f1}" letter-spacing="0.26">${L1}</text>`)
T.push(`    <text x="${endClear}" y="${mm(footTop + 6.2)}" fill="${PAL.sub}" ${FONT} font-size="${TYPE.foot}" letter-spacing="0.26">${L2}</text>`)

// --- guides ----------------------------------------------------------------
const g = []
const dash = (x1, y1, x2, y2, col, d) =>
  `    <line x1="${mm(x1)}" y1="${mm(y1)}" x2="${mm(x2)}" y2="${mm(y2)}" stroke="${col}" stroke-width="0.12" stroke-dasharray="${d}"/>`
g.push(`    <rect x="${-bleed}" y="${-bleed}" width="${mm(W + bleed * 2)}" height="${mm(H + bleed * 2)}" fill="none" stroke="#00A3FF" stroke-width="0.12" stroke-dasharray="1.4 0.9"/>`)
g.push(`    <rect x="${endClear}" y="3" width="${mm(measure)}" height="${mm(H - 6)}" fill="none" stroke="#00C46A" stroke-width="0.12" stroke-dasharray="1.4 0.9"/>`)
g.push(`    <rect x="0" y="0" width="6" height="${H}" fill="#00C46A" opacity="0.12"/>`)
g.push(`    <text x="0.6" y="${mm(H - 1.5)}" fill="#00C46A" ${FONT} font-size="1.6">LAMINATE-FREE 6mm</text>`)
g.push(dash(C, -bleed, C, H + bleed, '#FF9F0A', '2.2 1.1'))
g.push(`    <rect x="${mm(C)}" y="0" width="${overlap}" height="${H}" fill="#FF9F0A" opacity="0.12"/>`)
g.push(dash(front, -bleed, front, H + bleed, '#00A3FF', '3.2 1.3'))
g.push(`    <rect x="${mm(front - 10)}" y="0" width="20" height="${H}" fill="#00A3FF" opacity="0.06"/>`)
for (const yy of [0, H]) g.push(`    <line x1="${front}" y1="${mm(yy === 0 ? -2.2 : H + 2.2)}" x2="${front}" y2="${yy}" stroke="#FF00FF" stroke-width="0.25"/>`)
g.push(`    <text x="${mm(front + 1.2)}" y="-3.2" fill="#00A3FF" ${FONT} font-size="1.8">FRONT FACE — ALIGN TICK TO DOSE WINDOW · readable band ≈ 20mm</text>`)
g.push(`    <text x="${mm(C + 0.8)}" y="${mm(H + 4.2)}" fill="#FF9F0A" ${FONT} font-size="1.8">SEAM · OVERLAP ${overlap}mm</text>`)
g.push(`    <text x="${-bleed}" y="${mm(H + 8)}" fill="#7C8288" ${FONT} font-size="1.9">Ø${penDia}mm measured OD · wrap ${C.toFixed(1)}mm · label ${W} × ${H}mm · datum = bottom-left</text>`)
g.push(`    <text x="${-bleed}" y="${mm(H + 11.4)}" fill="#7C8288" ${FONT} font-size="1.9">window ${windowW}×${windowH}mm → aperture ${apW}×${apH}mm R${apertureR} (${clearance}mm/side) at x${apX} y${apY}</text>`)
g.push(`    <text x="${-bleed}" y="${mm(H + 14.8)}" fill="#7C8288" ${FONT} font-size="1.9">bleed ${bleed}mm · end-clear ${endClear}mm · CutContour = 100M spot, overprint · DELETE #guides BEFORE PRINT</text>`)

const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${mm(W + bleed * 2)}mm" height="${mm(H + bleed * 2 + 17)}mm"
     viewBox="${-bleed} ${-bleed} ${mm(W + bleed * 2)} ${mm(H + bleed * 2 + 17)}">
  <title>${name} — pen wrap label, Ø${penDia}mm, ${colorway}</title>
  <defs>
    <!-- Artwork bleeds 1mm INWARD past the aperture cut, so a registration
         error never shows a white sliver along one edge of the window. -->
    <mask id="aperture">
      <rect x="${-bleed}" y="${-bleed}" width="${mm(W + bleed * 2)}" height="${mm(H + bleed * 2)}" fill="#fff"/>
      <rect x="${mm(apX + 1)}" y="${mm(apY + 1)}" width="${mm(apW - 2)}" height="${mm(apH - 2)}" rx="${mm(apertureR)}" fill="#000"/>
    </mask>
  </defs>

  <g id="artwork" mask="url(#aperture)">
    <rect x="${-bleed}" y="${-bleed}" width="${mm(W + bleed * 2)}" height="${mm(H + bleed * 2)}" fill="${PAL.bg}"/>
${T.join('\n')}
  </g>
${F.length ? `
  <!-- FOIL SEPARATION — hot stamp, one shade. Foil onto a single opaque spot
       black (not a 240% CMYK build) and never over a cured varnish; varnish
       after foiling, not before. Confirm adhesion on a draw-down. -->
  <g id="foil" mask="url(#aperture)">
${F.join('\n')}
  </g>` : ''}

  <!-- CutContour: 100% magenta, set to spot + overprint in the print file -->
  <g id="dieline" fill="none" stroke="#FF00FF" stroke-width="0.25">
    <rect x="0" y="0" width="${W}" height="${H}" rx="2"/>
    <rect x="${apX}" y="${apY}" width="${apW}" height="${apH}" rx="${apertureR}"/>
  </g>

  <!-- PROOFING ONLY — delete this whole group before sending to a printer -->
  <g id="guides">
${g.join('\n')}
  </g>
</svg>
`
writeFileSync(out, svg)
console.log(`${colorway.padEnd(9)} -> ${out}`)
console.log(`  label ${W} × ${H}mm (wrap ${C.toFixed(2)} + ${overlap} overlap) · aperture ${apW}×${apH} at x${apX} y${apY} · lockup ${crestAbove ? 'stacked' : 'horizontal'}`)
