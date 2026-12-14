// Build mode: a light 3D room builder (Perspective and Plan views of one model). Units: cm.
import * as THREE from './three.module.min.js';

const D2R = Math.PI / 180;
export const COLS = [['White','#f4f2ee'],['Cream','#ece3cf'],['Beige','#d9c7a7'],['Sand','#c9b28a'],['Light grey','#c8c6c2'],['Grey','#8e8c88'],['Charcoal','#45433f'],['Black','#1d1c1b'],['Oak','#c49a6c'],['Walnut','#6b4430'],['Terracotta','#c0603a'],['Mustard','#d9a441'],['Sage','#9caf88'],['Olive','#6b7a3a'],['Teal','#2f7f84'],['Navy','#23395b'],['Sky blue','#8dbbe0'],['Blush','#e7b7b0'],['Red','#c8352e'],['Purple','#6c4f8a']];
const CH = Object.fromEntries(COLS);
// id, name, pattern, base colour, tile size in cm
export const MATS = [['oak','Oak wood','wood','#c79d6b',120],['walnut','Walnut wood','wood','#6e4631',120],['teak','Teak wood','wood','#a0662f',120],
 ['linen','Linen fabric','fabric','#d9d0c1',25],['velvet','Green velvet','velvet','#3e5e49',40],['boucle','Boucle fabric','boucle','#eee8de',25],
 ['wtile','White tile','tile','#f1efea',60],['gtile','Grey tile','tile','#9b9994',60],['marble','White marble','marble','#efebe5',140],['terrazzo','Terrazzo','terrazzo','#e7e1d6',80],
 ['plaster','Plaster paint','paint','#eee7da',160],['limewash','Lime wash','limewash','#d8c9b2',220],['concrete','Concrete','concrete','#a8a49d',160]];
const MH = Object.fromEntries(MATS.map(m => [m[0], m]));
// type, name, w, d, h, colour, params
export const CAT = [['sofa','Sofa',220,90,80,'Grey'],['armchair','Armchair',85,85,80,'Mustard'],['chair','Chair',45,50,85,'Oak'],
 ['dtable','Dining table',180,90,75,'Walnut'],['ctable','Coffee table',110,60,40,'Oak'],['bed','Bed',180,200,100,'Beige'],['bedside','Bedside table',45,40,50,'Oak'],
 ['wardrobe','Wardrobe',120,60,210,'Cream',{doors:2,drawers:0}],['drawers','Drawer unit',90,45,80,'Oak',{rows:3,cols:1}],['tvunit','TV unit',180,40,45,'Walnut',{cols:3,tv:1}],
 ['counter','Kitchen counter',240,60,90,'White',{cols:4}],['shelf','Bookshelf',90,30,180,'Oak',{rows:5}],['curtain','Curtain',180,12,260,'Sand'],
 ['rug','Rug',200,140,1,'Terracotta'],['plant','Plant',45,45,120,'Olive'],['lamp','Floor lamp',40,40,160,'Charcoal'],
 ['box','Box',100,100,100,'Sky blue'],['cyl','Cylinder',60,60,100,'Teal'],['plane','Floor plane',300,300,1,'Light grey']];
const CATH = Object.fromEntries(CAT.map(c => [c[0], c]));
const NAME = t => t === 'wall' ? 'Wall' : t === 'door' ? 'Door' : t === 'win' ? 'Window' : (CATH[t] ? CATH[t][1] : 'Object');
const TONE = {dark:'#3b342e',line:'#2b2824',metal:'#a9a8a4',screen:'#151515',leaf:'#57803e',pot:'#b5643c',mat:'#efebe4',pillow:'#faf8f4',top:'#d9d6d0'};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hexOf = c => CH[c] || (typeof c === 'string' && c[0] === '#' ? c : '#c8c6c2');
function lighten(hex, k){const n = parseInt(hex.slice(1), 16);const f = v => Math.round(v + (255 - v) * k);return '#' + [f(n >> 16 & 255), f(n >> 8 & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('')}

/* ---------- furniture as simple parts, local cm, front faces +y ---------- */
function Bx(x0,y0,z0,x1,y1,z1,tone){return{k:'b',a:[Math.min(x0,x1),Math.min(y0,y1),Math.min(z0,z1)],b:[Math.max(x0,x1),Math.max(y0,y1),Math.max(z0,z1)],tone}}
function Cy(x,y,z0,z1,rx,ry,tone,taper){return{k:'c',x,y,z0,z1,rx,ry,tone,taper:taper||1}}
function Sp(x,y,z,rx,ry,rz,tone){return{k:'s',x,y,z,rx,ry,rz,tone}}
const vline = (x,z0,z1,yf) => Bx(x-.45,yf,z0,x+.45,yf+.5,z1,'line');
const hline = (x0,x1,z,yf) => Bx(x0,yf,z-.45,x1,yf+.5,z+.45,'line');
const hV = (x,zc,yf,l) => Bx(x-1.1,yf,zc-l/2,x+1.1,yf+2.6,zc+l/2,'metal');
const hH = (xc,z,yf,l) => Bx(xc-l/2,yf,z-1.1,xc+l/2,yf+2.6,z+1.1,'metal');
function legs(w,d,hh,s,ins,tone){const a=[];for(const sx of[-1,1])for(const sy of[-1,1])a.push(Bx(sx*(w/2-ins)-s/2,sy*(d/2-ins)-s/2,0,sx*(w/2-ins)+s/2,sy*(d/2-ins)+s/2,hh,tone||'dark'));return a}
export function parts(it){
 const w=it.w,d=it.d,h=it.h,W2=w/2,D2=d/2,P=[];
 switch(it.t){
 case 'sofa':case 'armchair':{const leg=10,arm=Math.min(20,w*.14),sz=Math.min(46,h*.58),bk=Math.min(22,d*.26);
  P.push(...legs(w,d,leg,5,6),Bx(-W2,-D2,leg,W2,D2,sz-10,'main'),Bx(-W2,-D2,leg,W2,-D2+bk,h,'main'),Bx(-W2,-D2,leg,-W2+arm,D2,Math.min(h,sz+18),'main'),Bx(W2-arm,-D2,leg,W2,D2,Math.min(h,sz+18),'main'));
  const n=it.t==='armchair'?1:Math.max(1,Math.round((w-2*arm)/70)),iw=(w-2*arm)/n;
  for(let i=0;i<n;i++){const x0=-W2+arm+i*iw;P.push(Bx(x0+.8,-D2+bk,sz-10,x0+iw-.8,D2-1,sz,'light'),Bx(x0+.8,-D2+bk,sz,x0+iw-.8,-D2+bk+14,Math.max(sz+8,h-5),'light'))}break}
 case 'chair':P.push(...legs(w,d,43,3.5,3),Bx(-W2,-D2,43,W2,D2,47,'main'),Bx(-W2,-D2,47,W2,-D2+4,h,'main'));break;
 case 'dtable':P.push(Bx(-W2,-D2,h-4,W2,D2,h,'main'),...legs(w,d,h-4,6,8,'main'));break;
 case 'ctable':P.push(Bx(-W2,-D2,h-4,W2,D2,h,'main'),Bx(-W2+5,-D2+5,10,W2-5,D2-5,12,'main'),...legs(w,d,h-4,4,5));break;
 case 'bed':{const leg=8,fr=32,hb=Math.max(h,fr+40);P.push(...legs(w,d,leg,6,6),Bx(-W2,-D2,leg,W2,D2,fr,'main'),Bx(-W2+3,-D2+8,fr,W2-3,D2-3,fr+22,'mat'),Bx(-W2,-D2,leg,W2,-D2+8,hb,'main'));
  const pw=Math.max(20,(w-24)/2);P.push(Bx(-W2+8,-D2+12,fr+22,-W2+8+pw,-D2+50,fr+34,'pillow'),Bx(W2-8-pw,-D2+12,fr+22,W2-8,-D2+50,fr+34,'pillow'),Bx(-W2+1,D2-Math.min(60,d*.3),fr+22,W2-1,D2-1,fr+24,'light'));break}
 case 'bedside':{const lg=8;P.push(...legs(w,d,lg,3,3),Bx(-W2,-D2,lg,W2,D2,h,'main'));const zm=lg+(h-lg)/2;P.push(hline(-W2,W2,zm,D2),hH(0,(zm+h)/2,D2,12),hH(0,(lg+zm)/2,D2,12));break}
 case 'wardrobe':{const n=clamp(it.doors||2,1,8),k=clamp(it.drawers||0,0,4),pl=8,yf=D2;P.push(Bx(-W2,-D2,pl,W2,D2,h,'main'),Bx(-W2+2,-D2,0,W2-2,D2-3,pl,'dark'));
  const dz=k?Math.min(24,(h-pl)/(k+2)):0,zt=pl+k*dz;for(let i=1;i<n;i++)P.push(vline(-W2+i*w/n,zt,h,yf));
  if(k){P.push(hline(-W2,W2,zt,yf));for(let j=1;j<k;j++)P.push(hline(-W2,W2,pl+j*dz,yf));const two=w>=110;if(two)P.push(vline(0,pl,zt,yf));for(let j=0;j<k;j++){const zc=pl+(j+.5)*dz;if(two){P.push(hH(-w/4,zc,yf,14),hH(w/4,zc,yf,14))}else P.push(hH(0,zc,yf,14))}}
  const hz=zt+(h-zt)*.45;for(let i=0;i<n;i++){const x0=-W2+i*w/n,x1=x0+w/n;let right;if(n===1)right=true;else if(n%2&&i===n-1)right=false;else right=i%2===0;P.push(hV(right?x1-4:x0+4,hz,yf,Math.min(40,(h-zt)*.3)))}break}
 case 'drawers':{const r=clamp(it.rows||3,1,8),c=clamp(it.cols||1,1,4),lg=8,yf=D2;P.push(...legs(w,d,lg,4,4),Bx(-W2,-D2,lg,W2,D2,h,'main'));const rh=(h-lg)/r;
  for(let j=1;j<r;j++)P.push(hline(-W2,W2,lg+j*rh,yf));for(let i=1;i<c;i++)P.push(vline(-W2+i*w/c,lg,h,yf));for(let j=0;j<r;j++)for(let i=0;i<c;i++)P.push(hH(-W2+(i+.5)*w/c,lg+(j+.65)*rh,yf,Math.min(16,w/c*.4)));break}
 case 'tvunit':{const c=clamp(it.cols||3,1,6),lg=12,yf=D2;P.push(...legs(w,d,lg,4,5),Bx(-W2,-D2,lg,W2,D2,h,'main'));for(let i=1;i<c;i++)P.push(vline(-W2+i*w/c,lg,h,yf));for(let i=0;i<c;i++)P.push(hH(-W2+(i+.5)*w/c,h-8,yf,Math.min(16,w/c*.4)));
  if(it.tv){const sw=Math.min(w*.8,145),sh=sw*.565;P.push(Bx(-16,-10,h,16,6,h+2,'dark'),Bx(-2,-4,h+2,2,-1,h+9,'dark'),Bx(-sw/2,-4,h+9,sw/2,-1,h+9+sh,'screen'))}break}
 case 'counter':{const c=clamp(it.cols||4,1,8),yf=D2-2;P.push(Bx(-W2,-D2,0,W2,D2-8,10,'dark'),Bx(-W2,-D2,10,W2,D2-2,h-4,'main'),Bx(-W2,-D2,h-4,W2,D2+2,h,'top'));for(let i=1;i<c;i++)P.push(vline(-W2+i*w/c,10,h-4,yf));for(let i=0;i<c;i++)P.push(hH(-W2+(i+.5)*w/c,h-12,yf,Math.min(18,w/c*.45)));break}
 case 'shelf':{const r=clamp(it.rows||5,1,10);P.push(Bx(-W2,-D2,0,-W2+2,D2,h,'main'),Bx(W2-2,-D2,0,W2,D2,h,'main'),Bx(-W2+2,-D2,0,W2-2,-D2+1,h,'dark'));for(let i=0;i<=r;i++){const z=i*(h-2)/r;P.push(Bx(-W2+2,-D2+1,z,W2-2,D2,z+2,'main'))}break}
 case 'curtain':{const n=Math.max(4,Math.round(w/14));P.push(Bx(-W2-5,-1.5,h-6,W2+5,1.5,h-3,'metal'));for(let i=0;i<n;i++){const x0=-W2+i*w/n,deep=i%2;P.push(Bx(x0,deep?-D2:-D2*.3,2,x0+w/n,deep?D2:D2*.3,h-8,'main'))}break}
 case 'rug':P.push(Bx(-W2,-D2,0,W2,D2,Math.max(.5,h),'main'));break;
 case 'plane':P.push(Bx(-W2,-D2,-1,W2,D2,0,'main'));break;
 case 'plant':P.push(Cy(0,0,0,h*.3,W2*.6,D2*.6,'pot',.78),Sp(0,0,h*.63,W2*.95,D2*.95,h*.35,'leaf'),Sp(W2*.3,-D2*.2,h*.85,W2*.5,D2*.5,h*.16,'leaf'));break;
 case 'lamp':P.push(Cy(0,0,0,3,W2*.7,D2*.7,'dark'),Cy(0,0,3,h-28,1.4,1.4,'metal'),Cy(0,0,h-32,h,W2*.75,D2*.75,'main',1.35));break;
 case 'cyl':P.push(Cy(0,0,0,h,W2,D2,'main'));break;
 default:P.push(Bx(-W2,-D2,0,W2,D2,h,'main'));
 }
 return P}

/* ---------- wall geometry ---------- */
export function wallInfo(items){
 const walls=items.filter(i=>i.t==='wall'),info=new Map();
 walls.forEach((w,i)=>{const dx=w.b[0]-w.a[0],dy=w.b[1]-w.a[1],L=Math.hypot(dx,dy)||1,u=[dx/L,dy/L];info.set(w.id,{w,i,L,u,x0:0,x1:L})});
 for(const A of info.values())for(const end of['a','b']){const p=A.w[end];for(const B of info.values()){if(B===A)continue;let hit=null;for(const e2 of['a','b']){const q=B.w[e2];if(Math.hypot(p[0]-q[0],p[1]-q[1])<1)hit=e2}if(!hit)continue;if(Math.abs(A.u[0]*B.u[1]-A.u[1]*B.u[0])<.05)continue;
  const ext=A.i<B.i?A.w.th/2:-B.w.th/2;if(end==='a')A.x0=-ext;else A.x1=A.L+ext;break}}
 return info}
export function openingsOf(items,w,L,x0,x1){const doors=[],wins=[];
 for(const o of items){if(o.wall!==w.id)continue;const s=clamp(o.off-o.w/2,x0+.5,x1-.5),e=clamp(o.off+o.w/2,x0+.5,x1-.5);if(e-s<2)continue;
  if(o.t==='door')doors.push([s,e,Math.min(o.h,w.h-1),o]);else if(o.t==='win'){const z0=clamp(o.sill,1,w.h-2),z1=clamp(o.sill+o.h,z0+1,w.h-1);wins.push([s,e,z0,z1,o])}}
 doors.sort((a,b)=>a[0]-b[0]);const md=[];for(const d of doors){const l=md[md.length-1];if(l&&d[0]<=l[1]+.5){l[1]=Math.max(l[1],d[1]);l[2]=Math.max(l[2],d[2])}else md.push([d[0],d[1],d[2]])}
 const okW=[];for(const wn of wins){if(md.some(d=>wn[0]<d[1]&&wn[1]>d[0]&&wn[2]<d[2]))continue;if(okW.some(o=>wn[0]<o[1]&&wn[1]>o[0]&&wn[2]<o[3]&&wn[3]>o[2]))continue;okW.push(wn)}
 return{doors,md,wins:okW}}
function wallGeo(x0,x1,h,th,md,wins){
 const sh=new THREE.Shape();sh.moveTo(x0,0);
 for(const [s,e,dh] of md){sh.lineTo(s,0);sh.lineTo(s,dh);sh.lineTo(e,dh);sh.lineTo(e,0)}
 sh.lineTo(x1,0);sh.lineTo(x1,h);sh.lineTo(x0,h);
 for(const [s,e,z0,z1] of wins){const p=new THREE.Path();p.moveTo(s,z0);p.lineTo(e,z0);p.lineTo(e,z1);p.lineTo(s,z1);sh.holes.push(p)}
 const g=new THREE.ExtrudeGeometry(sh,{depth:th,bevelEnabled:false,curveSegments:1});g.translate(0,0,-th/2);return g}
export function boxGeo(sx,sy,sz){const g=new THREE.BoxGeometry(sx,sz,sy);const uv=g.attributes.uv;const S=[[sy,sz],[sy,sz],[sx,sy],[sx,sy],[sx,sz],[sx,sz]];for(let f=0;f<6;f++)for(let i=0;i<4;i++){const j=f*4+i;uv.setXY(j,uv.getX(j)*S[f][0],uv.getY(j)*S[f][1])}return g}
export const _wallGeo = wallGeo;

/* ---------- procedural textures ---------- */
function rng(seed){let s=seed%2147483647||1;return()=>(s=s*16807%2147483647)/2147483647}
function rgb(hex){const n=parseInt(hex.slice(1),16);return[n>>16&255,n>>8&255,n&255]}
function texCanvas(M){
 const [,,kind,base]=M,N=256,c=document.createElement('canvas');c.width=c.height=N;const x=c.getContext('2d');const r=rng(M[0].length*977+kind.length*31+7);const [R,G,B]=rgb(base);
 x.fillStyle=base;x.fillRect(0,0,N,N);
 const noise=(amp,sz)=>{const d=x.getImageData(0,0,N,N),p=d.data;for(let i=0;i<p.length;i+=4){const v=(r()-.5)*amp;p[i]=clamp(p[i]+v,0,255);p[i+1]=clamp(p[i+1]+v,0,255);p[i+2]=clamp(p[i+2]+v,0,255)}x.putImageData(d,0,0)};
 const blot=(n,rad,col,a)=>{for(let i=0;i<n;i++){const cx=r()*N,cy=r()*N,rr=rad*(.4+r());for(const ox of[-N,0,N])for(const oy of[-N,0,N]){const g=x.createRadialGradient(cx+ox,cy+oy,0,cx+ox,cy+oy,rr);g.addColorStop(0,`rgba(${col},${a*r()})`);g.addColorStop(1,`rgba(${col},0)`);x.fillStyle=g;x.fillRect(cx+ox-rr,cy+oy-rr,rr*2,rr*2)}}};
 switch(kind){
 case 'wood':{const dk=`${R*.6|0},${G*.6|0},${B*.6|0}`,lt=`${Math.min(255,R*1.15)|0},${Math.min(255,G*1.12)|0},${Math.min(255,B*1.1)|0}`;
  for(let i=0;i<140;i++){const y0=r()*N,a=.05+r()*.14,k=1+(r()*3|0),ph=r()*6.28,amp=1+r()*4;x.strokeStyle=`rgba(${r()<.6?dk:lt},${a})`;x.lineWidth=.6+r()*2.2;x.beginPath();for(let px=0;px<=N;px+=4){const y=y0+Math.sin(px/N*6.283*k+ph)*amp;px?x.lineTo(px,y):x.moveTo(px,y)}x.stroke()}
  x.fillStyle=`rgba(${dk},.55)`;for(let j=0;j<4;j++){x.fillRect(0,j*64,N,1.5);const o=(j*97)%N;x.fillRect(o,j*64,1.5,64)}noise(14);break}
 case 'fabric':case 'velvet':{const dk=`${R*.75|0},${G*.75|0},${B*.75|0}`;for(let y=0;y<N;y+=2){x.fillStyle=`rgba(${dk},${.05+r()*.07})`;x.fillRect(0,y,N,1)}for(let xx=0;xx<N;xx+=2){x.fillStyle=`rgba(255,255,255,${.03+r()*.05})`;x.fillRect(xx,0,1,N)}if(kind==='velvet')blot(26,60,r()<.5?'255,255,255':dk,.12);noise(kind==='velvet'?10:18);break}
 case 'boucle':{const dk=`${R*.8|0},${G*.8|0},${B*.8|0}`;for(let i=0;i<2600;i++){const cx=r()*N,cy=r()*N,rr=1+r()*2.6;x.strokeStyle=r()<.5?`rgba(${dk},.35)`:'rgba(255,255,255,.5)';x.lineWidth=.8;x.beginPath();x.arc(cx,cy,rr,0,6.283);x.stroke()}noise(10);break}
 case 'tile':{const n=2,s=N/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const v=(r()-.5)*10;x.fillStyle=`rgb(${clamp(R+v,0,255)|0},${clamp(G+v,0,255)|0},${clamp(B+v,0,255)|0})`;x.fillRect(i*s,j*s,s,s)}noise(6);x.fillStyle=`rgba(${R*.62|0},${G*.62|0},${B*.62|0},.9)`;for(let i=0;i<n;i++){x.fillRect(i*s,0,3,N);x.fillRect(0,i*s,N,3)}break}
 case 'marble':{blot(10,90,'190,186,180',.25);for(let i=0;i<9;i++){x.strokeStyle=`rgba(${120+r()*40|0},${118+r()*40|0},${114+r()*40|0},${.15+r()*.3})`;x.lineWidth=.6+r()*1.8;x.beginPath();let px=r()*N,py=0;x.moveTo(px,py);while(py<N){px+=(r()-.5)*34;py+=8+r()*16;x.lineTo(px,py)}x.stroke()}noise(6);break}
 case 'terrazzo':{const cols=['#b5643c','#6e7f6a','#3c3a37','#d9c29a','#8c8a86','#f7f5f0'];for(let i=0;i<520;i++){const cx=r()*N,cy=r()*N,rr=1+r()*r()*7;x.fillStyle=cols[r()*cols.length|0];x.beginPath();const k=5+(r()*3|0);for(let j=0;j<k;j++){const a=j/k*6.283,q=rr*(.6+r()*.6);j?x.lineTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q):x.moveTo(cx+Math.cos(a)*q,cy+Math.sin(a)*q)}x.fill()}noise(8);break}
 case 'paint':blot(30,70,'255,255,255',.18);blot(20,60,`${R*.85|0},${G*.85|0},${B*.85|0}`,.15);noise(9);break;
 case 'limewash':blot(40,80,'255,255,255',.3);blot(34,70,`${R*.8|0},${G*.8|0},${B*.8|0}`,.28);noise(10);break;
 case 'concrete':blot(40,50,'70,68,64',.14);blot(30,40,'255,255,255',.12);noise(30);for(let i=0;i<40;i++){x.fillStyle='rgba(60,58,55,.35)';x.beginPath();x.arc(r()*N,r()*N,.6+r()*1.4,0,6.283);x.fill()}break;
 }
 return c}

/* ---------- styles for Build mode UI ---------- */
const CSS=`#b3 canvas{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
#b3 canvas.gl{touch-action:none;pointer-events:auto}#b3 canvas.o3{pointer-events:none}
.bdims{position:absolute;inset:0;pointer-events:none;z-index:3;overflow:hidden}
.bdim{position:absolute;left:0;top:0;pointer-events:auto;min-width:0;height:28px;padding:0 9px;border-radius:14px;background:#1f1d1ae8;color:#fff;font-size:12.5px;font-weight:650;white-space:nowrap;font-variant-numeric:tabular-nums;box-shadow:0 2px 8px #0003;display:inline-flex}
.bdim i{font-style:normal;opacity:.7;margin-right:4px}
.btl{position:absolute;left:8px;top:8px;z-index:4}.btl .seg{background:var(--bar);border:1px solid var(--line);box-shadow:0 4px 14px #0002}
.btr{position:absolute;right:8px;top:8px;z-index:4;display:flex;gap:6px}
.fab{background:var(--bar);border:1px solid var(--line);box-shadow:0 4px 14px #0002;height:42px;min-width:42px;gap:6px;display:inline-flex;align-items:center;font-weight:600;font-size:14px}
.fab svg{width:21px;height:21px}
.bact{position:absolute;left:50%;bottom:10px;transform:translateX(-50%);z-index:4;display:flex;gap:1px;background:var(--bar);border:1px solid var(--line);border-radius:14px;padding:2px;box-shadow:0 6px 20px #0003;max-width:calc(100% - 16px);overflow-x:auto}
.bact .tb{height:50px;min-width:50px}
.bpop{left:8px;bottom:8px;max-height:calc(100% - 64px);overflow:auto}
.bpop.r{left:auto;right:8px;top:58px;bottom:auto;width:min(330px,calc(100% - 16px))}
.bpop h3{margin:0 0 6px;font-size:15.5px;display:flex;align-items:center;justify-content:space-between;gap:8px}
.bpop h3 button{min-width:36px;height:36px;font-size:22px;line-height:1}
.mh2{font-size:12.5px;color:var(--mut);margin:12px 2px 6px}
.cat{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.cat button{height:auto;min-height:54px;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;border:1px solid var(--line);padding:6px 8px;text-align:left;font-size:13.5px;font-weight:600;border-radius:10px;min-width:0}
.cat small{font-weight:400;color:var(--mut);font-size:11.5px}
.ep{display:grid;grid-template-columns:auto 1fr;gap:8px 10px;align-items:center}
.ep>span{font-size:13.5px;color:var(--mut)}
.vals{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.val{border:1px solid var(--line);height:38px;min-width:0;padding:0 10px;font-weight:650;font-variant-numeric:tabular-nums}
.val i{font-style:normal;font-weight:500;color:var(--mut);margin-right:5px}
.step{display:flex;align-items:center;gap:4px}
.step button{border:1px solid var(--line);height:36px;min-width:36px;padding:0;font-size:19px;font-weight:600}
.step b{min-width:1.8em;text-align:center;font-variant-numeric:tabular-nums}
.bbtns{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}
.bbtns button{border:1px solid var(--line);padding:0 14px;font-weight:600;height:40px}
.bbtns .pri{background:var(--acc);border-color:var(--acc);color:#fff}
.bbtns .dan{color:#c8352e}
.sws2{display:grid;grid-template-columns:repeat(10,minmax(0,1fr));gap:7px}
@media(max-width:440px){.sws2{grid-template-columns:repeat(7,minmax(0,1fr))}}
.sw2{width:100%;height:auto;aspect-ratio:1;border-radius:50%;padding:0;min-width:0;box-shadow:inset 0 0 0 1px #0003;background-size:cover}
.sw2.m{border-radius:9px}
.sw2[aria-pressed=true]{outline:2.5px solid var(--ink);outline-offset:2px}
.swn{font-size:13px;color:var(--mut);margin-top:8px;min-height:1.2em}
.vrow{display:flex;align-items:center;gap:4px;border-bottom:1px solid var(--line)}
.vrow .go{flex:1;justify-content:flex-start;display:flex;text-align:left}
.chips{display:flex;flex-wrap:wrap;gap:6px}
.chips button{border:1px solid var(--line);height:36px;font-weight:600}
.cur{width:30px;height:30px;border-radius:50%;box-shadow:0 0 0 2px var(--bar),0 0 0 3.5px var(--line);background-size:cover}
.bmsg{position:absolute;inset:0;display:grid;place-items:center;padding:24px;text-align:center;color:#4b4741;font-size:15px}`;

const ICON={sel:'M6 3l12 9-5.5 1.2 3 6.4-2.6 1.2-3-6.5L6 18z',wall:'M3 9h18v6H3zM7.5 9l-3 6M12.5 9l-3 6M17.5 9l-3 6',door:'M6 20V6a14 14 0 0 1 14 14M3 20h18',win:'M3 9h18v6H3zM3 12h18',add:'M12 5v14M5 12h14',
 paint:'M4.5 12L12 4.5l7.5 7.5L12 19.5zM4.5 12h15M20.5 16.5s1.5 1.9 1.5 3a1.5 1.5 0 0 1-3 0c0-1.1 1.5-3 1.5-3z',edit:'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4',rot:'M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5',copy:'M9 9h11v11H9zM5 15V4h11',del:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13',
 cam:'M3 8h4l2-3h6l2 3h4v11H3zM12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',fit:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5'};
const ic=(k,w)=>`<svg viewBox="0 0 24 24"${w?` style="stroke-width:${w}"`:''}><path d="${ICON[k]}"/></svg>`;

export function create(host){
 const root=host.b3,st=document.createElement('style');st.textContent=CSS;document.head.append(st);
 let renderer;
 try{renderer=new THREE.WebGLRenderer({antialias:true});if(!renderer.getContext())throw 0}catch(e){return{error:'Build mode needs 3D graphics (WebGL), which this browser has turned off.'}}
 const KEY='sketch-build-v1';
 const gl=renderer.domElement;gl.className='gl';root.append(gl);
 const ov=document.createElement('canvas');ov.className='o3';root.append(ov);const octx=ov.getContext('2d');
 const dims=document.createElement('div');dims.className='bdims';root.append(dims);
 const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
 const tl=el('div','btl'),vseg=el('div','seg');tl.append(vseg);root.append(tl);
 const tr=el('div','btr');const bViews=el('button','fab keep',ic('cam')+'<span>Views</span>');const bFit=el('button','fab',ic('fit'));bFit.title='Fit the room in view';bFit.setAttribute('aria-label','Fit the room in view');tr.append(bFit,bViews);root.append(tr);
 const bact=el('div','bact');bact.hidden=true;root.append(bact);
 const popCat=el('div','pop bpop');popCat.hidden=true;root.append(popCat);
 const popPaint=el('div','pop bpop');popPaint.hidden=true;root.append(popPaint);
 const popViews=el('div','pop bpop r');popViews.hidden=true;root.append(popViews);
 const popEdit=el('div','pop bpop');popEdit.hidden=true;root.append(popEdit);
 
 /* ---------- model ---------- */
 let M={items:[],wallH:270,th:23,grid:true,view:'persp',cams:[],nid:1,cp:null,ct:null,paint:{c:'Oak'},tool:'sel'};
 let fresh=true;
 try{const d=JSON.parse(localStorage.getItem(KEY)||'null');if(d&&Array.isArray(d.items)){M={...M,...d};fresh=false}}catch(e){}
 if(M.tool!=='sel')M.tool='sel';
 const nid=()=>'o'+(M.nid++);
 let saveT=0;function save(now){clearTimeout(saveT);const f=()=>{try{localStorage.setItem(KEY,JSON.stringify(M))}catch(e){}};if(now)f();else saveT=setTimeout(f,400)}
 const byId=id=>M.items.find(i=>i.id===id);
 function starter(){const h=M.wallH,th=M.th;const w1={id:nid(),t:'wall',a:[-210,-180],b:[210,-180],h,th,c:'White'},w2={id:nid(),t:'wall',a:[210,-180],b:[210,180],h,th,c:'White'};
  const add=(t,x,y,o)=>{const c=CATH[t];return{id:nid(),t,x,y,z:0,w:c[2],d:c[3],h:c[4],rot:0,c:c[5],...(c[6]||{}),...(o||{})}};
  M.items=[add('plane',0,0,{w:420,d:360}),w1,w2,{id:nid(),t:'win',wall:w1.id,off:250,w:150,h:130,sill:90,c:'White'},{id:nid(),t:'door',wall:w2.id,off:250,w:90,h:210,flip:true,c:'Walnut'},
   add('rug',-10,-30,{w:220,d:160,c:'Terracotta'}),add('sofa',-10,-125),add('ctable',-10,-35),add('armchair',-150,-40,{rot:90}),add('plant',165,-140),add('curtain',100,-160,{w:60,h:250}),add('curtain',-150+250-210-40,-160,{w:60,h:250})]}
 if(fresh)starter();

 /* ---------- three scene ---------- */
 const scene=new THREE.Scene();scene.background=new THREE.Color('#f3f1ed');
 scene.add(new THREE.HemisphereLight(0xffffff,0xb9b2a8,1.8));
 const sun=new THREE.DirectionalLight(0xffffff,2.0);sun.position.set(-.5,1,.7);scene.add(sun);
 const fill=new THREE.DirectionalLight(0xffffff,.7);fill.position.set(.6,.3,-.8);scene.add(fill);
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(1e5,1e5),new THREE.MeshLambertMaterial({color:'#e9e6e0'}));ground.rotation.x=-Math.PI/2;ground.position.y=-1.5;scene.add(ground);
 const grid=new THREE.Group();{const g1=new THREE.GridHelper(4000,80,0xb8c4ce,0xb8c4ce);g1.material.transparent=true;g1.material.opacity=.55;g1.position.y=-.45;const g2=new THREE.GridHelper(4000,40,0x8fa3b3,0x8fa3b3);g2.material.transparent=true;g2.material.opacity=.6;g2.position.y=-.35;grid.add(g1,g2);
  const ax=(v,c)=>{const g=new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0,.2,0),v]);return new THREE.Line(g,new THREE.LineBasicMaterial({color:c}))};grid.add(ax(new THREE.Vector3(100,.2,0),0xd6332e),ax(new THREE.Vector3(0,.2,-100),0x2e9b4f),ax(new THREE.Vector3(0,100,0),0x2f6fdb))}
 scene.add(grid);
 const world=new THREE.Group();scene.add(world);
 const pc=new THREE.PerspectiveCamera(50,1,1,1e5),oc=new THREE.OrthographicCamera(-1,1,1,-1,-2e5,2e5);let cam=pc;
 const edgeMat=new THREE.LineBasicMaterial({color:0x2b2824,transparent:true,opacity:.72}),selEdge=new THREE.LineBasicMaterial({color:0xe0701a});
 const glassMat=new THREE.MeshLambertMaterial({color:'#a9cfe3',transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide});
 const hidMat=new THREE.MeshBasicMaterial({visible:false});
 const capMat=new THREE.MeshLambertMaterial({color:'#3f3c38'}),winSym=new THREE.MeshLambertMaterial({color:'#cfe3ef'});
 const arcMat=new THREE.LineBasicMaterial({color:0x6f6962});
 const MC=new Map(),TC=new Map();let aniso=4;try{aniso=Math.min(8,renderer.capabilities.getMaxAnisotropy())}catch(e){}
 function texFor(id){let t=TC.get(id);if(t)return t;const Mm=MH[id];const c=texCanvas(Mm);t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1/Mm[4],1/Mm[4]);t.anisotropy=aniso;t.userData.canvas=c;TC.set(id,t);return t}
 function mat(key){let m=MC.get(key);if(m)return m;if(key.startsWith('m:'))m=new THREE.MeshLambertMaterial({color:0xffffff,map:texFor(key.slice(2))});else m=new THREE.MeshLambertMaterial({color:new THREE.Color(key.slice(2))});m.polygonOffset=true;m.polygonOffsetFactor=1;m.polygonOffsetUnits=1;MC.set(key,m);return m}
 function toneMat(it,tone){if(tone==='main')return it.m&&MH[it.m]?mat('m:'+it.m):mat('c:'+hexOf(it.c));if(tone==='light')return it.m&&MH[it.m]?mat('m:'+it.m):mat('c:'+lighten(hexOf(it.c),.28));return mat('c:'+(TONE[tone]||'#888888'))}
 const T3=(x,y,z)=>new THREE.Vector3(x,z,y);
 function addMesh(par,geo,m,id,edges){const me=new THREE.Mesh(geo,m);me.userData.id=id;if(edges!==false){const e=new THREE.LineSegments(new THREE.EdgesGeometry(geo,25),edgeMat);e.userData.edge=1;me.add(e)}par.add(me);return me}
 function partMesh(g,p,it){let me;
  if(p.k==='b'){const sx=p.b[0]-p.a[0],sy=p.b[1]-p.a[1],sz=p.b[2]-p.a[2];me=addMesh(g,boxGeo(sx,sy,Math.max(sz,.05)),toneMat(it,p.tone),it.id);me.position.copy(T3((p.a[0]+p.b[0])/2,(p.a[1]+p.b[1])/2,(p.a[2]+p.b[2])/2))}
  else if(p.k==='c'){const hh=p.z1-p.z0,geo=new THREE.CylinderGeometry(p.taper>1?1/p.taper:p.taper,1,hh,22);const uv=geo.attributes.uv;const circ=Math.PI*(p.rx+p.ry);for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*circ,uv.getY(i)*hh);me=addMesh(g,geo,toneMat(it,p.tone),it.id);me.scale.set(p.taper>1?p.rx*p.taper:p.rx,1,p.taper>1?p.ry*p.taper:p.ry);me.position.copy(T3(p.x,p.y,(p.z0+p.z1)/2))}
  else{me=addMesh(g,new THREE.IcosahedronGeometry(1,2),toneMat(it,p.tone),it.id,false);me.scale.set(p.rx,p.rz,p.ry);me.position.copy(T3(p.x,p.y,p.z))}
  return me}
 const grp=new Map();
 function placeGroup(g,it){g.position.copy(T3(it.x,it.y,it.z||0));g.rotation.set(0,-(it.rot||0)*D2R,0)}
 function buildItem(it){const g=new THREE.Group();g.userData.id=it.id;for(const p of parts(it))partMesh(g,p,it);placeGroup(g,it);return g}
 function buildWall(w,inf){const g=new THREE.Group();g.userData.id=w.id;const {L,x0,x1}=inf;const op=openingsOf(M.items,w,L,x0,x1);
  const g3=new THREE.Group();g3.userData.only='persp';g.add(g3);addMesh(g3,wallGeo(x0,x1,w.h,w.th,op.md,op.wins),toneMat(w,'main'),w.id);
  const g2=new THREE.Group();g2.userData.only='plan';g.add(g2);
  const cuts=[...op.md.map(d=>[d[0],d[1]]),...op.wins.map(x=>[x[0],x[1]])].sort((a,b)=>a[0]-b[0]);let cx=x0;const seg=(s,e)=>{if(e-s<.3)return;const me=addMesh(g2,boxGeo(e-s,w.th,w.h),capMat,w.id);me.position.set((s+e)/2,w.h/2,0)};for(const [s,e] of cuts){seg(cx,Math.max(cx,s));cx=Math.max(cx,e)}seg(cx,x1);
  for(const [s,e,z0,z1,o] of op.wins){const og=new THREE.Group();og.userData.id=o.id;g.add(og);grp.set(o.id,og);const fw=5,mm=toneMat(o,'main');const ww=e-s,hh=z1-z0;
   const fr=(cx,cy,sx,sy)=>{const me=addMesh(og,boxGeo(sx,8,sy),mm,o.id);me.position.set(cx,cy,0);me.userData.only='persp'};
   fr(s+ww/2,z0+fw/2,ww,fw);fr(s+ww/2,z1-fw/2,ww,fw);fr(s+fw/2,z0+hh/2,fw,hh);fr(e-fw/2,z0+hh/2,fw,hh);if(ww>75)fr(s+ww/2,z0+hh/2,fw*.8,hh);
   const gm=new THREE.Mesh(new THREE.BoxGeometry(ww-fw*2,hh-fw*2,1),glassMat);gm.position.set(s+ww/2,z0+hh/2,0);gm.userData.id=o.id;gm.userData.only='persp';og.add(gm);
   const sym=addMesh(og,boxGeo(ww,w.th,2),winSym,o.id);sym.position.set(s+ww/2,w.h-1,0);sym.userData.only='plan';
   const pk=new THREE.Mesh(new THREE.BoxGeometry(ww,hh,w.th+2),hidMat);pk.position.set(s+ww/2,z0+hh/2,0);pk.userData.id=o.id;og.add(pk)}
  for(const [s,e,dh,o] of op.doors){const og=new THREE.Group();og.userData.id=o.id;g.add(og);grp.set(o.id,og);const sg=o.flip?-1:1,dw=e-s;
   const pv=new THREE.Group();pv.position.set(s,0,sg*w.th/2);pv.userData.swing=sg;og.add(pv);const leaf=addMesh(pv,boxGeo(dw-1,4,dh-1),toneMat(o,'main'),o.id);leaf.position.set((dw-1)/2,(dh-1)/2,sg*2);
   const pts=[];for(let i=0;i<=24;i++){const f=i/24*Math.PI/2;pts.push(new THREE.Vector3(s+dw*Math.cos(f),.8,sg*(w.th/2+dw*Math.sin(f))))}const arc=new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),arcMat);og.add(arc);
   const pk=new THREE.Mesh(new THREE.BoxGeometry(dw,dh,w.th+2),hidMat);pk.position.set(s+dw/2,dh/2,0);pk.userData.id=o.id;og.add(pk)}
  g.position.copy(T3(w.a[0],w.a[1],0));g.rotation.y=-Math.atan2(w.b[1]-w.a[1],w.b[0]-w.a[0]);return g}
 function disposeG(o){o.traverse(c=>{if(c.geometry)c.geometry.dispose()})}
 function rebuildWalls(){for(const [id,g] of [...grp]){if(g.userData.wall){world.remove(g);disposeG(g);grp.delete(id)}}for(const it of M.items)if(it.t==='door'||it.t==='win')grp.delete(it.id);
  const info=wallInfo(M.items);for(const w of M.items){if(w.t!=='wall')continue;const g=buildWall(w,info.get(w.id));g.userData.wall=1;world.add(g);grp.set(w.id,g)}viewVis();markSel();req()}
 function rebuildItem(it){if(it.t==='wall'||it.t==='door'||it.t==='win'){rebuildWalls();return}const old=grp.get(it.id);if(old){world.remove(old);disposeG(old)}const g=buildItem(it);world.add(g);grp.set(it.id,g);viewVis();markSel();req()}
 function rebuild(){for(const g of grp.values())if(g.parent===world){world.remove(g);disposeG(g)}grp.clear();for(const it of M.items){if(it.t==='wall'||it.t==='door'||it.t==='win')continue;const g=buildItem(it);world.add(g);grp.set(it.id,g)}rebuildWalls()}
 function viewVis(){const pl=M.view==='plan';world.traverse(o=>{if(o.userData.only)o.visible=o.userData.only===(pl?'plan':'persp');if(o.userData.swing)o.rotation.y=-o.userData.swing*(pl?90:30)*D2R})}

 /* ---------- selection ---------- */
 // SEL holds every selected id; sel is the one selected id when exactly one is selected (edit panel, size pills, wall grips)
 let sel=null;const SEL=new Set();
 const selItems=()=>[...SEL].map(byId).filter(Boolean);
 const movable=it=>it&&(it.t==='wall'||it.x!=null);
 function syncSel(){for(const id of [...SEL])if(!byId(id))SEL.delete(id);sel=SEL.size===1?[...SEL][0]:null}
 function markSel(show){const ss=show||SEL;for(const [id,g] of grp)g.traverse(o=>{if(o.userData.edge)o.material=ss.has(id)?selEdge:edgeMat});
  // openings live inside wall groups: keep their wall's edges normal unless the wall itself is selected
  for(const id of ss){const g=grp.get(id);if(g)g.traverse(o=>{if(o.userData.edge)o.material=selEdge})}}
 function setSel(ids,quiet){SEL.clear();for(const id of ids)if(id&&byId(id))SEL.add(id);syncSel();markSel();showAct();if(!sel)popEdit.hidden=true;else if(!popEdit.hidden)renderEdit();req();if(!quiet&&SEL.size)vib(8)}
 function select(id,quiet){setSel(id?[id]:[],quiet)}
 function toggleSel(id){const s=new Set(SEL);if(s.has(id))s.delete(id);else s.add(id);setSel(s);if(SEL.size>1)host.hint(SEL.size+' items selected')}
 function pruneSel(){syncSel();markSel();showAct();if(!sel)popEdit.hidden=true;else if(!popEdit.hidden)renderEdit()}
 const vib=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(e){}};

 /* ---------- history ---------- */
 let hist=[],fut=[],snap0=null;
 const snapshot=()=>JSON.stringify(M.items);
 function begin(){snap0=snapshot()}
 function end(){if(snap0==null)return;const now=snapshot();if(now!==snap0){hist.push(snap0);if(hist.length>80)hist.shift();fut=[]}snap0=null;save();host.onState()}
 function commit(items){hist.push(snapshot());if(hist.length>80)hist.shift();fut=[];M.items=items;rebuild();pruneSel();save();host.onState()}
 function restore(s){M.items=JSON.parse(s);rebuild();pruneSel();save();host.onState()}
 function undo(){if(!hist.length)return;fut.push(snapshot());restore(hist.pop())}
 function redo(){if(!fut.length)return;hist.push(snapshot());restore(fut.pop())}

 /* ---------- camera ---------- */
 let W=1,H=1,DPR=1;
 const defP=()=>({yaw:2.17,pitch:.5,dist:900,t:[0,90,0],lens:24}),defT=()=>({dist:520,t:[0,0,0]});
 if(!M.cp)M.cp=defP();if(!M.ct)M.ct=defT();
 const C=()=>M.view==='plan'?M.ct:M.cp;
 function vfov(lens){const a=W/H,fm=2*Math.atan(12/(lens||24));return a>=1?fm:2*Math.atan(Math.tan(fm/2)/a)}
 function updCam(){const a=W/H;if(M.view==='plan'){const c=M.ct,hh=c.dist*Math.tan(vfov(24)/2);oc.left=-hh*a;oc.right=hh*a;oc.top=hh;oc.bottom=-hh;oc.near=-2e5;oc.far=2e5;oc.position.set(c.t[0],c.t[1]+5000,c.t[2]);oc.up.set(0,0,-1);oc.lookAt(c.t[0],c.t[1],c.t[2]);oc.updateProjectionMatrix();oc.updateMatrixWorld();cam=oc}
  else{const c=M.cp,f=vfov(c.lens);pc.fov=f/D2R;pc.aspect=a;pc.near=Math.max(1,c.dist*.002);pc.far=c.dist*30+3e4;const cp=Math.cos(c.pitch);pc.position.set(c.t[0]+cp*Math.cos(c.yaw)*c.dist,c.t[1]+Math.sin(c.pitch)*c.dist,c.t[2]+cp*Math.sin(c.yaw)*c.dist);pc.up.set(0,1,0);pc.lookAt(c.t[0],c.t[1],c.t[2]);pc.updateProjectionMatrix();pc.updateMatrixWorld();cam=pc}}
 const rc=new THREE.Raycaster();
 function ray(p){rc.setFromCamera(new THREE.Vector2(p[0]/W*2-1,-(p[1]/H*2-1)),cam);return rc.ray}
 function planeHit(p,y){const r=ray(p);const v=new THREE.Vector3();return r.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),-y),v)?v:null}
 function proj(v){const q=v.clone().project(cam);if(q.z>1||q.z<-1)return null;return[(q.x+1)/2*W,(1-q.y)/2*H]}
 const wpp=()=>2*C().dist*Math.tan(vfov(M.view==='plan'?24:M.cp.lens)/2)/H;
 function pan3(dx,dy){const c=C(),k=wpp();const e=cam.matrixWorld.elements;const rx=e[0],ry=e[1],rz=e[2],ux=e[4],uy=e[5],uz=e[6];c.t[0]-=(rx*dx-ux*dy)*k;c.t[1]-=(ry*dx-uy*dy)*k;c.t[2]-=(rz*dx-uz*dy)*k;if(M.view==='plan')c.t[1]=0;updCam()}
 function zoomAt(f,p){const c=C();const nd=clamp(c.dist*f,25,3e4);f=nd/c.dist;const r=ray(p);const fw=new THREE.Vector3();cam.getWorldDirection(fw);const P=new THREE.Vector3();const T=new THREE.Vector3(...c.t);if(!r.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(fw,T),P)){c.dist=nd;updCam();return}
  T.sub(P).multiplyScalar(f).add(P);c.t=[T.x,M.view==='plan'?0:T.y,T.z];c.dist=nd;updCam()}
 function orbit(dx,dy){const c=M.cp;c.yaw+=dx*.008;c.pitch=clamp(c.pitch+dy*.008,-.35,1.5695);updCam()}
 function bounds(){const b=new THREE.Box3();for(const it of M.items){if(it.t==='wall'){b.expandByPoint(T3(it.a[0],it.a[1],0));b.expandByPoint(T3(it.b[0],it.b[1],it.h))}else if(it.x!=null){const r=Math.hypot(it.w,it.d)/2;b.expandByPoint(T3(it.x-r,it.y-r,it.z||0));b.expandByPoint(T3(it.x+r,it.y+r,(it.z||0)+it.h))}}return b.isEmpty()?null:b}
 function fit(){const b=bounds();const c=C();if(!b){Object.assign(c,M.view==='plan'?defT():defP());updCam();req();save();return}const ctr=b.getCenter(new THREE.Vector3()),sz=b.getSize(new THREE.Vector3());
  if(M.view==='plan'){const a=W/H,th=Math.tan(vfov(24)/2);c.t=[ctr.x,0,ctr.z];c.dist=Math.max(sz.z/2/th,sz.x/2/th/a)*1.15+20}else{const r=sz.length()/2;c.t=[ctr.x,Math.min(ctr.y,110),ctr.z];c.dist=r/Math.sin(Math.min(vfov(c.lens),2*Math.atan(Math.tan(vfov(c.lens)/2)*W/H))/2)*1.02}
  updCam();req();save()}

 /* ---------- render ---------- */
 let raf=0,shown=false;const req=()=>{if(!raf&&shown)raf=requestAnimationFrame(draw)};
 function resize(){W=host.W||1;H=host.H||1;DPR=host.DPR||1;renderer.setPixelRatio(DPR);renderer.setSize(W,H,false);ov.width=Math.round(W*DPR);ov.height=Math.round(H*DPR);updCam();req()}
 let tmp=null;// temporary preview group
 function draw(){raf=0;if(!shown)return;updCam();grid.visible=M.grid;renderer.render(scene,cam);drawOv();placeDims()}

 /* ---------- overlay ---------- */
 const AXS=[['X',new THREE.Vector3(1,0,0),'#d6332e'],['Y',new THREE.Vector3(0,0,-1),'#2e9b4f'],['Z',new THREE.Vector3(0,1,0),'#2f6fdb']];
 function centerOf(it){if(it.t==='wall')return T3((it.a[0]+it.b[0])/2,(it.a[1]+it.b[1])/2,M.view==='plan'?it.h:Math.min(it.h/2,120));if(it.t==='door'||it.t==='win'){const w=byId(it.wall);if(!w)return null;const L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])||1,u=[(w.b[0]-w.a[0])/L,(w.b[1]-w.a[1])/L];const z=it.t==='door'?it.h/2:it.sill+it.h/2;return T3(w.a[0]+u[0]*it.off,w.a[1]+u[1]*it.off,M.view==='plan'?w.h:z)}return T3(it.x,it.y,(it.z||0)+(M.view==='plan'?it.h:it.h/2))}
 function multiCenter(its){const b=new THREE.Box3();for(const it of its){const g=grp.get(it.id);if(g)b.expandByObject(g)}if(b.isEmpty())return null;const m=b.getCenter(new THREE.Vector3());return new THREE.Vector3(m.x,M.view==='plan'?b.max.y:Math.min(m.y,120),m.z)}
 function gizmo(){if(!SEL.size||M.tool!=='sel'||(A&&A.kind==='bsel'))return null;let it=null,its;if(SEL.size>1){its=selItems().filter(movable);if(!its.length)return null}else{it=byId(sel);if(!it)return null;its=[it]}
  const c=it?centerOf(it):multiCenter(its);if(!c)return null;const o=proj(c);if(!o)return null;const ax=[];const noZ=M.view==='plan'||its.some(i=>i.t==='wall');
  if(!it||(it.t!=='door'&&it.t!=='win')){const L=[];for(const [n,v,col] of AXS){if(n==='Z'&&noZ)continue;const e=proj(c.clone().addScaledVector(v,10));if(!e)continue;const dx=e[0]-o[0],dy=e[1]-o[1],l=Math.hypot(dx,dy);L.push({n,v,col,dx,dy,l})}const mx=Math.max(1e-6,...L.map(a=>a.l));for(const a of L){if(a.l<.22*mx||a.l<.01)continue;ax.push({n:a.n,v:a.v,col:a.col,end:[o[0]+a.dx/a.l*74,o[1]+a.dy/a.l*74]})}}
  let ends=null;if(it&&it.t==='wall'){const pa=proj(T3(it.a[0],it.a[1],M.view==='plan'?it.h:0)),pb=proj(T3(it.b[0],it.b[1],M.view==='plan'?it.h:0));ends=[pa,pb]}
  return{o,c,ax,ends,it,its}}
 function arrow(o,a,b,col,w){o.save();o.strokeStyle='#fff';o.lineWidth=w+3.5;o.lineCap='round';o.beginPath();o.moveTo(a[0],a[1]);o.lineTo(b[0],b[1]);o.stroke();o.strokeStyle=col;o.lineWidth=w;o.stroke();const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l;o.beginPath();o.moveTo(b[0]+ux*12,b[1]+uy*12);o.lineTo(b[0]-uy*7,b[1]+ux*7);o.lineTo(b[0]+uy*7,b[1]-ux*7);o.closePath();o.fillStyle=col;o.strokeStyle='#fff';o.lineWidth=2;o.stroke();o.fill();o.restore()}
 function dot(o,p,r,fillc,stroke){o.save();o.beginPath();o.arc(p[0],p[1],r,0,6.283);o.fillStyle=fillc;o.fill();o.lineWidth=2.5;o.strokeStyle=stroke||'#fff';o.stroke();o.restore()}
 const fmt=v=>Math.round(v)+' cm';
 function drawOv(){const o=octx;o.setTransform(1,0,0,1,0,0);o.clearRect(0,0,ov.width,ov.height);o.setTransform(DPR,0,0,DPR,0,0);
  if(M.view==='plan'){o.save();o.font='600 11.5px system-ui,sans-serif';o.textAlign='center';o.textBaseline='middle';for(const w of M.items){if(w.t!=='wall')continue;const L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);if(L<20)continue;const p=proj(T3((w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2,w.h));if(!p)continue;const t=fmt(L);o.lineWidth=3.5;o.strokeStyle='#fff';o.strokeText(t,p[0],p[1]-14);o.fillStyle='#45433f';o.fillText(t,p[0],p[1]-14)}o.restore()}
  const g=gizmo();
  if(g&&!(A&&A.kind==='orbit')){for(const a of g.ax)arrow(o,g.o,a.end,a.col,(A&&A.axis===a.n)?4.5:3);if(g.ends)for(const p of g.ends)if(p)dot(o,p,9,'#fff','#e0701a');dot(o,g.o,11,(A&&A.kind==='free')?'#e0701a':'#1f1d1a')}
  if(A&&A.kind==='bsel'&&A.cur){const x=Math.min(A.p0[0],A.cur[0]),y=Math.min(A.p0[1],A.cur[1]),w=Math.abs(A.cur[0]-A.p0[0]),h=Math.abs(A.cur[1]-A.p0[1]),win=A.cur[0]>=A.p0[0];
   o.save();o.fillStyle=win?'rgba(47,111,219,.12)':'rgba(46,155,79,.12)';o.fillRect(x,y,w,h);o.strokeStyle=win?'#2f6fdb':'#2e9b4f';o.lineWidth=1.5;o.setLineDash(win?[]:[7,5]);o.strokeRect(x+.5,y+.5,w,h);o.restore();
   if(w>14||h>14)host.pill(o,win?'Window: only what is fully inside':'Crossing: anything it touches',x,y+h+8,true)}
  const Z=A&&A.kind!=='bsel'?A:(WC&&WC.cur?WC:null);if(Z&&Z.label&&Z.cur)host.pill(o,Z.label,Z.cur[0]+18,Z.cur[1]-40,true);
  if(Z&&Z.sn&&Z.sn.k){const A=Z;const s=proj(A.sn.p);if(s){host.mark(o,s[0],s[1],A.sn.k);host.pill(o,host.LBL[A.sn.k],s[0]+12,s[1]+10)}}
  if(A&&(A.kind==='wall'||A.kind==='wend')&&A.pt==='touch'&&A.cur){const s=A.sn&&A.sn.k?proj(A.sn.p):null;host.loupe(o,A.cur,s,A.sn&&A.sn.k,[gl])}}
 const pills=[];
 function pillEl(i){if(!pills[i]){const b=el('button','bdim');b.onpointerdown=e=>e.stopPropagation();b.onclick=()=>{const f=b._f;if(f)f()};dims.append(b);pills[i]=b}return pills[i]}
 function placeDims(){let n=0;const show=(p,lab,val,fn)=>{if(!p)return;const b=pillEl(n++);b.hidden=false;b.innerHTML=`<i>${lab}</i>${Math.round(val)}`;b.title='Tap to type the '+({W:'width',D:'depth',H:'height',L:'length',S:'sill height'}[lab]||'size')+' in cm';b.style.transform=`translate(${Math.round(p[0])}px,${Math.round(p[1])}px) translate(-50%,-50%)`;b._f=fn};
  const it=sel&&M.tool==='sel'&&!(A&&A.kind==='orbit')?byId(sel):null;
  if(it){if(it.t==='wall'){const L=Math.hypot(it.b[0]-it.a[0],it.b[1]-it.a[1]);const mz=M.view==='plan'?it.h:it.h;show(proj(T3((it.a[0]*.35+it.b[0]*.65),(it.a[1]*.35+it.b[1]*.65),mz)),'L',L,()=>numEdit('Wall length','len'));if(M.view!=='plan')show(proj(T3(it.b[0],it.b[1],it.h*.6)),'H',it.h,()=>numEdit('Wall height','h'))}
   else if(it.t==='door'||it.t==='win'){const w=byId(it.wall);if(w){const L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])||1,u=[(w.b[0]-w.a[0])/L,(w.b[1]-w.a[1])/L],nn=[-u[1],u[0]],side=w.th/2+6;const P=(off,z,s)=>proj(T3(w.a[0]+u[0]*off+nn[0]*side*s,w.a[1]+u[1]*off+nn[1]*side*s,z));const z0=it.t==='door'?0:it.sill;
     if(M.view==='plan'){show(P(it.off,w.h,1.8),'W',it.w,()=>numEdit('Width','w'))}else{show(P(it.off,z0+it.h+10,1),'W',it.w,()=>numEdit('Width','w'));show(P(it.off+it.w/2+14,z0+it.h/2,1),'H',it.h,()=>numEdit('Height','h'));if(it.t==='win')show(P(it.off-it.w/2-16,it.sill/2,1),'S',it.sill,()=>numEdit('Sill height','sill'))}}}
   else{const r=(it.rot||0)*D2R,cs=Math.cos(r),sn=Math.sin(r);const Wd=(lx,ly,lz)=>proj(T3(it.x+lx*cs-ly*sn,it.y+lx*sn+ly*cs,(it.z||0)+lz));const zb=M.view==='plan'?it.h:0;
     show(Wd(0,it.d/2+10,zb),'W',it.w,()=>numEdit('Width','w'));show(Wd(it.w/2+10,0,zb),'D',it.d,()=>numEdit('Depth','d'));show(M.view==='plan'?Wd(0,0,it.h):Wd(it.w/2,it.d/2,it.h/2),'H',it.h,()=>numEdit('Height','h'))}}
  for(let i=n;i<pills.length;i++)pills[i].hidden=true}

 /* ---------- editing values ---------- */
 async function numEdit(title,key){const it=byId(sel);if(!it)return;let cur=key==='len'?Math.hypot(it.b[0]-it.a[0],it.b[1]-it.a[1]):it[key];const r=await host.ask({title,text:'In centimetres.',fields:[{id:'v',label:title+' (cm)',value:Math.round(cur*10)/10,type:'number'}],ok:'Set'});if(!r)return;let v=parseFloat(String(r.v).replace(',','.'));if(!(v>=0))return;
  begin();if(key==='len'){v=Math.max(10,v);const L=Math.hypot(it.b[0]-it.a[0],it.b[1]-it.a[1])||1;const nb=[it.a[0]+(it.b[0]-it.a[0])/L*v,it.a[1]+(it.b[1]-it.a[1])/L*v];moveEnd(it,'b',nb)}
  else if(key==='sill'||key==='z')it[key]=Math.max(0,v);else if(key==='rot')it.rot=((v%360)+360)%360;else if(key==='th')it.th=clamp(v,2,100);else it[key]=Math.max(key==='h'&&(it.t==='plane'||it.t==='rug')?.5:2,v);
  if(it.t==='door'||it.t==='win')fixOpening(it);rebuildItem(it);end();if(!popEdit.hidden)renderEdit()}
 function fixOpening(o){const w=byId(o.wall);if(!w)return;const L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1]);o.w=Math.min(o.w,Math.max(20,L-4));o.off=clamp(o.off,o.w/2+1,L-o.w/2-1);o.h=Math.min(o.h,w.h-(o.t==='win'?o.sill+2:2));if(o.t==='win')o.sill=Math.min(o.sill,w.h-o.h-2)}
 function moveEnd(w,end,p){const old=w[end].slice();for(const o of M.items)if(o.t==='wall'&&o!==w)for(const e of['a','b'])if(Math.hypot(o[e][0]-old[0],o[e][1]-old[1])<1)o[e]=p.slice();w[end]=p.slice();for(const o of M.items)if((o.t==='door'||o.t==='win')&&byId(o.wall))fixOpening(o)}

 /* ---------- picking ---------- */
 function pick(p){ray(p);const hits=rc.intersectObjects(world.children,true);for(const h of hits){let o=h.object;if(!o.isMesh||!o.visible)continue;let vis=true;for(let q=o;q;q=q.parent)if(!q.visible&&q!==o){vis=false;break}if(!vis)continue;const id=o.userData.id;if(id&&byId(id))return{id,point:h.point}}
  // hidden pick boxes are not visible; test them separately
  for(const h of hits){const o=h.object;if(o.material===hidMat&&o.userData.id&&byId(o.userData.id)){let vis=true;for(let q=o.parent;q;q=q.parent)if(!q.visible){vis=false;break}if(vis)return{id:o.userData.id,point:h.point}}}return null}

 /* ---------- input ---------- */
 const ptrs=new Map();let A=null,G=null,lpT=0,WC=null,hovT=0,tipCtrl=false;
 const P=e=>{const r=gl.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
 const touches=()=>[...ptrs.entries()].filter(([,q])=>q.type==='touch');
 function closestT(O,Ax,r){const w0=O.clone().sub(r.origin),b=Ax.dot(r.direction),d=Ax.dot(w0),e=r.direction.dot(w0),den=1-b*b;if(den<1e-5)return null;return(b*e-d)/den}
 const sn5=v=>host.snap?Math.round(v/5)*5:Math.round(v*10)/10;
 function wallSnap(pt,skip,cur){// pt: three vec on floor -> {p,k,q}; skip: wall being edited; cur: its moving end
  const p=proj(pt);let best=null,bd=20;if(p)for(const w of M.items){if(w.t!=='wall'||w===skip)continue;const moving=cur&&[w.a,w.b].some(e=>Math.hypot(e[0]-cur[0],e[1]-cur[1])<1);for(const [q,k] of [[w.a,'end'],[w.b,'end'],[[(w.a[0]+w.b[0])/2,(w.a[1]+w.b[1])/2],'mid']]){if(moving&&(k==='mid'||Math.hypot(q[0]-cur[0],q[1]-cur[1])<1))continue;const s=proj(T3(q[0],q[1],0));if(!s)continue;const dd=Math.hypot(s[0]-p[0],s[1]-p[1])+(k==='mid'?6:0);if(dd<bd){bd=dd;best={p:T3(q[0],q[1],0),k,q}}}}
  return best}
 function alignTo(a,b){if(!host.snap)return b;const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy);if(L<1)return b;const ang=Math.atan2(dy,dx),st=Math.PI/12,sa=Math.round(ang/st)*st;if(Math.abs(sa-ang)<3*D2R){const l=Math.round(L/5)*5;return[a[0]+Math.cos(sa)*l,a[1]+Math.sin(sa)*l]}return[Math.round(b[0]/5)*5,Math.round(b[1]/5)*5]}
 gl.addEventListener('pointerdown',e=>{host.closeMain();closePops(true);try{gl.setPointerCapture(e.pointerId)}catch(_){}const p=P(e);ptrs.set(e.pointerId,{x:p[0],y:p[1],type:e.pointerType});
  if(e.pointerType==='touch'&&touches().length>=2){cancelA();const t=touches();const a=t[0][1],b=t[1][1];G={ids:[t[0][0],t[1][0]],ld:Math.hypot(a.x-b.x,a.y-b.y)||1,lm:[(a.x+b.x)/2,(a.y+b.y)/2]};return}
  if(A||G)return;
  if(e.button===2){A={id:e.pointerId,kind:M.view==='plan'?'pan':'orbit',last:p,p0:p,rc:true};gl.style.cursor='grabbing';return}
  if(e.button===1){A={id:e.pointerId,kind:'pan',last:p};gl.style.cursor='grabbing';return}
  if(e.pointerType==='mouse'&&e.button===0&&e.shiftKey){A={id:e.pointerId,kind:'pan',last:p};return}
  const base={id:e.pointerId,p0:p,last:p,cur:p,pt:e.pointerType,ctrl:e.ctrlKey||e.metaKey};
  if(M.tool==='wall'){const h=planeHit(p,0);if(!h)return;if(WC){const r=wallPt(h,WC.a);A={...base,kind:'wall',a:WC.a,b:r.p,sn:r.sn,chain:true};return}const s=wallSnap(h);let a=s?[s.q[0],s.q[1]]:(host.snap?[Math.round(h.x/5)*5,Math.round(h.z/5)*5]:[h.x,h.z]);A={...base,kind:'wall',a,b:a.slice(),sn:s?{p:s.p,k:s.k}:null};return}
  if(M.tool==='door'||M.tool==='win'||M.tool==='paint'){A={...base,kind:'tap'};return}
  const g=gizmo();
  if(g){if(g.ends)for(const [i,q] of g.ends.entries())if(q&&Math.hypot(q[0]-p[0],q[1]-p[1])<20){begin();const end=i?'b':'a',c0=g.it[end].slice();
     // walls that share this corner: they follow the end, unless Ctrl is held (then the end comes away from the corner)
     const nb=[];for(const w of M.items)if(w.t==='wall'&&w!==g.it)for(const k of['a','b'])if(Math.hypot(w[k][0]-c0[0],w[k][1]-c0[1])<1)nb.push({w,k});
     A={...base,kind:'wend',end,it:g.it,c0,nb};if(nb.length&&e.pointerType==='mouse'&&!base.ctrl&&!tipCtrl){tipCtrl=true;host.hint('Hold Ctrl while you drag to pull this wall end away from the corner')}return}
   for(const a of g.ax){if(segDist(p,g.o,a.end)<15&&Math.hypot(p[0]-g.o[0],p[1]-g.o[1])>14){const t0=closestT(g.c,a.v,ray(p));if(t0==null)continue;begin();A={...base,kind:'axis',axis:a.n,v:a.v,c0:g.c.clone(),t0,its:g.its,orig:g.its.map(i=>JSON.parse(JSON.stringify(i)))};return}}
   if(Math.hypot(p[0]-g.o[0],p[1]-g.o[1])<20){startFree(base,g.its,p);return}}
  const h=pick(p);
  if(h&&SEL.has(h.id)){A={...base,kind:'pend',hit:h,own:true};return}
  A={...base,kind:'pend',hit:h};if(h&&!base.ctrl){lpT=setTimeout(()=>{if(!A||A.kind!=='pend'||A.hit!==h)return;A.held=true;select(h.id,true);vib(25);host.hint('Drag to move it. Let go to edit sizes');req()},480)}});
 function segDist(p,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy;let t=l?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l:0;t=clamp(t,0,1);return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy)}
 function startFree(base,its,p){its=(Array.isArray(its)?its:[its]).filter(Boolean);if(its.length>1)its=its.filter(movable);if(!its.length)return;const it=its[0];begin();let y=0;if(its.length===1&&it.t!=='wall'&&it.t!=='door'&&it.t!=='win')y=it.z||0;const h=planeHit(p,y);A={...base,kind:'free',it,its,y,h0:h,orig:its.map(i=>JSON.parse(JSON.stringify(i)))};}
 // move a set of items by dx, dy (and dz) from their saved copies
 function shiftAll(its,orig,dx,dy,dz){let walls=false;its.forEach((it,k)=>{const o=orig[k];if(it.t==='wall'){it.a=[o.a[0]+dx,o.a[1]+dy];it.b=[o.b[0]+dx,o.b[1]+dy];walls=true}else if(it.x!=null){it.x=o.x+dx;it.y=o.y+dy;if(dz!=null)it.z=Math.max(0,(o.z||0)+dz)}});
  if(walls)rebuildWalls();for(const it of its)if(it.t!=='wall'&&it.x!=null)placeGroup(grp.get(it.id),it)}
 // box selection: every item whose outline is fully inside (window) or touched by (crossing) the box
 function outline(it){if(it.t==='wall'){const dx=it.b[0]-it.a[0],dy=it.b[1]-it.a[1],L=Math.hypot(dx,dy)||1,nx=-dy/L*it.th/2,ny=dx/L*it.th/2;const P=[];for(const q of[it.a,it.b])for(const s of[1,-1])for(const z of[0,it.h])P.push(T3(q[0]+nx*s,q[1]+ny*s,z));return P}
  if(it.x==null)return null;const r=(it.rot||0)*D2R,cs=Math.cos(r),sn=Math.sin(r),z0=it.z||0,P=[];for(const lx of[-it.w/2,it.w/2])for(const ly of[-it.d/2,it.d/2])for(const z of[z0,z0+it.h])P.push(T3(it.x+lx*cs-ly*sn,it.y+lx*sn+ly*cs,z));return P}
 function hull(P){P=P.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]);if(P.length<3)return P;const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);const lo=[],up=[];for(const q of P){while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],q)<=0)lo.pop();lo.push(q)}for(let i=P.length-1;i>=0;i--){const q=P[i];while(up.length>=2&&cr(up[up.length-2],up[up.length-1],q)<=0)up.pop();up.push(q)}lo.pop();up.pop();return lo.concat(up)}
 function inHull(H,q){if(H.length<3)return false;for(let i=0;i<H.length;i++){const a=H[i],b=H[(i+1)%H.length];if((b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0])<0)return false}return true}
 function segX(a,b,c,d){const cr=(o,p,q)=>(p[0]-o[0])*(q[1]-o[1])-(p[1]-o[1])*(q[0]-o[0]);const d1=cr(c,d,a),d2=cr(c,d,b),d3=cr(a,b,c),d4=cr(a,b,d);return((d1>0)!==(d2>0))&&((d3>0)!==(d4>0))}
 function boxHits(a){const r=[Math.min(a.p0[0],a.cur[0]),Math.min(a.p0[1],a.cur[1]),Math.max(a.p0[0],a.cur[0]),Math.max(a.p0[1],a.cur[1])],win=a.cur[0]>=a.p0[0];const inR=q=>q[0]>=r[0]&&q[0]<=r[2]&&q[1]>=r[1]&&q[1]<=r[3];
  const RC=[[r[0],r[1]],[r[2],r[1]],[r[2],r[3]],[r[0],r[3]]],out=[];
  for(const it of M.items){const P=outline(it);if(!P)continue;const S2=[];let behind=false;for(const v of P){const q=proj(v);if(q)S2.push(q);else behind=true}if(!S2.length)continue;
   const inside=!behind&&S2.every(inR);let ok;if(win||it.t==='plane')ok=inside;else{const Hh=hull(S2);ok=inside||S2.some(inR)||RC.some(c=>inHull(Hh,c));if(!ok)for(let i=0;i<Hh.length&&!ok;i++)for(let j=0;j<4&&!ok;j++)ok=segX(Hh[i],Hh[(i+1)%Hh.length],RC[j],RC[(j+1)%4])}
   if(ok)out.push(it.id)}return out}
 function boxSet(a){const s=a.ctrl?new Set(a.base):new Set();for(const id of boxHits(a))s.add(id);return s}
 function wallPt(h,a){const s=wallSnap(h);return{p:s?[s.q[0],s.q[1]]:alignTo(a,[h.x,h.z]),sn:s?{p:s.p,k:s.k}:null}}
 function endChain(){WC=null;if(tmp){world.remove(tmp);disposeG(tmp);tmp=null}req()}
 function hover(e,p){if(e.pointerType==='touch')return;
  if(WC&&M.tool==='wall'){const h=planeHit(p,0);if(!h)return;const r=wallPt(h,WC.a);WC.cur=p;WC.sn=r.sn;WC.label=Math.round(Math.hypot(r.p[0]-WC.a[0],r.p[1]-WC.a[1]))+' cm';showTmpWall(WC.a,r.p);gl.style.cursor='crosshair';req();return}
  if(M.tool!=='sel'){gl.style.cursor='crosshair';return}
  const now=performance.now();if(now-hovT<60)return;hovT=now;
  if(M.tool==='sel'){const g=gizmo();if(g&&Math.hypot(p[0]-g.o[0],p[1]-g.o[1])<20){gl.style.cursor='move';return}}
  gl.style.cursor=pick(p)?'pointer':''}
 function cancelA(){clearTimeout(lpT);WC=null;if(A&&A.kind==='bsel'){A=null;markSel()}if(A&&(A.kind==='free'||A.kind==='axis'||A.kind==='wend'))end();if(tmp){world.remove(tmp);disposeG(tmp);tmp=null}A=null;req()}
 gl.addEventListener('pointermove',e=>{const p=P(e),q=ptrs.get(e.pointerId);if(!q){hover(e,p);return}q.x=p[0];q.y=p[1];
  if(G){if(!G.ids.includes(e.pointerId))return;const a=ptrs.get(G.ids[0]),b=ptrs.get(G.ids[1]);if(!a||!b)return;const d=Math.hypot(a.x-b.x,a.y-b.y)||1,m=[(a.x+b.x)/2,(a.y+b.y)/2];zoomAt(G.ld/d,m);pan3(m[0]-G.lm[0],m[1]-G.lm[1]);G.ld=d;G.lm=m;req();return}
  if(!A||A.id!==e.pointerId)return;const dx=p[0]-A.last[0],dy=p[1]-A.last[1];A.last=p;A.cur=p;
  switch(A.kind){
  case 'pan':pan3(dx,dy);gl.style.cursor='grabbing';break;
  case 'orbit':orbit(dx,dy);gl.style.cursor='grabbing';break;
  case 'pend':if(Math.hypot(p[0]-A.p0[0],p[1]-A.p0[1])>8){clearTimeout(lpT);if((A.held||A.own)&&A.hit){const held=A.held,its=SEL.size>1&&SEL.has(A.hit.id)?selItems():[byId(A.hit.id)];startFree({id:A.id,p0:A.p0,last:p,cur:p,pt:A.pt},its,A.p0);if(A&&A.kind==='free'){A.held=held;moveFree(p)}}
    else if(A.pt==='mouse'&&(e.buttons&1)&&M.tool==='sel'){A={id:A.id,kind:'bsel',p0:A.p0,cur:p,last:p,ctrl:A.ctrl,base:new Set(SEL)};markSel(boxSet(A));gl.style.cursor='crosshair'}
    else A={id:A.id,kind:(M.view==='plan'||(A.pt==='mouse'&&e.buttons===4))?'pan':'orbit',last:p,cur:p}}break;
  case 'bsel':markSel(boxSet(A));break;
  case 'tap':if(Math.hypot(p[0]-A.p0[0],p[1]-A.p0[1])>8)A={id:A.id,kind:M.view==='plan'?'pan':'orbit',last:p,cur:p};break;
  case 'free':moveFree(p);break;
  case 'axis':{const t=closestT(A.c0,A.v,ray(p));if(t==null)break;let dl=sn5(t-A.t0);if(A.axis==='Z')dl=Math.max(dl,-Math.min(...A.orig.map(o=>o.z||0)));
   if(A.axis==='X')shiftAll(A.its,A.orig,dl,0);else if(A.axis==='Y')shiftAll(A.its,A.orig,0,-dl);else shiftAll(A.its,A.orig,0,0,dl);
   A.label=A.axis+(dl>=0?' +':' −')+Math.abs(Math.round(dl))+' cm';break}
  case 'wend':{const h=planeHit(p,0);if(!h)break;const it=A.it,other=it[A.end==='a'?'b':'a'],det=e.ctrlKey||e.metaKey;
   // neighbours go back to the corner first; without Ctrl they then follow the end again
   for(const n of A.nb)n.w[n.k]=A.c0.slice();
   const s=wallSnap(h,it,det?null:A.c0);let np=s?[s.q[0],s.q[1]]:alignTo(other,[h.x,h.z]);A.sn=s?{p:s.p,k:s.k}:null;
   it[A.end]=np.slice();if(!det)for(const n of A.nb)n.w[n.k]=np.slice();for(const o of M.items)if((o.t==='door'||o.t==='win')&&byId(o.wall))fixOpening(o);
   A.label='L '+Math.round(Math.hypot(it.b[0]-it.a[0],it.b[1]-it.a[1]))+' cm'+(det&&A.nb.length?' · detached':'');rebuildWalls();break}
  case 'wall':{const h=planeHit(p,0);if(!h)break;const s=wallSnap(h);A.b=s?[s.q[0],s.q[1]]:alignTo(A.a,[h.x,h.z]);A.sn=s?{p:s.p,k:s.k}:null;const L=Math.hypot(A.b[0]-A.a[0],A.b[1]-A.a[1]);A.label=Math.round(L)+' cm';showTmpWall(A.a,A.b);break}
  }
  req()});
 function moveFree(p){const it=A.it;if(A.its.length===1&&(it.t==='door'||it.t==='win')){const w=byId(it.wall);if(!w)return;const L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])||1,u=[(w.b[0]-w.a[0])/L,(w.b[1]-w.a[1])/L];let hpt=null;if(M.view!=='plan'){const r=ray(p),n=new THREE.Vector3(-u[1],0,u[0]).normalize();if(Math.abs(r.direction.dot(T3(-u[1],u[0],0)))>.15){const v=new THREE.Vector3();if(r.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(T3(-u[1],u[0],0),T3(w.a[0],w.a[1],0)),v))hpt=v}void n}if(!hpt)hpt=planeHit(p,0);if(!hpt)return;
   const off=(hpt.x-w.a[0])*u[0]+(hpt.z-w.a[1])*u[1];it.off=clamp(sn5(off),it.w/2+1,L-it.w/2-1);A.label='From wall start '+Math.round(it.off-it.w/2)+' cm';rebuildWalls();return}
  const h=planeHit(p,A.y);if(!h||!A.h0)return;const dx=sn5(h.x-A.h0.x),dy=sn5(h.z-A.h0.z);
  shiftAll(A.its,A.orig,dx,dy);
  A.label='X '+(dx>=0?'+':'−')+Math.abs(Math.round(dx))+'  Y '+(dy<=0?'+':'−')+Math.abs(Math.round(dy))+' cm'}
 function showTmpWall(a,b){if(tmp){world.remove(tmp);disposeG(tmp);tmp=null}const L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<1){req();return}tmp=new THREE.Group();const m=new THREE.Mesh(boxGeo(L,M.th,M.wallH),new THREE.MeshLambertMaterial({color:'#e0701a',transparent:true,opacity:.45,depthWrite:false}));m.position.set(L/2,M.wallH/2,0);tmp.add(m);tmp.position.copy(T3(a[0],a[1],0));tmp.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);world.add(tmp)}
 function upPtr(e,cancel){if(!ptrs.delete(e.pointerId))return;if(e.pointerType!=='touch')gl.style.cursor=toolCur();
  if(G){if(G.ids.includes(e.pointerId)){G=null;save()}return}
  if(!A||A.id!==e.pointerId)return;clearTimeout(lpT);const a=A;A=null;if(cancel){if(a.kind==='bsel')markSel();if(a.kind==='free'||a.kind==='axis'||a.kind==='wend'){end()}if(tmp){world.remove(tmp);disposeG(tmp);tmp=null}req();return}
  switch(a.kind){
  case 'pan':case 'orbit':save();if(a.rc&&WC&&Math.hypot(a.last[0]-a.p0[0],a.last[1]-a.p0[1])<5)endChain();break;
  case 'pend':if(a.held){openEdit()}else if(a.ctrl){if(a.hit)toggleSel(a.hit.id)}else if(!a.own||SEL.size>1)select(a.hit?a.hit.id:null);break;
  case 'bsel':{const s=boxSet(a);setSel(s,true);if(SEL.size)host.hint(SEL.size===1?'1 item selected':SEL.size+' items selected. Drag the dot or arrows to move them together');break}
  case 'free':case 'axis':case 'wend':end();if(a.held)openEdit();break;
  case 'wall':{if(tmp){world.remove(tmp);disposeG(tmp);tmp=null}const L=Math.hypot(a.b[0]-a.a[0],a.b[1]-a.a[1]);if(L>=10){const w={id:nid(),t:'wall',a:a.a.map(v=>Math.round(v*10)/10),b:a.b.map(v=>Math.round(v*10)/10),h:M.wallH,th:M.th,c:'White'};commit([...M.items,w]);if(a.chain){WC={a:w.b.slice()};host.hint('Wall '+Math.round(L)+' cm. Click for the next one, right-click or Esc to stop')}else host.hint('Wall '+Math.round(L)+' cm. Start the next one from its end')}
   else if(a.chain){endChain();host.hint('Walls done')}else if(a.pt!=='touch'){WC={a:a.a.slice()};host.hint('Click where the wall ends. Right-click or Esc to stop')}break}
  case 'tap':tapTool(a.p0);break}
  req()}
 gl.addEventListener('pointerup',e=>upPtr(e,false));gl.addEventListener('pointercancel',e=>upPtr(e,true));
 gl.addEventListener('contextmenu',e=>e.preventDefault());
 gl.addEventListener('dblclick',e=>{if(M.tool!=='sel'||A)return;const h=pick(P(e));if(!h)return;select(h.id,true);openEdit()});
 gl.addEventListener('pointerleave',()=>{if(WC&&tmp){world.remove(tmp);disposeG(tmp);tmp=null;WC.cur=null;req()}});
 gl.addEventListener('wheel',e=>{e.preventDefault();const p=P(e);if(e.ctrlKey||e.deltaMode===1||(e.deltaX===0&&Math.abs(e.deltaY)>=50&&Number.isInteger(e.deltaY)))zoomAt(Math.exp(e.deltaY*(e.ctrlKey?.012:.0016)),p);else pan3(-e.deltaX,-e.deltaY);req();save()},{passive:false});
 function tapTool(p){const h=pick(p);
  if(M.tool==='paint'){if(!h){host.hint('Tap an object to paint it');return}const it=byId(h.id);applyPaint(it);return}
  // door or window: find a wall
  let w=null,pt=null;if(h){const it=byId(h.id);if(it.t==='wall'){w=it;pt=[h.point.x,h.point.z]}else if(it.t==='door'||it.t==='win'){w=byId(it.wall);pt=[h.point.x,h.point.z]}}
  if(!w){const f=planeHit(p,0);if(f){let bd=40;for(const x of M.items){if(x.t!=='wall')continue;const L=Math.hypot(x.b[0]-x.a[0],x.b[1]-x.a[1])||1,u=[(x.b[0]-x.a[0])/L,(x.b[1]-x.a[1])/L];const t=clamp((f.x-x.a[0])*u[0]+(f.z-x.a[1])*u[1],0,L);const d=Math.hypot(x.a[0]+u[0]*t-f.x,x.a[1]+u[1]*t-f.z);if(d<bd){bd=d;w=x;pt=[f.x,f.z]}}}}
  if(!w){host.hint('Tap on a wall to put the '+(M.tool==='door'?'door':'window')+' there');return}
  const L=Math.hypot(w.b[0]-w.a[0],w.b[1]-w.a[1])||1,u=[(w.b[0]-w.a[0])/L,(w.b[1]-w.a[1])/L];const o=M.tool==='door'?{id:nid(),t:'door',wall:w.id,w:90,h:210,flip:false,c:'Walnut'}:{id:nid(),t:'win',wall:w.id,w:120,h:120,sill:90,c:'White'};
  if(L<o.w+6){host.hint('That wall is too short');return}o.off=clamp(sn5((pt[0]-w.a[0])*u[0]+(pt[1]-w.a[1])*u[1]),o.w/2+1,L-o.w/2-1);fixOpening(o);commit([...M.items,o]);setTool('sel',true);select(o.id,true);host.hint((o.t==='door'?'Door':'Window')+' added. Drag it along the wall, or tap a size to type it')}

 /* ---------- paint ---------- */
 function applyPaint(it){if(!it)return;begin();if(M.paint.m){if(it.t==='door'||it.t==='win'||it.t==='plane'||it.t==='wall'||true)it.m=M.paint.m}else{it.c=M.paint.c;delete it.m}rebuildItem(it);end();if(!popEdit.hidden)renderEdit()}
 function paintName(o){return o.m&&MH[o.m]?MH[o.m][1]:(o.c||'Colour')}
 function swatchBg(b,o){if(o.m){b.style.backgroundImage=`url(${texFor(o.m).userData.canvas.toDataURL('image/jpeg',.7)})`;b.style.backgroundColor=MH[o.m][3]}else{b.style.background=hexOf(o.c)}}
 function paintGrid(cont,cur,onPick){cont.textContent='';const h1=el('div','mh2','Colours');const g1=el('div','sws2');for(const [n,hx] of COLS){const b=el('button','sw2');b.style.background=hx;b.title=n;b.setAttribute('aria-label',n);b.setAttribute('aria-pressed',!cur.m&&cur.c===n);b.onclick=()=>onPick({c:n});g1.append(b)}
  const h2=el('div','mh2','Materials');const g2=el('div','sws2');for(const m of MATS){const b=el('button','sw2 m');swatchBg(b,{m:m[0]});b.title=m[1];b.setAttribute('aria-label',m[1]);b.setAttribute('aria-pressed',cur.m===m[0]);b.onclick=()=>onPick({m:m[0],c:cur.c});g2.append(b)}
  const nm=el('div','swn','Now: '+paintName(cur));cont.append(h1,g1,h2,g2,nm)}
 function openPaint(){closePops();const its=selItems(),it=its.length===1?its[0]:null,many=its.length>1;popPaint.textContent='';const hd=el('h3');hd.append(el('span','',many?'Paint the '+its.length+' selected items':it?'Paint the '+NAME(it.t).toLowerCase():'Pick a colour or material'));const x=el('button','','×');x.setAttribute('aria-label','Close');x.onclick=()=>{popPaint.hidden=true};hd.append(x);popPaint.append(hd);
  const body=el('div');popPaint.append(body);const tip=el('div','mtip',it||many?'It changes at once. Every colour and material keeps its name, so you can say "change the Oak wood to walnut veneer" in a prompt.':'Pick one, then tap objects in the room to paint them. Esc goes back to Select.');
  const draw=()=>paintGrid(body,it||many?{c:its[0].c,m:its[0].m}:M.paint,v=>{M.paint={c:v.c||M.paint.c,m:v.m};if(!v.m)delete M.paint.m;if(many){begin();for(const x of its){if(M.paint.m)x.m=M.paint.m;else{x.c=M.paint.c;delete x.m}}rebuild();end()}else if(it){applyPaint(it)}else if(M.tool!=='paint')setTool('paint',true);updFoot();save();draw()});draw();popPaint.append(tip);popPaint.hidden=false}

 /* ---------- catalogue ---------- */
 function openCat(){closePops();popCat.textContent='';const hd=el('h3');hd.append(el('span','','Add to the room'));const x=el('button','','×');x.setAttribute('aria-label','Close');x.onclick=()=>{popCat.hidden=true};hd.append(x);popCat.append(hd);
  const g=el('div','cat');const rm=el('button','','Room<small>4 walls</small>');rm.onclick=()=>{popCat.hidden=true;addRoom()};g.append(rm);
  for(const c of CAT){const b=el('button','',c[1]+`<small>${c[2]}×${c[3]}${c[0]==='rug'||c[0]==='plane'?'':'×'+c[4]}</small>`);b.onclick=()=>{popCat.hidden=true;addItem(c[0])};g.append(b)}popCat.append(g);popCat.append(el('div','mtip','Sizes in cm. It drops in the middle of the view. Drag it into place, or hold it to edit.'));popCat.hidden=false}
 function dropPoint(){const p=planeHit([W/2,H*.58],0);if(p&&Math.hypot(p.x-C().t[0],p.z-C().t[2])<3000)return[sn5(p.x),sn5(p.z)];return[sn5(C().t[0]),sn5(C().t[2])]}
 function addItem(t){const c=CATH[t];const [x,y]=dropPoint();const it={id:nid(),t,x,y,z:0,w:c[2],d:c[3],h:c[4],rot:0,c:c[5],...(c[6]?JSON.parse(JSON.stringify(c[6])):{})};commit([...M.items,it]);setTool('sel',true);select(it.id,true);host.hint(c[1]+' added. Drag the dot or arrows to move it')}
 async function addRoom(){const r=await host.ask({title:'Add a room',text:'Inside sizes in cm. Walls use the default height and thickness.',three:true,fields:[{id:'w',label:'Width',value:400,type:'number'},{id:'d',label:'Depth',value:350,type:'number'},{id:'h',label:'Wall height',value:M.wallH,type:'number'}],ok:'Add room'});if(!r)return;
  const w=parseFloat(r.w),d=parseFloat(r.d),hh=parseFloat(r.h)||M.wallH;if(!(w>=50&&d>=50))return;const [cx,cy]=dropPoint();const th=M.th,x0=cx-w/2-th/2,x1=cx+w/2+th/2,y0=cy-d/2-th/2,y1=cy+d/2+th/2;const P=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];const ws=P.map((p,i)=>({id:nid(),t:'wall',a:p,b:P[(i+1)%4],h:hh,th,c:'White'}));commit([...M.items,...ws]);fit();host.hint('Room added. Tap a wall to select it')}

 /* ---------- edit panel ---------- */
 function openEdit(){if(!sel)return;closePops();renderEdit();popEdit.hidden=false;bact.hidden=true}
 function renderEdit(){const it=byId(sel);if(!it){popEdit.hidden=true;return}popEdit.textContent='';const hd=el('h3');hd.append(el('span','',NAME(it.t)+' · '+paintName(it)));const x=el('button','','×');x.setAttribute('aria-label','Close');x.onclick=()=>{popEdit.hidden=true;showAct()};hd.append(x);popEdit.append(hd);
  const ep=el('div','ep');const row=(lab,...kids)=>{ep.append(el('span','',lab));const v=el('div','vals');v.append(...kids);ep.append(v)};
  const val=(lab,v,key,title)=>{const b=el('button','val',`<i>${lab}</i>${Math.round(v)}`);b.onclick=()=>numEdit(title,key);return b};
  const step=(v,fn,min,max)=>{const s=el('div','step');const m=el('button','','−'),p=el('button','','+');m.disabled=v<=min;p.disabled=v>=max;m.onclick=()=>fn(-1);p.onclick=()=>fn(1);s.append(m,el('b','',String(v)),p);return s};
  const par=(key,min,max)=>d=>{begin();it[key]=clamp((it[key]||0)+d,min,max);rebuildItem(it);end();renderEdit()};
  if(it.t==='wall'){const L=Math.hypot(it.b[0]-it.a[0],it.b[1]-it.a[1]);row('Size',val('L',L,'len','Wall length'),val('H',it.h,'h','Wall height'),val('T',it.th,'th','Wall thickness'))}
  else if(it.t==='door'){row('Size',val('W',it.w,'w','Width'),val('H',it.h,'h','Height'));const f=el('button','val','Flip the swing');f.onclick=()=>{begin();it.flip=!it.flip;rebuildItem(it);end()};row('Swing',f)}
  else if(it.t==='win'){row('Size',val('W',it.w,'w','Width'),val('H',it.h,'h','Height'),val('Sill',it.sill,'sill','Sill height'))}
  else{row('Size',val('W',it.w,'w','Width'),val('D',it.d,'d','Depth'),val('H',it.h,'h','Height'));row('Lift',val('Z',it.z||0,'z','Lift from the floor'));
   const r1=el('button','val','⟲ 90°'),r2=el('button','val','⟳ 90°');r1.onclick=()=>rotSel(-90);r2.onclick=()=>rotSel(90);row('Turn',r1,val('',it.rot||0,'rot','Rotation in degrees'),r2);
   if(it.t==='wardrobe'){row('Doors',step(it.doors||2,par('doors',1,8),1,8));row('Drawers',step(it.drawers||0,par('drawers',0,4),0,4))}
   if(it.t==='drawers'){row('Rows',step(it.rows||3,par('rows',1,8),1,8));row('Columns',step(it.cols||1,par('cols',1,4),1,4))}
   if(it.t==='tvunit'){row('Doors',step(it.cols||3,par('cols',1,6),1,6));const tv=el('button','val',it.tv?'TV on top: on':'TV on top: off');tv.onclick=()=>{begin();it.tv=it.tv?0:1;rebuildItem(it);end();renderEdit()};row('TV',tv)}
   if(it.t==='counter')row('Doors',step(it.cols||4,par('cols',1,8),1,8));
   if(it.t==='shelf')row('Shelves',step(it.rows||5,par('rows',1,10),1,10))}
  popEdit.append(ep);const pg=el('div');popEdit.append(pg);paintGrid(pg,{c:it.c,m:it.m},v=>{begin();it.c=v.c||it.c;if(v.m)it.m=v.m;else delete it.m;rebuildItem(it);end();renderEdit()});
  const bb=el('div','bbtns');const du=el('button','','Duplicate');du.onclick=dupSel;const de=el('button','dan','Delete');de.onclick=delSel;const dn=el('button','pri','Done');dn.onclick=()=>{popEdit.hidden=true;showAct()};bb.append(du,de,dn);popEdit.append(bb)}
 function rotSel(d){const it=byId(sel);if(!it||it.x==null)return;begin();it.rot=(((it.rot||0)+d)%360+360)%360;placeGroup(grp.get(it.id),it);end();if(!popEdit.hidden)renderEdit();req()}
 function dupSel(){if(SEL.size>1){dupMany();return}const it=byId(sel);if(!it)return;const c=JSON.parse(JSON.stringify(it));c.id=nid();if(c.t==='wall'){c.a=[c.a[0]+40,c.a[1]+40];c.b=[c.b[0]+40,c.b[1]+40]}else if(c.t==='door'||c.t==='win'){c.off+=c.w+20;fixOpening(c)}else{c.x+=Math.min(60,c.w*.6+20);c.y+=20}commit([...M.items,c]);select(c.id,true);if(!popEdit.hidden)renderEdit()}
 function dupMany(){const its=selItems().filter(movable),add=[],ids=[];const map=new Map();
  for(const it of its){const c=JSON.parse(JSON.stringify(it));c.id=nid();map.set(it.id,c.id);if(c.t==='wall'){c.a=[c.a[0]+40,c.a[1]+40];c.b=[c.b[0]+40,c.b[1]+40]}else{c.x+=40;c.y+=40}add.push(c);ids.push(c.id)}
  for(const o of M.items)if((o.t==='door'||o.t==='win')&&map.has(o.wall)){const c=JSON.parse(JSON.stringify(o));c.id=nid();c.wall=map.get(o.wall);add.push(c)}
  if(!add.length)return;commit([...M.items,...add]);setSel(ids,true);host.hint('Copied '+ids.length+' items')}
 function delSel(){if(!SEL.size)return;const ids=new Set(SEL),n=ids.size;popEdit.hidden=true;select(null,true);commit(M.items.filter(i=>!ids.has(i.id)&&!ids.has(i.wall)));host.hint((n>1?n+' items deleted':'Deleted')+'. Undo brings it back')}
 function showAct(){bact.textContent='';if(!SEL.size||M.tool!=='sel'||!popEdit.hidden){bact.hidden=true;return}const it=byId(sel);const b=(k,l,f)=>{const x=el('button','tb',ic(k)+'<small>'+l+'</small>');x.onclick=f;bact.append(x)};
  if(SEL.size>1){b('paint','Colour',()=>openPaint());b('copy','Copy',dupSel);b('del','Delete',delSel);bact.hidden=false;return}
  b('edit','Edit',openEdit);b('paint','Colour',()=>openPaint());if(it&&it.x!=null)b('rot','Turn',()=>rotSel(90));if(it&&it.t==='door')b('rot','Flip',()=>{begin();it.flip=!it.flip;rebuildItem(it);end()});b('copy','Copy',dupSel);b('del','Delete',delSel);bact.hidden=false}

 /* ---------- views ---------- */
 function setView(v){if(M.view===v)return;cancelA();M.view=v;viewVis();updCam();renderTop();req();save();host.hint(v==='plan'?'Plan: the same room from the top. One finger moves the sheet':'Perspective: one finger turns, two fingers move and zoom')}
 function renderTop(){vseg.textContent='';for(const [k,l] of [['persp','Perspective'],['plan','Plan']]){const b=el('button','',l);b.setAttribute('aria-pressed',M.view===k);b.onclick=()=>setView(k);vseg.append(b)}}
 function openViews(){const was=!popViews.hidden;closePops();if(was)return;popViews.textContent='';const hd=el('h3');hd.append(el('span','','Camera'));const x=el('button','','×');x.setAttribute('aria-label','Close');x.onclick=()=>{popViews.hidden=true};hd.append(x);popViews.append(hd);
  if(M.view==='persp'){popViews.append(el('div','mh2','Lens'));const ch=el('div','chips');for(const l of[18,24,35,50]){const b=el('button','',l+' mm');b.setAttribute('aria-pressed',M.cp.lens===l);b.onclick=()=>{M.cp.lens=l;updCam();req();save();openViews();openViews()};ch.append(b)}const ey=el('button','','Eye level');ey.onclick=()=>{M.cp.pitch=.03;M.cp.t[1]=120;updCam();req();save();host.hint('Eye level, 120 cm. Verticals stay straight')};ch.append(ey);popViews.append(ch)}
  popViews.append(el('div','mh2','Saved views'));const list=el('div');if(!M.cams.length)list.append(el('div','mtip','None yet. Set up a camera angle and save it.'));
  M.cams.forEach((c,i)=>{const r=el('div','vrow');const g=el('button','go',c.n+(c.v==='plan'?' (plan)':''));g.onclick=()=>{M.view=c.v;if(c.v==='plan')M.ct=JSON.parse(JSON.stringify(c.c));else M.cp=JSON.parse(JSON.stringify(c.c));viewVis();renderTop();updCam();req();save();popViews.hidden=true};const d=el('button','','×');d.title='Delete this view';d.setAttribute('aria-label','Delete '+c.n);d.onclick=()=>{M.cams.splice(i,1);save();openViews();openViews()};r.append(g,d);list.append(r)});popViews.append(list);
  const bb=el('div','bbtns');const sv=el('button','pri','Save this view');sv.onclick=async()=>{const r=await host.ask({title:'Save this view',fields:[{id:'n',label:'Name',value:'View '+(M.cams.length+1)}],ok:'Save'});if(!r)return;M.cams.push({n:(r.n||'View').slice(0,40),v:M.view,c:JSON.parse(JSON.stringify(C()))});if(M.cams.length>12)M.cams.shift();save();popViews.hidden=true;host.hint('View saved')};
  const sh=el('button','','Export this view');sh.onclick=()=>{popViews.hidden=true;select(null,true);host.share()};bb.append(sv,sh);popViews.append(bb);popViews.hidden=false}
 bViews.onclick=openViews;bFit.onclick=()=>{closePops();fit()};

 /* ---------- footer and menu ---------- */
 const TOOLS=[['sel','Select','sel'],['wall','Wall','wall'],['door','Door','door'],['win','Window','win']];
 const HINT={sel:'Tap to select. Hold an object to edit it. One finger turns the view',wall:'Drag on the floor to draw a wall, or click its start and its end. It snaps to wall ends',door:'Tap a wall to add a door',win:'Tap a wall to add a window',paint:'Tap objects to paint them'};
 const toolCur=()=>M.tool==='sel'?'':'crosshair';
 function setTool(t,quiet){cancelA();M.tool=t;gl.style.cursor=toolCur();if(t!=='sel')select(null,true);updFoot();showAct();req();if(!quiet&&HINT[t])host.hint(HINT[t])}
 let curB=null;
 function renderFoot(){const f=host.foot;f.textContent='';const tl=el('div','tl');for(const [id,l,k] of TOOLS){const b=el('button','tb',ic(k)+'<small>'+l+'</small>');b.dataset.t=id;b.setAttribute('aria-label',l);b.onclick=()=>setTool(id);tl.append(b)}
  const ad=el('button','tb keep',ic('add',2.2)+'<small>Add</small>');ad.setAttribute('aria-label','Add furniture and shapes');ad.onclick=()=>{if(!popCat.hidden){popCat.hidden=true;return}openCat()};tl.append(ad);
  const pt=el('button','tb keep',ic('paint')+'<small>Paint</small>');pt.dataset.t='paint';pt.setAttribute('aria-label','Paint tool');pt.onclick=()=>{if(M.tool==='paint'&&!popPaint.hidden){popPaint.hidden=true;return}setTool('paint',true);openPaint()};tl.append(pt);f.append(tl);
  curB=el('button','tb stl keep','<span class="cur"></span><small>Colour</small>');curB.setAttribute('aria-label','Colours and materials');curB.onclick=()=>{if(!popPaint.hidden){popPaint.hidden=true;return}openPaint()};f.append(curB);updFoot()}
 function updFoot(){for(const b of host.foot.querySelectorAll('[data-t]'))b.setAttribute('aria-pressed',b.dataset.t===M.tool);if(curB)swatchBg(curB.querySelector('.cur'),M.paint)}
 function renderMenu(){const m=host.menu;m.textContent='';const mi=(t,f)=>{const b=el('button','mi',t);b.onclick=()=>{host.closeMain();f()};m.append(b)};
  mi('Fit the room in view',fit);mi(M.grid?'Hide floor grid':'Show floor grid',()=>{M.grid=!M.grid;req();save();renderMenu()});
  mi('Default wall height: '+M.wallH+' cm',async()=>{const r=await host.ask({title:'Default wall height',text:'For new walls, in cm.',fields:[{id:'v',label:'Height (cm)',value:M.wallH,type:'number'}],ok:'Set'});if(r&&parseFloat(r.v)>=50){M.wallH=Math.round(parseFloat(r.v));save();renderMenu()}});
  mi('Default wall thickness: '+M.th+' cm',async()=>{const r=await host.ask({title:'Default wall thickness',text:'For new walls, in cm.',fields:[{id:'v',label:'Thickness (cm)',value:M.th,type:'number'}],ok:'Set'});if(r&&parseFloat(r.v)>=2){M.th=Math.round(parseFloat(r.v));save();renderMenu()}});
  mi('Add a room…',addRoom);mi('Clear the room',async()=>{if(!M.items.length)return;const r=await host.ask({title:'Clear the room?',text:'This removes everything. You can still undo it.',ok:'Clear'});if(r){select(null,true);commit([])}});
  m.append(el('div','mtip','One finger turns the view, two fingers move and zoom. Tap to select, hold to edit sizes. On a computer: click to select, Ctrl-click to add or remove items, drag across the room to box select (drag right for window, left for crossing), drag a selected object to move it, double-click to edit sizes. Ctrl-drag a wall end to pull it away from its corner. Right-drag turns the view with any tool, wheel-click drag or Shift-drag moves it, and the wheel zooms. Walls: click the start, then each corner. Esc ends any tool and goes back to Select.'))}
 function closePops(keepEdit){popCat.hidden=true;popPaint.hidden=true;popViews.hidden=true;if(!keepEdit){if(!popEdit.hidden){popEdit.hidden=true;showAct()}}}

 /* ---------- export ---------- */
 function legend(){const L=new Map();for(const it of M.items){const k=it.m&&MH[it.m]?'m:'+it.m:'c:'+(it.c||'');if(!L.has(k))L.set(k,{name:it.m&&MH[it.m]?MH[it.m][1]:(it.c||'Colour'),o:{c:it.c,m:it.m&&MH[it.m]?it.m:undefined},types:new Set()});L.get(k).types.add(NAME(it.t))}return[...L.values()]}
 function exportCanvas(withGrid,withKey){const s=new Set(SEL);markSel(new Set());const gv=M.grid;M.grid=!!(withGrid&&gv);const pr=Math.min(3,2400/Math.max(W,H));renderer.setPixelRatio(pr);renderer.setSize(W,H,false);updCam();grid.visible=M.grid;renderer.render(scene,cam);
  const cw=gl.width,chh=gl.height;const ents=withKey?legend():[];const fs=Math.max(15,Math.round(cw/64));const cols=cw>1500?3:cw>950?2:1;const rh=Math.round(fs*1.9),pad=Math.round(fs*.9);const rows=Math.ceil(ents.length/cols);const kh=ents.length?pad*2+Math.round(fs*1.7)+rows*rh:0;
  const out=document.createElement('canvas');out.width=cw;out.height=chh+kh;const o=out.getContext('2d');o.fillStyle='#fff';o.fillRect(0,0,cw,out.height);o.drawImage(gl,0,0);
  if(ents.length){o.fillStyle='#f7f5f1';o.fillRect(0,chh,cw,kh);o.fillStyle='#e1dcd4';o.fillRect(0,chh,cw,2);o.font=`650 ${fs}px system-ui,sans-serif`;o.fillStyle='#1f1d1a';o.textBaseline='middle';o.fillText('Colour key: use these names in your prompt',pad,chh+pad+fs*.7);
   const cwid=(cw-pad*2)/cols;ents.forEach((e,i)=>{const cx=pad+(i%cols)*cwid,cy=chh+pad+Math.round(fs*1.7)+Math.floor(i/cols)*rh+rh/2,sz=fs*1.25;if(e.o.m){const pat=o.createPattern(texFor(e.o.m).userData.canvas,'repeat');o.save();o.translate(cx,cy-sz/2);o.scale(sz/96,sz/96);o.fillStyle=pat;o.fillRect(0,0,96,96);o.restore()}else{o.fillStyle=hexOf(e.o.c);o.fillRect(cx,cy-sz/2,sz,sz)}o.strokeStyle='#0004';o.lineWidth=1;o.strokeRect(cx+.5,cy-sz/2+.5,sz-1,sz-1);
    o.font=`600 ${fs}px system-ui,sans-serif`;o.fillStyle='#1f1d1a';let t=e.name+':';o.fillText(t,cx+sz+fs*.5,cy);const tw=o.measureText(t+' ').width;o.font=`400 ${fs}px system-ui,sans-serif`;o.fillStyle='#4b4741';let rest=[...e.types].join(', ');const maxw=cwid-sz-fs*1.2-tw;while(rest.length>3&&o.measureText(rest).width>maxw)rest=rest.slice(0,-2);if(rest!==[...e.types].join(', '))rest=rest.replace(/[,\s]*$/,'')+'…';o.fillText(rest,cx+sz+fs*.5+tw,cy)})}
  renderer.setPixelRatio(DPR);renderer.setSize(W,H,false);M.grid=gv;markSel(s);req();return out}
 function meta(){const key=legend().map(e=>e.name+': '+[...e.types].join(', ')).join('; ').slice(0,1400);return{view:M.view==='plan'?'3D room, plan view':'3D room, perspective view',key,camera:M.view==='plan'?'top view':(M.cp.lens+' mm lens'+(M.cp.pitch<.12?', eye level':''))}}

 /* ---------- keys ---------- */
 function key(e){const k=e.key;if(e.ctrlKey||e.metaKey||e.altKey)return;if(k==='Escape'){cancelA();closePops();select(null,true);if(M.tool!=='sel')setTool('sel',true);return}
  if((k==='Delete'||k==='Backspace')&&SEL.size){e.preventDefault();delSel();return}
  const it=sel?byId(sel):null,mv=selItems().filter(movable);if(mv.length&&k.startsWith('Arrow')){e.preventDefault();const s=e.shiftKey?50:5;const dx=k==='ArrowLeft'?-s:k==='ArrowRight'?s:0,dy=k==='ArrowUp'?-s:k==='ArrowDown'?s:0;begin();shiftAll(mv,mv.map(i=>JSON.parse(JSON.stringify(i))),dx,dy);end();req();return}
  const l=k.toLowerCase();if(l==='r'&&it){rotSel(e.shiftKey?-90:90);return}if(l==='v'){setTool('sel');return}if(l==='w'){setTool('wall');return}if(l==='d'){setTool('door');return}if(l==='i'){setTool('win');return}if(l==='a'){openCat();return}if(l==='f'){fit();return}if(l==='1'){setView('persp');return}if(l==='2'){setView('plan');return}if(l==='e'&&it){openEdit();return}}

 gl.addEventListener('webglcontextlost',e=>{e.preventDefault();host.hint('3D view paused. It comes back when the phone frees memory')});
 gl.addEventListener('webglcontextrestored',()=>{rebuild();req()});

 rebuild();renderTop();renderFoot();renderMenu();
 return{
  show(){shown=true;root.hidden=false;resize();if(fresh){fit();fresh=false}updFoot();showAct();req();host.hint(M.view==='plan'?'Plan view of your room':'Build mode: one finger turns, two fingers move and zoom. Hold an object to edit')},
  hide(){shown=false;cancelA();closePops();save(true)},
  resize(){if(shown)resize()},undo,redo,canUndo:()=>hist.length>0,canRedo:()=>fut.length>0,
  exportCanvas,meta,hasContent:()=>M.items.length>0,key,fit,save,refresh:()=>req(),closePops:()=>closePops(true)
 }}
