// Geometric wordmark generator for the ALPHA identity.
// Letters are hand-drawn outlines on a 100-unit cap height with a uniform
// 15-unit stem and a flat-apex A. Emits pure <path> geometry, so the wordmark
// carries no font dependency into print.
//
// usage: node wordmark.mjs "ALPHA" out.svg [trackingPct] [fill]
import { writeFileSync } from 'node:fs'

// glyph: [advanceWidth, [{d, rule?}, ...]]
const G = {
  A: [76, [
    { d: 'M30.5 0 H45.5 L76 100 H0 Z M38 26 L58 100 H18 Z', rule: 'evenodd' },
    { d: 'M21 71 H55 V84 H21 Z' },
  ]],
  L: [58, [{ d: 'M0 0 H15 V85 H58 V100 H0 Z' }]],
  P: [66, [
    { d: 'M0 0 H44 C58 0 66 10 66 27 C66 44 58 54 44 54 H15 V100 H0 Z' +
         ' M15 14 H44 C51 14 52 20 52 27 C52 34 51 40 44 40 H15 Z', rule: 'evenodd' },
  ]],
  H: [66, [{ d: 'M0 0 H15 V43 H51 V0 H66 V100 H51 V57 H15 V100 H0 Z' }]],
  W: [82, [{ d: 'M0 0 H15 L26 70 L34 24 H48 L56 70 L67 0 H82 L64 100 H48 L41 58 L34 100 H18 Z' }]],
  O: [64, [
    { d: 'M32 0 C50 0 64 20 64 50 C64 80 50 100 32 100 C14 100 0 80 0 50 C0 20 14 0 32 0 Z' +
         ' M32 14 C21 14 14 29 14 50 C14 71 21 86 32 86 C43 86 50 71 50 50 C50 29 43 14 32 14 Z', rule: 'evenodd' },
  ]],
  F: [58, [{ d: 'M0 0 H58 V14 H15 V43 H51 V57 H15 V100 H0 Z' }]],
  E: [60, [{ d: 'M0 0 H60 V14 H15 V43 H53 V57 H15 V86 H60 V100 H0 Z' }]],
  V: [72, [{ d: 'M0 0 H16 L36 74 L56 0 H72 L46 100 H26 Z' }]],
  R: [68, [
    { d: 'M0 0 H44 C58 0 66 10 66 26 C66 38 61 46 52 50 L68 100 H52 L38 54 H15 V100 H0 Z' +
         ' M15 14 H44 C50 14 51 19 51 26 C51 33 50 40 44 40 H15 Z', rule: 'evenodd' },
  ]],
  X: [72, [{ d: 'M0 0 H18 L36 34 L54 0 H72 L45 50 L72 100 H54 L36 66 L18 100 H0 L27 50 Z' }]],
  Y: [70, [{ d: 'M0 0 H17 L35 41 L53 0 H70 L43 56 V100 H27 V56 Z' }]],
  K: [69, [{ d: 'M0 0 H15 V42 L50 0 H69 L38 46 L70 100 H51 L27 58 L15 72 V100 H0 Z' }]],
  S: [67, [{ d: 'M63 27 H48 C47 18 41 13 32 13 C23 13 17 18 17 26 C17 33 22 37 34 39 L44 41 C59 44 67 53 67 69 C67 88 53 101 33 101 C14 101 1 90 0 72 H15 C16 82 23 88 33 88 C44 88 52 82 52 72 C52 64 47 59 34 57 L24 55 C10 52 2 43 2 27 C2 10 15 -1 32 -1 C50 -1 62 11 63 27 Z' }]],
  D: [70, [{ d: 'M0 0 H38 C58 0 70 18 70 50 C70 82 58 100 38 100 H0 Z M15 14 V86 H38 C50 86 55 74 55 50 C55 26 50 14 38 14 Z', rule: 'evenodd' }]],
  C: [68, [{ d: 'M67 35 H52 C50 22 43 14 34 14 C22 14 15 27 15 50 C15 73 22 86 34 86 C43 86 50 78 52 65 H67 C65 87 52 100 34 100 C13 100 0 81 0 50 C0 19 13 0 34 0 C52 0 65 13 67 35 Z' }]],
  N: [68, [{ d: 'M0 0 H17 L53 66 V0 H68 V100 H51 L15 34 V100 H0 Z' }]],
  I: [15, [{ d: 'M0 0 H15 V100 H0 Z' }]],
  ' ': [40, []],
}

// optical kerning: pairs whose sidebearings collide or gape
const KERN = {
  AL: -9, LP: -3, PH: -2, HA: -7, AW: -12, WO: -5, OL: -5, LF: -5,
  AV: -13, VE: -4, ER: -1, RA: -7, AA: -6, LA: -3, XA: -8, AX: -8,
  LY: -10, YK: -8, KO: -4, OS: -3, RD: -2, HA2: 0, AN: -3, NI: -2, IS: -3, CA: -5,
  PA: -8, AP: -6, HO: -3, OH: -3, WA: -11, AH: -2,
}

const [, , text = 'ALPHA', out = 'wordmark.svg', trackPct = '16', fill = '#000000'] = process.argv
const track = parseFloat(trackPct) // tracking in cap-height units (= % of cap height)

const s = text.toUpperCase()
let x = 0
const parts = []
for (let i = 0; i < s.length; i++) {
  const ch = s[i]
  const g = G[ch]
  if (!g) throw new Error(`no glyph for "${ch}" — add it to wordmark.mjs`)
  const [adv, subs] = g
  for (const sub of subs) {
    parts.push(`    <path transform="translate(${+x.toFixed(2)} 0)" d="${sub.d}"${sub.rule ? ` fill-rule="${sub.rule}"` : ''}/>`)
  }
  x += adv
  if (i < s.length - 1) x += track + (KERN[ch + s[i + 1]] || 0)
}
const W = +x.toFixed(2)
writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} 100">
  <g fill="${fill}">
${parts.join('\n')}
  </g>
</svg>
`)
console.log(`${text} -> ${out}  (viewBox 0 0 ${W} 100, aspect ${(W / 100).toFixed(3)})`)
