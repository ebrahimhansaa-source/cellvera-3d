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
and no manufacturer identifier**. Those fields are left blank for whoever is
legally responsible for the product to complete. The foot carries a research-use
statement and storage conditions only.
