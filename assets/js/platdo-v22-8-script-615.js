
/* PLATDO City: the sticky bomb, as you see and hear it (V17.3). Game only; what it does is in the simulation.
 * - model(T): the thrown bomb: a dark rounded casing with a grey strap, a circuit panel, red and blue wires, an aerial
 *   and a red light that blinks (faster once it has stuck). pose() turns it to the surface it is stuck to, or tumbles it
 *   in the air.
 * - frame(sim): a short electronic beep from each bomb that has stuck, near you, in time with its light; and, on a touch
 *   screen, a Detonate button while you have bombs out (takeTap() hands the press to the controls, like the N key).
 * - blast(T,m) / blastStep(m,age,life,camera): every explosion in the City gets a flash, a fireball, rolling smoke,
 *   sparks and flying debris, and shakes the camera when it is close. */
(function(root){'use strict';
const cache={};let tap=false,btn=null,beepCtx=null,lastBeep=new Map();
function mat(T,key,make){return cache[key]||(cache[key]=make());}
function geo(T,key,make){return cache['g:'+key]||(cache['g:'+key]=make());}
// ---- the bomb
function model(T){const g=new T.Group(),casing=mat(T,'casing',()=>new T.MeshStandardMaterial({color:'#23272b',roughness:.45,metalness:.25})),tape=mat(T,'tape',()=>new T.MeshStandardMaterial({color:'#80868a',roughness:.9})),panel=mat(T,'panel',()=>new T.MeshStandardMaterial({color:'#3a4a38',roughness:.6})),
 brass=mat(T,'brass',()=>new T.MeshStandardMaterial({color:'#b9a35a',roughness:.35,metalness:.75})),red=mat(T,'red',()=>new T.MeshStandardMaterial({color:'#d8201c',roughness:.35})),blue=mat(T,'blue',()=>new T.MeshStandardMaterial({color:'#2a5fc8',roughness:.4})),dark=mat(T,'aerial',()=>new T.MeshStandardMaterial({color:'#15181a',roughness:.5,metalness:.3}));
 const rbox=geo(T,'rbox',()=>{const b=new T.BoxGeometry(1,1,1,2,2,2),p=b.attributes.position,v=new T.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const k=.86+.14*(1-Math.max(Math.abs(v.x),Math.abs(v.y),Math.abs(v.z))*2);p.setXYZ(i,v.x*(Math.abs(v.x)>.49&&Math.abs(v.y)>.49?.94:1),v.y,v.z*(Math.abs(v.z)>.49&&Math.abs(v.y)>.49?.94:1));void k;}b.computeVertexNormals();return b;});
 const add=(m,material,x,y,z,sx,sy,sz)=>{const me=new T.Mesh(m,material);me.position.set(x,y,z);me.scale.set(sx,sy,sz);me.castShadow=true;g.add(me);return me;};
 add(rbox,casing,0,.03,0,.13,.06,.1);add(geo(T,'box',()=>new T.BoxGeometry(1,1,1)),tape,0,.03,0,.134,.064,.022);add(geo(T,'box',()=>new T.BoxGeometry(1,1,1)),panel,0,.064,-.004,.086,.008,.064);
 for(const[x,z,s]of[[-.024,-.016,.016],[.016,.012,.022],[-.006,.02,.012]])add(geo(T,'box',()=>new T.BoxGeometry(1,1,1)),brass,x,.0695,z,s,.004,s*.7);
 const tube=(pts,m)=>{const c=new T.CatmullRomCurve3(pts.map(([x,y,z])=>new T.Vector3(x,y,z)));const me=new T.Mesh(new T.TubeGeometry(c,16,.0035,6,false),m);g.add(me);for(const p of[pts[0],pts[pts.length-1]]){const cap=new T.Mesh(geo(T,'cap',()=>new T.SphereGeometry(.0038,6,5)),m);cap.position.set(...p);g.add(cap);}};
 tube([[-.05,.062,.03],[-.025,.08,.04],[.01,.076,.028],[.045,.064,.03]],red);tube([[-.052,.062,-.022],[-.02,.078,-.034],[.016,.074,-.018],[.048,.064,-.024]],blue);
 const ae=add(geo(T,'cyl',()=>new T.CylinderGeometry(1,1,1,8)),dark,.046,.09,-.034,.003,.05,.003);void ae;
 const ledMat=new T.MeshStandardMaterial({color:'#ff2a1a',emissive:'#ff1a0a',emissiveIntensity:2.6,roughness:.3});const led=add(geo(T,'led',()=>new T.SphereGeometry(1,10,8)),ledMat,.03,.072,.03,.009,.009,.009);g.userData.led=led;
 return g;}
const UP={x:0,y:1,z:0};
function pose(m,e,T){m.position.set(e.x,e.y,e.z);const b=m.children[0];if(!b)return;if(e.stuck&&Number.isFinite(e.nx)){/* its base on the surface (the bomb's point is 3.5 cm out from it), its top facing out */const n=new T.Vector3(e.nx,e.ny,e.nz);if(n.lengthSq()<1e-6)n.set(0,1,0);n.normalize();b.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),n);b.position.copy(n).multiplyScalar(-.034);}
 else{const a=(e.age||0)*9;b.rotation.set(a,a*.7,a*.4);b.position.set(0,-.03,0);}
 const led=b.userData.led;if(led){const rate=e.stuck?2.2:1.2,on=((e.age||0)*rate)%1<.22;led.material.emissiveIntensity=on?3.2:.15;}}
// ---- the beep and the touch button
function beep(vol){try{const AC=root.AudioContext||root.webkitAudioContext;if(!AC)return;beepCtx=beepCtx||new AC();if(beepCtx.state==='suspended')beepCtx.resume();const t=beepCtx.currentTime,o=beepCtx.createOscillator(),g=beepCtx.createGain();o.type='square';o.frequency.setValueAtTime(2350,t);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.004);g.gain.setValueAtTime(vol,t+.05);g.gain.linearRampToValueAtTime(0,t+.07);o.connect(g).connect(beepCtx.destination);o.start(t);o.stop(t+.08);}catch(e){}}
function volume(){const s=root.PlatdoCity?.settings||{},m=Number.isFinite(s.masterVolume)?s.masterVolume:Number.isFinite(s.volume)?s.volume:1,f=Number.isFinite(s.sfxVolume)?s.sfxVolume:Number.isFinite(s.effectsVolume)?s.effectsVolume:1;return(s.muted||s.mute)?0:Math.max(0,Math.min(1,m*f));}
const touch=()=>{try{return root.matchMedia?.('(pointer: coarse)').matches||('ontouchstart' in root&&navigator.maxTouchPoints>0);}catch(e){return false;}};
function button(show){if(!btn&&show&&root.document){btn=document.createElement('button');btn.id='cityStickyDetonate';btn.type='button';btn.textContent='Detonate';btn.setAttribute('aria-label','Set off your sticky bombs');
  btn.style.cssText='position:fixed;right:18px;bottom:46%;z-index:30;padding:14px 18px;border-radius:999px;border:2px solid #ffb0a6;background:#c62820;color:#fff;font:800 15px/1 system-ui,sans-serif;letter-spacing:.04em;box-shadow:0 6px 18px rgba(0,0,0,.35);touch-action:manipulation';
  const go=e=>{e.preventDefault();e.stopPropagation();tap=true;};btn.addEventListener('pointerdown',go);btn.addEventListener('touchstart',go,{passive:false});document.body.appendChild(btn);}
 if(btn)btn.style.display=show?'block':'none';}
function frame(sim){if(!sim)return;const me=sim.player,mine=(sim.projectiles||[]).filter(q=>q.type==='sticky'),own=mine.filter(q=>q.source===me?.id);
 button(own.length>0&&touch()&&root.PlatdoCity?.screen==='play');
 const v=volume();if(!v||!me)return;const now=performance.now();for(const q of mine){if(!q.stuck)continue;const d=Math.hypot(q.x-me.x,q.y-me.y,q.z-me.z);if(d>30)continue;const phase=Math.floor((q.age||0)*2.2),key=q.id;if(lastBeep.get(key)===phase)continue;lastBeep.set(key,phase);beep(v*.07*Math.max(0,1-d/30));}
 if(lastBeep.size>64){const live=new Set(mine.map(q=>q.id));for(const k of lastBeep.keys())if(!live.has(k))lastBeep.delete(k);}void now;}
function takeTap(){const t=tap;tap=false;return t;}
// ---- every explosion: flash, fireball, smoke, sparks, debris and a shake
/* soft round puffs, drawn once: a glow (for the flash and the fire) and a smoke puff with a ragged edge */
function puffTex(T,kind){return cache['tex:'+kind]||(cache['tex:'+kind]=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
 if(kind==='glow'){const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.75)');r.addColorStop(.7,'rgba(255,255,255,.2)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);}
 else{let s=7;const rnd=()=>((s=(s*16807)%2147483647)-1)/2147483646;for(let k=0;k<26;k++){const x=64+(rnd()-.5)*50,y=64+(rnd()-.5)*50,rr=18+rnd()*26,r=g.createRadialGradient(x,y,0,x,y,rr);r.addColorStop(0,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,128,128);}}
 const tx=new T.CanvasTexture(c);tx.colorSpace=T.SRGBColorSpace;return tx;})());}
function blast(T,m){for(const c of m.children)c.visible=false;/* the old round puffs make way */const parts=[],cube=geo(T,'bbox',()=>new T.BoxGeometry(1,1,1));
 const sprite=(color,kind,i,extra={},additive=true)=>{const me=new T.Sprite(new T.SpriteMaterial({map:puffTex(T,additive?'glow':'smoke'),color,transparent:true,opacity:1,depthWrite:false,blending:additive?T.AdditiveBlending:T.NormalBlending}));me.material.rotation=i*1.7;me.userData.fx=kind;me.userData.i=i;Object.assign(me.userData,extra);m.add(me);parts.push(me);return me;};
 sprite('#fff1c8','flash',0);const VF=root.PlatdoVolumeFX;
 if(VF){/* V21.1: one real 3D fireball; the smoke comes as 3D puffs from blastStep */const fire=new VF.Fire(T,{shape:'ball'});fire.mesh.userData.fx='vfire';fire.mesh.userData.seed=Math.random()*20;m.add(fire.mesh);parts.push(fire.mesh);}
 else{for(let i=0;i<7;i++)sprite(i%2?'#ff8a1e':'#ffc04a','fire',i,{dir:[Math.cos(i*.9)*.8,.5+.3*(i%3)/2,Math.sin(i*.9)*.8]});
 for(let i=0;i<9;i++)sprite(i%3?'#4e4b47':'#6a665f','smoke',i,{dir:[Math.cos(i*.7+.4)*.7,1,Math.sin(i*.7+.4)*.7]},false);}
 for(let i=0;i<12;i++){const a=i*2.399,u=.35+(i%4)*.18,me=new T.Mesh(cube,new T.MeshBasicMaterial({color:'#ffd27a',transparent:true,opacity:1,depthWrite:false,blending:T.AdditiveBlending}));me.userData.fx='spark';me.userData.v=[Math.cos(a)*7*(1-u*.5),4+u*8,Math.sin(a)*7*(1-u*.5)];m.add(me);parts.push(me);}
 for(let i=0;i<8;i++){const a=i*.785+.2;const me=new T.Mesh(cube,new T.MeshStandardMaterial({color:i%2?'#2e2b28':'#4a4640',roughness:.9,transparent:true,opacity:1}));me.userData.fx='debris';me.userData.v=[Math.cos(a)*(4+i%3),5+(i%4)*1.6,Math.sin(a)*(4+i%3)];me.userData.spin=[1+i%3,2-i%2,1.5];m.add(me);parts.push(me);}
 m.userData.blast=true;return parts;}/* V21.1: the blast's smoke: 24 puffs let out from 0.16 s to 1.25 s, rolling outward and up, into a pool shared by the scene group */
function smokeOut(m,age){const VF=root.PlatdoVolumeFX,par=m.parent,T=root.THREE;if(!VF||!par||!T||age>1.4)return;let pool=par.userData.blastPuffs;if(!pool)pool=par.userData.blastPuffs=new VF.Puffs(T,par,180,{clock:()=>root.PlatdoCity?.sim?.time});
 const want=Math.min(24,Math.floor(Math.max(0,age-.16)/.045)),had=m.userData.puffsOut||0;for(let i=had;i<want;i++){const a=i*2.399,u=.3+(i%5)*.15,sp=1.2+u*1.8;pool.emit({x:m.position.x+Math.cos(a)*.7,y:m.position.y+.8+(i%4)*.3,z:m.position.z+Math.sin(a)*.7,vx:Math.cos(a)*sp,vy:1.1+u*1.6,vz:Math.sin(a)*sp,size:.7+u*.6,grow:.85,life:6+u*3,color:i%3?'#6e6964':'#8b857e',alpha:.6,rise:.55,drag:1.3});}m.userData.puffsOut=Math.max(had,want);}
function blastStep(m,age,life,camera){const k=Math.max(0,1-age/life);smokeOut(m,age);for(const p of m.children){const u=p.userData;if(!u.fx)continue;
  if(u.fx==='flash'){const f=Math.max(0,1-age/.2);p.position.set(0,.9,0);p.scale.set(2+age*30,2+age*30,1);p.material.opacity=f;p.visible=f>0;}
  else if(u.fx==='vfire'){/* V21.1: the fireball swells to about seven metres as it burns out */const s=1.4+age*5.6,h=Math.pow(Math.max(0,1-age/1.15),1.15)*1.25;p.position.set(0,.9+age*1.3,0);p.scale.setScalar(s);u.volumeFire?.set(age*1.4+(u.seed||0),h);}
  else if(u.fx==='fire'){const f=Math.max(0,1-age/.9),d=u.dir,s=1.4+age*4.2;p.position.set(d[0]*age*2.6,d[1]*age*3.2+.4,d[2]*age*2.6);p.scale.set(s,s,1);p.material.opacity=f*f;p.visible=f>0;}
  else if(u.fx==='smoke'){const d=u.dir,t=Math.max(0,age-.1),s=1.2+t*4.6;p.position.set(d[0]*t*2.2,.5+t*2.4+u.i*.06,d[2]*t*2.2);p.scale.set(s,s,1);p.material.rotation=u.i*1.7+t*.4;p.material.opacity=Math.min(1,t*3)*k*.85;p.visible=t>0;}
  else if(u.fx==='spark'){const v=u.v,t=Math.min(age,.9);p.position.set(v[0]*t,Math.max(0,v[1]*t-4.9*t*t),v[2]*t);p.scale.set(.025,.025,.22);p.lookAt(p.position.x+v[0],p.position.y+v[1]-9.8*t,p.position.z+v[2]);p.material.opacity=Math.max(0,1-age/.9);p.visible=age<.9;}
  else if(u.fx==='debris'){const v=u.v,t=age,y=v[1]*t-4.9*t*t;p.position.set(v[0]*t,Math.max(.05,y),v[2]*t);p.scale.set(.09,.06,.12);p.rotation.set(t*u.spin[0]*4,t*u.spin[1]*4,t*u.spin[2]*4);p.material.opacity=Math.min(1,k*3);}}
 if(camera&&age<.6){const w=m.getWorldPosition?m.position:null;if(w){const d=camera.position.distanceTo(w),s=Math.max(0,1-d/45)*(1-age/.6)*.22;if(s>0){camera.position.x+=(Math.random()-.5)*s;camera.position.y+=(Math.random()-.5)*s;camera.position.z+=(Math.random()-.5)*s;}}}}
root.CitySticky={model,pose,frame,takeTap,blast,blastStep};
})(typeof globalThis!=='undefined'?globalThis:this);
/* V17.4: the car customization screen, rebuilt. A tuning-shop menu down the left (Respray, Wraps, Wheels, Spoiler,
 * Underglow, Interior, Performance) that you move through with the arrow keys, the mouse or a finger. Every choice is shown
 * on your real car in the bay as you land on it, the camera swings to the part you are looking at, and one press buys it.
 * Prices, rules and saving are the mechanic's own (mechanic.js quote/apply, or the host online), so nothing about what a
 * change costs or how it is stored is new; only the screen and the camera are.
 * Same call as CityMechanic.open(); finish() goes back one page, or leaves from the first one (Esc calls it). */
(function(root){
'use strict';
const W=()=>root.DriveWraps,V=()=>root.CityVehicles,M=()=>root.CityMechanic,WS=()=>root.CityWorkshop;
const hex=n=>'#'+(Number(n)>>>0).toString(16).padStart(6,'0').slice(-6),num=h=>parseInt(String(h).replace('#',''),16)|0;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const money=n=>'$'+Math.round(n).toLocaleString('en-US');
const mobile=()=>!!(root.Platdo?.controls?.isMobile)||(root.matchMedia&&root.matchMedia('(pointer:coarse)').matches);
const portrait=()=>root.innerWidth<root.innerHeight||root.innerWidth<700;
function hsl(h){const r=parseInt(h.slice(1,3),16)/255,g=parseInt(h.slice(3,5),16)/255,b=parseInt(h.slice(5,7),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;let H=0,S=0;if(d){S=d/(1-Math.abs(2*l-1));H=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;H*=60;if(H<0)H+=360;}return{h:H,s:S,l};}
function fromHsv(h,s,v){const f=n=>{const k=(n+h/60)%6;return v-v*s*Math.max(0,Math.min(k,4-k,1));};return '#'+[f(5),f(3),f(1)].map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('');}
function toHsv(hx){const r=parseInt(hx.slice(1,3),16)/255,g=parseInt(hx.slice(3,5),16)/255,b=parseInt(hx.slice(5,7),16)/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360;}return{h,s:mx?d/mx:0,v:mx};}

/* the paint colours: the shop's own named colours, greys first, then round the colour wheel */
let paletteCache=null;
function palette(){if(paletteCache)return paletteCache;const seen=new Set(),out=[];for(const x of W().catalog){if(x.category!=='Colors'||x.family!=='solid'||!['gloss','metallic'].includes(x.finish)||x.id==='factory'||x.id==='gloss-black'||x.name.startsWith('Matte')||x.name.startsWith('Satin')||x.name==='Pearl White')continue;const k=x.primary.toLowerCase();if(seen.has(k))continue;seen.add(k);out.push({name:x.name,hex:k});}
 const grey=out.filter(c=>hsl(c.hex).s<.16).sort((a,b)=>hsl(b.hex).l-hsl(a.hex).l),rest=out.filter(c=>hsl(c.hex).s>=.16).sort((a,b)=>{const A=hsl(a.hex),B=hsl(b.hex),ha=Math.round(((A.h+15)%360)/22),hb=Math.round(((B.h+15)%360)/22);return ha-hb||B.l-A.l;});return paletteCache=[...grey,...rest];}
const NEON=[['Ice blue','#65b5ff'],['Electric blue','#1f5bff'],['Purple','#8a3dff'],['Pink','#ff3dc8'],['Red','#ff2a2a'],['Orange','#ff7a1a'],['Yellow','#ffe23d'],['Lime','#9dff2e'],['Green','#20e070'],['Teal','#1fe0d0'],['White','#f4f8ff']];
const TYPES=[{key:'classic',label:'Classic gloss',item:'factory',desc:'A deep, shiny paint in any colour.'},{key:'matte',label:'Matte',item:'matte-black',desc:'Flat paint with no shine.'},{key:'satin',label:'Satin',item:'satin-black',desc:'A soft, low sheen.'},{key:'metallic',label:'Metallic',item:'metallic-black',desc:'Fine metal flakes that sparkle in the light.'},{key:'pearl',label:'Pearl',item:'pearl-white',desc:'A shimmer that changes colour as you move round it.'},{key:'chrome',label:'Chrome',item:'chrome',desc:'A mirror finish.'}];
const WRAP_SETS=['Patterns','Racing','Graphics','Galaxy / Space','Exotic','Luxury','Funny / Weird','Special','Custom'];
const PERF=[['engineUpgrade','Engine','More power for faster acceleration.','⚙'],['turboUpgrade','Turbo','Quicker pick-up when you put your foot down.','↯'],['transmissionUpgrade','Transmission','Faster gear changes and a little more top speed.','↕'],['brakeUpgrade','Brakes','Stops shorter.','◎'],['suspensionUpgrade','Suspension','Holds the road better through corners.','⌇'],['gripUpgrade','Tyres','Stickier tyres for more grip.','◯']];
const CAMERA={home:[.78,1.0,2.8,1.35],paint:[1.02,.95,2.6,1.0],wrap:[1.5708,1.05,2.6,.75],wheels:[1.08,0,3.0,.42],spoiler:[2.45,.35,2.8,1.45],glow:[1.25,.85,2.3,.2],engine:[.36,.75,2.4,.95]};
const ANGLE={home:.637,paint:.9,wrap:1.5708,wheels:1.1,spoiler:2.5,glow:1.25,interior:.9,engine:.3};

let active=null,cam=null,camAt=0;
/* the camera: each page looks at its own part of the car; dragging the view still turns it */
function camera(sim,q,base){const v=sim.vehicles.find(o=>o.id===q.vehicle);if(!v||!V()?.worldPoint)return base;const d=V().byId[v.typeId]||{},L=v.length||d.dimensions?.length||4.2,Wd=v.width||d.dimensions?.width||1.8,H=v.height||d.dimensions?.height||1.5,far=portrait()?1.3:1;
 const name=active.focus||'home',turn=active.turn||0;let eyeL,tL;
 if(name==='interior'){/* over the door on the driver's side, looking down into the empty cabin */const s=d.seats?.[0]?.position||{x:-.36,y:.55,z:0},side=s.x<0?-1:1,a=side*1.3+turn;tL={x:0,y:s.y+.05,z:s.z-.1};eyeL={x:tL.x+Math.sin(a)*(Wd*.5+1.55)*far,y:s.y+1.55,z:tL.z+Math.cos(a)*(Wd*.5+1.55)*far*.55};}
 else{const c=CAMERA[name]||CAMERA.home,az=c[0]+turn,dist=(L*c[1]+c[2])*far;
  tL=name==='wheels'?{x:Wd*.5,y:d.wheelRadius||.36,z:L*.31}:name==='spoiler'?{x:0,y:H*.72,z:-L*.38}:name==='glow'?{x:0,y:.1,z:0}:name==='engine'?{x:0,y:H*.42,z:L*.12}:{x:0,y:H*.45,z:0};
  eyeL={x:tL.x+Math.sin(az)*dist,y:tL.y+c[3],z:tL.z+Math.cos(az)*dist};}
 const flat={...v,pitch:0,roll:0,bodyLift:0},eye=V().worldPoint(flat,eyeL),target=V().worldPoint(flat,tL);
 /* stay inside the workshop's walls */const s=sim.world.workshop;if(s){eye.x=Math.max(s.x-15.2,Math.min(s.x+15.2,eye.x));eye.z=Math.max(s.z-16.2,Math.min(s.z+16.4,eye.z));eye.y=Math.max(s.y+.18,Math.min(s.y+6.4,eye.y));}
 const now=performance.now(),dt=Math.min(.1,Math.max(0,(now-(camAt||now))/1000));camAt=now;
 if(!cam)cam={e:{...base.position},t:{...base.target}};const k=active.snap?1:1-Math.exp(-dt*5.2);for(const a of['x','y','z']){cam.e[a]+=(eye[a]-cam.e[a])*k;cam.t[a]+=(target[a]-cam.t[a])*k;}
 const p=portrait(),panelW=Math.min(420,root.innerWidth*.36)+24;return{...base,hidePlayer:name==='interior'||base.hidePlayer,position:{...cam.e},target:{...cam.t},fov:p?72:50,framing:p?{x:0,y:.2}:{x:-(panelW/2)/Math.max(1,root.innerWidth),y:0}};}
function install(){const S=WS();if(!S||S.__modsView===camera)return;const base=S.__modsBase||(S.__modsBase=S.view);S.__modsView=camera;S.view=function(sim){const r=base.apply(this,arguments);try{if(active&&!active.closed&&active.physical&&r&&r.menuCamera?.kind==='workshop'){const q=S.current(sim);if(q&&q.phase==='customize')r.menuCamera=camera(sim,q,r.menuCamera);else{cam=null;}}}catch(e){}return r;};}

const CSS=`
.cmods{position:absolute;inset:0;pointer-events:none;color:#f4f1ea;z-index:6;font-family:inherit;-webkit-font-smoothing:antialiased}
.cmods *{box-sizing:border-box}
.cmods.remote{pointer-events:auto;background:radial-gradient(120% 90% at 65% 40%,rgba(34,42,50,.88),rgba(6,8,10,.97))}
.cmods-panel{position:absolute;left:24px;top:24px;bottom:24px;width:min(420px,36vw);display:flex;flex-direction:column;pointer-events:auto;filter:drop-shadow(0 14px 34px rgba(0,0,0,.5));animation:cmodsIn .38s cubic-bezier(.2,.85,.25,1)}
.cmods-banner,.cmods-car,.cmods-crumb,.cmods-foot{flex:none}
.cmods-banner{position:relative;padding:16px 20px 13px;background:linear-gradient(120deg,#ff8a1f 0%,#e2461b 55%,#a3241a 100%);border-radius:16px 16px 0 0;overflow:hidden}
.cmods-banner::after{content:'';position:absolute;inset:0;background:repeating-linear-gradient(115deg,rgba(255,255,255,.08) 0 10px,transparent 10px 26px);pointer-events:none}
.cmods-banner small{display:block;font-size:11px;letter-spacing:.2em;font-weight:800;opacity:.9}
.cmods-banner h2{margin:3px 0 0;font-size:27px;line-height:1.02;font-weight:900;letter-spacing:-.01em;text-transform:uppercase;font-style:italic;text-shadow:0 2px 0 rgba(0,0,0,.18)}
.cmods-car{display:flex;align-items:center;gap:10px;padding:10px 14px 10px 18px;background:rgba(9,11,14,.94);border-bottom:1px solid rgba(255,255,255,.07)}
.cmods-car .nm{flex:1;min-width:0;font-weight:800;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cmods-car .sw{width:14px;height:14px;border-radius:50%;box-shadow:inset 0 0 0 2px rgba(255,255,255,.3);flex:none}
.cmods-car button{width:30px;height:30px;border-radius:8px;border:0;background:rgba(255,255,255,.08);color:#fff;font:inherit;font-size:16px;cursor:pointer}
.cmods-wallet{font-variant-numeric:tabular-nums;font-weight:900;color:#8fe39a;font-size:16px;transition:color .3s}
.cmods-wallet.spent{color:#ffb37a}
.cmods-crumb{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:9px 18px;font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;font-weight:800;color:#ffb37a;background:rgba(9,11,14,.88)}
.cmods-crumb span:last-child{color:#8d9298;letter-spacing:.06em}
.cmods-list{flex:1 1 auto;min-height:0;overflow-y:auto;overflow-x:hidden;background:rgba(9,11,14,.80);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);padding:6px 0;scrollbar-width:thin;scrollbar-color:#ff8a1f transparent}
.cmods-row{display:flex;align-items:center;gap:12px;width:100%;min-height:46px;padding:0 18px;border:0;background:transparent;color:inherit;font:inherit;font-size:15px;text-align:left;cursor:pointer;position:relative;transition:background .13s,color .13s}
.cmods-row .ic{width:24px;flex:none;text-align:center;font-size:16px;opacity:.85}
.cmods-row .lbl{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cmods-row .lbl small{display:block;font-size:11.5px;opacity:.6;margin-top:1px}
.cmods-row .px{font-variant-numeric:tabular-nums;color:#c9c4b8;font-size:14px;font-weight:700}
.cmods-row .px.own{color:#8d9298;font-weight:600;font-size:12px;letter-spacing:.08em}
.cmods-row .tick{color:#5fd07a;font-weight:900;font-size:13px;letter-spacing:.06em}
.cmods-row .chev{opacity:.45;font-size:18px}
.cmods-row .sw{width:22px;height:22px;flex:none;border-radius:50%;box-shadow:inset 0 0 0 2px rgba(255,255,255,.28)}
.cmods-row.sel{background:#f6f3ec;color:#14171a}
.cmods-row.sel::before{content:'';position:absolute;left:0;top:0;bottom:0;width:5px;background:#ff7a1a}
.cmods-row.sel .px{color:#b4410f}.cmods-row.sel .px.own{color:#5b6066}.cmods-row.sel .tick{color:#1f8a3c}.cmods-row.sel .chev{opacity:.7}
.cmods-row.leave .lbl{font-weight:800;letter-spacing:.04em}
.cmods-sep{height:1px;margin:6px 18px;background:rgba(255,255,255,.09)}
.cmods-grid{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:9px;padding:16px 18px}
.cmods-tile{aspect-ratio:1;border-radius:11px;border:0;cursor:pointer;position:relative;padding:0;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2),inset 0 -8px 14px rgba(0,0,0,.18);transition:transform .14s cubic-bezier(.2,.85,.25,1),box-shadow .14s;color:#fff;font:inherit;font-size:10.5px;font-weight:800}
.cmods-tile.sel{transform:scale(1.1);box-shadow:0 0 0 3px #f6f3ec,0 0 0 6px #ff7a1a,0 8px 18px rgba(0,0,0,.5);z-index:1}
.cmods-tile.fit::after{content:'✓';position:absolute;inset:0;display:grid;place-items:center;font-size:17px;font-weight:900;color:#fff;text-shadow:0 1px 4px rgba(0,0,0,.9)}
.cmods-tile.off{background:repeating-linear-gradient(135deg,#2a2f35 0 6px,#1d2125 6px 12px)}
.cmods-tile.custom{background:conic-gradient(#ff3b3b,#ffd23b,#3bff6b,#3bd8ff,#5b3bff,#ff3bd2,#ff3b3b)}
.cmods-tile.custom span{position:absolute;inset:auto 0 4px;text-shadow:0 1px 3px #000}
.cmods-picker{padding:16px 18px 6px}
.cmods-swatch-big{height:64px;border-radius:12px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.2);margin-bottom:16px;transition:background .12s}
.cmods-sl{margin:0 0 16px;padding:8px 10px 10px;border-radius:10px;cursor:pointer}
.cmods-sl.sel{background:rgba(255,255,255,.08);box-shadow:inset 3px 0 0 #ff7a1a}
.cmods-sl label{display:flex;justify-content:space-between;font-size:11.5px;letter-spacing:.14em;text-transform:uppercase;font-weight:800;color:#cfcac0;margin-bottom:8px}
.cmods-track{position:relative;height:16px;border-radius:9px;touch-action:none}
.cmods-track i{position:absolute;top:50%;width:22px;height:22px;margin:-11px 0 0 -11px;border-radius:50%;background:#fff;box-shadow:0 0 0 3px rgba(0,0,0,.35),0 3px 8px rgba(0,0,0,.4)}
.cmods-foot{background:rgba(9,11,14,.95);border-radius:0 0 16px 16px;padding:12px 18px 15px;border-top:1px solid rgba(255,255,255,.07)}
.cmods-foot .nm{display:flex;justify-content:space-between;gap:10px;font-weight:800;font-size:16px}
.cmods-foot .nm b{font-variant-numeric:tabular-nums;color:#ffb37a}
.cmods-foot .ds{font-size:12.5px;color:#aaa59a;margin-top:3px;min-height:16px;line-height:1.35}
.cmods-buy{margin-top:11px;width:100%;min-height:48px;border:0;border-radius:11px;background:linear-gradient(180deg,#ff9536,#ff7a1a);color:#1b0c02;font:inherit;font-weight:900;font-size:16px;letter-spacing:.02em;cursor:pointer;transition:filter .15s,transform .1s,background .2s;box-shadow:0 4px 0 #b8500f}
.cmods-buy:active{transform:translateY(2px);box-shadow:0 2px 0 #b8500f}
.cmods-buy:disabled{background:#30353b;color:#8d9298;box-shadow:none;cursor:default}
.cmods-buy.fitted{background:#24593a;color:#d8f4df;box-shadow:none}
.cmods-buy.open{background:#f6f3ec;color:#14171a;box-shadow:0 4px 0 #a8a49a}
.cmods-msg{font-size:12.5px;margin-top:8px;color:#ffcf9e;min-height:15px}
.cmods-stats{position:absolute;right:24px;bottom:24px;width:min(310px,28vw);padding:14px 16px 6px;border-radius:16px;background:rgba(9,11,14,.80);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);pointer-events:auto;animation:cmodsUp .4s cubic-bezier(.2,.85,.25,1)}
.cmods-stats h4{margin:0 0 10px;font-size:11.5px;letter-spacing:.2em;font-weight:900;color:#ffb37a}
.cmods-stat{margin:0 0 10px}
.cmods-stat label{display:flex;justify-content:space-between;font-size:11.5px;letter-spacing:.1em;text-transform:uppercase;font-weight:800;color:#cfcac0}
.cmods-stat label b{font-variant-numeric:tabular-nums;color:#fff;letter-spacing:0}
.cmods-bar{position:relative;height:7px;border-radius:4px;background:rgba(255,255,255,.12);overflow:hidden;margin-top:5px}
.cmods-bar i{position:absolute;top:0;bottom:0;left:0;transition:width .38s cubic-bezier(.2,.85,.25,1),left .38s cubic-bezier(.2,.85,.25,1)}
.cmods-bar .b{background:#f3efe6;border-radius:4px}.cmods-bar .u{background:#4aa8ff}.cmods-bar .d{background:#ff5a52}
.cmods-hint{position:absolute;left:calc(min(420px,36vw) + 48px);right:350px;bottom:26px;display:flex;justify-content:center;flex-wrap:wrap;gap:6px 16px;font-size:12.5px;font-weight:700;color:#e9e5dc;pointer-events:none;text-shadow:0 1px 3px rgba(0,0,0,.8)}
.cmods-hint kbd{display:inline-block;min-width:22px;padding:2px 6px;margin-right:6px;border-radius:6px;background:rgba(246,243,236,.95);color:#111;font:inherit;font-weight:900;font-size:11px;text-align:center;text-shadow:none;box-shadow:0 2px 0 rgba(0,0,0,.4)}
.cmods-cam{position:absolute;right:24px;top:24px;display:flex;gap:8px;pointer-events:auto}
.cmods-cam button{min-width:44px;height:44px;padding:0 12px;border-radius:22px;border:0;background:rgba(9,11,14,.78);color:#fff;font:inherit;font-size:13px;font-weight:800;cursor:pointer;-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}
.cmods-cam button[data-cam="l"],.cmods-cam button[data-cam="r"]{font-size:20px;padding:0}
.cmods-toast{position:absolute;left:50%;top:26px;transform:translate(-50%,-24px) scale(.96);opacity:0;padding:11px 20px;border-radius:999px;background:linear-gradient(180deg,#2fa552,#1f8a3c);color:#fff;font-weight:900;font-size:15px;box-shadow:0 10px 28px rgba(0,0,0,.4);transition:transform .32s cubic-bezier(.2,.85,.25,1),opacity .32s;pointer-events:none;white-space:nowrap}
.cmods-toast.on{opacity:1;transform:translate(-50%,0) scale(1)}
.cmods-toast.bad{background:linear-gradient(180deg,#d6463e,#a92c26)}
.cmods-stage{position:absolute;left:calc(min(420px,36vw) + 48px);right:24px;top:84px;bottom:262px;display:grid;place-items:center;pointer-events:none}
.cmods-stage img{grid-area:1/1;max-width:100%;max-height:100%;object-fit:contain;transition:opacity .28s;border-radius:18px;box-shadow:0 24px 50px rgba(0,0,0,.55),0 0 0 1px rgba(255,255,255,.08)}
.cmods-list.in{animation:cmodsSlide .24s cubic-bezier(.2,.85,.25,1)}.cmods-list.back{animation:cmodsBack .24s cubic-bezier(.2,.85,.25,1)}
.cmods-shake{animation:cmodsShake .38s}
@keyframes cmodsIn{from{opacity:0;transform:translateX(-28px)}to{opacity:1;transform:none}}
@keyframes cmodsUp{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}
@keyframes cmodsSlide{from{opacity:0;transform:translateX(22px)}to{opacity:1;transform:none}}
@keyframes cmodsBack{from{opacity:0;transform:translateX(-22px)}to{opacity:1;transform:none}}
@keyframes cmodsShake{0%,100%{transform:none}20%{transform:translateX(-7px)}40%{transform:translateX(6px)}60%{transform:translateX(-4px)}80%{transform:translateX(3px)}}
@media (max-width:700px),(max-aspect-ratio:1/1){
 .cmods-panel{left:0;right:0;top:auto;bottom:0;width:auto;height:50%;animation-name:cmodsUp}
 .cmods-banner{padding:9px 16px 8px;border-radius:16px 16px 0 0}.cmods-banner h2{font-size:18px}.cmods-banner small{display:none}
 .cmods-row{min-height:50px}.cmods-grid{grid-template-columns:repeat(7,minmax(0,1fr));gap:8px}
 .cmods-foot{border-radius:0;padding:9px 14px 12px}.cmods-buy{min-height:46px;margin-top:8px}
 .cmods-stats{left:12px;right:auto;top:12px;bottom:auto;width:min(230px,55vw);padding:10px 12px 2px}.cmods-stats.hide-small{display:none}
 .cmods-hint{display:none}.cmods-cam{right:12px;top:12px}.cmods-stage{left:12px;right:12px;top:60px;bottom:52%}
}
.city-workshop #cityOverlay .workshop-transition{left:50%;right:auto;bottom:7vh;transform:translateX(-50%);min-width:min(460px,86vw);padding:16px 26px;border-radius:999px;background:rgba(9,11,14,.84);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 12px 30px rgba(0,0,0,.45);animation:cmodsUp .35s cubic-bezier(.2,.85,.25,1)}
.city-workshop #cityOverlay .workshop-transition strong{font-size:15px;letter-spacing:.16em;text-transform:uppercase}
.city-workshop #cityOverlay .workshop-transition p{margin:6px 0 0;font-size:13px;color:#cfcac0}
.city-workshop #cityOverlay .workshop-transition button{border-radius:999px;border:0;background:#ff7a1a;color:#1b0c02;font-weight:900}
`;
/* the City's own '#cityRoot button' look is stronger than a class, so every rule here is tied to the screen's id */
function style(){if(document.getElementById('cmodsStyle'))return;const s=document.createElement('style');s.id='cmodsStyle';s.textContent=CSS.replace(/(^|[{},\n]\s*)\.cmods-/g,'$1#cmods.cmods .cmods-').replace(/(^|[{},\n]\s*)\.cmods(?=[\s.{:,*])/g,'$1#cmods.cmods');document.head.append(s);}

function open({sim,scene,container,serviceId,onlineCommerce,onClose=()=>{},onSave=()=>{},vehicleId=null,onPreview=()=>{},onFinish=null}){
 install();style();
 const physical=!!vehicleId,el=document.createElement('section');el.id='cmods';el.className='cmods'+(physical?'':' remote');el.addEventListener('click',e=>e.stopPropagation());container.replaceChildren(el);
 try{M().normalize(sim.profile);}catch(e){}
 const eligible=()=>sim.profile.owned.filter(x=>{const d=V().byId[x.typeId];return d&&!['plane','heli'].includes(d.category);});
 let id=vehicleId||eligible()[0]?.id,stack=[{page:'root',sel:0}],busy=false,closed=false,message='',walletShown=sim.profile.wallet,walletTimer=null,previewTimer=null,stageTimer=null,toastTimer=null,items=[],page=null,slide='in',picker=null;
 const me=active={closed:false,physical,focus:'home',snap:false,turn:0};cam=null;
 const owned=()=>sim.profile.owned.find(x=>x.id===id),def=()=>V().byId[owned()?.typeId],cur=()=>owned()?.customization||{};
 const quote=change=>{try{return M().quote(sim.profile,id,change);}catch(e){return{ok:false,message:e.message||'Not available.',rows:[],price:0};}};
 function look(c=cur(),d=def()){if(c.finish){const n=W().normalize(c.finish);return{id:n.id,primary:n.primary,secondary:n.secondary};}return{id:'factory',primary:hex(c.paint??d?.color??0x888888),secondary:null};}
 function typeOf(l){if(l.id==='factory')return 'classic';const it=W().byId.get(l.id);if(!it||it.family!=='solid')return null;return{gloss:'classic',matte:'matte',satin:'satin',metallic:'metallic',pearl:'pearl',chrome:'chrome',brushed:'metallic'}[it.finish]||null;}
 const ownedFinish=fid=>(sim.profile.mechanic?.ownedFinishes||['factory']).includes(fid);
 function paintChange(t,h){const l=look();if(t.key==='classic')return{paint:num(h),finish:{id:'factory',primary:h}};let base=typeOf(l)===t.key&&l.id!=='factory'?l.id:null;if(!base)base=(sim.profile.mechanic?.ownedFinishes||[]).find(f=>{const it=W().byId.get(f);return it&&it.family==='solid'&&typeOf({id:f})===t.key;})||t.item;const it=W().byId.get(base);return{finish:{id:base,primary:h,secondary:it?.secondary}};}
 const item=(o)=>{const q=o.change?quote(o.change):null;return{...o,q,price:q?.ok?q.price:0};};
 /* ---- the pages ---- */
 function build(name){const d=def(),c=cur(),l=look(c,d),land=d?.category==='land',car=d?.kind==='car',bike=d?.kind==='bike';const P=name.split(':');
  if(P[0]==='root'){const t=typeOf(l),tp=TYPES.find(x=>x.key===t),wrap=t?null:W().byId.get(l.id);
   const list=[{label:'Respray',sub:(tp?tp.label:'Wrapped')+' · '+(!c.finish&&(c.paint??d.color)===d.color?'Factory colour':palette().find(p=>p.hex===l.primary)?.name||'Custom colour'),icon:'◐',open:'paint',swatch:l.primary},{label:'Wraps',sub:wrap?wrap.name:'None',icon:'▨',open:'wraps'}];
   if(land)list.push({label:'Wheels',sub:(bike?['Factory spokes','Twelve-spoke','Six-spoke mag']:['Factory twin-spoke','Blackout six-spoke','Ten-spoke'])[c.wheelStyle||0],icon:'◎',open:'wheels'});
   if(car&&d.silhouette!=='hypercar')list.push({label:'Spoiler',sub:['None','Street wing','Race wing'][c.spoiler||0],icon:'▔',open:'spoiler'});
   if(land)list.push({label:'Underglow',sub:c.underglow?'On':'Off',icon:'✶',open:'glow',swatch:c.underglow?hex(c.underglowColor??0x65b5ff):null});
   if(land&&!bike)list.push({label:'Interior',sub:['Charcoal','Gold accents','Tan leather'][c.trim||0],icon:'▣',open:'interior'});
   list.push({label:'Performance',sub:perfSummary(c,d),icon:'⚡',open:'perf'});
   list.push({sep:true},{label:onFinish?'Drive out':'Leave',icon:'→',leave:true,desc:onFinish?'Your car backs out of the bay and you drive away.':'Back to the shop counter.'});
   return{title:sim.world.serviceById[serviceId]?.name||'Workshop',crumb:'Customize',focus:'home',kind:'list',items:list};}
  if(P[0]==='paint'){const t=typeOf(l);return{crumb:'Respray',focus:'paint',kind:'list',items:TYPES.map(x=>{const it=W().byId.get(x.item),own=x.key==='classic'||(sim.profile.mechanic?.ownedFinishes||[]).some(f=>typeOf({id:f})===x.key&&W().byId.get(f)?.family==='solid');return{label:x.label,icon:'●',open:'pgrid:'+x.key,desc:x.desc,fitted:t===x.key,tag:x.key==='classic'?money(150):own?'OWNED':money(it?.price||0),own:x.key!=='classic'&&own};})};}
  if(P[0]==='pgrid'){const t=TYPES.find(x=>x.key===P[1]),cols=palette();const tiles=cols.map(p=>item({label:p.name,hex:p.hex,change:paintChange(t,p.hex),fitted:typeOf(l)===t.key&&l.primary===p.hex,desc:t.label+' paint'}));tiles.push({label:'Custom colour',custom:true,open:'custom:paint:'+t.key,desc:'Mix any colour you like.'});return{crumb:'Respray › '+t.label,focus:'paint',kind:'grid',items:tiles};}
  if(P[0]==='custom'){return{crumb:P[1]==='paint'?'Respray › Custom colour':P[1]==='rim'?'Wheels › Custom colour':P[1]==='glow'?'Underglow › Custom colour':'Wrap › Custom colour',focus:P[1]==='rim'?'wheels':P[1]==='glow'?'glow':P[1]==='wrap1'||P[1]==='wrap2'?'wrap':'paint',kind:'picker',key:P.slice(1).join(':'),items:[]};}
  if(P[0]==='wraps'){const list=WRAP_SETS.map(set=>{const n=W().catalog.filter(x=>x.category===set).length;return n?{label:set,sub:n+' designs',icon:'▨',open:'wset:'+set,fitted:W().byId.get(l.id)?.category===set&&!typeOf(l)}:null;}).filter(Boolean);
   if(!typeOf(l)&&l.id!=='factory')list.unshift({label:'Wrap colours',sub:'Recolour this wrap',icon:'◑',open:'wcol'},item({label:'Remove wrap',icon:'✕',change:{paint:c.paint??d.color,finish:{id:'factory',primary:hex(c.paint??d.color)}},desc:'Back to plain paint.'}),{sep:true});
   return{crumb:'Wraps',focus:'wrap',kind:'list',items:list};}
  if(P[0]==='wset'){const set=P.slice(1).join(':');return{crumb:'Wraps › '+set,focus:'wrap',kind:'list',items:W().catalog.filter(x=>x.category===set).map(x=>{const o=item({label:x.name,change:{finish:{id:x.id}},fitted:l.id===x.id,swatch:x.primary,swatch2:x.secondary,desc:(x.animated?'Moving design. ':'')+cap(x.family)+' · '+x.finish+' finish'});if(ownedFinish(x.id)&&!o.fitted)o.tag='OWNED',o.own=true;return o;})};}
  if(P[0]==='wcol')return{crumb:'Wraps › Wrap colours',focus:'wrap',kind:'list',items:[{label:'Main colour',icon:'●',swatch:l.primary,open:'wgrid:1'},{label:'Second colour',icon:'●',swatch:l.secondary,open:'wgrid:2'}]};
  if(P[0]==='wgrid'){const k=P[1]==='1'?'primary':'secondary';const tiles=palette().map(p=>item({label:p.name,hex:p.hex,change:{finish:{id:l.id,primary:k==='primary'?p.hex:l.primary,secondary:k==='secondary'?p.hex:l.secondary}},fitted:l[k]===p.hex,desc:(k==='primary'?'Main':'Second')+' wrap colour'}));tiles.push({label:'Custom colour',custom:true,open:'custom:wrap'+P[1],desc:'Mix any colour you like.'});return{crumb:'Wrap colours › '+(k==='primary'?'Main':'Second'),focus:'wrap',kind:'grid',items:tiles};}
  if(P[0]==='wheels')return{crumb:'Wheels',focus:'wheels',kind:'list',items:[{label:'Rim style',sub:(bike?['Factory spokes','Twelve-spoke','Six-spoke mag']:['Factory twin-spoke','Blackout six-spoke','Ten-spoke'])[c.wheelStyle||0],icon:'◎',open:'rims'},{label:'Rim colour',sub:(c.wheelColor??0xb9c6c8)===0xb9c6c8?'Factory silver':palette().find(p=>p.hex===hex(c.wheelColor))?.name||'Custom colour',icon:'●',swatch:hex(c.wheelColor??0xb9c6c8),open:'rimcol'}]};
  if(P[0]==='rims')return{crumb:'Wheels › Rim style',focus:'wheels',kind:'list',items:(bike?['Factory spokes','Twelve-spoke','Six-spoke mag']:['Factory twin-spoke','Blackout six-spoke','Ten-spoke']).map((n,i)=>item({label:n,change:{wheelStyle:i},fitted:(c.wheelStyle||0)===i,desc:bike?['Thin wire spokes.','Twelve thicker spokes.','Six chunky cast spokes.'][i]:['Five pairs of slim spokes.','Six heavy spokes in black.','Ten thin spokes, like a mesh.'][i]}))};
  if(P[0]==='rimcol'){const tiles=[item({label:'Factory silver',hex:'#b9c6c8',change:{wheelColor:0xb9c6c8},fitted:(c.wheelColor??0xb9c6c8)===0xb9c6c8,desc:'Rim colour'}),...palette().filter(p=>p.hex!=='#b9c6c8').map(p=>item({label:p.name,hex:p.hex,change:{wheelColor:num(p.hex)},fitted:(c.wheelColor??0xb9c6c8)===num(p.hex),desc:'Rim colour'}))];tiles.push({label:'Custom colour',custom:true,open:'custom:rim',desc:'Mix any colour you like.'});return{crumb:'Wheels › Rim colour',focus:'wheels',kind:'grid',items:tiles};}
  if(P[0]==='spoiler')return{crumb:'Spoiler',focus:'spoiler',kind:'list',items:['None','Street wing','Race wing'].map((n,i)=>item({label:n,change:{spoiler:i},fitted:(c.spoiler||0)===i,desc:['A clean back end.','A slim wing on two posts.','A wide wing for the track.'][i]}))};
  if(P[0]==='glow'){const tiles=[item({label:'Off',off:true,change:{underglow:0},fitted:!c.underglow,desc:'No light under the car.'}),...NEON.map(([n,h])=>item({label:n,hex:h,change:{underglow:1,underglowColor:num(h)},fitted:!!c.underglow&&(c.underglowColor??0x65b5ff)===num(h),desc:'Neon light under the car'}))];tiles.push({label:'Custom colour',custom:true,open:'custom:glow',desc:'Mix any colour you like.'});return{crumb:'Underglow',focus:'glow',kind:'grid',items:tiles};}
  if(P[0]==='interior')return{crumb:'Interior',focus:'interior',kind:'list',items:['Charcoal','Gold accents','Tan leather'].map((n,i)=>item({label:n,change:{trim:i},fitted:(c.trim||0)===i,swatch:['#38454d','#b8a66d','#a26242'][i],desc:['The factory dark cabin.','Gold trim round the cabin.','Soft tan leather seats.'][i]}))};
  if(P[0]==='perf'){const list=PERF.map(([k,n,ds,ic])=>({label:n,sub:(c[k]?'Stage '+c[k]:'Factory'),icon:ic,open:'stage:'+k,desc:ds}));if(d?.electric)list.push({label:'Battery',sub:['Factory','Street','Long-range','Sport','Race'][c.powerPack||0],icon:'▮',open:'stage:powerPack',desc:'More speed and pull from the motor.'});if(bike)list.push({label:'Speed dongle',sub:c.speedDongle?'Fitted':'Not fitted',icon:'↑',open:'stage:speedDongle',desc:'Unlocks 20 mph more top speed.'});return{crumb:'Performance',focus:'engine',kind:'list',items:list,stats:true};}
  if(P[0]==='stage'){const k=P[1],row=PERF.find(r=>r[0]===k);const names=k==='powerPack'?['Factory battery','Street battery','Long-range battery','Sport battery','Race battery']:k==='speedDongle'?['Not fitted','Fitted (+20 mph)']:['Factory','Stage 1','Stage 2'];
   return{crumb:'Performance › '+(row?row[1]:k==='powerPack'?'Battery':'Speed dongle'),focus:'engine',kind:'list',stats:true,items:names.map((n,i)=>item({label:n,change:{[k]:i},fitted:Number(c[k]||0)===i,desc:row?row[2]:k==='powerPack'?'More speed and pull from the motor.':'Unlocks 20 mph more top speed.'}))};}
  return build('root');}
 const cap=s=>String(s||'').replace(/^./,m=>m.toUpperCase());
 function perfSummary(c,d){const n=PERF.reduce((a,[k])=>a+(c[k]||0),0)+(c.powerPack||0)+(c.speedDongle?1:0);return n?n+' upgrade'+(n>1?'s':'')+' fitted':'Factory';}
 /* ---- drawing ---- */
 const top=()=>stack[stack.length-1];
 function draw(){if(closed)return;const o=owned(),d=def();
  if(!o||!d){el.innerHTML=`<div class="cmods-panel"><div class="cmods-banner"><small>CUSTOMIZE</small><h2>${esc(sim.world.serviceById[serviceId]?.name||'Workshop')}</h2></div><div class="cmods-list"><p style="padding:18px">You do not own a vehicle that can be customized here yet. Buy one at a dealership first.</p></div><div class="cmods-foot"><button class="cmods-buy open" data-leave>Leave</button></div></div>`;el.querySelector('[data-leave]').onclick=leave;return;}
  page=build(top().page);me.focus=page.focus;items=page.items;const sel=Math.min(top().sel,Math.max(0,items.length-1));top().sel=items[sel]?.sep?sel+1:sel;
  const list=eligible(),l=look();
  el.innerHTML=`<div class="cmods-panel"><div class="cmods-banner"><small>${physical?'IN THE BAY':'CUSTOMIZE'}</small><h2>${esc(sim.world.serviceById[serviceId]?.name||'Workshop')}</h2></div>
  <div class="cmods-car"><i class="sw" style="background:${l.primary}"></i><span class="nm">${esc(d.name)}</span>${!physical&&list.length>1?'<button data-car="-1" aria-label="Previous vehicle">‹</button><button data-car="1" aria-label="Next vehicle">›</button>':''}<span class="cmods-wallet">${money(walletShown)}</span></div>
  <div class="cmods-crumb"><span>${esc(page.crumb)}</span><span>${page.kind==='grid'?items.filter(x=>!x.custom).length+' colours':page.kind==='list'?items.filter(x=>!x.sep).length+' options':''}</span></div>
  <div class="cmods-list ${slide}">${page.kind==='grid'?gridHtml():page.kind==='picker'?pickerHtml():listHtml()}</div>
  <div class="cmods-foot"><div class="nm"><span data-fn></span><b data-fp></b></div><div class="ds" data-fd></div><button class="cmods-buy" data-buy></button><div class="cmods-msg" role="status">${esc(message)}</div></div></div>
  ${statsHtml()}${physical?'<div class="cmods-cam"><button data-cam="l" aria-label="Turn the view left">↶</button><button data-cam="r" aria-label="Turn the view right">↷</button><button data-cam="w">Whole car</button></div>':'<div class="cmods-stage"><img alt="" data-st="0"><img alt="" data-st="1" style="opacity:0"></div>'}
  ${mobile()?'':'<div class="cmods-hint"><span><kbd>↑↓</kbd>Choose</span><span><kbd>Enter</kbd>'+(page.kind==='list'?'Select':'Buy')+'</span><span><kbd>Esc</kbd>Back</span>'+(physical?'<span><kbd>Q</kbd><kbd>E</kbd>Turn</span><span><kbd>Drag</kbd>Look round</span>':'')+'</div>'}<div class="cmods-toast"></div>`;
  slide='';wire();select(top().sel,true);}
 function listHtml(){return items.map((it,i)=>it.sep?'<div class="cmods-sep"></div>':`<button class="cmods-row${it.leave?' leave':''}" data-i="${i}">${it.swatch?`<i class="sw" style="background:${it.swatch2?`linear-gradient(135deg,${it.swatch} 50%,${it.swatch2} 50%)`:it.swatch}"></i>`:`<span class="ic">${it.icon||''}</span>`}<span class="lbl">${esc(it.label)}${it.sub?`<small>${esc(it.sub)}</small>`:''}</span>${it.fitted?'<span class="tick">✓ FITTED</span>':it.open?(it.tag?`<span class="px${it.own?' own':''}">${esc(it.tag)}</span>`:'')+'<span class="chev">›</span>':it.leave?'':`<span class="px${it.own?' own':''}">${esc(it.tag||(it.q&&!it.q.ok?'—':it.price?money(it.price):'FREE'))}</span>`}</button>`).join('');}
 function gridHtml(){return '<div class="cmods-grid">'+items.map((it,i)=>`<button class="cmods-tile${it.fitted?' fit':''}${it.off?' off':''}${it.custom?' custom':''}" data-i="${i}" title="${esc(it.label)}" aria-label="${esc(it.label)}" style="${it.hex?'background:'+it.hex:''}">${it.custom?'<span>Mix</span>':it.off?'OFF':''}</button>`).join('')+'</div>';}
 /* custom colour mixer: hue, colour strength and brightness */
 function pickerStart(){const key=page.key,l=look(),c=cur();const start=key.startsWith('paint')?l.primary:key==='rim'?hex(c.wheelColor??0xb9c6c8):key==='glow'?hex(c.underglowColor??0x65b5ff):key==='wrap1'?l.primary:l.secondary||'#dd4939';if(!picker||picker.key!==key)picker={key,...toHsv(start),row:0};}
 function pickerHex(){return fromHsv(picker.h,picker.s,Math.max(.04,picker.v));}
 function pickerChange(){const h=pickerHex(),l=look(),k=picker.key;if(k.startsWith('paint')){const t=TYPES.find(x=>x.key===k.split(':')[1])||TYPES[0];return paintChange(t,h);}if(k==='rim')return{wheelColor:num(h)};if(k==='glow')return{underglow:1,underglowColor:num(h)};return{finish:{id:l.id,primary:k==='wrap1'?h:l.primary,secondary:k==='wrap2'?h:l.secondary}};}
 function pickerHtml(){pickerStart();const h=pickerHex(),rows=[['Colour','hue',picker.h/360,'linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)'],['Strength','s',picker.s,`linear-gradient(90deg,${fromHsv(picker.h,0,Math.max(.04,picker.v))},${fromHsv(picker.h,1,Math.max(.04,picker.v))})`],['Brightness','v',picker.v,`linear-gradient(90deg,#000,${fromHsv(picker.h,picker.s,1)})`]];
  return `<div class="cmods-picker"><div class="cmods-swatch-big" data-big style="background:${h}"></div>${rows.map(([n,k,f,bg],i)=>`<div class="cmods-sl${picker.row===i?' sel':''}" data-row="${i}"><label><span>${n}</span><span>${Math.round(f*100)}%</span></label><div class="cmods-track" data-k="${k}" style="background:${bg}"><i style="left:${f*100}%"></i></div></div>`).join('')}</div>`;}
 function statsHtml(){const d=def();if(!d)return '';const show=!physical||!portrait()||page?.stats;return `<div class="cmods-stats${page?.stats?'':' hide-small'}"${show?'':' style="display:none"'}><h4>PERFORMANCE</h4>${statRows(d).map(r=>`<div class="cmods-stat" data-stat="${r[0]}"><label><span>${r[1]}</span><b></b></label><div class="cmods-bar"><i class="b"></i><i class="u"></i><i class="d"></i></div></div>`).join('')}</div>`;}
 const statRows=d=>[['topSpeed','Top speed',100],['acceleration','Acceleration',20],['braking','Braking',24],['traction','Grip',18],...(d.electric?[['battery','Motor',2]]:[])];
 function stats(next){const d=def();if(!d||!V().performance)return;let a,b;try{a=V().performance(d.id,cur());b=V().performance(d.id,next||cur());}catch(e){return;}
  for(const [k,n,max]of statRows(d)){const box=el.querySelector(`[data-stat="${k}"]`);if(!box)continue;const A=Math.min(100,a[k]/max*100),B=Math.min(100,b[k]/max*100),lo=Math.min(A,B);box.querySelector('.b').style.width=lo+'%';const up=box.querySelector('.u'),dn=box.querySelector('.d');up.style.left=dn.style.left=lo+'%';up.style.width=(B>A?B-A:0)+'%';dn.style.width=(B<A?A-B:0)+'%';
   box.querySelector('b').textContent=k==='topSpeed'?Math.round(b[k]/.44704)+' mph':k==='battery'?b[k].toFixed(2)+'x':(b[k]).toFixed(1);}}
 /* ---- choosing ---- */
 function select(i,first=false){if(!items.length&&page.kind!=='picker'){foot(null);return;}if(page.kind==='picker'){top().sel=0;foot({label:'Custom colour'});preview(pickerChange());paintPicker();return;}
  i=Math.max(0,Math.min(items.length-1,i));if(items[i]?.sep)i=Math.max(0,Math.min(items.length-1,i+(i>top().sel?1:-1)));top().sel=i;const it=items[i];
  el.querySelectorAll('[data-i]').forEach(b=>b.classList.toggle('sel',Number(b.dataset.i)===i));const node=el.querySelector(`[data-i="${i}"]`);if(node){if(first){const box=el.querySelector('.cmods-list');if(box)box.scrollTop=Math.max(0,node.offsetTop-box.clientHeight/2+node.offsetHeight/2);}else node.scrollIntoView?.({block:'nearest',behavior:'smooth'});}
  foot(it);preview(it?.change||null);}
 function foot(it){const fn=el.querySelector('[data-fn]'),fp=el.querySelector('[data-fp]'),fd=el.querySelector('[data-fd]'),b=el.querySelector('[data-buy]');if(!fn)return;
  if(page.kind==='picker'){const ch=pickerChange(),q=quote(ch),fitted=q.ok&&q.rows.length===0;fn.textContent='Custom colour';fp.textContent=q.ok?(fitted?'':q.price?money(q.price):'FREE'):'';fd.textContent='← → to change · ↑ ↓ to pick a slider';b.className='cmods-buy'+(fitted?' fitted':'');b.disabled=busy||!q.ok||fitted;b.textContent=busy?'Fitting…':fitted?'✓ Fitted':q.ok&&!q.affordable?'Not enough money':'Buy'+(q.price?' · '+money(q.price):'');return;}
  if(!it){fn.textContent='';fp.textContent='';fd.textContent='';b.style.visibility='hidden';return;}b.style.visibility='';
  fn.textContent=it.label;fd.textContent=it.desc||it.sub||'';
  if(it.leave){fp.textContent='';b.className='cmods-buy open';b.disabled=busy;b.textContent=onFinish?'Drive out':'Leave';return;}
  if(it.open){fp.textContent=it.fitted?'✓':'';b.className='cmods-buy open';b.disabled=busy;b.textContent='Open';return;}
  const q=it.q||quote(it.change);fp.textContent=it.fitted?'':q.ok?(q.price?money(q.price):'FREE'):'';b.className='cmods-buy'+(it.fitted?' fitted':'');b.disabled=busy||it.fitted||!q.ok;b.textContent=busy?'Fitting…':it.fitted?'✓ Fitted':!q.ok?(q.message||'Not available'):!q.affordable?'Not enough money':'Buy'+(q.price?' · '+money(q.price):' · Free');}
 function preview(change){clearTimeout(previewTimer);const run=()=>{if(closed)return;const q=change?quote(change):null,next=q?.ok?q.next:null;onPreview(next);stats(next);stage(next);};if(change)previewTimer=setTimeout(run,45);else run();}
 /* the picture for a shop without a bay (Redfern Motors) */
 function stage(next){if(physical)return;clearTimeout(stageTimer);stageTimer=setTimeout(()=>{if(closed||!scene?.vehiclePreview)return;const d=def();if(!d)return;let src='';try{src=scene.vehiclePreview(d.id,next||cur(),{angle:ANGLE[me.focus]??.637});}catch(e){return;}const imgs=el.querySelectorAll('[data-st]');if(imgs.length<2)return;const on=[...imgs].find(i=>i.style.opacity!=='0')||imgs[0],off=on===imgs[0]?imgs[1]:imgs[0];if(on.getAttribute('src')===src)return;if(!on.getAttribute('src')){on.src=src;return;}off.src=src;off.style.opacity='1';on.style.opacity='0';},60);}
 function paintPicker(){const box=el.querySelector('.cmods-picker');if(!box)return;const h=pickerHex();box.querySelector('[data-big]').style.background=h;const vals={hue:picker.h/360,s:picker.s,v:picker.v};box.querySelectorAll('.cmods-sl').forEach((r,i)=>{r.classList.toggle('sel',picker.row===i);const k=r.querySelector('[data-k]').dataset.k;r.querySelector('i').style.left=vals[k]*100+'%';r.querySelector('label span:last-child').textContent=Math.round(vals[k]*100)+'%';});
  const tr=box.querySelectorAll('[data-k]');tr[1].style.background=`linear-gradient(90deg,${fromHsv(picker.h,0,Math.max(.04,picker.v))},${fromHsv(picker.h,1,Math.max(.04,picker.v))})`;tr[2].style.background=`linear-gradient(90deg,#000,${fromHsv(picker.h,picker.s,1)})`;}
 function pickerSet(k,f){f=Math.max(0,Math.min(1,f));if(k==='hue')picker.h=f*360;else picker[k]=f;paintPicker();foot(null);preview(pickerChange());}
 function activate(i){if(busy)return;const it=page.kind==='picker'?null:items[i];if(page.kind==='picker'){buy({label:'Custom colour',change:pickerChange()});return;}if(!it||it.sep)return;if(it.leave){leave();return;}if(it.open){push(it.open);return;}buy(it);}
 function push(name){stack.push({page:name,sel:0});slide='in';message='';picker=name.startsWith('custom')?null:picker;draw();}
 function back(){if(stack.length<=1)return false;stack.pop();slide='back';message='';draw();return true;}
 async function buy(it){if(busy||closed)return;const q=quote(it.change);if(it.fitted||q.ok&&q.rows.length===0){toast('Already fitted');return;}
  if(!q.ok){say(q.message||'Not available here.',true);return;}if(!q.affordable){say('Not enough money — '+money(q.price-sim.profile.wallet)+' more needed.',true);return;}
  busy=true;message='';foot(page.kind==='picker'?null:items[top().sel]);const token='mods-'+Date.now()+'-'+(sim.profile.revision||0)+'-'+Math.random().toString(36).slice(2,7);let r;
  try{r=onlineCommerce?await onlineCommerce('mechanic',{item:id,changes:it.change,token}):M().apply(sim,id,it.change,token,serviceId);}catch(e){r={ok:false,message:e.message||'That did not go through. Try again.'};}
  busy=false;if(closed)return;if(r?.ok){let saved=true;try{saved=(await onSave())!==false;}catch(e){saved=false;}message=saved?'':'Fitted, but saving failed. Your change is kept; it will save next time.';draw();tweenWallet();toast(it.label+' fitted'+(q.price?' · '+money(q.price):''));}
  else{say(r?.message||'That did not go through. Try again.',true);}}
 function say(t,bad){message=t;const m=el.querySelector('.cmods-msg');if(m)m.textContent=t;if(bad){const p=el.querySelector('.cmods-foot');p?.classList.remove('cmods-shake');void p?.offsetWidth;p?.classList.add('cmods-shake');toast(t,true);}foot(page.kind==='picker'?null:items[top().sel]);}
 function toast(t,bad){const n=el.querySelector('.cmods-toast');if(!n)return;n.textContent=t;n.classList.toggle('bad',!!bad);n.classList.add('on');clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.classList.remove('on'),1700);}
 function tweenWallet(){const to=sim.profile.wallet,from=walletShown,t0=performance.now();clearInterval(walletTimer);const w=()=>el.querySelector('.cmods-wallet');if(from===to)return;w()?.classList.add('spent');walletTimer=setInterval(()=>{const f=Math.min(1,(performance.now()-t0)/650),e=1-Math.pow(1-f,3);walletShown=Math.round(from+(to-from)*e);const n=w();if(n)n.textContent=money(walletShown);if(f>=1){clearInterval(walletTimer);setTimeout(()=>w()?.classList.remove('spent'),400);}},16);}
 /* ---- input ---- */
 function wire(){el.querySelectorAll('[data-i]').forEach(b=>{const i=Number(b.dataset.i);b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&top().sel!==i)select(i);});b.addEventListener('click',e=>{e.preventDefault();const touch=e.pointerType==='touch'||e.pointerType==='pen';/* a finger: the first tap shows it on the car, the second (or Buy) buys; menus open at once */if(touch&&top().sel!==i&&!items[i]?.open&&!items[i]?.leave){select(i);return;}if(top().sel!==i)select(i);activate(i);});});
  el.querySelector('[data-buy]')?.addEventListener('click',()=>activate(top().sel));
  el.querySelectorAll('[data-car]').forEach(b=>b.onclick=()=>{const list=eligible(),k=list.findIndex(x=>x.id===id);id=list[(k+Number(b.dataset.car)+list.length)%list.length].id;stack=[{page:'root',sel:0}];message='';slide='in';draw();});
  el.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>turn(b.dataset.cam));
  el.querySelectorAll('.cmods-sl').forEach((r,i)=>{r.addEventListener('pointerdown',()=>{picker.row=i;paintPicker();});const tr=r.querySelector('[data-k]');const at=e=>{const b=tr.getBoundingClientRect();pickerSet(tr.dataset.k,(e.clientX-b.left)/Math.max(1,b.width));};tr.addEventListener('pointerdown',e=>{e.preventDefault();tr.setPointerCapture?.(e.pointerId);at(e);const mv=ev=>at(ev),up=()=>{tr.removeEventListener('pointermove',mv);tr.removeEventListener('pointerup',up);tr.removeEventListener('pointercancel',up);};tr.addEventListener('pointermove',mv);tr.addEventListener('pointerup',up);tr.addEventListener('pointercancel',up);});});}
 function turn(k){me.turn=k==='w'?0:(me.turn||0)+(k==='l'?-.4:.4);}
 /* dragging across the 3D view turns the camera all the way round */
 let drag=null;const down=e=>{if(!physical||closed||e.target?.tagName!=='CANVAS')return;drag={id:e.pointerId,x:e.clientX};},move=e=>{if(drag&&drag.id===e.pointerId){me.turn=(me.turn||0)+(e.clientX-drag.x)*.008;drag.x=e.clientX;}},up=e=>{if(drag&&drag.id===e.pointerId)drag=null;};
 document.addEventListener('pointerdown',down,true);document.addEventListener('pointermove',move,true);document.addEventListener('pointerup',up,true);document.addEventListener('pointercancel',up,true);
 el.addEventListener('mousedown',e=>{if(e.target.closest('.cmods-row,.cmods-tile,.cmods-buy,.cmods-cam button,.cmods-car button'))e.preventDefault();});
 function cols(){const g=el.querySelector('.cmods-grid');if(!g)return 6;return getComputedStyle(g).gridTemplateColumns.split(' ').length||6;}
 function key(e){if(closed||e.defaultPrevented)return;if(!el.isConnected){teardown();return;}if(e.target?.closest?.('input,textarea,select,[contenteditable="true"],.platdo-os'))return;const k=e.code;let used=true;const sel=top().sel;
  if(k==='Escape'){e.preventDefault();e.stopImmediatePropagation();if(!e.repeat&&!busy){if(!back())leave();}return;}
  if(page?.kind==='picker'){const ks=['hue','s','v'];if(k==='ArrowUp'||k==='KeyW')picker.row=(picker.row+2)%3,paintPicker();else if(k==='ArrowDown'||k==='KeyS')picker.row=(picker.row+1)%3,paintPicker();else if(k==='ArrowLeft'||k==='KeyA'||k==='ArrowRight'||k==='KeyD'){const kk=ks[picker.row],step=(e.shiftKey?.1:.025)*(k==='ArrowLeft'||k==='KeyA'?-1:1),v=kk==='hue'?picker.h/360:picker[kk];pickerSet(kk,kk==='hue'?((v+step)%1+1)%1:v+step);}else if(k==='Enter'||k==='Space'||k==='NumpadEnter'){if(!e.repeat)activate(0);}else if(k==='Backspace'){if(!e.repeat)back();}else if(k==='KeyQ'||k==='KeyE')turn(k==='KeyQ'?'l':'r');else used=false;}
  else if(k==='ArrowUp'||k==='KeyW')select(page.kind==='grid'?sel-cols():sel-1);else if(k==='ArrowDown'||k==='KeyS')select(page.kind==='grid'?sel+cols():sel+1);else if(page.kind==='grid'&&(k==='ArrowLeft'||k==='KeyA'))select(sel-1);else if(page.kind==='grid'&&(k==='ArrowRight'||k==='KeyD'))select(sel+1);else if(page.kind==='list'&&(k==='ArrowRight'||k==='KeyD')&&items[sel]?.open)activate(sel);else if(page.kind==='list'&&(k==='ArrowLeft'||k==='KeyA'))back();else if(k==='Enter'||k==='Space'||k==='NumpadEnter'){if(!e.repeat)activate(sel);}else if(k==='Backspace'){if(!e.repeat)back();}else if(k==='KeyQ'||k==='KeyE')turn(k==='KeyQ'?'l':'r');else if(k==='Home')select(0);else if(k==='End')select(items.length-1);else used=false;
  if(used){e.preventDefault();e.stopImmediatePropagation();}}
 document.addEventListener('keydown',key,true);
 const onResize=()=>{if(!closed)draw();};root.addEventListener('resize',onResize);
 /* ---- leaving ---- */
 function teardown(){closed=true;me.closed=true;if(active===me)active=null;cam=null;clearTimeout(previewTimer);clearTimeout(stageTimer);clearTimeout(toastTimer);clearInterval(walletTimer);document.removeEventListener('keydown',key,true);root.removeEventListener('resize',onResize);document.removeEventListener('pointerdown',down,true);document.removeEventListener('pointermove',move,true);document.removeEventListener('pointerup',up,true);document.removeEventListener('pointercancel',up,true);}
 let saveFailed=false;
 async function leave(){if(busy||closed)return;busy=true;foot(items[top().sel]);try{if(saveFailed||onFinish){if(await onSave()===false){saveFailed=true;say('Could not save. Your changes are kept here. Try again before leaving.',true);return;}}onPreview(null);if(onFinish){if(await onFinish()===false)return;}teardown();el.remove();onClose();}catch(e){say(e.message||'Could not leave the workshop. Try again.',true);}finally{busy=false;if(!closed)foot(items[top().sel]);}}
 draw();
 return{finish(){if(closed)return;if(!back())leave();},leave,close(){if(closed)return;teardown();onPreview(null);el.remove();onClose();},element:el,
  /* for tests */get page(){return top().page;},get selected(){return top().sel;},go(name){stack.push({page:name,sel:0});draw();},pick(i){select(i);},press(i){activate(i??top().sel);},back,focus:()=>me.focus,items:()=>items.map(x=>({label:x.label,fitted:!!x.fitted,price:x.price,open:x.open||null}))};
}
root.CityModsUI={open,install,get active(){return active;}};
})(typeof window!=='undefined'?window:globalThis);
