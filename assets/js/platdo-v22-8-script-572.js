
/* PLATDO City shelter, Harborlight House: the look and the start (V10.3; the whole building is drawn here since V15.8).
 * Game only. Where everything stands, and what is solid, is in city-shelter.js.
 * - Outside: red brick walls on a stone base with stone corner blocks and a stone band under white eaves; a hipped slate
 *   roof with ridge and hip caps and a white cupola with a weather vane; white-framed windows (glazing bars on the big
 *   ones) with stone sills and lintels, keystones, green shutters and flower boxes along the front; the gabled porch on
 *   two round columns with the name on its beam, a pediment with a round emblem, two lanterns, two benches; planters
 *   with shrubs and flowers, gutters and downpipes, the scooter rack, air units and two trees behind.
 * - Inside: cream walls over sage panelling with a white rail, skirting and cornice (tiles in the washrooms), white
 *   window linings and casings, wooden floors, carpet in the dormitory, a doormat, the front doors open against the wall.
 * - The furniture (the apartments' kit: wooden beds with their own coloured covers, bedside tables and lamps, sofas,
 *   armchairs, dining tables with lights over them, the kitchen, vanities and toilets; and the reception desk, lockers,
 *   stalls, showers and the rest made here) is built when you come within 45 m and taken down past 70 m.
 * - No two visible faces share a plane: trims stand proud of the walls, the runs along x go through the corners and the
 *   runs along z stop at their faces, frames stop where the next piece starts.
 * - A Story game starts at the reception, with the red scooter in the first scooter bay outside. A Story player who is
 *   knocked out wakes up there again, unless they chose a home to start at in Platdo Estates.
 * - Playing alone, you can sleep in a shelter bed until morning. (Online, the server places players; see world.cjs.) */
(function(root){'use strict';
const SH=()=>root.CityShelter,LK=()=>root.CityApartmentsLook,AR=()=>root.CityApartmentsRooms,PI=Math.PI;
// ---- the start, waking up, and the beds ------------------------------------------------------------------------------------
const chosenHome=sim=>sim?.profile?.apartments?.start||null;
function place(sim,at){if(root.CityApartmentsLife?.place){root.CityApartmentsLife.place(sim,at);return;}const p=sim.player;Object.assign(p,{x:at.x,y:at.y,z:at.z,yaw:at.yaw,mode:'onFoot',vehicleId:null,vx:0,vy:0,vz:0,physical:null,transition:null,grounded:true,lastSafe:{x:at.x,y:at.y,z:at.z}});if(sim.camera)sim.camera.yaw=at.yaw;}
// a scooter goes in a free scooter bay, a car in a free bay of the shelter's car park
function park(sim,v){
 const S=SH(),sh=sim?.world?.shelter;if(!S||!sh||!v)return false;const bike=root.CityVehicles?.byId?.[v.typeId]?.kind==='bike';
 const spots=bike?sh.scooters:S.carBays().map(b=>({x:b.x,z:b.z,yaw:0}));
 const free=spots.find(q=>!sim.vehicles.some(o=>o!==v&&Math.hypot(o.x-q.x,o.z-q.z)<(bike?1.2:2.2)));if(!free)return false;
 const off=v.y-sim.world.groundHeight(v.x,v.z,v.y+1);Object.assign(v,{x:free.x,z:free.z,yaw:free.yaw,vx:0,vy:0,vz:0,speed:0});v.y=sim.world.groundHeight(free.x,free.z,4)+off;return true;}
function storyStart(sim){
 const sh=sim?.world?.shelter;if(!sh||sim.onlineRoom||sim.mission||sim.profile?.mode!=='story'||chosenHome(sim))return false;
 place(sim,sh.start);const st=root.CityMotors?.state?.(sim.profile),v=sim.vehicles.find(o=>o.id===st?.activeId);if(v&&!v.seatOccupants?.some(Boolean))park(sim,v);return true;}
/* V10.7: Return home in Story, before a home is bought: the shelter's reception */function home(sim){const sh=sim?.world?.shelter;if(!sh||sim.onlineRoom)return false;sim.homeInstance=null;place(sim,sh.start);return true;}
function bedNear(sim){const sh=sim?.world?.shelter,p=sim?.player;if(!sh||!p||sim.onlineRoom||p.mode!=='onFoot'||p.vehicleId||p.health<=0)return false;return sh.beds.some(b=>Math.hypot(p.x-b.x,p.z-b.z)<1.5&&Math.abs(p.y-SH().FL)<1);}
function install(){
 const Sim=root.CitySimulation?.Simulation;if(!Sim||Sim.prototype._cityShelter)return!!Sim;const p=Sim.prototype;p._cityShelter=true;
 const respawn=p.respawn,prompt=p.prompt,interact=p.interact;
 p.respawn=function(){const r=respawn.apply(this,arguments);try{const sh=this.world?.shelter;if(sh&&!this.mission&&!this.onlineRoom&&this.profile?.mode==='story'&&!chosenHome(this))place(this,sh.start);}catch(e){}return r;};
 p.prompt=function(){if(bedNear(this))return{action:'interact',text:(t=>t>=.75||t<.25)((((this.profile?.world?.time??0)%1)+1)%1)?'Sleep until morning':'Sleep (after 6 pm)'};return prompt.call(this);};
 p.interact=function(){if(bedNear(this)&&(t=>t<.75&&t>=.25)((((this.profile?.world?.time??0)%1)+1)%1)){/* V12.7: you can only go to sleep from 6 pm until 6 am */this.emit('notice',{message:'You can only go to sleep after 6 pm.'});return true;}if(bedNear(this)){/* V14.7: the sleep scene alone, the room's sleep online (city-sleep.js) */{const bed=root.CitySleep?.shelterBed?.(this);if(bed&&root.CitySleep.request(this,{bed,place:'shelter'}))return true;}this.profile.world.time=7/24;this.player.health=Math.max(this.player.health,100);this.dirty=true;this.emit('notice',{message:'Good morning. Breakfast is in the common room.'});return true;}return interact.call(this);};
 return true;}
// ---- what it is made of --------------------------------------------------------------------------------------------------------
const K={brick:'brick',stone:'ashlar|#f4eee2',sill:'#e6dfd0',trim:'#f4f1e9',frame:'#f7f5ef',green:'#2e4d3e',greenDark:'#24402f',shingle:'shingle',cap:'#45494f',
 pave:'paving|#e8e2d6',plaster:'room:plaster|#f1e8d8',ceiling:'#f8f5ef',floor:'room:oak',carpet:'room:carpet|#8193a6',tile:'room:terrazzo',wallTile:'room:subway',
 sage:'#8da487',white:'#f6f4ee',iron:'#27292c',soil:'#4a3a2c',copper:'#5f8e7f',gold:'gold',bench:'#9a6a42',desk:'boards|#d9ad80',deskDark:'#7a5434',
 laminate:'#a3b6bc',cork:'#b98e5c',locker:'#5f7a86',lockerDoor:'#6e8c99',chrome:'chrome',metal:'#5e656a',leaf:'leaf',leafDark:'leafDark',concrete:'#bcb8b0',bark:'#5a4634'};
// the furniture kit's look for the shelter: warm oak, sage and camel fabrics, shaker kitchen, harbour pictures
const LOOK_OVER={floor:'oak',bathFloor:'terrazzo',wall:'#efe6d6',feature:null,featureAt:[],ceiling:'#f8f5ef',
 wood:'#b98d5f',woodTex:'oak',stone:'marbleW',metal:'bronze',fabric:'#6d8b80',fabricTex:'linen',fabric2:'#b9875a',fabric2Tex:'linen',pillow:['#c9a46a','#e9e1d1','#7c9cb3','#b0654a'],
 cab:'#eef0ea',cabStyle:'shaker',top:'marbleW',splash:'subway',uppers:'cabinets',hood:'plaster',rug:'rugPersian',art:'sea',bedFrame:'#a87b52',bedTex:'oak',linen:'#f8f6f1',throw:'#3f6e9a',
 tile:'subway',vanity:'#eef0ea',screen:'#22272b',plant:'fig',curtain:'#efe8da',chair:'#d9cdb8',lampShade:'#f3ead8',
 chairStyle:'ladder',chairLegs:'wood',legs:'wood',sofaBase:'legs',bedLegs:'wood',wardrobe:'shaker',pendant:'globe',media:'wood',tableTop:'wood',side:'wood'};
const THROWS=['#3f6e9a','#7a9a5a','#b0654a','#6b5a8e','#c49a3a'];
// ---- small helpers ------------------------------------------------------------------------------------------------------------
/* one face of an upright box: along 'x' at z = at (or 'z' at x = at), from a to b, between y0 and y1, facing dir (+1/-1) */
function face(acc,key,axis,at,a,b,y0,y1,dir){if(b-a<.003||y1-y0<.003)return;
 if(axis==='z'){if(dir>0)acc.quad(key,[a,y0,at],[b,y0,at],[b,y1,at],[a,y1,at],0,0,1,a,y0,b,y1);else acc.quad(key,[b,y0,at],[a,y0,at],[a,y1,at],[b,y1,at],0,0,-1,-b,y0,-a,y1);}
 else{if(dir>0)acc.quad(key,[at,y0,b],[at,y0,a],[at,y1,a],[at,y1,b],1,0,0,-b,y0,-a,y1);else acc.quad(key,[at,y0,a],[at,y0,b],[at,y1,b],[at,y1,a],-1,0,0,a,y0,b,y1);}}
const up=(acc,key,x0,x1,z0,z1,y)=>{if(x1-x0>.003&&z1-z0>.003)acc.quad(key,[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],0,1,0,x0,-z1,x1,-z0);};
const down=(acc,key,x0,x1,z0,z1,y)=>{if(x1-x0>.003&&z1-z0>.003)acc.quad(key,[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],0,-1,0,x0,z0,x1,z1);};
/* a flat polygon facing the side of hint, with the texture laid in metres: rows level, running up the slope */
function poly(T,acc,key,pts,hint){
 let P=pts.map(p=>new T.Vector3(p[0],p[1],p[2]));const nrm=()=>new T.Vector3().subVectors(P[1],P[0]).cross(new T.Vector3().subVectors(P[2],P[0])).normalize();
 let n=nrm();if(n.dot(new T.Vector3(hint[0],hint[1],hint[2]))<0){P=P.reverse();n=nrm();}
 let e1=new T.Vector3().crossVectors(n,new T.Vector3(0,1,0));if(e1.lengthSq()<1e-6)e1.set(1,0,0);e1.normalize();const e2=new T.Vector3().crossVectors(e1,n).normalize();
 const pos=[],nor=[],uv=[],idx=[];for(const p of P){pos.push(p.x,p.y,p.z);nor.push(n.x,n.y,n.z);const d=new T.Vector3().subVectors(p,P[0]);uv.push(d.dot(e1),-d.dot(e2));}
 for(let i=1;i<P.length-1;i++)idx.push(0,i,i+1);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);acc.geo(key,g,new T.Matrix4());}
/* a box laid along the line from a to b (its own y kept as level as it can be) */
function along(T,acc,key,a,b,w,h,lift=0){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=new T.Vector3().subVectors(B,A),m=new T.Matrix4().lookAt(d,new T.Vector3(),new T.Vector3(0,1,0));
 const up=new T.Vector3(0,1,0).applyMatrix4(new T.Matrix4().extractRotation(m));m.setPosition(A.clone().add(B).multiplyScalar(.5).addScaledVector(up,lift));acc.geo(key,new T.BoxGeometry(w,h,d.length()),m);}
// boxes on one outer wall: along it (u), up (y), and out from its outer face (o, + outside) or in from its inner face (i, + into the room)
function wallOf(S,f){
 const F={front:{ax:'z',s:-1,outer:0},back:{ax:'z',s:1,outer:S.D},west:{ax:'x',s:-1,outer:-S.HW},east:{ax:'x',s:1,outer:S.HW}}[f],inner=F.outer-F.s*S.WT;
 const put=(acc,key,u0,u1,y0,y1,c0,c1,skip='')=>{if(F.ax==='z')acc.box(key,u0,u1,y0,y1,Math.min(c0,c1),Math.max(c0,c1),skip);else acc.box(key,Math.min(c0,c1),Math.max(c0,c1),y0,y1,u0,u1,skip);};
 return{F,inner,out:(acc,key,u0,u1,y0,y1,o0,o1,skip)=>put(acc,key,u0,u1,y0,y1,F.outer+F.s*o0,F.outer+F.s*o1,skip),in:(acc,key,u0,u1,y0,y1,i0,i1,skip)=>put(acc,key,u0,u1,y0,y1,inner-F.s*i0,inner-F.s*i1,skip),
  pt:(u,y,o)=>F.ax==='z'?[u,y,F.outer+F.s*o]:[F.outer+F.s*o,y,u],ptIn:(u,y,i)=>F.ax==='z'?[u,y,inner-F.s*i]:[inner-F.s*i,y,u]};}
// ---- the outside -----------------------------------------------------------------------------------------------------------------
function outside(T,S,ext,panes,rng){
 const {HW,D,G,FL,TOP,WT,EAVE,OVER,SLOPE,RIDGE}=S,lx=x=>x-S.CX,lz=z=>z-S.ZF,k=S.pieces();
 // the walls: brick on every face but the inside one (plaster, drawn with the inside), the tops under the eaves and the
 // bottoms in the ground; the side walls' ends meet the front and back walls inside
 for(const p of k.pieces){if(p.kind!=='wall')continue;const x0=lx(p.x0),x1=lx(p.x1),z0=lz(p.z0),z1=lz(p.z1),f=p.face;
  let skip={front:'pz',back:'nz',west:'px',east:'nx'}[f];if(p.y1>=TOP-.001)skip+='py';if(p.y0<=G+.001)skip+='ny';
  if(f==='west'||f==='east'){if(z0<=WT+.001)skip+='nz';if(z1>=D-WT-.001)skip+='pz';}
  ext.box(K.brick,x0,x1,p.y0,p.y1,z0,z1,skip);}
 for(const p of k.pieces){const x0=lx(p.x0),x1=lx(p.x1),z0=lz(p.z0),z1=lz(p.z1);
  if(p.kind==='plinth'||p.kind==='threshold')ext.box(K.stone,x0,x1,p.y0,p.y1,z0,z1,'ny');else if(p.kind==='landing')ext.box(K.pave,x0,x1,p.y0,p.y1,z0,z1,'ny');
  else if(p.kind==='planter'){/* brick, a stone rim, soil, clipped shrubs and flowers */ext.box(K.brick,x0,x1,p.y0,2.88,z0,z1,'ny py');const r=.08,y=2.88;
   ext.box(K.sill,x0-.04,x1+.04,y,2.96,z0-.04,z0+r);ext.box(K.sill,x0-.04,x1+.04,y,2.96,z1-r,z1+.04);ext.box(K.sill,x0-.04,x0+r,y,2.96,z0+r,z1-r);ext.box(K.sill,x1-r,x1+.04,y,2.96,z0+r,z1-r);
   up(ext,K.soil,x0+r,x1-r,z0+r,z1-r,2.93);const zc=(z0+z1)/2-.02;for(let x=x0+.45;x<x1-.3;x+=.62){ext.ball(rng()<.5?K.leaf:K.leafDark,x,3.1,zc,.27,.82,10);for(let j=0;j<3;j++)ext.ball(['#e05a7a','#f4d35e','#ffffff','#c45ab3'][(((Math.floor(x*7)+j)%4)+4)%4],x-.2+rng()*.4,3.26+rng()*.08,zc-.24+rng()*.1,.045,1,7);}}}
 // stone corner blocks, long and short in turn on each face; a stone band under the eaves
 /* each block is an L in the thickness of the wall: a piece on the front (or back) face, and the rest of it on the side */for(const sx of[-1,1])for(const back of[false,true])for(let i=0;i<12;i++){const y0=3.12+i*.305,y1=y0+.285,lf=i%2?.35:.6,ls=i%2?.6:.35,d=WT-.05,ox0=sx<0?-HW-.025:HW-lf,ox1=sx<0?-HW+lf:HW+.025,sx0=sx<0?-HW-.025:HW-d,sx1=sx<0?-HW+d:HW+.025;
  if(back){ext.box(K.stone,ox0,ox1,y0,y1,D-d,D+.025);ext.box(K.stone,sx0,sx1,y0,y1,D-ls,D-d);}else{ext.box(K.stone,ox0,ox1,y0,y1,-.025,d);ext.box(K.stone,sx0,sx1,y0,y1,d,ls);}}
 ext.box(K.sill,-HW-.07,HW+.07,6.78,6.98,-.07,0,'pz');ext.box(K.sill,-HW-.07,HW+.07,6.78,6.98,D,D+.07,'nz');ext.box(K.sill,-HW-.07,-HW,6.78,6.98,0,D,'px nz pz');ext.box(K.sill,HW,HW+.07,6.78,6.98,0,D,'nx nz pz');
 // the eaves: soffit, fascia, the dark edge of the slates, gutters, and a downpipe at each corner
 const E=HW+OVER,ZA=-OVER,ZB=D+OVER;
 down(ext,K.trim,-E,E,ZA,0,TOP);down(ext,K.trim,-E,E,D,ZB,TOP);down(ext,K.trim,-E,-HW,0,D,TOP);down(ext,K.trim,HW,E,0,D,TOP);
 ext.box(K.trim,-E-.04,E+.04,6.84,7.08,ZA-.04,ZA);ext.box(K.trim,-E-.04,E+.04,6.84,7.08,ZB,ZB+.04);ext.box(K.trim,-E-.04,-E,6.84,7.08,ZA,ZB);ext.box(K.trim,E,E+.04,6.84,7.08,ZA,ZB);
 ext.box(K.cap,-E-.08,E+.08,7.06,EAVE,ZA-.08,ZA+.02);ext.box(K.cap,-E-.08,E+.08,7.06,EAVE,ZB-.02,ZB+.08);ext.box(K.cap,-E-.08,-E+.02,7.06,EAVE,ZA+.02,ZB-.02);ext.box(K.cap,E-.02,E+.08,7.06,EAVE,ZA+.02,ZB-.02);
 ext.box(K.trim,-E-.14,E+.14,6.96,7.06,ZA-.14,ZA-.04);ext.box(K.trim,-E-.14,E+.14,6.96,7.06,ZB+.04,ZB+.14);ext.box(K.trim,-E-.14,-E-.04,6.96,7.06,ZA-.04,ZB+.04);ext.box(K.trim,E+.04,E+.14,6.96,7.06,ZA-.04,ZB+.04);
 for(const sx of[-1,1])for(const back of[false,true]){const x=sx*12.6,zw=back?D+.12:-.12,zg=back?ZB+.09:ZA-.09;ext.cyl(K.trim,x,G+.08,6.62,zw,.05,10);
  ext.geo(K.trim,new T.CylinderGeometry(.05,.05,Math.abs(zg-zw),10),ext.at(x,6.62,(zw+zg)/2,PI/2,0,0));ext.cyl(K.trim,x,6.62,6.97,zg,.05,10);ext.ball(K.trim,x,6.62,zw,.05,1,8);ext.ball(K.trim,x,6.62,zg,.05,1,8);}
 // the hipped roof: two long slopes, two hip ends, caps along the hips and the ridge
 const RX=E-(ZB-ZA)/2,RZ=(ZA+ZB)/2;
 poly(T,ext,K.shingle,[[-E,EAVE,ZA],[E,EAVE,ZA],[RX,RIDGE,RZ],[-RX,RIDGE,RZ]],[0,1,-1]);poly(T,ext,K.shingle,[[-E,EAVE,ZB],[E,EAVE,ZB],[RX,RIDGE,RZ],[-RX,RIDGE,RZ]],[0,1,1]);
 poly(T,ext,K.shingle,[[E,EAVE,ZA],[E,EAVE,ZB],[RX,RIDGE,RZ]],[1,1,0]);poly(T,ext,K.shingle,[[-E,EAVE,ZA],[-E,EAVE,ZB],[-RX,RIDGE,RZ]],[-1,1,0]);
 for(const sx of[-1,1])for(const zc of[ZA,ZB])along(T,ext,K.cap,[sx*E,EAVE,zc],[sx*RX,RIDGE,RZ],.17,.07,.025);
 ext.box(K.cap,-RX-.06,RX+.06,RIDGE-.03,RIDGE+.06,RZ-.11,RZ+.11);
 // the cupola: louvred white sides, a cornice, a copper roof, a gilded ball and the weather vane
 {const y=RIDGE,c=RZ,h=.66;ext.box(K.trim,-h,h,y-.6,y+.85,c-h,c+h,'ny');
  for(const[ax,s]of[['z',-1],['z',1],['x',-1],['x',1]]){const at=s*h;for(let i=0;i<7;i++){const yy=y+.18+i*.08;if(ax==='z')ext.box('#e3ded3',-h+.14,h-.14,yy,yy+.045,s<0?c-h-.035:c+h,s<0?c-h:c+h+.035);else ext.box('#e3ded3',s<0?-h-.035:h,s<0?-h:h+.035,yy,yy+.045,c-h+.14,c+h-.14);}
   if(ax==='z')ext.box('#30363b',-h+.15,h-.15,y+.15,y+.75,s<0?c-h-.006:c+h,s<0?c-h:c+h+.006);else ext.box('#30363b',s<0?-h-.006:h,s<0?-h:h+.006,y+.15,y+.75,c-h+.15,c+h-.15);}
  ext.box(K.trim,-h-.08,h+.08,y+.85,y+.95,c-h-.08,c+h+.08);ext.geo(K.copper,new T.CylinderGeometry(0,(h+.1)*Math.SQRT2,.85,4,1),ext.at(0,y+1.375,c,0,PI/4,0));
  ext.ball(K.gold,0,y+1.86,c,.065,1,10);ext.cyl(K.iron,0,y+1.8,y+2.45,c,.013,6);ext.box(K.iron,-.36,.36,y+2.17,y+2.2,c-.012,c+.012);ext.box(K.iron,.24,.4,y+2.12,y+2.25,c-.006,c+.006);
  ext.geo(K.iron,new T.ConeGeometry(.05,.14,4),ext.at(-.42,y+2.185,c,0,0,PI/2));ext.box(K.iron,-.012,.012,y+2.0,y+2.03,c-.26,c+.26);ext.box(K.iron,-.26,.26,y+2.0,y+2.03,c-.012,c+.012);}
 // ---- the windows ----
 for(const g of k.glass){if(!g.win)continue;const W=wallOf(S,g.face),w=g.win,a=w.a,b=w.b,y0=w.y0,y1=w.y1,m=(a+b)/2,big=!!w.big;
  W.out(ext,K.frame,a-.1,a+.02,y0,y1-.02,-.02,.04);W.out(ext,K.frame,b-.02,b+.1,y0,y1-.02,-.02,.04);W.out(ext,K.frame,a-.1,b+.1,y1-.02,y1+.1,-.02,.04);
  W.out(ext,K.sill,a-.15,b+.15,y0-.06,y0+.02,-.05,.08);W.out(ext,K.sill,a-.2,b+.2,y1+.12,y1+.32,-.02,.03);if(big)W.out(ext,K.sill,m-.13,m+.13,y1+.08,y1+.4,-.02,.055);
  const g0=-WT/2-.035,g1=-WT/2+.035;if(b-a>1.3)W.out(ext,K.frame,m-.03,m+.03,y0-.01,y1+.01,g0,g1);if(y1-y0>1.0){const t=y0+(y1-y0)*.7;W.out(ext,K.frame,a-.01,b+.01,t-.03,t+.03,g0+.005,g1-.005);}
  if(g.face==='front'){/* green louvred shutters and a flower box */for(const[u0,u1]of[[a-.82,a-.12],[b+.12,b+.82]]){const t0=y0-.05,t1=y1+.05,tm=(t0+t1)/2;W.out(ext,K.green,u0,u1,t0,t1,.01,.05);
    W.out(ext,K.green,u0,u0+.06,t0,t1,.05,.065);W.out(ext,K.green,u1-.06,u1,t0,t1,.05,.065);for(const[r0,r1]of[[t0,t0+.07],[tm-.035,tm+.035],[t1-.07,t1]])W.out(ext,K.green,u0+.06,u1-.06,r0,r1,.05,.065);
    for(let y=t0+.1;y<t1-.12;y+=.09){if(Math.abs(y+.015-tm)<.07)continue;W.out(ext,K.greenDark,u0+.07,u1-.07,y,y+.03,.05,.058);}}
   W.out(ext,K.green,a-.05,b+.05,3.26,3.54,.32,.34);W.out(ext,K.green,a-.05,b+.05,3.26,3.54,.1,.12);W.out(ext,K.green,a-.05,a-.03,3.26,3.54,.12,.32);W.out(ext,K.green,b+.03,b+.05,3.26,3.54,.12,.32);W.out(ext,K.green,a-.03,b+.03,3.26,3.29,.12,.32);
   W.out(ext,K.soil,a-.03,b+.03,3.47,3.5,.12,.32);for(const u of[a+.2,b-.26])W.out(ext,K.green,u,u+.06,3.12,3.26,0,.3);
   for(let u=a+.05;u<b;u+=.15){ext.ball(rng()<.5?K.leaf:K.leafDark,...W.pt(u,3.56,.22),.09,.75,8);ext.ball(['#e05a7a','#f4d35e','#ffffff','#d8402f','#c45ab3'][Math.floor(rng()*5)],...W.pt(u+(rng()-.5)*.08,3.62+rng()*.06,.15+rng()*.14),.04,1,7);}}
  panes.push({x:(g.x0+g.x1)/2-S.CX,y:(g.y0+g.y1)/2,z:(g.z0+g.z1)/2-S.ZF,w:g.axis==='z'?g.x1-g.x0:g.z1-g.z0,h:g.y1-g.y0,ry:g.axis==='x'?PI/2:0});}
 // ---- the front door: a green frame, a fanlight over it ----
 const Wf=wallOf(S,'front');
 Wf.out(ext,K.green,-1.55,-1.38,2.66,5.18,-.02,.05);Wf.out(ext,K.green,1.38,1.55,2.66,5.18,-.02,.05);Wf.out(ext,K.green,-1.55,1.55,5.18,5.36,-.02,.05);
 Wf.out(ext,K.green,-1.3,1.3,5.44,5.82,0,.03);Wf.out(ext,'#23343c',-1.22,1.22,5.5,5.76,.03,.035);for(const u of[-.41,0,.41])Wf.out(ext,K.green,u-.02,u+.02,5.5,5.76,.035,.045);
 // two lanterns by the door
 for(const x of[-2,2]){Wf.out(ext,K.iron,x-.06,x+.06,4.42,4.88,0,.02);Wf.out(ext,K.iron,x-.015,x+.015,4.78,4.82,.02,.06);
  for(const[dx,o]of[[-.085,.055],[.085,.055],[-.085,.205],[.085,.205]])Wf.out(ext,K.iron,x+dx-.01,x+dx+.01,4.49,4.79,o-.01,o+.01);
  Wf.out(ext,K.iron,x-.11,x+.11,4.79,4.84,.03,.23);Wf.out(ext,K.iron,x-.06,x+.06,4.84,4.89,.09,.17);Wf.out(ext,K.iron,x-.1,x+.1,4.46,4.49,.04,.22);}
 // two benches against the wall under the porch
 for(const s of[-1,1]){const u0=s<0?-2.95:1.75,u1=s<0?-1.75:2.95;for(let i=0;i<4;i++){const o0=.08+i*.115;Wf.out(ext,K.bench,u0+.04,u1-.04,3.08,3.12,o0,o0+.095);}
  for(const y of[3.3,3.46,3.62])Wf.out(ext,K.bench,u0+.04,u1-.04,y,y+.1,.06,.085);
  for(const u of[u0,u1-.04]){Wf.out(ext,K.iron,u,u+.04,2.7,3.38,.47,.51);Wf.out(ext,K.iron,u,u+.04,2.7,3.78,.06,.1);Wf.out(ext,K.iron,u,u+.04,3.34,3.38,.1,.47);Wf.out(ext,K.iron,u,u+.04,3.06,3.08,.1,.47);}}
 // ---- the porch: round columns, the beam with the name, the ceiling, a gabled roof and its pediment ----
 for(const x of[-3,3]){ext.box(K.trim,x-.18,x+.18,2.7,2.92,-3.18,-2.82,'ny');ext.cyl(K.trim,x,2.92,5.25,-3,.14,20,.125);ext.box(K.trim,x-.17,x+.17,5.25,5.33,-3.17,-2.83);ext.box(K.trim,x-.19,x+.19,5.33,5.45,-3.19,-2.81);}
 ext.box(K.trim,-3.75,3.75,5.45,5.95,-3.1,-2.9);for(const s of[-1,1])ext.box(K.trim,s<0?-3.72:3.55,s<0?-3.55:3.72,5.68,5.95,-2.9,0,'pz');
 down(ext,K.trim,-3.55,3.55,-2.9,0,5.94);
 {const yr=7.48,xe=3.85,sl=.42,ye=yr-xe*sl,z0=-3.35,z1=.75;
  for(const s of[-1,1]){poly(T,ext,K.shingle,[[0,yr,z0],[0,yr,z1],[s*xe,ye,z1],[s*xe,ye,z0]],[s,1,0]);poly(T,ext,K.trim,[[0,yr-.1,z0],[0,yr-.1,z1],[s*xe,ye-.1,z1],[s*xe,ye-.1,z0]],[0,-1,0]);
   ext.box(K.trim,s<0?-xe-.01:xe-.05,s<0?-xe+.05:xe+.01,ye-.13,ye-.005,z0,0,'pz');along(T,ext,K.trim,[0,yr,z0-.03],[s*xe,ye,z0-.03],.06,.22,-.12);}
  ext.box(K.cap,-.11,.11,yr-.04,yr+.05,z0-.04,z1);
  const tri=new T.Shape();tri.moveTo(-3.43,0);tri.lineTo(3.43,0);tri.lineTo(0,1.44);tri.lineTo(-3.43,0);ext.geo(K.trim,new T.ExtrudeGeometry(tri,{depth:.14,bevelEnabled:false}),ext.at(0,5.95,-3.08));
  ext.geo(K.green,new T.CylinderGeometry(.34,.34,.04,32),ext.at(0,6.6,-3.1,PI/2,0,0));ext.geo(K.gold,new T.TorusGeometry(.34,.025,8,32),ext.at(0,6.6,-3.12));
  for(let i=0;i<8;i++){const a=i/8*PI*2;ext.geo(K.gold,new T.BoxGeometry(.02,.2,.01),ext.at(Math.cos(a)*.17,6.6+Math.sin(a)*.17,-3.125,0,0,a-PI/2));}ext.geo(K.gold,new T.CylinderGeometry(.07,.07,.02,20),ext.at(0,6.6,-3.13,PI/2,0,0));}
 // ---- the scooter bays, the air units and two trees behind ----
 const ly=S.LOT.y;for(let i=0;i<=4;i++)ext.box('#eef0e8',13.35,15.6,ly-.005,ly+.015,.45+i*1.5,.55+i*1.5,'ny');
 ext.geo(K.metal,new T.CylinderGeometry(.03,.03,5.6,10),ext.at(13.28,3.3,3.5,PI/2,0,0));for(const z of[.69,6.31])ext.cyl(K.metal,13.28,ly-.02,3.34,z,.04,10);
 for(let i=0;i<4;i++){const z=1.25+i*1.5;ext.geo(K.metal,new T.TorusGeometry(.32,.02,6,16,PI),ext.at(13.28,ly+.02,z,0,PI/2,0));}
 ext.cyl(K.metal,15.8,ly-.02,5.0,.2,.05,10);ext.box(K.green,15.4,16.2,4.4,4.9,.08,.14);
 for(const x of[-5.4,4.0]){ext.box(K.concrete,x-.7,x+.7,G-.02,G+.06,D+.45,D+1.45,'ny');ext.box('#cfd2d3',x-.55,x+.55,G+.06,G+.95,D+.6,D+1.3);ext.cyl('#30363b',x,G+.95,G+.965,D+.95,.3,20);ext.box('#3a4045',x-.45,x+.45,G+.15,G+.85,D+1.3,D+1.31);}
 for(const[x,z]of[[-10.5,27.0],[8.5,27.5]]){ext.cyl(K.bark,x,G-.1,G+3.0,z,.15,9,.11);for(let i=0;i<7;i++)ext.ball(i%2?K.leaf:K.leafDark,x+(rng()-.5)*1.8,G+3.4+rng()*1.3,z+(rng()-.5)*1.8,1.0+rng()*.5,.85,10);}
}
// ---- the inside: walls, floors, ceiling, trims, window linings, doors ------------------------------------------------------------
function inside(T,S,inn,panes){
 const {HW,D,FL,CEIL,WT,DOOR_HEAD}=S,lx=x=>x-S.CX,lz=z=>z-S.ZF,k=S.pieces();
 for(const p of k.pieces){const x0=lx(p.x0),x1=lx(p.x1),z0=lz(p.z0),z1=lz(p.z1),f=p.face;
  if(p.kind==='part'){inn.box(K.plaster,x0,x1,p.y0,p.y1,z0,z1,p.y0<FL?'py ny':'py');continue;}
  if(p.kind!=='wall')continue;const y0=Math.max(p.y0,FL),y1=Math.min(p.y1,CEIL);if(y1<=y0)continue;
  if(f==='front')face(inn,K.plaster,'z',WT,Math.max(x0,-HW+WT),Math.min(x1,HW-WT),y0,y1,1);else if(f==='back')face(inn,K.plaster,'z',D-WT,Math.max(x0,-HW+WT),Math.min(x1,HW-WT),y0,y1,-1);
  else if(f==='west')face(inn,K.plaster,'x',-HW+WT,z0,z1,y0,y1,1);else face(inn,K.plaster,'x',HW-WT,z0,z1,y0,y1,-1);}
 // floors: wood in the hall and common room, carpet in the dormitory, tiles in the washrooms; the ceiling over all
 const fy=FL+.002,X0=-HW+WT,X1=HW-WT;
 up(inn,K.floor,X0,X1,WT,9.0,fy);up(inn,K.floor,-4.0,X1,9.0,12.0,fy);for(const[a,b]of[[-3.6,-2.4],[10.7,11.9]])up(inn,K.floor,a,b,12.0,12.15,fy);
 up(inn,K.carpet,-4.0,X1,12.15,D-WT,fy);up(inn,K.tile,X0,-4.15,9.15,D-WT,fy);up(inn,K.tile,-6.4,-5.2,9.0,9.15,fy);up(inn,K.tile,-4.15,-4.0,13.0,14.2,fy);
 down(inn,K.ceiling,X0,X1,WT,D-WT,CEIL-.002);inn.box('#3b3f42',-1.2,1.2,FL,FL+.014,.45,1.4,'ny');
 // skirting, sage panelling and a rail (tiles and a cap in the washrooms), and a cornice under the ceiling; runs along x
 // go through the corners, runs along z stop at their faces (ca/cb), and at the one outside corner the x run goes past (xb)
 const ROOM=[[.02,FL,FL+.12,K.white],[.012,FL,FL+.75,K.sage],[.03,FL+.72,FL+.78,K.white]],WASH=[[.012,FL,FL+1.3,K.wallTile],[.022,FL+1.28,FL+1.34,K.white]],CROWN=[.045,CEIL-.1,CEIL,K.white];
 const run=(ax,at,dir,a,b,o={})=>{for(const L of[...(o.wash?WASH:ROOM),CROWN]){const[p,y0,y1,key]=L,crown=L===CROWN,s=a+(o.ca?p:0),e=b-(o.cb?p:0)+(o.xb?p:0),segs=[];let cur=s;
   for(const[g0,g1]of crown?[]:(o.gaps||[]).slice().sort((q,r)=>q[0]-r[0])){if(g0>cur)segs.push([cur,g0]);cur=Math.max(cur,g1);}if(e>cur)segs.push([cur,e]);
   const c0=at,c1=at+dir*p,lo=Math.min(c0,c1),hi=Math.max(c0,c1),skip=(ax==='x'?(dir>0?'nz':'pz'):(dir>0?'nx':'px'))+(crown?' py':' ny');
   for(const[u0,u1]of segs){if(u1-u0<.005)continue;if(ax==='x')inn.box(key,u0,u1,y0,y1,lo,hi,skip);else inn.box(key,lo,hi,y0,y1,u0,u1,skip);}}};
 const gap=list=>list.map(([a,b])=>[a-.09,b+.09]),DORM=[[-3.6,-2.4],[10.7,11.9]];
 run('x',WT,1,X0,X1,{gaps:[[-1.475,1.475]]});run('z',X0,1,WT,9.0,{ca:1,cb:1});run('z',X1,-1,WT,12.0,{ca:1,cb:1});
 run('x',12.0,-1,-4.0,X1,{gaps:gap(DORM)});run('z',-4.0,1,9.0,12.0,{cb:1});run('x',9.0,-1,X0,-4.0,{xb:1,gaps:gap([[-6.4,-5.2]])});
 run('x',12.15,1,-4.0,X1,{gaps:gap(DORM)});run('z',-4.0,1,12.15,D-WT,{ca:1,cb:1,gaps:gap([[13.0,14.2]])});run('z',X1,-1,12.15,D-WT,{ca:1,cb:1});run('x',D-WT,-1,-4.0,X1);
 run('z',X0,1,9.15,D-WT,{ca:1,cb:1,wash:1});run('x',D-WT,-1,X0,-4.15,{wash:1});run('z',-4.15,-1,9.15,D-WT,{ca:1,cb:1,wash:1,gaps:gap([[13.0,14.2]])});run('x',9.15,1,X0,-4.15,{wash:1,gaps:gap([[-6.4,-5.2]])});
 // tiles up the wall in each shower
 for(const[z0,z1]of S.SHOWERS)inn.box(K.wallTile,-4.162,-4.15,FL+1.34,4.9,z0,z1,'px');
 // white casings round the inner doorways, on both faces
 const casing=(ax,at,dir,g0,g1,top)=>{const c0=at,c1=at+dir*.02,lo=Math.min(c0,c1),hi=Math.max(c0,c1),skip=(ax==='x'?(dir>0?'nz':'pz'):(dir>0?'nx':'px'))+' ny',B=(u0,u1,y0,y1)=>ax==='x'?inn.box(K.white,u0,u1,y0,y1,lo,hi,skip):inn.box(K.white,lo,hi,y0,y1,u0,u1,skip);
  B(g0-.09,g0,FL,top+.09);B(g1,g1+.09,FL,top+.09);B(g0,g1,top,top+.09);};
 for(const[a,b]of DORM){casing('x',12.0,-1,a,b,DOOR_HEAD);casing('x',12.15,1,a,b,DOOR_HEAD);}casing('z',-4.15,-1,13.0,14.2,DOOR_HEAD);casing('z',-4.0,1,13.0,14.2,DOOR_HEAD);casing('x',9.0,-1,-6.4,-5.2,DOOR_HEAD);casing('x',9.15,1,-6.4,-5.2,DOOR_HEAD);
 // the windows from inside: white linings in the reveal, a window board and apron, a casing round each
 for(const g of k.glass){if(!g.win)continue;const W=wallOf(S,g.face),w=g.win,a=w.a,b=w.b,y0=w.y0,y1=w.y1,r0=-WT/2+.01;
  W.in(inn,K.white,a,a+.015,y0+.03,y1-.015,r0,0);W.in(inn,K.white,b-.015,b,y0+.03,y1-.015,r0,0);W.in(inn,K.white,a,b,y1-.015,y1,r0,0);
  W.in(inn,K.white,a-.06,b+.06,y0,y0+.03,r0,.05);W.in(inn,K.white,a-.04,b+.04,y0-.09,y0,0,.015);
  W.in(inn,K.white,a-.08,a+.015,y0+.03,y1+.08,0,.02);W.in(inn,K.white,b-.015,b+.08,y0+.03,y1+.08,0,.02);W.in(inn,K.white,a+.015,b-.015,y1-.015,y1+.08,0,.02);}
 // the front doorway: green linings, a white casing, and both glass doors standing open against the wall
 const Wf=wallOf(S,'front'),dr=-(WT-.02);
 Wf.in(inn,K.green,-1.4,-1.385,FL+.02,5.2,dr,0);Wf.in(inn,K.green,1.385,1.4,FL+.02,5.2,dr,0);Wf.in(inn,K.green,-1.385,1.385,5.185,5.2,dr,0);
 Wf.in(inn,K.white,-1.475,-1.385,FL,5.29,0,.02,'ny');Wf.in(inn,K.white,1.385,1.475,FL,5.29,0,.02,'ny');Wf.in(inn,K.white,-1.385,1.385,5.185,5.29,0,.02);
 for(const s of[-1,1]){const L0=s<0?-2.84:1.48,L1=s<0?-1.48:2.84;Wf.in(inn,K.green,L0,L0+.08,FL+.02,5.15,.03,.08);Wf.in(inn,K.green,L1-.08,L1,FL+.02,5.15,.03,.08);
  for(const[r0,r1]of[[FL+.02,FL+.25],[3.65,3.73],[5.05,5.15]])Wf.in(inn,K.green,L0+.08,L1-.08,r0,r1,.03,.08);Wf.in(inn,K.gold,s<0?L0+.1:L1-.12,s<0?L0+.12:L1-.1,3.5,4.1,.08,.11);
  const z=WT+.055;for(const[q0,q1]of[[FL+.25,3.65],[3.73,5.05]])panes.push({x:(L0+L1)/2,y:(q0+q1)/2,z,w:L1-L0-.16,h:q1-q0,ry:0});}
}
// ---- the furniture (built near, taken down far) -------------------------------------------------------------------------------
function furnish(scene){
 const S=SH(),R=AR(),T=scene.T,Lk=LK();if(!S||!R?.Room||!R.kit||!R.makeMats||!Lk)return null;
 const L={...R.LOOKS.california,...LOOK_OVER},M=R.makeMats(T,L),room=new R.Room(T,M),kit=R.kit(room,L,'shelter'),base=M.throw;
 const throws=THROWS.map(c=>{const m=base.clone();m.color=new T.Color(c);return m;});
 for(const it of S.items()){const f=kit[it.k];if(!f)continue;if(it.k==='bed')M.throw=throws[it.bed%throws.length];try{f(it);}catch(e){scene.shelterRoomError=(scene.shelterRoomError||'')+it.k+': '+(e&&e.message)+'; ';}M.throw=base;}
 const kitG=room.build('shelter-inside');kitG.position.set(S.CX,S.FL,S.ZF);
 const fur=new Lk.Acc(T),{FL,D,WT}=S,lx=x=>x-S.CX,lz=z=>z-S.ZF;
 // the reception desk: panelled wood, a stone top, a ledge on the staff side, a screen, a telephone, a bell and flowers
 fur.box(K.desk,-2.2,2.2,FL,FL+1.0,6.02,6.7,'ny');for(let i=0;i<4;i++){const x0=-2.15+i*1.075;fur.box(K.desk,x0+.04,x0+1.035,FL+.12,FL+.9,6.0,6.02,'pz');fur.box(K.deskDark,x0+.1,x0+.975,FL+.18,FL+.84,5.995,6.0,'pz');}
 fur.box('marble|#ddd8cf',-2.3,2.3,FL+1.0,FL+1.06,5.95,6.75);fur.box(K.desk,-2.1,2.1,FL+.72,FL+.76,6.7,7.0);
 fur.box('#1c1f22',-1.0,-.7,FL+1.06,FL+1.07,6.3,6.5,'ny');fur.box('#1c1f22',-.87,-.83,FL+1.07,FL+1.25,6.44,6.48);fur.box('#1c1f22',-1.15,-.55,FL+1.2,FL+1.56,6.38,6.42);fur.box('#2b3a46',-1.12,-.58,FL+1.23,FL+1.53,6.42,6.425,'nz');
 fur.box('#1c1f22',.7,.95,FL+1.06,FL+1.13,6.3,6.5,'ny');fur.geo(K.gold,new T.SphereGeometry(.05,14,8,0,PI*2,0,PI/2),fur.at(.2,FL+1.06,6.12));fur.cyl('#f4f2ec',1.75,FL+1.06,FL+1.22,6.3,.05,14);
 for(let j=0;j<5;j++)fur.ball(['#e05a7a','#f4d35e','#ffffff','#c45ab3','#d8402f'][j],1.75+(j-2)*.03,FL+1.3+(j%2)*.04,6.3+(j%3-1)*.03,.035,1,7);
 // the water cooler
 fur.box('#f1f1ef',-4.78,-4.42,FL,FL+.95,8.37,8.73,'ny');fur.box('#2f3438',-4.72,-4.48,FL+.62,FL+.82,8.365,8.37,'pz');fur.cyl('#8fbcd6',-4.6,FL+.95,FL+1.37,8.55,.14,18);fur.cyl('#3f6e9a',-4.6,FL+1.37,FL+1.42,8.55,.05,10);
 // the planter between the hall and the common room
 fur.box(K.desk,3.9,4.3,FL,FL+.75,1.0,4.6,'ny py');fur.box(K.desk,3.88,4.32,FL+.75,FL+.78,.98,4.62);/* three potted plants stand on it (the kit's, in the furniture list) */
 // the notice board by the dormitory door
 {const z=12.0;fur.box(K.cork,.6,2.6,FL+1.2,FL+2.2,z-.02,z,'pz');for(const[a,b,c,d]of[[.55,2.65,FL+1.15,FL+1.2],[.55,2.65,FL+2.2,FL+2.25],[.55,.6,FL+1.2,FL+2.2],[2.6,2.65,FL+1.2,FL+2.2]])fur.box(K.deskDark,a,b,c,d,z-.03,z,'pz');
  for(let i=0;i<7;i++){const x=.75+i*.27,y=FL+1.35+(i%3)*.26;fur.box(i%3===1?'#f6e8a8':'#f6f3ea',x,x+.2,y,y+.26,z-.025,z-.02,'pz');fur.ball('#c0392b',x+.1,y+.23,z-.03,.012,1,6);}}
 // the lockers along the washroom wall, a door each with vents, a handle and a number
 {const B=S.LOCKERS,n=12,dz=(B.z1-B.z0)/n;fur.box(K.locker,B.x0,B.x1-.02,FL,FL+B.h,B.z0,B.z1,'ny');
  for(let i=0;i<n;i++){const z0=B.z0+i*dz+.004,z1=B.z0+(i+1)*dz-.004;fur.box(K.lockerDoor,B.x1-.02,B.x1,FL+.08,FL+B.h-.04,z0,z1,'nx');
   for(let v=0;v<4;v++)fur.box('#2a3238',B.x1,B.x1+.004,FL+1.55+v*.06,FL+1.57+v*.06,(z0+z1)/2-.13,(z0+z1)/2+.13,'nx');fur.box(K.chrome,B.x1,B.x1+.02,FL+.95,FL+1.1,z1-.08,z1-.05,'nx');fur.box('#f4f2ec',B.x1,B.x1+.004,FL+1.82,FL+1.88,(z0+z1)/2-.05,(z0+z1)/2+.05,'nx');}}
 // the stalls (laminate on chrome feet), the shower trays, heads and taps, a bench, a towel rail
 for(const p of S.pieces().pieces){if(!/:stall(Wall|Front)/.test(p.id))continue;const x0=lx(p.x0),x1=lx(p.x1),z0=lz(p.z0),z1=lz(p.z1);fur.box(K.laminate,x0,x1,p.y0,p.y1,z0,z1);
  for(const z of[z0+.06,z1-.06])if(z1-z0>.3)fur.cyl(K.chrome,(x0+x1)/2,FL,p.y0,z,.018,8);if(z1-z0<=.3)fur.cyl(K.chrome,(x0+x1)/2,FL,p.y0,(z0+z1)/2,.018,8);}
 for(const p of S.pieces().pieces)if(/:showerWall/.test(p.id))fur.box(K.wallTile,lx(p.x0),lx(p.x1),FL,p.y1,lz(p.z0),lz(p.z1),'ny');
 for(const[z0,z1]of S.SHOWERS){const zc=(z0+z1)/2;fur.box('#f4f4f2',-5.43,-4.19,FL,FL+.04,z0+.03,z1-.03,'ny');fur.cyl('#7d858a',-4.8,FL+.04,FL+.045,zc,.05,12);
  fur.geo(K.chrome,new T.CylinderGeometry(.015,.015,.3,8),fur.at(-4.3,4.88,zc,0,0,PI/2));fur.cyl(K.chrome,-4.45,4.77,4.82,zc,.1,18);fur.geo(K.chrome,new T.CylinderGeometry(.05,.05,.03,16),fur.at(-4.177,FL+1.1,zc,0,0,PI/2));}
 for(let i=0;i<4;i++)fur.box(K.bench,-8.5,-6.5,FL+.41,FL+.45,15.5+i*.1+.005,15.5+i*.1+.09);for(const x of[-8.4,-6.6])for(const z of[15.56,15.84])fur.cyl(K.chrome,x,FL,FL+.41,z,.018,8);
 {const z=9.15;fur.geo(K.chrome,new T.CylinderGeometry(.015,.015,2.2,8),fur.at(-10.5,FL+1.58,z+.07,0,0,PI/2));for(const x of[-11.55,-9.45])fur.box(K.chrome,x-.01,x+.01,FL+1.56,FL+1.6,z,z+.07,'nz');
  ['#dfe8ef','#f2e6d8','#d9e6da'].forEach((c,i)=>{const x=-11.15+i*.65;fur.box(c,x-.22,x+.22,FL+1.0,FL+1.6,z+.05,z+.09);});}
 const furG=fur.build(key=>matOf(T,key),'shelter-furniture',true);furG.position.set(S.CX,0,S.ZF);
 const g=new T.Group();g.name='shelter-furnished';g.add(kitG,furG);return g;}
// the materials of a key: a plain colour, a texture ('brick'), or a tinted texture ('stucco|#f3eadb')
/* ('room:oak', 'room:plaster|#f1e8d8': the apartments' own floor, plaster and tile textures) */let paintMat=null;const roomMats=new Map();
function matOf(T,key){const L=LK(),M=L.materials(T);if(key==='paint')return paintMat||(paintMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.62}));
 if(key.startsWith('room:')){let m=roomMats.get(key);if(!m){const[name,tint]=key.slice(5).split('|');m=new T.MeshStandardMaterial({map:AR().tex(T,name),color:tint||'#ffffff',roughness:name==='subway'||name==='terrazzo'?.22:name==='oak'?.45:.92});roomMats.set(key,m);}return m;}
 const[b,t]=key.split('|');return t?L.tinted(T,M,b,t):M[b]||M.white;}
// ---- the look ----------------------------------------------------------------------------------------------------------------
function plate(T,text,sub,wpx,hpx){
 const c=document.createElement('canvas');c.width=wpx;c.height=hpx;const g=c.getContext('2d');
 g.fillStyle='#2d4e3d';g.fillRect(0,0,wpx,hpx);g.strokeStyle='#d9c99a';g.lineWidth=Math.max(2,hpx*.04);g.strokeRect(g.lineWidth,g.lineWidth,wpx-2*g.lineWidth,hpx-2*g.lineWidth);
 g.fillStyle='#f3ead2';g.textAlign='center';g.textBaseline='middle';
 const fs=Math.round(hpx*(sub?.4:.5)),fnt=s=>'700 '+s+'px "Segoe UI",Arial,sans-serif';g.font=fnt(fs);/* V19.8: shrunk to fit, no longer squeezed */globalThis.CitySignText?globalThis.CitySignText.fit(g,text,{x:wpx/2,y:hpx*(sub?.39:.52),w:wpx*.9,size:fs,font:fnt}):g.fillText(text,wpx/2,hpx*(sub?.39:.52),wpx*.9);
 if(sub){g.font='400 '+Math.round(hpx*.2)+'px "Segoe UI",Arial,sans-serif';g.globalAlpha=.9;g.fillText(sub,wpx/2,hpx*.75,wpx*.9);}
 const t=new T.CanvasTexture(c);if('colorSpace' in t&&T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;}
function build(scene){
 install();const S=SH(),T=scene.T,Lk=LK();if(!S||!T||!scene.world?.shelter)return;dispose(scene);
 const group=new T.Group();group.name='shelter-look';const textures=[];
 if(Lk?.Acc){try{const ext=new Lk.Acc(T),inn=new Lk.Acc(T),panes=[],rng=Lk.rng(Lk.hash('harborlight'));outside(T,S,ext,panes,rng);inside(T,S,inn,panes);
   const mats=key=>matOf(T,key),eg=ext.build(mats,'shelter-outside',true),ig=inn.build(mats,'shelter-inner',false);eg.position.set(S.CX,0,S.ZF);ig.position.set(S.CX,0,S.ZF);group.add(eg,ig);
   const glassM=new T.MeshPhysicalMaterial({color:'#b9d3dc',roughness:.06,metalness:.1,transparent:true,opacity:.26,depthWrite:false,side:T.DoubleSide});
   for(const q of panes){const m=new T.Mesh(new T.PlaneGeometry(q.w,q.h),glassM);m.position.set(S.CX+q.x,q.y,S.ZF+q.z);m.rotation.y=q.ry;m.renderOrder=2;group.add(m);}
   for(const g of S.pieces().glass)if(g.shower){const m=new T.Mesh(new T.PlaneGeometry(g.z1-g.z0,g.y1-g.y0),glassM);m.position.set((g.x0+g.x1)/2,(g.y0+g.y1)/2,(g.z0+g.z1)/2);m.rotation.y=PI/2;m.renderOrder=2;group.add(m);}}
  catch(err){scene.shelterLookError=String(err&&err.stack||err);}}
 const k=S.pieces();
 const panelM=new T.MeshStandardMaterial({color:'#fffaf0',emissive:'#fff1d6',emissiveIntensity:1.4,roughness:.6}),lampM=new T.MeshStandardMaterial({color:'#fff2d0',emissive:'#ffd98f',emissiveIntensity:1.8,roughness:.5});
 const inst=(list,mat)=>{if(!list.length)return;const im=new T.InstancedMesh(new T.BoxGeometry(1,1,1),mat,list.length),m=new T.Matrix4();list.forEach((l,i)=>{m.makeScale(l.w,l.h,l.d).setPosition(l.x,l.y,l.z);im.setMatrixAt(i,m);});im.instanceMatrix.needsUpdate=true;group.add(im);};
 inst(k.lights.filter(l=>l.kind==='panel'),panelM);inst(k.lights.filter(l=>l.kind==='lamp'),lampM);
 for(const s of k.signs){const px=Math.round(220*s.h),tex=plate(T,s.text,s.sub,Math.round(px*s.w/s.h),px);textures.push(tex);const m=new T.Mesh(new T.PlaneGeometry(s.w,s.h),new T.MeshBasicMaterial({map:tex}));m.position.set(s.x,s.y,s.z);m.rotation.y=s.ry||0;group.add(m);}
 const lights=new T.Group();lights.name='shelter-lights';for(const [x,z,i] of [[0,5,.9],[7.5,6,.8],[4,17,.9],[-8.5,15,.7],[-8.5,4,.7]]){const l=new T.PointLight('#ffe9cc',i,13,2);l.position.set(S.CX+x,S.CEIL-.5,S.ZF+z);lights.add(l);}
 scene.scene.add(group);scene.shelterLook={group,lights,lightsOn:false,textures,furnished:null};}
function dropFurniture(a){const g=a.furnished;if(!g)return;g.removeFromParent();g.traverse(o=>{if(o.geometry)o.geometry.dispose();});a.furnished=null;}
function draw(scene){
 const a=scene.shelterLook,S=SH(),sim=root.PlatdoCity?.sim;if(!a||!S)return;const cx=S.CX,cz=S.ZF+S.D/2;
 const cam=scene.camera?.position,dc=cam?Math.hypot(cam.x-cx,cam.z-cz):1e9,p=sim?.player,dp=p?Math.hypot(p.x-cx,p.z-cz):1e9,d=Math.min(dc,dp);
 if(!a.furnished&&d<45){try{a.furnished=furnish(scene);if(a.furnished)a.group.add(a.furnished);}catch(err){scene.shelterRoomError=String(err&&err.stack||err);a.furnished=null;}}
 else if(a.furnished&&d>70)dropFurniture(a);
 if(!p)return;const want=dp<34;if(want!==a.lightsOn){if(want)scene.scene.add(a.lights);else a.lights.removeFromParent();a.lightsOn=want;}}
function dispose(scene){const a=scene.shelterLook;if(!a)return;dropFurniture(a);a.group.removeFromParent();a.lights.removeFromParent();a.group.traverse(o=>{if(o.geometry)o.geometry.dispose();});for(const t of a.textures)t.dispose();scene.shelterLook=null;}
install();
/* ownsParts: the shelter's parts are drawn here, not as plain boxes by the island (city-shelter.js reads this) */
root.CityShelterLook={build,draw,dispose,install,storyStart,park,bedNear,home,furnish,ownsParts:true};
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLATDO City: the Sundowner Motor Lodge, the look (V22.7). Game only. Where everything stands and what is solid is
 * motel.js (city-motel.js here, shared with the host); this draws it.
 * - Outside: worn stucco walls (a few lighter patches of new paint, water stains under the air conditioners, rust
 *   streaks under the fixtures; not everything dirty), weathered doors with brass numbers and peepholes, aluminium
 *   windows with mismatched patterned curtains inside, an old air conditioner through the wall under each window, a
 *   grey conduit along the walls to each door light, the walkway and balcony slabs, steel posts and railings, the
 *   stair with chipped nosings, the parapet with its coping, the dumpster pen, the vending machine, planters with palms,
 *   two lamp posts and the pole sign (SUNDOWNER MOTEL, a VACANCY sign that glows at night, COLOR TV - AIR COND - WEEKLY
 *   RATES).
 * - The car park: faded bay lines, the accessible bay with its blue hatching and symbol, room numbers on the bays,
 *   concrete wheel stops, cracks and patches in the tarmac, arrows at the way in and out, a painted path to the walkway.
 * - Inside (built when you come within 40 m, taken down past 60 m): every room's carpet or vinyl, yellowed walls and the
 *   bathroom's tiles, the furniture from motel.js (bed, nightstand and lamp, dresser and old TV, table and chair, fridge
 *   and microwave, clothes rail, toilet, sink, shower with its curtain, mirrors, switches, sockets, the remote, cups, the
 *   card, a towel), each room in its own colours; a warm ceiling light and bedside lamp and a cooler bathroom light.
 * - Every face stands off its neighbour (linings 4 mm off the walls, decals 3-6 mm off their surface), so none share a
 *   plane. One batch per material for the outside and one for all the insides. */
(function(root){'use strict';/*v227-frames*/
const M=()=>root.CityMotel;
let built=null;
const hashS=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const rngOf=seed=>{let s=(seed>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};};
function canvasTex(T,w,h,draw,o={}){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;if(o.repeat){t.wrapS=t.wrapT=T.RepeatWrapping;}return t;}
// ---- textures ----
function stuccoTex(T){return canvasTex(T,512,512,(g,W,H)=>{g.fillStyle='#d8c9a6';g.fillRect(0,0,W,H);const r=rngOf(7);for(let i=0;i<2600;i++){const v=r();g.fillStyle=v<.5?'rgba(120,100,70,.06)':'rgba(255,250,235,.07)';g.fillRect(r()*W,r()*H,1+r()*3,1+r()*3);}
 for(let i=0;i<6;i++){const x=r()*W,y=r()*H,rr=40+r()*90,gr=g.createRadialGradient(x,y,0,x,y,rr);gr.addColorStop(0,'rgba(110,95,70,.10)');gr.addColorStop(1,'rgba(110,95,70,0)');g.fillStyle=gr;g.fillRect(x-rr,y-rr,rr*2,rr*2);}},{repeat:true});}
function concreteTex(T){return canvasTex(T,256,256,(g,W,H)=>{g.fillStyle='#aaa69d';g.fillRect(0,0,W,H);const r=rngOf(11);for(let i=0;i<1500;i++){g.fillStyle=r()<.5?'rgba(60,60,55,.08)':'rgba(255,255,250,.06)';g.fillRect(r()*W,r()*H,1+r()*2,1+r()*2);}g.strokeStyle='rgba(60,55,50,.25)';g.lineWidth=1;for(let i=0;i<3;i++){g.beginPath();let x=r()*W,y=r()*H;g.moveTo(x,y);for(let k=0;k<6;k++){x+=(r()-.5)*40;y+=r()*30;g.lineTo(x,y);}g.stroke();}},{repeat:true});}
function carpetTex(T,base,fleck){return canvasTex(T,256,256,(g,W,H)=>{g.fillStyle=base;g.fillRect(0,0,W,H);const r=rngOf(hashS(base));for(let i=0;i<5000;i++){g.fillStyle=r()<.5?fleck:'rgba(0,0,0,.08)';g.fillRect(r()*W,r()*H,1,1);}
 for(let i=0;i<4;i++){const x=r()*W,y=r()*H,rr=20+r()*40,gr=g.createRadialGradient(x,y,0,x,y,rr);gr.addColorStop(0,'rgba(60,40,20,.14)');gr.addColorStop(1,'rgba(60,40,20,0)');g.fillStyle=gr;g.fillRect(x-rr,y-rr,rr*2,rr*2);}},{repeat:true});}
function tileTex(T){return canvasTex(T,256,256,(g,W,H)=>{g.fillStyle='#d6d3c3';g.fillRect(0,0,W,H);g.strokeStyle='#9d988a';g.lineWidth=3;for(let i=0;i<=8;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,H);g.stroke();g.beginPath();g.moveTo(0,i*32);g.lineTo(W,i*32);g.stroke();}const r=rngOf(5);for(let i=0;i<14;i++){g.fillStyle='rgba(90,80,55,.12)';g.fillRect(Math.floor(r()*8)*32+2,Math.floor(r()*8)*32+2,28,28);}},{repeat:true});}
function vinylTex(T){return canvasTex(T,256,256,(g,W,H)=>{g.fillStyle='#c6b897';g.fillRect(0,0,W,H);for(let i=0;i<4;i++)for(let j=0;j<4;j++){g.fillStyle=(i+j)%2?'#bfb08d':'#cbbf9f';g.fillRect(i*64,j*64,64,64);}const r=rngOf(3);for(let i=0;i<800;i++){g.fillStyle='rgba(80,70,50,.1)';g.fillRect(r()*W,r()*H,2,2);}},{repeat:true});}
function wallTex(T){return canvasTex(T,256,256,(g,W,H)=>{g.fillStyle='#e4d7ae';g.fillRect(0,0,W,H);const r=rngOf(9);for(let i=0;i<900;i++){g.fillStyle='rgba(140,120,70,.05)';g.fillRect(r()*W,r()*H,2,2);}const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(150,120,60,.10)');gr.addColorStop(.3,'rgba(150,120,60,0)');g.fillStyle=gr;g.fillRect(0,0,W,H);},{repeat:true});}
const CURT={'floral-brown':['#8a6a44','#c99a5a','#5b3f26'],'stripe-green':['#6f8556','#a8b67e','#4d5e3a'],'check-orange':['#c4783c','#e8b06a','#8a4f22'],'floral-blue':['#506b8c','#a1b6cf','#33475f'],'plain-mustard':['#c2a03e','#d8bb62','#9a7e2a'],
 'stripe-maroon':['#7a3a3a','#b06a5e','#4f2222'],'floral-teal':['#3e7a74','#8cc0b6','#255450'],'check-brown':['#7b5a3a','#b08a62','#4f3822'],'plain-rust':['#9a5a34','#b97a50','#6a3a1e'],'stripe-olive':['#6e6e3a','#a6a464','#4a4a26']};
function curtainTex(T,kind){const [a,b,c]=CURT[kind]||CURT['floral-brown'];return canvasTex(T,256,256,(g,W,H)=>{g.fillStyle=a;g.fillRect(0,0,W,H);const r=rngOf(hashS(kind));
 if(kind.startsWith('stripe')){for(let x=0;x<W;x+=32){g.fillStyle=b;g.fillRect(x,0,12,H);g.fillStyle=c;g.fillRect(x+14,0,3,H);}}
 else if(kind.startsWith('check')){for(let x=0;x<W;x+=32)for(let y=0;y<H;y+=32)if(((x+y)/32)%2){g.fillStyle=b;g.fillRect(x,y,32,32);}g.globalAlpha=.4;g.fillStyle=c;for(let x=0;x<W;x+=32)g.fillRect(x+14,0,4,H);g.globalAlpha=1;}
 else if(kind.startsWith('floral')){for(let i=0;i<26;i++){const x=r()*W,y=r()*H,s=6+r()*8;g.fillStyle=b;for(let k=0;k<5;k++){const t=k/5*Math.PI*2;g.beginPath();g.arc(x+Math.cos(t)*s,y+Math.sin(t)*s,s*.6,0,Math.PI*2);g.fill();}g.fillStyle=c;g.beginPath();g.arc(x,y,s*.45,0,Math.PI*2);g.fill();}}
 else{for(let x=0;x<W;x+=6){g.fillStyle='rgba(0,0,0,'+(.05+.05*Math.sin(x*.3))+')';g.fillRect(x,0,3,H);}}
 for(let x=0;x<W;x+=20){g.fillStyle='rgba(0,0,0,.08)';g.fillRect(x,0,7,H);}},{repeat:true});}
function artTex(T,i){return canvasTex(T,256,180,(g,W,H)=>{const sets=[['#d9a35a','#6f8fa8','#44607a'],['#a8b48a','#e3d6a2','#6b5b3a'],['#c97a5a','#e8c79a','#5b3a2a'],['#7aa0a8','#d0c4a0','#3d5a5e'],['#b0866a','#d9c3a0','#6a4a3a'],['#8a9a6a','#c8b878','#4a5530']][i%6];
 g.fillStyle=sets[1];g.fillRect(0,0,W,H);g.fillStyle=sets[0];g.beginPath();g.arc(W*.7,H*.35,26,0,Math.PI*2);g.fill();g.fillStyle=sets[2];g.beginPath();g.moveTo(0,H);g.lineTo(W*.35,H*.45);g.lineTo(W*.6,H*.7);g.lineTo(W*.85,H*.4);g.lineTo(W,H*.6);g.lineTo(W,H);g.fill();g.fillStyle='rgba(255,255,240,.15)';g.fillRect(0,0,W,H);});}
function signTex(T){return canvasTex(T,512,256,(g,W,H)=>{g.fillStyle='#1c2a3a';g.fillRect(0,0,W,H);g.strokeStyle='#e8b04a';g.lineWidth=8;g.strokeRect(8,8,W-16,H-16);
 const sun=g.createLinearGradient(0,40,0,140);sun.addColorStop(0,'#ffd36a');sun.addColorStop(1,'#e2632e');g.fillStyle=sun;g.beginPath();g.arc(W/2,128,64,Math.PI,0);g.fill();for(let k=0;k<6;k++){g.fillStyle='#1c2a3a';g.fillRect(W/2-70,72+k*10,140,3);}
 g.fillStyle='#ffe2a4';g.font='italic 900 74px "Segoe UI Black","Arial Black",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('Sundowner',W/2,150);g.fillStyle='#e8b04a';g.font='900 40px "Segoe UI",Arial,sans-serif';g.fillText('M O T E L',W/2,212);});}
function subSignTex(T){return canvasTex(T,512,96,(g,W,H)=>{g.fillStyle='#efe6cf';g.fillRect(0,0,W,H);g.fillStyle='#7a2f22';g.font='800 30px "Segoe UI",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('COLOR TV · AIR COND · WEEKLY RATES',W/2,H/2+2);});}
function vacancyTex(T){return canvasTex(T,256,64,(g,W,H)=>{g.fillStyle='#120d0d';g.fillRect(0,0,W,H);g.fillStyle='#ff4a3a';g.font='900 40px "Segoe UI",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('VACANCY',W/2,H/2+2);});}
function vendTex(T){return canvasTex(T,256,512,(g,W,H)=>{g.fillStyle='#b8332c';g.fillRect(0,0,W,H);g.fillStyle='#1a1d22';g.fillRect(18,40,150,330);for(let r=0;r<6;r++)for(let c=0;c<4;c++){g.fillStyle=['#e8d26a','#6ab0e8','#e86a6a','#8ae86a'][(r+c)%4];g.fillRect(28+c*36,52+r*52,26,34);}
 g.fillStyle='#d9d9d9';g.fillRect(186,60,52,90);g.fillStyle='#333';g.fillRect(196,170,32,10);g.fillStyle='#1a1d22';g.fillRect(28,400,140,50);g.fillStyle='#fff';g.font='900 34px "Segoe UI",Arial,sans-serif';g.fillText('SNACKS',36,30);});}
function numberTex(T,n){return canvasTex(T,128,64,(g,W,H)=>{g.fillStyle='#3a2a1c';g.fillRect(0,0,W,H);g.fillStyle='#d8b25a';g.font='900 46px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(n),W/2,H/2+2);});}
function bayTex(T,text,blue){return canvasTex(T,256,128,(g,W,H)=>{g.clearRect(0,0,W,H);g.fillStyle=blue?'rgba(40,90,170,.75)':'rgba(240,238,225,.6)';g.font='900 72px "Segoe UI",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';
 if(blue){g.fillRect(0,0,W,H);g.fillStyle='rgba(245,245,240,.85)';g.beginPath();g.arc(W/2,H*.28,10,0,Math.PI*2);g.fill();g.fillRect(W/2-5,H*.38,10,30);g.beginPath();g.arc(W/2+8,H*.78,22,0,Math.PI*2);g.lineWidth=7;g.strokeStyle='rgba(245,245,240,.85)';g.stroke();}else g.fillText(text,W/2,H/2+4);});}
function crackTex(T){return canvasTex(T,256,256,(g,W,H)=>{g.clearRect(0,0,W,H);g.strokeStyle='rgba(20,20,20,.55)';g.lineWidth=2;const r=rngOf(21);for(let i=0;i<5;i++){g.beginPath();let x=r()*W,y=r()*H;g.moveTo(x,y);for(let k=0;k<9;k++){x+=(r()-.5)*50;y+=(r()-.5)*50;g.lineTo(x,y);}g.stroke();}});}
function stainTex(T){return canvasTex(T,64,128,(g,W,H)=>{const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(70,55,35,.45)');gr.addColorStop(1,'rgba(70,55,35,0)');g.fillStyle=gr;g.beginPath();g.moveTo(W*.2,0);g.lineTo(W*.8,0);g.lineTo(W*.65,H);g.lineTo(W*.35,H);g.fill();});}
function rustTex(T){return canvasTex(T,32,128,(g,W,H)=>{const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'rgba(140,70,30,.55)');gr.addColorStop(1,'rgba(140,70,30,0)');g.fillStyle=gr;g.fillRect(W*.3,0,W*.4,H);});}
function grilleTex(T){return canvasTex(T,128,64,(g,W,H)=>{g.fillStyle='#c9c6bc';g.fillRect(0,0,W,H);g.fillStyle='#8a877f';for(let y=8;y<H-6;y+=5)g.fillRect(8,y,W*.62,2);g.fillStyle='#b3b0a6';g.fillRect(W*.74,10,W*.18,H-20);});}
// ---- a batcher: boxes and planes, one merged mesh per material ----
function Batch(T){this.T=T;this.lists=new Map();this.box=new T.BoxGeometry(1,1,1);this.plane=new T.PlaneGeometry(1,1);this.M=new T.Matrix4();this.Q=new T.Quaternion();this.E=new T.Euler();this.P=new T.Vector3();this.S=new T.Vector3();}
Batch.prototype.add=function(mat,geo,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0,uv=null){let L=this.lists.get(mat);if(!L){L={p:[],n:[],u:[],i:[]};this.lists.set(mat,L);}this.E.set(rx,ry,rz,'YXZ');this.Q.setFromEuler(this.E);this.M.compose(this.P.set(x,y,z),this.Q,this.S.set(sx,sy,sz));
 const g=geo.clone().applyMatrix4(this.M),p=g.attributes.position.array,n=g.attributes.normal.array,u=g.attributes.uv.array,base=L.p.length/3;for(let i=0;i<p.length;i++){L.p.push(p[i]);L.n.push(n[i]);}for(let i=0;i<u.length;i+=2){L.u.push(u[i]*(uv?uv[0]:1),u[i+1]*(uv?uv[1]:1));}for(const i of g.index.array)L.i.push(base+i);g.dispose();};
// a box from its corners (world), with texture repeats by size (metres per repeat)
Batch.prototype.cube=function(mat,x0,x1,y0,y1,z0,z1,tile){const w=x1-x0,h=y1-y0,d=z1-z0;this.add(mat,this.box,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,w,h,d,0,0,0,tile?[Math.max(w,d)/tile,h/tile]:null);};
Batch.prototype.build=function(group,shadow){const T=this.T;for(const[m,L]of this.lists){if(!L.i.length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(L.p,3));g.setAttribute('normal',new T.Float32BufferAttribute(L.n,3));g.setAttribute('uv',new T.Float32BufferAttribute(L.u,2));g.setIndex(L.i);g.computeBoundingSphere();const o=new T.Mesh(g,m);o.castShadow=!!shadow&&!m.transparent;o.receiveShadow=true;group.add(o);}this.box.dispose();this.plane.dispose();};
// ---- materials ----
function materials(T,keep){const std=(o)=>{const m=new T.MeshStandardMaterial(o);keep.push(m);return m;},tex=t=>{keep.push(t);return t;};
 const m={stucco:std({map:tex(stuccoTex(T)),roughness:.95}),patch:std({color:'#e6dcc1',roughness:.9}),concrete:std({map:tex(concreteTex(T)),roughness:.95}),roof:std({color:'#615c56',roughness:.9}),coping:std({color:'#b9b3a6',roughness:.85}),
  steel:std({color:'#8c8f8d',roughness:.55,metalness:.4}),rail:std({color:'#56606a',roughness:.6,metalness:.35}),door:std({color:'#6d4836',roughness:.8}),doorFrame:std({color:'#4c3628',roughness:.7}),brass:std({color:'#b08a3a',roughness:.35,metalness:.7}),
  alu:std({color:'#a7aaa8',roughness:.45,metalness:.55}),glass:std({color:'#a9c0c8',roughness:.05,metalness:.1,transparent:true,opacity:.25,depthWrite:false}),frost:std({color:'#eef2f0',roughness:.4,transparent:true,opacity:.95,side:T.DoubleSide}),
  ac:std({map:tex(grilleTex(T)),roughness:.7}),acBody:std({color:'#c3c0b6',roughness:.7}),conduit:std({color:'#9a9d9a',roughness:.6,metalness:.3}),stain:std({map:tex(stainTex(T)),transparent:true,depthWrite:false,roughness:1}),rust:std({map:tex(rustTex(T)),transparent:true,depthWrite:false,roughness:1}),
  block:std({color:'#b4ada0',roughness:.95}),dumpster:std({color:'#3d5c3f',roughness:.7,metalness:.3}),lid:std({color:'#2a2d2a',roughness:.8}),vend:std({map:tex(vendTex(T)),emissive:'#ffffff',emissiveMap:null,emissiveIntensity:0,roughness:.5}),vendSide:std({color:'#a52d27',roughness:.5}),
  planter:std({color:'#9c968a',roughness:.95}),trunk:std({color:'#7a6248',roughness:.9}),frond:std({color:'#5f7d3c',roughness:.8,side:T.DoubleSide}),soil:std({color:'#5a4632',roughness:1}),
  lampHead:std({color:'#fff4d6',emissive:'#ffe2a0',emissiveIntensity:.05,roughness:.4}),porch:std({color:'#fff4d6',emissive:'#ffdf9a',emissiveIntensity:.05,roughness:.4}),
  sign:std({map:tex(signTex(T)),emissive:'#ffffff',emissiveMap:null,emissiveIntensity:.15,roughness:.5}),signBox:std({color:'#24364a',roughness:.6}),subSign:std({map:tex(subSignTex(T)),roughness:.6}),vacancy:std({map:tex(vacancyTex(T)),emissive:'#ff3a2a',emissiveIntensity:.2,roughness:.5}),
  paint:std({color:'#e9e6d6',roughness:.9,transparent:true,opacity:.62,depthWrite:false}),blue:std({color:'#3a64a8',roughness:.9,transparent:true,opacity:.7,depthWrite:false}),patchTar:std({color:'#2f2f31',roughness:1}),crack:std({map:tex(crackTex(T)),transparent:true,depthWrite:false,roughness:1}),wheelStop:std({color:'#b5b0a4',roughness:.95}),
  chip:std({color:'#6e6a62',roughness:1})};
 m.sign.emissiveMap=m.sign.map;m.vend.emissiveMap=m.vend.map;return m;}
// ---- the outside ----
function outside(T,B,m,MO,group){const k=MO.pieces(),wx=MO.wx,wz=MO.wz,G=MO.G,r=rngOf(hashS('sundowner')),stairRails=[];
 for(const q of k.pieces){const kind=q.kind;if(kind==='hidden')continue;
  if(kind==='party'||kind==='front'||kind==='back'||kind==='parapet')B.cube(m.stucco,q.x0,q.x1,q.y0,q.y1,q.z0,q.z1,2.5);
  else if(kind==='part')continue;/* the bathroom walls are drawn inside */
  else if(kind==='rail'){const along=(q.x1-q.x0)>(q.z1-q.z0);B.cube(m.rail,q.x0,q.x1,q.y1-.05,q.y1,q.z0,q.z1);B.cube(m.rail,q.x0,q.x1,q.y0+.08,q.y0+.12,q.z0,q.z1);
   const L=along?q.x1-q.x0:q.z1-q.z0,nB=Math.max(1,Math.floor(L/.13));for(let i=1;i<nB;i++){const t=i/nB;if(along){const x=q.x0+t*(q.x1-q.x0);B.cube(m.rail,x-.012,x+.012,q.y0+.12,q.y1-.05,q.z0+.01,q.z1-.01);}else{const z=q.z0+t*(q.z1-q.z0);B.cube(m.rail,q.x0+.01,q.x1-.01,q.y0+.12,q.y1-.05,z-.012,z+.012);}}}
  else if(kind==='stairRail'){/* a baluster on each step; the handrail over them is drawn after this loop */const xm=(q.x0+q.x1)/2;B.cube(m.rail,xm-.014,xm+.014,q.y0,q.y1-.06,q.z0+.005,q.z1-.005);stairRails.push(q);}
  else if(kind==='post'){B.cube(m.steel,q.x0,q.x1,q.y0,q.y1,q.z0,q.z1);if(r()<.6)B.add(m.rust,B.plane,(q.x0+q.x1)/2,q.y0+.25,q.z0-.004,.08,.5,1,0,Math.PI,0);}
  else if(kind==='overhang'||kind==='roof'){B.cube(m.roof,q.x0,q.x1,q.y0,q.y1,q.z0,q.z1);}
  else if(kind==='step'){B.cube(m.concrete,q.x0,q.x1,q.y0,q.y1,q.z0,q.z1,1.2);if(r()<.35){const z=q.z0+.2+r()*(q.z1-q.z0-.5);B.cube(m.chip,q.x0-.006,q.x0+.03,q.y1-.035,q.y1+.003,z,z+.12+r()*.1);}}
  else if(kind==='pen')B.cube(m.block,q.x0,q.x1,q.y0,q.y1,q.z0,q.z1,1.0);
  else if(kind==='dumpster'){B.cube(m.dumpster,q.x0,q.x1,q.y0+.1,q.y1-.06,q.z0,q.z1);B.cube(m.lid,q.x0-.02,q.x1+.02,q.y1-.06,q.y1,q.z0-.02,q.z1+.02);B.add(m.rust,B.plane,q.x0+.4,q.y0+.6,q.z0-.006,.12,.6,1,0,Math.PI,0);}
  else if(kind==='vending'){B.cube(m.vendSide,q.x0,q.x1,q.y0,q.y1,q.z0+.02,q.z1);B.add(m.vend,B.plane,(q.x0+q.x1)/2,(q.y0+q.y1)/2,q.z0+.015,q.x1-q.x0-.04,q.y1-q.y0-.04,1,0,Math.PI,0);}
  else if(kind==='planter'){B.cube(m.planter,q.x0,q.x1,q.y0,q.y1,q.z0,q.z1);B.cube(m.soil,q.x0+.06,q.x1-.06,q.y1-.04,q.y1-.02,q.z0+.06,q.z1-.06);const cx=(q.x0+q.x1)/2,cz=(q.z0+q.z1)/2;B.cube(m.trunk,cx-.09,cx+.09,q.y1-.03,q.y1+3.1,cz-.09,cz+.09);for(let i=0;i<7;i++){const a=i/7*Math.PI*2;B.add(m.frond,B.plane,cx+Math.sin(a)*.65,q.y1+3.0,cz+Math.cos(a)*.65,.32,1.5,1,-1.1,a,0);}}
  else if(kind==='lampPost'){B.cube(m.steel,q.x0,q.x1,q.y0,q.y1,q.z0,q.z1);B.cube(m.steel,q.x0,q.x1+.55,q.y1-.12,q.y1-.04,q.z0,q.z1);B.cube(m.lampHead,q.x1+.25,q.x1+.65,q.y1-.2,q.y1-.12,q.z0-.08,q.z1+.08);}
  else if(kind==='signPole'){B.cube(m.steel,q.x0,q.x1,q.y0,q.y1-1.95,q.z0,q.z1);}
  else B.cube(m.concrete,q.x0,q.x1,q.y0,q.y1,q.z0,q.z1,1.5);}
 // the pole sign: the lit box, the sub sign under it, the VACANCY sign
 {const s=k.signs.find(q=>q.kind==='pole');const x=s.x,z=s.z,y=s.y;B.cube(m.signBox,x-1.75,x+1.75,y-.85,y+.85,z-.18,z+.18);B.add(m.sign,B.plane,x,y,z-.19,3.36,1.56,1,0,Math.PI,0);B.add(m.sign,B.plane,x,y,z+.19,3.36,1.56,1,0,0,0);
  B.cube(m.signBox,x-1.5,x+1.5,y-1.32,y-1.0,z-.06,z+.06);B.add(m.subSign,B.plane,x,y-1.16,z-.065,2.9,.28,1,0,Math.PI,0);B.cube(m.signBox,x-.75,x+.75,y-1.68,y-1.4,z-.06,z+.06);B.add(m.vacancy,B.plane,x,y-1.54,z-.065,1.4,.24,1,0,Math.PI,0);}
 // per room: door frame, number plaque, window frames, curtains, the air conditioner and its stain, patches, the door light, conduit, frosted glass, the curtain inside
 const curtainMats=new Map(),curtainOf=kind=>{let c=curtainMats.get(kind);if(!c){const t=curtainTex(T,kind);t.repeat.set(2,1);c=new T.MeshStandardMaterial({map:t,roughness:.95,side:T.DoubleSide,emissive:'#ffd59c',emissiveMap:t,emissiveIntensity:0});curtainMats.set(kind,c);m._keep.push(c,t);}return c;};
 const numMats=[];
 for(const u of MO.UNITS){const v=MO.variety(u),X0=u.X0,f=u.y,zf=wz(MO.FZ0),D=MO.DOOR,W=MO.WIN,BW=MO.BWIN;
  // door frame proud of the wall by 3 cm; the threshold
  B.cube(m.doorFrame,wx(X0+D.a-.06),wx(X0+D.a),f,f+D.h+.06,zf-.03,zf-.002);B.cube(m.doorFrame,wx(X0+D.b),wx(X0+D.b+.06),f,f+D.h+.06,zf-.03,zf-.002);B.cube(m.doorFrame,wx(X0+D.a),wx(X0+D.b),f+D.h,f+D.h+.06,zf-.03,zf-.002);
  // the number plaque and its light
  const nm=new T.MeshStandardMaterial({map:numberTex(T,u.num),roughness:.5});numMats.push(nm);m._keep.push(nm,nm.map);B.add(nm,B.plane,wx(X0+D.b+.22),f+1.75,zf-.008,.26,.13,1,0,Math.PI,0);
  B.cube(m.porch,wx(X0+D.b+.15),wx(X0+D.b+.29),f+2.28,f+2.42,zf-.1,zf-.005);B.add(m.rust,B.plane,wx(X0+D.b+.22),f+2.02,zf-.009,.06,.45,1,0,Math.PI,0);
  // window: aluminium frame 3 cm proud, a mullion; the glass is a world pane (glass list)
  B.cube(m.alu,wx(X0+W.a-.04),wx(X0+W.b+.04),f+W.y0-.04,f+W.y0,zf-.035,zf-.002);B.cube(m.alu,wx(X0+W.a-.04),wx(X0+W.b+.04),f+W.y1,f+W.y1+.04,zf-.035,zf-.002);
  for(const x of[W.a-.04,W.b,(W.a+W.b)/2-.02])B.cube(m.alu,wx(X0+x),wx(X0+x+.04),f+W.y0,f+W.y1,zf-.035,zf-.002);
  B.add(m.glass,B.plane,wx(X0+(W.a+W.b)/2),f+(W.y0+W.y1)/2,wz((MO.FZ0+MO.FZ1)/2),W.b-W.a,W.y1-W.y0,1,0,Math.PI,0);
  // the curtains inside: two panels with a gap (mismatched: each room its own pattern), 6 cm inside the glass
  const cm=curtainOf(v.curtain),gap=.18+(hashS(u.id)%5)*.06,half=(W.b-W.a+.2)/2;B.add(cm,B.plane,wx(X0+W.a-.1+(half-gap/2)/2),f+(W.y0+W.y1)/2+.05,wz(MO.FZ1+.06),half-gap/2,W.y1-W.y0+.3,1,0,Math.PI,0);B.add(cm,B.plane,wx(X0+W.b+.1-(half-gap/2)/2),f+(W.y0+W.y1)/2+.05,wz(MO.FZ1+.06),half-gap/2,W.y1-W.y0+.3,1,0,Math.PI,0);
  // the air conditioner through the wall under the window's east half, its water stain below
  const acx=X0+W.b-.5;B.cube(m.acBody,wx(acx-.36),wx(acx+.36),f+.3,f+.72,zf-.28,zf+.01);B.add(m.ac,B.plane,wx(acx),f+.51,zf-.284,.7,.4,1,0,Math.PI,0);B.add(m.stain,B.plane,wx(acx),f+.12,zf-.006,.6,.26,1,0,Math.PI,0);B.add(m.rust,B.plane,wx(acx+.3),f+.18,zf-.009,.05,.28,1,0,Math.PI,0);
  // a lighter patch of newer paint here and there, uneven
  if(v.wear>.45){/* above the window, under the conduit: never over a door or a window */const pw=.45+v.wear*.4,px=X0+MO.WIN.a+.05+pw/2+(v.wear*7%1)*(MO.WIN.b-MO.WIN.a-.1-pw),ph=.18+v.wear*.08;B.add(m.patch,B.plane,wx(px),f+MO.WIN.y1+.1+ph/2,zf-.003,pw,ph,1,0,Math.PI,0);}
  // the back: frosted bathroom window with a frame
  const zb=wz(MO.BZ1);B.add(m.frost,B.plane,wx(X0+(BW.a+BW.b)/2),f+(BW.y0+BW.y1)/2,wz((MO.BZ0+MO.BZ1)/2),BW.b-BW.a,BW.y1-BW.y0,1,0,0,0);B.cube(m.alu,wx(X0+BW.a-.03),wx(X0+BW.b+.03),f+BW.y0-.03,f+BW.y0,zb+.002,zb+.03);B.cube(m.alu,wx(X0+BW.a-.03),wx(X0+BW.b+.03),f+BW.y1,f+BW.y1+.03,zb+.002,zb+.03);}
 // the stair's handrails: one sloped rail along the tops of the balusters on each side, from the bottom step to the top
 {const sides=new Map();for(const q of stairRails){const key=q.z0.toFixed(2);if(!sides.has(key))sides.set(key,[]);sides.get(key).push(q);}
  for(const list of sides.values()){list.sort((a,b)=>a.x0-b.x0);const a=list[0],b=list[list.length-1],x0=(a.x0+a.x1)/2,x1=(b.x0+b.x1)/2,y0=a.y1-.035,y1=b.y1-.035,z=(a.z0+a.z1)/2,len=Math.hypot(x1-x0,y1-y0);if(len>.5)B.add(m.rail,B.box,(x0+x1)/2,(y0+y1)/2,z,len+.12,.05,.06,0,0,Math.atan2(y1-y0,x1-x0));}}
 // the conduit along each storey's front wall (under the walkway roof), dropping to each door light
 for(const f of[MO.FL1,MO.FL2]){const zf=wz(MO.FZ0);B.cube(m.conduit,wx(.2),wx(MO.N*MO.RW-.2),f+2.58,f+2.62,zf-.06,zf-.02);for(let i=0;i<MO.N;i++){const x=i*MO.RW+MO.DOOR.b+.22;B.cube(m.conduit,wx(x-.02),wx(x+.02),f+2.42,f+2.58,zf-.06,zf-.02);B.cube(m.conduit,wx(x-.06),wx(x+.06),f+2.5,f+2.6,zf-.08,zf-.01);}}
 // the parapet's coping
 for(const q of k.pieces.filter(q=>q.kind==='parapet'))B.cube(m.coping,q.x0-.03,q.x1+.03,q.y1,q.y1+.05,q.z0-.03,q.z1+.03);
 // ---- the car park markings ----
 const L=MO.LOT,ly=L.y+.012,z1=wz(L.z1),z0=z1-L.bayDepth,bays=MO.bays();
 const line=(x)=>B.add(m.paint,B.plane,x,ly,(z0+z1)/2,.1,L.bayDepth,1,-Math.PI/2,0,0);
 for(const b of bays){line(b.x-b.w/2);line(b.x+b.w/2);B.cube(m.wheelStop,b.x-.85,b.x+.85,L.y,L.y+.12,z1-.75,z1-.6);
  if(b.kind==='accessible'){B.add(m.blue,B.plane,b.x,ly+.002,(z0+z1)/2,b.w-.2,L.bayDepth-.3,1,-Math.PI/2,0,0);const t=new T.MeshStandardMaterial({map:bayTex(T,'',true),transparent:true,depthWrite:false,roughness:.9});m._keep.push(t,t.map);B.add(t,B.plane,b.x,ly+.004,(z0+z1)/2-.6,1.4,1.4,1,-Math.PI/2,0,0);
   for(let i=0;i<6;i++)B.add(m.paint,B.plane,b.x+b.w/2+.75,ly,z0+.4+i*.8,1.6,.12,1,-Math.PI/2,0,.6);}
  else{const t=new T.MeshStandardMaterial({map:bayTex(T,b.kind==='visitor'?'VISITOR':String(b.room)),transparent:true,depthWrite:false,roughness:.9});m._keep.push(t,t.map);B.add(t,B.plane,b.x,ly+.002,z0+.75,1.6,.8,1,-Math.PI/2,0,Math.PI);/* read from the aisle as you pull in */}}
 // the painted path from the street to the walkway beside the accessible bay's hatching, arrows at the way in and out, cracks and patches
 const px=wx(25.95);for(let z=wz(L.z0)+.3;z<z1-.2;z+=1.0)B.add(m.paint,B.plane,px,ly,z,.9,.45,1,-Math.PI/2,0,0);
 for(const[x,rot]of[[wx(-4),0],[wx(18),Math.PI]]){B.add(m.paint,B.plane,x,ly,wz(-9.2),.25,1.6,1,-Math.PI/2,0,rot);B.add(m.paint,B.plane,x,ly,wz(-9.2)+(rot?-.9:.9),.7,.25,1,-Math.PI/2,0,rot+.785);B.add(m.paint,B.plane,x,ly,wz(-9.2)+(rot?-.9:.9),.7,.25,1,-Math.PI/2,0,rot-.785);}
 for(let i=0;i<7;i++){const x=wx(-7+r()*32),z=wz(L.z0+1+r()*(L.z1-L.z0-2));B.add(m.crack,B.plane,x,L.y+.008,z,3+r()*3,3+r()*3,1,-Math.PI/2,0,r()*3);}
 for(let i=0;i<4;i++){const x=wx(-6+r()*30),z=wz(L.z0+2+r()*6);B.cube(m.patchTar,x-.9-r(),x+.9+r(),L.y+.002,L.y+.006,z-.6-r()*.5,z+.6+r()*.5);}
 // lights for the lamp pool (it lights the nearest few; never a light of our own beyond these): the two lot lamps and the sign
 const lamps=[];for(const l of k.lights.filter(q=>q.kind==='lot')){const p=new T.PointLight('#ffe2b0',0,22,1.6);p.position.set(l.x,l.y,l.z);group.add(p);lamps.push(p);}
 const signL=new T.PointLight('#ffd08a',0,9,2);const s=k.signs.find(q=>q.kind==='pole');signL.position.set(s.x,s.y-1.2,s.z-1.2);group.add(signL);lamps.push(signL);
 return{lamps,curtains:[...curtainMats.values()]};}
const RWof=MO=>MO.RW;
// ---- the doors (one leaf each, swinging in on its west hinge when open) ----
function doors(T,MO,m,group){const out=[],geo=new T.BoxGeometry(1,1,1);m._keepGeo.push(geo);const leafMat=new T.MeshStandardMaterial({color:'#6d4836',roughness:.82});m._keep.push(leafMat);
 for(const u of MO.UNITS){const D=MO.DOOR,v=MO.variety(u),pivot=new T.Group();pivot.position.set(MO.wx(u.X0+D.a+.02),u.y,MO.wz((MO.FZ0+MO.FZ1)/2));
  const leaf=new T.Mesh(geo,v.wear>.6?new T.MeshStandardMaterial({color:'#5d3f31',roughness:.88}):leafMat);if(leaf.material!==leafMat)m._keep.push(leaf.material);leaf.scale.set(D.b-D.a-.04,D.h-.02,.045);leaf.position.set((D.b-D.a-.04)/2,(D.h-.02)/2,0);leaf.castShadow=true;pivot.add(leaf);
  const knob=new T.Mesh(geo,m.brass);knob.scale.set(.05,.05,.07);knob.position.set(D.b-D.a-.13,1.0,0);pivot.add(knob);const eye=new T.Mesh(geo,m.brass);eye.scale.set(.025,.025,.06);eye.position.set((D.b-D.a)/2,1.55,0);pivot.add(eye);
  group.add(pivot);out.push({unit:u.id,pivot,open:0});}
 return out;}
// ---- the insides ----
function insides(T,MO,m){const B=new Batch(T),keep=m._keep,std=o=>{const x=new T.MeshStandardMaterial(o);keep.push(x);return x;},wx=MO.wx,wz=MO.wz;
 const wallM=std({map:wallTex(T),roughness:.92}),tileM=std({map:tileTex(T),roughness:.6}),vinylM=std({map:vinylTex(T),roughness:.8}),ceilM=std({color:'#efece3',roughness:.95});
 const carpets=[carpetTex(T,'#7b6a55','rgba(190,170,130,.25)'),carpetTex(T,'#5f6a5a','rgba(170,190,150,.2)'),carpetTex(T,'#6e5a5e','rgba(200,160,160,.2)')].map(t=>{keep.push(t);return std({map:t,roughness:1});});
 const wood=std({color:'#7d5a3c',roughness:.75}),lam=std({color:'#a07a52',roughness:.6}),laminateDark=std({color:'#6e5236',roughness:.65}),white=std({color:'#f1efe8',roughness:.45}),porcelain=std({color:'#f3f1ea',roughness:.25}),chrome=std({color:'#c9cccd',roughness:.25,metalness:.8}),
  black=std({color:'#1d1e20',roughness:.5}),screen=std({color:'#22282c',roughness:.2,metalness:.3}),pillow=std({color:'#f2eee2',roughness:.9}),mattress=std({color:'#e4ddcc',roughness:.9}),fridgeM=std({color:'#e6e2d6',roughness:.5}),
  mirrorM=std({color:'#c8d2d6',roughness:.05,metalness:.9}),shade=std({color:'#f3e3bf',emissive:'#ffcf80',emissiveIntensity:.5,roughness:.6,side:T.DoubleSide}),bulbW=std({color:'#fff6e0',emissive:'#ffe2b0',emissiveIntensity:.9}),bulbC=std({color:'#f0f6ff',emissive:'#dfeeff',emissiveIntensity:.9}),
  towelM=std({color:'#ece6d6',roughness:1}),paper=std({color:'#f6f4ee',roughness:1}),cups=std({color:'#f4f2ea',roughness:.6}),plastic=std({color:'#bdb8aa',roughness:.6}),cardM=std({color:'#f5f0de',roughness:.8});
 const bedding=new Map(),beddingOf=c=>{let x=bedding.get(c);if(!x){x=std({color:c,roughness:.95});bedding.set(c,x);}return x;},artMats=new Map(),artOf=i=>{let x=artMats.get(i);if(!x){const t=artTex(T,i);keep.push(t);x=std({map:t,roughness:.6});artMats.set(i,x);}return x;},curtM=new Map();
 const lights=[];
 for(const u of MO.UNITS){const v=MO.variety(u),X0=u.X0,f=u.y,H=MO.RH,o=.004,th=.01,x0=X0+.1,x1=X0+3.9,zF=MO.FZ1,zP0=MO.PARTZ0,zP1=MO.PARTZ1,zB=MO.BZ0,bx1=X0+2.4,bx2=X0+2.5,D=MO.DOOR,W=MO.WIN,BW=MO.BWIN,BD=MO.BATH.door;
  const C=(mat,a,b,y0,y1,c,d)=>B.cube(mat,wx(a),wx(b),f+y0,f+y1,wz(c),wz(d),1.2);
  // floors: carpet in the bedroom and the back east corner, vinyl in the bathroom (0.5 cm over the slab)
  C(carpets[v.carpet],x0,x1,0,.005,zF,zP0);C(carpets[v.carpet],bx2,x1,0,.005,zP0,zB);C(vinylM,x0,bx1,0,.005,zP1,zB);C(carpets[v.carpet],X0+BD.a,X0+BD.b,0,.004,zP0,zP1);
  // ceilings 4 mm under the slab
  C(ceilM,x0,x1,H-.014,H-o,zF,zB);
  // wall linings, 4 mm off the walls: west, east, front (round the door and window), back (round the bathroom window)
  C(wallM,x0+o,x0+o+th,.005,H-.014,zF,zP0);C(wallM,x1-o-th,x1-o,.005,H-.014,zF,zB);C(tileM,x0+o,x0+o+th,.005,1.3,zP1,zB);C(wallM,x0+o,x0+o+th,1.3,H-.014,zP1,zB);C(wallM,x0+o,x0+o+th,.005,H-.014,zP0,zP1);
  const fz0=zF+o,fz1=zF+o+th;C(wallM,x0+o+th,X0+D.a,.005,H-.014,fz0,fz1);C(wallM,X0+D.b,X0+W.a,.005,H-.014,fz0,fz1);C(wallM,X0+W.b,x1-o-th,.005,H-.014,fz0,fz1);C(wallM,X0+D.a,X0+D.b,D.h,H-.014,fz0,fz1);C(wallM,X0+W.a,X0+W.b,.005,W.y0,fz0,fz1);C(wallM,X0+W.a,X0+W.b,W.y1,H-.014,fz0,fz1);
  const bz0=zB-o-th,bz1=zB-o;C(tileM,x0+o+th,X0+BW.a,.005,1.3,bz0,bz1);C(wallM,x0+o+th,X0+BW.a,1.3,H-.014,bz0,bz1);C(tileM,X0+BW.b,bx1-o,.005,1.3,bz0,bz1);C(wallM,X0+BW.b,bx1-o,1.3,H-.014,bz0,bz1);C(tileM,X0+BW.a,X0+BW.b,.005,BW.y0,bz0,bz1);C(wallM,X0+BW.a,X0+BW.b,BW.y1,H-.014,bz0,bz1);C(wallM,bx2+o,x1-o-th,.005,H-.014,bz0,bz1);
  // the bathroom walls: both faces of its front wall (round the doorway) and of its east wall
  for(const[z0,z1,mat]of[[zP0-o-th,zP0-o,wallM],[zP1+o,zP1+o+th,tileM]]){C(mat,x0+o+th,X0+BD.a,.005,mat===tileM?1.3:H-.014,z0,z1);C(mat,X0+BD.b,bx2,.005,mat===tileM?1.3:H-.014,z0,z1);if(mat===tileM){C(wallM,x0+o+th,X0+BD.a,1.3,H-.014,z0,z1);C(wallM,X0+BD.b,bx1-o,1.3,H-.014,z0,z1);}C(mat,X0+BD.a,X0+BD.b,BD.h,H-.014,z0,z1);}
  C(tileM,bx1-o-th,bx1-o,.005,1.3,zP1+o+th,zB-o-th);C(wallM,bx1-o-th,bx1-o,1.3,H-.014,zP1+o+th,zB-o-th);C(wallM,bx2+o,bx2+o+th,.005,H-.014,zP1,zB-o-th);
  // the furniture
  for(const it of MO.items(u).items){const x=it.x,z=it.z,w=it.w,d=it.d,h=it.h,y=it.y0||0,a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
   switch(it.k){
    case'bed':C(wood,a,b,.12,.3,c,e);C(mattress,a+.02,b-.02,.3,.46,c+.02,e-.02);C(beddingOf(v.bedding),a+.02,b-.4,.46,.52,c-.01,e+.01);C(pillow,b-.38,b-.08,.46,.58,c+.1,z-.04);C(pillow,b-.38,b-.08,.46,.58,z+.04,e-.1);for(const[px,pz]of[[a+.04,c+.04],[a+.04,e-.08],[b-.08,c+.04],[b-.08,e-.08]])C(wood,px,px+.04,0,.12,pz,pz+.04);break;
    case'headboard':C(laminateDark,a,b,.3,h,c,e);break;
    case'nightstand':C(lam,a,b,0,h,c,e);C(laminateDark,a-.004,a,.3,.32,c+.04,e-.04);break;
    case'lamp':C(laminateDark,x-.06,x+.06,y,y+.03,z-.06,z+.06);C(plastic,x-.015,x+.015,y+.03,y+.28,z-.015,z+.015);C(shade,x-.12,x+.12,y+.26,y+.44,z-.12,z+.12);lights.push({u,warm:true,x:wx(x),y:f+y+.35,z:wz(z),i:.6,d:4.5});break;
    case'remote':C(black,a,b,y,y+.02,c,e);break;
    case'art':C(laminateDark,a-.01,b,y-.03,y+h+.03,c-.03,e+.03);B.add(artOf(it.art),B.plane,wx(a-.012),f+y+h/2,wz(z),d,h,1,0,-Math.PI/2,0);break;
    case'dresser':C(lam,a,b,0,h,c,e);for(let i=0;i<3;i++){C(laminateDark,b,b+.004,.12+i*.22,.3+i*.22,c+.04,e-.04);C(chrome,b+.004,b+.02,.2+i*.22,.22+i*.22,z-.08,z+.08);}break;
    case'tv':C(black,a+.04,b,y,y+h,c,e);C(screen,b,b+.004,y+.06,y+h-.08,c+.06,e-.06);C(black,a,a+.06,y,y+.06,c+.1,e-.1);break;
    case'mirror':C(laminateDark,a,b+.005,y-.03,y+h+.03,c-.03,e+.03);C(mirrorM,b+.005,b+.01,y,y+h,c,e);break;
    case'card':C(cardM,a,b,y,y+.1,c,e);break;
    case'waste':C(plastic,a,b,0,h,c,e);break;
    case'table':C(lam,a,b,h-.03,h,c,e);for(const[px,pz]of[[a+.04,c+.04],[a+.04,e-.07],[b-.07,c+.04],[b-.07,e-.07]])C(chrome,px,px+.03,0,h-.03,pz,pz+.03);break;
    case'chair':C(laminateDark,a,b,.42,.47,c,e);C(laminateDark,a,b,.47,h,e-.05,e);for(const[px,pz]of[[a+.03,c+.03],[a+.03,e-.06],[b-.06,c+.03],[b-.06,e-.06]])C(chrome,px,px+.025,0,.42,pz,pz+.025);break;
    case'cups':C(cups,a,a+.06,y,y+.1,c,c+.06);C(cups,b-.06,b,y,y+.1,e-.06,e);break;
    case'rail':C(chrome,a,b,1.72,1.75,z-.015,z+.015);C(chrome,a,a+.03,0,1.75,z-.015,z+.015);C(chrome,b-.03,b,0,1.75,z-.015,z+.015);for(let i=0;i<4;i++){const hx=a+.2+i*.26;C(chrome,hx-.15,hx+.15,1.6,1.62,z-.01,z+.01);}C(beddingOf(BEDDING_ALT[v.art%BEDDING_ALT.length]),a+.15,a+.5,.95,1.58,z-.04,z+.04);break;
    case'fridge':C(fridgeM,a,b,0,h,c,e);C(plastic,a-.005,a,.35,.75,e-.06,e-.03);break;
    case'microwave':C(fridgeM,a,b,y,y+h,c,e);C(screen,a-.004,a,y+.04,y+h-.05,c+.04,z+.05);C(black,a-.004,a,y+.05,y+h-.06,z+.08,e-.03);break;
    case'towel':C(towelM,a,b,y,y+h,c,e);break;
    case'shower':{let cm=curtM.get(v.curtain);if(!cm){const t=curtainTex(T,v.curtain==='floral-brown'?'stripe-green':v.curtain);keep.push(t);cm=std({map:t,roughness:.9,side:T.DoubleSide,transparent:true,opacity:.92});curtM.set(v.curtain,cm);}
     C(chrome,a,b,1.98,2.0,c-.01,c+.01);B.add(cm,B.plane,wx(x),f+1.15,wz(c+.02),w,1.65,1,0,0,0);C(chrome,x-.03,x+.03,1.85,1.9,e-.06,e-.02);C(chrome,x-.015,x+.015,1.2,1.88,e-.03,e-.02);break;}
    case'showerTray':C(porcelain,a,b,0,h,c,e);break;
    case'toilet':C(porcelain,a+.04,b-.04,0,.4,c,e-.18);C(porcelain,a,b,.4,.44,c,e-.16);C(porcelain,a-.02,b+.02,.4,.78,e-.18,e);break;
    case'paper':C(chrome,a,b,y+.05,y+.07,c,e);C(paper,a+.02,b-.02,y-.02,y+.08,c+.01,e-.01);break;
    case'sink':C(porcelain,a+.08,b-.08,0,.7,c+.1,e-.1);C(porcelain,a,b,.7,.86,c,e);C(chrome,b-.08,b-.04,.86,.98,z-.02,z+.02);break;
    case'bathMirror':C(mirrorM,a-.006,b-.006,y,y+h,c,e);break;
    case'towelRail':C(chrome,a,b,y,y+.025,c,e);C(towelM,a+.08,b-.08,y-.42,y,e,e+.02);break;
    case'bathLight':C(bulbC,a,b,y,y+.04,c,e);lights.push({u,warm:false,x:wx(x),y:f+H-.2,z:wz(z),i:.85,d:4.6});break;
    case'ceilLight':C(bulbW,a,b,y,y+.06,c,e);lights.push({u,warm:true,x:wx(x),y:f+H-.25,z:wz(z),i:1.0,d:7.5});break;
    case'switch':case'socket':C(white,a,b,y,y+h,c,e);break;
    case'bag':C(std({color:'#3a4a5a',roughness:.9}),a,b,0,h,c,e);break;
    case'shoes':C(black,a,a+.11,0,h,c,e);C(black,b-.11,b,0,h,c,e);break;
    case'boxes':C(std({color:'#b98d5c',roughness:.9}),a,b,0,h,c,e);break;}}}
 return{batch:B,lights};}
const BEDDING_ALT=['#5a6a7a','#7a5a4a','#6a7a5a','#8a7a5a','#5a5a6a','#7a6a8a'];
// ---- build, draw, dispose ----
function build(scene){dispose(scene);const MO=M(),T=scene.T||root.THREE;if(!MO||!T||!scene.world?.motel)return;const keep=[],keepGeo=[],m=materials(T,keep);m._keep=keep;m._keepGeo=keepGeo;
 const group=new T.Group();group.name='motel-look';const B=new Batch(T);const out=outside(T,B,m,MO,group);B.build(group,true);const ds=doors(T,MO,m,group);
 (scene.environment||scene.scene).add(group);built={scene,group,m,keep,keepGeo,doors:ds,lamps:out.lamps,curtains:out.curtains||[],inner:null,innerLights:[],x:MO.wx(10),z:MO.wz(0)};}
function furnish(scene){const MO=M(),T=scene.T||root.THREE;const res=insides(T,MO,built.m);const g=new T.Group();g.name='motel-insides';res.batch.build(g,false);
 for(const l of res.lights){const p=new T.PointLight(l.warm?'#ffd9a0':'#e8f2ff',0,l.d,2);p.position.set(l.x,l.y,l.z);p.userData.motel={i:l.i,unit:l.u.id};g.add(p);built.innerLights.push(p);}
 built.group.add(g);built.inner=g;}
function unfurnish(){if(!built?.inner)return;built.group.remove(built.inner);built.inner.traverse(o=>{if(o.isMesh)o.geometry.dispose();});built.inner=null;built.innerLights=[];}
function draw(scene,sim){if(!built)return;const MO=M(),cam=scene.camera?.position,p=sim?.player||root.PlatdoCity?.sim?.player,d=Math.min(cam?Math.hypot(cam.x-built.x,cam.z-built.z):1e9,p?Math.hypot(p.x-built.x,p.z-built.z):1e9);
 built.group.visible=d<1100;if(!built.group.visible)return;
 if(!built.inner&&d<40){try{furnish(scene);}catch(e){scene.motelLookError=String(e&&e.stack||e);}}else if(built.inner&&d>60)unfurnish();
 const hour=((((sim?.dayTime??sim?.profile?.world?.time??.34)%1)+1)%1)*24,dark=hour<6.4||hour>=19.2,m=built.m;
 m.porch.emissiveIntensity=dark?1.4:.05;m.lampHead.emissiveIntensity=dark?1.6:.05;m.sign.emissiveIntensity=dark?.75:.12;m.vacancy.emissiveIntensity=dark?1.8:.25;m.vend.emissiveIntensity=dark?.35:.04;
 /* in a room: its own lights are the ones the lamp pool picks (the lot lamps and the sign step back) */const inRoom=p?MO.unitAt(p.x,p.y+.5,p.z)?.id||null:null;for(const c of built.curtains)c.emissiveIntensity=dark?.38:0;
 for(const l of built.lamps)l.intensity=dark&&d<200&&!inRoom?(l.distance>15?2.2:1.2):0;
 for(const l of built.innerLights)l.intensity=d<40&&(!inRoom||l.userData.motel.unit===inRoom)?(dark?l.userData.motel.i:l.userData.motel.i*.45):0;
 // the doors: a door whose box is off (open for someone) swings in; it closes again when the box is back
 const boxes=(sim?.world||scene.world)?.motel?.doorBoxes,L=root.CityMotelLife;for(const dr of built.doors){const b=boxes?.get?.(dr.unit);const want=L?.wantOpen?.(sim,dr.unit)?1:0;dr.open+=(want-dr.open)*.18;if(Math.abs(want-dr.open)<.004)dr.open=want;/* solid until it has swung half open; shut again as it starts to close */if(b)b.enabled=!(want&&dr.open>.45);dr.pivot.rotation.y=-dr.open*1.45;}}
function dispose(scene){if(!built)return;try{built.group.removeFromParent();built.group.traverse(o=>{if(o.isMesh)o.geometry.dispose();});for(const x of built.keep)x.dispose?.();for(const g of built.keepGeo)g.dispose();}catch(_){}built=null;}
root.CityMotelLook={build,draw,dispose,ownsParts:true,get built(){return built;}};
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLATDO City: the look of the four clothing stores' insides (V16.1). Game only; where things stand is in
 * city-shops-interior.js (shared with the host, which makes the solid ones solid).
 * Each store is built the first time you come within 45 m and taken down past 70 m:
 *  - its own floor (pale oak, polished concrete, white marble, a purple and white check), walls (white with a navy band,
 *    charcoal with neon strips, wood panelling under warm plaster, pink and white stripes) and a ceiling with its lights
 *    (long light bars, neon tubes, a coffered edge and chandeliers, round coloured pendants);
 *  - the fixtures with real goods on them: shelving with folded clothes in colour runs, a shoe wall (lit cubbies in
 *    Drip District), a cap wall, round and straight racks of hanging clothes, display tables, glass cases with sneakers,
 *    jewellery or bags, gold rails and lit niches, a costume chest, a hat tree, crates, a vintage wardrobe;
 *  - the checkout with its screen, card reader and shopping bags, the display behind it, the fitting rooms with
 *    curtains, the round fitting platform with a lit edge in front of a tall three-panel mirror (where you try clothes
 *    on), ottomans, plants, rugs, and mannequins in the front windows dressed in the store's own clothes.
 * Faces never share a plane: finishes stand 2 cm in front of the old walls and above the old floor, trims stand proud. */
(function(root){'use strict';
const SI=()=>root.CityShopsInterior,LK=()=>root.CityApartmentsLook,AR=()=>root.CityApartmentsRooms,PI=Math.PI,TAU=PI*2;
const RANGE=45,KEEP=70,CEIL=4.35;
// ---- materials -------------------------------------------------------------------------------------------------------------------
const mats=new Map();let paintMat=null;
function canvasTex(T,key,draw,n=256){const c=document.createElement('canvas');c.width=c.height=n;draw(c.getContext('2d'),n);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;return t;}
function matOf(T,key){
 if(key==='paint')return paintMat||(paintMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.7}));
 let m=mats.get(key);if(m)return m;const[base,tint]=key.split('|');
 if(base.startsWith('room:')){m=new T.MeshStandardMaterial({map:AR().tex(T,base.slice(5)),color:tint||'#ffffff',roughness:/marble|terrazzo|subway/.test(base)?.18:/concrete/.test(base)?.42:.5});}
 else if(base==='glass')m=new T.MeshPhysicalMaterial({color:tint||'#cfe3e8',roughness:.04,metalness:.05,transparent:true,opacity:.2,depthWrite:false,side:T.DoubleSide});
 else if(base==='mirror')m=new T.MeshStandardMaterial({color:'#e9f1f4',metalness:.95,roughness:.06,emissive:'#5a6a70',emissiveIntensity:.35});
 else if(base==='emit')m=new T.MeshStandardMaterial({color:tint||'#ffffff',emissive:tint||'#ffffff',emissiveIntensity:1.5,roughness:.4});
 else if(base==='checker')m=new T.MeshStandardMaterial({roughness:.25,map:(()=>{const t=canvasTex(T,key,(g,n)=>{const[a,b]=(tint||'#7a4b8a,#f6eef6').split(',');for(let y=0;y<2;y++)for(let x=0;x<2;x++){g.fillStyle=(x+y)%2?a:b;g.fillRect(x*n/2,y*n/2,n/2,n/2);}g.fillStyle='rgba(0,0,0,.06)';g.fillRect(0,0,n,2);g.fillRect(0,0,2,n);});t.repeat.set(1/1.2,1/1.2);return t;})()});
 else if(base==='stripes')m=new T.MeshStandardMaterial({roughness:.8,map:(()=>{const t=canvasTex(T,key,(g,n)=>{const[a,b]=(tint||'#f3c6e3,#fff7fb').split(',');for(let i=0;i<4;i++){g.fillStyle=i%2?a:b;g.fillRect(i*n/4,0,n/4,n);}});t.repeat.set(1/1.0,1/1.0);return t;})()});
 else if(base==='mural')m=new T.MeshStandardMaterial({roughness:.9,map:(()=>{const c=document.createElement('canvas');c.width=1024;c.height=128;const g=c.getContext('2d');g.fillStyle='#24262a';g.fillRect(0,0,1024,128);const cols=['#2fd3d0','#ff3fa4','#f5d142','#7cff6b'];for(let i=0;i<26;i++){g.globalAlpha=.25+((i*37)%50)/100;g.fillStyle=cols[i%4];g.beginPath();g.ellipse((i*97)%1024,(i*53)%128,30+(i*13)%40,10+(i*7)%22,(i%5)*.6,0,TAU);g.fill();}g.globalAlpha=1;g.font='italic 900 92px Impact,"Arial Black",sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=10;g.strokeStyle='#101114';g.strokeText('DRIP DISTRICT',512,66);const gr=g.createLinearGradient(0,20,0,110);gr.addColorStop(0,'#2fd3d0');gr.addColorStop(1,'#ff3fa4');g.fillStyle=gr;g.fillText('DRIP DISTRICT',512,66);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;/* the face is laid in metres from z -7 to 9 and y 2.62 to 4.1 */t.repeat.set(1/16,1/1.48);t.offset.set(7/16,-2.62/1.48);return t;})()});
 else if(base==='label'){const[text,bg,fg]=(tint||'SHOP,#1f3a68,#ffffff').split(',');m=new T.MeshBasicMaterial({map:(()=>{const c=document.createElement('canvas');c.width=512;c.height=96;const g=c.getContext('2d');g.fillStyle=bg;g.fillRect(0,0,512,96);g.fillStyle=fg;g.font='700 46px "Segoe UI",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,256,50,480);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;})()});}
 else{const L=LK(),M=L.materials(T);m=tint?L.tinted(T,M,base,tint):M[base]||M.white;}
 mats.set(key,m);return m;}
// ---- small helpers ------------------------------------------------------------------------------------------------------------------
function face(acc,key,axis,at,a,b,y0,y1,dir){if(b-a<.003||y1-y0<.003)return;
 if(axis==='z'){if(dir>0)acc.quad(key,[a,y0,at],[b,y0,at],[b,y1,at],[a,y1,at],0,0,1,a,y0,b,y1);else acc.quad(key,[b,y0,at],[a,y0,at],[a,y1,at],[b,y1,at],0,0,-1,-b,y0,-a,y1);}
 else{if(dir>0)acc.quad(key,[at,y0,b],[at,y0,a],[at,y1,a],[at,y1,b],1,0,0,-b,y0,-a,y1);else acc.quad(key,[at,y0,a],[at,y0,b],[at,y1,b],[at,y1,a],-1,0,0,a,y0,b,y1);}}
const up=(acc,key,x0,x1,z0,z1,y)=>{if(x1-x0>.003&&z1-z0>.003)acc.quad(key,[x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],0,1,0,x0,-z1,x1,-z0);};
const down=(acc,key,x0,x1,z0,z1,y)=>{if(x1-x0>.003&&z1-z0>.003)acc.quad(key,[x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],0,-1,0,x0,z0,x1,z1);};
// a fixture's own frame: u across its front, v toward its front, y up; at(u,v) gives store coordinates
function frame(f){const a=[0,PI/2,PI,-PI/2][f.r||0],c=Math.cos(a),s=Math.sin(a);return{a,at:(u,v)=>[f.x+u*c+v*s,f.z-u*s+v*c],
 box:(acc,key,u0,u1,y0,y1,v0,v1,skip)=>{const p=[[u0,v0],[u1,v1]].map(([u,v])=>[f.x+u*c+v*s,f.z-u*s+v*c]);acc.box(key,Math.min(p[0][0],p[1][0]),Math.max(p[0][0],p[1][0]),y0,y1,Math.min(p[0][1],p[1][1]),Math.max(p[0][1],p[1][1]),skip||'');}};}
let rnd=1;const rand=()=>{rnd=(rnd*16807)%2147483647;return(rnd-1)/2147483646;};
const PAL={tees:['#e94b3c','#f39c34','#f6d046','#5bbf6a','#2f9fd8','#3b5bdb','#8e5ad6','#f4f1ea','#222326'],denim:['#1f3a68','#2c4f86','#3d6aa8','#6489c2','#9db7d9','#20242c'],
 hoodies:['#2b2d30','#5a5f66','#8b9097','#c7c9cc','#4a5d4a','#6b4b3a','#1f3a68'],jackets:['#3c4a3a','#5e4630','#22252a','#6a6e72','#8a2e2e'],shirts:['#f4f1ea','#cfe0f0','#e9d9c2','#bcd5c4','#f2c6c6'],
 street:['#111214','#2fd3d0','#ff3fa4','#f5d142','#e6e6e6','#7cff6b','#3b3d42'],folded:['#e94b3c','#f6d046','#2f9fd8','#f4f1ea','#5bbf6a','#222326','#f39c34'],
 luxe:['#1c1c1e','#e9e2d4','#5a2a32','#2f3e55','#c9a25e','#8a8478'],coats:['#4a3a2c','#2a2b2f','#8c7a63','#5a2a32','#d9d2c4'],costume:['#e94b3c','#f6d046','#7a4b8a','#2f9fd8','#5bbf6a','#f39c34','#ff7bb7','#ffffff'],
 props:['#a0663c','#f5c542','#7a4b8a','#2f9fd8','#e94b3c'],sneakers:['#f4f4f4','#e94b3c','#111214','#2fd3d0','#f5d142','#ff3fa4']};
const pick=list=>list[Math.floor(rand()*list.length)%list.length];
// a garment cut out of a flat shape: t-shirt, long-sleeved top, coat, dress
function garmentShape(T,kind){const s=new T.Shape(),w=.24,sh=.29;
 if(kind==='coat'){s.moveTo(-.06,0);s.lineTo(-sh,-.06);s.lineTo(-.34,-.62);s.lineTo(-.25,-.64);s.lineTo(-.22,-.2);s.lineTo(-w,-.98);s.lineTo(w,-.98);s.lineTo(.22,-.2);s.lineTo(.25,-.64);s.lineTo(.34,-.62);s.lineTo(sh,-.06);s.lineTo(.06,0);s.lineTo(0,-.08);s.lineTo(-.06,0);}
 else if(kind==='dress'){s.moveTo(-.06,0);s.lineTo(-.16,-.03);s.lineTo(-.15,-.3);s.lineTo(-.3,-1.0);s.lineTo(.3,-1.0);s.lineTo(.15,-.3);s.lineTo(.16,-.03);s.lineTo(.06,0);s.lineTo(0,-.07);s.lineTo(-.06,0);}
 else if(kind==='long'){s.moveTo(-.06,0);s.lineTo(-sh,-.06);s.lineTo(-.36,-.6);s.lineTo(-.29,-.62);s.lineTo(-.22,-.24);s.lineTo(-w,-.7);s.lineTo(w,-.7);s.lineTo(.22,-.24);s.lineTo(.29,-.62);s.lineTo(.36,-.6);s.lineTo(sh,-.06);s.lineTo(.06,0);s.lineTo(0,-.07);s.lineTo(-.06,0);}
 else{s.moveTo(-.06,0);s.lineTo(-sh,-.06);s.lineTo(-.34,-.24);s.lineTo(-.25,-.29);s.lineTo(-.22,-.2);s.lineTo(-w,-.66);s.lineTo(w,-.66);s.lineTo(.22,-.2);s.lineTo(.25,-.29);s.lineTo(.34,-.24);s.lineTo(sh,-.06);s.lineTo(.06,0);s.lineTo(0,-.07);s.lineTo(-.06,0);}
 return new T.ExtrudeGeometry(s,{depth:.025,bevelEnabled:false});}
const KIND={tees:'tee',shirts:'tee',street:'tee',hoodies:'long',jackets:'coat',coats:'coat',luxe:'dress',costume:'long'};
function hang(T,acc,goods,x,y,z,ry,k){const kind=goods==='luxe'?(k%3===0?'coat':k%3===1?'dress':'long'):KIND[goods]||'tee';const g=garmentShape(T,kind),col=pick(PAL[goods]||PAL.tees);
 acc.geo(col,g,acc.at(x,y,z,0,ry,0));acc.cyl('chrome',x,y,y+.06,z,.006,5);}
function folded(acc,x,y,z,w,d,col,n){for(let i=0;i<n;i++){const ww=w*(.94+((i*7)%5)*.012);acc.box(col,x-ww/2,x+ww/2,y+i*.055,y+i*.055+.05,z-d/2,z+d/2);}}
function shoe(T,acc,x,y,z,ry,col){for(const s of[-1,1]){const ox=Math.cos(ry)*s*.065,oz=-Math.sin(ry)*s*.065;acc.geo(col,new T.BoxGeometry(.1,.07,.27),acc.at(x+ox,y+.055,z+oz,0,ry,0));acc.geo('#f4f2ec',new T.BoxGeometry(.11,.025,.285),acc.at(x+ox,y+.012,z+oz,0,ry,0));}}
function cap(T,acc,x,y,z,ry,col){acc.geo(col,new T.SphereGeometry(.1,12,6,0,TAU,0,PI/2),acc.at(x,y,z,0,ry,0,1,.8,1));acc.geo(col,new T.CylinderGeometry(.09,.09,.012,12,1,false,-PI/2,PI),acc.at(x+Math.sin(ry)*.08,y+.005,z+Math.cos(ry)*.08,0,ry,0,1,1,1.2));}
// ---- the shell: floor, walls and ceiling ----------------------------------------------------------------------------------------
function shell(T,id,th,acc,glow){const{IX,IZ}=SI(),X=IX-.02,Z=IZ-.02,wall=id==='clothing-oddball'?'stripes|'+'#f3c6e3,#fff7fb':id==='clothing-luxury'?th.wall/* V16.1: clean warm paint (the plaster looked smudgy) */:'room:plaster|'+th.wall;
 const floor=th.floor==='checker'?'checker|#7a4b8a,#f6eef6':'room:'+th.floor+(th.floor==='concrete'?'|#8f9399':'');up(acc,floor,-X,X,-Z,Z,.03);
 face(acc,wall,'x',-X,-Z,Z,.03,CEIL,1);face(acc,wall,'x',X,-Z,Z,.03,CEIL,-1);face(acc,wall,'z',-Z,-X,X,.03,CEIL,1);
 down(acc,th.ceiling,-X,X,-Z,Z,CEIL);frontWall(acc,id,th,wall,X,Z);
 // skirting all round (the side runs stop at the back run's face)
 acc.box(th.metal,-X,X,.03,.15,-Z,-Z+.02,'nz ny');for(const s of[-1,1])acc.box(th.metal,s<0?-X:X-.02,s<0?-X+.02:X,.03,.15,-Z+.02,Z-.02,s<0?'nx ny':'px ny');
 if(id==='equipment'){/* V17.3: a safety-orange band round the walls, and light bars across the ceiling */acc.box(th.accent,-X,X,2.5,2.62,-Z,-Z+.025,'nz');for(const s of[-1,1])acc.box(th.accent,s<0?-X:X-.025,s<0?-X+.025:X,2.5,2.62,-Z+.025,IZ-.3,s<0?'nx':'px');for(let z=-9;z<11;z+=3.6)for(const x of[-6,0,6]){acc.box('#9aa0a6',x-1.6,x+1.6,CEIL-.08,CEIL,z-.11,z+.11,'py');glow.push([x,CEIL-.082,z,3.0,.01,.14,th.light]);}}
 if(id==='clothing'){/* a navy band with an orange line round the walls */acc.box(th.accent,-X,X,2.62,2.86,-Z,-Z+.025,'nz');for(const s of[-1,1])acc.box(th.accent,s<0?-X:X-.025,s<0?-X+.025:X,2.62,2.86,-Z+.025,IZ-.3,s<0?'nx':'px');acc.box(th.accent2,-X,X,2.86,2.9,-Z,-Z+.018,'nz');for(const s of[-1,1])acc.box(th.accent2,s<0?-X:X-.018,s<0?-X+.018:X,2.86,2.9,-Z+.018,IZ-.3,s<0?'nx':'px');
  for(let z=-9;z<11;z+=3.4)for(const x of[-6.5,0,6.5]){acc.box('#c8ccd2',x-1.4,x+1.4,CEIL-.06,CEIL,z-.09,z+.09,'py');glow.push([x,CEIL-.07,z,2.6,.02,.12,th.light]);}}
 else if(id==='clothing-drip'){/* neon strips along the walls and a painted wall over the sneakers */for(const s of[-1,1])glow.push([s*(X-.04),3.25,0,.04,.05,2*Z-1,s<0?th.accent:th.accent2]);glow.push([0,3.25,-Z+.04,2*X-1,.05,.04,th.accent]);
  face(acc,'mural','x',X-.01,-7,9,2.62,4.1,-1);for(let z=-10;z<11;z+=2.6)glow.push([((z*7)%5)-2,CEIL-.05,z,3.4,.03,.05,z%5.2?th.accent:th.accent2]);for(let x=-11;x<12;x+=5.5)acc.box('#2b2d31',x-.06,x+.06,CEIL-.5,CEIL,-Z,IZ-.3,'py');}
 else if(id==='clothing-luxury'){/* wood panelling below warm plaster, a gold line, a coffered edge */const wd='room:walnut|#b98a5e';for(const s of[-1,1])acc.box(wd,s<0?-X:X-.03,s<0?-X+.03:X,.15,1.15,-Z+.03,IZ-.3,s<0?'nx':'px');acc.box(wd,-X,X,.15,1.15,-Z,-Z+.03,'nz');
  for(const s of[-1,1])acc.box(th.metal,s<0?-X:X-.045,s<0?-X+.045:X,1.15,1.19,-Z+.045,IZ-.3,s<0?'nx':'px');acc.box(th.metal,-X,X,1.15,1.19,-Z,-Z+.045,'nz');
  acc.box('#efe4d0',-X,X,CEIL-.35,CEIL,-Z,-Z+.6,'py');acc.box('#efe4d0',-X,X,CEIL-.35,CEIL,IZ-.9,IZ-.3,'py');for(const s of[-1,1])acc.box('#efe4d0',s<0?-X:X-.6,s<0?-X+.6:X,CEIL-.35,CEIL,-Z+.6,IZ-.9,'py');
  for(const s of[-1,1])glow.push([s*(X-.62),CEIL-.36,0,.03,.03,2*Z-1.6,th.light]);glow.push([0,CEIL-.36,-Z+.62,2*X-1.3,.03,.03,th.light]);}
 else if(id!=='equipment'){/* round coloured pendants (Oddball Outfitters) */const cols=['#f5c542','#ff7bb7','#2f9fd8','#5bbf6a','#e94b3c'];let i=0;for(let z=-9;z<11;z+=3.6)for(let x=-9;x<10;x+=4.5){acc.cyl('#3c2d48',x,CEIL-.9,CEIL,z,.008,4);acc.geo(cols[i++%5],new T.SphereGeometry(.22,14,10,0,TAU,0,PI*.55),acc.at(x,CEIL-.9,z,PI,0,0));glow.push([x,CEIL-.97,z,.16,.05,.16,'#fff2d6']);}}
}
// V16.1: the inside of the front wall, with the doorway and the windows left open and framed. The openings match the
// building's own front (serviceWall): a 3.2 m door 2.8 m high in the middle, and on each side 2 windows (Drip District 1,
// Oddball Outfitters 3) 2.15 m tall centred 1.82 m up, 84 % of their bay wide (Platdo Luxury 72 %).
function frontWall(acc,id,th,wall,X,Z){const half=13.5,dw=3.2,dh=2.8,cols=id==='clothing-drip'?1:id==='clothing-oddball'?3:2,share=id==='clothing-luxury'?.72:.84,holes=[[-dw/2,dw/2,0,dh]];
 for(const[from,to]of[[-half,-dw/2],[dw/2,half]]){const bay=(to-from)/cols;for(let c=0;c<cols;c++){const u=from+(c+.5)*bay,ww=bay*share;holes.push([u-ww/2,u+ww/2,1.82-1.075,1.82+1.075]);}}
 const xs=[...new Set([-X,X,...holes.flatMap(h=>[Math.max(-X,Math.min(X,h[0])),Math.max(-X,Math.min(X,h[1]))])])].sort((a,b)=>a-b),zf=Z;
 for(let i=0;i+1<xs.length;i++){const a=xs[i],b=xs[i+1],mid=(a+b)/2,over=holes.filter(h=>h[0]<mid&&h[1]>mid).sort((p,q)=>p[2]-q[2]);let y=.03;for(const h of over){if(h[2]>y+.003)face(acc,wall,'z',zf,a,b,y,h[2],-1);y=Math.max(y,h[3]);}if(CEIL>y+.003)face(acc,wall,'z',zf,a,b,y,CEIL,-1);}
 // frames round the openings stand 2 cm proud of the finish; skirting either side of the door
 for(const h of holes){const[x0,x1,y0,y1]=h,door=y0===0,t=.06;acc.box(th.metal,x0-t,x0,door?.03:y0-t,y1+t,zf-.02,zf,'pz');acc.box(th.metal,x1,x1+t,door?.03:y0-t,y1+t,zf-.02,zf,'pz');acc.box(th.metal,x0,x1,y1,y1+t,zf-.02,zf,'pz');if(!door)acc.box(th.metal,x0,x1,y0-t,y0,zf-.05,zf,'pz');}
 for(const s of[-1,1])acc.box(th.metal,s<0?-X+.02:dw/2+.06,s<0?-dw/2-.06:X-.02,.03,.15,zf-.02,zf,'pz');}
// ---- the fixtures -------------------------------------------------------------------------------------------------------------------
function fixture(T,id,th,f,acc,glow,panes,people){const F=frame(f),w=f.w,d=f.d,h=f.h,hw=w/2;
 switch(f.t){
 case'counter':{F.box(acc,th.id==='clothing-luxury'?'room:walnut|#a6784e':th.fixture,-hw,hw,0,h-.05,-d/2,d/2-.04,'ny');F.box(acc,th.accent,-hw,hw,.12,.2,d/2-.04,d/2-.01);F.box(acc,th.id==='clothing-drip'?'#0e0f11':'room:marbleW',-hw-.04,hw+.04,h-.05,h,-d/2-.04,d/2+.04);
  const[sx,sz]=F.at(-1.4,-.25);acc.box('#18191b',sx-.2,sx+.2,h,h+.02,sz-.13,sz+.13,'ny');acc.geo('#18191b',new T.BoxGeometry(.42,.3,.03),acc.at(sx,h+.22,sz,0,F.a,0));const[ex,ez]=F.at(-1.4,-.272);glow.push([ex,h+.22,ez,.36,.24,.006,'#bde3ff',F.a]);
  const[cx,cz]=F.at(.2,0);acc.box('#2a2c2f',cx-.05,cx+.05,h,h+.14,cz-.07,cz+.07,'ny');for(let i=0;i<3;i++){const[bx,bz]=F.at(1.6+i*.34,-.3);acc.box(i%2?th.accent2:th.accent,bx-.13,bx+.13,h,h+.32-i*.04,bz-.06,bz+.06,'ny');acc.box('#f4f2ec',bx-.13,bx+.13,h+.32-i*.04,h+.33-i*.04,bz-.06,bz+.06,'ny');}
  const[px,pz]=F.at(hw-.3,0);acc.cyl('#f4f2ec',px,h,h+.16,pz,.07,12);for(let i=0;i<5;i++)acc.ball(i%2?'leaf':'leafDark',px+(i-2)*.03,h+.24+(i%2)*.04,pz+((i*3)%3-1)*.03,.06,1,6);break;}
 case'backdisplay':{F.box(acc,th.fixture,-hw,hw,0,h,-d/2,d/2,'ny');for(let k=1;k<3;k++)F.box(acc,th.wood,-hw+.05,hw-.05,k*.52,k*.52+.03,-d/2,d/2+.02);for(let k=0;k<3;k++)for(let i=0;i<7;i++){const[x,z]=F.at(-hw+.45+i*(w-.9)/6,.03);folded(acc,x,k*.52+.03+(k?0:.04),z,.3,.26,pick(PAL[id==='clothing-luxury'?'luxe':id==='clothing-oddball'?'costume':'folded']),4);}
  const[lx,lz]=F.at(0,-d/2-.02);acc.box(th.accent,lx-1.6,lx+1.6,h+.4,h+1.05,lz-.04,lz+.0,'');break;}
 case'shelfwall':case'railwall':case'shoewall':case'capwall':case'nichewall':case'hatwall':{wallUnit(T,id,th,f,F,acc,glow);break;}
 case'rackround':{acc.cyl(th.metal,f.x,0,.06,f.z,.42,20);acc.cyl(th.metal,f.x,.06,h,f.z,.03,8);acc.geo(th.metal,new T.TorusGeometry(hw-.1,.018,6,40),acc.at(f.x,h-.02,f.z,PI/2,0,0));const n=16;for(let i=0;i<n;i++){const a=i/n*TAU,r=hw-.1,yy=f.spiral?h-.04-(i%4)*.06:h-.04;hang(T,acc,f.goods,f.x+Math.cos(a)*r,yy,f.z+Math.sin(a)*r,-a,i);}break;}
 case'rackline':{const col=f.gold?th.metal:f.pipe?'#151618':th.metal;for(const s of[-1,1]){const[x,z]=F.at(s*(hw-.04),0);acc.cyl(col,x,0,h,z,f.pipe?.03:.02,8);const[x0,z0]=F.at(s*(hw-.04),-d/2+.05),[x1,z1]=F.at(s*(hw-.04),d/2-.05);acc.box(col,Math.min(x0,x1)-.025,Math.max(x0,x1)+.025,0,.05,Math.min(z0,z1)-.025,Math.max(z0,z1)+.025,'ny');}
  F.box(acc,col,-hw,hw,h-.035,h,-.018,.018);const n=Math.round((w-.3)/(f.gold?.22:.075));for(let i=0;i<n;i++){const[x,z]=F.at(-hw+.15+i*(w-.3)/Math.max(1,n-1),0);hang(T,acc,f.goods,x,h-.04,z,F.a+PI/2,i);}break;}
 case'table':{const top=th.id==='clothing-drip'?'#2b2d31':th.wood;F.box(acc,top,-hw,hw,h-.05,h,-d/2,d/2);for(const[u,v]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const[x,z]=F.at(u*(hw-.08),v*(d/2-.08));acc.box(th.metal,x-.025,x+.025,0,h-.05,z-.025,z+.025,'ny');}
  if(f.goods==='shoes'){for(let i=0;i<5;i++){const[x,z]=F.at(-hw+.3+i*(w-.6)/4,(i%2?.15:-.15));shoe(T,acc,x,h,z,F.a+(i%2?.3:-.3),pick(PAL.sneakers));}}
  else{const cols=Math.max(2,Math.floor(w/.42)),rows=Math.max(1,Math.floor(d/.42));for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const[x,z]=F.at(-hw+.25+i*(w-.5)/Math.max(1,cols-1),-d/2+.22+j*(d-.44)/Math.max(1,rows-1));folded(acc,x,h,z,.32,.26,pick(PAL.folded),3+((i+j)%3));}}break;}
 case'case':{const base=th.id==='clothing-drip'?'#121315':th.id==='clothing-luxury'?'room:walnut|#a6784e':th.fixture;F.box(acc,base,-hw,hw,0,h-.42,-d/2,d/2,'ny');F.box(acc,'#f4f2ec',-hw+.04,hw-.04,h-.42,h-.4,-d/2+.04,d/2-.04,'ny');
  const[cx,cz]=F.at(0,0);panes.push({box:[cx,h-.2,cz],w:F.a%PI?d-.04:w-.04,d:F.a%PI?w-.04:d-.04,h:.4});glow.push([cx,h-.005,cz,(F.a%PI?d:w)-.12,.01,(F.a%PI?w:d)-.12,'#fff8ec']);
  for(let i=0;i<4;i++){const[x,z]=F.at(-hw+.35+i*(w-.7)/3,0),y=h-.4;if(f.goods==='sneakers')shoe(T,acc,x,y,z,F.a+.4,pick(PAL.sneakers));else if(f.goods==='bags'){acc.geo(pick(PAL.luxe),new T.BoxGeometry(.26,.18,.12),acc.at(x,y+.09,z,0,F.a,0));acc.geo(th.metal,new T.TorusGeometry(.07,.008,6,16,PI),acc.at(x,y+.18,z,0,F.a,0));}else{acc.cyl('#2a2b2f',x,y,y+.08,z,.07,14);acc.geo('gold',new T.TorusGeometry(.05,.01,8,20),acc.at(x,y+.1,z,PI/2,0,0));}}break;}
 case'mannequin':{acc.cyl(th.id==='clothing-luxury'?'room:marbleW':th.accent,f.x,0,h,f.z,.34,24);acc.geo(th.metal,new T.TorusGeometry(.34,.012,6,30),acc.at(f.x,h,f.z,PI/2,0,0));people.push(f);break;}
 case'cubicles':{const x0=f.x-hw,z0=f.z-d/2,z1=f.z+d/2,wall=th.id==='clothing-drip'?'#1b1d20':th.id==='clothing-luxury'?'room:walnut|#a6784e':'#f1eee8';for(let k=0;k<3;k++){const x=x0+w*k/2;acc.box(wall,x-.05,x+.05,.03,h,z0,z1,'ny');}
  for(let k=0;k<2;k++){const a=x0+w*k/2+.05,b=x0+w*(k+1)/2-.05,mid=(a+b)/2;acc.box(th.metal,a,b,h-.06,h-.03,z1-.06,z1-.03);/* the curtain drawn mostly across, in folds */const open=(b-a)*.62;for(let i=0;i<9;i++){const x=a+.02+i*(open/9);acc.geo(th.curtain,new T.CylinderGeometry(.045,.045,h-.14,8,1,true),acc.at(x+.04,(h-.14)/2+.07,z1-.06,0,0,0));}
   acc.box('#d8d2c6',a+.12,b-.12,.03,.45,z0+.05,z0+.42);glow.push([mid,h+.01,(z0+z1)/2,.6,.01,.6,th.light]);const[nx,nz]=[mid,z1+.0];acc.box(th.accent,nx-.12,nx+.12,h+.1,h+.32,nz-.02,nz,'');}break;}
 case'mirror':{const y0=.15,y1=h;for(const[i,a,b]of[[0,-hw,-hw*.36],[1,-hw*.34,hw*.34],[2,hw*.36,hw]]){acc.box(th.id==='clothing-drip'?'#111214':th.metal,a-.04,b+.04,y0-.04,y1+.04,f.z,f.z+.05,'nz');acc.box('mirror',a,b,y0,y1,f.z+.05,f.z+.065,'nz');}glow.push([0,y1+.12,f.z+.08,w-.2,.03,.04,th.light]);break;}
 case'platform':{acc.cyl(th.id==='clothing-luxury'?'room:walnut|#7a5236'/* V16.1: wood, so it stands out from the marble floor */:th.id==='clothing-drip'?'#1b1d20':'#f4f2ee',f.x,.03,h+.03,f.z,hw,40);acc.geo('emit|'+th.accent,new T.TorusGeometry(hw-.02,.012,6,48),acc.at(f.x,h+.035,f.z,PI/2,0,0));break;}
 case'ottoman':{if(f.round)acc.cyl(th.accent2,f.x,.03,h,f.z,hw,24);else{acc.box(th.accent2,f.x-hw,f.x+hw,.08,h,f.z-d/2,f.z+d/2,'ny');acc.box(th.metal,f.x-hw+.04,f.x+hw-.04,.03,.08,f.z-d/2+.04,f.z+d/2-.04,'ny');}break;}
 case'bench':{F.box(acc,th.wood,-hw,hw,h-.06,h,-d/2,d/2);for(const s of[-1,1]){const[x,z]=F.at(s*(hw-.1),0);acc.box(th.metal,x-.03,x+.03,0,h-.06,z-d/2+.04,z+d/2-.04,'ny');}break;}
 case'sofa':{F.box(acc,th.accent2,-hw,hw,.1,.45,-d/2,d/2-.02,'');F.box(acc,th.accent2,-hw,hw,.45,h,-d/2,-d/2+.22,'');for(const s of[-1,1])F.box(acc,th.accent2,s<0?-hw:hw-.18,s<0?-hw+.18:hw,.45,.62,-d/2+.22,d/2-.02,'');for(const[u,v]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const[x,z]=F.at(u*(hw-.1),v*(d/2-.12));acc.cyl('gold',x,0,.1,z,.025,8);}break;}
 case'rug':case'runner':{acc.box(f.t==='runner'?th.accent2:th.accent,f.x-hw,f.x+hw,.03,.045,f.z-d/2,f.z+d/2,'ny');acc.box(f.t==='runner'?th.metal:th.accent2,f.x-hw+.08,f.x+hw-.08,.045,.048,f.z-d/2+.08,f.z+d/2-.08,'ny');break;}
 case'chandelier':{const y=CEIL-h;acc.cyl('gold',f.x,y+.5,CEIL,f.z,.012,6);for(const[r,yy]of[[.7,y+.35],[.45,y+.15]]){acc.geo('gold',new T.TorusGeometry(r,.018,6,36),acc.at(f.x,yy,f.z,PI/2,0,0));for(let i=0;i<12;i++){const a=i/12*TAU;acc.ball('glass',f.x+Math.cos(a)*r,yy-.08,f.z+Math.sin(a)*r,.035,1.6,6);glow.push([f.x+Math.cos(a)*r,yy+.05,f.z+Math.sin(a)*r,.05,.08,.05,'#ffe6b8']);}}break;}
 case'plant':{acc.cyl(th.id==='clothing-drip'?'#2b2d31':'#efe9df',f.x,0,.5,f.z,f.w*.42,16,f.w*.34);for(let i=0;i<9;i++)acc.ball(i%2?'leaf':'leafDark',f.x+(rand()-.5)*.5,.6+rand()*(h-.7),f.z+(rand()-.5)*.5,.16+rand()*.12,1.2,8);break;}
 case'chest':{F.box(acc,th.wood,-hw,hw,0,h*.62,-d/2,d/2,'ny');F.box(acc,'#3a2414',-hw-.02,hw+.02,h*.62-.05,h*.62,-d/2-.02,d/2+.02);acc.geo(th.wood,new T.CylinderGeometry(d/2,d/2,w,16,1,false,0,PI),acc.at(f.x,h*.62,f.z-.0,PI,0,PI/2));
  for(let i=0;i<6;i++){const[x,z]=F.at(-hw+.2+i*(w-.4)/5,(i%2?.15:-.15)),y=h*.62;if(i%3===0)acc.geo('#3c2d48',new T.ConeGeometry(.14,.4,14),acc.at(x,y+.2,z,(rand()-.5)*.4,0,(rand()-.5)*.4));else if(i%3===1){acc.cyl('gold',x,y,y+.1,z,.11,10);for(let k=0;k<5;k++){const a=k/5*TAU;acc.geo('gold',new T.ConeGeometry(.025,.07,4),acc.at(x+Math.cos(a)*.1,y+.13,z+Math.sin(a)*.1));}}else cap(T,acc,x,y,z,F.a,pick(PAL.costume));}break;}
 case'hattree':{acc.cyl(th.wood,f.x,0,.06,f.z,.3,16);acc.cyl(th.wood,f.x,.06,h,f.z,.035,8);for(let i=0;i<6;i++){const a=i/6*TAU,y=1.2+(i%3)*.32,x=f.x+Math.cos(a)*.28,z=f.z+Math.sin(a)*.28;acc.geo(th.wood,new T.CylinderGeometry(.015,.015,.3,6),acc.at((f.x+x)/2,y-.05,(f.z+z)/2,0,-a,PI/2.6));
  if(i%2)acc.geo(pick(PAL.costume),new T.ConeGeometry(.15,.42,16),acc.at(x,y+.15,z));else{acc.cyl('#1c1c1e',x,y,y+.2,z,.1,14);acc.cyl('#1c1c1e',x,y,y+.015,z,.18,18);}}break;}
 /* V17.3: the gun store's fixtures */
 case'guncounter':case'guncase':{const base=th.fixture,top=f.t==='guncounter';F.box(acc,base,-hw,hw,0,h-.42,-d/2,d/2,'ny');F.box(acc,th.accent,-hw,hw,.08,.13,d/2,d/2+.01);F.box(acc,'#e8e4d8',-hw+.04,hw-.04,h-.42,h-.4,-d/2+.04,d/2-.04,'ny');
  const[cx,cz]=F.at(0,0),[lx,lz]=F.at(0,-d/2+.1);panes.push({box:[cx,h-.2,cz],w:F.a%PI?d-.04:w-.04,d:F.a%PI?w-.04:d-.04,h:.4});/* a light strip along the back under the glass, so what is inside shows */glow.push([lx,h-.01,lz,(F.a%PI?.06:w-.16),.01,(F.a%PI?w-.16:.06),'#fff8ec']);for(const s of[-1,1])F.box(acc,th.metal,s<0?-hw:hw-.03,s<0?-hw+.03:hw,h-.42,h+.01,-d/2,d/2);
  if(top){/* the till on a stand at the clerk's side */const[sx,sz]=F.at(-hw+.6,-d/2-.22);acc.box('#18191b',sx-.22,sx+.22,0,h+.02,sz-.15,sz+.15,'ny');acc.geo('#18191b',new T.BoxGeometry(.42,.3,.03),acc.at(sx,h+.24,sz,-.3,F.a,0));glow.push([sx,h+.24,sz+.025,.36,.24,.004,'#9fe8ff']);}
  if(f.goods==='explosives'){/* grenades (the sticky bombs beside them are the game's own model) */for(let i=0;i<3;i++){const[x,z]=F.at(hw-.35-i*.24,-.22);acc.ball('#4a5a3a',x,h-.4+.055,z,.05,1.25,10);acc.cyl('#2a2d30',x,h-.4+.1,h-.4+.14,z,.016,8);}}
  break;}
 case'gunwall':{const dark='#24282c';F.box(acc,'#30363b',-hw,hw,.15,h,-d/2+.02,-d/2+.045,'nz');for(let y=.32;y<h-.15;y+=.16)F.box(acc,'#3a4147',-hw+.06,hw-.06,y,y+.035,-d/2+.045,-d/2+.065,'');
  for(const s of[-1,1])F.box(acc,dark,s<0?-hw:hw-.06,s<0?-hw+.06:hw,.03,h,-d/2+.02,d/2,'ny');F.box(acc,dark,-hw,hw,h-.1,h,-d/2+.02,d/2);F.box(acc,dark,-hw+.06,hw-.06,.03,.15,-d/2+.065,d/2,'ny');
  const n=Math.floor((w-1.2)/1.9)+1;for(const y of[1.0,1.6,2.2])for(let i=0;i<n;i++){const u=-hw+1.1+i*1.9;for(const k of[-.32,.32])F.box(acc,th.metal,u+k-.02,u+k+.02,y-.06,y-.02,-d/2+.065,-d/2+.2,'');}
  const[gx,gz]=F.at(0,d/2-.06);glow.push([gx,h-.13,gz,w-.3,.025,.03,th.light]);break;}
 case'ammoshelf':{const fr=th.fixture;F.box(acc,'#30363b',-hw,hw,.15,h,-d/2+.02,-d/2+.04,'nz');for(const s of[-1,1])F.box(acc,fr,s<0?-hw:hw-.05,s<0?-hw+.05:hw,.03,h,-d/2+.02,d/2,'ny');F.box(acc,fr,-hw,hw,h-.08,h,-d/2+.02,d/2);F.box(acc,fr,-hw+.05,hw-.05,.03,.15,-d/2+.04,d/2,'ny');
  const levels=[.15,.62,1.09,1.56,2.03],COL=['#a3342a','#3f6b3a','#c9a43a','#2f5b8a','#5b5f3a','#7a4a2a','#d8d4c4'];for(const y of levels.slice(1))F.box(acc,'#3b4248',-hw+.05,hw-.05,y-.03,y,-d/2+.04,d/2-.01,'');
  for(let k=0;k<levels.length-1;k++){const y=levels[k];let u=-hw+.12,i=0;while(u<hw-.26){const bw=.16+((i*7+k*3)%3)*.04,bh=.12+((i*5+k)%3)*.04;F.box(acc,COL[(i+k*2)%COL.length],u,u+bw,y,y+bh,-d/2+.08,-d/2+.32,'ny');F.box(acc,'#f1ede2',u+.02,u+bw-.02,y+bh*.45,y+bh*.7,-d/2+.32,-d/2+.325,'');u+=bw+.03;i++;}}
  break;}
 case'vestwall':{F.box(acc,'#30363b',-hw,hw,.15,h,-d/2+.02,-d/2+.04,'nz');F.box(acc,th.metal,-hw+.1,hw-.1,h-.45,h-.42,-d/2+.06,-d/2+.12,'');const C=['#4b5a3a','#1e2124','#8a7a5a','#3a4a5a'],n=Math.max(2,Math.floor((w-.4)/.75));
  for(let i=0;i<n;i++){const u=-hw+.5+i*(w-1)/(n-1),c=C[i%C.length];F.box(acc,c,u-.26,u+.26,h-1.2,h-.55,-d/2+.1,-d/2+.2,'');for(const s of[-1,1])F.box(acc,c,u+s*.15-.06,u+s*.15+.06,h-.56,h-.44,-d/2+.12,-d/2+.18,'');for(const s of[-1,1])F.box(acc,'#2b2f33',u+s*.12-.08,u+s*.12+.08,h-1.1,h-.92,-d/2+.2,-d/2+.24,'');}break;} case'crates':{const n=Math.max(1,Math.round(w/.9));for(let i=0;i<n;i++){const u0=-hw+i*w/n,u1=u0+w/n-.03;F.box(acc,'#9a7a54',u0,u1,0,h,-d/2,d/2);for(let k=1;k<3;k++)F.box(acc,'#7d5f3e',u0-.005,u1+.005,k*h/3-.02,k*h/3+.02,-d/2-.005,d/2+.005);}break;}
 case'wardrobe':{F.box(acc,th.wood,-hw,hw,.1,h,-d/2,d/2,'');F.box(acc,'#5a3a22',-hw-.05,hw+.05,h,h+.1,-d/2-.05,d/2+.05);for(const s of[-1,1]){F.box(acc,'#8c5a34',s<0?-hw+.04:.01,s<0?-.01:hw-.04,.16,h-.06,d/2,d/2+.02);const[x,z]=F.at(s*.08,d/2+.04);acc.ball('gold',x,1.1,z,.025,1,8);}for(const[u,v]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const[x,z]=F.at(u*(hw-.08),v*(d/2-.08));acc.cyl('#5a3a22',x,0,.1,z,.04,8);}break;}
 }}
// a unit against a wall: frame and shelves with goods, a shoe wall, a cap wall, a rail of face-out clothes, lit niches, a hat wall
function wallUnit(T,id,th,f,F,acc,glow){const w=f.w,d=f.d,h=f.h,hw=w/2,dark=id==='clothing-drip',frameCol=dark?'#121315':id==='clothing-luxury'?'room:walnut|#a6784e':th.fixture;
 // the back board is 2 cm in front of the wall; the sides and the top run full depth
 F.box(acc,dark?'#1c1e21':th.id==='clothing-oddball'?'#fbe9f4':'#ece8e1',-hw,hw,.15,h,-d/2+.02,-d/2+.04,'nz');for(const s of[-1,1])F.box(acc,frameCol,s<0?-hw:hw-.05,s<0?-hw+.05:hw,.03,h,-d/2+.02,d/2,'ny');F.box(acc,frameCol,-hw,hw,h-.08,h,-d/2+.02,d/2);
 const header=({clothing:{tees:'EVERYDAY TEES',denim:'DENIM & LAYERS'},'clothing-drip':{hoodies:'HOODIES'},'clothing-oddball':{props:'PROPS & EXTRAS'}}[id]||{})[f.goods];
 if(f.t==='shelfwall'){const rows=5;for(let k=0;k<rows;k++){const y=.2+k*(h-.35)/rows;F.box(acc,dark?'#2b2d31':th.wood,-hw+.05,hw-.05,y,y+.03,-d/2+.04,d/2-.02);const n=Math.floor((w-.2)/.38);for(let i=0;i<n;i++){const[x,z]=F.at(-hw+.25+i*(w-.5)/Math.max(1,n-1),0);const pal=PAL[f.goods]||PAL.folded,col=pal[Math.floor(i/Math.max(1,n/pal.length))%pal.length];if(f.goods==='props'){if(i%3===0)cap(T,acc,x,y+.03,z,F.a,col);else acc.box(col,x-.13,x+.13,y+.03,y+.2,z-.12,z+.12);}else folded(acc,x,y+.03,z,.3,.27,col,3+((i+k)%3));}}}
 else if(f.t==='shoewall'){const rows=6,cols=Math.floor((w-.1)/.48);for(let k=0;k<rows;k++){const y=.22+k*(h-.32)/rows;F.box(acc,dark?'#2b2d31':th.wood,-hw+.05,hw-.05,y,y+.025,-d/2+.04,d/2-.02);for(let i=0;i<cols;i++){const u=-hw+.3+i*(w-.6)/Math.max(1,cols-1),[x,z]=F.at(u,.02);shoe(T,acc,x,y+.025,z,F.a+.35,pick(PAL.sneakers));if(f.lit){const[gx,gz]=F.at(u,-d/2+.06);glow.push([gx,y+.2,gz,F.a%PI?.02:.4,.22,F.a%PI?.4:.02,(i+k)%2?th.accent:th.accent2]);}}}}
 else if(f.t==='capwall'||f.t==='hatwall'){F.box(acc,dark?'#2b2d31':'#d9cdb8',-hw+.06,hw-.06,.4,h-.12,-d/2+.04,-d/2+.06,'nz');const rows=5,cols=Math.floor((w-.2)/.36);for(let k=0;k<rows;k++)for(let i=0;i<cols;i++){const[x,z]=F.at(-hw+.25+i*(w-.5)/Math.max(1,cols-1),-d/2+.16),y=.55+k*(h-.8)/rows;acc.geo(th.metal,new T.CylinderGeometry(.008,.008,.12,5),acc.at(x,y,z,PI/2,F.a,0));
  if(f.t==='capwall')cap(T,acc,x,y+.02,z,F.a,pick(id==='clothing-drip'?PAL.street:PAL.tees));else if((i+k)%3===0)acc.geo(pick(PAL.costume),new T.ConeGeometry(.12,.36,14),acc.at(x,y+.16,z));else if((i+k)%3===1){acc.cyl('gold',x,y,y+.08,z,.09,10);}else{acc.cyl('#1c1c1e',x,y,y+.16,z,.09,12);acc.cyl('#1c1c1e',x,y-.01,y+.005,z,.15,14);}}}
 else if(f.t==='railwall'){const rails=f.goods==='costume'?[1.95,1.0]:[1.95];for(const ry of rails){F.box(acc,f.goods==='costume'?th.metal:'gold',-hw+.1,hw-.1,ry-.02,ry+.02,d/2-.18,d/2-.14);const n=Math.floor((w-.4)/(f.goods==='costume'?.26:.6));for(let i=0;i<n;i++){const[x,z]=F.at(-hw+.3+i*(w-.6)/Math.max(1,n-1),d/2-.16);/* face-out, a little turned */hang(T,acc,f.goods,x,ry-.03,z,F.a+(f.goods==='costume'?PI/2:(i%2?.12:-.12)),i);}}}
 else if(f.t==='nichewall'){const rows=3,cols=Math.floor((w-.1)/1.1);for(let k=0;k<rows;k++)for(let i=0;i<cols;i++){const u=-hw+.6+i*(w-1.2)/Math.max(1,cols-1),y=.5+k*.72,[x,z]=F.at(u,.02);
  F.box(acc,frameCol,u-.48,u+.48,y-.03,y,-d/2+.04,d/2);const[gx,gz]=F.at(u,-d/2+.06);glow.push([gx,y+.32,gz,F.a%PI?.02:.86,.6,F.a%PI?.86:.02,'#fff1d6']);
  if((i+k)%3===0){acc.geo(pick(PAL.luxe),new T.BoxGeometry(.3,.2,.13),acc.at(x,y+.1,z,0,F.a,0));acc.geo('gold',new T.TorusGeometry(.08,.008,6,16,PI),acc.at(x,y+.2,z,0,F.a,0));}else if((i+k)%3===1){acc.cyl(pick(PAL.luxe),x,y,y+.12,z,.1,16);acc.cyl(pick(PAL.luxe),x,y,y+.012,z,.17,18);}else shoe(T,acc,x,y,z,F.a+.5,pick(PAL.luxe));}}
 if(header){const[x,z]=F.at(0,d/2-.02);const lab=new T.Mesh(new T.PlaneGeometry(Math.min(3,w*.6),.32),matOf(T,'label|'+header+','+(dark?'#121315':th.accent)+',#ffffff'));lab.position.set(x,h+.25,z);lab.rotation.y=F.a;glow.labels.push(lab);}}
// ---- one store -----------------------------------------------------------------------------------------------------------------
function dressMannequins(T,s,group,people){const P=root.CityPeopleModels,A=root.CityPeople,C=root.CityCosmetics;if(!P||!A)return;
 people.forEach((f,i)=>{try{const a={...A.presets[(i+1)%A.presets.length],id:s.id+'-mannequin-'+i,accessory:0,hat:0};
  if(C){const fam=f.costume?['Dinosaur','Pirate','Wizard','Chicken','Space traveler'][(f.n||0)%5]:null,look=fam&&C.outfits?.find(o=>o.name===fam);
   if(look){for(const id of look.items){const item=root.CityConfig?.shopItemById?.[id];if(item)Object.assign(a,item.appearance);}}
   else for(const category of['hats','tops','bottoms','shoes']){if(category==='hats'&&i%2)continue;const choices=C.items.filter(it=>it.category===category&&it.stores.includes(s.id));if(choices.length)Object.assign(a,choices[(i*17+category.length*5)%choices.length].appearance);}}
  /* V17.3: the gun store's stands wear its armour vests */if(s.id==='equipment')Object.assign(a,{upper:0,lower:1,hat:0,topColor:'#c8c5b2',topPattern:'plain',armorVest:['simple','reinforced','swat'][(f.vest||0)%3]});a.appearanceKey=A.appearanceKey(a);const model=P.create(a,{lod:0});P.animate(model,{mode:'idle',speed:0,weapon:null},0,0);model.position.set(f.x,f.h+.01,f.z);model.rotation.y=[0,PI/2,PI,-PI/2][f.r||0]+(i%2?.2:-.2);model.name='shop-mannequin';group.add(model);}catch(_){}});}
function buildStore(scene,s){
 const T=scene.T,Lk=LK(),I=SI(),th={...I.theme(s.id),id:s.id};rnd=7+s.id.length*31;
 const acc=new Lk.Acc(T),det=new Lk.Acc(T),glow=[],panes=[],people=[];glow.labels=[];
 shell(T,s.id,th,acc,glow);for(const f of I.fixtures(s.id))fixture(T,s.id,th,f,f.t==='mannequin'||f.t==='platform'||f.t==='mirror'||f.t==='counter'||f.t==='cubicles'||f.t==='backdisplay'||f.t==='rug'||f.t==='runner'?acc:det,glow,panes,people);
 const group=new T.Group();group.name='shop-inside:'+s.id;group.position.set(s.x,s.y,s.z);
 const m=key=>matOf(T,key),shellG=acc.build(m,'shop-shell:'+s.id,true),detG=det.build(m,'shop-goods:'+s.id,true);group.add(shellG,detG);
 if(glow.length){/* unlit, so each light shows its own colour (neon in Drip District) */const im=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:'#ffffff',toneMapped:false}),glow.length),mx=new T.Matrix4(),q=new T.Quaternion(),col=new T.Color();
  glow.forEach((g,i)=>{q.setFromEuler(new T.Euler(0,g[7]||0,0));mx.compose(new T.Vector3(g[0],g[1],g[2]),q,new T.Vector3(g[3],g[4],g[5]));im.setMatrixAt(i,mx);im.setColorAt(i,col.set(g[6]));});im.instanceMatrix.needsUpdate=true;if(im.instanceColor)im.instanceColor.needsUpdate=true;im.name='shop-lights';group.add(im);}
 for(const l of glow.labels)group.add(l);
 const gm=matOf(T,'glass');for(const p of panes){const g=new T.Mesh(new T.BoxGeometry(p.w,p.h,p.d),gm);g.position.set(...p.box);g.renderOrder=2;group.add(g);}
 dressMannequins(T,s,group,people);
 const lights=new T.Group();lights.name='shop-lamps';for(const[x,z,i]of[[0,-7.6,1.25],[0,3.6,.8],[-8,4,.55],[8,-3,.55]]){const l=new T.PointLight(th.light,i,11,2);l.position.set(x,CEIL-.4,z);lights.add(l);}group.add(lights);
 scene.scene.add(group);return group;}
function drop(g){g.removeFromParent();g.traverse(o=>{if(o.isMesh&&o.name!=='shop-mannequin'&&o.geometry)o.geometry.dispose();});}
// ---- in the scene -----------------------------------------------------------------------------------------------------------------
function build(scene){if(!SI()||!scene?.world)return;dispose(scene);scene.shopsLook={stores:scene.world.services.filter(s=>(s.type==='clothing'||/* V17.3 */s.type==='equipment')&&SI().has(s.id)),built:new Map()};}
function draw(scene){const a=scene.shopsLook;if(!a||!LK()?.Acc)return;const cam=scene.camera.position;
 for(const s of a.stores){const d=Math.hypot(cam.x-s.x,cam.z-s.z),g=a.built.get(s.id);if(!g&&d<RANGE){try{a.built.set(s.id,buildStore(scene,s));}catch(err){scene.shopsLookError=String(err&&err.stack||err);a.built.set(s.id,null);}}else if(g&&d>KEEP){drop(g);a.built.delete(s.id);}}}
function dispose(scene){const a=scene.shopsLook;if(!a)return;for(const g of a.built.values())if(g)drop(g);scene.shopsLook=null;}
root.CityShopsLook={build,draw,dispose,buildStore,matOf};
})(typeof globalThis!=='undefined'?globalThis:this);
