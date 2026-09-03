import math, re, sys
def seg_dist(p, a, b):
    ax,ay=a; bx,by=b; px,py=p
    dx,dy=bx-ax,by-ay; L2=dx*dx+dy*dy
    t=0 if L2==0 else max(0,min(1,((px-ax)*dx+(py-ay)*dy)/L2))
    return math.hypot(px-(ax+t*dx), py-(ay+t*dy))

def seg_seg(a1,a2,b1,b2):
    return min(seg_dist(a1,b1,b2), seg_dist(a2,b1,b2), seg_dist(b1,a1,a2), seg_dist(b2,a1,a2))

def parse(d):
    nums = [float(x) for x in re.findall(r'-?\d+\.?\d*', d)]
    return [(nums[i], nums[i+1]) for i in range(0, len(nums)-1, 2)]

def report(path, sw, mark_mm):
    s = open(path).read()
    paths = re.findall(r'<path d="([^"]+)"', s)
    outline = parse(paths[0]); eyes = [parse(p) for p in paths[1:]]
    segs = [(outline[i], outline[(i+1) % len(outline)]) for i in range(len(outline))]
    k = mark_mm / 256.0
    print(f"  {path.split('/')[-1]}  stroke {sw}  at {mark_mm}mm -> {sw*k:.3f}mm")
    worst = 1e9
    for n, eye in enumerate(eyes):
        for i in range(len(eye)-1):
            for (a, b) in segs:
                gap = seg_seg(eye[i], eye[i+1], a, b) - sw   # both strokes: 2 x half-width
                worst = min(worst, gap)
    print(f"    tightest eye-to-outline gap: {worst:.2f} units = {worst*k:.3f} mm", end='  ')
    print("OK" if worst*k >= 0.40 else ("MARGINAL" if worst*k >= 0.20 else "FAILS FOIL FLOOR"))
    return worst*k

print("hot foil: floor 0.20mm, safe working 0.35mm, specify 0.40mm for a brand mark\n")
report('brand/marks/mark-clinical.svg', 13, 6.5)
report('brand/marks/mark-clinical-sm.svg', 17, 6.5)
