# ALPHA — pen wrap label, production spec

Everything below traces to research done for this job. Figures marked
**MEASURE** are the ones that must come off the actual pen; getting them from a
datasheet or a photograph is how a print run gets scrapped.

## 1. The one thing that decides everything

**Measure your pen. Do not trust a nominal diameter.**

Moulded barrels carry ±0.15–0.30 mm on OD (±0.5–0.9 mm on circumference), have
draft along their length, and are often slightly oval. Wrap a strip of paper
around ten real pens from at least two mould cavities, mark the overlap, and
**use the largest circumference you measure.**

Five numbers, all in mm:

| # | Measurement | Why it decides something |
|---|---|---|
| 1 | Barrel OD over the **rear body** (not the cartridge holder) | sets label width |
| 2 | Dose window **clear opening**, W × H | sets aperture size |
| 3 | Dose-knob **seam** to window **centre** | sets aperture position |
| 4 | Dose-knob seam to the **cap seat line** | sets maximum label height |
| 5 | Whether the rear body is a **true cylinder** or stepped | a flat label cannot cross a step |

### Why never measure from the end of the pen
On most pens the dose knob **screws out as you dial** — 0.47 mm per unit on a
KwikPen, 0.53 on a FlexPen, up to 0.82 on some reusable pens. At 60 units the
pen's end has moved ~30 mm. Dimension from the **fixed-body seam**, never from
the thumb end.

### The two boundaries the label must not cross
- **Rear:** stop 4–5 mm short of the dose-knob seam (3 mm is acceptable only on
  non-extending-button pens such as the FlexTouch class). The knob rotates; a
  label bridging it shears off.
- **Front:** stop 2–3 mm behind the **cap seat line**. If the cap seats on the
  label, the pen stops re-capping. On reusable pens, the cartridge-holder thread
  joint is a hard no-go — it unscrews at every refill.

## 2. Label width from measured diameter

Width = π × measured OD + overlap. Overlap onto itself, 4–5 mm. Never butt-join.

| Barrel Ø | Circumference | W @ 4 mm lap | W @ 5 mm lap |
|---|---|---|---|
| 15.0 | 47.1 | 51.1 | 52.1 |
| 15.2 | 47.8 | 51.8 | 52.8 |
| 16.0 | 50.3 | 54.3 | 55.3 |
| 16.5 | 51.8 | 55.8 | 56.8 |
| 16.8 | 52.8 | 56.8 | 57.8 |
| 17.5 | 55.0 | 59.0 | 60.0 |
| 18.0 | 56.5 | 60.5 | 61.5 |
| 19.0 | 59.7 | 63.7 | 64.7 |
| 19.4 | 60.9 | 64.9 | 65.9 |
| 20.0 | 62.8 | 66.8 | 67.8 |
| 22.0 | 69.1 | 73.1 | 74.1 |

Published rear-body diameters worth knowing: FlexPen 15.2, Biosulin 15.0,
NovoPen 4 15.5, KwikPen 16.8, Itango 17.0, HumaPen Luxura 17.5, ClikSTAR 19.4,
InPen 19.0 max. **One label width cannot serve this range.**

## 3. The aperture

The window aperture must be bigger than the real dose window by everything that
can move:

| Source of error | Laser + jig | Die + hand-applied |
|---|---|---|
| Cut-to-print registration | ±0.20 | ±0.50 |
| Film movement across a 60 mm web | ±0.15 | ±0.20 |
| Application placement | ±0.50 | ±1.50 |
| Pen moulding tolerance | ±0.15 | ±0.15 |
| **Worst case** | **±1.00** | **±2.35** |

- **3.0 mm clearance per side** is what these files use, with a printed keyline
  1 mm outside the cut. A registration error then lands *inside a frame the eye
  reads as a design element* instead of looking like a mistake.
- 1.5 mm/side is the minimum with a laser and an application jig; 2.5 mm/side
  hand-applied. **1.0 mm/side is the absolute floor under any process.**
- **R2.0 mm corners minimum. Never square.** A square internal corner is a crack
  tip in a face under permanent bending tension, it is where the die leaves
  uncut nicks, and it is the first place a thumbnail or an alcohol swab lifts.
- **Web ≥3 mm** between the aperture and the label edge (4–5 preferred), and
  **≥5 mm from the seam**.
- Artwork **bleeds 1 mm inward past the aperture cut**, so a registration error
  never shows a white sliver along one edge of the window.

## 4. Material

| Layer | Spec | Why |
|---|---|---|
| Face | **50–60 µm MDO-PE**, or 36 µm white PET | Bending stiffness goes as thickness **cubed**. Refuse 50 µm BOPP — it is the trade default and it flags on a 16 mm barrel. |
| Adhesive | **Permanent solvent acrylic**, rated for small-diameter PE/PP | IPA dissolves rubber hot-melts, skin oils plasticise them, and they cold-flow out of every die-cut edge — including the whole aperture perimeter. |
| Laminate | **23 µm clear PP, gloss**, flood | Matte is mechanically softer: a thumbnail leaves a permanent burnish streak. Keep face + laminate **≤75–85 µm total**. |
| Cut | **Camera-registered laser**, kiss-cut | Zero tooling, ±0.1–0.2 mm registration, cuts the aperture and the outline in one pass, and heat-seals the cut edge against IPA wicking. |

Two things that must be named line items on the RFQ, or they will not happen:
- **"Hand-weeding of internal aperture waste."** A hole inside a label makes a
  second matrix island that does not strip with the outer ladder. Otherwise the
  labels arrive with rectangles still in the windows.
- **"6 mm laminate-free / varnish-free lane along the leading edge."** The tail
  cannot bond to a laminated leading edge, and every tail will lift.

## 5. Artwork handoff

- Built flat at the developed size, **1 SVG user unit = 1 mm**.
- Layers: `#artwork`, `#dieline`, `#guides`. **Delete `#guides` before print.**
- Die line is **100% magenta (#FF00FF)**, to be set as a spot colour named
  `CutContour`, stroke only, **overprint on**.
- Bleed 3 mm on the outer contour. Safe area 3 mm inside the cut, 2 mm clear of
  the aperture, **7 mm clear of each end** — the leading strip hides under the
  tail and the trailing end wraps out of sight.
- **Only ~120–140° of the barrel is legible head-on.** Critical content lives in
  a **20 mm central band** centred on the front face; everything else is
  secondary by definition.
- Type: **6–7 pt practical minimum**, 5 pt is the physical print floor, and
  reverse-out type must not go below 6 pt. No condensed faces.
- **Outline all type before sending.** The wordmark in `brand/marks/` is already
  outlined geometry; the small placeholder type in the sticker files is set in
  Helvetica and must be converted to paths (or replaced) by whoever finalises it.
- Colour: build **CMYK against the converter's ICC profile** and supply a Pantone
  reference as a target only. At 100–2000 pieces every "spot" is simulated in
  CMYK anyway.
- **Metallic gold must be real metal** — foil or a metallised face stock. CMYK
  gold prints as flat mustard.

## 6. Application

Apply at **18–25 °C on a dry, room-temperature barrel**, seam 180° opposite the
dose window, and **dwell 24–72 h before the pen goes anywhere near a fridge**.
Labelling a cold pen straight out of refrigeration is the classic failure:
condensation blocks wet-out and the label releases days later.

## 7. Regulatory

These files deliberately carry **no NDC, no Rx-only legend, no approval number,
and no manufacturer identifier**. The foot carries a research-use statement and
storage conditions only.

The label states the product (**Rtt30**) as printed copy rather than as a ruled
field. That is the better call on a laminated face — ink written on an
overlaminate smears — but it does mean the label is product-specific: a
different compound is a different die-free artwork change, not a pen stroke.
`product` in the sticker config sets it, and the layout re-solves around it.

## 8. The gold, and the black

The mark is foiled, not printed. Everything in this section is why.

### Process: hot foil
At 100-2000 pieces, hot stamping is the call. An engraved magnesium die runs
roughly $80-400 with a 3-7 working day lead, and magnesium's weakness (wear) is
irrelevant at this volume. It also gives a 60-120 um deboss, so the gold is a
thing you can feel through the label rather than just a colour.

**Hot foil is stamped last, on top of the cured black, so it needs no knockout.**
Cold foil is the opposite: it is laid down first and the black must be knocked
out and registered to it. At our 0.43 mm stroke, cold foil's +/-0.10-0.15 mm
register error is 25-35% of a stroke width and puts a visible silver halo down
one side of every line. **Hot foil, not cold.** That single difference decides it.

### Line minimums (hot foil)

| | Absolute floor | Safe working | Specify for a brand mark |
|---|---|---|---|
| Positive line | 0.20 mm | 0.35 mm | **0.40 mm** |
| Gap between foil strokes / reversed detail | 0.20 mm | 0.40 mm | **0.40 mm** |

Sources cluster tightly: die houses publish 0.10 mm (brass/copper) to 0.20 mm
(magnesium) as a *die-capability* floor; converters recommend 0.20 mm; Foilco
put pristine results at 1 pt = 0.353 mm. The 0.40 mm figure is the one to design
to, because a die floor is not a quality target.

**What this did to the artwork.** The Clinical mark at 6.5 mm on the pen:

- Display cut stroke = 0.330 mm — **below the safe working minimum. Not usable.**
- Small cut stroke = 0.432 mm — clears it.
- But the heavier stroke closed the gap between the eye slots and the head
  outline to **0.159 mm, under the absolute floor** — the foil would bridge there
  and the eyes would fill in solid.
- So the small cut also has its **eye slots shortened by 36%**, opening that gap
  to **0.420 mm**. That is the whole reason the two cuts differ by more than
  stroke weight, and why the small cut is not just the display cut scaled.

Re-run the check with `python3` against `brand/marks/` if the mark is ever
edited; the tightest clearance is not somewhere you would think to look.

### Gold
- **Target: PANTONE 872 C** (873 C if you want it warmer). The coated metallic
  run is 871-877 C, walking yellow to copper; 874-876 read bronze on a black
  ground and go muddy. Do not spec off a screen or a converted hex.
- No Pantone chip predicts a foil. They are pigmented offset inks on paper; foil
  is vacuum-metallised aluminium. **A physical draw-down on the actual face stock
  must be signed off before anything runs.**
- Foil families that are real and orderable: **Kurz LUXOR/ALUFIN** (MSU for mixed
  substrates; e.g. LUXOR MTC/MHC 220 is a widely stocked bright gold), **API**,
  **Crown Roll Leaf** (Satin and Matt grades flagged for narrow-web label
  presses), **Univacco**, **Foilco** (UK). The coating code is the converter's
  choice, driven by substrate and press - not the brand's.
- **If foil is genuinely off the table**, do not use a flat CMYK tint; that is
  how a premium job ends up mustard. Build a three-stop gradient - highlight
  C5 M10 Y42 K0, body C18 M32 Y80 K4, shadow C38 M55 Y100 K22 - with one light
  direction across the whole range, plus a spot gloss varnish restricted to the
  gold shapes. The varnish is where the metal feel comes from; without it the
  build is inert.

### Black
- Use a **dedicated opaque spot black**, run solid, double-hit if offered. One
  plate: no misregistration fringe, no moire, no trapping.
- If a CMYK build is unavoidable, pull it slightly warm so the gold does not read
  green against it: **C50 M42 Y42 K100 (234% TAC)**. Do not go warmer.
- Ceiling 240% on film. On a digital press, rich black is usually the wrong call
  - K alone is already dense. Ask the converter for their profile and honour it.
- **Never foil over a cured varnish or a heavy ink build.** Sequence: black,
  then foil, then varnish. Confirm with the converter before artwork is released.

### Two things that only show up on the real object
- **Gold has no single appearance on a cylinder.** On a 16 mm barrel the foil
  reads as a bright band down the middle and goes dead brown-grey where the
  surface turns away. Your gold only exists on the front-facing 90-120 degrees -
  which is exactly where the lockup is placed. **Never approve a pen label lying
  flat.**
- **Test the smallest gold element on the draw-down**, not just the solid. Here
  that is the eye slots, at 0.42 mm.


## 9. PDF handoff

`brand/pdf/ALPHA-Rtt30-pen-label.pdf` — five pages, vector, Archivo embedded as
a subset:

| Page | Size | Contents |
|---|---|---|
| 1 Press | 62.84 x 60 mm | Artwork + foil + die line together. Position reference, not a separation. |
| 2 Ink | 62.84 x 60 mm | What the press prints: black ground and secondary type. |
| 3 Foil | 62.84 x 60 mm | Stamping-die artwork, solid on white. |
| 4 Die | 62.84 x 60 mm | Cut path only. Map to a spot named `CutContour`, stroke only, overprint on. |
| 5 Spec | A4 | Geometry, material, foil and black, and the two RFQ line items. |

Separations are supplied as pages because a PDF written by a browser engine
cannot carry spot channels or layers. The **SVG remains the editable master** —
`brand/pen/sticker-rtt30.svg` has `#artwork`, `#foil`, `#dieline` and `#guides`
as real groups.

**Colour in the PDF is RGB.** Convert against the converter's own ICC profile;
the gold on page 1 is a foil *reference*, not a printable build. This is
consistent with section 5: build CMYK against their profile, not against a
generic one.

Regenerate after any artwork change:

```bash
node brand/sticker.mjs config.json brand/pen/sticker-rtt30.svg
node brand/separate.mjs brand/pen/sticker-rtt30.svg /tmp/sep rtt30
node brand/topdf.mjs /tmp/sep/rtt30-press.svg out.pdf 62.84 60
```
