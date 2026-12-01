
/* PLATDO City vehicle dealerships (V13.1). The same file in the game and on the multiplayer host
 * (server/platdo-city/src/dealers.js), so both build the same places and decide the same purchases.
 * - SHOPS: Metro Motors, Apex Exotics and Volt & Velocity, and Harborline Marina, which replaces the old marina on the west inlet.
 *   V13.9: the three showrooms stand in the city on Motor Row (CITY_ROW, a street off West Circuit by the inlet) and Skyward's
 *   by Northpoint Airport. V14.0: the three car yards are in the city too, one behind another in the field north of Airfield
 *   Road beside Motor Row (each shop's depot), each with its own lane down to Airfield Road; Skyward's yard was already on
 *   Airfield Road by the hangars. Old Northhaven has nothing of the dealerships left.
 *   (Skyward Aviation comes with the hangars.) Every vehicle in the game is sold by exactly one shop.
 * - Each shop: a showroom you walk into, a salesperson at a desk, display vehicles (look only, never yours),
 *   customer parking, and a yard with a parking space for every delivery team.
 * - buy(): the only way to buy a vehicle now. It checks you are at the salesperson, the price, your money and
 *   that you do not own it yet, then pays once (the existing LINK ledger, keyed by the purchase token, so a retry
 *   or a double click can never pay twice), adds the vehicle to your garage marked "awaiting delivery", and puts
 *   it in your delivery queue. The delivery itself is in dealer-fleet.js.
 * - The look of the buildings, displays and signs is in city-dealers-look.js (game only). */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.CityDealers=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){'use strict';
const need=(name,file)=>root[name]||(typeof require==='function'?require(file):null);
/* the delivery yards' street (it was Motor Row until V13.9), and Motor Row itself, in the city since V13.9 */
const ROW={name:'Fleet Yard Road',z:-659,x0:-620,x1:-260,width:14,front:-696};
const CITY_ROW={name:'Motor Row',z:460,x0:-823,x1:-620,width:14};
/* V14.0: the street the car yards' lanes come out on (the same road as hangars.js ROAD) */
const AIRFIELD={name:'Airfield Road',z:345,x0:-823,x1:-620,width:14};
const FLEET_MAX=30;
/* how many delivery teams each shop keeps: one for every player a room can hold (the host's own setting) */
const FLEET_DEFAULT=8;
const SHOPS=[
 {id:'dealer-metro',key:'metro',name:'Metro Motors',kind:'row',site:{street:CITY_ROW,x:-652.5,w:42,park:16},depot:{street:AIRFIELD,x:-691,w:60,front:322,d:2},x:-332,w:46,d:26,h:7.6,tractor:'workhorse',carrier:'car',paint:0x1f5fbf,colors:{main:'#1f5fbf',light:'#eef2f6',mid:'#c9d2dc',dark:'#2a3442'},
  blurb:'Everyday cars, vans and work trucks for the city.',
  stock:['pebble','metro','longshore','vela','brute','solace','ridge','workhorse','scrambler','sunrunner','parcel','haul','beacon','sentinel','mercy','dart','arcadia','bavaro-m3','mazuka-rx7','hondai-civic',/* V18.2: Puper's work car, for Drive for Puper */'puper-4'],inside:['bavaro-m3','hondai-civic','solace','metro']},
 {id:'dealer-apex',key:'apex',name:'Apex Exotics',kind:'row',site:{street:CITY_ROW,x:-714.5,w:38,park:16},depot:{street:AIRFIELD,x:-687,w:68,front:230.5,d:2},x:-446,w:40,d:26,h:7.6,tractor:'workhorse',carrier:'car',paint:0x18191b,colors:{main:'#c9a24a',light:'#2b2c30',mid:'#3a3b40',dark:'#111214'},
  blurb:'Luxury, sports and super cars.',
  stock:['apex','halcyon','vesper','razor','spectre','aurora','ferrano-f40','monarch','nissora-gtr','porse-912','toyada-supra','meridian-g63'],inside:['spectre','ferrano-f40','aurora','vesper']},
 {id:'dealer-volt',key:'volt',name:'Volt & Velocity',kind:'row',site:{street:CITY_ROW,x:-772.5,w:34,park:16},depot:{street:AIRFIELD,x:-683,w:76,front:139,d:2},x:-556,w:36,d:24,h:7,tractor:'haul',carrier:'box',paint:0x2b2f33,colors:{main:'#b6f24a',light:'#f4f6f2',mid:'#3a3f44',dark:'#1f2326'},
  blurb:'Motorcycles, scooters, e-bikes and bicycles.',
  stock:['comet-r','skipper','kestrel-s','volt-rs','trailfox','tootio_sol_1','sir_ron_buzz_x','stork_vargle_mx','souper_74_rx','r2r_ripster','razzler','curb-bmx','ridge-trail','aero-road'],inside:['tootio_sol_1','sir_ron_buzz_x','stork_vargle_mx','souper_74_rx','r2r_ripster','razzler','curb-bmx','ridge-trail','aero-road']},
 {id:'marina',key:'harborline',name:'Harborline Marina',kind:'marina',x:-647,z:641,w:26,d:22,h:7,tractor:'workhorse',carrier:'boat',paint:0x14365a,colors:{main:'#14365a',light:'#f5f8fa',mid:'#1e8a8c',dark:'#0d2238',wood:'#a8784a'},
  blurb:'Boats and watercraft, launched for you at our ramp.',
  stock:['puddle','marlin','trawler','sundrift','breaker-rib','manta-cat','wave-dart','surge-x'],inside:[]},
 /* V13.2: at the personal hangars, on Airfield Road (Exchange Avenue continued west); its trucks only use the airfield's
  * own wide roads, because a plane's wings (up to 16.2 m) do not fit the city streets */
 {id:'dealer-skyward',key:'skyward',name:'Skyward Aviation',kind:'row',/* V13.9: the showroom by Northpoint Airport, its aircraft on a display field across the road */site:{street:{name:'Airport Forecourt',z:-1159,width:12},x:375,w:44,lot:11,park:16,planes:[[110,-1128,Math.PI],[150,-1128,Math.PI],[190,-1128,Math.PI],[230,-1128,Math.PI],[270,-1128,Math.PI],[310,-1128,Math.PI]]},street:{name:'Airfield Road',z:345,x0:-823,x1:-620,width:14,front:308},x:-760,w:44,d:26,h:8,tractor:'haul',carrier:'plane',paint:0x3a8fd6,pitch:5.2,laneGap:6,colors:{main:'#3a8fd6',light:'#f5f8fb',mid:'#c9d2dc',dark:'#24384c'},
  blurb:'Planes and helicopters, delivered to your own hangar.',
  stock:['skylark','wren','courier-twin','atlas-prop','lumen-jet','scout','lift'],inside:['scout']}
];
const byId=Object.fromEntries(SHOPS.map(s=>[s.id,s]));
const shopOfType={};for(const s of SHOPS)for(const t of s.stock)shopOfType[t]=s.id;
/* the trailers the teams pull (delivery equipment only: never sold, never driven by players) */
const TRAILERS={car:{length:8.4,width:2.5,deck:.62,hitch:.9,axle:-1.4},boat:{length:10.6,width:2.6,deck:.55,hitch:1.0,axle:-1.2},/* V13.2: a long low trailer for planes and helicopters */plane:{length:14,width:3.4,deck:.55,hitch:1.0,axle:-2.2}};
const trailerOf=shop=>shop.carrier==='box'?null:TRAILERS[shop.carrier]||TRAILERS.car;
const rigLength=shop=>{const V=need('CityVehicles','./vehicles.js'),t=V.byId[shop.tractor]?.dimensions?.length||5.1,tr=trailerOf(shop);return tr?t+tr.length+.6:t;};
// ---- where everything stands ---------------------------------------------------------------------------------------
/* The delivery yards: the rigs (truck, or truck and trailer) stand side by side in rows, each row with a 13 m aisle in
 * front of it, so a loaded rig drives out forwards and comes back by passing its own marked space and reversing into it,
 * trailer first. A lane beside the yard joins every aisle to its street (Airfield Road since V14.0; at the marina, the launch ramp).
 * The row yards' rigs face south, towards that street; the marina's lie south of the office
 * and face north. Each team's driver waits by the drivers' hut when the team is free. */
const PITCH=4.2,AISLE=13,DEPART=10.5,ARRIVE=6.5,TURN=6,BACKIN=6.5;
function layout(shop){
 if(shop._layout)return shop._layout;const out={},V=need('CityVehicles','./vehicles.js'),tl=V.byId[shop.tractor]?.dimensions?.length||5.1,L=rigLength(shop);
 out.tractorLength=tl;out.rigLength=L;out.carrier=shop.carrier;
 if(shop.kind==='row'){
  /* V13.9: a shop with a site has its showroom, display lot, customer car park, signs and salesperson there (in the city,
   * or for Skyward by Northpoint Airport); its delivery yard, lane and drivers' hut stay where the shop first stood (the
   * depot: Fleet Yard Road, or Airfield Road for Skyward). x, w, front, back are the depot's; sx, sw, sfront, sback the
   * showroom's (the same when there is no site). */
  /* V14.0: a shop's own depot (street, x, w, front, d) places its yard; without one, where the shop first stood */
  const DP=shop.depot||null,R=DP?DP.street:(shop.street||ROW),front=DP?DP.front:R.front,dd=DP?(DP.d??shop.d):shop.d,back=front-dd,zc=front-dd/2,x=DP?DP.x:shop.x,w=DP?DP.w:shop.w,gap=shop.laneGap||3;
  const S0=shop.site||null,SR=S0?S0.street:R,sx=S0?S0.x:x,sw=S0?(S0.w||w):w,sfront=S0?SR.z-SR.width/2-2.8-(S0.lot??16)-1.2:front,sback=sfront-shop.d,szc=sfront-shop.d/2,park=S0?(S0.park??24):24;
  const lane={x0:x+w/2+gap,x1:x+w/2+gap+8},laneX=(lane.x0+lane.x1)/2,laneOut=laneX-2,laneIn=laneX+2;
  const cols=[];for(let cx=x-w/2+9;cx<=laneOut-TURN-1.5;cx+=shop.pitch||PITCH)cols.push(+cx.toFixed(2));
  const perRow=cols.length,rows=Math.ceil(FLEET_MAX/perRow),nose=r=>back-19-r*(L+AISLE);
  Object.assign(out,{front:sfront,back:sback,zc:szc,x:sx,w:sw,dir:1,cols,perRow,rows,nose,laneX,laneOut,laneIn,depot:{x,w,front,back,zc},site:!!S0,
   showroom:{x0:sx-sw/2,x1:sx+sw/2,z0:sback,z1:sfront},
   lot:{x0:sx-sw/2,x1:sx+sw/2,z0:sfront+1.2,z1:SR.z-SR.width/2-2.8},street:R,siteStreet:SR,
   parking:shop.carrier==='plane'&&!S0?{x0:lane.x1+3,x1:lane.x1+76,z0:back+2,z1:back+26}:{x0:sx-sw/2-park-2,x1:sx-sw/2-2,z0:sback+2,z1:SR.z-SR.width/2-2.8},
   desk:{x:sx,z:sback+4.2},staff:{x:sx,z:sback+2.5,yaw:0},talk:{x:sx,z:sback+6.4}});
  lane.z0=nose(rows-1)-L-2;lane.z1=R.z-R.width/2;out.lane=lane;
  out.yard={x0:x-w/2,x1:lane.x1,z0:lane.z0,z1:back};
  out.slot=i=>{const r=Math.floor(i/perRow),c=i%perRow,n=nose(r);return{x:cols[c],z:n-tl/2,yaw:0,nose:n,row:r,col:c,depart:n+DEPART,arrive:n+ARRIVE};};
  /* customer bays: two rows facing an aisle, entered from the street */
  out.bays=[];if(shop.carrier==='plane'&&!S0){for(let k=0;k<14;k++)out.bays.push({x:out.parking.x0+2+k*3,z:out.parking.z0+4,yaw:Math.PI});}else for(let k=0;k<12;k++){const z=out.parking.z1-4-k*3;if(z<out.parking.z0+3)break;out.bays.push({x:out.parking.x0+3.2,z,yaw:-Math.PI/2},{x:out.parking.x1-3.2,z,yaw:Math.PI/2});}
  /* loading: in the lane, heading for the street, the rig's tail clear of the turn it came round */
  const tr0=trailerOf(shop),tail=tr0?tl/2+tr0.hitch+tr0.length:tl/2;
  out.load={x:laneOut,z:back-1.5+tail,yaw:0,tail:back-1.5};
  out.exit={x:laneOut,z:lane.z1};out.entry={x:laneIn,z:lane.z1};
  out.hut={x:x-w/2+3.5,z:back-3.2,w:5,d:4,h:3};out.hutDoor={x:out.hut.x+3.2,z:out.hut.z};
  /* the drivers wait by the hut in twos, facing each other as they talk */
  out.lounge=i=>{const pair=Math.floor(i/2),side=i%2;return{x:out.hut.x+4.6+pair*1.7+(side?.25:0),z:back-1.35-side*1.25,yaw:side?0:Math.PI};};
  /* the display vehicles: some in the showroom, the rest in two rows on the lot facing the street */
  const inside=shop.stock.filter(t=>shop.inside.includes(t)),outside=shop.stock.filter(t=>!shop.inside.includes(t));
  out.displays=[];
  if(shop.carrier==='box'){
   /* rideables: podiums along the side walls inside, motorcycles in a row outside */
   inside.forEach((t,i)=>{const side=i%2?1:-1,k=Math.floor(i/2);out.displays.push({typeId:t,x:sx+side*(sw/2-2.6),z:sback+5+k*3.6,yaw:-side*Math.PI/2,inside:true,podium:true});});
  }else inside.forEach((t,i)=>{const side=i%2?1:-1,k=Math.floor(i/2);out.displays.push({typeId:t,x:sx+side*(sw/4+1.5),z:sfront-6.5-k*8.6,yaw:i<2?Math.PI*.82*side:-.25*side,inside:true,podium:true});});
  const rowsZ=[out.lot.z1-4.2,out.lot.z0+4.0],gap2=3.6,usable=(out.lot.x1-out.lot.x0)-6,perLine=Math.max(1,Math.floor(usable/(2*gap2))*2);
  /* aircraft: by the airport, where the site lists them; otherwise one row along the road, either side of the lane */
  if(shop.carrier==='plane'&&S0?.planes)outside.forEach((t,i)=>{const p=S0.planes[i%S0.planes.length];out.displays.push({typeId:t,x:p[0],z:p[1],yaw:p[2]??0,inside:false});});
  else if(shop.carrier==='plane'){const xs=[x-w/2-15,x-w/2+11,x+w/2-11,lane.x1+16,lane.x1+38,lane.x1+60,lane.x1+80];outside.forEach((t,i)=>out.displays.push({typeId:t,x:xs[i]??(lane.x1+80+(i-6)*22),z:out.lot.z1-13.6,yaw:0,inside:false}));}
  else outside.forEach((t,i)=>{const r=i<perLine?0:1,k=r?i-perLine:i,cnt=r?outside.length-perLine:Math.min(perLine,outside.length),half=Math.ceil(cnt/2),left=k<half,j=left?k:k-half,dx=(left?-1:1)*(3.4+gap2*.5+j*gap2);out.displays.push({typeId:t,x:sx+dx,z:rowsZ[r],yaw:0,inside:false});});
 }else if(shop.kind==='marina'){
  const x=shop.x,z=shop.z,w=shop.w,d=shop.d,front=z+d/2,back=z-d/2,laneX=-628.6;
  const cols=[];for(let c=0;c<8;c++)cols.push(+(-665.2+c*PITCH).toFixed(2));
  const perRow=cols.length,rows=Math.ceil(FLEET_MAX/perRow),nose=r=>693+r*(L+AISLE);
  Object.assign(out,{front,back,zc:z,x,dir:-1,cols,perRow,rows,nose,laneX,laneOut:laneX,laneIn:laneX,showroom:{x0:x-w/2,x1:x+w/2,z0:back,z1:front},desk:{x,z:back+4.2},staff:{x,z:back+2.5,yaw:0},talk:{x,z:back+6.4}});
  out.lane={x0:laneX-2,x1:laneX+2,z0:650,z1:nose(rows-1)+L+2};
  out.yard={x0:cols[0]-PITCH,x1:laneX+2,z0:nose(0)-AISLE,z1:nose(rows-1)+L+2};
  /* the first teams take the eastern spaces (their turn in and out stays on the flat, away from the water's edge) */
  out.slot=i=>{const r=Math.floor(i/perRow),c=perRow-1-i%perRow,n=nose(r);return{x:cols[c],z:n+tl/2,yaw:Math.PI,nose:n,row:r,col:c,depart:n-DEPART,arrive:n-ARRIVE};};
  /* boats for sale, on trailers, bows to the water, north of the office */
  out.displays=shop.stock.map((t,i)=>{const dm=V.byId[t].dimensions;return{typeId:t,x:-649,z:571+i*6.6,yaw:-Math.PI/2,inside:false,trailer:true,width:dm.width,length:dm.length,height:dm.height};});
  /* customer bays: a row along Coast Boulevard beside the boats on show */
  out.bays=[];for(let k=0;k<15;k++)out.bays.push({x:-630.5,z:576+k*3,yaw:-Math.PI/2});
  /* the launch ramp: the bank already slopes into the inlet here; a rig turns into it from the lane and reverses down */
  out.ramp={x0:-664,x1:-702,z:667.5,width:7,turn:{x:laneX,z:655,r:12.5},back:{r:9}};
  out.hut={x:-664,z:676,w:5,d:4,h:3};out.hutDoor={x:out.hut.x+3.2,z:out.hut.z};
  out.lounge=i=>{const pair=Math.floor(i/2),side=i%2,row=Math.floor(pair/5);return{x:-659.6+(pair%5)*1.7+(side?.25:0),z:674.4+side*1.1+row*2.3,yaw:side?Math.PI:0};};
  out.exit={x:-624,z:665};
 }
 for(const dsp of out.displays||[]){const d=V.byId[dsp.typeId]?.dimensions||{width:2,length:4.5,height:1.6};dsp.width=d.width;dsp.length=d.length;dsp.height=d.height;}
 return shop._layout=out;
}function shops(){return SHOPS;}
function shop(id){return byId[id]||null;}
function shopFor(typeId){return byId[shopOfType[typeId]]||null;}
// ---- the static world: the street, the buildings, what stands in them -----------------------------------------------
function roads(road){/* V14.0: Fleet Yard Road (the first Motor Row) is gone with the yards; V13.9: Motor Row in the city, from West Circuit to the hangars' service road (both have a point here) */road(CITY_ROW.name,[[CITY_ROW.x1,CITY_ROW.z],[CITY_ROW.x0,CITY_ROW.z]],CITY_ROW.width,10,'ground','street');}
/* replaces the old marina and adds the showrooms to the list of places (after every other place is where it stays) */
function replace(services){
 const i=services.findIndex(s=>s[0]==='marina');if(i>=0)services.splice(i,1);
 for(const s of SHOPS){const L=layout(s);services.push([s.id,s.name,'dealer',L.x,L.zc,L.w||s.w,s.d,s.h]);}
}
function furnish(s,furn){
 const shop=byId[s.id];if(!shop)return;const L=layout(shop);s.dealer=shop.id;s.dealerKey=shop.key;
 furn('dealer-desk',L.desk.x-s.x,L.desk.z-s.z,4.6,1.05,1.4,'#e8ecef');
 furn('dealer-chair',L.desk.x-s.x-1.2,L.desk.z-s.z+1.7,.6,.9,.6,'#2b3036');furn('dealer-chair',L.desk.x-s.x+1.2,L.desk.z-s.z+1.7,.6,.9,.6,'#2b3036');
 s.staff={x:L.staff.x,y:s.y,z:L.staff.z,yaw:0};s.interaction={x:L.talk.x,y:s.y,z:L.talk.z};s.contact={x:L.desk.x+5.2,y:s.y,z:L.desk.z+3};
 /* plants in the four corners, and (where the floor is free) a waiting corner by the front glass: a sofa and a low table */
 for(const sx of[-1,1])for(const sz of[-1,1])furn('dealer-plant',sx*(s.w/2-1.25),sz*(s.d/2-1.25),.7,1.5,.7,'#3f7a3a');
 if(shop.carrier!=='box'){furn('dealer-sofa',-s.w/2+1.3,s.d/2-4.6,.95,.82,2.4,'#30363d');furn('dealer-table',-s.w/2+2.85,s.d/2-4.6,.8,.45,1.3,'#d9dde1');}
}
/* solid display vehicles (look only), the yard hut, the marina's ramp edges; trucks and trailers move, so they are not here */
function install(world,api){
 const {box,terrainHeight}=api;world.dealers=[];
 for(const shop of SHOPS){const L=layout(shop),y0=terrainHeight(L.x,L.zc)+.08;world.dealers.push({id:shop.id,key:shop.key,layout:L});
  for(let i=0;i<L.displays.length;i++){const d=L.displays[i],gy=d.inside?y0:terrainHeight(d.x,d.z),c=Math.abs(Math.cos(d.yaw)),sn=Math.abs(Math.sin(d.yaw)),w=c*d.width+sn*d.length+.1,l=sn*d.width+c*d.length+.1,lift=d.podium?.3:d.trailer?.75:0;
   if(d.podium)box(shop.id+':podium-'+i,d.x,gy,d.z,w+.8,.3,l+.8,'masonry',{floor:true,dealerDisplay:true});
   box(shop.id+':display-'+i,d.x,gy+lift,d.z,w,Math.max(.6,d.height*.85),l,'metal',{dealerDisplay:true});}
  if(L.hut)box(shop.id+':hut',L.hut.x,terrainHeight(L.hut.x,L.hut.z),L.hut.z,L.hut.w,L.hut.h,L.hut.d,'masonry',{dealerHut:true});
  for(const [k,s] of signsOf(shop).entries()){const gy=terrainHeight(s.x,s.z);if(s.kind==='pylon'){box(shop.id+':pylon-base',s.x,gy,s.z,1.2,.5,1.2,'masonry',{dealerSign:true});box(shop.id+':pylon',s.x,gy,s.z,.5,s.h,.5,'metal',{dealerSign:true});}else box(shop.id+':flag-'+k,s.x,gy,s.z,.12,s.h,.12,'metal',{dealerSign:true});}
 }
}
/* the tall pylon sign by the road and the flag poles (their poles are solid, see install) */
function signsOf(shop){const L=layout(shop),out=[];
 if(shop.kind==='row'){out.push({kind:'pylon',x:L.lot.x0-1,z:L.lot.z1-1.4,yaw:0,h:9.5,w:3.6});for(const fx of[L.lot.x0+3.2,L.x-9.5,L.x+9.5,L.lot.x1-3.2])out.push({kind:'flag',x:fx,z:L.lot.z1-.6,yaw:0,h:6.6});}
 else{out.push({kind:'pylon',x:-628.2,z:623,yaw:Math.PI/2,h:9.5,w:3.6});for(const z of[581,600])out.push({kind:'flag',x:-627.3,z,yaw:Math.PI/2,h:6.6});}
 return out;}
// ---- buying -----------------------------------------------------------------------------------------------------------
/* who is standing at a shop's salesperson (the player the simulation is acting for) */
function at(sim,shopId){const shop=byId[shopId],s=sim.world.serviceById?.[shopId],p=sim.player;if(!shop||!s||!p)return false;const L=layout(shop);return p.health>0&&p.mode==='onFoot'&&Math.hypot(p.x-L.talk.x,p.z-L.talk.z)<5.5&&Math.abs(p.y-s.y)<2.5;}
function catalog(sim,shopId){
 const shop=byId[shopId];if(!shop)return[];const V=need('CityVehicles','./vehicles.js'),p=sim.profile;
 return shop.stock.map(t=>{const d=V.byId[t];const o=(p.owned||[]).find(e=>e.typeId===t);return{id:t,name:d.name,price:d.price,category:d.category,kind:d.kind,silhouette:d.silhouette,electric:!!d.electric,pedal:!!d.pedalOnly,dimensions:d.dimensions,topSpeed:d.topSpeed,seats:d.seats||d.seatCount||null,owned:!!o,delivery:o?.delivery?.state||null};});
}
/* the one purchase path: from the salesperson, after the agreement is signed */
function buy(sim,shopId,typeId,token,signed){
 const shop=byId[shopId],M=need('CityMotors','./motors.js');
 if(!shop)return{ok:false,message:'This shop does not exist.'};
 if(!shop.stock.includes(typeId))return{ok:false,message:shop.name+' does not sell that vehicle.'};
 if(signed!==true)return{ok:false,message:'Sign the agreement first.'};
 if(!at(sim,shopId))return{ok:false,message:'Talk to the salesperson at '+shop.name+' to buy.'};
 if(typeof token!=='string'||!/^[A-Za-z0-9-]{8,90}$/.test(token))return{ok:false,message:'Invalid purchase.'};
 /* the same token again (a retry, a second click): the first purchase stands, nothing is paid twice */
 const done=sim.profile.transactions&&Object.prototype.hasOwnProperty.call(sim.profile.transactions,'motors:'+token);
 if(done){const e=(sim.profile.owned||[]).find(o=>o.typeId===typeId);return e?{ok:true,repeat:true,entry:e,message:'Already bought.'}:{ok:false,message:'This purchase was already processed.'};}
 const r=M.purchase(sim,typeId,token,shop.name);if(!r.ok)return r;
 r.entry.delivery={shop:shop.id,state:'queued',at:Math.round(sim.time||0),seq:nextSeq(sim.profile)};
 sim.dirty=true;sim.emit('dealerPurchase',{shop:shop.id,typeId,ownedId:r.entry.id,price:need('CityVehicles','./vehicles.js').byId[typeId].price});
 return{ok:true,entry:r.entry,message:'Purchased. Your '+need('CityVehicles','./vehicles.js').byId[typeId].name+' will be delivered.'};
}
function nextSeq(p){let n=0;for(const o of p.owned||[])if(o.delivery&&o.delivery.seq>n)n=o.delivery.seq;return n+1;}
/* the deliveries a player is waiting for, oldest first */
function queue(p){return (p.owned||[]).filter(o=>o.delivery&&o.delivery.state!=='done').sort((a,b)=>(a.delivery.seq||0)-(b.delivery.seq||0));}
/* a saved delivery state from an older or edited save is cleaned up */
function normalizeEntry(o){const d=o.delivery;if(d===undefined)return;if(!d||typeof d!=='object'||!byId[d.shop]||!['queued','active'].includes(d.state)){delete o.delivery;return;}o.delivery={shop:d.shop,state:'queued',at:Number.isFinite(d.at)?d.at:0,seq:Number.isInteger(d.seq)?d.seq:0};}
return{ROW,CITY_ROW,SHOPS,TRAILERS,FLEET_DEFAULT,FLEET_MAX,PITCH,AISLE,DEPART,ARRIVE,TURN,BACKIN,signsOf,shops,shop,shopFor,layout,rigLength,roads,replace,furnish,install,at,catalog,buy,queue,normalizeEntry};
});
/* V17.5: the five banks of Platdo City, all in one place: name, logo, colours, building style, hours, difficulty,
 * register and vault cash, police countdown and cooldown. Shared by the game page and the multiplayer host.
 * Payouts and countdowns are the owner's own balancing values; do not change them silently. (V17.8: the owner asked for much shorter police countdowns: 1:30 / 1:20 / 1:10 / 1:00 / 0:45; V19.3: shorter again, 0:45 / 0:40 / 0:35 / 0:30 / 0:25.) */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.CityBankConfig=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const HOURS=Object.freeze({open:8,close:21,prepare:7.5});
const banks=[
 {id:'bank-first-national',key:'first-national',name:'First National Bank',short:'First National',logo:'first-national',style:'classic',
  colors:{main:'#122a4e',trim:'#ffffff',accent:'#b9974a',wall:'#c9b79a',floor:'#6b4a2f'},
  difficulty:'Easy',level:1,register:5000,vault:40000,countdown:45,cooldown:900,tellers:2,
  about:'A traditional neighbourhood branch: brick and stone, big front windows, dark wood and navy seats.'},
 {id:'bank-pacific-trust',key:'pacific-trust',name:'Pacific Trust',short:'Pacific Trust',logo:'pacific-trust',style:'coastal',
  colors:{main:'#1f8a96',trim:'#ffffff',accent:'#9fd8dc',wall:'#eef3f3',floor:'#d9dfdf'},
  difficulty:'Moderate',level:2,register:7500,vault:47000,countdown:40,cooldown:1050,tellers:3,
  about:'A bright, modern bank by the coast: glass walls, white and turquoise, plants and daylight.'},
 {id:'bank-ironwood',key:'ironwood',name:'Ironwood Bank',short:'Ironwood',logo:'ironwood',style:'stone',
  colors:{main:'#1f4a2c',trim:'#fff5e7',accent:'#a8743b',wall:'#d8c9a8',floor:'#5a3d26'},
  difficulty:'Medium',level:3,register:10000,vault:54000,countdown:35,cooldown:1200,tellers:4,
  about:'An old-money stone bank: tall doors, high ceilings, green seats, bronze and warm wood.'},
 {id:'bank-metro-federal',key:'metro-federal',name:'Metro Federal',short:'Metro Federal',logo:'metro-federal',style:'corporate',
  colors:{main:'#111316',trim:'#c9ccd1',accent:'#ffffff',wall:'#3a3e44',floor:'#c4c7cb'},
  difficulty:'Hard',level:4,register:12500,vault:60000,countdown:30,cooldown:1500,tellers:5,
  about:'The big corporate bank downtown: black glass, silver, a huge open lobby and screens.'},
 {id:'bank-rimberio',key:'rimberio',name:'Rimberio',short:'Rimberio',logo:'rimberio',style:'luxury',
  colors:{main:'#661414',trim:'#f3e6c4',accent:'#d9a441',wall:'#efe4cc',floor:'#efe9df'},
  difficulty:'Very hard',level:5,register:15000,vault:67000,countdown:25,cooldown:1800,tellers:3,
  about:'A private luxury bank: marble floors, burgundy, gold and dark wood, private rooms and the grandest vault.'}
].map(b=>Object.freeze({...b,total:b.register+b.vault,hours:HOURS,vaultBombs:4}));
const byId=Object.fromEntries(banks.map(b=>[b.id,b]));
/* the in-game clock: sim.dayTime runs 0..1 over a day (online: the room's base profile world.time), so the hour is
 * dayTime*24; these helpers are handed the hour */
const hourOf=dayTime=>(((Number(dayTime)||0)%1)+1)%1*24;
function isOpenHour(h){return h>=HOURS.open&&h<HOURS.close;}
function preparing(h){return h>=HOURS.prepare&&h<HOURS.open;}
function clock(h){const hh=Math.floor(h)%24,mm=Math.floor((h-Math.floor(h))*60),ap=hh<12?'AM':'PM',h12=hh%12||12;return h12+':'+String(mm).padStart(2,'0')+' '+ap;}
const money=n=>'$'+Math.round(n).toLocaleString('en-US');
const countdownText=s=>{s=Math.max(0,Math.ceil(s));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');};
return{HOURS,banks,byId,hourOf,isOpenHour,preparing,clock,money,countdownText};
});
/* V17.5: the five banks of Platdo City: where each stands, one measured plan per bank (walls, windows, doors, counters,
 * vault, furniture, plaza) that both the collision (here, on the host and in the game) and the look (city-banks-look.js)
 * are made from, the opening hours (8:00 AM to 9:00 PM on the shared clock: the front doors really lock), and the room
 * a bank needs (the plain filler buildings that stood on its plot and its car park are taken away; homes never are).
 * Robberies, staff and customers come later and build on the points kept here (registers, tellers, seats, vault).
 * Local frame of a plan: x across, z out of the front (the street side), y up from the floor; the front door is at x=0. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.CityBanks=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const CFG=root.CityBankConfig||(typeof require==='function'?require('./bank-config.js'):null);
/* where each bank stands (world): the centre of its building, the way its front faces, its size (W across the front,
 * D deep, H tall), and its car park */
const SITES=[
 {id:'bank-first-national',x:-322,z:541,face:'north',W:26,D:24,H:8,plaza:4,lot:{x0:-306,x1:-277,z0:530,z1:556,bays:'x',drv:{x0:-294.5,x1:-288.5,z0:523,z1:530}},street:'Lantern Street',area:'Redbrick Heights'},
 {id:'bank-metro-federal',x:-36,z:381,face:'north',W:50,D:36,H:14,plaza:5,lot:{x0:-7,x1:24,z0:364,z1:398,bays:'x',drv:{x0:5,x1:11,z0:356,z1:364}},street:'Exchange Avenue',area:'Glassline'},
 {id:'bank-pacific-trust',x:232,z:545,face:'east',W:30,D:26,H:8,plaza:5,lot:{x0:216,x1:246,z0:566,z1:597,bays:'z',drv:{x0:246,x1:252,z0:578.5,z1:584.5}},street:'Seaglass Drive',area:'Palmstrand'},
 {id:'bank-ironwood',x:-430,z:-862,face:'south',W:40,D:32,H:12,plaza:12,lot:{x0:-481,x1:-455,z0:-874,z1:-837,bays:'z',drv:{x0:-471,x1:-465,z0:-837,z1:-835}},street:'Scenic Pass',area:'behind the Verdant Range'},
 {id:'bank-rimberio',x:-218,z:-690,face:'west',W:44,D:40,H:12,plaza:14,lot:{x0:-245,x1:-207,z0:-751,z1:-723,bays:'x',drv:{x0:-252,x1:-245,z0:-740,z1:-734}},street:'Mountain Link',area:'behind the Verdant Range'}
];
const siteById=Object.fromEntries(SITES.map(s=>[s.id,s]));
/* local -> world: the front faces +z when 'south' */
const YAW={south:0,north:Math.PI,east:Math.PI/2,west:-Math.PI/2};
function toWorld(site,lx,lz){switch(site.face){case'north':return{x:site.x-lx,z:site.z-lz};case'east':return{x:site.x+lz,z:site.z-lx};case'west':return{x:site.x-lz,z:site.z+lx};default:return{x:site.x+lx,z:site.z+lz};}}
function toLocal(site,wx,wz){const dx=wx-site.x,dz=wz-site.z;switch(site.face){case'north':return{x:-dx,z:-dz};case'east':return{x:-dz,z:dx};case'west':return{x:dz,z:-dx};default:return{x:dx,z:dz};}}
const sideways=site=>site.face==='east'||site.face==='west';
/* a box in the plan, put into the world: centre and size (y is the base) */
function worldBox(site,p){const c=toWorld(site,p.x,p.z),sw=sideways(site);return{x:c.x,z:c.z,w:sw?p.d:p.w,d:sw?p.w:p.d};}
function footprint(site){const sw=sideways(site);return{w:sw?site.D:site.W,d:sw?site.W:site.D};}

/* ---- the plans ---- */
const plans=new Map();
function plan(id){if(plans.has(id))return plans.get(id);const site=siteById[id];if(!site)return null;const p=make(site);plans.set(id,p);return p;}
function make(site){
 const cfg=CFG.byId[site.id],{W,D,H}=site,hw=W/2,hd=D/2,t=.4,P=[],DEC=[],pts={registers:[],tellers:[],seats:[],queue:[],desks:[],cash:[]};
 const box=(k,x,y,z,w,h,d,m,s=true,extra)=>{if(w>.005&&h>.005&&d>.005)P.push({k,x,y,z,w,h,d,m,s,...extra});};
 const dec=(type,o)=>DEC.push({type,...o});
 /* a wall along x at plane z (centre of its thickness) from x0 to x1, with openings {x0,x1,y0,y1,glass}; out = which side is
  * outdoors (+1 / -1 along z, 0 for a wall inside) */
 function wallX(k,z,x0,x1,th,h,holes,m,mi,out){const xs=new Set([x0,x1]);for(const o of holes){xs.add(Math.max(x0,Math.min(x1,o.x0)));xs.add(Math.max(x0,Math.min(x1,o.x1)));}const a=[...xs].sort((p,q)=>p-q);let n=0;
  for(let i=0;i<a.length-1;i++){const u=a[i],v=a[i+1];if(v-u<.005)continue;const mid=(u+v)/2,hs=holes.filter(o=>o.x0<=mid&&o.x1>=mid).sort((p,q)=>p.y0-q.y0);let y=0;
   for(const o of hs){if(o.y0>y)box(k+'-'+(n++),mid,y,z,v-u,o.y0-y,th,m,true,{skin:'z',out,mi});if(o.glass)box(k+'-g'+(n++),mid,o.y0,z,v-u,o.y1-o.y0,.05,'glass',true);y=Math.max(y,o.y1);}
   if(h>y)box(k+'-'+(n++),mid,y,z,v-u,h-y,th,m,true,{skin:'z',out,mi});}}
 function wallZ(k,x,z0,z1,th,h,holes,m,mi,out){const zs=new Set([z0,z1]);for(const o of holes){zs.add(Math.max(z0,Math.min(z1,o.z0)));zs.add(Math.max(z0,Math.min(z1,o.z1)));}const a=[...zs].sort((p,q)=>p-q);let n=0;
  for(let i=0;i<a.length-1;i++){const u=a[i],v=a[i+1];if(v-u<.005)continue;const mid=(u+v)/2,hs=holes.filter(o=>o.z0<=mid&&o.z1>=mid).sort((p,q)=>p.y0-q.y0);let y=0;
   for(const o of hs){if(o.y0>y)box(k+'-'+(n++),x,y,mid,th,o.y0-y,v-u,m,true,{skin:'x',out,mi});if(o.glass)box(k+'-g'+(n++),x,o.y0,mid,.05,o.y1-o.y0,v-u,'glass',true);y=Math.max(y,o.y1);}
   if(h>y)box(k+'-'+(n++),x,y,mid,th,h-y,v-u,m,true,{skin:'x',out,mi});}}
 /* the outer walls: the front (with the door) at fz, the sides and back; then the roof, the inside floor and ceiling */
 function shell(fz,o){const door={x0:-o.door/2,x1:o.door/2,y0:0,y1:o.doorH};
  wallX('front',fz-t/2,-hw+t,hw-t,t,H,[door,...(o.front||[])],'ext','int',1);wallX('back',-hd+t/2,-hw+t,hw-t,t,H,o.back||[],'ext','int',-1);
  wallZ('left',-hw+t/2,-hd,fz,t,H,o.left||[],'ext','int',-1);wallZ('right',hw-t/2,-hd,fz,t,H,o.right||[],'ext','int',1);
  box('roof',0,H,(fz-hd)/2,W+.4,.35,fz+hd+.4,'roof');
  dec('floor',{x0:-hw+t,x1:hw-t,z0:-hd+t,z1:fz-t,m:o.floor||'floor'});dec('ceiling',{x0:-hw+t,x1:hw-t,z0:-hd+t,z1:fz-t,y:H-.12,m:o.ceiling||'ceiling'});
  pts.door={x:0,z:fz-t/2,w:o.door,h:o.doorH};pts.entrance={x:0,z:Math.max(fz,o.plazaZ||fz)+1.6};pts.doorway={x:0,z:fz-t/2};pts.inside={x0:-hw+t,x1:hw-t,z0:-hd+t,z1:fz-t};}
 /* a teller counter along x at z (customers on the +z side): body, top, glass screen with a slot at each teller */
 function counterX(x0,x1,z,tellers,o={}){const hgt=o.h||1.02,dp=o.d||.8,top=o.top||'counterTop';box('counter',(x0+x1)/2,0,z,x1-x0,hgt,dp,o.body||'counter');box('counter-top',(x0+x1)/2+.05,hgt,z,x1-x0+.1,.06,dp+.24,top);
  const gz=z+dp/2-.08,slots=tellers.map(x=>({x0:x-.45,x1:x+.45,y0:0,y1:.48}));wallXLocal('screen',gz,x0,x1,.03,(o.glassH||2.45)-hgt-.06,slots,hgt+.06);
  box('counter-face',(x0+x1)/2,.08,z+dp/2+.02,x1-x0-.1,hgt-.16,.04,o.face||'counterFace',false);
  for(const x of tellers){pts.registers.push({x,y:hgt+.06,z:z-.05});pts.tellers.push({x,z:z-dp/2-.75,yaw:0});pts.queue.push({x,z:z+dp/2+.9,yaw:Math.PI});dec('register',{x,y:hgt+.06,z:z-.12,yaw:0});dec('stool',{x,z:z-dp/2-.55,yaw:0});}}
 /* the same, along z at x (customers on the +x side) */
 function counterZ(z0,z1,x,tellers,o={}){const hgt=o.h||1.02,dp=o.d||.8,top=o.top||'counterTop';box('counter',x,0,(z0+z1)/2,dp,hgt,z1-z0,o.body||'counter');box('counter-top',x,hgt,(z0+z1)/2+.05,dp+.24,.06,z1-z0+.1,top);
  const gx=x+dp/2-.08,slots=tellers.map(z=>({z0:z-.45,z1:z+.45,y0:0,y1:.48}));wallZLocal('screen',gx,z0,z1,.03,(o.glassH||2.45)-hgt-.06,slots,hgt+.06);
  box('counter-face',x+dp/2+.02,.08,(z0+z1)/2,.04,hgt-.16,z1-z0-.1,o.face||'counterFace',false);
  for(const z of tellers){pts.registers.push({x:x-.05,y:hgt+.06,z});pts.tellers.push({x:x-dp/2-.75,z,yaw:Math.PI/2});pts.queue.push({x:x+dp/2+.9,z,yaw:-Math.PI/2});dec('register',{x:x-.12,y:hgt+.06,z,yaw:Math.PI/2});dec('stool',{x:x-dp/2-.55,z,yaw:Math.PI/2});}}
 /* glass screens standing on a counter top (base at y0) */
 function wallXLocal(k,z,x0,x1,th,h,holes,y0){const xs=new Set([x0,x1]);for(const o of holes){xs.add(o.x0);xs.add(o.x1);}const a=[...xs].sort((p,q)=>p-q);let n=0;for(let i=0;i<a.length-1;i++){const u=a[i],v=a[i+1],mid=(u+v)/2,hole=holes.find(o=>o.x0<=mid&&o.x1>=mid);const yb=hole?hole.y1:0;box(k+'-'+(n++),mid,y0+yb,z,v-u,h-yb,th,'glass',true);}}
 function wallZLocal(k,x,z0,z1,th,h,holes,y0){const zs=new Set([z0,z1]);for(const o of holes){zs.add(o.z0);zs.add(o.z1);}const a=[...zs].sort((p,q)=>p-q);let n=0;for(let i=0;i<a.length-1;i++){const u=a[i],v=a[i+1],mid=(u+v)/2,hole=holes.find(o=>o.z0<=mid&&o.z1>=mid);const yb=hole?hole.y1:0;box(k+'-'+(n++),x,y0+yb,mid,th,h-yb,v-u,'glass',true);}}
 /* the vault: a room of thick walls with one door (side 'x+','x-','z+'); round = a round door */
 function vault(x0,x1,z0,z1,side,at,o={}){const vt=o.t||.75,vh=o.h||3.8,dw=o.dw||2,dh=o.dh||2.4;
  if(side==='z+'){wallX('vault-front',z1-vt/2,x0,x1,vt,vh,[{x0:at-dw/2,x1:at+dw/2,y0:0,y1:dh}],'vault','vaultIn',1);wallZ('vault-l',x0+vt/2,z0,z1-vt,vt,vh,[],'vault','vaultIn',-1);wallZ('vault-r',x1-vt/2,z0,z1-vt,vt,vh,[],'vault','vaultIn',1);pts.vault={door:{x:at,z:z1-vt/2,w:dw,h:dh,axis:'x',t:vt},side};}
  else{const xw=side==='x+'?x1-vt/2:x0+vt/2,other=side==='x+'?x0+vt/2:x1-vt/2;wallX('vault-front',z1-vt/2,x0,x1,vt,vh,[],'vault','vaultIn',1);wallZ('vault-door-wall',xw,z0,z1-vt,vt,vh,[{z0:at-dw/2,z1:at+dw/2,y0:0,y1:dh}],'vault','vaultIn',side==='x+'?1:-1);if(o.closeOther)wallZ('vault-o',other,z0,z1-vt,vt,vh,[],'vault','vaultIn',side==='x+'?-1:1);pts.vault={door:{x:xw,z:at,w:dw,h:dh,axis:'z',t:vt},side};}
  box('vault-ceiling',(x0+x1)/2,vh,(z0+z1)/2,x1-x0,.25,z1-z0,'vault');pts.vaultRect={x0,x1,z0,z1};pts.vault.room={x0:side==='z+'||side==='x-'||o.closeOther?x0+vt:x0,x1:side==='z+'||side==='x+'||o.closeOther?x1-vt:x1,z0,z1:z1-vt,h:vh};pts.vault.round=!!o.round;/* V17.7: the door as drawn (round: the disc and its ring) and where the cash sits */{const d=pts.vault.door,rr=Math.max(d.w,d.h)/2+.25;pts.vault.look=o.round?{W:2*rr+.32,H:2*rr+.06,ex:.36}:{W:d.w+.5,H:d.h+.3,ex:.49};pts.vault.shelves=[];}
  /* inside: steel shelving round the walls with bundles of cash on it, and deposit boxes */
  const r=pts.vault.room,sh=(k,x,z,w,d)=>{box('vault-shelf-'+k,x,0,z,w,1.9,d,'shelf');pts.vault.shelves.push({k,x,z,w,d,along:w>d?'x':'z'});for(let i=0;i<3;i++)dec('cashRow',{x,y:.42+i*.55,z,w:w-.2,d:d-.12,along:w>d?'x':'z',n:Math.max(2,Math.floor((w>d?w:d)/.55))});};
  if(side==='z+'){sh('back',(r.x0+r.x1)/2,r.z0+.35,r.x1-r.x0-1.6,.6);sh('r',r.x1-.35,(r.z0+r.z1)/2-.2,.6,r.z1-r.z0-2.2);dec('depositBoxes',{x:r.x0+.03,y:.3,z:(r.z0+r.z1)/2-.2,w:Math.min(3.6,r.z1-r.z0-2.4),h:2.6,face:'x+'});}
  else{sh('back',(r.x0+r.x1)/2,r.z0+.35,r.x1-r.x0-.8,.6);const fx=side==='x+'?r.x0+.35:r.x1-.35;sh('side',fx,(r.z0+r.z1)/2+.3,.6,r.z1-r.z0-1.8);}
  if(side!=='z+')dec('depositBoxes',{x:(r.x0+r.x1)/2,y:.3,z:r.z1-.03,w:Math.min(4,r.x1-r.x0-1.2),h:2.6,face:'z-'});
  dec('glowPanel',{x:(r.x0+r.x1)/2,y:vh-.05,z:(r.z0+r.z1)/2,w:(r.x1-r.x0)*.5,d:.25,cold:true});
  const cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2;box('vault-table',cx,0,cz+.2,Math.min(2.2,(r.x1-r.x0)*.4),.9,1,'shelf');dec('cashPile',{x:cx,y:.9,z:cz+.2,w:Math.min(2,(r.x1-r.x0)*.36),d:.8});pts.vault.table={x:cx,z:cz+.2,w:Math.min(2,(r.x1-r.x0)*.36),d:.8,y:.9};}
 function wainscot(m,rail,hs,hf){const q=pts.inside,dt=.035,V=pts.vaultRect,dw=pts.door.w/2;let n=0;
  const skip=(lo,hi,vlo,vhi)=>{if(!V||vhi<=lo||vlo>=hi)return[[lo,hi]];const r=[];if(vlo>lo)r.push([lo,vlo]);if(vhi<hi)r.push([vhi,hi]);return r;};
  const run=(axis,fixed,lo,hi,h,dir)=>{for(const[a,b]of axis==='z'?skip(lo,hi,V&&Math.abs(fixed-(dir>0?V.x0:V.x1))<.6?V.z0:1e9,V&&Math.abs(fixed-(dir>0?V.x0:V.x1))<.6?V.z1:-1e9):skip(lo,hi,V&&Math.abs(fixed-(dir>0?V.z0:V.z1))<.6?V.x0:1e9,V&&Math.abs(fixed-(dir>0?V.z0:V.z1))<.6?V.x1:-1e9)){if(b-a<.2)continue;const c=(a+b)/2,L=b-a;if(axis==='z'){box('wains-'+(n++),fixed+dir*dt/2,0,c,dt,h,L,m,false);box('wains-'+(n++),fixed+dir*.03,h,c,.06,.05,L,rail,false);}else{box('wains-'+(n++),c,0,fixed+dir*dt/2,L,h,dt,m,false);box('wains-'+(n++),c,h,fixed+dir*.03,L,.05,.06,rail,false);}}};
  run('z',q.x0,q.z0,q.z1,hs,1);run('z',q.x1,q.z0,q.z1,hs,-1);run('x',q.z0,q.x0+.07,q.x1-.07,hs,1);run('x',q.z1,q.x0+.07,-dw,hf,-1);run('x',q.z1,dw,q.x1-.07,hf,-1);}
 const desk=(k,x,z,ry=0,o={})=>{const w=o.w||1.7,d=o.d||.8;const sw=Math.abs(Math.sin(ry))>.5;box('desk-'+k,x,0,z,sw?d:w,.76,sw?w:d,o.m||'desk');dec('monitor',{x:x-Math.sin(ry)*.15,y:.76,z:z-Math.cos(ry)*.15,yaw:ry});dec('chair',{x:x+Math.sin(ry)*.75,z:z+Math.cos(ry)*.75,yaw:ry+Math.PI,m:o.chair||'chair'});pts.desks.push({x:x+Math.sin(ry)*.75,z:z+Math.cos(ry)*.75,yaw:ry+Math.PI});};
 const sofa=(k,x,z,len,ry,m='seat')=>{const sw=Math.abs(Math.sin(ry))>.5,w=sw?.85:len,d=sw?len:.85;box('sofa-'+k,x,0,z,w,.44,d,m);dec('sofaBack',{x,z,len,yaw:ry,m});const n=Math.max(1,Math.round(len/.8));for(let i=0;i<n;i++){const f=(i+.5)/n-.5;pts.seats.push({x:x+(sw?.12*Math.sign(Math.sin(ry)):f*len),z:z+(sw?f*len:.12*Math.sign(Math.cos(ry))),yaw:ry});}};
 const plant=(x,z,s=1)=>{box('planter',x,0,z,.62*s,.55*s,.62*s,'planter');dec('plant',{x,z,y:.55*s,s});};
 const light=(x,z,w,d)=>dec('glowPanel',{x,y:H-.13,z,w,d});
 const style=site.style||cfg.style;

 if(cfg.key==='first-national'){
  /* a neighbourhood branch in brick and stone: two big front windows under navy awnings, warm wood inside */
  const fz=hd;shell(fz,{door:2.4,doorH:2.9,front:[{x0:-1.2,x1:1.2,y0:3.15,y1:4.4,glass:true},{x0:-10,x1:-4,y0:.9,y1:4.6,glass:true},{x0:4,x1:10,y0:.9,y1:4.6,glass:true}],left:[{z0:0,z1:8,y0:1.1,y1:4.3,glass:true}],right:[{z0:0,z1:8,y0:1.1,y1:4.3,glass:true}],floor:'floorWood',ceiling:'ceilingWarm'});
  counterX(-hw+t,9,-3,[-7.8,-3.3],{body:'wood',top:'counterTop',face:'woodFace'});
  vault(-hw+t,-5.4,-hd+t,-5.8,'x+',-8.7,{h:3.6});
  desk('a',3,-8.6,0);desk('b',7.2,-8.6,0);box('cabinet',11.4,0,-11,1,1.3,.6,'wood');wainscot('woodFace','counterTop',1,.8);
  sofa('l',-hw+t+.45,4.5,4.6,Math.PI/2,'seat');sofa('r',hw-t-.45,4.5,4.6,-Math.PI/2,'seat');
  box('table',5.6,0,5,2.4,1.02,.8,'wood');dec('goldEdge',{x:5.6,y:1.02,z:5,w:2.44,d:.84});
  plant(-hw+t+.6,hd-t-.7);plant(hw-t-.6,hd-t-.7);plant(9.8,-1.6,.8);
  dec('rug',{x0:-1.4,x1:1.4,z0:-2.2,z1:fz-t-.15,m:'rug'});
  dec('logo',{x:5.1,y:3.4,z:-hd+t+.04,w:2.6,face:'z+'});dec('board',{x:hw-t-.04,y:2.3,z:-1.9,w:2.2,h:1.3,face:'x-',text:['TODAY','Savings 2.1%','Loans 6.4%','Open 8 AM - 9 PM']});
  for(const x of[-8,0,8])for(const z of[-7,1,7])light(x,z,2.2,.6);dec('pendant',{x:-7.8,y:H-.12,z:-3.6,drop:2.1});dec('pendant',{x:-3.3,y:H-.12,z:-3.6,drop:2.1});
  /* outside: stone plinth, corner quoins, a cornice, a parapet, navy awnings, the sign over the door, lanterns */
  classicDressing(fz,{door:2.4,windows:[[-10,-4],[4,10]],awning:'awning',sillY:.9});
  dec('logo',{x:0,y:4.6,z:fz+.05,w:2.7,face:'z+',panel:true});
  dec('hours',{x:2.55,y:1.25,z:fz+.04,face:'z+'});dec('open',{x:-2.55,y:2.2,z:fz+.04,face:'z+'});
  dec('sconce',{x:-1.75,y:2.6,z:fz+.06,face:'z+'});dec('sconce',{x:1.75,y:2.6,z:fz+.06,face:'z+'});
  box('monument',-9,0,fz+2.2,3,1,.5,'stone');dec('logo',{x:-9,y:1.05,z:fz+2.2,w:2.1,face:'z+',panel:true,double:true,stand:true});
 }
 else if(cfg.key==='pacific-trust'){
  /* modern and coastal: a white stone wall with the logo, glass from floor to roof, a canopy on slim white columns */
  const fz=hd;shell(fz,{door:3.2,doorH:3,front:[{x0:-1.6,x1:1.6,y0:3.2,y1:7.4,glass:true},{x0:-6,x1:-1.6,y0:.12,y1:7.4,glass:true},{x0:1.6,x1:hw-t,y0:.12,y1:7.4,glass:true}],right:[{z0:-5.2,z1:hd-.8,y0:.12,y1:7.4,glass:true}],floor:'floorLight',ceiling:'ceilingWhite'});
  counterX(-hw+t,5.6,-4,[-10,-6,-2],{body:'white',top:'counterTopWhite',face:'accentFace',glassH:2.1});
  vault(7,hw-t,-hd+t,-6,'x-',-9.2,{h:3.6});
  desk('a',-11,-9.8,0,{m:'white',chair:'chairAccent'});desk('b',-6.5,-9.8,0,{m:'white',chair:'chairAccent'});desk('c',-2,-9.8,0,{m:'white',chair:'chairAccent'});
  /* two consultation desks on the sea side behind a low glass screen */
  box('pod-glass',9.2,0,3.5,.05,1.2,11,'glass');desk('pod1',12,6,Math.PI/2,{m:'white',chair:'chairAccent'});desk('pod2',12,0.5,Math.PI/2,{m:'white',chair:'chairAccent'});
  dec('chair',{x:10.6,z:6,yaw:-Math.PI/2,m:'chairAccent'});dec('chair',{x:10.6,z:.5,yaw:-Math.PI/2,m:'chairAccent'});
  sofa('a',-12,8,3.4,0,'seatWhite');sofa('b',-8.4,10.6,2.6,Math.PI/2,'seatWhite');box('coffee',-10.6,0,9.6,1.2,.42,.7,'accent');
  box('podium',3.2,0,9.6,.7,1.05,.5,'white');plant(-hw+t+.7,hd-t-.8,1.2);plant(6.5,9.5,1.2);plant(-3.5,6.6,1.1);plant(hw-t-.8,-4.8,1.1);
  dec('screen',{x:-hw+t+.04,y:2.4,z:1.5,w:2.4,h:1.35,face:'x+',text:['PACIFIC TRUST','Coastal savings','Ask us about home loans']});dec('screen',{x:-hw+t+.04,y:2.4,z:5,w:2.4,h:1.35,face:'x+',text:['WELCOME','Open 8 AM - 9 PM','Every day']});
  dec('logo',{x:-4,y:3.2,z:-hd+t+.04,w:2.3,face:'z+'});
  for(const x of[-10,-3,4,11])for(const z of[-8,0,8])light(x,z,.25,4.2);
  /* the stone wall and the logo on it, mullions, the canopy and its columns, the turquoise fascia */
  box('stonewall',-10.3,0,fz+.12,8.6,7.6,.24,'white',true);dec('logo',{x:-10.3,y:2.4,z:fz+.27,w:4.1,face:'z+',panel:true});
  for(let x=-5;x<=hw-t;x+=2.2)if(Math.abs(x)>1.8)box('fin',x,0,fz+.15,.12,7.4,.3,'white',false);
  box('canopy',2.5,6.9,fz+2.4,14,.32,4.6,'white',false);box('canopy-edge',2.5,6.86,fz+4.7,14,.42,.08,'accent',false);for(const x of[-3,8])box('canopy-col',x,0,fz+4.2,.28,6.9,.28,'white',true);
  box('fascia',0,H-.6,fz+.36,W+.2,.75,.12,'accent',false);
  dec('hours',{x:2.6,y:1.2,z:fz+.04,face:'z+',onGlass:true});dec('open',{x:-2.6,y:2.2,z:fz+.04,face:'z+',onGlass:true});
  box('monument',-10.3,0,fz+4,3.4,.8,.6,'white');dec('logo',{x:-10.3,y:.85,z:fz+4,w:1.9,face:'z+',panel:true,double:true,stand:true});
 }
 else if(cfg.key==='ironwood'){
  /* old money: a stone front behind four tall columns, bronze doors, a high hall with green leather and dark wood */
  const fz=hd-5;shell(fz,{door:3.6,doorH:4.4,front:[{x0:-15,x1:-11,y0:1.2,y1:7.6,glass:true},{x0:-8,x1:-4,y0:1.2,y1:7.6,glass:true},{x0:4,x1:8,y0:1.2,y1:7.6,glass:true},{x0:11,x1:15,y0:1.2,y1:7.6,glass:true}],left:[{z0:-6,z1:-1,y0:1.5,y1:7,glass:true},{z0:2,z1:7,y0:1.5,y1:7,glass:true}],right:[{z0:-6,z1:-1,y0:1.5,y1:7,glass:true},{z0:2,z1:7,y0:1.5,y1:7,glass:true}],floor:'floorDark',ceiling:'ceilingWarm',plazaZ:hd});
  counterX(-hw+t,12,-4,[-14,-9,-4,1],{body:'wood',top:'counterTopStone',face:'woodFace',glassH:2.6});
  vault(-6,6,-hd+t,-8.8,'z+',0,{round:true,dw:3,dh:3,h:4.6,t:.8});
  desk('a',-15,-10.5,0);desk('b',-10.6,-10.5,0);desk('c',10.6,-10.5,0);desk('d',15,-10.5,0);wainscot('woodFace','gold',1.2,1.1);
  /* two glass-fronted offices on the right */
  wallX('office-div',5.2,14.2,hw-t,.12,3.4,[],'int','int',0);box('office-top',(14.2+hw-t)/2,3.4,5.2,hw-t-14.2,.1,.12,'int',false);
  wallZ('office-front',14.2,-.2,10.6,.08,3.4,[{z0:1.6,z1:2.8,y0:0,y1:2.4},{z0:7,z1:8.2,y0:0,y1:2.4}],'glass','glass',0);wallX('office-end',-.26,14.24,hw-t,.12,3.4,[],'int','int',0);
  desk('o1',17.6,2.6,-Math.PI/2);desk('o2',17.6,8,-Math.PI/2);
  sofa('a',-17.5,3.5,3.4,Math.PI/2,'seatGreen');sofa('b',-13.8,3.5,3.4,-Math.PI/2,'seatGreen');box('coffee',-15.6,0,3.5,1,.42,1.8,'wood');
  sofa('c',-6,6,3,0,'seatGreen');sofa('d',6,6,3,0,'seatGreen');
  plant(-hw+t+.7,fz-t-.8,1.2);plant(hw-t-.7,fz-t-.8,1.2);plant(13,-1.2,.9);
  dec('rug',{x0:-2.2,x1:2.2,z0:-3.3,z1:fz-t-.2,m:'rugGreen'});
  dec('logo',{x:0,y:6.1,z:-hd+t+.04,w:3.5,face:'z+'});
  for(const x of[-10,0,10])dec('chandelier',{x,y:H-.12,z:2.5,drop:2.6,r:1.1});for(const x of[-14,-4,6])light(x,-9.5,2,.5);
  /* the portico: a stone floor one step up, four columns, the beam over them with the name, a pediment */
  box('portico-floor',0,0,(fz+hd)/2,26,.035,hd-fz,'stoneFloor',false);
  for(const x of[-9,-3,3,9])box('column-'+x,x,.035,hd-1.1,1.2,9.585,1.2,'column',true,{col:true,r:.58});
  box('beam',0,9.62,hd-1.6,26,1.4,2.6,'stone');box('portico-roof',0,11.02,(fz+hd)/2+.15,26.4,.35,hd-fz+.5,'roof',false);
  dec('pediment',{x:0,y:11.37,z:hd-.2,w:26.6,h:3,d:hd-fz-.3,m:'stone'});dec('text',{x:0,y:9.85,z:hd-.27,w:9,h:.9,face:'z+',text:'IRONWOOD BANK',fg:'#2d2416',bg:null,font:'serif'});
  dec('logo',{x:0,y:5.2,z:fz+.05,w:3.2,face:'z+',panel:true});
  dec('hours',{x:2.8,y:1.3,z:fz+.04,face:'z+'});dec('open',{x:-2.8,y:2.3,z:fz+.04,face:'z+'});
  dec('lantern',{x:-2.6,y:3.4,z:fz+.15,face:'z+'});dec('lantern',{x:2.6,y:3.4,z:fz+.15,face:'z+'});
  classicDressing(fz,{door:3.6,windows:[[-15,-11],[-8,-4],[4,8],[11,15]],noQuoins:true,stone:true});
  box('monument',-15,0,hd+3,3.6,1.1,.6,'stone');dec('logo',{x:-15,y:1.15,z:hd+3,w:2.2,face:'z+',panel:true,double:true,stand:true});
  for(const x of[-12.5,12.5])box('hedge-'+x,x,0,hd+1.2,8,.9,1,'hedge',true);
 }
 else if(cfg.key==='metro-federal'){
  /* the big corporate bank: black glass with silver frames, a huge open lobby, five tellers, glass offices, screens */
  const fz=hd;shell(fz,{door:4,doorH:3.4,front:[{x0:-2,x1:2,y0:3.6,y1:13,glass:true},{x0:-hw+t,x1:-2,y0:.12,y1:13,glass:true},{x0:2,x1:hw-t,y0:.12,y1:13,glass:true}],left:[{z0:-6,z1:12,y0:.12,y1:13,glass:true}],right:[{z0:-6,z1:12,y0:.12,y1:13,glass:true}],floor:'floorPolish',ceiling:'ceilingWhite'});
  counterX(-18,14,-8,[-14,-9,-4,1,6],{body:'black',top:'counterTopWhite',face:'silverFace',glassH:2.3});
  vault(-hw+t,-14,-hd+t,-10,'x+',-13.6,{dw:2.4,dh:2.6,h:4.2,t:.8});
  for(const x of[-10,-5,0,5,10])desk('r'+x,x,-14.6,0,{m:'white',chair:'chairBlack'});desk('m1',-10,-12.2,Math.PI,{m:'white',chair:'chairBlack'});desk('m2',5,-12.2,Math.PI,{m:'white',chair:'chairBlack'});
  /* three glass offices on the right */
  wallZ('offices',16,-8,fz-t-2.5,.08,3.6,[{z0:-4.2,z1:-3,y0:0,y1:2.4},{z0:3.2,z1:4.4,y0:0,y1:2.4},{z0:10.6,z1:11.8,y0:0,y1:2.4}],'glass','glass',0);wallX('office-end-a',-8.06,16.04,hw-t,.12,3.6,[],'int','int',0);wallX('office-end-b',fz-t-2.44,16.04,hw-t,.12,3.6,[],'int','int',0);
  for(const z of[-.6,6.8])wallX('office-div'+z,z,16.04,hw-t,.12,3.6,[],'int','int',0);box('office-cap',(16+hw-t)/2,3.6,(-8+fz-t-2.5)/2,hw-t-16,.1,fz-t-2.5+8,'int',false);
  for(const z of[-4,3.3,10.6])desk('o'+z,21.5,z,-Math.PI/2,{m:'white',chair:'chairBlack'});
  box('reception',-8,0,11.5,5,1.1,1.2,'black');box('reception-top',-8,1.1,11.5,5.2,.06,1.4,'counterTopWhite');dec('monitor',{x:-8.6,y:1.16,z:11.1,yaw:Math.PI});
  sofa('a',-20,4,4,Math.PI/2,'chairBlack');sofa('b',-15,4,4,-Math.PI/2,'chairBlack');box('coffee',-17.5,0,4,1,.42,2,'metal');
  sofa('c',4,6,4,0,'chairBlack');sofa('d',10,6,4,0,'chairBlack');
  plant(-hw+t+.8,fz-t-.9,1.3);plant(hw-t-.8-9,fz-t-.9,1.3);plant(-2.6,6.2,1.1);plant(-19,-6,1.1);
  dec('screen',{x:-hw+t+.04,y:3,z:-3,w:4.2,h:2.4,face:'x+',text:['METRO FEDERAL','Platdo City Bank','Rates  -  Loans  -  Savings']});
  for(const x of[-14,-4,6])dec('screen',{x,y:4.2,z:-7.3,w:3,h:1.6,face:'z+',hang:H-.12,text:['NOW SERVING','Desk '+(x<0?(x<-10?'1':'3'):'5'),'Next please']});
  dec('logo',{x:-2,y:6.5,z:-hd+t+.04,w:6,face:'z+'});
  for(let x=-20;x<=20;x+=8)for(const z of[-14,-6,2,10])light(x,z,.3,5);
  /* silver mullions and floor bands, the sign over the canopy */
  for(let x=-hw+3;x<hw;x+=3)if(Math.abs(x)>2.2)box('mullion',x,0,fz+.14,.1,13,.2,'silver',false);for(const y of[4.6,9.2])box('band',0,y,fz+.17,W,.18,.22,'silver',false);
  box('canopy',0,4.1,fz+2.2,12,.35,4.4,'black',false);box('canopy-edge',0,4.06,fz+4.42,12,.45,.06,'silver',false);
  dec('logo',{x:0,y:9.4,z:fz+.32,w:5.6,face:'z+',panel:true});box('topband',0,13.05,fz+.12,W+.2,.95,.24,'black',false);
  dec('hours',{x:3.4,y:1.3,z:fz+.04,face:'z+',onGlass:true});dec('open',{x:-3.4,y:2.3,z:fz+.04,face:'z+',onGlass:true});
  box('monument',20,0,fz+2.8,4.4,1.2,.6,'black');dec('logo',{x:20,y:1.25,z:fz+2.8,w:3,face:'z+',panel:true,double:true,stand:true});
 }
 else{
  /* Rimberio: cream stone, six columns and a pediment like its logo, burgundy and gold, marble, private rooms, a grand vault */
  const fz=hd-6;shell(fz,{door:3.6,doorH:4.6,front:[{x0:-13,x1:-9,y0:1.2,y1:7.6,glass:true},{x0:-7,x1:-4,y0:1.2,y1:7.6,glass:true},{x0:4,x1:7,y0:1.2,y1:7.6,glass:true},{x0:9,x1:13,y0:1.2,y1:7.6,glass:true}],left:[{z0:-8,z1:-2,y0:1.5,y1:7.5,glass:true}],right:[{z0:-8,z1:-2,y0:1.5,y1:7.5,glass:true}],floor:'floorMarble',ceiling:'ceilingCream',plazaZ:hd});
  counterZ(-12,4,-12,[-8,-3,2],{body:'woodDark',top:'counterTopStone',face:'burgundyFace',glassH:2.5});
  vault(-8,8,-hd+t,-11,'z+',0,{round:true,dw:3.6,dh:3.6,h:5,t:.9});
  desk('a',-18,-8,Math.PI/2,{m:'woodDark',chair:'chairBurgundy'});desk('b',-18,-1,Math.PI/2,{m:'woodDark',chair:'chairBurgundy'});wainscot('woodDark','gold',1.2,1.1);
  box('reception',0,0,5.2,6,1.12,1.1,'woodDark');box('reception-top',0,1.12,5.2,6.2,.07,1.3,'counterTopStone');dec('goldEdge',{x:0,y:1.12,z:5.2,w:6.24,d:1.34});dec('monitor',{x:-1.2,y:1.19,z:4.85,yaw:Math.PI});
  /* two private consultation rooms on the right */
  wallZ('rooms',12,-6,fz-t,.18,4,[{z0:-1.6,z1:-.4,y0:0,y1:2.5},{z0:8.4,z1:9.6,y0:0,y1:2.5}],'int','int',0);wallX('room-div',4,12.09,hw-t,.18,4,[],'int','int',0);box('rooms-cap',(12+hw-t)/2,4,(-6+fz-t)/2,hw-t-12,.12,fz-t+6,'int',false);wallX('room-back',-6.09,12,hw-t,.18,4,[],'int','int',0);
  desk('p1',18,-1,-Math.PI/2,{m:'woodDark',chair:'chairBurgundy'});desk('p2',18,9,-Math.PI/2,{m:'woodDark',chair:'chairBurgundy'});
  for(const z of[-1,9]){dec('chair',{x:16.4,z:z-.6,yaw:Math.PI/2,m:'chairBurgundy'});dec('chair',{x:16.4,z:z+.6,yaw:Math.PI/2,m:'chairBurgundy'});plant(hw-t-.7,z+3.2,.9);}
  sofa('a',-4.5,-3,3.2,0,'seatBurgundy');sofa('b',4.5,-3,3.2,0,'seatBurgundy');sofa('c',-4.5,-7,3.2,Math.PI,'seatBurgundy');sofa('d',4.5,-7,3.2,Math.PI,'seatBurgundy');box('coffee1',-4.5,0,-5,1.6,.42,.9,'woodDark');box('coffee2',4.5,0,-5,1.6,.42,.9,'woodDark');
  plant(-hw+t+.8,fz-t-.9,1.3);plant(10.8,fz-t-.9,1.3);plant(-9.6,6,1.1);plant(9.6,-9.6,1.1);
  dec('rug',{x0:-1.6,x1:1.6,z0:6.1,z1:fz-t-.2,m:'rugBurgundy'});dec('rug',{x0:-7,x1:7,z0:-8.4,z1:-1.6,m:'rugBurgundy'});
  dec('logo',{x:0,y:6.6,z:-hd+t+.04,w:3.8,face:'z+'});dec('logo',{x:-hw+t+.04,y:3.2,z:-4,w:2.4,face:'x+'});
  for(const x of[-9,0,9])dec('chandelier',{x,y:H-.12,z:-5,drop:2.4,r:1.2});dec('chandelier',{x:0,y:H-.12,z:8,drop:2.4,r:1});for(const z of[-8,-2])light(-17,z,1.6,.5);
  box('portico-floor',0,0,(fz+hd)/2,31,.035,hd-fz,'marbleOut',false);
  for(const x of[-12.5,-7.5,-2.5,2.5,7.5,12.5])box('column-'+x,x,.035,hd-1.2,1.2,9.385,1.2,'column',true,{col:true,r:.58});
  box('beam',0,9.42,hd-1.8,31,1.3,3,'stone');box('portico-roof',0,10.72,(fz+hd)/2+.15,31.4,.35,hd-fz+.5,'roof',false);
  dec('pediment',{x:0,y:11.07,z:hd-.2,w:31.6,h:3.4,d:hd-fz-.3,m:'stone'});dec('text',{x:0,y:9.62,z:hd-.33,w:9.5,h:.95,face:'z+',text:'RIMBERIO',fg:'#b8862c',bg:null,font:'serif'});
  dec('logo',{x:0,y:5.4,z:fz+.05,w:3.4,face:'z+',panel:true});
  dec('hours',{x:2.9,y:1.3,z:fz+.04,face:'z+'});dec('open',{x:-2.9,y:2.3,z:fz+.04,face:'z+'});
  dec('lantern',{x:-2.7,y:3.6,z:fz+.15,face:'z+'});dec('lantern',{x:2.7,y:3.6,z:fz+.15,face:'z+'});
  classicDressing(fz,{door:3.6,windows:[[-13,-9],[-7,-4],[4,7],[9,13]],noQuoins:true,stone:true,gold:true});
  /* the plaza: a fountain, clipped hedges, lamp posts */
  const fx=-9,fzc=hd+7.5;for(const s of[-1,1]){box('fountain-n'+s,fx,0,fzc+s*2.025,4.4,.6,.35,'stone',true);box('fountain-e'+s,fx+s*2.025,0,fzc,.35,.6,3.7,'stone',true);}box('fountain-floor',fx,0,fzc,3.7,.12,3.7,'stoneDark',false);dec('water',{x:fx,y:.42,z:fzc,w:3.7,d:3.7});box('fountain-mid',fx,.12,fzc,.6,1.9,.6,'stone',true);box('planter-big',9,0,fzc,2.6,.7,2.6,'stone',true);dec('plant',{x:9,z:fzc,y:.7,s:2.2});
  for(const x of[-14,14])box('hedge-'+x,x,0,hd+3,6,.9,1,'hedge',true);for(const x of[-7,7])dec('lamppost',{x,z:hd+9.5});
  box('monument',-15,0,hd+11,4,1.1,.6,'stone');dec('logo',{x:-15,y:1.15,z:hd+11,w:2.4,face:'z+',panel:true,double:true,stand:true});
 }
 /* the classic dressing of a stone or brick front: a plinth, a cornice, a parapet, quoins at the corners, awnings */
 function classicDressing(fz,o){const fw=fz+.04;const dl=-o.door/2,dr=o.door/2;
  box('plinth-l',(-hw+dl)/2,0,fw,dl+hw,.6,.08,o.stone?'stoneDark':'stone',false);box('plinth-r',(hw+dr)/2,0,fw,hw-dr,.6,.08,o.stone?'stoneDark':'stone',false);
  for(const s of[-1,1])box('plinth-s'+s,s*(hw+.04),0,(fz-hd)/2,.08,.6,fz+hd,o.stone?'stoneDark':'stone',false);
  box('cornice-f',0,H-1.25,fz+.16,W+.32,.42,.32,o.gold?'gold':'stone',false);for(const s of[-1,1])box('cornice-s'+s,s*(hw+.16),H-1.25,(fz-hd)/2,.32,.42,fz+hd,o.gold?'gold':'stone',false);
  box('parapet-f',0,H+.35,fz+.1,W+.4,.65,.2,o.stone?'stone':'ext',false);box('parapet-b',0,H+.35,-hd-.1,W+.4,.65,.2,o.stone?'stone':'ext',false);for(const s of[-1,1])box('parapet-s'+s,s*(hw+.1),H+.35,(fz-hd)/2,.2,.65,fz+hd,o.stone?'stone':'ext',false);
  if(!o.noQuoins)for(const s of[-1,1])for(let y=.6,i=0;y<H-1.4;y+=.55,i++){const long=i%2?.5:.85;box('quoin-f'+s+i,s*(hw-long/2+.06),y,fz+.06,long,.5,.12,'stone',false);box('quoin-s'+s+i,s*(hw+.06),y,fz-(i%2?.85:.5)/2+.06,.12,.5,i%2?.85:.5,'stone',false);}
  for(const [a,b]of o.windows){box('sill-'+a,(a+b)/2,(o.sillY||1.2)-.1,fz+.1,b-a+.3,.1,.2,'stone',false);if(o.awning)box('awning-'+a,(a+b)/2,4.75,fz+.6,b-a+.4,.12,1.2,o.awning,false),box('valance-'+a,(a+b)/2,4.5,fz+1.23,b-a+.4,.25,.06,o.awning,false);}}

 /* the points the game uses */
 pts.interaction=pts.queue[0]||pts.entrance;
 return{site,cfg,parts:P,decor:DEC,points:pts};
}

/* ---- the world ---- */
/* the five banks as places, after the dealerships (their sizes are the world footprint) */
function replace(services){for(const s of SITES){const f=footprint(s),c=CFG.byId[s.id];services.push([s.id,c.name,'bank',s.x,s.z,f.w,f.d,s.H]);}}
const wp=(site,y,p)=>{const c=toWorld(site,p.x,p.z);return{x:c.x,y,z:c.z};};
/* the place's own points (from world.js, before it joins the lists) */
function setup(s){const site=siteById[s.id],pl=plan(s.id);if(!site||!pl)return;const P=pl.points,c=CFG.byId[s.id];
 s.bank=site.id;s.bankKey=c.key;s.mapLabel='Bank · open 8 AM - 9 PM';s.signSubtitle='BANKING HOURS 8 AM - 9 PM';s.face=site.face;s.yaw=YAW[site.face];
 s.entrance=wp(site,s.y,P.entrance);s.doorway=wp(site,s.y,P.doorway);s.interaction=wp(site,s.y,P.interaction);s.doorWidth=P.door.w;
 s.staff=P.tellers[0]?wp(site,s.y,P.tellers[0]):null;s.bankPoints=P;}
/* V17.7: where the vault door stands once it has swung open (plan frame): out from the wall face by its width, on the hinge
 * side (the back of the bank), half a metre thick */
function swing(V){const d=V.door,L=V.look,f=d.t/2+.02;if(V.side==='z+'){const xh=d.x-L.W/2;return{x0:xh-.5,x1:xh,z0:d.z+f,z1:d.z+f+L.W,hinge:{x:xh,z:d.z+f}};}
 const zh=d.z-L.W/2,x0=V.side==='x+'?d.x+f:d.x-f-L.W;return{x0,x1:x0+L.W,z0:zh-.5,z1:zh,hinge:{x:V.side==='x+'?d.x+f:d.x-f,z:zh}};}
/* the solid parts, the front door and the vault door (instead of the plain walls every other place gets) */
function build(world,s,api){const site=siteById[s.id],pl=plan(s.id);if(!site||!pl)return;const y=s.y,id=s.id;
 for(const p of pl.parts){if(!p.s)continue;const b=worldBox(site,p);api.box(id+':'+p.k+'@'+Math.round(p.x*10)+','+Math.round(p.z*10),b.x,y+p.y,b.z,b.w,p.h,b.d,p.m==='glass'?'glass':p.col||p.m==='column'?'masonry':['wood','desk','woodDark','counter'].includes(p.m)?'wood':'masonry',{furniture:p.y<.2&&p.h<2.6&&!p.skin,bankPart:true,building:id});}
 const dp=pl.points.door,dc=toWorld(site,dp.x,dp.z),sw=sideways(site);
 const door={id:id+':door',serviceId:id,x:dc.x,y,z:dc.z,w:dp.w,h:dp.h,open:true,progress:1,push:false,bank:true,axis:sw?'z':'x'};world.doors.push(door);
 door.collider=api.box(door.id,dc.x,y,dc.z,sw?.25:dp.w,dp.h,sw?dp.w:.25,'glass',{enabled:false,door:true});
 const v=pl.points.vault.door,vc=toWorld(site,v.x,v.z),along=(v.axis==='x')!==sw;/* along: the door runs along world x */
 const vault={id:id+':vault',serviceId:id,x:vc.x,y,z:vc.z,w:v.w,h:v.h,open:false,locked:true,progress:0,push:false,bank:true,vault:true,axis:along?'x':'z'};world.doors.push(vault);
 /* V17.7: the closed door's solid covers the door as drawn, out to its face (a sticky bomb sits on the steel, not inside it);
  * open, the door has swung out on its hinge (the back end) and stands square to the wall: a second solid there */
  const L=pl.points.vault.look,out=pl.points.vault.side==='z+'?[0,1]:pl.points.vault.side==='x+'?[1,0]:[-1,0],cc=toWorld(site,v.x+out[0]*L.ex/2,v.z+out[1]*L.ex/2);
  vault.collider=api.box(vault.id,cc.x,y,cc.z,along?L.W:v.t+L.ex,L.H,along?v.t+L.ex:L.W,'metal',{enabled:true,door:true});
  {const sw2=swing(pl.points.vault),oc=toWorld(site,(sw2.x0+sw2.x1)/2,(sw2.z0+sw2.z1)/2),ow=sw2.x1-sw2.x0,od=sw2.z1-sw2.z0;vault.openCollider=api.box(vault.id+'-open',oc.x,y,oc.z,sw?od:ow,L.H,sw?ow:od,'metal',{enabled:false,door:true});}
 (world.banks||(world.banks=[])).push({id,site,service:s,door,vault,state:'open'});}
/* the plain filler buildings, trees and loose props standing on a bank's plot, plaza or car park go (never a home) */
function clear(world,api){const rects=[];for(const site of SITES){const f=footprint(site),plaza=site.plaza||4,c=toWorld(site,0,site.D/4+plaza/2);
  const sw=sideways(site);rects.push({x:site.x,z:site.z,w:f.w,d:f.d});rects.push({x:c.x,z:c.z,w:sw?site.D/2+plaza:site.W+6,d:sw?site.W+6:site.D/2+plaza});const L=site.lot;rects.push({x:(L.x0+L.x1)/2,z:(L.z0+L.z1)/2,w:L.x1-L.x0,d:L.z1-L.z0});}
 const hit=(b,r,m)=>Math.abs(b.x-r.x)<(b.w+r.w)/2+m&&Math.abs(b.z-r.z)<(b.d+r.d)/2+m,home=b=>b.interior||b.apartment||b.house||b.style==='townhouse'||b.style==='shelter'||b.style==='house'||b.style==='apartment'||String(b.id).startsWith('house-')||String(b.id).startsWith('apt-')||world.services.some(s=>s.id===b.id);
 let gone=0;for(let i=world.buildings.length-1;i>=0;i--){const b=world.buildings[i];if(home(b)||!Number.isFinite(b.w))continue;if(!rects.some(r=>hit(b,r,1.2)))continue;for(const c of world.colliders.filter(c=>c.id===b.id||String(c.id).startsWith(b.id+':')||c.buildingId===b.id))api.removeBox(c);world.buildings.splice(i,1);gone++;}
 for(let i=world.props.length-1;i>=0;i--){const p=world.props[i];if(['dock','helipad','windsock','tower'].includes(p.kind))continue;if(!rects.some(r=>hit({x:p.x,z:p.z,w:p.w||1,d:p.d||1},r,.4)))continue;for(const c of world.colliders.filter(c=>c.id===p.id||(p.collisionIds||[]).includes(c.id)))api.removeBox(c);world.props.splice(i,1);}
 world.bankClearing=gone;return gone;}

/* ---- the opening hours ---- */
const inside=(b,p)=>{if(!p||!Number.isFinite(p.x))return false;const l=toLocal(b.site,p.x,p.z),q=plan(b.id).points.inside;return l.x>q.x0-.2&&l.x<q.x1+.2&&l.z>q.z0-.2&&l.z<q.z1+.6&&Math.abs((p.y||0)-b.door.y)<4;};
/* the front door is open from 8 AM to 9 PM; after closing it stays open only while somebody is still inside (so nobody is
 * shut in), then locks. hour = the shared clock (dayTime*24). people = the players (and anyone else who must get out). */
function run(world,hour,people=[]){const open=CFG.isOpenHour(hour),prep=CFG.preparing(hour);
 for(const b of world.banks||[]){const someone=people.some(p=>inside(b,p)),shut=!!b.unavailable/* V17.7: recovering from a robbery */,want=open&&!shut||someone||!!b.lifeBusy/* V17.6: staff and customers passing through (bank-life.js) */||!!b.robBusy/* V17.7: a robbery under way */;b.hoursOpen=open;b.state=b.robState==='active'?'robbery':shut?'unavailable':open?'open':prep?'preparing':'closed';b.shutIn=!open&&someone;
  if(!!b.door.open!==want){b.door.open=want;b.door.locked=!want;if(b.door.collider)b.door.collider.enabled=!want;world.navigationRevision=(world.navigationRevision||0)+1;}}}
function bankAt(world,x,z,r=0){return(world.banks||[]).find(b=>{const l=toLocal(b.site,x,z),q=plan(b.id).points.inside;return l.x>q.x0-r&&l.x<q.x1+r&&l.z>q.z0-r&&l.z<q.z1+r;})||null;}
/* the prompt at a locked front door */
function prompt(sim){const p=sim.player,b=(sim.world.banks||[]).find(b=>Math.hypot(b.door.x-p.x,b.door.z-p.z)<3.2&&Math.abs(b.door.y-p.y)<3);if(!b||b.door.open)return null;const l=toLocal(b.site,p.x,p.z);if(l.z<plan(b.id).points.doorway.z)return null;if(b.unavailable&&b.hoursOpen)return{text:'BANK TEMPORARILY UNAVAILABLE · Recovering from a recent robbery'};return{text:'BANK CLOSED · Opens at 8:00 AM'};}
function status(world,id,hour){const b=(world.banks||[]).find(b=>b.id===id);if(!b)return null;const open=CFG.isOpenHour(hour);/* V17.7 */if(b.robState==='active')return{open,robbery:true,text:'Robbery in progress',hours:'8:00 AM - 9:00 PM, every day'};if(b.unavailable)return{open:false,unavailable:true,text:'Temporarily unavailable · recovering from a robbery',hours:'8:00 AM - 9:00 PM, every day'};return{open,text:open?'Open now · closes at 9:00 PM':'Closed · opens at 8:00 AM',hours:'8:00 AM - 9:00 PM, every day'};}
return{SITES,siteById,YAW,toWorld,toLocal,worldBox,footprint,plan,replace,setup,build,clear,run,inside,bankAt,prompt,status,sideways,swing};
});
/* V17.8: the police stations of Platdo City. Five stations spread over the city (headquarters downtown, a precinct by the
 * harbour, one out west, one on the coast road, one up by the airport), open day and night. One measured plan per station
 * (outer walls and windows, the public lobby with its reception counter, the officers' room, dispatch, the briefing room,
 * the break room, storage, the holding cells, the vehicle garage, the car park with its marked bays, the forecourt) that
 * both the collision (here, on the host and in the game) and the look (city-police-look.js) are made from, plus the points
 * the officers and their cars will use (posts, seats, bays, garage doors, the side door, the way out to the street).
 * Local frame of a plan: x across, z out of the front (the street side), y up from the floor; the front door is at x=0.
 * Every plan is laid out with its car park on the right (+x) and mirrored when the car park is on the left. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.CityPoliceStations=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
/* where each station stands (world): the centre of its building, the way its front faces, its size (W across the front,
 * D deep, H tall), F the forecourt in front, walk the pavement to the road, lot = which side its car park is on
 * (+1 the station's right, -1 its left), LW the car park's width, GD the garage's depth at the back of the car park */
const SITES=[
 {id:'police-hq',name:'Platdo City Police Headquarters',short:'Headquarters',x:-197,z:382,face:'north',W:40,D:28,H:13,F:9,walk:3,lot:-1,LW:21,GD:8,door:3.2,style:'civic',street:'Exchange Avenue',area:'Glassline'},
 {id:'police-harbor',name:'Harbor Precinct',short:'Harbor Precinct',x:-52,z:627,face:'south',W:34,D:26,H:9.4,F:7,walk:3,lot:1,LW:21,GD:7,door:2.6,style:'brick',street:'Foundry Way',area:'Old Quay'},
 {id:'police-west',name:'West Precinct',short:'West Precinct',x:-651,z:548,face:'east',W:36,D:26,H:9.4,F:7,walk:3,lot:-1,LW:21,GD:8,door:2.6,style:'block',street:'West Circuit',area:'West Circuit'},
 {id:'police-seaglass',name:'Seaglass Precinct',short:'Seaglass Precinct',x:229,z:236,face:'east',W:34,D:26,H:9.4,F:7,walk:3,lot:-1,LW:21,GD:7,door:2.6,style:'coastal',street:'Seaglass Drive',area:'Palmstrand'},
 {id:'police-northpoint',name:'Northpoint Station',short:'Northpoint Station',x:-229,z:-1000,face:'west',W:34,D:26,H:9.4,F:7,walk:3,lot:1,LW:21,GD:8,door:2.6,style:'stone',street:'Airport Road',area:'Northpoint'}
];
const siteById=Object.fromEntries(SITES.map(s=>[s.id,s]));
const YAW={south:0,north:Math.PI,east:Math.PI/2,west:-Math.PI/2};
function toWorld(site,lx,lz){switch(site.face){case'north':return{x:site.x-lx,z:site.z-lz};case'east':return{x:site.x+lz,z:site.z-lx};case'west':return{x:site.x-lz,z:site.z+lx};default:return{x:site.x+lx,z:site.z+lz};}}
function toLocal(site,wx,wz){const dx=wx-site.x,dz=wz-site.z;switch(site.face){case'north':return{x:-dx,z:-dz};case'east':return{x:-dz,z:dx};case'west':return{x:dz,z:-dx};default:return{x:dx,z:dz};}}
const sideways=site=>site.face==='east'||site.face==='west';
function worldBox(site,p){const c=toWorld(site,p.x,p.z),sw=sideways(site);return{x:c.x,z:c.z,w:sw?p.d:p.w,d:sw?p.w:p.d};}
function footprint(site){const sw=sideways(site);return{w:sw?site.D:site.W,d:sw?site.W:site.D};}
const CEIL=3.6,G=1;
/* the car park, the garage and the whole plot in the plan frame (car park on the right before mirroring) */
function lotOf(site){const hw=site.W/2,hd=site.D/2,xa=hw+G,xb=hw+G+site.LW,zs=-hd+site.GD,ze=hd+site.F;return{xa,xb,zs,ze,aisle:(xa+xb)/2,hw,hd};}

/* ---- the plans ---- */
const plans=new Map();
function plan(id){if(plans.has(id))return plans.get(id);const site=siteById[id];if(!site)return null;const p=make(site);plans.set(id,p);return p;}
function make(site){
 const{W,D,H}=site,hw=W/2,hd=D/2,t=.4,P=[],DEC=[],big=W>=38;
 const X0=-hw+t,X1=hw-t,Z0=-hd+t,Z1=hd-t,L=big?7.5:6.5,zF=Z1-8.5,zB=Z0+8.6,zC=Z0+3.8,zd=(zB+zF)/2;
 const storW=big?8.4:7.2,holdW=big?15.6:13.2,xs=X0+storW,hx=X1-holdW,nCells=big?4:3,dW=site.door||2.6,dH=2.75;
 const pts={posts:[],seats:[],bays:[],cells:[],garage:[],lights:[]};
 const box=(k,x,y,z,w,h,d,m,s=true,extra)=>{if(w>.005&&h>.005&&d>.005)P.push({k,x,y,z,w,h,d,m,s,...extra});};
 const dec=(type,o)=>DEC.push({type,...o});
 const post=(id,kind,x,z,yaw,extra)=>pts.posts.push({id,kind,x,z,yaw,...extra});
 /* a wall along x at plane z (centre of its thickness) from x0 to x1, with openings {x0,x1,y0,y1,glass}; glass:'dark' is
  * an upper-storey window (dark glass, the rooms up there are not built); out = which side is outdoors (+1 / -1 along z,
  * 0 inside) and gets material m, the other side mi */
 function wallX(k,z,x0,x1,th,h,holes,m,mi,out){const xs2=new Set([x0,x1]);for(const o of holes){xs2.add(Math.max(x0,Math.min(x1,o.x0)));xs2.add(Math.max(x0,Math.min(x1,o.x1)));}const a=[...xs2].sort((p,q)=>p-q);let n=0;
  for(let i=0;i<a.length-1;i++){const u=a[i],v=a[i+1];if(v-u<.005)continue;const mid=(u+v)/2,hs=holes.filter(o=>o.x0<=mid&&o.x1>=mid).sort((p,q)=>p.y0-q.y0);let y=0;
   for(const o of hs){if(o.y0>y)box(k+'-'+(n++),mid,y,z,v-u,o.y0-y,th,m,true,{skin:'z',out,mi});if(o.glass)box(k+'-g'+(n++),mid,o.y0,z,v-u,o.y1-o.y0,o.glass==='dark'?.08:.05,o.glass==='dark'?'winDark':'glass',o.glass!=='dark');y=Math.max(y,o.y1);}
   if(h>y)box(k+'-'+(n++),mid,y,z,v-u,h-y,th,m,true,{skin:'z',out,mi});}}
 function wallZ(k,x,z0,z1,th,h,holes,m,mi,out){const zs2=new Set([z0,z1]);for(const o of holes){zs2.add(Math.max(z0,Math.min(z1,o.z0)));zs2.add(Math.max(z0,Math.min(z1,o.z1)));}const a=[...zs2].sort((p,q)=>p-q);let n=0;
  for(let i=0;i<a.length-1;i++){const u=a[i],v=a[i+1];if(v-u<.005)continue;const mid=(u+v)/2,hs=holes.filter(o=>o.z0<=mid&&o.z1>=mid).sort((p,q)=>p.y0-q.y0);let y=0;
   for(const o of hs){if(o.y0>y)box(k+'-'+(n++),x,y,mid,th,o.y0-y,v-u,m,true,{skin:'x',out,mi});if(o.glass)box(k+'-g'+(n++),x,o.y0,mid,o.glass==='dark'?.08:.05,o.y1-o.y0,v-u,o.glass==='dark'?'winDark':'glass',o.glass!=='dark');y=Math.max(y,o.y1);}
   if(h>y)box(k+'-'+(n++),x,y,mid,th,h-y,v-u,m,true,{skin:'x',out,mi});}}
 /* the upper storeys' window rows */
 const rows=[];for(let y=CEIL+1.1;y+2.0<H-.7;y+=3.4)rows.push([y,y+2.0]);
 const upX=(a,b,skip=0)=>{const out=[],n=Math.max(1,Math.round((b-a)/3.1)),st=(b-a)/n;for(let i=0;i<n;i++){const c=a+st*(i+.5);if(skip&&Math.abs(c)<skip)continue;for(const[y0,y1]of rows)out.push({x0:c-.75,x1:c+.75,y0,y1,glass:'dark'});}return out;};
 const upZ=(a,b)=>{const out=[],n=Math.max(1,Math.round((b-a)/3.1)),st=(b-a)/n;for(let i=0;i<n;i++){const c=a+st*(i+.5);for(const[y0,y1]of rows)out.push({z0:c-.75,z1:c+.75,y0,y1,glass:'dark'});}return out;};

 /* ---- the outer walls ---- */
 const skip=big?4.2:3.2;
 wallX('front',hd-t/2,-hw+t,hw-t,t,H,[{x0:-dW/2,x1:dW/2,y0:0,y1:dH},
  {x0:-L+.7,x1:-dW/2-.45,y0:.15,y1:2.95,glass:true},{x0:dW/2+.45,x1:L-.7,y0:.15,y1:2.95,glass:true},
  {x0:X0+1.2,x1:X0+3.4,y0:1,y1:2.7,glass:true},{x0:-L-3.4,x1:-L-1.2,y0:1,y1:2.7,glass:true},
  {x0:L+1.2,x1:L+3.4,y0:1,y1:2.7,glass:true},{x0:X1-3.4,x1:X1-1.2,y0:1,y1:2.7,glass:true},...upX(X0+.6,X1-.6,skip)],'ext','int',1);
 wallX('back',-hd+t/2,-hw+t,hw-t,t,H,upX(X0+.6,X1-.6),'ext','int',-1);
 /* the left side: the briefing room's screen wall (no windows), two windows on the officers' room, a high slit in storage */
 wallZ('left',-hw+t/2,-hd,hd,t,H,[{z0:zB+1,z1:zB+3,y0:1.2,y1:2.7,glass:true},{z0:zF-3,z1:zF-1,y0:1.2,y1:2.7,glass:true},{z0:Z0+1.5,z1:zB-1.5,y0:2.25,y1:2.95,glass:true},...upZ(-hd+.8,hd-.8)],'ext','int',-1);
 /* the right side (the car park): the break room's windows, the staff door out to the cars, one window */
 wallZ('right',hw-t/2,-hd,hd,t,H,[{z0:zF+1.2,z1:zF+3.4,y0:1,y1:2.7,glass:true},{z0:zF+5,z1:zF+7.2,y0:1,y1:2.7,glass:true},{z0:zd-.7,z1:zd+.7,y0:0,y1:2.4},{z0:zF-2.6,z1:zF-1.2,y0:1.2,y1:2.7,glass:true},...upZ(-hd+.8,hd-.8)],'ext','int',1);
 box('roof',0,H,0,W+.4,.35,D+.4,'roof');
 dec('ceiling',{x0:X0,x1:X1,z0:Z0,z1:Z1,y:CEIL-.12,m:'ceiling'});
 /* floors: the public lobby, carpet in briefing, tiles in the break room, vinyl in the staff areas, bare concrete in the cells */
 for(const[x0,x1,z0,z1,m]of[[-L,L,zF,Z1,'floorPub'],[X0,-L,zF,Z1,'floorCarpet'],[L,X1,zF,Z1,'floorBreak'],[X0,X1,zB,zF,'floorStaff'],[X0,xs,Z0,zB,'floorStaff'],[xs,hx,Z0,zB,'floorDispatch'],[hx,X1,zC,zB,'floorStaff'],[hx,X1,Z0,zC,'floorCell']])dec('floor',{x0,x1,z0,z1,m});

 /* ---- the rooms ---- */
 /* the front: briefing (left), the public lobby (middle, the reception counter in its back wall), the break room (right) */
 const cx0=-L+1,cx1=L-3.2,cc=(cx0+cx1)/2,cw=cx1-cx0;
 wallX('brief-back',zF,X0,-L-.1,.15,CEIL,[{x0:-L-2.7,x1:-L-1.5,y0:0,y1:2.3}],'staff','staff',0);
 wallX('break-back',zF,L+.1,X1,.15,CEIL,[{x0:L+1.5,x1:L+2.7,y0:0,y1:2.3}],'staff','staff',0);
 wallX('lobby-back',zF,-L-.1,L+.1,.2,CEIL,[{x0:cx0,x1:cx1,y0:0,y1:2.45},{x0:L-2.6,x1:L-1.4,y0:0,y1:2.3}],'pub','staff',1);
 wallZ('lobby-l',-L,zF+.1,Z1,.2,CEIL,[],'pub','staff',1);wallZ('lobby-r',L,zF+.1,Z1,.2,CEIL,[],'pub','staff',-1);
 /* the back: storage (left), dispatch behind glass (middle), the holding cells (right) */
 wallX('stor-front',zB,X0,xs+.075,.15,CEIL,[{x0:xs-2.3,x1:xs-1.1,y0:0,y1:2.3}],'staff','staff',0);
 wallZ('stor-side',xs,Z0,zB-.075,.15,CEIL,[],'staff','staff',0);
 wallX('disp-glass',zB,xs+.075,hx-.1,.06,CEIL,[{x0:hx-2.7,x1:hx-1.5,y0:0,y1:2.3}],'glass','glass',0);
 wallX('hold-front',zB,hx-.1,X1,.2,CEIL,[{x0:hx+1.2,x1:hx+2.4,y0:0,y1:2.3}],'staff','staff',0);
 wallZ('hold-side',hx,Z0,zB-.1,.2,CEIL,[],'staff','staff',0);

 /* the reception counter: a solid counter in the lobby's back wall, glass above it with a speaking slot at each window */
 box('reception',cc,0,zF,cw,1.05,.9,'counter',true,{furn:true});box('reception-top',cc,1.05,zF+.06,cw+.08,.06,1.12,'counterTop');
 box('reception-face',cc,.08,zF+.47,cw-.1,.9,.04,'counterFace',false);
 const wins=[cc-cw/4,cc+cw/4];{const xs3=[cx0,cx1];for(const x of wins)xs3.push(x-.32,x+.32);xs3.sort((a,b)=>a-b);for(let i=0;i<xs3.length-1;i++){const u=xs3[i],v=xs3[i+1];if(v-u<.01)continue;const mid=(u+v)/2,slot=wins.some(x=>Math.abs(x-mid)<.31),yb=slot?1.45:1.11;box('reception-glass-'+i,mid,yb,zF,v-u,2.45-yb,.03,'glass',true);}}
 for(let i=0;i<wins.length;i++){const x=wins[i];dec('monitor',{x,y:1.11,z:zF-.3,yaw:Math.PI});dec('chair',{x,z:zF-1.05,yaw:0,m:'chair'});post('reception-'+i,'sit',x,zF-1.05,0,{room:'reception'});pts.posts.push({id:'counter-'+i,kind:'public',x,z:zF+1.25,yaw:Math.PI,room:'lobby'});}
 dec('bell',{x:cc,y:1.11,z:zF+.4});dec('emblem',{x:cc-cw/4,y:2.56,z:zF+.105,w:.82,face:'z+'});dec('plate',{x:cc+cw/4,y:2.62,z:zF+.105,w:1.7,h:.42,face:'z+',lines:['RECEPTION','Front desk'],bg:'navy',fg:'#ffffff'});
 dec('plate',{x:L-2,y:2.4,z:zF+.105,w:1.3,h:.34,face:'z+',lines:['STAFF ONLY','Authorized personnel'],bg:'red',fg:'#ffffff'});
 dec('leaf',{x:L-2,z:zF,w:1.2,h:2.3,axis:'x',hinge:-1,m:'doorStaff'});
 /* the waiting area */
 const seatRow=(k,x,z,len,yaw,room)=>{const sw=Math.abs(Math.sin(yaw))>.5;box('seats-'+k,x,0,z,sw?.55:len,.45,sw?len:.55,'none',true,{furn:true});dec('seatRow',{x,z,len,yaw});const n=Math.max(1,Math.round(len/.62));for(let i=0;i<n;i++){const f=(i+.5)/n-.5;pts.seats.push({x:x+(sw?Math.sin(yaw)*.08:f*len),z:z+(sw?f*len:Math.cos(yaw)*.08),yaw,room});}};
 seatRow('lobby-l',-L+.42,(zF+Z1)/2+.6,3.8,Math.PI/2,'lobby');seatRow('lobby-r',L-.42,(zF+Z1)/2+.9,3.2,-Math.PI/2,'lobby');
 dec('board',{x:-L+.135,y:1.25,z:(zF+Z1)/2+.6,w:2.6,h:1.05,face:'x+',lines:['COMMUNITY NOTICES','Neighbourhood watch meets on Thursdays','Lost property at the front desk','In an emergency, call for help at once'],tone:'cork'});
 dec('poster',{x:L-.135,y:1.45,z:(zF+Z1)/2+.9,w:.8,h:1.05,face:'x-',lines:['LOCK IT','Keep your car locked','and your keys with you']});
 dec('clock',{x:0,y:3.08,z:Z1-.03,face:'z-'});dec('mat',{x0:-dW/2-.35,x1:dW/2+.35,z0:Z1-1.7,z1:Z1-.06});
 box('cooler',-L+.42,0,zF+1.25,.42,1.1,.42,'none',true,{furn:true});dec('cooler',{x:-L+.42,z:zF+1.25});
 for(const x of[-L+.6,L-.6]){box('planter-in',x,0,Z1-.62,.6,.5,.6,'planter',true,{furn:true});dec('plant',{x,z:Z1-.62,y:.5,s:1});}
 dec('leafGlass',{x:0,z:hd-t-.06,w:dW,h:dH-.04,axis:'x'});
 for(const x of[-L/2,L/2])for(const z of[zF+2.4,Z1-2.4])dec('glowPanel',{x,y:CEIL-.13,z,w:1.2,d:1.2});
 /* the officers' room: three clusters of desks facing each other, cabinets, a shift board, a case board */
 const zm=zd-(D>=28?.5:.6),clusters=big?[[X0+2.2,3],[-10,4],[8,4]]:[[X0+2.2,3],[-7.4,3],[7.4,3]];let dn=0;
 const desk=(k,x,z,ry,o={})=>{const w=o.w||1.5,d=o.d||.8,sw=Math.abs(Math.sin(ry))>.5;box('desk-'+k,x,0,z,sw?d:w,.76,sw?w:d,o.m||'desk',true,{furn:true});dec('monitor',{x:x-Math.sin(ry)*.12,y:.76,z:z-Math.cos(ry)*.12,yaw:ry});dec('deskStuff',{x:x+Math.cos(ry)*.45,y:.76,z:z-Math.sin(ry)*.45,yaw:ry});const cx=x+Math.sin(ry)*.75,cz=z+Math.cos(ry)*.75;dec('chair',{x:cx,z:cz,yaw:ry+Math.PI,m:o.chair||'chair'});post(o.post||('desk-'+k),'sit',cx,cz,ry+Math.PI,{room:o.room||'bullpen'});};
 for(const[x0c,n]of clusters){for(let i=0;i<n;i++){const x=x0c+i*1.6;desk('a'+(dn),x,zm+.45,0);desk('b'+(dn++),x,zm-.45,Math.PI);}box('desk-screen-'+x0c,x0c+(n-1)*.8,.76,zm,n*1.6-.1,.36,.04,'panel',false);}
 for(let x=X0+.6;x<=xs-2.7;x+=.95){box('cabinet-'+Math.round(x*10),x,0,zB+.4,.9,1.3,.6,'cabinet',true,{furn:true});dec('cabinet',{x,z:zB+.4,face:'z+'});}
 dec('printer',{x:X0+.6,y:1.3,z:zB+.4});
 dec('board',{x:(X0-L-2.7)/2,y:1.05,z:zF-.075-.03,w:2.6,h:1.2,face:'z-',lines:['SHIFT BOARD','Patrol A  ·  Patrol B  ·  Traffic','Briefings 7:00 AM and 7:00 PM'],tone:'white'});
 dec('board',{x:(L+2.7+X1)/2,y:1.05,z:zF-.075-.03,w:2.4,h:1.2,face:'z-',lines:['CASE BOARD','Open cases  ·  Leads  ·  Updates'],tone:'cork'});
 box('cooler-b',X1-.45,0,zF-.5,.42,1.1,.42,'none',true,{furn:true});dec('cooler',{x:X1-.45,z:zF-.5});
 box('planter-b',X0+.55,0,zF-.6,.6,.5,.6,'planter',true,{furn:true});dec('plant',{x:X0+.55,z:zF-.6,y:.5,s:1});
 dec('leaf',{x:hw-t/2,z:zd,w:1.4,h:2.4,axis:'z',hinge:-1,m:'doorSteel'});
 /* the direction sign hanging just inside the staff door */dec('hang',{x:L-2,y:2.3,z:zF-1.7,w:1.5,h:1.02,face:'z+',items:[['BRIEFING ROOM',-1],['STORAGE',-1],['DISPATCH',0],['HOLDING CELLS',0],['BREAK ROOM',1],['VEHICLE EXIT',1]]});
 dec('plate',{x:X1-.03,y:2.5,z:zd,w:1.3,h:.3,face:'x-',lines:['EXIT  ·  VEHICLES'],bg:'green',fg:'#ffffff'});
 for(let x=X0+2.5;x<X1-1;x+=4.2)for(const z of[zB+1.6,zF-1.6])dec('glowPanel',{x,y:CEIL-.13,z,w:2.4,d:.5,cold:true});
 /* dispatch: consoles of screens in front of a wall-sized map, the supervisor's desk, clocks */
 {const dx0=xs+.1,dx1=hx-.1,dcx=(dx0+dx1)/2,dwid=dx1-dx0,n=dwid>=14?4:3;
  dec('videowall',{x:dcx,y:1.0,z:Z0+.04,w:Math.min(6.4,dwid-1.6),h:2.2,face:'z+'});
  for(let i=0;i<n;i++){const x=dcx+(i-(n-1)/2)*2.05;box('console-'+i,x,0,Z0+2.7,1.8,.76,.9,'console',true,{furn:true});dec('monitors3',{x,y:.76,z:Z0+2.6,yaw:0});dec('chair',{x,z:Z0+3.55,yaw:Math.PI,m:'chairMesh'});post('dispatch-'+i,'sit',x,Z0+3.55,Math.PI,{room:'dispatch'});}
  desk('sup',dx0+1.4,zB-2.45,0,{post:'dispatch-supervisor',room:'dispatch',m:'desk'});
  dec('clockDigital',{x:hx-.1-.03,y:2.45,z:(Z0+zB)/2,face:'x-'});
  for(let x=dx0+1.4;x<dx1-.2;x+=1.5){if(x>hx-2.75&&x<hx-1.45)continue;box('mullion-'+Math.round(x*10),x,0,zB,.06,CEIL,.1,'frame',false);}
  box('disp-head',hx-2.1,2.3,zB,1.26,.06,.1,'frame',false);
  dec('leafGlass',{x:hx-2.1,z:zB-.07,w:1.2,h:2.28,axis:'x',swing:true});
  dec('plate',{x:hx-2.1,y:2.42,z:zB+.06,w:1.2,h:.3,face:'z+',lines:['DISPATCH'],bg:'navy',fg:'#ffffff'});
  for(const x of[dcx-dwid/4,dcx+dwid/4])for(const z of[Z0+2.2,zB-1.8])dec('glowPanel',{x,y:CEIL-.13,z,w:1.8,d:.4,cold:true});}
 /* storage: open shelving with boxes, lockers, the locked armoury cabinet */
 box('shelf-b',(X0+xs)/2,0,Z0+.3,storW-1.4,2,.55,'shelf',true,{shelf:true});
 box('shelf-l',X0+.3,0,(Z0+zB)/2+.4,.55,2,zB-Z0-3.2,'shelf',true,{shelf:true});
 box('lockers',xs-.075-.28,0,(Z0+zB)/2+.3,.5,1.95,zB-Z0-2.8,'locker',true,{lockers:true});
 box('armory',X0+1.7,0,zB-.075-.33,1.9,2,.6,'steel',true);dec('plate',{x:X0+1.7,y:1.55,z:zB-.075-.63-.012,w:1.2,h:.28,face:'z-',lines:['ARMORY · LOCKED'],bg:'red',fg:'#ffffff'});
 dec('plate',{x:xs-1.7,y:2.4,z:zB+.08,w:1.2,h:.3,face:'z+',lines:['STORAGE'],bg:'navy',fg:'#ffffff'});
 dec('leaf',{x:xs-1.7,z:zB,w:1.2,h:2.3,axis:'x',hinge:1,m:'doorStaff'});
 dec('glowPanel',{x:(X0+xs)/2,y:CEIL-.13,z:(Z0+zB)/2,w:1.6,d:.4,cold:true});
 /* the holding cells: barred fronts with a door, a steel bench and a toilet in each, a booking desk, a height chart */
 {const span=X1-(hx+.1),cw2=span/nCells;
  for(let i=1;i<nCells;i++)wallZ('cell-div'+i,hx+.1+i*cw2,Z0,zC,.2,CEIL,[],'cellWall','cellWall',0);
  box('cell-header',(hx+.1+X1)/2,2.6,zC,span,CEIL-2.6,.2,'cellWall',true,{skin:'z',out:0,mi:'cellWall'});
  for(let i=0;i<nCells;i++){const c0=hx+.1+i*cw2+(i?.1:0),c1=hx+.1+(i+1)*cw2-(i<nCells-1?.1:0),cx=(c0+c1)/2;
   box('cell-bars-'+i,cx,0,zC,c1-c0,2.6,.1,'bars',true,{bars:true,door:{x:cx+(c1-c0)/2-.75,w:1.0}});
   box('cell-bench-'+i,(c0+.15+c1-1.05)/2,0,Z0+.28,(c1-1.05)-(c0+.15),.45,.52,'steel',true,{furn:true});
   box('cell-wc-'+i,c1-.45,0,Z0+.32,.5,.5,.58,'none',true,{furn:true});dec('toilet',{x:c1-.45,z:Z0+.32,yaw:0});
   dec('plate',{x:cx,y:2.72,z:zC+.11,w:.9,h:.26,face:'z+',lines:['CELL '+(i+1)],bg:'navy',fg:'#ffffff'});
   dec('glowPanel',{x:cx,y:CEIL-.13,z:(Z0+zC)/2,w:.8,d:.8,cold:true,caged:true});
   pts.cells.push({x:cx,z:(Z0+zC)/2,door:{x:cx,z:zC}});}
  desk('booking',X1-1.5,(zC+zB)/2,Math.PI/2,{post:'booking',room:'holding',m:'desk'});
  box('hold-bench',hx+.1+.32,0,(zC+zB)/2,.52,.45,1.8,'steel',true,{furn:true});
  dec('heightChart',{x:hx+3.8,y:.3,z:zB-.1-.03,w:.9,h:2,face:'z-'});dec('camera',{x:hx+3.8,z:zB-2.7,yaw:0});
  dec('plate',{x:hx+1.8,y:2.4,z:zB+.11,w:1.9,h:.36,face:'z+',lines:['HOLDING CELLS','Authorized personnel only'],bg:'red',fg:'#ffffff'});
  dec('leaf',{x:hx+1.8,z:zB,w:1.2,h:2.3,axis:'x',hinge:-1,m:'doorSteel'});
  for(const x of[hx+2.6,X1-2.6])dec('glowPanel',{x,y:CEIL-.13,z:(zC+zB)/2,w:1.6,d:.4,cold:true});}
 /* the briefing room: rows of chairs facing a big screen, a lectern */
 {const zc=(zF+Z1)/2;dec('screen',{x:X0+.03,y:1.05,z:zc,w:3.4,h:1.9,face:'x+',lines:['BRIEFING','Patrol zones for today','Stay safe out there']});
  box('podium',X0+1.3,0,zc+2.5,.6,1.1,.5,'wood',true,{furn:true});
  for(let x=X0+3.2;x<=-L-1.05;x+=1){for(const s of[-1,1])for(let j=0;j<3;j++){const z=zc+s*(.6+j*.65);dec('chair',{x,z,yaw:-Math.PI/2,m:'chairBlue'});pts.seats.push({x,z,yaw:-Math.PI/2,room:'briefing'});}}
  dec('plate',{x:-L-2.1,y:2.4,z:zF-.075-.012,w:1.4,h:.3,face:'z-',lines:['BRIEFING ROOM'],bg:'navy',fg:'#ffffff'});
  dec('leaf',{x:-L-2.1,z:zF,w:1.2,h:2.3,axis:'x',hinge:1,m:'doorStaff'});
  for(const x of[(X0-L)/2-2,(X0-L)/2+2])for(const z of[zc-2,zc+2])dec('glowPanel',{x,y:CEIL-.13,z,w:1.2,d:1.2});}
 /* the break room: a kitchenette, the fridge, a table and chairs, a sofa, a TV, a vending machine */
 {const zc=(zF+Z1)/2,kx0=L+3,kx1=X1-1.05;box('kitchen',(kx0+kx1)/2,0,zF+.075+.32,kx1-kx0,.92,.62,'kitchen',true,{furn:true});dec('kitchen',{x0:kx0,x1:kx1,z:zF+.075,y:.92});
  box('fridge',X1-.5,0,zF+.075+.38,.8,1.85,.72,'fridge',true,{furn:true});
  const tx=(L+X1)/2+.6,tz=zc+.5;box('break-table',tx,0,tz,2.2,.75,1,'wood',true,{furn:true});
  for(const s of[-1,1])for(const dx of[-.7,0,.7]){dec('chair',{x:tx+dx,z:tz+s*.82,yaw:s>0?Math.PI:0,m:'chairBlue'});pts.seats.push({x:tx+dx,z:tz+s*.82,yaw:s>0?Math.PI:0,room:'break'});}
  box('sofa',L+2.6,0,Z1-.48,2.4,.44,.85,'seatBreak',true,{furn:true});dec('sofaBack',{x:L+2.6,z:Z1-.48,len:2.4,yaw:Math.PI,m:'seatBreak'});
  dec('tv',{x:L+.1+.03,y:1.45,z:Z1-2.6,w:1.4,h:.8,face:'x+'});
  box('vending',L+.1+.45,0,zF+2,.8,1.85,.9,'vending',true,{furn:true});dec('vending',{x:L+.1+.45,z:zF+2,face:'x+'});
  dec('plate',{x:L+2.1,y:2.4,z:zF-.075-.012,w:1.3,h:.3,face:'z-',lines:['BREAK ROOM'],bg:'navy',fg:'#ffffff'});
  dec('leaf',{x:L+2.1,z:zF,w:1.2,h:2.3,axis:'x',hinge:-1,m:'doorStaff'});
  for(const x of[(L+X1)/2-2,(L+X1)/2+2])for(const z of[zc-2,zc+2])dec('glowPanel',{x,y:CEIL-.13,z,w:1.2,d:1.2});}

 /* ---- outside ---- */
 const lot=lotOf(site),{xa,xb,zs,ze,aisle}=lot,F=site.F,walk=site.walk;
 /* the front: a canopy over the doors, the fascia with POLICE and the station's name, the emblem, blue lamps */
 box('canopy',0,3.05,hd+1.5,dW+3.4,.22,3,'accent',false);box('canopy-edge',0,3,hd+3,dW+3.4,.3,.06,'trim',false);
 for(const s of[-1,1])box('canopy-col'+s,s*(dW/2+1.4),0,hd+2.7,.2,3.05,.2,'trim',true);
 if(site.style==='civic'){box('pier',0,3.3,hd+.16,8,H+1.2-3.3,.32,'accent',false);dec('fasciaSign',{x:0,y:3.45,z:hd+.33,w:6.4,h:1.15,top:'POLICE',sub:'PLATDO CITY'});dec('emblem',{x:0,y:CEIL+2.0,z:hd+.33,w:3.2,face:'z+',big:true});dec('letters',{x:0,y:H-1.6,z:hd+.33,w:7,h:.7,text:'HEADQUARTERS',face:'z+'});
  for(let x=-hw+1.3;x<hw-1;x+=3.1/1)if(Math.abs(x)>4.4)box('fin-'+Math.round(x*10),x,CEIL+.6,hd+.12,.14,H-CEIL-.9,.24,'trim',false);}
 else{box('fascia',0,3.3,hd+.09,2*L-.4,1.15,.14,'accent',false);dec('fasciaSign',{x:0,y:3.33,z:hd+.165,w:2*L-1,h:1.08,top:'POLICE',sub:site.name.toUpperCase()});dec('emblem',{x:0,y:CEIL+1.25,z:hd+.03,w:2.1,face:'z+'});}
 for(const s of[-1,1])dec('blueLamp',{x:s*(L-.25),y:2.35,z:hd,face:'z+'});
 /* trims: a base, a band at the first floor, the parapet; style touches */
 const trim=site.style==='brick'?'stone':site.style==='coastal'?'accent':site.style==='stone'?'trimDark':'trim';
 for(const s of[-1,1])box('plinth-f'+s,s*(hw+.04+dW/2)/2,0,hd+.04,hw+.04-dW/2,.14,.08,'base',false);box('plinth-b',0,0,-hd-.04,W+.08,.55,.08,'base',false);box('plinth-l',-(hw+.04),0,0,.08,.55,D,'base',false);
 box('plinth-r1',hw+.04,0,(-hd+zd-.7)/2,.08,.55,zd-.7+hd,'base',false);box('plinth-r2',hw+.04,0,(zd+.7+hd)/2,.08,.55,hd-zd-.7,'base',false);
 if(site.style!=='civic'){box('band-f-l',(-hw+(-L+.2))/2,CEIL+.1,hd+.07,hw-L+.2,.38,.14,trim,false);box('band-f-r',(hw+(L-.2))/2,CEIL+.1,hd+.07,hw-L+.2,.38,.14,trim,false);for(const s of[-1,1])box('band-s'+s,s*(hw+.07),CEIL+.1,0,.14,.38,D+.28,trim,false);box('band-b',0,CEIL+.1,-hd-.07,W,.38,.14,trim,false);}
 box('parapet-f',0,H+.35,hd+.04,W+.48,.75,.22,trim,false);box('parapet-b',0,H+.35,-hd-.04,W+.48,.75,.22,trim,false);for(const s of[-1,1])box('parapet-s'+s,s*(hw+.04),H+.35,0,.22,.75,D-.36,trim,false);
 if(site.style==='brick'){for(const s of[-1,1])for(let y=.55,i=0;y<H-.6;y+=.55,i++){const long=i%2?.5:.85;box('quoin-f'+s+i,s*(hw-long/2+.06),y,hd+.06,long,.5,.12,'stone',false);box('quoin-s'+s+i,s*(hw+.06),y,hd-(i%2?.85:.5)/2+.06,.12,.5,i%2?.85:.5,'stone',false);}box('cornice',0,H-.35,hd+.14,W+.3,.35,.28,'stone',false);}
 if(site.style==='coastal')for(let x=-hw+1.2;x<hw-1;x+=1.55)if(Math.abs(x)>3.6)box('louver-'+Math.round(x*10),x,CEIL+.6,hd+.1,.1,H-CEIL-1,.2,'white',false);
 if(site.style==='stone'||site.style==='block')box('stripe',0,CEIL+.62,hd+.06,W+.12,.24,.12,'accent',false);
 /* rooftop units, and the helipad on headquarters */
 dec('rooftop',{x:-hw*.45,z:-hd*.35,w:2.4,d:1.6,y:H+.35});dec('rooftop',{x:-hw*.15,z:-hd*.4,w:1.6,d:1.2,y:H+.35});
 if(site.style==='civic')dec('helipad',{x:hw*.32,z:-hd*.08,w:11,y:H+.35});
 /* the forecourt: paving, flagpoles, the stone sign, bollards along the pavement, planters, a bench and a bin */
 dec('pave',{x0:-hw,x1:hw+G,z0:hd,z1:hd+F,m:'paving'});dec('pave',{x0:hw,x1:hw+G,z0:-hd,z1:hd,m:'paving'});
 dec('pave',{x0:-hw-1.5,x1:aisle-3.6,z0:hd+F,z1:hd+F+walk,m:'walk'});dec('pave',{x0:aisle+3.6,x1:xb+.6,z0:hd+F,z1:hd+F+walk,m:'walk'});
 dec('drive',{x0:aisle-3.6,x1:aisle+3.6,z0:ze,z1:ze+walk});
 for(let i=0;i<3;i++){const x=-L-2-i*1.4,h2=i===1?9.4:8.4;box('flagpole-'+i,x,0,hd+3.2,.14,h2,.14,'none',true);dec('flag',{x,z:hd+3.2,h:h2,kind:['city','police','city'][i]});}
 box('monument',-hw+2.6,0,hd+F-1.1,3.8,1.15,.55,'monumentBase',true);dec('monument',{x:-hw+2.6,z:hd+F-1.1,w:3.8,h:1.15,d:.55,name:site.name});
 for(const x of[-5.6,-4,-2.4,2.4,4,5.6]){box('bollard'+x,x,0,hd+F-.45,.26,.95,.26,'none',true);dec('bollard',{x,z:hd+F-.45});}
 for(const s of[-1,1]){box('planter-o'+s,s*(dW/2+2.8),0,hd+1.2,1.2,.55,1.2,'planterOut',true);dec('plant',{x:s*(dW/2+2.8),z:hd+1.2,y:.55,s:1.5});}
 box('bench-o',L+3,0,hd+F-2.2,2,.45,.6,'none',true);dec('bench',{x:L+3,z:hd+F-2.2,len:2,yaw:0});box('bin-o',L+4.6,0,hd+F-2.2,.5,.9,.5,'none',true);dec('bin',{x:L+4.6,z:hd+F-2.2});
 /* the car park: marked bays both sides of the aisle, the garage at the back with its doors, a fence, lights, signs */
 const rowsX=[xa+3.3,xb-3.3],n=Math.floor((ze-1.2-(zs+.4))/2.8);
 for(let r=0;r<2;r++)for(let i=0;i<n;i++)pts.bays.push({x:rowsX[r],z:zs+.4+2.8*(i+.5),yaw:r?-Math.PI/2:Math.PI/2,row:r,i});
 const doors=[{x:aisle-2.2,w:3.6,h:3.6},{x:aisle+2.2,w:3.6,h:3.6}];
 dec('lot',{x0:xa,x1:xb,z0:zs,z1:ze,rows:rowsX,n,z0b:zs+.4,aisle});
 box('garage-solid',(xa+xb)/2,0,(-hd+zs)/2,xb-xa,5.2,zs+hd,'none',true);dec('garage',{x0:xa,x1:xb,z0:-hd,z1:zs,h:5.2,doors});
 for(const d of doors)pts.garage.push({x:d.x,z:zs+.6,yaw:Math.PI});
 box('fence-solid',xb+.1,0,(-hd+ze-1)/2,.1,1.9,ze-1+hd,'none',true);dec('fence',{x:xb+.1,z0:-hd,z1:ze-1});
 for(const z of[zs+3.2,(zs+ze)/2,ze-3.6]){box('lot-light-'+Math.round(z*10),xb-.3,0,z,.3,.5,.3,'none',true);dec('lotLight',{x:xb-.3,z,face:'x-'});pts.lights.push({x:xb-.3,z});}
 box('lot-sign-post',xb-.35,0,ze-1.1,.1,2.2,.1,'none',true);dec('postSign',{x:xb-.35,z:ze-1.1,lines:['POLICE VEHICLES ONLY','No public parking'],face:'z+'});
 for(const[x,z,f]of[[hw,zd+3,'x+'],[hw,Z1-2,'x+'],[hw,Z0+2,'x+'],[-hw,zd,'x-'],[-hw,Z0+2,'x-'],[0,-hd,'z-']])dec('wallpack',{x,y:3.1,z,face:f});
 /* ---- the points the game uses ---- */
 pts.door={x:0,z:hd-t/2,w:dW,h:dH};pts.doorway={x:0,z:hd-t/2};pts.entrance={x:0,z:hd+1.6};pts.interaction={x:cc,z:zF+1.3};pts.inside={x0:X0,x1:X1,z0:Z0,z1:Z1};
 pts.sideDoor={x:hw-t/2,z:zd,w:1.4,h:2.4,out:{x:hw+.9,z:zd},in:{x:X1-.9,z:zd}};
 pts.lot={x0:xa,x1:xb,z0:zs,z1:ze,aisle,exit:{x:aisle,z:ze+walk+.5},mouth:{x:aisle,z:ze-1}};
 pts.rooms={lobby:{x0:-L,x1:L,z0:zF,z1:Z1},briefing:{x0:X0,x1:-L,z0:zF,z1:Z1},break:{x0:L,x1:X1,z0:zF,z1:Z1},bullpen:{x0:X0,x1:X1,z0:zB,z1:zF},storage:{x0:X0,x1:xs,z0:Z0,z1:zB},dispatch:{x0:xs,x1:hx,z0:Z0,z1:zB},holding:{x0:hx,x1:X1,z0:Z0,z1:zB}};
 post('door-guard','stand',dW/2+1.3,hd+1.4,0,{room:'outside'});post('lot-guard','stand',hw+.6,zd+2.6,Math.PI/2,{room:'outside'});
 const out={site,parts:P,decor:DEC,points:pts,dims:{X0,X1,Z0,Z1,L,zF,zB,zC,zd,xs,hx,hw,hd}};
 if(site.lot<0){flip(P);flip(DEC);flip(pts);const d=out.dims;[d.X0,d.X1]=[-d.X1,-d.X0];d.xs=-d.xs;d.hx=-d.hx;out.mirrored=true;}
 return out;}
/* the mirror (car park on the left): x and the x-faces swap sides, turns reverse, arrows point the other way */
function flip(o){if(Array.isArray(o)){for(const v of o)flip(v);return;}if(!o||typeof o!=='object')return;
 if(typeof o.x==='number')o.x=-o.x;if(typeof o.x0==='number'&&typeof o.x1==='number'){const a=-o.x1,b=-o.x0;o.x0=a;o.x1=b;}
 if(o.face==='x+')o.face='x-';else if(o.face==='x-')o.face='x+';if(typeof o.yaw==='number')o.yaw=-o.yaw;if(o.skin==='x'&&o.out)o.out=-o.out;
 if(typeof o.aisle==='number')o.aisle=-o.aisle;if(Array.isArray(o.items))o.items=o.items.map(([s,d])=>[s,-d]);if(typeof o.hinge==='number')o.hinge=-o.hinge;if(Array.isArray(o.rows)&&typeof o.rows[0]==='number')o.rows=o.rows.map(v=>-v);
 for(const k of Object.keys(o)){const v=o[k];if(v&&typeof v==='object'&&k!=='rows')flip(v);}}

/* ---- the world ---- */
function replace(services){for(const s of SITES){const f=footprint(s);services.push([s.id,s.name,'police',s.x,s.z,f.w,f.d,s.H]);}}
const wp=(site,y,p)=>{const c=toWorld(site,p.x,p.z);return{x:c.x,y,z:c.z};};
function setup(s){const site=siteById[s.id],pl=plan(s.id);if(!site||!pl)return;const P=pl.points;
 s.police=site.id;s.open24=true;s.mapLabel='Police station · open 24 hours';s.signSubtitle='PLATDO CITY POLICE';s.face=site.face;s.yaw=YAW[site.face];
 s.entrance=wp(site,s.y,P.entrance);s.doorway=wp(site,s.y,P.doorway);s.interaction=wp(site,s.y,P.interaction);s.doorWidth=P.door.w;s.policePoints=P;}
const MAT=m=>m==='glass'?'glass':['desk','wood','counter'].includes(m)?'wood':['steel','bars','shelf','locker','console','fridge','vending','cabinet','kitchen'].includes(m)?'metal':'masonry';
/* the solid parts (instead of the plain walls every other place gets); the station's doors are always open */
function build(world,s,api){const site=siteById[s.id],pl=plan(s.id);if(!site||!pl)return;const y=s.y,id=s.id;
 for(const p of pl.parts){if(!p.s)continue;const b=worldBox(site,p);api.box(id+':'+p.k+'@'+Math.round(p.x*10)+','+Math.round(p.z*10),b.x,y+p.y,b.z,b.w,p.h,b.d,MAT(p.m),{furniture:!!p.furn||p.y<.2&&p.h<2.6&&!p.skin&&!p.bars,policePart:true,building:id});}
 (world.policeStations||(world.policeStations=[])).push({id,site,service:s});}
/* the plain filler buildings, trees and loose props on a station's plot go (never a home); the pavement keeps its lamps
 * except where the driveway crosses it */
function plotRects(site){const L=lotOf(site),hw=site.W/2,hd=site.D/2,m=site.lot<0?-1:1,r=[];
 const add=(x0,x1,z0,z1)=>{const a=m>0?x0:-x1,b=m>0?x1:-x0;r.push(worldBox(site,{x:(a+b)/2,z:(z0+z1)/2,w:b-a,d:z1-z0}));};
 add(-hw-.6,L.xb+.6,-hd-.6,hd+site.F);add(L.aisle-3.8,L.aisle+3.8,hd+site.F,hd+site.F+site.walk);return r;}
function clear(world,api){const rects=[];for(const site of SITES)rects.push(...plotRects(site));
 const hit=(b,r,mg)=>Math.abs(b.x-r.x)<(b.w+r.w)/2+mg&&Math.abs(b.z-r.z)<(b.d+r.d)/2+mg,home=b=>b.interior||b.apartment||b.house||b.style==='townhouse'||b.style==='shelter'||b.style==='house'||b.style==='apartment'||String(b.id).startsWith('house-')||String(b.id).startsWith('apt-')||world.services.some(s=>s.id===b.id);
 let gone=0;for(let i=world.buildings.length-1;i>=0;i--){const b=world.buildings[i];if(home(b)||!Number.isFinite(b.w))continue;if(!rects.some(r=>hit(b,r,1.2)))continue;for(const c of world.colliders.filter(c=>c.id===b.id||String(c.id).startsWith(b.id+':')||c.buildingId===b.id))api.removeBox(c);world.buildings.splice(i,1);gone++;}
 for(let i=world.props.length-1;i>=0;i--){const p=world.props[i];if(['dock','helipad','windsock','tower'].includes(p.kind))continue;if(!rects.some(r=>hit({x:p.x,z:p.z,w:p.w||1,d:p.d||1},r,.4)))continue;for(const c of world.colliders.filter(c=>c.id===p.id||(p.collisionIds||[]).includes(c.id)))api.removeBox(c);world.props.splice(i,1);}
 world.policeClearing=gone;return gone;}
/* ---- where you are ---- */
const inside=(st,p)=>{if(!p||!Number.isFinite(p.x))return false;const l=toLocal(st.site,p.x,p.z),q=plan(st.id).points.inside;return l.x>q.x0-.2&&l.x<q.x1+.2&&l.z>q.z0-.2&&l.z<q.z1+.6&&Math.abs((p.y||0)-st.service.y)<4;};
function stationAt(world,x,z,r=0){return(world.policeStations||[]).find(st=>{const l=toLocal(st.site,x,z),q=plan(st.id).points.inside;return l.x>q.x0-r&&l.x<q.x1+r&&l.z>q.z0-r&&l.z<q.z1+r;})||null;}
/* plan point -> world, and a world yaw from a plan yaw */
function pointWorld(st,p){const c=toWorld(st.site,p.x,p.z);return{x:c.x,y:st.service.y,z:c.z,yaw:(p.yaw||0)+YAW[st.site.face]};}
function status(){return{open:true,text:'Open 24 hours',hours:'Open day and night, every day'};}
return{SITES,siteById,YAW,CEIL,toWorld,toLocal,worldBox,footprint,lotOf,plan,replace,setup,build,clear,plotRects,inside,stationAt,pointWorld,status,sideways};
});
/* V17.9: life at the police stations. Shared by the game alone and the multiplayer host (the host runs it, so everyone in a
 * room sees the same officers and cars). While a player is near a station:
 * - officers in navy uniform at their posts: the front desk, dispatch, the officers' desks, booking, the break room (and
 *   at headquarters the briefing room and the dispatch supervisor), one at the front door and one by the car park, and one
 *   who walks between the rooms. They sit, stand and walk on routes found through the station's real layout.
 * - police cars parked in some of the car park's bays (real cars, locked like any parked car).
 * When the police are after someone and that person comes close to a station, the officers who can see them leave their
 * posts and act as the game's police do; they go back to their posts once that is over.
 * Police responses: when the game's wanted system asks for another police car (life.js updateWanted), the nearest station
 * within range sends one of its parked cars: it pulls out of its bay, drives out of the car park onto the road, and joins
 * the game's own pursuit. A station with no car left, or none near enough, leaves it to the patrol cars (the game's own
 * spawn out of sight). When it is all over, a station's cars drive off as normal traffic and are back in their bays once
 * nobody is near (never seen to vanish). Nothing here is kept in a save. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.CityPoliceLife=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const PS=()=>root.CityPoliceStations||(typeof require==='function'?require('./police-stations.js'):null),PE=()=>root.CityPeople||(typeof require==='function'?require('./people.js'):null);
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const LIVE=160,FAR=210,CELL=.5,WALK=1.3,RETIRE=190,DISPATCH=520,ENGAGE=36,LEASH=75,REFILL=120;
const BUSY=['incapacitated','dead','ragdoll','physical','falling','swimming'];
function ensure(sim){return sim.policeLife||(sim.policeLife={t:0,s:{}});}
function stOf(sim,st){const S=ensure(sim);return S.s[st.id]||(S.s[st.id]={officers:[],seq:0,grid:null,bays:{},roam:0});}
const toW=(st,p)=>PS().toWorld(st.site,p.x,p.z),yawW=(st,y)=>(y||0)+PS().YAW[st.site.face];
/* ---- the uniform: the game's own people, dressed in navy ---- */
const LOOKS=new Map();
function uniform(seed,kind){const P=PE();if(!P?.catalog)return undefined;const key=seed+'|'+kind;if(LOOKS.has(key))return LOOKS.get(key);let a=null;
 for(let k=0;k<60&&!a;k++){const c=P.catalog[hash(seed+':'+k)%P.catalog.length];if(['formal-office','service','business-casual','workwear'].includes(c.family)||k>50)a=c;}
 const outside=kind==='patrol'||kind==='guard',u={...a,id:'police-look-'+hash(key),upper:kind==='desk'?4:2,lower:3,shoe:2,topColor:'#22324f',topAccentColor:'#c9a64a',bottomColor:'#1a2233',bottomAccentColor:'#1a2233',shoeColor:'#121212',shoeAccentColor:'#121212'};
 /* tidy hair under a uniform: long hair tied back, no mohawk */{const neat={5:4,6:4,9:14,10:14,11:12,15:14,16:12,17:1};if(neat[u.hair]!=null)u.hair=neat[u.hair];}u.accessory=outside&&P.hair[u.hair]?.hatSafe?3:0;if(u.accessory===3)u.hatColor='#1a2640';if(outside)u.armorVest='simple';delete u.topPrint;delete u.outer;
 if(P.validateAppearance&&P.validateAppearance(u).length){u.accessory=0;delete u.hatColor;}if(P.validateAppearance&&P.validateAppearance(u).length)return a;
 u.appearanceKey=P.appearanceKey(u);u.similarityKey=P.similarityKey(u);Object.freeze(u);LOOKS.set(key,u);return u;}
/* ---- a walkable grid over the whole plot (the building, the forecourt and the car park), found once ---- */
function grid(sim,st){const s=stOf(sim,st);if(s.grid)return s.grid;const W=sim.world,site=st.site,pl=PS().plan(st.id),P=pl.points,L=P.lot,hd=site.D/2,y=st.service.y;
 const x0=Math.min(-site.W/2-1.5,L.x0)+.25,x1=Math.max(site.W/2+1.5,L.x1)-.25,z0=-hd-1.2,z1=hd+site.F-.4,nx=Math.ceil((x1-x0)/CELL),nz=Math.ceil((z1-z0)/CELL),ok=new Uint8Array(nx*nz);
 for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const lx=x0+(i+.5)*CELL,lz=z0+(j+.5)*CELL,w=PS().toWorld(site,lx,lz);ok[j*nx+i]=W.capsuleClear({x:w.x,y:y+.12,z:w.z},.32,1.7)?1:0;}
 return s.grid={x0,z0,x1,z1,nx,nz,ok};}
function cellOf(g,lx,lz){return{i:clamp(Math.floor((lx-g.x0)/CELL),0,g.nx-1),j:clamp(Math.floor((lz-g.z0)/CELL),0,g.nz-1)};}
function nearestOpen(g,c){if(g.ok[c.j*g.nx+c.i])return c;for(let r=1;r<10;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){if(Math.max(Math.abs(di),Math.abs(dj))!==r)continue;const i=c.i+di,j=c.j+dj;if(i>=0&&j>=0&&i<g.nx&&j<g.nz&&g.ok[j*g.nx+i])return{i,j};}return null;}
function route(g,from,to){const a=nearestOpen(g,cellOf(g,from.x,from.z)),z=nearestOpen(g,cellOf(g,to.x,to.z));if(!a||!z)return null;const N=g.nx*g.nz,idx=(i,j)=>j*g.nx+i,goal=idx(z.i,z.j),start=idx(a.i,a.j);
 const gs=new Float32Array(N).fill(1e9),came=new Int32Array(N).fill(-1),closed=new Uint8Array(N),inOpen=new Uint8Array(N),open=[start];gs[start]=0;inOpen[start]=1;const h=k=>Math.hypot(k%g.nx-z.i,((k/g.nx)|0)-z.j);
 let guard=0;while(open.length&&guard++<N*2){let bi=0,bf=1e9;for(let k=0;k<open.length;k++){const f=gs[open[k]]+h(open[k]);if(f<bf){bf=f;bi=k;}}const cur=open[bi];open.splice(bi,1);inOpen[cur]=0;if(cur===goal)break;closed[cur]=1;const ci=cur%g.nx,cj=(cur/g.nx)|0;
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const i=ci+di,j=cj+dj;if(i<0||j<0||i>=g.nx||j>=g.nz)continue;const k=idx(i,j);if(!g.ok[k]||closed[k])continue;if(di&&dj&&(!g.ok[idx(ci+di,cj)]||!g.ok[idx(ci,cj+dj)]))continue;const ng=gs[cur]+(di&&dj?1.4142:1);if(ng<gs[k]){gs[k]=ng;came[k]=cur;if(!inOpen[k]){open.push(k);inOpen[k]=1;}}}}
 if(came[goal]<0&&goal!==start)return null;const cells=[];for(let k=goal;k>=0;k=came[k]){cells.push(k);if(k===start)break;}cells.reverse();
 const pt=k=>({x:g.x0+((k%g.nx)+.5)*CELL,z:g.z0+(((k/g.nx)|0)+.5)*CELL}),clear=(p,q)=>{const n=Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/(CELL*.5));for(let s=1;s<n;s++){const c=cellOf(g,p.x+(q.x-p.x)*s/n,p.z+(q.z-p.z)*s/n);if(!g.ok[c.j*g.nx+c.i])return false;}return true;};
 const pts=cells.map(pt),out=[pts[0]];let anchor=0;for(let k=2;k<pts.length;k++)if(!clear(pts[anchor],pts[k])){out.push(pts[k-1]);anchor=k-1;}out.push(pts[pts.length-1]);out.push({x:to.x,z:to.z});return out;}
/* ---- the officers ---- */
function roster(st){const P=PS().plan(st.id).points,big=st.site.W>=38,by=id=>P.posts.find(p=>p.id===id),out=[];const add=(slot,kind,post,sit,look)=>{if(post)out.push({slot,kind,post,sit,look});};
 add('front','desk',by('reception-0'),true,'desk');if(big)add('front2','desk',by('reception-1'),true,'desk');
 for(let i=0;i<(big?3:2);i++)add('disp'+i,'dispatch',by('dispatch-'+i),true,'desk');if(big)add('sup','dispatch',by('dispatch-supervisor'),true,'desk');
 const desks=P.posts.filter(p=>p.room==='bullpen'&&/^desk-/.test(p.id)).sort((a,b)=>hash(st.id+a.id)-hash(st.id+b.id)).slice(0,big?5:3);desks.forEach((d,i)=>add('desk'+i,'desk',d,true,'desk'));
 add('booking','booking',by('booking'),true,'desk');
 const brk=P.seats.filter(s=>s.room==='break').sort((a,b)=>hash(st.id+a.x+','+a.z)-hash(st.id+b.x+','+b.z)).slice(0,big?2:1);brk.forEach((s,i)=>add('break'+i,'break',s,true,'patrol'));
 if(big)P.seats.filter(s=>s.room==='briefing').slice(0,2).forEach((s,i)=>add('brief'+i,'briefing',s,true,'patrol'));
 add('door','guard',by('door-guard'),false,'guard');add('lot','guard',by('lot-guard'),false,'guard');
 const R=P.rooms;add('roam','roam',{x:(R.bullpen.x0+R.bullpen.x1)/2,z:(R.bullpen.z0+R.bullpen.z1)/2,yaw:0},false,'patrol');return out;}
function roamSpots(st){const R=PS().plan(st.id).points.rooms,c=r=>({x:(r.x0+r.x1)/2,z:(r.z0+r.z1)/2,yaw:0});return[c(R.bullpen),{...c(R.break),z:R.break.z0+1.6},{...c(R.holding),z:R.holding.z1-1.4},{x:(R.bullpen.x0+R.bullpen.x1)/2+((R.bullpen.x1-R.bullpen.x0)*.3),z:R.bullpen.z1-1.2,yaw:0},{...c(R.dispatch),z:R.dispatch.z1-1.3}];}
function spawnOfficer(sim,st,s,r){const id='police:'+st.id.replace('police-','')+':'+r.slot+':'+(++s.seq),w=toW(st,r.post);
 const n=sim.spawnNPC({id,x:w.x,z:w.z,y:st.service.y+.02,yaw:yawW(st,r.post.yaw),role:'police',persistent:true,storyKeep:true,ambientPin:true,lifeEvent:'station',name:r.kind==='dispatch'?'Dispatcher':r.slot==='sup'?'Watch commander':r.slot.startsWith('front')?'Desk sergeant':'Police officer',service:st.id,appearance:uniform(st.id+':'+r.slot,r.look),weapon:'unarmed',mode:r.sit?'sitting':'idle',stationPost:{station:st.id,slot:r.slot},policeLife:{slot:r.slot,kind:r.kind,post:r.post,sit:r.sit,state:'post',path:null,i:0,stuck:0,t:hash(id)%20}});
 if(n){s.officers.push(n.id);settle(st,n,r.post,r.sit?'sitting':'idle');}return n;}
function forget(sim,s,id){s.officers=s.officers.filter(x=>x!==id);const i=sim.npcs.findIndex(n=>n.id===id);if(i>=0)sim.npcs.splice(i,1);}
function release(s,n,until){/* someone hurt or killed: their post stays empty for a while (nobody pops back into it) */if(until&&n.policeLife?.slot)(s.lost||(s.lost={}))[n.policeLife.slot]=until;s.officers=s.officers.filter(x=>x!==n.id);n.persistent=false;n.ambientPin=false;n.lifeEvent=null;n.policeLife=null;n.stationPost=null;n.stationEngaged=false;n.storyKeep=false;}
function settle(st,n,p,mode){const w=toW(st,p);n.x=w.x;n.z=w.z;n.yaw=yawW(st,p.yaw);n.speed=0;n.vx=n.vz=0;n.mode=mode;}
/* walk an officer to a place in the station's frame; true when there */
function go(sim,st,n,to,dt,speed=WALK){const L=n.policeLife,g=grid(sim,st),here=PS().toLocal(st.site,n.x,n.z);
 if(here.x<g.x0-2||here.x>g.x1+2||here.z<g.z0-2||here.z>g.z1+2){/* out in the street (after a chase): head straight for the front door first */const e=toW(st,PS().plan(st.id).points.entrance);n.mode='walk';sim.moveNPC(n,{x:e.x,y:n.y,z:e.z},dt,speed*1.7);L.path=null;return false;}
 const key=to.x.toFixed(2)+','+to.z.toFixed(2);if(!L.path||L.goal!==key){L.goal=key;L.path=route(g,here,to)||[to];L.i=0;L.stuck=0;}
 const p=L.path[L.i];if(!p)return true;const w=toW(st,p),before={x:n.x,z:n.z};n.mode='walk';sim.moveNPC(n,{x:w.x,y:n.y,z:w.z},dt,speed);
 const moved=Math.hypot(n.x-before.x,n.z-before.z);L.stuck=moved<speed*dt*.25?L.stuck+dt:0;const last=L.i===L.path.length-1,dist=Math.hypot(n.x-w.x,n.z-w.z);
 if(dist<.42||(last&&dist<.9&&L.stuck>.8)||L.stuck>3.5){if(L.stuck>.8){n.x=w.x;n.z=w.z;}L.i++;L.stuck=0;}if(L.i>=L.path.length){L.path=null;L.goal=null;n.speed=0;return true;}return false;}
/* the player the police want, when they are near enough and in sight of this officer */
function sees(sim,n,p){if(!p||p.health<=0)return false;const d=Math.hypot(p.x-n.x,p.z-n.z);if(d>ENGAGE||Math.abs((p.y||0)-n.y)>6)return false;return !sim.world.lineOfSight||sim.world.lineOfSight({x:n.x,y:n.y+1.55,z:n.z},{x:p.x,y:(p.y||0)+1.3,z:p.z});}
function stepOfficers(sim,st,s,dt,suspect){const byId=new Map();for(const n of sim.npcs)if(n.stationPost&&n.stationPost.station===st.id)byId.set(n.id,n);
 for(const id of[...s.officers]){const n=byId.get(id);if(!n){forget(sim,s,id);continue;}if(n.health<=0||n.mode==='dead')release(s,n,sim.time+600);}
 /* V19.5: at most two new officers a step (a whole station at once made a 40 ms host step) */let made=0;for(const r of roster(st)){if(made>=2)break;if(s.officers.some(id=>byId.get(id)?.policeLife?.slot===r.slot))continue;if(s.lost?.[r.slot]>sim.time)continue;const n=spawnOfficer(sim,st,s,r);if(n){byId.set(n.id,n);made++;}}
 const wanted=(sim.wanted?.level||0)>0,c=st.service;
 for(const id of[...s.officers]){const n=byId.get(id);if(!n)continue;const L=n.policeLife;
  if(n.panic>0||BUSY.includes(n.mode)||n.physical||n.ragdoll?.active){L.path=null;L.goal=null;continue;}
  /* the police want someone who is right here: act as the game's police do (life.js armedBehavior) */
  if(n.stationEngaged){const far=!wanted||!suspect||Math.hypot(n.x-c.x,n.z-c.z)>LEASH||Math.hypot(suspect.x-n.x,suspect.z-n.z)>ENGAGE*2.4;if(!far)continue;
   n.stationEngaged=false;n.lifeEvent='station';n.ambientPin=true;n.aiming=false;n.weapon='unarmed';L.state='back';L.path=null;L.goal=null;}
  if(wanted&&suspect&&sees(sim,n,suspect)){n.stationEngaged=true;n.lifeEvent=null;n.ambientPin=false;L.path=null;L.goal=null;n.mode='walk';n.lastKnown={x:suspect.x,y:suspect.y,z:suspect.z,time:sim.time};continue;}
  if(L.state==='back'){if(go(sim,st,n,L.post,dt,WALK*1.15)){L.state='post';settle(st,n,L.post,L.sit?'sitting':'idle');}continue;}
  if(L.kind==='roam'){L.t+=dt;if(L.to){if(go(sim,st,n,L.to,dt)){n.mode='idle';n.speed=0;if(L.t>9){L.to=null;L.t=0;}}}else if(L.t>6){const spots=roamSpots(st);L.to=spots[(hash(id)+Math.floor(sim.time/14))%spots.length];L.t=0;}else{n.mode='idle';n.speed=0;}continue;}
  /* at their post: sitting at a desk or a console (typing), standing guard, a word now and then in the break room */
  L.t+=dt;settle(st,n,L.post,L.sit?(L.kind==='break'&&L.t%16<5?'talk':'sitting'):(L.t%22<3?'talk':'idle'));}}
/* ---- the cars parked in the bays ---- */
function homeBays(st){const P=PS().plan(st.id).points,big=st.site.W>=38,want=big?[[0,1],[0,3],[0,5],[1,1],[1,3],[1,5]]:[[0,1],[0,3],[1,1],[1,4]];return want.map(([r,i])=>P.bays.findIndex(b=>b.row===r&&b.i===i)).filter(k=>k>=0);}
function bayWorld(st,k){const b=PS().plan(st.id).points.bays[k],w=toW(st,b);return{x:w.x,y:st.service.y+.05,z:w.z,yaw:yawW(st,b.yaw)};}
const carId=(st,k)=>'pcar-'+st.id.replace('police-','')+'-'+k;
function stepBays(sim,st,s,live,anyNear){for(const k of homeBays(st)){const B=s.bays[k]||(s.bays[k]={state:'home',car:null,since:0}),id=carId(st,k),at=bayWorld(st,k);let v=sim.vehicles.find(x=>x.id===id);
  if(B.state==='out'){const u=v&&v.stationUnit;if(!v||v.health<=0||!u){B.state=v&&v.health<=0?'gone':'home';B.since=sim.time;}continue;}
  if(B.state==='gone'){if(!anyNear&&sim.time-B.since>REFILL){B.state='home';}else continue;}
  if(v&&v.stationCar){const moved=Math.hypot(v.x-at.x,v.z-at.z)>3,taken=v.seatOccupants.some(Boolean);if(moved){/* driven off by someone: an ordinary car now */delete v.stationCar;B.state='gone';B.since=sim.time;continue;}
   if(!anyNear&&!taken)sim.vehicles.splice(sim.vehicles.indexOf(v),1);continue;}
  if(!v&&live&&sim.vehicleClear?.(at,2.2)!==false){const car=sim.spawnVehicle('sentinel',id,{x:at.x,y:at.y,z:at.z,yaw:at.yaw});if(car){car.parkedCar=true;car.engine=false;car.stationCar={station:st.id,bay:k};}}}}
/* ---- every station ---- */
function step(sim,dt,players=[],opt={}){const list=sim.world?.policeStations;if(!list||!PS()||sim.profile?.mode==='story')return;const S=ensure(sim);dt=Math.min(.1,dt);S.t+=dt;
 const suspect=opt.suspect!==undefined?opt.suspect:((sim.wanted?.level||0)>0?sim.player:null);
 for(const st of list){const s=stOf(sim,st),c=st.service,d=Math.min(...players.filter(p=>p&&Number.isFinite(p.x)).map(p=>Math.hypot(p.x-c.x,p.z-c.z)),Infinity);const live=d<LIVE,anyNear=d<FAR;
  if(!live){if(s.officers.length&&!anyNear){for(const id of[...s.officers]){const n=sim.npcs.find(x=>x.id===id);if(n&&n.stationEngaged){release(s,n);continue;}forget(sim,s,id);}}}else stepOfficers(sim,st,s,dt,suspect);
  stepBays(sim,st,s,live,anyNear);}
 stepUnits(sim,players);}
/* ---- police responses from the stations ---- */
/* a parked car of the nearest station in range pulls out for the game's pursuit (life.js asks; false: use a patrol car) */
function dispatch(sim){const p=sim.player,list=sim.world?.policeStations;if(!p||!list||!PS())return false;
 const near=list.map(st=>({st,d:Math.hypot(st.service.x-p.x,st.service.z-p.z)})).filter(o=>o.d<DISPATCH).sort((a,b)=>a.d-b.d);
 for(const{st}of near){const s=stOf(sim,st);for(const k of homeBays(st)){const B=s.bays[k]||(s.bays[k]={state:'home',car:null,since:0});if(B.state!=='home')continue;const id=carId(st,k);let v=sim.vehicles.find(x=>x.id===id);
   if(v&&(v.seatOccupants.some(Boolean)||!v.stationCar))continue;
   if(!v){const at=bayWorld(st,k);if(sim.vehicleClear?.(at,2.2)===false)continue;v=sim.spawnVehicle('sentinel',id,{x:at.x,y:at.y,z:at.z,yaw:at.yaw});if(!v)continue;}
   delete v.stationCar;v.parkedCar=false;v.engine=true;v.police=true;v.traffic=true;v.unlocked=true;v.stationUnit={station:st.id,bay:k,since:sim.time};
   v.driverAppearance=uniform(st.id+':unit:'+k,'patrol');v.seatOccupants[0]='police-driver:'+v.id;v.ai={stationExit:{pts:exitPath(st,k),i:0,t:0,best:1e9}};
   B.state='out';B.car=v.id;B.since=sim.time;sim.lifeDirector&&(sim.lifeDirector.stationDispatches=(sim.lifeDirector.stationDispatches||0)+1);sim.emit?.('policeDispatch',{station:st.id,vehicle:v.id});return true;}}
 return false;}
/* out of the bay into the aisle, along the aisle to the mouth of the car park, across the pavement to the road */
function exitPath(st,k){const P=PS().plan(st.id).points,b=P.bays[k],L=P.lot,s=Math.sign(L.aisle-b.x)||1,/* turn on the near side of the aisle, so the arc ends in its middle */pts=[{x:b.x,z:b.z},{x:b.x+s*3.9,z:b.z},{x:L.aisle,z:Math.min(b.z+5,L.z1-3)},{x:L.aisle,z:L.z1-1},{x:L.aisle,z:L.exit.z+1.5}];return pts.map(p=>toW(st,p));}
/* steering: towards a point a little way ahead along the route (short while still in the bay), slow in the turns */
function along(X,s){for(let i=1;i<X.pts.length;i++)if(s<=X.cum[i]||i===X.pts.length-1){const a=X.pts[i-1],b=X.pts[i],L=X.cum[i]-X.cum[i-1]||1,t=clamp((s-X.cum[i-1])/L,0,1);return{x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t};}return X.pts[X.pts.length-1];}
function exitInput(sim,v,dt){const X=v.ai?.stationExit;if(!X)return null;X.t+=dt;
 if(!X.cum){X.cum=[0];for(let i=1;i<X.pts.length;i++)X.cum.push(X.cum[i-1]+Math.hypot(X.pts[i].x-X.pts[i-1].x,X.pts[i].z-X.pts[i-1].z));X.len=X.cum[X.cum.length-1];X.s=0;X.sBest=0;X.stall=0;}
 let best=X.s,bd=1e9;for(let i=1;i<X.pts.length;i++){if(X.cum[i]<X.s-1||X.cum[i-1]>X.s+8)continue;const a=X.pts[i-1],b=X.pts[i],L=X.cum[i]-X.cum[i-1]||1,dx=b.x-a.x,dz=b.z-a.z,u=clamp(((v.x-a.x)*dx+(v.z-a.z)*dz)/(L*L),0,1),d=Math.hypot(a.x+dx*u-v.x,a.z+dz*u-v.z);if(d<bd){bd=d;best=X.cum[i-1]+u*L;}}
 X.s=Math.max(X.s,best);if(X.s>X.sBest+.4){X.sBest=X.s;X.stall=0;}else X.stall+=dt;
 if(X.s>=X.len-1.5||X.t>35||X.stall>7){delete v.ai.stationExit;const LF=root.CityLife||(typeof require==='function'?require('./life.js'):null),lane=LF?.nearestLane?.(sim,v);if(lane){v.ai.laneId=lane.id;v.ai.nextLaneId=null;}return null;}
 const first=X.s<X.cum[1]-.5,look=first?2.5:4.2,at=along(X,Math.min(X.len,X.s+look)),err=wrap(Math.atan2(at.x-v.x,at.z-v.z)-v.yaw),speed=Math.abs(v.speed??Math.hypot(v.vx||0,v.vz||0)),want=Math.abs(err)>.4?1.9:first?2.6:X.len-X.s<9?6.5:4.2;
 return{throttle:speed<want?clamp(.6-Math.abs(err)*.2,.18,.6):0,brake:speed>want+.8?.5:0,steer:clamp(err*2.6,-1,1)};}
/* when it is all over: a station's car drives on as normal traffic and is back in its bay once nobody is near */
function stepUnits(sim,players){const wanted=(sim.wanted?.level||0)>0;for(let i=sim.vehicles.length-1;i>=0;i--){const v=sim.vehicles[i],u=v.stationUnit;if(!u)continue;
  const human=v.seatOccupants.some(o=>o&&!/^police-/.test(String(o)));if(human){/* somebody took it */delete v.stationUnit;v.police=false;v.traffic=false;continue;}
  if(v.health<=0)continue;if(wanted&&!u.returning)continue;u.returning=true;
  const d=Math.min(...players.filter(p=>p&&Number.isFinite(p.x)).map(p=>Math.hypot(p.x-v.x,p.z-v.z)),Infinity);if(d>RETIRE&&!v.ai?.stationExit){sim.vehicles.splice(i,1);const st=(sim.world.policeStations||[]).find(x=>x.id===u.station);if(st){const B=stOf(sim,st).bays[u.bay];if(B){B.state='home';B.car=null;B.since=sim.time;}}}}}
/* headquarters' roof is a base for the police helicopter: its pad, if it is out of sight (life.js asks) */
function heliBase(sim,behind){const st=(sim.world?.policeStations||[]).find(x=>x.id==='police-hq');if(!st||!PS())return null;const pad=PS().plan(st.id).decor.find(d=>d.type==='helipad');if(!pad)return null;const w=toW(st,pad),p=sim.player;
 if(!p||Math.hypot(w.x-p.x,w.z-p.z)<180||(behind&&!behind(w)))return null;return{x:w.x,y:st.service.y+pad.y+.14,z:w.z,yaw:Math.atan2(p.x-w.x,p.z-w.z)};}
function count(sim,id){const s=sim.policeLife?.s?.[id];return s?{officers:s.officers.length,parked:sim.vehicles.filter(v=>v.stationCar?.station===id).length,out:Object.values(s.bays).filter(b=>b.state==='out').length}:{officers:0,parked:0,out:0};}
return{step,dispatch,exitInput,heliBase,count,uniform,grid,route,homeBays,exitPath,ENGAGE,LEASH};
});
/* V18.0: Puper, the ride app. Shared by the game alone and the multiplayer host (the host runs it, so everyone in a room
 * sees the same drivers and cars). The game's page has its own copy (src/city-puper.js) for the app's pages.
 * - Ten permanent drivers per world, each with a name, a look (always the same person, picked from the people catalog),
 *   a personality that changes how they drive (top speed, how fast they take corners, the gap they leave), a short
 *   story, and 11 to 14 reviews from riders; the rating is the average of the reviews.
 * - Five drive the Puper 2-Seater, five the 4-Seater. Their cars are ordinary traffic that roams the city between jobs,
 *   never culled by the traffic slider (their ids are not traffic ids). A car that is wrecked or taken is let go and the
 *   driver comes back in a new car a little later, out of sight. A car stuck far from everyone is moved, unseen.
 * - A ride: quote (route along the roads, price by distance, the nearest free driver of that car), order (the price is
 *   charged once, by the caller), the driver drives to you (the game's own route-following, as the police use), waits,
 *   you get in any door and ride as a passenger (never in the driver's seat), the driver drives to where you chose and
 *   stops. Cancel before you are picked up: the whole price back. A driver who cannot make it: the whole price back.
 *   Not getting in within three minutes: all but $5 back. Getting out early ends the ride.
 * - Not in Story. No rides while the police are after you. Nothing here is kept in a save (cars from an old save are
 *   taken over by their drivers, or removed). */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.CityPuper=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const PE=()=>root.CityPeople||(typeof require==='function'?require('./people.js'):null),NV=()=>root.CityNavigation||(typeof require==='function'?require('./navigation.js'):null),VH=()=>root.CityVehicles||(typeof require==='function'?require('./vehicles.js'):null);
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const TYPES={'puper-2':{name:'Puper 2-Seater',seats:2,base:5,perKm:14,blurb:'Up to 2 riders · compact and quick'},'puper-4':{name:'Puper 4-Seater',seats:4,base:7,perKm:19,blurb:'Up to 4 riders · room for bags'}};
/* how each personality drives: top speed on a ride (m/s), corner grip, the gap kept, and between jobs the cruising speed and the share of the road's limit */
const STYLES={pro:{label:'Smooth and quick',band:'Excellent',top:16,corner:3.8,gap:.95,cruise:14,lane:1.08,accel:1,brake:.9,react:1.05},calm:{label:'Calm and steady',band:'Excellent',top:14,corner:3.4,gap:1.05,cruise:13,lane:1,brake:.85,react:1.05},
 careful:{label:'Careful driver',band:'Excellent',top:12.5,corner:2.9,gap:1.3,cruise:12,lane:.92,brake:.85,react:1.15},chatty:{label:'Loves a chat',band:'Excellent',top:14,corner:3.3,gap:1,cruise:13,lane:1},
 steady:{label:'Steady, brakes a bit hard',band:'Good',top:14.5,corner:3.6,gap:1,cruise:13,lane:1,brake:1.3,wobble:.02},cheerful:{label:'Friendly, a little rough',band:'Good',top:15,corner:3.9,gap:.95,cruise:13.5,lane:1.04,accel:1.15,brake:1.15,wobble:.025},
 slow:{label:'Slow and careful',band:'Good',top:10.5,corner:2.5,gap:1.4,cruise:10.5,lane:.85,brake:.8,react:1.2},hesitant:{label:'Nervous, brakes hard',band:'Average',top:12,corner:3,gap:1.6,cruise:11.5,lane:.9,accel:.85,brake:2,jerk:.22,react:.95},
 tailgater:{label:'Rough and too close',band:'Poor',top:17.5,corner:4.6,gap:.42,cruise:15.5,lane:1.2,accel:1.6,brake:1.7,jerk:.16,wobble:.03,react:.75},speeder:{label:'Drives far too fast',band:'Terrible',top:24,corner:5.8,gap:.5,cruise:19,lane:1.45,accel:2.2,brake:.65,wobble:.05,react:.6}};
/* look: what to pick from the people catalog (hair, facial hair, body, age, clothing family) so the same person always drives up */
const DRIVERS=[
 {id:'marcus',name:'Marcus Bell',car:'puper-4',style:'pro',since:2019,trips:4812,look:{hair:[1,19],facial:[2,3],body:[1,2],age:[35,48],family:['business-casual','formal-office']},about:'Driving Platdo since 2019. Former limo driver who loves jazz and a spotless car.',hello:'Hi, I am Marcus. Seatbelt on and we will have you there in no time.',bye:'Here we are. Have a great one!',
  reviews:[[5,'Jenna K.','Spotless car, smooth ride, and he knew a shortcut I had never heard of. Best driver in Platdo.',2],[5,'Omar S.','Got me to the airport with ten minutes to spare. Calm the whole way.',4],[5,'Lily P.','Four of us and our bags fit easily. Marcus even helped load the trunk.',6],[4,'Dev R.','Great driving. The music was a bit loud but he turned it down when I asked.',9],[5,'Hannah W.','Professional from start to finish. Water bottles in the back!',12],[5,'Carlos M.','Never felt a single bump. I nearly fell asleep.',15],[5,'Bea T.','He waited while I ran back for my phone. Absolute legend.',19],[5,'Grant L.','Took the coast road when traffic backed up. Saved me twenty minutes.',23],[4,'Sofia N.','Very good, quick pickup. A little too much air freshener.',27],[5,'Theo B.','Five stars every time. I request him whenever I can.',33],[5,'Mia D.','Polite, quiet when I needed to take a call, chatty when I did not.',41],[5,'Andre F.','Smoothest braking in the city. Somehow every light turned green.',48],[5,'Rosa V.','Drove my grandmother home and walked her to the door. Thank you, Marcus.',55]]},
 {id:'priya',name:'Priya Nandakumar',car:'puper-2',style:'careful',since:2021,trips:2290,look:{hair:[9,11,12],facial:[0],body:[0,4,7],age:[26,38],family:['business-casual','weekend','street-casual']},about:'Part-time driver, full-time nursing student. Safety first, always.',hello:'Hello! I am Priya. Let me know if the temperature is okay back there.',bye:'We made it safely. Take care!',
  reviews:[[5,'Nate C.','Careful and kind. She stopped for every single pedestrian, as she should.',1],[5,'Ellie R.','I get nervous in cars and Priya made me feel completely safe.',3],[4,'Ben O.','A little slow on the hill road, but I would rather arrive than not.',5],[5,'Aisha M.','Spotless little car and she remembered my name from last week.',8],[5,'Tom H.','Perfect for a short trip across town. Gentle on the corners.',11],[4,'Kat L.','Took the long way to avoid the busy junction. Safe choice, a few minutes longer.',14],[5,'Ravi D.','Phone charger ready for me in the back seat. Small things matter.',17],[5,'Gwen S.','Signals at every turn. My driving instructor would be proud.',22],[4,'Luke B.','Lovely driver, but she drives exactly the speed limit, never a hair over.',26],[5,'Maya J.','Warm, calm and on time. Ten out of ten.',31],[5,'Isaac W.','Helped me find the right door at the apartments. Patient and friendly.',38],[5,'Chloe A.','One of the best rated drivers on Puper for a reason.',46]]},
 {id:'dante',name:'Dante Reyes',car:'puper-2',style:'speeder',since:2023,trips:1675,look:{hair:[6,7,2],facial:[0,1],body:[1,5],age:[22,30],family:['street-casual','athletic','nightlife']},about:'Weekend racer who never stopped racing. Gets you there fast, if you get there.',hello:'Yo! Dante here. Hold on tight.',bye:'Boom, made it! Told you.',
  reviews:[[1,'Martha G.','Absolutely terrifying ride. I held the door handle the whole way.',2],[2,'Kev P.','Fast, sure, but he drives like he is in a racing game.',3],[1,'Doris E.','Asked him to slow down three times. He laughed and sped up.',5],[3,'Jay T.','Got me to my shift on time. My nerves did not make it.',7],[1,'Henry R.','Hit a kerb, clipped a parked car, and somehow still got me there.',9],[2,'Sam I.','Took the corner by the harbor so fast I slid across the seat.',12],[1,'Patty O.','Never ordering from this driver again.',15],[2,'Leo M.','Quickest ride of my life and I never want another one like it.',18],[1,'Nina C.','He hit another car at a junction and just kept going.',22],[3,'Zoe K.','If you are late and brave, he is your guy.',26],[1,'Ali B.','Shot across a crossing while people were still on it. No.',31],[2,'Owen V.','He clearly knows how to drive fast. Slowing down is another story.',37],[1,'Ruby S.','Thought we were going to crash the entire time.',44]]},
 {id:'gloria',name:'Gloria Okafor',car:'puper-4',style:'chatty',since:2018,trips:6034,look:{hair:[15,16,13],facial:[0],body:[4,6],age:[50,64],family:['weekend','service','business-casual']},about:'Grandmother of five and the friendliest driver in Platdo. Mints are always free.',hello:'Hi, sweetheart! I am Gloria. Oh, you are going to love this part of town.',bye:'Here you go, darling. You come back and ride with me again!',
  chat:['Did you know the lighthouse used to be painted red? Such a shame they changed it.','My grandson just learned to ride a bike. Fell straight into a hedge, bless him.','If you are hungry later, the noodle place by the harbor is wonderful.'],
  reviews:[[5,'Pete N.','Gloria told me about her grandkids, her garden and the best tacos in town. Loved it.',2],[5,'Fiona H.','Like riding with your favorite aunt. She had mints and stories.',4],[4,'Raj K.','Wonderful lady. I had a call to take and she kept talking, but in a sweet way.',7],[5,'Lena M.','Took my family of four to the beach and sang along to the radio with the kids.',9],[5,'Victor A.','She recommended a restaurant, and she was right. Best meal of the week.',13],[4,'Ivy T.','Very friendly, steady driving. Not the ride for a quiet morning.',16],[5,'Cole D.','She knows every street in Platdo and the history of most of them.',20],[5,'Hope W.','I was having an awful day and Gloria turned it around.',24],[5,'Erin P.','Spacious car, gentle driving, the warmest welcome.',28],[4,'Mason Y.','Great driver. Bring headphones if you want silence.',35],[5,'Talia R.','She waited with me until my friend came out of the building. So kind.',42],[5,'Hugo F.','Gave me directions to my hotel lobby after drop off. Five stars.',50],[5,'June S.','Best conversation I have had all month.',58]]},
 {id:'walter',name:'Walter Brandt',car:'puper-4',style:'slow',since:2016,trips:7120,look:{hair:[18,0],facial:[1,3],body:[2,6],age:[62,78],family:['formal-office','business-casual','weekend']},about:'Thirty years behind the wheel and not one ticket. In no hurry, ever.',hello:'Good day. Walter Brandt. We will take it nice and easy.',bye:'Safe and sound. Mind your step.',
  reviews:[[5,'Amy L.','Mr. Brandt drives like a gentleman. Slow and steady, and I felt very safe.',3],[3,'Jake R.','Safe, sure, but we got passed by a bicycle.',5],[5,'Edith M.','He opened the door for me and drove so gently my coffee never spilled.',8],[4,'Noah P.','Took a while, but the ride was peaceful and he told good stories about old Platdo.',12],[4,'Sara G.','Very careful driver. Do not book him if you are in a rush.',16],[5,'Lou B.','Thirty years of driving and it shows. Not one sharp turn.',20],[3,'Kyle D.','I was late. Lovely man, but late.',25],[5,'Grace H.','Perfect for taking my mom to her appointment.',30],[4,'Ian C.','Clean, quiet car. He stops well before every light.',37],[5,'Mabel O.','Polite, punctual pickup and a smooth ride home.',44],[4,'Ron F.','Steady as a rock. Leave a bit early.',52]]},
 {id:'kenji',name:'Kenji Mori',car:'puper-2',style:'calm',since:2020,trips:3388,look:{hair:[2,3,7],facial:[0],body:[0,7,1],age:[28,40],family:['business-casual','street-casual','weekend']},about:'Quiet, calm and always on time. Will point out a good sunset.',hello:'Hi, I am Kenji. Music or quiet, whatever you like.',bye:'We are here. Have a good day.',
  reviews:[[5,'Alex J.','Quiet, calm and quick. Exactly what I want from a ride.',1],[5,'Hana S.','He had the temperature just right and asked before playing music.',4],[5,'Liam G.','Smooth driving and the cleanest car I have ever been in.',7],[4,'Ella N.','Very good. Pickup took a couple of minutes longer than the app said.',10],[5,'Sean T.','Kenji is calm in heavy traffic. Never honks, never rushes.',13],[5,'Mila R.','Felt like a private driver. Highly recommend.',17],[5,'Josh K.','Great route choice around the busy junction downtown.',21],[4,'Paula V.','Lovely ride, small car though. Tight with my shopping bags.',26],[5,'Aiden M.','Friendly hello, then peaceful silence. Perfect.',30],[5,'Nora L.','He even pointed out the sunset over the harbor.',36],[5,'Felix W.','Always on time. My go-to ride for work.',43],[5,'Cara B.','Calm, kind and careful. Five stars.',51]]},
 {id:'tasha',name:'Tasha Greene',car:'puper-2',style:'tailgater',since:2022,trips:2047,look:{hair:[5,4,13],facial:[0],body:[1,4],age:[24,34],family:['athletic','street-casual','nightlife']},about:'Always in a hurry and always right behind the car in front. Great playlist, though.',hello:'Hey! Tasha. Buckle up, I know a quick way.',bye:'And we are here! Fastest trip all day.',
  reviews:[[3,'Mo A.','Fun to talk to, but she sits right on the bumper of the car in front.',2],[2,'Bella C.','Sharp turns and sudden stops. I spilled my coffee twice.',3],[2,'Ryan H.','This driver needs to slow down and back off.',6],[3,'Dex M.','Got me there quickly, but I would not call it relaxing.',9],[2,'Lois K.','Brakes at the last second every single time.',12],[3,'Jade W.','Friendly and quick. Just far too close to other cars.',16],[2,'Eli R.','Swung round the corner so hard my bag flew off the seat.',20],[3,'Tess P.','Great playlist, rough driving.',24],[2,'Cody L.','Tapped the car in front at a red light and said it was fine.',29],[2,'Nell G.','Stop and go the whole ride. I felt sick by the end.',35],[3,'Gabe S.','Knows the back streets, but takes them far too fast.',42],[2,'Wanda F.','I asked her to give the other cars more room. She did not.',49]]},
 {id:'luis',name:'Luis Ortega',car:'puper-4',style:'steady',since:2017,trips:5521,look:{hair:[1,3],facial:[2,1],body:[2,3],age:[40,55],family:['weekend','business-casual','workwear']},about:'Father of three, football fan, and the most patient driver you will meet.',hello:'Hola! I am Luis. Sit back and relax.',bye:'Here we are, my friend. Enjoy!',
  reviews:[[5,'Dana K.','Luis has the patience of a saint. Drove our whole team to dinner without a fuss.',2],[5,'Mark T.','Roomy car, steady driving, friendly chat about football.',5],[4,'Quinn A.','Good driver. Took a slightly longer route but explained why.',8],[5,'Rita S.','Our kids loved him. He let them pick the radio station.',11],[4,'Paul B.','Comfortable and on time, though he brakes a bit hard at the lights.',15],[5,'Selma D.','He helped me with my suitcase without being asked.',19],[4,'Chris O.','Solid ride. The air conditioning was a little cold.',23],[5,'Vera M.','Felt very safe. Luis keeps a good distance from other cars.',28],[4,'Nico P.','Easy, relaxed ride. One turn was a little wide, but no complaints.',33],[5,'Abby J.','Picked us up at the beach with towels on the seats. So thoughtful.',39],[4,'Rob L.','Nice guy, smooth driver, pickup a little slow.',46],[5,'Irene C.','Would ride with Luis again any day.',54]]},
 {id:'ingrid',name:'Ingrid Solberg',car:'puper-4',style:'hesitant',since:2024,trips:612,look:{hair:[8,14,12],facial:[0],body:[0,5,7],age:[30,45],family:['business-casual','formal-office','weekend']},about:'New to Puper this year and still nervous behind the wheel. Very kind, very careful, very fond of the brake pedal.',hello:'Oh, hello! I am Ingrid. I will drive carefully, I promise.',bye:'Phew, we made it. Thank you for your patience!',
  reviews:[[4,'Will S.','Careful, but she brakes hard and early, so the ride is jerky.',2],[4,'Kim T.','She took extra care with my elderly father. Kind, if a bit slow.',5],[3,'Brad N.','Kept speeding up and slowing down for no reason.',7],[3,'Lara P.','Polite, but she slammed the brakes at every light.',10],[4,'Otto R.','Got there safely. The ride was a little bumpy.',14],[3,'Gina M.','Hesitant at every junction. We got honked at a lot.',18],[3,'Sid K.','Got there eventually, but the ride was pretty bumpy.',22],[4,'Fay W.','Super clean car and a very kind driver, just nervous.',27],[3,'Dean A.','Leaves a huge gap, then brakes suddenly anyway.',32],[3,'Mia R.','Took forever to pull out onto the main road.',38],[4,'Joan L.','Careful and kind. My flowers arrived in one piece.',45],[3,'Hal B.','Practice those merges, Ingrid! Lots of sudden stops.',53]]},
 {id:'ray',name:'Ray Thompson',car:'puper-2',style:'cheerful',since:2015,trips:8264,look:{hair:[0,1],facial:[3,2],body:[6,2],age:[45,60],family:['weekend','workwear','dock-worker']},about:'Big Ray. Fisherman by morning, Puper legend by afternoon. Has a joke for every street.',hello:'Hey hey! Big Ray at your service. You ever hear the one about the seagull and the hot dog?',bye:'This is you! Do not forget your stuff, and keep smiling!',
  chat:['So the seagull says: you gonna eat that? Ha! Gets me every time.','Best fishing is off the end of the pier at sunrise. Trust me on that one.','I have driven this road a thousand times and it still looks good.'],
  reviews:[[5,'Eddie F.','Big Ray! Funniest ride of my life. He knows a joke for every street.',1],[5,'Sue M.','Ray talked me through the best fishing spots on the pier. Great guy.',3],[4,'Phil R.','Good laughs, good driving. Squeezy back seat for a tall fella.',6],[5,'Lucy D.','He remembered me from last month and asked how my exam went!',9],[3,'Gary K.','Nice enough, but he talked through my whole phone call.',12],[5,'Mae J.','Like catching up with an old friend. Five stars.',16],[5,'Troy B.','Recommended the best burger on the island. He was right.',20],[4,'Ann W.','Very friendly. Not a quiet ride, but a happy one.',25],[5,'Jon P.','Smooth driving and a booming laugh. Instantly cheered me up.',30],[4,'Kara S.','Great driver, loves to chat. Lots of stories about the harbor.',36],[5,'Bill H.','Ray is the reason I keep using Puper.',43],[5,'Dot G.','He helped me carry my groceries to the door. What a gem.',51]]}
];
const BY=Object.fromEntries(DRIVERS.map(d=>[d.id,d]));
const rating=d=>Math.round(d.reviews.reduce((a,r)=>a+r[0],0)/d.reviews.length*10)/10;
/* ---- each driver's look: the same catalog person every time (host and page pick the same one) ---- */
const LOOKS=new Map();
function look(d){if(!d)return undefined;if(LOOKS.has(d.id))return LOOKS.get(d.id);const P=PE();if(!P?.catalog)return undefined;const C=P.catalog,n=C.length,L=d.look,h=hash('puper:'+d.id),taken=new Set([...LOOKS.values()].map(a=>a&&a.similarityKey));let pick=null;
 const fits=(a,loose)=>L.hair.includes(a.hair)&&L.facial.includes(a.facialHair)&&(loose||L.body.includes(a.body))&&a.age>=L.age[0]-(loose?6:0)&&a.age<=L.age[1]+(loose?6:0)&&(loose||L.family.includes(a.family))&&!taken.has(a.similarityKey);
 for(const loose of[false,true]){for(let k=0;k<n&&!pick;k++){const a=C[(h+k*7919)%n];if(fits(a,loose))pick=a;}if(pick)break;}
 pick=pick||C[h%n];const a=Object.freeze({...pick,id:'puper-'+d.id});LOOKS.set(d.id,a);return a;}
function card(id){const d=BY[id];if(!d)return null;const st=STYLES[d.style]||STYLES.calm;return{id:d.id,name:d.name,first:d.name.split(' ')[0],car:d.car,carName:TYPES[d.car].name,style:d.style,styleLabel:st.label,band:st.band,rating:rating(d),count:d.reviews.length,trips:d.trips,since:d.since,about:d.about,reviews:d.reviews.map(r=>({stars:r[0],by:r[1],text:r[2],days:r[3]}))};}
/* ---- state (never saved) ---- */
function ensure(sim){const S=sim.puper||(sim.puper={d:{},o:{},w:{},seq:0,t:0,tick:0,adopted:false});S.w=S.w||{};return S;}
const dOf=(S,id)=>S.d[id]||(S.d[id]={car:null,gen:0,respawn:0,busy:null,still:null});
const running=sim=>!!(sim&&sim.world&&(sim.world.lanes||[]).length&&sim.profile?.mode!=='story');
const healthy=v=>!!(v&&v.health>0&&!v.driverDead&&v.seatOccupants&&v.seatOccupants[0]==='ambient-driver:'+v.id);
const live=o=>!!o&&['searching','offer','toPickup','waiting','riding','arrived'].includes(o.state);
function carOf(sim,D){return D&&D.car?sim.vehicles.find(v=>v.id===D.car)||null:null;}
function setup(v,d,lane){const st=STYLES[d.style]||STYLES.calm;v.puper={driver:d.id};v.traffic=true;v.engine=true;v.parkedCar=false;v.unlocked=true;v.driverAppearance=look(d);v.seatOccupants[0]='ambient-driver:'+v.id;
 v.ai={...(v.ai||{}),laneId:lane??v.ai?.laneId??null,path:[],index:0,timer:0,cruise:st.cruise,laneMul:st.lane,gapMul:st.gap,wobble:st.wobble||0,jerk:st.jerk||0,accelMul:st.accel||1,brakeMul:st.brake||1};delete v.ai.pursuit;}
function release(sim,S,d,wait){const D=dOf(S,d.id),v=carOf(sim,D);if(v){delete v.puper;if(v.ai){delete v.ai.pursuit;}}D.car=null;D.respawn=sim.time+wait;D.still=null;
 const o=D.busy&&S.o[D.busy];if(o&&live(o)&&o.driver===d.id)o.fail=true;}
/* a place on a road lane, away from every rider (out of sight), clear of other cars and of the other Puper cars */
function spot(sim,riders,avoid,salt){const L=sim.world.lanes||[],n=L.length;if(!n||!riders.length)return null;const start=hash('puper-spot:'+salt+':'+Math.floor(sim.time*10))%n;
 for(let k=0;k<Math.min(n,500);k++){const l=L[(start+k*131)%n];if(!l||!l.a||!l.b||(l.width||3.4)<3)continue;const p={x:(l.a.x+l.b.x)/2,z:(l.a.z+l.b.z)/2},d=Math.min(...riders.map(r=>flat(r,p)));
  if(!(d>140&&d<950)||avoid.some(q=>flat(q,p)<90))continue;const y=sim.world.groundHeight(p.x,p.z,(l.a.y||3)+4);if(!Number.isFinite(y))continue;const w=sim.world.waterHeight?.(p.x,p.z,sim.time);if(Number.isFinite(w)&&w>y+.1)continue;const q={x:p.x,y,z:p.z};
  if(sim.vehicleClear&&!sim.vehicleClear(q,2.4))continue;return{...q,yaw:Math.atan2(l.b.x-l.a.x,l.b.z-l.a.z),lane:l.id};}
 return null;}
function spawn(sim,S,d,riders){const D=dOf(S,d.id),avoid=DRIVERS.map(x=>carOf(sim,S.d[x.id])).filter(Boolean),at=spot(sim,riders.map(r=>r.actor),avoid,d.id+D.gen);if(!at)return null;
 const v=sim.spawnVehicle(d.car,'puper-'+d.id+'-'+(++D.gen),{x:at.x,y:at.y,z:at.z,yaw:at.yaw},{traffic:true});if(!v)return null;setup(v,d,at.lane);D.car=v.id;D.still={x:v.x,z:v.z,t:sim.time};return v;}
/* cars from an old save: their driver takes the first back, any others go (nobody real is ever in one that goes) */
function adopt(sim,S){S.adopted=true;for(const v of[...sim.vehicles]){if(!v.puper)continue;const d=BY[v.puper.driver],D=d&&dOf(S,d.id);delete v.puper.order;
  if(d&&!D.car&&healthy(v)){setup(v,d,null);D.car=v.id;D.gen=Math.max(D.gen,Number(String(v.id).split('-').pop())||0);continue;}
  const real=(v.seatOccupants||[]).some(o=>o&&!String(o).startsWith('ambient-driver:'));if(real)delete v.puper;else sim.vehicles.splice(sim.vehicles.indexOf(v),1);}}
/* ---- driving: the car of a driver on a job goes to the pickup, then to where the rider chose (life.js asks) ---- */
function input(sim,v,dt,pursue){const S=sim.puper;if(!S||!v.puper||!v.puper.order)return null;const o=S.o[v.puper.order];if(!o||o.driver!==v.puper.driver||!live(o))return null;
 if(o.state==='waiting'||o.state==='arrived'){v.indicator=0;return{throttle:0,brake:1,steer:0};}
 if(typeof pursue!=='function')return null;const st=STYLES[BY[o.driver]?.style]||STYLES.calm;return pursue(sim,v,dt,o.state==='riding'?o.dest:o.pickup,st);}
/* how far is left along the car's route, and is it there (stopped at the end of its route, or close and slow) */
function progressOf(v,goal){const c=v.ai?.pursuit,r=c?.route,left=r?Math.max(0,r.length-(c.progress||0)):flat(v,goal)*1.3,speed=Math.abs(v.speed||0);
 const there=speed<1.3&&(r&&left<6&&flat(v,r.approach||goal)<9||flat(v,goal)<8);return{left,there};}
/* ---- a ride ----
 * V18.1, as the request has it: quote (the road route from the roadside where you stand to the roadside nearest your pin,
 * the price for that distance) -> Order Puper (the price is taken once, now) -> the nearest free driver of that car is
 * offered and kept for you while you look (offer) -> Confirm sends them, Decline offers the next free driver (nothing
 * more to pay); with nobody free it keeps looking (searching) until a driver is free or you cancel (all of it back).
 * The pickup is the roadside point where you ordered and stays there. */
const fail=message=>({ok:false,message});
function point(p){const x=Number(p?.x),z=Number(p?.z);return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x)<6000&&Math.abs(z)<6000?{x,z}:null;}
function wanted(sim,actor,key){if((sim.wanted?.level||0)<=0)return false;return sim.onlineHost?sim.suspectId===key:true;}
function freeDrivers(sim,type){const S=ensure(sim);return DRIVERS.filter(d=>d.car===type).map(d=>({d,D:dOf(S,d.id),v:carOf(sim,S.d[d.id])})).filter(o=>!o.D.busy&&healthy(o.v)&&o.v.puper);}
const priceOf=(type,km)=>Math.max(8,Math.round(TYPES[type].base+km*TYPES[type].perKm));
const r1=n=>Math.round(n*10)/10;
/* V18.2: a route's first point is where it starts (a doorway, a pavement); the road starts at its second point */const roadStart=route=>route.points[1]||route.points[0],roadLen=route=>route.length-(route.lengths[1]||0);
function sample(route){const out=[],s0=route.lengths[1]||0,step=Math.max(8,(route.length-s0)/160);for(let s=s0;s<=route.length;s+=step){const p=NV().pathSample(route,s);out.push([r1(p.x),r1(p.z)]);}const e=route.points[route.points.length-1];out.push([r1(e.x),r1(e.z)]);return out;}
function quote(sim,actor,req,key){if(!running(sim))return fail(sim?.profile?.mode==='story'?'Puper is not in Story yet. Play Sandbox or online to ride.':'Puper is not running here.');
 if(!actor||actor.health<=0)return fail('Respawn first.');const type=TYPES[req?.type]?req.type:null;if(!type)return fail('Pick a Puper car first.');
 const dest=point(req?.dest);if(!dest)return fail('Pick where you want to go.');if(wanted(sim,actor,key))return fail('Puper drivers will not pick you up while the police are after you.');
 const S=ensure(sim);if(live(S.o[key]))return fail('You already have a ride booked.');if(flat(actor,dest)<60)return fail('That is close enough to walk.');
 const route=NV().pursuitRoute(sim.world,{x:actor.x,y:actor.y,z:actor.z,yaw:0},{x:dest.x,y:sim.world.groundHeight?.(dest.x,dest.z,40)??actor.y,z:dest.z},{width:2,height:2});
 if(!route||!(route.length>=30))return fail('Puper cannot reach you here. Walk to a street and try again.');
 const start=roadStart(route),end=route.points[route.points.length-1];if(flat(start,actor)>45)return fail('Puper cannot reach you here. Walk to a street and try again.');if(flat(end,dest)>120)return fail('Puper cannot drive there. Pick a spot nearer a road.');
 const km=roadLen(route)/1000,price=priceOf(type,km),list=freeDrivers(sim,type),near=list.sort((a,b)=>flat(a.v,start)-flat(b.v,start))[0];
 return{ok:true,type,price,km:Math.round(km*100)/100,minutes:Math.max(1,Math.round(roadLen(route)/8.5/60)),free:list.length,pickupMin:near?Math.max(1,Math.round(flat(near.v,start)*1.4/9/60)):null,route:sample(route),
  pickup:{x:r1(start.x),y:r1(start.y||0),z:r1(start.z)},drop:{x:r1(end.x),y:r1(end.y||0),z:r1(end.z)},dropGap:Math.round(flat(end,dest)),dest:{x:dest.x,z:dest.z,name:String(req.dest.name||'').slice(0,48)}};}
/* the nearest free driver of the order's car (not one already declined) is kept for the rider while they look */
/* V18.1: of the three nearest as the crow flies, the one with the shortest drive along the roads */function offer(sim,S,o){const near=freeDrivers(sim,o.type).filter(x=>!o.declined.includes(x.d.id)).sort((a,b)=>flat(a.v,o.pickup)-flat(b.v,o.pickup)).slice(0,3);
 for(const x of near){let r=null;try{r=NV().pursuitRoute(sim.world,x.v,o.pickup,{width:2,height:2});}catch(_){}x.len=r&&r.length>0&&flat(r.points[r.points.length-1],o.pickup)<30?r.length:flat(x.v,o.pickup)*1.6;}
 const pick=near.sort((a,b)=>a.len-b.len)[0];if(!pick){o.state='searching';o.driver=null;o.car=null;return false;}
 o.driver=pick.d.id;o.car=pick.v.id;o.state='offer';o.offerAt=sim.time;pick.D.busy=o.rider;o.eta=Math.max(1,Math.round(pick.len/8.5/60));return true;}
function letGo(S,o){if(o.driver){const D=dOf(S,o.driver);if(D.busy===o.rider)D.busy=null;}}
/* pay(amount,label) takes the money (true) or not (false); nothing is booked unless it does */
function order(sim,actor,req,key,pay){const q=quote(sim,actor,req,key);if(!q.ok)return q;
 const agreed=Number(req?.price);if(!Number.isFinite(agreed)||Math.abs(agreed-q.price)>2)return{...fail('The price changed to $'+q.price+'. Check it and order again.'),quote:q};
 const price=Math.min(agreed,q.price);if(typeof pay!=='function'||!pay(price,('Puper ride'+(q.dest.name?' to '+q.dest.name:'')).slice(0,80)))return fail('You need $'+price+' for this ride.');
 const S=ensure(sim),id='pr'+(++S.seq)+'-'+hash(key+':'+sim.time).toString(36).slice(0,5);
 const o=S.o[key]={id,rider:key,driver:null,car:null,type:q.type,price,km:q.km,dest:q.dest,drop:q.drop,pickup:{x:q.pickup.x,y:Number.isFinite(q.pickup.y)?q.pickup.y:actor.y,z:q.pickup.z},
  state:'searching',since:sim.time,start:sim.time,declined:[],said:0,chat:0,refunded:0,eta:q.pickupMin||0,nextTry:0};
 offer(sim,S,o);return{ok:true,status:status(sim,key)};}
function confirm(sim,key){const S=ensure(sim),o=S.o[key];if(!o||o.state!=='offer')return fail('There is no driver waiting for you to confirm.');
 const v=sim.vehicles.find(c=>c.id===o.car);if(!healthy(v)||!v.puper){letGo(S,o);offer(sim,S,o);return{...fail('That driver is no longer free.'),status:status(sim,key)};}
 o.state='toPickup';o.since=sim.time;o.confirmedAt=sim.time;o.start=sim.time;v.puper.order=key;if(v.ai)delete v.ai.pursuit;return{ok:true,status:status(sim,key)};}
function decline(sim,key){const S=ensure(sim),o=S.o[key];if(!o||o.state!=='offer')return fail('There is no driver to decline.');
 letGo(S,o);o.declined.push(o.driver);o.driver=null;o.car=null;offer(sim,S,o);return{ok:true,status:status(sim,key)};}
function cancel(sim,key,refund){const S=ensure(sim),o=S.o[key];if(!live(o))return fail('You have no ride booked.');if(o.state==='riding'||o.state==='arrived')return fail('Get out of the car to end the ride.');
 const back=o.price;end(sim,S,o,'cancelled');if(typeof refund==='function'&&back>0&&refund(back,'Puper ride cancelled, refund'))o.refunded=back;return{ok:true,refunded:o.refunded,message:'Ride cancelled. $'+back+' is back in your wallet.'};}
function end(sim,S,o,state){o.state=state;o.ended=sim.time;letGo(S,o);const v=o.car&&sim.vehicles.find(c=>c.id===o.car);if(v&&v.puper&&v.puper.order===o.rider){delete v.puper.order;if(v.ai){delete v.ai.pursuit;v.ai.laneId=null;v.ai.nextLaneId=null;}}}
function status(sim,key){const S=sim.puper,o=S&&S.o[key];if(!o)return{active:false};const v=o.car?sim.vehicles.find(c=>c.id===o.car):null,goal=o.state==='riding'?o.dest:o.pickup,driving=o.state==='toPickup'||o.state==='riding',pr=v&&driving?progressOf(v,goal):{left:v?flat(v,o.pickup)*1.3:0};
 return{active:live(o),id:o.id,state:o.state,type:o.type,typeName:TYPES[o.type]?.name,price:o.price,km:o.km,refunded:o.refunded||0,dest:o.dest,drop:o.drop||null,pickup:{x:r1(o.pickup.x),y:r1(o.pickup.y||0),z:r1(o.pickup.z)},driver:o.driver,declined:o.declined?.length||0,
  car:v?{id:v.id,x:r1(v.x),z:r1(v.z),yaw:Math.round((v.yaw||0)*100)/100}:null,left:Math.round(pr.left),eta:driving?Math.max(1,Math.round(pr.left/8.5/60)):o.state==='offer'?o.eta:0,
  searching:o.state==='searching'?Math.round(sim.time-o.since):0,confirmed:o.confirmedAt!=null&&sim.time-o.confirmedAt<6,note:o.note||''};}
/* which seat a rider gets at their own Puper: the free passenger seat whose door is nearest (never the driver's) */
function boardSeat(sim,v,actor,key){const S=sim.puper;if(!S||!v||!v.puper||!v.puper.order)return null;const o=S.o[v.puper.order];if(!o||o.rider!==(key??'player')||o.car!==v.id||!['toPickup','waiting'].includes(o.state))return null;
 const Vm=VH();let best=null;for(let i=1;i<(v.seatOccupants||[]).length;i++){if(v.seatOccupants[i]||v.reservations?.[i])continue;const e=Vm?.boardingEntry?.(v,i,actor);if(!e)continue;const dd=Math.hypot(e.x-actor.x,e.z-actor.z);if(!best||dd<best.d)best={i,d:dd};}
 return best?{index:best.i,slide:false}:null;}
const rides=(sim,v,key)=>{const o=sim.puper?.o?.[v?.puper?.order];return!!o&&o.rider===key&&o.car===v.id&&['toPickup','waiting','riding','arrived'].includes(o.state);};
/* ---- every step: the fleet, then each ride. riders: [{key,actor}]; opt.notify(key,text), opt.refund(key,amount,label) ---- */
function step(sim,dt,riders=[],opt={}){if(!running(sim))return;const S=ensure(sim);dt=Math.min(.1,dt||0);S.t+=dt;if(!S.adopted)adopt(sim,S);
 riders=riders.filter(r=>r&&r.actor&&Number.isFinite(r.actor.x));const say=(k,m)=>{try{opt.notify?.(k,m);}catch(_){}},pay=(k,n,l)=>{try{return !!opt.refund?.(k,n,l);}catch(_){return false;}};
 S.tick-=dt;if(S.tick<=0){S.tick=1;let made=0;
  for(const d of DRIVERS){const D=dOf(S,d.id),v=carOf(sim,D);
   if(D.car&&!v){D.car=null;D.respawn=sim.time+20;}
   else if(v&&(v.health<=0||v.driverDead)){release(sim,S,d,60);}
   else if(v&&!healthy(v)){release(sim,S,d,30);}/* somebody took the wheel */
   else if(v&&!D.busy){/* stuck far from everyone for two minutes: moved somewhere else, unseen */const st=D.still||(D.still={x:v.x,z:v.z,t:sim.time});if(flat(v,st)>6)D.still={x:v.x,z:v.z,t:sim.time};else if(sim.time-st.t>120&&riders.every(r=>flat(r.actor,v)>160)&&!(v.seatOccupants||[]).some(o=>o&&!String(o).startsWith('ambient-driver:'))){sim.vehicles.splice(sim.vehicles.indexOf(v),1);D.car=null;D.respawn=sim.time;}}
   if(!D.car&&sim.time>=D.respawn&&riders.length&&made<3&&spawn(sim,S,d,riders))made++;}}
 for(const key of Object.keys(S.o)){const o=S.o[key];if(!live(o)){if(sim.time-(o.ended||0)>600)delete S.o[key];continue;}
  const r=riders.find(x=>x.key===key),a=r&&r.actor,booked=o.state==='searching'||o.state==='offer';
  /* the rider out of reach (left the room, or inside a home online) for 45 s: the ride is off (the price back if not yet picked up) */if(!a){o.missing=(o.missing||0)+dt;if(o.missing>45){const back=booked||o.state==='toPickup'||o.state==='waiting'?o.price:0;end(sim,S,o,'cancelled');if(back&&pay(key,back,'Puper refund'))o.refunded=back;}continue;}o.missing=0;
  if(o.state==='searching'){if(sim.time>=o.nextTry){o.nextTry=sim.time+1;
    /* every free driver already declined: after 30 s they can be offered again */if(sim.time-o.since>30&&o.declined.length)o.declined=[];
    if(offer(sim,S,o))say(key,'Puper: we found you a driver. Open Puper to see them.');}
   if(sim.time-o.start>300){end(sim,S,o,'failed');if(pay(key,o.price,'Puper refund'))o.refunded=o.price;o.note='No driver was free.';say(key,'Puper: no driver was free. $'+o.price+' is back in your wallet.');}continue;}
  if(o.state==='offer'){const v=sim.vehicles.find(c=>c.id===o.car);if(o.fail||!healthy(v)||!v.puper){o.fail=false;letGo(S,o);offer(sim,S,o);continue;}
   if(sim.time-o.offerAt>150){end(sim,S,o,'cancelled');if(pay(key,o.price,'Puper refund'))o.refunded=o.price;o.note='You did not confirm a driver.';say(key,'Puper: your request ran out of time. $'+o.price+' is back in your wallet.');}continue;}
  const v=sim.vehicles.find(c=>c.id===o.car),d=BY[o.driver],first=d.name.split(' ')[0];
  if(o.fail||!v||!healthy(v)||!v.puper){const back=o.state==='arrived'?0:o.price;end(sim,S,o,'failed');if(back&&pay(key,back,'Puper refund'))o.refunded=back;o.note=first+' could not finish the ride.';say(key,'Puper: '+first+' could not make it.'+(o.refunded?' $'+o.refunded+' is back in your wallet.':''));continue;}
  v.puper.order=key;const inside=a.vehicleId===v.id,speed=Math.abs(v.speed||0);
  if(o.state==='toPickup'||o.state==='waiting'){
   if(inside){o.state='riding';o.since=sim.time;if(v.ai)delete v.ai.pursuit;say(key,first+': '+d.hello);continue;}
   if(o.state==='toPickup'){const pr=progressOf(v,o.pickup);o.eta=Math.max(1,Math.round(pr.left/8.5/60));
    if(!o.arriving&&pr.left<160){o.arriving=true;say(key,'Puper: '+first+' is arriving.');}
    if(pr.there||flat(v,a)<9&&speed<1.3){o.state='waiting';o.since=sim.time;say(key,'Puper: '+first+' has arrived in a black '+TYPES[o.type].name+'. Get in any door.');}
    /* stuck: no progress for 90 s (or far too long altogether) */else if((o.best==null||pr.left<o.best-5)&&(o.best=pr.left,o.bestAt=sim.time),sim.time-(o.bestAt??sim.time)>90||sim.time-o.start>900){end(sim,S,o,'failed');if(pay(key,o.price,'Puper refund'))o.refunded=o.price;o.note=first+' got stuck in traffic.';say(key,'Puper: '+first+' got stuck in traffic. $'+o.price+' is back in your wallet.');}}
   else if(sim.time-o.since>180||sim.time-o.since>60&&flat(v,a)>150){const back=Math.max(0,o.price-5);end(sim,S,o,'cancelled');if(back&&pay(key,back,'Puper refund, no-show fee kept'))o.refunded=back;o.note='You did not get in.';say(key,'Puper: '+first+' could not wait any longer. $'+back+' is back in your wallet ($5 kept).');}
   continue;}
  if(o.state==='riding'){if(!inside){end(sim,S,o,'done');o.note='You got out early.';continue;}
   const pr=progressOf(v,o.dest);if(d.chat&&sim.time-o.since>14&&sim.time-(o.said||0)>26&&o.chat<d.chat.length&&pr.left>120){o.said=sim.time;say(key,first+': '+d.chat[o.chat++]);}
   if(pr.there||flat(v,o.drop||o.dest)<12&&speed<1.3){o.state='arrived';o.since=sim.time;say(key,first+': '+d.bye+' You have arrived'+(o.dest.name?' at '+o.dest.name:'')+'.');}
   else if(sim.time-o.since>900){o.state='arrived';o.since=sim.time;}continue;}
  if(o.state==='arrived'){if(!inside||sim.time-o.since>90)end(sim,S,o,'done');}}
 /* V18.2: players driving for Puper */stepWork(sim,dt,riders,opt,say,pay);}
/* ==== V18.2: Drive for Puper ====
 * A player who owns a Puper 4-Seater (bought at Metro Motors) and sits at its wheel can go online. Puper then sends them
 * ride requests from NPC passengers (1 to 4 people) between real places in the city: homes, apartments, restaurants,
 * shops, banks. A request shows where to pick up, where to, how far, and what it pays (by the road distance); it lasts
 * 20 seconds. Accepted: the passengers stand waiting by the road; the player stops in the pickup ring and they walk to
 * the car, each to their own door, open it, get in and close it. The player drives them to the drop-off ring and stops;
 * they get out and walk off, and only then is the player paid. A wrecked or abandoned car ends the ride with no pay.
 * Only NPC passengers, never other players; every passenger group belongs to one player only. Nothing here is saved. */
const JOB={radius:3.8,stopSpeed:.5,stopFor:.8,reqLife:20,first:[6,12],afterDecline:[14,26],afterDone:[10,20],leave:45};
const earnOf=(tripKm,pickKm,n)=>Math.max(10,Math.round(6+tripKm*20+pickKm*6+(n-1)*2));
const rnd=(sim,salt,[a,b])=>a+(hash(salt+':'+Math.floor(sim.time*10))%1000)/1000*(b-a);
function wOf(S,key){S.w=S.w||{};return S.w[key]||(S.w[key]={online:false,req:null,job:null,next:0,recent:[],earned:0,done:0,last:null,seq:0});}
/* places passengers come from and go to (homes, food, shops, banks), found once per world */
function places(sim){const S=ensure(sim);if(S.places&&S.placesFor===sim.world)return S.places;const W=sim.world,out=[];
 for(const s of W.services||[]){const cat=s.type==='restaurant'||s.type==='diner'||s.type==='six-seven'?'food':s.type==='clothing'||s.type==='equipment'||s.type==='dealer'?'shop':s.type==='bank'?'bank':null;if(!cat)continue;const e=s.entrance||s;out.push({id:s.id,cat,name:s.displayName||s.name||'',x:e.x,z:e.z});}
 for(const h of W.houses||[])if(Number.isFinite(h.x))out.push({id:h.id,cat:'home',name:h.address||h.name||'a house',x:h.x,z:h.z});
 for(const a of W.apartmentSites||[])if(a&&Number.isFinite(a.x))out.push({id:a.id||a.name,cat:'home',name:a.name||'the apartments',x:a.x,z:a.z});
 for(const v of W.villas||[])if(Number.isFinite(v.x))out.push({id:v.id,cat:'home',name:v.name||'a hill mansion',x:v.x,z:v.z});
 S.places=out;S.placesFor=sim.world;return out;}
/* what the player still needs: their own Puper 4-Seater, its driver's seat, a working car, free passenger seats */
function workCheck(sim,actor,owned){const ids=new Set((owned||[]).filter(o=>o&&o.typeId==='puper-4').map(o=>o.id)),has=ids.size>0,v=actor&&actor.vehicleId?sim.vehicles.find(c=>c.id===actor.vehicleId):null;
 const own=!!v&&v.typeId==='puper-4'&&ids.has(v.id),seat=own&&(v.seatOccupants||[])[0]===(actor.id||'player'),fine=own&&v.health>(v.maxHealth||350)*.2&&!v.overturned&&!v.rollover&&!v.waterDisabled,free=own?(v.seatOccupants||[]).slice(1).filter(x=>!x).length:0;
 const items=[{id:'own',ok:has,text:has?'You own a Puper 4-Seater':'Buy a Puper 4-Seater at Metro Motors'},{id:'seat',ok:seat,text:seat?'You are at the wheel of your Puper 4-Seater':v&&v.typeId!=='puper-4'?'This car cannot work for Puper: only your own Puper 4-Seater can':'Sit in the driver\'s seat of your Puper 4-Seater'},
  {id:'car',ok:fine,text:fine?'Your car is ready to work':'Your Puper 4-Seater needs to be in working order'},{id:'seats',ok:free>=1,text:own?free+' passenger seat'+(free===1?'':'s')+' free':'Free passenger seats'}];
 return{ok:items.every(i=>i.ok),items,v:own?v:null,free};}
const failW=m=>({ok:false,message:m});
function workOnline(sim,actor,key,owned){if(!running(sim))return failW('Puper is not running here.');const c=workCheck(sim,actor,owned);if(!c.ok)return{...failW(c.items.find(i=>!i.ok).text+'.'),check:c.items};const w=wOf(ensure(sim),key);w.online=true;w.next=Math.min(w.next||Infinity,sim.time+rnd(sim,key+'on',JOB.first));if(!(w.next>sim.time))w.next=sim.time+rnd(sim,key+'on',JOB.first);return{ok:true,work:workView(sim,key,actor,owned)};}
function workOffline(sim,key){const w=wOf(ensure(sim),key);w.online=false;w.req=null;return{ok:true,message:w.job?'You are offline. Finish the ride you are on.':'You are offline.',work:workView(sim,key)};}
function workDecline(sim,key){const w=wOf(ensure(sim),key);if(!w.req)return failW('There is no ride request.');w.req=null;w.next=sim.time+rnd(sim,key+'dec',JOB.afterDecline);return{ok:true,work:workView(sim,key)};}
/* a ride request near the player: a pickup 120-900 m away, a different place 350-1600 m further, a road route between them */
function request(sim,w,actor,key,v,free){const all=places(sim);if(all.length<4)return null;const near=all.filter(p=>{const d=flat(p,v);return d>120&&d<900&&!w.recent.includes(p.id);});if(!near.length)return null;
 for(let k=0;k<6;k++){const from=near[hash(key+':from:'+w.seq+':'+k+':'+Math.floor(sim.time))%near.length],wantHome=from.cat!=='home'||hash(from.id+w.seq)%3===0;
  const far=all.filter(p=>p.id!==from.id&&(wantHome?p.cat==='home':p.cat!=='home')&&flat(p,from)>350&&flat(p,from)<1600);if(!far.length)continue;const to=far[hash(key+':to:'+w.seq+':'+k)%far.length];
  const gy=(p)=>sim.world.groundHeight?.(p.x,p.z,(v.y||0)+30)??v.y;let trip=null;try{trip=NV().pursuitRoute(sim.world,{x:from.x,y:gy(from),z:from.z,yaw:0},{x:to.x,y:gy(to),z:to.z},{width:2,height:2});}catch(_){}
  if(!trip||!(roadLen(trip)>250))continue;const pick=roadStart(trip),drop=trip.points[trip.points.length-1];if(flat(pick,from)>60||flat(drop,to)>80)continue;
  let leg=null;try{leg=NV().pursuitRoute(sim.world,v,pick,{width:2,height:2});}catch(_){}const legLen=leg&&leg.length>0?leg.length:flat(v,pick)*1.4;
  const roll=hash(key+':n:'+w.seq)%100,n=Math.max(1,Math.min(free,roll<35?1:roll<65?2:roll<85?3:4));
  const wait=waitSpot(sim,pick,from);if(!wait)continue;
  w.seq++;w.recent=[from.id,to.id,...w.recent].slice(0,10);
  return{id:'rq'+w.seq+'-'+hash(key+sim.time).toString(36).slice(0,4),from:{name:from.name,cat:from.cat},to:{name:to.name,cat:to.cat},pickup:{x:r1(pick.x),y:r1(pick.y||0),z:r1(pick.z)},drop:{x:r1(drop.x),y:r1(drop.y||0),z:r1(drop.z)},wait,n,
   earn:earnOf(roadLen(trip)/1000,legLen/1000,n),tripKm:Math.round(roadLen(trip)/10)/100,tripMin:Math.max(1,Math.round(roadLen(trip)/9/60)),pickKm:Math.round(legLen/10)/100,
   leg:leg?sample(leg).filter((_,i,a)=>i%2===0||i===a.length-1):[[r1(v.x),r1(v.z)],[r1(pick.x),r1(pick.z)]],trip:sample(trip).filter((_,i,a)=>i%2===0||i===a.length-1),until:sim.time+JOB.reqLife,made:sim.time};}
 return null;}
/* where passengers wait: a clear spot of pavement at the road's height, toward the place they come from (never on a roof or in a wall) */function waitSpot(sim,pick,from){const W0=sim.world,ry=pick.y||0,dx=from.x-pick.x,dz=from.z-pick.z,dl=Math.hypot(dx,dz)||1,ux=dx/dl,uz=dz/dl,tries=[[ux,uz,4.5],[ux,uz,3.6],[ux,uz,5.5],[ux,uz,2.8],[-uz,ux,4],[uz,-ux,4],[-ux,-uz,4.5]];
 for(const[a,b,o]of tries){const x=pick.x+a*o,z=pick.z+b*o,gy=W0.groundHeight?W0.groundHeight(x,z,ry+2):ry;if(!Number.isFinite(gy)||Math.abs(gy-ry)>1.2)continue;if(W0.capsuleClear&&!W0.capsuleClear({x,y:gy+.1,z},.42,1.75))continue;const w=W0.waterHeight?.(x,z,sim.time);if(Number.isFinite(w)&&w>gy)continue;return{x:r1(x),y:r1(gy),z:r1(z)};}return null;}
function workAccept(sim,actor,key,owned){const S=ensure(sim),w=wOf(S,key),q=w.req;if(!q)return failW('That ride request has gone.');if(sim.time>q.until){w.req=null;return failW('That ride request ran out of time.');}
 const c=workCheck(sim,actor,owned);if(!c.ok)return failW(c.items.find(i=>!i.ok).text+'.');if(c.free<q.n)return failW('You need '+q.n+' free passenger seats for this ride.');
 const id='pj'+(++S.seq)+'-'+hash(key+':'+sim.time).toString(36).slice(0,4),job={id,car:c.v.id,from:q.from,to:q.to,pickup:q.pickup,drop:q.drop,wait:q.wait,n:q.n,earn:q.earn,tripKm:q.tripKm,phase:'toPickup',pax:[],stopT:0,away:0,since:sim.time,start:sim.time,trip:q.trip};
 for(let i=0;i<q.n;i++)job.pax.push({id:'puper-pax:'+id+':'+i,seat:0,state:'wait',t:0});w.req=null;w.job=job;spawnPax(sim,job);return{ok:true,work:workView(sim,key,actor,owned)};}
function workCancel(sim,key){const S=ensure(sim),w=wOf(S,key);if(!w.job)return failW('You have no ride.');endJob(sim,S,w,key,false,'You cancelled the ride. Nobody pays for a ride that is not finished.');return{ok:true,work:workView(sim,key)};}
/* the passengers, standing where they wait (each person's look from the people catalog; they are ordinary citizens again afterwards) */
function spawnPax(sim,job){const P=PE();for(let i=0;i<job.pax.length;i++){const px=job.pax[i];if(sim.npcs.some(n=>n.id===px.id))continue;const a=i*2.4,r=i?.85:0,x=job.wait.x+Math.cos(a)*r,z=job.wait.z+Math.sin(a)*r,base=Number.isFinite(job.wait.y)?job.wait.y:(job.pickup.y||0),y=sim.world.groundHeight?.(x,z,base+2)??base;
  const look=P?.catalog?(sim.ledger?.select?sim.ledger.select(P.catalog,sim.npcs,hash(px.id)):P.catalog[hash(px.id)%P.catalog.length]):undefined;
  const n=sim.spawnNPC?.({id:px.id,x,y,z,yaw:Math.atan2(job.pickup.x-x,job.pickup.z-z),role:'civilian',mode:'idle',mission:'puper',passengerTask:{puper:true,phase:'waiting'},appearance:look});if(n){n.puperPax=job.id;n.speed=0;}}}
/* the door each seat uses: the right back door also serves the middle seat, so those two never use it at once */
const doorOf=seat=>seat===4?2:seat;
function letOut(sim,n){if(!n)return;n.passengerTask=null;n.mission=false;n.mode='walk';n.routine='walk';n.puperLeft=sim.time;n.vehicleId=null;delete n.seatIndex;}
function endJob(sim,S,w,key,paid,message,say){const job=w.job;if(!job)return;const v=sim.vehicles.find(c=>c.id===job.car);
 for(const px of job.pax){const n=sim.npcs.find(m=>m.id===px.id);if(!n)continue;if(v&&n.vehicleId===v.id){const out=VH()?.exitSeat?.(v,n.id,{isClear:p=>sim.world.capsuleClear(p,.32,1.75)},true);if(out?.ok)Object.assign(n,{x:out.x,y:out.y,z:out.z});else{const i=v.seatOccupants.indexOf(n.id);if(i>0)v.seatOccupants[i]=null;}}else if(v)VH()?.cancelSeat?.(v,n.id);letOut(sim,n);}
 if(v)v.doors=(v.doors||[]).map(()=>0);w.last={id:job.id,ok:!!paid,earn:paid?job.earn:0,to:job.to.name,message,at:sim.time};w.job=null;w.next=sim.time+rnd(sim,key+'done',JOB.afterDone);if(say)say(key,message);}
function stepJob(sim,S,w,key,actor,dt,say,pay){const job=w.job,v=sim.vehicles.find(c=>c.id===job.car),Vm=VH();
 if(!v||v.health<=0||v.waterDisabled){endJob(sim,S,w,key,false,'Puper: your car can no longer carry passengers. The ride is over, with no pay.',say);return;}
 const atWheel=actor&&actor.vehicleId===v.id&&(v.seatOccupants||[])[0]===(actor.id||'player');job.away=atWheel?0:job.away+dt;
 if(job.away>JOB.leave){endJob(sim,S,w,key,false,'Puper: you left your passengers. The ride is over, with no pay.',say);return;}
 const speed=Math.abs(v.speed||Math.hypot(v.vx||0,v.vz||0)),inRing=p=>flat(v,p)<JOB.radius&&speed<JOB.stopSpeed&&atWheel;
 if(job.phase==='toPickup'){spawnPax(sim,job);job.stopT=inRing(job.pickup)?job.stopT+dt:0;
  if(job.stopT>=JOB.stopFor){const free=[1,2,3,4].filter(i=>i<(v.seatOccupants||[]).length&&!v.seatOccupants[i]&&!v.reservations?.[i]);if(free.length<job.n){say(key,'Puper: you need '+job.n+' free passenger seats.');job.stopT=-3;return;}
   job.pax.forEach((px,i)=>{px.seat=free[i];px.state='walk';px.t=0;px.via=null;});job.phase='boarding';job.since=sim.time;say(key,'Puper: your passenger'+(job.n>1?'s are':' is')+' getting in. Stay stopped.');}return;}
 if(job.phase==='boarding'){if(speed>1.2){for(const px of job.pax)if(px.state!=='seated'){Vm?.cancelSeat?.(v,px.id);const n=sim.npcs.find(m=>m.id===px.id);if(n&&px.state==='enter'&&px.from)Object.assign(n,px.from);px.state='wait';px.via=null;if(n)n.mode='idle';}
   job.phase='toPickup';job.stopT=0;say(key,'Puper: stop in the ring and stay stopped while your passengers get in.');return;}
  const busyDoors=new Set(job.pax.filter(p=>p.state==='enter').map(p=>doorOf(p.seat)));
  for(const px of job.pax){const n=sim.npcs.find(m=>m.id===px.id);if(!n){px.state='seated';continue;}if(px.state==='seated')continue;const E=Vm.getDoorEntry(v,px.seat);if(!E)continue;
   if(px.state==='walk'){px.t+=dt;n.mode='walk';if(busyDoors.has(doorOf(px.seat))&&flat(n,E)<1.6){n.speed=0;n.mode='idle';continue;}
    if(!px.via){const fx=Math.sin(v.yaw||0),fz=Math.cos(v.yaw||0),rx=fz,rz=-fx,side=p=>Math.sign((p.x-v.x)*rx+(p.z-v.z)*rz)||1,mine=side(n),door=side(E);px.via=[];if(mine!==door){const half=(v.length||4.8)/2+1.3,end=((n.x-v.x)*fx+(n.z-v.z)*fz)>=0?1:-1,wide=(v.width||1.9)/2+1.1;for(const sd of[mine,door])px.via.push({x:v.x+fx*half*end+rx*wide*sd,z:v.z+fz*half*end+rz*wide*sd});}}
    const goal=px.via[0]||E;sim.moveNPC(n,goal,dt,1.7);if(px.via.length&&flat(n,goal)<.8){px.via.shift();continue;}if(px.via.length||flat(n,E)>.65&&px.t<16)continue;
    const r=Vm.reserveSeat(v,n.id,px.seat);if(!r.ok){px.t=0;continue;}px.state='enter';px.t=0;px.from={x:n.x,y:n.y,z:n.z};busyDoors.add(doorOf(px.seat));}
   if(px.state==='enter'){px.t+=dt;const d=E.duration||1.2,k=clamp(px.t/d,0,1),seat=Vm.getSeatTransform(v,px.seat),e=k*k*(3-2*k);for(const q of['x','y','z'])n[q]=px.from[q]+(seat[q]-px.from[q])*e;n.mode='entering';n.transitionProgress=k;n.yaw=v.yaw;n.speed=0;v.doors[px.seat]=Math.sin(Math.PI*k);
    if(k>=1){v.doors[px.seat]=0;if(!Vm.occupySeat(v,n.id,px.seat)){px.state='walk';px.t=0;continue;}n.vehicleId=v.id;n.seatIndex=px.seat;n.mode='passenger';n.passengerTask={puper:true,phase:'seated'};px.state='seated';}}}
  if(job.pax.every(p=>p.state==='seated')){job.phase='toDest';job.since=sim.time;job.stopT=0;say(key,'Puper: everyone is in. Drive to '+(job.to.name||'the drop-off')+'.');}return;}
 if(job.phase==='toDest'){job.stopT=inRing(job.drop)?job.stopT+dt:0;if(job.stopT>=JOB.stopFor){job.phase='dropping';job.since=sim.time;for(const px of job.pax){px.state='seated';px.t=0;}say(key,'Puper: your passengers are getting out.');}return;}
 if(job.phase==='dropping'){const busy=new Set(job.pax.filter(p=>p.state==='exit').map(p=>doorOf(p.seat)));
  for(const px of job.pax){const n=sim.npcs.find(m=>m.id===px.id);if(!n){px.state='gone';continue;}
   if(px.state==='seated'){if(speed>1||busy.has(doorOf(px.seat)))continue;const out=Vm.exitSeat(v,n.id,{isClear:p=>sim.world.capsuleClear(p,.32,1.75)},false);if(!out.ok)continue;px.state='exit';px.t=0;px.from={x:n.x,y:n.y,z:n.z};px.to={x:out.x,y:out.y,z:out.z};n.vehicleId=null;busy.add(doorOf(px.seat));}
   if(px.state==='exit'){px.t+=dt;const k=clamp(px.t/.95,0,1);for(const q of['x','y','z'])n[q]=px.from[q]+(px.to[q]-px.from[q])*k;n.mode='exiting';n.transitionProgress=k;v.doors[px.seat]=Math.sin(Math.PI*k);if(k>=1){v.doors[px.seat]=0;letOut(sim,n);px.state='gone';}}}
  if(job.pax.every(p=>p.state==='gone')){const earn=job.earn,ok=pay(key,earn,('Puper ride to '+(job.to.name||'a drop-off')).slice(0,80));w.earned+=ok?earn:0;w.done++;endJob(sim,S,w,key,ok,ok?'Puper ride completed — +$'+earn:'Puper ride completed, but the payment did not go through.',say);}}}
/* each step: requests for drivers who are online, then their rides; passengers let go are removed once nobody is near */
function stepWork(sim,dt,riders,opt,say,pay){const S=ensure(sim);if(!S.w)return;
 for(const key of Object.keys(S.w)){const w=S.w[key],r=riders.find(x=>x.key===key),a=r&&r.actor;
  if(!a){if(w.job&&(w.gone=(w.gone||0)+dt)>45)endJob(sim,S,w,key,false,'The ride ended.',null);continue;}w.gone=0;
  if(w.job){stepJob(sim,S,w,key,a,dt,say,pay);continue;}
  if(w.req&&sim.time>w.req.until){w.req=null;w.next=sim.time+rnd(sim,key+'exp',JOB.afterDecline);say(key,'Puper: the ride request went to another driver.');}
  if(!w.online||w.req||sim.time<w.next)continue;const owned=opt.owned?.(key);const c=workCheck(sim,a,owned);if(!c.ok){w.next=sim.time+3;continue;}
  const q=request(sim,w,a,key,c.v,c.free);if(!q){w.next=sim.time+5;continue;}w.req=q;if(opt.request)opt.request(key,q);else say(key,'Puper: new ride request · +$'+q.earn);}
 for(let i=sim.npcs.length-1;i>=0;i--){const n=sim.npcs[i];if(!n.puperLeft)continue;if(sim.time-n.puperLeft>120||sim.time-n.puperLeft>20&&riders.every(r=>flat(r.actor,n)>180)){sim.npcs.splice(i,1);sim.observations=(sim.observations||[]).filter(o=>o.id!==n.id);}}}
function workView(sim,key,actor,owned){const S=sim.puper,w=S&&S.w&&S.w[key];const base=w?{online:w.online,earned:w.earned,done:w.done,last:w.last&&sim.time-w.last.at<30?w.last:null}:{online:false,earned:0,done:0,last:null};
 const check=actor?workCheck(sim,actor,owned):null;if(check)base.check={ok:check.ok,items:check.items.map(i=>({id:i.id,ok:i.ok,text:i.text}))};
 if(w&&w.req)base.req={...w.req,left:Math.max(0,Math.round(w.req.until-sim.time))};
 if(w&&w.job){const j=w.job,v=sim.vehicles.find(c=>c.id===j.car),goal=j.phase==='toDest'||j.phase==='dropping'?j.drop:j.pickup;base.job={id:j.id,phase:j.phase,from:j.from,to:j.to,pickup:j.pickup,drop:j.drop,n:j.n,earn:j.earn,seated:j.pax.filter(p=>p.state==='seated').length,out:j.pax.filter(p=>p.state==='gone').length,left:v?Math.round(flat(v,goal)):null,trip:j.trip,car:j.car};}
 return base;}
function view(){return{TYPES,STYLES,drivers:DRIVERS.map(d=>card(d.id))};}
/* V18.2: one player's Puper (their ride, and their work as a driver), as the room host sends it to them */function playerView(sim,key,actor,owned){const S=sim.puper;if(!S)return null;const o=S.o[key],w=S.w&&S.w[key],ride=o&&(live(o)||sim.time-(o.ended||0)<60)?status(sim,key):null;return ride||w?{ride,work:workView(sim,key,actor,owned)}:null;}
return{step,input,quote,order,confirm,decline,cancel,status,workCheck,workOnline,workOffline,workAccept,workDecline,workCancel,workView,playerView,places,JOB,earnOf,boardSeat,rides,card,look,view,rating,priceOf,TYPES,STYLES,DRIVERS,ensure,running};
});
/* V18.3: the eight hidden alleys of the poop suppliers. Each is a narrow lane between two old brick buildings that runs in
 * from a street and ends at a wall; part way in it opens sideways into a small walled yard behind the front building, where
 * the supplier's cardboard house and selling stand are, out of sight of the street. The plan is shared by the collision
 * (here, on the host and in the game) and the look (city-poop-alleys-look.js); the points are used by the suppliers
 * (poop-suppliers.js). Nothing here is on any map or GPS.
 * Local frame: x across the plot, z out of the front (the street side, front edge at z=D/2), y up from the yard floor.
 * Every plan is laid out with its yard on the right (+x) and mirrored when side is -1. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.CityPoopAlleys=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
/* where each alley is (world centre of the plot), the way its mouth faces, the plot (W across, D deep), the left building's
 * width AW, the lane's width LW, the front building's depth FB, the two buildings' heights, the yard walls' height WH,
 * which side the yard is on, the brick */
const SITES=[
 {key:'benny',x:-284.5,z:179.5,face:'south',W:22,D:19,AW:7.2,LW:3.2,FB:10,HA:12.6,HB:9.4,WH:3.8,side:1,brick:0,area:'Glassline'},
 {key:'dave',x:9,z:371,face:'north',W:22,D:20,AW:6.4,LW:3.4,FB:9,HA:15.2,HB:11.2,WH:3.6,side:-1,brick:1,area:'Glassline'},
 {key:'rick',x:-719,z:480,face:'north',W:22,D:20,AW:7.6,LW:3.6,FB:10.5,HA:8.6,HB:7.2,WH:4,side:1,brick:2,area:'Motor Row'},
 {key:'steve',x:-555,z:321,face:'south',W:22,D:20,AW:6.8,LW:3,FB:9.5,HA:10.2,HB:8.8,WH:3.4,side:-1,brick:3,area:'Redbrick Heights'},
 {key:'carl',x:-102,z:638,face:'south',W:22,D:19,AW:7,LW:3.3,FB:9,HA:9.6,HB:11.8,WH:3.6,side:1,brick:4,area:'Old Quay'},
 {key:'larry',x:324,z:739,face:'north',W:22,D:20,AW:7.4,LW:3.2,FB:10,HA:11,HB:8.2,WH:3.5,side:-1,brick:5,area:'Palmstrand'},
 /* V19.3: Kevin and Tony moved from behind the hills (Northhaven, Northpoint) into the city */
 {key:'kevin',x:-476,z:680,face:'north',W:22,D:20,AW:6.6,LW:3.4,FB:9.5,HA:7.8,HB:9.2,WH:3.9,side:1,brick:6,area:'Palmstrand'},
 {key:'tony',x:-796,z:152,face:'west',W:22,D:20,AW:7,LW:3.1,FB:10,HA:9,HB:7.6,WH:3.7,side:-1,brick:7,area:'Redbrick Heights'}
];
/* each supplier's cardboard house: footprint across (hw) and deep (hd), inside height (h), the door's offset along the front
 * from the house centre (dx, toward the lane is negative before mirroring) and width (dw); kind picks the look */
const HOUSES={
 benny:{hw:3.0,hd:2.6,h:2.45,dx:-.55,dw:1.0,kind:'castle'},
 dave:{hw:3.4,hd:2.4,h:2.15,dx:-.7,dw:1.05,kind:'leanto'},
 rick:{hw:3.2,hd:2.8,h:2.25,dx:-.5,dw:1.0,kind:'rust'},
 steve:{hw:3.6,hd:2.5,h:2.1,dx:-.8,dw:1.05,kind:'blanket'},
 carl:{hw:3.0,hd:3.0,h:2.3,dx:-.45,dw:1.0,kind:'crate'},
 larry:{hw:3.2,hd:2.6,h:2.2,dx:-.6,dw:1.05,kind:'beach'},
 kevin:{hw:3.4,hd:2.8,h:2.4,dx:-.55,dw:1.0,kind:'manor'},
 tony:{hw:3.0,hd:2.6,h:2.2,dx:-.5,dw:1.0,kind:'cans'}
};
/* each selling stand: counter length along z (len), depth across (dep), counter height (h); kind picks the look */
const STANDS={
 benny:{len:1.8,dep:.62,h:1.02,kind:'boxes'},dave:{len:1.9,dep:.6,h:1.0,kind:'lid'},rick:{len:2.0,dep:.66,h:1.0,kind:'hood'},
 steve:{len:1.6,dep:.5,h:.98,kind:'ironing'},carl:{len:1.9,dep:.7,h:1.04,kind:'pallet'},larry:{len:2.0,dep:.56,h:1.0,kind:'surf'},
 kevin:{len:1.8,dep:.62,h:1.02,kind:'lemonade'},tony:{len:1.9,dep:.64,h:1.0,kind:'door'}
};
/* each yard's old furniture and junk that is solid, from the yard's back corner by the lane (x along the back wall, z out
 * from it; w across, d deep, h tall); the look draws each by its kind */
const FURN={
 benny:[{k:'sofa',x:1.7,z:.5,w:2.0,d:.86,h:.86},{k:'crates',x:4.3,z:.4,w:.7,d:.7,h:1.25},{k:'boxes',x:.55,z:.4,w:.8,d:.7,h:1.0}],
 dave:[{k:'dumpster',x:1.45,z:.6,w:1.9,d:1.05,h:1.25},{k:'armchair',x:3.9,z:.5,w:.92,d:.86,h:.92},{k:'fridge',x:5.3,z:.4,w:.7,d:.68,h:1.6}],
 rick:[{k:'tires',x:.6,z:.5,w:.82,d:.82,h:1.05},{k:'carseat',x:2.4,z:.45,w:1.4,d:.72,h:.82},{k:'drum',x:4.1,z:.42,w:.62,d:.62,h:.9},{k:'hood',x:5.2,z:.2,w:1.3,d:.22,h:1.1}],
 steve:[{k:'armchair',x:1.4,z:.5,w:.92,d:.86,h:.92},{k:'basket',x:2.6,z:.4,w:.6,d:.45,h:.5},{k:'boxes',x:4.6,z:.4,w:.8,d:.7,h:.9}],
 carl:[{k:'crates',x:.55,z:.45,w:.8,d:.8,h:1.65},{k:'crates',x:1.45,z:.45,w:.8,d:.8,h:.85},{k:'pallet',x:3.3,z:.5,w:1.45,d:.82,h:.46},{k:'crates',x:5.0,z:.45,w:.8,d:.8,h:1.2}],
 larry:[{k:'deckchair',x:1.9,z:.7,w:.72,d:1.25,h:.82},{k:'cooler',x:3.1,z:.38,w:.72,d:.46,h:.46},{k:'surfboard',x:4.4,z:.14,w:.62,d:.12,h:1.9}],
 kevin:[{k:'sofa',x:2.1,z:.5,w:2.0,d:.86,h:.86},{k:'table',x:2.1,z:1.6,w:1.0,d:.56,h:.46},{k:'tv',x:4.2,z:.4,w:.9,d:.5,h:.95},{k:'boxes',x:.5,z:.4,w:.7,d:.7,h:1.15}],
 tony:[{k:'can',x:.55,z:.42,w:.62,d:.62,h:.98},{k:'can',x:1.3,z:.42,w:.62,d:.62,h:.98},{k:'can',x:2.05,z:.42,w:.62,d:.62,h:.98},{k:'armchair',x:3.7,z:.5,w:.92,d:.86,h:.92}]
};
const byKey=Object.fromEntries(SITES.map(s=>[s.key,s]));
const YAW={south:0,north:Math.PI,east:Math.PI/2,west:-Math.PI/2};
function toWorld(site,lx,lz){switch(site.face){case'north':return{x:site.x-lx,z:site.z-lz};case'east':return{x:site.x+lz,z:site.z-lx};case'west':return{x:site.x-lz,z:site.z+lx};default:return{x:site.x+lx,z:site.z+lz};}}
function toLocal(site,wx,wz){const dx=wx-site.x,dz=wz-site.z;switch(site.face){case'north':return{x:-dx,z:-dz};case'east':return{x:-dz,z:dx};case'west':return{x:dz,z:-dx};default:return{x:dx,z:dz};}}
const sideways=site=>site.face==='east'||site.face==='west';
function worldBox(site,p){const c=toWorld(site,p.x,p.z),sw=sideways(site);return{x:c.x,z:c.z,w:sw?p.d:p.w,d:sw?p.w:p.d};}
/* a yaw in the plan frame (0 = facing +z, the street) to the world */
const yawW=(site,y)=>y+YAW[site.face];

/* ---- the plans ---- */
const plans=new Map();
function plan(key){if(plans.has(key))return plans.get(key);const site=byKey[key];if(!site)return null;const p=make(site);plans.set(key,p);return p;}
function make(site){
 const{W,D,AW,LW,FB,HA,HB,WH}=site,m=site.side<0?-1:1,hw=W/2,hd=D/2,t=.5,P=[];
 /* everything is written with the yard on the right, then x is mirrored (m) */
 const box=(k,x,z,w,d,y,h,s=true,extra)=>{if(w>.005&&h>.005&&d>.005)P.push({k,x:x*m,y,z,w,h,d,s,...extra});};
 const lx0=-hw+AW,lx1=lx0+LW,yx0=lx1,yx1=hw-t,yz0=-hd+t,yz1=hd-FB;
 /* the two buildings, the back wall behind the lane and the yard, the yard's far wall */
 box('block-a',(-hw+lx0)/2,0,AW,D,0,HA,true,{block:'a'});
 box('block-b',(lx1+hw)/2,hd-FB/2,hw-lx1,FB,0,HB,true,{block:'b'});
 box('wall-back',(lx0+hw)/2,-hd+t/2,hw-lx0,t,0,WH,true,{wall:true});
 box('wall-side',hw-t/2,(yz0+yz1)/2,t,yz1-yz0,0,WH,true,{wall:true});
 /* the cardboard house in the yard's back corner, its door on its front (toward the stand) */
 const H=HOUSES[site.key],hx=yx1-.4-H.hw/2,hz=yz0+.4+H.hd/2,ht=.12,front=hz+H.hd/2,dX=hx+H.dx,dw=H.dw;
 box('house-back',hx,hz-H.hd/2+ht/2,H.hw,ht,0,H.h,true,{house:true});
 box('house-left',hx-H.hw/2+ht/2,hz,ht,H.hd-2*ht,0,H.h,true,{house:true});
 box('house-right',hx+H.hw/2-ht/2,hz,ht,H.hd-2*ht,0,H.h,true,{house:true});
 const fl=dX-dw/2-(hx-H.hw/2),fr=hx+H.hw/2-(dX+dw/2);
 box('house-front-l',hx-H.hw/2+fl/2,front-ht/2,fl,ht,0,H.h,true,{house:true});
 box('house-front-r',dX+dw/2+fr/2,front-ht/2,fr,ht,0,H.h,true,{house:true});
 box('house-lintel',dX,front-ht/2,dw,ht,H.h-.25,.25+.06,true,{house:true});
 box('house-roof',hx,hz,H.hw+.16,H.hd+.16,H.h,.08,true,{house:true,roof:true});
 /* the selling stand against the far wall near the front of the yard: the counter runs along z, the supplier stands
  * behind it (toward the wall), customers in front (toward the lane) */
 const S=STANDS[site.key],sx=yx1-1.55,sz=yz1-1.7;
 box('stand-counter',sx,sz,S.dep,S.len,0,S.h,true,{stand:true});
 /* a dumpster in the lane near the mouth against the left building, one more thing to walk round */
 const dz=hd-3.2-(site.brick%3)*1.1;
 box('dumpster',lx0+.55,dz,1.05,1.9,0,1.25,true,{dumpster:true});
 /* the old furniture in the yard's back corner by the lane */
 for(const[i,f]of(FURN[site.key]||[]).entries())box('furn-'+i+'-'+f.k,yx0+.4+f.x,yz0+f.z,f.w,f.d,0,f.h,true,{furn:f.k});
 const pts={
  /* the house: where the supplier passes the day, by the door inside and outside */
  houseIn:{x:hx*m,z:(hz-.2),yaw:0},houseSeat:{x:(hx+H.hw/2-.62)*m,z:hz-.35,yaw:m>0?-Math.PI/2+.5:Math.PI/2-.5},
  doorIn:{x:dX*m,z:front-.55},doorOut:{x:dX*m,z:front+.75},
  /* behind the counter (facing the lane), the way round the stand's back corner, where a customer stands */
  standBack:{x:(sx+S.dep/2+.55)*m,z:sz-S.len/2-.75},/* close to the counter, so the hand-over reaches across it */standPost:{x:(sx+S.dep/2+.42)*m,z:sz,yaw:m>0?-Math.PI/2:Math.PI/2},
  customer:{x:(sx-S.dep/2-.5)*m,z:sz,yaw:m>0?Math.PI/2:-Math.PI/2},
  /* the lamps (the stand's lantern, the string over the yard, the clip lamp on the house) */
  lantern:{x:(sx-.05)*m,z:sz+S.len/2-.28,y:S.h+.02},
  mouth:{x:(lx0+lx1)/2*m,z:hd+.6},laneTurn:{x:(lx0+lx1)/2*m,z:yz1-1.2},
  yard:{x0:Math.min(yx0*m,yx1*m),x1:Math.max(yx0*m,yx1*m),z0:yz0,z1:yz1},
  lane:{x0:Math.min(lx0*m,lx1*m),x1:Math.max(lx0*m,lx1*m),z0:-hd+t,z1:hd},
  house:{x:hx*m,z:hz,w:H.hw,d:H.hd,h:H.h,door:{x:dX*m,w:dw,z:front}},stand:{x:sx*m,z:sz,len:S.len,dep:S.dep,h:S.h}
 };
 return{site,parts:P,points:pts,house:H,stand:S,m,lx0,lx1};}

/* ---- in the world ---- */
/* the plot's floor height (the highest corner, so nothing sinks) */
function floorY(site,api){let y=-1e9;const sw=sideways(site),hw=(sw?site.D:site.W)/2,hd=(sw?site.W:site.D)/2;for(const[dx,dz]of[[-hw,-hd],[hw,-hd],[-hw,hd],[hw,hd],[0,0]])y=Math.max(y,api.terrainHeight(site.x+dx,site.z+dz));return y+.02;}
function install(world,api){const out=world.alleys=[];
 for(const site of SITES){const pl=plan(site.key),y=floorY(site,api),id='alley-'+site.key;
  for(const p of pl.parts){if(!p.s)continue;const b=worldBox(site,p),deep=p.block||p.wall?.6:0;
   api.box(id+':'+p.k,b.x,y+p.y-deep,b.z,b.w,p.h+deep,b.d,p.house||p.stand||p.furn?'wood':p.dumpster?'metal':'masonry',{alleyPart:true,alley:site.key,building:id,furniture:!!(p.stand||p.dumpster||p.furn)});}
  /* the two buildings join the building list (for the maps' roofs): drawn by the alleys' own look, never by the city's */
  for(const p of pl.parts.filter(q=>q.block)){const b=worldBox(site,p);world.buildings.push({id:id+'-'+p.block,x:b.x,y,z:b.z,w:b.w,d:b.d,h:p.h,style:'alley',type:'alley',alley:site.key,district:api.districtAt?api.districtAt(b.x,b.z).id:undefined,interior:false,tint:site.brick%5,roof:0,bays:Math.max(2,Math.round(b.w/4))});}
  out.push({key:site.key,id,site,y,plan:pl});}
 return out;}
/* the whole plot of an alley in the world (an axis-aligned box), and whether a straight walk from a to b would cross one (people
 * who walk in straight lines, such as restaurant guests strolling along a street front, keep out of the alleys' blocks) */
function plotBox(site,m=0){const sw=sideways(site),hw=(sw?site.D:site.W)/2+m,hd=(sw?site.W:site.D)/2+m;return{x0:site.x-hw,x1:site.x+hw,z0:site.z-hd,z1:site.z+hd};}
function crosses(world,a,b,m=1){for(const al of world.alleys||[]){const q=plotBox(al.site,m);let t0=0,t1=1;const dx=b.x-a.x,dz=b.z-a.z;let ok=true;for(const[p,d,lo,hi]of[[a.x,dx,q.x0,q.x1],[a.z,dz,q.z0,q.z1]]){if(Math.abs(d)<1e-9){if(p<lo||p>hi){ok=false;break;}continue;}let u=(lo-p)/d,v=(hi-p)/d;if(u>v)[u,v]=[v,u];t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1){ok=false;break;}}if(ok)return{alley:al,t:t0};}return null;}
/* which alley a point is in (lane or yard), or null */
function alleyAt(world,x,z,margin=0){for(const a of world.alleys||[]){const l=toLocal(a.site,x,z),P=a.plan.points,inR=r=>l.x>r.x0-margin&&l.x<r.x1+margin&&l.z>r.z0-margin&&l.z<r.z1+margin;if(inR(P.yard)||inR(P.lane))return a;}return null;}
function world2(a,p){const w=toWorld(a.site,p.x,p.z);return{x:w.x,y:a.y,z:w.z,yaw:p.yaw!==undefined?yawW(a.site,p.yaw):undefined};}
return{SITES,HOUSES,STANDS,FURN,byKey,YAW,toWorld,toLocal,worldBox,yawW,plan,install,alleyAt,plotBox,crosses,world:world2};
});
/* V18.3: the eight poop suppliers. Shared by the game alone and the multiplayer host (the host runs them, so everyone in a
 * room sees the same people in the same places doing the same things). Each lives in a cardboard house in a hidden alley
 * (poop-alleys.js) and is always there: from 6 AM to 9 PM inside the house, passing the time their own way (sitting,
 * a drink, a snack, rummaging, talking to themselves, sorting boxes, now and then eating a cartoon poop); at 9 PM they walk
 * out to their stand, light the lamp and sell until 6 AM, then walk back in. Nobody is simulated in an alley with no player
 * near it; who is where always follows the clock, so they are in the right place whenever someone arrives.
 * Talking to one: in the day they send you away until nine; at night, if you do not have the Dark Web app yet, they offer to
 * install it from a thumb drive (install() starts that and the caller saves the unlock). */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.CityPoopSuppliers=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const PA=()=>root.CityPoopAlleys||(typeof require==='function'?require('./poop-alleys.js'):null),PE=()=>root.CityPeople||(typeof require==='function'?require('./people.js'):null);
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const OPEN=21,CLOSE=6,LIVE=150,GONE=200,WALK=1.05,/* talking reaches into the house in the day */REACH=4.2,INSTALL=8;
const isOpen=h=>h>=OPEN||h<CLOSE;
/* who they are: a look (on top of a seeded citizen), what they do in the day (weights), and what they say */
const SUP={
 benny:{name:'Benny Boxes',look:{body:6,face:17,skin:3,hair:18,hairColor:6,brows:2,facialHair:5,upper:16,lower:4,shoe:4,accessory:4,palette:9,age:52,topColor:'#5b4a3a',bottomColor:'#4b4a3c',hatColor:'#7a2e2a',shoeColor:'#3a2e24',beardHex:'#9a948a'},
  acts:{sit:2,talk:2,boxes:3,snack:1,drink:1,poop:1},
  intro:['Ah, a customer! Well, nearly. You looking to make some money?','What kind of money?','The smelly kind. Folks in this city pay ridiculous money for special poop. Don’t ask me why. I just sell the boxes.','I’ve got an app that hooks you up with buyers. Want me to put it on your phone?'],
  yes:'Alright, you’re all set. It’s on your phone now. Welcome to the box business.',no:'No pressure. Benny’s always here. Benny’s always boxed.',
  day:['Come back at nine, friend. The boxes are resting.','Shop opens at 9 PM. Quality takes time.','Not selling right now. Even a box king needs a break.'],
  soon:['Stock’s still on its way. Check back soon, partner.','Fresh boxes coming. Not tonight, but soon.'],
  self:['Box, box, box... beautiful.','One day I’ll own a warehouse.','Corrugated. Double-walled. Gorgeous.']},
 dave:{name:'Dumpster Dave',look:{body:1,face:41,skin:7,hair:1,hairColor:1,brows:1,facialHair:2,upper:22,lower:4,shoe:4,accessory:3,palette:3,age:45,topColor:'#4d6a4a',bottomColor:'#3e4a3a',hatColor:'#2e5a8a',shoeColor:'#2a2622'},
  acts:{rummage:3,drink:2,sit:1,snack:1,talk:1,poop:1},
  intro:['Psst. You. You looking to make some money?','What kind of money?','The kind nobody else wants to touch. People pay big for special poop round here.','Got an app that puts you onto the buyers. Want it on your phone or not?'],
  yes:'Done. It’s on your phone. Don’t make me regret it.',no:'Your loss. The dumpster’s always open. I’m not.',
  day:['Not selling right now, buddy.','Come back when it gets dark.','Daytime’s for digging. Nighttime’s for business.'],
  soon:['Haven’t sorted the stock yet. Come back later.','Nothing worth selling tonight. Soon.'],
  self:['Somebody threw out a perfectly good toaster.','Smells like Tuesday.','Lid’s sticking again.']},
 rick:{name:'Rusty Rick',look:{body:3,face:66,skin:1,hair:7,hairColor:6,brows:2,facialHair:19,upper:22,lower:2,shoe:4,accessory:1,palette:6,age:64,topColor:'#8a4f2c',bottomColor:'#5a4636',shoeColor:'#2c2420',beardHex:'#c8c4bc'},
  acts:{sit:3,drink:2,talk:2,rummage:1,poop:1},
  intro:['Hmph. Another one. You looking to make some money, kid?','What kind of money?','Poop money. Don’t laugh. The fancy folks pay through the nose for the good stuff.','I can put the app on your phone. Takes a minute. No refunds.'],
  yes:'There. It’s on your phone. If it breaks, it was broken when you got it.',no:'Suit yourself. I’ve been rusting here thirty years. I can wait.',
  day:['Shop opens at 9 PM. Can’t you read? ...Oh. There’s no sign.','Come back at nine.','The good stuff ain’t available yet.'],
  soon:['Stock’s late. Like everything else in this town.','Nothing tonight. Come back another night.'],
  self:['Back in my day, poop was free.','That carburettor never stood a chance.','Rust never sleeps. Neither do I.']},
 steve:{name:'Stinky Steve',look:{body:2,face:93,skin:9,hair:19,hairColor:2,brows:0,facialHair:4,upper:9,lower:12,shoe:6,accessory:11,palette:6,age:38,topColor:'#a88a3a',bottomColor:'#7a7a74',beardHex:'#5a3e2c'},
  acts:{snack:2,poop:2,talk:2,sit:1,drink:1},
  intro:['*sniff* Ooh, you’ve got a good nose, I can tell. Looking to make some money?','What kind of money?','Stink money! People in this city go wild for a truly special poop. I’m a bit of a connoisseur.','I’ve got an app for finding buyers. Want me to install it?'],
  yes:'All set! It’s on your phone. Smell you later!',no:'That’s okay! The nose knows when you’re ready.',
  day:['Come back at nine! The aromas need time to develop.','Not selling right now. Come back when it gets dark.','Shop opens at 9 PM. Fresh air is overrated anyway.'],
  soon:['The good batch isn’t ready yet. Patience, my nose-friend.','Not tonight. The bouquet isn’t right.'],
  self:['Mmm. Notes of old cheese.','Air freshener number seven... nope.','Smell is just a feeling you can breathe.']},
 carl:{name:'Crate Carl',look:{body:5,face:120,skin:5,hair:2,hairColor:0,brows:1,facialHair:3,upper:14,lower:0,shoe:4,accessory:5,palette:3,age:57,topColor:'#59603e',bottomColor:'#34465a',hatColor:'#4a3e30',shoeColor:'#3a2c20',beardHex:'#3a3430'},
  acts:{boxes:4,rummage:2,sit:1,drink:1,poop:.5},
  intro:['You looking to make some money?','What kind of money?','Special poop. People pay a lot. I keep it organised.','There’s an app. I install it. You find buyers. Simple. Yes?'],
  yes:'Installed. Keep it neat.',no:'Fine. Crates wait. So do I.',
  day:['Closed. Nine o’clock.','Not now. Come back when it gets dark.','Inventory time. Come back at nine.'],
  soon:['Shipment’s not in. Later.','Nothing yet. Soon.'],
  self:['Four... five... six crates.','Label goes on the left.','Pallet’s crooked.']},
 larry:{name:'Loitering Larry',look:{body:7,face:32,skin:2,hair:11,hairColor:4,brows:0,facialHair:7,upper:6,lower:8,shoe:6,accessory:2,palette:8,age:41,topColor:'#3e94a0',bottomColor:'#c8b890',beardHex:'#a08050'},
  acts:{sit:3,drink:2,talk:2,snack:1,poop:1},
  intro:['Heyyy. You ever think about money, man? Like, you looking to make some?','What kind of money?','Poop money, man. People pay crazy amounts for special poop. It’s all connected, you know?','I got this app that finds buyers. Want me to put it on your phone?'],
  yes:'Far out. It’s on your phone now. Ride the wave, man.',no:'No worries. I’ll be here. I’m always here, man.',
  day:['Not selling right now, dude. The sun’s still up.','Come back when it gets dark, man.','Nine o’clock, man. Time’s just a suggestion, but... nine.'],
  soon:['Stock’s still drifting in, man. Chill and come back.','Not tonight, man. The vibes aren’t ready.'],
  self:['What if the ocean is just the world’s biggest puddle...','I’m not loitering. I’m marinating.','The wave will come, man.']},
 kevin:{name:'Cardboard Kevin',look:{body:0,face:8,skin:10,hair:6,hairColor:0,brows:1,facialHair:23,upper:11,lower:11,shoe:7,accessory:9,palette:5,age:27,topColor:'#7a3e5e',bottomColor:'#3a4a5e',shoeColor:'#e8e2d6',accessoryColor:'#e0b030'},
  acts:{boxes:3,talk:2,rummage:1,snack:1,poop:1},
  intro:['Oh hi! Welcome to my stand! Did you see my house? I built it myself! Anyway. Looking to make some money?','What kind of money?','Special poop money! Collectors all over the city pay a fortune. It’s like art, but stinkier.','I’ve got an app that finds you buyers. Can I install it? Please say yes.'],
  yes:'Yes! It’s on your phone now! This is the best day of my week!',no:'Oh. Okay! That’s fine! I’ll be here, building an extension.',
  day:['Come back at nine! I’m working on a cardboard balcony!','Shop opens at 9 PM! Tell your friends! Actually, don’t.','The good stuff ain’t available yet. But the house tour is free!'],
  soon:['Stock’s coming soon! I made a sign for it! It’s cardboard.','Nothing tonight! But tomorrow, maybe!'],
  self:['Needs more tape. Everything needs more tape.','Phase two: a second floor.','Is this wall load-bearing? Probably.']},
 tony:{name:'Trashcan Tony',look:{body:4,face:77,skin:4,hair:3,hairColor:0,brows:2,facialHair:15,upper:13,lower:7,shoe:1,accessory:10,palette:9,age:48,topColor:'#2a2a2e',bottomColor:'#3a3a44',shoeColor:'#d8d8d0'},
  acts:{rummage:2,talk:3,drink:1,sit:1,poop:1},
  intro:['Ay, ay, c’mere. You lookin’ to make some money?','What kind of money?','The smelly kind, my friend. People in this city pay stupid money for special poop. One man’s trash, you know?','I got an app, hooks you up with buyers. Want I should put it on your phone?'],
  yes:'Boom. It’s on your phone. You’re welcome, kid.',no:'Ay, your call. Tony don’t chase nobody.',
  day:['Not selling right now, buddy. Come back at nine.','Ay, it’s daytime. Come back when it gets dark.','The good stuff ain’t available yet. Capisce?'],
  soon:['Stock ain’t in yet. Gimme time.','Nothin’ tonight. Come back.'],
  self:['Lids, lids, lids. Ya can never have enough lids.','This can’s got character.','Who throws out a perfectly good lid?']}
};
const KEYS=Object.keys(SUP);
const LOOKS={};
function look(key){if(LOOKS[key])return LOOKS[key];const P=PE(),s=SUP[key];if(!P?.generate)return null;let a={...P.generate(hash('poop-supplier:'+key)),...s.look,id:'poop-supplier-'+key,heightScale:1,widthScale:1};
 if(P.validateAppearance){const errs=P.validateAppearance(a);if(errs.length){/* a part that does not fit falls back to the seeded citizen's */const base=P.generate(hash('poop-supplier:'+key));for(const k of Object.keys(s.look)){const t={...a,[k]:base[k]};if(P.validateAppearance(t).length<errs.length)a=t;}}}
 if(P.appearanceKey)a.appearanceKey=P.appearanceKey(a);return LOOKS[key]=a;}
/* the day's activities: each lasts 25 to 50 game minutes, picked by weight from a seed of the supplier and the time slot */
function activity(key,minute){const acts=SUP[key].acts,list=Object.entries(acts),total=list.reduce((s,[,w])=>s+w,0);let t=0,slot=0;const base=hash(key);
 /* walk the day's slots up to now (slot lengths vary) */const day=Math.floor(minute/1440),m=minute-day*1440;let start=0;for(;;){const len=25+hash(key+':'+day+':'+slot)%26;if(start+len>m)break;start+=len;slot++;if(slot>200)break;}
 let pick=(hash(key+':'+day+':'+slot+':'+base)%1000)/1000*total,act=list[0][0];for(const[a,w]of list){if(pick<w){act=a;break;}pick-=w;}return act;}
/* ---- in the world ---- */
function ensure(sim){return sim.poopSup||(sim.poopSup={s:{}});}
function alleyOf(sim,key){return(sim.world.alleys||[]).find(a=>a.key===key);}
const W=(a,p)=>PA().world(a,p);
function place(sim,a,name){const P=a.plan.points;return W(a,P[name]);}
function npcOf(sim,key){const id='poop:'+key;return(sim.npcs||[]).find(n=>n.id===id)||null;}
/* the walks between the house and the stand (plan points) */
const OUT=['houseIn','doorIn','doorOut','standBack','standPost'],BACK=['standPost','standBack','doorOut','doorIn','houseIn'];
function spawn(sim,a,st,open){const key=a.key,at=open?place(sim,a,'standPost'):place(sim,a,'houseIn');const n=sim.spawnNPC({id:'poop:'+key,x:at.x,z:at.z,y:a.y+.02,yaw:at.yaw??0,role:'civilian',persistent:true,storyKeep:true,ambientPin:true,lifeEvent:'supplier',name:SUP[key].name,/* never appearance:undefined (it would break the crowd code) */...(look(key)?{appearance:look(key)}:{}),mode:'idle',weapon:'unarmed',supplier:{key,act:open?'stand':'home',state:open?'stand':'house'}});
 if(!n)return null;st.state=open?'stand':'house';st.path=null;st.i=0;st.stuck=0;return n;}
function release(sim,st,n){n.persistent=false;n.ambientPin=false;n.lifeEvent=null;n.storyKeep=false;n.supplier=null;st.lost=sim.time;}
/* walk n toward a world point; true when there */
function go(sim,n,st,to,dt){const before={x:n.x,z:n.z};n.mode='walk';sim.moveNPC(n,{x:to.x,y:n.y,z:to.z},dt,WALK);const moved=Math.hypot(n.x-before.x,n.z-before.z);st.stuck=moved<WALK*dt*.25?(st.stuck||0)+dt:0;const d=Math.hypot(n.x-to.x,n.z-to.z);
 /* the game's own walking stops about 20 cm short of a point; the last bit is eased in by settle() */if(d<.26||st.stuck>1.2){st.stuck=0;return true;}return false;}
/* in place: the last few centimetres eased in (never a jump), the way they face, the pose */function settle(n,p,mode){const dx=p.x-n.x,dz=p.z-n.z,d=Math.hypot(dx,dz);if(d>.002){const k=Math.min(1,.035/d);n.x+=dx*k;n.z+=dz*k;}if(p.yaw!==undefined)n.yaw=p.yaw;n.speed=0;n.vx=n.vz=0;n.mode=mode;}
const face=(n,p)=>{n.yaw=Math.atan2(p.x-n.x,p.z-n.z);};
/* one supplier, one step */
function stepOne(sim,a,st,n,dt,hour,minute,actors){const key=a.key,open=isOpen(hour),S=n.supplier,P=a.plan.points;
 if(n.health<=0||n.mode==='dead'||n.ragdoll?.active||n.physical){return;}
 if(n.panic>0){S.act='panic';return;}/* the game's own fear reactions while frightened */
 const near=actors.map(p=>({p,d:Math.hypot(p.x-n.x,p.z-n.z)})).filter(o=>o.d<9&&Math.abs((o.p.y||0)-a.y)<3).sort((x,y)=>x.d-y.d)[0];
 /* installing the app: stand behind the counter facing whoever it is for */
 if(st.install&&sim.time-st.install.t0<INSTALL){const who=actors.find(p=>p.id===st.install.by)||near?.p;settle(n,place(sim,a,'standPost'),'idle');if(who)face(n,who);S.act='install';S.t0=st.install.t0;S.by=st.install.by;return;}
 if(st.install)st.install=null;
 /* V18.4: handing a box over after a sale (about 2 s), and holding up the paper menu while it is open */
 if(st.hand&&sim.time-st.hand.t0<2.4){const who=actors.find(p=>p.id===st.hand.by)||near?.p;settle(n,place(sim,a,'standPost'),'idle');if(who)face(n,who);S.act='hand';S.t0=st.hand.t0;return;}if(st.hand)st.hand=null;
 if(st.menu&&sim.time<st.menu.until&&st.state==='stand'){const who=actors.find(p=>p.id===st.menu.by)||near?.p;settle(n,place(sim,a,'standPost'),'idle');if(who)face(n,who);S.act='menu';return;}
 /* talking (the dialogue is open): face them */
 if(st.talk&&sim.time<st.talk.until){const who=actors.find(p=>p.id===st.talk.by)||near?.p;if(who){face(n,who);}n.mode=st.state==='stand'||st.state==='house'?(n.mode==='sitting'?'sitting':'conversation'):n.mode;S.act='talk';if(st.state==='stand'||st.state==='house')return;}
 /* the walks */
 if(st.state==='house'&&open){st.state='toStand';st.path=OUT;st.i=1;}
 if(st.state==='stand'&&!open){st.state='toHouse';st.path=BACK;st.i=1;}
 if(st.state==='toStand'||st.state==='toHouse'){const to=place(sim,a,st.path[st.i]);if(go(sim,n,st,to,dt)){st.i++;if(st.i>=st.path.length){st.state=st.state==='toStand'?'stand':'house';st.path=null;}}S.act='walk';S.state=st.state;return;}
 S.state=st.state;
 if(st.state==='stand'){/* behind the counter: on the stool while nobody is about, up on their feet for a customer, a drink now and then */const post=place(sim,a,'standPost');
  if(near&&near.d<7){settle(n,post,'idle');face(n,near.p);S.act='serve';}
  else{const sip=Math.floor(minute/7)%5===0;settle(n,post,sip?'drink':'sitting');S.act=sip?'drink':'stool';}return;}
 /* in the house: the day's activity */const act=activity(key,minute);S.act=act;
 const seat=place(sim,a,'houseSeat'),mid=place(sim,a,'houseIn');
 if(act==='sit'||act==='snack'||act==='poop'){if(Math.hypot(n.x-seat.x,n.z-seat.z)>.25&&!st.seated){if(go(sim,n,st,seat,dt))st.seated=true;return;}st.seated=true;settle(n,seat,'sitting');return;}
 st.seated=false;if(Math.hypot(n.x-mid.x,n.z-mid.z)>.3){go(sim,n,st,mid,dt);return;}
 if(act==='drink'){settle(n,{...mid,yaw:seat.yaw},'drink');return;}
 if(act==='rummage'){settle(n,{...mid,yaw:(a.plan.m>0?-1:1)*Math.PI/2+PA().YAW[a.site.face]},'crouch');return;}
 if(act==='boxes'){const k=Math.floor(sim.time/3.2)%2;settle(n,{...mid,yaw:PA().YAW[a.site.face]+Math.PI*(k?1:.5)},k?'crouch':'idle');return;}
 settle(n,mid,'conversation');}
/* every step: suppliers come into being near players and go when nobody is near; hour is the world clock (0-24),
 * actors the players (each with id, x, y, z) */
function step(sim,hour,actors=[],dt=1/30){const S=ensure(sim),W0=sim.world;if(!W0?.alleys)return;const minute=Math.floor((sim.profile?.world?.day||0)*1440+hour*60),open=isOpen(hour);
 for(const a of W0.alleys){const st=S.s[a.key]||(S.s[a.key]={state:null});let n=npcOf(sim,a.key);const c=a.site,close=actors.some(p=>Math.hypot(p.x-c.x,p.z-c.z)<LIVE),far=!actors.some(p=>Math.hypot(p.x-c.x,p.z-c.z)<GONE);
  if(n&&!n.supplier){continue;}/* released (killed): the game has them now */
  if(!n){if(!close)continue;if(st.lost&&sim.time-st.lost<300&&!far)continue;/* a supplier who died is back after five minutes, out of sight */st.lost=null;n=spawn(sim,a,st,open);if(!n)continue;}
  if(far){const i=sim.npcs.indexOf(n);if(i>=0)sim.npcs.splice(i,1);st.state=null;st.install=null;st.talk=null;continue;}
  if(n.health<=0||n.mode==='dead'){release(sim,st,n);continue;}
  stepOne(sim,a,st,n,dt,hour,minute,actors);}}
/* ---- talking ---- */
/* the supplier you could talk to from p (on foot, in reach, in sight), or null */
function near(sim,p,reach=REACH){if(!p||p.vehicleId||p.health<=0)return null;let best=null;for(const a of sim.world?.alleys||[]){const n=npcOf(sim,a.key);if(!n||!n.supplier||n.health<=0)continue;const d=Math.hypot(n.x-p.x,n.z-p.z);if(d<reach&&Math.abs((p.y||0)-(n.y||0))<2.2&&(!best||d<best.d))best={key:a.key,n,d,name:SUP[a.key].name,a};}return best;}
/* what talking to them brings now: the day refusal, the offer (no app yet), or the stock line (app installed) */
function talkKind(sim,key,hour,hasApp){const st=ensure(sim).s[key],n=npcOf(sim,key);if(!n?.supplier)return null;if(!isOpen(hour)||n.supplier.state!=='stand')return'day';return hasApp?'menu':'intro';}
function line(key,kind,seed=0){const s=SUP[key],l=s[kind];return Array.isArray(l)?l[Math.abs(seed)%l.length]:l;}
function talking(sim,key,by,sec=6){const st=ensure(sim).s[key];if(st)st.talk={by,until:sim.time+sec};}
/* V18.4: the paper menu held up (renewed while it is open), and a box handed over */function menuOpen(sim,key,by,sec=4){const st=ensure(sim).s[key];if(st)st.menu=sec>0?{by,until:sim.time+sec}:null;}
function handOver(sim,key,by){const st=ensure(sim).s[key];if(st){st.menu=null;st.hand={by,t0:sim.time};}}
/* the install starts: only at night, at the stand, in reach. The caller saves the unlock. */
function install(sim,key,p,by,hour){const n=npcOf(sim,key),st=ensure(sim).s[key];if(!n?.supplier||!st)return{ok:false,reason:'They are not here.'};if(!isOpen(hour)||n.supplier.state!=='stand')return{ok:false,reason:'Come back at nine.'};
 if(!p||Math.hypot(n.x-p.x,n.z-p.z)>REACH+.8)return{ok:false,reason:'Get closer to them.'};if(st.install&&sim.time-st.install.t0<INSTALL&&st.install.by!==by)return{ok:false,reason:'They are busy with someone else.'};
 st.install={by,t0:sim.time};st.talk=null;return{ok:true,t0:sim.time,duration:INSTALL};}
return{SUP,KEYS,OPEN,CLOSE,INSTALL,REACH,isOpen,look,activity,step,near,talkKind,line,talking,menuOpen,handOver,install,npcOf};
});
/* V18.4: the underground poop market's goods. Shared by the game alone and the multiplayer host.
 * - TIERS: the five stink tiers (Stinky green, Foul yellow, Toxic purple, Deadly red, Apocalyptic black). The tier alone
 *   decides the stink trail (colour, how thick, how long it hangs), how far NPCs smell it and how likely one is to try to
 *   take it. Every number is here, in one place.
 * - POOPS: the 25 varieties (five a tier), each with its own id, name, description, price and usual resale price.
 * - The market: each supplier has their own stock of 6 to 10 varieties, a few of each, made fresh when their stand opens
 *   at 9 PM (once a night; never on reopening a menu, walking off or reconnecting), the same for everyone in a room.
 *   What is bought is gone until the next night (SOLD OUT).
 * - Buying: only at night at the stand, in reach, with the money, and with empty hands (one box at a time). The price is
 *   taken once; you get a sealed box with its own id, carried in your hands (profile.poopCarry).
 * A made-up game item: nothing here is real. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.CityPoopGoods=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const E=()=>root.CityEconomy||(typeof require==='function'?require('./economy.js'):null),SP=()=>root.CityPoopSuppliers||(typeof require==='function'?require('./poop-suppliers.js'):null);
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
function rng(seed){let s=(seed>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
/* the five tiers: trail colour (and an outline for black, so it shows at night), particles a second, puff size, how long
 * a puff lasts, how opaque; smell radius (m) and the chance an NPC who smells it tries to take it */
const TIERS=[
 {n:1,id:'stinky',name:'Stinky',color:'#5fd23e',rim:'#2f8a1e',risk:'Low',rate:5,size:.34,life:1.7,alpha:.64,detect:6,theft:.01},
 {n:2,id:'foul',name:'Foul',color:'#f4d22c',rim:'#a88a10',risk:'Moderate',rate:8,size:.42,life:2.1,alpha:.7,detect:9,theft:.04},
 {n:3,id:'toxic',name:'Toxic',color:'#a04de0',rim:'#5a1e8e',risk:'High',rate:12,size:.5,life:2.5,alpha:.66,detect:13,theft:.09},
 {n:4,id:'deadly',name:'Deadly',color:'#e3332a',rim:'#8a1410',risk:'Very high',rate:17,size:.58,life:2.9,alpha:.74,detect:18,theft:.18},
 {n:5,id:'apocalyptic',name:'Apocalyptic',color:'#111111',rim:'#9a9a9a',risk:'Extreme',rate:23,size:.66,life:3.3,alpha:.94,detect:25,theft:.30}
];
const P=(n,id,tier,name,desc,buy,sell)=>({n,id,tier,name,desc,buy,sell});
const POOPS=[
 P(1,'breakfast-burrito',1,'The Breakfast Burrito','Breakfast went in. This came out. Nobody knows what happened in between.',475,570),
 P(2,'backyard-biscuit',1,'The Backyard Biscuit','Freshly baked, unfortunately not edible.',490,590),
 P(3,'classic-clunker',1,'The Classic Clunker','Nothing special. Just a dependable, everyday stinker.',500,600),
 P(4,'mud-muffin',1,'The Mud Muffin','Looks like dessert. Smells like a terrible decision.',510,610),
 P(5,'bean-bomb',1,'The Bean Bomb','The aftermath of an irresponsible amount of beans.',525,630),
 P(6,'sewer-surprise',2,'The Sewer Surprise','Nobody knows where it came from. Nobody wants to find out.',2375,2700),
 P(7,'rotten-rollo',2,'The Rotten Rollo','It has been described as unpleasantly unforgettable.',2450,2800),
 P(8,'cheesequake',2,'The Cheesequake','A dairy disaster of historic proportions.',2500,2850),
 P(9,'swamp-log',2,'The Swamp Log','Smells like a swamp that hasn’t seen sunlight in centuries.',2550,2900),
 P(10,'mustard-monster',2,'The Mustard Monster','An alarming color and an even more alarming smell.',2625,3000),
 P(11,'toxic-twister',3,'The Toxic Twister','The smell practically has its own weather system.',9500,10450),
 P(12,'galactic-turd',3,'The Galactic Turd','One small poop for man. One giant stink for mankind.',9800,10780),
 P(13,'glowing-goblin',3,'The Glowing Goblin','Probably shouldn’t be glowing. Definitely shouldn’t smell like that.',10000,11000),
 P(14,'purple-pile',3,'The Purple Pile','Royal in appearance. Absolutely disrespectful in smell.',10200,11220),
 P(15,'radioactive-ripper',3,'The Radioactive Ripper','Scientifically classified as extremely unfortunate.',10500,11550),
 P(16,'widowmaker',4,'The Widowmaker','Many have smelled it. Few have forgiven it.',38000,40850),
 P(17,'inferno-log',4,'The Inferno Log','The unfortunate result of ordering the extra-spicy option.',39200,42140),
 P(18,'crimson-clunker',4,'The Crimson Clunker','Beautifully red. Aggressively offensive.',40000,43000),
 P(19,'devils-dumpling',4,'The Devil’s Dumpling','Even the devil asked someone else to flush it.',40800,43860),
 P(20,'volcano',4,'The Volcano','An eruption nobody was emotionally prepared for.',42000,45150),
 P(21,'golden-log',5,'The Golden Log','Worth more than some cars. Smells worse than all of them.',95000,99750),
 P(22,'rainbow-ripper',5,'The Rainbow Ripper','Taste the rainbow? Absolutely not.',98000,102900),
 P(23,'royal-flush',5,'The Royal Flush','The undisputed king of the porcelain throne.',100000,105000),
 P(24,'black-hole',5,'The Black Hole','Light escapes it. Common sense does not.',102000,107100),
 P(25,'final-flush',5,'The Final Flush','The last thing any toilet wants to see.',105000,110250)
];
const byId=Object.fromEntries(POOPS.map(p=>[p.id,p]));
const tierOf=id=>TIERS[(byId[id]?.tier||1)-1];
/* how often each tier turns up on a stand (lower tiers far more often), each supplier's leaning, how many of one */
const TIER_W=[44,30,15,7,2.5];
const LEAN={benny:[1.3,1,.8,.6,.5],dave:[1.2,1.1,.9,.7,.5],rick:[.9,1.2,1,.9,.6],steve:[.8,1,1.3,1,.8],carl:[1,1,1,1,1],larry:[1.4,1,.7,.5,.4],kevin:[1,1.1,1,.9,.7],tony:[.7,.9,1.1,1.3,1.2]};
const QTY=[[2,4],[2,3],[1,2],[1,1],[1,1]];
/* a supplier's stock on a given night: 6 to 10 different varieties, a few of each (the same for everyone, from the seed) */
function stockFor(seed,key,night){const r=rng(hash('poop-stock:'+seed+':'+key+':'+night)),lean=LEAN[key]||LEAN.carl,n=6+Math.floor(r()*5),pool=POOPS.map(p=>({p,w:TIER_W[p.tier-1]*lean[p.tier-1]})),out=[];
 while(out.length<n&&pool.length){let tot=pool.reduce((s,q)=>s+q.w,0),pick=r()*tot,i=0;for(;i<pool.length-1;i++){if(pick<pool[i].w)break;pick-=pool[i].w;}const p=pool.splice(i,1)[0].p,q=QTY[p.tier-1];out.push({id:p.id,qty:q[0]+Math.floor(r()*(q[1]-q[0]+1))});}
 return out.sort((a,b)=>byId[a.id].tier-byId[b.id].tier||byId[a.id].buy-byId[b.id].buy);}
/* ---- the market's state: which night it is (it moves on when the stands open at 9 PM) and what has been sold ---- */
function stateOf(sim){if(sim.onlineHost)return sim.poopMarket||(sim.poopMarket={night:0,last:null,sold:{},seq:0});const p=sim.profile;if(!p)return null;if(!p.poopMarket||typeof p.poopMarket!=='object')p.poopMarket={night:0,last:null,sold:{},seq:0};return p.poopMarket;}
const OPEN=21;
/* each step: the night moves on when the clock passes 9 PM (a jump of the clock past it counts too) */
function tick(sim,hour){const m=stateOf(sim);if(!m||!Number.isFinite(hour))return m;if(m.last==null){m.last=hour;return m;}const a=m.last,b=hour;
 /* 9 PM passed before midnight, or the clock went round past both */const passed=(a<OPEN&&b>=OPEN)||(b<a&&a<OPEN);if(passed){m.night=(m.night|0)+1;m.sold={};}m.last=hour;return m;}
const seedOf=sim=>(sim.profile?.seed|0)||5117;
/* what a supplier has tonight, with how many are left */
function menu(sim,key){const m=stateOf(sim);if(!m||!SP()?.SUP?.[key])return null;const sold=m.sold?.[key]||{};return{night:m.night|0,key,items:stockFor(seedOf(sim),key,m.night|0).map(s=>{const p=byId[s.id],t=TIERS[p.tier-1];return{id:p.id,n:p.n,name:p.name,desc:p.desc,tier:p.tier,tierName:t.name,color:t.color,buy:p.buy,sell:p.sell,qty:s.qty,left:Math.max(0,s.qty-(sold[s.id]|0))};})};}
/* buying: who = {profile, actor, code}; hour = the world clock. Charges once, hands over a sealed box. */
function buy(sim,key,id,who,hour){const S=SP(),p=byId[id],prof=who?.profile;if(!p||!prof)return{ok:false,reason:'That is not on the menu.'};
 const n=S?.npcOf(sim,key);if(!n?.supplier||!S.isOpen(hour)||n.supplier.state!=='stand')return{ok:false,reason:'The stand is closed. Come back at nine.'};
 const a=who.actor;if(!a||a.vehicleId||Math.hypot(n.x-a.x,n.z-a.z)>(S.REACH||4.2)+.8)return{ok:false,reason:'Get closer to the stand.'};
 if(prof.poopCarry)return{ok:false,reason:'Your hands are full. You can carry one box at a time.'};
 const mm=menu(sim,key),it=mm?.items.find(q=>q.id===id);if(!it)return{ok:false,reason:'That is not on the menu tonight.'};if(it.left<=0)return{ok:false,reason:p.name+' is sold out.'};
 if(!(prof.wallet>=p.buy))return{ok:false,reason:'You need '+money(p.buy)+' for '+p.name+'.'};
 const m=stateOf(sim);m.seq=(m.seq|0)+1;const box={id:'pb-'+String(who.code||'p').replace(/[^A-Za-z0-9]/g,'').slice(0,16)+'-'+(m.night|0)+'-'+m.seq+'-'+hash(key+id+m.seq).toString(36).slice(0,4),poop:p.id,paid:p.buy,from:key,night:m.night|0};
 const ok=E().transaction(prof,'poop:'+box.id,-p.buy,('Poop: '+p.name).slice(0,80));if(!ok)return{ok:false,reason:'The payment did not go through.'};
 const sold=m.sold[key]||(m.sold[key]={});sold[id]=(sold[id]|0)+1;prof.poopCarry=box;return{ok:true,box,left:it.left-1,wallet:prof.wallet};}
const money=v=>'$'+Math.round(v).toLocaleString('en-US');
/* a saved box or market, checked (for the save) */
function validBox(b){return !!b&&typeof b==='object'&&typeof b.id==='string'&&/^pb-[A-Za-z0-9-]{3,60}$/.test(b.id)&&!!byId[b.poop]&&Number.isSafeInteger(b.paid)&&b.paid>=0&&b.paid<=200000;}
return{TIERS,POOPS,byId,tierOf,TIER_W,LEAN,stockFor,stateOf,tick,menu,buy,validBox,money,OPEN};
});
/* V18.5: car trunks for poop boxes. Shared by the game alone and the multiplayer host.
 * - Every car (not bikes, boats or aircraft) has a trunk at its tail. F at the back of a car you own opens it (never while
 *   it is moving): four slots; put the box from your hands in, or take one out (only with empty hands).
 * - What is in a trunk is kept with that car in your saved cars (profile.owned[i].trunk), so it stays through the car being
 *   put away and fetched again from LINK, despawning, refreshing and reconnecting. A wrecked car keeps its trunk too: get it
 *   back from LINK and the boxes are still there.
 * - The world vehicle carries what everyone needs to draw it: trunkOpen, trunkCount and trunkTop (the strongest tier inside,
 *   for the smell while it is open; a pickup's open bed always lets it out). A closed trunk lets no smell out.
 * - Only your own cars: online the room host checks your saved cars. A box is always in exactly one place: your hands or
 *   one trunk slot. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.CityPoopTrunks=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const V=()=>root.CityVehicles||(typeof require==='function'?require('./vehicles.js'):null),G=()=>root.CityPoopGoods||(typeof require==='function'?require('./poop-goods.js'):null);
const CAP=4,REACH=1.7,AWAY=4.5;
const defOf=v=>V()?.byId?.[v?.typeId]||null;
const hasTrunk=v=>!!v&&(defOf(v)?.kind==='car');
/* an open load bed: what is in it is always out in the air */
const openBed=v=>defOf(v)?.silhouette==='pickup';
/* the spot behind the car where you stand to open it (world) */
function backOf(v){const d=defOf(v),L=d?.dimensions?.length||4.4,yaw=v.yaw||0,off=-(L/2+.6);return{x:v.x+Math.sin(yaw)*off,z:v.z+Math.cos(yaw)*off};}
function ownedRec(profile,v){return(profile?.owned||[]).find(o=>o.id===v?.id)||null;}
function slots(rec){if(!Array.isArray(rec.trunk))rec.trunk=[];return rec.trunk;}
const topTier=list=>list.reduce((t,b)=>Math.max(t,G()?.byId?.[b.poop]?.tier||0),0);
function mark(v,rec){const list=rec?slots(rec):[];v.trunkCount=list.length;v.trunkTop=topTier(list);}
/* the nearest car whose back you are standing at (on foot), or null */
function near(sim,p,list){if(!p||p.vehicleId||p.health<=0)return null;let best=null;for(const v of list||sim.vehicles||[]){if(!hasTrunk(v)||!(v.health>0))continue;const b=backOf(v),d=Math.hypot(b.x-p.x,b.z-p.z);if(d<REACH&&(!best||d<best.d))best={v,d};}return best;}
function check(v,who,mustOwn=true){if(!v||!hasTrunk(v))return'That has no trunk.';if(!(v.health>0))return'That car is wrecked.';if(Math.hypot(v.vx||0,v.vz||0)>.8)return'Stop the car first.';if(mustOwn&&!ownedRec(who.profile,v))return'That is not your car.';const b=backOf(v),a=who.actor;if(!a||a.vehicleId||Math.hypot(b.x-a.x,b.z-a.z)>REACH+.9)return'Stand at the back of the car.';return null;}
function view(v,rec){return{id:v.id,cap:CAP,boxes:slots(rec).map(b=>({...b})),open:!!v.trunkOpen};}
function open(sim,v,who){const why=check(v,who);if(why)return{ok:false,reason:why};const rec=ownedRec(who.profile,v);v.trunkOpen=true;v.trunkBy=who.id??null;mark(v,rec);return{ok:true,trunk:view(v,rec)};}
function close(sim,v){if(v){v.trunkOpen=false;v.trunkBy=null;}return{ok:true};}
function deposit(sim,v,who){const why=check(v,who);if(why)return{ok:false,reason:why};const p=who.profile,rec=ownedRec(p,v),list=slots(rec);if(!p.poopCarry)return{ok:false,reason:'Your hands are empty.'};if(list.length>=CAP)return{ok:false,reason:'The trunk is full: four boxes.'};if(list.some(b=>b.id===p.poopCarry.id)){p.poopCarry=null;return{ok:false,reason:'That box is already in here.'};}
 list.push(p.poopCarry);p.poopCarry=null;v.trunkOpen=true;v.trunkBy=who.id??null;mark(v,rec);return{ok:true,trunk:view(v,rec)};}
function take(sim,v,who,index){const why=check(v,who);if(why)return{ok:false,reason:why};const p=who.profile,rec=ownedRec(p,v),list=slots(rec);if(p.poopCarry)return{ok:false,reason:'Your hands are full: put that box down first.'};const i=Number(index);if(!(Number.isInteger(i)&&i>=0&&i<list.length))return{ok:false,reason:'That slot is empty.'};
 p.poopCarry=list.splice(i,1)[0];v.trunkOpen=true;v.trunkBy=who.id??null;mark(v,rec);return{ok:true,trunk:view(v,rec),box:p.poopCarry};}
/* every step: a trunk closes when whoever opened it walks off or gets in; each owned car shows what its trunk holds.
 * owners = [{id, profile, actor}] (alone: just you) */
function step(sim,owners){for(const o of owners){for(const rec of o.profile?.owned||[]){if(!Array.isArray(rec.trunk)||!rec.trunk.length){const v0=(sim.vehicles||[]).find(q=>q.id===rec.id);if(v0&&(v0.trunkCount||v0.trunkTop)){v0.trunkCount=0;v0.trunkTop=0;}continue;}const v=(sim.vehicles||[]).find(q=>q.id===rec.id);if(v)mark(v,rec);}}
 for(const v of sim.vehicles||[]){if(!v.trunkOpen)continue;const by=owners.find(o=>o.id===v.trunkBy)||owners[0],a=by?.actor;const b=backOf(v);if(!a||a.vehicleId||Math.hypot(b.x-a.x,b.z-a.z)>AWAY||Math.hypot(v.vx||0,v.vz||0)>.8||!(v.health>0))close(sim,v);}}
return{CAP,REACH,hasTrunk,openBed,backOf,near,open,close,deposit,take,step,ownedRec,topTier};
});
/* V18.6: the Dark Web's buyers. Shared by the game alone and the multiplayer host (page copy src/city-poop-buyers.js).
 * Fictional NPC collectors post requests for one exact poop; you accept one in the Dark Web app, and at the agreed game
 * time the buyer drives over in their own car, parks, walks to the meeting spot and waits one game hour (60 seconds).
 * Bring the right box in your hands: you hand it over, they hand you cash, and the agreed price is paid once.
 * - Requests: a fresh batch every 4 game hours, different for each player, each from a buyer who is free, for an exact
 *   poop, at a price close to its usual resale price (shown before you accept, never changed afterwards), at a meeting
 *   spot (a car park, outside a shop or restaurant, a street corner, an alley, a quiet street) and a time 2 to 28 game
 *   hours away. Declined requests do not come back.
 * - At most four meetings on any one game day, counted by the meeting's day; cancelling never gives the slot back.
 * - Your own clock (profile.poopDeals.now, game hours since you started dealing) only moves forward with the world's
 *   time of day; a meeting whose time has passed while you were away is missed. Everything is kept in your save.
 * - Buyers: 24 people, each always the same person (from the people catalog) and car. A buyer leaves for the meeting in
 *   good time (their car appears out of sight, a few hundred metres away, and drives the roads), parks, gets out, walks
 *   to the spot and waits until an hour after the agreed time (or after they arrived, if traffic held them up). Missed:
 *   they walk back, drive off, no money, your box stays yours. A buyer who never gets there is not your fault: the meeting
 *   is called off, not missed.
 * - The sale: the right poop, in your hands (not in a trunk), at the waiting buyer: the box goes to them (its trail goes
 *   with it), they hand you cash, the price is paid once ('poopsale:' + order id), and they walk back to their car with it.
 * Nothing real: made-up people, made-up poops, game money. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.CityPoopBuyers=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const req=n=>typeof require==='function'?require(n):null;
const G=()=>root.CityPoopGoods||req('./poop-goods.js'),PE=()=>root.CityPeople||req('./people.js'),NV=()=>root.CityNavigation||req('./navigation.js'),VH=()=>root.CityVehicles||req('./vehicles.js'),E=()=>root.CityEconomy||req('./economy.js'),AL=()=>root.CityPoopAlleys||req('./poop-alleys.js');
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),r1=n=>Math.round(n*10)/10;
const PER_DAY=4,OPEN=6,BATCH=4,WAIT=1,LEAVE=1.6,STYLE={top:13,corner:3.3,gap:1.05,cruise:12,lane:1};
/* ---- the buyers ---- */
const B=(id,name,car,look,taste,about,ask)=>({id,name,car,look,taste,about,ask});
const BUYERS=[
 B('rhonda','Rhonda Pike','metro',{hair:[15,16],facial:[0],body:[4,6],age:[50,62],family:['weekend','service']},'cheap','Retired bus driver. Collects bathroom tiles and, lately, rare poops.',['My grandkids say {p} is the best one. Let us find out.','Looking for {p}. Nothing fancy, just honest work.']),
 B('gus','Gus Whitlock','workhorse',{hair:[0,1],facial:[2,3],body:[2,6],age:[45,60],family:['workwear','dock-worker']},'mid','Plumber for thirty years. Has seen things. Wants to see more.',['Thirty years a plumber and I have never flushed {p}. Time to fix that.','{p}. For professional reasons.']),
 B('priscilla','Priscilla Vane','monarch',{hair:[8,14],facial:[0],body:[0,5],age:[38,55],family:['formal-office','business-casual']},'rich','Interior designer. Her powder room has a waiting list.',['My powder room deserves {p}. Discretion expected.','I only flush the finest. {p}, sealed.']),
 B('toby','Toby Marsh','pebble',{hair:[6,7],facial:[0,1],body:[1,5],age:[19,26],family:['street-casual','athletic']},'cheap','Student. Spends his loan on things he cannot explain to his parents.',['Need {p}. Do not ask questions.','Is {p} real? Bring it and I will believe you.']),
 B('delphine','Delphine Okoro','longshore',{hair:[9,11],facial:[0],body:[0,4],age:[30,42],family:['business-casual','weekend']},'mid','Runs a laundromat. Very particular about what goes down a drain.',['Looking for {p}. My toilet has standards.','Anyone got {p}? I pay on the spot.']),
 B('hector','Hector Ruiz','brute',{hair:[1,3],facial:[1,2],body:[2,3],age:[35,50],family:['nightlife','street-casual']},'rich','Car collector. Now collects flushes too.',['{p}. I will pay well, I always do.','Heard {p} was in town. I want it.']),
 B('marla','Marla Finch','dart',{hair:[5,4],facial:[0],body:[1,4],age:[25,34],family:['athletic','street-casual']},'mid','Personal trainer. Calls it a cool-down.',['Leg day is over. Now: {p}.','Need {p} before my next class.']),
 B('barry','Barry Quill','ridge',{hair:[18,0],facial:[1,3],body:[2,6],age:[60,72],family:['formal-office','weekend']},'cheap','Retired accountant. Keeps a spreadsheet of every flush.',['Row 412 of my spreadsheet: {p}. Please help me fill it in.','{p}, for the records.']),
 B('yuki','Yuki Tanabe','vela',{hair:[2,3],facial:[0],body:[0,7],age:[24,34],family:['business-casual','street-casual']},'mid','Game designer. Says it is research.',['It is for research. {p}, please.','Been looking for {p} for weeks.']),
 B('odessa','Odessa Grant','solace',{hair:[13,15],facial:[0],body:[4,6],age:[45,58],family:['business-casual','formal-office']},'rich','Hotel owner. The penthouse toilet has never been used. Until now.',['The penthouse toilet deserves {p}.','Only {p} will do for opening night.']),
 B('lenny','Lenny Szabo','scrambler',{hair:[6,2],facial:[1,0],body:[1,5],age:[22,30],family:['street-casual','nightlife']},'cheap','Skater. Has a toilet in his garage for reasons.',['Got a toilet in my garage that needs {p}.','{p}? Sick. Bring it.']),
 B('fern','Fern Aldridge','metro',{hair:[12,9],facial:[0],body:[0,4],age:[28,40],family:['weekend','service']},'mid','Florist. Swears it helps the roses.',['My roses need {p}. Do not ask how.','Looking for {p}, nice and fresh.']),
 B('cyrus','Cyrus Bellamy','halcyon',{hair:[1,19],facial:[2,3],body:[1,2],age:[35,48],family:['formal-office','business-casual']},'rich','Hedge fund manager. Flushes money anyway, so why not.',['I flush money every day. Today I flush {p}.','{p}. Name your hour.']),
 B('nadia','Nadia Petrova','longshore',{hair:[8,14],facial:[0],body:[0,5],age:[30,45],family:['business-casual','weekend']},'mid','Chemist. Wants to see what {p} does to the pipes.',['Strictly science: I need {p}.','Bring {p}. I have a stopwatch ready.']),
 B('wendell','Wendell Price','monarch',{hair:[18,0],facial:[3,1],body:[2,6],age:[62,76],family:['formal-office','weekend']},'rich','Old money. Gold taps, gold toilet, gold everything.',['My gold toilet is waiting for {p}.','{p}, and be on time. I am a busy man.']),
 B('kiki','Kiki Lamar','pebble',{hair:[5,13],facial:[0],body:[1,4],age:[20,28],family:['nightlife','street-casual']},'cheap','Streamer. Unboxes everything live.',['Chat wants {p}. I cannot let chat down.','{p}! It is for the stream.']),
 B('arturo','Arturo Vance','brute',{hair:[1,3],facial:[2,1],body:[2,3],age:[40,55],family:['weekend','workwear']},'mid','Restaurant owner. The staff toilet needs a celebration.',['Our staff toilet turns ten. It deserves {p}.','{p}. Cash, no receipts.']),
 B('bunny','Bunny Holloway','dart',{hair:[15,16],facial:[0],body:[4,6],age:[55,70],family:['weekend','service']},'cheap','Knits toilet roll covers. Wants something worthy of them.',['I knitted a cover just for {p}.','Looking for {p}, dear. Take your time.']),
 B('ezra','Ezra Whitfield','ridge',{hair:[2,7],facial:[0,1],body:[0,1],age:[28,38],family:['business-casual','athletic']},'mid','Lawyer. Will not say which side he is on.',['No comment. Just bring {p}.','My client requires {p}.']),
 B('mavis','Mavis Crane','metro',{hair:[13,16],facial:[0],body:[4,6],age:[50,64],family:['service','weekend']},'mid','Bakery owner. Up at four, flushing by five.',['Up at four, flushing by five: {p} please.','I need {p} before the morning rush.']),
 B('desmond','Desmond Achebe','vela',{hair:[1,2],facial:[2,0],body:[1,2],age:[30,44],family:['business-casual','formal-office']},'rich','Art dealer. Calls every flush an installation.',['{p} would complete my installation.','I need {p} for a private viewing.']),
 B('lottie','Lottie Brannigan','pebble',{hair:[12,11],facial:[0],body:[0,7],age:[22,32],family:['weekend','street-casual']},'cheap','Barista. Tips go straight to the poop fund.',['The poop fund is ready for {p}.','{p}, for the tip jar crew.']),
 B('rocco','Rocco Fontaine','workhorse',{hair:[0,1],facial:[3,2],body:[6,2],age:[45,62],family:['dock-worker','workwear']},'mid','Fisherman. Says the sea taught him patience. It did not.',['The boat toilet wants {p}.','Bring {p} to the meeting, quick.']),
 B('sylvia','Sylvia Moon','solace',{hair:[8,9],facial:[0],body:[0,5],age:[40,52],family:['nightlife','business-casual']},'rich','Jazz singer. Flushes on the high note.',['{p}. I will flush it on the high note.','Darling, I need {p} for after the show.'])];
const BY=Object.fromEntries(BUYERS.map(b=>[b.id,b]));
const ASK=['Looking for {p}. My toilet deserves something special.','Need {p}. Do not ask questions.','Anyone got {p}? I will pay well.','Been looking for {p} for weeks.','I just bought a new toilet and want to test it properly. {p}, please.','Paying cash for {p}. Sealed box only.','My neighbour says {p} does not exist. Prove him wrong.','Throwing a flush party. Guest of honour: {p}.'];
const WRONG=['That is not what I ordered.','I asked for {p}.','Wrong poop, buddy.','That box smells wrong. I want {p}.','Nice try. {p}, remember?'];
const EMPTY=['Where is my {p}?','Did you leave {p} in your trunk? Go and get it.','I am not paying for air. Bring {p}.'];
const THANKS=['Pleasure doing business.','Totally worth it.','My toilet is going to love this.','That is a masterpiece.','Do not tell my landlord.'];
const FLUSHED=['Totally worth it.','Best flush I have had all week.','That is a masterpiece.','My toilet is going to love this.','Goodbye, sweet poop.'];
const pick=(list,seed)=>list[seed%list.length];
const fill=(s,p)=>String(s).replace(/\{p\}/g,p);
const TASTE={cheap:[50,34,12,3,1],mid:[26,32,26,11,5],rich:[8,16,30,28,18]};
/* each buyer's look: always the same catalog person (host and page pick the same one) */
const LOOKS=new Map();
function look(b){if(!b)return undefined;if(LOOKS.has(b.id))return LOOKS.get(b.id);const P=PE();if(!P?.catalog)return undefined;const C=P.catalog,n=C.length,L=b.look,h=hash('buyer:'+b.id),taken=new Set([...LOOKS.values()].map(a=>a&&a.similarityKey));let got=null;
 const fits=(a,loose)=>L.hair.includes(a.hair)&&L.facial.includes(a.facialHair)&&(loose||L.body.includes(a.body))&&a.age>=L.age[0]-(loose?6:0)&&a.age<=L.age[1]+(loose?6:0)&&(loose||L.family.includes(a.family))&&!taken.has(a.similarityKey);
 for(const loose of[false,true]){for(let k=0;k<n&&!got;k++){const a=C[(h+k*7919)%n];if(fits(a,loose))got=a;}if(got)break;}
 got=got||C[h%n];const a=Object.freeze({...got,id:'buyer-'+b.id});LOOKS.set(b.id,a);return a;}
/* ---- your deals (saved) ---- */
function deals(P){if(!P)return null;const d=P.poopDeals||(P.poopDeals={});if(!Number.isFinite(d.now))d.now=NaN;if(!Array.isArray(d.orders))d.orders=[];if(!d.used||typeof d.used!=='object')d.used={};if(!Array.isArray(d.declined))d.declined=[];d.seq=d.seq|0;return d;}
/* your clock follows the world's time of day and only goes forward (a small step back, such as a nudge of the time, is ignored) */
function clock(d,tod){if(!d||!Number.isFinite(tod))return;if(!Number.isFinite(d.now)){d.now=tod;return;}const cur=((d.now%24)+24)%24,back=(cur-tod+24)%24;if(back>0&&back<.25)return;d.now+=(tod-cur+24)%24;}
const todOf=sim=>((((sim?.profile?.world?.time||0)%1)+1)%1)*24;
const dayOf=a=>Math.floor(a/24);
function when(a,now){const t=((a%24)+24)%24,h=Math.floor(t),m=Math.round((t-h)*60)%60,hh=((h+11)%12)+1,s=hh+':'+String(m).padStart(2,'0')+' '+(h<12?'AM':'PM'),dd=dayOf(a)-dayOf(now);return{time:s,day:dd===0?'Today':dd===1?'Tomorrow':'In '+dd+' days',dd};}
/* ---- meeting spots: real places with a road to stop on and pavement to stand on ---- */
function places(sim){const S=ensure(sim);if(S.places&&S.placesFor===sim.world)return S.places;const W=sim.world,out=[];const nm=s=>s.displayName||s.name||'';
 for(const s of W.services||[]){const kind=s.type==='restaurant'||s.type==='diner'?'food':s.type==='six-seven'?'shop':s.type==='clothing'||s.type==='equipment'?'shop':s.type==='bank'?'bank':null;if(!kind)continue;const e=s.entrance||s;if(!Number.isFinite(e.x))continue;out.push({id:'s:'+s.id,kind,name:(kind==='bank'?'Outside ':'Outside ')+nm(s),x:e.x,z:e.z});}
 for(const l of W.parkingLots||[]){const x=(l.x0+l.x1)/2,z=(l.z0+l.z1)/2,svc=(W.services||[]).find(s=>s.id===l.place);if(!Number.isFinite(x))continue;out.push({id:'l:'+l.id,kind:'lot',name:'Car park'+(svc?' at '+nm(svc):''),x,z});}
 const street=p=>{try{return W.nearestRoad?.(p.x,p.z)?.road?.name||'';}catch(_){return'';}};for(const a of W.alleys||[]){try{const m=AL().world(a,a.plan.points.mouth),s=street(m);out.push({id:'a:'+a.key,kind:'alley',name:'Alley'+(s?' off '+s:''),x:m.x,z:m.z});}catch(_){}}
 for(const r of(W.roads||[]).slice(0,900)){const n=r.a;if(!n||!Array.isArray(n.links)||n.links.length<3||n.layer&&n.layer!=='ground')continue;const other=(n.links.find(k=>k.road!==r.id)||{}).road,o=(W.roads||[]).find(q=>q.id===other);/* 16 m along the road from the junction, then 7 m to the side: the pavement, never the road */const L0=Math.max(1,flat(n,r.b)),ux=(r.b.x-n.x)/L0,uz=(r.b.z-n.z)/L0;out.push({id:'c:'+n.id,kind:'corner',name:'Corner of '+(r.name||'the street')+(o&&o.name&&o.name!==r.name?' and '+o.name:''),x:n.x+ux*16+uz*7,z:n.z+uz*16-ux*7});if(out.filter(p=>p.kind==='corner').length>60)break;}
 for(const h of(W.houses||[]).filter((_,i)=>i%4===0))if(Number.isFinite(h.x))out.push({id:'h:'+h.id,kind:'street',name:'Outside '+(h.address||'a house'),x:h.x,z:h.z});
 S.places=out;S.placesFor=sim.world;return out;}
/* where the car stops (the end of a road route that comes to this place) and where the buyer stands (clear pavement) */
function meet(sim,c){const S=ensure(sim);if(S.meets.has(c.id))return S.meets.get(c.id);let m=null;try{const W=sim.world,gy=p=>W.groundHeight?.(p.x,p.z,40)??0,L=W.lanes||[];
  let from=null;for(let k=0;k<60&&!from;k++){const l=L[(hash(c.id)+k*911)%Math.max(1,L.length)];if(!l||!l.a||!l.b)continue;const p={x:(l.a.x+l.b.x)/2,z:(l.a.z+l.b.z)/2};const d=flat(p,c);if(d>140&&d<420)from={x:p.x,y:gy(p),z:p.z,yaw:Math.atan2(l.b.x-l.a.x,l.b.z-l.a.z)};}
  if(from){const route=NV().pursuitRoute(W,from,{x:c.x,y:gy(c),z:c.z},{width:2,height:2});if(route&&route.length>60){const end=route.points[route.points.length-1];if(flat(end,c)<70){const w=waitSpot(sim,end,c);if(w)m={sx:r1(end.x),sy:r1(end.y||gy(end)),sz:r1(end.z),wx:w.x,wy:w.y,wz:w.z};}}}}catch(_){m=null;}
 S.meets.set(c.id,m);return m;}
function waitSpot(sim,stop,from){const W0=sim.world,ry=stop.y||W0.groundHeight?.(stop.x,stop.z,40)||0,dx=from.x-stop.x,dz=from.z-stop.z,dl=Math.hypot(dx,dz)||1,ux=dx/dl,uz=dz/dl,tries=[[ux,uz,4.5],[ux,uz,3.6],[ux,uz,5.5],[ux,uz,2.8],[-uz,ux,4],[uz,-ux,4],[-ux,-uz,4.5]];
 for(const[a,b,o]of tries){const x=stop.x+a*o,z=stop.z+b*o,gy=W0.groundHeight?W0.groundHeight(x,z,ry+2):ry;if(!Number.isFinite(gy)||Math.abs(gy-ry)>1.2)continue;if(W0.capsuleClear&&!W0.capsuleClear({x,y:gy+.1,z},.42,1.75))continue;const w=W0.waterHeight?.(x,z,sim.time);if(Number.isFinite(w)&&w>gy)continue;return{x:r1(x),y:r1(gy),z:r1(z)};}return null;}
/* ---- the world's state (never saved) ---- */
function ensure(sim){const S=sim.poopBuyers||(sim.poopBuyers={runs:{},left:{},req:new Map(),meets:new Map(),places:null,placesFor:null,t:0});if(!(S.req instanceof Map))S.req=new Map();if(!(S.meets instanceof Map))S.meets=new Map();S.runs=S.runs||{};S.left=S.left||{};return S;}
/* ---- requests ---- */
function tierPick(b,seed){const w=TASTE[b.taste]||TASTE.mid,W=G().TIER_W||[44,30,15,7,2.5];let tot=0;const m=w.map((x,i)=>{const v=x*W[i];tot+=v;return v;});let r=(seed%10000)/10000*tot;for(let i=0;i<5;i++){if(r<m[i])return i+1;r-=m[i];}return 1;}
function makeReq(sim,key,gen,i,taken){const S=ensure(sim),ck=key+':'+gen+':'+i;if(S.req.has(ck))return S.req.get(ck);let r=null;const seed=hash('rq:'+key+':'+gen+':'+i);
 for(let k=0;k<BUYERS.length&&!r;k++){const b=BUYERS[(seed+k*7)%BUYERS.length];if(taken.has(b.id))continue;const tier=tierPick(b,hash(seed+':t'+k)),pool=G().POOPS.filter(p=>p.tier===tier),p=pool[hash(seed+':p'+k)%pool.length];if(!p)continue;
  const off=((hash(seed+':o')%71)-30)/1000,pay=Math.max(5,Math.round(p.sell*(1+off)/5)*5),at=Math.ceil((gen*BATCH+2+(hash(seed+':a')%1000)/1000*26)*4)/4;
  const all=places(sim);let spot=null;for(let j=0;j<10&&!spot;j++){const c=all[hash(seed+':s'+j)%all.length];if(!c)continue;const m=meet(sim,c);if(m)spot={id:c.id,kind:c.kind,name:c.name.slice(0,60),...m};}if(!spot)continue;
  const line=fill(hash(seed+':m')%3===0?pick(ASK,hash(seed+':g')):pick(b.ask,hash(seed+':l')),p.name);
  r={id:'rq-'+gen+'-'+i,b:b.id,poop:p.id,pay,at,spot,msg:line};}
 S.req.set(ck,r);return r;}
/* the buyers already busy with somebody (any player) */
function busyBuyers(sim,profiles){const out=new Set();for(const P of profiles||[])for(const o of P?.poopDeals?.orders||[])if(o.st==='scheduled')out.add(o.b);for(const r of Object.values(ensure(sim).runs))out.add(r.b);return out;}
function requests(sim,key,P,busy){const d=deals(P);if(!Number.isFinite(d.now))return[];const gen=Math.floor(d.now/BATCH),gone=new Set([...d.declined,...d.orders.map(o=>o.req)]),taken=new Set(busy||[]),out=[];
 for(const g of[gen-1,gen])for(let i=0;i<OPEN+3;i++){if(out.length>=OPEN+2)break;const id='rq-'+g+'-'+i;if(gone.has(id))continue;const r=makeReq(sim,key,g,i,new Set());if(!r||taken.has(r.b)||out.some(q=>q.b===r.b))continue;if(r.at<d.now+1)continue;/* (a request from the batch before stays up while it is still good) */if(g<gen&&i>=3)continue;out.push(r);}
 return out.sort((a,b)=>a.at-b.at).slice(0,OPEN);}
const fail=reason=>({ok:false,reason});
function accept(sim,key,P,id,busy){const d=deals(P);const r=requests(sim,key,P,busy).find(q=>q.id===id);if(!r)return fail('That request is gone.');if(r.at<d.now+1)return fail('Too late to meet that buyer.');
 const day=dayOf(r.at);if((d.used[day]|0)>=PER_DAY)return fail('You already have four meetings on that day.');
 d.seq++;const o={id:'po-'+String(key).replace(/[^A-Za-z0-9]/g,'').slice(0,14)+'-'+d.seq+'-'+hash(id+key+d.seq).toString(36).slice(0,4),req:r.id,b:r.b,poop:r.poop,pay:r.pay,at:r.at,spot:{...r.spot},st:'scheduled',made:r1(d.now*100)/100,msg:r.msg};
 d.orders.push(o);d.used[day]=(d.used[day]|0)+1;for(const k of Object.keys(d.used))if(+k<dayOf(d.now)-3)delete d.used[k];trim(d);return{ok:true,order:o};}
function decline(P,id){const d=deals(P);if(!d.declined.includes(id))d.declined.push(id);if(d.declined.length>60)d.declined.splice(0,d.declined.length-60);return{ok:true};}
function cancel(sim,P,id){const d=deals(P),o=d.orders.find(q=>q.id===id);if(!o||o.st!=='scheduled')return fail('That meeting is not booked.');const run=ensure(sim).runs[o.id];if(run&&['wait','hand'].includes(run.phase))return fail('Your buyer is already waiting. Meet them or let them go.');o.st='cancelled';o.end=d.now;if(run)leave(sim,run,'cancelled');return{ok:true};}
function trim(d){const done=d.orders.filter(o=>o.st!=='scheduled');if(done.length>80){const cut=new Set(done.slice(0,done.length-80).map(o=>o.id));d.orders=d.orders.filter(o=>!cut.has(o.id));}}
/* ---- a buyer on their way, waiting, selling, leaving ---- */
const npcOf=(sim,run)=>run.npc?sim.npcs.find(n=>n.id===run.npc)||null:null,carOf=(sim,run)=>run.car?sim.vehicles.find(v=>v.id===run.car)||null:null;
/* where the buyer's car starts: on a lane heading toward the meeting, out of everyone's sight, with a road route about as long
 * as the time left allows (the shortest few are checked with the game's own route finder) */
function spawnSpot(sim,stop,players,wantRoute){const L=sim.world.lanes||[],n=L.length;if(!n)return null;const start=hash('bs:'+stop.x+':'+stop.z+':'+Math.floor(sim.time))%n,want=wantRoute/1.35,list=[];
 for(let k=0;k<Math.min(n,900)&&list.length<40;k++){const l=L[(start+k*131)%n];if(!l||!l.a||!l.b||(l.width||3.4)<3)continue;const p={x:(l.a.x+l.b.x)/2,z:(l.a.z+l.b.z)/2},d=flat(p,stop);if(d<160||d>Math.max(280,want*1.5))continue;if(players.some(a=>flat(a,p)<150))continue;
  const lx=l.b.x-l.a.x,lz=l.b.z-l.a.z,ll=Math.hypot(lx,lz)||1;if((lx*(stop.x-p.x)+lz*(stop.z-p.z))/(ll*d)<.15)continue;/* (heading toward it, not away) */
  const y=sim.world.groundHeight(p.x,p.z,(l.a.y||3)+4);if(!Number.isFinite(y))continue;const w=sim.world.waterHeight?.(p.x,p.z,sim.time);if(Number.isFinite(w)&&w>y+.1)continue;const q={x:p.x,y,z:p.z};if(sim.vehicleClear&&!sim.vehicleClear(q,2.4))continue;
  list.push({...q,yaw:Math.atan2(lx,lz),lane:l.id,score:Math.abs(d-want)});}
 list.sort((a,b)=>a.score-b.score);let best=null;
 for(const c of list.slice(0,4)){let len=null;try{const r=NV().pursuitRoute(sim.world,{x:c.x,y:c.y,z:c.z,yaw:c.yaw},stop,{width:2,height:2});if(r&&r.length>0&&flat(r.points[r.points.length-1],stop)<30)len=r.length;}catch(_){}if(len==null)continue;const s=Math.abs(len-wantRoute);if(!best||s<best.s)best={...c,s,len};}
 return best||list[0]||null;}
function startRun(sim,S,key,o,d,players){const b=BY[o.b];if(!b)return null;const stop={x:o.spot.sx,y:o.spot.sy,z:o.spot.sz},left=Math.max(10,(o.at-d.now)*60),/* about 10 m a second on the roads, arriving a little early */want=clamp((left-14)*10,240,1100),at=spawnSpot(sim,stop,players,want);if(!at)return null;
 const v=sim.spawnVehicle(b.car,'buyer-'+o.id,{x:at.x,y:at.y,z:at.z,yaw:at.yaw},{traffic:true});if(!v)return null;
 v.buyer={order:o.id,b:b.id};v.traffic=true;v.engine=true;v.parkedCar=false;v.unlocked=false;v.driverAppearance=look(b);v.seatOccupants[0]='ambient-driver:'+v.id;v.ai={...(v.ai||{}),laneId:at.lane,path:[],index:0,timer:0,cruise:STYLE.cruise,laneMul:1,gapMul:1};delete v.ai.pursuit;
 const run={id:o.id,key,b:b.id,poop:o.poop,pay:o.pay,phase:'drive',car:v.id,npc:null,stop,wait:{x:o.spot.wx,y:o.spot.wy,z:o.spot.wz},at:o.at,until:null,t:0,start:sim.time,best:null,bestAt:sim.time,told:{}};S.runs[o.id]=run;return run;}
/* the car's driving (life.js asks): to the stop, then it stays put while its driver is out */
function input(sim,v,dt,pursue){const S=sim.poopBuyers,run=S&&v.buyer&&S.runs[v.buyer.order];if(!run||v.buyer.free)return null;if(run.phase!=='drive'&&run.phase!=='home'){v.indicator=0;return{throttle:0,brake:1,steer:0};}if(typeof pursue!=='function')return null;return pursue(sim,v,dt,run.phase==='home'?run.goal:run.stop,STYLE);}
function leave(sim,run,why){run.phase=run.npc?'back':'off';run.why=why;run.t=0;}
function npcSpawn(sim,run,v){const b=BY[run.b],Vm=VH(),seat=Vm.getSeatTransform(v,0),E0=Vm.getDoorEntry(v,0);const n=sim.spawnNPC?.({id:'buyer:'+run.id,x:seat.x,y:seat.y,z:seat.z,yaw:v.yaw,role:'civilian',mode:'exiting',mission:'buyer',storyKeep:true,passengerTask:{buyer:true,phase:'exit'},appearance:look(b)});
 if(!n)return null;n.buyer={order:run.id,key:run.key,b:run.b,poop:run.poop,pay:run.pay};n.speed=0;run.npc=n.id;run.from={x:seat.x,y:seat.y,z:seat.z};run.to={x:E0.x,y:E0.y,z:E0.z};return n;}
/* a way round the car when the buyer is on the other side of it from where they are going (as Puper's passengers do) */function around(v,from,to){const fx=Math.sin(v.yaw||0),fz=Math.cos(v.yaw||0),rx=fz,rz=-fx,side=p=>Math.sign((p.x-v.x)*rx+(p.z-v.z)*rz)||1,a=side(from),b=side(to),out=[];if(a===b)return out;const half=(v.length||4.6)/2+1.2,end=((from.x-v.x)*fx+(from.z-v.z)*fz)>=0?1:-1,wide=(v.width||1.9)/2+1;for(const sd of[a,b])out.push({x:v.x+fx*half*end+rx*wide*sd,z:v.z+fz*half*end+rz*wide*sd});return out;}
/* after a sale: home to the buyer's own house (always the same one), to flush it */function startHome(sim,run,v){const H=sim.world.houses||[];if(!H.length)return false;const h=H[hash('home:'+run.b)%H.length];/* park on the road in front of it: the end of a road route to the house, or the nearest road */let park=null;try{const r=NV().pursuitRoute(sim.world,{x:v.x,y:v.y,z:v.z,yaw:v.yaw},{x:h.x,y:h.y,z:h.z},{width:2,height:2});if(r&&r.length>20){const e=r.points[r.points.length-1];if(flat(e,h)<60)park={x:e.x,y:e.y,z:e.z};}}catch(_){}if(!park){const nr=sim.world.nearestRoad?.(h.x,h.z);if(nr&&nr.distance<60)park={x:nr.x,y:h.y,z:nr.z};}if(!park)return false;run.house={x:h.x,z:h.z};run.goal=park;run.parkAt=park;run.phase='home';run.t=0;run.best=null;run.bestAt=sim.time;v.seatOccupants[0]='ambient-driver:'+v.id;v.engine=true;/* (driven by the traffic code again, not left as a parked car) */v.traffic=true;v.parkedCar=false;if(v.ai)delete v.ai.pursuit;return true;}
function settle(n,p,dt){const d=flat(n,p);if(d<.02)return true;const k=Math.min(1,dt*2.4/Math.max(d,.05));n.x+=(p.x-n.x)*k;n.z+=(p.z-n.z)*k;return d<.06;}
/* each step: your clock; meetings that are due get their buyer on the road; buyers drive, wait, sell and leave.
 * players = [{key, profile, actor}]; opt = {hour (the room's time of day), notify(key, text), paid(key, order)} */
function step(sim,dt,players,opt={}){const S=ensure(sim);dt=Math.min(.1,Math.max(0,dt||0));const tod=Number.isFinite(opt.hour)?opt.hour:todOf(sim),say=(k,m)=>{try{opt.notify?.(k,m);}catch(_){}},actors=players.map(p=>p.actor).filter(Boolean);
 for(const p of players){const d=deals(p.profile);if(!d)continue;clock(d,tod);
  for(const o of d.orders){if(o.st!=='scheduled')continue;const run=S.runs[o.id],b=BY[o.b],first=b?b.name.split(' ')[0]:'Your buyer';
   if(!run){if(d.now>o.at+WAIT+.02){o.st='missed';o.end=d.now;say(p.key,'Dark Web: meeting missed — '+first+' has left.');continue;}
    if(!o.told1&&d.now>=o.at-1){o.told1=true;say(p.key,'Dark Web: '+first+' meets you at '+when(o.at,d.now).time+' · '+o.spot.name+'.');}
    if(d.now>=o.at-LEAVE&&!(o.retry>sim.time)){if(!startRun(sim,S,p.key,o,d,actors))o.retry=sim.time+3;}continue;}}}
 for(const id of Object.keys(S.runs)){const run=S.runs[id],p=players.find(q=>q.key===run.key),d=p?deals(p.profile):null,o=d?.orders.find(q=>q.id===id),v=carOf(sim,run),b=BY[run.b],first=b?b.name.split(' ')[0]:'Your buyer';run.t+=dt;
  const AFTER=['back','enter','off','home','hexit','door','inside'];/* the player gone from the room: the buyer goes home */if(!p||!o){if(!AFTER.includes(run.phase))leave(sim,run,'gone');}
  else if(o.st==='cancelled'&&!AFTER.includes(run.phase))leave(sim,run,'cancelled');
  if(!v||v.health<=0){const n=npcOf(sim,run);if(n){n.passengerTask=null;n.mission=false;n.buyer=null;n.mode='walk';n.routine='walk';n.buyerLeft=sim.time;}if(o&&o.st==='scheduled'&&!(run.phase==='hand'&&run.paid)){o.st='noshow';o.end=d.now;say(run.key,'Dark Web: '+first+' could not make it. The meeting is off; keep your box.');}delete S.runs[id];continue;}
  const n=npcOf(sim,run),actor=p?.actor;if(n&&n.buyer)n.buyer.phase=run.phase;
  if(run.phase==='drive'){const speed=Math.abs(v.speed||0),left=flat(v,run.stop);if(run.best==null||left<run.best-4){run.best=left;run.bestAt=sim.time;}
   if(left<9&&speed<1.3){run.phase='exit';run.t=0;v.engine=false;v.seatOccupants[0]=null;if(v.ai)delete v.ai.pursuit;if(!npcSpawn(sim,run,v)){run.phase='off';}continue;}
   /* stuck (no headway for 40 s) and nobody close enough to see: moved to the stop, as the game recovers other drivers */if(sim.time-run.bestAt>40&&actors.every(a=>flat(a,v)>140&&flat(a,run.stop)>90)){Object.assign(v,{x:run.stop.x,y:run.stop.y+.1,z:run.stop.z,vx:0,vz:0,speed:0});run.bestAt=sim.time;run.best=0;}
   if(d.now>o.at+WAIT){o.st='noshow';o.end=d.now;say(run.key,'Dark Web: '+first+' got stuck and could not make it. The meeting is off; keep your box.');leave(sim,run,'late');}continue;}
  if(run.phase==='exit'){if(!n){run.phase='off';continue;}const k=clamp(run.t/.95,0,1);for(const q of['x','y','z'])n[q]=run.from[q]+(run.to[q]-run.from[q])*k;n.mode='exiting';n.transitionProgress=k;v.doors=v.doors||[];v.doors[0]=Math.sin(Math.PI*k);if(k>=1){v.doors[0]=0;run.phase='walk';run.t=0;n.mode='walk';}continue;}
  if(run.phase==='walk'){if(!n){run.phase='off';continue;}n.passengerTask={buyer:true,phase:'walk'};if(!run.via)run.via=around(v,n,run.wait);if(run.via.length&&run.t<25){sim.moveNPC(n,run.via[0],dt,1.5);n.mode='walk';if(flat(n,run.via[0])<.8)run.via.shift();continue;}const dd=flat(n,run.wait);if(dd>.26&&run.t<40){sim.moveNPC(n,run.wait,dt,1.5);n.mode='walk';continue;}if(!settle(n,run.wait,dt))continue;
   run.phase='wait';run.t=0;run.until=Math.max(run.at,d.now)+WAIT;n.mode='idle';n.speed=0;if(o.st==='scheduled')say(run.key,'Dark Web: '+first+' has arrived and is waiting · '+o.spot.name+'.');continue;}
  if(run.phase==='wait'){if(!n){run.phase='off';continue;}n.speed=0;n.mode='idle';if(actor&&flat(actor,n)<9)n.yaw=Math.atan2(actor.x-n.x,actor.z-n.z);const left=(run.until-d.now)*60;
   if(left<30&&!run.told.half){run.told.half=true;say(run.key,'Dark Web: '+first+' is waiting · 30 minutes left.');}if(left<10&&!run.told.ten){run.told.ten=true;say(run.key,'Dark Web: '+first+' is about to leave · 10 minutes left.');}
   if(d.now>run.until){o.st='missed';o.end=d.now;say(run.key,'Dark Web: meeting missed — '+first+' has left.');leave(sim,run,'missed');}continue;}
  if(run.phase==='hand'){if(!n||!actor){run.phase=n?'wait':'off';continue;}n.speed=0;n.yaw=Math.atan2(actor.x-n.x,actor.z-n.z);
   /* walked off before the box changed hands: back to waiting */if(!run.moved&&flat(actor,n)>4){run.phase='wait';run.t=0;continue;}
   if(!run.moved&&run.t>=1.1){const box=p.profile.poopCarry;if(!box||box.poop!==run.poop){run.phase='wait';run.t=0;continue;}p.profile.poopCarry=null;n.poopCarry=run.poop;run.box=box;run.moved=true;}
   if(run.moved&&!run.paid&&run.t>=2.3){const ok=E().transaction(p.profile,'poopsale:'+o.id,o.pay,('Dark Web sale: '+(G().byId[o.poop]?.name||'poop')).slice(0,80));run.paid=true;
    if(ok){o.st='done';o.end=d.now;o.cost=run.box?.paid|0;o.profit=o.pay-o.cost;o.box=run.box?.id||null;try{opt.paid?.(run.key,o);}catch(_){}say(run.key,'Dark Web: SALE COMPLETED · '+(G().byId[o.poop]?.name||'')+' · +$'+o.pay.toLocaleString('en-US')+' · Profit: '+(o.profit<0?'-$':'$')+Math.abs(o.profit).toLocaleString('en-US'));run.line=fill(pick(THANKS,hash(o.id)),'');}
    else{/* the payment did not go through (never twice): the box goes back to you */p.profile.poopCarry=run.box;n.poopCarry=null;run.moved=false;run.phase='wait';run.t=0;continue;}}
   if(run.t>=3.4){leave(sim,run,'sold');}continue;}
  if(run.phase==='back'){if(!n){run.phase='off';continue;}n.passengerTask={buyer:true,phase:'back'};const E0=VH().getDoorEntry(v,0);if(!run.via2)run.via2=around(v,n,E0);if(run.via2.length&&run.t<20){sim.moveNPC(n,run.via2[0],dt,1.5);n.mode='walk';if(flat(n,run.via2[0])<.8)run.via2.shift();continue;}const dd=flat(n,E0);if(dd>.3&&run.t<30){sim.moveNPC(n,E0,dt,1.5);n.mode='walk';continue;}run.phase='enter';run.t=0;run.from={x:n.x,y:n.y,z:n.z};continue;}
  if(run.phase==='enter'){if(!n){run.phase='off';continue;}const seat=VH().getSeatTransform(v,0),k=clamp(run.t/1.1,0,1),e=k*k*(3-2*k);for(const q of['x','y','z'])n[q]=run.from[q]+(seat[q]-run.from[q])*e;n.mode='entering';n.transitionProgress=k;n.yaw=v.yaw;v.doors=v.doors||[];v.doors[0]=Math.sin(Math.PI*k);
   if(k>=1){v.doors[0]=0;const i=sim.npcs.indexOf(n);if(i>=0)sim.npcs.splice(i,1);run.npc=null;/* with the box: home, to flush it; otherwise just off */if(run.why==='sold'&&startHome(sim,run,v))continue;run.phase='off';}continue;}
  if(run.phase==='home'){const speed=Math.abs(v.speed||0),c=v.ai?.pursuit,r=c?.route,left=r?Math.max(0,r.length-(c.progress||0)):flat(v,run.goal)*1.3;if(run.best==null||left<run.best-4){run.best=left;run.bestAt=sim.time;}
   if(speed<1.3&&flat(v,run.goal)<9&&run.t>3){run.phase='hexit';run.t=0;v.engine=false;v.seatOccupants[0]=null;if(v.ai)delete v.ai.pursuit;const nn=npcSpawn(sim,run,v);if(!nn){run.phase='flushoff';continue;}nn.poopCarry=run.poop;nn.buyer.home=true;continue;}
   if(sim.time-run.bestAt>40&&actors.every(a=>flat(a,v)>140)){const g=run.parkAt||run.goal;Object.assign(v,{x:g.x,y:(g.y??v.y)+.1,z:g.z,vx:0,vz:0,speed:0});run.bestAt=sim.time;run.best=0;}if(run.t>420){run.phase='flushoff';}continue;}
  if(run.phase==='hexit'){if(!n){run.phase='flushoff';continue;}const k=clamp(run.t/.95,0,1);for(const q of['x','y','z'])n[q]=run.from[q]+(run.to[q]-run.from[q])*k;n.mode='exiting';n.transitionProgress=k;v.doors=v.doors||[];v.doors[0]=Math.sin(Math.PI*k);if(k>=1){v.doors[0]=0;run.phase='door';run.t=0;run.via=null;n.mode='walk';const dx=v.x-run.house.x,dz=v.z-run.house.z,l=Math.hypot(dx,dz)||1;run.door={x:run.house.x+dx/l*Math.min(5.2,l-1),z:run.house.z+dz/l*Math.min(5.2,l-1)};}continue;}
  if(run.phase==='door'){if(!n){run.phase='flushoff';continue;}n.passengerTask={buyer:true,phase:'door'};if(!run.via)run.via=around(v,n,run.door);if(run.via.length&&run.t<25){sim.moveNPC(n,run.via[0],dt,1.4);n.mode='walk';if(flat(n,run.via[0])<.8)run.via.shift();continue;}if(flat(n,run.door)>.5&&run.t<35){sim.moveNPC(n,run.door,dt,1.4);n.mode='walk';continue;}
   /* in through the front door, box and all */const i=sim.npcs.indexOf(n);if(i>=0)sim.npcs.splice(i,1);run.npc=null;run.phase='inside';run.t=0;continue;}
  if(run.phase==='inside'){if(run.t>=7){S.fseq=(S.fseq|0)+1;S.flushes=(S.flushes||[]).filter(f=>sim.time-f.t<40);S.flushes.push({id:'fl'+S.fseq,x:run.house.x,z:run.house.z,t:sim.time,b:run.b,line:pick(FLUSHED,hash(run.id))});run.phase='flushoff';}continue;}
  if(run.phase==='flushoff'){/* home: the car stays parked outside, until nobody is near */v.engine=false;v.buyer.free=true;v.traffic=false;v.parkedCar=true;if(v.ai)delete v.ai.pursuit;S.left[v.id]=sim.time;delete S.runs[id];continue;}
  if(run.phase==='off'){/* behind the wheel again: an ordinary car driving away */v.seatOccupants[0]='ambient-driver:'+v.id;v.engine=true;v.buyer.free=true;v.traffic=true;if(v.ai)delete v.ai.pursuit;v.buyerLeft=sim.time;S.left[v.id]=sim.time;delete S.runs[id];}}
 /* cars of buyers who have gone: removed once nobody is near */for(const id of Object.keys(S.left)){const v=sim.vehicles.find(c=>c.id===id);if(!v){delete S.left[id];continue;}if(sim.time-S.left[id]>240||sim.time-S.left[id]>25&&actors.every(a=>flat(a,v)>180)){if(!(v.seatOccupants||[]).some(x=>x&&!String(x).startsWith('ambient-driver:'))){sim.vehicles.splice(sim.vehicles.indexOf(v),1);}delete S.left[id];}}
 for(let i=sim.npcs.length-1;i>=0;i--){const n=sim.npcs[i];if(n.buyerLeft&&(sim.time-n.buyerLeft>90||actors.every(a=>flat(a,n)>150)))sim.npcs.splice(i,1);}}
/* the waiting buyer of one of your meetings, near you */
function nearBuyer(sim,key,actor,P){const S=sim.poopBuyers;if(!S||!actor||actor.vehicleId)return null;for(const n of sim.npcs||[]){const bb=n.buyer;if(!bb||bb.key!==key)continue;if(flat(n,actor)>2.8)continue;const o=deals(P)?.orders.find(q=>q.id===bb.order);if(!o)continue;return{n,o};}return null;}
/* F at your buyer: the sale (right box in your hands), or what they say (wrong box, empty hands) */
function deliver(sim,key,id,who){const S=ensure(sim),d=deals(who.profile),o=d.orders.find(q=>q.id===id),b=o&&BY[o.b],pn=o&&G().byId[o.poop]?.name;if(!o||o.st!=='scheduled')return fail('That meeting is over.');const run=S.runs[o.id];if(!run||run.phase!=='wait')return fail(run&&run.phase==='hand'?'Already handing it over.':'Your buyer is not waiting yet.');
 const n=npcOf(sim,run),a=who.actor;if(!n||!a||a.vehicleId||flat(a,n)>3.2)return fail('Walk up to '+b.name.split(' ')[0]+'.');const box=who.profile.poopCarry;
 if(!box)return{ok:false,line:fill(pick(EMPTY,hash(o.id+(d.seq|0)+Math.floor(sim.time))),pn),who:b.name};if(box.poop!==o.poop)return{ok:false,line:fill(pick(WRONG,hash(o.id+Math.floor(sim.time))),pn),who:b.name};
 if(d.now>run.until)return fail(b.name.split(' ')[0]+' is leaving.');run.phase='hand';run.t=0;run.moved=false;run.paid=false;return{ok:true};}
/* ---- the app's view ---- */
function view(sim,key,P,busy){const d=deals(P);if(!d||!Number.isFinite(d.now))return{ready:false,perDay:PER_DAY};const S=ensure(sim),now=d.now,G0=G(),own=new Map();
 const mine=[P.poopCarry,...(P.owned||[]).flatMap(o=>o.trunk||[])].filter(Boolean);for(const x of mine)if(!own.has(x.poop))own.set(x.poop,x.paid);
 const card=r=>{const b=BY[r.b],p=G0.byId[r.poop],t=G0.tierOf?G0.tierOf(r.poop):G0.TIERS[p.tier-1],w=when(r.at,now);return{...r,buyer:{id:b.id,name:b.name,about:b.about,car:VH()?.byId?.[b.car]?.name||'',taste:b.taste},name:p.name,tier:p.tier,tierName:t.name,color:t.color,rim:t.rim,usual:p.sell,cost:own.has(r.poop)?own.get(r.poop):null,when:w};};
 const reqs=requests(sim,key,P,busy).map(card),sched=d.orders.filter(o=>o.st==='scheduled').sort((a,b)=>a.at-b.at).map(o=>{const c=card(o),run=S.runs[o.id];return{...c,phase:run?run.phase:'booked',left:run&&run.until?Math.max(0,Math.round((run.until-now)*60)):null,startsIn:Math.max(0,Math.round((o.at-now)*60))};});
 for(let i=1;i<sched.length;i++)if(sched[i].at-sched[i-1].at<1){sched[i].close=true;sched[i-1].close=true;}
 const hist=d.orders.filter(o=>o.st!=='scheduled').slice().reverse().map(o=>({...card(o),st:o.st,end:o.end,endWhen:Number.isFinite(o.end)?when(o.end,now):null,cost:o.cost??null,profit:o.profit??null}));
 const done=hist.filter(h=>h.st==='done'),stats={sales:done.length,revenue:done.reduce((a,h)=>a+h.pay,0),costs:done.reduce((a,h)=>a+(h.cost||0),0),profit:done.reduce((a,h)=>a+(h.profit||0),0),best:done.reduce((m,h)=>!m||h.pay>m.pay?h:m,null),missed:hist.filter(h=>h.st==='missed').length};
 const met=new Set(d.orders.map(o=>o.b)),contacts=BUYERS.filter(b=>met.has(b.id)).map(b=>({id:b.id,name:b.name,about:b.about,car:VH()?.byId?.[b.car]?.name||'',taste:b.taste,deals:d.orders.filter(o=>o.b===b.id&&o.st==='done').length,asked:[...new Set(d.orders.filter(o=>o.b===b.id).map(o=>G0.byId[o.poop]?.name).filter(Boolean))]}));
 return{ready:true,now,when:when(now,now),day:dayOf(now),today:d.used[dayOf(now)]|0,perDay:PER_DAY,requests:reqs,schedule:sched,history:hist.slice(0,60),stats,contacts};}
/* the flushes heard near someone (the page plays them once each) */function flushesNear(sim,a,r=45){const S=sim.poopBuyers;if(!S||!a)return[];return(S.flushes||[]).filter(f=>sim.time-f.t<12&&flat(f,a)<r).map(f=>({id:f.id,x:f.x,z:f.z,b:f.b,line:f.line}));}
return{BUYERS,BY,PER_DAY,WAIT,look,deals,clock,when,dayOf,requests,accept,decline,cancel,busyBuyers,step,input,deliver,nearBuyer,view,places,meet,ensure,flushesNear};
});
/* V18.7: noses and thieves. Shared by the game alone and the multiplayer host (page copy src/city-poop-thieves.js).
 * - Only a box out in the open can be smelled: in your hands on foot, or held up on a bike, motorbike, scooter or boat.
 *   Never in a car, plane or helicopter, and never in a trunk.
 * - Each tier is smelled from its own distance (Stinky 6 m, Foul 9 m, Toxic 13 m, Deadly 18 m, Apocalyptic 25 m: the
 *   tier's detect value) and only by someone who can see you (no smelling through walls, nobody across the map).
 * - An NPC who smells it reacts once, then not again for a while (each person gets one roll every 22 seconds): looks at
 *   you, stops, says something about the colour of the trail, or (with exactly the tier's chance: 1%, 4%, 9%, 18%, 30%)
 *   decides they want it. Different people react differently; the chance of a thief is the same for everyone.
 * - A thief, on foot or out of a car they were driving, runs to you and has to reach you; at arm's length they snatch the
 *   box (the same box, the same id, its trail with it) and run off. At most two thieves after one player at a time.
 *   They give up if you get away (into a car, or far enough).
 * - Knock a thief down (fists are enough) and they drop the box: it lies on the ground, still trailing, until you pick it
 *   up (F, hands empty). If a thief gets clean away, the box is gone; nothing is paid back.
 * Made-up game items; the game's own fighting, injuries and police rules apply as always. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.CityPoopThieves=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const req=n=>typeof require==='function'?require(n):null;
const G=()=>root.CityPoopGoods||req('./poop-goods.js'),VH=()=>root.CityVehicles||req('./vehicles.js');
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const flat=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const EVAL=.5,COOL=22,MAXCHASE=2,REACH=1.1,RUN=5.4,FLEE=6.2,GIVEUP=26,LOSE=46,ESCAPE=120,DROPLIFE=420,LINE=3.2;
const ENCLOSED=new Set(['car','plane','heli']);
const LINES={1:['Ew. Green stink. Somebody bought a cheap one.','Is that a poop box?','Smells like a Stinky one.'],2:['Yellow stink! That is a Foul one.','Is that what I think it is?','That smells expensive. Kind of.'],3:['Wait, that is purple stink!','A Toxic one, right in the street!','That thing must be worth a fortune!'],4:['Red stink! That is a Deadly one!','No way. A Deadly, right there.','I need that poop!'],5:['No way! An Apocalyptic!','Black stink... an Apocalyptic!','That box is worth more than my house!']};
const GRAB=['I need that poop!','Mine now!','Finders keepers!','Hand it over!'],GOT=['Got it!','Thanks for the poop!','Ha! It is mine!'];
const MOOD=['looks','says','says','stops','says'];
const pick=(l,s)=>l[s%l.length];/* 'your Toxic Twister', not 'your The Toxic Twister' */const nm=id=>(G().byId[id]?.name||'box').replace(/^The /,'');
function ensure(sim){const S=sim.poopThieves||(sim.poopThieves={seen:{},drops:[],seq:0,tick:0});S.seen=S.seen||{};S.drops=S.drops||[];return S;}
const kindOf=v=>VH()?.byId?.[v?.typeId]?.kind||'car';
/* is this person's box out in the open? */
function exposed(sim,a,box){if(!a||!box||a.health<=0||a.mode==='dead')return false;if(a.vehicleId!=null){const v=(sim.vehicles||[]).find(q=>q.id===a.vehicleId);return !!v&&!ENCLOSED.has(kindOf(v));}return true;}
/* ordinary people only: not the police, staff, buyers, suppliers or anyone busy with something scripted */
const ordinary=n=>n&&n.health>0&&!n.physical&&!n.dead&&n.vehicleId==null&&!n.passengerTask&&!n.mission&&!n.supplier&&!n.buyer&&!n.thief&&(n.role==null||n.role==='civilian'||n.role==='pedestrian');
function say(sim,n,text){n.poopLine={text,until:sim.time+LINE};}
function release(n){n.thief=null;n.passengerTask=null;n.mode='walk';n.routine='walk';n.speed=0;}
function drop(sim,S,n,say2){const box=n.thiefBox;if(!box)return;S.seq++;const d={id:'pd'+S.seq,box,x:n.x,y:n.y||0,z:n.z,t:sim.time,owner:n.thief?.key??null};S.drops.push(d);n.thiefBox=null;n.poopCarry=null;if(d.owner!=null)say2(d.owner,'The thief dropped your '+nm(box.poop)+'. Pick it up!');}
/* each step. players = [{key, profile, actor}]; opt = {notify(key, text), dirty(key)} */
function step(sim,dt,players,opt={}){const S=ensure(sim);/* V22.4: a box put down and left is gone after a while */for(let i=S.drops.length-1;i>=0;i--)if(S.drops[i].expire&&sim.time>S.drops[i].expire)S.drops.splice(i,1);dt=Math.min(.1,Math.max(0,dt||0));const note=(k,m)=>{try{opt.notify?.(k,m);}catch(_){}},dirty=k=>{try{opt.dirty?.(k);}catch(_){}};
 const chasing=k=>sim.npcs.filter(n=>n.thief&&n.thief.key===k&&n.thief.state!=='flee').length;
 /* noses: twice a second */S.tick-=dt;if(S.tick<=0){S.tick=EVAL;
  for(const k of Object.keys(S.seen))if(S.seen[k]<sim.time)delete S.seen[k];
  for(const p of players){const a=p.actor,box=p.profile?.poopCarry;if(!exposed(sim,a,box))continue;const tier=G().tierOf(box.poop);if(!tier)continue;const R=tier.detect||8;
   for(const n of sim.npcs){if(!ordinary(n))continue;const d=flat(n,a);if(d>R)continue;const key=n.id+'|'+p.key;if(S.seen[key])continue;S.seen[key]=sim.time+COOL;
    try{if(sim.world.lineOfSight&&!sim.world.lineOfSight({x:n.x,y:(n.y||0)+1.6,z:n.z},{x:a.x,y:(a.y||0)+1.2,z:a.z}))continue;}catch(_){}
    const roll=(hash(key+':'+Math.floor(sim.time/COOL))%10000)/10000,mood=MOOD[hash(n.id)%MOOD.length];n.yaw=Math.atan2(a.x-n.x,a.z-n.z);
    if(roll<tier.theft&&a.vehicleId==null&&chasing(p.key)<MAXCHASE){n.thief={key:p.key,state:'chase',t:0,poop:box.poop};n.passengerTask={thief:true};n.speed=0;say(sim,n,pick(GRAB,hash(key)));continue;}
    if(mood==='looks'){n.passengerTask={look:true,until:sim.time+1.6};n.speed=0;continue;}n.passengerTask={look:true,until:sim.time+(mood==='stops'?3.2:2.4)};n.speed=0;if(mood!=='stops'||hash(key)%2)say(sim,n,pick(LINES[tier.n]||LINES[1],hash(key+'l')));}
   /* someone driving by can want it too: they pull over, get out and come for it */
   if(a.vehicleId==null&&chasing(p.key)<MAXCHASE)for(const v of sim.vehicles||[]){if(!v.traffic||v.buyer||v.puper||v.police||v.fleet||kindOf(v)!=='car')continue;const drv=(v.seatOccupants||[])[0];if(!drv||!String(drv).startsWith('ambient-driver:'))continue;const d=flat(v,a);if(d>R*1.3||d<4||Math.abs(v.speed||0)>9)continue;
    const key=v.id+'|'+p.key;if(S.seen[key])continue;S.seen[key]=sim.time+COOL;const roll=(hash(key+':'+Math.floor(sim.time/COOL))%10000)/10000;if(roll>=tier.theft)continue;
    let E0=null;try{E0=VH().getDoorEntry(v,0);}catch(_){}if(!E0)continue;const n=sim.spawnNPC?.({id:'thief:'+v.id+':'+Math.floor(sim.time),x:E0.x,y:E0.y,z:E0.z,yaw:v.yaw,role:'civilian',mode:'run',mission:false,appearance:v.driverAppearance||undefined});if(!n)continue;
    v.seatOccupants[0]=null;v.engine=false;v.speed=0;v.vx=v.vz=0;v.ai={...(v.ai||{}),holdUntil:sim.time+1e6};v.abandoned=true;n.mission=false;n.thief={key:p.key,state:'chase',t:0,poop:box.poop,car:v.id};n.passengerTask={thief:true};say(sim,n,pick(GRAB,hash(key)));break;}}}
 /* people who stopped to look carry on */for(const n of sim.npcs)if(n.passengerTask?.look&&sim.time>n.passengerTask.until)n.passengerTask=null;
 /* thieves */for(let i=sim.npcs.length-1;i>=0;i--){const n=sim.npcs[i],th=n.thief;if(!th)continue;th.t+=dt;const p=players.find(q=>q.key===th.key),a=p?.actor;
  /* knocked down or worse: the box falls where they are */if(n.health<=0||n.physical||n.dead){drop(sim,S,n,note);release(n);continue;}
  if(th.state==='chase'){if(!a||!exposed(sim,a,p.profile.poopCarry)||a.vehicleId!=null||th.t>GIVEUP||flat(n,a)>LOSE){release(n);continue;}sim.moveNPC(n,a,dt,RUN);n.mode='run';if(flat(n,a)<REACH){th.state='grab';th.t=0;n.speed=0;}continue;}
  if(th.state==='grab'){n.speed=0;n.mode='idle';if(!a||flat(n,a)>REACH+.7||a.vehicleId!=null){th.state='chase';th.t=0;continue;}n.yaw=Math.atan2(a.x-n.x,a.z-n.z);
   if(th.t>=.45){const box=p.profile.poopCarry;if(!box||!exposed(sim,a,box)){release(n);continue;}p.profile.poopCarry=null;n.thiefBox=box;n.poopCarry=box.poop;th.state='flee';th.t=0;say(sim,n,pick(GOT,hash(n.id)));note(p.key,'Your '+nm(box.poop)+' was stolen!');dirty(p.key);}continue;}
  if(th.state==='flee'){const near=players.reduce((m,q)=>q.actor&&(!m||flat(q.actor,n)<flat(m,n))?q.actor:m,null);if(near){const dx=n.x-near.x,dz=n.z-near.z,l=Math.hypot(dx,dz)||1;sim.moveNPC(n,{x:n.x+dx/l*25,z:n.z+dz/l*25},dt,FLEE);n.mode='run';}
   if(th.t>12&&players.every(q=>!q.actor||flat(q.actor,n)>ESCAPE)||th.t>200){const box=n.thiefBox;if(box)note(th.key,'The thief got away with your '+nm(box.poop)+'.');sim.npcs.splice(i,1);sim.observations=(sim.observations||[]).filter(o=>o.id!==n.id);}}}
 /* boxes on the ground last a while (longer while somebody is near) */S.drops=S.drops.filter(d=>sim.time-d.t<DROPLIFE||players.some(q=>q.actor&&flat(q.actor,d)<40));}
function nearDrop(sim,a){const S=sim.poopThieves;if(!S||!a||a.vehicleId!=null)return null;let best=null;for(const d of S.drops){const e=flat(d,a);if(e<1.7&&(!best||e<best.e))best={d,e};}return best?best.d:null;}
function pickup(sim,id,who){const S=ensure(sim),d=S.drops.find(q=>q.id===id),a=who.actor;if(!d)return{ok:false,reason:'Somebody got there first.'};if(who.profile.poopCarry)return{ok:false,reason:'Your hands are full.'};if(!a||a.vehicleId!=null||flat(a,d)>2.2)return{ok:false,reason:'Get closer.'};
 who.profile.poopCarry=d.box;S.drops.splice(S.drops.indexOf(d),1);return{ok:true,box:d.box};}
/* what a page needs to draw the boxes on the ground near someone */
/* V22.4: putting down the box you carry (G while carrying one, on foot): it lies in front of you with its trail, anyone may pick it up, and after DESPAWN seconds it is gone */const DESPAWN=45;
function playerDrop(sim,who){const S=ensure(sim),a=who?.actor,box=who?.profile?.poopCarry;if(!box||!a||a.vehicleId!=null)return{ok:false,reason:'Nothing to put down.'};S.seq++;const yaw=Number(a.yaw)||0,d={id:'pd'+S.seq,box,x:a.x+Math.sin(yaw)*.55,y:a.y||0,z:a.z+Math.cos(yaw)*.55,t:sim.time,owner:null,expire:sim.time+DESPAWN};S.drops.push(d);who.profile.poopCarry=null;return{ok:true,drop:d};}
function dropsNear(sim,a,r=120){const S=sim.poopThieves;if(!S||!a)return[];return S.drops.filter(d=>flat(d,a)<r).map(d=>({id:d.id,poop:d.box.poop,x:Math.round(d.x*100)/100,y:Math.round(d.y*100)/100,z:Math.round(d.z*100)/100}));}
return{EVAL,COOL,MAXCHASE,REACH,step,exposed,nearDrop,pickup,dropsNear,ensure,LINES,/* V22.4 */playerDrop,DESPAWN};
});
/* V17.6: life inside the banks. Shared by the game alone and the multiplayer host (the host runs it, so everyone in a room
 * sees the same people). While a player is near a bank:
 * - staff in office clothes: a teller behind every counter window, people at the desks, and a manager who walks between
 *   the desks and the counter. They arrive before 8 AM and walk to their places, and leave once the bank has closed and
 *   the last customer has gone.
 * - customers come in off the street during opening hours (busier at lunch and after work), queue at a free teller or sit
 *   and wait first, are served, and leave; at 9 PM everyone still inside heads out.
 * - everyone walks on routes found through the bank's real layout (a walkable grid tested against the collision), sits on
 *   the real seats, and is left to the game's own fear reactions when there is trouble (panic, hands up, running away).
 * Nobody here is kept in a save (storyKeep), and a bank with no player near it has nobody in it (nothing to simulate). */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.CityBankLife=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const B=()=>root.CityBanks||(typeof require==='function'?require('./banks.js'):null),CFG=()=>root.CityBankConfig||(typeof require==='function'?require('./bank-config.js'):null),PE=()=>root.CityPeople||(typeof require==='function'?require('./people.js'):null);
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
const LIVE=150,CELL=.5,WALK=1.35,STAFF_FROM=7.5,STAFF_TO=21.35,LAST_IN=20.75;
/* the game's own reactions have someone while they are frightened (panic covers hands up at gunpoint too), knocked down or thrown */const BUSY=['incapacitated','dead','ragdoll','physical','falling','swimming'];
function ensure(sim){return sim.bankLife||(sim.bankLife={t:0,b:{}});}
/* ---- a walkable grid of a bank's inside and the strip in front of its door, found once ---- */
function grid(sim,b){const st=ensure(sim).b[b.id];if(st.grid)return st.grid;const W=sim.world,Bk=B(),site=b.site,P=Bk.plan(b.id).points,q=P.inside,y=b.service.y;
 const x0=q.x0+.25,x1=q.x1-.25,z0=q.z0+.25,z1=Math.max(P.entrance.z+3,q.z1+2.5),nx=Math.ceil((x1-x0)/CELL),nz=Math.ceil((z1-z0)/CELL),ok=new Uint8Array(nx*nz);
 const door=b.door.collider,was=door?door.enabled:false;if(door)door.enabled=false;
 try{for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const lx=x0+(i+.5)*CELL,lz=z0+(j+.5)*CELL,w=Bk.toWorld(site,lx,lz);ok[j*nx+i]=W.capsuleClear({x:w.x,y:y+.12,z:w.z},.33,1.7)?1:0;}}finally{if(door)door.enabled=was;}
 return st.grid={x0,z0,nx,nz,ok};}
function cellOf(g,lx,lz){return{i:Math.max(0,Math.min(g.nx-1,Math.floor((lx-g.x0)/CELL))),j:Math.max(0,Math.min(g.nz-1,Math.floor((lz-g.z0)/CELL)))};}
function nearestOpen(g,c){if(g.ok[c.j*g.nx+c.i])return c;for(let r=1;r<8;r++)for(let dj=-r;dj<=r;dj++)for(let di=-r;di<=r;di++){if(Math.max(Math.abs(di),Math.abs(dj))!==r)continue;const i=c.i+di,j=c.j+dj;if(i>=0&&j>=0&&i<g.nx&&j<g.nz&&g.ok[j*g.nx+i])return{i,j};}return null;}
/* A* on the grid (8 ways, no cutting corners), then straightened where the way is clear */
function route(g,from,to){const a=nearestOpen(g,cellOf(g,from.x,from.z)),z=nearestOpen(g,cellOf(g,to.x,to.z));if(!a||!z)return null;const N=g.nx*g.nz,idx=(i,j)=>j*g.nx+i,goal=idx(z.i,z.j);
 const gs=new Float32Array(N).fill(1e9),came=new Int32Array(N).fill(-1),open=[idx(a.i,a.j)],inOpen=new Uint8Array(N),closed=new Uint8Array(N);gs[open[0]]=0;inOpen[open[0]]=1;const h=k=>{const i=k%g.nx,j=(k/g.nx)|0;return Math.hypot(i-z.i,j-z.j);};
 let guard=0;while(open.length&&guard++<N*2){let bi=0,bf=1e9;for(let k=0;k<open.length;k++){const f=gs[open[k]]+h(open[k]);if(f<bf){bf=f;bi=k;}}const cur=open[bi];open.splice(bi,1);inOpen[cur]=0;if(cur===goal)break;closed[cur]=1;const ci=cur%g.nx,cj=(cur/g.nx)|0;
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){if(!di&&!dj)continue;const i=ci+di,j=cj+dj;if(i<0||j<0||i>=g.nx||j>=g.nz)continue;const k=idx(i,j);if(!g.ok[k]||closed[k])continue;if(di&&dj&&(!g.ok[idx(ci+di,cj)]||!g.ok[idx(ci,cj+dj)]))continue;const ng=gs[cur]+(di&&dj?1.4142:1);if(ng<gs[k]){gs[k]=ng;came[k]=cur;if(!inOpen[k]){open.push(k);inOpen[k]=1;}}}}
 if(came[goal]<0&&goal!==idx(a.i,a.j))return null;const cells=[];for(let k=goal;k>=0;k=came[k]){cells.push(k);if(k===idx(a.i,a.j))break;}cells.reverse();
 const pt=k=>({x:g.x0+((k%g.nx)+.5)*CELL,z:g.z0+(((k/g.nx)|0)+.5)*CELL}),clear=(p,q)=>{const n=Math.ceil(Math.hypot(q.x-p.x,q.z-p.z)/(CELL*.5));for(let s=1;s<n;s++){const c=cellOf(g,p.x+(q.x-p.x)*s/n,p.z+(q.z-p.z)*s/n);if(!g.ok[c.j*g.nx+c.i])return false;}return true;};
 const pts=cells.map(pt),out=[pts[0]];let anchor=0;for(let k=2;k<pts.length;k++)if(!clear(pts[anchor],pts[k])){out.push(pts[k-1]);anchor=k-1;}out.push(pts[pts.length-1]);out.push({x:to.x,z:to.z});return out;}
/* ---- people ---- */
let OFFICE=null;function look(sim,seed,office){const P=PE();if(!P?.catalog||!office)return undefined;OFFICE=OFFICE||P.catalog.filter(c=>c.family==='formal-office');return OFFICE[hash(seed)%OFFICE.length];}
const toW=(b,p)=>B().toWorld(b.site,p.x,p.z),yawW=(b,y)=>y+B().YAW[b.site.face];
function spawn(sim,b,st,kind,at,extra={}){const id='bank:'+b.site.id.replace('bank-','')+':'+kind+':'+(++st.seq);const w=toW(b,at);const n=sim.spawnNPC({id,x:w.x,z:w.z,y:b.service.y+.02,yaw:yawW(b,at.yaw||0),role:kind==='customer'?'civilian':'staff',persistent:true,storyKeep:true,ambientPin:true,lifeEvent:'bank',name:kind==='customer'?'Customer':kind==='manager'?'Branch manager':kind==='teller'?'Teller':'Bank clerk',service:b.id,...(kind==='customer'?{}:{appearance:look(sim,id,true)})/* a customer gets the game's own varied look (an empty slot would break the pedestrian code) */,mode:'idle',bankLife:{bank:b.id,kind,state:'idle',path:null,i:0,stuck:0,t:0,...extra}});if(n)(kind==='customer'?st.cust:st.staff).push(n.id);return n;}
function forget(sim,st,id){st.staff=st.staff.filter(x=>x!==id);st.cust=st.cust.filter(x=>x!==id);const i=sim.npcs.findIndex(n=>n.id===id);if(i>=0)sim.npcs.splice(i,1);}
function release(st,n){st.staff=st.staff.filter(x=>x!==n.id);st.cust=st.cust.filter(x=>x!==n.id);n.persistent=false;n.ambientPin=false;n.lifeEvent=null;n.bankLife=null;n.storyKeep=false;}
/* walk a person along a route (local points) to a place; true when there */
function go(sim,b,n,to,dt,speed=WALK){const L=n.bankLife,g=grid(sim,b);const here=B().toLocal(b.site,n.x,n.z);
 const key=to.x.toFixed(2)+','+to.z.toFixed(2);if(!L.path||L.goal!==key){L.goal=key;L.path=route(g,here,to)||[to];L.i=0;L.stuck=0;}
 const p=L.path[L.i];if(!p)return true;const w=toW(b,p),before={x:n.x,z:n.z};n.mode='walk';sim.moveNPC(n,{x:w.x,y:n.y,z:w.z},dt,speed);
 const moved=Math.hypot(n.x-before.x,n.z-before.z);L.stuck=moved<speed*dt*.25?L.stuck+dt:0;
 const last=L.i===L.path.length-1,dist=Math.hypot(n.x-w.x,n.z-w.z);if(dist<.42||(last&&dist<.9&&L.stuck>.8)||L.stuck>3.5){if(L.stuck>.8){n.x=w.x;n.z=w.z;}L.i++;L.stuck=0;}
 if(L.i>=L.path.length){L.path=null;L.goal=null;n.speed=0;return true;}return false;}
function settle(b,n,p,mode){const w=toW(b,p);n.x=w.x;n.z=w.z;n.yaw=yawW(b,p.yaw||0);n.speed=0;n.vx=n.vz=0;n.mode=mode;}
/* the bank's places, in its own frame */
function places(b){const P=B().plan(b.id).points,q=P.inside,front=P.entrance,out={x:front.x,z:front.z+2.2},inDoor={x:0,z:q.z1-1.1};return{P,out,inDoor,lobby:{x:0,z:q.z1-3.5}};}
function inside(b,n){return B().inside(b,n);}
/* ---- one bank ---- */
function stepBank(sim,b,st,dt,hour){const CF=CFG(),open=CF.isOpenHour(hour),staffed=hour>=STAFF_FROM&&hour<STAFF_TO,{P,out,inDoor,lobby}=places(b),cfg=CF.byId[b.id];
 const byId=new Map();for(const n of sim.npcs)if(n.bankLife&&n.bankLife.bank===b.id)byId.set(n.id,n);
 /* people who were shot, knocked down, panicking or turned to ragdoll: the game's own reactions take them */
 for(const id of[...st.staff,...st.cust]){const n=byId.get(id);if(!n){forget(sim,st,id);continue;}if(n.health<=0||n.mode==='dead'){release(st,n);continue;}}
 /* staff: one per teller window, the desks, and a manager */
 const want=[];if(staffed){P.tellers.forEach((t,i)=>want.push({kind:'teller',post:t,slot:'t'+i}));/* the clerks take the first desks; the manager has a desk of their own (the last), or stands by the end of the counter */const nClerk=P.desks.length>=2?Math.min(P.desks.length-1,Math.max(1,cfg.level+1)):P.desks.length;P.desks.slice(0,nClerk).forEach((d,i)=>want.push({kind:'clerk',post:d,slot:'d'+i,sit:true}));const own=P.desks.length>nClerk?P.desks[P.desks.length-1]:null,t0=P.tellers[P.tellers.length-1];want.push({kind:'manager',post:own||{x:t0.x+(t0.yaw?0:1.6),z:t0.z+(t0.yaw?1.6:0),yaw:t0.yaw},slot:'m',sit:!!own});}
 for(const w of want){if(st.staff.some(id=>byId.get(id)?.bankLife?.slot===w.slot))continue;if(!(hour<STAFF_TO-.15))continue;
  const early=hour<CF.HOURS.open;const n=spawn(sim,b,st,w.kind,early?out:{...w.post,yaw:w.post.yaw||0},{slot:w.slot,post:w.post,sit:!!w.sit,state:early?'arrive':'work'});if(n&&!early)settle(b,n,w.post,w.sit?'sitting':'idle');if(n)byId.set(n.id,n);}
 const custInside=st.cust.length>0;
 for(const id of[...st.staff]){const n=byId.get(id);if(!n)continue;const L=n.bankLife;if(n.panic>0||BUSY.includes(n.mode)||n.physical){L.path=null;L.goal=null;if(L.state!=='leave')L.state='work';L.fright=true;continue;}if(L.fright){/* after a scare: back to their place on foot */L.fright=false;L.walking=true;L.away=null;}
   /* V17.7: a robbery: they stop where they are with their hands up, and walk back to their places once it is over */if(b.robState==='active'&&L.state!=='leave'){L.path=null;L.goal=null;L.walking=true;L.away=null;if(L.state==='arrive')L.state='work';n.mode='handsup';n.speed=0;n.vx=0;n.vz=0;continue;}if(n.mode==='handsup')n.mode='idle';
  if(!staffed||(hour>=CF.HOURS.close&&!custInside&&hour>=CF.HOURS.close+.05+((hash(id)%10)/100)))L.state='leave';
  if(L.state==='arrive'||(L.state==='work'&&L.walking)){if(go(sim,b,n,L.post,dt)){L.walking=false;L.state='work';settle(b,n,L.post,L.sit?'sitting':'idle');}continue;}
  if(L.state==='leave'){if(go(sim,b,n,out,dt)){forget(sim,st,id);}continue;}
  /* at work: a teller faces the counter and serves whoever stands at their window; the manager walks over now and then */
  if(L.kind==='teller'){const i=+L.slot.slice(1),served=st.cust.some(c=>{const m=byId.get(c);return m&&m.bankLife.queue===i&&m.bankLife.state==='served';});settle(b,n,L.post,served?'interact':'idle');}
  else if(L.kind==='manager'){L.t+=dt;if(L.away){if(go(sim,b,n,L.away,dt)){n.mode='idle';n.speed=0;if(L.t>8){L.away=null;L.t=0;L.walking=true;}}}else{settle(b,n,L.post,L.sit?'sitting':'idle');if(L.t>28+(hash(id+Math.floor(sim.time/60))%20)){const tp=P.tellers[hash(id+sim.time)%P.tellers.length];L.away={x:tp.x+(tp.yaw?-.9:1.1),z:tp.z+(tp.yaw?1.1:-.4),yaw:0};L.t=0;}}}
  else settle(b,n,L.post,L.sit?'sitting':'idle');}
 /* customers come in during opening hours: busier at lunch and after work */
 const busy=(hour>=11.5&&hour<14)||(hour>=16.5&&hour<19)?1.6:1,max=Math.min(P.tellers.length+2+Math.floor(cfg.level/2),9);
 st.next-=dt*busy;if(open&&hour<LAST_IN&&!b.unavailable&&b.robState!=='active'/* V17.7: not during a robbery or while the bank recovers */&&st.cust.length<max&&st.next<=0&&st.staff.length){st.next=6+(hash(b.id+st.seq+Math.floor(sim.time))%70)/10;const ap=b.service.approach?B().toLocal(b.site,b.service.approach.x,b.service.approach.z):out;spawn(sim,b,st,'customer',{x:ap.x,z:ap.z,yaw:Math.PI},{state:'enter',plan:hash(b.id+st.seq)%10<4?'sit':'queue',exitTo:ap});}
 for(const id of[...st.cust]){const n=byId.get(id);if(!n)continue;const L=n.bankLife;
  if(n.panic>0||BUSY.includes(n.mode)||n.physical){L.path=null;L.state='exit';L.queue=null;L.seat=null;continue;}
  if((hour>=CF.HOURS.close||b.robState==='active'/* V17.7 */)&&L.state!=='exit'){L.state='exit';L.queue=null;L.seat=null;L.path=null;}
  if(L.state==='enter'){if(go(sim,b,n,inDoor,dt))L.state=L.plan==='sit'?'toSeat':'toQueue';continue;}
  if(L.state==='toSeat'){if(L.seat==null){const taken=new Set(st.cust.map(c=>byId.get(c)?.bankLife?.seat).filter(v=>v!=null));const free=P.seats.map((s,i)=>i).filter(i=>!taken.has(i));if(!free.length){L.state='toQueue';continue;}L.seat=free[hash(id)%free.length];}
   const s=P.seats[L.seat],front={x:s.x+Math.sin(s.yaw||0)*.7,z:s.z+Math.cos(s.yaw||0)*.7};if(go(sim,b,n,front,dt)){settle(b,n,s,'sitting');L.state='sitting';L.t=0;L.wait=9+hash(id)%10;}continue;}
  if(L.state==='sitting'){L.t+=dt;settle(b,n,P.seats[L.seat],'sitting');if(L.t>L.wait){const s=P.seats[L.seat];const front={x:s.x+Math.sin(s.yaw||0)*.7,z:s.z+Math.cos(s.yaw||0)*.7,yaw:s.yaw};settle(b,n,front,'idle');L.seat=null;L.state='toQueue';L.path=null;}continue;}
  if(L.state==='toQueue'){if(L.queue==null){const taken=new Set(st.cust.map(c=>byId.get(c)?.bankLife?.queue).filter(v=>v!=null)),staffedWin=new Set(st.staff.map(s=>byId.get(s)?.bankLife).filter(l=>l&&l.kind==='teller'&&l.state==='work').map(l=>+l.slot.slice(1)));const free=P.queue.map((q,i)=>i).filter(i=>!taken.has(i)&&staffedWin.has(i));if(!free.length){/* wait in the lobby */if(go(sim,b,n,lobby,dt)){n.mode='waiting';n.speed=0;}L.t=(L.t||0)+dt;if(L.t>40)L.state='exit';continue;}L.queue=free[hash(id+st.seq)%free.length];L.path=null;}
   if(go(sim,b,n,P.queue[L.queue],dt)){settle(b,n,P.queue[L.queue],'talk');L.state='served';L.t=0;L.wait=7+hash(id)%8;}continue;}
  if(L.state==='served'){L.t+=dt;settle(b,n,P.queue[L.queue],L.t%4<2.4?'talk':'idle');if(L.t>L.wait){L.queue=null;L.state='exit';L.path=null;}continue;}
  if(L.state==='exit'){if(go(sim,b,n,L.exitTo||out,dt))forget(sim,st,id);continue;}}
 /* the front door lets the bank's own people through while one of them is at it (so staff can come in before 8 and
  * everyone can get out after 9; players still find it locked outside the hours) */
 b.lifeBusy=[...st.staff,...st.cust].some(id=>{const n=byId.get(id);return n&&Math.hypot(n.x-b.door.x,n.z-b.door.z)<3.4;});}
/* ---- every bank ---- */
function step(sim,dt,hour,players=[]){const banks=sim.world?.banks;if(!banks||!B()||!CFG())return;const S=ensure(sim);S.t+=dt;dt=Math.min(.1,dt);
 for(const b of banks){const st=S.b[b.id]||(S.b[b.id]={staff:[],cust:[],next:2,grid:null,seq:0});const live=players.some(p=>p&&Number.isFinite(p.x)&&Math.hypot(p.x-b.service.x,p.z-b.service.z)<LIVE);
  if(!live){if(st.staff.length||st.cust.length){for(const id of[...st.staff,...st.cust])forget(sim,st,id);}b.lifeBusy=false;continue;}
  stepBank(sim,b,st,dt,hour);}}
function count(sim,id){const st=sim.bankLife?.b?.[id];return st?{staff:st.staff.length,customers:st.cust.length}:{staff:0,customers:0};}
return{step,count,grid,route};
});
/* V17.7: bank robberies, shared by the game page (alone) and the multiplayer room host (online, for everyone in the room).
 * - Start: inside a bank in its opening hours, hold a gun on one of the staff for a moment (as at a 6-7), or hurt one of them.
 *   Walking in never starts anything.
 * - The registers: each teller window's drawer holds its share of the bank's register cash; walk up and press E to take it.
 * - The vault: four sticky bombs on the vault door, then N sets them off (only your own); the door swings open on its hinge.
 *   The cash sits in sections on the shelves and the table; press E at a section to take it. Nothing is paid on opening.
 * - The police: the bank's alarm goes off with the robbery; when the bank's countdown runs out the police respond (the game's
 *   own wanted stars, more for the harder banks). Online only the robber gets the stars.
 * - After: once the countdown is over (or the bank is empty of cash) and nobody is left inside, the bank recovers: shut to the
 *   public for its cooldown, then refilled, the vault door closed and locked; it opens again at its next opening hour.
 * One state for each bank (sim.bankRob[id]); alone the cooldown is also kept in the save so a refresh does not refill a bank.
 * Every payment goes through sim.commit with a key made of the bank, the robbery number and the drawer or section, so the
 * same money can never be paid twice. */
(function(root,factory){const api=factory(root);if(typeof module==='object'&&module.exports)module.exports=api;root.CityBankRob=api;})(typeof globalThis!=='undefined'?globalThis:this,function(root){
'use strict';
const req=n=>{try{return typeof require==='function'?require(n):null;}catch(e){return null;}};
const B=()=>root.CityBanks||req('./banks.js'),C=()=>root.CityBankConfig||req('./bank-config.js');
const AIM=.9,BOMBS=4,END_AFTER=8,REG_REACH=1.9,CASH_REACH=1.5,STARS={'bank-first-national':2,'bank-pacific-trust':3,'bank-ironwood':3,'bank-metro-federal':4,'bank-rimberio':5};
const money=n=>'$'+Math.round(n).toLocaleString('en-US');
const say=(sim,message,to,sound)=>sim.emit?.('notice',{message,...(to!=null?{to}:null),...(sound?{sound}:null)});
/* split a total into n shares in whole $50s; the last share takes what is left, so the shares add up exactly */
function split(total,n){const a=[];let left=total;const each=Math.round(total/Math.max(1,n)/50)*50;for(let i=0;i<n;i++){const v=i===n-1?left:Math.min(left,each);a.push(v);left-=v;}return a;}
/* the vault's cash, in sections a person can reach: each shelf in runs of about 1.25 m (three shelves high), and the table */
const secCache={};
function sections(id){if(secCache[id])return secCache[id];const V=B().plan(id).points.vault,r=V.room,cx=(r.x0+r.x1)/2,cz=(r.z0+r.z1)/2,out=[];
 for(const s of V.shelves||[]){const ax=s.along==='x',len=(ax?s.w:s.d)-.2,n=Math.max(1,Math.round(len/1.25)),seg=len/n,depth=ax?s.d:s.w,nx=ax?0:(s.x<cx?1:-1),nz=ax?(s.z<cz?1:-1):0;
  for(let k=0;k<n;k++){const f=-len/2+seg*(k+.5),x=s.x+(ax?f:0),z=s.z+(ax?0:f);out.push({kind:'shelf',x,z,len:seg,along:s.along,depth,front:{x:x+nx*(depth/2+.45),z:z+nz*(depth/2+.45)}});}}
 if(V.table){const t=V.table;out.push({kind:'table',x:t.x,z:t.z,w:t.w,d:t.d,y:t.y,front:{x:t.x,z:t.z}});}
 return secCache[id]=out;}
function fresh(id,gen){const c=C().byId[id],P=B().plan(id).points;return{state:'ready',gen:gen||0,aim:0,t:0,cd:c.countdown,police:false,by:null,reg:split(c.register,P.registers.length),cash:split(c.vault,sections(id).length),vault:'shut',vaultT:0,got:0,bombs:{},door:{},out:0,recoverIn:0,crew:[]};}
function st(sim,id){const all=sim.bankRob||(sim.bankRob={});return all[id]||(all[id]=fresh(id,0));}
const staffOf=(sim,id)=>(sim.npcs||[]).filter(n=>n.bankLife&&n.bankLife.bank===id&&n.bankLife.kind!=='customer');
const hurt=n=>n.health<=0||n.mode==='incapacitated'||n.mode==='dead';
/* alone: the save keeps each bank's robbery number and when it has recovered (in play-time seconds), so leaving and coming
 * back, dying or refreshing never refills a bank early or pays the same drawer twice */
function loadSaved(sim){if(sim._bankRobLoaded)return;sim._bankRobLoaded=true;const saved=sim.profile?.bankRob,now=sim.profile?.stats?.playTime||0;if(!saved||typeof saved!=='object')return;
 for(const b of sim.world.banks||[]){const s=saved[b.id];if(!s||!Number.isFinite(s.gen))continue;const q=st(sim,b.id);q.gen=Math.max(q.gen,s.gen|0);if(Number.isFinite(s.until)&&s.until>now){q.state='recovering';q.recoverIn=s.until-now;q.reg=q.reg.map(()=>0);q.cash=q.cash.map(()=>0);}}}
function save(sim,id,q,opt){if(!opt.offline||!sim.profile)return;const all=sim.profile.bankRob&&typeof sim.profile.bankRob==='object'?sim.profile.bankRob:(sim.profile.bankRob={});const c=C().byId[id],now=sim.profile.stats?.playTime||0;
 all[id]={gen:q.gen,until:q.state==='active'?now+q.cd+c.cooldown+60:q.state==='recovering'?now+q.recoverIn:0};sim.dirty=true;}
function setVault(world,b,open){const v=b.vault;if(!v)return;if(!!v.open!==open)world.setDoorOpen(v.id,open);v.locked=!open;if(v.collider)v.collider.enabled=!open;if(v.openCollider)v.openCollider.enabled=open;world.navigationRevision=(world.navigationRevision||0)+1;}
function start(sim,b,q,by,opt,near){const c=C().byId[b.id],P=B().plan(b.id).points;
 Object.assign(q,{state:'active',gen:(q.gen||0)+1,aim:0,t:0,cd:c.countdown,police:false,by:by.key,reg:split(c.register,P.registers.length),cash:split(c.vault,sections(b.id).length),vault:'shut',vaultT:0,got:0,bombs:{},door:{},out:0,recoverIn:0,crew:[by.key]});
 setVault(sim.world,b,false);save(sim,b.id,q,opt);
 /* the staff and customers take fright (the game's own reactions) */const m=B().toWorld(b.site,0,0);sim.incident?.({x:m.x,y:b.service.y+1,z:m.z},'gunshot',1);
 for(const P2 of near)say(sim,(P2.key===by.key?'Robbery started. ':'A robbery has started at '+c.short+'. ')+'The alarm is going off: the police will be here in '+C().countdownText(c.countdown)+'.',P2.key,'robbery');
 sim.emit?.('bankRobbery',{bank:b.id,stage:'start'});}
function openVault(sim,b,q,who,near){q.vault='open';q.vaultT=0;setVault(sim.world,b,true);sim.emit?.('bankRobbery',{bank:b.id,stage:'vault'});for(const P2 of near)say(sim,'Vault opened. The cash is on the shelves inside.',P2.key,'vault');}
function recover(sim,b,q,opt){const g=q.gen;Object.assign(q,fresh(b.id,g));setVault(sim.world,b,false);save(sim,b.id,q,opt);sim.emit?.('bankRobbery',{bank:b.id,stage:'reset'});}
/* every step: people = [{key, actor, yaw}] (alone: [{key:null, actor:sim.player, yaw:camera}]); opt.alarm(key) makes that
 * player the one the police want (online; returns false if they are not here); opt.offline saves the cooldown */
function run(sim,dt,people,opt={}){if(!sim?.world?.banks||!(dt>0)||!B()||!C())return;if(opt.offline)loadSaved(sim);const w=sim.world;
 for(const b of w.banks){const id=b.id,c=C().byId[id],q=st(sim,id),alive=(people||[]).filter(P2=>P2.actor&&P2.actor.health>0),inside=alive.filter(P2=>B().inside(b,P2.actor)),near=(people||[]).filter(P2=>P2.actor&&Math.hypot(P2.actor.x-b.service.x,P2.actor.z-b.service.z)<90);
  if(q.state==='ready'){
   if(b.hoursOpen&&!b.unavailable&&inside.length){const staff=staffOf(sim,id);let by=null;
    for(const P2 of inside){const p=P2.actor;if(!(p.aiming&&p.weapon&&p.weapon!=='unarmed'&&p.weapon!=='sticky'))continue;const yaw=Number.isFinite(P2.yaw)?P2.yaw:p.yaw||0,fx=Math.sin(yaw),fz=Math.cos(yaw);if(staff.some(n=>{if(hurt(n))return false;const dx=n.x-p.x,dz=n.z-p.z,L=Math.hypot(dx,dz)||1;return L<18&&(dx*fx+dz*fz)/L>.955;})){by=P2;break;}}
    if(by){q.aim+=dt;if(q.aim>=AIM)start(sim,b,q,by,opt,near);}else q.aim=Math.max(0,q.aim-dt*2);
    /* one of the staff hurt or killed by someone inside also starts it */
    if(q.state==='ready'){const down=staff.filter(hurt).length;if(down>(q.down||0)&&inside.length)start(sim,b,q,inside[0],opt,near);q.down=down;}}
   else{q.aim=0;q.down=staffOf(sim,id).filter(hurt).length;}}
  else if(q.state==='active'){q.t+=dt;q.cd=Math.max(0,q.cd-dt);for(const P2 of inside)if(P2.key!=null&&!q.crew.includes(P2.key))q.crew.push(P2.key);
   /* the police: when the countdown runs out (once) */
   if(!q.police&&q.cd<=0){q.police=true;const ok=opt.alarm?opt.alarm(q.by):true;if(ok!==false){const m=B().toWorld(b.site,0,0);sim.reportIncident?.({x:m.x,y:b.service.y,z:m.z},'robbery',(STARS[id]||2)*3,true);}
    for(const P2 of near)say(sim,P2.key===q.by||P2.key==null?'Police response active! Get away from the bank.':'The police are on their way to '+c.short+'.',P2.key,'police');sim.emit?.('bankRobbery',{bank:id,stage:'police'});}
   /* V19.3: once called, the police know the robbers are in the bank: the stars do not run down while the robber is in or close
    * to it, so the police keep coming until they get there (away from the bank you can still lose them as usual) */
   if(q.police)holdPolice(sim,b,q,people,id);
   /* the vault: whose sticky bombs are on the door; four of one person's set off together open it */
   if(q.vault==='shut'){const v=b.vault,along=v.axis==='x',now={},lost={};
    for(const pr of sim.projectiles||[]){if(pr.type!=='sticky'||!pr.stuck||pr.vid||pr.dead)continue;const n=along?pr.z-v.z:pr.x-v.x,t=along?pr.x-v.x:pr.z-v.z;if(Math.abs(n)<1.15&&Math.abs(t)<(v.w/2+1.2)&&pr.y>v.y-.2&&pr.y<v.y+v.h+1.6)now[pr.id]={src:pr.source,age:pr.age||0,life:pr.life||600};}
    for(const [pid,rec] of Object.entries(q.door||{}))if(!now[pid]&&rec.age<rec.life-1)lost[rec.src]=(lost[rec.src]||0)+1;
    q.door=now;const counts={};for(const r of Object.values(now))counts[r.src]=(counts[r.src]||0)+1;q.bombs=counts;
    for(const [src,n] of Object.entries(lost)){const who=(people||[]).find(P2=>(P2.actor?.id||'player')===src||P2.key===src);if(n>=BOMBS){openVault(sim,b,q,who,near);break;}if(who)say(sim,'The vault door holds. It takes '+BOMBS+' sticky bombs on the door at once.',who.key,'hold');}}
   else q.vaultT+=dt;
   /* the end: the countdown is over (or every drawer and section is empty) and nobody has been inside for a while */
   const empty=q.reg.every(v=>!v)&&q.cash.every(v=>!v);q.out=inside.length?0:q.out+dt;
   if((q.cd<=0||empty)&&q.out>=END_AFTER){q.state='recovering';q.recoverIn=c.cooldown;save(sim,id,q,opt);sim.emit?.('bankRobbery',{bank:id,stage:'over'});for(const P2 of near)say(sim,'Bank robbery ended. '+c.short+' is shut while it recovers.',P2.key);}}
  else if(q.state==='recovering'){q.recoverIn=Math.max(0,q.recoverIn-dt);/* never while anyone is inside: no door shut on anybody */if(q.recoverIn<=0&&!inside.length)recover(sim,b,q,opt);}
  b.robState=q.state;b.robBusy=q.state==='active';b.unavailable=q.state==='recovering';b.robGen=q.gen;}}
function holdPolice(sim,b,q,people,id){const w=sim.wanted;if(!w||sim.profile?.mode==='story')return;if(sim.onlineHost&&sim.suspectId!==q.by)return;const a=(people||[]).find(P2=>P2.key===q.by)?.actor;if(!a||a.health<=0)return;
 if(!B().inside(b,a)&&Math.hypot(a.x-b.service.x,a.z-b.service.z)>=40)return;const lv=STARS[id]||2;w.heat=Math.max(Number(w.heat)||0,lv*3);w.level=Math.max(Number(w.level)||0,lv);w.lastSeen={x:a.x,y:a.y,z:a.z};w.lostTime=0;}
/* what E does in a bank during a robbery: the nearest drawer or vault section with cash in reach. Returns true if used.
 * Online the host calls this with sim.player / sim.profile set to the player who pressed E. */
function nearest(sim,b,q){const p=sim.player,P=B().plan(b.id).points,l=B().toLocal(b.site,p.x,p.z);let best=null;
 if(Math.abs((p.y||0)-b.door.y)>2.6)return null;
 P.registers.forEach((r,i)=>{if(!(q.reg[i]>0))return;const qu=P.queue[i],d=Math.min(Math.hypot(l.x-r.x,l.z-r.z),qu?Math.hypot(l.x-qu.x,l.z-qu.z)+.6:99);if(d<REG_REACH&&(!best||d<best.d))best={kind:'reg',i,d,amount:q.reg[i],at:r};});
 if(q.vault==='open'){const room=P.vault.room;if(l.x>room.x0-.3&&l.x<room.x1+.3&&l.z>room.z0-.3&&l.z<room.z1+.6)sections(b.id).forEach((s,i)=>{if(!(q.cash[i]>0))return;const d=Math.hypot(l.x-s.front.x,l.z-s.front.z);if(d<CASH_REACH+(s.kind==='table'?.6:0)&&(!best||d<best.d))best={kind:'cash',i,d,amount:q.cash[i],at:s};});}
 return best;}
function bankHere(sim){const p=sim.player;if(!p||p.health<=0||p.vehicleId||p.mode!=='onFoot')return null;for(const b of sim.world?.banks||[]){if(!B().inside(b,p))continue;const q=sim.bankRob?.[b.id];if(q&&q.state==='active')return{b,q};}return null;}
function interact(sim){if(sim.onlineRoom)return false;/* online the room host decides */const h=bankHere(sim);if(!h)return false;const{b,q}=h,t=nearest(sim,b,q);if(!t)return false;const c=C().byId[b.id],key=(t.kind==='reg'?'bank-register:':'bank-vault:')+b.id+':'+q.gen+':'+t.i;
 if(!sim.commit(key,t.amount,t.kind==='reg'?'Bank register':'Bank vault')){(t.kind==='reg'?q.reg:q.cash)[t.i]=0;return true;}
 (t.kind==='reg'?q.reg:q.cash)[t.i]=0;q.got+=t.amount;const p=sim.player,to=sim.bankHost?p.id:null,w=B().toWorld(b.site,t.at.x,t.at.z);
 sim.emit?.('cash',{amount:t.amount,...(to!=null?{to}:null)});sim.effect?.('cash',{x:w.x,y:b.service.y+(t.kind==='reg'?1.1:1),z:w.z});p.cashGrab={t:0,kind:t.kind};
 const regLeft=q.reg.reduce((a,v)=>a+v,0),vaultLeft=q.cash.reduce((a,v)=>a+v,0);
 const msg=t.kind==='reg'?(regLeft?'Register emptied: '+money(t.amount)+'.':'Register emptied: '+money(t.amount)+'. Every register is empty.'):(vaultLeft?'Cash collected: '+money(t.amount)+'.':'Cash collected: '+money(t.amount)+'. Vault emptied.');
 say(sim,msg,to,'cash');sim.emit?.('bankRobbery',{bank:b.id,stage:t.kind==='reg'?'register':'cash',amount:t.amount,i:t.i});return true;}
/* the prompt for E (simulation.prompt asks this first) */
function prompt(sim){const h=bankHere(sim);if(!h)return null;const t=nearest(sim,h.b,h.q);if(!t)return null;return{action:'interact',text:(t.kind==='reg'?'Take the register cash · ':'Take the cash · ')+money(t.amount)};}
/* what the robbery panel shows for the bank you are in or by (game page), from sim.bankRob */
function panel(sim,me){const p=sim.player;if(!p||!sim.world?.banks)return null;for(const b of sim.world.banks){const q=sim.bankRob?.[b.id];if(!q||q.state==='ready')continue;const d=Math.hypot(p.x-b.service.x,p.z-b.service.z);if(q.state==='active'&&!(B().inside(b,p)||d<60))continue;if(q.state==='recovering'&&d>30)continue;
  const c=C().byId[b.id],reg=q.reg.reduce((a,v)=>a+v,0),cash=q.cash.reduce((a,v)=>a+v,0),mine=(q.bombs||{})[me??p.id??'player']||0;
  return{bank:b.id,name:c.name,key:c.key,state:q.state,police:!!q.police,cd:q.cd,regTaken:c.register-reg,register:c.register,vaultTaken:c.vault-cash,vault:c.vault,vaultState:q.vault,bombs:Math.min(BOMBS,mine),need:BOMBS,got:c.register-reg+c.vault-cash,recoverIn:q.recoverIn,regLeft:q.reg.slice(),cashLeft:q.cash.slice()};}
 return null;}
/* online: what the host sends everyone about the banks, and what the page does with it */
function view(sim){const out={};for(const [id,q] of Object.entries(sim.bankRob||{})){if(q.state==='ready'&&!q.gen)continue;out[id]={state:q.state,gen:q.gen,cd:Math.round(q.cd*10)/10,police:!!q.police,by:q.by,reg:q.reg,cash:q.cash,vault:q.vault,vaultT:Math.round(q.vaultT*10)/10,bombs:q.bombs,recoverIn:Math.round(q.recoverIn),crew:q.crew};}return out;}
function applyView(sim,v){try{applyViewRaw(sim,v);}catch(e){/* never let a bad update stop the room view */sim.bankRobError=String(e&&e.stack||e).slice(0,300);}}
function applyViewRaw(sim,v){if(!sim?.world?.banks||!v||typeof v!=='object')return;const all=sim.bankRob||(sim.bankRob={});
 for(const b of sim.world.banks){const r=v[b.id];if(!r){if(all[b.id]&&all[b.id].state!=='ready')all[b.id]=fresh(b.id,all[b.id].gen);}else{const was=all[b.id]||fresh(b.id,0),cd=Number(r.cd)||0;all[b.id]={...was,state:r.state,gen:r.gen|0,cd:Math.abs((was.cd??cd)-cd)>1.2||was.gen!==r.gen?cd:was.cd,police:!!r.police,by:r.by,reg:Array.isArray(r.reg)?r.reg:was.reg,cash:Array.isArray(r.cash)?r.cash:was.cash,vault:r.vault,vaultT:Math.abs((was.vaultT||0)-(r.vaultT||0))>1?r.vaultT||0:was.vaultT,bombs:r.bombs||{},recoverIn:r.recoverIn||0,crew:Array.isArray(r.crew)?r.crew.slice(0,16):was.crew};}
  const q=all[b.id];if(!q){b.robState='ready';b.robBusy=false;b.unavailable=false;continue;}b.robState=q.state;b.robBusy=q.state==='active';b.unavailable=q.state==='recovering';}
 sim.onlineBankRob=true;}
/* online: the page runs the clocks on between the host's updates, so the countdown ticks smoothly */
function tick(sim,dt){for(const q of Object.values(sim.bankRob||{})){if(q.state==='active'){q.cd=Math.max(0,q.cd-dt);if(q.vault==='open')q.vaultT+=dt;}else if(q.state==='recovering')q.recoverIn=Math.max(0,q.recoverIn-dt);}}
/* V17.8: the bank whose robbery this player (key: the player online, null alone) is part of while it is on: whoever started it or was inside while it was on */
function partOf(sim,key){for(const [id,q] of Object.entries(sim?.bankRob||{}))if(q&&q.state==='active'&&(q.by===key||(q.crew||[]).includes(key)))return id;return null;}
return{run,interact,prompt,panel,view,applyView,tick,sections,split,st,STARS,BOMBS,nearest,partOf};
});
