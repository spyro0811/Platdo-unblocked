
/* PLATDO City: the homeless shelter, Harborlight House (V10.3, rebuilt in V15.8). Shared by the game and the
 * multiplayer host (the host copy is server/platdo-city/src/shelter.js, the same file).
 * - On the south side of Lantern Street in Old Quay, across the street from the first home, where two look-only brick
 *   blocks stood. A one-storey red brick house on a stone base under a hipped slate roof with a white cupola: tall
 *   white-framed windows with stone sills and keystones, green shutters and flower boxes along the front, stone corner
 *   blocks, white eaves, and a gabled entrance porch on two round columns with the name on its beam.
 * - Inside (a 3 m ceiling): the reception desk facing the door, a waiting area with a sofa, armchairs and a bookcase, a
 *   common room (three dining tables, a kitchen along the east wall, a sofa and television), a dormitory of ten wooden
 *   beds with bedside tables and lamps and a bank of lockers, and washrooms (two vanities, three toilet stalls, two
 *   showers). Cream walls over sage panelling, wooden floors, carpet in the dormitory, tiles in the washrooms.
 * - Outside: the car park on the east side (parked cars come from the parking system), the scooter bays along the
 *   east wall with a rack (the starting scooter waits in the first bay), two benches on the porch, air units and two
 *   trees behind.
 * - Story games and online players start inside at the reception (startPoint), facing the door.
 * This file holds what is solid (world boxes, the same online) and where everything stands: the furniture list uses
 * the apartments' furniture kit (k, t, x, z, r, w, d, h, s) and city-shelter-look.js draws all of it in the game.
 * Where nothing draws it (the host) the solid boxes are still listed as coloured parts, as before. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.CityShelter=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){'use strict';
const ID='shelter',NAME='Harborlight House',SUB='Community shelter · Beds · Meals · Showers';
// local coordinates: X across the front (east +) from the middle, Z from the front face toward the back (south +)
const CX=-198,ZF=529,HW=13,D=22,G=2.5,FL=2.8,CEIL=5.8,ROOF=6.02,TOP=7.0,WT=.3;
// V15.8: the hipped roof: eaves 0.58 m out at 7.12 m, rising 0.33 m per metre to a short ridge along the middle
const EAVE=7.12,OVER=.58,SLOPE=.33,RIDGE=+(EAVE+SLOPE*(D/2+OVER)).toFixed(3),DOOR_HEAD=5.0;
const PLOT={x0:-213,x1:-150,z0:525.9,z1:560};
const LOT={id:'carpark-'+ID,place:ID,x0:-181.6,x1:-152,z0:525.75,z1:556,y:2.58,bayDepth:5.5,dir:-1,padX0:-184.9};
const C={brick:'#93503f',brickDark:'#7a3f33',stone:'#c6bba9',frame:'#eeeae1',cornice:'#d3c9b8',roof:'#e2ded6',part:'#e8e0cc',floor:'#b59b7d',
 looWater:'#a9c3cc',tile:'#cdd5d7',carpet:'#8b97a3',wood:'#8a6446',darkWood:'#5b4230',lightWood:'#d6c9b2',metal:'#5e656a',white:'#f2f0eb',porcelain:'#f6f5f1',
 mattress:'#e7e3da',pillow:'#f8f6f1',sofa:'#566e82',chair:'#4c6a5e',table:'#c7a67b',locker:'#6d8693',green:'#4d7b3b',pot:'#9a6949',
 screen:'#1c2024',fascia:'#2d4e3d',cork:'#b98e5c',paper:'#f4efe2',mirror:'#b7c7cb',stall:'#7c8e95',plant:'#5c8a45',mat:'#3b3f42',
 blankets:['#3f6e9a','#7a9a5a','#b0654a','#6b5a8e','#c49a3a']};
const wx=X=>CX+X,wz=Z=>ZF+Z;
// ---- the plan ------------------------------------------------------------------------------------------------------
const DOOR={a:-1.4,b:1.4,y0:FL-.02,y1:5.2};
const WIN={
 front:[[-9.6,-7.8],[-6.0,-4.2],[4.2,6.0],[7.8,9.6]].map(([a,b])=>({a,b,y0:3.7,y1:5.6,big:true})),
 /* V15.8: one window over each bedside table (they were three, out of step with the beds) */back:[[-1.6,-.6],[1.2,2.2],[4.0,5.0],[6.8,7.8],[9.6,10.6]].map(([a,b])=>({a,b,y0:4.3,y1:5.6})),
 west:[{a:3.2,b:5.0,y0:3.7,y1:5.6,big:true},...[[11.0,12.0],[15.2,16.2],[19.0,20.0]].map(([a,b])=>({a,b,y0:4.95,y1:5.6}))],
 east:[[1.0,2.6],[3.4,5.0],[14.0,15.8],[18.4,20.2]].map(([a,b])=>({a,b,y0:3.7,y1:5.6,big:true}))};
// the inner walls: [key, x0, x1, z0, z1, along, door openings (floor to DOOR_HEAD)]
const PARTS=[['dormWall',-4.07,HW-WT+.05,12.0,12.15,'x',[[-3.6,-2.4],[10.7,11.9]]],['washWall',-4.15,-4.0,9.15,D-WT+.05,'z',[[13.0,14.2]]],['washFront',-HW+WT-.05,-4.0,9.0,9.15,'x',[[-6.4,-5.2]]]];
// the beds: back row with the head at the back wall, front row with the head at the dormitory wall
const BEDS=[...[-2.5,.3,3.1,5.9,8.7,11.5].map(x=>({x,z:D-WT-.08-1,r:2})),...[1.5,4.3,7.1,9.9].map(x=>({x,z:12.15+.04+1,r:0}))];
const STALLS=[[-12.7,-11.65],[-11.65,-10.6],[-10.6,-9.55]],SHOWERS=[[16.0,17.3],[17.4,18.7]],LOCKERS={x0:-4.0,x1:-3.48,z0:14.5,z1:21.6,h:1.95};
// ---- the furniture (the apartments' kit: x across, z depth, r 0..3 = front facing +z, +x, -z, -x; y and h from the floor)
const I=(k,t,x,z,r,w,d,h,s=true,extra)=>({k,t,x,z,r,w,d,h,s,...extra});
let itemCache=null;
function items(){
 if(itemCache)return itemCache;const out=[],add=(...a)=>{const it=I(...a);out.push(it);return it;};
 // reception: the desk itself is drawn by the look (city-shelter-look.js); the chair behind it, plants by the door
 add('chair','desk',0,7.3,2,.55,.55,.9);add('plant','door',-2.3,.85,0,.55,.55,1.3);add('plant','door',2.3,.85,0,.55,.55,1.3);
 // the waiting area: a sofa under the west window, two armchairs facing it, a bookcase on the washroom wall
 add('sofa','straight',-12.225,4.1,1,2.4,.95,.8);for(const z of[3.25,4.95])add('armchair','wait',-9.55,z,3,.85,.85,.8);
 add('coffee','wait',-10.85,4.1,1,1.2,.7,.42);add('rug','wait',-10.95,4.1,1,3.6,3.2,.02,false);
 add('side','wait',-12.38,2.45,1,.45,.45,.55);add('lamp','wait',-12.38,2.45,1,.28,.28,.55,false,{y:.55});
 add('bookcase','wait',-10.0,8.8,2,2.4,.38,2.2);add('floorlamp','wait',-12.3,6.4,1,.45,.45,1.75);add('plant','wait',-12.2,.95,0,.6,.6,1.5);
 add('art','wait',-12.68,7.3,1,1.0,.04,.7,false,{y:1.45});add('art','wait',-6.9,.32,0,.9,.04,.65,false,{y:1.5});
 // the common room: three tables of four, the kitchen along the east wall, a sofa facing the television
 for(const[tx,tz]of[[6.2,2.4],[9.4,2.4],[6.2,5.6]]){add('table','rect',tx,tz,0,1.4,.9,.75);for(const u of[-.35,.35]){add('chair','dine',tx+u,tz-.78,0,.48,.5,.86);add('chair','dine',tx+u,tz+.78,2,.48,.5,.86);}}
 add('tall','kitchen',12.37,5.975,3,1.75,.66,2.3);add('counter','kitchen',12.37,9.15,3,4.6,.66,.92);
 add('media','lounge',7.0,11.76,2,2.4,.48,.55);add('tv','lounge',7.0,11.96,2,1.7,.08,1.0,false,{y:1.0});
 add('sofa','straight',7.0,8.95,0,2.6,.95,.8);add('coffee','lounge',7.0,10.3,0,1.1,.6,.42);add('rug','lounge',7.0,9.9,0,3.8,3.0,.02,false);
 add('armchair','lounge',9.95,10.2,3,.85,.85,.8);add('side','lounge',5.3,9.0,0,.45,.45,.55);add('lamp','lounge',5.3,9.0,0,.28,.28,.55,false,{y:.55});
 add('plant','lounge',4.85,11.45,0,.6,.6,1.6);for(const z of[1.6,2.8,4.0])add('plant','divider',4.1,z,0,.36,.36,.9,false,{y:.78});add('art','common',6.9,.32,0,.9,.04,.65,false,{y:1.5});add('art','common',11.2,.32,0,1.0,.04,.7,false,{y:1.5});
 // the dormitory: ten beds, a bedside table and lamp between each two, a runner, a table by the east wall
 BEDS.forEach((b,i)=>{const head=b.r===2?b.z+1:b.z-1,s=b.r===2?1:-1;add('bed','dorm',b.x,b.z,b.r,.95,2.0,.55,true,{c:[[b.x-.53,b.z-1,b.x+.53,b.z+1,0,.45],[b.x-.58,Math.min(head,head-s*.15),b.x+.58,Math.max(head,head-s*.15),0,1.15]],bed:i});});
 for(const x of[-1.1,1.7,4.5,7.3,10.1]){add('nightstand','dorm',x,D-WT-.21,2,.45,.4,.52);add('lamp','dorm',x,D-WT-.21,2,.28,.28,.55,false,{y:.52});}
 for(const x of[2.9,5.7,8.5]){add('nightstand','dorm',x,12.15+.21,0,.45,.4,.52);add('lamp','dorm',x,12.15+.21,0,.28,.28,.55,false,{y:.52});}
 add('table','round',12.1,17.1,0,.75,.75,.75);add('chair','dine',12.1,16.35,0,.48,.5,.86);add('chair','dine',12.1,17.85,2,.48,.5,.86);
 add('art','dorm',12.68,17.1,3,.8,.04,.55,false,{y:1.65});for(const x of[1.5,4.3,7.1,9.9])add('art','dorm',x,12.17,0,.7,.04,.5,false,{y:1.75});
 // the washrooms: two vanities on the west wall, a toilet in each stall (their solid parts are the named pieces below)
 for(const z of[10.95,12.75])add('vanity','wash',-HW+WT+.28,z,1,1.5,.56,.86);
 STALLS.forEach(([a,b])=>add('toilet','wash',(a+b)/2,D-WT-.33,2,.42,.66,.46,false));
 add('plant','wash',-4.65,20.9,0,.5,.5,1.0);
 return itemCache=out;}
// the solid boxes of an item, local [x0,z0,x1,z1,y0,y1] (y from the floor)
function solids(it){if(!it.s)return[];if(it.c)return it.c;const across=it.r%2===1,hw=(across?it.d:it.w)/2,hd=(across?it.w:it.d)/2,y0=it.y||0;return[[it.x-hw,it.z-hd,it.x+hw,it.z+hd,y0,y0+it.h]];}
// ---- the solid pieces ----------------------------------------------------------------------------------------------
let cache=null;
function pieces(){
 if(cache)return cache;const out=[],glass=[],lights=[],signs=[];let n=0;
 // P: a box in local coordinates (x0,x1 across, y0,y1 height, z0,z1 depth); o: what it is, for the look
 const P=(key,c,x0,x1,y0,y1,z0,z1,solid=true,o)=>{out.push({id:ID+':'+key+(key.endsWith('#')?n++:''),c,x0:wx(x0),x1:wx(x1),y0,y1,z0:wz(z0),z1:wz(z1),solid,...o});};
 const Glass=(key,x0,x1,y0,y1,z0,z1,axis,solid=true,o)=>{glass.push({id:ID+':glass-'+key,x0:wx(x0),x1:wx(x1),y0,y1,z0:wz(z0),z1:wz(z1),axis,solid,...o});};
 // a wall along X (front or back) from xa to xb, thickness z0..z1, with openings [{a,b,y0,y1}]
 const wallX=(key,xa,xb,z0,z1,open,color=C.brick)=>{let x=xa;const o={kind:'wall',face:key};open.slice().sort((p,q)=>p.a-q.a).forEach((w,i)=>{if(w.a>x)P(key+'-pier'+i,color,x,w.a,G,TOP,z0,z1,true,o);if(w.y0>G)P(key+'-below'+i,color,w.a,w.b,G,w.y0,z0,z1,true,o);P(key+'-above'+i,color,w.a,w.b,w.y1,TOP,z0,z1,true,o);x=w.b;});if(x<xb)P(key+'-pierEnd',color,x,xb,G,TOP,z0,z1,true,o);};
 const wallZ=(key,za,zb,x0,x1,open,color=C.brick)=>{let z=za;const o={kind:'wall',face:key};open.slice().sort((p,q)=>p.a-q.a).forEach((w,i)=>{if(w.a>z)P(key+'-pier'+i,color,x0,x1,G,TOP,z,w.a,true,o);if(w.y0>G)P(key+'-below'+i,color,x0,x1,G,w.y0,w.a,w.b,true,o);P(key+'-above'+i,color,x0,x1,w.y1,TOP,w.a,w.b,true,o);z=w.b;});if(z<zb)P(key+'-pierEnd',color,x0,x1,G,TOP,z,zb,true,o);};
 // ---- the shell -----------------------------------------------------------------------------------------------------
 P('floor',C.floor,-HW+.05,HW-.05,G,FL,.05,D-.05,true,{kind:'floor'});
 P('roof',C.roof,-HW+.05,HW-.05,CEIL,ROOF,.05,D-.05,true,{kind:'ceiling'});
 wallX('front',-HW,HW,0,WT,[DOOR,...WIN.front]);wallX('back',-HW,HW,D-WT,D,WIN.back);
 wallZ('west',WT,D-WT,-HW,-HW+WT,WIN.west);wallZ('east',WT,D-WT,HW-WT,HW,WIN.east);
 const mid={front:WT/2,back:D-WT/2,west:-HW+WT/2,east:HW-WT/2};
 for(const face of['front','back'])WIN[face].forEach((w,i)=>Glass(face+i,w.a,w.b,w.y0,w.y1,mid[face]-.01,mid[face]+.01,'z',true,{face,win:w}));
 for(const face of['west','east'])WIN[face].forEach((w,i)=>Glass(face+i,mid[face]-.01,mid[face]+.01,w.y0,w.y1,w.a,w.b,'x',true,{face,win:w}));
 P('threshold',C.stone,-1.4,1.4,G,FL+.02,-.04,WT+.04,true,{kind:'threshold'});
 // the stone base (front and back run through the corners, the sides stop inside them)
 P('plinth-f1',C.stone,-HW-.04,-1.55,G,3.1,-.04,.02,true,{kind:'plinth'});P('plinth-f2',C.stone,1.55,HW+.04,G,3.1,-.04,.02,true,{kind:'plinth'});P('plinth-b',C.stone,-HW-.04,HW+.04,G,3.1,D-.02,D+.04,true,{kind:'plinth'});
 P('plinth-w',C.stone,-HW-.04,-HW+.02,G,3.1,.02,D-.02,true,{kind:'plinth'});P('plinth-e',C.stone,HW-.02,HW+.04,G,3.1,.02,D-.02,true,{kind:'plinth'});
 // the roof: rings of solid boxes, each a step up the slope, stand in for the hipped roof (you stand within a hand of it)
 for(let k=0;k<8;k++){const i0=1.4*k,y0=k?EAVE+SLOPE*(1.4*k-.7+OVER):ROOF,y1=EAVE+SLOPE*(1.4*k+.7+OVER);P('roofStep'+k,C.roof,-HW+i0,HW-i0,y0,y1,i0,D-i0,true,{kind:'hidden'});}
 // ---- the porch, the planters and the benches -------------------------------------------------------------------------
 P('landing',C.stone,-3.5,3.5,G,2.7,-3.27,0,true,{kind:'landing'});
 for(const x of[-3.0,3.0])P('column'+(x<0?'W':'E'),C.white,x-.17,x+.17,2.7,5.45,-3.17,-2.83,true,{kind:'hidden'});
 P('canopy',C.roof,-3.7,3.7,5.45,6.3,-3.1,0,true,{kind:'hidden'});
 for(const [k,a,b] of [['W',-11.6,-4.3],['E',4.3,11.6]])P('planter'+k,C.stone,a,b,G,2.95,-1.0,-.12,true,{kind:'planter'});
 for(const s of[-1,1])P('bench'+(s<0?'W':'E'),C.wood,s<0?-2.95:1.75,s<0?-1.75:2.95,2.7,3.15,-.55,-.05,true,{kind:'hidden'});
 signs.push({id:ID+':sign',text:NAME.toUpperCase(),sub:SUB,x:wx(0),y:5.7,z:wz(-3.115),w:6.0,h:.42,ry:Math.PI});
 signs.push({id:ID+':reception',text:'RECEPTION',sub:'',x:wx(0),y:3.35,z:wz(5.985),w:1.6,h:.3,ry:Math.PI},{id:ID+':dorm',text:'DORMITORY',sub:'',x:wx(-3.0),y:5.25,z:wz(11.985),w:1.2,h:.26,ry:Math.PI},{id:ID+':wash',text:'WASHROOMS',sub:'',x:wx(-5.8),y:5.25,z:wz(8.985),w:1.2,h:.26,ry:Math.PI});
 lights.push({id:ID+':lampW',kind:'lamp',x:wx(-2.0),y:4.64,z:wz(-.13),w:.15,h:.27,d:.13},{id:ID+':lampE',kind:'lamp',x:wx(2.0),y:4.64,z:wz(-.13),w:.15,h:.27,d:.13});
 for(const x of[-1.6,0,1.6])lights.push({id:ID+':porch'+x,kind:'panel',x:wx(x),y:5.925,z:wz(-1.5),w:.5,h:.02,d:.5});
 // ---- the inner walls (the openings are 2.2 m doorways) ------------------------------------------------------------------
 const PT=(key,x0,x1,z0,z1)=>P(key,C.part,x0,x1,FL-.02,CEIL+.05,z0,z1,true,{kind:'part'});
 const PTo=(key,x0,x1,z0,z1,along,open)=>{let s=along==='x'?x0:z0;const end=along==='x'?x1:z1;for(const [a,b] of open){if(a>s){if(along==='x')PT(key+'-'+a,s,a,z0,z1);else PT(key+'-'+a,x0,x1,s,a);}if(along==='x')P(key+'-head'+a,C.part,a,b,DOOR_HEAD,CEIL+.05,z0,z1,true,{kind:'part'});else P(key+'-head'+a,C.part,x0,x1,DOOR_HEAD,CEIL+.05,a,b,true,{kind:'part'});s=b;}if(s<end){if(along==='x')PT(key+'-end',s,end,z0,z1);else PT(key+'-end',x0,x1,s,end);}};
 for(const p of PARTS)PTo(...p);
 // ---- what stands in the rooms ----------------------------------------------------------------------------------------
 P('desk',C.wood,-2.2,2.2,FL-.02,3.86,6.0,6.7,true,{kind:'hidden'});
 P('cooler',C.white,-4.8,-4.4,FL-.02,FL+1.25,8.35,8.75,true,{kind:'hidden'});
 P('divider',C.wood,3.9,4.3,FL-.02,FL+.75,1.0,4.6,true,{kind:'hidden'});
 P('lockers',C.locker,LOCKERS.x0,LOCKERS.x1,FL-.02,FL+LOCKERS.h,LOCKERS.z0,LOCKERS.z1,true,{kind:'hidden'});
 items().forEach((it,i)=>solids(it).forEach(([x0,z0,x1,z1,y0,y1],j)=>P('f'+i+'-'+it.k+(j||''),C.wood,x0,x1,FL+y0-(y0?0:.02),FL+y1,z0,z1,true,{kind:'hidden'})));
 // the stalls: laminate walls and fronts raised off the floor; the toilet bowl and its cistern plate are named pieces
 // (street-actions.js finds every toilet by the pair ':toilet<n>' / ':tank<n>')
 for(const x of [-11.65,-10.6,-9.55])P('stallWall'+x,C.stall,x-.025,x+.025,2.93,4.85,20.15,D-WT-.02,true,{kind:'hidden'});
 STALLS.forEach(([a,b],i)=>{const left=i===0?a+.02:a+.025;/* V12.6: a 0.85 m doorway */P('stallFrontL'+i,C.stall,left,a+.1,2.93,4.85,20.12,20.17,true,{kind:'hidden'});P('stallFrontR'+i,C.stall,b-.1,b-.025,2.93,4.85,20.12,20.17,true,{kind:'hidden'});
  const x=(a+b)/2;/* V15.8: the kit's toilet, the seat at 0.44 m, a cistern plate on the wall behind */P('toilet'+i,C.porcelain,x-.19,x+.19,FL-.02,FL+.44,21.07,21.6,true,{kind:'hidden'});P('tank'+i,C.porcelain,x-.25,x+.25,FL-.02,FL+1.4,21.6,21.7,true,{kind:'hidden'});});
 for(const [i,z0,z1] of SHOWERS.map((s,i)=>[i,...s]))Glass('shower'+i,-5.47,-5.45,FL+.03,4.9,z0+.05,(z0+z1)/2,'x',false,{shower:true});
 for(const [k,z0,z1] of [['a',15.95,16.0],['b',17.3,17.4],['c',18.7,18.75]])P('showerWall'+k,C.tile,-5.45,-4.17,FL-.02,4.9,z0,z1,true,{kind:'hidden'});
 P('bench',C.wood,-8.5,-6.5,FL-.02,FL+.45,15.5,15.9,true,{kind:'hidden'});
 // ---- ceiling lights (2.5 cm under the ceiling) ------------------------------------------------------------------------
 for(const [x,z] of [[0,3],[0,9.2],[-8.5,3],[-8.5,7],[10.6,4.2],[10.6,8.6],[7,10.2],[-1.5,17],[2.5,17],[6.5,17],[10.5,17],[-8.5,11.5],[-8.5,15.5],[-8.5,19.5]])lights.push({id:ID+':ceil'+x+','+z,kind:'panel',x:wx(x),y:CEIL-.025,z:wz(z),w:1.2,h:.02,d:.6});
 // ---- outside: the scooter bays along the east wall, the air units and trees behind ----------------------------------------
 const scooters=[];for(let i=0;i<4;i++){const z=1.25+i*1.5;scooters.push({x:wx(14.4),y:LOT.y,z:wz(z),yaw:-Math.PI/2});}
 for(const [k,z] of [['a',.69],['b',6.31]])P('rackPost'+k,C.metal,13.24,13.32,LOT.y-.02,3.34,z-.04,z+.04,true,{kind:'hidden'});
 P('scooterPost',C.metal,15.75,15.85,LOT.y-.02,5.0,.15,.25,true,{kind:'hidden'});
 signs.push({id:ID+':scooterSign',text:'SCOOTERS',sub:'Residents',x:wx(15.8),y:4.65,z:wz(.06),w:.76,h:.46,ry:Math.PI});
 for(const x of[-5.4,4.0])P('airUnit'+x,C.metal,x-.55,x+.55,G,G+.95,D+.6,D+1.3,true,{kind:'hidden'});
 for(const [x,z] of [[-10.5,27.0],[8.5,27.5]])P('tree'+x,C.wood,x-.18,x+.18,G-.2,G+3.2,z-.18,z+.18,true,{kind:'hidden',tree:true});
 // the beds you can sleep in (the top of the covers), as before
 const beds=BEDS.map((b,i)=>({id:ID+':bed'+(b.r===2?'B'+i:'F'+(i-6)),x:wx(b.x),z:wz(b.z),yaw:b.r===2?Math.PI:0,y:3.44}));
 cache={pieces:out,glass,lights,signs,beds,scooters};return cache;}
// ---- the car park ------------------------------------------------------------------------------------------------------------
// two rows of bays: along the back of the car park, and a second row nearer the street with an aisle between
const ROWS=[{id:LOT.id,place:ID,z1:LOT.z1},{id:LOT.id+'-2',place:ID+'-2',z1:540.5}];
function lotBays(z1=LOT.z1){const n=Math.floor((LOT.x1-LOT.x0-.4)/2.6),mid=(LOT.x0+LOT.x1)/2;return Array.from({length:n},(_,i)=>({x:+(mid-n*1.3+1.3+i*2.6).toFixed(2),z:+(z1-LOT.bayDepth/2).toFixed(2)}));}
function carBays(){return ROWS.flatMap(r=>lotBays(r.z1));}
function lots(){return ROWS.map(r=>({id:r.id,place:r.place,x0:LOT.x0,x1:LOT.x1,z0:LOT.z0,z1:r.z1,y:LOT.y,bayDepth:LOT.bayDepth,dir:LOT.dir,bays:lotBays(r.z1)}));}
// ---- where you start ---------------------------------------------------------------------------------------------------------
const START={x:wx(0),y:FL+.02,z:wz(3.6),yaw:Math.PI};
function startPoint(){return{...START};}
function inside(x,y,z){return x>wx(-HW)&&x<wx(HW)&&z>wz(0)&&z<wz(D)&&y>G-.5&&y<CEIL;}
// ---- placing it in the world ---------------------------------------------------------------------------------------------------
function install(world,api){
 if(world.shelter)return world.shelter;const {box,removeBox,part,surface}=api;const svc=new Set((world.services||[]).map(s=>s.id)),removed=[];
 const over=b=>b.x+(b.w||0)/2>PLOT.x0+.5&&b.x-(b.w||0)/2<PLOT.x1-.5&&b.z+(b.d||0)/2>PLOT.z0+.5&&b.z-(b.d||0)/2<PLOT.z1-.5;
 for(let i=world.buildings.length-1;i>=0;i--){const b=world.buildings[i];if(b.interior||b.customHome||b.apartment||b.house||svc.has(b.id)||!over(b))continue;
  for(const c of world.colliders.filter(c=>c.id===b.id||String(c.id).startsWith(b.id+':')||c.buildingId===b.id))removeBox(c);world.buildings.splice(i,1);removed.push(b.id);}
 for(let i=world.props.length-1;i>=0;i--){const p=world.props[i];if(String(p.id).startsWith('destructible-')||p.x<PLOT.x0||p.x>PLOT.x1||p.z<PLOT.z0||p.z>PLOT.z1)continue;
  for(const c of world.colliders.filter(c=>c.id===p.id||(p.collisionIds||[]).includes(c.id)))removeBox(c);world.props.splice(i,1);}
 const k=pieces(),drawn=!!root.CityShelterLook?.ownsParts;/* V15.8: in the game the look draws the building; the parts list stays for anything else */
 for(const q of k.pieces){const w=q.x1-q.x0,h=q.y1-q.y0,d=q.z1-q.z0,x=(q.x0+q.x1)/2,y=(q.y0+q.y1)/2,z=(q.z0+q.z1)/2;
  if(!drawn&&q.kind!=='hidden')world.facilityParts.push({id:q.id,color:q.c,x,y,z,w,h,d});
  if(q.solid)box(q.id,x,q.y0,z,w,h,d,'masonry',{facility:true,architecturePart:true,buildingId:ID,shelter:true,floor:h<.4,roofSupport:h<.4});}
 for(const g of k.glass)if(g.solid)box(g.id,(g.x0+g.x1)/2,g.y0,(g.z0+g.z1)/2,g.x1-g.x0,g.y1-g.y0,g.z1-g.z0,'glass',{architecturePart:true,buildingId:ID,shelter:true});
 // the car park: tarmac over the scooter strip and the bays, a line between every two bays, the stop line and the P sign
 const midX=(LOT.padX0+LOT.x1)/2;
 if(surface)surface(LOT.id,[{x:midX,y:LOT.y,z:LOT.z0},{x:midX,y:LOT.y,z:LOT.z1}],LOT.x1-LOT.padX0,'#7c8386');
 if(part){for(const r of ROWS){const bays=lotBays(r.z1);for(let i=0;i<=bays.length;i++)part(r.id+':line:'+i,'#eef0e8',bays[0].x-1.3+i*2.6,LOT.y+.015,r.z1-LOT.bayDepth/2,.12,.02,LOT.bayDepth,false);
   part(r.id+':stop','#eef0e8',(bays[0].x+bays.at(-1).x)/2,LOT.y+.015,r.z1-LOT.bayDepth,bays.length*2.6,.02,.12,false);}
  part(LOT.id+':post','#59646a',LOT.x1-.7,LOT.y+1.5,LOT.z0+.6,.14,3,.14);part(LOT.id+':sign','#1f5fa8',LOT.x1-.7,LOT.y+2.7,LOT.z0+.6,1.1,.8,.08,false);part(LOT.id+':p','#f4f6f2',LOT.x1-.7,LOT.y+2.7,LOT.z0+.55,.36,.5,.02,false);}
 // (the porch landing reaches the pavement, so there is no separate path)
 const b={id:ID,name:NAME,x:CX,y:G,z:ZF+D/2,w:HW*2,d:D,h:TOP-G,roofY:ROOF,style:'shelter',customHome:true,shelter:true,interior:false,district:'old-quay',lot:LOT.id};
 world.buildings.push(b);
 world.shelter={id:ID,name:NAME,building:b,start:startPoint(),scooters:k.scooters.map(s=>({...s})),beds:k.beds.map(s=>({...s})),lot:LOT.id,removed};
 return world.shelter;}
return{ID,NAME,SUB,CX,ZF,HW,D,G,FL,CEIL,ROOF,TOP,WT,EAVE,OVER,SLOPE,RIDGE,DOOR_HEAD,DOOR,WIN,PARTS,BEDS,STALLS,SHOWERS,LOCKERS,PLOT,LOT,ROWS,COLORS:C,pieces,items,solids,lots,lotBays,carBays,startPoint,inside,install};
});
/* PLATDO City: the Sundowner Motor Lodge, a cheap two-storey motel on Airfield Road (V22.7). Shared by the game and the
 * multiplayer host (the host copy is server/platdo-city/src/motel.js; src/city-motel.js is the same file).
 * - Ten rooms you can buy, $20,000 each, in the Estate app: 101-105 on the ground floor, their doors onto a covered
 *   walkway, and 201-205 upstairs, their doors onto an open balcony corridor with a railing; a straight stair at the west
 *   end, posts carrying the balcony and the roof's overhang. Each room is a 4 m x 7.2 m module (outside walls included),
 *   so the building outside is exactly the rooms inside it: a bedroom at the front, the bathroom in the back west corner
 *   and the clothes rail and fridge corner in the back east corner.
 * - In front: a car park on Airfield Road with twelve bays (an accessible one by the walkway ramp, ten for the rooms and
 *   a visitor's), a dumpster pen, a vending machine under the stair landing, planters, two lamp posts and the sign.
 * - This file holds what is solid (world boxes, the same online), where everything stands (rooms, furniture, doors,
 *   beds, lights, the bays) and the stair and ramp heights; city-motel-look.js draws it in the game. Each room's door
 *   is a box of its own that opens only for whoever may go in (the owner and their guests). */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.CityMotel=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){'use strict';
const ID='motel',NAME='Sundowner Motor Lodge',SHORT='Sundowner Motel',PRICE=20000;
// local coordinates: X along the front (east +) from the west end of the rooms, Z from the walkway's front edge back
// (south +); the car park is in front (Z < 0), Airfield Road beyond it. Heights are the world's own.
const CX=-735,ZF=366.5,G=2.5,FL1=2.65,ST=3.0,FL2=FL1+ST,SLAB=.25,RH=2.75,ROOF=FL2+RH+.25,PARA=ROOF+.45;
const RW=4,N=5,T=.2,FZ0=1.8,FZ1=2.0,BZ0=8.8,BZ1=9.0,PARTZ0=6.5,PARTZ1=6.6,WALK0=-.15;
const wx=X=>CX+X,wz=Z=>ZF+Z;
const PLOT={x0:wx(-9.6),x1:wx(27.6),z0:wz(-12.7),z1:wz(10.6)};
const LOT={id:'carpark-'+ID,place:ID,x0:-8.6,x1:26.6,z0:-12.2,z1:WALK0-.3,y:G+.02,bayDepth:5.0,dir:-1};
// the stair: 17 risers from the walkway to the balcony, rising east, against the front of the walkway's west end
const STAIR={x0:-5.9,x1:-1.6,z0:.3,z1:1.5,steps:17},LAND={x0:-1.6,x1:0};
// the accessible ramp at the walkway's east end (down to the accessible bay)
const RAMP={x0:21.0,x1:22.6,z0:WALK0,z1:1.8};
const C={stucco:'#d8c9a6',stuccoPatch:'#e2d6b8',trim:'#7c5a3e',door:'#6f4b3a',doorWorn:'#5f4234',concrete:'#a9a59c',concreteDark:'#8f8a80',
 asphalt:'#3d3d3f',rail:'#5b6670',post:'#8c8f8d',roof:'#6a6560',ac:'#c9c6bc',glass:'#9fb4bc',frost:'#d9e2e3',carpet:'#7b6a55',vinyl:'#c4b89a',
 wall:'#e3d7b2',bathWall:'#cfd6cf',tile:'#d2d0c4',porcelain:'#f1efe8',wood:'#7d5a3c',laminate:'#a07a52',metal:'#7a7f83',fridge:'#e6e2d6',dumpster:'#3c5b3e',
 block:'#b3ada0',vending:'#b8332c',planter:'#9c968a',palm:'#5f7d3c',sign:'#e8b04a'};
const BEDDING=['#8e5b4a','#5c6f86','#7a7d4f','#8a6f8e','#a4744a','#56786e','#7f5e5e','#6c6a8a','#8a8357','#5f7690'];
const CURTAINS=['floral-brown','stripe-green','check-orange','floral-blue','plain-mustard','stripe-maroon','floral-teal','check-brown','plain-rust','stripe-olive'];
// ---- the rooms -------------------------------------------------------------------------------------------------------
const UNITS=[];for(const floor of[0,1])for(let i=0;i<N;i++){const num=(floor+1)*100+i+1,X0=i*RW,y=floor?FL2:FL1;UNITS.push({id:'motel-'+num,num,floor,i,X0,y});}
const byId=Object.fromEntries(UNITS.map(u=>[u.id,u]));
const parseUnit=id=>byId[String(id)]||null;
function roomBox(u){return{x0:u.X0+T/2,x1:u.X0+RW-T/2,z0:FZ1,z1:BZ0,y0:u.y,y1:u.y+RH};}
/* the door: 0.9 m wide, 2.1 m tall, near the room's west side; the window east of it */
const DOOR={a:.45,b:1.35,h:2.1},WIN={a:1.9,b:3.5,y0:.95,y1:2.15},BWIN={a:.55,b:1.25,y0:1.65,y1:2.05};
const BATH={x0:T/2,x1:2.45,z0:PARTZ1,z1:BZ0,door:{a:1.5,b:2.25,h:2.05},wall:{x0:2.4,x1:2.5}};
function roomOf(id){const u=parseUnit(id);return u?{...u,name:SHORT+' · Room '+u.num,box:roomBox(u)}:null;}
function frontDoor(id){const u=parseUnit(id);if(!u)return null;const x=u.X0+(DOOR.a+DOOR.b)/2;return{x:wx(x),y:u.y+.02,z:wz(.95),yaw:0};}
function arrival(id){const u=parseUnit(id);if(!u)return null;return{x:wx(u.X0+(DOOR.a+DOOR.b)/2),y:u.y+.02,z:wz(FZ1+.7),yaw:0};}
function doorBox(id){const u=parseUnit(id);return u?{x0:wx(u.X0+DOOR.a),x1:wx(u.X0+DOOR.b),z0:wz(FZ0),z1:wz(FZ1),y0:u.y,y1:u.y+DOOR.h}:null;}
function unitAt(x,y,z){const X=x-CX,Z=z-ZF;if(Z<FZ1-.02||Z>BZ0+.02||X<0||X>N*RW)return null;for(const u of UNITS){if(y<u.y-.4||y>u.y+RH)continue;if(X>u.X0+T/2-.02&&X<u.X0+RW-T/2+.02)return u;}return null;}
function inside(x,y,z){return !!unitAt(x,y,z);}
// ---- the furniture: one list per room; positions in local building coordinates, heights from the room's floor -----------
// k: what it is (the look draws it), x/z centre, w across X, d along Z, h tall, y0 off the floor, s solid; v: this room's own touches
const hash=s=>{let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
function variety(u){const h=hash(u.id);return{bedding:BEDDING[h%BEDDING.length],curtain:CURTAINS[(h>>>4)%CURTAINS.length],art:(h>>>8)%6,wear:((h>>>12)%100)/100,clutter:(h>>>16)%3,carpet:(h>>>20)%3,ac:(h>>>24)%2};}
const cache=new Map();
function items(u){
 if(cache.has(u.id))return cache.get(u.id);const X0=u.X0,v=variety(u),out=[],I=(k,x,z,w,d,h,s=true,o={})=>{out.push({k,x:X0+x,z,w,d,h,y0:0,s,...o});};
 const R=X0+RW-T/2-X0,L=T/2;/* the room's inside edges in room coordinates: x from .1 to 3.9 */
 // the bed: head against the east wall, a faded cover, two pillows; the nightstand and lamp at the head's south side
 I('bed',3.9-.98,FZ1+2.62,1.96,1.42,.56,true,{bedding:v.bedding,head:'east'});I('headboard',3.9-.04,FZ1+2.62,.05,1.5,1.05,true);
 I('nightstand',3.9-.24,FZ1+3.62,.44,.42,.56,true);I('lamp',3.9-.24,FZ1+3.62,.24,.24,.5,false,{y0:.56,light:'warm'});I('remote',3.9-.3,FZ1+3.55,.05,.15,.02,false,{y0:.56});
 I('art',3.9-.015,FZ1+2.62,.02,.9,.6,false,{y0:1.25,art:v.art});
 // west wall: the dresser with the old television on it, facing the bed; the mirror over the dresser's north half
 I('dresser',L+.26,FZ1+2.45,.5,1.1,.78,true);I('tv',L+.27,FZ1+2.6,.44,.56,.44,false,{y0:.78});I('mirror',L+.012,FZ1+1.75,.02,.55,.75,false,{y0:1.0});I('card',L+.27,FZ1+2.1,.12,.16,.01,false,{y0:.78});
 I('waste',L+.18,FZ1+3.25,.26,.26,.32,false);
 // by the window: a small table and a chair, paper cups and the information card
 I('table',2.75,FZ1+.62,.7,.62,.72,true);I('chair',2.75,FZ1+1.22,.44,.46,.86,true,{face:'north'});I('cups',2.6,FZ1+.55,.18,.12,.1,false,{y0:.72});
 // the back east corner: the clothes rail on the back wall, the mini-fridge with the microwave on top against the east wall
 I('rail',3.15,BZ0-.32,1.25,.5,1.75,false);I('fridge',3.9-.27,PARTZ0-.05-.3,.5,.52,.86,true);I('microwave',3.9-.26,PARTZ0-.05-.3,.46,.36,.27,false,{y0:.86});
 I('towel',2.95,BZ0-.32,.3,.12,.18,false,{y0:1.45});
 // the bathroom (back west corner): the shower at the back west, the toilet against the back wall, the sink on its east wall
 I('shower',L+.47,BZ0-.6,.9,1.2,2.05,false,{curtain:v.curtain});I('showerTray',L+.47,BZ0-.6,.9,1.2,.08,true);
 I('toilet',1.45,BZ0-.33,.4,.62,.78,true);I('paper',1.05,BZ0-.12,.14,.12,.12,false,{y0:.7});
 I('sink',2.4-.24,PARTZ1+.75,.44,.5,.86,true);I('bathMirror',2.4-.012,PARTZ1+.75,.02,.5,.6,false,{y0:1.2});I('towelRail',L+1.2,PARTZ1+.03,.6,.05,.05,false,{y0:1.25});
 I('bathLight',1.3,PARTZ1+1.1,.3,.3,.04,false,{y0:RH-.05,light:'cool'});I('ceilLight',2.0,FZ1+2.4,.4,.4,.06,false,{y0:RH-.07,light:'warm'});
 // switches and sockets
 I('switch',DOOR.b+.15,FZ1+.012,.08,.012,.12,false,{y0:1.2,face:'south'});I('socket',3.9-.012,FZ1+3.9,.012,.08,.08,false,{y0:.3});I('socket',L+.012,FZ1+2.0,.012,.08,.08,false,{y0:.3});I('switch',2.4+.11,PARTZ0-.012,.08,.012,.12,false,{y0:1.2});
 // a little clutter in one of three places
 if(v.clutter===0)I('bag',L+.6,FZ1+3.9,.5,.3,.3,false);else if(v.clutter===1)I('shoes',3.2,FZ1+1.6,.3,.25,.1,false);else I('boxes',3.4,PARTZ0-.4-.3,.4,.4,.35,false,{y0:0});
 const res={items:out,variety:v};cache.set(u.id,res);return res;}
// ---- the solid pieces ----------------------------------------------------------------------------------------------
let pieceCache=null;
function pieces(){
 if(pieceCache)return pieceCache;const out=[],glass=[],lights=[],signs=[],doors=[],beds=[];let n=0;
 const P=(key,c,x0,x1,y0,y1,z0,z1,solid=true,o)=>{out.push({id:ID+':'+key,c,x0:wx(x0),x1:wx(x1),y0,y1,z0:wz(z0),z1:wz(z1),solid,...o});};
 // ---- the shell, storey by storey ----
 P('slab0',C.concrete,-.1,N*RW+.1,G,FL1,FZ0,BZ1,true,{kind:'slab',floor:true});
 for(const floor of[0,1]){const f0=floor?FL2:FL1,f1=floor?ROOF-SLAB:FL2-SLAB,tag='f'+floor;
  // the party walls (and the two end walls) across the whole depth
  for(let i=0;i<=N;i++)P(tag+'-wall'+i,C.stucco,i*RW-T/2,i*RW+T/2,f0,f1,FZ0,BZ1,true,{kind:'party',end:i===0||i===N});
  for(let i=0;i<N;i++){const X0=i*RW,u=UNITS[floor*N+i],a=X0+T/2,b=X0+RW-T/2;
   // front wall: pier, door, pier, window, pier (the door and window heads above)
   P(tag+'-front'+i+'a',C.stucco,a,X0+DOOR.a,f0,f1,FZ0,FZ1,true,{kind:'front'});P(tag+'-front'+i+'b',C.stucco,X0+DOOR.b,X0+WIN.a,f0,f1,FZ0,FZ1,true,{kind:'front'});P(tag+'-front'+i+'c',C.stucco,X0+WIN.b,b,f0,f1,FZ0,FZ1,true,{kind:'front'});
   P(tag+'-front'+i+'dh',C.stucco,X0+DOOR.a,X0+DOOR.b,f0+DOOR.h,f1,FZ0,FZ1,true,{kind:'front'});P(tag+'-front'+i+'wb',C.stucco,X0+WIN.a,X0+WIN.b,f0,f0+WIN.y0,FZ0,FZ1,true,{kind:'front'});P(tag+'-front'+i+'wh',C.stucco,X0+WIN.a,X0+WIN.b,f0+WIN.y1,f1,FZ0,FZ1,true,{kind:'front'});
   glass.push({id:ID+':'+tag+'-win'+i,x0:wx(X0+WIN.a),x1:wx(X0+WIN.b),y0:f0+WIN.y0,y1:f0+WIN.y1,z0:wz((FZ0+FZ1)/2-.01),z1:wz((FZ0+FZ1)/2+.01),axis:'z',solid:true,unit:u.id,kind:'window'});
   // the door: its own box, shut unless the room's owner (or a guest) is at it
   doors.push({id:u.id+':door',unit:u.id,x0:wx(X0+DOOR.a),x1:wx(X0+DOOR.b),y0:f0,y1:f0+DOOR.h,z0:wz(FZ0),z1:wz(FZ1)});
   // back wall with the bathroom's small high window
   P(tag+'-back'+i+'a',C.stucco,a,X0+BWIN.a,f0,f1,BZ0,BZ1,true,{kind:'back'});P(tag+'-back'+i+'b',C.stucco,X0+BWIN.b,b,f0,f1,BZ0,BZ1,true,{kind:'back'});
   P(tag+'-back'+i+'wb',C.stucco,X0+BWIN.a,X0+BWIN.b,f0,f0+BWIN.y0,BZ0,BZ1,true,{kind:'back'});P(tag+'-back'+i+'wh',C.stucco,X0+BWIN.a,X0+BWIN.b,f0+BWIN.y1,f1,BZ0,BZ1,true,{kind:'back'});
   glass.push({id:ID+':'+tag+'-bwin'+i,x0:wx(X0+BWIN.a),x1:wx(X0+BWIN.b),y0:f0+BWIN.y0,y1:f0+BWIN.y1,z0:wz((BZ0+BZ1)/2-.01),z1:wz((BZ0+BZ1)/2+.01),axis:'z',solid:true,unit:u.id,kind:'frosted'});
   // the bathroom's walls: its front wall with a 0.75 m doorway, and its east wall
   const bd=BATH.door;P(tag+'-bathF'+i+'a',C.bathWall,a,X0+bd.a,f0,f1,PARTZ0,PARTZ1,true,{kind:'part',unit:u.id});P(tag+'-bathF'+i+'b',C.bathWall,X0+bd.b,X0+BATH.wall.x1,f0,f1,PARTZ0,PARTZ1,true,{kind:'part',unit:u.id});
   P(tag+'-bathF'+i+'h',C.bathWall,X0+bd.a,X0+bd.b,f0+bd.h,f1,PARTZ0,PARTZ1,true,{kind:'part',unit:u.id});P(tag+'-bathE'+i,C.bathWall,X0+BATH.wall.x0,X0+BATH.wall.x1,f0,f1,PARTZ1,BZ0,true,{kind:'part',unit:u.id});
   // the furniture that stands in the way
   for(const it of items(u).items){if(!it.s)continue;const y0=f0+(it.y0||0);P(tag+'-'+i+'-'+it.k+(n++),C.wood,it.x-it.w/2,it.x+it.w/2,y0,y0+it.h,it.z-it.d/2,it.z+it.d/2,true,{kind:'hidden',unit:u.id});}
   // the bed you can sleep in (the top of the cover)
   beds.push({id:ID+':bed-'+u.num,unit:u.id,x:wx(X0+3.9-.98),y:f0+.56,z:wz(FZ1+2.62),yaw:-Math.PI/2,half:.98});
   // lights: the ceiling light and the bedside lamp (warm), the bathroom light (cool), the door light outside
   lights.push({id:ID+':ceil-'+u.num,unit:u.id,kind:'ceiling',warm:true,x:wx(X0+2.0),y:f0+RH-.05,z:wz(FZ1+2.4)},{id:ID+':lamp-'+u.num,unit:u.id,kind:'lamp',warm:true,x:wx(X0+3.9-.24),y:f0+.56+.42,z:wz(FZ1+3.62)},
    {id:ID+':bath-'+u.num,unit:u.id,kind:'bath',warm:false,x:wx(X0+1.3),y:f0+RH-.05,z:wz(PARTZ1+1.1)},{id:ID+':porch-'+u.num,unit:u.id,kind:'porch',warm:true,x:wx(X0+DOOR.b+.22),y:f0+2.35,z:wz(FZ0-.08)});
   // the room number by the door
   signs.push({id:ID+':no-'+u.num,text:String(u.num),x:wx(X0+DOOR.b+.22),y:f0+1.75,z:wz(FZ0-.012),w:.26,h:.14,ry:Math.PI,kind:'number'});}
  // the floor above / the roof
  P(tag+'-ceil',C.concrete,-.1,N*RW+.1,f1,f1+SLAB,FZ0,BZ1,true,{kind:floor?'roof':'slab',floor:true});}
 // ---- the walkway, the balcony, the posts, the railing, the overhang, the parapet ----
 P('walkway',C.concrete,-6.4,RAMP.x0,G,FL1,WALK0,FZ0,true,{kind:'walkway',floor:true});
 P('balcony',C.concrete,LAND.x0,N*RW+.1,FL2-SLAB,FL2,0,FZ0,true,{kind:'balcony',floor:true});
 P('overhang',C.roof,LAND.x0-.1,N*RW+.2,ROOF-SLAB,ROOF,-.2,FZ0,true,{kind:'overhang',floor:true});
 for(const X of[LAND.x0,...Array.from({length:N+1},(_,i)=>i*RW)]){P('postL'+X,C.post,X-.075,X+.075,FL1,FL2-SLAB,.04,.19,true,{kind:'post'});P('postU'+X,C.post,X-.075,X+.075,FL2,ROOF-SLAB,.04,.19,true,{kind:'post'});}
 P('railFront',C.rail,LAND.x0,N*RW+.1,FL2,FL2+1.05,.0,.06,true,{kind:'rail'});P('railEast',C.rail,N*RW+.04,N*RW+.1,FL2,FL2+1.05,.06,FZ0,true,{kind:'rail'});
 P('railLandA',C.rail,LAND.x0-.06,LAND.x0,FL2,FL2+1.05,0,STAIR.z0,true,{kind:'rail'});P('railLandB',C.rail,LAND.x0-.06,LAND.x0,FL2,FL2+1.05,STAIR.z1,FZ0,true,{kind:'rail'});
 for(const[k,x0,x1,z0,z1]of[['N',LAND.x0-.1,N*RW+.2,-.2,0],['S',-.1,N*RW+.1,BZ1-.15,BZ1],['W',-.1,.05,FZ0,BZ1],['E',N*RW-.05,N*RW+.1,FZ0,BZ1]])P('parapet'+k,C.stucco,x0,x1,ROOF,PARA,z0,z1,true,{kind:'parapet'});
 // ---- the stair: steps (marked as stairs: you walk up the smooth line, see stairHeight), stringers and handrails ----
 const run=(STAIR.x1-STAIR.x0)/STAIR.steps;for(let k=0;k<STAIR.steps;k++){const top=FL1+(k+1)*ST/STAIR.steps,x0=STAIR.x0+k*run,x1=x0+run;/* the lowest step is drawn but not solid: you walk onto the smooth line from it */P('step'+k,C.concrete,x0,x1,FL1,top,STAIR.z0,STAIR.z1,k>0,{kind:'step',floor:true,stair:true,motelStair:true,top});
  for(const[s,z0,z1]of[['N',STAIR.z0-.05,STAIR.z0],['S',STAIR.z1,STAIR.z1+.05]])P('stairRail'+s+k,C.rail,x0,x1,top,top+.95,z0,z1,true,{kind:'stairRail'});}
 P('landing',C.concrete,LAND.x0,LAND.x1-.1,FL2-SLAB,FL2,0,FZ0,true,{kind:'landing',floor:true});
 // ---- in the car park: the dumpster pen, the vending machine, the planters, the lamp posts, the sign pole ----
 for(const[k,x0,x1,z0,z1]of[['W',22.8,23.0,3.0,7.0],['E',26.2,26.4,3.0,7.0],['S',22.8,26.4,6.8,7.0]])P('pen'+k,C.block,x0,x1,G,G+1.6,z0,z1,true,{kind:'pen'});
 P('dumpster',C.dumpster,23.4,25.8,G,G+1.25,4.6,6.4,true,{kind:'dumpster'});
 P('vending',C.vending,-1.35,-.55,FL1,FL1+1.85,1.0,1.72,true,{kind:'vending'});
 for(const[k,x]of[['W',-7.6],['E',25.6]])P('planter'+k,C.planter,x-.6,x+.6,G,G+.55,-11.8,-10.6,true,{kind:'planter'});
 for(const[k,x]of[['A',2.0],['B',16.0]])P('lampPost'+k,C.post,x-.09,x+.09,G,G+6.2,-11.95,-11.77,true,{kind:'lampPost'});
 P('signPole',C.post,23.9,24.15,G,G+6.6,-11.95,-11.7,true,{kind:'signPole'});
 signs.push({id:ID+':sign',text:'SUNDOWNER',sub:'MOTEL',x:wx(24.02),y:G+5.6,z:wz(-11.82),w:3.4,h:1.6,ry:Math.PI,kind:'pole'});
 for(const[k,x]of[['A',2.0],['B',16.0]])lights.push({id:ID+':lot'+k,kind:'lot',warm:true,x:wx(x+.45),y:G+6.05,z:wz(-11.86)});
 lights.push({id:ID+':vend',kind:'vend',warm:false,x:wx(-.95),y:FL1+1.2,z:wz(.95)});
 pieceCache={pieces:out,glass,lights,signs,doors,beds};return pieceCache;}
// ---- the car park --------------------------------------------------------------------------------------------------
// twelve bays facing the walkway: first the accessible one by the ramp (kept free: the first bay of every car park is),
// then the ten for the rooms, west to east, then the visitor's
function bays(){const z=+(LOT.z1-LOT.bayDepth/2).toFixed(2),out=[{x:+wx(22.5).toFixed(2),z:+wz(z).toFixed(2),w:3.6,kind:'accessible'}];
 for(let i=0;i<10;i++)out.push({x:+wx(-6.6+i*2.6).toFixed(2),z:+wz(z).toFixed(2),w:2.6,kind:'room',room:[101,102,103,104,105,201,202,203,204,205][i]});
 out.push({x:+wx(19.4).toFixed(2),z:+wz(z).toFixed(2),w:2.6,kind:'visitor'});return out;}
function lots(){return[{id:LOT.id,place:LOT.place,x0:wx(LOT.x0),x1:wx(LOT.x1),z0:wz(LOT.z0),z1:wz(LOT.z1),y:LOT.y,bayDepth:LOT.bayDepth,dir:LOT.dir,bays:bays()}];}
// ---- the stair and ramp heights (the smooth line you walk on) ------------------------------------------------------------
function stairHeight(x,z,nearY){const X=x-CX,Z=z-ZF;
 if(Z>STAIR.z0-.1&&Z<STAIR.z1+.1&&X>STAIR.x0-.5&&X<STAIR.x1+.5){const y=FL1+Math.min(ST,Math.max(0,(X-STAIR.x0)/(STAIR.x1-STAIR.x0)*ST));return y<=nearY+.6?y:null;}
 if(Z>RAMP.z0&&Z<RAMP.z1&&X>RAMP.x0-.05&&X<RAMP.x1){const y=FL1-(FL1-G)*Math.min(1,Math.max(0,(X-RAMP.x0)/(RAMP.x1-RAMP.x0)));return y<=nearY+.6?y:null;}
 return null;}
// ---- placing it in the world ---------------------------------------------------------------------------------------------
function install(world,api){
 if(world.motel)return world.motel;const {box,removeBox}=api;const svc=new Set((world.services||[]).map(s=>s.id)),removed=[];
 const over=b=>b.x+(b.w||0)/2>PLOT.x0+.5&&b.x-(b.w||0)/2<PLOT.x1-.5&&b.z+(b.d||0)/2>PLOT.z0+.5&&b.z-(b.d||0)/2<PLOT.z1-.5;
 for(let i=world.buildings.length-1;i>=0;i--){const b=world.buildings[i];if(b.interior||b.customHome||b.apartment||b.house||svc.has(b.id)||!over(b))continue;
  for(const c of world.colliders.filter(c=>c.id===b.id||String(c.id).startsWith(b.id+':')||c.buildingId===b.id))removeBox(c);world.buildings.splice(i,1);removed.push(b.id);}
 for(let i=world.props.length-1;i>=0;i--){const p=world.props[i];if(String(p.id).startsWith('destructible-')||p.x<PLOT.x0||p.x>PLOT.x1||p.z<PLOT.z0||p.z>PLOT.z1)continue;
  for(const c of world.colliders.filter(c=>c.id===p.id||(p.collisionIds||[]).includes(c.id)))removeBox(c);world.props.splice(i,1);}
 const k=pieces(),drawn=!!root.CityMotelLook?.ownsParts;
 for(const q of k.pieces){const w=q.x1-q.x0,h=q.y1-q.y0,d=q.z1-q.z0,x=(q.x0+q.x1)/2,z=(q.z0+q.z1)/2;
  if(!drawn&&q.kind!=='hidden'&&world.facilityParts)world.facilityParts.push({id:q.id,color:q.c,x,y:(q.y0+q.y1)/2,z,w,h,d});
  if(q.solid)box(q.id,x,q.y0,z,w,h,d,'masonry',{facility:true,architecturePart:true,buildingId:ID,motel:true,floor:!!q.floor||h<.4,roofSupport:!!q.floor||h<.4,...(q.stair?{stair:true,motelStair:true}:{})});}
 for(const g of k.glass)if(g.solid)box(g.id,(g.x0+g.x1)/2,g.y0,(g.z0+g.z1)/2,g.x1-g.x0,g.y1-g.y0,g.z1-g.z0,'glass',{architecturePart:true,buildingId:ID,motel:true});
 const doorBoxes=new Map();for(const d of k.doors){const b=box(d.id,(d.x0+d.x1)/2,d.y0,(d.z0+d.z1)/2,d.x1-d.x0,d.y1-d.y0,d.z1-d.z0,'wood',{door:true,motelDoor:true,unit:d.unit,buildingId:ID,motel:true});if(b)doorBoxes.set(d.unit,b);}
 world.motelStairs={stairHeight};
 /* the car park's tarmac (a drivable surface, as the island makes them) and the building, for the map and the rest of the City */
 if(api.surface)api.surface(LOT.id,[{x:wx((LOT.x0+LOT.x1)/2),y:LOT.y,z:wz(LOT.z0)},{x:wx((LOT.x0+LOT.x1)/2),y:LOT.y,z:wz(LOT.z1)}],LOT.x1-LOT.x0,'#4a4a4c');
 const district=api.districtAt?.(wx(10),wz(4))?.id||null,b={id:ID,name:NAME,x:wx(N*RW/2),y:G,z:wz((FZ0+BZ1)/2),w:N*RW+.2,d:BZ1-FZ0,h:PARA-G,roofY:ROOF,style:'motel',customHome:true,motel:true,interior:false,district,lot:LOT.id};world.buildings.push(b);
 const motel={id:ID,name:NAME,short:SHORT,price:PRICE,x:wx(10),z:wz(4),plot:PLOT,units:UNITS.map(u=>u.id),removed,doorBoxes,
  /* a door shut to everyone (closed = solid) until the game or host opens it for whoever may enter */setDoor(unit,open){const b=doorBoxes.get(unit)||world.colliders.find(c=>c.id===unit+':door');if(b)b.enabled=!open;return!!b;}};
 world.motel=motel;return motel;}
// ---- ownership helpers shared by the game and the host (alone: profile.apartments.motel) ------------------------------------
function owns(profile,id){return!!profile?.apartments?.motel?.includes?.(id);}
function owned(profile){return(profile?.apartments?.motel||[]).filter(id=>byId[id]);}
/* buying alone: the money once through the profile's own transactions (sim.commit), then the room */
function buy(sim,id){const u=parseUnit(id),p=sim?.profile;if(!u||!p)return{ok:false,message:'There is no such room.'};p.apartments??={units:[],houses:[],villas:[]};p.apartments.motel??=[];
 if(p.apartments.motel.includes(u.id))return{ok:false,message:'Room '+u.num+' is already yours.'};if(!(p.wallet>=PRICE))return{ok:false,message:'You need $'+PRICE.toLocaleString('en-US')+' for this room.'};
 if(!sim.commit('motel:'+u.id,-PRICE,'Bought '+SHORT+' room '+u.num))return{ok:false,message:'The payment did not go through.'};p.apartments.motel.push(u.id);sim.dirty=true;return{ok:true,unit:u.id,message:'Room '+u.num+' at the '+SHORT+' is yours.'};}
function describe(id){const u=parseUnit(id);if(!u)return'';return(u.floor?'Upstairs, its door on the balcony':'Ground floor, its door on the covered walkway')+'. A double bed, a dresser with an old TV, a table by the window, a mini-fridge and microwave, a clothes rail and its own bathroom with a shower.';}
return{ID,NAME,SHORT,PRICE,CX,ZF,G,FL1,FL2,ST,RH,ROOF,RW,N,FZ0,FZ1,BZ0,BZ1,PARTZ0,PARTZ1,DOOR,WIN,BWIN,BATH,STAIR,RAMP,LAND,LOT,PLOT,C,
 UNITS,byId,parseUnit,roomOf,roomBox,frontDoor,arrival,doorBox,unitAt,inside,items,variety,pieces,bays,lots,stairHeight,install,owns,owned,buy,describe,wx,wz};
});
/* PLATDO City: the inside of the four clothing stores (V16.1). Shared by the game and the multiplayer host (the host
 * copy is server/platdo-city/src/shops-interior.js, the same file).
 * Each store is 27 m across and 25 m deep with its door in the middle of the front (+z). This file says where every
 * fixture stands, in the store's own coordinates (x across, z toward the door, metres from the middle, the floor at 0):
 * the checkout counter facing the door (where the shop opens, as before), shelving and racks along the walls and on the
 * floor, display tables, glass cases, mannequins in the front windows, fitting rooms at the back and, in front of them, a
 * low round platform before a tall mirror: the fitting spot, where your character stands while you try clothes on.
 * world.js turns the solid ones into world boxes (so they are solid online too); city-shops-look.js draws them all.
 * Every store has its own fixtures and look: Platdo Basics (bright, navy and orange), Drip District (dark streetwear,
 * neon, a sneaker wall), Platdo Luxury (marble, gold rails, glass cases) and Oddball Outfitters (costumes, colour). */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.CityShopsInterior=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
// the inner faces of the walls: x = ±IX, back z = -IZ, front z = +IZ (the front holds the door and the windows)
const IX=13.27,IZ=12.27;
// a fixture: type, x, z, r (0..3: its front faces +z, +x, -z, -x), w across its front, d front to back, h, solid
const F=(t,x,z,r,w,d,h,s=true,extra)=>({t,x,z,r,w,d,h,s,...extra});
// against the left wall (front faces +x), the right wall (front faces -x), the back wall (front faces +z)
const left=(t,z0,z1,d,h,extra)=>F(t,-IX+d/2,(z0+z1)/2,1,z1-z0,d,h,true,extra),right=(t,z0,z1,d,h,extra)=>F(t,IX-d/2,(z0+z1)/2,3,z1-z0,d,h,true,extra);
// what every store has: the counter, the display behind it, the fitting rooms, the platform and mirror, the window mannequins
function common(extraWindow){return[
 F('counter',0,2.7,0,6.4,1.45,1.05),F('backdisplay',0,-.35,0,5.6,.5,1.6),
 F('platform',0,-8.6,0,2.6,2.6,.08,false),F('mirror',0,-IZ+.05,0,5.0,.1,2.75,false),
 ...[-1,1].map(s=>F('cubicles',s*5.5,-IZ+1.3,0,4.2,2.6,2.4,true,{side:s})),
 ...[-1,1].map(s=>F('ottoman',s*2.9,-8.4,0,.8,.8,.45)),
 F('rug',0,9.4,0,3.2,4.2,.02,false),
 ...[-10.6,-8.3,...(extraWindow||[10.6])].map((x,i)=>F('mannequin',x,10.7,0,.7,.7,.18,true,{n:i}))];}
/* V17.3: Field Supply, the gun store: a glass gun counter where the shop opens, a wall of long guns along the back,
 * ammunition shelving down the left wall, armour on the right (vests on stands), glass cases of sidearms, compacts and
 * explosives (sticky bombs and grenades), crates and a mat at the door. No fitting rooms. */
const EQUIPMENT=[
 F('guncounter',0,2.7,0,7,1.5,1.05),F('gunwall',0,-IZ+.2,0,16,.36,2.8),
 left('ammoshelf',-9.5,-1.5,.55,2.3),left('ammoshelf',.5,8.5,.55,2.3),right('vestwall',-9.5,-2,.36,2.4),
 F('guncase',-7,5.4,0,2.6,1.1,1.0,true,{goods:'pistols'}),F('guncase',7,5.4,0,2.6,1.1,1.0,true,{goods:'explosives'}),F('guncase',0,-5.6,0,3.2,1.1,1.0,true,{goods:'compact'}),
 ...[0,1,2].map(i=>F('mannequin',11.6,1.4+i*2.3,3,.7,.7,.18,true,{n:i,vest:i})),
 F('crates',10.7,10.5,0,2.2,.9,.9),F('crates',-10.6,10.5,0,2.2,.9,.9),F('runner',0,9.6,0,2.4,4.2,.02,false)];
const PLANS={equipment:EQUIPMENT,
 clothing:[...common([8.3,10.6]),
  left('shelfwall',-7,.5,.55,2.4,{goods:'tees'}),left('shelfwall',1.5,9,.55,2.4,{goods:'denim'}),
  right('shoewall',-7,.5,.5,2.4),right('capwall',1.5,9,.35,2.4),
  F('rackround',-7.6,6.4,0,1.5,1.5,1.55,true,{goods:'tees'}),F('rackround',-9.9,3.4,0,1.5,1.5,1.55,true,{goods:'shirts'}),
  F('table',7.6,6.6,0,2.2,1.1,.82,true,{goods:'folded'}),F('table',9.8,3.6,1,1.8,1.0,.72,true,{goods:'folded'}),
  F('rackline',-8,-3,0,3.2,.62,1.6,true,{goods:'hoodies'}),F('rackline',-8,-6,0,3.2,.62,1.6,true,{goods:'jackets'}),
  F('table',8,-3.4,0,2.0,1.0,.55,true,{goods:'shoes'}),F('bench',8,-5.6,0,2.0,.5,.45),
  F('plant',-12.5,11.4,0,.7,.7,1.6),F('plant',12.5,11.4,0,.7,.7,1.6)],
 'clothing-drip':[...common([10.6]),
  left('shelfwall',-7,.5,.55,2.4,{goods:'hoodies'}),left('capwall',1.5,9,.35,2.4),
  right('shoewall',-7,9,.5,2.4,{lit:true}),
  F('rackline',-8,7,1,3.4,.62,1.65,true,{goods:'street',pipe:true}),F('rackline',-5.2,7,1,3.4,.62,1.65,true,{goods:'tees',pipe:true}),
  F('case',7.8,6.6,0,2.4,1.2,1.0,true,{goods:'sneakers'}),F('crates',10.4,3.6,1,1.8,.9,.9),
  F('rackline',-8,-3.6,0,3.4,.62,1.65,true,{goods:'jackets',pipe:true}),F('table',8,-3.6,0,2.2,1.1,.8,true,{goods:'folded'}),
  F('crates',8,-6.1,0,2.0,.7,.45),F('plant',-12.5,11.4,0,.7,.7,1.4)],
 'clothing-luxury':[...common([10.6]),
  left('railwall',-7,.5,.55,2.4,{goods:'luxe'}),left('railwall',1.5,9,.55,2.4,{goods:'coats'}),
  right('nichewall',-7,9,.45,2.6),
  F('case',-7.6,6.6,0,2.0,1.0,.95,true,{goods:'jewel'}),F('case',7.6,6.6,0,2.0,1.0,.95,true,{goods:'bags'}),
  F('sofa',-8.6,-4.6,1,2.4,.95,.82),F('ottoman',-6.4,-4.6,0,.9,.9,.45,true,{round:true}),
  F('rackline',8,-4,0,3.0,.62,1.6,true,{goods:'luxe',gold:true}),
  F('runner',0,7.6,0,2.4,7.4,.02,false),F('runner',0,-4.4,0,2.4,5.2,.02,false),
  F('chandelier',0,7.2,0,1.6,1.6,1.0,false),F('chandelier',0,-4.2,0,1.6,1.6,1.0,false),
  F('plant',-12.4,11.3,0,.8,.8,1.9),F('plant',12.4,11.3,0,.8,.8,1.9)],
 'clothing-oddball':[...common([10.6]),
  left('railwall',-7,9,.55,2.4,{goods:'costume'}),
  right('hatwall',1.5,9,.35,2.4),right('shelfwall',-7,.5,.55,2.4,{goods:'props'}),
  F('chest',-8,6.6,0,1.6,1.0,.9),F('hattree',-10.4,3.4,0,.9,.9,2.2),
  F('rackround',8,6.6,0,1.6,1.6,1.7,true,{goods:'costume',spiral:true}),
  F('mannequin',10.6,3.4,3,.7,.7,.18,true,{n:3,costume:true}),F('mannequin',6.2,3.8,3,.7,.7,.18,true,{n:4,costume:true}),
  F('wardrobe',-8.8,-4.6,1,1.6,.75,2.2),F('rackline',8,-3.6,0,3.2,.62,1.6,true,{goods:'costume'}),
  F('plant',12.5,11.4,0,.7,.7,1.5)]};
// the fitting spot (on the platform, facing the door) and how the store looks
const FIT={x:0,z:-8.6,yaw:0};
const THEMES={
 clothing:{floor:'oakPale',wall:'#f4f2ee',accent:'#1f3a68',accent2:'#f26a2e',fixture:'#f4f2ee',wood:'#d9bf98',metal:'#2b2f36',ceiling:'#fbfaf8',curtain:'#f26a2e',light:'#fff6e6'},
 'clothing-drip':{floor:'concrete',wall:'#26282c',accent:'#2fd3d0',accent2:'#ff3fa4',fixture:'#1b1d20',wood:'#8a6a4a',metal:'#17181b',ceiling:'#1c1d20',curtain:'#2fd3d0',light:'#e8fbff'},
 'clothing-luxury':{floor:'marbleW',wall:'#efe6d6',accent:'#c9a25e',accent2:'#5a2a32',fixture:'#3a2a20',wood:'#5e3f2a',metal:'#c9a25e',ceiling:'#f6efe2',curtain:'#5a2a32',light:'#fff1d6'},
 equipment:{floor:'concrete',wall:'#3b4045',accent:'#f08a24',accent2:'#d9d4c4',fixture:'#2a2f33',wood:'#6b5a44',metal:'#1d2023',ceiling:'#2b2e32',curtain:'#3b4045',light:'#fff4e0'},
 'clothing-oddball':{floor:'checker',wall:'#f6e7f2',accent:'#b77baf',accent2:'#f5c542',fixture:'#7a4b8a',wood:'#a0663c',metal:'#3c2d48',ceiling:'#fff8fb',curtain:'#7a4b8a',light:'#fff2e2'}};
function has(id){return!!PLANS[id];}
function fixtures(id){return(PLANS[id]||[]).map(f=>({...f}));}
// the solid box of a fixture, in store coordinates: [x0,z0,x1,z1,h]; the fitting rooms are three thin walls each side
function solidsOf(f){if(!f.s)return[];
 if(f.t==='cubicles'){const s=f.side,x0=f.x-f.w/2,z0=f.z-f.d/2,z1=f.z+f.d/2;return[0,.5,1].map(k=>{const x=x0+f.w*k;return[x-.05,z0,x+.05,z1,f.h];});}
 if(f.t==='counter'){const hw=f.w/2,hd=f.d/2;return[[f.x-hw,f.z-hd,f.x+hw,f.z+hd,f.h]];}
 const across=f.r%2===1,hw=(across?f.d:f.w)/2,hd=(across?f.w:f.d)/2;return[[f.x-hw,f.z-hd,f.x+hw,f.z+hd,f.t==='mannequin'?2.0:f.h]];}
// [key, centre x, centre z, w, h, d] for world boxes standing on the floor
function solids(id){const out=[];fixtures(id).forEach((f,i)=>solidsOf(f).forEach((q,j)=>out.push([f.t+i+(j?'-'+j:''),(q[0]+q[2])/2,(q[1]+q[3])/2,q[2]-q[0],q[4],q[3]-q[1]])));return out;}
function fitting(id){return has(id)&&id!=='equipment'?{...FIT}:null;}
function theme(id){return THEMES[id]||THEMES.clothing;}
return{IX,IZ,has,fixtures,solids,solidsOf,fitting,theme,PLANS,THEMES};
});
