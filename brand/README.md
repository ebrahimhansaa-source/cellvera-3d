# ALPHA — brand + pen label

Read `SPEC.md` first: it carries the production numbers and the five
measurements needed to make these files final.

```
CHOSEN: Clinical mark, noir + gold. See sheet.html and SPEC.md section 8.

marks/     mark-clinical.svg    CHOSEN — display cut, 12mm and above
           mark-clinical-sm.svg CHOSEN — small cut, below 12mm (foil-tuned)
           lockup-*.svg         the three approved lockups
           mark-alpha.svg       wolf whose brow + muzzle form a capital A
           mark-apex.svg        solid front-facing wolf head
           mark-clinical.svg    single-weight monoline wolf
           mark-alpha-bold.svg  the A taken to its maximum
           mark-rounded.svg     domed skull, curved ruff
           mark-sigil.svg       brow band + muzzle, two shapes
           mark-monogram.svg    the letter A grows the ears
           mark-hex.svg         wolf knocked out of a hexagon
           mark-roundel.svg     apothecary seal
           mark-helix.svg       head drawn as a peptide chain
           wordmark-*.svg       outlined geometric wordmarks (no font needed)
pen/       sticker-rtt30.svg    print file: #artwork / #foil / #dieline / #guides
           sticker-noir.svg     earlier colourway variants
           sticker-clinical.svg
           sticker-obsidian.svg
pdf/       ALPHA-Rtt30-pen-label.pdf  5pp: press / ink / foil / die / spec
proof/     rendered proofs and pen mockups
dossier.html                    the concept review page
```

Every mark is pure single-colour geometry on a 256 grid, filled `#000000`
only — recolouring is a find/replace, and there is no font dependency
anywhere in the artwork.

## Regenerating for a different pen

```bash
node brand/sticker.mjs config.json out.svg
node brand/lockup.mjs horizontal <mark> <wordmark> out.svg [--clearspace]
node brand/separate.mjs sticker.svg outDir base   # press / ink / foil / die
node brand/topdf.mjs in.svg out.pdf 62.84 60      # exact-size vector PDF
```

`config.json` takes the measured pen geometry. The generator refuses to emit a
label that breaks a production rule (aperture clearance, R2 corner minimum, 3 mm
webs, 5 mm seam clearance, the ~20 mm readable arc) rather than letting the
error reach a printer.

```bash
node brand/wordmark.mjs "ALPHAVERA" out.svg 13     # outlined wordmark
node brand/render.mjs in.svg out.png 900 0 "#fff"  # proof any SVG
node brand/strip.mjs  in.svg out.svg               # drop #guides + #dieline
node brand/mockup.mjs label.png out.png '{"dia":16.5,"circ":51.84,...}'
```
