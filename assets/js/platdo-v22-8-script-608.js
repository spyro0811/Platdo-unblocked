
/* PLATDO City hill mansions: living in them (V15.3). Game only.
 * - At the front door of a mansion that is not yours: "Buy <name> - $price". The first press asks, a second press within
 *   six seconds buys it (game money, Sandbox and Story); they are also for sale in Platdo Estates, Mansions. Alone in
 *   Sandbox every mansion is open to you. Online they can be looked at but not bought yet.
 * - Your own mansion: the front door opens as you come up to it (city-villa-look.js); by any of its beds you can sleep
 *   after 6 pm (the sleep scene, city-sleep.js).
 * - A mansion can be the home you start at (Platdo Estates, Mine, Start here): knocked out, you wake up inside it. */
(function(root){'use strict';
const VS=()=>root.CityVillas;
let ask=null;
const free=p=>p&&p.health>0&&p.mode==='onFoot'&&!p.vehicleId&&!p.transition&&!p.physical&&!p.ragdoll;
const open=sim=>!!sim&&!sim.onlineRoom&&sim.profile?.mode==='sandbox';
const night=sim=>(t=>t>=.75||t<.25)((((sim.profile?.world?.time??0)%1)+1)%1);
// the mansion whose front door you are standing at, from outside
function doorNear(sim){const V=VS(),p=sim?.player;if(!V||!free(p)||root.CityApartmentsLife?.busy?.())return null;
 for(const v of sim.world.villas||[]){if(Math.abs(p.x-v.pad.x)>32||Math.abs(p.z-v.pad.z)>32)continue;const d=V.frontDoor(v);if(Math.hypot(p.x-d.x,p.z-d.z)<1.9&&Math.abs(p.y-v.y)<1.4)return v;}return null;}
// the bed you are standing by in a mansion you may use: where to lie and which way
function bedNear(sim){const V=VS(),p=sim?.player;if(!V||!free(p)||sim.onlineRoom)return null;const at=V.villaAt(sim.world,p.x,p.y,p.z);if(!at||!(V.owns(sim,at.villa.id)||open(sim)))return null;
 const D=V.derive(V.planOf(at.villa));for(const b of D.beds){if(Math.abs((b.y||0)-at.local.y)>1.2)continue;if(Math.hypot(at.local.x-b.x,at.local.z-b.z)<Math.max(b.w,b.d)/2+.9){const a=[0,Math.PI/2,Math.PI,-Math.PI/2][b.r],q=V.toWorld(at.villa,b.x,(b.y||0)+.58,b.z);return{x:q.x,y:q.y,z:q.z,yaw:a+V.yawOf(at.villa),half:b.w/2};}}return null;}
function place(sim,v){const V=VS(),at=V.inside(v);if(root.CityApartmentsLife?.place)root.CityApartmentsLife.place(sim,at);else Object.assign(sim.player,{x:at.x,y:at.y,z:at.z,yaw:at.yaw});}
function install(){
 const S=root.CitySimulation?.Simulation;if(!S||S.prototype._cityVillas)return!!S;const p=S.prototype;p._cityVillas=true;
 const prompt=p.prompt,interact=p.interact,respawn=p.respawn;
 p.prompt=function(){const V=VS();
  const v=doorNear(this);if(v&&!V.owns(this,v.id)&&!open(this)){if(this.onlineRoom)return{action:'interact',text:v.name+': for sale in Sandbox and Story'};const t=performance.now();return{action:'interact',text:ask&&ask.id===v.id&&ask.until>t?'Press again to buy for '+V.money(v.price):'Buy '+v.name+' \u{2013} '+V.money(v.price)};}
  if(bedNear(this))return{action:'interact',text:night(this)?'Sleep until morning':'Sleep (after 6 pm)'};
  return prompt.call(this);};
 p.interact=function(){const V=VS();
  const v=doorNear(this);if(v&&!V.owns(this,v.id)&&!open(this)){
   if(this.onlineRoom){this.emit('notice',{message:'Buying a hill mansion in an online room comes in a later update.'});return true;}
   const t=performance.now();if(ask&&ask.id===v.id&&ask.until>t){ask=null;const r=V.buy(this,v.id);this.emit('notice',{message:r.ok?r.message+' The front door opens for you now.':r.message});if(r.ok)try{root.PlatdoCity?.save?.();}catch(e){}return true;}
   ask={id:v.id,until:t+6000};this.emit('notice',{message:v.name+', '+v.address+': '+V.money(v.price)+'. You have '+V.money(this.profile.wallet)+'. Press again to buy.'});return true;}
  const bed=bedNear(this);if(bed){if(!night(this)){this.emit('notice',{message:'You can only go to sleep after 6 pm.'});return true;}
   if(root.CitySleep?.request?.(this,{bed,place:'villa'}))return true;this.profile.world.time=7/24;this.player.health=Math.max(this.player.health,100);this.dirty=true;this.emit('notice',{message:'Good morning.'});return true;}
  return interact.call(this);};
 // knocked out: wake up in the mansion you chose to start at
 p.respawn=function(){const r=respawn.apply(this,arguments);try{const V=VS(),s=this.profile?.apartments?.start;if(V&&typeof s==='string'&&s.startsWith('villa-')&&!this.mission&&!this.onlineRoom&&V.owns(this,s)){const v=V.byId(this.world,s);if(v)place(this,v);}}catch(e){}return r;};
 return true;}
install();
root.CityVillaLife={install,doorNear,bedNear,place,open};
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLATDO City: living in the Sundowner motel (V22.7). Game only; the building, the rooms and buying are city-motel.js.
 * - At the door of a room that is not yours (playing alone): "Buy Sundowner Motel, Room 104 - $20,000". The first press
 *   asks, a second press within six seconds buys that room only (game money, exactly once). Online the room's host
 *   handles the door (city-houses-online.js: buy, or ask the owner to let you in).
 * - Your own room: its door swings open as you come up to it, from outside or inside, and shuts behind you. Nobody
 *   else's door opens for you, even in Sandbox: a room is yours only once bought. Online the host says which doors are
 *   open (for the owner and the guests they let in).
 * - By the bed in your room you can sleep until morning (after 6 pm), alone or online.
 * - A room can be the home you start at (Platdo Estates, Mine, Start here): Return Home, loading the game and being
 *   knocked out bring you into it. */
(function(root){'use strict';
const M=()=>root.CityMotel;
let ask=null,beds=null;
const money=n=>'$'+Math.round(n).toLocaleString('en-US');
const free=p=>p&&p.health>0&&p.mode==='onFoot'&&!p.vehicleId&&!p.transition&&!p.physical&&!p.ragdoll;
const night=sim=>(t=>t>=.75||t<.25)((((sim?.profile?.world?.time??0)%1)+1)%1);
/* close enough to the motel to bother looking at its doors */
function nearMotel(sim){const w=sim?.world?.motel,p=sim?.player;return!!(w&&p&&Math.abs(p.x-w.x)<30&&Math.abs(p.z-w.z)<24);}
/* the room is yours: alone from your save, online from the room's host */
function mine(sim,id){if(!sim||!M())return false;if(sim.onlineRoom)return(root.PlatdoFriends?.getState?.()?.social?.apartments?.owned||[]).some(o=>o.unit===id);return M().owns(sim.profile,id);}
// the room whose door you are standing at, on the walkway or balcony in front of it (the same spot the host checks)
function doorNear(sim){const MO=M(),p=sim?.player;if(!MO||!free(p)||!nearMotel(sim))return null;
 for(const id of sim.world.motel.units){const d=MO.frontDoor(id),r=MO.parseUnit(id);if(Math.abs(p.x-d.x)<.8&&Math.abs(p.z-d.z)<.75&&Math.abs(p.y-r.y)<1.4)return{id,num:r.num,floor:r.floor,address:MO.SHORT+', Room '+r.num,name:MO.SHORT+', Room '+r.num,price:MO.PRICE,motel:true};}
 return null;}
// the bed of the room you are in, when you are standing by it and the room is yours (online: being inside is the host's say)
function bedNear(sim){const MO=M(),p=sim?.player;if(!MO||!free(p)||!nearMotel(sim))return null;const u=MO.unitAt(p.x,p.y+.5,p.z);if(!u)return null;
 if(!sim.onlineRoom&&!MO.owns(sim.profile,u.id))return null;beds??=MO.pieces().beds;const b=beds.find(q=>q.unit===u.id);return b&&Math.hypot(p.x-b.x,p.z-b.z)<1.9?b:null;}
/* whether a room's door should stand open now: online what the host says; alone, your room with you by its door */
function wantOpen(sim,unit){const MO=M();if(!sim||!MO)return false;if(sim.onlineRoom)return!!sim.onlineHousesOpen?.includes?.(unit);
 const p=sim.player;if(!p||p.health<=0||!MO.owns(sim.profile,unit))return false;const d=MO.frontDoor(unit),r=MO.parseUnit(unit);return Math.hypot(p.x-d.x,p.z-(d.z+.95))<2.4&&Math.abs(p.y-r.y)<1.6;}
/* into your room, just inside its door, facing in */
function place(sim,id){const a=M()?.arrival(id);if(!a)return false;if(root.CityApartmentsLife?.place)root.CityApartmentsLife.place(sim,a);else Object.assign(sim.player,{x:a.x,y:a.y,z:a.z,yaw:a.yaw});return true;}
function install(){
 const S=root.CitySimulation?.Simulation;if(!S||S.prototype._cityMotel)return!!S;const p=S.prototype;p._cityMotel=true;
 const prompt=p.prompt,interact=p.interact,respawn=p.respawn;
 p.prompt=function(){const MO=M();if(MO&&nearMotel(this)){
   const h=doorNear(this);if(h&&!this.onlineRoom&&!MO.owns(this.profile,h.id)){const t=performance.now();return{action:'interact',text:ask&&ask.id===h.id&&ask.until>t?'Press again to buy Room '+h.num+' for '+money(MO.PRICE):'Buy '+h.address+' \u{2013} '+money(MO.PRICE)};}
   if(bedNear(this))return{action:'interact',text:night(this)?'Sleep until morning':'Sleep (after 6 pm)'};}
  return prompt.call(this);};
 p.interact=function(){const MO=M();if(MO&&nearMotel(this)){
   const h=doorNear(this);if(h&&!this.onlineRoom&&!MO.owns(this.profile,h.id)){const t=performance.now();
    if(ask&&ask.id===h.id&&ask.until>t){ask=null;const r=MO.buy(this,h.id);this.emit('notice',{message:r.ok?r.message+' Its door opens for you now.':r.message});if(r.ok)try{root.PlatdoCity?.save?.();}catch(e){}return true;}
    ask={id:h.id,until:t+6000};this.emit('notice',{message:h.address+': '+money(MO.PRICE)+' for this room only. You have '+money(this.profile.wallet)+'. Press again to buy.'});return true;}
   const b=bedNear(this);if(b){if(!night(this)){this.emit('notice',{message:'You can only go to sleep after 6 pm.'});return true;}
    if(root.CitySleep?.request?.(this,{bed:{x:b.x,y:b.y,z:b.z,yaw:b.yaw,half:b.half},place:'motel'}))return true;
    if(!this.onlineRoom){this.profile.world.time=7/24;this.player.health=Math.max(this.player.health,100);this.dirty=true;this.emit('notice',{message:'Good morning.'});}return true;}}
  return interact.call(this);};
 // knocked out: wake up in the room you chose to start at
 p.respawn=function(){const r=respawn.apply(this,arguments);try{const s=this.profile?.apartments?.start;if(typeof s==='string'&&s.startsWith('motel-')&&!this.mission&&!this.onlineRoom&&M()?.owns(this.profile,s))place(this,s);}catch(e){}return r;};
 return true;}
install();
root.CityMotelLife={install,doorNear,bedNear,wantOpen,mine,place,nearMotel};
})(typeof globalThis!=='undefined'?globalThis:this);
