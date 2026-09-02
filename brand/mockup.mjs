// Render a peptide injection pen with a wrap label mapped onto the barrel.
// The label PNG must have a TRANSPARENT aperture so the dose window shows through.
//
// usage: node mockup.mjs <label.png> <out.png> [opts-json]
//   opts: {dia, labelW, labelH, labelTopMm, rot, dose, bg, scale}
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const [, , inPng, out, optsRaw = '{}'] = process.argv
const o = JSON.parse(optsRaw)
const dia = o.dia ?? 19          // barrel diameter mm
const labelW = o.labelW ?? 62    // label width mm (the wrap)
const labelH = o.labelH ?? 70    // label height mm (along pen axis)
const labelTop = o.labelTopMm ?? 26 // mm from the pen's rear end to label top edge
const rot = o.rot ?? 0           // rotational offset, fraction of circumference
const circ = o.circ ?? Math.PI * dia   // the wrap; the rest of the label is overlap
const dose = o.dose ?? '2.5'
const bg = o.bg ?? '#0e0f12'
const scale = o.scale ?? 9       // px per mm
const b64 = readFileSync(resolve(inPng)).toString('base64')

// pen anatomy, mm from the REAR (dose-knob) end
const PEN = {
  total: 165, button: 6, knob: 18, body: 74, collar: 5, cartridge: 47, tip: 15,
  windowFromRear: 41, windowW: 10, windowH: 6,
}

const W = Math.round(dia * scale * 3.4)
const H = Math.round(PEN.total * scale + 120)

const html = `<!doctype html><meta charset="utf-8">
<body style="margin:0;background:${bg}">
<canvas id="c" width="${W}" height="${H}"></canvas>
<script>
const S=${scale}, DIA=${dia}, LW=${labelW}, LH=${labelH}, LTOP=${labelTop}, ROT=${rot}, CIRC=${circ};
const PEN=${JSON.stringify(PEN)}, DOSE=${JSON.stringify(dose)};
const c=document.getElementById('c'), g=c.getContext('2d');
const cx=c.width/2, R=(DIA/2)*S, PT=60;
const mm=v=>v*S;

// --- helper: a shaded cylinder segment
function tube(y0,h,r,stops,rounded){
  const gr=g.createLinearGradient(cx-r,0,cx+r,0);
  stops.forEach(([p,col])=>gr.addColorStop(p,col));
  g.fillStyle=gr; g.beginPath();
  if(rounded){ g.moveTo(cx-r,y0+r*0.5); g.quadraticCurveTo(cx-r,y0,cx,y0);
    g.quadraticCurveTo(cx+r,y0,cx+r,y0+r*0.5); }
  else { g.moveTo(cx-r,y0); g.lineTo(cx+r,y0); }
  g.lineTo(cx+r,y0+h); g.lineTo(cx-r,y0+h); g.closePath(); g.fill();
}
const PLASTIC=[[0,'#2c2f35'],[0.14,'#5c6169'],[0.34,'#b9bec7'],[0.5,'#e7eaee'],
               [0.66,'#b4b9c2'],[0.87,'#54585f'],[1,'#24272c']];
const DARK=[[0,'#141519'],[0.14,'#26282e'],[0.36,'#4a4e57'],[0.5,'#5d626c'],
            [0.66,'#43474f'],[0.87,'#1e2025'],[1,'#0e0f12']];
const STEEL=[[0,'#3d4149'],[0.16,'#7d838d'],[0.36,'#d2d7de'],[0.5,'#f0f3f6'],
             [0.66,'#c8cdd4'],[0.87,'#6b7079'],[1,'#33363c']];

// --- lay out sections from the rear (top of image) downward
let y=PT;
const secs=[];
const push=(name,len,r,st,rounded)=>{secs.push({name,y0:y,h:mm(len),r,st,rounded}); y+=mm(len);};
push('button', PEN.button, R*0.72, STEEL, true);
push('knob',   PEN.knob,   R*0.94, DARK);
push('body',   PEN.body,   R,      PLASTIC);
push('collar', PEN.collar, R*1.02, STEEL);
push('cart',   PEN.cartridge, R*0.97, PLASTIC);
push('tip',    PEN.tip,   R*0.55, STEEL, false);
secs.forEach(s=>tube(s.y0,s.h,s.r,s.st,s.rounded));

// rounded nose on the tip
const t=secs[5];
g.fillStyle='#8f959d'; g.beginPath();
g.moveTo(cx-t.r,t.y0+t.h-mm(6));
g.quadraticCurveTo(cx-t.r,t.y0+t.h,cx,t.y0+t.h);
g.quadraticCurveTo(cx+t.r,t.y0+t.h,cx+t.r,t.y0+t.h-mm(6));
g.closePath(); g.fill();

// cartridge liquid hint
const cart=secs[4];
g.save(); g.globalAlpha=.30; g.fillStyle='#dfe6ec';
g.fillRect(cx-cart.r*0.62, cart.y0+mm(6), cart.r*1.24, cart.h-mm(12)); g.restore();

// knob grip ridges
const knob=secs[1];
g.save(); g.globalAlpha=.5;
for(let i=0;i<9;i++){ const yy=knob.y0+mm(2)+i*mm(1.8);
  g.strokeStyle='rgba(0,0,0,.55)'; g.lineWidth=1.4;
  g.beginPath(); g.moveTo(cx-knob.r*0.92,yy); g.lineTo(cx+knob.r*0.92,yy); g.stroke(); }
g.restore();

// --- DOSE WINDOW on the body, drawn BEFORE the label so it shows through
const winY = PT + mm(PEN.windowFromRear) - mm(PEN.windowH/2);
const wW = mm(PEN.windowW), wH = mm(PEN.windowH);
g.save();
g.fillStyle='#0d0e11';
g.beginPath(); g.roundRect(cx-wW/2, winY, wW, wH, mm(1.2)); g.fill();
g.strokeStyle='rgba(255,255,255,.18)'; g.lineWidth=1.2; g.stroke();
g.fillStyle='#f2f4f7';
g.font='700 '+Math.round(wH*0.74)+'px Liberation Sans, Arial, sans-serif';
g.textAlign='center'; g.textBaseline='middle';
g.fillText(DOSE, cx, winY+wH*0.53);
g.restore();

// --- wrap the label around the barrel
const img=new Image();
img.onload=()=>{
  const sw=Math.round(LW*S*2), sh=Math.round(LH*S*2);   // supersample the source
  const off=document.createElement('canvas'); off.width=sw; off.height=sh;
  off.getContext('2d').drawImage(img,0,0,sw,sh);
  const src=off.getContext('2d').getImageData(0,0,sw,sh);
  const dw=Math.round(2*R), dh=Math.round(LH*S);
  const tmp=document.createElement('canvas'); tmp.width=dw; tmp.height=dh;
  const dst=tmp.getContext('2d').createImageData(dw,dh);
  for(let px=0;px<dw;px++){
    const x=px-R+0.5, tt=Math.max(-1,Math.min(1,x/R)), th=Math.asin(tt);
    const cpx=(CIRC/LW)*sw;                      // pixels per full turn
    let u=(CIRC/2/LW)*sw + (th/(2*Math.PI))*cpx + ROT*cpx;
    u=((u%cpx)+cpx)%cpx;
    const su=Math.min(sw-1,Math.floor(u));
    const shade=Math.pow(Math.cos(th),0.5);
    const spec=Math.pow(Math.max(0,Math.cos(th+0.4)),26)*0.5;
    for(let py=0;py<dh;py++){
      const sy=Math.min(sh-1,Math.floor(py*sh/dh));
      const si=(sy*sw+su)*4, di=(py*dw+px)*4;
      dst.data[di  ]=Math.min(255,src.data[si  ]*shade+spec*255);
      dst.data[di+1]=Math.min(255,src.data[si+1]*shade+spec*255);
      dst.data[di+2]=Math.min(255,src.data[si+2]*shade+spec*255);
      dst.data[di+3]=src.data[si+3];
    }
  }
  tmp.getContext('2d').putImageData(dst,0,0);
  const ly=PT+mm(LTOP);
  g.drawImage(tmp,cx-R,ly);
  // seam + edge shadow so the label sits on the surface
  g.save();
  const eg=g.createLinearGradient(cx-R,0,cx+R,0);
  eg.addColorStop(0,'rgba(0,0,0,.30)'); eg.addColorStop(.12,'rgba(0,0,0,0)');
  eg.addColorStop(.88,'rgba(0,0,0,0)'); eg.addColorStop(1,'rgba(0,0,0,.34)');
  g.fillStyle=eg; g.fillRect(cx-R,ly,2*R,dh);
  g.strokeStyle='rgba(0,0,0,.28)'; g.lineWidth=1;
  g.beginPath(); g.moveTo(cx-R,ly+.5); g.lineTo(cx+R,ly+.5);
  g.moveTo(cx-R,ly+dh-.5); g.lineTo(cx+R,ly+dh-.5); g.stroke();
  g.restore();
  document.title='done';
};
img.src='data:image/png;base64,${b64}';
</script></body>`

const browser = await chromium.launch({ args: ['--no-sandbox'] })
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 2 })
page.on('console', m => console.log('[console]', m.type(), m.text()))
page.on('pageerror', e => console.log('[pageerror]', e.message))
await page.setContent(html)
await page.waitForFunction("document.title === 'done'", { timeout: 20000 }).catch(() => {})
await page.waitForTimeout(400)
await (await page.$('#c')).screenshot({ path: resolve(out) })
await browser.close()
console.log('mockup ->', out)
