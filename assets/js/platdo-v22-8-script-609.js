
/* PLATDO City: the main menu's tour of the City (V15.6). Game only.
 * The menu shows the live City behind it (Stinky Poopy Diaper Mode is always on). Since the first house and the mansion
 * beside it are gone, the menu no longer looks at them: a camera glides slowly through a list of shots round the map
 * (the beach from the sea, the beach-front shops on Coast Boulevard, the beach, the casino, The Copper Kettle, Wokstar
 * and the houses of Lantern Street, downtown from the air, the hill mansions, the marina, the stunt park and the airport) and fades through black between them.
 * It is a free camera, not a drone: the horizon stays level, nothing tilts or banks, and no drone screen or propellers.
 * An invisible player stands at the middle of what each shot looks at, so the City's own crowd, traffic and beach life
 * are there; at each cut they are filled in round the new place while the screen is black.
 * The menu's time-of-day slider still sets the hour: the tour keeps it as it steps the City. */
(function(root){'use strict';
// [name, camera from [x,y,z], camera to, look from [x,y,z], look to, seconds, field of view, 'abs']. The heights are
// metres above the ground (or the sea) under each point, unless the shot ends in 'abs' (then they are the world's own).
/* V21.2 */const scened=(s,key)=>{s.scene=key;return s;};
const SHOTS=[
 ['beach from the sea',[-300,20,1010],[-150,20,1000],[-230,2,770],[-140,2,770],11,52],
 ['coast boulevard shops',[-254,5.2,716],[-190,5.2,716],[-236,3,688],[-172,3,688],10,58],
 /* V21.2: shots with a scene played out in them (see SCENES) */scened(['stunt riders',[-340,2.1,733.5],[-190,2.1,733.5],[-333,1,723],[-185,1,723],11,50],'riders'),
 ['the beach',[-200,1.7,820],[-150,1.7,828],[-160,1,870],[-110,1,878],10,58],
 ['the casino',[-82,7,742],[0,7,742],[-50,4,700],[-30,4,700],10,55],
 ['the copper kettle',[-168,2.2,652],[-232,2.2,652],[-196,4,626],[-204,4,626],10,58],
 scened(['street fight',[-216.6,1.7,656],[-215.3,1.6,655.2],[-211.4,1.15,649.6],[-211.4,1.15,649.6],10,48],'fight'),
 ['wokstar on lantern street',[-200,2.6,513],[-142,2.6,513],[-188,3.2,490],[-146,3.2,484],10,60],
 scened(['shoot-out',[-125,1.75,516.5],[-123,2.15,513.5],[-110.5,1.15,515],[-110.5,1.15,515],11,50],'shootout'),
 ['downtown',[-60,85,560],[60,85,560],[40,25,360],[110,25,360],11,55],
 ['hill mansions',[100,150,-150],[200,150,-162],[200,118,-252],[250,118,-252],11,52,'abs'],
 ['the marina',[-650,9,706],[-690,9,712],[-712,1,662],[-726,1,650],10,56],
 ['the stunt park',[-680,70,-960],[-790,70,-975],[-755,15,-1052],[-760,15,-1060],11,55],
 ['the airport',[290,14,-1150],[440,14,-1150],[372,8,-1223],[380,8,-1230],11,55]
];
const FADE=.75,ease=t=>t*t*(3-2*t),lerp=(a,b,t)=>a+(b-a)*t;
/* V16.3: on the City title screen the player's own character stands on a flying Sky Scout drone just under the name card.
 * It is drawn on its own small see-through canvas that sits over the menu's fade and under the buttons, so it never fades
 * out at a cut and never pushes into a building; its sun and sky light copy the City's (seen from the same side as the
 * City's camera), so it suits the time of day. One rider is kept for the whole visit (its picture is set up once); it is
 * hidden whenever no name card is on the screen (the main menu, settings, the game itself). */
const Rider={
 state:null,failed:false,
 card(){const el=root.document?.querySelector('#cityRoot .city-title-avatar-name');if(!el||el.closest('[hidden]'))return null;const r=el.getBoundingClientRect();return r.width>0&&r.height>0?r:null;},
 hide(){const s=this.state;if(s&&s.canvas.style.display!=='none')s.canvas.style.display='none';},
 setup(){if(this.state||this.failed)return this.state;const T=root.THREE,doc=root.document;if(!T||!doc||!root.CityPeopleModels||!root.CityDrone?.model)return null;
  const canvas=doc.createElement('canvas');canvas.id='cityMenuRider';canvas.setAttribute('aria-hidden','true');canvas.style.cssText='position:absolute;left:0;top:0;pointer-events:none;display:none';
  let renderer;try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,premultipliedAlpha:true,powerPreference:'low-power'});}catch(e){this.failed=true;return null;}
  renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(28,.8,.1,60),hemi=new T.HemisphereLight('#d8e8f0','#8d886e',2.1),sun=new T.DirectionalLight('#ffe9ce',2.65),fill=new T.AmbientLight('#d6dbdc',.15);scene.add(hemi,sun,sun.target,fill);
  const craft=root.CityDrone.model(T,0),rig=new T.Group();craft.drone.scale.setScalar(3.4);rig.add(craft.drone);scene.add(rig);rig.updateMatrixWorld(true);const box=new T.Box3().setFromObject(craft.drone);craft.top=box.max.y;craft.bottom=box.min.y;
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();if(this.state)this.state.lost=true;});canvas.addEventListener('webglcontextrestored',()=>{if(this.state)this.state.lost=false;});
  this.state={T,canvas,renderer,scene,camera,hemi,sun,fill,craft,rig,model:null,key:null,tour:null,t:0,w:0,h:0,dir:new T.Vector3(),lost:false};return this.state;},
 // the character in the player's own clothes (rebuilt only when the look changes)
 dress(s,tour){if(s.tour===tour&&s.model)return true;s.tour=tour;const v=tour.view,a=v.player?.appearance||v.playerAppearance?.();if(!a)return false;let key;try{key=JSON.stringify(a);}catch(e){key=String(a.appearanceKey||a.id);}if(key===s.key&&s.model)return true;
  const P=root.CityPeopleModels;if(s.model){s.rig.remove(s.model);try{P.dispose?.(s.model);}catch(e){}s.model=null;}try{s.model=P.create(a,{lod:0,modelDetail:tour.scene?.modelDetail||5});}catch(e){tour.error=String(e);return false;}s.model.position.set(0,s.craft.top,0);s.rig.add(s.model);s.key=key;return true;},
 update(tour,dt){const card=this.card();if(!card){this.hide();return;}const s=this.setup();if(!s||s.lost||!this.dress(s,tour)){this.hide();return;}
  const doc=root.document,host=doc.getElementById('cityRoot');if(!host){this.hide();return;}const fade=host.querySelector('#cityMenuFade'),base=fade||host.querySelector('#cityCanvas');if(base&&s.canvas.previousElementSibling!==base)base.after(s.canvas);else if(!base&&s.canvas.parentElement!==host)host.prepend(s.canvas);
  // under the card, about two fifths of the screen high
  const hr=host.getBoundingClientRect(),H=Math.round(Math.max(170,Math.min(560,hr.height*.4))),W=Math.round(H*.8);let left=card.left+card.width/2-hr.left-W/2;left=Math.max(4,Math.min(left,hr.width-W-4));const top=card.bottom-hr.top+2;
  s.canvas.style.left=Math.round(left)+'px';s.canvas.style.top=Math.round(top)+'px';if(s.w!==W||s.h!==H){s.w=W;s.h=H;s.renderer.setPixelRatio(Math.min(2,root.devicePixelRatio||1));s.renderer.setSize(W,H,false);s.canvas.style.width=W+'px';s.canvas.style.height=H+'px';s.camera.aspect=W/H;s.camera.updateProjectionMatrix();}
  if(s.canvas.style.display==='none')s.canvas.style.display='block';
  // hovering: a slow bob and a little sway, turned a little towards the middle of the screen
  s.t+=Math.min(dt||0,.1);const t=s.t,P=root.CityPeopleModels,head=s.craft.top+1.82,span=head-s.craft.bottom,mid=(head+s.craft.bottom)/2,dist=span*1.16/2/Math.tan(14*Math.PI/180);
  s.rig.position.y=Math.sin(t*1.6)*.05;s.rig.rotation.y=-.35+Math.sin(t*.25)*.22;s.craft.drone.rotation.set(Math.sin(t*.9)*.025,0,Math.sin(t*.7)*.03);try{s.craft.animate?.(Math.min(dt||1/60,.1),{climb:.05,grounded:false});}catch(e){}
  try{P.animate(s.model,{mode:'idle',speed:0,grounded:true},t,Math.min(dt||1/60,.1));}catch(e){}
  s.camera.position.set(0,mid+dist*.2,dist);s.camera.lookAt(0,mid,0);s.camera.updateMatrixWorld();
  // the City's light, from the same side of the picture as on the City's camera
  const sc=tour.scene;if(sc?.sun){const mc=sc.camera;s.dir.copy(sc.sun.position).sub(sc.sun.target?.position||{x:0,y:0,z:0}).normalize();if(mc?.matrixWorldInverse)s.dir.transformDirection(mc.matrixWorldInverse).transformDirection(s.camera.matrixWorld);if(s.dir.y<.15)s.dir.y=.15;s.dir.normalize();s.sun.position.copy(s.dir).multiplyScalar(20);s.sun.color.copy(sc.sun.color);s.sun.intensity=Math.max(.7,sc.sun.intensity);}
  if(sc?.hemi){s.hemi.color.copy(sc.hemi.color);s.hemi.groundColor.copy(sc.hemi.groundColor);s.hemi.intensity=Math.max(1.1,sc.hemi.intensity);}if(sc?.fill){s.fill.color.copy(sc.fill.color);s.fill.intensity=sc.fill.intensity;}if(sc?.renderer)s.renderer.toneMappingExposure=sc.renderer.toneMappingExposure;
  s.renderer.render(s.scene,s.camera);}
};
/* V21.2: action scenes. Three shots of the tour play out a scene with people put there for it (taken away at the cut):
 * stunt riders pulling wheelies down Coast Boulevard with a hand trailing by the road (the camera rides along), a shoot-out
 * between officers behind their cars and robbers behind theirs across a street, and a fist fight on a pavement with people
 * watching. They use the City's own people, faces, guns, punches and falls; nothing is saved and no sound is made. */
const pickLook=(seed,fam)=>{const P=root.CityPeople;if(!P?.catalog?.length)return undefined;for(let k=0;k<80;k++){const a=P.catalog[(seed*7919+k*104729)%P.catalog.length];if(!fam||fam.includes(a.family))return a;}return P.catalog[seed%P.catalog.length];};
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
function fxLayer(tour){if(tour.fx)return tour.fx;const T=root.THREE,host=tour.scene?.dynamic||tour.scene?.scene,doc=root.document;if(!T||!host||!doc)return null;const group=new T.Group();group.name='menu scene effects';host.add(group);
 const c=doc.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(255,252,230,1)');g.addColorStop(.28,'rgba(255,205,100,.9)');g.addColorStop(1,'rgba(255,150,40,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const beam=new T.CylinderGeometry(.012,.012,1,5,1,true);beam.rotateX(Math.PI/2);
 tour.fx={group,list:[],flashMat:new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),tracerMat:new T.MeshBasicMaterial({color:'#ffe0a0',transparent:true,opacity:.85,depthWrite:false,blending:T.AdditiveBlending}),beam};return tour.fx;}
function shot(tour,from,to){const F=fxLayer(tour),T=root.THREE;if(!F)return;const s=new T.Sprite(F.flashMat);s.position.set(from.x,from.y,from.z);s.scale.setScalar(.45+Math.random()*.2);F.group.add(s);F.list.push({o:s,life:.06});
 const d=Math.hypot(to.x-from.x,to.y-from.y,to.z-from.z),m=new T.Mesh(F.beam,F.tracerMat);m.position.set((from.x+to.x)/2,(from.y+to.y)/2,(from.z+to.z)/2);m.lookAt(to.x,to.y,to.z);m.scale.set(1,1,d);F.group.add(m);F.list.push({o:m,life:.05});}
function fxStep(tour,dt){const F=tour.fx;if(!F)return;F.list=F.list.filter(e=>{e.life-=dt;if(e.life>0)return true;e.o.removeFromParent();return false;});}
function fxClear(tour){const F=tour.fx;if(!F)return;for(const e of F.list)e.o.removeFromParent();F.list=[];}
// a person put down for a scene: they stay where they are put (persistent), facing yaw
function actor(v,id,x,z,yaw,a,extra={}){const y=v.world.groundHeight(x,z,(v.world.terrainHeight?.(x,z)??0)+2);const n=v.spawnNPC({id,x,y:Number.isFinite(y)?y:0,z,yaw,persistent:true,appearance:a,mode:'idle',speed:0,...extra});if(n){n.yaw=yaw;n.speed=0;}return n;}
function car(v,id,type,x,z,yaw){const y=v.world.groundHeight(x,z);const c=v.spawnVehicle(type,id,{x,y,z,yaw});if(c){c.engine=false;c.parkedCar=true;}return c;}
const SCENES={
 riders:{
  crowd:n=>Math.abs(n.z-723)+Math.max(0,n.x+150)+Math.max(0,-340-n.x),
  setup(t){const v=t.view,V=root.CityVehicles,types=['kestrel-s','volt-rs','comet-r'].filter(id=>V?.byId?.[id]);if(!types.length)return null;const bikes=[];
   for(const[i,[dx,z]]of[[0,722.4],[-5.5,723.9],[-10.5,722.9]].entries()){const x=-336+dx,c=v.spawnVehicle(types[i%types.length],'menu-stunt-'+i,{x,y:v.world.groundHeight(x,z),z,yaw:Math.PI/2},{traffic:true});if(!c)continue;
    c.driverAppearance=pickLook(31+i*17,['athletic','street-casual','nightlife']);c.seatOccupants[0]='menu-stunt-rider-'+i;c.ai={path:[],index:0,timer:0};c.engine=true;c.vx=12.5;c.vz=0;c.speed=12.5;c.handDrag=0;c.handDragSide='R';c.menuStunt={lane:z,phase:i*1.9,drag:i!==1,dx};bikes.push(c);}
   /* only the people in front of the camera (the beach crowd behind it would only hold up the riders' own figures) */v.npcs=v.npcs.filter(n=>n.z<736&&n.x>-380&&n.x<-110);
   return{bikes};},
  input(t,c,dt){const m=c.menuStunt,cyc=(((t.t+m.phase)%6)+6)%6/6,wheelie=cyc>.12&&cyc<.78,want=Math.PI/2+Math.max(-.25,Math.min(.25,(c.z-m.lane)*.18)),err=wrapA(want-(c.yaw||0)),sp=Math.hypot(c.vx||0,c.vz||0);
   c.handDrag+=((wheelie&&m.drag&&cyc>.28&&cyc<.7?1:0)-c.handDrag)*Math.min(1,dt*4);/* the wheelie is held at about 25 degrees, not pulled over; the others keep their place on the leader */const pitch=c.pitch||0,lean=wheelie?Math.max(0,Math.min(.85,.32+(.44-pitch)*2.4)):0,lead=t.sceneOn?.st?.bikes?.[0],pace=12.5+(lead&&lead!==c?Math.max(-3,Math.min(3,(lead.x+m.dx-c.x)*.55)):0);return{throttle:sp<pace?.8:.15,brake:0,steer:Math.max(-1,Math.min(1,err*1.6)),leanBack:lean};},
  step(t,dt,st){/* nothing else in the riders' lane just ahead of or among them */const live=st.bikes.filter(c=>t.view.vehicles.includes(c));if(!live.length)return;const x0=Math.min(...live.map(c=>c.x))-6,x1=Math.max(...live.map(c=>c.x))+45;t.view.vehicles=t.view.vehicles.filter(c=>st.bikes.includes(c)||!c.traffic||c.z<720.2||c.z>726||c.x<x0||c.x>x1);},
  camera(t,k,st){const live=st.bikes.filter(c=>t.view.vehicles.includes(c));if(!live.length)return null;const cx=live.reduce((s,c)=>s+c.x,0)/live.length,y=live[0].y||0;return{position:{x:cx-2.6+k*1.1,y:y+1.55,z:731.3-k*.6},target:{x:cx+1.2,y:y+.95,z:723},fov:46};},
  cleanup(t,st){const v=t.view;v.vehicles=v.vehicles.filter(c=>!st.bikes.includes(c));}
 },
 shootout:{
  crowd:n=>Math.hypot(n.x+112,n.z-515),
  setup(t){const v=t.view,x0=-112,zc=515,L=root.CityPoliceLife,cops=[],robbers=[];
   const types=(root.CityVehicles?.definitions||[]).filter(d=>d.category==='land'&&d.kind==='car'&&!d.premiumProduct&&!['sentinel','mercy','haul'].includes(d.id)).map(d=>d.id);
   const cars=[car(v,'menu-cop-car-0','sentinel',x0-3.6,zc-3.1,1.32),car(v,'menu-cop-car-1','sentinel',x0+3.7,zc-3.3,-1.22),car(v,'menu-getaway',types[3]||'pebble',x0+.4,zc+3.7,1.85)].filter(Boolean);
   for(const[i,[x,z]]of[[x0-3.4,zc-5.3],[x0+3.9,zc-5.5]].entries()){const n=actor(v,'menu-officer-'+i,x,z,0,L?.uniform?.('menu-officer-'+i,'patrol')||pickLook(70+i),{weapon:i?'ridgeline':'kestrel'});if(n)cops.push(n);}
   for(const[i,[x,z]]of[[x0-1.2,zc+5.7],[x0+2.3,zc+5.9]].entries()){const n=actor(v,'menu-robber-'+i,x,z,Math.PI,pickLook(140+i*9,['street-casual','nightlife','athletic']),{weapon:'swift'});if(n)robbers.push(n);}
   for(const n of[...cops,...robbers]){n.menuFire={next:.6+Math.random()*1.4,burst:0,gap:0,up:0};}
   return{x0,zc,cars,cops,robbers,hit:false,panicked:false};},
  step(t,dt,st){const v=t.view;/* no other cars in the scene or in front of the camera */v.vehicles=v.vehicles.filter(c=>st.cars.includes(c)||c.x<st.x0-15||c.x>st.x0+15||Math.abs(c.z-st.zc)>8.5);
   const side=(n,foes)=>{const f=n.menuFire,alive=foes.filter(o=>o.mode!=='incapacitated'&&o.health>1);if(n.mode==='incapacitated'||!alive.length){n.aiming=false;n.crouched=n.mode!=='incapacitated';return;}
    const tgt=alive[Math.floor((t.t*.37+n.x)%alive.length)]||alive[0];n.yaw=Math.atan2(tgt.x-n.x,tgt.z-n.z);
    if(f.burst>0){n.crouched=false;n.aiming=true;f.gap-=dt;if(f.gap<=0){f.burst--;f.gap=.16+Math.random()*.16;const fx=Math.sin(n.yaw),fz=Math.cos(n.yaw),from={x:n.x+fx*.62+fz*.17,y:n.y+1.42,z:n.z+fz*.62-fx*.17},miss=()=> (Math.random()-.5)*1.1;shot(t,from,{x:tgt.x+miss(),y:tgt.y+1.1+(Math.random()-.3)*.8,z:tgt.z+miss()});
      if(!st.panicked){st.panicked=true;for(const o of v.npcs)if(!String(o.id).startsWith('menu-')&&Math.hypot(o.x-st.x0,o.z-st.zc)<60){o.panic=Math.max(o.panic||0,9);o.dangerLocation={x:st.x0,y:n.y,z:st.zc};}}}if(f.burst<=0)f.next=1+Math.random()*1.3;}
    else{n.aiming=false;n.crouched=true;f.next-=dt;if(f.next<=0){f.burst=2+Math.floor(Math.random()*3);f.gap=.25;}}};
   for(const n of st.cops)side(n,st.robbers);for(const n of st.robbers)side(n,st.cops);
   // about halfway through, a robber is hit and goes down
   if(!st.hit&&t.t>5.6&&st.robbers[0]){st.hit=true;const r=st.robbers[0],c=st.cops[0]||{x:r.x,z:r.z-5};const dx=r.x-c.x,dz=r.z-c.z,d=Math.hypot(dx,dz)||1;r.aiming=false;r.crouched=false;
    /* V22.5: a real hit (the body falls as a ragdoll; it used to drop into a lying pose) */try{v.applyImpact(r,{id:'menu-shot-'+Date.now(),source:'bullet',instigator:'menu',point:{x:r.x,y:r.y+1.25,z:r.z},direction:{x:dx/d,y:.05,z:dz/d},impulse:11,baseDamage:140,time:v.time});}catch(e){t.error=String(e);}}},
  camera(t,k,st){const y=t.view.world.groundHeight(st.x0-9,st.zc);return{position:{x:st.x0-9.5+k*1.6,y:y+1.9+k*.3,z:st.zc+1.2-k*2.2},target:{x:st.x0+1,y:y+1.1,z:st.zc},fov:50};},
  cleanup(t,st){const v=t.view,mine=new Set([...st.cops,...st.robbers]);v.npcs=v.npcs.filter(n=>!mine.has(n));v.vehicles=v.vehicles.filter(c=>!st.cars.includes(c));}
 },
 fight:{
  crowd:n=>Math.hypot(n.x+212,n.z-649.6),
  setup(t){const v=t.view,x0=-212,z0=649.6;
   const a=actor(v,'menu-fighter-a',x0,z0,Math.PI/2,pickLook(211,['street-casual','athletic','workwear'])),b=actor(v,'menu-fighter-b',x0+1.15,z0,-Math.PI/2,pickLook(223,['street-casual','nightlife','athletic']));
   /* fists up between swings (a punch held at its start is the guard) */if(a)a.punch={time:0,hand:'right'};if(b)b.punch={time:0,hand:'left'};
   const watchers=[[x0-2.5,z0-1.3],[x0+3.4,z0-1.1],[x0-1.7,z0+1.4],[x0+2.8,z0+1.5]].map(([x,z],i)=>actor(v,'menu-watcher-'+i,x,z,Math.atan2(x0+.57-x,z0-z),pickLook(260+i*13),i===2?{talking:true}:{})).filter(Boolean);
   /* V21.4: two of the watchers spray money from money guns */for(const i of[1,3])if(watchers[i])watchers[i].heldProp='money-gun';
   return{x0,z0,a,b,watchers,turn:0,clock:.8,swing:null,ko:false};},
  step(t,dt,st){const v=t.view,{a,b}=st;if(!a||!b)return;
   for(const n of[a,b])if(n.mode!=='incapacitated'&&n.health>0&&!n.physical&&!n.ragdoll?.active){const o=n===a?b:a;n.yaw=Math.atan2(o.x-n.x,o.z-n.z);if(n.mode==='flinch'&&(n.flinchT-=dt)<=0)n.mode='idle';}
   for(const w of st.watchers){w.face=st.ko&&t.t-st.ko<2?{surprise:1}:null;}
   if(st.swing){const s=st.swing;s.p.punch.time+=dt;if(!s.landed&&s.p.punch.time>.2){s.landed=true;const o=s.o;if(s.knock){st.ko=t.t;o.punch=null;const dx=o.x-s.p.x,dz=o.z-s.p.z,d=Math.hypot(dx,dz)||1;/* V22.5: a real knock-out punch: thrown back and down as a ragdoll */try{v.applyImpact(o,{id:'menu-ko-'+Date.now(),source:'punch',instigator:'menu',point:{x:o.x,y:o.y+1.6,z:o.z},direction:{x:dx/d,y:.15,z:dz/d},impulse:60,baseDamage:140,time:v.time});}catch(e){t.error=String(e);}}
      else{o.hitTime=v.time;o.mode='flinch';o.flinchT=.35;const dx=o.x-s.p.x,dz=o.z-s.p.z,d=Math.hypot(dx,dz)||1;o.x+=dx/d*.1;o.z+=dz/d*.1;}}
    if(s.p.punch.time>.6){s.p.punch={time:0,hand:s.p.punch.hand};st.swing=null;}return;}
   if(st.ko)return;st.clock-=dt;if(st.clock>0)return;
   const p=st.turn%2?b:a,o=p===a?b:a,knock=t.t>5.2&&p===a;st.turn++;st.clock=knock?9:.35+Math.random()*.4;
   // keep about an arm's length apart
   const dx=o.x-p.x,dz=o.z-p.z,d=Math.hypot(dx,dz)||1;if(d>1.12){p.x+=dx/d*(d-1)*.6;p.z+=dz/d*(d-1)*.6;}
   p.punch={time:0,hand:st.turn%3?'right':'left'};st.swing={p,o,knock,landed:false};},
  camera(t,k,st){const y=t.view.world.groundHeight(st.x0,st.z0);return{position:{x:st.x0-3.4+k*1.1,y:y+1.6,z:st.z0+4.9-k*.6},target:{x:st.x0+.55,y:y+1.1,z:st.z0},fov:46};},
  cleanup(t,st){const v=t.view,mine=new Set([st.a,st.b,...st.watchers].filter(Boolean));v.npcs=v.npcs.filter(n=>!mine.has(n));}
 }
};
class Tour{
 constructor(scene,view,options={}){this.scene=scene;this.view=view;this.shots=options.shots||SHOTS;this.i=-1;this.t=0;this.error=null;
  /* V16.2: the black sits just over the City picture, under the menu, so only the scene fades and never the buttons */const doc=root.document,host=doc?.getElementById('cityRoot');if(host){this.el=doc.createElement('div');this.el.id='cityMenuFade';this.el.style.cssText='position:absolute;inset:0;background:#000;opacity:1;pointer-events:none';const canvas=host.querySelector('#cityCanvas');if(canvas&&canvas.parentElement)canvas.after(this.el);else host.prepend(this.el);}
  root.CityMenuTour.current=this;this.next();}
 // the ground under the middle of what the shot looks at
 focus(s){return{x:(s[3][0]+s[4][0])/2,z:(s[3][2]+s[4][2])/2};}
 stand(f){const v=this.view,y=v.world.groundHeight(f.x,f.z,(v.world.terrainHeight?.(f.x,f.z)??0)+2);Object.assign(v.player,{x:f.x,y:(Number.isFinite(y)?y:v.player.y)+.05,z:f.z,mode:'onFoot',vehicleId:null,seat:null,transition:null,physical:null,ragdoll:null,vx:0,vy:0,vz:0,speed:0,health:100,grounded:true});}
 // the shot in world heights: each point's height above the ground (or the sea) under it, unless the shot is 'abs'
 place(s){if(s[7]==='abs'||s._at)return s._at||s;const w=this.view.world,base=(x,z)=>{const g=w.terrainHeight?.(x,z)??w.groundHeight(x,z,0),sea=w.waterHeight?.(x,z,0);return Number.isFinite(sea)&&sea>g?sea:g;},up=p=>[p[0],base(p[0],p[2])+p[1],p[2]];s._at=[s[0],up(s[1]),up(s[2]),up(s[3]),up(s[4]),s[5],s[6]];return s._at;}
 /* V21.2: a shot's scene starts at the cut and is cleared at the next */
 endScene(){const sc=this.sceneOn;this.sceneOn=null;if(!sc)return;try{sc.def.cleanup?.(this,sc.st);}catch(e){this.error=String(e);}fxClear(this);}
 startScene(){const key=this.shots[this.i]?.scene,def=key&&SCENES[key];if(!def)return;const v=this.view;
  if(!v.__menuSceneInput){const base=v.trafficInput.bind(v);v.trafficInput=(c,dt)=>c.menuStunt&&this.sceneOn?.def.input?this.sceneOn.def.input(this,c,dt):base(c,dt);v.__menuSceneInput=true;}
  /* only the 30 people nearest the scene stay (fewer figures to build), and the scene's own people are built first */if(def.crowd)v.npcs=v.npcs.map(n=>[def.crowd(n),n]).sort((a,b)=>a[0]-b[0]).slice(0,30).map(p=>p[1]);
  try{const st=def.setup(this);if(st)this.sceneOn={def,st,key};}catch(e){this.error=String(e&&e.stack||e);}
  v.npcs.sort((a,b)=>(String(b.id).startsWith('menu-')?1:0)-(String(a.id).startsWith('menu-')?1:0));}
 next(){this.endScene();const v=this.view;this.i=(this.i+1)%this.shots.length;this.t=0;const f=this.focus(this.shots[this.i]);this.stand(f);
  // the people and cars of the last place go; the new place's are filled in now (the screen is black)
  v.npcs=(v.npcs||[]).filter(n=>Math.hypot(n.x-f.x,n.z-f.z)<160);v.vehicles=(v.vehicles||[]).filter(c=>Math.hypot(c.x-f.x,c.z-f.z)<220);
  try{v.populate?.();}catch(e){this.error=String(e);}try{if(v.profile.mode!=='story')v.createTraffic?.(undefined,true);}catch(e){this.error=String(e);}
  this.startScene();this.camera(0);}
 camera(k){/* V21.2: a scene can steer the camera (the riders' camera rides along) */const sc=this.sceneOn;if(sc?.def.camera){let c=null;try{c=sc.def.camera(this,k,sc.st);}catch(e){this.error=String(e);}if(c){this.view.menuCamera={kind:'tour',...c,hidePlayer:true};return;}}
  const s=this.place(this.shots[this.i]),e=ease(k),P=(a,b)=>({x:lerp(a[0],b[0],e),y:lerp(a[1],b[1],e),z:lerp(a[2],b[2],e)});
  this.view.menuCamera={kind:'tour',position:P(s[1],s[2]),target:P(s[3],s[4]),fov:s[6]||55,hidePlayer:true,far:s[1][1]>60?2600:undefined};}
 // one step of the City round this shot (the menu's slider keeps the time of day)
 tick(dt){const v=this.view,keep=v.profile.world.time,f=this.focus(this.shots[this.i]);Object.assign(v.player,{x:f.x,z:f.z,vx:0,vz:0,health:100});
  try{v.step(dt,{});}catch(e){this.error=String(e&&e.stack||e);}v.profile.world.time=keep;/* V21.2 */const sc=this.sceneOn;if(sc){try{sc.def.step?.(this,dt,sc.st);}catch(e){this.error=String(e&&e.stack||e);}}fxStep(this,dt);v.events=[];v.frameEvents=[];v.effects=[];}
 update(dt){const s=this.shots[this.i],dur=s[5];this.t+=Math.min(dt,.1);if(this.t>=dur)this.next();this.camera(Math.min(1,this.t/dur));
  const a=this.t<FADE?1-this.t/FADE:this.t>dur-FADE?(this.t-(dur-FADE))/FADE:0;if(this.el)this.el.style.opacity=String(Math.max(0,Math.min(1,a)).toFixed(3));
  /* V16.3 */try{Rider.update(this,dt);}catch(e){this.error=String(e&&e.stack||e);Rider.hide();}}
 // what the menu reports about its scene (PlatdoCity.menuPreview.presentation)
 diagnostics(){const s=this.shots[this.i]||[];return{tour:true,shot:s[0]||null,scene:this.sceneOn?.key||null,index:this.i,time:+this.t.toFixed(2),shots:this.shots.length,people:this.view.npcs?.length||0,vehicles:this.view.vehicles?.length||0,error:this.error};}
 dispose(){/* V21.2 */this.endScene();this.fx?.group.removeFromParent();this.fx=null;this.el?.remove();this.el=null;/* V16.3 */Rider.hide();if(Rider.state?.tour===this)Rider.state.tour=null;if(root.CityMenuTour?.current===this)root.CityMenuTour.current=null;}
}
root.CityMenuTour={Tour,SHOTS,Rider};
})(typeof globalThis!=='undefined'?globalThis:this);
