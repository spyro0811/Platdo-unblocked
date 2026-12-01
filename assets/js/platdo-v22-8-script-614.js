
/* PLATDO City: walk-in wardrobes (V17.1). Game only.
 * - At any wardrobe in a home you may use (an apartment, a house, a hill mansion's bedrooms and its dressing room)
 *   "Open the wardrobe" takes you into a walk-in wardrobe. Every piece of clothing you own is in it: tops on the left
 *   top rail, bottoms below them, jackets on the right top rail, shoes on the lit shelves under them, hats on the top
 *   shelves and glasses and bags in the glass cases either side of the mirror. You stand in front of the mirror.
 * - Point at anything and it slides out so you can see it; click it to put it on. What you are wearing is on you, so
 *   its hanger (or its place on the shelf) is empty. The Wardrobe panel works as it does in the phone's Wardrobe app,
 *   which stays as it was.
 * - The room is a small scene of its own (its own lights), drawn instead of the City while you are in it; nothing is
 *   added to the City. What you put on is saved, and sent online, exactly as the Wardrobe app does it. */
(function(root){'use strict';
const PI=Math.PI,HALF=PI/2,TAU=PI*2;
const HX=2.4,ZE=-3.6,ZD=3.6,CEIL=2.8;                 // the room: walls at x=+-2.4, the mirror wall at z=-3.6
const BASE={x:0,y:.072,z:-1.7};                        // where you stand, facing the room (+z)
const RAIL_HI=2.05,RAIL_LO=1.12,SHELF_TOP=2.3,SECTIONS=[-3.45,-1.95,-.45,1.05,2.55],UX=2.32,UF=1.725;
const SHOE_TIERS=[.14,.47,.8];
/* extra camera views for the Wardrobe panel's bar: the room, the left wall, the right wall */
const VIEWS={room:{abs:true,pos:[0,1.62,3.3],tgt:[0,1.22,-3.4],fov:58,label:'Room'},left:{abs:true,pos:[.85,1.5,1.2],tgt:[-2.2,1.35,-1.1],fov:50,label:'Rails'},right:{abs:true,pos:[-.85,1.25,1.2],tgt:[2.2,1.0,-1.1],fov:50,label:'Shelves'}};
let R=null,active=false,pending=null,camera=null,hover=null,picked=null,sig='',lastSim=null;
const mats=new Map(),geos=new Map();
const T=()=>root.THREE;

// ---------------------------------------------------------------- textures and materials
function canvasTex(key,w,h,draw,repeat){let t=geos.get('tex:'+key);if(t)return t;const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);t=new (T().CanvasTexture)(c);t.wrapS=t.wrapT=T().RepeatWrapping;if(repeat)t.repeat.set(repeat[0],repeat[1]);t.colorSpace=T().SRGBColorSpace;t.anisotropy=4;geos.set('tex:'+key,t);return t;}
function rnd(seed){let s=seed>>>0||1;return()=>((s=Math.imul(s^s>>>15,2246822519)^Math.imul(s^s>>>13,3266489917))>>>0)/4294967296;}
const fabricTex=()=>canvasTex('fabric',128,128,(g,w,h)=>{const r=rnd(7),d=g.createImageData(w,h);for(let i=0;i<w*h;i++){const x=i%w,y=(i/w)|0,v=128+(r()-.5)*70+((x+y)%4<2?10:-10);d.data[i*4]=d.data[i*4+1]=d.data[i*4+2]=v;d.data[i*4+3]=255;}g.putImageData(d,0,0);},[3,3]);
const woodTex=(key,base,dark,rep)=>canvasTex('wood:'+key,512,512,(g,w,h)=>{g.fillStyle=base;g.fillRect(0,0,w,h);const r=rnd(key.length*31+5);for(let i=0;i<220;i++){g.strokeStyle=`rgba(${dark},${.025+r()*.06})`;g.lineWidth=.5+r()*1.4;g.beginPath();const x=r()*w;g.moveTo(x,0);for(let y=0;y<=h;y+=24)g.lineTo(x+Math.sin(y*.02+i*.7)*2.5,y);g.stroke();}},rep);
const floorTex=()=>canvasTex('floor',512,512,(g,w,h)=>{const r=rnd(11);for(let i=0;i<8;i++){const x=i*w/8;g.fillStyle=`hsl(${28+r()*6},${38+r()*10}%,${46+r()*10}%)`;g.fillRect(x,0,w/8,h);for(let k=0;k<26;k++){g.strokeStyle=`rgba(70,40,20,${.05+r()*.1})`;g.lineWidth=.6+r()*1.6;g.beginPath();const sx=x+r()*w/8;g.moveTo(sx,0);g.bezierCurveTo(sx+4,h*.3,sx-4,h*.6,sx+2,h);g.stroke();}g.fillStyle='rgba(40,22,10,.35)';g.fillRect(x,0,1.5,h);const cut=r()*h;g.fillRect(x,cut,w/8,1.5);}},[2,3]);
function M(color,o={}){const k=[color,o.rough??.8,o.metal||0,o.emit||'',o.op??1,o.map||'',o.bump?1:0,o.side?1:0].join('|');let m=mats.get(k);if(m)return m;const t=T();
 m=new t.MeshStandardMaterial({color,roughness:o.rough??.8,metalness:o.metal||0});if(o.map==='fabric'||o.bump){m.bumpMap=fabricTex();m.bumpScale=.35;}if(o.map&&o.map!=='fabric'){m.map=o.map;}
 if(o.emit){m.emissive=new t.Color(o.emit);m.emissiveIntensity=o.ei??1.4;}if((o.op??1)<1){m.transparent=true;m.opacity=o.op;m.depthWrite=false;}if(o.side)m.side=t.DoubleSide;mats.set(k,m);return m;}
function shade(hex,k){const n=parseInt(String(hex||'#888888').slice(1),16);if(!Number.isFinite(n))return '#666666';return '#'+[n>>16&255,n>>8&255,n&255].map(v=>Math.max(0,Math.min(255,Math.round(v*k))).toString(16).padStart(2,'0')).join('');}
const light=hex=>{const n=parseInt(String(hex||'#888').slice(1),16);return((n>>16&255)*.3+(n>>8&255)*.59+(n&255)*.11)>150;};

// ---------------------------------------------------------------- shapes
function geo(key,make){let g=geos.get(key);if(!g){g=make(T());geos.set(key,g);}return g;}
function mesh(g,m,x=0,y=0,z=0,o={}){const t=T(),me=new t.Mesh(g,m);me.position.set(x,y,z);if(o.rx||o.ry||o.rz)me.rotation.set(o.rx||0,o.ry||0,o.rz||0,o.order||'XYZ');if(o.s!==undefined){if(typeof o.s==='number')me.scale.setScalar(o.s);else me.scale.set(o.s[0],o.s[1],o.s[2]);}return me;}
const box=(w,h,d)=>geo('box'+w+'|'+h+'|'+d,t=>new t.BoxGeometry(w,h,d));
const cyl=(rt,rb,h,n=24,open=false)=>geo('cyl'+rt+'|'+rb+'|'+h+'|'+n+'|'+open,t=>new t.CylinderGeometry(rt,rb,h,n,1,open));
const sph=(r,w=20,h=14)=>geo('sph'+r+'|'+w+'|'+h,t=>new t.SphereGeometry(r,w,h));
/* a ring; part of a ring gets rounded ends so it is never open (see-through) at the cut */
function joinGeos(t,list){let n=0;const parts=list.map(g=>g.index?g.toNonIndexed():g);for(const p of parts)n+=p.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2);let o=0;for(const p of parts){pos.set(p.attributes.position.array,o*3);nor.set(p.attributes.normal.array,o*3);if(p.attributes.uv)uv.set(p.attributes.uv.array,o*2);o+=p.attributes.position.count;}const g=new t.BufferGeometry();g.setAttribute('position',new t.BufferAttribute(pos,3));g.setAttribute('normal',new t.BufferAttribute(nor,3));g.setAttribute('uv',new t.BufferAttribute(uv,2));g.computeBoundingSphere();return g;}
const tor=(r,tube,rs=8,ts=24,arc=TAU)=>geo('tor'+r+'|'+tube+'|'+rs+'|'+ts+'|'+arc,t=>{const g=new t.TorusGeometry(r,tube,rs,ts,arc);if(arc>=TAU-1e-6)return g;const caps=[0,arc].map(a=>new t.SphereGeometry(tube*1.04,rs,Math.max(4,rs-2)).translate(Math.cos(a)*r,Math.sin(a)*r,0));return joinGeos(t,[g,...caps]);});
const cone=(r,h,n=20)=>geo('cone'+r+'|'+h+'|'+n,t=>new t.ConeGeometry(r,h,n));
// a flat garment: the right half of its outline (from the top centre down to the bottom centre) mirrored, given some thickness
function shapeOf(half){const t=T(),s=new t.Shape(),pts=half.concat(half.slice(1,-1).reverse().map(([x,y])=>[-x,y]));s.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)s.lineTo(pts[i][0],pts[i][1]);s.closePath();return s;}
const GD=.03,GB=.012,FRONT=GD/2+GB;   // garment depth and bevel: the front face is at z=FRONT
function flat(key,half,d=GD,b=GB){return geo('flat:'+key+'|'+d+'|'+b,t=>{const g=new t.ExtrudeGeometry(shapeOf(half),{depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:b*.85,bevelSegments:3,curveSegments:6});g.translate(0,0,-d/2);g.computeVertexNormals();return g;});}
function slab(key,pts,d){return geo('slab:'+key+'|'+d,t=>{const s=new t.Shape();s.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))s.lineTo(p[0],p[1]);s.closePath();const g=new t.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(0,0,-d/2);return g;});}

// ---------------------------------------------------------------- what kind of thing an item is
const has=(item,re)=>re.test(item.name||'');
function kindOf(item){const s=item.slot;
 if(s==='upper'){if(item.print)return item.garment==='sweat'?(root.CityCosmetics?.hooded?.(item)?'hoodie':'sweat'):'tee';
  return has(item,/polo/i)?'polo':has(item,/oxford|rolled|linen|dress shirt/i)?'shirt':has(item,/zip hoodie/i)?'ziphoodie':has(item,/hoodie|hooded/i)?'hoodie':has(item,/jersey/i)?'tank':has(item,/vest/i)?'vest':has(item,/tuxedo/i)?'tux':has(item,/dinosaur/i)?'dino':has(item,/chicken/i)?'chicken':has(item,/astronaut/i)?'astro':has(item,/cuirass|knight/i)?'cuirass':has(item,/sweat|crew|sweater|knit|jumper/i)?'sweat':'tee';}
 if(s==='outer')return has(item,/cardigan/i)?'cardigan':has(item,/denim/i)?'denim':has(item,/bomber/i)?'bomber':has(item,/blazer/i)?'blazer':has(item,/long coat/i)?'coat':has(item,/rain/i)?'rain':has(item,/track/i)?'track':has(item,/field/i)?'field':'jacket';
 if(s==='lower')return has(item,/short/i)?'shorts':has(item,/long skirt/i)?'longskirt':has(item,/skirt/i)?'skirt':has(item,/robe/i)?'robe':has(item,/overall/i)?'overalls':has(item,/breeches|balloon/i)?'balloon':has(item,/greaves|robot legs/i)?'metal':has(item,/jogger|sweatpants|track pants/i)?'joggers':has(item,/cargo/i)?'cargo':has(item,/wide/i)?'wide':has(item,/cropped/i)?'cropped':has(item,/tapered/i)?'tapered':has(item,/jean/i)?'jeans':has(item,/quilted|astronaut/i)?'quilted':'trousers';
 if(s==='shoe')return has(item,/high-top|basketball|conversa|jordyn/i)?'hightop':has(item,/chelsea/i)?'chelsea':has(item,/cowboy|pirate/i)?'cowboy':has(item,/racing|knight|robot|astronaut/i)?'bigboot':has(item,/boot|timberline/i)?'boot':has(item,/loafer/i)?'loafer':has(item,/leather|brogue/i)?'dress':has(item,/platform/i)?'platform':has(item,/sandal/i)?'sandal':has(item,/croc|clog|foam/i)?'clog':has(item,/slipper/i)?'slipper':has(item,/duck/i)?'duck':has(item,/dinosaur|chicken/i)?'claw':has(item,/clown/i)?'clown':has(item,/roller/i)?'roller':'sneaker';
 if(s==='hat')return has(item,/beanie/i)?'beanie':has(item,/trapper/i)?'trapper':has(item,/cowboy/i)?'cowboy':has(item,/bucket/i)?'bucket':has(item,/fedora/i)?'fedora':has(item,/beret/i)?'beret':has(item,/visor/i)?'visor':has(item,/top hat/i)?'tophat':has(item,/sunhat/i)?'sunhat':has(item,/wizard/i)?'wizard':has(item,/tricorn/i)?'tricorn':has(item,/crown/i)?'crown':has(item,/banana/i)?'banana':has(item,/pizza/i)?'pizza':has(item,/cone/i)?'cone':has(item,/hood/i)?(has(item,/chicken/i)?'chickenhood':'dinohood'):has(item,/wig/i)?'wig':has(item,/viking/i)?'viking':has(item,/astronaut|alien/i)?'astrohelm':has(item,/robot|cardboard|knight/i)?'boxhelm':has(item,/helmet/i)?'racing':'cap';
 if(s==='accessory')return item.appearance?.shades>0||has(item,/shade|frame|aviator|square|wrap|round|rectangle|visor/i)?'glasses':has(item,/satchel|crossbody|bag/i)?'bag':'trinket';
 return 'tee';}
function coloursOf(item,w){const lib=root.CityCosmetics,v=lib?.colorwaysFor?.(item)||[],i=w?.colorways?.[item.id]||0;return{...(item.appearance||{}),...((v[i]||v[0]||{}).colors||{})};}

// ---------------------------------------------------------------- tops and jackets (hanging; front faces +z, the neck at y=0)
const TEE=[[0,-.035],[.085,0],[.2,-.035],[.31,-.13],[.268,-.218],[.205,-.172],[.215,-.68],[0,-.69]];
const LONG=[[0,-.035],[.085,0],[.2,-.035],[.27,-.12],[.3,-.63],[.228,-.655],[.208,-.69],[0,-.7]];
const TANK=[[0,-.1],[.1,0],[.145,0],[.17,-.12],[.214,-.205],[.22,-.68],[0,-.69]];
const VEST=[[0,-.12],[.09,0],[.18,-.02],[.2,-.15],[.225,-.22],[.23,-.62],[0,-.64]];
const JACKET=[[0,-.03],[.09,0],[.22,-.035],[.3,-.12],[.332,-.66],[.252,-.685],[.232,-.72],[0,-.73]];
const COAT=[[0,-.03],[.09,0],[.22,-.035],[.3,-.12],[.335,-.7],[.258,-.725],[.27,-.98],[0,-.99]];
function hanger(g,wide=.21){const wood=M('#6a4128',{rough:.45}),metal=M('#c9ced1',{metal:.9,rough:.25}),h=m=>{m.userData.hanger=true;g.add(m);};
 h(mesh(tor(.024,.0032,8,20,PI*1.3),metal,0,.088,0,{rz:-PI*.15}));h(mesh(cyl(.0032,.0032,.04,8),metal,0,.05,0));
 for(const s of[-1,1]){const a=Math.atan2(.055,wide);h(mesh(cyl(.008,.008,Math.hypot(wide,.055),10),wood,s*wide/2,.0025,0,{rz:s*(HALF+a)}));}}
function clipHanger(g){const wood=M('#6a4128',{rough:.45}),metal=M('#c9ced1',{metal:.9,rough:.25}),h=m=>{m.userData.hanger=true;g.add(m);};
 h(mesh(tor(.024,.0032,8,20,PI*1.3),metal,0,.098,0,{rz:-PI*.15}));h(mesh(cyl(.0032,.0032,.034,8),metal,0,.062,0));h(mesh(box(.44,.022,.02),wood,0,.034,0));
 for(const s of[-1,1])h(mesh(box(.03,.05,.034),metal,s*.17,.01,0));}
function decal(item,gw,y,back){const t=T(),lib=root.CityCosmetics,P=root.PlatdoPrints,tex=P?.texture?.(item.print);if(!tex)return null;const a=lib?.graphicById?.[item.print]?.aspect||1,w=Math.min(gw,gw*a),h=w/a>gw?gw:w/a,ww=h<w/a?h*a:w;
 const m=new t.MeshStandardMaterial({map:tex,transparent:true,alphaTest:.03,roughness:.85,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});const p=new t.Mesh(new t.PlaneGeometry(ww,h),m);p.position.set(0,y,back?-(FRONT+.0045):FRONT+.0045);if(back)p.rotation.y=PI;p.userData.own=true;return p;}
function buildTop(item,c,kind){const t=T(),g=new t.Group(),main=c.topColor||c.outerColor||'#8a8f99',acc=c.topAccentColor||c.outerAccentColor||shade(main,.75),fab=M(main,{map:'fabric'}),ac=M(acc,{map:'fabric'}),dark=M(shade(main,.45),{map:'fabric'});
 const outer=item.slot==='outer',metal=kind==='cuirass';
 const half=kind==='tee'||kind==='polo'?TEE:kind==='tank'?TANK:kind==='vest'||kind==='cuirass'?VEST:outer?(kind==='coat'?COAT:JACKET):LONG;
 const body=mesh(flat(kind+(outer?'o':''),half),metal?M(main,{metal:.85,rough:.3}):fab);g.add(body);const len=-half[half.length-1][1];
 const on=(geom,m,x,y,o)=>g.add(mesh(geom,m,x,y,FRONT+.002+(o?.lift||0),o));
 if(kind==='polo'||kind==='shirt'||kind==='tux'){for(const s of[-1,1])g.add(mesh(slab('collar',[[0,0],[.075,.004],[.06,-.06],[.012,-.03]],.006),kind==='tux'?M('#f4f2ee'):ac,s*.012,-.004,FRONT+.004,{s:[s,1,1]}));}
 if(kind==='shirt'){on(box(.022,len-.05,.004),fab,0,-len/2-.01);for(let i=0;i<6;i++)on(cyl(.0055,.0055,.004,10),M('#f1ede4',{rough:.4}),0,-.08-i*.1,{rx:HALF,lift:.003});}
 if(kind==='polo'){on(box(.024,.12,.004),fab,0,-.08);for(let i=0;i<3;i++)on(cyl(.005,.005,.004,10),M('#f1ede4',{rough:.4}),0,-.05-i*.035,{rx:HALF,lift:.003});}
 if(kind==='hoodie'||kind==='ziphoodie'||kind==='dino'||kind==='chicken'||(item.print&&kind==='hoodie')){g.add(mesh(sph(.12,18,12),fab,0,.025,-.03,{s:[1.05,1,.42]}));on(slab('pocket',[[-.13,-.44],[.13,-.44],[.15,-.6],[-.15,-.6]],.006),kind==='ziphoodie'?fab:ac,0,0,{lift:.001});
  for(const s of[-1,1])on(cyl(.0028,.0028,.16,6),M('#f4f2ee',{rough:.5}),s*.04,-.11);}
 if(kind==='ziphoodie'||kind==='track'||kind==='rain'||kind==='bomber'||kind==='field'||kind==='jacket'){on(box(.008,len-.04,.004),M('#c9ced1',{metal:.8,rough:.3}),0,-len/2-.005);on(box(.016,.03,.004),M('#c9ced1',{metal:.8,rough:.3}),0,-.07,{lift:.003});}
 if(kind==='cardigan'||kind==='blazer'||kind==='coat'||kind==='denim'||kind==='tux'||kind==='field'){on(slab('open',[[-.085,0],[.085,0],[0,-.36]],.004),kind==='tux'?M('#f4f2ee'):dark,0,-.002);
  if(kind==='blazer'||kind==='coat'||kind==='tux')for(const s of[-1,1])on(slab('lapel',[[0,0],[.075,-.01],[.03,-.34],[.005,-.36]],.005),kind==='tux'?M('#141416',{rough:.35}):ac,s*.012,-.004,{s:[s,1,1],lift:.004});
  if(kind!=='tux')for(let i=0;i<(kind==='cardigan'?5:3);i++)on(cyl(.0065,.0065,.004,10),ac,.045,-.38-i*.07,{rx:HALF,lift:.003});}
 if(kind==='tux')on(slab('bow',[[-.05,.02],[0,0],[.05,.02],[.05,-.02],[0,0],[-.05,-.02]],.008),M('#111114',{rough:.4}),0,-.06,{lift:.008});
 if(kind==='bomber'||kind==='track'||kind==='sweat'||kind==='hoodie'||kind==='astro'){on(box(.4,.035,.004),ac,0,-len+.02);for(const s of[-1,1])on(box(.075,.03,.004),ac,s*.262,-.615,{rz:s*-.05});}
 if(kind==='denim'||kind==='field'||kind==='cargo'||kind==='vest'){for(const s of[-1,1])on(box(.09,.08,.005),dark,s*.1,-.2);}
 if(kind==='tank'){on(box(.44,.02,.004),ac,0,-len+.015);on(slab('trim',[[-.1,0],[.1,0],[.08,-.02],[-.08,-.02]],.004),ac,0,-.095);}
 if(kind==='astro'){on(box(.16,.11,.008),M(acc,{rough:.4}),0,-.24);for(let i=0;i<3;i++)on(cyl(.008,.008,.006,10),M(['#d63a2e','#2a6fd8','#f2c230'][i]),-.04+i*.04,-.24,{rx:HALF,lift:.006});}
 if(kind==='dino')for(let i=0;i<4;i++)g.add(mesh(cone(.02,.05,6),M(acc),0,.14-i*.07,-.06,{rx:-HALF*.9}));
 if(kind==='chicken'){g.add(mesh(sph(.025,10,8),M('#d8382c'),0,.15,-.03));g.add(mesh(sph(.02,10,8),M('#d8382c'),0,.13,-.01));}
 if(kind==='cuirass')for(let i=0;i<4;i++)on(box(.4,.008,.004),M(shade(main,.7),{metal:.8,rough:.35}),0,-.3-i*.08);
 if(item.print){const back=outer,p=decal(item,outer?.26:.2,outer?-.28:-.25,back);if(p)g.add(p);}
 hanger(g,outer?.23:.21);return g;}

// ---------------------------------------------------------------- bottoms (on clip hangers: the waist at y=0)
function buildBottom(item,c,kind){const t=T(),g=new t.Group(),main=c.bottomColor||'#3f4a5c',acc=c.bottomAccentColor||shade(main,.7),metal=kind==='metal',fab=metal?M(main,{metal:.85,rough:.3}):M(main,{map:'fabric'}),ac=M(acc,{map:'fabric'});
 const P={trousers:[[0,0],[.2,0],[.212,-.9],[.03,-.9],[0,-.29]],jeans:[[0,0],[.2,0],[.21,-.9],[.032,-.9],[0,-.29]],tapered:[[0,0],[.2,0],[.17,-.9],[.05,-.9],[0,-.29]],wide:[[0,0],[.2,0],[.27,-.9],[.02,-.9],[0,-.3]],cropped:[[0,0],[.2,0],[.205,-.72],[.035,-.72],[0,-.29]],
  joggers:[[0,0],[.2,0],[.2,-.36],[.17,-.84],[.17,-.88],[.05,-.88],[.05,-.84],[0,-.3]],cargo:[[0,0],[.2,0],[.215,-.9],[.03,-.9],[0,-.29]],quilted:[[0,0],[.21,0],[.23,-.88],[.03,-.88],[0,-.29]],balloon:[[0,0],[.2,0],[.26,-.4],[.22,-.62],[.04,-.62],[.04,-.45],[0,-.28]],metal:[[0,0],[.2,0],[.21,-.88],[.035,-.88],[0,-.29]],
  shorts:[[0,0],[.2,0],[.225,-.45],[.035,-.45],[0,-.25]],skirt:[[0,0],[.19,0],[.3,-.5],[0,-.51]],longskirt:[[0,0],[.19,0],[.31,-.88],[0,-.89]],robe:[[0,0],[.21,0],[.33,-.9],[0,-.91]],overalls:[[0,0],[.2,0],[.212,-.88],[.03,-.88],[0,-.29]]}[kind]||[[0,0],[.2,0],[.212,-.9],[.03,-.9],[0,-.29]];
 g.add(mesh(flat('b'+kind,P,.026,.01),fab));const len=-P[P.length-2][1],F=.013+.01;
 const on=(geom,m,x,y,o)=>g.add(mesh(geom,m,x,y,F+.002+(o?.lift||0),o));
 if(!['skirt','longskirt','robe'].includes(kind))on(box(.4,.04,.004),kind==='joggers'?ac:fab,0,-.02);
 if(kind==='jeans'||kind==='trousers'||kind==='tapered'||kind==='cropped'||kind==='wide'){for(const s of[-1,1])on(slab('pk',[[0,0],[.06,0],[.06,-.03],[0,-.07]],.004),M(shade(main,.8),{map:'fabric'}),s*.12,-.045,{s:[s,1,1]});if(kind==='jeans')for(const s of[-1,1])on(box(.004,len-.35,.003),M(acc),s*.115,-.25-(len-.35)/2,{lift:.001});}
 if(kind==='joggers'){for(const s of[-1,1])on(box(.13,.04,.004),ac,s*.11,-len+.02);on(cyl(.003,.003,.12,6),M('#f4f2ee'),.03,-.08);on(cyl(.003,.003,.12,6),M('#f4f2ee'),-.03,-.08);}
 if(kind==='cargo')for(const s of[-1,1])on(box(.09,.11,.006),M(shade(main,.85),{map:'fabric'}),s*.16,-.45);
 if(kind==='overalls'){g.add(mesh(box(.3,.22,.03),fab,0,.11,0));for(const s of[-1,1])g.add(mesh(box(.035,.2,.02),fab,s*.12,.3,0));on(box(.12,.08,.004),M(shade(main,.8),{map:'fabric'}),0,.12,{lift:.012});}
 if(kind==='skirt'||kind==='longskirt')for(let i=-3;i<=3;i++)on(box(.004,len-.06,.003),M(shade(main,.8)),i*.05,-len/2-.03,{rz:i*.05});
 if(kind==='quilted')for(let i=1;i<9;i++)on(box(.42,.004,.004),M(shade(main,.75)),0,-i*.1);
 clipHanger(g);return g;}

// ---------------------------------------------------------------- shoes (a pair, toes towards +z, standing at y=0)
const SOLE=[[0,.14],[.028,.138],[.044,.126],[.05,.09],[.05,.04],[.046,-.02],[.041,-.08],[.036,-.12],[.022,-.138],[0,-.141]];
function soleGeo(key,len,thick,wide=1){return geo('sole:'+key+'|'+len+'|'+thick+'|'+wide,t=>{const k=len/.28,s=shapeOf(SOLE.map(([x,z])=>[x*wide,z*k]));const g=new t.ExtrudeGeometry(s,{depth:thick-.006,bevelEnabled:true,bevelThickness:.003,bevelSize:.003,bevelSegments:2,curveSegments:6});g.rotateX(HALF);g.translate(0,thick-.003,0);return g;});}
function oneShoe(kind,c){const t=T(),g=new t.Group(),main=c.shoeColor||'#e8e4dc',acc=c.shoeAccentColor||shade(main,.7),up=M(main,{rough:['dress','loafer','chelsea','cowboy','slipper'].includes(kind)?.32:.7,bump:!['dress','loafer'].includes(kind)}),solM=M(light(acc)||['dress','loafer','cowboy','chelsea'].includes(kind)?acc:'#f1efe9',{rough:.6}),dark=M('#1b1a1a',{rough:.9});
 const L=kind==='clown'?.42:['dress','loafer','cowboy','slipper'].includes(kind)?.29:.28,th=kind==='platform'?.06:kind==='roller'?.03:['dress','loafer','cowboy','slipper','chelsea'].includes(kind)?.016:['boot','bigboot','clog'].includes(kind)?.034:.026;
 const lift=kind==='roller'?.03:0;
 if(kind==='duck'){g.add(mesh(slab('duck',[[0,.17],[.08,.14],[.05,.1],[.07,.06],[.03,.0],[.03,-.08],[-.03,-.08],[-.03,0],[-.07,.06],[-.05,.1],[-.08,.14]],.02),M(main,{rough:.6}),0,.01,0,{rx:HALF}));return g;}
 g.add(mesh(soleGeo(kind,L,th),solM,0,lift,0));
 const sx=kind==='clog'?.056:kind==='clown'?.07:.048,sy=['dress','loafer','slipper'].includes(kind)?.04:kind==='clog'?.06:kind==='clown'?.075:.056,sz=L*.45,cy=lift+th+(kind==='clown'?.02:.012);
 if(kind!=='sandal'){const u=mesh(sph(1,24,16),up,0,cy,kind==='clown'?.04:-.004,{s:[sx,sy,sz]});g.add(u);}
 const topAt=z=>cy+sy*Math.sqrt(Math.max(0,1-((z+.004)/sz)**2));
 if(['sneaker','hightop','roller','platform','clown','claw'].includes(kind)){g.add(mesh(cyl(.03,.03,.012,18),dark,0,topAt(-.06)-.002,-.06,{s:[1,1,1.25]}));g.add(mesh(tor(.031,.006,8,20),M(acc,{rough:.6}),0,topAt(-.06)+.002,-.06,{rx:HALF,s:[1,1.25,1]}));
  for(let i=0;i<4;i++){const z=-.025+i*.024;g.add(mesh(box(.046,.004,.008),M(light(main)?shade(acc,1):'#f4f2ee',{rough:.6}),0,topAt(z)+.001,z));}
  g.add(mesh(box(.004,.03,.09),M(acc,{rough:.6}),sx-.002,cy+.002,0,{rz:.0}));}
 if(kind==='hightop'){g.add(mesh(cyl(.046,.05,.09,20),up,0,cy+.06,-.07));g.add(mesh(cyl(.034,.034,.006,18),dark,0,cy+.104,-.07));g.add(mesh(tor(.04,.007,8,20),M(acc,{rough:.6}),0,cy+.103,-.07,{rx:HALF}));}
 if(['boot','bigboot','chelsea','cowboy'].includes(kind)){const h=kind==='cowboy'?.2:kind==='bigboot'?.17:kind==='chelsea'?.12:.13;g.add(mesh(cyl(.047,.052,h,20),up,0,cy+h/2+.02,-.07));g.add(mesh(cyl(.036,.036,.006,18),dark,0,cy+h+.021,-.07));
  if(kind==='chelsea')for(const s of[-1,1])g.add(mesh(box(.004,.06,.04),M(acc),s*.05,cy+.07,-.07));if(kind==='bigboot')for(let i=0;i<2;i++)g.add(mesh(tor(.053,.006,8,20),M(acc,{metal:.6,rough:.4}),0,cy+.06+i*.06,-.07,{rx:HALF}));
  if(kind==='cowboy')g.add(mesh(box(.05,.035,.05),solM,0,.017,-.11));if(kind==='boot')for(let i=0;i<4;i++){const z=-.02+i*.022;g.add(mesh(box(.04,.004,.007),M('#e9dcc0'),0,topAt(z)+.001,z));}}
 if(kind==='dress'||kind==='loafer'){g.add(mesh(box(.05,.024,.055),solM,0,.012,-.105));g.add(mesh(cyl(.032,.032,.01,18),dark,0,topAt(-.06)-.003,-.06,{s:[1,1,1.3]}));if(kind==='loafer')g.add(mesh(box(.07,.008,.02),M(acc,{rough:.4}),0,topAt(.03)+.002,.03));else for(let i=0;i<3;i++){const z=-.02+i*.02;g.add(mesh(box(.034,.003,.006),M('#2a1a12'),0,topAt(z)+.001,z));}}
 if(kind==='slipper'){g.add(mesh(cone(.022,.07,10),up,0,cy+.02,.15,{rx:HALF*.8}));}
 if(kind==='sandal')for(const z of[.05,-.035])g.add(mesh(tor(.044,.008,8,18,PI),up,0,th+.002,z,{s:[1,.9,1]}));
 if(kind==='clog'){for(let i=0;i<6;i++){const z=.0+(i%3)*.03,x=(i<3?-1:1)*.02;g.add(mesh(cyl(.006,.006,.012,10),dark,x,topAt(z)-.003,z));}g.add(mesh(tor(.05,.007,8,18,PI),M(acc),0,cy,-.07,{rx:0,ry:HALF}));}
 if(kind==='claw')for(const a of[-.45,0,.45])g.add(mesh(cone(.012,.05,8),M('#e9e2c8',{rough:.5}),Math.sin(a)*.04,cy-.02,.13+Math.cos(a)*.02,{rx:HALF,rz:-a}));
 if(kind==='roller')for(const z of[.09,.03,-.03,-.09])g.add(mesh(cyl(.016,.016,.07,16),M(acc,{rough:.5}),0,.016,z,{rz:HALF}));
 return g;}
function buildShoes(item,c,kind){const t=T(),g=new t.Group();for(const s of[-1,1]){const one=oneShoe(kind,c);one.position.x=s*.062;one.rotation.y=s*.05;g.add(one);}return g;}

// ---------------------------------------------------------------- hats (standing on a shelf at y=0, front towards +z)
function bendBrim(key,r,h,f){return geo('brim:'+key,t=>{const g=new t.CylinderGeometry(r,r,h,40,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i);p.setY(i,p.getY(i)+f(x,z,Math.hypot(x,z)/r));}g.computeVertexNormals();return g;});}
// a cap's peak: half an oval in front of the crown, its back edge tucked under the crown
const capBrim=()=>geo('capbrim2',t=>{const s=new t.Shape();s.moveTo(.085,0);s.absellipse(0,0,.088,.175,0,PI,false);s.absarc(0,0,.084,PI,0,true);const e=new t.ExtrudeGeometry(s,{depth:.005,bevelEnabled:false,curveSegments:24});e.rotateX(HALF);e.translate(0,.005,0);return e;});
function buildHat(item,c,kind){const t=T(),g=new t.Group(),main=c.hatColor||'#3b3f48',fab=M(main,{map:'fabric'}),band=M(shade(main,.45),{rough:.6}),bandIn=M(shade(main,.45),{rough:.6,side:true}),gold=M('#d9b24a',{metal:.85,rough:.3});
 const dome=(r,sy,m=fab,y=0)=>g.add(mesh(geo('dome'+r,t=>new t.SphereGeometry(r,26,14,0,TAU,0,HALF)),m,0,y,0,{s:[1,sy,1.05]}));
 switch(kind){
  case'cap':dome(.095,.78);g.add(mesh(capBrim(),fab,0,.008,0,{rx:.1}));g.add(mesh(sph(.008,8,6),fab,0,.074,0));break;
  case'beanie':case'trapper':dome(.092,1.15);g.add(mesh(tor(.092,.016,10,30),M(shade(main,.85),{map:'fabric'}),0,.012,0,{rx:HALF}));if(kind==='trapper'){for(const s of[-1,1])g.add(mesh(box(.02,.09,.07),M('#e9e2d4',{bump:1}),s*.094,-.02,0));}else g.add(mesh(sph(.028,12,10),M(shade(main,1.15),{map:'fabric'}),0,.112,0));break;
  case'cowboy':g.add(mesh(cyl(.062,.072,.11,26),fab,0,.065,0));g.add(mesh(bendBrim('cowboy',.175,.008,(x)=>.045*Math.pow(Math.abs(x)/.175,3)),fab,0,.01,0));g.add(mesh(cyl(.0735,.0735,.018,26,true),bandIn,0,.022,0));break;
  case'bucket':g.add(mesh(cyl(.07,.086,.08,26),fab,0,.05,0));g.add(mesh(bendBrim('bucket',.13,.006,(x,z,r)=>-.03*r*r),fab,0,.01,0));break;
  case'fedora':case'tophat':case'sunhat':case'wizard':{const H={fedora:.1,tophat:.17,sunhat:.07,wizard:.3}[kind],br={fedora:.14,tophat:.12,sunhat:.21,wizard:.16}[kind];
   if(kind==='wizard')g.add(mesh(cone(.09,H,26),fab,0,H/2+.01,0));else g.add(mesh(cyl(kind==='fedora'?.062:.068,.072,H,26),fab,0,H/2+.01,0));
   g.add(mesh(bendBrim(kind,br,.008,(x,z,r)=>kind==='fedora'?.012*r*r*(z>0?-1:1):kind==='sunhat'?-.025*r*r:0),fab,0,.01,0));if(kind!=='wizard')g.add(mesh(cyl(.0735,.0735,.02,26,true),bandIn,0,.025,0));else for(let i=0;i<5;i++)g.add(mesh(cone(.012,.02,5),gold,Math.cos(i*1.3)*.05,.06+i*.04,Math.sin(i*1.3)*.05+.03,{rx:HALF}));break;}
  case'beret':g.add(mesh(sph(.11,24,12),fab,0,.03,0,{s:[1,.3,1]}));g.add(mesh(cyl(.006,.004,.02,8),fab,0,.064,0));break;
  case'visor':g.add(mesh(tor(.085,.012,8,30,PI*1.3),fab,0,.02,0,{rx:HALF,rz:-PI*.15}));g.add(mesh(capBrim(),fab,0,.012,0,{rx:.1}));break;
  case'tricorn':g.add(mesh(cyl(.07,.075,.06,26),fab,0,.04,0));g.add(mesh(bendBrim('tricorn',.16,.008,(x,z)=>{const a=Math.atan2(z,x);return .06*Math.pow(Math.max(0,Math.cos(3*(a-HALF))),2)*(Math.hypot(x,z)/.16);}),fab,0,.012,0));g.add(mesh(tor(.152,.004,6,40),gold,0,.02,0,{rx:HALF}));break;
  case'crown':g.add(mesh(cyl(.085,.085,.05,30,true),M('#d9b24a',{metal:.85,rough:.3,side:true}),0,.028,0));for(let i=0;i<6;i++){const a=i/6*TAU;g.add(mesh(cone(.022,.06,6),gold,Math.cos(a)*.085,.08,Math.sin(a)*.085));g.add(mesh(sph(.011,10,8),M(['#c0182a','#2a6fd8','#3d9a4a'][i%3],{rough:.2,metal:.2}),Math.cos(a)*.087,.03,Math.sin(a)*.087));}break;
  case'banana':{const pts=[];for(let i=0;i<=16;i++){const a=-1+i/8;pts.push(new t.Vector3(a*.13,.06-.05*a*a,0));}g.add(mesh(geo('banana',t=>new t.TubeGeometry(new t.CatmullRomCurve3(pts),24,.034,10,false)),M('#f2cf38',{rough:.5}),0,0,0));for(const e of[pts[0],pts[16]])g.add(mesh(sph(.034,10,8),M('#6b4a1c',{rough:.6}),e.x,e.y,e.z,{s:.6}));break;}
  case'pizza':g.add(mesh(slab('pizza',[[0,.16],[-.11,-.07],[.11,-.07]],.02),M('#f2c45a',{rough:.6}),0,.012,0,{rx:HALF}));g.add(mesh(box(.24,.025,.035),M('#c98a3e',{rough:.6}),0,.016,-.075));for(const [x,z] of[[0,.02],[-.04,-.03],[.04,-.035],[0,.08]])g.add(mesh(cyl(.018,.018,.006,14),M('#b8322a',{rough:.5}),x,.024,z));break;
  case'cone':g.add(mesh(box(.2,.02,.2),M('#e8641e',{rough:.5}),0,.01,0));g.add(mesh(cone(.075,.26,24),M('#e8641e',{rough:.5}),0,.15,0));for(const y of[.1,.17])g.add(mesh(cyl(.075*(1-(y-.02)/.26)+.0015,.075*(1-(y-.04)/.26)+.0015,.025,24,true),M('#f4f2ee',{rough:.5,side:true}),0,y,0));break;
  case'dinohood':case'chickenhood':dome(.105,1.1);for(let i=0;i<5;i++){const a=-.6+i*.35;if(kind==='dinohood')g.add(mesh(cone(.018,.045,6),M(shade(main,.7)),0,Math.cos(a)*.115,Math.sin(a)*.115,{rx:a}));}if(kind==='chickenhood'){for(let i=0;i<3;i++)g.add(mesh(sph(.022,10,8),M('#d8382c'),0,.12-i*.01,-.03+i*.03));g.add(mesh(cone(.018,.04,8),M('#f2b33a'),0,.05,.11,{rx:HALF}));}
   for(const s of[-1,1])g.add(mesh(sph(.012,10,8),M('#ffffff',{rough:.3}),s*.035,.08,.088));break;
  case'wig':for(let i=0;i<14;i++){const a=i*2.4,r=.06+(i%3)*.02;g.add(mesh(sph(.045,12,10),M(['#e8473a','#3aa0e8','#f6c21c','#7cc04a'][i%4],{map:'fabric'}),Math.cos(a)*r,.05+(i%4)*.02,Math.sin(a)*r));}break;
  case'viking':dome(.1,.95,M(main,{metal:.8,rough:.35}));g.add(mesh(tor(.1,.01,8,30),M(shade(main,.7),{metal:.8,rough:.35}),0,.008,0,{rx:HALF}));for(const s of[-1,1])g.add(mesh(cone(.022,.11,12),M('#efe6cf',{rough:.5}),s*.12,.08,0,{rz:-s*.9}));break;
  case'astrohelm':g.add(mesh(sph(.15,26,18),M(main,{rough:.4}),0,.15,0));g.add(mesh(geo('visor',t=>new t.SphereGeometry(.152,24,14,-HALF*.7,PI*.7,PI*.3,PI*.36)),M('#d9a83a',{metal:.9,rough:.15}),0,.15,0,{ry:HALF}));g.add(mesh(cyl(.11,.12,.03,26),M(shade(main,.8)),0,.015,0));break;
  case'boxhelm':g.add(mesh(box(.2,.21,.21),M(main,{metal:.55,rough:.4}),0,.105,0));g.add(mesh(box(.15,.025,.005),M('#16171a',{rough:.3}),0,.13,.106));g.add(mesh(cyl(.004,.004,.08,6),M('#c9ced1',{metal:.8,rough:.3}),0,.25,0));g.add(mesh(sph(.012,8,6),M('#d8382c',{emit:'#d8382c',ei:.6}),0,.29,0));break;
  case'racing':default:g.add(mesh(sph(.13,26,18),M(main,{rough:.25}),0,.13,0,{s:[1,1.02,1.1]}));g.add(mesh(geo('rvisor',t=>new t.SphereGeometry(.132,24,14,-HALF*.6,PI*.6,PI*.33,PI*.22)),M('#1a1d22',{rough:.1,metal:.4}),0,.13,0,{ry:HALF,s:[1,1.02,1.1]}));g.add(mesh(box(.012,.25,.01),M(shade(main,.6)),0,.13,-.001,{s:[1,1,1]}));g.add(mesh(cyl(.1,.105,.03,26),M(shade(main,.7)),0,.015,0));}
 return g;}

// ---------------------------------------------------------------- glasses and bags (standing on the glass case's top)
function lensShape(style){const t=T(),s=new t.Shape();const rr=(w,h,r)=>{s.moveTo(-w/2+r,-h/2);s.lineTo(w/2-r,-h/2);s.quadraticCurveTo(w/2,-h/2,w/2,-h/2+r);s.lineTo(w/2,h/2-r);s.quadraticCurveTo(w/2,h/2,w/2-r,h/2);s.lineTo(-w/2+r,h/2);s.quadraticCurveTo(-w/2,h/2,-w/2,h/2-r);s.lineTo(-w/2,-h/2+r);s.quadraticCurveTo(-w/2,-h/2,-w/2+r,-h/2);};
 if(style===3||style===13)s.absarc(0,0,.024,0,TAU,false);else if(style===1){s.moveTo(-.026,.016);s.quadraticCurveTo(.0,.022,.026,.016);s.quadraticCurveTo(.03,-.02,0,-.026);s.quadraticCurveTo(-.03,-.02,-.026,.016);}
 else if(style===5){s.moveTo(-.028,.006);s.quadraticCurveTo(-.01,.018,.03,.022);s.quadraticCurveTo(.03,-.02,0,-.018);s.quadraticCurveTo(-.03,-.016,-.028,.006);}
 else if(style===10){s.moveTo(0,-.024);s.bezierCurveTo(-.035,0,-.022,.026,0,.012);s.bezierCurveTo(.022,.026,.035,0,0,-.024);}
 else if(style===11){for(let i=0;i<10;i++){const a=HALF+i*PI/5,r=i%2?.012:.027;i?s.lineTo(Math.cos(a)*r,Math.sin(a)*r):s.moveTo(Math.cos(a)*r,Math.sin(a)*r);}}
 else rr(style===6?.06:style===9?.056:.052,style===9?.026:style===6?.042:.036,.008);return s;}
function buildAccessory(item,c,kind){const t=T(),g=new t.Group(),main=c.accessoryColor||'#1b1c1f',acc=c.accessoryAccentColor||'#2a2f36';
 if(kind==='glasses'){const style=item.appearance?.shades||2,fm=M(main,{rough:.3,metal:[1,3,8,13].includes(style)?.8:.1}),lm=M(acc,{rough:.08,metal:style===13?.9:.3,op:.82});
  if(style===7){g.add(mesh(slab('shield',[[-.075,.02],[.075,.02],[.07,-.015],[.0,-.03],[-.07,-.015]],.004),lm,0,.032,0));g.add(mesh(box(.15,.006,.006),fm,0,.053,0));}
  else{const lens=geo('lens'+style,t=>{const e=new t.ExtrudeGeometry(lensShape(style),{depth:.003,bevelEnabled:false,curveSegments:16});e.translate(0,0,-.0015);return e;}),ring=geo('ring'+style,t=>{const sh=lensShape(style),e=new t.ExtrudeGeometry(sh,{depth:.006,bevelEnabled:true,bevelThickness:.001,bevelSize:.0025,bevelSegments:1,curveSegments:16});e.translate(0,0,-.003);return e;});
   for(const s of[-1,1]){g.add(mesh(ring,fm,s*.034,.03,-.0005,{s:[1.02,1.02,1]}));g.add(mesh(lens,lm,s*.034,.03,.0035,{s:[.93,.93,1]}));}g.add(mesh(cyl(.002,.002,.016,6),fm,0,.038,0,{rz:HALF}));}
  for(const s of[-1,1])g.add(mesh(box(.004,.005,.13),fm,s*.064,.024,-.064,{rx:-.17}));return g;}
 if(kind==='bag'){const bm=M(main,{rough:.55,bump:1}),am=M(acc,{rough:.5});g.add(mesh(flat('bag',[[0,.16],[.1,.16],[.115,.14],[.115,.01],[.1,0],[0,0]],.05,.008),bm,0,0,0));g.add(mesh(flat('flap',[[0,.165],[.112,.165],[.112,.1],[.09,.08],[0,.08]],.004,.003),am,0,0,.038));g.add(mesh(box(.03,.02,.008),M('#d9b24a',{metal:.85,rough:.3}),0,.09,.045));g.add(mesh(tor(.13,.007,6,30,PI),am,0,.16,-.01));return g;}
 g.add(mesh(box(.1,.06,.08),M(main,{rough:.4}),0,.03,0));g.add(mesh(box(.102,.012,.082),M(acc,{rough:.4}),0,.05,0));return g;}

// ---------------------------------------------------------------- the room
function buildRoom(){const t=T(),scene=new t.Scene();scene.background=new t.Color('#2a2420');
 const add=(g,m,x,y,z,o)=>{const me=mesh(g,m,x,y,z,o);scene.add(me);return me;};
 const walnut=M('#ffffff',{map:woodTex('walnut','#6e4832','40,22,10',[2,2]),rough:.5}),wall=M('#e8e0d3',{rough:.92}),plaster=M('#f3efe8',{rough:.95}),brass=M('#d2b06a',{metal:.9,rough:.28}),led=M('#fff3d6',{emit:'#ffe9c2',ei:2.2});
 const floor=M('#ffffff',{map:floorTex(),rough:.6});
 add(box(HX*2+.2,.1,ZD-ZE+.2),floor,0,-.05,0);add(box(HX*2+.2,.1,ZD-ZE+.2),plaster,0,CEIL+.05,0);
 for(const s of[-1,1])add(box(.1,CEIL,ZD-ZE),wall,s*(HX+.0),CEIL/2,0);add(box(HX*2,CEIL,.1),wall,0,CEIL/2,ZE);add(box(HX*2,CEIL,.1),wall,0,CEIL/2,ZD);
 // skirting on the open walls (the mirror wall and the door wall)
 for(const z of[ZE+.06,ZD-.06])add(box(HX*2-.12,.09,.02),walnut,0,.047,z);
 // the two built-in walls: back panels, uprights, top shelf, crown, plinth, rails and (right) shoe shelves
 for(const s of[-1,1]){const x=n=>s*n;
  add(box(.02,2.64,SECTIONS[4]-SECTIONS[0]),walnut,x(UX+.01),1.32,(SECTIONS[0]+SECTIONS[4])/2);
  for(const z of SECTIONS)add(box(.59,2.64,.03),walnut,x((UF+UX-.005)/2),1.32,z);
  add(box(.53,.03,SECTIONS[4]-SECTIONS[0]+.03),walnut,x(UX-.005-.265),SHELF_TOP-.015,(SECTIONS[0]+SECTIONS[4])/2);
  add(box(.012,.006,SECTIONS[4]-SECTIONS[0]-.04),led,x(UX-.53+.012),SHELF_TOP-.034,(SECTIONS[0]+SECTIONS[4])/2);
  /* a bulkhead from the units up to the ceiling, with a light strip under its front edge */add(box(.6,.175,SECTIONS[4]-SECTIONS[0]+.04),walnut,x((UF+UX)/2),2.7075,(SECTIONS[0]+SECTIONS[4])/2);
  add(box(.012,.006,SECTIONS[4]-SECTIONS[0]-.04),led,x(UF+.03),2.616,(SECTIONS[0]+SECTIONS[4])/2);
  add(box(.56,.08,SECTIONS[4]-SECTIONS[0]),walnut,x((UF+.02+UX)/2),.042,(SECTIONS[0]+SECTIONS[4])/2);
  for(let i=0;i<4;i++){const a=SECTIONS[i]+.015,b=SECTIONS[i+1]-.015,len=b-a+.006,zc=(a+b)/2;
   add(cyl(.013,.013,len,14),brass,x(2.08),RAIL_HI,zc,{rx:HALF});
   if(s<0)add(cyl(.013,.013,len,14),brass,x(2.08),RAIL_LO,zc,{rx:HALF});}
  if(s>0)for(const y of SHOE_TIERS){add(box(.355,.025,SECTIONS[4]-SECTIONS[0]+.03),walnut,x(UX-.005-.1775),y-.0125,(SECTIONS[0]+SECTIONS[4])/2);add(box(.012,.005,SECTIONS[4]-SECTIONS[0]-.04),led,x(UX-.355+.008),y-.0295,(SECTIONS[0]+SECTIONS[4])/2);}}
 // the mirror wall: a tall mirror in a brass frame, and a glass case either side
 add(box(1.18,2.28,.05),brass,0,1.2,ZE+.075);const mirror=mirrorOf(t,1.06,2.16);mirror.position.set(0,1.2,ZE+.106);scene.add(mirror);
 for(const s of[-1,1]){add(box(.92,.95,.5),walnut,s*1.45,.475,ZE+.3);add(box(.9,.006,.48),M('#f4efe6',{rough:.5}),s*1.45,.953,ZE+.3);
  add(box(.9,.32,.48),M('#e9f4f6',{rough:.05,op:.18}),s*1.45,1.118,ZE+.3);add(box(.88,.006,.46),led,s*1.45,1.275,ZE+.3);}
 // the way in (behind the camera, and in the mirror): double doors in a walnut frame, a lamp either side
 {const zf=ZD-.05;for(const [w,h,x,y] of[[.07,2.36,-.85,1.18],[.07,2.36,.85,1.18],[1.77,.07,0,2.395]])add(box(w,h,.04),walnut,x,y,zf-.022);
  for(const s of[-1,1]){add(box(.78,2.3,.04),M('#efe9df',{rough:.55}),s*.395,1.15,zf-.03);for(const [y,h] of[[1.62,1.05],[.52,.8]])add(box(.6,h,.012),M('#e6dfd3',{rough:.55}),s*.395,y,zf-.056);add(cyl(.012,.012,.16,10),brass,s*.06,1.05,zf-.075);
   add(box(.12,.2,.03),brass,s*1.45,1.75,zf-.015);add(cyl(.055,.055,.17,20),M('#fff6e0',{emit:'#ffe7bf',ei:1.6}),s*1.45,1.8,zf-.09);}}
 // rug and the round platform you stand on
 add(cyl(1.25,1.25,.01,48),M('#cfc2ad',{map:'fabric'}),0,.006,BASE.z+.3);add(cyl(.5,.52,.06,40),M('#efe7da',{rough:.6,bump:1}),BASE.x,.042,BASE.z);
 add(tor(.51,.008,8,48),brass,BASE.x,.072,BASE.z,{rx:HALF});
 // ceiling downlights and a cove
 for(const z of[-2.6,-.8,1.0,2.6])for(const x of[-.9,.9])add(geo('dl',t=>new t.CircleGeometry(.07,24)),M('#fffaf0',{emit:'#fff4dc',ei:3}),x,CEIL-.004,z,{rx:HALF});
 // lights of the room's own (it is a scene of its own, so nothing in the City changes)
 scene.add(new t.HemisphereLight('#fff4e6','#8a7058',1.35));const sun=new t.DirectionalLight('#fff1dc',1.4);sun.position.set(.8,4,3);sun.target.position.set(0,1,-1.5);scene.add(sun,sun.target);
 for(const [x,z,i] of[[0,-2.6,9],[0,0,11],[0,2.4,9]]){const p=new t.PointLight('#ffe8c8',i,9,1.6);p.position.set(x,2.2,z);scene.add(p);}
 const items=new t.Group();scene.add(items);
 return{scene,items,groups:[],hits:[],mirror,cache:new Map(),worn:''};}
// the mirror: the room drawn again from the mirror image of the camera, into a picture laid on the glass (as three.js's Reflector does)
function mirrorOf(t,w,h){const rt=new t.WebGLRenderTarget(512,512,{type:t.HalfFloatType});const mat=new t.ShaderMaterial({uniforms:{tDiffuse:{value:rt.texture},textureMatrix:{value:new t.Matrix4()},tint:{value:new t.Color('#e6ebec')}},
  vertexShader:'uniform mat4 textureMatrix;varying vec4 vUv;void main(){vUv=textureMatrix*modelMatrix*vec4(position,1.0);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:'uniform sampler2D tDiffuse;uniform vec3 tint;varying vec4 vUv;void main(){vec4 c=texture2DProj(tDiffuse,vUv);gl_FragColor=vec4(c.rgb*tint,1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 const m=new t.Mesh(new t.PlaneGeometry(w,h),mat);m.userData.rt=rt;m.userData.cam=new t.PerspectiveCamera();return m;}
function reflect(r,cam){const t=T(),m=R.mirror;if(!m)return;const rt=m.userData.rt,vc=m.userData.cam,cv=r.domElement,W=Math.max(2,Math.round((cv.width||1280)/2)),H=Math.max(2,Math.round((cv.height||720)/2));
 m.updateMatrixWorld();cam.updateMatrixWorld();const mp=new t.Vector3().setFromMatrixPosition(m.matrixWorld),cp=new t.Vector3().setFromMatrixPosition(cam.matrixWorld),n=new t.Vector3(0,0,1).applyQuaternion(m.getWorldQuaternion(new t.Quaternion()));
 const view=mp.clone().sub(cp);if(view.dot(n)>0)return;view.reflect(n).negate().add(mp);const rot=new t.Matrix4().extractRotation(cam.matrixWorld),look=new t.Vector3(0,0,-1).applyMatrix4(rot).add(cp),tgt=mp.clone().sub(look).reflect(n).negate().add(mp);
 vc.position.copy(view);vc.up.set(0,1,0).applyMatrix4(rot).reflect(n);vc.lookAt(tgt);vc.far=cam.far;vc.near=cam.near;vc.updateMatrixWorld();vc.projectionMatrix.copy(cam.projectionMatrix);
 /* only the part of the view the mirror covers is drawn: the projection is cut down to the mirror's own rectangle, so whatever cannot show in it is left out */{const P=m.geometry.attributes.position,q=new t.Vector3(),vp=new t.Matrix4().multiplyMatrices(vc.projectionMatrix,vc.matrixWorldInverse);let x0=1,x1=-1,y0=1,y1=-1;for(let i=0;i<P.count;i++){q.fromBufferAttribute(P,i).applyMatrix4(m.matrixWorld).applyMatrix4(vp);x0=Math.min(x0,q.x);x1=Math.max(x1,q.x);y0=Math.min(y0,q.y);y1=Math.max(y1,q.y);}x0=Math.max(-1,x0-.02);x1=Math.min(1,x1+.02);y0=Math.max(-1,y0-.02);y1=Math.min(1,y1+.02);if(x1<=x0||y1<=y0)return;
  const crop=new t.Matrix4().set(2/(x1-x0),0,0,-(x1+x0)/(x1-x0),0,2/(y1-y0),0,-(y1+y0)/(y1-y0),0,0,1,0,0,0,0,1);vc.projectionMatrix.premultiply(crop);const RW=Math.max(16,Math.round(W*(x1-x0))),RH=Math.max(16,Math.round(H*(y1-y0)));if(rt.width!==RW||rt.height!==RH)rt.setSize(RW,RH);}
 vc.projectionMatrixInverse.copy(vc.projectionMatrix).invert();
 m.material.uniforms.textureMatrix.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(vc.projectionMatrix).multiply(vc.matrixWorldInverse);
 /* everything behind the glass (the wall the mirror hangs on) is cut away with a slanted near plane (as Reflector does, after Lengyel's oblique projection) */{const pl=new t.Plane().setFromNormalAndCoplanarPoint(n,mp).applyMatrix4(vc.matrixWorldInverse),cp=new t.Vector4(pl.normal.x,pl.normal.y,pl.normal.z,pl.constant),e=vc.projectionMatrix.elements,q=new t.Vector4((Math.sign(cp.x)+e[8])/e[0],(Math.sign(cp.y)+e[9])/e[5],-1,(1+e[10])/e[14]);cp.multiplyScalar(2/cp.dot(q));e[2]=cp.x;e[6]=cp.y;e[10]=cp.z+1;e[14]=cp.w;}
 m.visible=false;const prev=r.getRenderTarget();r.setRenderTarget(rt);r.clear();r.render(R.scene,vc);r.setRenderTarget(prev);m.visible=true;}

// ---------------------------------------------------------------- putting your clothes in it
/* the middle sections fill first (they are the ones in full view), then the far one by the mirror, then the near one */const ORDER=[1,2,0,3];
function slots(){const out=[];for(const i of ORDER){const a=SECTIONS[i]+.09,b=SECTIONS[i+1]-.09;for(let z=a;z<=b+1e-6;z+=.12)out.push(z);}return out;}
function shelfSlots(step){const out=[];for(const i of ORDER){const a=SECTIONS[i]+step/2+.02,b=SECTIONS[i+1]-step/2-.02;for(let z=a;z<=b+1e-6;z+=step)out.push(z);}return out;}
function owned(sim){const C=root.CityConfig,S=root.CityStyle,p=sim.profile,w=S.ensure(p);const list=slot=>C.cosmetics.filter(x=>x.kind==='cosmetic'&&x.slot===slot&&w.owned.includes(x.id)&&!/^default-(outer|hat|accessory)$/.test(x.id)&&!/^swim-/.test(x.id)&&!/barefoot/i.test(x.name||'')).map((x,i)=>[x,i]).sort((a,b)=>(a[0].print?0:1)-(b[0].print?0:1)||a[1]-b[1]).map(x=>x[0]);
 return{w,tops:list('upper'),jackets:list('outer'),bottoms:list('lower'),shoes:list('shoe'),hats:list('hat'),extras:list('accessory')};}
// one mesh per material for an item (its hanger kept apart, so the hanger can stay when the item is worn); a mirrored
// piece has its triangles turned round so they still face out
function flipTris(p){for(const name of['position','normal','uv']){const a=p.attributes[name];if(!a)continue;const s=a.itemSize,arr=a.array;for(let i=0;i<a.count;i+=3)for(let c=0;c<s;c++){const x=arr[(i+1)*s+c];arr[(i+1)*s+c]=arr[(i+2)*s+c];arr[(i+2)*s+c]=x;}}}
// an item's pieces joined into a few meshes: the colour of each piece goes into the vertices, and pieces share one
// material per finish (cloth, smooth, metal); the hanger is joined apart so it can stay when the item is worn. Prints,
// glass and lights keep their own materials.
const VC={};function vcMat(kind){if(VC[kind])return VC[kind];const t=T(),o={vertexColors:true};if(kind==='cloth')Object.assign(o,{roughness:.82,bumpMap:fabricTex(),bumpScale:.35});else if(kind==='metal')Object.assign(o,{roughness:.3,metalness:.85});else if(kind==='gloss')Object.assign(o,{roughness:.32});else Object.assign(o,{roughness:.62});return VC[kind]=new t.MeshStandardMaterial(o);}
function finish(m){const a=m.material;if(m.userData.own||a.transparent||a.side===T().DoubleSide||(a.emissive&&a.emissive.getHex()>0)||a.map||!a.isMeshStandardMaterial)return null;if(a.metalness>.5)return 'metal';if(a.bumpMap)return 'cloth';return a.roughness<.45?'gloss':'matte';}
function mergeGroup(g){const t=T(),bins=new Map(),all=[];g.updateMatrixWorld(true);g.traverse(m=>{if(m.isMesh&&!m.children.length)all.push(m);});/* the item is built at the origin, so a piece's world matrix is its place in the item */for(const m of all){const fin=finish(m);if(!fin)continue;const k=fin+'|'+(m.userData.hanger?1:0);let b=bins.get(k);if(!b){b={fin,hanger:!!m.userData.hanger,list:[]};bins.set(k,b);}b.list.push(m);}
 for(const b of bins.values()){const parts=b.list.map(m=>{const p=m.geometry.index?m.geometry.toNonIndexed():m.geometry.clone();p.applyMatrix4(m.matrixWorld);if(m.matrixWorld.determinant()<0)flipTris(p);p.userData.col=m.material.color;return p;});let n=0;for(const p of parts)n+=p.attributes.position.count;
  const pos=new Float32Array(n*3),nor=new Float32Array(n*3),uv=new Float32Array(n*2),col=new Float32Array(n*3);let o=0;for(const p of parts){const c=p.attributes.position.count,cc=p.userData.col;pos.set(p.attributes.position.array,o*3);if(p.attributes.normal)nor.set(p.attributes.normal.array,o*3);if(p.attributes.uv&&p.attributes.uv.itemSize===2)uv.set(p.attributes.uv.array,o*2);for(let v=0;v<c;v++){col[(o+v)*3]=cc.r;col[(o+v)*3+1]=cc.g;col[(o+v)*3+2]=cc.b;}o+=c;p.dispose();}
  const mg=new t.BufferGeometry();mg.setAttribute('position',new t.BufferAttribute(pos,3));mg.setAttribute('normal',new t.BufferAttribute(nor,3));mg.setAttribute('uv',new t.BufferAttribute(uv,2));mg.setAttribute('color',new t.BufferAttribute(col,3));mg.computeBoundingSphere();mg.computeBoundingBox();
  const me=new t.Mesh(mg,vcMat(b.fin));me.userData.hanger=b.hanger;me.userData.merged=true;for(const m of b.list)m.parent.remove(m);g.add(me);}
 for(const c of[...g.children])if(c.isGroup&&!c.children.length)g.remove(c);}
const REACH={top:.5,bottom:.5,shoe:.12,hat:.14,extra:0},LIFT={top:0,bottom:0,shoe:.02,hat:.05,extra:.035};
const BUILD={top:buildTop,bottom:buildBottom,shoe:buildShoes,hat:buildHat,extra:buildAccessory};
// an item's model, made once (per colour) and kept for the next time
function modelOf(item,w,kind){const key=item.id+'|'+(w.colorways?.[item.id]||0);let g=R.cache.get(key);if(g)return g;const t=T();g=BUILD[kind](item,coloursOf(item,w),kindOf(item));mergeGroup(g);
 const bb=new t.Box3().setFromObject(g),size=bb.getSize(new t.Vector3()),ctr=bb.getCenter(new t.Vector3());const hit=new t.Mesh(box(+Math.max(.06,size.x).toFixed(3),+Math.max(.06,size.y).toFixed(3),+Math.max(.06,size.z).toFixed(3)),R.hidden||(R.hidden=new t.MeshBasicMaterial({visible:false})));
 hit.position.copy(ctr);hit.userData.item=item.id;hit.userData.hit=true;g.add(hit);g.userData.hit=hit;R.cache.set(key,g);return g;}
function wear(g,worn){g.userData.worn=worn;g.userData.hit.userData.worn=worn;for(const m of g.children)if(m.isMesh&&!m.userData.hanger&&!m.userData.hit)m.visible=!worn;}
function place(sim){const o=owned(sim),w=o.w,t=T();for(const g of R.groups)g.removeFromParent();for(const h of R.rest||[])h.removeFromParent();R.groups=[];R.hits=[];R.rest=[];
 const put=(item,kind,x,y,z,yaw,pullDir,turn)=>{const g=modelOf(item,w,kind);g.position.set(x,y,z);g.rotation.y=yaw;Object.assign(g.userData,{item:item.id,slot:item.slot,rest:{x,y,z,yaw},dir:pullDir,turn,pull:0,reach:REACH[kind]??.2,lift:LIFT[kind]??0});
  wear(g,w.equipped[item.slot]===item.id);R.items.add(g);R.groups.push(g);R.hits.push(g.userData.hit);
  /* a second, fixed copy of its pointing box where it hangs: pulled out, an item must not slip out from under the pointer */g.updateMatrixWorld(true);const rp=new t.Mesh(g.userData.hit.geometry,g.userData.hit.material);g.userData.hit.matrixWorld.decompose(rp.position,rp.quaternion,rp.scale);rp.userData.item=item.id;rp.userData.group=g;R.items.add(rp);R.rest.push(rp);};
 const z1=slots();
 // tops: the left top rail; jackets: the right top rail (then the tops that did not fit on the left)
 const right=[...o.jackets];o.tops.forEach((it,i)=>{if(i<z1.length)put(it,'top',-2.08,RAIL_HI-.088,z1[i],.06,1,.95);else right.push(it);});right.slice(0,z1.length).forEach((it,i)=>put(it,'top',2.08,RAIL_HI-.088,z1[i],-.06,-1,-.95));
 // bottoms: the left low rail
 o.bottoms.slice(0,z1.length).forEach((it,i)=>put(it,'bottom',-2.08,RAIL_LO-.098,z1[i],.06,1,.95));
 // shoes: the right shelves, toes towards the room
 const zs=shelfSlots(.3);o.shoes.slice(0,zs.length*3).forEach((it,i)=>put(it,'shoe',2.14,SHOE_TIERS[i%3],zs[Math.floor(i/3)],-HALF,-1,0));
 // hats: the top shelves, left then right
 const zh=shelfSlots(.32);o.hats.slice(0,zh.length*2).forEach((it,i)=>{const side=i<zh.length?-1:1;put(it,'hat',side*2.06,SHELF_TOP,zh[i%zh.length],side*-HALF,-side,0);});
 // glasses and bags: the glass cases by the mirror
 o.extras.slice(0,16).forEach((it,i)=>{const side=i%2?1:-1,j=Math.floor(i/2);put(it,'extra',side*(1.15+(j%4)*.2),.956,ZE+.22+Math.floor(j/4)*.16,0,0,0);});}
// what is owned (and in which colour) decides what is in the room; what is worn only empties its hanger
function signature(sim){const S=root.CityStyle,w=S.ensure(sim.profile);return w.owned.join(',')+'|'+JSON.stringify(w.colorways||{});}
function refreshWorn(sim){const w=root.CityStyle.ensure(sim.profile),k=JSON.stringify(w.equipped);if(k===R.worn)return;R.worn=k;for(const g of R.groups){const worn=w.equipped[g.userData.slot]===g.userData.item;if(worn!==g.userData.worn)wear(g,worn);}}

// ---------------------------------------------------------------- pointing and clicking
const ray=()=>R.ray||(R.ray=new (T().Raycaster)());
function itemAt(x,y){if(!active||!R||!camera)return null;const cv=root.PlatdoCity?.scene?.canvas||document.querySelector('canvas');if(!cv)return null;const r=cv.getBoundingClientRect(),t=T(),v=new t.Vector2((x-r.left)/r.width*2-1,-((y-r.top)/r.height)*2+1);
 const rc=ray();rc.setFromCamera(v,camera);/* an item that is out (pointed at or picked) first, where it is now; then every item where it hangs */const out=R.groups.filter(g=>g.userData.pull>.3&&!g.userData.worn).map(g=>g.userData.hit),a=out.length?rc.intersectObjects(out,false):[];if(a.length)return a[0].object.userData.item;
 const b=rc.intersectObjects(R.rest.filter(h=>!h.userData.group.userData.worn),false);return b.length?b[0].object.userData.item:null;}
function hoverAt(x,y){const id=itemAt(x,y);hover=id;const item=id&&root.CityConfig?.shopItemById?.[id];return item?{id,name:item.name}:null;}
function choose(id){picked=id;}
function animate(dt){const k=1-Math.exp(-dt*9);for(const g of R.groups){const u=g.userData,want=(u.item===hover||u.item===picked)&&!u.worn?1:0;if(!want&&!u.pull)continue;u.pull+=(want-u.pull)*k;if(Math.abs(u.pull)<1e-4&&!want){u.pull=0;}
  const r=u.rest,e=u.pull*u.pull*(3-2*u.pull);g.position.set(r.x+u.dir*u.reach*e,r.y+u.lift*e,r.z);g.rotation.y=r.yaw+u.turn*e;}}

// ---------------------------------------------------------------- the wardrobes in homes
const free=p=>p&&p.health>0&&p.mode==='onFoot'&&!p.vehicleId&&!p.transition&&!p.physical&&!p.ragdoll;
const sandboxOpen=sim=>!!sim&&!sim.onlineRoom&&sim.profile?.mode==='sandbox';
const recCache=new Map();
function nearRec(q,rec){if(Math.abs((rec.y||0)-q.y)>1.3)return false;const dx=q.x-rec.x,dz=q.z-rec.z,odd=(rec.r||0)%2===1,along=odd?dz:dx,across=odd?dx:dz;return Math.abs(along)<rec.w/2+.35&&Math.abs(across)<rec.d/2+1.25;}
function wardrobeNear(sim){const p=sim?.player;if(!free(p)||active||root.CityApartmentsLife?.busy?.())return null;
 try{const A=root.CityApartments;if(A?.unitAt){const u=A.unitAt(p.x,p.y,p.z);if(u&&!u.car&&A.owns?.(sim,u.id)&&Math.abs(u.u-13.2)<1.75&&u.v>6.2&&u.v<7.7)return{home:u.id,label:'apartment'};}}catch(e){}
 try{const H=root.CityHouses;if(H?.houseAt){const at=H.houseAt(sim.world,p.x,p.y,p.z);if(at&&(H.owns(sim,at.house.id)||sandboxOpen(sim))){let recs=recCache.get(at.house.id);if(!recs){recs=H.layout(at.house).filter(r=>r.k==='wardrobe');recCache.set(at.house.id,recs);}
   if(recs.some(r=>nearRec(at.local,r)))return{home:at.house.id,label:'house'};}}}catch(e){}
 try{const V=root.CityVillas;if(V?.villaAt){const at=V.villaAt(sim.world,p.x,p.y,p.z);if(at&&(V.owns?.(sim,at.villa.id)||sandboxOpen(sim))){if(at.room?.kind==='wardrobe')return{home:at.villa.id,label:'dressing room'};
   let recs=recCache.get(at.villa.id);if(!recs){const pl=V.planOf(at.villa);recs=V.furnish(pl,V.derive(pl)).filter(r=>r.k==='wardrobe');recCache.set(at.villa.id,recs);}if(recs.some(r=>nearRec(at.local,r)))return{home:at.villa.id,label:'mansion'};}}}catch(e){}
 return null;}
function install(){const S=root.CitySimulation?.Simulation;if(!S||S.prototype._cityWalkIn)return!!S;const p=S.prototype;p._cityWalkIn=true;const prompt=p.prompt,interact=p.interact;
 p.prompt=function(){if(wardrobeNear(this))return{action:'interact',text:'Open the wardrobe'};return prompt.call(this);};
 p.interact=function(){const w=wardrobeNear(this);if(w){this.emit('walkIn',{home:w.home,label:w.label});return true;}return interact.call(this);};return true;}

// ---------------------------------------------------------------- opening, drawing and closing
function request(e){pending={home:e?.home||null,label:e?.label||''};}
function take(sim){if(!pending)return null;pending=null;const t=T();if(!t)return null;if(!R)R=buildRoom();if(!camera)camera=new t.PerspectiveCamera(30,16/9,.05,40);sig='';hover=null;picked=null;active=true;lastSim=sim||null;if(sim){place(sim);sig=signature(sim);R.worn='';refreshWorn(sim);}
 return{adapter:{scene:R.scene,T:t},base:{...BASE},yaw:0,views:VIEWS,itemAt,hover:hoverAt,choose,label:'walk-in wardrobe'};}
function end(){active=false;hover=null;picked=null;}
function render(S,sim,rd){if(!active||!R)return false;lastSim=sim;const s=signature(sim);if(s!==sig){sig=s;place(sim);R.worn='';}refreshWorn(sim);
 const out=root.CityWardrobeUI?.view?.(sim,rd)||{},mc=out.menuCamera,cv=S.canvas,w=cv.clientWidth||1280,h=cv.clientHeight||720;
 if(mc){camera.position.set(mc.position.x,mc.position.y,mc.position.z);camera.up.set(0,1,0);camera.lookAt(mc.target.x,mc.target.y,mc.target.z);camera.fov=mc.fov||30;}
 camera.aspect=w/h;const f=mc?.framing||{x:0,y:0};camera.setViewOffset(w,h,w*(f.x||0),h*(f.y||0),w,h);camera.updateProjectionMatrix();animate(Math.min(.1,rd||1/60));
 const r=S.renderer;reflect(r,camera);r.setRenderTarget(null);r.render(R.scene,camera);return true;}
install();
root.CityWalkIn={install,wardrobeNear,request,take,end,render,itemAt,hover:hoverAt,choose,VIEWS,get active(){return active;},get pending(){return !!pending;},_room:()=>R,_kind:kindOf};
})(typeof globalThis!=='undefined'?globalThis:this);
