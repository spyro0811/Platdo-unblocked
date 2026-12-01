
/* PLATDO City dealerships: the look (V13.1). Game only. The places themselves (where everything stands, what is solid)
 * are in city-dealers.js; the deliveries in city-dealer-fleet.js.
 * - The showrooms: a glass front and glass sides on a steel frame, a solid back wall, a fascia band in the shop's colour
 *   with the owner's logo over the entrance, the logo again on the wall behind the sales desk, ceiling light panels, a
 *   polished floor, podiums for the vehicles inside. Harborline Marina's office is the same in white, navy and wood.
 * - Outside: the display lot, the customer car park with painted bays, the lane to the yard, the delivery yard with a
 *   numbered space for every team, the drivers' hut and its bench, a tall pylon sign by the road and flags with the
 *   owner's banner artwork (2:1 like the artwork, never stretched, the same way round on both sides).
 * - The display vehicles are the game's own models, merged per shop so a whole showroom costs a few draw calls.
 * - The trailers (car trailers with tilting ramps, boat trailers), the straps over the cargo, and the logos on both sides
 *   of every delivery truck. Everything solid here matches a box the world already holds (city-dealers.js).
 * - The owner's logos are the files they sent, cropped to the artwork; the banners are their billboard artwork. */
(function(root){'use strict';
const D=()=>root.CityDealers,F=()=>root.CityDealerFleet,VH=()=>root.CityVehicles;
const LOGO={metro:'assets/images/ffe825665c00c8f7a8a4.png',apex:'assets/images/0c6f059412bf7175eb12.png',volt:'assets/images/7cb5ac1bad4129b071e9.png',harborline:'assets/images/27506427c9596b101b52.png',skyward:'assets/images/3b305e6f5a5281501324.png'};
/* width / height of each cropped logo, and the colour round it (the sign board is that colour, so the logo sits on it) */
const ASPECT={metro:3.27,apex:2.68,volt:1.5,harborline:2.56,skyward:2.2},LOGO_BG={metro:'#eeeeee',apex:'#000000',volt:'#1800ad',harborline:'#fffdfa',skyward:'#ffffff'};
const banner=k=>root.CityBillboardAds?.[k]||null;
const THEME={
 metro:{band:'#1f5fbf',wall:'#eef2f6',frame:'#c9d2dc',dark:'#2a3442',floor:'#e9edf1',accent:'#1f5fbf',lot:'#c9ccd0'},
 apex:{band:'#18191b',wall:'#2b2c30',frame:'#3a3b40',dark:'#111214',floor:'#2a2a2d',accent:'#c9a24a',lot:'#9da0a4'},
 volt:{band:'#2b2f33',wall:'#f4f6f2',frame:'#3a3f44',dark:'#1f2326',floor:'#dfe3dc',accent:'#b6f24a',lot:'#bfc3c6'},
 harborline:{band:'#14365a',wall:'#f5f8fa',frame:'#1e8a8c',dark:'#0d2238',floor:'#c9a27a',accent:'#a8784a',lot:'#c4c7c9'},
 skyward:{band:'#3a8fd6',wall:'#f5f8fb',frame:'#c3ccd6',dark:'#24384c',floor:'#e7ecf1',accent:'#9aa7b4',lot:'#c8ccd0'}};
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
// ---- drawing helpers --------------------------------------------------------------------------------------------------------
/* boxes by material kind, each kind one instanced mesh (a colour per box): a whole shop is a handful of draw calls.
 * A box: centre x,z, bottom y, size w (along x before turning), h, d, turned by ry. */
function Batch(){this.lists=new Map();}
Batch.prototype.box=function(kind,color,x,y,z,w,h,d,ry=0){if(!(w>0&&h>0&&d>0))return;if(!this.lists.has(kind))this.lists.set(kind,[]);this.lists.get(kind).push([color,x,y,z,w,h,d,ry]);};
let unit=null;
function materials(T){return{
 matte:new T.MeshStandardMaterial({color:'#ffffff',roughness:.86,metalness:0}),
 satin:new T.MeshStandardMaterial({color:'#ffffff',roughness:.45,metalness:.15}),
 metal:new T.MeshStandardMaterial({color:'#ffffff',roughness:.32,metalness:.75}),
 floor:new T.MeshStandardMaterial({color:'#ffffff',roughness:.22,metalness:.06}),
 /* V13.2: the car parks and their paint are only centimetres above the grass and are seen from far off: drawn a little in front of it in depth so they never flicker */slab:new T.MeshStandardMaterial({color:'#ffffff',roughness:.86,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,/* V18.0: drawn forward in depth, its hidden faces peeked out at the edges: both sides drawn, so a peek is paving, not a hole */side:T.DoubleSide}),
 paint:new T.MeshStandardMaterial({color:'#ffffff',roughness:.6,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),
 glass:new T.MeshPhysicalMaterial({color:'#ffffff',roughness:.05,metalness:.1,transparent:true,opacity:.26,depthWrite:false}),
 glow:new T.MeshStandardMaterial({color:'#ffffff',emissive:'#fff6e4',emissiveIntensity:1.25,roughness:.6}),
 rubber:new T.MeshStandardMaterial({color:'#ffffff',roughness:.92,metalness:0})};}
let flat=null;Batch.prototype.build=function(T,group,mats){unit=unit||new T.BoxGeometry(1,1,1).translate(0,.5,0);/* V18.0: road paint is a flat strip at the top of its box (only an upward face: the 5 mm sides of a box showed in the see-through check) */flat=flat||new T.PlaneGeometry(1,1).rotateX(-Math.PI/2).translate(0,1,0);const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),c=new T.Color();
 for(const[kind,list]of this.lists){const im=new T.InstancedMesh(kind==='paint'?flat:unit,mats[kind],list.length);list.forEach((b,i)=>{e.set(0,b[7],0);q.setFromEuler(e);p.set(b[1],b[2],b[3]);s.set(b[4],b[5],b[6]);m.compose(p,q,s);im.setMatrixAt(i,m);im.setColorAt(i,c.set(b[0]));});
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.castShadow=!['glass','glow','paint'].includes(kind);im.receiveShadow=true;im.computeBoundingSphere?.();im.name='dealer-'+kind;if(kind==='glass')im.renderOrder=2;group.add(im);}};
const texCache=new Map();
function texture(T,url){if(!url)return null;if(texCache.has(url))return texCache.get(url);const t=new T.TextureLoader().load(url);if('colorSpace' in t&&T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;texCache.set(url,t);return t;}
/* a picture on a flat panel facing `ry` (its front is +z before turning); a second panel back to back shows it the right
 * way round from behind too. glow: lit a little so signs read at night */
/* V14.1: off = how far in front of the given centre the picture stands (a board's half thickness and a little); the pictures are drawn ahead of what they lie on in depth, so they never flicker against their boards, even far off */
function picture(T,group,url,x,y,z,w,h,ry,{back=false,glow=.35,off=.006,po=true}={}){const tex=texture(T,url);if(!tex)return;const mat=new T.MeshStandardMaterial({map:tex,emissive:'#ffffff',emissiveMap:tex,emissiveIntensity:glow,roughness:.55,polygonOffset:po,polygonOffsetFactor:po?-2:0,polygonOffsetUnits:po?-6:0});
 const geo=new T.PlaneGeometry(w,h),add=(r,off)=>{const m=new T.Mesh(geo,mat);m.position.set(x+Math.sin(r)*off,y,z+Math.cos(r)*off);m.rotation.y=r;m.receiveShadow=true;group.add(m);};add(ry,off);if(back)add(ry+Math.PI,off);}
/* text painted on a canvas (the yard's space numbers, the hut's name) */
function canvasTex(T,w,h,paint){const c=document.createElement('canvas');c.width=w;c.height=h;paint(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if('colorSpace' in t&&T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
// ---- the buildings ------------------------------------------------------------------------------------------------------------
/* the showroom (or the marina office) round the world's own walls: the boxes the world made are where the glass and walls are */
function building(T,B,group,world,s,shop){const th=THEME[shop.key],y0=s.y,h=s.h,w=s.w,d=s.d,x=s.x,zc=s.z,front=zc+d/2,back=zc-d/2,x0=x-w/2,x1=x+w/2,top=y0+h,band=1.9,dw=s.doorWidth||4.4;
 /* polished floor (on the world's floor box) */B.box('floor',th.floor,x,y0+.001,zc,w-.42,.012,d-.42);
 /* back wall: solid, in the dark colour outside and the light one inside. V14.1: two halves back to back (the light layer lay 1 cm in front of the dark wall and flickered from far off) */B.box('matte',th.dark,x,y0,back-.1,w,h,.2);B.box('satin',th.wall,x,y0+.02,back+.1,w-.44,h-.06,.2);
 /* side walls: a solid plinth, glass above on a steel frame, the fascia band at the top */
 for(const side of[-1,1]){const sx=x+side*w/2;B.box('matte',th.dark,sx,y0,zc,.4,.9,d);B.box('glass','#cfe2ea',sx,y0+.9,zc,.06,h-.9-band,d-.5);B.box('matte',th.band,sx,top-band,zc,.42,band,d+.02);
  for(let k=0;k<=Math.round(d/4.4);k++){const zz=back+.25+(d-.5)*k/Math.round(d/4.4);B.box('metal',th.frame,sx,y0+.9,zz,.16,h-.9-band,.16);}}
 /* the front: glass both sides of the doorway on a steel grid, the band above, the entrance frame */
 const doorL=x-dw/2,doorR=x+dw/2,glassTop=top-band;
 for(const[a,b]of[[x0+.2,doorL-.35],[doorR+.35,x1-.2]]){B.box('glass','#cfe2ea',(a+b)/2,y0+.12,front,b-a,glassTop-y0-.12,.06);const n=Math.max(1,Math.round((b-a)/3.2));for(let k=0;k<=n;k++)B.box('metal',th.frame,a+(b-a)*k/n,y0,front,.14,glassTop-y0,.18);B.box('metal',th.frame,(a+b)/2,y0,front,b-a,.12,.2);B.box('metal',th.frame,(a+b)/2,y0+3.1,front,b-a,.09,.16);}
 B.box('glass','#cfe2ea',x,y0+2.9,front,dw+.7,glassTop-y0-2.9,.06);B.box('metal',th.frame,x,y0+2.8,front,dw+.7,.14,.2);
 B.box('matte',th.band,x,glassTop,front,w+.02,band,.42);/* V13.9: the base strip stands 3 cm higher than the glass's bottom rail, so their tops never lie in one plane (they flickered) */B.box('matte',th.dark,x,y0,front+.02,w+.02,.15,.44);
 /* the roof and what the world put on it (cap, parapet, canopy over the door, its two posts, a plant room), drawn as they stand */
 for(const c of world.colliders){const id=String(c.id);if(!id.startsWith(s.id+':architecture:'))continue;const key=id.slice(s.id.length+14),cx=(c.minX+c.maxX)/2,cz=(c.minZ+c.maxZ)/2,cw=c.maxX-c.minX,cd=c.maxZ-c.minZ,ch=c.maxY-c.minY;
  if(key==='roof-cap')B.box('matte','#7f8489',cx,c.minY+.004,cz,cw-.01,ch-.008,cd-.01);
  else if(key.includes('parapet'))B.box('matte',th.band,cx,c.minY,cz,cw,ch,cd);
  else if(key.includes('canopy')){B.box('satin',th.dark,cx,c.minY,cz,cw,ch,cd);B.box('glow','#ffffff',cx,c.minY-.012,cz,cw*.7,.01,cd*.5);}
  else if(key.includes('pier'))B.box('metal',th.frame,cx,c.minY,cz,cw,ch,cd);
  else B.box('matte','#9aa0a6',cx,c.minY,cz,cw,ch,cd);}
 /* the ceiling (light panels in rows) */B.box('matte','#f3f4f2',x,top-.06,zc,w-.42,.05,d-.42);
 for(let i=0;i<Math.floor((w-4)/4.6);i++)for(let j=0;j<Math.floor((d-4)/4.4);j++)B.box('glow','#ffffff',x0+2.6+i*4.6+((w-4)%4.6)/2,top-.08,back+2.6+j*4.4,2.2,.018,.9);
 /* the sales desk (on the world's desk box) and its two chairs */
 for(const f of s.furnishings||[]){const fx=f.x,fz=f.z;if(f.kind==='dealer-desk'){B.box('satin',th.dark,fx,y0,fz,f.w-.08,f.h-.06,f.d-.1);B.box('satin',th.accent,fx,y0+f.h-.06,fz,f.w,.06,f.d);B.box('matte',th.band,fx,y0+.12,fz+f.d/2-.02,f.w-.2,.7,.03);}
  else if(f.kind==='dealer-chair'){B.box('matte','#2b3036',fx,y0+.42,fz,.52,.08,.5);B.box('matte','#2b3036',fx,y0+.5,fz+.24,.5,.5,.06);B.box('metal','#9aa1a8',fx,y0,fz,.06,.42,.06);}
  else if(f.kind==='dealer-plant'){B.box('satin','#d6d9dc',fx,y0,fz,.5,.46,.5);B.box('matte','#3b2a1c',fx,y0+.46,fz,.42,.02,.42);B.box('matte','#3f7a3a',fx,y0+.5,fz,.66,.62,.66,.4);B.box('matte','#4f8f45',fx,y0+1.1,fz,.46,.4,.46,1.1);}
  else if(f.kind==='dealer-sofa'){B.box('matte',f.color,fx+.05,y0+.1,fz,f.w-.1,.34,f.d-.3);B.box('matte',f.color,fx-f.w/2+.12,y0+.1,fz,.24,f.h-.1,f.d);for(const s2 of[-1,1])B.box('matte',f.color,fx+.05,y0+.1,fz+s2*(f.d/2-.13),f.w-.1,.58,.26);B.box('metal','#9aa1a8',fx,y0,fz,f.w-.2,.1,f.d-.4);}
  else if(f.kind==='dealer-table'){B.box('satin',f.color,fx,y0+f.h-.05,fz,f.w,.05,f.d);for(const a of[-1,1])for(const c of[-1,1])B.box('metal','#7f868d',fx+a*(f.w/2-.08),y0,fz+c*(f.d/2-.08),.05,f.h-.05,.05);}}
 /* the logo: over the entrance on the band, and on the wall behind the desk */
 const lw=Math.min(w*.6,band*.82*ASPECT[shop.key]),lh=lw/ASPECT[shop.key];/* V14.1: the boards stand well proud of the wall behind them (they flickered against it from far off) */B.box('matte',LOGO_BG[shop.key],x,glassTop+(band-lh-.16)/2,front+.26,lw+.24,lh+.16,.1);picture(T,group,LOGO[shop.key],x,glassTop+band/2,front+.31,lw,lh,0);
 const iw=Math.min(w*.5,2.2*ASPECT[shop.key]),ih=iw/ASPECT[shop.key];B.box('matte',LOGO_BG[shop.key],x,y0+3.0-ih/2-.12+ih/2,back+.25,iw+.3,ih+.24,.08);picture(T,group,LOGO[shop.key],x,y0+3.0+.0,back+.29,iw,ih,0);
 /* the banner artwork on the side wall that faces the customer car park (2:1, like the artwork) */
 const bw=Math.min(d-4,9),bh=bw/2,bx=x0-.21;B.box('matte','#ffffff',bx-.02,y0+1.4,zc,.04,bh+.2,bw+.2);picture(T,group,banner(shop.key),bx-.045,y0+1.5+bh/2,zc,bw,bh,-Math.PI/2,{off:.03,po:false}/* V18.0: clear of its board and not pulled forward in depth (seen from inside through the glass at a slant, its back showed through the board) */);}
/* the podiums inside and the display lot's markings (the vehicles themselves are added later, see displays) */
function podiums(B,world,shop){const th=THEME[shop.key];for(const c of world.colliders){const id=String(c.id);if(!id.startsWith(shop.id+':podium-'))continue;B.box('satin',th.wall==='#2b2c30'?'#1d1e21':'#ffffff',(c.minX+c.maxX)/2,c.minY+.002,(c.minZ+c.maxZ)/2,c.maxX-c.minX-.004,c.maxY-c.minY-.004,c.maxZ-c.minZ-.004);B.box('matte',th.accent,(c.minX+c.maxX)/2,c.minY+.002,(c.minZ+c.maxZ)/2,c.maxX-c.minX+.06,.08,c.maxZ-c.minZ+.06);}}
/* asphalt and concrete on the ground, and the white lines on them (all a few millimetres apart in height) */
function ground(B,world,shop,L,part){/* V13.9: part 'site' draws the showroom's lot and car park, 'depot' the lane and the yard, nothing given both */const site=part!=='depot',depot=part!=='site';const g=(x,z)=>world.terrainHeight?world.terrainHeight(x,z):world.groundHeight(x,z,8),th=THEME[shop.key];
 const slab=(color,r,lift=.03)=>{const cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2;B.box('slab',color,cx,g(cx,cz)+.004,cz,r.x1-r.x0,lift,r.z1-r.z0);return g(cx,cz)+.004+lift;};
 if(shop.kind==='row'){if(site){const y=slab(th.lot,L.lot,.034);
  /* V13.2: Skyward's aircraft stand on a wide apron along Airfield Road, either side of the lane */if(shop.carrier==='plane'&&!L.site){slab('#b9bdc1',{x0:L.lot.x0-28,x1:L.lot.x0-.2,z0:L.lot.z0,z1:L.lot.z1},.032);slab('#b9bdc1',{x0:L.lane.x1+.2,x1:L.lane.x1+92,z0:L.lot.z0,z1:L.lot.z1},.032);}
  let yd=y;/* V13.9: by the airport the aircraft stand on a concrete display field across the road */if(shop.carrier==='plane'&&L.site){const ps=L.displays.filter(q=>!q.inside);if(ps.length){const xs=ps.map(q=>q.x),zs=ps.map(q=>q.z);yd=slab('#b9bdc1',{x0:Math.min(...xs)-13,x1:Math.max(...xs)+13,z0:Math.min(...zs)-11,z1:Math.max(...zs)+11},.032);}}
  /* the display lot: concrete with a darker band where the cars stand */for(const d of L.displays.filter(q=>!q.inside))B.box('matte','#a9adb1',d.x,yd+.001,d.z,d.width+1.2,.004,d.length+1.4,d.yaw);
  const yp=slab('#3b3e42',L.parking,.03);for(const b of L.bays){const sy=Math.sin(b.yaw),cy=Math.cos(b.yaw);for(const s of[-1,1])B.box('paint','#f2f2ee',b.x+cy*s*1.3,yp+.001,b.z-sy*s*1.3,.1,.005,4.8,b.yaw);}
  }if(depot){const lane={x0:L.lane.x0,x1:L.lane.x1,z0:L.lane.z0,z1:L.lane.z1-2.9};const yl=slab('#3b3e42',lane,.03);for(let z=lane.z0+3;z<lane.z1-2;z+=6)B.box('paint','#f2f2ee',L.laneX,yl+.001,z,.12,.005,3);
  const yard={x0:L.yard.x0,x1:L.lane.x0,z0:L.yard.z0,z1:L.yard.z1-.3};const yy=slab('#44474b',yard,.03);
  /* every team's space: a white outline round the rig, and the hut's apron */for(let i=0;i<Math.min(D().FLEET_MAX,L.perRow*L.rows);i++){const s=L.slot(i),len=L.rigLength+1.2,cz=s.nose-len/2+.6;for(const sx of[-1,1])B.box('paint','#f2f2ee',s.x+sx*1.95,yy+.001,cz,.1,.005,len);B.box('paint','#f2f2ee',s.x,yy+.001,s.nose+.55,3.9,.005,.1);}
}
 }else{/* the marina: concrete everywhere the trucks go, the bays beside Coast Boulevard */
  const yard={x0:L.cols[0]-3,x1:L.laneX+1.8,z0:L.nose(0)-15,z1:L.nose(Math.min(L.rows,4)-1)+L.rigLength+2};const yy=slab('#4a4d50',yard,.03);
  for(let i=0;i<Math.min(D().FLEET_MAX,L.perRow*L.rows);i++){const s=L.slot(i),len=L.rigLength+3.2,cz=s.nose+len/2-.6;for(const sx of[-1,1])B.box('paint','#f2f2ee',s.x+sx*1.95,yy+.001,cz,.1,.005,len);B.box('paint','#f2f2ee',s.x,yy+.001,s.nose-.55,3.9,.005,.1);}
  slab('#4a4d50',{x0:L.laneX-2.2,x1:L.laneX+2.2,z0:L.ramp.turn.z-20,z1:yard.z0},.03);slab('#4a4d50',{x0:-664,x1:L.laneX+2.2,z0:L.ramp.z-4,z1:L.ramp.z+4},.031);
  const yb=slab('#3b3e42',{x0:-633.4,x1:-627.6,z0:574,z1:620},.03);for(const b of L.bays)for(const s of[-1,1])B.box('paint','#f2f2ee',b.x,yb+.001,b.z+s*1.3,4.8,.005,.1);
  /* the boats on show stand on trailers on a gravel strip */
  slab('#b9b3a6',{x0:-656,x1:-642,z0:566,z1:571+(L.displays.length-1)*6.6+5},.026);
  for(const d of L.displays){const gy=g(d.x,d.z)+.03,len=d.length+.6,hw=Math.min(1.1,d.width/2);for(const s of[-1,1]){B.box('metal','#2c3034',d.x,gy+.28,d.z+s*.55,len,.16,.14);B.box('satin','#6b4b2b',d.x,gy+.6,d.z+s*.62,len*.78,.12,.16);B.box('rubber','#1c1d1f',d.x-len*.12,gy,d.z+s*(hw+.2),.64,.64,.24);}B.box('metal','#2c3034',d.x-len/2-.8,gy+.28,d.z,1.6,.14,.14);B.box('metal','#2c3034',d.x+len/2-.5,gy+.28,d.z,.14,.5,.14);}}
}
/* the launch ramp: grooved concrete laid on the bank as it slopes into the water */
function ramp(T,group,world,L){const R=L.ramp,pts=[],idx=[],n=40,hw=R.width/2;for(let i=0;i<=n;i++){const x=R.x0+(R.x1-R.x0)*i/n,y=world.groundHeight(x,R.z,8)+.035;pts.push(x,y,R.z-hw,x,y,R.z+hw);if(i<n){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));geo.setIndex(idx);geo.computeVertexNormals();
 const tex=canvasTex(T,64,256,(g,w,h)=>{g.fillStyle='#b8b4ab';g.fillRect(0,0,w,h);g.fillStyle='#8f8b83';for(let y=0;y<h;y+=16)g.fillRect(0,y,w,4);});tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(1,9);
 const uv=[];for(let i=0;i<=n;i++)uv.push(0,i/n,1,i/n);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));const m=new T.Mesh(geo,new T.MeshStandardMaterial({map:tex,roughness:.9,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));m.receiveShadow=true;m.name='harborline-ramp';group.add(m);}
/* the drivers' hut: walls, a door and window, a flat roof, and a bench along its front */
function hut(T,B,group,world,shop,L){const h=L.hut,th=THEME[shop.key],y=world.groundHeight(h.x,h.z,8);B.box('matte',th.wall,h.x,y,h.z,h.w-.01,h.h-.01,h.d-.01);B.box('matte',th.band,h.x,y+h.h-.01,h.z,h.w+.3,.25,h.d+.3);
 const fx=h.x+h.w/2;B.box('satin',th.dark,fx+.01,y,h.z+.6,.04,2.1,.95);B.box('glass','#9fc3d1',fx+.012,y+1.1,h.z-1.0,.03,.9,1.2);
 const lz=shop.kind==='row'?h.z+h.d/2:h.z+h.d/2;B.box('satin','#8a6a48',h.x,y+.42,lz+.55,h.w*.8,.06,.42);for(const s of[-1,1])B.box('metal','#6f7378',h.x+s*h.w*.35,y,lz+.55,.06,.42,.38);
 const t=canvasTex(T,512,96,(g,w,hh)=>{g.fillStyle=th.band;g.fillRect(0,0,w,hh);g.fillStyle='#ffffff';g.font='700 46px "Segoe UI",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('DELIVERY DRIVERS',w/2,hh/2,w*.92);});
 const m=new T.Mesh(new T.PlaneGeometry(2.6,.48),new T.MeshStandardMaterial({map:t,emissive:'#ffffff',emissiveMap:t,emissiveIntensity:.3,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-6}));m.position.set(fx+.02,y+2.45,h.z);m.rotation.y=Math.PI/2;group.add(m);}
/* the pylon by the road and the flags (the world holds a solid box for each pole) */
function signs(T,B,group,world,shop,L){const th=THEME[shop.key],sg=D().signsOf?.(shop)||[];
 for(const s of sg){const y=world.groundHeight(s.x,s.z,8);if(s.kind==='pylon'){B.box('metal',th.frame,s.x,y,s.z,.5,s.h-2.6,.5);const bw=s.w,bh=bw/ASPECT[shop.key];B.box('matte',th.band,s.x,y+s.h-bh-.6,s.z,bw+.5,bh+.6,.5,s.yaw);B.box('matte',LOGO_BG[shop.key],s.x,y+s.h-bh-.3,s.z,bw,bh,.58,s.yaw);
   /* V14.1: on the board's faces (it was drawn inside the board, so the pylons showed a blank board) */picture(T,group,LOGO[shop.key],s.x,y+s.h-bh/2-.3,s.z,bw,bh,s.yaw,{back:true,glow:.6,off:.3});const g2=new T.Group();void g2;
   /* the base the pole stands in */B.box('matte','#8d9196',s.x,y,s.z,1.2,.5,1.2);}
  else if(s.kind==='flag'){B.box('metal','#d9dde1',s.x,y,s.z,.12,s.h,.12);const fw=2.4,fh=1.2;picture(T,group,banner(shop.key),s.x+Math.sin(s.yaw+Math.PI/2)*(fw/2+.08),y+s.h-fh/2-.15,s.z+Math.cos(s.yaw+Math.PI/2)*(fw/2+.08),fw,fh,s.yaw,{back:true,glow:.15});}}}
// ---- the display vehicles -------------------------------------------------------------------------------------------------------
/* one model per vehicle on show (the game's own, with its own colour), merged with the rest of the shop's by material */
function mergeModels(T,items){const bins=new Map(),m=new T.Matrix4();
 const key=mat=>[mat.type,mat.color?.getHexString(),mat.roughness,mat.metalness,mat.transparent,mat.opacity,mat.map?.uuid||'',mat.emissive?.getHexString()||'',mat.emissiveIntensity||0,mat.side].join('|');
 for(const it of items){it.object.updateMatrixWorld(true);it.object.traverse(o=>{if(!o.isMesh||!o.geometry?.attributes?.position||!o.visible)return;const mat=Array.isArray(o.material)?o.material[0]:o.material;if(!mat)return;let geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(m.multiplyMatrices(it.matrix,o.matrixWorld));if(!geo.attributes.normal)geo.computeVertexNormals();const k=key(mat)+(geo.attributes.uv?'|uv':'');if(!bins.has(k))bins.set(k,{mat,list:[]});bins.get(k).list.push(geo);});}
 const group=new T.Group();for(const{mat,list}of bins.values()){let count=0;for(const g of list)count+=g.attributes.position.count;const pos=new Float32Array(count*3),nor=new Float32Array(count*3),hasUv=!!list[0].attributes.uv,uv=hasUv?new Float32Array(count*2):null;let at=0;
  for(const g of list){pos.set(g.attributes.position.array,at*3);nor.set(g.attributes.normal.array,at*3);if(uv&&g.attributes.uv)uv.set(g.attributes.uv.array,at*2);at+=g.attributes.position.count;g.dispose();}
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('normal',new T.BufferAttribute(nor,3));if(uv)geo.setAttribute('uv',new T.BufferAttribute(uv,2));geo.computeBoundingSphere();const mesh=new T.Mesh(geo,mat);mesh.castShadow=true;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;group.add(mesh);}
 return group;}
/* the shop's displays are built a few frames after the City loads (each model takes a moment), when you come near */
function displays(scene,shop,L,y0){const T=scene.T,VM=root.CityVehicleModels,items=[],world=scene.world;if(!VM)return null;
 for(const d of L.displays){const def=VH().byId[d.typeId];if(!def)continue;let model=null;try{model=VM.create(d.typeId,{paint:def.color},{modelDetail:3});}catch(e){model=null;}if(!model)continue;model.updateMatrixWorld(true);
  const lift=d.podium?.3:d.trailer?.75:0,gy=(d.inside?y0:world.groundHeight(d.x,d.z,8))+lift+(def.category==='boat'?(def.dimensions?.height||2)*.18:0),mat=new T.Matrix4().compose(new T.Vector3(d.x,gy,d.z),new T.Quaternion().setFromEuler(new T.Euler(0,d.yaw,0)),new T.Vector3(1,1,1));
  items.push({object:model,matrix:mat.multiply(new T.Matrix4().copy(model.matrixWorld).invert())});}
 const g=mergeModels(T,items);for(const it of items){try{VM.dispose?.(it.object);}catch(e){}}g.name='dealer-displays-'+shop.key;return g;}
// ---- trailers and straps ---------------------------------------------------------------------------------------------------------
/* the parts of each kind of trailer in its own coordinates (x across, z forward from its middle, y up from the ground) */
function trailerParts(kind){const t=D().TRAILERS[kind],L=t.length,W=t.width,deck=t.deck,P=[];const add=(k,c,x,y,z,w,h,d,tag)=>P.push({k,c,x,y,z,w,h,d,tag});
 if(kind==='car'){add('metal','#3b3f44',0,deck-.12,0,W,.12,L);for(const s of[-1,1])add('metal','#24272b',s*(W/2-.08),deck-.32,0,.16,.22,L);add('metal','#24272b',0,deck-.3,L/2+.55,.16,.16,1.3);add('metal','#24272b',0,deck-.3,L/2+1.05,.5,.1,.3,'hitch');
  for(const s of[-1,1])for(const z of[-1.05,-.2])add('rubber','#1c1d1f',s*(W/2-.32),0,z-.6,.26,.7,.7,'wheel');for(const s of[-1,1])add('metal','#5b6066',s*(W/2-.32),.66,-1.25,.34,.06,2.0);
  add('satin','#ffffff',0,deck,L/2-.06,W,1.15,.1,'head');for(const s of[-1,1])add('metal','#ffb000',s*(W/2-.05),deck-.26,-L/2+.03,.08,.08,.05,'lamp');}
 else if(kind==='plane'){/* V13.2: a long low trailer: deck, side rails, a raised front over the hitch, three axles, a headboard */add('metal','#3b3f44',0,deck-.12,-.4,W,.12,L-.8);for(const s of[-1,1])add('metal','#24272b',s*(W/2-.1),deck-.34,0,.2,.24,L);add('metal','#3b3f44',0,deck-.12,L/2-.4,W*.86,.5,.8);add('metal','#24272b',0,deck-.3,L/2+.55,.2,.18,1.3);add('metal','#24272b',0,deck-.3,L/2+1.05,.5,.1,.3,'hitch');
  for(const s of[-1,1])for(const z of[-4.6,-3.4,-2.2])add('rubber','#1c1d1f',s*(W/2-.36),0,z-.29,.3,.58,.58,'wheel');for(const s of[-1,1])add('metal','#5b6066',s*(W/2-.36),.62,-3.4,.38,.06,3.4);
  add('satin','#ffffff',0,deck+.38,L/2-.06,W,1.25,.1,'head');for(const s of[-1,1])add('metal','#ffb000',s*(W/2-.05),deck-.28,-L/2+.03,.08,.08,.05,'lamp');}
 else{for(const s of[-1,1])add('metal','#2c3034',s*.55,.42,0,.14,.18,L);add('metal','#2c3034',0,.42,L/2+.5,.16,.16,1.6);add('metal','#2c3034',0,.42,L/2+1.25,.45,.1,.3,'hitch');for(const s of[-1,1])add('satin','#6b4b2b',s*.62,deck-.12,-L*.05,.16,.12,L*.78);
  add('metal','#2c3034',0,.5,L/2-.2,.14,1.25,.14,'winch');for(const s of[-1,1])for(const z of[-.95,-.15])add('rubber','#1c1d1f',s*(W/2-.3),0,z-.4,.24,.64,.64,'wheel');for(const s of[-1,1])add('metal','#5b6066',s*(W/2-.3),.62,-.95,.32,.05,1.9);}
 return P;}
/* each part of each trailer of a shop is one instanced mesh; ramps and straps too */
function trailerMeshes(T,mats,count,kind){const parts=trailerParts(kind),geoBox=new T.BoxGeometry(1,1,1).translate(0,.5,0),geoWheel=new T.CylinderGeometry(.5,.5,1,14).rotateZ(Math.PI/2).translate(0,.5,0),out={kind,parts:[],count};
 for(const p of parts){const im=new T.InstancedMesh(p.tag==='wheel'?geoWheel:geoBox,mats[p.k],count);im.frustumCulled=false;im.castShadow=true;im.receiveShadow=true;const c=new T.Color(p.c);for(let i=0;i<count;i++)im.setColorAt(i,c);out.parts.push({p,im});}
 if(kind==='car'||kind==='plane'){out.ramps=new T.InstancedMesh(geoBox,mats.metal,count*2);out.ramps.frustumCulled=false;out.ramps.castShadow=true;const c=new T.Color('#5b6066');for(let i=0;i<count*2;i++)out.ramps.setColorAt(i,c);}
 out.straps=new T.InstancedMesh(geoBox,mats.matte,count*12);out.straps.frustumCulled=false;const sc=new T.Color('#ff8a1e');for(let i=0;i<count*12;i++)out.straps.setColorAt(i,sc);
 /* the shop's logo on both faces of a car trailer's headboard (one set per shop, each with its own artwork) */
 if(kind==='car'||kind==='plane'){out.logos={};const plane=new T.PlaneGeometry(1,1);for(const key of kind==='car'?['metro','apex']:['skyward']){const tex=texture(T,LOGO[key]),m=new T.InstancedMesh(plane,new T.MeshStandardMaterial({map:tex,roughness:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}),count*2);m.frustumCulled=false;out.logos[key]=m;}}
 return out;}
// ---- the scene hooks ---------------------------------------------------------------------------------------------------------------
function build(scene){const T=scene.T,world=scene.world,Dl=D();if(!T||!world||!Dl)return;dispose(scene);
 const mats=materials(T),root3=new T.Group();root3.name='dealerships';(scene.environment||scene.scene).add(root3);const st=scene.dealerLook={group:root3,mats,shops:[],trailers:{},time:0};
 for(const shop of Dl.SHOPS){const s=world.serviceById?.[shop.id];if(!s)continue;const L=Dl.layout(shop),split=shop.kind==='row'&&!!L.site,g=new T.Group();g.name='dealer-'+shop.key;const B=new Batch();
  try{building(T,B,g,world,s,shop);podiums(B,world,shop);ground(B,world,shop,L,split?'site':null);if(!split)hut(T,B,g,world,shop,L);signs(T,B,g,world,shop,L);if(shop.kind==='marina')ramp(T,g,world,L);}catch(e){st.error=String(e&&e.stack||e).slice(0,300);}
  B.build(T,g,mats);root3.add(g);st.shops.push({shop,L,group:g,center:split?{x:L.x,z:L.zc}:{x:shop.kind==='row'?L.x+12:L.x,z:shop.kind==='row'?L.back-30:L.zc+40},displays:null,s});
  /* V13.9: a delivery yard away from its showroom is a group of its own, shown by its own distance */if(split){const gy=new T.Group();gy.name='dealer-'+shop.key+'-yard';const By=new Batch();try{ground(By,world,shop,L,'depot');hut(T,By,gy,world,shop,L);}catch(e){st.error=String(e&&e.stack||e).slice(0,300);}By.build(T,gy,mats);root3.add(gy);st.shops.push({shop,L,group:gy,center:{x:L.depot.x+12,z:L.depot.back-30},displays:false,s,yard:true});}}
 /* trailers: car trailers for Metro and Apex together, boat trailers for the marina */const n=D().FLEET_MAX;
 st.trailers.car=trailerMeshes(T,mats,n*2,'car');st.trailers.boat=trailerMeshes(T,mats,n,'boat');st.trailers.plane=trailerMeshes(T,mats,n,'plane');for(const k of['car','boat','plane']){const t=st.trailers[k];for(const q of t.parts)root3.add(q.im);if(t.ramps)root3.add(t.ramps);root3.add(t.straps);for(const m of Object.values(t.logos||{}))root3.add(m);}
 st.logoMats={};}
function dispose(scene){const st=scene.dealerLook;if(!st)return;st.group.parent?.remove(st.group);st.group.traverse(o=>{if(o.geometry&&o.geometry!==unit)o.geometry.dispose?.();});scene.dealerLook=null;}
/* the teams as the game has them: in single player the simulation itself, online what the host sends */
function teams(sim){const Dl=D(),Fl=F();if(!Dl||!Fl)return[];const out=[];const local=sim?.fleet,online=sim?.onlineRoom||sim?.onlineFleet?sim.onlineFleet:null,n=local?.n||online?.n||Dl.FLEET_DEFAULT;
 const outById=new Map((online?.out||[]).map(o=>[o[0],o]));
 for(const shop of Dl.SHOPS){const L=Dl.layout(shop),R=Fl.rig(shop);for(let i=0;i<n;i++){const id='fleet-'+shop.key+'-'+i;let t=null;
   if(local){const team=local.teams.find(q=>q.id===id);if(!team)continue;const j=team.job;t={id,shop,R,trailer:team.trailer||Fl.parkedTrailer(team.slot,R,team.gap||0),straps:j?j.straps:0,ramp:j?j.ramp:0,cargo:j?.cargo||null,mode:j?(j.onTrailer?1:j.inBox?2:0):0};}
   else{const o=outById.get(id),slot=L.slot(i);if(o&&o[1]){const yaw=o[1][2],f={x:o[1][0]+Math.sin(yaw)*R.len/2,z:o[1][1]+Math.cos(yaw)*R.len/2},b={x:o[1][0]-Math.sin(yaw)*R.len/2,z:o[1][1]-Math.cos(yaw)*R.len/2};t={id,shop,R,trailer:{x:o[1][0],z:o[1][1],yaw,f,b},straps:o[2],ramp:o[3],cargo:o[4],mode:o[5]};}
    else t={id,shop,R,trailer:R.trailer?Fl.parkedTrailer(slot,R,shop.carrier==='boat'?(o?o[6]:2):0):null,straps:0,ramp:0,cargo:null,mode:0};}
   out.push(t);}}
 return out;}
function draw(scene,sim){const st=scene.dealerLook,T=scene.T;if(!st||!sim)return;const cam=scene.camera?.position;if(!cam)return;st.time+=1/60;
 /* far away nothing of the shops is drawn; near, the displays are built (one shop at a time) */
 let near=false;for(const sh of st.shops){const d=Math.hypot(cam.x-sh.center.x,cam.z-sh.center.z);sh.group.visible=d<900;if(d<420){near=true;if(sh.displays===null&&!st.building){st.building=true;try{const y0=sh.s.y+.001;sh.displays=displays(scene,sh.shop,sh.L,y0)||new T.Group();sh.group.add(sh.displays);}catch(e){sh.displays=new T.Group();st.error=String(e&&e.message||e);}st.building=false;}}if(sh.displays)sh.displays.visible=d<380;}
 /* the trailers, ramps and straps of every team */const list=teams(sim),world=scene.world,m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),pm=new T.Matrix4(),lm=new T.Matrix4();
 const idx={car:0,boat:0,plane:0},anyNear={car:false,boat:false,plane:false};
 for(const t of list){if(!t.trailer)continue;const kind=t.shop.carrier==='boat'?'boat':t.shop.carrier==='plane'?'plane':'car',M=st.trailers[kind];if(!M)continue;const i=idx[kind]++;if(i>=M.count)continue;const tr=t.trailer,R=t.R;
  const gf=world.groundHeight(tr.f.x,tr.f.z,8),gb=world.groundHeight(tr.b.x,tr.b.z,8),gy=(gf+gb)/2,pitch=Math.atan2(gf-gb,R.len);if(Math.hypot(cam.x-tr.x,cam.z-tr.z)<380)anyNear[kind]=true;
  e.set(-pitch,tr.yaw,0,'YXZ');q.setFromEuler(e);p.set(tr.x,gy,tr.z);s.set(1,1,1);pm.compose(p,q,s);
  for(const{p:part,im}of M.parts){lm.compose(new T.Vector3(part.x,part.y,part.z),new T.Quaternion(),new T.Vector3(part.w,part.h,part.d));m.multiplyMatrices(pm,lm);im.setMatrixAt(i,m);}
  if(M.ramps){/* the ramps: hinged at the back of the deck, standing up when stowed, down to the ground to load */const down=-Math.atan2(R.deck,R.ramp),th=1.35*(1-t.ramp)+down*t.ramp,Lr=Math.hypot(R.deck,R.ramp),rx=kind==='plane'?.95:.68;
   for(const side of[-1,1]){m.copy(pm).multiply(lm.makeTranslation(side*rx,R.deck,-R.len/2)).multiply(new T.Matrix4().makeRotationX(th)).multiply(new T.Matrix4().makeTranslation(0,-.05,-Lr/2)).multiply(new T.Matrix4().makeScale(.5,.05,Lr));M.ramps.setMatrixAt(i*2+(side>0?1:0),m);}}  if(M.logos){/* the logo on the headboard, both faces, the right way round on each */const lg=M.logos[t.shop.key],a=ASPECT[t.shop.key]||2.5,lw=Math.min(R.wid*.84,.95*a),lh=lw/a;for(const k2 in M.logos){const mesh=M.logos[k2];for(const f of[0,1]){if(mesh!==lg){m.makeScale(0,0,0);mesh.setMatrixAt(i*2+f,m);continue;}lm.compose(new T.Vector3(0,R.deck+.6,R.len/2-.06+(f?-.056:.056)),new T.Quaternion().setFromEuler(new T.Euler(0,f?Math.PI:0,0)),new T.Vector3(lw,lh,1));m.multiplyMatrices(pm,lm);mesh.setMatrixAt(i*2+f,m);}}}
  /* straps over the cargo's wheels (or over a boat's hull), as many as the driver has put on */const cargo=t.cargo&&t.mode===1?sim.vehicles.find(v=>v.id===t.cargo):null,dm=cargo?VH().byId[cargo.typeId]?.dimensions:null;
  for(let k=0;k<12;k++){let ok=false;if(dm&&k<t.straps*3){const w=Math.floor(k/3),part=k%3;
    if(kind==='car'||kind==='plane'){const def=VH().byId[cargo.typeId],lat=(w===0||w===1?1:-1)*(kind==='plane'?(def.track||1.6)/2:dm.width/2-.28),lon=kind==='plane'?(w===0||w===3?-1:1)*((def.wheelbase||4)*.5):(w===0||w===3?1:-1)*dm.length*.32,td=kind==='plane'?.5:.66,top=R.deck+td;
     if(part===0)lm.compose(new T.Vector3(lat,top,lon+.15),new T.Quaternion(),new T.Vector3(.34,.04,.07));else lm.compose(new T.Vector3(lat,R.deck,lon+(part===1?-.36:.36)+.15),new T.Quaternion().setFromEuler(new T.Euler(part===1?.55:-.55,0,0)),new T.Vector3(.3,td*1.05,.05));ok=true;}
    else{const lon=(w===0?.3:-.28)*dm.length,hh=dm.height*.5,top=R.deck+dm.height*.18+hh;if(part===0)lm.compose(new T.Vector3(0,top,lon),new T.Quaternion(),new T.Vector3(dm.width+.1,.04,.08));else lm.compose(new T.Vector3((part===1?-1:1)*(dm.width/2+.05),R.deck,lon),new T.Quaternion(),new T.Vector3(.04,hh+dm.height*.18,.08));ok=true;}}
   if(!ok)lm.makeScale(0,0,0);m.multiplyMatrices(pm,lm);M.straps.setMatrixAt(i*12+k,m);}}
 for(const kind of['car','boat','plane']){const M=st.trailers[kind];if(!M)continue;for(let i=idx[kind];i<M.count;i++){m.makeScale(0,0,0);for(const{im}of M.parts)im.setMatrixAt(i,m);if(M.ramps){M.ramps.setMatrixAt(i*2,m);M.ramps.setMatrixAt(i*2+1,m);}for(let k=0;k<12;k++)M.straps.setMatrixAt(i*12+k,m);}
  for(const mesh of Object.values(M.logos||{})){for(let i=idx[kind];i<M.count;i++){m.makeScale(0,0,0);mesh.setMatrixAt(i*2,m);mesh.setMatrixAt(i*2+1,m);}mesh.instanceMatrix.needsUpdate=true;mesh.visible=anyNear[kind];}
  for(const{im}of M.parts){im.instanceMatrix.needsUpdate=true;im.visible=anyNear[kind];}if(M.ramps){M.ramps.instanceMatrix.needsUpdate=true;M.ramps.visible=anyNear[kind];}M.straps.instanceMatrix.needsUpdate=true;M.straps.visible=anyNear[kind];}
 dress(scene,sim);}
/* the shop's logo on both sides of each delivery truck (the trucks are ordinary vehicles; the logo is added to their model) */
function dress(scene,sim){const st=scene.dealerLook,T=scene.T,map=scene.meshes?.vehicles;if(!st||!map)return;
 for(const v of sim.vehicles||[]){const key=v.customization?.livery;if(!key||!LOGO[key])continue;const r=map.get(v.id);if(!r||r.mesh.userData.dealerLivery===key)continue;const mesh=r.mesh,d=VH().byId[v.typeId]?.dimensions;if(!d)continue;
  const box=v.typeId==='haul',lh=box?1.0:.42,lw=lh*ASPECT[key],z=box?-d.length*.18:-.15,y=box?1.85:1.0,off=d.width/2+(box?.02:.035);
  const mat=st.logoMats[key]||(st.logoMats[key]=new T.MeshStandardMaterial({map:texture(T,LOGO[key]),roughness:.5,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  for(const side of[-1,1]){const m=new T.Mesh(new T.PlaneGeometry(Math.min(lw,box?d.length*.55:1.6),Math.min(lw,box?d.length*.55:1.6)/ASPECT[key]),mat);m.position.set(side*off,y,z);m.rotation.y=side*Math.PI/2;m.name='dealer-livery';mesh.add(m);}
  mesh.userData.dealerLivery=key;}}
root.CityDealersLook={build,draw,dispose,LOGO,ASPECT,LOGO_BG,THEME,banner,texture,Batch,materials,picture,canvasTex,mergeModels};
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLATDO City banks: the look (V17.5). Game only. Where everything stands and what is solid is banks.js (shared with the
 * host); this draws it: every solid part of a bank's plan exactly where its collision box is, plus what is only to look at
 * (trim, furniture details, lights, plants, cash in the vault), the owner's five logos on the signs, the opening-hours
 * board and the OPEN / CLOSED light by each door, sliding glass front doors, the vault doors, car parks and driveways.
 * Walls are drawn as two skins (outside colour and inside colour) inside the same box the collision uses.
 * No new light sources (the four-lamp rule): rooms and signs glow with emissive materials, brighter while a bank is open.
 * A bank's inside is only drawn when the camera is near it. */
(function(root){'use strict';
const B=()=>root.CityBanks,C=()=>root.CityBankConfig;
const LOGO={'first-national':'assets/images/8d4082270baf3d53fa7a.jpg','pacific-trust':'assets/images/5240fe4c07ba1ca97e56.jpg',ironwood:'assets/images/46188b777c236fb9c444.jpg','metro-federal':'assets/images/240f3ecebf6f8e2ad82d.jpg',rimberio:'assets/images/fc8ffe489199acd8de43.jpg'};
/* width / height of each cropped logo, and the colour round it (a sign board is that colour, so the logo sits on it) */
const ASPECT={'first-national':1024/798,'pacific-trust':996/1024,ironwood:1024/941,'metro-federal':1024/631,rimberio:1024/891};
const LOGO_BG={'first-national':'#122a4e','pacific-trust':'#ffffff',ironwood:'#fff5e7','metro-federal':'#000000',rimberio:'#661414'};
/* each bank's colours: role -> [colour, finish] */
const BASE={roof:['#3e3d3b','matte'],glass:['#9fc4cf','glass'],shelf:['#6f767b','metal'],planter:['#2d2a26','satin'],hedge:['#3f6b35','matte'],metal:['#a9adb3','metal'],silver:['#c9ccd1','metal'],gold:['#c9a04a','gold'],stoneDark:['#b4a48a','matte'],
 white:['#f6f7f7','satin'],black:['#151719','satin'],chair:['#2b2f33','satin'],int:['#efe8d8','matte'],vault:['#bdb8ae','matte'],vaultIn:['#9aa0a5','metal'],counterFace:['#5a3b25','satin'],floor:['#cfc6b4','floor'],ceiling:['#f3ede0','matte'],rug:['#2a3550','matte'],desk:['#5b3a24','satin']};
const PAL={
 'first-national':{ext:['#9b5642','matte'],int:['#efe6d2','matte'],roof:['#3a3836','matte'],stone:['#dcd1ba','matte'],stoneDark:['#bcae92','matte'],wood:['#5b3a24','satin'],woodFace:['#4a2f1d','satin'],counter:['#5b3a24','satin'],counterTop:['#33200f','floor'],desk:['#5b3a24','satin'],seat:['#1d3463','satin'],chair:['#1d3463','satin'],awning:['#16305c','matte'],floorWood:['#6a4429','satin'],ceilingWarm:['#f3ead6','matte'],rug:['#1d3463','matte'],vault:['#c9c3b8','matte']},
 'pacific-trust':{ext:['#f3f5f4','satin'],int:['#ffffff','matte'],roof:['#d4dad9','matte'],accent:['#1f9aa6','satin'],accentFace:['#26a6b1','satin'],counterTopWhite:['#eef1f1','floor'],seatWhite:['#e9eeec','satin'],chairAccent:['#1f8a96','satin'],planter:['#e7ebea','satin'],floorLight:['#dde3e1','floor'],ceilingWhite:['#fbfcfc','matte'],vault:['#cfd3d4','matte'],desk:['#f7f8f8','satin']},
 ironwood:{ext:['#cbb995','matte'],int:['#e8dec6','matte'],roof:['#4a4038','matte'],stone:['#d8c8a5','matte'],stoneDark:['#b3a17c','matte'],stoneFloor:['#c9bb98','floor'],column:['#dfd1b2','matte'],wood:['#4a2e1b','satin'],woodFace:['#3b2314','satin'],counterTopStone:['#2c2925','floor'],seatGreen:['#234b32','satin'],desk:['#4a2e1b','satin'],chair:['#2a4a33','satin'],floorDark:['#4f3826','satin'],ceilingWarm:['#efe3c9','matte'],rugGreen:['#1e4a2b','matte'],vault:['#bab4a7','matte'],gold:['#a8743b','gold']},
 'metro-federal':{ext:['#1a1c20','satin'],int:['#f1f2f3','matte'],roof:['#202226','matte'],black:['#131518','satin'],silver:['#c9ccd1','metal'],silverFace:['#b8bcc2','metal'],counterTopWhite:['#ebedee','floor'],white:['#f6f7f8','satin'],metal:['#a6aab0','metal'],chairBlack:['#23262a','satin'],floorPolish:['#d8dbde','floor'],ceilingWhite:['#f9f9fa','matte'],vault:['#a3a8ad','metal'],planter:['#2b2e32','metal'],desk:['#f6f7f8','satin'],glass:['#33434c','glassTint']},
 rimberio:{ext:['#eee2c8','matte'],int:['#f3eadb','matte'],roof:['#5c2b24','matte'],stone:['#e8dabe','matte'],stoneDark:['#cbbb99','matte'],marbleOut:['#f1ebdf','floor'],column:['#f0e5cd','matte'],woodDark:['#3a1f14','satin'],burgundyFace:['#661414','satin'],counterTopStone:['#f4efe7','floor'],seatBurgundy:['#6a1919','satin'],chairBurgundy:['#6a1919','satin'],gold:['#cf9c3e','gold'],floorMarble:['#eee8dd','floor'],ceilingCream:['#f6eedf','matte'],rugBurgundy:['#5d1414','matte'],vault:['#cbc1aa','matte'],desk:['#3a1f14','satin'],planter:['#3a1f14','satin']}};
const colour=(key,role)=>(PAL[key]&&PAL[key][role])||BASE[role]||['#c8c2b6','matte'];

/* ---- a batch of boxes, cylinders and balls drawn as one instanced mesh per finish ---- */
function Batch(){this.lists=new Map();}
Batch.prototype.add=function(shape,kind,c,x,y,z,w,h,d,ry=0){if(!(w>0&&h>0&&d>0))return;const k=shape+'|'+kind;if(!this.lists.has(k))this.lists.set(k,[]);this.lists.get(k).push([c,x,y,z,w,h,d,ry]);};
Batch.prototype.box=function(kind,c,x,y,z,w,h,d,ry){this.add('box',kind,c,x,y,z,w,h,d,ry);};
const GEO={};
function geo(T,shape){if(GEO[shape])return GEO[shape];GEO[shape]=shape==='box'?new T.BoxGeometry(1,1,1).translate(0,.5,0):shape==='cyl'?new T.CylinderGeometry(.5,.5,1,20,1).translate(0,.5,0):shape==='cyl8'?new T.CylinderGeometry(.5,.5,1,8,1).translate(0,.5,0):new T.IcosahedronGeometry(.5,1).translate(0,.5,0);return GEO[shape];}
let MATS=null;
function mats(T){if(MATS)return MATS;MATS={
 matte:new T.MeshStandardMaterial({color:'#ffffff',roughness:.88,metalness:0}),
 satin:new T.MeshStandardMaterial({color:'#ffffff',roughness:.5,metalness:.08}),
 metal:new T.MeshStandardMaterial({color:'#ffffff',roughness:.3,metalness:.8}),
 gold:new T.MeshStandardMaterial({color:'#ffffff',roughness:.28,metalness:.9}),
 floor:new T.MeshStandardMaterial({color:'#ffffff',roughness:.2,metalness:.05}),
 slab:new T.MeshStandardMaterial({color:'#ffffff',roughness:.88,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),
 paint:new T.MeshStandardMaterial({color:'#ffffff',roughness:.6,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),
 glass:new T.MeshPhysicalMaterial({color:'#ffffff',roughness:.05,metalness:.1,transparent:true,opacity:.28,depthWrite:false}),
 glassTint:new T.MeshPhysicalMaterial({color:'#ffffff',roughness:.04,metalness:.3,transparent:true,opacity:.62,depthWrite:false}),
 water:new T.MeshStandardMaterial({color:'#ffffff',roughness:.1,metalness:.2,transparent:true,opacity:.7,depthWrite:false}),
 leaf:new T.MeshStandardMaterial({color:'#ffffff',roughness:.8,metalness:0,flatShading:true}),
 screen:new T.MeshStandardMaterial({color:'#101418',roughness:.3,metalness:.2,emissive:'#3f86b8',emissiveIntensity:.35})};
 return MATS;}
/* the glowing parts of one bank (ceiling panels, lamps): their own materials, so a bank's lights follow its hours */
function glowMats(T){return{warm:new T.MeshStandardMaterial({color:'#fff6e0',emissive:'#ffe9bf',emissiveIntensity:1.1,roughness:.6}),cold:new T.MeshStandardMaterial({color:'#eef6ff',emissive:'#dceeff',emissiveIntensity:1,roughness:.6}),outside:new T.MeshStandardMaterial({color:'#fff1cf',emissive:'#ffd98a',emissiveIntensity:.2,roughness:.5})};}
Batch.prototype.build=function(T,group,M,opt={}){const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),c=new T.Color();
 for(const[k,list]of this.lists){const[shape,kind]=k.split('|'),mat=M[kind]||mats(T)[kind]||mats(T).matte,im=new T.InstancedMesh(geo(T,shape),mat,list.length);
  list.forEach((b,i)=>{e.set(0,b[7],0);q.setFromEuler(e);p.set(b[1],b[2],b[3]);s.set(b[4],b[5],b[6]);m.compose(p,q,s);im.setMatrixAt(i,m);c.set(b[0]);im.setColorAt(i,c);});
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.computeBoundingSphere?.();const see=kind==='glass'||kind==='glassTint'||kind==='water';im.castShadow=!!opt.shadow&&!see;im.receiveShadow=!see;if(see)im.renderOrder=2;group.add(im);}};

/* ---- textures ---- */
const TEX=new Map();
function picture(T,src,key){if(TEX.has(key))return TEX.get(key);const tex=new T.Texture();const img=new Image();img.onload=()=>{tex.image=img;tex.needsUpdate=true;};img.src=src;if(T.SRGBColorSpace)tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;TEX.set(key,tex);return tex;}
function canvasTex(T,key,w,h,draw){if(TEX.has(key))return TEX.get(key);const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');draw(g,w,h);const tex=new T.CanvasTexture(cv);if(T.SRGBColorSpace)tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;TEX.set(key,tex);return tex;}
const SERIF='Georgia, "Times New Roman", serif',SANS='"Segoe UI", Arial, sans-serif';
function hoursTex(T,key,cfg){const bg=LOGO_BG[key],light=['#ffffff','#fff5e7'].includes(bg),fg=light?'#1d2a33':'#ffffff',ac=cfg.colors.accent;return canvasTex(T,'hours:'+key,512,640,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.strokeStyle=ac;g.lineWidth=14;g.strokeRect(14,14,w-28,h-28);g.fillStyle=fg;g.textAlign='center';g.font='700 46px '+SANS;g.fillText('BANKING',w/2,120);g.fillText('HOURS',w/2,178);g.fillStyle=ac;g.fillRect(96,214,w-192,6);g.fillStyle=fg;g.font='500 40px '+SANS;g.fillText('Monday – Sunday',w/2,300);g.font='700 50px '+SANS;g.fillText('8:00 AM',w/2,400);g.font='500 34px '+SANS;g.fillText('to',w/2,452);g.font='700 50px '+SANS;g.fillText('9:00 PM',w/2,520);g.font='500 26px '+SANS;g.globalAlpha=.75;g.fillText(cfg.short.toUpperCase(),w/2,596);});}
function openTex(T,on){return canvasTex(T,on?'open':'closed',512,176,(g,w,h)=>{g.fillStyle='#0d0f10';g.fillRect(0,0,w,h);g.strokeStyle=on?'#36e07a':'#ff4a3d';g.lineWidth=10;g.strokeRect(12,12,w-24,h-24);g.fillStyle=on?'#5cff9a':'#ff5a4d';g.shadowColor=g.fillStyle;g.shadowBlur=26;g.textAlign='center';g.textBaseline='middle';g.font='800 '+(on?96:84)+'px '+SANS;g.fillText(on?'OPEN':'CLOSED',w/2,h/2+4);});}
function textTex(T,key,lines,o){const L=Array.isArray(lines)?lines:[lines];return canvasTex(T,'text:'+key+':'+L.join('|'),o.pw||1024,o.ph||Math.round((o.pw||1024)*o.h/o.w),(g,w,h)=>{if(o.bg){g.fillStyle=o.bg;g.fillRect(0,0,w,h);}g.fillStyle=o.fg||'#ffffff';g.textAlign='center';g.textBaseline='middle';
 if(L.length===1){let f=Math.round(h*.72);g.font=(o.weight||700)+' '+f+'px '+(o.font==='serif'?SERIF:SANS);while(g.measureText(L[0]).width>w*.94&&f>8){f-=2;g.font=(o.weight||700)+' '+f+'px '+(o.font==='serif'?SERIF:SANS);}if(o.spacing)g.letterSpacing=o.spacing;g.fillText(L[0],w/2,h/2);return;}
 const lh=h/(L.length+.6);L.forEach((s,i)=>{const f=Math.round(lh*(i===0?.62:.48));g.font=(i===0?800:500)+' '+f+'px '+SANS;g.globalAlpha=i===0?1:.88;g.fillText(s,w/2,lh*(i+.8));});});}

/* ---- drawing one bank ---- */
const FACE={'z+':0,'z-':Math.PI,'x+':Math.PI/2,'x-':-Math.PI/2};
const fwd=f=>({'z+':[0,1],'z-':[0,-1],'x+':[1,0],'x-':[-1,0]})[f];
function plane(T,mat,w,h){const m=new T.Mesh(new T.PlaneGeometry(w,h),mat);return m;}
function signMat(T,tex,o={}){return new T.MeshStandardMaterial({map:tex,roughness:.55,metalness:0,emissive:'#ffffff',emissiveMap:tex,emissiveIntensity:o.glow??.18,transparent:!!o.alpha,alphaTest:o.alpha?.4:0,side:o.double?T.DoubleSide:T.FrontSide});}
function buildBank(scene,bank){const T=scene.T,s=bank.service,pl=B().plan(bank.id),cfg=pl.cfg,key=cfg.key,P=pl.points,site=pl.site,H=site.H;
 const root=new T.Group();root.name='bank:'+bank.id;root.position.set(s.x,s.y,s.z);root.rotation.y=B().YAW[site.face];
 const outer=new T.Group(),inner=new T.Group();root.add(outer,inner);const GL=glowMats(T),M={...mats(T),warm:GL.warm,cold:GL.cold,outside:GL.outside};
 const xb=new Batch(),ib=new Batch(),inRoom=p=>p.x>P.inside.x0-.3&&p.x<P.inside.x1+.3&&p.z>P.inside.z0-.3&&p.z<P.inside.z1+.3&&p.y<H-.3&&p.m!=='glass';
 const col=r=>colour(key,r);
 /* the plan's parts: walls as two skins, columns as columns, the rest as boxes */
 for(let p of pl.parts){const [c,kind]=col(p.m);
  if(p.col){const r=p.r||.55,cb=xb;cb.box('matte',col(p.m)[0],p.x,p.y,p.z,r*2.5,.35,r*2.5);cb.add('cyl','matte',c,p.x,p.y+.35,p.z,r*2,p.h-.95,r*2);cb.box('matte',c,p.x,p.y+p.h-.6,p.z,r*2.1,.18,r*2.1);cb.box('matte',c,p.x,p.y+p.h-.42,p.z,r*2.6,.42,r*2.6);continue;}
  if(p.skin&&p.m!=='glass'){if(p.mi==='vaultIn')p={...p,mi:p.m};const [ci]=col(p.mi||'int'),out=p.out||0;const tgtO=out===0?ib:xb;
   if(p.skin==='z'){const hd=p.d/2;if(out===0){ib.box(col(p.mi||'int')[1],ci,p.x,p.y,p.z,p.w,p.h,p.d);continue;}xb.box(kind,c,p.x,p.y,p.z+out*hd/2,p.w,p.h,hd);xb.box(col(p.mi)[1],ci,p.x,p.y,p.z-out*hd/2,p.w,p.h,hd);}
   else{const hd=p.w/2;if(out===0){ib.box(col(p.mi||'int')[1],ci,p.x,p.y,p.z,p.w,p.h,p.d);continue;}xb.box(kind,c,p.x+out*hd/2,p.y,p.z,hd,p.h,p.d);const za=p.z-p.d/2,zb=p.z+p.d/2,c0=p.mi==='int'?Math.max(za,P.inside.z0):za,c1=p.mi==='int'?Math.min(zb,P.inside.z1):zb,ix=p.x-out*hd/2;if(c1>c0)xb.box(col(p.mi)[1],ci,ix,p.y,(c0+c1)/2,hd,p.h,c1-c0);if(c0>za)xb.box(kind,c,ix,p.y,(za+c0)/2,hd,p.h,c0-za);if(zb>c1)xb.box(kind,c,ix,p.y,(c1+zb)/2,hd,p.h,zb-c1);}
   continue;}
  if(/^vault-shelf-/.test(p.k||'')){/* V17.7: open steel shelving, so the cash on it shows */const R0=P.vault.room,ax=p.w>=p.d,len=ax?p.w:p.d,dep=ax?p.d:p.w,back=ax?(p.z<(R0.z0+R0.z1)/2?-1:1):(p.x<(R0.x0+R0.x1)/2?-1:1),put=(u,y,v,lu,h,lv)=>ib.box(kind,c,ax?p.x+u:p.x+v,p.y+y,ax?p.z+v:p.z+u,ax?lu:lv,h,ax?lv:lu);
    put(0,0,back*(dep/2-.015),len-.12,p.h-.04,.03);for(const e of[-1,1])put(e*(len/2-.03),0,0,.06,p.h,dep);for(const y of[.02,.38,.93,1.48,1.86])put(0,y,0,len-.14,.04,dep-.04);continue;}
(inRoom(p)?ib:xb).box(kind,c,p.x,p.y,p.z,p.w,p.h,p.d);}
 /* what is only to look at */
 const signs=[],opens=[];
 for(const d of pl.decor){const b=inRoom({x:d.x??((d.x0+d.x1)/2),z:d.z??((d.z0+d.z1)/2),y:0})?ib:xb,F=d.face?FACE[d.face]:0;
  switch(d.type){
   case'floor':{const[c,k]=col(d.m);xb.box(k,c,(d.x0+d.x1)/2,-.08,(d.z0+d.z1)/2,d.x1-d.x0,.1,d.z1-d.z0);break;}
   case'ceiling':{const[c,k]=col(d.m);xb.box(k,c,(d.x0+d.x1)/2,d.y,(d.z0+d.z1)/2,d.x1-d.x0,.1,d.z1-d.z0);break;}
   case'rug':{const[c]=col(d.m);ib.box('matte',c,(d.x0+d.x1)/2,.02,(d.z0+d.z1)/2,d.x1-d.x0,.012,d.z1-d.z0);ib.box('gold',col('gold')[0],(d.x0+d.x1)/2,.02,(d.z0+d.z1)/2,d.x1-d.x0+.08,.008,d.z1-d.z0+.08);break;}
   case'glowPanel':{b.box(d.cold?'cold':'warm','#ffffff',d.x,d.y-.04,d.z,d.w,.04,d.d);b.box('metal','#c9ccd0',d.x,d.y-.012,d.z,d.w+.08,.012,d.d+.08);break;}
   case'pendant':{ib.box('metal','#2a2c2e',d.x,d.y-d.drop,d.z,.02,d.drop-.25,.02);ib.add('cyl','satin',col('gold')[0],d.x,d.y-d.drop-.25,d.z,.44,.25,.44);ib.add('sph','warm','#ffffff',d.x,d.y-d.drop-.3,d.z,.2,.2,.2);break;}
   case'chandelier':{const y0=d.y-d.drop;ib.box('gold',col('gold')[0],d.x,y0+.6,d.z,.04,d.drop-.6,.04);for(let i=0;i<10;i++){const a=i/10*Math.PI*2,x=d.x+Math.cos(a)*d.r,z=d.z+Math.sin(a)*d.r;ib.box('gold',col('gold')[0],x,y0+.2,z,.05,.25,.05);ib.add('sph','warm','#ffffff',x,y0+.42,z,.16,.2,.16);const mx=d.x+Math.cos(a)*d.r/2,mz=d.z+Math.sin(a)*d.r/2;ib.box('gold',col('gold')[0],mx,y0+.18,mz,Math.abs(Math.cos(a))*d.r+.04,.04,Math.abs(Math.sin(a))*d.r+.04);}ib.add('cyl','gold',col('gold')[0],d.x,y0,d.z,.5,.3,.5);break;}
   case'sconce':case'lantern':{const[fx,fz]=fwd(d.face);const lantern=d.type==='lantern';xb.box('metal','#2a2b2c',d.x,d.y-.3,d.z-fz*.08,lantern?.34:.24,lantern?.06:.5,lantern?.34:.08);xb.box('outside','#ffffff',d.x+fx*.02,d.y-(lantern?.24:.18),d.z+fz*(lantern?.08:.06),lantern?.26:.16,lantern?.5:.3,lantern?.26:.1);xb.box('metal','#2a2b2c',d.x,d.y+(lantern?.26:.12),d.z+fz*(lantern?.08:.06),lantern?.36:.2,.06,lantern?.36:.14);break;}
   case'lamppost':{xb.add('cyl8','metal','#2b2d2f',d.x,0,d.z,.16,3.6,.16);xb.box('metal','#2b2d2f',d.x,3.6,d.z,.42,.08,.42);xb.box('outside','#ffffff',d.x,3.68,d.z,.32,.42,.32);xb.box('metal','#2b2d2f',d.x,4.1,d.z,.46,.08,.46);xb.add('cyl8','metal','#2b2d2f',d.x,0,d.z,.34,.3,.34);break;}
   case'plant':{const s=d.s||1;for(let i=0;i<7;i++){const a=i*2.39996,r=(i?.17:0)*s;b.add('sph','leaf',['#3f7a3a','#4d8a42','#356c33'][i%3],d.x+Math.cos(a)*r,d.y+(i?.08:.18)*s+Math.floor(i/3)*.12*s,d.z+Math.sin(a)*r,.44*s,.46*s,.44*s);}break;}
   case'chair':{const [c]=col(d.m||'chair'),ry=d.yaw||0,bx=-Math.sin(ry)*.22,bz=-Math.cos(ry)*.22;ib.box('satin',c,d.x,.42,d.z,.5,.1,.5,ry);ib.box('satin',c,d.x+bx,.5,d.z+bz,.5,.5,.08,ry);ib.box('metal','#3a3d40',d.x,0,d.z,.06,.42,.06);ib.box('metal','#3a3d40',d.x,.02,d.z,.48,.03,.06,ry);ib.box('metal','#3a3d40',d.x,.02,d.z,.06,.03,.48,ry);break;}
   case'stool':{ib.add('cyl8','metal','#3a3d40',d.x,0,d.z,.06,.62,.06);ib.add('cyl','satin',col('chair')[0],d.x,.62,d.z,.42,.08,.42);ib.add('cyl8','metal','#3a3d40',d.x,.02,d.z,.4,.03,.4);break;}
   case'sofaBack':{const[c,k]=col(d.m),ry=d.yaw||0,sw=Math.abs(Math.sin(ry))>.5,back=-.33;const bx=sw?Math.sign(Math.sin(ry))*back:0,bz=sw?0:Math.sign(Math.cos(ry)||1)*back;ib.box(k,c,d.x+bx,.44,d.z+bz,sw?.2:d.len,.46,sw?d.len:.2);for(const e of[-1,1])ib.box(k,c,d.x+(sw?0:e*(d.len/2-.09)),.44,d.z+(sw?e*(d.len/2-.09):0),sw?.85:.18,.22,sw?.18:.85);for(let i=0;i<Math.max(1,Math.round(d.len/.8));i++){const n=Math.max(1,Math.round(d.len/.8)),f=(i+.5)/n-.5;ib.box(k,c,d.x+(sw?.04*Math.sign(Math.sin(ry)):f*d.len*.92),.44,d.z+(sw?f*d.len*.92:.04*Math.sign(Math.cos(ry)||1)),sw?.6:d.len/n-.06,.1,sw?d.len/n-.06:.6);}break;}
   case'monitor':{const ry=d.yaw||0;ib.box('satin','#1d1f22',d.x,d.y,d.z,.22,.02,.16,ry);ib.box('satin','#1d1f22',d.x,d.y+.02,d.z,.04,.22,.04,ry);ib.box('screen','#ffffff',d.x,d.y+.2,d.z,.56,.34,.035,ry);ib.box('satin','#2a2c2f',d.x+Math.sin(ry)*.25,d.y,d.z+Math.cos(ry)*.25,.44,.02,.15,ry);break;}
   case'register':{const ry=d.yaw||0;ib.box('satin','#2b2d30',d.x,d.y,d.z,.42,.12,.36,ry);ib.box('screen','#ffffff',d.x,d.y+.12,d.z,.26,.18,.04,ry);ib.box('metal','#9aa0a5',d.x,d.y-.2,d.z-Math.cos(ry)*.12-.0,.46,.12,.4,ry);break;}
   case'goldEdge':{ib.box('gold',col('gold')[0],d.x,d.y,d.z,d.w,.025,d.d);break;}
   case'cashRow':break;/* V17.7: the vault cash is drawn by city-bank-rob-look.js, in sections taken one by one */
   case'cashPile':break;
   case'depositBoxes':{const[fx,fz]=fwd(d.face),cols=Math.max(2,Math.floor(d.w/.42)),rows=Math.max(2,Math.floor(d.h/.32));for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const f=(i+.5)/cols-.5,u=d.x+(d.face[0]==='z'?f*d.w:0)+fx*.02,v=d.z+(d.face[0]==='x'?f*d.w:0)+fz*.02;ib.box('metal',(i+j)%2?'#b9b4a6':'#c7c2b4',u,d.y+j*(d.h/rows)+.01,v,d.face[0]==='z'?d.w/cols-.03:.04,d.h/rows-.03,d.face[0]==='x'?d.w/cols-.03:.04);ib.box('gold',col('gold')[0],u+fx*.025,d.y+(j+.5)*(d.h/rows),v+fz*.025,d.face[0]==='z'?.05:.02,.05,d.face[0]==='x'?.05:.02);}break;}
   case'water':{xb.box('water','#4b9fb5',d.x,d.y,d.z,d.w,.02,d.d);break;}
   case'pediment':{const sh=new T.Shape();sh.moveTo(-d.w/2,0);sh.lineTo(d.w/2,0);sh.lineTo(0,d.h);sh.closePath();const g=new T.ExtrudeGeometry(sh,{depth:d.d,bevelEnabled:false});g.translate(0,0,-d.d);const m=new T.Mesh(g,new T.MeshStandardMaterial({color:col(d.m)[0],roughness:.88}));m.position.set(d.x,d.y,d.z);m.castShadow=true;m.receiveShadow=true;outer.add(m);
    const tr=new T.Shape();tr.moveTo(-d.w/2+1.4,.35);tr.lineTo(d.w/2-1.4,.35);tr.lineTo(0,d.h-.55);tr.closePath();const g2=new T.ExtrudeGeometry(tr,{depth:.05,bevelEnabled:false});const m2=new T.Mesh(g2,new T.MeshStandardMaterial({color:new T.Color(col(d.m)[0]).multiplyScalar(.88),roughness:.9}));m2.position.set(d.x,d.y,d.z);outer.add(m2);break;}
   case'logo':{const w=d.w,h=w/ASPECT[key],tex=picture(T,LOGO[key],'logo:'+key),grp=new T.Group();grp.position.set(d.x,d.y,d.z);grp.rotation.y=F;
    const panel=d.panel?.14:.04;const bm=new T.Mesh(new T.BoxGeometry(w+.16,h+.16,panel),new T.MeshStandardMaterial({color:LOGO_BG[key],roughness:.6}));bm.position.set(0,h/2,d.double?0:panel/2-.02);bm.castShadow=!!d.panel;grp.add(bm);
    const fr=new T.Mesh(new T.BoxGeometry(w+.26,h+.26,panel*.6),new T.MeshStandardMaterial({color:cfg.colors.accent,roughness:.35,metalness:.6}));fr.position.set(0,h/2,d.double?0:panel*.3-.03);grp.add(fr);
    const mat=signMat(T,tex);for(const side of d.double?[1,-1]:[1]){const pm=plane(T,mat,w,h);pm.position.set(0,h/2,d.double?side*(panel/2+.012):panel-.02+.012);if(side<0)pm.rotation.y=Math.PI;grp.add(pm);}
    if(d.stand)for(const sx of[-1,1]){const leg=new T.Mesh(new T.BoxGeometry(.12,.1,.12),new T.MeshStandardMaterial({color:cfg.colors.accent,metalness:.6,roughness:.35}));leg.position.set(sx*w*.35,-.05,0);grp.add(leg);}
    (b===ib?inner:outer).add(grp);signs.push(mat);break;}
   case'hours':{const tex=hoursTex(T,key,cfg),grp=new T.Group();grp.position.set(d.x,d.y,d.z);grp.rotation.y=F;const bm=new T.Mesh(new T.BoxGeometry(.98,1.22,.05),new T.MeshStandardMaterial({color:cfg.colors.accent,metalness:.5,roughness:.4}));bm.position.set(0,.61,.0);grp.add(bm);const mat=signMat(T,tex,{glow:.2});const pm=plane(T,mat,.9,1.12);pm.position.set(0,.61,.026+.006);grp.add(pm);outer.add(grp);signs.push(mat);break;}
   case'open':{const grp=new T.Group();grp.position.set(d.x,d.y,d.z);grp.rotation.y=F;const bm=new T.Mesh(new T.BoxGeometry(.98,.38,.06),new T.MeshStandardMaterial({color:'#111214',roughness:.4}));bm.position.set(0,.19,0);grp.add(bm);
    for(const on of[true,false]){const tex=openTex(T,on),mat=new T.MeshStandardMaterial({map:tex,emissive:'#ffffff',emissiveMap:tex,emissiveIntensity:1.2,roughness:.4});const pm=plane(T,mat,.9,.31);pm.position.set(0,.19,.036);pm.visible=on;grp.add(pm);opens.push({mesh:pm,on});}outer.add(grp);break;}
   case'text':{const tex=textTex(T,key+d.text,d.text,{w:d.w,h:d.h,fg:d.fg,bg:d.bg,font:d.font,pw:1536}),mat=signMat(T,tex,{alpha:!d.bg,glow:.08}),pm=plane(T,mat,d.w,d.h);pm.position.set(d.x,d.y+d.h/2,d.z);pm.rotation.y=F;outer.add(pm);break;}
   case'board':case'screen':{const lines=d.text,tex=textTex(T,key+'-'+d.type,lines,{w:d.w,h:d.h,bg:d.type==='screen'?'#0f1c26':LOGO_BG[key],fg:d.type==='screen'?'#d9f1ff':(['#ffffff','#fff5e7'].includes(LOGO_BG[key])?'#1d2a33':'#ffffff'),pw:768}),grp=new T.Group();grp.position.set(d.x,d.y,d.z);grp.rotation.y=F;
    const bm=new T.Mesh(new T.BoxGeometry(d.w+.1,d.h+.1,.06),new T.MeshStandardMaterial({color:d.type==='screen'?'#1a1c1f':cfg.colors.accent,roughness:.4,metalness:.4}));bm.position.set(0,d.h/2,0);grp.add(bm);const mat=new T.MeshStandardMaterial({map:tex,emissive:'#ffffff',emissiveMap:tex,emissiveIntensity:d.type==='screen'?.9:.15,roughness:.5});const pm=plane(T,mat,d.w,d.h);pm.position.set(0,d.h/2,.036);grp.add(pm);
    if(d.hang){for(const sx of[-1,1]){const rod=new T.Mesh(new T.BoxGeometry(.03,d.hang-(d.y+d.h),.03),new T.MeshStandardMaterial({color:'#2a2c2e'}));rod.position.set(sx*d.w*.35,d.h+(d.hang-(d.y+d.h))/2,0);grp.add(rod);}}inner.add(grp);if(d.type==='screen')signs.push(mat);break;}
  }}
 let vaultSwing=null;/* the vault door: a heavy steel door (round in the grand banks) in a frame, with a wheel and bolts */
 const vd=P.vault.door,vg=new T.Group(),steel=new T.MeshStandardMaterial({color:key==='rimberio'?'#c9a24e':'#9aa1a7',roughness:.32,metalness:.85}),dark=new T.MeshStandardMaterial({color:'#4b5156',roughness:.4,metalness:.7});
 {const along=vd.axis==='x',side=P.vault.side,out=side==='z+'?[0,1]:side==='x+'?[1,0]:[-1,0];vg.position.set(vd.x+out[0]*(vd.t/2+.02),0,vd.z+out[1]*(vd.t/2+.02));vg.rotation.y=along?0:(out[0]>0?Math.PI/2:-Math.PI/2);
  if(P.vault.round){const r=Math.max(vd.w,vd.h)/2+.25,cy=r+.02;const ring=new T.Mesh(new T.TorusGeometry(r+.08,.16,10,40),dark);ring.position.set(0,cy,.04);vg.add(ring);const disc=new T.Mesh(new T.CylinderGeometry(r,r,.32,40),steel);disc.rotation.x=Math.PI/2;disc.position.set(0,cy,.18);vg.add(disc);
   for(let i=0;i<12;i++){const a=i/12*Math.PI*2,bolt=new T.Mesh(new T.CylinderGeometry(.07,.07,.08,10),dark);bolt.rotation.x=Math.PI/2;bolt.position.set(Math.cos(a)*(r-.22),cy+Math.sin(a)*(r-.22),.37);vg.add(bolt);}vg.userData.cy=cy;}
  else{const fr=new T.Mesh(new T.BoxGeometry(vd.w+.5,vd.h+.3,.16),dark);fr.position.set(0,(vd.h+.3)/2,.06);vg.add(fr);const slab=new T.Mesh(new T.BoxGeometry(vd.w+.1,vd.h+.05,.34),steel);slab.position.set(0,(vd.h+.05)/2,.3);vg.add(slab);for(let i=0;i<4;i++){const bolt=new T.Mesh(new T.BoxGeometry(.12,.12,.06),dark);bolt.position.set((i%2?1:-1)*(vd.w/2-.15),(i<2?.4:vd.h-.35),.5);vg.add(bolt);}}
  const wy=vg.userData.cy||1.25;const hub=new T.Mesh(new T.CylinderGeometry(.16,.16,.16,16),dark);hub.rotation.x=Math.PI/2;hub.position.set(0,wy,P.vault.round?.42:.55);vg.add(hub);for(let i=0;i<3;i++){const sp=new T.Mesh(new T.BoxGeometry(.9,.05,.05),steel);sp.rotation.z=i*Math.PI/3;sp.position.set(0,wy,P.vault.round?.48:.61);vg.add(sp);}
  const wheel=new T.Mesh(new T.TorusGeometry(.45,.04,8,28),steel);wheel.position.set(0,wy,P.vault.round?.48:.61);vg.add(wheel);
  vg.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=true;}});/* V17.7: hung on its hinge (the back end, as banks.js swing()) so it can swing open */{const Lk=P.vault.look,hx=P.vault.side==='x+'?Lk.W/2:-Lk.W/2,pv=new T.Group();pv.position.copy(vg.position);pv.rotation.copy(vg.rotation);pv.translateX(hx);vg.position.set(-hx,0,0);vg.rotation.set(0,0,0);pv.add(vg);inner.add(pv);vaultSwing={pv,base:pv.rotation.y,sgn:hx<0?-1:1,k:0};}}
 /* the front doors: two sliding glass leaves on the inside face of the front wall */
 const dp=P.door,leaves=[],frameM=new T.MeshStandardMaterial({color:key==='rimberio'||key==='ironwood'?'#8a6a3a':'#9aa0a5',roughness:.35,metalness:.7});
 for(const s2 of[-1,1]){const lg=new T.Group(),lw=dp.w/2,lz=dp.z-.2-.06;const fr=new T.Mesh(new T.BoxGeometry(lw-.08,dp.h-.2,.03),new T.MeshPhysicalMaterial({color:'#bfd6dc',transparent:true,opacity:.3,roughness:.05,depthWrite:false}));fr.position.set(0,(dp.h-.04)/2,0);fr.renderOrder=2;lg.add(fr);
  for(const [w,h,x,y]of[[lw,.08,0,.04],[lw,.08,0,dp.h-.08],[.07,dp.h-.04,-lw/2+.035,(dp.h-.04)/2],[.07,dp.h-.04,lw/2-.035,(dp.h-.04)/2]]){const m=new T.Mesh(new T.BoxGeometry(w,h,.07),frameM);m.position.set(x,y,0);lg.add(m);}
  const bar=new T.Mesh(new T.BoxGeometry(.04,.7,.04),frameM);bar.position.set(-s2*(lw/2-.18),1.05,.06);lg.add(bar);lg.position.set(s2*lw/2,0,lz);lg.userData={home:s2*lw/2,side:s2};leaves.push(lg);inner.add(lg);}
 /* the car park and its driveway (world space) */
 const lotG=new T.Group(),L=site.lot,lb=new Batch();
 {const asph='#3c4044',paint='#e9e6dc',kerb='#b9b6ad',w=L.x1-L.x0,d=L.z1-L.z0,cx=(L.x0+L.x1)/2,cz=(L.z0+L.z1)/2,y0=bank.service.y-.1;
  /* the car park: one slab with its bay lines painted on (one surface, nothing stacked on it) */{const ppm=10,cw=Math.min(1024,Math.round(w*ppm)),ch=Math.min(1024,Math.round(d*ppm)),along0=L.bays==='x',run0=along0?w:d,deep0=along0?d:w,rows0=deep0>=16?2:1,n0=Math.floor((run0-1)/2.8);
   const tex=canvasTex(T,'lot:'+bank.id,cw,ch,(g,W2,H2)=>{g.fillStyle=asph;g.fillRect(0,0,W2,H2);g.fillStyle='rgba(255,255,255,.035)';for(let i=0;i<220;i++)g.fillRect(Math.random()*W2,Math.random()*H2,2,2);g.fillStyle=paint;const sx=W2/w,sz=H2/d;for(let r=0;r<rows0;r++){for(let i=0;i<=n0;i++){const u=.5+i*2.8;if(along0){const zz=r===0?0:d-5.2;g.fillRect(u*sx-.06*sx,zz*sz,.12*sx,5.2*sz);}else{const xx=r===0?0:w-5.2;g.fillRect(xx*sx,u*sz-.06*sz,5.2*sx,.12*sz);}}}});
   const sm=new T.Mesh(new T.BoxGeometry(w,.11,d),new T.MeshStandardMaterial({map:tex,roughness:.88,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));sm.position.set(cx,y0+.055,cz);sm.receiveShadow=true;lotG.add(sm);}
  if(L.drv)lb.box('slab',asph,(L.drv.x0+L.drv.x1)/2,y0-.004,(L.drv.z0+L.drv.z1)/2,L.drv.x1-L.drv.x0,.11,L.drv.z1-L.drv.z0);
  for(const [x,z,ww,dd]of[[cx,L.z0,w,.25],[cx,L.z1,w,.25],[L.x0,cz,.25,d],[L.x1,cz,.25,d]]){const dv=L.drv,cut=dv&&x>dv.x0-1&&x<dv.x1+1&&z>dv.z0-1&&z<dv.z1+1;if(!cut)lb.box('matte',kerb,x,y0,z,ww,.26,dd);}
  lb.build(T,lotG,M,{shadow:false});}
 for(const g of[outer])g.traverse(o=>{if(o.isMesh)o.castShadow=true;});
 xb.build(T,outer,M,{shadow:true});ib.build(T,inner,M,{shadow:false});
 scene.environment.add(root);scene.environment.add(lotG);
 return{id:bank.id,root,outer,inner,lotG,GL,signs,opens,leaves,open:0,state:null,key,vaultSwing};}

let built=null;
function build(scene){dispose(scene);const w=scene.world||scene.sim?.world;const banks=w?.banks;if(!banks||!B())return;built=banks.map(b=>{try{return buildBank(scene,b);}catch(e){console.warn('bank look',b.id,e);return null;}}).filter(Boolean);}
function dispose(scene){if(!built)return;for(const b of built){b.root.removeFromParent();b.lotG.removeFromParent();}built=null;}
/* every frame: the doors slide for anyone near them while a bank is open; the OPEN / CLOSED light and the rooms' lights
 * follow the hours; a bank's inside is only drawn when the camera is close */
function draw(scene,sim){if(!built||!sim?.world?.banks)return;const cam=scene.camera?.position,hour=((((sim.dayTime??sim.profile?.world?.time??.34)%1)+1)%1)*24,openHours=C().isOpenHour(hour),night=hour<6.5||hour>=19.2,dt=Math.min(.1,scene.frameDelta||1/60);
 const people=[sim.player,...(sim.sessionPeers||[])].filter(Boolean);
 for(const L of built){const bank=sim.world.banks.find(b=>b.id===L.id);if(!bank)continue;const s=bank.service,dx=(cam?.x??s.x)-s.x,dz=(cam?.z??s.z)-s.z,dist=Math.hypot(dx,dz);
  L.root.visible=dist<1300;L.lotG.visible=dist<700;L.inner.visible=dist<130;
  const near=bank.door.open&&people.some(p=>Math.hypot(p.x-bank.door.x,p.z-bank.door.z)<3.6&&Math.abs((p.y||0)-bank.door.y)<3);L.open+=((near?1:0)-L.open)*Math.min(1,dt*6);
  for(const g of L.leaves)g.position.x=g.userData.home+g.userData.side*L.open*(Math.abs(g.userData.home)*2-.12);
   /* V17.7: the vault door swings open (slow to start, heavy) when blown, and back shut when the bank has recovered */if(L.vaultSwing){const vs=L.vaultSwing,want=bank.vault?.open?1:0;vs.k=dist>140?want:vs.k+Math.sign(want-vs.k)*Math.min(Math.abs(want-vs.k),dt/(want?2.6:3.2));const e=vs.k*vs.k*(3-2*vs.k);vs.pv.rotation.y=vs.base+vs.sgn*1.6*e;}
  const state=openHours?'open':'closed';if(state!==L.state){L.state=state;for(const o of L.opens)o.mesh.visible=o.on===openHours;}
  const lit=hour>=7.5&&hour<21.35?1.15:.18;L.GL.warm.emissiveIntensity+=(lit-L.GL.warm.emissiveIntensity)*Math.min(1,dt*2);L.GL.cold.emissiveIntensity=Math.max(.5,L.GL.warm.emissiveIntensity);L.GL.outside.emissiveIntensity=night?1.3:.15;
  for(const m of L.signs)m.emissiveIntensity=night?.55:.18;}}
root.CityBanksLook={build,draw,dispose,LOGO,ASPECT,LOGO_BG};
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLATDO City police stations: the look (V17.8). Game only. Where everything stands and what is solid is
 * police-stations.js (shared with the host); this draws it: every solid part of a station's plan where its collision box
 * is, plus what is only to look at (furniture details, screens, signs, lights, plants, the car park's markings, the
 * garage, the fence, flags), the police emblem and every sign made here in the game (no pictures needed), sliding front
 * doors and the swinging inner doors. Walls are drawn as two skins (outside colour and inside colour) inside the same box
 * the collision uses. No new light sources (the four-lamp rule): rooms, signs and lamps glow with emissive materials;
 * stations are open day and night, so their rooms are always lit. A station's inside is only drawn when the camera is near. */
(function(root){'use strict';
const PS=()=>root.CityPoliceStations;
const NAVY='#1c2b4a',GOLD='#d4a537',BLUE='#2a56a8';
/* colours: role -> [colour, finish]; the base set, then each style's own */
const BASE={roof:['#46494c','matte'],glass:['#a9c8d2','glass'],winDark:['#26313d','winDark'],int:['#eceae4','matte'],pub:['#d6dde7','matte'],staff:['#e6e3dc','matte'],cellWall:['#c9c6bd','matte'],
 floorPub:['#cbbfa8','floor'],floorCarpet:['#34435c','matte'],floorBreak:['#cdc5b6','floor'],floorStaff:['#8e959c','satin'],floorDispatch:['#565c64','satin'],floorCell:['#a3a19b','matte'],ceiling:['#f2f1ec','matte'],
 counter:['#2b3a5a','satin'],counterTop:['#dcd8cf','floor'],counterFace:['#24324f','satin'],desk:['#b7a98f','satin'],wood:['#7a5a3c','satin'],chair:['#2b2f33','satin'],chairBlue:['#2c4a7a','satin'],chairMesh:['#1f2226','satin'],
 seatBreak:['#56697a','satin'],cabinet:['#8a9097','metal'],shelf:['#7d848b','metal'],locker:['#5f7488','metal'],steel:['#9aa1a7','metal'],console:['#353b43','satin'],kitchen:['#e8e4dc','satin'],fridge:['#dfe2e4','satin'],
 vending:['#24396a','satin'],planter:['#3a3632','satin'],planterOut:['#8d8a84','matte'],monumentBase:['#bdb6a8','matte'],panel:['#9aa3ab','satin'],frame:['#3c4248','metal'],bars:['#4a4f55','metal'],
 accent:[NAVY,'satin'],trim:['#e9e8e4','matte'],trimDark:['#3b3f44','matte'],stone:['#d8cfbd','matte'],white:['#f6f6f4','satin'],base:['#7f8183','matte'],ext:['#c9c7c1','matte'],paving:['#b9b4aa','slab'],walk:['#a9a49b','slab']};
const PAL={civic:{ext:['#cfccc5','matte'],trim:['#ecebe7','matte'],base:['#8d8f91','matte']},
 brick:{ext:['#8f4a36','matte'],trim:['#d8cfbd','matte'],roof:['#3d3a37','matte'],base:['#6d6a66','matte']},
 block:{ext:['#c4b08c','matte'],trim:['#e4dccb','matte']},
 coastal:{ext:['#f1f1ec','matte'],accent:['#1f3a63','satin'],trim:['#ffffff','matte'],base:['#9fa6ab','matte']},
 stone:{ext:['#9d9c95','matte'],trimDark:['#3b3f44','matte'],base:['#6a6b6c','matte']}};
const colourOf=(style,role)=>(PAL[style]&&PAL[style][role])||BASE[role]||['#c8c2b6','matte'];

/* ---- a batch of boxes, cylinders and balls drawn as one instanced mesh per finish ---- */
function Batch(){this.lists=new Map();}
Batch.prototype.add=function(shape,kind,c,x,y,z,w,h,d,ry=0){if(!(w>0&&h>0&&d>0))return;const k=shape+'|'+kind;if(!this.lists.has(k))this.lists.set(k,[]);this.lists.get(k).push([c,x,y,z,w,h,d,ry]);};
Batch.prototype.box=function(kind,c,x,y,z,w,h,d,ry){this.add('box',kind,c,x,y,z,w,h,d,ry);};
const GEO={};
function geo(T,shape){if(GEO[shape])return GEO[shape];GEO[shape]=shape==='box'?new T.BoxGeometry(1,1,1).translate(0,.5,0):shape==='cyl'?new T.CylinderGeometry(.5,.5,1,18,1).translate(0,.5,0):shape==='cyl8'?new T.CylinderGeometry(.5,.5,1,8,1).translate(0,.5,0):new T.IcosahedronGeometry(.5,1).translate(0,.5,0);return GEO[shape];}
let MATS=null;
function mats(T){if(MATS)return MATS;MATS={
 matte:new T.MeshStandardMaterial({color:'#ffffff',roughness:.88,metalness:0}),
 satin:new T.MeshStandardMaterial({color:'#ffffff',roughness:.5,metalness:.08}),
 metal:new T.MeshStandardMaterial({color:'#ffffff',roughness:.32,metalness:.78}),
 floor:new T.MeshStandardMaterial({color:'#ffffff',roughness:.24,metalness:.05}),
 gold:new T.MeshStandardMaterial({color:'#ffffff',roughness:.28,metalness:.9}),
 slab:new T.MeshStandardMaterial({color:'#ffffff',roughness:.9,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),
 winDark:new T.MeshStandardMaterial({color:'#ffffff',roughness:.12,metalness:.62}),
 glass:new T.MeshPhysicalMaterial({color:'#ffffff',roughness:.05,metalness:.1,transparent:true,opacity:.26,depthWrite:false}),
 leaf:new T.MeshStandardMaterial({color:'#ffffff',roughness:.8,metalness:0,flatShading:true}),
 screen:new T.MeshStandardMaterial({color:'#101418',roughness:.3,metalness:.2,emissive:'#4a8fc4',emissiveIntensity:.42})};
 return MATS;}
/* the glowing parts, shared by every station: the rooms (always lit), the lamps outside (by night), the blue lamps */
let GLOW=null;
function glow(T){if(GLOW)return GLOW;GLOW={warm:new T.MeshStandardMaterial({color:'#fff7e6',emissive:'#ffeccc',emissiveIntensity:1.1,roughness:.6}),cold:new T.MeshStandardMaterial({color:'#f1f7ff',emissive:'#e2f0ff',emissiveIntensity:1.05,roughness:.6}),
 outside:new T.MeshStandardMaterial({color:'#fff3d6',emissive:'#ffe2a6',emissiveIntensity:.15,roughness:.5}),blue:new T.MeshStandardMaterial({color:'#5d8fe6',emissive:'#3f7bff',emissiveIntensity:.7,roughness:.35}),
 red:new T.MeshStandardMaterial({color:'#ff6a5a',emissive:'#ff2a1a',emissiveIntensity:1.2,roughness:.4}),green:new T.MeshStandardMaterial({color:'#7dffa8',emissive:'#2cff7a',emissiveIntensity:1.0,roughness:.4})};return GLOW;}
Batch.prototype.build=function(T,group,M,opt={}){const m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(),p=new T.Vector3(),s=new T.Vector3(),c=new T.Color();
 for(const[k,list]of this.lists){const[shape,kind]=k.split('|'),mat=M[kind]||mats(T)[kind]||mats(T).matte,im=new T.InstancedMesh(geo(T,shape),mat,list.length);
  list.forEach((b,i)=>{e.set(0,b[7],0);q.setFromEuler(e);p.set(b[1],b[2],b[3]);s.set(b[4],b[5],b[6]);m.compose(p,q,s);im.setMatrixAt(i,m);c.set(b[0]);im.setColorAt(i,c);});
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.computeBoundingSphere?.();const see=kind==='glass';im.castShadow=!!opt.shadow&&!see;im.receiveShadow=!see;if(see)im.renderOrder=2;group.add(im);}};

/* ---- textures, all drawn here ---- */
const TEX=new Map(),SANS='"Segoe UI", Arial, sans-serif',SERIF='Georgia, "Times New Roman", serif';
function canvasTex(T,key,w,h,draw){if(TEX.has(key))return TEX.get(key);const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');draw(g,w,h);const tex=new T.CanvasTexture(cv);if(T.SRGBColorSpace)tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;tex.userData={canvas:cv,g};TEX.set(key,tex);return tex;}
function fit(g,text,maxW,size,weight,font){let f=size;g.font=weight+' '+f+'px '+font;while(g.measureText(text).width>maxW&&f>8){f-=2;g.font=weight+' '+f+'px '+font;}return f;}
function star(g,cx,cy,r1,r2,n){g.beginPath();for(let i=0;i<n*2;i++){const r=i%2?r2:r1,a=-Math.PI/2+i*Math.PI/n;g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);}g.closePath();}
function arcText(g,text,cx,cy,r,mid,inner){const chars=[...text];const step=(inner?-1:1)*Math.min(.16,2.6/chars.length);chars.forEach((ch,i)=>{const a=mid+(i-(chars.length-1)/2)*step;g.save();g.translate(cx+Math.cos(a)*r,cy+Math.sin(a)*r);g.rotate(a+(inner?-Math.PI/2:Math.PI/2));g.fillText(ch,0,0);g.restore();});}
/* the police emblem: a navy seal, a gold ring with the name, a seven-point gold star with a blue shield */
function emblemTex(T){return canvasTex(T,'emblem',512,512,(g,w,h)=>{const c=w/2;g.clearRect(0,0,w,h);g.fillStyle=GOLD;g.beginPath();g.arc(c,c,250,0,Math.PI*2);g.fill();g.fillStyle=NAVY;g.beginPath();g.arc(c,c,236,0,Math.PI*2);g.fill();
 g.strokeStyle=GOLD;g.lineWidth=5;g.beginPath();g.arc(c,c,168,0,Math.PI*2);g.stroke();g.fillStyle=GOLD;g.textAlign='center';g.textBaseline='middle';g.font='800 40px '+SANS;arcText(g,'PLATDO CITY',c,c,203,-Math.PI/2,false);g.font='800 34px '+SANS;arcText(g,'POLICE',c,c,203,Math.PI/2,true);
 for(const a of[Math.PI,0]){star(g,c+Math.cos(a)*203,c,12,5,5);g.fill();}
 star(g,c,c+6,150,74,7);g.fillStyle=GOLD;g.fill();g.strokeStyle='#8a6a1f';g.lineWidth=4;g.stroke();for(let i=0;i<7;i++){const a=-Math.PI/2+i*2*Math.PI/7;g.beginPath();g.arc(c+Math.cos(a)*150,c+6+Math.sin(a)*150,11,0,Math.PI*2);g.fill();}
 g.fillStyle=BLUE;g.beginPath();g.moveTo(c-46,c-38);g.lineTo(c+46,c-38);g.lineTo(c+46,c+10);g.quadraticCurveTo(c+44,c+52,c,c+70);g.quadraticCurveTo(c-44,c+52,c-46,c+10);g.closePath();g.fill();g.strokeStyle='#ffffff';g.lineWidth=5;g.stroke();
 g.fillStyle='#ffffff';g.font='800 34px '+SANS;g.fillText('PCP',c,c+6);});}
const BG={navy:NAVY,red:'#a8231c',green:'#1d7a3e',white:'#f4f4f2',blue:BLUE};
function plateTex(T,lines,bg,fg,w,h){const col=BG[bg]||bg||NAVY;/* V19.8: the plate is drawn at its panel's shape (a long low plate was stretched) */const PW=Math.max(512,Math.round(96*w/h)),PH=Math.max(96,Math.round(PW*h/w));return canvasTex(T,'plate:'+lines.join('|')+':'+col+':'+PW+'x'+PH,PW,PH,(g,W,H)=>{g.fillStyle=col;g.fillRect(0,0,W,H);g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=Math.max(3,H*.04);g.strokeRect(g.lineWidth,g.lineWidth,W-2*g.lineWidth,H-2*g.lineWidth);g.fillStyle=fg||'#ffffff';g.textAlign='center';g.textBaseline='middle';
 if(lines.length===1){fit(g,lines[0],W*.88,Math.round(H*.56),800,SANS);g.fillText(lines[0],W/2,H/2+2);}else{fit(g,lines[0],W*.88,Math.round(H*.4),800,SANS);g.fillText(lines[0],W/2,H*.36);g.globalAlpha=.9;fit(g,lines[1],W*.86,Math.round(H*.24),600,SANS);g.fillText(lines[1],W/2,H*.72);g.globalAlpha=1;}});}
function fasciaTex(T,top,sub,w,h){return canvasTex(T,'fascia:'+top+'|'+sub,1024,Math.round(1024*h/w),(g,W,H)=>{g.clearRect(0,0,W,H);g.textAlign='center';g.textBaseline='middle';g.fillStyle='#ffffff';fit(g,top,W*.9,Math.round(H*.6),900,SANS);g.letterSpacing='6px';g.fillText(top,W/2,H*.4);
 g.fillStyle=GOLD;fit(g,sub,W*.86,Math.round(H*.22),700,SANS);g.fillText(sub,W/2,H*.82);});}
function lettersTex(T,text,w,h,fg){return canvasTex(T,'letters:'+text,1024,Math.round(1024*h/w),(g,W,H)=>{g.clearRect(0,0,W,H);g.fillStyle=fg||'#ffffff';g.textAlign='center';g.textBaseline='middle';fit(g,text,W*.94,Math.round(H*.78),800,SANS);g.fillText(text,W/2,H/2);});}
function boardTex(T,lines,tone,w,h){return canvasTex(T,'board:'+tone+':'+lines.join('|'),768,Math.round(768*h/w),(g,W,H)=>{const cork=tone==='cork';g.fillStyle=cork?'#b98a57':'#f7f7f4';g.fillRect(0,0,W,H);if(cork){g.fillStyle='rgba(0,0,0,.06)';for(let i=0;i<500;i++)g.fillRect(Math.random()*W,Math.random()*H,3,3);}
 g.fillStyle=cork?'#ffffff':NAVY;g.textAlign='left';g.textBaseline='middle';const pad=W*.05;if(cork){g.fillStyle='#fdfcf6';g.fillRect(pad,H*.06,W-2*pad,H*.2);g.fillStyle=NAVY;}fit(g,lines[0],W*.8,Math.round(H*.13),800,SANS);g.fillText(lines[0],pad*1.6,H*.16);
 const n=lines.length-1;for(let i=0;i<n;i++){const y=H*.32+i*(H*.6/Math.max(1,n));if(cork){const cw=W*.27,cx=pad+(i%3)*(cw+pad*.6);g.fillStyle=['#fff6b8','#ffffff','#d9ecff'][i%3];g.fillRect(cx,y-H*.02,cw,H*.2);g.fillStyle='#c0392b';g.beginPath();g.arc(cx+cw/2,y,5,0,Math.PI*2);g.fill();g.fillStyle='#2a2f36';fit(g,lines[i+1],cw*.9,Math.round(H*.06),600,SANS);g.fillText(lines[i+1].slice(0,40),cx+6,y+H*.09);}
  else{g.fillStyle=['#2a56a8','#c0392b','#1d7a3e'][i%3];fit(g,lines[i+1],W*.85,Math.round(H*.1),600,SANS);g.fillText(lines[i+1],pad*1.6,y+H*.06);}}});}
function posterTex(T,lines){return canvasTex(T,'poster:'+lines.join('|'),384,512,(g,W,H)=>{g.fillStyle='#f4f1e8';g.fillRect(0,0,W,H);g.fillStyle=NAVY;g.fillRect(0,0,W,H*.28);g.fillStyle='#ffffff';g.textAlign='center';g.textBaseline='middle';fit(g,lines[0],W*.86,90,900,SANS);g.fillText(lines[0],W/2,H*.15);
 g.fillStyle='#2a2f36';for(let i=1;i<lines.length;i++){fit(g,lines[i],W*.86,34,600,SANS);g.fillText(lines[i],W/2,H*.42+i*52);}const em=emblemTex(T).userData.canvas;g.drawImage(em,W/2-60,H*.74,120,120);});}
function screenTex(T,lines){return canvasTex(T,'screen:'+lines.join('|'),1024,576,(g,W,H)=>{g.fillStyle='#0f1d2e';g.fillRect(0,0,W,H);g.fillStyle=NAVY;g.fillRect(0,0,W,96);g.fillStyle='#ffffff';g.textAlign='left';g.textBaseline='middle';g.font='800 54px '+SANS;g.fillText(lines[0],40,50);
 g.strokeStyle='rgba(120,170,220,.35)';g.lineWidth=3;for(let i=0;i<7;i++){g.beginPath();g.moveTo(520+i*70,140);g.lineTo(520+i*70,530);g.stroke();g.beginPath();g.moveTo(520,140+i*60);g.lineTo(960,140+i*60);g.stroke();}
 for(const[x,y,c]of[[600,220,'#ff5a4d'],[760,330,'#5cff9a'],[880,200,'#ffd24a'],[690,450,'#5cb6ff']]){g.fillStyle=c;g.beginPath();g.arc(x,y,14,0,Math.PI*2);g.fill();}
 g.fillStyle='#d9ecff';g.font='600 40px '+SANS;for(let i=1;i<lines.length;i++)g.fillText('• '+lines[i],40,170+i*80);const em=emblemTex(T).userData.canvas;g.drawImage(em,W-90,8,80,80);});}
function videoTex(T){return canvasTex(T,'videowall',1536,528,(g,W,H)=>{g.fillStyle='#08121f';g.fillRect(0,0,W,H);g.fillStyle=NAVY;g.fillRect(0,0,W,60);g.fillStyle='#ffffff';g.textBaseline='middle';g.font='800 34px '+SANS;g.fillText('PLATDO CITY POLICE  ·  DISPATCH',24,31);g.textAlign='right';g.fillText('ALL UNITS',W-24,31);g.textAlign='left';
 const mx=24,my=80,mw=1040,mh=430;g.fillStyle='#0d2033';g.fillRect(mx,my,mw,mh);g.fillStyle='#1d4a74';g.fillRect(mx+mw*.78,my,mw*.22,mh);g.strokeStyle='#3c6d99';g.lineWidth=7;for(let i=0;i<7;i++){const x=mx+40+i*120;g.beginPath();g.moveTo(x,my+20);g.lineTo(x,my+mh-20);g.stroke();}for(let j=0;j<5;j++){const y=my+40+j*90;g.beginPath();g.moveTo(mx+20,y);g.lineTo(mx+mw*.76,y);g.stroke();}
 g.strokeStyle='#4f88bd';g.lineWidth=10;g.beginPath();g.moveTo(mx+400,my+mh-20);g.lineTo(mx+400,my+20);g.stroke();
 const dots=[[180,150,'#5cff9a'],[520,240,'#5cff9a'],[760,170,'#ffd24a'],[300,360,'#5cff9a'],[640,390,'#ff5a4d'],[880,300,'#5cb6ff']];for(const[x,y,c]of dots){g.fillStyle=c;g.beginPath();g.arc(mx+x,my+y,12,0,Math.PI*2);g.fill();g.strokeStyle='#ffffff';g.lineWidth=3;g.stroke();}
 const em=emblemTex(T).userData.canvas;for(const[x,y]of[[400,120],[90,300],[700,80]])g.drawImage(em,mx+x-14,my+y-14,28,28);
 g.font='700 28px '+SANS;const units=[['UNIT 12','PATROL','#5cff9a'],['UNIT 07','PATROL','#5cff9a'],['UNIT 21','TRAFFIC STOP','#ffd24a'],['UNIT 03','AVAILABLE','#5cb6ff'],['UNIT 15','RESPONDING','#ff5a4d'],['UNIT 30','AT STATION','#9fb3c8']];
 units.forEach(([u,s,c],i)=>{const y=100+i*68;g.fillStyle='#12263b';g.fillRect(1090,y-26,420,56);g.fillStyle=c;g.fillRect(1090,y-26,10,56);g.fillStyle='#ffffff';g.fillText(u,1116,y);g.fillStyle=c;g.textAlign='right';g.fillText(s,1496,y);g.textAlign='left';});});}
function clockTex(T){return canvasTex(T,'clockface',256,256,(g,W,H)=>{const c=W/2;g.fillStyle='#ffffff';g.beginPath();g.arc(c,c,120,0,Math.PI*2);g.fill();g.strokeStyle='#22262b';g.lineWidth=10;g.stroke();g.fillStyle='#22262b';for(let i=0;i<12;i++){const a=i*Math.PI/6;g.fillRect(c+Math.cos(a)*92-4,c+Math.sin(a)*92-4,8,8);}
 g.lineCap='round';g.lineWidth=9;g.beginPath();g.moveTo(c,c);g.lineTo(c+Math.cos(-2.6)*54,c+Math.sin(-2.6)*54);g.stroke();g.lineWidth=6;g.beginPath();g.moveTo(c,c);g.lineTo(c+Math.cos(-.5)*82,c+Math.sin(-.5)*82);g.stroke();g.fillStyle='#c0392b';g.beginPath();g.arc(c,c,8,0,Math.PI*2);g.fill();});}
let digital=null;function digitalTex(T){if(digital)return digital;digital=canvasTex(T,'digital',256,96,(g,W,H)=>{g.fillStyle='#0a0b0c';g.fillRect(0,0,W,H);});digital.userData.last='';return digital;}
function drawDigital(text){if(!digital||digital.userData.last===text)return;const{g,canvas:cv}=digital.userData,W=cv.width,H=cv.height;g.fillStyle='#0a0b0c';g.fillRect(0,0,W,H);g.fillStyle='#ff3b2f';g.shadowColor='#ff3b2f';g.shadowBlur=14;g.textAlign='center';g.textBaseline='middle';g.font='700 66px Consolas, monospace';g.fillText(text,W/2,H/2+3);g.shadowBlur=0;digital.userData.last=text;digital.needsUpdate=true;}
function heightTex(T){return canvasTex(T,'height',256,568,(g,W,H)=>{g.fillStyle='#f2f2ee';g.fillRect(0,0,W,H);g.fillStyle='#22262b';g.textBaseline='middle';for(let cm=150;cm<=210;cm+=5){const y=H-(cm-140)*(H/75);g.fillRect(0,y-1,cm%10?70:140,cm%10?3:5);if(cm%10===0){g.font='700 34px '+SANS;g.fillText(String(cm),160,y);}}g.font='800 26px '+SANS;g.fillText('cm',190,H-20);});}
function tvTex(T){return canvasTex(T,'tv',512,288,(g,W,H)=>{const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#3a6ea8');gr.addColorStop(1,'#14263f');g.fillStyle=gr;g.fillRect(0,0,W,H);g.fillStyle='#ffffff';g.font='800 40px '+SANS;g.textBaseline='middle';g.fillText('PLATDO NEWS',24,46);g.fillStyle='#c0392b';g.fillRect(0,H-62,W,62);g.fillStyle='#ffffff';g.font='700 26px '+SANS;g.fillText('Sunny on the coast all week',20,H-31);});}
function vendTex(T){return canvasTex(T,'vend',256,512,(g,W,H)=>{g.fillStyle='#24396a';g.fillRect(0,0,W,H);g.fillStyle='#ffffff';g.font='800 30px '+SANS;g.textAlign='center';g.fillText('COLD DRINKS',W*.42,40);g.fillStyle='#0c1424';g.fillRect(14,60,W*.66,H*.7);const cols=['#e74c3c','#f1c40f','#2ecc71','#3498db','#ecf0f1','#e67e22'];for(let r=0;r<6;r++)for(let c=0;c<4;c++){g.fillStyle=cols[(r*2+c)%cols.length];g.fillRect(22+c*40,72+r*56,28,44);}g.fillStyle='#9aa1a7';g.fillRect(W*.76,90,40,140);g.fillStyle='#0c1424';g.fillRect(24,H-80,W*.62,50);});}
function helipadTex(T){return canvasTex(T,'helipad',512,512,(g,W,H)=>{g.fillStyle='#4a4e53';g.fillRect(0,0,W,H);g.strokeStyle='#f2c230';g.lineWidth=18;g.strokeRect(14,14,W-28,H-28);g.strokeStyle='#ffffff';g.lineWidth=14;g.beginPath();g.arc(W/2,H/2,190,0,Math.PI*2);g.stroke();g.fillStyle='#ffffff';g.font='900 260px '+SANS;g.textAlign='center';g.textBaseline='middle';g.fillText('H',W/2,H/2+10);});}
function slatTex(T){return canvasTex(T,'slats',256,256,(g,W,H)=>{g.fillStyle='#b9bec3';g.fillRect(0,0,W,H);for(let y=0;y<H;y+=16){g.fillStyle='#9ea4aa';g.fillRect(0,y,W,3);g.fillStyle='#d3d7da';g.fillRect(0,y+3,W,2);}});}
function flagTex(T,kind){return canvasTex(T,'flag:'+kind,384,256,(g,W,H)=>{if(kind==='police'){g.fillStyle=NAVY;g.fillRect(0,0,W,H);g.fillStyle=BLUE;g.fillRect(0,H*.44,W,H*.12);g.drawImage(emblemTex(T).userData.canvas,W/2-70,H/2-70,140,140);}else{g.fillStyle='#2b7bbd';g.fillRect(0,0,W,H);g.fillStyle='#ffffff';g.fillRect(0,H/3,W,H/3);g.fillStyle=GOLD;star(g,W*.2,H/2,40,17,5);g.fill();g.fillStyle='#1e5a8c';g.font='800 40px '+SANS;g.textAlign='center';g.textBaseline='middle';g.fillText('PLATDO',W*.62,H/2+2);}});}
function hangTex(T,items,w,h){return canvasTex(T,'hang:'+items.map(i=>i.join('/')).join('|'),768,Math.round(768*h/w),(g,W,H)=>{g.fillStyle=NAVY;g.fillRect(0,0,W,H);g.strokeStyle='rgba(255,255,255,.6)';g.lineWidth=6;g.strokeRect(8,8,W-16,H-16);const rh=(H-30)/items.length;g.textBaseline='middle';
 items.forEach(([s,dir],i)=>{const y=15+rh*(i+.5);if(i){g.fillStyle='rgba(255,255,255,.25)';g.fillRect(24,15+rh*i,W-48,2);}g.fillStyle='#ffffff';const ax=dir>0?W-60:60;g.beginPath();if(dir<0){g.moveTo(ax-26,y);g.lineTo(ax+10,y-20);g.lineTo(ax+10,y+20);}else if(dir>0){g.moveTo(ax+26,y);g.lineTo(ax-10,y-20);g.lineTo(ax-10,y+20);}else{g.moveTo(ax,y-24);g.lineTo(ax-20,y+12);g.lineTo(ax+20,y+12);}g.closePath();g.fill();
  g.textAlign=dir>0?'right':'left';fit(g,s,W-170,Math.round(rh*.56),800,SANS);g.fillText(s,dir>0?W-110:110,y+2);});});}
function lampTex(T){return canvasTex(T,'bluelamp',256,256,(g,W,H)=>{g.fillStyle='#2f6cff';g.fillRect(0,0,W,H);g.fillStyle='#ffffff';g.font='900 64px '+SANS;g.textAlign='center';g.textBaseline='middle';g.fillText('POLICE',W/2,H/2+4);});}
function monumentTex(T,name){return canvasTex(T,'monument:'+name,1024,300,(g,W,H)=>{g.fillStyle=NAVY;g.fillRect(0,0,W,H);g.strokeStyle=GOLD;g.lineWidth=8;g.strokeRect(10,10,W-20,H-20);g.drawImage(emblemTex(T).userData.canvas,26,26,H-52,H-52);g.fillStyle='#ffffff';g.textAlign='left';g.textBaseline='middle';fit(g,'PLATDO CITY POLICE',W-H-30,72,900,SANS);g.fillText('PLATDO CITY POLICE',H+6,H*.36);g.fillStyle=GOLD;fit(g,name.toUpperCase(),W-H-30,52,700,SANS);g.fillText(name.toUpperCase(),H+6,H*.7);});}
function signTex(T,lines){return canvasTex(T,'postsign:'+lines.join('|'),512,320,(g,W,H)=>{g.fillStyle='#ffffff';g.fillRect(0,0,W,H);g.strokeStyle=NAVY;g.lineWidth=14;g.strokeRect(7,7,W-14,H-14);g.fillStyle='#a8231c';g.fillRect(14,14,W-28,80);g.fillStyle='#ffffff';g.textAlign='center';g.textBaseline='middle';fit(g,'POLICE',W*.8,62,900,SANS);g.fillText('POLICE',W/2,56);g.fillStyle=NAVY;fit(g,lines[0],W*.88,46,800,SANS);g.fillText(lines[0],W/2,150);g.fillStyle='#3b4148';fit(g,lines[1]||'',W*.86,34,600,SANS);g.fillText(lines[1]||'',W/2,220);g.drawImage(emblemTex(T).userData.canvas,W/2-26,248,52,52);});}
function lotTex(T,key,w,d,o){const ppm=10,cw=Math.min(1024,Math.round(w*ppm)),ch=Math.min(1024,Math.round(d*ppm));return canvasTex(T,'lot:'+key,cw,ch,(g,W2,H2)=>{const sx=W2/w,sz=H2/d;g.fillStyle='#3a3e42';g.fillRect(0,0,W2,H2);g.fillStyle='rgba(255,255,255,.035)';for(let i=0;i<260;i++)g.fillRect(Math.random()*W2,Math.random()*H2,2,2);
 g.fillStyle='#ece9df';for(const rx of o.rows){const x0=(rx-2.7-o.x0)*sx,x1=(rx+2.7-o.x0)*sx;for(let i=0;i<=o.n;i++){const z=(o.z0b+i*2.8-o.z0)*sz;g.fillRect(Math.min(x0,x1),z-.06*sz,Math.abs(x1-x0),.12*sz);}
  g.save();g.fillStyle='rgba(236,233,223,.85)';g.textAlign='center';g.textBaseline='middle';g.font='800 '+Math.round(.62*sx)+'px '+SANS;for(let i=0;i<o.n;i++){const z=(o.z0b+(i+.5)*2.8-o.z0)*sz,xx=(rx+(rx>o.aisle?1.9:-1.9)-o.x0)*sx;g.save();g.translate(xx,z);g.rotate(rx>o.aisle?-Math.PI/2:Math.PI/2);g.fillText('POLICE',0,0);g.restore();}g.restore();}
 g.fillStyle='#f2c230';const ax=(o.aisle-o.x0)*sx;for(let z=1.5;z<d-1;z+=3)g.fillRect(ax-.06*sx,z*sz,.12*sx,1.5*sz);});}
/* ---- drawing one station ---- */
const FACE={'z+':0,'z-':Math.PI,'x+':Math.PI/2,'x-':-Math.PI/2};
const fwd=f=>({'z+':[0,1],'z-':[0,-1],'x+':[1,0],'x-':[-1,0]})[f];
function signMat(T,tex,o={}){const m=new T.MeshStandardMaterial({map:tex,roughness:.55,metalness:0,emissive:'#ffffff',emissiveMap:tex,emissiveIntensity:o.glow??.18,transparent:!!o.alpha,alphaTest:o.alpha?.35:0});m.userData.base=o.glow??.18;return m;}
function plane(T,mat,w,h){return new T.Mesh(new T.PlaneGeometry(w,h),mat);}
function buildStation(scene,st){const T=scene.T,s=st.service,pl=PS().plan(st.id),P=pl.points,site=pl.site,style=site.style,CEIL=PS().CEIL;
 const rootG=new T.Group();rootG.name='police:'+st.id;rootG.position.set(s.x,s.y,s.z);rootG.rotation.y=PS().YAW[site.face];
 const outer=new T.Group(),inner=new T.Group(),yard=new T.Group();rootG.add(outer,inner,yard);const GL=glow(T),M={...mats(T),...GL};
 const xb=new Batch(),ib=new Batch(),yb=new Batch(),Q=P.inside;const col=r=>colourOf(style,r);
 const inside=p=>p.x>Q.x0-.05&&p.x<Q.x1+.05&&p.z>Q.z0-.05&&p.z<Q.z1+.05&&(p.y??0)<CEIL+.2;
 const signs=[],leaves=[],slides=[];
 const add=(grp,obj,inn)=>{(inn?inner:outer).add(obj);return obj;};
 /* the plan's parts */
 for(let p of pl.parts){if(p.m==='none')continue;const[c,kind]=col(p.m),isIn=inside(p),B=isIn?ib:xb;
  if(p.bars){const ax=p.w>=p.d,len=ax?p.w:p.d,n=Math.max(2,Math.floor(len/.13));for(let i=0;i<=n;i++){const u=-len/2+.04+i*(len-.08)/n;ib.add('cyl8','metal',c,ax?p.x+u:p.x,0,ax?p.z:p.z+u,.035,p.h,.035);}
   for(const y of[.06,1.15,2.5])ib.box('metal',c,p.x,y,p.z,ax?len:.06,.07,ax?.06:len);if(p.door){ib.box('metal','#3a3f45',p.door.x-p.door.w/2,0,p.z,.08,p.h,.1);ib.box('metal','#3a3f45',p.door.x+p.door.w/2,0,p.z,.08,p.h,.1);ib.box('metal','#c9a24e',p.door.x-p.door.w/2+.16,1.05,p.z+.06,.12,.14,.04);}continue;}
  if(p.shelf){const ax=p.w>=p.d,len=ax?p.w:p.d,dep=ax?p.d:p.w,put=(u,y,v,lu,h,lv,cc=c,kk=kind)=>ib.box(kk,cc,ax?p.x+u:p.x+v,p.y+y,ax?p.z+v:p.z+u,ax?lu:lv,h,ax?lv:lu);for(const e of[-1,1])put(e*(len/2-.03),0,0,.05,p.h,dep);
   for(const y of[.05,.5,.95,1.4,1.85]){put(0,y,0,len-.1,.035,dep-.04);if(y<1.8)for(let u=-len/2+.35;u<len/2-.3;u+=.55)if(Math.abs(Math.sin(u*7.3+y*3.1))>.25)put(u,y+.035,0,.42,.26+.1*Math.abs(Math.sin(u*3+y)),dep*.7,['#b08a5a','#9c7a4e','#c49a66','#e2dccd'][Math.floor(Math.abs(Math.sin(u*11+y*5))*4)%4],'matte');}continue;}
  if(p.lockers){const ax=p.w>=p.d,len=ax?p.w:p.d,n=Math.max(1,Math.round(len/.45)),face=ax?(p.z>0?-1:1):(p.x>0?-1:1),dep=ax?p.d:p.w;ib.box(kind,c,p.x,0,p.z,p.w,p.h,p.d);for(let i=0;i<n;i++){const u=-len/2+(i+.5)*len/n;const fx=ax?p.x+u:p.x+face*(dep/2+.006),fz=ax?p.z+face*(dep/2+.006):p.z+u;
   ib.box('metal','#4e6276',fx,.06,fz,ax?len/n-.03:.012,p.h-.12,ax?.012:len/n-.03);for(const y of[1.55,1.62,1.69])ib.box('matte','#2f3a46',fx,y,fz,ax?.24:.016,.02,ax?.016:.24);ib.box('metal','#c9ccd1',ax?fx+(len/n)*.3:fx,1.0,ax?fz:fz+(len/n)*.3,ax?.03:.02,.12,ax?.02:.03);}continue;}
  if(p.skin&&p.m!=='glass'&&!/^glass/.test(p.m)){const[ci,ki]=col(p.mi||'int'),out=p.out||0,T2=isIn?ib:xb;
   if(out===0){T2.box(ki,ci,p.x,p.y,p.z,p.w,p.h,p.d);continue;}
   if(p.skin==='z'){const hd=p.d/2;T2.box(kind,c,p.x,p.y,p.z+out*hd/2,p.w,p.h,hd);T2.box(ki,ci,p.x,p.y,p.z-out*hd/2,p.w,p.h,hd);}
   else{const hd=p.w/2;T2.box(kind,c,p.x+out*hd/2,p.y,p.z,hd,p.h,p.d);const za=p.z-p.d/2,zb=p.z+p.d/2,c0=isIn?za:Math.max(za,Q.z0),c1=isIn?zb:Math.min(zb,Q.z1),ix=p.x-out*hd/2;if(c1>c0)T2.box(ki,ci,ix,p.y,(c0+c1)/2,hd,p.h,c1-c0);if(c0>za)T2.box(kind,c,ix,p.y,(za+c0)/2,hd,p.h,c0-za);if(zb>c1)T2.box(kind,c,ix,p.y,(c1+zb)/2,hd,p.h,zb-c1);}
   continue;}
  B.box(kind,c,p.x,p.y,p.z,p.w,p.h,p.d);}
 /* what is only to look at */
 for(const d of pl.decor){const cx=d.x??((d.x0+d.x1)/2),cz=d.z??((d.z0+d.z1)/2),isIn=inside({x:cx,z:cz,y:d.y??0}),b=isIn?ib:xb,F=d.face?FACE[d.face]:0;
  switch(d.type){
   case'floor':{const[c,k]=col(d.m);xb.box(k,c,cx,-.08,cz,d.x1-d.x0,.1,d.z1-d.z0);break;}
   case'ceiling':{const[c,k]=col(d.m);xb.box(k,c,cx,d.y,cz,d.x1-d.x0,.1,d.z1-d.z0);break;}
   case'glowPanel':{b.box(d.cold?'cold':'warm','#ffffff',d.x,d.y-.04,d.z,d.w,.04,d.d);b.box('metal','#c9ccd0',d.x,d.y-.012,d.z,d.w+.08,.012,d.d+.08);if(d.caged)for(const e of[-1,1])b.box('metal','#5a6067',d.x+e*d.w/2,d.y-.1,d.z,.02,.08,d.d+.06);break;}
   case'monitor':{const ry=d.yaw||0;ib.box('satin','#1d1f22',d.x,d.y,d.z,.22,.02,.16,ry);ib.box('satin','#1d1f22',d.x,d.y+.02,d.z,.04,.22,.04,ry);ib.box('screen','#ffffff',d.x,d.y+.2,d.z,.56,.34,.035,ry);ib.box('satin','#2a2c2f',d.x+Math.sin(ry)*.25,d.y,d.z+Math.cos(ry)*.25,.44,.02,.15,ry);break;}
   case'monitors3':{const ry=d.yaw||0;for(const k of[-1,0,1]){const a=ry-k*.32,x=d.x+Math.cos(ry)*k*.6+Math.sin(ry)*Math.abs(k)*.1,z=d.z-Math.sin(ry)*k*.6+Math.cos(ry)*Math.abs(k)*.1;ib.box('satin','#1d1f22',x,d.y+.02,z,.04,.26,.04,a);ib.box('screen','#ffffff',x,d.y+.24,z,.56,.34,.035,a);}ib.box('satin','#2a2c2f',d.x+Math.sin(ry)*.3,d.y,d.z+Math.cos(ry)*.3,.48,.02,.16,ry);ib.box('satin','#1a1c1f',d.x+Math.sin(ry)*.3+Math.cos(ry)*.45,d.y,d.z+Math.cos(ry)*.3-Math.sin(ry)*.45,.12,.18,.1,ry);break;}
   case'chair':{const[c]=col(d.m||'chair'),ry=d.yaw||0,bx=-Math.sin(ry)*.22,bz=-Math.cos(ry)*.22;ib.box('satin',c,d.x,.42,d.z,.5,.1,.5,ry);ib.box('satin',c,d.x+bx,.5,d.z+bz,.5,.5,.08,ry);ib.box('metal','#3a3d40',d.x,0,d.z,.06,.42,.06);ib.box('metal','#3a3d40',d.x,.02,d.z,.48,.03,.06,ry);ib.box('metal','#3a3d40',d.x,.02,d.z,.06,.03,.48,ry);break;}
   case'seatRow':{const ry=d.yaw||0,sw=Math.abs(Math.sin(ry))>.5,n=Math.max(1,Math.round(d.len/.62)),bx=-Math.sin(ry)*.24,bz=-Math.cos(ry)*.24;ib.box('metal','#3a3f45',d.x,.32,d.z,sw?.5:d.len,.05,sw?d.len:.5);
    for(let i=0;i<n;i++){const f=(i+.5)/n-.5,x=d.x+(sw?0:f*d.len),z=d.z+(sw?f*d.len:0);ib.box('satin','#2c4a7a',x,.37,z,sw?.48:d.len/n-.06,.08,sw?d.len/n-.06:.48);ib.box('satin','#2c4a7a',x+bx,.45,z+bz,sw?.07:d.len/n-.06,.45,sw?d.len/n-.06:.07);}
    for(const e of[-.5,.5])ib.box('metal','#3a3f45',d.x+(sw?0:e*d.len*.9),0,d.z+(sw?e*d.len*.9:0),.06,.32,.4);break;}
   case'sofaBack':{const[c,k]=col(d.m),ry=d.yaw||0,sw=Math.abs(Math.sin(ry))>.5,back=-.33;const bx=sw?Math.sign(Math.sin(ry))*back:0,bz=sw?0:Math.sign(Math.cos(ry)||1)*back;ib.box(k,c,d.x+bx,.44,d.z+bz,sw?.2:d.len,.46,sw?d.len:.2);for(const e of[-1,1])ib.box(k,c,d.x+(sw?0:e*(d.len/2-.09)),.44,d.z+(sw?e*(d.len/2-.09):0),sw?.85:.18,.22,sw?.18:.85);break;}
   case'bell':ib.add('sph','metal','#c9a24e',d.x,d.y,d.z,.13,.07,.13);break;
   case'deskStuff':{const ry=d.yaw||0;ib.box('matte','#f4f4ef',d.x,d.y,d.z,.24,.05,.32,ry+.2);ib.add('cyl','satin','#e8e6df',d.x+.18,d.y,d.z+.12,.08,.1,.08);ib.box('satin','#2a2c2f',d.x-.05,d.y,d.z-.25,.16,.05,.2,ry);break;}
   case'cabinet':{const[fx,fz]=fwd(d.face);for(let i=0;i<3;i++){const y=.12+i*.4;ib.box('metal','#7c838a',d.x+fx*.305,y,d.z+fz*.305,fz?.84:.012,.34,fz?.012:.84);ib.box('metal','#c9ccd1',d.x+fx*.32,y+.24,d.z+fz*.32,fz?.24:.02,.03,fz?.02:.24);}break;}
   case'printer':ib.box('satin','#d9dbdc',d.x,d.y,d.z,.5,.32,.42);ib.box('satin','#3a3d40',d.x,d.y+.32,d.z,.44,.04,.36);break;
   case'cooler':ib.box('satin','#f0f0f0',d.x,0,d.z,.38,1.0,.38);ib.add('cyl','glass','#6fb7e8',d.x,1.0,d.z,.3,.42,.3);ib.box('metal','#3a6fb0',d.x,.82,d.z+.2,.08,.06,.04);break;
   case'plant':{const sc=d.s||1;for(let i=0;i<7;i++){const a=i*2.39996,r=(i?.17:0)*sc;b.add('sph','leaf',['#3f7a3a','#4d8a42','#356c33'][i%3],d.x+Math.cos(a)*r,d.y+(i?.08:.18)*sc+Math.floor(i/3)*.12*sc,d.z+Math.sin(a)*r,.44*sc,.46*sc,.44*sc);}break;}
   case'mat':ib.box('matte','#2a2d31',cx,.02,cz,d.x1-d.x0,.012,d.z1-d.z0);break;
   case'toilet':{ib.box('metal','#b9bec3',d.x,0,d.z+.02,.42,.42,.5);ib.box('metal','#c9cdd1',d.x,.42,d.z+.05,.44,.04,.46);ib.box('metal','#a7adb2',d.x,.42,d.z-.2,.42,.5,.14);ib.box('metal','#b9bec3',d.x,.92,d.z-.18,.36,.1,.2);break;}
   case'camera':{const ry=d.yaw||0;for(let i=0;i<3;i++){const a=i*2.094;ib.box('metal','#2a2c2f',d.x+Math.sin(a)*.18,0,d.z+Math.cos(a)*.18,.03,1.3,.03,a);}ib.box('metal','#2a2c2f',d.x,1.25,d.z,.08,.12,.08);ib.box('satin','#1d1f22',d.x,1.37,d.z,.22,.16,.14,ry);ib.add('cyl8','satin','#111',d.x+Math.sin(ry)*.1,1.41,d.z+Math.cos(ry)*.1,.08,.06,.08);break;}
   case'kitchen':{const z=d.z+.32,w=d.x1-d.x0,mx=(d.x0+d.x1)/2;ib.box('floor','#3a3d40',mx,d.y,z,w+.04,.04,.66);ib.box('metal','#c9ccd1',d.x0+.7,d.y+.005,z,.6,.04,.42);ib.box('satin','#1d1f22',d.x1-.5,d.y+.04,z-.05,.5,.3,.36);ib.box('screen','#ffffff',d.x1-.56,d.y+.1,z+.135,.3,.18,.01);ib.box('satin','#2a2c2f',d.x0+1.7,d.y+.04,z-.05,.26,.36,.3);
    ib.box('satin','#e8e4dc',mx,1.55,d.z+.18,w,.7,.36);for(let x=d.x0+.45;x<d.x1;x+=.6)ib.box('metal','#9aa1a7',x,1.6,d.z+.365,.12,.02,.02);for(let x=d.x0+.4;x<d.x1;x+=.6)ib.box('metal','#9aa1a7',x,.7,z+.33,.12,.02,.02);break;}
   case'vending':{const[fx,fz]=fwd(d.face),tex=vendTex(T),grp=new T.Group();grp.position.set(d.x+fx*.4+fx*.006,0,d.z+fz*.4+fz*.006);grp.rotation.y=F;const m=signMat(T,tex,{glow:.5});const pm=plane(T,m,.84,1.7);pm.position.set(0,.95,0);grp.add(pm);signs.push(m);inner.add(grp);break;}
   case'tv':case'screen':case'videowall':case'board':case'poster':case'heightChart':case'clockDigital':{const grp=new T.Group();grp.position.set(d.x,d.y??0,d.z);grp.rotation.y=F;
    let tex,w=d.w||1,h=d.h||1,glowI=.15,frame='#2a2c2f',depth=.05;
    if(d.type==='tv'){tex=tvTex(T);glowI=.8;}else if(d.type==='screen'){tex=screenTex(T,d.lines);glowI=.85;}else if(d.type==='videowall'){tex=videoTex(T);glowI=.9;frame='#111317';depth=.12;}
    else if(d.type==='board'){tex=boardTex(T,d.lines,d.tone,w,h);frame=d.tone==='cork'?'#6d4a2c':'#9aa0a5';}else if(d.type==='poster'){tex=posterTex(T,d.lines);frame='#c9ccd1';depth=.02;}else if(d.type==='heightChart'){tex=heightTex(T);frame='#d9dbdc';depth=.02;}else{tex=digitalTex(T);w=.62;h=.24;glowI=1.1;frame='#111';}
    const bm=new T.Mesh(new T.BoxGeometry(w+.08,h+.08,depth),new T.MeshStandardMaterial({color:frame,roughness:.45,metalness:.3}));bm.position.set(0,h/2,depth/2);grp.add(bm);const m=new T.MeshStandardMaterial({map:tex,emissive:'#ffffff',emissiveMap:tex,emissiveIntensity:glowI,roughness:.5});m.userData.base=glowI;const pm=plane(T,m,w,h);pm.position.set(0,h/2,depth+.004);grp.add(pm);if(glowI>.3)signs.push(m);add(0,grp,isIn);break;}
   case'clock':{const grp=new T.Group();grp.position.set(d.x,d.y,d.z);grp.rotation.y=F;const disc=new T.Mesh(new T.CylinderGeometry(.27,.27,.05,28),new T.MeshStandardMaterial({color:'#22262b',roughness:.4}));disc.rotation.x=Math.PI/2;disc.position.z=.025;grp.add(disc);const pm=plane(T,new T.MeshStandardMaterial({map:clockTex(T),roughness:.6,transparent:true,alphaTest:.3}),.5,.5);pm.position.z=.054;grp.add(pm);add(0,grp,isIn);break;}
   case'emblem':{const r=d.w/2,grp=new T.Group();grp.position.set(d.x,d.y+r,d.z);grp.rotation.y=F;const disc=new T.Mesh(new T.CylinderGeometry(r+.04,r+.04,.06,48),new T.MeshStandardMaterial({color:GOLD,roughness:.35,metalness:.7}));disc.rotation.x=Math.PI/2;disc.position.z=.03;grp.add(disc);
    const m=signMat(T,emblemTex(T),{alpha:true,glow:.2});const pm=plane(T,m,d.w,d.w);pm.position.z=.064;grp.add(pm);signs.push(m);add(0,grp,isIn);break;}
   case'plate':{const grp=new T.Group();grp.position.set(d.x,d.y,d.z);grp.rotation.y=F;const bm=new T.Mesh(new T.BoxGeometry(d.w+.04,d.h+.04,.025),new T.MeshStandardMaterial({color:'#2a2c2f',roughness:.5}));bm.position.set(0,d.h/2,.0125);grp.add(bm);const m=signMat(T,plateTex(T,d.lines,d.bg,d.fg,d.w,d.h),{glow:.35});const pm=plane(T,m,d.w,d.h);pm.position.set(0,d.h/2,.029);grp.add(pm);signs.push(m);add(0,grp,isIn);break;}
   case'fasciaSign':{const m=signMat(T,fasciaTex(T,d.top,d.sub,d.w,d.h),{alpha:true,glow:.25}),pm=plane(T,m,d.w,d.h);pm.position.set(d.x,d.y+d.h/2,d.z);outer.add(pm);signs.push(m);break;}
   case'letters':{const m=signMat(T,lettersTex(T,d.text,d.w,d.h),{alpha:true,glow:.25}),pm=plane(T,m,d.w,d.h);pm.position.set(d.x,d.y+d.h/2,d.z);pm.rotation.y=F;outer.add(pm);signs.push(m);break;}
   case'leaf':{const grp=new T.Group(),along=d.axis==='x',w=d.w-.04,h=d.h-.02,mat=new T.MeshStandardMaterial({color:col(d.m)[0]||'#8a6e4e',roughness:.55,metalness:d.m==='doorSteel'?.5:.05});const slab=new T.Mesh(new T.BoxGeometry(along?w:.045,h,along?.045:w),mat);
    const hz=d.hinge||-1;slab.position.set(along?-hz*w/2:0,h/2,along?0:-hz*w/2);grp.add(slab);const hm=new T.Mesh(new T.BoxGeometry(along?.12:.06,.04,along?.06:.12),new T.MeshStandardMaterial({color:'#c9ccd1',metalness:.8,roughness:.3}));hm.position.set(along?-hz*(w-.12):0,1.02,along?0:-hz*(w-.12));grp.add(hm);
    if(d.m==='doorStaff'){const win=new T.Mesh(new T.BoxGeometry(along?.3:.05,.5,along?.05:.3),mats(T).glass);win.position.set(along?-hz*w/2:0,1.5,along?0:-hz*w/2);grp.add(win);}
    grp.position.set(along?d.x+hz*d.w/2:d.x,0,along?d.z:d.z+hz*d.w/2);inner.add(grp);
    const tgt=along?'-z':(d.x>0?'+x':'-x'),sgn=tgt==='-x'?(hz<0?-1:1):(hz<0?1:-1);const wpt=PS().toWorld(site,d.x,d.z);leaves.push({grp,sgn,k:0,wx:wpt.x,wz:wpt.z});break;}
   case'leafGlass':{if(d.swing){const grp=new T.Group(),w=d.w-.04,slab=new T.Mesh(new T.BoxGeometry(w,d.h,.03),mats(T).glass);slab.renderOrder=2;slab.position.set(w/2,d.h/2,0);grp.add(slab);const fr=new T.MeshStandardMaterial({color:'#3c4248',metalness:.7,roughness:.35});for(const[ww,hh,x,y]of[[w,.06,w/2,.03],[w,.06,w/2,d.h-.03],[.05,d.h,.025,d.h/2],[.05,d.h,w-.025,d.h/2]]){const m=new T.Mesh(new T.BoxGeometry(ww,hh,.05),fr);m.position.set(x,y,0);grp.add(m);}
     grp.position.set(d.x-d.w/2,0,d.z);inner.add(grp);const wpt=PS().toWorld(site,d.x,d.z);leaves.push({grp,sgn:1,k:0,wx:wpt.x,wz:wpt.z});break;}
    const frameM=new T.MeshStandardMaterial({color:'#9aa0a5',roughness:.35,metalness:.7}),lw=d.w/2;for(const s2 of[-1,1]){const lg=new T.Group();const gl=new T.Mesh(new T.BoxGeometry(lw-.08,d.h-.2,.03),new T.MeshPhysicalMaterial({color:'#bfd6dc',transparent:true,opacity:.3,roughness:.05,depthWrite:false}));gl.position.set(0,(d.h-.04)/2,0);gl.renderOrder=2;lg.add(gl);
     for(const[w,h,x,y]of[[lw,.08,0,.04],[lw,.08,0,d.h-.08],[.07,d.h-.04,-lw/2+.035,(d.h-.04)/2],[.07,d.h-.04,lw/2-.035,(d.h-.04)/2]]){const m=new T.Mesh(new T.BoxGeometry(w,h,.07),frameM);m.position.set(x,y,0);lg.add(m);}
     const bar=new T.Mesh(new T.BoxGeometry(.04,.7,.04),frameM);bar.position.set(-s2*(lw/2-.18),1.05,-.06);lg.add(bar);lg.position.set(d.x+s2*lw/2,0,d.z);lg.userData={home:d.x+s2*lw/2,side:s2,lw};slides.push(lg);inner.add(lg);}break;}
   case'blueLamp':{const[fx,fz]=fwd(d.face);xb.box('metal','#2a2b2c',d.x,d.y-.04,d.z+fz*.12,.06,.06,.26);xb.box('metal','#2a2b2c',d.x,d.y-.12,d.z+fz*.02,.16,.24,.04);const lz=d.z+fz*.32;xb.box('metal','#1f2023',d.x,d.y-.36,lz,.4,.05,.4);xb.box('metal','#1f2023',d.x,d.y+.12,lz,.44,.06,.44);xb.add('sph','metal','#1f2023',d.x,d.y+.18,lz,.12,.12,.12);
    const grp=new T.Group();grp.position.set(d.x,d.y-.31,lz);const m=new T.MeshStandardMaterial({map:lampTex(T),emissive:'#5a8cff',emissiveMap:lampTex(T),emissiveIntensity:.7,roughness:.35});m.userData.base=.7;m.userData.night=1.7;const cube=new T.Mesh(new T.BoxGeometry(.34,.43,.34),m);cube.position.y=.215;grp.add(cube);outer.add(grp);signs.push(m);break;}
   case'rooftop':{xb.box('satin','#9aa1a7',d.x,d.y,d.z,d.w,.9,d.d);xb.add('cyl','metal','#5a6067',d.x,d.y+.9,d.z,Math.min(d.w,d.d)*.62,.06,Math.min(d.w,d.d)*.62);xb.box('matte','#7d848b',d.x,d.y,d.z+d.d/2+.25,.2,.6,.5);break;}
   case'helipad':{const grp=new T.Group();grp.position.set(d.x,d.y,d.z);const slab=new T.Mesh(new T.BoxGeometry(d.w,.12,d.w),[new T.MeshStandardMaterial({color:'#4a4e53',roughness:.85}),new T.MeshStandardMaterial({color:'#4a4e53',roughness:.85}),new T.MeshStandardMaterial({map:helipadTex(T),roughness:.8}),new T.MeshStandardMaterial({color:'#4a4e53',roughness:.85}),new T.MeshStandardMaterial({color:'#4a4e53',roughness:.85}),new T.MeshStandardMaterial({color:'#4a4e53',roughness:.85})]);slab.position.y=.06;grp.add(slab);outer.add(grp);
    for(let i=0;i<12;i++){const a=i/12*Math.PI*2,r=d.w/2-.25;xb.add('sph','outside','#ffffff',d.x+Math.cos(a)*r,d.y+.12,d.z+Math.sin(a)*r,.12,.08,.12);}break;}
   case'pave':{const[c]=col(d.m);/* a centimetre above the car park, so the two never share a plane */yb.box('slab',c,cx,-.16,cz,d.x1-d.x0,.12,d.z1-d.z0);break;}
   case'drive':yb.box('slab','#3a3e42',cx,-.155,cz,d.x1-d.x0,.12,d.z1-d.z0);for(const e of[-1,1])yb.box('matte','#b9b6ad',(e<0?d.x0:d.x1)+e*.12,-.12,cz,.24,.1,d.z1-d.z0);break;
   case'lot':{const w=d.x1-d.x0,dd=d.z1-d.z0,tex=lotTex(T,st.id,w,dd,{x0:d.x0,z0:d.z0,rows:d.rows,n:d.n,z0b:d.z0b,aisle:d.aisle});const sm=new T.Mesh(new T.BoxGeometry(w,.12,dd),new T.MeshStandardMaterial({map:tex,roughness:.88,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}));sm.position.set(cx,-.09,cz);/* V17.8: 2 cm clear of the ground surfaces below */sm.receiveShadow=true;yard.add(sm);break;}
   case'flag':{xb.add('cyl8','metal','#c9ccd1',d.x,0,d.z,.12,d.h,.12);xb.add('sph','gold','#d4a537',d.x,d.h,d.z,.16,.16,.16);xb.add('cyl8','metal','#9aa0a5',d.x,0,d.z,.34,.3,.34);const grp=new T.Group();grp.position.set(d.x+.06,d.h-.95,d.z);const tex=flagTex(T,d.kind);for(const s2 of[1,-1]){const m=new T.MeshStandardMaterial({map:tex,roughness:.8});const pm=plane(T,m,1.5,1.0);pm.position.set(.75,.5,s2*.004);if(s2<0)pm.rotation.y=Math.PI;grp.add(pm);}grp.rotation.y=-.35;outer.add(grp);break;}
   case'monument':{const tex=monumentTex(T,d.name);for(const s2 of[1,-1]){const m=signMat(T,tex,{glow:.2}),pm=plane(T,m,d.w-.3,(d.w-.3)*300/1024);pm.position.set(d.x,d.h/2+.04,d.z+s2*(d.d/2+.004));if(s2<0)pm.rotation.y=Math.PI;outer.add(pm);signs.push(m);}xb.box('matte','#8d877b',d.x,d.h,d.z,d.w+.1,.08,d.d+.1);break;}
   case'bollard':xb.add('cyl','satin','#2b2f33',d.x,0,d.z,.24,.92,.24);xb.add('cyl','satin','#f2c230',d.x,.72,d.z,.25,.08,.25);xb.add('sph','satin','#2b2f33',d.x,.86,d.z,.24,.14,.24);break;
   case'bench':{for(let i=0;i<4;i++)xb.box('satin','#7a5a3c',d.x,.42,d.z-.2+i*.13,d.len,.04,.1);for(let i=0;i<2;i++)xb.box('satin','#7a5a3c',d.x,.6+i*.16,d.z+.27,d.len,.1,.03);for(const e of[-1,1])xb.box('metal','#2a2c2f',d.x+e*(d.len/2-.12),0,d.z,.06,.45,.56);break;}
   case'bin':xb.add('cyl','satin','#2f5a3a',d.x,0,d.z,.46,.88,.46);xb.add('cyl','metal','#9aa0a5',d.x,.88,d.z,.48,.05,.48);break;
   case'garage':{const[c,k]=col('ext'),h=d.h,w=d.x1-d.x0,dd=d.z1-d.z0,mx=(d.x0+d.x1)/2,mz=(d.z0+d.z1)/2,t=.3;xb.box(k,c,mx,0,d.z0+t/2,w,h,t);xb.box(k,c,d.x0+t/2,0,mz,t,h,dd-2*t);xb.box(k,c,d.x1-t/2,0,mz,t,h,dd-2*t);xb.box('matte',col('roof')[0],mx,h,mz,w+.3,.25,dd+.3);
    const ds=[...d.doors].sort((a,b)=>a.x-b.x);let x=d.x0+t;for(const dr of ds){const a=dr.x-dr.w/2,b2=dr.x+dr.w/2;if(a>x)xb.box(k,c,(x+a)/2,0,d.z1-t/2,a-x,h,t);xb.box(k,c,dr.x,dr.h,d.z1-t/2,dr.w,h-dr.h,t);x=b2;}if(d.x1-t>x)xb.box(k,c,(x+d.x1-t)/2,0,d.z1-t/2,d.x1-t-x,h,t);
    xb.box(k,c,d.x0+t/2,0,d.z1-t/2,t,h,t);xb.box(k,c,d.x1-t/2,0,d.z1-t/2,t,h,t);
    const sm=new T.MeshStandardMaterial({map:slatTex(T),roughness:.55,metalness:.35});for(const dr of ds){const m=new T.Mesh(new T.BoxGeometry(dr.w,dr.h,.08),sm);m.position.set(dr.x,dr.h/2,d.z1-t+.08);outer.add(m);xb.box('metal','#3c4248',dr.x,dr.h,d.z1+.06,dr.w+.3,.12,.12);xb.box('metal','#f2c230',dr.x-dr.w/2-.22,0,d.z1+.12,.2,1,.2);}
    const pm=new T.Group();pm.position.set(mx,dds(d),d.z1+.01);const m=signMat(T,plateTex(T,['VEHICLE GARAGE'],'navy','#ffffff',3.2,.5),{glow:.3});const pl2=plane(T,m,3.2,.5);pl2.position.set(0,.25,.02);pm.add(pl2);outer.add(pm);signs.push(m);
    for(const dr of ds)xb.box('outside','#ffffff',dr.x,h-.55,d.z1+.06,.36,.14,.12);break;}
   case'fence':{const len=d.z1-d.z0;xb.box('matte','#8d8a84',d.x,0,(d.z0+d.z1)/2,.22,.45,len);for(let z=d.z0;z<=d.z1+.01;z+=2.4)xb.box('metal','#3a3f45',d.x,0,z,.08,1.9,.08);for(const y of[.9,1.4,1.85])xb.box('metal','#3a3f45',d.x,y,(d.z0+d.z1)/2,.05,.05,len);for(let z=d.z0+.12;z<d.z1;z+=.16)xb.box('metal','#4a4f55',d.x,.45,z,.02,1.42,.02);break;}
   case'lotLight':{const[fx,fz]=fwd(d.face);xb.add('cyl8','metal','#3a3f45',d.x,0,d.z,.16,7.5,.16);xb.add('cyl8','satin','#8d8a84',d.x,0,d.z,.36,.5,.36);for(const e of[-1,1]){const ax=d.x+fx*.0+e*0,az=d.z;xb.box('metal','#3a3f45',d.x+fx*.5,7.3,d.z+e*.5,1.0,.06,.06,Math.PI/2*0);xb.box('metal','#3a3f45',d.x+fx*.9,7.18,d.z+e*.5,.55,.14,.32);xb.box('outside','#ffffff',d.x+fx*.9,7.12,d.z+e*.5,.48,.04,.26);}break;}
   case'postSign':{xb.add('cyl8','metal','#9aa0a5',d.x,0,d.z,.08,2.2,.08);const grp=new T.Group();grp.position.set(d.x,1.35,d.z+.05);grp.rotation.y=F;const bk=new T.Mesh(new T.BoxGeometry(1.0,.64,.03),new T.MeshStandardMaterial({color:'#c9ccd1',metalness:.5,roughness:.4}));bk.position.set(0,.32,-.015);grp.add(bk);const m=signMat(T,signTex(T,d.lines),{glow:.2}),pm=plane(T,m,.96,.6);pm.position.set(0,.32,.004);grp.add(pm);outer.add(grp);signs.push(m);break;}
   case'hang':{const grp=new T.Group();grp.position.set(d.x,d.y,d.z);grp.rotation.y=F;const bm=new T.Mesh(new T.BoxGeometry(d.w+.06,d.h+.06,.04),new T.MeshStandardMaterial({color:'#2a2c2f',roughness:.5}));bm.position.set(0,d.h/2,0);grp.add(bm);const m=signMat(T,hangTex(T,d.items,d.w,d.h),{glow:.35}),m2=signMat(T,hangTex(T,d.items.map(([s,v])=>[s,-v]),d.w,d.h),{glow:.35});for(const s2 of[1,-1]){const pm=plane(T,s2>0?m:m2,d.w,d.h);pm.position.set(0,d.h/2,s2*.021);if(s2<0)pm.rotation.y=Math.PI;grp.add(pm);}signs.push(m2);
    for(const e of[-1,1]){const rod=new T.Mesh(new T.BoxGeometry(.02,CEIL-.12-(d.y+d.h),.02),new T.MeshStandardMaterial({color:'#2a2c2f'}));rod.position.set(e*d.w*.4,d.h+(CEIL-.12-(d.y+d.h))/2,0);grp.add(rod);}signs.push(m);inner.add(grp);break;}
   case'wallpack':{const[fx,fz]=fwd(d.face);xb.box('metal','#2a2c2f',d.x+fx*.09,d.y,d.z+fz*.09,fz?.34:.18,.22,fz?.18:.34);xb.box('outside','#ffffff',d.x+fx*.1,d.y-.012,d.z+fz*.1,fz?.28:.14,.012,fz?.14:.28);break;}
  }}
 function dds(d){return d.h-1.25;}
 xb.build(T,outer,M,{shadow:true});ib.build(T,inner,M,{shadow:false});yb.build(T,yard,M,{shadow:false});
 outer.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)o.castShadow=true;});
 scene.environment.add(rootG);
 return{id:st.id,service:s,root:rootG,outer,inner,yard,signs,leaves,slides,open:0,door:PS().toWorld(site,P.door.x,P.door.z)};}

let built=null;
function build(scene){dispose(scene);const w=scene.world||scene.sim?.world;const list=w?.policeStations;if(!list||!PS())return;built=list.map(st=>{try{return buildStation(scene,st);}catch(e){console.warn('police look',st.id,e);return null;}}).filter(Boolean);}
function dispose(scene){if(!built)return;for(const b of built)b.root.removeFromParent();built=null;}
/* every frame: the front doors slide and the inner doors swing for anyone near; lamps and signs follow the dark; a station's
 * inside is only drawn when the camera is close */
function draw(scene,sim){if(!built||!sim?.world?.policeStations)return;const cam=scene.camera?.position,hour=((((sim.dayTime??sim.profile?.world?.time??.34)%1)+1)%1)*24,night=hour<6.5||hour>=19.2,dt=Math.min(.1,scene.frameDelta||1/60);
 const people=[sim.player,...(sim.sessionPeers||[])].filter(Boolean);let anyNear=false;
 for(const L of built){const s=L.service,dist=Math.hypot((cam?.x??s.x)-s.x,(cam?.z??s.z)-s.z);L.root.visible=dist<1300;L.yard.visible=dist<700;L.inner.visible=dist<130;
  if(dist<130){anyNear=true;const near=people.concat((sim.npcs||[]).filter(n=>n.health>0&&!n.vehicleId&&Math.abs(n.x-s.x)<40&&Math.abs(n.z-s.z)<40));
   const atDoor=near.some(p=>Math.hypot(p.x-L.door.x,p.z-L.door.z)<3.6&&Math.abs((p.y||0)-s.y)<3);L.open+=((atDoor?1:0)-L.open)*Math.min(1,dt*6);for(const g of L.slides)g.position.x=g.userData.home+g.userData.side*L.open*(g.userData.lw-.1);
   for(const f of L.leaves){const want=near.some(p=>Math.hypot(p.x-f.wx,p.z-f.wz)<1.7&&Math.abs((p.y||0)-s.y)<3)?1:0;f.k+=(want-f.k)*Math.min(1,dt*5);f.grp.rotation.y=f.sgn*1.45*f.k*(2-f.k)/1;}}
  for(const m of L.signs){const b=m.userData.base??.2;m.emissiveIntensity=night?(m.userData.night??Math.max(.55,b)):b;}}
 if(GLOW){GLOW.outside.emissiveIntensity=night?1.35:.12;GLOW.blue.emissiveIntensity=night?1.6:.7;}
 if(anyNear&&digital){const mins=Math.floor(hour*60),h=Math.floor(mins/60),mm=mins%60;drawDigital(String(h).padStart(2,'0')+':'+String(mm).padStart(2,'0'));}}
root.CityPoliceLook={build,draw,dispose};
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLATDO City: the shared drawing kit for the poop suppliers' alleys, houses and stands (V18.3). Game only.
 * A batch of boxes, cylinders and balls with a full turn (yaw, then pitch, then roll), drawn as one instanced mesh per
 * finish; the finishes (cardboard, brick, worn tarmac, tarps, rust, glowing lamps); and every picture drawn here in the
 * game (bricks, cardboard, tarmac, graffiti, hand-written signs, the paper menu, newspapers). Everything is built in a
 * frame with the yard on the right and mirrored (m = -1) where the alley's yard is on the left. */
(function(root){'use strict';
function rng(seed){let s=(seed>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
/* ---- the batch ---- */
function Batch(m=1){this.lists=new Map();this.m=m;}
Batch.prototype.add=function(shape,kind,c,x,y,z,w,h,d,ry=0,rx=0,rz=0){if(!(w>0&&h>0&&d>0))return;const k=shape+'|'+kind;let l=this.lists.get(k);if(!l)this.lists.set(k,l=[]);const m=this.m;l.push([c,x*m,y,z*1,w,h,d,ry*m,rx,rz*m]);};
Batch.prototype.box=function(kind,c,x,y,z,w,h,d,ry,rx,rz){this.add('box',kind,c,x,y,z,w,h,d,ry,rx,rz);};
Batch.prototype.cyl=function(kind,c,x,y,z,w,h,d,ry,rx,rz){this.add('cyl',kind,c,x,y,z,w,h,d,ry,rx,rz);};
Batch.prototype.ball=function(kind,c,x,y,z,w,h,d,ry,rx,rz){this.add('sph',kind,c,x,y,z,w,h,d,ry,rx,rz);};
/* a thin bar between two points (pipes, wires, rails): a box turned to run from a to b */
Batch.prototype.bar=function(kind,c,a,b,t,shape='box'){const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,len=Math.hypot(dx,dy,dz);if(len<1e-4)return;const yaw=Math.atan2(dx,dz),pitch=Math.atan2(Math.hypot(dx,dz),dy);
 /* geometry stands up along +y from its base: turn it to lie along the line */this.add(shape,kind,c,a.x,a.y,a.z,t,len,t,yaw,pitch,0);};
const GEO={};
function geo(T,shape){if(GEO[shape])return GEO[shape];let g;
 if(shape==='box')g=new T.BoxGeometry(1,1,1).translate(0,.5,0);else if(shape==='cyl')g=new T.CylinderGeometry(.5,.5,1,16,1).translate(0,.5,0);else if(shape==='cyl8')g=new T.CylinderGeometry(.5,.5,1,8,1).translate(0,.5,0);
 else if(shape==='cone')g=new T.CylinderGeometry(.06,.5,1,14,1).translate(0,.5,0);else if(shape==='wedge'){/* a ramp: full height at -z, nothing at +z (lean-to roofs, slopes) */g=new T.BufferGeometry();const v=[-.5,0,-.5,.5,0,-.5,.5,0,.5,-.5,0,.5,-.5,1,-.5,.5,1,-.5];const idx=[0,2,1,0,3,2,0,1,5,0,5,4,3,4,5,3,5,2,0,4,3,1,2,5];const pos=[],uv=[];for(const i of idx){pos.push(v[i*3],v[i*3+1],v[i*3+2]);uv.push(v[i*3]+.5,v[i*3+1]);}g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();}
 else g=new T.IcosahedronGeometry(.5,1).translate(0,.5,0);return GEO[shape]=g;}
Batch.prototype.build=function(T,group,M,opt={}){const mm=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler(0,0,0,'YXZ'),p=new T.Vector3(),s=new T.Vector3(),c=new T.Color();
 for(const[k,list]of this.lists){const[shape,kind]=k.split('|'),mat=M[kind]||M.matte,im=new T.InstancedMesh(geo(T,shape),mat,list.length);
  list.forEach((b,i)=>{e.set(b[8],b[7],b[9],'YXZ');q.setFromEuler(e);p.set(b[1],b[2],b[3]);s.set(b[4],b[5],b[6]);mm.compose(p,q,s);im.setMatrixAt(i,mm);c.set(b[0]);im.setColorAt(i,c);});
  im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.computeBoundingSphere?.();im.castShadow=!!opt.shadow&&!mat.userData?.noShadow;im.receiveShadow=true;im.name='poop-kit:'+kind;group.add(im);}};

/* ---- pictures ---- */
const TEX=new Map();
function canvasTex(T,key,w,h,draw,o={}){if(TEX.has(key))return TEX.get(key);const cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');draw(g,w,h);const tex=new T.CanvasTexture(cv);if(T.SRGBColorSpace)tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;if(o.repeat){tex.wrapS=tex.wrapT=T.RepeatWrapping;}tex.userData={canvas:cv};TEX.set(key,tex);return tex;}
const HAND='"Segoe Print","Comic Sans MS","Bradley Hand","Marker Felt",cursive',MARK='"Segoe UI Black","Arial Black",Impact,sans-serif';
/* bricks, 2 m across and 1 m tall per picture, a little grime */
function brickTex(T){return canvasTex(T,'pk:brick',512,256,(g,W,H)=>{g.fillStyle='#9a9286';g.fillRect(0,0,W,H);const r=rng(7),rows=12,bw=W/8,bh=H/rows;
 for(let j=0;j<rows;j++)for(let i=-1;i<9;i++){const x=i*bw+(j%2?bw/2:0),k=r();const base=[[128,68,52],[116,60,48],[138,80,62],[104,58,48],[122,76,60],[98,64,54]][Math.floor(k*6)],v=.84+r()*.24;g.fillStyle=`rgb(${base[0]*v|0},${base[1]*v|0},${base[2]*v|0})`;g.fillRect(x+2,j*bh+2,bw-4,bh-4);if(r()<.15){g.fillStyle='rgba(30,22,18,.18)';g.fillRect(x+2,j*bh+2,bw-4,bh-4);}}
 for(let i=0;i<34;i++){const x=r()*W,y=r()*H,rad=10+r()*56,gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(24,20,16,.26)');gr.addColorStop(1,'rgba(24,20,16,0)');g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2);}},{repeat:true});}
/* worn tarmac (lane) and cracked concrete (yard): cracks, patches, stains */
function groundTex(T,kind){return canvasTex(T,'pk:ground:'+kind,512,512,(g,W,H)=>{const r=rng(kind==='lane'?11:23),base=kind==='lane'?[62,63,66]:[122,119,113];g.fillStyle=`rgb(${base})`;g.fillRect(0,0,W,H);
 for(let i=0;i<5200;i++){const v=(r()-.5)*(kind==='lane'?26:30);g.fillStyle=`rgba(${base[0]+v|0},${base[1]+v|0},${base[2]+v|0},.55)`;g.fillRect(r()*W,r()*H,2+r()*3,2+r()*3);}
 for(let i=0;i<4;i++){const x=r()*W,y=r()*H;g.fillStyle=kind==='lane'?'rgba(40,41,44,.4)':'rgba(96,93,88,.22)';g.fillRect(x,y,60+r()*120,40+r()*90);}
 for(let i=0;i<7;i++){const x=r()*W,y=r()*H,rad=20+r()*50,gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(15,14,12,.35)');gr.addColorStop(1,'rgba(15,14,12,0)');g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2);}
 g.strokeStyle=kind==='lane'?'rgba(18,18,20,.8)':'rgba(70,66,60,.7)';for(let i=0;i<9;i++){g.lineWidth=1+r()*1.6;g.beginPath();let x=r()*W,y=r()*H;g.moveTo(x,y);for(let k=0;k<7;k++){x+=(r()-.5)*90;y+=(r()-.5)*90;g.lineTo(x,y);}g.stroke();}},{repeat:true});}
/* cardboard: corrugation, a strip of tape, marker marks, printing (three looks) */
function cardTex(T,v){return canvasTex(T,'pk:card:'+v,256,256,(g,W,H)=>{const r=rng(31+v*7);g.fillStyle=['#c99a62','#b98a55','#d4ab76'][v];g.fillRect(0,0,W,H);
 for(let x=0;x<W;x+=6){g.fillStyle=`rgba(90,60,30,${.06+r()*.05})`;g.fillRect(x,0,2,H);}
 for(let i=0;i<8;i++){const x=r()*W,y=r()*H,rad=10+r()*30,gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(80,50,20,.22)');gr.addColorStop(1,'rgba(80,50,20,0)');g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2);}
 if(v===1){g.strokeStyle='rgba(40,40,40,.75)';g.lineWidth=5;g.beginPath();g.moveTo(60,170);g.lineTo(60,90);g.moveTo(40,112);g.lineTo(60,88);g.lineTo(80,112);g.moveTo(190,170);g.lineTo(190,90);g.moveTo(170,112);g.lineTo(190,88);g.lineTo(210,112);g.stroke();g.font='bold 22px '+MARK;g.fillStyle='rgba(40,40,40,.75)';g.fillText('THIS SIDE UP',50,210);}
 if(v===2){g.font='bold 30px '+MARK;g.fillStyle='rgba(150,30,30,.7)';g.fillText('FRAGILE',48,130);g.strokeStyle='rgba(150,30,30,.7)';g.lineWidth=3;g.strokeRect(36,96,186,46);}
 g.fillStyle='rgba(210,190,150,.65)';g.fillRect(0,H*.46,W,H*.1);g.font='22px '+HAND;g.fillStyle='rgba(30,30,40,.6)';g.fillText(['KEEP OUT','home','mine'][v],20+r()*80,40+r()*30);});}
/* graffiti: a tag in bubble letters with an outline and a drop shadow, on nothing (cut out) */
/* V22.4: real graffiti lettering (see tools/node/v224-graffiti.cjs) */
/* V22.4: real graffiti lettering (see tools/node/v224-graffiti.cjs) */
function tagTex(T,text,c1,c2,seed){return canvasTex(T,'pk:tag3:'+text+':'+c1+':'+(seed%3),1024,384,(g,W,H)=>{g.clearRect(0,0,W,H);
 const style=((seed%3)+3)%3,hexA=(h,a)=>{const n=parseInt(String(h).slice(1),16);return 'rgba('+(n>>16&255)+','+(n>>8&255)+','+(n&255)+','+a+')';},mix=(h,k)=>{const n=parseInt(String(h).slice(1),16),m=v=>Math.round(v+(k>0?(255-v)*k:v*k));return 'rgb('+m(n>>16&255)+','+m(n>>8&255)+','+m(n&255)+')';};
 const words=String(text).split(' ');let lines=[String(text)];if(text.length>10&&words.length>1){let bd=1e9;for(let i=1;i<words.length;i++){const a=words.slice(0,i).join(' '),b=words.slice(i).join(' '),d=Math.abs(a.length-b.length);if(d<bd){bd=d;lines=[a,b];}}}
 const FONT=style===1?'Impact,"Arial Black","Segoe UI Black",sans-serif':'"Arial Rounded MT Bold","Segoe UI Black","Arial Black",sans-serif',nL=lines.length,tilt=(rng(seed+3)()-.5)*.12;
 let f=nL>1?130:178,glyphs=[];
 const layout=()=>{const R=rng(seed*7+1);glyphs=[];let maxW=0;g.font='900 '+f+'px '+FONT;lines.forEach((ln,li)=>{const ch=[...ln],ws=ch.map(c=>c===' '?f*.3:g.measureText(c).width*(style===0?.88:style===1?.97:.9)),tot=ws.reduce((a,b)=>a+b,0);maxW=Math.max(maxW,tot);let x=-tot/2;const y=nL>1?(li-.5)*f*.9:0;ch.forEach((c,i)=>{if(c!==' ')glyphs.push({c,x:x+ws[i]/2,y:y+(R()-.5)*f*.14+Math.sin(i*1.4+seed)*f*.05,rot:(R()-.5)*(style===1?.18:.3),sc:.9+R()*.24,w:ws[i]});x+=ws[i];});});return maxW;};
 let tw=layout();while((tw*1.08>W*.86||f*nL*1.12>H*.8)&&f>40){f-=6;tw=layout();}
 const cx=W/2,cy=H/2+(nL>1?0:f*.04),R=rng(seed*13+5);
 g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineCap='round';g.miterLimit=2;
 const each=fn=>{for(const q of glyphs){g.save();g.translate(cx+q.x,cy+q.y);g.rotate(q.rot+tilt);g.scale(q.sc,q.sc*(style===0?1.04:1.14));g.font='900 '+f+'px '+FONT;fn(q);g.restore();}};
 const outline=(lw,col,dx=0,dy=0)=>each(q=>{g.lineWidth=lw;g.strokeStyle=col;g.strokeText(q.c,dx,dy);g.fillStyle=col;g.fillText(q.c,dx,dy);});
 /* the soft overspray haze behind it */
 g.save();g.globalAlpha=.32;g.shadowColor=hexA(c1,.8);g.shadowBlur=f*.4;outline(f*.5,hexA(c1,.35));g.restore();
 /* the 3D block shadow, then the black edge and the white cloud round the fused letters */
 const depth=Math.max(6,Math.round(f*.11)),bc=mix(c2,-.35);for(let d=depth;d>=1;d--)outline(f*.36,d===depth?'#0b0b0b':bc,d*.85,d);
 outline(f*.36,'#0e0e0e');outline(f*.27,style===2?mix(c2,.55):'#f4f2ea');
 /* the fill, letter by letter (each on top of the last, with its own dark outline): a fade between the two colours across the whole piece, a light band and bubbles */
 const top=cy-f*nL*.55,bot=cy+f*nL*.55,gs=Math.ceil(f*2.3);
 for(const q of glyphs){const ox=cx+q.x-gs/2,oy=cy+q.y-gs/2,cv=document.createElement('canvas');cv.width=cv.height=gs;const s=cv.getContext('2d');s.textAlign='center';s.textBaseline='middle';s.save();s.translate(gs/2,gs/2);s.rotate(q.rot+tilt);s.scale(q.sc,q.sc*(style===0?1.04:1.14));s.font='900 '+f+'px '+FONT;s.fillStyle='#fff';s.fillText(q.c,0,0);s.restore();
  s.globalCompositeOperation='source-atop';s.translate(-ox,-oy);const gr=s.createLinearGradient(0,top,0,bot);gr.addColorStop(0,mix(c1,.45));gr.addColorStop(.42,c1);gr.addColorStop(.58,style===2?c2:mix(c1,-.18));gr.addColorStop(1,style===2?mix(c2,-.2):mix(c1,-.38));s.fillStyle=gr;s.fillRect(ox,oy,gs,gs);
  s.fillStyle='rgba(255,255,255,.28)';s.save();s.translate(cx,cy);s.rotate(-.18);s.fillRect(-W,-f*.12,W*2,f*.09);s.fillRect(-W,f*.04,W*2,f*.035);s.restore();
  for(let i=0;i<3;i++){s.beginPath();s.arc(ox+R()*gs,oy+gs*.3+R()*gs*.4,3+R()*f*.06,0,Math.PI*2);s.fillStyle='rgba(255,255,255,'+(.12+R()*.2)+')';s.fill();}
  if(style===1){s.fillStyle=hexA(c2,.4);s.save();s.translate(ox+R()*gs,cy);s.rotate(.6);s.fillRect(-4,-H,10+R()*8,H*2);s.restore();}
  g.save();g.translate(cx+q.x,cy+q.y);g.rotate(q.rot+tilt);g.scale(q.sc,q.sc*(style===0?1.04:1.14));g.font='900 '+f+'px '+FONT;g.lineWidth=f*.12;g.strokeStyle='#151515';g.strokeText(q.c,0,0);g.restore();g.drawImage(cv,ox,oy);}
 /* white shine strokes on each letter, and a few sparkles */
 each(q=>{g.strokeStyle='rgba(255,255,255,.92)';g.lineWidth=Math.max(3,f*.035);g.beginPath();g.moveTo(-q.w*.28,-f*.27);g.quadraticCurveTo(-q.w*.34,-f*.12,-q.w*.3,f*.02);g.stroke();g.beginPath();g.arc(-q.w*.29,f*.1,Math.max(2,f*.018),0,Math.PI*2);g.fillStyle='rgba(255,255,255,.92)';g.fill();});
 const star=(x,y,r)=>{g.save();g.translate(x,y);g.fillStyle='#ffffff';g.beginPath();for(let k=0;k<8;k++){const a=k*Math.PI/4,rr=k%2?r*.22:r;g.lineTo(Math.cos(a)*rr,Math.sin(a)*rr);}g.closePath();g.fill();g.restore();};
 for(let i=0;i<3;i++){const q=glyphs[Math.floor(R()*glyphs.length)];if(q)star(cx+q.x+(R()-.3)*q.w*.6,cy+q.y-f*.42+R()*f*.1,f*.08+R()*f*.05);}
 /* drips running out of the bottom of some letters */
 for(let i=0;i<Math.min(5,glyphs.length);i++){const q=glyphs[Math.floor(R()*glyphs.length)];if(!q)continue;const x=cx+q.x+(R()-.5)*q.w*.5,y=cy+q.y+f*.3*q.sc,len=f*.1+R()*f*.3,w=Math.max(5,f*.05);/* a tapering run of paint ending in a bead */const run=(col,grow)=>{g.fillStyle=col;g.beginPath();g.moveTo(x-w*.9-grow,y);g.quadraticCurveTo(x-w*.35-grow,y+len*.5,x-w*.32-grow,y+len);g.arc(x,y+len,w*.55+grow,Math.PI,0,true);g.quadraticCurveTo(x+w*.35+grow,y+len*.5,x+w*.9+grow,y);g.closePath();g.fill();};run('#111',3);run(mix(c1,-.12),0);}
 /* an arrow off the last letter (block piece), or a crown over the first (bubble), and a small hand-style signature */
 const last=glyphs[glyphs.length-1],first=glyphs[0];
 if(style!==0&&last){const x0=cx+last.x+last.w*.4,y0=cy+last.y-f*.1,L=f*.55,ang=-.5;g.save();g.translate(x0,y0);g.rotate(ang);for(const[lw,col]of[[f*.2,'#0e0e0e'],[f*.13,'#f4f2ea'],[f*.07,c1]]){g.lineWidth=lw;g.strokeStyle=col;g.fillStyle=col;g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(L*.5,-f*.12,L,0);g.stroke();g.beginPath();g.moveTo(L+lw*.9,0);g.lineTo(L-lw*.6,-lw*1.3);g.lineTo(L-lw*.6,lw*1.3);g.closePath();g.fill();}g.restore();}
 else if(first){const x=cx+first.x,y=cy+first.y-f*.62,s2=f*.2;g.save();g.translate(x,y);g.rotate(-.2);g.lineJoin='round';g.beginPath();g.moveTo(-s2,s2*.5);g.lineTo(-s2,-s2*.4);g.lineTo(-s2*.45,s2*.05);g.lineTo(0,-s2*.6);g.lineTo(s2*.45,s2*.05);g.lineTo(s2,-s2*.4);g.lineTo(s2,s2*.5);g.closePath();g.lineWidth=f*.06;g.strokeStyle='#111';g.stroke();g.fillStyle='#ffd23a';g.fill();g.restore();}
 const sig=words.map(w=>w[0]).join('')+(seed%2?'!':' crew');g.save();g.translate(cx+tw*.32,Math.min(H-20,cy+f*nL*.56));g.rotate(-.12);g.font='italic 700 '+Math.round(f*.2)+'px '+HAND;g.lineWidth=Math.max(3,f*.04);g.strokeStyle='#f4f2ea';g.strokeText(sig,0,0);g.fillStyle='#111';g.fillText(sig,0,0);g.lineWidth=Math.max(2,f*.018);g.strokeStyle='#111';g.beginPath();g.moveTo(-f*.3,f*.13);g.quadraticCurveTo(0,f*.2,f*.42,f*.08);g.stroke();g.restore();});}
/* a hand-written board (marker on cardboard or paint on wood) */
function boardTex(T,lines,o={}){const key='pk:board:'+lines.join('|')+':'+(o.bg||'');return canvasTex(T,key,512,o.h||224,(g,W,H)=>{g.fillStyle=o.bg||'#c99a62';g.fillRect(0,0,W,H);if(!o.bg||o.card){for(let x=0;x<W;x+=7){g.fillStyle='rgba(90,60,30,.07)';g.fillRect(x,0,2,H);}}
 g.textAlign='center';g.textBaseline='middle';const n=lines.length;lines.forEach((t,i)=>{let f=i===0?(o.big||74):(o.small||40);g.font=`bold ${f}px ${HAND}`;while(g.measureText(t).width>W-36&&f>16){f-=3;g.font=`bold ${f}px ${HAND}`;}/* V19.8: the tilted line keeps its real ink inside the board top and bottom too */const cy=H*(n===1?.52:(i+.62)/(n+.25));for(let m=g.measureText(t);f>16&&(cy-(m.actualBoundingBoxAscent||0)-m.width*.016<2||cy+(m.actualBoundingBoxDescent||0)+m.width*.016>H-2);m=g.measureText(t)){f-=3;g.font=`bold ${f}px ${HAND}`;}g.fillStyle=o.ink||(i===0?'#2a1b12':'#5b2a18');g.save();g.translate(W/2,H*(n===1?.52:(i+.62)/(n+.25)));g.rotate((i%2?.025:-.03));g.fillText(t,0,0);if(o.strike===i){const tw=g.measureText(t).width;g.strokeStyle='#1b1b1b';g.lineWidth=Math.max(4,f*.12);g.beginPath();g.moveTo(-tw/2-6,2);g.lineTo(tw/2+6,-4);g.stroke();}g.restore();});
 if(o.doodle){g.strokeStyle=o.ink||'#2a1b12';g.lineWidth=4;/* a little smiley in the top corner, clear of the words */g.beginPath();g.arc(W-30,28,15,0,Math.PI*2);g.moveTo(W-35,24);g.arc(W-36,24,1.6,0,6.3);g.moveTo(W-23,24);g.arc(W-24,24,1.6,0,6.3);g.moveTo(W-38,32);g.quadraticCurveTo(W-30,39,W-22,32);g.stroke();}});}
/* the paper menu on a stand (the real one opens in a later update): lined paper, hand-written, doodles */
function menuTex(T,name){return canvasTex(T,'pk:menu:'+name,256,340,(g,W,H)=>{g.fillStyle='#f3ecd9';g.fillRect(0,0,W,H);const r=rng(hash(name));for(let y=70;y<H;y+=24){g.fillStyle='rgba(80,120,190,.35)';g.fillRect(10,y,W-20,1.5);}g.fillStyle='rgba(200,60,60,.4)';g.fillRect(34,0,2,H);
 for(let i=0;i<6;i++){const x=r()*W,y=r()*H,rad=10+r()*26,gr=g.createRadialGradient(x,y,0,x,y,rad);gr.addColorStop(0,'rgba(140,110,60,.25)');gr.addColorStop(1,'rgba(140,110,60,0)');g.fillStyle=gr;g.fillRect(x-rad,y-rad,rad*2,rad*2);}
 g.fillStyle='#2b2320';g.font='bold 34px '+HAND;g.textAlign='center';g.fillText('MENU',W/2,48);g.textAlign='left';g.font='19px '+HAND;for(let i=0;i<9;i++){const y=88+i*24,len=60+r()*90;g.fillStyle='#2b2320';g.fillRect(44,y-6,len,2.5);g.fillText('$'+(20+Math.floor(r()*400)),W-70,y);}
 g.strokeStyle='#5a3a24';g.lineWidth=3;g.beginPath();g.moveTo(190,300);g.quadraticCurveTo(205,280,220,300);g.quadraticCurveTo(232,318,205,322);g.quadraticCurveTo(178,318,190,300);g.stroke();});}
/* a folded newspaper lying open */
function paperTex(T){return canvasTex(T,'pk:news',256,180,(g,W,H)=>{g.fillStyle='#dcd8cc';g.fillRect(0,0,W,H);g.fillStyle='#2a2a2a';g.font='bold 24px Georgia,serif';g.fillText('PLATDO DAILY',18,30);g.fillRect(14,38,W-28,2);const r=rng(5);for(let c=0;c<3;c++)for(let y=50;y<H-10;y+=7){g.fillStyle=`rgba(40,40,40,${.35+r()*.3})`;g.fillRect(16+c*80,y,60+r()*12,3);}g.fillStyle='rgba(60,60,60,.5)';g.fillRect(100,52,70,44);});}
/* a poster (stuck to a wall): lost cat, gigs, rooms */
function posterTex(T,kind){return canvasTex(T,'pk:poster:'+kind,256,340,(g,W,H)=>{const P={cat:['#f7f3e8','LOST CAT','"Mr. Whiskers"','very fat, very orange','call the alley'],gig:['#f1d64a','LIVE TONIGHT','THE DUMPSTERS','at the old pier','free entry'],room:['#e8f1f7','ROOM FREE','cosy, cardboard','no smells','(some smells)']}[kind];
 g.fillStyle=P[0];g.fillRect(0,0,W,H);g.fillStyle='#1d1d1d';g.textAlign='center';g.font='bold 40px '+MARK;/* V19.8 */globalThis.CitySignText?globalThis.CitySignText.fit(g,P[1],{x:W/2,y:58,w:W-28,size:40,font:s=>'bold '+s+'px '+MARK}):g.fillText(P[1],W/2,58);g.font='bold 26px '+HAND;g.fillText(P[2],W/2,250);g.font='20px '+HAND;g.fillText(P[3],W/2,282);g.fillText(P[4],W/2,310);g.fillStyle='rgba(0,0,0,.2)';g.fillRect(48,82,160,140);
 if(kind==='cat'){g.fillStyle='#e08a2c';g.beginPath();g.ellipse(W/2,160,52,44,0,0,6.3);g.fill();g.beginPath();g.moveTo(W/2-40,128);g.lineTo(W/2-30,96);g.lineTo(W/2-14,122);g.moveTo(W/2+40,128);g.lineTo(W/2+30,96);g.lineTo(W/2+14,122);g.fill();}
 for(let x=0;x<W;x+=16){g.fillStyle='rgba(0,0,0,.15)';g.fillRect(x,H-14,8,14);}});}

/* ---- finishes ---- */
let MATS=null;
function mats(T){if(MATS)return MATS;const S=(o)=>new T.MeshStandardMaterial({color:'#ffffff',...o});
 MATS={matte:S({roughness:.9,metalness:0}),satin:S({roughness:.5,metalness:.06}),metal:S({roughness:.38,metalness:.7}),rust:S({roughness:.82,metalness:.35}),wood:S({roughness:.86,metalness:0}),
  fabric:S({roughness:.97,metalness:0}),tarp:S({roughness:.62,metalness:.02,side:T.DoubleSide}),tape:S({roughness:.45,metalness:.05}),plastic:S({roughness:.4,metalness:0}),glassDark:S({roughness:.14,metalness:.55}),
  slab:S({roughness:.95,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),flat:S({roughness:.9,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),
  card0:S({map:cardTex(T,0),roughness:.95}),card1:S({map:cardTex(T,1),roughness:.95}),card2:S({map:cardTex(T,2),roughness:.95}),
  cardFloor:S({map:cardTex(T,0),roughness:.97,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}),
  /* glowing: the stand lamps (on while the stand is open), the wall lamps (on after dark), the lamps inside the houses (always, brighter at night), the fairy lights */
  lamp:S({emissive:'#ffcf7a',emissiveIntensity:.05,roughness:.5}),wallLamp:S({emissive:'#ffd896',emissiveIntensity:.05,roughness:.5}),inLamp:S({emissive:'#ffc46a',emissiveIntensity:.5,roughness:.5}),
  bulbs:S({emissive:'#ffe3a0',emissiveIntensity:.05,roughness:.4}),screen:S({color:'#1a2a3a',emissive:'#5fa8ff',emissiveIntensity:.08,roughness:.3})};
 return MATS;}
function texMat(T,tex,o={}){const m=new T.MeshStandardMaterial({map:tex,roughness:o.rough??.85,metalness:0,transparent:false,alphaTest:o.alpha?.4:0,side:T.DoubleSide,polygonOffset:!!o.offset,polygonOffsetFactor:o.offset?-2:0,polygonOffsetUnits:o.offset?-4:0});if(o.glow){m.emissive=new T.Color('#ffffff');m.emissiveMap=tex;m.emissiveIntensity=o.glow;}return m;}
/* a picture on a flat card facing +z (both sides drawn) at x,y(bottom),z, turned by yaw; mirrored by m (the picture itself is not flipped) */
function picture(T,group,mat,x,y,z,w,h,yaw=0,m=1,tilt=0){const g=new T.PlaneGeometry(w,h);/* V19.8: the picture at the board's own shape, never stretched */const me=new T.Mesh(g,globalThis.CitySignText?.fitMaterial?.(mat,w,h)||mat);me.position.set(x*m,y+h/2,z);me.rotation.set(tilt,yaw*m,0,'YXZ');group.add(me);return me;}
root.CityPoopKit={Batch,geo,mats,texMat,picture,rng,hash,canvasTex,brickTex,groundTex,cardTex,tagTex,boardTex,menuTex,paperTex,posterTex,HAND,MARK};
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLATDO City: the poop suppliers' cardboard houses and selling stands, the look (V18.3). Game only. Each of the eight is
 * built differently (a box castle, a tarp lean-to, a rusty shack, a blanket den, a crate hall, a beach hut, a little
 * cardboard manor with a gable roof, a trash-can tower), always covering the walls, door gap and roof that the shared plan
 * (poop-alleys.js) makes solid, with a lived-in inside you can see through the door: cardboard floor, bedding, a seat, a
 * lamp, belongings. The stands are handmade (stacked boxes, a bin lid on milk crates, a car bonnet on tyres, an ironing
 * board, pallets, a surfboard, a real little lemonade stand, an old door on two bins), each with its hand-written name,
 * a paper menu, a stool, storage, little sealed boxes on show and a lantern for the night.
 * Frame: the plan's, unmirrored (yard on +x); the batches mirror. */
(function(root){'use strict';
const K=()=>root.CityPoopKit;
const CARD=['#c99a62','#b78953','#d6ae78','#a87c4c','#c4a070'],TAPE=['#d8c9a3','#9ea4a8','#c9b991'];
/* the walls, door gap and roof of a house, exactly where they are solid; f(i) picks a panel's finish/colour */
function shell(B,H,hx,hz,o={}){const ht=.12,hw=H.hw,hd=H.hd,h=H.h,front=hz+hd/2,dX=hx+H.dx,dw=H.dw,kind=o.kind||'card0',r=K().rng(K().hash(o.seed||'h'));
 const col=i=>o.colour?o.colour(i):CARD[(i+(o.shift||0))%CARD.length];
 /* a wall from a to b along one axis at plane c (centre of the 12 cm), outer side out (+1/-1): outer panels 7 cm (every
  * second one 1.5 cm proud), inner lining 5 cm */
 const wall=(axis,a,b,c,out,y0=0,y1=h,tag='')=>{const len=b-a;if(len<.02)return;const n=Math.max(1,Math.round(len/(o.panel||.95)));for(let i=0;i<n;i++){const u0=a+i*len/n-(i?.02:0),u1=a+(i+1)*len/n+(i<n-1?.02:0),th=.07+(i%2)*.015,mid=(u0+u1)/2,oc=c+out*(ht/2-th/2)+(i%2)*out*.015*.5,
   kk=o.kinds?o.kinds[i%o.kinds.length]:kind;const yb=y0+(o.ragged?r()*.03:0);
   if(axis==='x')B.box(kk,col(i),mid,yb,oc,u1-u0,y1-yb,th);else B.box(kk,col(i),oc,yb,mid,th,y1-yb,u1-u0);}
  /* the inside lining, one piece */const ic=c-out*(ht/2-.025);if(axis==='x')B.box('card2','#6e4e32',(a+b)/2,y0,ic,len,y1-y0,.05);else B.box('card2','#6e4e32',ic,y0,(a+b)/2,.05,y1-y0,len);};
 wall('x',hx-hw/2,hx+hw/2,hz-hd/2+ht/2,-1);wall('z',hz-hd/2+ht,hz+hd/2-ht,hx-hw/2+ht/2,-1);wall('z',hz-hd/2+ht,hz+hd/2-ht,hx+hw/2-ht/2,1);
 wall('x',hx-hw/2,dX-dw/2,front-ht/2,1);wall('x',dX+dw/2,hx+hw/2,front-ht/2,1);wall('x',dX-dw/2-.02,dX+dw/2+.02,front-ht/2,1,h-.25,h+.06);
 /* the roof plate where it is solid (kinds put more on top) */if(!o.noRoof)B.box(o.roofKind||'card1',o.roofColour||'#b98a55',hx,h,hz,hw+.16,.08,hd+.16);
 /* the door frame strips (tape or wood) */B.box('tape',o.frame||TAPE[0],dX-dw/2-.03,0,front+.012,.06,h-.25,.05);B.box('tape',o.frame||TAPE[0],dX+dw/2+.03,0,front+.012,.06,h-.25,.05);
 return{front,dX,dw,ht};}
/* tape strips over joints, at random */
function tape(B,r,x0,x1,z,y0,y1,n=4,face=1,skip=null){for(let i=0;i<n;i++){const w=.25+r()*.3,ang=(r()-.5)*.5,reach=w/2*Math.cos(ang)+.04;let x=x0+reach+r()*Math.max(0,x1-x0-2*reach);if(skip&&x+reach>skip[0]&&x-reach<skip[1])x=(x<(skip[0]+skip[1])/2)?skip[0]-reach:skip[1]+reach;if(x-reach<x0||x+reach>x1)continue;const y=y0+r()*(y1-y0);B.box('tape',TAPE[i%3],x,y,z+face*.012,w,.05,.012,0,0,ang);}}
/* the inside: cardboard floor, a bed, a seat, a lamp, belongings */
function inside(B,G,H,hx,hz,v,r){const hw=H.hw,hd=H.hd,h=H.h,x0=hx-hw/2+.14,x1=hx+hw/2-.14,z0=hz-hd/2+.14,z1=hz+hd/2-.14;
 G.box('cardFloor','#b48551',hx,.004,hz,hw-.26,.012,hd-.26);G.box('cardFloor','#c79a62',hx-.3,.018,hz+.1,1.0,.008,.9,.12);
 /* bed along the back wall: a mattress or sleeping bag, pillow, blanket */
 const bx=x0+.95,bz=z0+.4;if(v.bed==='mattress'){G.box('fabric','#d9d2c0',bx,.02,bz,1.85,.16,.75);G.box('fabric',v.blanket||'#7a3e3e',bx+.25,.18,bz,1.2,.05,.78);}else{G.box('fabric',v.blanket||'#2f5d8a',bx,.02,bz,1.8,.13,.66);G.box('fabric','#1f3f60',bx+.55,.15,bz,.5,.03,.6);}
 G.box('fabric','#ece8de',bx-.72,.15,bz,.38,.12,.5,0,0,.1);
 /* the seat (where the supplier sits in the day) */const sx=hx+hw/2-.62,sz=hz-.35;if(v.seat==='bucket'){G.cyl('plastic','#d9822b',sx,0,sz,.42,.44,.42);G.cyl('plastic','#b86a1f',sx,.44,sz,.44,.03,.44);}else if(v.seat==='chair'){G.box('wood','#6e4b30',sx,.42,sz,.46,.05,.44);for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])G.box('wood','#5a3b25',sx+a*.19,0,sz+b*.18,.04,.42,.04);G.box('wood','#6e4b30',sx+.21,.45,sz,.04,.5,.44);}else{G.box('wood','#9c7a4e',sx,0,sz,.48,.44,.44);G.box('wood','#8a6a42',sx,.44,sz,.5,.02,.46);}
 /* a lamp hanging from the roof on a string */G.box('tape','#2a2a2a',hx-.1,h-.32,hz+.1,.012,.3,.012);G.ball('inLamp','#fff1cc',hx-.1,h-.46,hz+.1,.14,.16,.14);G.cyl('metal','#3a3a3a',hx-.1,h-.34,hz+.1,.1,.04,.1);
 /* belongings on a crate by the left wall: a radio, books, tins, a photo, a plant in a tin */
 const cx=x0+.25,cz=z1-.55;G.box('wood','#8f6d45',cx,0,cz,.42,.42,.55);G.box('plastic',v.radio||'#3c3c3c',cx,.42,cz-.1,.3,.18,.12);G.cyl('metal','#c8c8c8',cx+.06,.6,cz-.12,.012,.18,.012);
 G.box('matte','#b53b2e',cx-.02,.42,cz+.12,.22,.05,.16);G.box('matte','#2f6a8a',cx-.02,.47,cz+.12,.2,.05,.15);G.box('matte','#e3c45a',cx-.02,.52,cz+.12,.21,.04,.15);
 for(let i=0;i<3;i++)G.cyl('metal',['#c9332b','#e8e3d0','#3a7a3a'][i],x0+.25+i*.14,0,z1-1.05,.1,.12,.1);
 G.box('satin','#3a2a1e',cx+.05,.42,cz+.22,.14,.18,.02,.3);G.cyl('metal','#9aa0a5',x1-.25,0,z1-.25,.16,.16,.16);G.ball('matte','#3f7a3a',x1-.25,.14,z1-.25,.3,.32,.3);
 if(v.extra)v.extra(G,{x0,x1,z0,z1,hx,hz,h});}

/* ---- the houses ---- */
const HOUSE={
 /* Benny Boxes: a castle of big appliance boxes, a tower box on one corner with battlements and a pennant */
 castle(B,G,H,hx,hz,r,api){const s=shell(B,H,hx,hz,{kinds:['card0','card1','card2'],shift:0,panel:.75,seed:'benny'});
  /* the box seams on the walls (darker lines in a grid) */for(let x=hx-H.hw/2+.75;x<hx+H.hw/2-.1;x+=.75)for(const z of[s.front+.012,hz-H.hd/2-.012]){if(z>hz&&Math.abs(x-s.dX)<s.dw/2+.06)continue;B.box('card2','#8a6238',x,.0,z,.025,H.h,.012);}
  for(const y of[.8,1.6]){const a=hx-H.hw/2,b=s.dX-s.dw/2,c=s.dX+s.dw/2,d=hx+H.hw/2;B.box('card2','#8a6238',(a+b)/2,y,s.front+.014,b-a,.025,.012);B.box('card2','#8a6238',(c+d)/2,y,s.front+.014,d-c,.025,.012);}
  const tx=hx+H.hw/2-.55,tz=hz-H.hd/2+.55;B.box('card1','#c99a62',tx,H.h+.08,tz,1.0,.95,1.0);for(let i=0;i<4;i++)for(const[a,b]of[[-1,0],[1,0],[0,-1],[0,1]]){const u=-.375+i*.25;B.box('card0','#b98a55',tx+(a?a*.45:u),H.h+1.03,tz+(b?b*.45:u),.16,.18,.16);}
  B.box('wood','#6e4b30',tx,H.h+1.03,tz,.03,.9,.03);api.pic(api.board(['BENNY'],{bg:'#d23b2f',ink:'#ffffff',big:120,h:180}),tx+.24,H.h+1.55,tz,.45,.28,0);
  for(let x=hx-H.hw/2+.2;x<tx-.6;x+=.36)B.box('card0','#c4a070',x,H.h+.08,s.front-.05,.18,.16,.12);
  /* the door: a cardboard flap swung open */B.box('card1','#c99a62',s.dX-s.dw/2-.02,0,s.front+.4,.05,H.h-.3,.8,.0);tape(B,r,hx-H.hw/2,hx+H.hw/2,s.front,.2,H.h-.2,6,1,[s.dX-s.dw/2-.08,s.dX+s.dw/2+.08]);
  inside(B,G,H,hx,hz,{bed:'mattress',blanket:'#8a3d2c',seat:'crate',radio:'#2c3e50'},r);},
 /* Dumpster Dave: cardboard walls under a blue tarp roof sloping down to the front, tied with rope, bin lids stacked */
 leanto(B,G,H,hx,hz,r,api){const s=shell(B,H,hx,hz,{kinds:['card1','card0'],shift:2,seed:'dave',noRoof:true});B.box('card1','#a87c4c',hx,H.h,hz,H.hw+.16,.08,H.hd+.16);
  B.add('wedge','tarp','#2f6fb6',hx,H.h+.08,hz,H.hw+.5,.42,H.hd+.6);for(const e of[-1,1])B.bar('fabric','#d9c9a0',{x:hx+e*(H.hw/2+.24),y:H.h+.45,z:hz-H.hd/2-.28},{x:hx+e*(H.hw/2+.35),y:0,z:hz-H.hd/2-.45},.02);
  B.box('plastic','#2d6b3a',hx-H.hw/2-.3,0,hz+.2,.1,.85,1.1,0,0,.12);B.box('plastic','#2a5f35',hx-H.hw/2-.4,0,hz+.25,.1,.8,1.05,0,0,.2);
  B.box('wood','#7a5a3c',s.dX+s.dw/2+.25,0,s.front+.25,.5,.3,.4);B.box('plastic','#1c1c1c',s.dX+s.dw/2+.25,.3,s.front+.25,.32,.22,.18);
  /* the door: a shower curtain on a pole */B.bar('metal','#b8b8b8',{x:s.dX-s.dw/2,y:H.h-.3,z:s.front+.1},{x:s.dX+s.dw/2,y:H.h-.3,z:s.front+.1},.025,'cyl');B.box('tarp','#e8e1f0',s.dX-s.dw/2+.18,.25,s.front+.1,.32,H.h-.55,.02,0,0,.03);
  tape(B,r,hx-H.hw/2,hx+H.hw/2,s.front,.2,H.h-.2,5,1,[s.dX-s.dw/2-.08,s.dX+s.dw/2+.08]);inside(B,G,H,hx,hz,{bed:'bag',blanket:'#4d6b3a',seat:'bucket',radio:'#6b2b2b'},r);},
 /* Rusty Rick: a scrap-wood frame clad in rusty corrugated sheets, a hubcap and a number plate on the door */
 rust(B,G,H,hx,hz,r,api){const rustC=i=>['#8a4a2a','#9c5a34','#7b4426','#a8683e'][i%4];const s=shell(B,H,hx,hz,{kinds:['rust','card0','rust'],colour:rustC,seed:'rick',roofKind:'rust',roofColour:'#7f4a2c'});
  /* corrugation ridges on the front and sides */for(let x=hx-H.hw/2+.08;x<hx+H.hw/2;x+=.12)if(Math.abs(x-s.dX)>s.dw/2+.05)B.box('rust',rustC(Math.floor(x*9)),x,.05,s.front+.012,.04,H.h-.12,.022);
  for(let z=hz-H.hd/2+.08;z<hz+H.hd/2;z+=.12)B.box('rust','#8f5030',hx+H.hw/2+.012,.05,z,.022,H.h-.12,.04);
  for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])B.box('wood','#5e4430',hx+a*(H.hw/2+.06),0,hz+b*(H.hd/2+.06),.1,H.h+.18,.1);
  B.box('wood','#6a4c34',hx,H.h+.08,s.front+.06,H.hw+.3,.1,.1);for(let i=0;i<4;i++)B.box('rust','#6f3e22',hx-H.hw/2+.4+i*.75,H.h+.09,hz,.7,.025,H.hd+.3,0,0,(i%2?.04:-.04));
  B.cyl('metal','#c9ccd0',s.dX+s.dw/2+.38,1.2,s.front+.03,.36,.03,.36,0,Math.PI/2);api.pic(api.board(['RICK 1'],{bg:'#e8e4d8',ink:'#1b2a6a',big:110,h:200}),s.dX+s.dw/2+.38,.7,s.front+.025,.36,.18,0);
  /* door: a sheet of tin leaning open */B.box('rust','#9a5832',s.dX+s.dw/2+.05,0,s.front+.18,.04,H.h-.35,.9,-.35);
  inside(B,G,H,hx,hz,{bed:'mattress',blanket:'#5b5b5b',seat:'chair',radio:'#8a6b2b',extra:(G2,q)=>{G2.box('metal','#5d6166',q.x1-.4,0,q.z0+.45,.55,.3,.3);G2.box('metal','#c9332b',q.x1-.4,.3,q.z0+.45,.18,.12,.12);}},r);},
 /* Stinky Steve: wide and low, every wall draped in old blankets, pine air fresheners hung all over the doorway */
 blanket(B,G,H,hx,hz,r,api){const s=shell(B,H,hx,hz,{kinds:['card0','card2'],shift:1,seed:'steve',roofKind:'fabric',roofColour:'#6b4a7a'});
  const BL=['#7a3e6b','#3e6b7a','#8a7a3a','#4a7a3e','#7a4a3e','#5a5a8a'];for(let i=0;i<5;i++){const x=hx-H.hw/2+.35+i*(H.hw-.7)/4;if(Math.abs(x-s.dX)<s.dw/2+.1)continue;B.box('fabric',BL[i%6],x,.08,s.front+.02+(i%2)*.014,.75,H.h-.05,.03,0,0,(r()-.5)*.08);}
  for(const e of[-1,1])B.box('fabric',BL[(e+3)%6],hx+e*(H.hw/2+.02),.1,hz,.03,H.h-.1,H.hd-.3);
  B.box('fabric','#8a5a3a',hx,H.h+.08,hz,H.hw+.4,.06,H.hd+.4);for(let i=0;i<6;i++)B.box('fabric',BL[i%6],hx-H.hw/2-.18+i*(H.hw+.36)/5,H.h-.3,s.front+.2,.3,.38,.02,0,0,(r()-.5)*.2);
  /* air fresheners: little green trees on strings across the door */for(let i=0;i<7;i++){const x=s.dX-s.dw/2+.08+i*(s.dw-.16)/6,y=H.h-.55-(i%2)*.12;B.box('tape','#ffffff',x,y+.12,s.front+.08,.006,.2,.006);B.add('cone','plastic',['#2f9a3a','#e8d22a','#d0302a'][i%3],x,y-.14,s.front+.08,.11,.17,.02);}
  B.box('fabric','#4a2f2a',s.dX-s.dw/2+.15,.15,s.front+.06,.24,H.h-.5,.03);
  inside(B,G,H,hx,hz,{bed:'bag',blanket:'#7a3e6b',seat:'crate',radio:'#2b5a2b',extra:(G2,q)=>{for(let i=0;i<5;i++)G2.box('fabric',['#e8e3d0','#c9332b','#2f5d8a','#3a3a3a','#e3c45a'][i],q.hx-.3+i*.18,.03,q.z1-.3,.12,.03,.28,i*.6);}},r);},
 /* Crate Carl: walls of stacked wooden crates with cardboard behind, a plywood roof, crate steps */
 crate(B,G,H,hx,hz,r,api){const s=shell(B,H,hx,hz,{kinds:['card1','card0'],shift:3,seed:'carl',roofKind:'wood',roofColour:'#a88a5c'});
  const crate=(x,y,z,w,h,d)=>{B.box('wood','#9c7a4e',x,y,z,w,h,d);for(let k=1;k<4;k++)B.box('wood','#7d5f3a',x,y+k*h/4-.015,z+d/2+.006,w+.01,.03,.012);B.box('wood','#6d5232',x-w/2+.04,y,z+d/2+.008,.06,h,.014);B.box('wood','#6d5232',x+w/2-.04,y,z+d/2+.008,.06,h,.014);};
  for(let y=0;y<H.h-.2;y+=.56)for(let x=hx-H.hw/2+.3;x<hx+H.hw/2-.2;x+=.6){if(Math.abs(x-s.dX)<s.dw/2+.25&&y<H.h-.6)continue;crate(x,y,s.front+.07,.56,.54,.12);}
  for(let y=0;y<H.h-.2;y+=.56)for(let z=hz-H.hd/2+.3;z<hz+H.hd/2-.2;z+=.6){B.box('wood','#9c7a4e',hx+H.hw/2+.07,y,z,.12,.54,.56);B.box('wood','#9c7a4e',hx-H.hw/2-.07,y,z,.12,.54,.56);}
  B.box('wood','#8f7a52',hx,H.h+.08,hz,H.hw+.5,.04,H.hd+.4);api.pic(api.board(['FRAGILE','this side up'],{bg:'#c99a62',ink:'#a02a20',big:84,h:200}),hx-H.hw/2+.55,1.2,s.front+.15,.5,.24,0);
  B.box('wood','#9c7a4e',s.dX,0,s.front+.45,.6,.18,.4);
  inside(B,G,H,hx,hz,{bed:'mattress',blanket:'#3a5a7a',seat:'crate',radio:'#3c3c3c'},r);},
 /* Loitering Larry: a beach hut: striped cardboard, a green tarp roof, a beach umbrella over the door, flip-flops */
 beach(B,G,H,hx,hz,r,api){const s=shell(B,H,hx,hz,{colour:i=>['#e8e2d0','#4a8fc4','#e8e2d0','#e0603a'][i%4],kinds:['matte','card0'],panel:.5,seed:'larry',roofKind:'tarp',roofColour:'#3a8a4a'});
  B.add('wedge','tarp','#3f9a52',hx,H.h+.08,hz,H.hw+.4,.32,H.hd+.5,Math.PI);
  const ux=s.dX+s.dw/2+.6,uz=s.front+.75;B.cyl('metal','#e8e8e8',ux,0,uz,.04,2.3,.04);B.add('cone','tarp','#e0503a',ux,2.05,uz,1.7,.4,1.7);B.add('cone','tarp','#f2e6c8',ux,2.06,uz,1.5,.38,1.5,.4);
  for(const e of[-1,1])B.box('plastic','#2fa0c0',s.dX+e*.12,.005,s.front+.35,.11,.025,.26,e*.2);
  api.pic(api.board(["SURF'S UP"],{bg:'#f2d06a',ink:'#1f5a8a',big:96,h:170}),hx-H.hw/2+.7,1.45,s.front+.03,.7,.24,0);
  inside(B,G,H,hx,hz,{bed:'bag',blanket:'#e0603a',seat:'bucket',radio:'#e8e2d0',extra:(G2,q)=>{G2.box('plastic','#4a8fc4',q.x1-.45,0,q.z0+.4,.6,.38,.36);G2.box('plastic','#ffffff',q.x1-.45,.38,q.z0+.4,.62,.05,.38);}},r);},
 /* Cardboard Kevin: the finest: a gable roof, windows drawn on with marker, a tube chimney, a mailbox, a porch mat */
 manor(B,G,H,hx,hz,r,api){const s=shell(B,H,hx,hz,{kinds:['card0','card0','card1'],shift:0,seed:'kevin',roofKind:'card2',roofColour:'#9a6a3a'});
  const pitch=.62,run=H.hd/2+.25,rise=run*Math.tan(pitch);for(const e of[-1,1])B.box('card2','#8a5a30',hx,H.h+.08+rise/2-.04,hz+e*run/2,H.hw+.3,.06,run/Math.cos(pitch)+.05,0,e*pitch);
  for(const e of[-1,1]){const zz=e>0?s.front-.06:hz-H.hd/2+.06;for(let k=0;k<5;k++){const hh=rise*(1-k/5),ww=(H.hd+.1)*(1-k/5);B.box('card0','#c99a62',hx+(e<0?0:0),H.h+.08+k*rise/5,hz,H.hw-.02,rise/5,ww*.98);}break;}
  B.cyl('card1','#b98a55',hx+H.hw/2-.6,H.h+.2,hz-.4,.26,rise+.5,.26);B.cyl('metal','#555',hx+H.hw/2-.6,H.h+rise+.7,hz-.4,.3,.04,.3);
  for(const wx of[hx-H.hw/2+.55,s.dX+s.dw/2+.55]){if(wx>hx+H.hw/2-.3)continue;B.box('glassDark','#3a5a7a',wx,1.0,s.front+.015,.5,.5,.012);B.box('card2','#7a5030',wx,1.0,s.front+.02,.03,.5,.012);B.box('card2','#7a5030',wx,1.24,s.front+.02,.5,.03,.012);B.box('fabric','#c9332b',wx-.3,.95,s.front+.022,.08,.6,.01);B.box('fabric','#c9332b',wx+.3,.95,s.front+.022,.08,.6,.01);}
  const mx=s.dX-s.dw/2-.7,mz=s.front+.9;B.box('wood','#6e4b30',mx,0,mz,.06,1.0,.06);B.box('metal','#c9332b',mx,1.0,mz,.22,.2,.38);B.box('metal','#e8d22a',mx+.12,1.12,mz-.1,.02,.16,.04);api.pic(api.board(['K. CARDBOARD'],{bg:'#ffffff',ink:'#1b1b1b',big:70,h:120}),mx-.115,1.05,mz,.3,.08,-Math.PI/2);
  B.box('fabric','#8a3a2a',s.dX,.006,s.front+.45,.9,.02,.55);api.pic(api.board(['WELCOME'],{bg:'#8a3a2a',ink:'#e8d8b0',big:90,h:150}),s.dX,-.114,s.front+.45,.7,.3,0,-Math.PI/2);
  B.box('wood','#9c7a4e',s.dX,0,s.front+.95,1.0,.12,.32);
  inside(B,G,H,hx,hz,{bed:'mattress',blanket:'#2f5d8a',seat:'chair',radio:'#7a2a2a',extra:(G2,q)=>{api.pic(api.board(['HOME','sweet home'],{bg:'#f3ecd9',ink:'#7a2a2a',big:90,h:200}),q.hx,1.25,q.z0+.01,.6,.3,0,0,true);}},r);},
 /* Trashcan Tony: bin lids for shingles, two bins holding up the porch, a tin-can wind chime */
 cans(B,G,H,hx,hz,r,api){const s=shell(B,H,hx,hz,{kinds:['card1','card2'],shift:4,seed:'tony',roofColour:'#7a7a7a',roofKind:'metal'});
  for(let i=0;i<4;i++)for(let j=0;j<3;j++)B.cyl('metal',['#9aa0a5','#8a9095','#a8aeb3'][(i+j)%3],hx-H.hw/2+.4+i*(H.hw-.8)/3,H.h+.1+j*.03,hz-H.hd/2+.45+j*(H.hd-.9)/2,.62,.05,.62,0,(r()-.5)*.1,(r()-.5)*.1);
  for(const e of[-1,1]){const x=s.dX+e*(s.dw/2+.38);B.cyl('metal','#7f868c',x,0,s.front+.38,.5,.78,.5);B.cyl('metal','#9aa0a5',x,.78,s.front+.38,.56,.06,.56);B.cyl('metal','#5a6066',x,.84,s.front+.38,.12,.04,.12);}
  /* (the bins stand either side of the door: nothing across it) */
  for(let i=0;i<5;i++){const x=s.dX-.3+i*.15;B.box('tape','#cfcfcf',x,H.h-.65,s.front+.65,.004,.4,.004);B.cyl('metal',['#c9c9c9','#c9332b','#d8b84a'][i%3],x,H.h-.85,s.front+.65,.07,.12,.07);}
  inside(B,G,H,hx,hz,{bed:'bag',blanket:'#5a5a5a',seat:'bucket',radio:'#3c3c3c'},r);}
};
/* ---- the stands ---- */
/* every stand: the sealed boxes on show (each with a coloured stink sticker), the lantern, the stool, storage under */
function standCommon(B,G,S,sx,sz,r,api,P,o={}){const top=S.h,front=sx-S.dep/2;
 for(let i=0;i<3;i++){const z=sz-S.len/2+.35+i*.28,c=['#4fbf3a','#e8d22a','#9a4ad0'][i];G.box('card0','#b98a55',sx+.06,top,z,.2,.16,.2,(i-1)*.2);G.box('tape','#d8c9a3',sx+.06,top+.161,z,.21,.012,.05,(i-1)*.2);G.box('plastic',c,sx-.045,top+.05,z,.012,.07,.07,(i-1)*.2);}
 /* the lantern (lit while the stand is open) */const lz=sz+S.len/2-.28;G.cyl('metal','#2a2a2a',sx-.05,top,lz,.16,.03,.16);G.cyl('lamp','#fff3d0',sx-.05,top+.03,lz,.12,.2,.12);G.cyl('metal','#2a2a2a',sx-.05,top+.23,lz,.16,.03,.16);G.box('metal','#2a2a2a',sx-.05,top+.26,lz,.01,.08,.1);
 /* the stool behind */const px=sx+S.dep/2+.42;if(o.chair){B.box('plastic','#e8e8e2',px,.44,sz,.44,.04,.44);for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])B.box('plastic','#d8d8d2',px+a*.18,0,sz+b*.18,.04,.44,.04);B.box('plastic','#e8e8e2',px+.22,.46,sz,.04,.42,.44);}else{B.cyl('wood','#7a5a3c',px,.42,sz,.36,.05,.36);for(const[a,b]of[[-1,0],[1,0],[0,1]])B.box('wood','#5e4430',px+a*.12,0,sz+b*.12-(b?0:.05),.04,.43,.04);}
 /* the menu: paper on the counter, propped up toward the customer */api.pic(api.menuMat,front+.16,top+.005,sz-.1,.22,.29,-Math.PI/2,-.35);
 /* the hand-written name board on the front */if(!o.noSign)api.pic(api.board(o.sign,{bg:o.signBg||'#c99a62',ink:o.ink,big:84,small:42,h:210,card:true,doodle:true}),front-.03,o.signY??(top-.62),sz,Math.min(S.len-.15,1.3),.52,-Math.PI/2);
 /* storage: a box or a bin behind the counter */G.box('card1','#b98a55',sx+.05,0,sz+S.len/2-.25,.38,.3,.36);G.cyl('plastic','#3a6aa0',sx+.12,0,sz-S.len/2+.25,.3,.34,.3);}
const STAND={
 boxes(B,G,S,sx,sz,r,api,P){for(let i=0;i<3;i++)B.box(['card0','card1','card2'][i],CARD[i],sx,0,sz-S.len/2+(i+.5)*S.len/3,S.dep,S.h-.04,S.len/3+(i===1?.01:0));B.box('wood','#8a6a42',sx,S.h-.04,sz,S.dep+.08,.04,S.len+.08);tape(B,r,sx,sx,sx-S.dep/2-.002,.2,S.h-.2,0);standCommon(B,G,S,sx,sz,r,api,P,{sign:["BENNY'S BOXES",'finest stinks in town']});},
 lid(B,G,S,sx,sz,r,api,P){for(const e of[-1,1]){const z=sz+e*(S.len/2-.25);for(const y of[0,.32,.64])B.box('plastic','#2a5aa0',sx,y,z,S.dep-.04,.3,.42);}B.box('plastic','#2d6b3a',sx,.96,sz,S.dep,.06,S.len);B.box('plastic','#245a30',sx-S.dep/2+.02,.9,sz,.04,.1,S.len);standCommon(B,G,S,sx,sz,r,api,P,{sign:["DUMPSTER DAVE'S",'fresh from the bin'],signBg:'#e8e2d0'});},
 hood(B,G,S,sx,sz,r,api,P){for(const e of[-1,1]){const z=sz+e*(S.len/2-.3);for(let i=0;i<3;i++)B.cyl('rust','#1e1e1e',sx,i*.3,z,.56,.28,.56);}B.box('rust','#9c3a2a',sx,.9,sz,S.dep,.1,S.len,0,0,.02);B.box('metal','#c9ccd0',sx,.99,sz-S.len/2+.2,S.dep-.1,.02,.1);standCommon(B,G,S,sx,sz,r,api,P,{sign:["RUSTY RICK'S",'no refunds, ever'],signBg:'#d8d0c0',signY:.3});},
 ironing(B,G,S,sx,sz,r,api,P){B.box('card0','#c99a62',sx,0,sz,S.dep,.62,S.len);B.box('metal','#9aa0a5',sx,.62,sz,.04,.32,S.len*.6,0,.5);B.box('metal','#9aa0a5',sx,.62,sz,.04,.32,S.len*.6,0,-.5);B.box('fabric','#d8d0e8',sx,.94,sz,S.dep,.04,S.len);B.box('fabric','#b0a8c8',sx,.981,sz+S.len/2-.1,S.dep-.1,.011,.12);standCommon(B,G,S,sx,sz,r,api,P,{sign:['STINKY STEVE','smell the quality'],chair:true});},
 pallet(B,G,S,sx,sz,r,api,P){for(let i=0;i<7;i++){const y=i*.145;B.box('wood','#a88a5c',sx,y,sz,S.dep,.04,S.len);for(const z of[-1,0,1])B.box('wood','#8f7350',sx,y+.04,sz+z*(S.len/2-.07),S.dep,.1,.12);}B.box('wood','#b0926a',sx,S.h-.02,sz,S.dep+.04,.02,S.len+.04);standCommon(B,G,S,sx,sz,r,api,P,{sign:['CRATE CARL','imported stink'],signBg:'#c4a070'});},
 surf(B,G,S,sx,sz,r,api,P){for(const e of[-1,1])B.box('plastic',e<0?'#e8e2d0':'#d04a3a',sx,0,sz+e*(S.len/2-.28),S.dep,.92,.5);B.box('plastic','#f2d06a',sx,.92,sz,S.dep-.02,.08,S.len);B.box('plastic','#4a8fc4',sx,.995,sz,.08,.006,S.len-.1);standCommon(B,G,S,sx,sz,r,api,P,{sign:["LARRY'S",'just hanging around'],signBg:'#f2e6c8',chair:true});},
 lemonade(B,G,S,sx,sz,r,api,P){B.box('wood','#e8d8b8',sx,0,sz,S.dep,S.h-.05,S.len);B.box('wood','#c9a878',sx,S.h-.05,sz,S.dep+.1,.05,S.len+.1);for(const e of[-1,1])B.box('wood','#d8c8a8',sx-S.dep/2+.04,S.h,sz+e*(S.len/2-.02),.05,1.15,.05),B.box('wood','#d8c8a8',sx+S.dep/2-.04,S.h,sz+e*(S.len/2-.02),.05,1.15,.05);
  for(let i=0;i<6;i++)B.box('fabric',i%2?'#ffffff':'#e0503a',sx,S.h+1.15,sz-S.len/2+.04+(i+.5)*(S.len+.0)/6,S.dep+.25,.05,S.len/6+.01,0,0,.12);
  api.pic(api.board(['POOP','lemonade'],{bg:'#f6e27a',ink:'#c0392b',big:110,small:60,h:200,strike:1}),sx-S.dep/2-.04,S.h+.83,sz,1.1,.3,-Math.PI/2);
  standCommon(B,G,S,sx,sz,r,api,P,{sign:["KEVIN'S STAND",'est. this morning'],signBg:'#ffffff',ink:'#1b4a8a'});},
 door(B,G,S,sx,sz,r,api,P){for(const e of[-1,1]){const z=sz+e*(S.len/2-.3);B.cyl('metal','#7f868c',sx,0,z,.5,.88,.5);B.cyl('metal','#9aa0a5',sx,.88,z,.55,.04,.55);}B.box('wood','#6e8a6a',sx,.92,sz,S.dep,.06,S.len);B.box('metal','#c9a24e',sx-S.dep/2+.08,.98,sz+S.len/2-.18,.05,.012,.08);standCommon(B,G,S,sx,sz,r,api,P,{sign:['TRASHCAN TONY',"one man's trash..."],signBg:'#d8d8d0',signY:.25});}
};
root.CityPoopHomesLook={HOUSE,STAND,tape};
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLATDO City: the poop suppliers' alleys, the look (V18.3). Game only. Where everything stands and what is solid is
 * poop-alleys.js (shared with the host); this draws it: the two old brick buildings (windows, cornices, a shuttered shop on
 * the street, fire escapes, drainpipes, air-con boxes, back doors with lamps, pipes, meters and graffiti on the alley
 * side), the yard walls with coping and wire, the worn tarmac lane and the cracked concrete yard, the dumpster, the old
 * furniture where it is solid, bags, boxes, crates, newspapers, scrap and posters, a string of bulbs over the yard, and the
 * supplier's house and stand (city-poop-homes-look.js). Every alley is dressed differently (seeded by its key).
 * No new light sources (the four-lamp rule): lamps glow with emissive materials, the stand lamps only while it is open. */
(function(root){'use strict';
const PA=()=>root.CityPoopAlleys,K=()=>root.CityPoopKit,HL=()=>root.CityPoopHomesLook;
const BRICK=['#e8d0c4','#dcc0b0','#d0c4bc','#ecd4c0','#c8b8ae','#e0c8b8','#d4ccc4','#e8c8b0'],WALLB=['#d4bcb0','#c8b0a4','#c0b4ac','#dcc4b4','#b4a69c','#ccb8ac','#c4bcb4','#d8bca8'];
const SHOPS=['PAWN-O-RAMA','SUDZ LAUNDRY','VIDEO RENTALS','CHEAP KEYS','LUCKY NAILS','TV REPAIR','DISCOUNT RUGS','PHONE FIX'];
const TAGS=[['STINK',  '#7bd34a','#1d6a2a'],['NOSE CREW','#f2b134','#8a3a10'],['DUMP CITY','#4ab8f2','#123a6a'],['BOX KING','#f25a8a','#6a1240'],['NO SMELL NO SALE','#e8e84a','#5a5a10'],['RUSTY','#f28a3a','#6a2a10'],['SNIFF','#b48af2','#3a1a6a'],['CRATE GANG','#f2f2f2','#3a3a3a'],['ALLEY CATS','#6af2c8','#0a5a4a'],['TRASH TALK','#f2d24a','#6a4a0a']];
const POSTERS=['cat','gig','room'];
function uvBox(T,w,h,d,tile=[2,1]){const g=new T.BoxGeometry(w,h,d),uv=g.attributes.uv,S=[[d,h],[d,h],[w,d],[w,d],[w,h],[w,h]];for(let f=0;f<6;f++)for(let k=0;k<4;k++){const i=f*4+k;uv.setXY(i,uv.getX(i)*S[f][0]/tile[0],uv.getY(i)*S[f][1]/tile[1]);}uv.needsUpdate=true;return g;}
function buildAlley(scene,a){const T=scene.T,Kit=K(),site=a.site,pl=a.plan,P=pl.points,m=pl.m,W=site.W,D=site.D,hw=W/2,hd=D/2,t=.5,lx0=pl.lx0,lx1=pl.lx1,yx0=lx1,yx1=hw-t,yz0=-hd+t,yz1=hd-site.FB,r=Kit.rng(Kit.hash('alley:'+site.key)),idx=PA().SITES.indexOf(site);
 const rootG=new T.Group();rootG.name='poop-alley:'+site.key;rootG.position.set(site.x,a.y,site.z);rootG.rotation.y=PA().YAW[site.face];
 const outer=new T.Group(),detail=new T.Group(),inner=new T.Group();rootG.add(outer,detail,inner);
 const M=Kit.mats(T),B=new Kit.Batch(m),Dt=new Kit.Batch(m),G=new Kit.Batch(m);
 const pics=[];const api={board:(lines,o)=>Kit.texMat(T,Kit.boardTex(T,lines,o)),menuMat:Kit.texMat(T,Kit.menuTex(T,site.key)),pic:(mat,x,y,z,w,h,yaw=0,tilt=0,inn=false)=>{const p=Kit.picture(T,inn?inner:detail,mat,x,y,z,w,h,yaw,m,tilt);pics.push(p);return p;}};
 /* ---- the brick: the two buildings and the yard walls (one mesh each, bricks to scale) ---- */
 const brickMat=new T.MeshStandardMaterial({map:Kit.brickTex(T),color:BRICK[site.brick%8],roughness:.93}),wallMat=new T.MeshStandardMaterial({map:Kit.brickTex(T),color:WALLB[site.brick%8],roughness:.95});
 const solid=(mat,x0,x1,z0,z1,y0,y1,shadow=true)=>{const me=new T.Mesh(uvBox(T,x1-x0,y1-y0,z1-z0),mat);me.position.set((x0+x1)/2*m,(y0+y1)/2,(z0+z1)/2);me.castShadow=shadow;me.receiveShadow=true;outer.add(me);return me;};
 const HA=site.HA,HB=site.HB,WH=site.WH;
 solid(brickMat,-hw,lx0,-hd,hd,-.35,HA);solid(brickMat,lx1,hw,yz1,hd,-.35,HB);solid(wallMat,lx0-.01,hw,-hd,-hd+t,-.35,WH);solid(wallMat,hw-t,hw,yz0-.01,yz1+.01,-.35,WH);
 /* roofs: a tar cap a little proud of the walls, a cornice band, parapets, and something on top */
 const roof=(x0,x1,z0,z1,H,c)=>{B.box('matte','#3b3936',(x0+x1)/2,H-.02,(z0+z1)/2,x1-x0+.24,.16,z1-z0+.24);B.box('matte',c,(x0+x1)/2,H-.85,(z0+z1)/2,x1-x0+.16,.32,z1-z0+.16);
  for(const[ax,az,aw,ad]of[[(x0+x1)/2,z0+.1,x1-x0+.24,.2],[(x0+x1)/2,z1-.1,x1-x0+.24,.2],[x0+.1,(z0+z1)/2,.2,z1-z0-.16],[x1-.1,(z0+z1)/2,.2,z1-z0-.16]])B.box('matte','#8d8780',ax,H+.14,az,aw,.5,ad);};
 roof(-hw,lx0,-hd,hd,HA,'#9a8e82');roof(lx1,hw,yz1,hd,HB,'#958a7e');
 B.box('metal','#9aa0a5',(-hw+lx0)/2,HA+.14,-hd/3,1.6,.9,1.2);B.box('metal','#7d848a',(-hw+lx0)/2,HA+1.04,-hd/3,1.5,.05,1.1);if(idx%2===0){B.cyl('wood','#6e5a46',(-hw+lx0)/2+.6,HA+.54,hd/3,1.8,2.2,1.8);B.add('cone','matte','#4a4038',(-hw+lx0)/2+.6,HA+2.74,hd/3,1.95,.6,1.95);for(const e of[-1,1])B.box('metal','#3a3a3a',(-hw+lx0)/2+.6+e*.6,HA+.14,hd/3,.12,.4,.12);}
 B.box('matte','#7a6e64',(lx1+hw)/2+1.2,HB+.14,hd-FBh(site)/2,.7,1.4,.7);
 function FBh(s){return s.FB;}
 /* yard wall coping and (on some) wire on top */
 B.box('matte','#9a948c',(lx0+hw)/2,WH-.02,-hd+t/2,hw-lx0+.06,.1,t+.1);B.box('matte','#9a948c',hw-t/2,WH-.02,(yz0+yz1)/2,t+.1,.1,yz1-yz0+.12);
 if(idx%3!==1)for(const[a0,a1]of[[{x:lx0,z:-hd+t/2},{x:hw,z:-hd+t/2}],[{x:hw-t/2,z:yz0},{x:hw-t/2,z:yz1}]]){for(const yy of[WH+.25,WH+.4])Dt.bar('metal','#55595e',{x:a0.x,y:yy,z:a0.z},{x:a1.x,y:yy,z:a1.z},.012);const L=Math.hypot(a1.x-a0.x,a1.z-a0.z);for(let s=0;s<=L;s+=1.6)Dt.box('metal','#4a4e52',a0.x+(a1.x-a0.x)*s/L,WH+.08,a0.z+(a1.z-a0.z)*s/L,.04,.42,.04);}
 /* ---- windows and the ground floor on every face ---- */
 const F={aFront:{o:{x:-hw,z:hd},u:{x:1,z:0},n:{x:0,z:1},len:lx0+hw,H:HA},aBack:{o:{x:lx0,z:-hd},u:{x:-1,z:0},n:{x:0,z:-1},len:lx0+hw,H:HA},aOut:{o:{x:-hw,z:-hd},u:{x:0,z:1},n:{x:-1,z:0},len:D,H:HA},aLane:{o:{x:lx0,z:hd},u:{x:0,z:-1},n:{x:1,z:0},len:D-t,H:HA},
  bFront:{o:{x:lx1,z:hd},u:{x:1,z:0},n:{x:0,z:1},len:hw-lx1,H:HB},bOut:{o:{x:hw,z:hd},u:{x:0,z:-1},n:{x:1,z:0},len:hd-yz1,H:HB},bLane:{o:{x:lx1,z:yz1},u:{x:0,z:1},n:{x:-1,z:0},len:hd-yz1,H:HB},bYard:{o:{x:hw,z:yz1},u:{x:-1,z:0},n:{x:0,z:-1},len:hw-lx1,H:HB}};
 /* a box on a face: centred u along it, from height y, w along the face, h tall, sticking out by out (its depth dep, centred at out) */
 const on=(Bt,f,kind,c,u,y,w,h,out,dep)=>{const x=f.o.x+f.u.x*u+f.n.x*out,z=f.o.z+f.u.z*u+f.n.z*out,along=!!f.u.x;Bt.box(kind,c,x,y,z,along?w:dep,h,along?dep:w);};
 const pos=(f,u,out)=>({x:f.o.x+f.u.x*u+f.n.x*out,z:f.o.z+f.u.z*u+f.n.z*out});
 const yawOf=f=>Math.atan2(f.n.x,f.n.z);
 const windowAt=(f,u,y,w,h,style)=>{on(B,f,'glassDark',style==='lit'?'#4a4a3a':'#2c3440',u,y,w,h,.02,.04);on(B,f,'matte','#d8d0c0',u,y-.08,w+.2,.08,.06,.12);on(B,f,'matte','#c9c0b0',u,y+h,w+.16,.12,.04,.08);
  if(style==='bars')for(let k=0;k<=4;k++)on(Dt,f,'metal','#3a3d40',u-w/2+.06+k*(w-.12)/4,y,.025,h,.07,.025);
  if(style==='boards'){for(let k=0;k<3;k++){const yy=y+.12+k*h/3.2;on(Dt,f,'wood',['#b09a74','#a08a64','#c0aa84'][k],u,yy,w+.12,.2,.06,.025);}}};
 const grid=(f,first,floorH,style,skip=()=>false)=>{const n=Math.max(1,Math.floor((f.len-1.2)/2.6)),gap=f.len/n;for(let fl=first;1.0+fl*floorH+1.5<f.H-.7;fl++)for(let i=0;i<n;i++){const u=(i+.5)*gap;if(skip(u,fl))continue;const st=typeof style==='function'?style(i,fl):style;windowAt(f,u,1.0+fl*floorH,1.15,1.5,st);}};
 const FH=3.1;
 grid(F.aFront,1,FH,(i,fl)=>((i+fl+idx)%5===0?'boards':'plain'));grid(F.aOut,1,FH,'plain');grid(F.aBack,1,FH,'plain');grid(F.bFront,1,FH,(i,fl)=>((i*3+fl+idx)%7===0?'lit':'plain'));grid(F.bOut,1,FH,'plain');
 grid(F.aLane,1,FH,(i,fl)=>((i+fl)%3===0?'boards':'bars'),(u)=>u<2.2);grid(F.bLane,1,FH,'bars');grid(F.bYard,1,FH,(i,fl)=>((i+fl)%2?'bars':'boards'),(u)=>u<t+.6);
 /* the ground floor on the street: a shuttered shop in the left building, a door and a window in the front one */
 {const f=F.aFront,u=f.len/2,sw=Math.min(3.4,f.len-1.4);on(B,f,'metal','#8d9297',u,.0,sw,2.7,.06,.08);for(let k=0;k<18;k++)on(Dt,f,'metal','#6f757b',u,.15+k*.145,sw-.04,.025,.105,.012);on(B,f,'metal','#4a4f55',u,2.7,sw+.3,.3,.1,.16);
  on(B,f,'satin','#2b3e5a',u,3.0,sw+.4,.6,.08,.08);const sm=Kit.texMat(T,Kit.boardTex(T,[SHOPS[idx%8]],{bg:'#2b3e5a',ink:'#e8d8a8',big:80,h:120}));const p=pos(f,u,.13);api.pic(sm,p.x,3.03,p.z,sw+.2,.54,yawOf(f));
  const tg=TAGS[(idx+3)%TAGS.length];const pt=pos(f,u,.125);api.pic(Kit.texMat(T,Kit.tagTex(T,tg[0],tg[1],tg[2],idx*13+5),{alpha:true}),pt.x,.5,pt.z,sw*.8,sw*.3,yawOf(f));}
 {const f=F.bFront,u=Math.min(1.6,f.len*.3);on(B,f,'satin','#3a2a22',u,0,1.05,2.2,.04,.08);on(B,f,'matte','#d0c8b8',u,2.2,1.3,.14,.06,.12);on(B,f,'metal','#c9a24e',u+.38,1.0,.04,.12,.1,.04);
  const u2=f.len*.65;on(B,f,'glassDark','#26303a',u2,.75,Math.min(2.6,f.len*.4),1.6,.02,.04);on(B,f,'matte','#d0c8b8',u2,.62,Math.min(2.6,f.len*.4)+.2,.13,.06,.14);
  const pt=pos(f,u2,.06);api.pic(Kit.texMat(T,Kit.boardTex(T,['CLOSED'],{bg:'#e8e2d0',ink:'#a02a20',big:96,h:110})),pt.x,1.3,pt.z,.6,.18,yawOf(f));}
 /* ---- the alley side: fire escape, drainpipes, air-con boxes, back doors with lamps, pipes, meters ---- */
 const lane=F.aLane,laneB=F.bLane;
 if(HA>=8.5){const u0=hd-yz1+1.2+(idx%2)*.8,len=2.6;for(let fl=1;1+fl*FH+1<HA;fl++){const y=fl*FH+.35;on(Dt,lane,'metal','#2f3236',u0,y,len,.05,.45,.9);for(let k=0;k<=6;k++)on(Dt,lane,'metal','#2f3236',u0-len/2+k*len/6,y+.05,.03,.95,.88,.03);on(Dt,lane,'metal','#2f3236',u0,y+1.0,len,.04,.88,.04);for(const e of[-1,1])on(Dt,lane,'metal','#2f3236',u0+e*len/2,y+.05,.04,.95,.45,.9);
   if(1+(fl+1)*FH+1<HA){const a1=pos(lane,u0+len/2-.35,.3),a2=pos(lane,u0-len/2+.35,.3);Dt.bar('metal','#2f3236',{x:a1.x,y:y+.05,z:a1.z},{x:a2.x,y:y+FH,z:a2.z},.05);}}
  const a1=pos(lane,u0-len/2+.3,.5);for(const e of[-.18,.18])Dt.bar('metal','#2f3236',{x:a1.x,y:FH+.35,z:a1.z+e},{x:a1.x,y:2.45,z:a1.z+e},.035);for(let y=2.6;y<FH+.3;y+=.3)Dt.box('metal','#2f3236',a1.x,y,a1.z,.03,.03,.38);}
 const drain=(f,u,H)=>{const p=pos(f,u,.12);B.cyl('metal','#5a6066',p.x,0,p.z,.11,H-.2,.11);for(let y=.8;y<H-.5;y+=1.6)on(B,f,'metal','#4a4f55',u,y,.16,.05,.06,.12);const q=pos(f,u,.2);B.box('metal','#5a6066',q.x,0,q.z,.12,.18,.24);};
 drain(lane,.7,HA);drain(laneB,laneB.len-.6,HB);drain(F.bYard,F.bYard.len-.9-(idx%3)*.5,HB);
 for(let k=0;k<2+(idx%2);k++){const f=k%2?laneB:lane,u=f===lane?f.len*.25+k*1.7:.9+k*.4;if(u>f.len-.8)continue;on(B,f,'metal','#b8bcc0',u,2.65+.3*(k%2),.75,.5,.3,.55);for(let s=0;s<4;s++)on(Dt,f,'metal','#6a6e72',u-.25+s*.17,2.7+.3*(k%2),.03,.4,.58,.02);const st=pos(f,u,.03);Dt.box('flat','#3a3632',st.x,0,st.z,.5,.002,.5);}
 const backDoor=(f,u)=>{on(B,f,'metal','#4a5560',u,0,1.0,2.15,.03,.06);on(B,f,'matte','#8a8a88',u,2.15,1.2,.1,.05,.1);on(Dt,f,'metal','#c9c9c9',u+.38,1.0,.04,.2,.08,.04);on(B,f,'metal','#2a2a2a',u,2.3,.22,.14,.12,.18);on(Dt,f,'wallLamp','#fff1d0',u,2.25,.16,.06,.16,.14);};
 const laneDoor=hd-yz1+.3+(idx%3)*.6;backDoor(lane,laneDoor);if(idx%2)backDoor(F.bYard,F.bYard.len-2.2);
 {const a1=pos(lane,.2,.18),a2=pos(lane,lane.len-.4,.18);Dt.bar('metal','#6a6e72',{x:a1.x,y:2.55,z:a1.z},{x:a2.x,y:2.55,z:a2.z},.09,'cyl8');}
 {const u=lane.len-1.8,p=pos(lane,u,.14);on(B,lane,'metal','#8a9095',u,1.1,.6,.8,.12,.24);Dt.bar('metal','#5a5e62',{x:p.x,y:1.9,z:p.z},{x:p.x,y:2.55,z:p.z},.05);on(Dt,lane,'plastic','#e8d22a',u,1.6,.12,.12,.25,.01);}
 {const u=laneB.len*.5,p=pos(laneB,u,.12);on(B,laneB,'metal','#c9a24e',u,.6,.32,.38,.12,.2);Dt.bar('metal','#c9a24e',{x:p.x,y:0,z:p.z},{x:p.x,y:.6,z:p.z},.05,'cyl8');}
 /* graffiti and posters on the alley walls and the yard walls */
 const tagOn=(f,u,y,w,k)=>{const tg=TAGS[k%TAGS.length],p=pos(f,u,.035);api.pic(Kit.texMat(T,Kit.tagTex(T,tg[0],tg[1],tg[2],k*31+idx),{alpha:true}),p.x,y,p.z,w,w*.375,yawOf(f));};
 /* V19.9: graffiti keeps clear of the doors, pipes and meter boxes on its wall (a back door stood over a tag's first letter) */const freeU=(len,w,pref,spans)=>{const ok=u=>u-w/2>=.3&&u+w/2<=len-.3&&spans.every(([a,b])=>u+w/2<=a||u-w/2>=b);if(ok(pref))return pref;let best=null;for(const c of[.3+w/2,len-.3-w/2,...spans.flatMap(([a,b])=>[a-w/2-.01,b+w/2+.01])])if(ok(c)&&(best===null||Math.abs(c-pref)<Math.abs(best-pref)))best=c;return best;};
  const tagFit=(f,pref,y,w,k,spans)=>{for(const ww of[w,w*.8,w*.65]){const u=freeU(f.len,ww,pref,spans);if(u!==null){tagOn(f,u,y,ww,k);return;}}};
  tagFit(lane,lane.len*.62,.45,3.0,idx,[[.5,.9],[laneDoor-.65,laneDoor+.65],[lane.len-2.25,lane.len-1.35]]);tagFit(laneB,laneB.len*.45,.7,2.4,idx+4,[[laneB.len*.5-.3,laneB.len*.5+.3],[laneB.len-.8,laneB.len-.4]]);
 {const f={o:{x:hw-t,z:yz1},u:{x:0,z:-1},n:{x:-1,z:0},len:yz1-yz0};tagOn(f,f.len*.5,.8,2.0,idx+7);}
 {const f={o:{x:lx0,z:-hd+t},u:{x:1,z:0},n:{x:0,z:1},len:hw-t-lx0};tagOn(f,1.8,.6,2.2,idx+2);}
 for(let k=0;k<2;k++){const f=k?laneB:lane,u=k?laneB.len*.8:lane.len*.4+.5,p=pos(f,u,.03);api.pic(Kit.texMat(T,Kit.posterTex(T,POSTERS[(idx+k)%3])),p.x,1.3,p.z,.42,.56,yawOf(f));}
 /* ---- the floors: worn tarmac in the lane, cracked concrete in the yard ---- */
 const floorMat=k=>new T.MeshStandardMaterial({map:Kit.groundTex(T,k),roughness:.96,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
 /* a flat surface (no edges to see from inside the yard), the picture to scale */const floor=(mat,x0,x1,z0,z1,tile)=>{const g=new T.PlaneGeometry(x1-x0,z1-z0).rotateX(-Math.PI/2),uv=g.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(x1-x0)/tile,uv.getY(i)*(z1-z0)/tile);uv.needsUpdate=true;const me=new T.Mesh(g,mat);me.position.set((x0+x1)/2*m,0,(z0+z1)/2);me.receiveShadow=true;outer.add(me);};
 /* the floors stop 1 cm short of every wall */const laneM=floorMat('lane'),yardM=floorMat('yard'),g=.01;floor(laneM,lx0+g,lx1-g,yz1,hd,4);floor(laneM,lx0+g,lx1,-hd+t+g,yz1,4);floor(yardM,yx0,yx1-g,yz0+g,yz1-g,4);
 /* a gutter down the lane's middle */Dt.box('flat','#2e2f31',(lx0+lx1)/2,0,0,.18,.004,D-1.2);
 /* ---- the solid things of the plan: the dumpster, the old furniture ---- */
 for(const p of pl.parts){if(!p.dumpster&&!p.furn)continue;const x=p.x*m,z=p.z;furniture(B,Dt,p.dumpster?'dumpster':p.furn,x,z,p.w,p.d,p.h,r,idx);}
 /* ---- what lies about: bags, boxes, crates, newspapers, scrap ---- */
 const dmp=pl.parts.find(p=>p.dumpster);const bagsAt=(x,z,n)=>{for(let i=0;i<n;i++){const s=.45+r()*.25;Dt.ball('satin',['#1e1f22','#2a3a2a','#2b2b33','#3a3a2a'][i%4],x+(r()-.5)*.8,0,z+(r()-.5)*.9,s,s*.8,s,r()*6);Dt.box('satin','#1e1f22',x+(r()-.5)*.6,s*.75,z+(r()-.5)*.6,.08,.12,.08);}};
 bagsAt(lx0+.45,dmp.z+1.4,3+(idx%3));bagsAt(lx0+.5,-hd+t+.6,2+(idx%2));bagsAt(yx0+.5,yz1-.5,2);
 const boxPile=(x,z,n)=>{let y=0;for(let i=0;i<n;i++){const w=.4+r()*.35,h=.25+r()*.3;Dt.box(['card0','card1','card2'][i%3],'#ffffff',x+(r()-.5)*.15,y,z+(r()-.5)*.15,w,h,w*.9,r()*.6-.3);y+=h;if(y>1.1)break;}};
 boxPile(lx1-.35,hd-2.2-(idx%2),3);boxPile(lx0+.4,-hd+t+1.6,2);boxPile(yx0+2.6,yz1-.45,2);
 if(idx%2===0){Dt.box('wood','#a88a5c',lx1-.12,0,1.2,.1,1.2,1.0,0,0,-.12);Dt.box('wood','#987a4c',lx1-.18,0,1.3,.1,1.15,1.0,0,0,-.18);}else{Dt.box('rust','#7a5a40',lx1-.15,0,.6,.04,1.6,1.1,0,0,-.1);Dt.box('metal','#8a9095',lx1-.25,0,.9,.04,1.4,.9,0,0,-.16);}
 for(let i=0;i<3+(idx%3);i++){const nm=Kit.texMat(T,Kit.paperTex(T),{offset:true}),x=lx0+.5+r()*(lx1-lx0-1),z=-hd+1.5+r()*(D-3);api.pic(nm,x,-.138,z,.42,.3,r()*6,-Math.PI/2);}
 if(idx%3===2){Dt.cyl('metal','#3a3a3a',(lx0+lx1)/2+.6,0,-hd+t+.7,.62,.04,.62,0,Math.PI/2*0);}
 /* a string of bulbs over the yard, zig-zag from the front building to the back wall */
 {const zs=[yz1-.05,yz0+.05],y0=2.75,y1=WH-.15,n=4;let prev=null;for(let k=0;k<=n;k++){const x=yx0+.6+k*(yx1-yx0-1.2)/n,z=k%2?zs[1]:zs[0],y=k%2?y1:y0,pt={x,y,z};if(prev){Dt.bar('matte','#1e1e1e',prev,pt,.012);const L=Math.hypot(pt.x-prev.x,pt.z-prev.z),c=Math.max(2,Math.round(L/.7));for(let s=1;s<c;s++){const f=s/c,sag=Math.sin(f*Math.PI)*.25;Dt.ball('bulbs',['#fff0c0','#ffd0a0','#ffe8b0'][s%3],prev.x+(pt.x-prev.x)*f,prev.y+(pt.y-prev.y)*f-sag-.07,prev.z+(pt.z-prev.z)*f,.07,.09,.07);}}prev=pt;}}
 /* ---- the house and the stand ---- */
 const H=pl.house,hx=P.house.x*m,hz=P.house.z,S=pl.stand,sx=P.stand.x*m,sz=P.stand.z;
 try{HL().HOUSE[H.kind](B,G,H,hx,hz,r,api);}catch(e){console.warn('poop house',site.key,e);}
 try{HL().STAND[S.kind](B,Dt,S,sx,sz,r,api,P);}catch(e){console.warn('poop stand',site.key,e);}
 B.build(T,outer,M,{shadow:true});Dt.build(T,detail,M,{shadow:false});G.build(T,inner,M,{shadow:false});
 /* two ordinary lamps for the game's lamp pool (it lights the nearest few; never a light of our own): the stand's lantern while it is open, the bulbs over the yard after dark */
 /* V22.4: brighter and further */const lampL=new T.PointLight('#ffc27a',0,10,1.6);lampL.position.set(P.lantern.x,(P.lantern.y||1)+.3,P.lantern.z);const yardL=new T.PointLight('#ffe2b0',0,17,1.4);yardL.position.set((P.yard.x0+P.yard.x1)/2,2.7,(P.yard.z0+P.yard.z1)/2);rootG.add(lampL,yardL);
 scene.environment.add(rootG);
 return{key:site.key,root:rootG,outer,detail,inner,x:site.x,z:site.z,lampL,yardL};}
/* the old furniture and junk, drawn to fill the solid box exactly (x,z centre; w across, d deep, h tall) */
function furniture(B,D,kind,x,z,w,d,h,r,idx){const front=z+d/2;
 switch(kind){
  case'dumpster':{const c=['#2d6b3a','#2a5aa0','#5a6a30','#3a4a5a'][idx%4];B.box('metal',c,x,.12,z,w,h-.22,d);B.box('metal',c,x,h-.1,z,w+.06,.06,d+.06);B.box('plastic','#1e2a1e',x-w/2+.01,h-.08,z,w*.5,.08,d+.04,0,0,.18);for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]]){B.cyl('plastic','#1a1a1a',x+a*(w/2-.12),0,z+b*(d/2-.15),.14,.12,.14,0,0,Math.PI/2);}
   B.box('metal','#c9c9c9',x,h*.55,z+(d/2+.01)*(x>0?1:1),.6,.14,.012);B.box('metal','#4a4f55',x-w/2-.04,h*.4,z,.04,.06,d*.7);break;}
  case'sofa':{const c=['#6b3a3a','#3a5a6b','#5a6b3a','#6b5a3a'][idx%4];B.box('fabric',c,x,.1,z,w,.36,d);B.box('fabric',c,x,.1,z-d/2+.12,w,h-.1,.24);for(const e of[-1,1])B.box('fabric',c,x+e*(w/2-.11),.1,z,.22,.62,d);B.box('fabric','#8a7a6a',x-.4,.46,z+.06,.85,.12,d-.3);B.box('fabric','#7a6a5a',x+.45,.46,z+.06,.8,.11,d-.32,0,0,.05);for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])B.box('wood','#3a2a1e',x+a*(w/2-.08),0,z+b*(d/2-.08),.08,.1,.08);D.box('fabric','#c9b9a0',x-.5,.58,z-.12,.35,.3,.12,.3,-.3);break;}
  case'armchair':{const c=['#7a5a3a','#5a3a5a','#3a5a4a'][idx%3];B.box('fabric',c,x,.1,z,w,.36,d);B.box('fabric',c,x,.1,z-d/2+.12,w,h-.1,.24);for(const e of[-1,1])B.box('fabric',c,x+e*(w/2-.1),.1,z,.2,.6,d);B.box('fabric','#8a7a6a',x,.46,z+.06,w-.4,.12,d-.3);for(const[a,b]of[[-1,-1],[1,-1],[-1,1],[1,1]])B.box('wood','#3a2a1e',x+a*(w/2-.08),0,z+b*(d/2-.08),.08,.1,.08);break;}
  case'crates':{let y=0;const n=Math.max(1,Math.round(h/.42));for(let i=0;i<n;i++){const hh=h/n;B.box('wood','#9c7a4e',x,y,z,w,hh-.01,d,i%2?.06:0);for(let k=1;k<3;k++)B.box('wood','#7d5f3a',x,y+k*hh/3,z+d/2+.006,w-.04,.04,.012,i%2?.06:0);y+=hh;}break;}
  case'boxes':{let y=0;const n=Math.max(1,Math.round(h/.35));for(let i=0;i<n;i++){const hh=h/n;B.box(['card0','card1','card2'][i%3],'#ffffff',x+(i%2?.04:-.03),y,z,w-(i%2)*.06,hh,d-(i%2)*.05,(i%2?.08:-.05));B.box('tape','#d8c9a3',x,y+hh-.004,z,.07,.012,d-(i%2)*.05+.01,(i%2?.08:-.05));y+=hh;}break;}
  case'fridge':{B.box('satin','#d8d4c8',x,0,z,w,h,d);B.box('satin','#c8c4b8',x,h*.62,z+d/2+.005,w-.04,.012,.012);B.box('metal','#9aa0a5',x+w/2-.08,h*.66,z+d/2+.02,.03,.28,.03);B.box('metal','#9aa0a5',x+w/2-.08,h*.3,z+d/2+.02,.03,.3,.03);break;}
  case'tires':{const n=Math.max(1,Math.round(h/.26));for(let i=0;i<n;i++){B.cyl('rust','#1c1c1c',x+(i%2?.03:-.02),i*h/n,z,w,h/n-.01,d);B.cyl('metal','#3a3a3a',x+(i%2?.03:-.02),i*h/n+.01,z,w*.45,h/n-.005,d*.45);}break;}
  case'carseat':{B.box('wood','#5a4a3a',x,0,z,w,.18,d);B.box('fabric','#2a2a30',x,.18,z,w,.26,d);B.box('fabric','#2a2a30',x,.18,z-d/2+.1,w,h-.18,.2,0,-.12);for(let i=0;i<4;i++)B.box('fabric','#3a3a42',x-w/2+.2+i*(w-.4)/3,.44,z+.05,.04,.012,d-.2);break;}
  case'drum':{B.cyl('rust','#3a5a8a',x,0,z,w,h,d);for(const y of[.25,.6])B.cyl('rust','#2a4a7a',x,y*h,z,w+.02,.04,d+.02);B.cyl('rust','#2a3a5a',x,h,z,w-.02,.012,d-.02);break;}
  case'hood':{B.box('rust','#8a2a22',x,0,z,w,h,d,0,-.12);B.box('rust','#6a1a12',x,h*.4,z+d/2,w-.1,.05,.03,0,-.12);break;}
  case'basket':{B.box('plastic','#3a8aa0',x,0,z,w,h,d);for(let i=0;i<4;i++)D.box('fabric',['#e8e3d0','#c9332b','#2f5d8a','#e3c45a'][i],x-.18+i*.12,h-.02,z,.14,.1,.3,i);D.bar('matte','#d0d0d0',{x:x-1.2,y:2.0,z:z+.3},{x:x+2.4,y:2.0,z:z+.3},.01);for(let i=0;i<7;i++)D.box('fabric',['#e8e3d0','#c9332b','#2f5d8a','#e3c45a','#3a3a3a','#7a3e6b','#ffffff'][i],x-1.0+i*.5,1.66,z+.3,.18,.32,.02);break;}
  case'pallet':{for(let i=0;i<3;i++){const y=i*h/3;B.box('wood','#a88a5c',x,y,z,w,.03,d);for(const e of[-1,0,1])B.box('wood','#8f7350',x+e*(w/2-.06),y+.03,z,.1,h/3-.04,d);}B.box('wood','#b0926a',x,h-.03,z,w,.03,d);D.box('fabric','#7a4a3a',x-.3,h,z,.4,.08,.4);break;}
  case'deckchair':{B.box('wood','#c9a878',x,0,z,w,.05,d);for(const e of[-1,1]){B.box('wood','#a88858',x+e*(w/2-.03),0,z,.04,.42,d,0,0);}B.box('fabric','#2fa0c0',x,.36,z+.1,w-.08,.03,d*.7,0,.32);B.box('fabric','#2fa0c0',x,.36,z-d/2+.15,w-.08,h-.36,.04,0,-.5);break;}
  case'cooler':{B.box('plastic','#d04a3a',x,0,z,w,h-.06,d);B.box('plastic','#ffffff',x,h-.06,z,w+.02,.06,d+.02);B.box('plastic','#e8e8e8',x,h,z,.32,.03,.06);break;}
  case'surfboard':{B.box('plastic','#f2d06a',x,0,z,w,h,d*.5,0,-.12);B.box('plastic','#4a8fc4',x,0,z+.005,w*.2,h,d*.52,0,-.12);break;}
  case'table':{B.box('wood','#9c7a4e',x,0,z,w,h,d);B.box('wood','#b08a5e',x,h-.03,z,w+.06,.03,d+.06);D.cyl('metal','#c9c9c9',x+.2,h,z,.08,.11,.08);D.box('card1','#b98a55',x-.25,h,z,.24,.06,.18);break;}
  case'tv':{B.box('satin','#2a2a2a',x,0,z,w,h-.05,d);B.box('screen','#1a2a3a',x,.18,z+d/2+.006,w-.14,h-.4,.012);B.cyl('metal','#9a9a9a',x+.2,h-.05,z,.02,.4,.02,0,.3);B.cyl('metal','#9a9a9a',x-.2,h-.05,z,.02,.4,.02,0,-.3,.3);break;}
  case'can':{B.cyl('metal','#7f868c',x,0,z,w,h-.06,d);for(const y of[.25,.55])B.cyl('metal','#6a7076',x,y*h,z,w+.02,.03,d+.02);B.cyl('metal','#9aa0a5',x,h-.06,z,w+.06,.06,d+.06);B.cyl('metal','#5a6066',x,h,z,.14,.04,.14);break;}
  default:B.box('wood','#9c7a4e',x,0,z,w,h,d);}}
let built=null;
function build(scene){dispose();const w=scene.world||scene.sim?.world;if(!w?.alleys||!PA()||!K()||!HL())return;built=w.alleys.map(a=>{try{return buildAlley(scene,a);}catch(e){console.warn('poop alley look',a.key,e);return null;}}).filter(Boolean);}
function dispose(){if(!built)return;for(const b of built)b.root.removeFromParent();built=null;}
/* every frame: what is drawn by distance, and the lamps by the hour (the stand lamps only while selling, 9 PM to 6 AM) */
function draw(scene,sim){if(!built)return;const cam=scene.camera?.position,hour=((((sim?.dayTime??sim?.profile?.world?.time??.34)%1)+1)%1)*24,open=hour>=21||hour<6,dark=hour<6.4||hour>=19.4,M=K().mats(scene.T);
 M.lamp.emissiveIntensity=open?1.7:.03;M.wallLamp.emissiveIntensity=dark?1.3:.04;M.bulbs.emissiveIntensity=dark?2.6:.04;M.inLamp.emissiveIntensity=dark?1.25:.45;M.screen.emissiveIntensity=dark?.5:.1;
 for(const L of built){const d=cam?Math.hypot(cam.x-L.x,cam.z-L.z):0;L.root.visible=d<1100;L.detail.visible=d<170;L.inner.visible=d<75;/* V22.4: the yard and the stand are well lit after dark */L.lampL.intensity=open&&d<160?3.0:0;L.yardL.intensity=dark&&d<160?2.6:0;}}
root.CityPoopAlleysLook={build,draw,dispose};
})(typeof globalThis!=='undefined'?globalThis:this);
/* V17.7: the bank robbery as you see and hear it (game page only; the rules are in city-bank-robbery.js, shared with the host):
 * - the robbery panel (bank, stage, register and vault cash, the vault challenge, total, the police countdown), top right
 *   under the money and stars, hidden behind the phone; smaller on phones;
 * - the vault's cash: stacks on the shelves and the table in sections that empty one by one as they are taken;
 * - "EMPTY" over each emptied drawer; a few notes flying from a drawer or shelf into the hands of whoever took them, and the
 *   player's own reaching move;
 * - sounds: the alarm when a robbery starts, a siren when the police respond, the vault door's heavy groan, the notes.
 * The vault door's swing is drawn by city-banks-look.js (it owns the door). */
(function(root){'use strict';
const B=()=>root.CityBanks,C=()=>root.CityBankConfig,R=()=>root.CityBankRob;
const money=n=>'$'+Math.round(Math.max(0,n)).toLocaleString('en-US');
/* ---- sounds: a small synth of its own (like the sticky bomb's beep) ---- */
let ac=null;function ctx(){try{const AC=root.AudioContext||root.webkitAudioContext;if(!AC)return null;ac=ac||new AC();if(ac.state==='suspended')ac.resume();return ac;}catch(e){return null;}}
function tone(f0,f1,len,type,vol,delay=0){const c=ctx();if(!c||!(vol>0))return;const t=c.currentTime+delay,o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.linearRampToValueAtTime(f1,t+len);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.02);g.gain.setValueAtTime(vol,t+len*.7);g.gain.linearRampToValueAtTime(0,t+len);o.connect(g);g.connect(c.destination);o.start(t);o.stop(t+len+.05);}
const SOUND={
 alarm:v=>{for(let i=0;i<6;i++){tone(960,960,.16,'square',.05*v,i*.34);tone(720,720,.16,'square',.05*v,i*.34+.17);}},
 police:v=>{for(let i=0;i<3;i++){tone(620,1180,.55,'sawtooth',.035*v,i*1.1);tone(1180,620,.55,'sawtooth',.035*v,i*1.1+.55);}},
 vault:v=>{tone(70,42,2.4,'sawtooth',.09*v,.15);tone(140,90,2.2,'triangle',.06*v,.2);tone(55,40,.6,'square',.07*v,2.4);},
 hold:v=>{tone(300,200,.25,'triangle',.06*v);},
 cash:v=>{for(let i=0;i<5;i++)tone(2400+i*130,2000,.05,'triangle',.025*v,i*.045);}};
function play(name,at,sim){const p=sim?.player;const d=at&&p?Math.hypot(at.x-p.x,at.z-p.z):0,v=Math.max(0,1-d/90);if(v>0)SOUND[name]?.(v);}
/* ---- the panel ---- */
let el=null,shown=null,disp={},meKey=null,meAt=0;
function css(){if(document.getElementById('cityBankRobCss'))return;const s=document.createElement('style');s.id='cityBankRobCss';s.textContent=
'#cityBankRob{position:absolute;top:104px;right:30px;width:256px;box-sizing:border-box;padding:11px 13px 12px;border-radius:12px;background:rgba(12,16,22,.9);border:1px solid rgba(255,255,255,.12);box-shadow:0 6px 22px rgba(0,0,0,.35);color:#f4f6f8;font-size:13px;line-height:1.35;pointer-events:none;z-index:3;transition:opacity .25s,transform .25s;opacity:0;transform:translateY(-6px)}'+
'#cityBankRob.show{opacity:1;transform:none}#cityBankRob .br-name{font-weight:800;letter-spacing:.06em;text-transform:uppercase;font-size:12.5px}#cityBankRob .br-stage{font-size:12px;color:#ffcf6a;margin:2px 0 8px}#cityBankRob .br-stage.police{color:#ff6b6b}#cityBankRob .br-stage.calm{color:#9fd3ff}'+
'#cityBankRob .br-row{display:flex;justify-content:space-between;gap:8px;margin:3px 0}#cityBankRob .br-row span:first-child{color:#b9c2cc}#cityBankRob .br-row b{font-weight:700;font-variant-numeric:tabular-nums}#cityBankRob .br-row b.done{color:#7fe08a}'+
'#cityBankRob .br-cd{margin-top:9px;padding-top:8px;border-top:1px solid rgba(255,255,255,.12);display:flex;justify-content:space-between;align-items:baseline}#cityBankRob .br-cd span{font-size:11px;letter-spacing:.08em;color:#b9c2cc;text-transform:uppercase}#cityBankRob .br-cd b{font-size:24px;font-weight:800;font-variant-numeric:tabular-nums}#cityBankRob .br-cd b.low{color:#ff6b6b}'+
'#cityRoot.city-mobile #cityBankRob{top:118px;right:10px;width:196px;padding:8px 10px;font-size:11px}#cityRoot.city-mobile #cityBankRob .br-cd b{font-size:19px}@media (max-width:640px){#cityBankRob{top:118px;right:10px;width:196px;padding:8px 10px;font-size:11px}#cityBankRob .br-cd b{font-size:19px}}';document.head.appendChild(s);}
function ensure(){if(el&&el.isConnected)return el;const hud=document.getElementById('cityHud');if(!hud)return null;css();el=document.createElement('div');el.id='cityBankRob';el.setAttribute('role','status');el.setAttribute('aria-live','polite');hud.appendChild(el);return el;}
const ease=(k,v,t,dt)=>{const now=disp[k]??v;const next=Math.abs(t-now)<1?t:now+(t-now)*Math.min(1,dt*7);disp[k]=next;return next;};
function panel(sim,dt){const box=ensure();if(!box)return;const R0=R();/* online the sticky bombs are counted under your room name (the host's key for you) */if(sim.onlineRoom&&(!meKey||performance.now()-meAt>3000)){meAt=performance.now();try{meKey=root.PlatdoFriends?.getState?.()?.social?.me?.code||null;}catch(e){meKey=null;}}const data=R0?.panel?.(sim,sim.onlineRoom?meKey||undefined:undefined);const phone=document.getElementById('cityPhone'),phoneOpen=!!(phone&&phone.offsetParent!==null);
 if(!data||phoneOpen||document.getElementById('cityHud')?.hidden){if(shown){box.classList.remove('show');shown=null;}return;}
 const key=data.bank+data.state;if(shown!==key){disp={};shown=key;}
 const reg=ease('reg',0,data.regTaken,dt),vault=ease('vault',0,data.vaultTaken,dt),got=ease('got',0,data.got,dt);
 let stage,cls='',rows='';
 if(data.state==='active'){stage=data.police?'Police response active':data.vaultState==='open'?(data.vaultTaken>=data.vault?'Vault emptied':'Vault opened'):data.bombs>0?'Vault challenge in progress':'Robbery in progress';cls=data.police?'police':'';
  rows+='<div class="br-row"><span>Register cash</span><b class="'+(data.regTaken>=data.register?'done':'')+'">'+money(reg)+' / '+money(data.register)+'</b></div>';
  rows+='<div class="br-row"><span>Vault cash</span><b class="'+(data.vaultTaken>=data.vault?'done':'')+'">'+money(vault)+' / '+money(data.vault)+'</b></div>';
  rows+='<div class="br-row"><span>Vault challenge</span><b class="'+(data.vaultState==='open'?'done':'')+'">'+(data.vaultState==='open'?(data.vaultTaken>=data.vault?'VAULT EMPTY':'VAULT OPEN'):'Sticky bombs: '+data.bombs+'/'+data.need)+'</b></div>';
  rows+='<div class="br-row"><span>Total collected</span><b>'+money(got)+'</b></div>';
  rows+='<div class="br-cd"><span>'+(data.police?'Police':'Police response')+'</span><b class="'+(data.police||data.cd<30?'low':'')+'">'+(data.police?'NOW':C().countdownText(data.cd))+'</b></div>';}
 else{stage='Bank temporarily unavailable';cls='calm';rows='<div class="br-row"><span>Recovering from a recent robbery</span></div>';}
 box.innerHTML='<div class="br-name">'+data.name+'</div><div class="br-stage '+cls+'">'+stage+'</div>'+rows;box.classList.add('show');}
/* ---- the vault cash and the drawer labels ---- */
const made={};let mats=null;
function materials(T){if(mats)return mats;mats={note:new T.MeshStandardMaterial({color:'#7d9a68',roughness:.85,metalness:0}),band:new T.MeshStandardMaterial({color:'#efe7cc',roughness:.7,metalness:0}),flyNote:new T.MeshStandardMaterial({color:'#7fa067',roughness:.8,metalness:0,side:T.DoubleSide})};return mats;}
function emptyTex(T){if(mats.empty)return mats.empty;const c=document.createElement('canvas');c.width=256;c.height=96;const g=c.getContext('2d');g.fillStyle='rgba(120,12,12,.92)';g.beginPath();g.roundRect?g.roundRect(4,4,248,88,16):g.rect(4,4,248,88);g.fill();g.fillStyle='#fff';g.font='bold 38px system-ui,Segoe UI,Arial';g.textAlign='center';g.textBaseline='middle';g.fillText('EMPTY',128,50);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace||t.colorSpace;mats.empty=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:T.DoubleSide});return mats.empty;}
function buildBank(scene,b){const T=scene.T,M=materials(T),site=b.site,a0=B().toWorld(site,0,0),a1=B().toWorld(site,0,1),face=Math.atan2(a1.x-a0.x,a1.z-a0.z),y0=b.service.y,secs=R().sections(b.id),stacks=[];
 const rot=(lx,lz)=>B().toWorld(site,lx,lz);
 secs.forEach((s,si)=>{if(s.kind==='shelf'){const n=Math.max(2,Math.floor(s.len/.55)),ax=s.along==='x';for(let lv=0;lv<3;lv++)for(let i=0;i<n;i++){const f=(i+.5)/n-.5,lx=s.x+(ax?f*s.len:0),lz=s.z+(ax?0:f*s.len),h=.12+(((i+lv*3+si)*7)%5)*.035;stacks.push({si,lx,ly:.42+lv*.55,lz,h,ax});}}
  else for(let i=0;i<9;i++){const lx=s.x+((i%3)-1)*s.w*.3,lz=s.z+(Math.floor(i/3)-1)*s.d*.3,h=.18+((i*5)%4)*.06;stacks.push({si,lx,ly:s.y,lz,h,ax:true,table:true});}});
 const geo=new T.BoxGeometry(1,1,1),body=new T.InstancedMesh(geo,M.note,stacks.length),band=new T.InstancedMesh(geo,M.band,stacks.length);body.castShadow=band.castShadow=false;body.receiveShadow=true;
 const g=new T.Group();g.name='bank-cash:'+b.id;g.add(body);g.add(band);
 /* drawer labels */const P=B().plan(b.id).points,labels=P.registers.map((r,i)=>{const m=new T.Mesh(new T.PlaneGeometry(.5,.19),emptyTex(T));const w=rot(r.x,r.z+.0);m.position.set(w.x,y0+r.y+.55,w.z);m.rotation.y=face+(P.tellers[i]?.yaw||0);m.visible=false;m.renderOrder=3;g.add(m);return m;});
 scene.environment.add(g);return{g,body,band,stacks,labels,face,sig:null,y0,secs};}
function placeCash(m,b,cash,T){const site=b.site,o=new T.Object3D();let k=0;for(const s of m.stacks){const w=B().toWorld(site,s.lx,s.lz),full=!(cash&&cash[s.si]===0);o.position.set(w.x,m.y0+s.ly+s.h/2,w.z);o.rotation.set(0,m.face+(s.ax?0:Math.PI/2),0);o.scale.set(full?.34:0,full?s.h:0,full?.2:0);o.updateMatrix();m.body.setMatrixAt(k,o.matrix);o.position.y=m.y0+s.ly+s.h*.5;o.scale.set(full?.345:0,full?.03:0,full?.205:0);o.updateMatrix();m.band.setMatrixAt(k,o.matrix);k++;}m.body.instanceMatrix.needsUpdate=true;m.band.instanceMatrix.needsUpdate=true;}
/* notes flying into someone's hands */
const flyers=[];
function fly(scene,from,to){const T=scene.T,M=materials(T);for(let i=0;i<6;i++){const m=new T.Mesh(new T.PlaneGeometry(.16,.07),M.flyNote);m.position.set(from.x,from.y,from.z);scene.environment.add(m);flyers.push({m,from:{...from},to,t:-i*.05,spin:Math.random()*6});}}
function stepFlyers(dt){for(let i=flyers.length-1;i>=0;i--){const f=flyers[i];f.t+=dt;const k=Math.max(0,Math.min(1,f.t/.55)),to=f.to.actor?{x:f.to.actor.x,y:(f.to.actor.y||0)+1.1,z:f.to.actor.z}:f.to;f.m.visible=f.t>0;f.m.position.set(f.from.x+(to.x-f.from.x)*k,f.from.y+(to.y-f.from.y)*k+Math.sin(k*Math.PI)*.35,f.from.z+(to.z-f.from.z)*k);f.m.rotation.set(f.spin*k,f.spin*1.3*k,0);if(k>=1){f.m.removeFromParent();f.m.geometry.dispose();flyers.splice(i,1);}}}
/* ---- every frame ---- */
const was={};let lastT=0;
let drawErr=0;function draw(scene,sim){try{drawRaw(scene,sim);}catch(e){/* never let the robbery look stop the frame */if(drawErr++<3)console.warn('bank robbery look',e);}}
function drawRaw(scene,sim){if(!sim?.world?.banks||!R()||!B()||!scene?.T)return;const now=performance.now(),dt=lastT?Math.min(.1,(now-lastT)/1000):1/60;lastT=now;
 if(sim.onlineRoom)R().tick(sim,dt);
 const cam=scene.camera?.position,people=[sim.player,...(sim.sessionPeers||[])].filter(Boolean);
 for(const b of sim.world.banks){const q=sim.bankRob?.[b.id],dist=Math.hypot((cam?.x??b.service.x)-b.service.x,(cam?.z??b.service.z)-b.service.z);let m=made[b.id];
  if(!m&&dist<140){try{m=made[b.id]=buildBank(scene,b);}catch(e){console.warn('bank cash',b.id,e);made[b.id]={dead:true};continue;}}
  if(m&&!m.dead){m.g.visible=dist<140;const cash=q?.cash,sig=(q?.state||'ready')+'|'+(cash?cash.join(','):'');if(sig!==m.sig){placeCash(m,b,q&&q.state!=='ready'?cash:null,scene.T);m.sig=sig;}
   const robbed=q&&q.state!=='ready';m.labels.forEach((l,i)=>{l.visible=!!(robbed&&q.reg&&q.reg[i]===0);});}
  /* what changed since the last frame: sounds, flying notes, the player's own reaching move */
  const w0=was[b.id]||{},st=q?.state||'ready',P=B().plan(b.id).points,mid=B().toWorld(b.site,0,0),at={x:mid.x,z:mid.z};
  if(q&&w0.gen!=null&&q.gen!==w0.gen&&st==='active')play('alarm',at,sim);
  if(q&&w0.police===false&&q.police)play('police',at,sim);
  if(q&&w0.vault==='shut'&&q.vault==='open'){const vd=B().toWorld(b.site,P.vault.door.x,P.vault.door.z);play('vault',{x:vd.x,z:vd.z},sim);}
  if(q&&w0.reg&&q.gen===w0.gen){const took=(list,old,where)=>list.forEach((v,i)=>{if(old[i]>0&&v===0){const s=where(i),wp=B().toWorld(b.site,s.x,s.z),from={x:wp.x,y:b.service.y+(s.y||1)+.1,z:wp.z};let who=null,best=4;for(const p of people){const d=Math.hypot(p.x-wp.x,p.z-wp.z);if(d<best){best=d;who=p;}}if(m&&!m.dead&&dist<140)fly(scene,from,who?{actor:who}:{...from,y:from.y+1});play('cash',from,sim);if(who&&who===sim.player){sim.player.cashGrabAt=now;}}});
   took(q.reg,w0.reg,i=>({...P.registers[i],y:P.registers[i].y}));took(q.cash,w0.cash,i=>R().sections(b.id)[i]);}
  was[b.id]=q?{gen:q.gen,police:q.police,vault:q.vault,reg:q.reg.slice(),cash:q.cash.slice(),state:st}:{};}
 /* the player's reach for the cash: the register-keying move for a moment */
 const p=sim.player;if(p){const t=p.cashGrabAt?(now-p.cashGrabAt)/900:2;if(t<1){p.animState='tilltype';p.tillType=Math.min(.999,Math.max(0,t));}else if(p.animState==='tilltype'&&p.cashGrabAt){p.animState=null;p.cashGrabAt=0;}}
 stepFlyers(dt);panel(sim,dt);}
root.CityBankRobLook={draw,play};
})(typeof globalThis!=='undefined'?globalThis:this);
