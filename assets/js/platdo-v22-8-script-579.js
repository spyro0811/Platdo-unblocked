
/* PLATDO City: the Puper app (V18.0). Game only. Puper's drivers and the rides themselves are in puper.js (city-puper.js
 * here; online the room host runs them, so this page only asks it: cityTool 'puper').
 * - Home: the Puper wordmark, "Where to?", the two cars (2-Seater, 4-Seater) as cards with a picture of the real model,
 *   and Meet the drivers (all ten, best rated first; each opens their profile).
 * - Where to: the City map (the game's own painted map), drag to move, + and - to zoom, tap to drop the pin (it snaps
 *   to a place when you tap one), or search the places by name.
 * - Price: the road route drawn on the map, the price for that distance, how long the ride and the pickup take.
 * - Driver: their photo (drawn from the very person who will drive up), name, rating, how they drive, their car, their
 *   story and every review. Confirm takes the price once; Decline looks for another free driver.
 * - Ride: the map with the car coming, then you riding; what is happening and how long is left; cancel before pickup for
 *   the whole price back. Then a trip summary where you can give stars (kept for this visit).
 * It follows the phone's light or dark look. */
(function(root){'use strict';
/* alone, the game runs Puper's drivers every step from here (online the room host does) */
root.CityPuperSolo=function(sim,dt){const P=root.CityPuper;if(!P||!sim||sim.onlineRoom)return;const key=()=>'puper:'+Date.now().toString(36)+':'+Math.random().toString(36).slice(2,8);
 try{P.step(sim,dt,[{key:'player',actor:sim.player}],{notify:(k,m)=>sim.emit?.('notice',{message:m}),refund:(k,n,l)=>!!sim.commit?.(key(),n,l),/* V18.2 */owned:()=>sim.profile?.owned||[],request:()=>{}});}catch(e){sim.puperError=String(e&&e.stack||e).slice(0,300);}};
const Phone=root.CityPhone?.Phone;if(!Phone||typeof document==='undefined')return;
const P=()=>root.CityPuper,C=()=>root.PlatdoCity,net=()=>root.PlatdoFriends,LOOK=()=>root.PlatdoPuperLook;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=n=>'$'+Math.round(Number(n)||0).toLocaleString('en-US');
const simOf=phone=>phone?.sim||C()?.sim,online=phone=>!!simOf(phone)?.onlineRoom;
const svg=(d,w=2)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON={search:svg('M10.5 4a6.5 6.5 0 1 1 0 13 6.5 6.5 0 0 1 0-13ZM15.5 15.5 20 20'),pin:svg('M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11ZM12 7.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5Z'),plus:svg('M12 5v14M5 12h14'),minus:svg('M5 12h14'),me:svg('M12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7ZM12 2v3M12 19v3M2 12h3M19 12h3'),
 seat:svg('M7 4h4l1 8h5a2 2 0 0 1 2 2v4H8L7 4ZM8 21h11'),clock:svg('M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17ZM12 7.5V12l3 2'),route:svg('M6 18a2 2 0 1 1 0 .01M18 6a2 2 0 1 1 0 .01M6 16V9a3 3 0 0 1 3-3h1M18 8v7a3 3 0 0 1-3 3h-1'),check:svg('M5 12.5 10 17.5 19 7',2.4),x:svg('M6 6l12 12M18 6 6 18',2.4),car:svg('M4 16v-3l2-5h12l2 5v3M4 16h16v2H4zM7 13h.01M17 13h.01')};
const STAR='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.8l2.5 5.2 5.7.8-4.1 4 1 5.6L10 14.7l-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/></svg>';
const stars=(n,cls='')=>`<span class="pu-stars ${cls}" aria-label="${n} out of 5">${[1,2,3,4,5].map(i=>`<i class="${n>=i-.25?'on':n>=i-.75?'half':''}">${STAR}</i>`).join('')}</span>`;
const plain=e=>{const m=String(e&&e.message||e||'');return /Unknown City tool|Unknown Puper/i.test(m)?'The host of this room needs the V18.0 server files for Puper.':/Too many/.test(m)?'Too many requests. Wait a moment.':/closed|lost|offline|timed? ?out|connect/i.test(m)?'The game server could not be reached.':m||'That did not work.';};
const RATED={};/* your stars this visit */
// ---- talking to Puper: the room host online, the game itself alone ----------------------------------------------
async function call(phone,op,params={}){const s=simOf(phone),Pm=P();
 if(online(phone)){const r=await net().action('cityTool',{tool:'puper',op,...params});if(Number.isFinite(r?.wallet)&&s?.profile)s.profile.wallet=r.wallet;return r||{ok:false,message:'No answer.'};}
 if(!Pm||!s)return{ok:false,message:'Puper is not ready.'};const key=()=>'puper:'+Date.now().toString(36)+':'+Math.random().toString(36).slice(2,8);
 if(op==='quote')return Pm.quote(s,s.player,params,'player');
 if(op==='order')return Pm.order(s,s.player,params,'player',(n,l)=>(Number(s.profile?.wallet)||0)>=n&&!!s.commit(key(),-n,l));
 if(op==='cancel')return Pm.cancel(s,'player',(n,l)=>!!s.commit(key(),n,l));
 if(op==='confirm')return Pm.confirm(s,'player');if(op==='decline')return Pm.decline(s,'player');
 if(op==='status')return Pm.status(s,'player');return{ok:false,message:'Unknown request.'};}
// ---- pictures: each driver's photo from their own model, and the two cars -----------------------------------------
const PICS=new Map(),QUEUE=[];let R=null,working=false;
function rig(){if(R)return R;const T=root.THREE;if(!T)return null;const cv=document.createElement('canvas');cv.width=256;cv.height=256;let r;try{r=new T.WebGLRenderer({canvas:cv,antialias:true,alpha:true,preserveDrawingBuffer:true});}catch(_){return null;}
 r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.05;const scene=new T.Scene();scene.add(new T.HemisphereLight(0xffffff,0x6b6560,1.45));const sun=new T.DirectionalLight(0xffffff,2.2);sun.position.set(1.4,2.6,2.6);scene.add(sun);const rim=new T.DirectionalLight(0xffffff,1);rim.position.set(-2.4,2.2,-2.6);scene.add(rim);
 R={T,cv,r,scene,cam:new T.PerspectiveCamera(26,1,.05,60)};return R;}
function pic(key){if(PICS.has(key))return PICS.get(key);if(!QUEUE.includes(key)){QUEUE.push(key);pump();}return '';}
function pump(){if(working||!QUEUE.length)return;working=true;setTimeout(()=>{const key=QUEUE[0];let done=false;try{done=paint(key);}catch(e){PICS.set(key,'');done=true;}if(done){QUEUE.shift();const url=PICS.get(key);if(url)document.querySelectorAll('img[data-pu-pic="'+key+'"]').forEach(img=>{img.src=url;img.classList.add('ready');});}working=false;if(QUEUE.length)setTimeout(pump,done?30:400);},16);}
function paint(key){const g=rig();if(!g){PICS.set(key,'');return true;}const{T,cv,r,scene,cam}=g;
 if(key.startsWith('d:')){const d=P()?.DRIVERS.find(x=>x.id===key.slice(2)),PM=root.CityPeopleModels;if(!d||!PM)return!PM?false:(PICS.set(key,''),true);const a=P().look(d);if(!a)return false;
  const m=PM.create(a,{modelDetail:5,lod:0});scene.add(m);m.updateMatrixWorld(true);PM.animate?.(m,{mode:'onFoot',speed:0},0,0);m.updateMatrixWorld(true);const box=new T.Box3().setFromObject(m),top=box.max.y;
  cv.width=cv.height=256;r.setSize(256,256,false);r.setClearColor(0xdfe2e6,1);cam.fov=24;cam.aspect=1;cam.position.set(.26,top-.12,1.12);cam.lookAt(0,top-.21,0);cam.updateProjectionMatrix();r.render(scene,cam);PICS.set(key,cv.toDataURL('image/jpeg',.9));scene.remove(m);return true;}
 if(key.startsWith('c:')){const VM=root.CityVehicleModels,mats=LOOK()?.materials?.(T);if(!VM)return false;if(mats&&!mats.decal.map.image)return false;/* wait for the logo picture */
  const v=VM.create(key.slice(2),{},{modelDetail:4});scene.add(v);v.updateMatrixWorld(true);cv.width=480;cv.height=270;r.setSize(480,270,false);r.setClearColor(0x000000,0);cam.fov=22;cam.aspect=480/270;cam.position.set(6.1,2.3,7.4);cam.lookAt(0,.62,-.1);cam.updateProjectionMatrix();r.render(scene,cam);PICS.set(key,cv.toDataURL('image/png'));scene.remove(v);return true;}
 PICS.set(key,'');return true;}
const img=(key,cls,alt='')=>{const u=pic(key);return `<img class="${cls}${u?' ready':''}" data-pu-pic="${esc(key)}" src="${u||'assets/images/2f41918f848b5fb01cd6.gif'}" alt="${esc(alt)}" draggable="false">`;};
// ---- state ---------------------------------------------------------------------------------------------------------
function st(phone){return phone.puState||(phone.puState={view:'home',type:'puper-2',dest:null,q:null,excl:[],busy:false,err:'',note:'',status:null,ack:null,search:'',map:null,profile:null,lastStatusAt:0});}
const T_=id=>P()?.TYPES?.[id]||{name:'Puper',blurb:''},card=id=>P()?.card?.(id)||null;
const first=id=>card(id)?.first||'Your driver';
function places(phone){const s=simOf(phone),M=root.CityWorldMap;if(!s||!M)return[];let L=[];try{L=M.landmarks(s.world)||[];}catch(_){}return L.filter(m=>m&&m.name&&Number.isFinite(m.x)&&Number.isFinite(m.z));}
function nearest(phone,p,max=140){let best=null;for(const m of places(phone)){const d=Math.hypot(m.x-p.x,m.z-p.z);if(d<max&&(!best||d<best.d))best={m,d};}return best?.m||null;}
function km(m){return m>=1000?(m/1000).toFixed(1)+' km':Math.round(m/10)*10+' m';}
function ago(d){return d<=1?'Yesterday':d<7?d+' days ago':d<14?'Last week':d<31?Math.round(d/7)+' weeks ago':'A month ago';}
// ---- pages ---------------------------------------------------------------------------------------------------------
function hero(sub){const w=LOOK()?.WORD;return `<header class="pu-hero">${w?`<img src="${w}" alt="Puper" class="pu-word">`:'<b class="pu-wordtext">puper</b>'}${sub?`<p>${esc(sub)}</p>`:''}</header>`;}
function carCard(id,sel){const t=T_(id);return `<button type="button" class="pu-car${sel?' sel':''}" data-phone="puType" data-value="${id}" aria-pressed="${sel}">${img('c:'+id,'pu-car-img',t.name)}<span class="pu-car-txt"><b>${esc(t.name)}</b><small>${esc(t.blurb)}</small></span><span class="pu-seats">${ICON.seat}${t.seats}</span>${sel?`<i class="pu-tick">${ICON.check}</i>`:''}</button>`;}
function driverRow(c){return `<button type="button" class="pu-drow" data-phone="puProfile" data-value="${esc(c.id)}">${img('d:'+c.id,'pu-face',c.name)}<span class="pu-drow-main"><b>${esc(c.name)}</b><small>${stars(c.rating)} ${c.rating.toFixed(1)} · ${esc(c.carName.replace('Puper ',''))}</small></span><span class="pu-chev">›</span></button>`;}
function home(phone){const s=st(phone),live=s.status?.active,w=work(phone);
 let h=`<div class="pu pu-in">${hero('Rides around Platdo City')}`;if(live)h+=`<button type="button" class="pu-live" data-phone="puRide"><span class="pu-dot"></span><span><b>${esc(stateLine(s.status).title)}</b><small>${esc(stateLine(s.status).sub)}</small></span><span class="pu-chev">›</span></button>`;
 h+=`<div class="pu-modes"><button type="button" class="pu-mode" data-phone="puMode" data-value="order"><i>${WICON.ride}</i><span><b>Order a Ride</b><small>A Puper driver takes you anywhere in the city</small></span><span class="pu-chev">›</span></button><button type="button" class="pu-mode dark" data-phone="puMode" data-value="drive"><i>${WICON.wheel}</i><span><b>Drive for Puper</b><small>${w?.job?esc(PHASE[w.job.phase]||'On a ride'):w?.req?'New ride request!':w?.online?'You are online':'Earn money driving passengers'}</small></span>${w?.online||w?.job?'<em class="pu-on">Online</em>':''}<span class="pu-chev">›</span></button></div>`;
 const list=(P()?.DRIVERS||[]).map(d=>card(d.id)).sort((a,b)=>b.rating-a.rating||b.trips-a.trips);
 h+=`<section class="pu-sec"><h2>Meet the drivers</h2><div class="pu-group">${list.map(driverRow).join('')}</div></section></div>`;return h;}
function orderPage(phone){const s=st(phone),live=s.status?.active;
 let h=`<div class="pu pu-in"><header class="pu-dhead"><div><h1>Order a Ride</h1><p>Choose a car, then where to</p></div></header>`;
 if(live)h+=`<button type="button" class="pu-live" data-phone="puRide"><span class="pu-dot"></span><span><b>${esc(stateLine(s.status).title)}</b><small>${esc(stateLine(s.status).sub)}</small></span><span class="pu-chev">›</span></button>`;
 else h+=`<button type="button" class="pu-where" data-phone="puWhere">${ICON.search}<span>Where to?</span></button>`;
 h+=`<section class="pu-sec"><h2>Choose a ride</h2><div class="pu-cars">${['puper-2','puper-4'].map(id=>carCard(id,s.type===id)).join('')}</div></section></div>`;return h;}
function destPage(phone){const s=st(phone),q=s.search.trim().toLowerCase(),me=simOf(phone)?.player||{x:0,z:0};
 let h=`<div class="pu pu-dest pu-in"><label class="pu-search">${ICON.search}<input type="search" data-pu-search placeholder="Search places" value="${esc(s.search)}" autocomplete="off" spellcheck="false" aria-label="Search places"></label>`;
 h+=`<div class="pu-mapbox"><canvas data-pu-map aria-label="Map: tap to choose where to go"></canvas><div class="pu-zoom"><button type="button" data-phone="puZoom" data-value="in" aria-label="Zoom in">${ICON.plus}</button><button type="button" data-phone="puZoom" data-value="out" aria-label="Zoom out">${ICON.minus}</button><button type="button" data-phone="puZoom" data-value="me" aria-label="Back to you">${ICON.me}</button></div></div>`;
 h+=`<div class="pu-sheet" data-pu-sheet>${destSheet(phone)}</div></div>`;return h;}
function destSheet(phone){const s=st(phone),q=s.search.trim().toLowerCase(),me=simOf(phone)?.player||{x:0,z:0};
 if(q){const hits=places(phone).filter(m=>m.name.toLowerCase().includes(q)).map(m=>({m,d:Math.hypot(m.x-me.x,m.z-me.z)})).sort((a,b)=>a.d-b.d).slice(0,7);
  return hits.length?`<div class="pu-group">${hits.map(({m,d})=>`<button type="button" class="pu-place" data-phone="puPlace" data-value="${esc(m.id)}">${ICON.pin}<span><b>${esc(m.name)}</b><small>${km(d)} away</small></span></button>`).join('')}</div>`:`<p class="pu-hint">No places match "${esc(s.search)}".</p>`;}
 if(s.dest){const d=Math.hypot(s.dest.x-me.x,s.dest.z-me.z);return `<div class="pu-chosen">${ICON.pin}<span><b>${esc(s.dest.name||'Dropped pin')}</b><small>${km(d)} away · ${esc(T_(s.type).name)}</small></span></div>${s.err?`<p class="pu-err" role="alert">${esc(s.err)}</p>`:''}<button type="button" class="pu-btn" data-phone="puQuote"${s.busy?' disabled':''}>${s.busy?'<i class="pu-spin"></i>Finding a route…':'See price'}</button>`;}
 return `<p class="pu-hint">Tap the map where you want to go, or search for a place.</p>`;}
function quotePage(phone){const s=st(phone),q=s.q,t=T_(q.type),none=!q.free;
 return `<div class="pu pu-quote pu-in"><div class="pu-mapbox short"><canvas data-pu-map aria-label="Map with the route"></canvas></div>
 <div class="pu-qcard">${img('c:'+q.type,'pu-qcar',t.name)}<div class="pu-qmain"><b>${esc(t.name)}</b><small>${esc(q.dest.name||'Dropped pin')}</small></div><b class="pu-price">${money(q.price)}</b></div>
 <div class="pu-facts"><span>${ICON.route}${q.km.toFixed(1)} km</span><span>${ICON.clock}About ${q.minutes} min</span><span>${ICON.car}${none?'All drivers busy':'Pickup in about '+q.pickupMin+' min'}</span></div>
 <div class="pu-legs"><span><i class="pu-leg-dot"></i>Pickup: wait at the road where you are</span><span><i class="pu-leg-pin"></i>Drop-off: ${q.dropGap>25?'the nearest road, '+q.dropGap+' m from your pin':'right by your pin'}</span></div>
 ${s.err?`<p class="pu-err" role="alert">${esc(s.err)}</p>`:''}<button type="button" class="pu-btn" data-phone="puOrder"${s.busy?' disabled':''}>${s.busy?'<i class="pu-spin"></i>Ordering…':'Order Puper · '+money(q.price)}</button><small class="pu-fine">${money(q.price)} comes out of your City money once, when you order. Cancel before pickup for all of it back.</small><button type="button" class="pu-ghost" data-phone="puWhere">Change destination</button></div>`;}

function profileBody(c){const mine=RATED[c.id];
 return `<div class="pu-prof">${img('d:'+c.id,'pu-face big',c.name)}<h1>${esc(c.name)}</h1><p class="pu-rate">${stars(c.rating,'big')}<b>${c.rating.toFixed(1)}</b><small>${c.count} reviews</small></p><span class="pu-chip">${esc(c.styleLabel)}</span>
 <div class="pu-group pu-kvs"><div class="pu-kv"><span>Driving since</span><b>${c.since}</b></div><div class="pu-kv"><span>Trips</span><b>${c.trips.toLocaleString('en-US')}</b></div><div class="pu-kv"><span>Car</span><b>Black ${esc(c.carName)}</b></div></div>
 <div class="pu-pcar">${img('c:'+c.car,'pu-car-img',c.carName)}</div><p class="pu-about">${esc(c.about)}</p>
 <section class="pu-sec"><h2>Reviews</h2><div class="pu-reviews">${mine?`<div class="pu-review you"><div>${stars(mine)}<b>You</b><small>This visit</small></div><p>Your rating.</p></div>`:''}${c.reviews.map(r=>`<div class="pu-review"><div>${stars(r.stars)}<b>${esc(r.by)}</b><small>${esc(ago(r.days))}</small></div><p>${esc(r.text)}</p></div>`).join('')}</div></section></div>`;}
function offerPage(phone){const s=st(phone),x=s.status,c=card(x.driver);if(!c)return searchPage(phone);
 return `<div class="pu pu-driver pu-in"><p class="pu-kicker">Driver found · there in about ${x.eta} min</p>${profileBody(c)}<div class="pu-bar">${s.err?`<p class="pu-err" role="alert">${esc(s.err)}</p>`:''}<div class="pu-two"><button type="button" class="pu-ghost" data-phone="puDecline"${s.busy?' disabled':''}>Decline Driver</button><button type="button" class="pu-btn" data-phone="puConfirm"${s.busy?' disabled':''}>${s.busy?'<i class="pu-spin"></i>One moment…':'Confirm Driver'}</button></div><small class="pu-fine">You have paid ${money(x.price)}. Declining is free and finds you another driver.</small><button type="button" class="pu-link" data-phone="puCancel"${s.busy?' disabled':''}>Cancel ride · ${money(x.price)} back</button></div></div>`;}
function searchPage(phone){const s=st(phone),x=s.status,t=T_(x.type).name,long=x.searching>12,w=LOOK()?.WORD;
 return `<div class="pu pu-searching pu-in"><div class="pu-radar"><i></i><i></i><i></i><span>${w?`<img src="${w}" alt="">`:'puper'}</span></div><h1>${long?'All drivers are busy':'Finding your driver'}</h1>
 <p>${long?'Every '+esc(t)+' driver is on a ride right now. Puper keeps looking and tells you the moment one is free.':x.declined?'Looking for another '+esc(t)+' driver near you…':'Looking for a free '+esc(t)+' driver near you…'}</p>
 <div class="pu-group pu-kvs"><div class="pu-kv"><span>Paid</span><b>${money(x.price)}</b></div><div class="pu-kv"><span>To</span><b>${esc(x.dest?.name||'Dropped pin')}</b></div></div>
 ${s.err?`<p class="pu-err" role="alert">${esc(s.err)}</p>`:''}<button type="button" class="pu-ghost danger" data-phone="puCancel"${s.busy?' disabled':''}>Cancel ride · ${money(x.price)} back</button></div>`;}

function profilePage(phone){const c=card(st(phone).profile);return c?`<div class="pu pu-in">${profileBody(c)}</div>`:home(phone);}
function stateLine(x){const f=first(x.driver),t=T_(x.type).name;
 if(x.state==='searching')return{title:'Finding your driver',sub:'Looking for a free '+t+'.'};
 if(x.state==='offer')return{title:'Driver found',sub:f+' can be there in about '+x.eta+' min. Confirm or decline.'};
 if(x.state==='toPickup')return x.confirmed?{title:'Driver confirmed',sub:f+' is on the way to you.'}:x.left<160?{title:f+' is arriving',sub:km(x.left)+' away. Wait at the white marker.'}:{title:f+' is on the way',sub:x.eta+' min · '+km(x.left)+' away'};
 if(x.state==='waiting')return{title:f+' has arrived',sub:'Look for the black '+t+' with the marker over it. Get in any door.'};
 if(x.state==='riding')return{title:'On the way'+(x.dest?.name?' to '+x.dest.name:''),sub:'About '+x.eta+' min · '+km(x.left)+' left'};
 if(x.state==='arrived')return{title:'You have arrived',sub:'Get out when you are ready.'};return{title:'Puper',sub:''};}

function ridePage(phone){const s=st(phone),x=s.status;if(!x||!x.active)return donePage(phone);if(x.state==='searching')return searchPage(phone);if(x.state==='offer')return offerPage(phone);const c=card(x.driver),L=stateLine(x),pre=x.state==='toPickup'||x.state==='waiting';
 return `<div class="pu pu-ride pu-in"><div class="pu-mapbox"><canvas data-pu-map aria-label="Map with your ride"></canvas></div>
 <div class="pu-status"><span class="pu-dot"></span><div><b data-pu-title>${esc(L.title)}</b><small data-pu-sub>${esc(L.sub)}</small></div></div>
 ${c?`<button type="button" class="pu-drow" data-phone="puProfile" data-value="${esc(c.id)}">${img('d:'+c.id,'pu-face',c.name)}<span class="pu-drow-main"><b>${esc(c.name)}</b><small>${stars(c.rating)} ${c.rating.toFixed(1)} · ${esc(c.carName.replace('Puper ',''))}</small></span><b class="pu-paid">${money(x.price)}</b></button>`:''}
 ${s.err?`<p class="pu-err" role="alert">${esc(s.err)}</p>`:''}${pre?`<button type="button" class="pu-ghost danger" data-phone="puCancel"${s.busy?' disabled':''}>Cancel ride · ${money(x.price)} back</button>`:''}</div>`;}
function donePage(phone){const s=st(phone),x=s.status||{},c=card(x.driver),ok=x.state==='done'||x.state==='arrived',mine=RATED[x.driver]||0;
 const title=ok?'Thanks for riding!':x.state==='failed'?'Your driver could not make it':'Ride cancelled',sub=x.refunded?money(x.refunded)+' is back in your wallet.':ok?(x.dest?.name?'You rode to '+x.dest.name+'.':'You have arrived.'):x.note||'';
 return `<div class="pu pu-done pu-in"><div class="pu-badge ${ok?'':'off'}">${ok?ICON.check:ICON.x}</div><h1>${esc(title)}</h1><p>${esc(sub)}</p>
 ${c?`<div class="pu-group pu-kvs"><div class="pu-kv"><span>Driver</span><b>${esc(c.name)}</b></div><div class="pu-kv"><span>Car</span><b>${esc(c.carName)}</b></div><div class="pu-kv"><span>Paid</span><b>${money((x.price||0)-(x.refunded||0))}</b></div></div>`:''}
 ${ok&&c?`<p class="pu-ask">How was your ride with ${esc(c.first)}?</p><div class="pu-rater">${[1,2,3,4,5].map(i=>`<button type="button" data-phone="puRate" data-value="${i}" class="${mine>=i?'on':''}" aria-label="${i} star${i>1?'s':''}">${STAR}</button>`).join('')}</div>${mine?`<small class="pu-fine">Thanks! You gave ${esc(c.first)} ${mine} star${mine>1?'s':''}.</small>`:''}`:''}
 <button type="button" class="pu-btn" data-phone="puDone">Done</button></div>`;}
function render(phone){const s=st(phone);style();
 if(s.view==='quote'&&!s.q)s.view='dest';if(s.view==='driver')s.view='ride';
 const body=s.view==='order'?orderPage(phone):s.view==='drive'?drivePage(phone):s.view==='dest'?destPage(phone):s.view==='quote'?quotePage(phone):s.view==='profile'?profilePage(phone):s.view==='ride'?ridePage(phone):s.view==='done'?donePage(phone):home(phone);
 phone.shell(body,'Puper');after(phone);}
// ---- the map ---------------------------------------------------------------------------------------------------------
function mapView(phone){const s=st(phone),me=simOf(phone)?.player||{x:0,z:0};if(!s.map)s.map={c:{x:me.x,z:me.z},s:.32};return s.map;}
function fit(phone,pts){const s=st(phone),box=phone.ctx?.container?.querySelector('[data-pu-map]');if(!box||!pts.length)return;const W=box.clientWidth||300,H=box.clientHeight||300;let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;for(const p of pts){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z);}
 const sc=Math.min((W-56)/Math.max(60,x1-x0),(H-56)/Math.max(60,z1-z0));s.map={c:{x:(x0+x1)/2,z:(z0+z1)/2},s:Math.max(.08,Math.min(1.6,sc))};}
function drawMap(phone){const s=st(phone),cv=phone.ctx?.container?.querySelector('[data-pu-map]'),sim=simOf(phone),M=root.CityWorldMap;if(!cv||!sim||!M)return;const W=cv.clientWidth,H=cv.clientHeight;if(!W||!H)return;const k=Math.min(2,root.devicePixelRatio||1);
 if(cv.width!==Math.round(W*k)||cv.height!==Math.round(H*k)){cv.width=Math.round(W*k);cv.height=Math.round(H*k);}const v=mapView(phone);
 try{M.draw(cv,sim.world,{center:v.c,scale:v.s*k,pixelRatio:k,player:sim.player,hidden:s.view==='dest'?null:quiet(sim)});}catch(_){return;}
 const c=cv.getContext('2d'),t=M.transform({width:W,height:H},v.c,v.s),Px=p=>t.worldToPixel(p);c.setTransform(k,0,0,k,0,0);
 const route=s.view==='quote'&&s.q?s.q.route.map(([x,z])=>({x,z})):s.view==='ride'&&s.status?.active?rideLine(phone):null;
 if(route&&route.length>1){c.lineCap='round';c.lineJoin='round';for(const[w,col]of[[7,'rgba(255,255,255,.95)'],[4,'#111']]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();route.forEach((p,i)=>{const q=Px(p);i?c.lineTo(q.x,q.y):c.moveTo(q.x,q.y);});c.stroke();}}
 const x=s.status,pre=s.view==='ride'&&x?.active&&['toPickup','waiting','offer','searching'].includes(x.state),pick=s.view==='quote'?s.q?.pickup:pre?x.pickup:null;if(pick)dotAt(c,Px(pick));
 const dest=s.view==='ride'?(x?.drop||x?.dest):s.view==='quote'?(s.q?.drop||s.q?.dest):s.dest;if(dest)pinAt(c,Px(dest));
 if(s.view==='ride'&&s.status?.car)carAt(c,Px(s.status.car),s.status.car.yaw||0);}
/* V18.2: route maps without the place badges, so the route stands out */let QUIET=null;function quiet(sim){if(QUIET&&QUIET.w===sim.world)return QUIET.set;let L=[];try{L=root.CityWorldMap.landmarks(sim.world)||[];}catch(_){}QUIET={w:sim.world,set:new Set(L.map(m=>m.type))};return QUIET.set;}
function rideLine(phone){const s=st(phone),x=s.status;if(!x?.car)return null;const goal=x.state==='riding'?x.dest:x.pickup;return goal?[x.car,goal]:null;}
function pinAt(c,q){c.save();c.translate(q.x,q.y);c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(0,1,6,2.4,0,0,Math.PI*2);c.fill();c.fillStyle='#111';c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-9,-12,-9,-24,0,-24);c.bezierCurveTo(9,-24,9,-12,0,0);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(0,-16.5,3.6,0,Math.PI*2);c.fill();c.restore();}
function dotAt(c,q){c.save();c.translate(q.x,q.y);c.fillStyle='#fff';c.beginPath();c.arc(0,0,8,0,Math.PI*2);c.fill();c.fillStyle='#111';c.beginPath();c.arc(0,0,5,0,Math.PI*2);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(0,0,2,0,Math.PI*2);c.fill();c.restore();}
function carAt(c,q,yaw){c.save();c.translate(q.x,q.y);c.fillStyle='#fff';c.beginPath();c.arc(0,0,12,0,Math.PI*2);c.fill();c.strokeStyle='rgba(0,0,0,.18)';c.lineWidth=1;c.stroke();c.rotate(Math.PI-yaw);c.fillStyle='#111';c.beginPath();c.roundRect?c.roundRect(-4.5,-8,9,16,3):c.rect(-4.5,-8,9,16);c.fill();c.fillStyle='#8fd3ff';c.fillRect(-3.4,-5,6.8,3);c.restore();}
function wireMap(phone){const s=st(phone),cv=phone.ctx?.container?.querySelector('[data-pu-map]');if(!cv||cv._pu)return;cv._pu=true;const M=root.CityWorldMap;let down=null;
 cv.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY,moved:false,c:{...mapView(phone).c}};try{cv.setPointerCapture(e.pointerId);}catch(_){}e.preventDefault();});
 cv.addEventListener('pointermove',e=>{if(!down)return;const dx=e.clientX-down.x,dy=e.clientY-down.y;if(!down.moved&&Math.hypot(dx,dy)<5)return;down.moved=true;const v=mapView(phone);v.c={x:down.c.x-dx/v.s,z:down.c.z-dy/v.s};drawMap(phone);});
 const up=e=>{if(!down)return;const tap=!down.moved;down=null;if(!tap||s.view!=='dest'||!M)return;const r=cv.getBoundingClientRect(),v=mapView(phone),t=M.transform({width:r.width,height:r.height},v.c,v.s),p=t.pixelToWorld({x:e.clientX-r.left,y:e.clientY-r.top}),sim=simOf(phone);
  let hit=null;try{hit=M.pick(sim.world,p,v.s);}catch(_){}const near=hit?null:nearest(phone,p,120);s.dest=hit?{x:hit.x,z:hit.z,name:hit.name}:{x:p.x,z:p.z,name:near?'Near '+near.name:'Dropped pin'};s.err='';s.search='';const sh=phone.ctx?.container?.querySelector('[data-pu-sheet]');if(sh){sh.innerHTML=destSheet(phone);wire(phone,sh);}const inp=phone.ctx?.container?.querySelector('[data-pu-search]');if(inp)inp.value='';drawMap(phone);};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',()=>{down=null;});
 cv.addEventListener('wheel',e=>{e.preventDefault();e.stopPropagation();const v=mapView(phone);v.s=Math.max(.08,Math.min(2.4,v.s*(e.deltaY<0?1.2:1/1.2)));drawMap(phone);},{passive:false});}
function wire(phone,el){if(!el)return;el.querySelectorAll('[data-phone]').forEach(b=>b.onclick=e=>{e.preventDefault();e.stopPropagation();if(!b.disabled)phone.action(b.dataset.phone,b.dataset.value,b);});}
function after(phone){const s=st(phone),box=phone.ctx?.container;if(!box)return;const input=box.querySelector('[data-pu-search]');
 if(input){input.addEventListener('input',()=>{s.search=input.value.slice(0,40);const sh=box.querySelector('[data-pu-sheet]');if(sh){sh.innerHTML=destSheet(phone);wire(phone,sh);}});input.addEventListener('keydown',e=>e.stopPropagation());}
 if(box.querySelector('[data-pu-reqmap]'))setTimeout(()=>drawReqMap(phone),0);
 if(box.querySelector('[data-pu-map]')){if(s.view==='quote'&&s.q&&!s.q._fit){s.q._fit=true;setTimeout(()=>{fit(phone,s.q.route.map(([x,z])=>({x,z})));drawMap(phone);},0);}
  else if(s.view==='ride'&&s.status?.active&&!s._fitRide){s._fitRide=true;setTimeout(()=>{fitRide(phone);drawMap(phone);},0);}
  wireMap(phone);setTimeout(()=>drawMap(phone),0);}}
function fitRide(phone){const x=st(phone).status;if(!x)return;const me=simOf(phone)?.player,pts=[x.car,x.state==='riding'||x.state==='arrived'?(x.drop||x.dest):x.pickup,x.state==='riding'?null:me].filter(Boolean);fit(phone,pts);}
// ---- V18.2: Drive for Puper ----------------------------------------------------------------------------------------
/* your work as a driver: alone straight from the game, online from the room host's update for you (asked for when needed) */
function work(phone){const s=simOf(phone);if(!s)return null;if(online(phone))return s.onlinePuper?.work||st(phone).workCache||null;return P()?.workView?.(s,'player',s.player,s.profile?.owned)||null;}
async function workCall(phone,op){const s=simOf(phone),Pm=P();if(online(phone)){const r=await net().action('cityTool',{tool:'puper',op});if(r?.work)st(phone).workCache=r.work;if(Number.isFinite(r?.wallet)&&s?.profile)s.profile.wallet=r.wallet;return r||{ok:false,message:'No answer.'};}
 if(!Pm||!s)return{ok:false,message:'Puper is not ready.'};const k='player',o=s.profile?.owned;
 if(op==='workCheck')return{ok:true,work:Pm.workView(s,k,s.player,o)};if(op==='workOnline')return Pm.workOnline(s,s.player,k,o);if(op==='workOffline')return Pm.workOffline(s,k);
 if(op==='workAccept')return Pm.workAccept(s,s.player,k,o);if(op==='workDecline')return Pm.workDecline(s,k);if(op==='workCancel')return Pm.workCancel(s,k);return{ok:false,message:'Unknown request.'};}
const PHASE={toPickup:'Heading to pickup',boarding:'Waiting for passengers',toDest:'Trip in progress',dropping:'Dropping off'};
const HINT={toPickup:'Follow the GPS to the yellow ring at the pickup, drive into it and stop.',boarding:'Stay stopped while your passengers get in.',toDest:'Follow the GPS to the yellow ring at the drop-off, drive into it and stop.',dropping:'Stay stopped while your passengers get out.'};
const WICON={wheel:svg('M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18ZM12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3.6 10.5l6-.9M14.4 9.6l6 .9M12 14.5V21'),ride:svg('M4 16v-3l2-5h12l2 5v3M4 16h16v2H4zM12 3v3M9.5 4.5 12 6l2.5-1.5'),people:svg('M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM3 20c0-3.3 2.7-5 6-5s6 1.7 6 5M16 11a2.5 2.5 0 1 0 0-5M21 20c0-2.6-1.6-4.2-4-4.8'),flag:svg('M5 21V4M5 4h11l-2 4 2 4H5')};
function reqCard(phone,q){const s=st(phone);if(s.reqSeen?.id!==q.id)s.reqSeen={id:q.id,left:q.left??20,at:Date.now()};const left=Math.max(0,Math.round(s.reqSeen.left-(Date.now()-s.reqSeen.at)/1000));
 return `<div class="pu-req pu-in" data-pu-req="${esc(q.id)}"><div class="pu-req-top"><b>New ride request</b><span class="pu-req-left" data-pu-left>${left}s</span></div><div class="pu-req-bar"><i style="animation-duration:${left}s"></i></div>
 <div class="pu-req-map"><canvas data-pu-reqmap aria-label="Map: you, the pickup, the drop-off and the route"></canvas></div>
 <div class="pu-req-grid"><div><small>Pickup</small><b>${q.pickKm.toFixed(1)} km away</b></div><div><small>Passengers</small><b>${q.n}</b></div><div><small>Trip</small><b>${q.tripKm.toFixed(1)} km</b></div><div><small>Time</small><b>About ${q.tripMin} min</b></div></div>
 <p class="pu-req-route">From <b>${esc(q.from?.name||'a pickup')}</b> to <b>${esc(q.to?.name||'a drop-off')}</b></p>
 <div class="pu-req-btns"><button type="button" class="pu-ghost" data-phone="puWorkDecline"${s.busy?' disabled':''}>Decline</button><button type="button" class="pu-accept" data-phone="puWorkAccept"${s.busy?' disabled':''}><b>ACCEPT</b><span>+${money(q.earn)}</span></button></div></div>`;}
function jobCard(phone,j){const t=PHASE[j.phase]||'Your ride',k=j.phase==='boarding'?' ('+j.seated+' of '+j.n+' in)':j.phase==='dropping'?' ('+j.out+' of '+j.n+' out)':'';
 return `<div class="pu-jobcard pu-in"><span class="pu-phase"><span class="pu-dot"></span>${esc(t+k)}</span><p class="pu-req-route">From <b>${esc(j.from?.name||'')}</b> to <b>${esc(j.to?.name||'')}</b></p>
 <div class="pu-req-grid"><div><small>Passengers</small><b>${j.n}</b></div><div><small>${j.phase==='toDest'||j.phase==='dropping'?'To the drop-off':'To the pickup'}</small><b>${j.left==null?'—':km(j.left)}</b></div><div><small>Destination</small><b>${esc(j.to?.name||'')}</b></div><div><small>You earn</small><b class="pu-earn">+${money(j.earn)}</b></div></div>
 <p class="pu-hint">${esc(HINT[j.phase]||'')}</p><button type="button" class="pu-link" data-phone="puWorkCancel"${st(phone).busy?' disabled':''}>Cancel ride (no pay)</button></div>`;}
function drivePage(phone){const s=st(phone),w=work(phone)||{online:false,earned:0,done:0},c=w.check,on=!!w.online;
 /* V18.2: a ride request fills the page (its buttons in view without scrolling) */let h=w.req?`<div class="pu pu-drive pu-in">`:`<div class="pu pu-drive pu-in"><header class="pu-dhead"><div><h1>Drive for Puper</h1><p>Pick up passengers in your Puper 4-Seater</p></div><span class="pu-pill ${on?'on':''}">${on?'Online':'Offline'}</span></header>`;
 if(w.last)h+=`<div class="pu-last ${w.last.ok?'ok':''}"><b>${w.last.ok?'Trip completed':'Ride ended'}</b><span>${esc(w.last.ok?'+'+money(w.last.earn):w.last.message||'')}</span></div>`;
 if(w.req)h+=reqCard(phone,w.req);
 else if(w.job)h+=jobCard(phone,w.job);
 else{h+=`<div class="pu-status"><span class="pu-dot ${on?'':'off'}"></span><div><b>${on?'You’re online':'You’re offline'}</b><small>${on?'Searching for passengers… Drive anywhere; Puper tells you when someone needs a ride.':'Go online to get ride requests from people around the city.'}</small></div></div>`;
  if(c)h+=`<section class="pu-sec"><h2>To drive for Puper</h2><div class="pu-group">${c.items.map(i=>`<div class="pu-need ${i.ok?'ok':''}"><i>${i.ok?ICON.check:ICON.x}</i><span>${esc(i.text)}</span></div>`).join('')}</div></section>`;
  if(on)h+=`<button type="button" class="pu-ghost" data-phone="puWorkOffline"${s.busy?' disabled':''}>Go Offline</button>`;
  else h+=`<button type="button" class="pu-btn" data-phone="puWorkOnline"${s.busy||c&&!c.ok?' disabled':''}>Go Online</button>`;
  if(c&&!c.items.find(i=>i.id==='own')?.ok)h+=`<button type="button" class="pu-ghost" data-phone="puMetro">Show Metro Motors on the map</button><p class="pu-fine">The Puper 4-Seater is sold at Metro Motors. Puper and LINK cannot sell it.</p>`;}
 if(s.err)h+=`<p class="pu-err" role="alert">${esc(s.err)}</p>`;
 if(w.done)h+=`<p class="pu-fine">This visit: ${money(w.earned)} from ${w.done} ride${w.done===1?'':'s'}.</p>`;
 return h+'</div>';}
/* the request's square map: where you are, the pickup, the drop-off, the drive to the pickup (grey) and the trip (black) */
function drawReqMap(phone){const cv=phone.ctx?.container?.querySelector('[data-pu-reqmap]'),w=work(phone),q=w?.req,sim=simOf(phone),M=root.CityWorldMap;if(!cv||!q||!sim||!M)return;const W=cv.clientWidth,H=cv.clientHeight;if(!W||!H)return;const k=Math.min(2,root.devicePixelRatio||1);
 if(cv.width!==Math.round(W*k)){cv.width=Math.round(W*k);cv.height=Math.round(H*k);}const pts=[sim.player,q.pickup,q.drop,...(q.leg||[]).map(([x,z])=>({x,z})),...(q.trip||[]).map(([x,z])=>({x,z}))];let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;for(const p of pts){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);z0=Math.min(z0,p.z);z1=Math.max(z1,p.z);}
 const sc=Math.max(.06,Math.min(1.4,Math.min((W-40)/Math.max(60,x1-x0),(H-40)/Math.max(60,z1-z0)))),c0={x:(x0+x1)/2,z:(z0+z1)/2};try{M.draw(cv,sim.world,{center:c0,scale:sc*k,pixelRatio:k,player:sim.player,hidden:quiet(sim)});}catch(_){return;}
 const c=cv.getContext('2d'),t=M.transform({width:W,height:H},c0,sc),Px=p=>t.worldToPixel(p);c.setTransform(k,0,0,k,0,0);c.lineCap='round';c.lineJoin='round';
 const line=(list,w,col,dash)=>{if(!list||list.length<2)return;c.setLineDash(dash||[]);c.strokeStyle=col;c.lineWidth=w;c.beginPath();list.forEach(([x,z],i)=>{const p=Px({x,z});i?c.lineTo(p.x,p.y):c.moveTo(p.x,p.y);});c.stroke();c.setLineDash([]);};
 line(q.leg,6,'rgba(255,255,255,.9)');line(q.leg,3,'#6b6f76',[6,6]);line(q.trip,7,'rgba(255,255,255,.95)');line(q.trip,4,'#111');dotAt(c,Px(q.pickup));pinAt(c,Px(q.drop));}
/* the place the GPS takes you while you drive for Puper */
function jobPoint(){const ph=C()?.phone,s=C()?.sim;if(!s)return null;const w=s.onlineRoom?s.onlinePuper?.work:P()?.workView?.(s,'player');const j=w?.job;if(!j)return null;const p=j.phase==='toDest'||j.phase==='dropping'?j.drop:j.pickup;return p?{x:p.x,y:p.y,z:p.z,label:'Puper'}:null;}
// ---- what the buttons do --------------------------------------------------------------------------------------------
async function refresh(phone){const s=st(phone);try{const r=await call(phone,'status');if(r&&typeof r==='object'){const was=s.status;s.status=r;s.lastStatusAt=Date.now();
  if(r.id&&!r.active&&s.ack!==r.id&&(s.view==='ride'||s.view==='home')){s.view='done';return true;}
  if(r.active&&(s.view==='home'&&!was?.active))return true;
  if(was?.state!==r.state)return true;}}catch(_){}return false;}
async function action(phone,a,value){const s=st(phone);
 if(a==='puType'){if(P()?.TYPES?.[value])s.type=value;}
 else if(a==='puMode'){s.view=value==='drive'?'drive':'order';s.err='';if(value==='drive'){const r=await workCall(phone,'workCheck').catch(()=>null);if(r?.work&&online(phone))s.workCache=r.work;}}
 else if(['puWorkOnline','puWorkOffline','puWorkAccept','puWorkDecline','puWorkCancel'].includes(a)){if(s.busy)return;s.busy=true;s.err='';phone.render();const op='work'+a.slice(6);let r;try{r=await workCall(phone,op);}catch(e){r={ok:false,message:plain(e)};}s.busy=false;if(!r?.ok)s.err=r?.message||'That did not work.';else if(r.message&&op==='workOffline')s.err='';}
 else if(a==='puMetro'){const m=places(phone).find(x=>/metro motors/i.test(x.name||''));if(m){phone.ctx?.waypoint?.({x:m.x,z:m.z});s.err='';phone.notify?.('Puper','Metro Motors is marked on your map.');}else s.err='Metro Motors could not be found on the map.';}
 else if(a==='puWhere'){if(s.status?.active){s.view='ride';}else{s.view='dest';s.err='';s.q=null;}}
 else if(a==='puRide'){s.view='ride';s._fitRide=false;}
 else if(a==='puZoom'){const v=mapView(phone),me=simOf(phone)?.player;if(value==='in')v.s=Math.min(2.4,v.s*1.4);else if(value==='out')v.s=Math.max(.08,v.s/1.4);else if(me)v.c={x:me.x,z:me.z};drawMap(phone);return;}
 else if(a==='puPlace'){const m=places(phone).find(x=>x.id===value);if(m){s.dest={x:m.x,z:m.z,name:m.name};s.search='';s.err='';const v=mapView(phone);v.c={x:m.x,z:m.z};}}
 else if(a==='puQuote'){if(!s.dest||s.busy)return;s.busy=true;s.err='';phone.render();let r;try{r=await call(phone,'quote',{type:s.type,dest:s.dest});}catch(e){r={ok:false,message:plain(e)};}s.busy=false;
  if(r?.ok){s.q=r;s.excl=[];s.view='quote';}else s.err=r?.message||'No price yet.';}
 else if(a==='puOrder'){if(!s.q||s.busy)return;s.busy=true;s.err='';phone.render();let r;try{r=await call(phone,'order',{type:s.q.type,dest:s.q.dest,price:s.q.price});}catch(e){r={ok:false,message:plain(e)};}s.busy=false;
  if(r?.ok){s.status=r.status;s.lastStatusAt=Date.now();s.view='ride';s._fitRide=false;s.q=null;}else{s.err=r?.message||'The ride was not ordered.';if(r?.quote){s.q={...r.quote,_fit:true};}}}
 else if(a==='puConfirm'||a==='puDecline'){if(s.busy||s.status?.state!=='offer')return;s.busy=true;s.err='';phone.render();let r;try{r=await call(phone,a==='puConfirm'?'confirm':'decline');}catch(e){r={ok:false,message:plain(e)};}s.busy=false;
  if(r?.status){s.status=r.status;s.lastStatusAt=Date.now();s._fitRide=false;}if(!r?.ok)s.err=r?.message||'That did not work.';}
 else if(a==='puCancel'){if(s.busy)return;s.busy=true;s.err='';phone.render();let r;try{r=await call(phone,'cancel');}catch(e){r={ok:false,message:plain(e)};}s.busy=false;if(!r?.ok)s.err=r?.message||'Not cancelled.';await refresh(phone);if(s.status&&!s.status.active)s.view='done';}
 else if(a==='puProfile'){s.back=s.view;s.profile=value;s.view='profile';}
 else if(a==='puRate'){const n=Math.max(1,Math.min(5,Number(value)||0));if(s.status?.driver)RATED[s.status.driver]=n;}
 else if(a==='puDone'){s.ack=s.status?.id||s.ack;s.view='home';s.status=s.status?.active?s.status:null;}
 phone.render();}
// ---- the phone ------------------------------------------------------------------------------------------------------
const baseRender=Phone.prototype.render;Phone.prototype.render=function(){if(this.active&&this.page==='puper'){try{render(this);}catch(e){this.fail?.(e);}return;}return baseRender.call(this);};
const baseAction=Phone.prototype.action;Phone.prototype.action=async function(a,value,button){
 if(typeof a==='string'&&/^pu[A-Z]/.test(a)){try{await action(this,a,value);}catch(e){this.fail?.(e);}return;}
 if(a==='app'&&value==='puper'){const s=st(this);if(!['ride','done'].includes(s.view)||!s.status?.active)s.view=s.status?.active?'ride':'home';s._fitRide=false;refresh(this).then(ch=>{if(ch&&this.active&&this.page==='puper')this.render();});}
 /* the back arrow steps back inside the app; the home bar still goes home */
 if(a==='home'&&this.page==='puper'&&!button?.classList?.contains('os-home-indicator')){const s=st(this);if(s.busy)return;const back={order:'home',drive:'home',dest:'order',quote:'dest',profile:s.back&&s.back!=='profile'?s.back:'home',ride:'home',done:'home'}[s.view];if(back){if(s.view==='done'){s.ack=s.status?.id||s.ack;}s.view=back;this.render();return;}}
 return baseAction.call(this,a,value,button);};
/* while the app is open on a ride: the car and the words keep up (once a second) */
setInterval(()=>{const ph=C()?.phone;if(!ph?.active||ph.page!=='puper')return;const s=st(ph);if(s.busy||s.view!=='drive'&&s.view!=='home')return;const w=work(ph),sig=JSON.stringify([w?.online,w?.req?.id,w?.job?.phase,w?.job?.seated,w?.job?.out,w?.last?.id,w?.check?.ok,s.view==='drive'?w?.job?.left:0]);if(sig!==s.workSig){s.workSig=sig;ph.render();return;}const el=ph.ctx?.container?.querySelector('[data-pu-left]');if(el&&s.reqSeen)el.textContent=Math.max(0,Math.round(s.reqSeen.left-(Date.now()-s.reqSeen.at)/1000))+'s';},700);
/* V18.2: a new ride request (a phone notification) and a finished ride (the money sound), whether or not the app is open */
setInterval(()=>{const C0=C(),s=C0?.sim,ph=C0?.phone;if(!s)return;const w=s.onlineRoom?s.onlinePuper?.work:P()?.workView?.(s,'player');const g=MKW;if(w?.req&&w.req.id!==g.req){g.req=w.req.id;const text='New ride request · +'+money(w.req.earn);if(ph?.notify)ph.notify('Puper',text);else s.emit?.('notice',{message:'Puper: '+text});}
 if(w?.last&&w.last.id!==g.last){g.last=w.last.id;if(w.last.ok)try{C0.audio?.sample?.('cashPickup',1,0);}catch(_){}}},400);
const MKW={req:null,last:null};
setInterval(async()=>{const ph=C()?.phone;if(ph&&(!ph.active||ph.page!=='puper')){const s=ph.puState;if(s&&s.status?.active&&online(ph)&&!s.busy&&Date.now()-(s.lastStatusAt||0)>3000)refresh(ph);return;}if(!ph)return;const s=st(ph);if(s.busy||!(s.view==='ride'||s.view==='home'&&s.status?.active))return;/* online the room host is asked every 1.5 s at most */if(online(ph)&&Date.now()-(s.lastStatusAt||0)<1400)return;const changed=await refresh(ph);if(!ph.active||ph.page!=='puper')return;
 /* V18.1: the search page changes its words once it has looked for a while */const longNow=s.status?.state==='searching'&&s.status.searching>12;if(changed||longNow!==!!s._long){s._long=longNow;ph.render();return;}if(s.view==='ride'&&s.status?.active){const L=stateLine(s.status),box=ph.ctx?.container,t=box?.querySelector('[data-pu-title]'),u=box?.querySelector('[data-pu-sub]');if(t)t.textContent=L.title;if(u)u.textContent=L.sub;drawMap(ph);}},1000);
function style(){if(document.getElementById('pu-style'))return;const el=document.createElement('style');el.id='pu-style';el.textContent=`
#cityRoot .platdo-os .pu{--pu-bg:#f3f3f5;--pu-card:#fff;--pu-text:#111214;--pu-sub:#76777d;--pu-sep:rgba(60,60,67,.13);--pu-fill:rgba(118,118,128,.12);--pu-btn:#000;--pu-btn-text:#fff;--pu-star:#111214;--pu-red:#d70015;--pu-green:#0f8a4f;color:var(--pu-text);font-family:"Segoe UI Variable","Segoe UI",-apple-system,system-ui,sans-serif;display:flex;flex-direction:column;gap:12px;padding:2px 2px 16px;letter-spacing:-.01em}
#cityRoot .platdo-os.os-dark .pu{--pu-bg:#000;--pu-card:#1c1c1e;--pu-text:#f5f5f7;--pu-sub:#8d8d93;--pu-sep:rgba(84,84,88,.55);--pu-fill:rgba(118,118,128,.24);--pu-btn:#fff;--pu-btn-text:#000;--pu-star:#f5f5f7;--pu-red:#ff453a;--pu-green:#30d158}
#cityRoot .platdo-os[data-page="puper"] .os-content{background:var(--pu-page,#f3f3f5)}#cityRoot .platdo-os.os-dark[data-page="puper"] .os-content{--pu-page:#000}
#cityRoot .platdo-os .pu.pu-in{animation:puIn .3s cubic-bezier(.2,.8,.2,1)}@keyframes puIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
#cityRoot .platdo-os .pu .pu-hero{background:#000;color:#fff;border-radius:18px;padding:18px 16px 14px;display:flex;flex-direction:column;align-items:flex-start;gap:6px;box-shadow:0 8px 22px rgba(0,0,0,.18)}
#cityRoot .platdo-os .pu .pu-word{height:34px;width:auto;display:block}#cityRoot .platdo-os .pu .pu-wordtext{font-size:30px;font-weight:800}#cityRoot .platdo-os .pu .pu-hero p{margin:0;font-size:12.5px;color:rgba(255,255,255,.72)}
#cityRoot .platdo-os .pu .pu-where{display:flex;align-items:center;gap:10px;width:100%;padding:14px 16px;border-radius:14px;border:0;background:var(--pu-card);color:var(--pu-text);font:inherit;font-size:17px;font-weight:650;text-align:left;box-shadow:0 1px 0 var(--pu-sep),0 4px 14px rgba(0,0,0,.06);cursor:pointer}
#cityRoot .platdo-os .pu .pu-where svg{width:21px;height:21px;flex:none}#cityRoot .platdo-os .pu .pu-where span{flex:1}
#cityRoot .platdo-os .pu .pu-live{display:flex;align-items:center;gap:12px;width:100%;padding:13px 14px;border-radius:14px;border:0;background:#000;color:#fff;font:inherit;text-align:left;cursor:pointer}#cityRoot .platdo-os .pu .pu-live span:nth-child(2){flex:1;display:flex;flex-direction:column;gap:2px}#cityRoot .platdo-os .pu .pu-live b{font-size:15px}#cityRoot .platdo-os .pu .pu-live small{font-size:12px;color:rgba(255,255,255,.7)}
#cityRoot .platdo-os .pu .pu-dot{width:10px;height:10px;border-radius:50%;background:#30d158;box-shadow:0 0 0 0 rgba(48,209,88,.6);animation:puPulse 1.6s infinite;flex:none}@keyframes puPulse{to{box-shadow:0 0 0 9px rgba(48,209,88,0)}}
#cityRoot .platdo-os .pu .pu-sec h2{margin:4px 4px 8px;font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.04em;color:var(--pu-sub)}
#cityRoot .platdo-os .pu .pu-cars{display:flex;flex-direction:column;gap:8px}
#cityRoot .platdo-os .pu .pu-car{position:relative;display:flex;align-items:center;gap:10px;width:100%;padding:8px 12px 8px 6px;border-radius:14px;border:2px solid transparent;background:var(--pu-card);color:var(--pu-text);font:inherit;text-align:left;cursor:pointer;box-shadow:0 1px 0 var(--pu-sep)}
#cityRoot .platdo-os .pu .pu-car.sel{border-color:var(--pu-text)}#cityRoot .platdo-os .pu .pu-car-img{width:104px;height:58px;object-fit:contain;flex:none;opacity:0;transition:opacity .25s}#cityRoot .platdo-os .pu img.ready{opacity:1}
#cityRoot .platdo-os .pu .pu-car-txt{flex:1;display:flex;flex-direction:column;gap:2px;min-width:0}#cityRoot .platdo-os .pu .pu-car-txt b{font-size:15px}#cityRoot .platdo-os .pu .pu-car-txt small{font-size:12px;color:var(--pu-sub)}
#cityRoot .platdo-os .pu .pu-seats{display:flex;align-items:center;gap:3px;font-size:13px;font-weight:650;color:var(--pu-sub)}#cityRoot .platdo-os .pu .pu-seats svg{width:15px;height:15px}
#cityRoot .platdo-os .pu .pu-tick{position:absolute;top:6px;right:6px;width:18px;height:18px;border-radius:50%;background:var(--pu-text);color:var(--pu-card);display:grid;place-items:center}#cityRoot .platdo-os .pu .pu-tick svg{width:12px;height:12px}
#cityRoot .platdo-os .pu .pu-group{background:var(--pu-card);border-radius:14px;overflow:hidden}
#cityRoot .platdo-os .pu .pu-drow{display:flex;align-items:center;gap:11px;width:100%;padding:9px 12px;border:0;border-bottom:.5px solid var(--pu-sep);background:var(--pu-card);color:var(--pu-text);font:inherit;text-align:left;cursor:pointer}#cityRoot .platdo-os .pu .pu-group .pu-drow:last-child{border-bottom:0}
#cityRoot .platdo-os .pu.pu-ride>.pu-drow{border-radius:14px;border:0}
#cityRoot .platdo-os .pu .pu-face{width:44px;height:44px;border-radius:50%;object-fit:cover;background:#dfe2e6;flex:none;opacity:1}#cityRoot .platdo-os .pu .pu-face.big{width:112px;height:112px;box-shadow:0 6px 18px rgba(0,0,0,.18)}
#cityRoot .platdo-os .pu .pu-drow-main{flex:1;display:flex;flex-direction:column;gap:2px;min-width:0}#cityRoot .platdo-os .pu .pu-drow-main b{font-size:15px}#cityRoot .platdo-os .pu .pu-drow-main small{font-size:12px;color:var(--pu-sub);display:flex;align-items:center;gap:4px}
#cityRoot .platdo-os .pu .pu-chev{color:var(--pu-sub);font-size:20px}#cityRoot .platdo-os .pu .pu-paid{font-size:15px}
#cityRoot .platdo-os .pu .pu-stars{display:inline-flex;gap:1px;vertical-align:-1px}#cityRoot .platdo-os .pu .pu-stars i{width:11px;height:11px;display:block;color:var(--pu-fill)}#cityRoot .platdo-os .pu .pu-stars i.on,#cityRoot .platdo-os .pu .pu-stars i.half{color:var(--pu-star)}#cityRoot .platdo-os .pu .pu-stars i.half{opacity:.55}#cityRoot .platdo-os .pu .pu-stars svg{width:100%;height:100%;fill:currentColor}
#cityRoot .platdo-os .pu .pu-stars.big i{width:17px;height:17px}
#cityRoot .platdo-os .pu .pu-search{display:flex;align-items:center;gap:8px;padding:9px 12px;border-radius:12px;background:var(--pu-card);box-shadow:0 1px 0 var(--pu-sep)}#cityRoot .platdo-os .pu .pu-search svg{width:18px;height:18px;color:var(--pu-sub);flex:none}
#cityRoot .platdo-os .pu .pu-search input{flex:1;border:0;background:transparent;color:var(--pu-text);font:inherit;font-size:15px;outline:none;min-width:0}
#cityRoot .platdo-os .pu .pu-mapbox{position:relative;height:300px;border-radius:16px;overflow:hidden;background:#57b8df;box-shadow:inset 0 0 0 .5px rgba(0,0,0,.12)}#cityRoot .platdo-os .pu .pu-mapbox.short{height:230px}
#cityRoot .platdo-os .pu .pu-mapbox canvas{width:100%;height:100%;display:block;touch-action:none;cursor:crosshair}
#cityRoot .platdo-os .pu .pu-zoom{position:absolute;right:8px;top:8px;display:flex;flex-direction:column;gap:6px}#cityRoot .platdo-os .pu .pu-zoom button{width:34px;height:34px;border-radius:10px;border:0;background:rgba(255,255,255,.94);color:#111;display:grid;place-items:center;box-shadow:0 2px 8px rgba(0,0,0,.18);cursor:pointer;padding:0}#cityRoot .platdo-os .pu .pu-zoom svg{width:18px;height:18px}
#cityRoot .platdo-os .pu .pu-sheet{display:flex;flex-direction:column;gap:10px}
#cityRoot .platdo-os .pu .pu-place,#cityRoot .platdo-os .pu .pu-chosen{display:flex;align-items:center;gap:10px;width:100%;padding:11px 12px;border:0;border-bottom:.5px solid var(--pu-sep);background:var(--pu-card);color:var(--pu-text);font:inherit;text-align:left;cursor:pointer}#cityRoot .platdo-os .pu .pu-chosen{border-radius:14px;border:0;cursor:default}
#cityRoot .platdo-os .pu .pu-place svg,#cityRoot .platdo-os .pu .pu-chosen svg{width:20px;height:20px;flex:none}#cityRoot .platdo-os .pu .pu-place span,#cityRoot .platdo-os .pu .pu-chosen span{display:flex;flex-direction:column;gap:2px;min-width:0}#cityRoot .platdo-os .pu .pu-place b,#cityRoot .platdo-os .pu .pu-chosen b{font-size:14.5px}#cityRoot .platdo-os .pu .pu-place small,#cityRoot .platdo-os .pu .pu-chosen small{font-size:12px;color:var(--pu-sub)}
#cityRoot .platdo-os .pu .pu-hint{margin:2px 4px;font-size:13px;color:var(--pu-sub);text-align:center}
#cityRoot .platdo-os .pu .pu-btn,#cityRoot .platdo-os .pu .pu-ghost{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:48px;border-radius:14px;border:0;font:inherit;font-size:16px;font-weight:700;cursor:pointer;text-align:center}
#cityRoot .platdo-os .pu .pu-btn{background:var(--pu-btn);color:var(--pu-btn-text)}#cityRoot .platdo-os .pu .pu-btn:disabled{opacity:.55;cursor:default}#cityRoot .platdo-os .pu .pu-ghost{background:var(--pu-fill);color:var(--pu-text)}#cityRoot .platdo-os .pu .pu-ghost.danger{color:var(--pu-red)}
#cityRoot .platdo-os .pu .pu-spin{width:16px;height:16px;border-radius:50%;border:2px solid currentColor;border-right-color:transparent;animation:puSpin .7s linear infinite}@keyframes puSpin{to{transform:rotate(1turn)}}
#cityRoot .platdo-os .pu .pu-err{margin:0;padding:10px 12px;border-radius:12px;background:rgba(215,0,21,.08);color:var(--pu-red);font-size:13px;text-align:center}
#cityRoot .platdo-os .pu .pu-qcard{display:flex;align-items:center;gap:10px;padding:8px 14px 8px 6px;border-radius:14px;background:var(--pu-card)}#cityRoot .platdo-os .pu .pu-qcar{width:96px;height:54px;object-fit:contain;opacity:0}#cityRoot .platdo-os .pu .pu-qmain{flex:1;display:flex;flex-direction:column;gap:2px;min-width:0}#cityRoot .platdo-os .pu .pu-qmain small{font-size:12px;color:var(--pu-sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#cityRoot .platdo-os .pu .pu-price{font-size:24px;font-weight:800;letter-spacing:-.02em}
#cityRoot .platdo-os .pu .pu-modes{display:flex;flex-direction:column;gap:10px}#cityRoot .platdo-os .pu .pu-mode{position:relative;display:flex;align-items:center;gap:12px;width:100%;padding:16px 14px;border-radius:16px;border:0;background:var(--pu-card);color:var(--pu-text);font:inherit;text-align:left;cursor:pointer;box-shadow:0 1px 0 var(--pu-sep),0 6px 16px rgba(0,0,0,.07)}#cityRoot .platdo-os .pu .pu-mode.dark{background:#000;color:#fff}#cityRoot .platdo-os.os-dark .pu .pu-mode.dark{background:#fff;color:#000}
#cityRoot .platdo-os .pu .pu-mode i{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;background:var(--pu-fill);flex:none}#cityRoot .platdo-os .pu .pu-mode.dark i{background:rgba(255,255,255,.14)}#cityRoot .platdo-os.os-dark .pu .pu-mode.dark i{background:rgba(0,0,0,.08)}#cityRoot .platdo-os .pu .pu-mode i svg{width:24px;height:24px}#cityRoot .platdo-os .pu .pu-mode>span{flex:1;display:flex;flex-direction:column;gap:3px;min-width:0}#cityRoot .platdo-os .pu .pu-mode b{font-size:17px}#cityRoot .platdo-os .pu .pu-mode small{font-size:12.5px;opacity:.72}#cityRoot .platdo-os .pu .pu-mode .pu-chev{color:inherit;opacity:.6;flex:none}
#cityRoot .platdo-os .pu .pu-on{font-style:normal;font-size:11px;font-weight:800;padding:3px 8px;border-radius:99px;background:#30d158;color:#000}
#cityRoot .platdo-os .pu .pu-dhead{display:flex;align-items:flex-end;justify-content:space-between;gap:8px;padding:2px 2px 0}#cityRoot .platdo-os .pu .pu-dhead h1{margin:0;font-size:26px;font-weight:800;letter-spacing:-.03em}#cityRoot .platdo-os .pu .pu-dhead p{margin:2px 0 0;font-size:12.5px;color:var(--pu-sub)}
#cityRoot .platdo-os .pu .pu-pill{padding:5px 11px;border-radius:99px;background:var(--pu-fill);font-size:12.5px;font-weight:750}#cityRoot .platdo-os .pu .pu-pill.on{background:#30d158;color:#000}#cityRoot .platdo-os .pu .pu-dot.off{background:var(--pu-sub);animation:none;box-shadow:none}
#cityRoot .platdo-os .pu .pu-need{display:flex;align-items:center;gap:10px;padding:11px 14px;border-bottom:.5px solid var(--pu-sep);font-size:14px}#cityRoot .platdo-os .pu .pu-need:last-child{border-bottom:0}#cityRoot .platdo-os .pu .pu-need i{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;background:var(--pu-red);color:#fff;flex:none}#cityRoot .platdo-os .pu .pu-need.ok i{background:var(--pu-green)}#cityRoot .platdo-os .pu .pu-need svg{width:13px;height:13px}
#cityRoot .platdo-os .pu .pu-req,#cityRoot .platdo-os .pu .pu-jobcard{display:flex;flex-direction:column;gap:10px;padding:14px;border-radius:18px;background:var(--pu-card);box-shadow:0 10px 26px rgba(0,0,0,.16)}#cityRoot .platdo-os .pu .pu-req-top{display:flex;align-items:center;justify-content:space-between}#cityRoot .platdo-os .pu .pu-req-top b{font-size:18px;font-weight:800}#cityRoot .platdo-os .pu .pu-req-left{font-weight:750;color:var(--pu-sub)}
#cityRoot .platdo-os .pu .pu-req-bar{height:4px;border-radius:4px;background:var(--pu-fill);overflow:hidden}#cityRoot .platdo-os .pu .pu-req-bar i{display:block;height:100%;background:var(--pu-text);animation:puShrink linear forwards}@keyframes puShrink{from{width:100%}to{width:0}}
#cityRoot .platdo-os .pu .pu-req-map{position:relative;width:100%;aspect-ratio:1/1;border-radius:14px;overflow:hidden;background:#57b8df}#cityRoot .platdo-os .pu .pu-req-map canvas{width:100%;height:100%;display:block}
#cityRoot .platdo-os .pu .pu-req-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}#cityRoot .platdo-os .pu .pu-req-grid>div{display:flex;flex-direction:column;gap:1px;padding:7px 10px;border-radius:12px;background:var(--pu-fill)}#cityRoot .platdo-os .pu .pu-req-grid small{font-size:11.5px;color:var(--pu-sub)}#cityRoot .platdo-os .pu .pu-req-grid b{font-size:15px}#cityRoot .platdo-os .pu .pu-earn{color:var(--pu-green)}
#cityRoot .platdo-os .pu .pu-req-route{margin:0;font-size:13.5px;color:var(--pu-sub)}#cityRoot .platdo-os .pu .pu-req-route b{color:var(--pu-text)}#cityRoot .platdo-os .pu .pu-req-btns{display:flex;gap:8px}#cityRoot .platdo-os .pu .pu-req-btns .pu-ghost{flex:1;min-height:58px}
#cityRoot .platdo-os .pu .pu-accept{flex:1.4;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;min-height:58px;border:0;border-radius:14px;background:#30d158;color:#000;font:inherit;cursor:pointer}#cityRoot .platdo-os .pu .pu-accept b{font-size:16px;letter-spacing:.06em}#cityRoot .platdo-os .pu .pu-accept span{font-size:15px;font-weight:800}#cityRoot .platdo-os .pu .pu-accept:disabled{opacity:.55}
#cityRoot .platdo-os .pu .pu-phase{display:flex;align-items:center;gap:8px;font-size:16px;font-weight:800}#cityRoot .platdo-os .pu .pu-last{display:flex;justify-content:space-between;align-items:center;padding:12px 14px;border-radius:14px;background:var(--pu-card);font-size:14px}#cityRoot .platdo-os .pu .pu-last.ok{background:#30d158;color:#000}#cityRoot .platdo-os .pu .pu-last span{font-weight:800}
#cityRoot .platdo-os .pu .pu-legs{display:flex;flex-direction:column;gap:5px;padding:10px 12px;border-radius:12px;background:var(--pu-card);font-size:12.5px;color:var(--pu-sub)}#cityRoot .platdo-os .pu .pu-legs span{display:flex;align-items:center;gap:8px}#cityRoot .platdo-os .pu .pu-leg-dot{width:12px;height:12px;border-radius:50%;background:var(--pu-text);box-shadow:0 0 0 2px var(--pu-card),0 0 0 3px var(--pu-sub);flex:none}#cityRoot .platdo-os .pu .pu-leg-pin{width:10px;height:12px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:var(--pu-text);flex:none;margin:0 1px}
#cityRoot .platdo-os .pu .pu-link{border:0;background:transparent;color:var(--pu-red);font:inherit;font-size:13.5px;font-weight:650;padding:6px;cursor:pointer;text-align:center}
#cityRoot .platdo-os .pu.pu-searching{align-items:center;text-align:center;padding-top:10px}#cityRoot .platdo-os .pu.pu-searching h1{margin:6px 0 0;font-size:22px;font-weight:800}#cityRoot .platdo-os .pu.pu-searching>p{margin:0 8px;color:var(--pu-sub);font-size:14px;line-height:1.4}
#cityRoot .platdo-os .pu .pu-radar{position:relative;width:170px;height:170px;display:grid;place-items:center;margin:6px 0}#cityRoot .platdo-os .pu .pu-radar i{position:absolute;inset:0;border-radius:50%;border:2px solid var(--pu-text);opacity:0;animation:puRadar 2.4s cubic-bezier(.2,.6,.3,1) infinite}#cityRoot .platdo-os .pu .pu-radar i:nth-child(2){animation-delay:.8s}#cityRoot .platdo-os .pu .pu-radar i:nth-child(3){animation-delay:1.6s}@keyframes puRadar{from{transform:scale(.35);opacity:.7}to{transform:scale(1);opacity:0}}
#cityRoot .platdo-os .pu .pu-radar span{width:84px;height:84px;border-radius:50%;background:#000;display:grid;place-items:center;color:#fff;font-weight:800;box-shadow:0 8px 20px rgba(0,0,0,.25)}#cityRoot .platdo-os .pu .pu-radar img{width:62px;height:auto}
#cityRoot .platdo-os .pu .pu-facts{display:flex;justify-content:center;flex-wrap:wrap;gap:6px 14px;font-size:12.5px;color:var(--pu-sub)}#cityRoot .platdo-os .pu .pu-facts span{display:flex;align-items:center;gap:4px}#cityRoot .platdo-os .pu .pu-facts svg{width:15px;height:15px}
#cityRoot .platdo-os .pu .pu-kicker{margin:0;text-align:center;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:var(--pu-sub)}
#cityRoot .platdo-os .pu .pu-prof{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center}#cityRoot .platdo-os .pu .pu-prof h1{margin:4px 0 0;font-size:24px;font-weight:800;letter-spacing:-.02em}
#cityRoot .platdo-os .pu .pu-rate{margin:0;display:flex;align-items:center;gap:6px}#cityRoot .platdo-os .pu .pu-rate b{font-size:16px}#cityRoot .platdo-os .pu .pu-rate small{font-size:12.5px;color:var(--pu-sub)}
#cityRoot .platdo-os .pu .pu-chip{padding:4px 10px;border-radius:99px;background:var(--pu-fill);font-size:12.5px;font-weight:650}
#cityRoot .platdo-os .pu .pu-kvs{width:100%;text-align:left}#cityRoot .platdo-os .pu .pu-kv{display:flex;justify-content:space-between;gap:10px;padding:10px 14px;border-bottom:.5px solid var(--pu-sep);font-size:14px}#cityRoot .platdo-os .pu .pu-kv:last-child{border-bottom:0}#cityRoot .platdo-os .pu .pu-kv span{color:var(--pu-sub)}
#cityRoot .platdo-os .pu .pu-pcar .pu-car-img{width:200px;height:112px}#cityRoot .platdo-os .pu .pu-about{margin:0 6px;font-size:14px;line-height:1.4;color:var(--pu-text)}
#cityRoot .platdo-os .pu .pu-prof .pu-sec{width:100%;text-align:left}#cityRoot .platdo-os .pu .pu-reviews{display:flex;flex-direction:column;gap:8px}
#cityRoot .platdo-os .pu .pu-review{background:var(--pu-card);border-radius:14px;padding:10px 12px}#cityRoot .platdo-os .pu .pu-review>div{display:flex;align-items:center;gap:6px}#cityRoot .platdo-os .pu .pu-review b{font-size:13px}#cityRoot .platdo-os .pu .pu-review small{margin-left:auto;font-size:11.5px;color:var(--pu-sub)}#cityRoot .platdo-os .pu .pu-review p{margin:5px 0 0;font-size:13.5px;line-height:1.38}#cityRoot .platdo-os .pu .pu-review.you{outline:2px solid var(--pu-text)}
#cityRoot .platdo-os .pu .pu-bar{position:sticky;bottom:0;display:flex;flex-direction:column;gap:8px;padding:10px 2px 4px;background:linear-gradient(transparent,var(--pu-page,#f3f3f5) 22%)}#cityRoot .platdo-os.os-dark .pu .pu-bar{background:linear-gradient(transparent,#000 22%)}
#cityRoot .platdo-os .pu .pu-two{display:flex;gap:8px}#cityRoot .platdo-os .pu .pu-two .pu-ghost{flex:1}#cityRoot .platdo-os .pu .pu-two .pu-btn{flex:2}
#cityRoot .platdo-os .pu .pu-fine{display:block;text-align:center;font-size:11.5px;color:var(--pu-sub)}
#cityRoot .platdo-os .pu .pu-status{display:flex;align-items:center;gap:12px;padding:13px 14px;border-radius:14px;background:var(--pu-card)}#cityRoot .platdo-os .pu .pu-status div{display:flex;flex-direction:column;gap:2px}#cityRoot .platdo-os .pu .pu-status b{font-size:17px;font-weight:750}#cityRoot .platdo-os .pu .pu-status small{font-size:13px;color:var(--pu-sub)}
#cityRoot .platdo-os .pu.pu-done{align-items:center;text-align:center;padding-top:18px}#cityRoot .platdo-os .pu.pu-done h1{margin:4px 0 0;font-size:24px;font-weight:800}#cityRoot .platdo-os .pu.pu-done>p{margin:0;color:var(--pu-sub);font-size:14px}
#cityRoot .platdo-os .pu .pu-badge{width:72px;height:72px;border-radius:50%;background:#000;color:#fff;display:grid;place-items:center;animation:puPop .45s cubic-bezier(.2,1.4,.4,1)}#cityRoot .platdo-os.os-dark .pu .pu-badge{background:#fff;color:#000}#cityRoot .platdo-os .pu .pu-badge.off{background:var(--pu-fill);color:var(--pu-text)}#cityRoot .platdo-os .pu .pu-badge svg{width:36px;height:36px}@keyframes puPop{from{transform:scale(.4);opacity:0}to{transform:none;opacity:1}}
#cityRoot .platdo-os .pu .pu-ask{margin:6px 0 0;font-weight:650}#cityRoot .platdo-os .pu .pu-rater{display:flex;justify-content:center;gap:6px}#cityRoot .platdo-os .pu .pu-rater button{width:40px;height:40px;border:0;background:transparent;color:var(--pu-fill);padding:4px;cursor:pointer}#cityRoot .platdo-os .pu .pu-rater button.on{color:var(--pu-star)}#cityRoot .platdo-os .pu .pu-rater svg{width:100%;height:100%;fill:currentColor}
`;document.head.appendChild(el);}
/* ---- in the City: a white ring where to wait, and a marker over your Puper while it comes and waits ---- */
const MK={g:null,t:0};
function markers(){const C0=C(),S=C0?.scene,sim=C0?.sim,T=root.THREE;if(!S?.scene||!sim||!T)return;
 rings(S,sim,T);
 const ph=C0.phone,x=sim.onlineRoom?(sim.onlinePuper?.ride||ph?.puState?.status||null):(P()?.status?.(sim,'player')||null),want=!!(x&&x.active&&(x.state==='toPickup'||x.state==='waiting'));
 if(!MK.g){if(!want)return;const g=new T.Group();g.name='puper-markers';const white=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.85,side:T.DoubleSide,depthWrite:false}),dark=new T.MeshBasicMaterial({color:0x111214,transparent:true,opacity:.28,side:T.DoubleSide,depthWrite:false});
  const ring=new T.Mesh(new T.RingGeometry(1.55,1.95,56).rotateX(-Math.PI/2),white),disc=new T.Mesh(new T.CircleGeometry(1.55,56).rotateX(-Math.PI/2),dark),beam=new T.Mesh(new T.CylinderGeometry(.07,.07,5,10,1,true),new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.35,side:T.DoubleSide,depthWrite:false}));
  const pin=new T.Group(),cone=new T.Mesh(new T.ConeGeometry(.34,.62,24).rotateX(Math.PI),new T.MeshBasicMaterial({color:0xffffff})),band=new T.Mesh(new T.TorusGeometry(.3,.06,10,28).rotateX(Math.PI/2),new T.MeshBasicMaterial({color:0x111214}));band.position.y=.22;pin.add(cone,band);
  ring.renderOrder=disc.renderOrder=beam.renderOrder=2;g.add(ring,disc,beam,pin);Object.assign(MK,{g,ring,disc,beam,pin});S.scene.add(g);}
 MK.g.visible=want;if(!want)return;MK.t+=1/60;const k=.5+.5*Math.sin(MK.t*4);
 if(x.state==='toPickup'||x.state==='waiting'){const gy=sim.world.groundHeight?.(x.pickup.x,x.pickup.z,(Number.isFinite(x.pickup.y)?x.pickup.y:(sim.player?.y||0))+2);const y=Number.isFinite(gy)?gy:(sim.player?.y||0);
  for(const m of[MK.ring,MK.disc])m.position.set(x.pickup.x,y+.06,x.pickup.z);MK.ring.scale.setScalar(1+.07*k);MK.ring.material.opacity=.5+.4*k;MK.beam.position.set(x.pickup.x,y+2.5,x.pickup.z);
  const here=Math.hypot((sim.player?.x||0)-x.pickup.x,(sim.player?.z||0)-x.pickup.z)<60;MK.ring.visible=MK.disc.visible=MK.beam.visible=x.state==='toPickup'||!here;}
 const v=x.car&&sim.vehicles?.find(c=>c.id===x.car.id);MK.pin.visible=!!v;if(v){MK.pin.position.set(v.x,(v.y||0)+(v.height||1.5)+1.25+.14*Math.sin(MK.t*3),v.z);MK.pin.rotation.y=MK.t*1.5;}}
const RG={g:null,t:0};
function rings(S,sim,T){const p=jobPoint();if(!RG.g){if(!p)return;const g=new T.Group();g.name='puper-rings';const y=new T.MeshBasicMaterial({color:0xffcc1a,transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}),fill=new T.MeshBasicMaterial({color:0xffd23a,transparent:true,opacity:.16,side:T.DoubleSide,depthWrite:false});
  const ring=new T.Mesh(new T.RingGeometry(3.25,3.85,72).rotateX(-Math.PI/2),y),inner=new T.Mesh(new T.RingGeometry(2.55,2.75,72).rotateX(-Math.PI/2),y),disc=new T.Mesh(new T.CircleGeometry(3.25,72).rotateX(-Math.PI/2),fill),beam=new T.Mesh(new T.CylinderGeometry(.35,.35,26,16,1,true),new T.MeshBasicMaterial({color:0xffd23a,transparent:true,opacity:.22,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending}));
  for(const m of[ring,inner,disc,beam])m.renderOrder=3;g.add(ring,inner,disc,beam);Object.assign(RG,{g,ring,inner,disc,beam});S.scene.add(g);}
 RG.g.visible=!!p;if(!p)return;RG.t+=1/60;const k=.5+.5*Math.sin(RG.t*3.4),gy=sim.world.groundHeight?.(p.x,p.z,(Number.isFinite(p.y)?p.y:(sim.player?.y||0))+2),y=Number.isFinite(gy)?gy:(p.y||sim.player?.y||0);
 for(const m of[RG.ring,RG.inner,RG.disc])m.position.set(p.x,y+.07,p.z);RG.ring.scale.setScalar(1+.05*k);RG.inner.scale.setScalar(1-.04*k);RG.ring.material.opacity=.55+.4*k;RG.disc.material.opacity=.1+.1*k;RG.beam.position.set(p.x,y+13,p.z);}
(function loop(){try{markers();}catch(_){}requestAnimationFrame(loop);})();
root.CityPuperApp={render,refresh,state:st,pic,drawMap,markers,jobPoint,work};
})(typeof window!=='undefined'?window:globalThis);
/* PLATDO City: the 25 poops of the underground market, modelled (V18.4). Game only. Cartoon, exaggerated, never
 * realistic: each its own shape, colours and details (speckles, cracks, cheese holes, moss, stars, horns, a crown, glowing
 * cracks, a lava top), about 22 cm tall, standing on y = 0. build(T, id) gives a THREE.Group; some have an animate(t) in
 * userData (the Volcano's lava, the Black Hole's swirl, sparkles, glows). preview(id) draws one into a picture (a data URL)
 * with the game's own renderer, for the paper menu. Everything glowing is a made-up visual joke. */
(function(root){'use strict';
const TAU=Math.PI*2;
function rng(seed){let s=(seed>>>0)||1;return()=>{s^=s<<13;s>>>=0;s^=s>>>17;s^=s<<5;s>>>=0;return s/4294967296;};}
const hash=s=>{let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
let MC=null;
function kit(T){
 const mats=MC||(MC=new Map());
 const mat=(c,o={})=>{const k=c+'|'+JSON.stringify(o);if(mats.has(k))return mats.get(k);const m=new T.MeshStandardMaterial({color:c,roughness:o.r??.42,metalness:o.m??0,emissive:o.e||'#000000',emissiveIntensity:o.ei??0,flatShading:!!o.flat});mats.set(k,m);return m;};
 const G={};
 G.torus=(g,R,r,y,c,o)=>{const m=new T.Mesh(new T.TorusGeometry(R,r,12,28),mat(c,o));m.rotation.x=Math.PI/2;m.position.y=y;g.add(m);return m;};
 G.ball=(g,x,y,z,sx,sy,sz,c,o)=>{const m=new T.Mesh(new T.SphereGeometry(.5,18,14),mat(c,o));m.position.set(x,y,z);m.scale.set(sx,sy,sz);g.add(m);return m;};
 G.cone=(g,x,y,z,r,h,c,o,rx=0,rz=0)=>{const m=new T.Mesh(new T.ConeGeometry(r,h,16),mat(c,o));m.position.set(x,y,z);m.rotation.set(rx,0,rz);g.add(m);return m;};
 G.cyl=(g,x,y,z,r0,r1,h,c,o,seg=20)=>{const m=new T.Mesh(new T.CylinderGeometry(r0,r1,h,seg),mat(c,o));m.position.set(x,y,z);g.add(m);return m;};
 G.box=(g,x,y,z,w,h,d,c,o,ry=0,rx=0,rz=0)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat(c,o));m.position.set(x,y,z);m.rotation.set(rx,ry,rz);g.add(m);return m;};
 /* a classic swirl: n rings getting smaller as they rise, and a soft tip */
 G.swirl=(g,n,R0,c,o={},opt={})=>{let y=0,R=R0;const rings=[];for(let i=0;i<n;i++){const r=R*.42*(opt.fat||1);y+=i?r*1.32:r*.95;const col=Array.isArray(c)?c[i%c.length]:c;rings.push(G.torus(g,R*.62,r,y,col,o));R*=opt.shrink||.76;}const top=y+R*.5;G.ball(g,0,top,0,R*1.15,R*1.4,R*1.15,Array.isArray(c)?c[n%c.length]:c,o);if(opt.tip!==false)G.cone(g,R*.08,top+R*.62,0,R*.42,R*.9,Array.isArray(c)?c[(n+1)%c.length]:c,o,0,-.35);return{top:top+R*1.1,rings};};
 /* spots stuck on a swirl: little balls scattered over its rings */
 G.speckle=(g,rings,n,cols,size,seed,o)=>{const r=rng(seed);for(let i=0;i<n;i++){const ring=rings[Math.floor(r()*rings.length)],R=ring.geometry.parameters.radius,tube=ring.geometry.parameters.tube,a=r()*TAU,v=(r()-.3)*1.6,rad=R+Math.cos(v)*tube*1.02,y=ring.position.y+Math.sin(v)*tube*1.02;G.ball(g,Math.cos(a)*rad,y-size*.5,Math.sin(a)*rad,size,size*.8,size,cols[i%cols.length],o);}};
 /* thin glowing or dark lines over a shape (cracks): little boxes laid on the surface */
 /* thin lines laid round the outside of the rings (streaks, glowing cracks): each a short thin bar along the ring, tilted */
 G.cracks=(g,rings,n,c,o,seed,w=.006)=>{const r=rng(seed);for(let i=0;i<n;i++){const ring=rings[Math.floor(r()*rings.length)],R=ring.geometry.parameters.radius,tube=ring.geometry.parameters.tube,a=r()*TAU,rad=R+tube*.97,y=ring.position.y+(r()-.5)*tube*.5;G.box(g,Math.cos(a)*rad,y,Math.sin(a)*rad,.004,w*.7,.018+r()*.018,c,o,-a,(r()-.5)*1.4,0);}};
 G.eyes=(g,y,z,s=.012,angry=false)=>{for(const e of[-1,1]){G.ball(g,e*s*1.6,y,z,s*2,s*2.2,s*1.2,'#ffffff',{r:.3});G.ball(g,e*s*1.6,y,z+s*.55,s*.9,s*1,s*.6,'#1a1a1a',{r:.3});if(angry)G.box(g,e*s*1.6,y+s*1.5,z+s*.3,s*2.4,s*.5,s*.5,'#1a1a1a',{},0,0,-e*.45);}};
 return{G,mat};}
/* ---- the 25 ---- */
const B={
 'breakfast-burrito'(T,g,K){const{G}=K;const s=G.swirl(g,3,.11,'#7a4a24',{r:.55});G.speckle(g,s.rings,26,['#f08a24','#f5d23a'],.012,1,{r:.5});},
 'backyard-biscuit'(T,g,K){const{G}=K;G.ball(g,0,.03,0,.17,.07,.15,'#8a5a32',{r:.75});G.ball(g,.01,.055,0,.12,.045,.1,'#946238',{r:.75});const r=rng(2);for(let i=0;i<6;i++){const a=r()*TAU,d=.006+r()*.022;G.box(g,Math.cos(a)*d,.0775,Math.sin(a)*d,.0035,.003,.018+r()*.016,'#4a2c14',{r:.9},a);}},
 'classic-clunker'(T,g,K){const{G}=K;const s=G.swirl(g,3,.115,'#6e4020',{r:.18,m:.05});G.eyes(g,s.top*.62,.05);},
 'mud-muffin'(T,g,K){const{G}=K;G.cyl(g,0,.045,0,.075,.06,.09,'#3e2414',{r:.8},24);for(let i=0;i<16;i++){const a=i/16*TAU;G.box(g,Math.cos(a)*.07,.045,Math.sin(a)*.07,.006,.088,.012,'#2e1a0e',{r:.8},-a);}G.ball(g,0,.085,0,.17,.12,.17,'#4a2c18',{r:.6});G.ball(g,.02,.13,.01,.06,.05,.06,'#553420',{r:.6});},
 'bean-bomb'(T,g,K){const{G}=K;G.ball(g,0,0,0,.18,.15,.16,'#6a3e1e',{r:.6});G.ball(g,.01,.09,0,.12,.1,.11,'#6e4020',{r:.6});const r=rng(5);for(let i=0;i<24;i++){const top=i>15,a=r()*TAU,v=(top?.35:.05)+r()*(top?.9:.6),rx=top?.06:.09,ry=top?.05:.075,cy=top?.14:.075;G.ball(g,Math.cos(a)*Math.cos(v)*rx,cy+Math.sin(v)*ry-.012,Math.sin(a)*Math.cos(v)*rx*.95,.03,.018,.019,i%3?'#7a4a26':'#8a5530',{r:.5});}},
 'sewer-surprise'(T,g,K){const{G}=K;const s=G.swirl(g,4,.11,['#6a4422','#6e7034'],{r:.22,m:.05},{shrink:.8});for(let i=0;i<5;i++){const a=i/5*TAU;G.ball(g,Math.cos(a)*.065,.02,Math.sin(a)*.065,.018,.04,.018,'#8aa04a',{r:.15});}},
 'rotten-rollo'(T,g,K){const{G,mat}=K;const m=new T.Mesh(new T.TorusGeometry(.07,.032,12,40,TAU*.86),mat('#6a4a22',{r:.5}));m.rotation.x=Math.PI/2;m.position.y=.034;g.add(m);const up=new T.Mesh(new T.TorusGeometry(.045,.028,12,30,TAU*.8),mat('#6a4a22',{r:.5}));up.rotation.x=Math.PI/2;up.rotation.z=1.2;up.position.y=.085;g.add(up);G.ball(g,.0,.12,0,.05,.05,.05,'#6a4a22',{r:.5});for(let i=0;i<9;i++){const a=i/9*TAU*.86;G.box(g,Math.cos(a)*.07,.034,Math.sin(a)*.07,.012,.066,.068,'#b8c23a',{r:.5},-a);}},
 'cheesequake'(T,g,K){const{G}=K;const s=G.swirl(g,3,.12,'#b8681e',{r:.55},{fat:1.08});const r=rng(8);for(let i=0;i<16;i++){const ring=s.rings[i%3],R=ring.geometry.parameters.radius,tube=ring.geometry.parameters.tube,a=r()*TAU,rad=R+tube*.92;G.ball(g,Math.cos(a)*rad,ring.position.y+(r()-.5)*tube*.6-.008,Math.sin(a)*rad,.022,.022,.012,'#5a3010',{r:.9});}},
 'swamp-log'(T,g,K){const{G}=K;const m=G.cyl(g,0,.04,0,.035,.04,.2,'#3e4a22',{r:.85,flat:true},10);m.rotation.z=Math.PI/2;G.ball(g,.1,.04,0,.07,.075,.08,'#3e4a22',{r:.85,flat:true});G.ball(g,-.1,.04,0,.07,.07,.075,'#3a4620',{r:.85,flat:true});const r=rng(9);for(let i=0;i<20;i++)G.ball(g,(r()-.5)*.2,.065+r()*.02,(r()-.5)*.05,.02,.012,.02,['#5a7a2a','#4a6a22','#6a8a32'][i%3],{r:.95,flat:true});},
 'mustard-monster'(T,g,K){const{G}=K;G.swirl(g,5,.11,'#e6b81e',{r:.3},{shrink:.82});},
 'toxic-twister'(T,g,K){const{G}=K;const s=G.swirl(g,4,.115,['#6a3a1e','#6a2a8a'],{r:.35},{shrink:.8});G.cracks(g,s.rings,14,'#e080ff',{e:'#d050ff',ei:1.4},11,.008);},
 'galactic-turd'(T,g,K){const{G}=K;const s=G.swirl(g,3,.12,'#1a2a6a',{r:.3},{fat:1.05});G.cracks(g,s.rings,10,'#7a4ad0',{e:'#6a3ac0',ei:.6},12,.012);const r=rng(12),stars=[];for(let i=0;i<16;i++){const ring=s.rings[i%3],R=ring.geometry.parameters.radius+ring.geometry.parameters.tube*1.05,a=r()*TAU;const st=new T.Mesh(new T.OctahedronGeometry(.006),K.mat('#ffffff',{e:'#ffffff',ei:1.6}));st.position.set(Math.cos(a)*R,ring.position.y+(r()-.5)*.02,Math.sin(a)*R);g.add(st);stars.push(st);}g.userData.animate=t=>{stars.forEach((s2,i)=>s2.scale.setScalar(.6+.6*Math.abs(Math.sin(t*2+i))));};},
 'glowing-goblin'(T,g,K){const{G}=K;const s=G.swirl(g,3,.115,'#3ec83a',{r:.35});const r=rng(13);for(let i=0;i<9;i++){const ring=s.rings[i%3],R=ring.geometry.parameters.radius+ring.geometry.parameters.tube*.9,a=r()*TAU;G.ball(g,Math.cos(a)*R,ring.position.y-.01,Math.sin(a)*R,.03,.026,.016,'#b8ff6a',{e:'#9aff3a',ei:1.5});}},
 'purple-pile'(T,g,K){const{G}=K;G.swirl(g,5,.105,'#7a3ab8',{r:.12,m:.1},{shrink:.84});},
 'radioactive-ripper'(T,g,K){const{G}=K;const s=G.swirl(g,4,.115,['#2e3034','#3a3c40'],{r:.6},{shrink:.8});G.cracks(g,s.rings,18,'#6aff3a',{e:'#4aff2a',ei:1.8},15,.007);},
 'widowmaker'(T,g,K){const{G}=K;const s=G.swirl(g,4,.115,'#6a1414',{r:.4,flat:true},{shrink:.78});for(let i=0;i<10;i++){const a=i/10*TAU,ring=s.rings[i%4],R=ring.geometry.parameters.radius+ring.geometry.parameters.tube*.8;G.cone(g,Math.cos(a)*R,ring.position.y,Math.sin(a)*R,.012,.03,'#5a1010',{r:.5,flat:true},Math.sin(a)*1.5,-Math.cos(a)*1.5);}},
 'inferno-log'(T,g,K){const{G}=K;const s=G.swirl(g,3,.12,'#2a2624',{r:.8},{fat:1.05});G.cracks(g,s.rings,16,'#ff8a2a',{e:'#ff6a10',ei:2},17,.008);g.userData.animate=t=>{K.mat('#ff8a2a',{e:'#ff6a10',ei:2}).emissiveIntensity=1.5+.6*Math.sin(t*3);};},
 'crimson-clunker'(T,g,K){const{G}=K;G.swirl(g,3,.115,'#8a1020',{r:.22,m:.65});},
 'devils-dumpling'(T,g,K){const{G}=K;const s=G.swirl(g,3,.115,'#7a1616',{r:.35});for(const e of[-1,1])G.cone(g,e*.03,s.top-.005,.005,.011,.04,'#2a0a0a',{r:.4},0,-e*.5);G.eyes(g,s.top*.6,.048,.011,true);},
 'volcano'(T,g,K){const{G,mat}=K;G.cyl(g,0,.08,0,.035,.12,.16,'#5a3a24',{r:.85,flat:true},14);const lava=mat('#ff7a1a',{e:'#ff5a0a',ei:2});const crater=new T.Mesh(new T.CylinderGeometry(.03,.03,.012,14),lava);crater.position.y=.161;g.add(crater);const drips=[];for(let i=0;i<5;i++){const a=i/5*TAU+.3;const d=new T.Mesh(new T.BoxGeometry(.012,.06+i%2*.03,.012),lava);d.position.set(Math.cos(a)*.05,.13-i%2*.015,Math.sin(a)*.05);d.rotation.set(Math.sin(a)*.5,0,-Math.cos(a)*.5);g.add(d);drips.push(d);}g.userData.animate=t=>{lava.emissiveIntensity=1.6+.7*Math.sin(t*2.4);crater.scale.y=1+.3*Math.sin(t*3.1);};},
 'golden-log'(T,g,K){const{G}=K;const s=G.swirl(g,4,.12,'#f4c444',{r:.22,m:.55,e:'#7a5208',ei:.45},{shrink:.8});const sp=[];const r=rng(21);for(let i=0;i<10;i++){const ring=s.rings[i%4],R=ring.geometry.parameters.radius+ring.geometry.parameters.tube*1.05,a=r()*TAU;const m=new T.Mesh(new T.OctahedronGeometry(.007),K.mat('#fffbe0',{e:'#ffffff',ei:2}));m.position.set(Math.cos(a)*R,ring.position.y,Math.sin(a)*R);g.add(m);sp.push(m);}g.userData.animate=t=>sp.forEach((m,i)=>m.scale.setScalar(Math.max(.1,Math.sin(t*3+i*1.7))));},
 'rainbow-ripper'(T,g,K){const{G}=K;G.swirl(g,6,.12,['#e8322a','#f58a1e','#f2d22a','#3ec83a','#2a7ae0','#8a3ae0'],{r:.15},{shrink:.84,fat:.95});},
 'royal-flush'(T,g,K){const{G}=K;const s=G.swirl(g,3,.115,['#6a2a9a','#e8b83a'],{r:.22,m:.25,e:'#2a0a3a',ei:.15});const y=s.top-.012;G.cyl(g,0,y,0,.03,.03,.016,'#f4c444',{r:.25,m:.5,e:'#7a5208',ei:.5},16);for(let i=0;i<5;i++){const a=i/5*TAU;G.cone(g,Math.cos(a)*.026,y+.018,Math.sin(a)*.026,.008,.022,'#f4c444',{r:.25,m:.5,e:'#7a5208',ei:.5});G.ball(g,Math.cos(a)*.031,y,Math.sin(a)*.031,.007,.007,.007,i%2?'#e8322a':'#2a7ae0',{r:.1});}},
 'black-hole'(T,g,K){const{G}=K;G.swirl(g,3,.12,'#0c0a12',{r:.15,m:.3});const orb=new T.Group();const r=rng(24);for(let i=0;i<22;i++){const a=r()*TAU,R=.09+r()*.04,m=new T.Mesh(new T.SphereGeometry(.004+r()*.003,6,5),K.mat(i%2?'#b080ff':'#e0e0e8',{e:i%2?'#9050ff':'#ffffff',ei:1.4}));m.position.set(Math.cos(a)*R,.04+r()*.12,Math.sin(a)*R);orb.add(m);}g.add(orb);g.userData.animate=t=>{orb.rotation.y=t*1.4;};},
 'final-flush'(T,g,K){const{G,mat}=K;const s=G.swirl(g,4,.125,'#141218',{r:.08,m:.4},{shrink:.8,fat:1.05});G.cracks(g,s.rings,20,'#ffcc4a',{e:'#ffb020',ei:2.2},25,.007);const gl=mat('#ffcc4a',{e:'#ffb020',ei:2.2});g.userData.animate=t=>{gl.emissiveIntensity=1.6+.9*Math.abs(Math.sin(t*1.8));g.children[0]&&(g.rotation.y=Math.sin(t*.8)*.15);};}
};
function build(T,id){const g=new T.Group();g.name='poop:'+id;const f=B[id];if(!f)return g;f(T,g,kit(T));g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});return g;}
/* a picture of one, for the menu (cached): the game's own renderer into a small target, read back */
const PICS=new Map();
function preview(id,size=256){if(PICS.has(id))return PICS.get(id);const sc=root.PlatdoCity?.scene,T=sc?.T,R=sc?.renderer;if(!T||!R)return null;
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(32,1,.01,10);scene.add(new T.HemisphereLight('#ffffff','#6a5a4a',1.6));const sun=new T.DirectionalLight('#ffffff',2.2);sun.position.set(1.2,2,1.6);scene.add(sun);const g=build(T,id);g.userData.animate?.(1.2);scene.add(g);
 const box=new T.Box3().setFromObject(g),c=box.getCenter(new T.Vector3()),h=Math.max(box.max.y-box.min.y,box.max.x-box.min.x,box.max.z-box.min.z);cam.position.set(c.x+h*1.35,c.y+h*.75,c.z+h*1.9);cam.lookAt(c.x,c.y,c.z);
 const rt=new T.WebGLRenderTarget(size,size,{samples:4});if(T.SRGBColorSpace)rt.texture.colorSpace=T.SRGBColorSpace;const prevRT=R.getRenderTarget(),prevC=R.getClearColor(new T.Color()),prevA=R.getClearAlpha();
 let url=null;try{R.setRenderTarget(rt);R.setClearColor(0x000000,0);R.clear(true,true,true);R.render(scene,cam);const px=new Uint8Array(size*size*4);R.readRenderTargetPixels(rt,0,0,size,size,px);const cv=document.createElement('canvas');cv.width=cv.height=size;const cx=cv.getContext('2d'),img=cx.createImageData(size,size);for(let y=0;y<size;y++)img.data.set(px.subarray((size-1-y)*size*4,(size-y)*size*4),y*size*4);cx.putImageData(img,0,0);url=cv.toDataURL('image/png');}
 catch(e){console.warn('poop preview',id,e);}finally{R.setRenderTarget(prevRT);R.setClearColor(prevC,prevA);rt.dispose();g.traverse(o=>{if(o.isMesh)o.geometry.dispose();});}
 if(url)PICS.set(id,url);return url;}
root.CityPoopModels={build,preview,ids:()=>Object.keys(B)};
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLATDO City: carrying a sealed poop box, and its stink trail (V18.4). Game only. Who carries what: your own box is in
 * your save (online the room host sends it); other players' boxes come with them in the room's update (poopCarry).
 * - The box: cardboard, folded flaps, taped seams, a little wear; the same for every variety (nothing on it says what is
 *   inside: the trail does).
 * - On foot: held in front of you in both hands (walking and running keep their own legs). On a bike, motorbike, scooter,
 *   jet ski or boat: held up over your head with both hands, hands off the bars. In a car, plane or helicopter: put away
 *   (hidden), and no smell gets out.
 * - The trail: cartoon stink clouds in the tier's own colour (green, yellow, purple, red, black with a grey outline), more
 *   and bigger and longer-lived the higher the tier (CityPoopGoods.TIERS). Puffs are let go into the world where the box is
 *   and drift up and fade where they were left, so the trail streams out behind whatever way you move, longer the faster.
 * A small chip on screen says what you are carrying. */
(function(root){'use strict';
const G=()=>root.CityPoopGoods,C=()=>root.PlatdoCity;
const ENCLOSED=new Set(['car','plane','heli']);
/* ---- the box (one shared look) ---- */
let BOXMAT=null;
function boxTex(T){const cv=document.createElement('canvas');cv.width=cv.height=256;const g=cv.getContext('2d');g.fillStyle='#c39257';g.fillRect(0,0,256,256);for(let x=0;x<256;x+=6){g.fillStyle='rgba(90,60,30,.07)';g.fillRect(x,0,2,256);}
 for(let i=0;i<10;i++){const x=Math.random()*256,y=Math.random()*256,r=8+Math.random()*26,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(70,45,20,.22)');gr.addColorStop(1,'rgba(70,45,20,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}
 g.fillStyle='rgba(60,40,20,.35)';g.fillRect(0,126,256,4);const t=new T.CanvasTexture(cv);if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;return t;}
function boxModel(T){if(!BOXMAT)BOXMAT={card:new T.MeshStandardMaterial({map:boxTex(T),roughness:.92}),tape:new T.MeshStandardMaterial({color:'#d9c79e',roughness:.45,metalness:.05}),dark:new T.MeshStandardMaterial({color:'#8a6238',roughness:.95})};
 const g=new T.Group();g.name='poop-box';const W=.3,H=.2,D=.24;const body=new T.Mesh(new T.BoxGeometry(W,H,D),BOXMAT.card);g.add(body);
 /* the top flaps meet in the middle under a strip of tape, which runs down both ends; the folds show as darker lines */
 const tape1=new T.Mesh(new T.BoxGeometry(.06,.006,D+.012),BOXMAT.tape);tape1.position.y=H/2+.003;g.add(tape1);for(const e of[-1,1]){const s=new T.Mesh(new T.BoxGeometry(.06,.07,.006),BOXMAT.tape);s.position.set(0,H/2-.035,e*(D/2+.003));g.add(s);}
 /* the flap fold shows as a slightly raised seam either side of the tape */for(const e of[-1,1]){const seam=new T.Mesh(new T.BoxGeometry(W/2-.04,.004,.01),BOXMAT.dark);seam.position.set(e*(W/4+.02),H/2+.002,0);g.add(seam);}
 g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;}});return g;}
/* ---- stink puffs: one pool of points drawn with a cloud picture (fill + outline) in each tier's colours ---- */
const MAXP=1600;let PS=null;
function cloudTex(T){const S=128,cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d');g.clearRect(0,0,S,S);const blobs=[[64,70,30],[44,62,22],[84,60,24],[62,46,22],[78,78,20],[48,80,18]];
 /* green channel: the outline (a ring round the puffy shape); red channel: the fill */g.globalCompositeOperation='lighter';g.fillStyle='rgb(0,255,0)';for(const[x,y,r]of blobs){g.beginPath();g.arc(x,y,r+3.5,0,Math.PI*2);g.fill();}
 const fill=document.createElement('canvas');fill.width=fill.height=S;const f=fill.getContext('2d');f.fillStyle='rgb(255,0,0)';for(const[x,y,r]of blobs){f.beginPath();f.arc(x,y,r,0,Math.PI*2);f.fill();}
 g.globalCompositeOperation='source-over';const data=g.getImageData(0,0,S,S),fd=f.getImageData(0,0,S,S);for(let i=0;i<data.data.length;i+=4){const inF=fd.data[i]>128,inR=data.data[i+1]>128;data.data[i]=inF?255:0;data.data[i+1]=inR&&!inF?255:0;data.data[i+2]=0;data.data[i+3]=inF||inR?255:0;}g.putImageData(data,0,0);
 const t=new T.CanvasTexture(cv);t.minFilter=T.LinearFilter;return t;}
function pool(scene){if(PS)return PS;const T=scene.T,geo=new T.BufferGeometry(),pos=new Float32Array(MAXP*3),col=new Float32Array(MAXP*3),rim=new Float32Array(MAXP*3),misc=new Float32Array(MAXP*2);
 geo.setAttribute('position',new T.BufferAttribute(pos,3));geo.setAttribute('fillColor',new T.BufferAttribute(col,3));geo.setAttribute('rimColor',new T.BufferAttribute(rim,3));geo.setAttribute('misc',new T.BufferAttribute(misc,2));geo.setDrawRange(0,0);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{map:{value:cloudTex(T)},scale:{value:600}},
  vertexShader:'attribute vec3 fillColor;attribute vec3 rimColor;attribute vec2 misc;varying vec3 vF;varying vec3 vR;varying float vA;uniform float scale;void main(){vF=fillColor;vR=rimColor;vA=misc.y;vec4 mv=modelViewMatrix*vec4(position,1.0);gl_PointSize=misc.x*scale/max(.1,-mv.z);gl_Position=projectionMatrix*mv;}',
  fragmentShader:'uniform sampler2D map;varying vec3 vF;varying vec3 vR;varying float vA;void main(){vec4 t=texture2D(map,gl_PointCoord);float a=max(t.r,t.g)*vA;if(a<.02)discard;gl_FragColor=vec4(mix(vR,vF,t.r),a);}'});
 const pts=new T.Points(geo,mat);pts.frustumCulled=false;pts.renderOrder=3;pts.name='poop-stink';scene.scene.add(pts);
 PS={pts,geo,pos,col,rim,misc,list:[],T};return PS;}
const hex=c=>{const n=parseInt(c.slice(1),16);return[(n>>16&255)/255,(n>>8&255)/255,(n&255)/255];};
function emit(P,at,v,tier,dt,carry){const t=tier,moving=Math.hypot(v.x,v.z),rate=t.rate*(1+Math.min(1.5,moving*.12));carry.acc=(carry.acc||0)+rate*dt;const f=hex(t.color),r=hex(t.rim);
 while(carry.acc>=1&&P.list.length<MAXP){carry.acc-=1;const a=Math.random()*Math.PI*2,s=.06+Math.random()*.08;P.list.push({x:at.x+Math.cos(a)*s,y:at.y+.08+Math.random()*.06,z:at.z+Math.sin(a)*s,vx:Math.cos(a)*.12+(Math.random()-.5)*.1,vy:.32+Math.random()*.3,vz:Math.sin(a)*.12+(Math.random()-.5)*.1,age:0,life:t.life*(.75+Math.random()*.5),size:t.size*(.75+Math.random()*.5),alpha:t.alpha,f,r,ph:Math.random()*6});}
 if(carry.acc>4)carry.acc=4;}
function stepPuffs(P,dt){const L=P.list;let n=0;for(let i=0;i<L.length;i++){const q=L[i];q.age+=dt;if(q.age>=q.life)continue;const k=q.age/q.life;q.x+=(q.vx+Math.sin(q.ph+q.age*2.2)*.08)*dt;q.y+=q.vy*dt;q.z+=(q.vz+Math.cos(q.ph+q.age*1.9)*.08)*dt;q.vy*=1-dt*.35;q.vx*=1-dt*.6;q.vz*=1-dt*.6;L[n++]=q;}L.length=n;
 for(let i=0;i<n;i++){const q=L[i],k=q.age/q.life,a=q.alpha*Math.min(1,k*5)*(1-k)*(1-k*.3);P.pos[i*3]=q.x;P.pos[i*3+1]=q.y;P.pos[i*3+2]=q.z;P.col.set(q.f,i*3);P.rim.set(q.r,i*3);P.misc[i*2]=q.size*(.55+k*.9);P.misc[i*2+1]=a;}
 P.geo.setDrawRange(0,n);P.geo.attributes.position.needsUpdate=P.geo.attributes.fillColor.needsUpdate=P.geo.attributes.rimColor.needsUpdate=P.geo.attributes.misc.needsUpdate=true;}
/* ---- who carries what, and how ---- */
const holders=new Map();/* entity id -> {box, last:{x,y,z}, acc} */const trunkAcc=new Map();/* V18.5: vehicle id -> {acc} */const dropMeshes=new Map();/* V18.7: dropped box id -> {box, acc} */
function vehicleOf(sim,e){return e.vehicleId!=null?(sim.vehicles||[]).find(v=>v.id===e.vehicleId):null;}
function vclass(v){const d=root.CityVehicles?.byId?.[v?.typeId];return d?.kind||d?.class||'car';}
function carriers(sim){const out=[];const me=sim.player;if(me){const box=sim.onlineRoom?sim.onlinePoopCarry:sim.profile?.poopCarry;/* while the supplier is still handing it over, it is in their hands, not yours */if(box?.poop&&!root.CityPoopShop?.handing)out.push({e:me,id:me.id||'player',poop:box.poop});}
 for(const n of sim.npcs||[])if(typeof n.poopCarry==='string'&&G()?.byId?.[n.poopCarry])out.push({e:n,id:n.id,poop:n.poopCarry});return out;}
const setArm=(r,s,x,z,fx,k=1)=>{const a=r['arm'+s],f=r['forearm'+s];if(!a||!f)return;a.rotation.x+= (x-a.rotation.x)*k;a.rotation.z+=(z-a.rotation.z)*k;f.rotation.x+=(fx-f.rotation.x)*k;};
let chip=null;
function hud(box){if(!chip){chip=document.createElement('div');chip.id='poopCarryChip';chip.style.cssText='position:absolute;right:18px;bottom:64px;z-index:31;background:rgba(14,12,10,.82);color:#f4efe6;border:1px solid rgba(255,236,200,.18);border-radius:12px;padding:7px 12px;font:600 13px "Segoe UI",system-ui,sans-serif;display:flex;gap:8px;align-items:center;pointer-events:none;max-width:60vw';(document.getElementById('cityRoot')||document.body).appendChild(chip);}
 if(!box){chip.style.display='none';return;}const p=G().byId[box.poop],t=G().tierOf(box.poop);chip.style.display='flex';const key=box.id+'|'+(C()?.screen||'');if(chip.dataset.k!==key){chip.dataset.k=key;chip.innerHTML='<span style="width:12px;height:12px;border-radius:50%;background:'+t.color+';box-shadow:0 0 0 2px '+t.rim+'"></span><span>Carrying: '+p.name.replace(/[<>&]/g,'')+'</span>';}}
/* every frame, after the game has posed everyone */
function pose(scene,sim,dt){if(!scene?.T||!sim||!G())return;const T=scene.T,P=pool(scene),list=carriers(sim),cam=scene.camera?.position,seen=new Set();dt=Math.min(.1,Math.max(0,Number(dt)||0));
 for(const c of list){seen.add(c.id);const rec=scene.meshes?.people?.get(c.id),model=rec?.mesh,r=model?.userData?.rig;let h=holders.get(c.id);if(!h){h={box:boxModel(T),acc:0,last:null};holders.set(c.id,h);}
  const v=vehicleOf(sim,c.e),cls=v?vclass(v):null,hidden=!!(v&&ENCLOSED.has(cls))||c.e.health<=0||c.e.mode==='dead'||!model||!model.visible,over=!!(v&&!hidden);
  if(!r||hidden){h.box.visible=false;h.last=null;continue;}
  /* in front in both hands (held the way the game holds its own parcels), or up over the head */const parent=r.spine||model;if(h.box.parent!==parent)parent.add(h.box);h.box.visible=true;
  if(over){/* up over the head, hands off the bars: the game's hands-up pose, arms higher and bent in so the hands meet under the box */h.box.position.set(0,.93,.04);h.box.rotation.set(0,0,0);if(r.armL&&r.armR&&r.forearmL&&r.forearmR){r.armL.rotation.set(0,0,-2.62);r.armR.rotation.set(0,0,2.62);r.forearmL.rotation.set(0,0,-.95);r.forearmR.rotation.set(0,0,.95);}}
  else{/* centred on the chest, between the hands */h.box.position.set(0,.12,.33);h.box.rotation.set(0,0,0);setArm(r,'L',-.45,-.13,-1.2);setArm(r,'R',-.45,.13,-1.2);if(r.cup)r.cup.visible=false;}
  /* the trail: puffs let go where the box is now */
  const wp=new T.Vector3();h.box.getWorldPosition(wp);const vel=h.last&&dt>0?{x:(wp.x-h.last.x)/dt,z:(wp.z-h.last.z)/dt}:{x:0,z:0};h.last={x:wp.x,y:wp.y,z:wp.z};
  if(!cam||Math.hypot(cam.x-wp.x,cam.z-wp.z)<160)emit(P,wp,vel,G().tierOf(c.poop),dt,h);}
 for(const[id,h]of holders)if(!seen.has(id)){h.box.removeFromParent();holders.delete(id);}
 /* V18.5: an open trunk (or a pickup's open bed) lets the strongest tier inside out, more with more boxes; a shut one, nothing */
 const TK=root.CityPoopTrunks;if(TK)for(const v of sim.vehicles||[]){const n=v.trunkCount|0;if(!n||!(v.trunkTop>0)||!(v.trunkOpen||TK.openBed(v)))continue;const tier=G().TIERS[v.trunkTop-1];if(!tier)continue;/* from the opening: a deck lid's well, a tailgate's gap, a pickup's bed, the Haul's back door */const sil=root.CityVehicles?.byId?.[v.typeId]?.silhouette,[inw,up]=['hatch','puper2','van','wagon','suv','offroad','ambulance'].includes(sil)?[.5,.75]:sil==='pickup'?[1.25,1.0]:sil==='truck'?[.8,1.35]:[1.05,.95];const b=TK.backOf(v),yaw=v.yaw||0,at={x:b.x+Math.sin(yaw)*inw,y:(v.y||0)+up,z:b.z+Math.cos(yaw)*inw};if(cam&&Math.hypot(cam.x-at.x,cam.z-at.z)>160)continue;
  let h=trunkAcc.get(v.id);if(!h){h={acc:0};trunkAcc.set(v.id,h);}emit(P,at,{x:v.vx||0,z:v.vz||0},{...tier,rate:tier.rate*(.55+.3*n)},dt,h);}
 if(trunkAcc.size>64)trunkAcc.clear();
 /* V18.7: boxes lying on the ground where a thief dropped them: the box, and its trail */const DR=root.CityPoopStreet?.drops?.(sim)||[],dlive=new Set();for(const d of DR){dlive.add(d.id);let m=dropMeshes.get(d.id);if(!m){m={box:boxModel(T),acc:0};scene.scene.add(m.box);dropMeshes.set(d.id,m);}m.box.position.set(d.x,(d.y||0)+.1,d.z);m.box.rotation.set(0,(d.id.length*1.7)%6.28,0);const tier=G().tierOf(d.poop);if(tier&&(!cam||Math.hypot(cam.x-d.x,cam.z-d.z)<160))emit(P,{x:d.x,y:(d.y||0)+.05,z:d.z},{x:0,z:0},tier,dt,m);}
 for(const[id,m]of dropMeshes)if(!dlive.has(id)){m.box.removeFromParent();dropMeshes.delete(id);}
 stepPuffs(P,dt);
 const me=sim.onlineRoom?sim.onlinePoopCarry:sim.profile?.poopCarry;hud(me&&C()?.screen!=='phone'?me:(me||null));}
root.CityPoopCarry={pose,boxModel,ENCLOSED,_holders:holders,_pool:()=>PS};
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLATDO City: a poop supplier's paper menu, and buying (V18.4). Game only. What each supplier has tonight and the buying
 * itself are poop-goods.js (city-poop-goods.js here; online the room host keeps the stock and takes the money: cityTool
 * 'poopsup' menu / buy).
 * - Talk to a supplier at night with the Dark Web app: they hold up their hand-written paper menu, and it opens on your
 *   screen: worn lined paper, hand-written names, little drawings, a soft shadow and a gentle sway; a picture of each
 *   poop's real model, its stink tier in its colour, what it is, the price, how many are left (SOLD OUT when none), Buy.
 *   Pages turn when there are more than fit: click a glowing page edge (V22.4; it used to be arrows) or use the arrow
 *   keys; a sheet swings over from that edge. As many items as fit the screen show on a page; it fits phones too.
 * - V22.4: like the restaurant menus, the paper leans toward the pointer with a moving shine, an item lifts and its poop
 *   turns when the pointer is on it, and the mouse is let go while the menu is up.
 * - The restaurant menus' own sounds: hover, click, and the till when you buy.
 * - Buying: the price once, then the supplier puts the menu away and hands you a sealed box, and you are carrying it.
 *   Not while your hands are full, not without the money, not when it is sold out. */
(function(root){'use strict';
const C=()=>root.PlatdoCity,GD=()=>root.CityPoopGoods,SP=()=>root.CityPoopSuppliers,M=()=>root.CityPoopModels;
const hourOf=sim=>((((sim?.dayTime??sim?.profile?.world?.time??.34)%1)+1)%1)*24,online=sim=>!!sim?.onlineRoom;
const tool=(op,q={})=>root.PlatdoFriends.action('cityTool',{tool:'poopsup',op,...q});
const sfx=(n,v=.8)=>{try{C()?.audio?.sample?.(n,v,0);}catch(_){}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>'$'+Math.round(v).toLocaleString('en-US');
const GREET={benny:'Take a look, friend. Everything’s boxed and sealed.',dave:'Make it quick.',rick:'Look all you like. No refunds.',steve:'*sniff* Tonight’s selection is exquisite.',carl:'Tonight’s list.',larry:'Check it out, man. No rush.',kevin:'I wrote the menu myself! Do you like the drawings?',tony:'Ay. What’re you buyin’?'};
const S={open:false,key:null,menu:null,page:0,busy:false,msg:'',el:null,clock:0,lastPing:0,handUntil:0,dir:1,/* V22.4 */lean:{x:0,y:0,tx:0,ty:0,on:false},turning:false,edgeHover:false};
function css(){if(document.getElementById('ps-style'))return;const s=document.createElement('style');s.id='ps-style';s.textContent=`
#poopShop{position:absolute;inset:0;z-index:57;display:flex;align-items:center;justify-content:center;padding:16px;box-sizing:border-box;background:rgba(10,8,6,.35);font-family:"Segoe UI",system-ui,sans-serif}
#poopShop[hidden]{display:none}
#poopShop .ps-stage{position:relative;width:min(760px,100%);perspective:1500px}
#poopShop .ps-paper{position:relative;width:100%;max-height:min(88vh,860px);overflow:auto;box-sizing:border-box;padding:22px 30px 16px;color:#2b2320;border-radius:6px 10px 8px 4px;
 background:radial-gradient(circle at 18% 22%,rgba(160,120,60,.16),transparent 22%),radial-gradient(circle at 82% 70%,rgba(150,110,50,.14),transparent 25%),repeating-linear-gradient(#f4edda 0 27px,rgba(80,120,190,.28) 27px 28.5px),#f4edda;
 box-shadow:0 18px 40px rgba(0,0,0,.45),inset 0 0 40px rgba(120,90,40,.18)}
#poopShop .ps-tilt{position:relative;transform:rotate(-.6deg);transform-style:preserve-3d;will-change:transform;border-radius:6px 10px 8px 4px}
/* V22.4: the paper leans toward the pointer and a soft shine moves over it, like the restaurant menus */
#poopShop .ps-shine{position:absolute;inset:0;pointer-events:none;border-radius:inherit;z-index:3;background:radial-gradient(circle at var(--sx,30%) var(--sy,18%),rgba(255,255,240,.42),rgba(255,255,240,0) 46%);mix-blend-mode:soft-light}
/* V22.4: the page edges glow when there is another page; click one to turn the page (no arrows) */
#poopShop .ps-edge{position:absolute;top:0;bottom:0;width:46px;border:0;padding:0;margin:0;background:none;cursor:pointer;z-index:5;outline:none}
#poopShop .ps-edge.r{right:-16px}#poopShop .ps-edge.l{left:-16px}#poopShop .ps-edge[hidden]{display:none}
/* the edge of the next sheet sticking out, lit amber, breathing; brighter and wider under the pointer */
#poopShop .ps-edge:before{content:"";position:absolute;top:4px;bottom:4px;right:6px;width:16px;border-radius:2px 9px 9px 2px;background:linear-gradient(90deg,#f6e7c4,#ffd27a 45%,#ffb340);box-shadow:0 0 14px 3px rgba(255,170,50,.75),0 0 34px 10px rgba(255,150,30,.35);animation:ps-glow 1.7s ease-in-out infinite;transition:width .18s ease,box-shadow .18s ease}
#poopShop .ps-edge.l:before{right:auto;left:6px;border-radius:9px 2px 2px 9px;background:linear-gradient(270deg,#f6e7c4,#ffd27a 45%,#ffb340)}
#poopShop .ps-edge:hover:before,#poopShop .ps-edge:focus-visible:before{width:24px;box-shadow:0 0 22px 6px rgba(255,180,60,.95),0 0 50px 16px rgba(255,150,30,.5);animation:none;opacity:1}
#poopShop .ps-edge span{position:absolute;top:50%;right:4px;transform:translateY(-50%) rotate(90deg);white-space:nowrap;font:800 11px "Segoe UI",sans-serif;letter-spacing:.16em;text-transform:uppercase;color:#fff3d6;text-shadow:0 0 6px rgba(255,150,30,.9),0 1px 2px rgba(0,0,0,.6);pointer-events:none}
#poopShop .ps-edge.l span{right:auto;left:4px;transform:translateY(-50%) rotate(-90deg)}
@keyframes ps-glow{0%,100%{opacity:.6;filter:brightness(.95)}50%{opacity:1;filter:brightness(1.15)}}
/* V22.4: a page turning: a sheet of the same paper swings over from the glowing edge */
#poopShop .ps-sheet{position:absolute;inset:0;z-index:6;pointer-events:none;border-radius:inherit;backface-visibility:hidden;background:repeating-linear-gradient(#f1e8d1 0 27px,rgba(80,120,190,.22) 27px 28.5px),#f1e8d1}
#poopShop .ps-sheet.next{transform-origin:left center;animation:ps-sheet-n .46s cubic-bezier(.4,.1,.3,1) forwards}
#poopShop .ps-sheet.prev{transform-origin:right center;animation:ps-sheet-p .46s cubic-bezier(.4,.1,.3,1) forwards}
@keyframes ps-sheet-n{0%{transform:rotateY(0);box-shadow:inset -40px 0 50px rgba(0,0,0,.0)}60%{box-shadow:inset -40px 0 60px rgba(60,40,20,.35)}100%{transform:rotateY(-178deg);box-shadow:inset -40px 0 50px rgba(0,0,0,.0)}}
@keyframes ps-sheet-p{0%{transform:rotateY(0)}100%{transform:rotateY(178deg)}}
#poopShop .ps-paper:before{content:"";position:absolute;left:44px;top:0;bottom:0;width:2px;background:rgba(200,60,60,.35)}
@keyframes ps-sway{0%,100%{transform:rotate(-.6deg) translateY(0)}50%{transform:rotate(.25deg) translateY(-3px)}}
#poopShop .ps-x{position:absolute;right:10px;top:8px;width:42px;height:42px;border:0;border-radius:50%;background:rgba(43,35,32,.08);font:700 24px/1 "Segoe UI",sans-serif;color:#2b2320;cursor:pointer}
#poopShop .ps-head{padding-left:28px}
#poopShop h2{margin:0;font:700 30px/1.1 "Segoe Print","Comic Sans MS",cursive;letter-spacing:.01em}
#poopShop .ps-greet{margin:4px 0 12px;font:italic 15px/1.35 "Segoe Print","Comic Sans MS",cursive;color:#5b3a28}
#poopShop .ps-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px 16px;padding-left:28px;min-height:120px}
#poopShop .ps-grid.turn-1{animation:ps-turn .38s ease}#poopShop .ps-grid.turn--1{animation:ps-turnb .38s ease}
@keyframes ps-turn{0%{opacity:0;transform:perspective(900px) rotateY(-24deg) translateX(30px)}100%{opacity:1;transform:none}}
@keyframes ps-turnb{0%{opacity:0;transform:perspective(900px) rotateY(24deg) translateX(-30px)}100%{opacity:1;transform:none}}
#poopShop .ps-item{position:relative;display:grid;grid-template-columns:92px 1fr;gap:10px;padding:8px;border-radius:8px;border:1.5px dashed rgba(60,40,30,.25);background:rgba(255,252,240,.45);transition:background .15s,transform .15s}
#poopShop .ps-item:hover{background:rgba(255,248,220,.92);transform:translateY(-3px) translateZ(14px);border-color:rgba(60,40,30,.5);box-shadow:0 10px 18px rgba(60,40,20,.18)}
#poopShop .ps-item img{width:92px;height:92px;object-fit:contain;filter:drop-shadow(0 4px 4px rgba(0,0,0,.25));transition:transform .2s ease}
#poopShop .ps-item:hover img{transform:scale(1.1) rotate(-4deg)}
#poopShop .ps-item.sold{opacity:.72}
#poopShop .ps-name{display:block;font:700 17px/1.15 "Segoe Print","Comic Sans MS",cursive}
#poopShop .ps-tier{display:inline-flex;align-items:center;gap:6px;margin:3px 0;font:700 12px/1 "Segoe UI",sans-serif;text-transform:uppercase;letter-spacing:.06em}
#poopShop .ps-tier i{width:12px;height:12px;border-radius:50%;display:inline-block}
#poopShop .ps-desc{margin:2px 0 6px;font:13px/1.32 "Segoe UI",sans-serif;color:#4a3a30}
#poopShop .ps-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#poopShop .ps-price{font:700 18px/1 "Segoe Print","Comic Sans MS",cursive}
#poopShop .ps-left{font:12px/1 "Segoe UI",sans-serif;color:#6a5446}
#poopShop .ps-buy{margin-left:auto;min-height:40px;min-width:76px;border:0;border-radius:10px;background:#2b2320;color:#f4edda;font:700 15px "Segoe UI",sans-serif;cursor:pointer}
#poopShop .ps-buy:hover{background:#4a3a30}#poopShop .ps-buy:disabled{opacity:.45;cursor:default}
#poopShop .ps-sold{position:absolute;right:10px;top:16px;transform:rotate(-14deg);border:3px solid #c0392b;color:#c0392b;font:900 20px/1 "Segoe UI Black","Arial Black",sans-serif;padding:4px 8px;border-radius:6px;letter-spacing:.06em;opacity:.88;pointer-events:none}
#poopShop .ps-foot{display:flex;align-items:center;gap:10px;margin-top:12px;padding-left:28px}
#poopShop .ps-foot button{min-width:46px;min-height:42px;border:0;border-radius:10px;background:rgba(43,35,32,.1);font:700 20px "Segoe UI",sans-serif;cursor:pointer;color:#2b2320}
#poopShop .ps-foot button:disabled{opacity:.35;cursor:default}
#poopShop .ps-pg{font:14px "Segoe Print","Comic Sans MS",cursive}
#poopShop .ps-wallet{margin-left:auto;font:700 15px "Segoe UI",sans-serif}
#poopShop .ps-msg{min-height:20px;margin:8px 0 0 28px;font:600 14px "Segoe UI",sans-serif;color:#a0281e}
#poopShop .ps-doodle{position:absolute;right:62px;top:14px;opacity:.55}
@media (max-width:640px){#poopShop .ps-grid{grid-template-columns:1fr}#poopShop .ps-paper{padding:18px 14px 12px}#poopShop .ps-head,#poopShop .ps-grid,#poopShop .ps-foot{padding-left:16px}#poopShop .ps-paper:before{left:24px}#poopShop h2{font-size:24px}#poopShop .ps-item{grid-template-columns:72px 1fr}#poopShop .ps-item img{width:72px;height:72px}}`;document.head.appendChild(s);}
function holder(){return document.getElementById('cityRoot')||document.body;}
function box(){if(S.el)return S.el;css();const d=document.createElement('div');d.id='poopShop';d.hidden=true;d.setAttribute('role','dialog');d.setAttribute('aria-label','Paper menu');
 d.addEventListener('click',e=>{const b=e.target.closest('button');if(e.target===d){close();return;}if(!b)return;e.stopPropagation();if(b.classList.contains('ps-x')){sfx('menuClick',.6);close();}else if(b.classList.contains('ps-prev')){turn(-1);}else if(b.classList.contains('ps-next')){turn(1);}else if(b.classList.contains('ps-buy')){buy(b.dataset.poop);}});
 d.addEventListener('pointerover',e=>{const it=e.target.closest('.ps-item');const id=it?.dataset.poop||null;if(id!==S.hover){S.hover=id;if(id)sfx('menuHover',1);}if(e.target.closest?.('.ps-edge')&&!S.edgeHover){S.edgeHover=true;sfx('menuHover',.7);}else if(!e.target.closest?.('.ps-edge'))S.edgeHover=false;});
 /* V22.4: the paper leans toward the pointer (not on touch screens) */
 d.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const t=d.querySelector('.ps-tilt');if(!t)return;const r=t.getBoundingClientRect();S.lean.tx=Math.max(-.5,Math.min(.5,(e.clientX-r.left)/r.width-.5));S.lean.ty=Math.max(-.5,Math.min(.5,(e.clientY-r.top)/r.height-.5));S.lean.on=true;});
 d.addEventListener('pointerleave',()=>{S.lean.tx=S.lean.ty=0;S.lean.on=false;});
 window.addEventListener('resize',()=>{if(S.open&&S.menu)render();});
 window.addEventListener('keydown',e=>{if(!S.open)return;if(e.code==='Escape'){e.preventDefault();e.stopPropagation();close();}else if(e.code==='ArrowRight'){e.preventDefault();turn(1);}else if(e.code==='ArrowLeft'){e.preventDefault();turn(-1);}},true);
 holder().appendChild(d);return S.el=d;}
/* V22.4: as many as fit the screen: one or two columns, one to three rows */
const perPage=()=>{const cols=innerWidth<640?1:2,rows=Math.max(cols===1?2:1,Math.min(3,Math.floor((innerHeight*.88-210)/124)));return cols*rows;};
function render(anim){const d=box(),m=S.menu,sim=C()?.sim;if(!m||!sim)return;const items=m.items,pp=perPage(),pages=Math.max(1,Math.ceil(items.length/pp));S.page=Math.max(0,Math.min(S.page,pages-1));const shown=items.slice(S.page*pp,S.page*pp+pp),name=SP().SUP[S.key].name,carry=online(sim)?sim.onlinePoopCarry:sim.profile?.poopCarry,wallet=sim.profile?.wallet||0;
 d.innerHTML=`<div class="ps-stage"><div class="ps-tilt"><button type="button" class="ps-edge l ps-prev" aria-label="Turn back a page" ${S.page<=0?'hidden':''}><span>back</span></button><button type="button" class="ps-edge r ps-next" aria-label="Turn the page" ${S.page>=pages-1?'hidden':''}><span>more</span></button><div class="ps-shine"></div><div class="ps-paper"><button type="button" class="ps-x" aria-label="Close the menu">×</button><svg class="ps-doodle" width="54" height="40" viewBox="0 0 54 40"><path d="M6 32c6-14 14-20 22-20s14 6 20 20" fill="none" stroke="#5a3a24" stroke-width="2.4" stroke-linecap="round"/><circle cx="20" cy="22" r="2" fill="#5a3a24"/><circle cx="34" cy="22" r="2" fill="#5a3a24"/></svg>
 <div class="ps-head"><h2>${esc(name)}${/s$/.test(name)?'’':'’s'} menu</h2><p class="ps-greet">“${esc(GREET[S.key]||'Take a look.')}”</p></div>
 <div class="ps-grid${anim?' turn-'+S.dir:''}">${shown.map(it=>{const pic=M()?.preview(it.id)||'',sold=it.left<=0,why=sold?'Sold out':carry?'Your hands are full':wallet<it.buy?'Not enough money':'';return `<div class="ps-item${sold?' sold':''}" data-poop="${esc(it.id)}"><img src="${pic}" alt="${esc(it.name)}" draggable="false"><div><b class="ps-name">${esc(it.name)}</b><span class="ps-tier" style="color:${it.tier===5?'#2b2320':it.color}"><i style="background:${it.color};box-shadow:0 0 0 2px ${GD().TIERS[it.tier-1].rim}"></i>${esc(it.tierName)}</span><p class="ps-desc">${esc(it.desc)}</p><div class="ps-row"><span class="ps-price">${money(it.buy)}</span><span class="ps-left">${sold?'none left':it.left+' left'}</span><button type="button" class="ps-buy" data-poop="${esc(it.id)}" ${why||S.busy?'disabled':''} title="${esc(why)}">Buy</button></div></div>${sold?'<span class="ps-sold">SOLD OUT</span>':''}</div>`;}).join('')}</div>
 <div class="ps-foot"><span class="ps-pg">${pages>1?'page '+(S.page+1)+' of '+pages+' · click a glowing edge to turn':'one page'}</span><span class="ps-wallet">${carry?'Hands full · ':''}You have ${money(wallet)}</span></div>
 <p class="ps-msg" role="status">${esc(S.msg)}</p></div></div></div>`;d.hidden=false;lean(true);}
/* V22.4: a page turns from the glowing edge you clicked: a sheet swings over while the next page comes up under it */
function turn(dir){const m=S.menu;if(!m||S.turning)return;const pages=Math.max(1,Math.ceil(m.items.length/perPage())),next=Math.max(0,Math.min(pages-1,S.page+dir));if(next===S.page)return;S.page=next;S.dir=dir>0?1:-1;sfx('menuClick',.5);S.turning=true;render(true);
 const t=S.el?.querySelector('.ps-tilt');if(t){const sh=document.createElement('div');sh.className='ps-sheet '+(dir>0?'next':'prev');t.appendChild(sh);setTimeout(()=>{sh.remove();},480);}setTimeout(()=>{S.turning=false;},300);}
/* V22.4: the lean follows the pointer smoothly, with the paper's gentle sway on top */
function lean(snap){const t=S.el?.querySelector('.ps-tilt'),sh=S.el?.querySelector('.ps-shine');if(!t)return;const L=S.lean,k=snap?1:.16;L.x+=(L.tx-L.x)*k;L.y+=(L.ty-L.y)*k;const sway=Math.sin(S.clock*1.15),rx=-L.y*7,ry=L.x*9,rz=-.45+sway*.35;t.style.transform=`rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) rotate(${rz.toFixed(2)}deg) translateY(${(sway*-2).toFixed(1)}px)`;if(sh){sh.style.setProperty('--sx',(50+L.x*90).toFixed(1)+'%');sh.style.setProperty('--sy',(30+L.y*90).toFixed(1)+'%');}}
async function fetchMenu(){const sim=C()?.sim;if(!sim||!S.key)return null;if(online(sim)){try{const r=await tool('menu',{key:S.key});return r?.menu||null;}catch(e){S.msg=e?.message||'';return null;}}SP().menuOpen(sim,S.key,sim.player.id||'player',4);return GD().menu(sim,S.key);}
async function open(key){const sim=C()?.sim;if(!sim)return false;S.key=key;S.page=0;S.msg='';S.busy=false;S.open=true;S.menu=await fetchMenu();if(!S.open)return true;if(!S.menu){S.open=false;return false;}try{C()?.phone?.active&&C().phone.close?.();}catch(_){}/* V22.4: the mouse is let go while the menu is up, as at a restaurant table */try{document.exitPointerLock?.();}catch(_){}S.lean.x=S.lean.y=S.lean.tx=S.lean.ty=0;sfx('menuClick',.7);render(true);S.lastPing=S.clock;return true;}
function close(){S.open=false;S.menu=null;if(S.el)S.el.hidden=true;const sim=C()?.sim;if(sim&&S.key&&!online(sim))SP()?.menuOpen(sim,S.key,'player',0);}
async function buy(id){const sim=C()?.sim;if(!sim||S.busy||!S.open)return;S.busy=true;S.msg='';sfx('menuClick',.85);render();let r=null;
 try{if(online(sim))r=await tool('buy',{key:S.key,id});else{r=GD().buy(sim,S.key,id,{profile:sim.profile,actor:sim.player,code:'me'},hourOf(sim));if(r.ok){SP().handOver(sim,S.key,sim.player.id||'player');sim.dirty=true;try{C()?.save?.();}catch(_){}}}}catch(e){r={ok:false,reason:e?.message||'That did not work.'};}
 S.busy=false;if(!r?.ok){S.msg=r?.reason||'Not now.';S.menu=await fetchMenu()||S.menu;render();return;}
 if(online(sim)){sim.onlinePoopCarry=r.box;if(Number.isFinite(r.wallet))sim.profile.wallet=r.wallet;}
 try{C()?.audio?.sample?.('kaChing',1,0);}catch(_){}S.handUntil=S.clock+1.35;const p=GD().byId[id];close();try{sim.emit?.('notice',{message:'Bought '+p.name+' · '+money(p.buy)+'. Carry it carefully.'});}catch(_){}
 try{const ph=C()?.phone;ph?.notify?.('Wallet','-'+money(p.buy)+' · '+p.name);}catch(_){}}
/* every frame: the menu keeps the supplier holding it up, and closes if you walk off, take out your phone or they close */
function frame(scene,sim,dt){S.clock+=Math.min(.25,Math.max(0,Number(dt)||0));if(!S.open)return;try{C()?.clearInput?.();}catch(_){}lean(false);const real=C()?.sim||sim,n=SP()?.npcOf(real,S.key),me=real?.player;
 if(C()?.phoneOpen||!n||!me||me.vehicleId||Math.hypot(n.x-me.x,n.z-me.z)>6.5||n.supplier?.state!=='stand'){close();return;}
 if(S.clock-S.lastPing>(online(real)?3.5:2)){S.lastPing=S.clock;fetchMenu().then(m=>{if(m&&S.open){const changed=JSON.stringify(m.items.map(i=>i.left))!==JSON.stringify(S.menu?.items?.map(i=>i.left));S.menu=m;if(changed)render();}});}}
root.CityPoopShop={open,close,frame,get isOpen(){return S.open;},get handing(){return S.clock<S.handUntil;},_s:S};
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLATDO City: talking to the poop suppliers, and the Dark Web app's thumb-drive install (V18.3). Game only. Who the
 * suppliers are, where they are and what they do is poop-suppliers.js (city-poop-suppliers.js here; online the room host
 * runs them and this page asks it: cityTool 'poopsup').
 * - Near a supplier on foot: "Talk to <name>" (F, or the action button). In the day they send you away until nine. At night,
 *   without the Dark Web app: their pitch, line by line (F, Space, Enter, a click or a tap goes on), then
 *   Yes, install the app / No, thanks. With the app: a line about their stock.
 * - Yes: you step up to the counter and take out your phone; they take it, pull a thumb drive from their pocket, plug it in,
 *   the phone shows the install, they pull the drive out and hand the phone back; the app is on your phone (saved, and on
 *   the host online), with a notification. A fictional game interaction only.
 * - Every frame: the things in the suppliers' hands (a bottle in a paper bag, a bag of crisps, a cartoon poop, a box, the
 *   phone and drive while installing) and a speech bubble when one talks to themselves. */
(function(root){'use strict';
const C=()=>root.PlatdoCity,SP=()=>root.CityPoopSuppliers,PA=()=>root.CityPoopAlleys;
const ICON='assets/images/725e54fb3092cc21d980.jpg';root.PlatdoAppPics=Object.assign(root.PlatdoAppPics||{},{darkweb:ICON});root.PlatdoDarkWebIcon=ICON;
const hourOf=sim=>((((sim?.dayTime??sim?.profile?.world?.time??.34)%1)+1)%1)*24;
const online=sim=>!!sim?.onlineRoom;
function hasApp(sim){return online(sim)?!!sim.onlineDarkWeb:!!sim?.profile?.darkWeb;}
const tool=(op,q={})=>root.PlatdoFriends.action('cityTool',{tool:'poopsup',op,...q});
const sfx=(n,v=.8)=>{try{C()?.audio?.sample?.(n,v,0);}catch(_){}};
/* a soft two-note chime for the install (made here, no file) */
function chime(){try{const a=C()?.audio,ctx=a?.context;if(!ctx)return;const t=ctx.currentTime,out=ctx.createGain();out.gain.value=.12*(a.volume??1);out.connect(ctx.destination);for(const[f,d]of[[880,0],[1318.5,.13]]){const o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,t+d);g.gain.exponentialRampToValueAtTime(1,t+d+.02);g.gain.exponentialRampToValueAtTime(.0001,t+d+.5);o.connect(g);g.connect(out);o.start(t+d);o.stop(t+d+.55);}}catch(_){}}
function click(){try{const a=C()?.audio,ctx=a?.context;if(!ctx)return;const t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type='square';o.frequency.value=1900;g.gain.setValueAtTime(.05,t);g.gain.exponentialRampToValueAtTime(.0001,t+.05);o.connect(g);g.connect(ctx.destination);o.start(t);o.stop(t+.06);}catch(_){}}
/* ---- the dialogue box (inside the game's own root, which sits above the page) ---- */
const holder=()=>document.getElementById('cityRoot')||document.body;
const UI={el:null,open:false,key:null,lines:[],i:0,shown:0,started:0,choice:false,busy:false,after:null,closeAt:0};
function css(){if(document.getElementById('pt-style'))return;const s=document.createElement('style');s.id='pt-style';s.textContent=`
#poopTalk{position:fixed;left:50%;bottom:max(20px,env(safe-area-inset-bottom));transform:translateX(-50%);width:min(680px,calc(100vw - 32px));box-sizing:border-box;background:rgba(16,13,11,.9);border:1px solid rgba(255,236,200,.16);border-radius:16px;padding:14px 18px 12px;color:#f4efe6;font:16px/1.42 "Segoe UI",system-ui,sans-serif;z-index:58;box-shadow:0 10px 34px rgba(0,0,0,.45);user-select:none;-webkit-user-select:none;cursor:pointer;touch-action:manipulation}
#poopTalk[hidden]{display:none}
#poopTalk .pt-name{font-weight:800;color:#ffcf7a;letter-spacing:.06em;font-size:12.5px;text-transform:uppercase}
#poopTalk .pt-name.you{color:#9fd4ff}
#poopTalk .pt-text{font-size:17.5px;margin-top:3px;min-height:2.84em}
#poopTalk .pt-hint{font-size:12px;opacity:.55;text-align:right;margin-top:2px}
#poopTalk .pt-choices{display:flex;gap:10px;margin-top:10px}
#poopTalk .pt-choices button{flex:1;min-height:50px;border-radius:12px;border:0;font:700 16px "Segoe UI",system-ui,sans-serif;cursor:pointer;touch-action:manipulation}
#poopTalk .pt-yes{background:#c8322a;color:#fff}#poopTalk .pt-yes:hover{background:#dd3d33}
#poopTalk .pt-no{background:rgba(255,255,255,.13);color:#fff}#poopTalk .pt-no:hover{background:rgba(255,255,255,.2)}
#poopTalk .pt-choices button:disabled{opacity:.5;cursor:default}
.poop-bubble{position:fixed;transform:translate(-50%,-100%);max-width:240px;background:#fffdf6;color:#2a2018;font:600 13.5px/1.3 "Segoe Print","Comic Sans MS",cursive;padding:7px 11px;border-radius:12px;z-index:30;pointer-events:none;box-shadow:0 3px 10px rgba(0,0,0,.3);white-space:normal;text-align:center}
.poop-bubble:after{content:"";position:absolute;left:50%;bottom:-7px;margin-left:-7px;border:7px solid transparent;border-bottom:0;border-top-color:#fffdf6}
@media (max-width:560px){#poopTalk .pt-text{font-size:16px}#poopTalk{padding:12px 14px 10px}}`;document.head.appendChild(s);}
function box(){if(UI.el)return UI.el;css();const d=document.createElement('div');d.id='poopTalk';d.hidden=true;d.setAttribute('role','dialog');d.setAttribute('aria-live','polite');d.innerHTML='<div class="pt-name"></div><div class="pt-text"></div><div class="pt-choices" hidden><button type="button" class="pt-yes">Yes, install the app</button><button type="button" class="pt-no">No, thanks</button></div><div class="pt-hint">F or tap to continue</div>';
 d.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;e.preventDefault();e.stopPropagation();next();});
 d.querySelector('.pt-yes').addEventListener('click',e=>{e.stopPropagation();choose(true);});d.querySelector('.pt-no').addEventListener('click',e=>{e.stopPropagation();choose(false);});
 for(const b of d.querySelectorAll('button'))b.addEventListener('pointerenter',()=>sfx('menuHover',.6));
 window.addEventListener('keydown',e=>{if(!UI.open)return;if(UI.choice){if(e.code==='Escape'||e.code==='KeyN'){e.preventDefault();choose(false);}else if(e.code==='KeyY'){e.preventDefault();choose(true);}return;}if(['Space','Enter','NumpadEnter','Escape'].includes(e.code)){e.preventDefault();e.stopPropagation();if(e.code==='Escape'&&!SC.on)close();else next();}},true);
 holder().appendChild(d);return UI.el=d;}
function show(){const d=box(),L=UI.lines[UI.i];if(!L){close();return;}d.hidden=false;const n=d.querySelector('.pt-name');n.textContent=L.who==='you'?'You':SP().SUP[UI.key].name;n.classList.toggle('you',L.who==='you');UI.started=performance.now();UI.shown=0;d.querySelector('.pt-text').textContent='';const last=UI.i===UI.lines.length-1;
 d.querySelector('.pt-choices').hidden=true;d.querySelector('.pt-hint').hidden=false;d.querySelector('.pt-hint').textContent=last&&UI.offer?'':last?'F or tap to close':'F or tap to continue';UI.choice=false;}
/* the text appears a little at a time; the offer's buttons once its last line is out */
function type(){if(!UI.open||!UI.el)return;const L=UI.lines[UI.i];if(!L)return;const n=Math.min(L.text.length,Math.floor((performance.now()-UI.started)/22));if(n!==UI.shown){UI.shown=n;UI.el.querySelector('.pt-text').textContent=L.text.slice(0,n);}
 if(n>=L.text.length&&UI.offer&&UI.i===UI.lines.length-1&&!UI.choice){UI.choice=true;const ch=UI.el.querySelector('.pt-choices');ch.hidden=false;UI.el.querySelector('.pt-hint').hidden=true;for(const b of ch.querySelectorAll('button'))b.disabled=false;}
 if(UI.closeAt&&performance.now()>UI.closeAt)close();}
function next(){if(!UI.open||UI.busy)return;const L=UI.lines[UI.i];if(L&&UI.shown<L.text.length){UI.started=-1e9;type();return;}if(UI.choice)return;sfx('menuClick',.7);if(UI.i<UI.lines.length-1){UI.i++;show();}else{const f=UI.after;close();f?.();}}
function open(key,lines,opt={}){UI.key=key;UI.lines=lines;UI.i=0;UI.open=true;UI.offer=!!opt.offer;UI.after=opt.after||null;UI.closeAt=opt.closeIn?performance.now()+opt.closeIn:0;UI.busy=false;/* V22.4: when they offer the app, the mouse is let go so you can click Yes or No */if(UI.offer){try{document.exitPointerLock?.();}catch(_){}}show();talkPing(key);}
function close(){UI.open=false;UI.choice=false;UI.offer=false;UI.closeAt=0;if(UI.el)UI.el.hidden=true;}
async function choose(yes){if(!UI.choice||UI.busy)return;sfx('menuClick',.8);const key=UI.key,S=SP().SUP[key];if(!yes){UI.lines=[{who:'you',text:'No, thanks.'},{who:'sup',text:S.no}];UI.i=0;UI.offer=false;show();return;}
 UI.busy=true;for(const b of UI.el.querySelectorAll('.pt-choices button'))b.disabled=true;const sim=C()?.sim;if(!sim){UI.busy=false;return;}
 let res=null;try{if(online(sim))res=await tool('install',{key});else{res=SP().install(sim,key,sim.player,sim.player.id||'player',hourOf(sim));if(res.ok){sim.profile.darkWeb=true;sim.dirty=true;try{C()?.save?.();}catch(_){}}}}catch(e){res={ok:false,reason:e?.message||'That did not work.'};}
 UI.busy=false;if(!res?.ok){UI.lines=[{who:'sup',text:res?.reason||'Not now.'}];UI.i=0;UI.offer=false;show();return;}
 if(online(sim))sim.onlineDarkWeb=true;close();startScene(key);}
function talkPing(key){const sim=C()?.sim;if(!sim)return;if(online(sim)){tool('talk',{key}).catch(()=>{});}else SP()?.talking(sim,key,sim.player.id||'player',8);}
/* ---- what F does near a supplier ---- */
function prompt(sim){if(UI.open||SC.on||root.CityPoopShop?.isOpen||!sim?.player||sim.player.vehicleId||sim.player.mode!=='onFoot')return null;const n=SP()?.near(sim,sim.player);return n?{action:'interact',text:'Talk to '+n.name}:null;}
function press(sim){if(SC.on)return true;/* V18.4: F again closes the paper menu */if(root.CityPoopShop?.isOpen){root.CityPoopShop.close();return true;}if(UI.open){next();return true;}if(!sim?.player||sim.player.vehicleId||sim.player.mode!=='onFoot')return false;const n=SP()?.near(sim,sim.player);if(!n)return false;
 const S=SP().SUP[n.key],kind=SP().talkKind(sim,n.key,hourOf(sim),hasApp(sim)),seed=Math.floor(performance.now()/1000);
 if(kind==='day')open(n.key,[{who:'sup',text:SP().line(n.key,'day',seed)}]);
 else if(kind==='menu'){/* V18.4: the paper menu */root.CityPoopShop?.open(n.key).then(ok=>{if(!ok)open(n.key,[{who:'sup',text:SP().line(n.key,'soon',seed)}]);});}
 else if(kind==='soon')open(n.key,[{who:'sup',text:SP().line(n.key,'soon',seed)}]);
 else if(kind==='intro')open(n.key,[{who:'sup',text:S.intro[0]},{who:'you',text:S.intro[1]},{who:'sup',text:S.intro[2]},{who:'sup',text:S.intro[3]}],{offer:true});
 else return false;return true;}
/* ---- the install scene ---- */
const SC={on:false,key:null,t0:0,from:null,to:null,phase:''};
const LEN=root.CityPoopSuppliers?.INSTALL||8;
function startScene(key){const sim=C()?.sim;if(!sim)return;const a=(sim.world.alleys||[]).find(q=>q.key===key);if(!a)return;try{C()?.phone?.active&&C().phone.close?.();}catch(_){}
 const spot=PA().world(a,a.plan.points.customer),n=SP().npcOf(sim,key);SC.on=true;SC.key=key;SC.t0=CLK;SC.from={x:sim.player.x,z:sim.player.z};SC.to=spot;SC.done=false;SC.slid=false;SC.npc=n?.id;SC.chimed=false;SC.clicked=false;SC.noted=false;SC.yaw=n?Math.atan2(n.x-spot.x,n.z-spot.z):spot.yaw;}
function sceneStep(view,t){/* the drawn frame may hold a copy of the player: move the real one */const sim=C()?.sim||view,p=sim.player;if(!online(sim)&&!SC.slid){const k=Math.min(1,t/.7),e=k*k*(3-2*k);p.x=SC.from.x+(SC.to.x-SC.from.x)*e;p.z=SC.from.z+(SC.to.z-SC.from.z)*e;p.vx=p.vz=0;if(k>=1)SC.slid=true;}
 if(!online(sim)){p.yaw=SC.yaw;if(sim.camera&&t<.1)sim.camera.yaw=SC.yaw;}
 try{C()?.clearInput?.();}catch(_){}
 if(t>3.35&&!SC.clicked){SC.clicked=true;click();}if(t>5.6&&!SC.chimed){SC.chimed=true;chime();}
 if(t>7.0&&!SC.noted){SC.noted=true;try{const ph=C()?.phone;if(ph?.notify)ph.notify('Dark Web','App installed. Buyers will find you here.');else sim.emit?.('notice',{message:'Dark Web app installed.'});}catch(_){}open(SC.key,[{who:'sup',text:SP().SUP[SC.key].yes}],{closeIn:5200});}
 if(t>=LEN){SC.on=false;try{const ph=C()?.phone;if(ph?.active&&ph.page==='home')ph.render();}catch(_){}}}
/* ---- props and poses (after the game has posed everyone this frame) ---- */
let P3=null;
function props(T){if(P3)return P3;const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:o.r??.6,metalness:o.m??0});
 const mk=()=>{const g=new T.Group();return g;};
 /* the phone: a black slab with a screen we draw on */const cv=document.createElement('canvas');cv.width=128;cv.height=256;const tex=new T.CanvasTexture(cv);if(T.SRGBColorSpace)tex.colorSpace=T.SRGBColorSpace;
 const phone=mk();const body=new T.Mesh(new T.BoxGeometry(.072,.148,.009),M('#141416',{r:.35,m:.4}));phone.add(body);const scr=new T.Mesh(new T.PlaneGeometry(.064,.136),new T.MeshStandardMaterial({map:tex,emissive:'#ffffff',emissiveMap:tex,emissiveIntensity:.9,roughness:.3}));scr.position.z=.0047;phone.add(scr);
 /* the thumb drive: a red body, a steel plug */const usb=mk();const ub=new T.Mesh(new T.BoxGeometry(.018,.052,.009),M('#c0262a',{r:.45}));usb.add(ub);const up=new T.Mesh(new T.BoxGeometry(.012,.013,.0046),M('#c9ccd0',{r:.25,m:.9}));up.position.y=.0325;usb.add(up);const ul=new T.Mesh(new T.BoxGeometry(.006,.004,.0095),M('#ffd24a',{r:.4}));ul.position.y=-.02;usb.add(ul);
 /* a bottle in a brown paper bag */const bottle=mk();const bag=new T.Mesh(new T.CylinderGeometry(.034,.038,.16,12),M('#9b7448',{r:.95}));bottle.add(bag);const neck=new T.Mesh(new T.CylinderGeometry(.012,.02,.07,10),M('#3d5a2a',{r:.2,m:.1}));neck.position.y=.11;bottle.add(neck);const cap=new T.Mesh(new T.CylinderGeometry(.013,.013,.012,10),M('#c9a24e',{r:.3,m:.6}));cap.position.y=.152;bottle.add(cap);
 /* a bag of crisps */const crisps=mk();const cb=new T.Mesh(new T.BoxGeometry(.11,.15,.035),M('#e8b020',{r:.35,m:.2}));crisps.add(cb);const cs=new T.Mesh(new T.BoxGeometry(.112,.04,.037),M('#c0262a',{r:.35,m:.2}));cs.position.y=.03;crisps.add(cs);
 /* a cartoon poop: three soft swirls and a tip */const poop=mk();const pm=M('#6b4226',{r:.55});[[.042,.0],[.032,.028],[.022,.05]].forEach(([r,y])=>{const t=new T.Mesh(new T.TorusGeometry(r*.72,r*.42,8,16),pm);t.rotation.x=Math.PI/2;t.position.y=y;poop.add(t);});const tip=new T.Mesh(new T.ConeGeometry(.012,.026,10),pm);tip.position.y=.074;poop.add(tip);for(const e of[-1,1]){const eye=new T.Mesh(new T.SphereGeometry(.008,8,6),M('#ffffff'));eye.position.set(e*.013,.03,.032);poop.add(eye);}
 /* a small cardboard box */const cbox=mk();const bb=new T.Mesh(new T.BoxGeometry(.28,.2,.22),M('#b98a55',{r:.95}));cbox.add(bb);const bt=new T.Mesh(new T.BoxGeometry(.06,.202,.222),M('#d8c9a3',{r:.5}));cbox.add(bt);
 /* V18.4: the paper menu (both sides drawn) and a sealed box to hand over */const paper=mk();const pt=root.CityPoopKit?.menuTex?.(T,'held')||null;const pmesh=new T.Mesh(new T.PlaneGeometry(.21,.28),new T.MeshStandardMaterial({map:pt,color:pt?'#ffffff':'#f3ecd9',roughness:.9,side:T.DoubleSide}));paper.add(pmesh);const sbox=root.CityPoopCarry?.boxModel?.(T)||mk();
 for(const g of[phone,usb,bottle,crisps,poop,cbox,paper,sbox])g.traverse(o=>{if(o.isMesh){o.castShadow=false;o.frustumCulled=false;}});
 return P3={phone,usb,bottle,crisps,poop,cbox,paper,sbox,screen:{cv,tex,state:''}};}
/* draw the phone's screen: off, the install with its bar, or done */
function screen(state,k){const S=P3.screen;const key=state+':'+Math.round(k*40);if(S.state===key)return;S.state=key;const g=S.cv.getContext('2d'),W=128,H=256;g.fillStyle='#000';g.fillRect(0,0,W,H);if(state==='off'){g.fillStyle='#0c0c10';g.fillRect(0,0,W,H);S.tex.needsUpdate=true;return;}
 const img=screen.img||(screen.img=Object.assign(new Image(),{src:ICON}));if(img.complete&&img.naturalWidth)g.drawImage(img,14,40,100,100);g.fillStyle='#e8e2d8';g.textAlign='center';g.font='bold 13px "Segoe UI",sans-serif';g.fillText(state==='done'?'Installed':'Installing...',W/2,166);g.fillText('Dark Web',W/2,30);
 g.fillStyle='#2a1010';g.fillRect(16,182,96,8);g.fillStyle='#d8322a';g.fillRect(16,182,96*(state==='done'?1:k),8);if(state==='done'){g.strokeStyle='#5fd06a';g.lineWidth=4;g.beginPath();g.moveTo(52,212);g.lineTo(62,222);g.lineTo(80,202);g.stroke();}S.tex.needsUpdate=true;}
const S01=(t,a,b)=>{const k=Math.min(1,Math.max(0,(t-a)/(b-a)));return k*k*(3-2*k);};
const mix=(a,b,k)=>a+(b-a)*k;
function setArm(r,side,x,z,fx,k){if(k<=0)return;const arm=r['arm'+side],fore=r['forearm'+side];if(!arm||!fore)return;arm.rotation.x=mix(arm.rotation.x,x,k);arm.rotation.z=mix(arm.rotation.z,z,k);fore.rotation.x=mix(fore.rotation.x,fx,k);}
function hold(r,side,obj,pos,rot){const hand=r['hand'+side];if(!hand)return;if(obj.parent!==hand)hand.add(obj);obj.position.set(...pos);obj.rotation.set(...rot);obj.visible=true;}
function hide(...objs){for(const o of objs)if(o)o.visible=false;}
const modelOf=(scene,id)=>scene.meshes?.people?.get(id)?.mesh||null;
const seenInstall={};
/* the scene runs on the frames' own clock (so a slow frame never skips a step) */let CLK=0;
function pose(scene,sim,dt){if(!sim?.world?.alleys||!scene?.T)return;CLK+=Math.min(.25,Math.max(0,Number(dt)||0));const T=scene.T,P=props(T);if(UI.open)type();
 const t=SC.on?CLK-SC.t0:-1;if(SC.on)sceneStep(sim,t);
 /* the talk ends if you take your phone out or walk off */if(UI.open&&!SC.on&&!UI.busy){const n=SP()?.npcOf(sim,UI.key),me0=C()?.sim?.player;if(C()?.phoneOpen||!n||!me0||Math.hypot(n.x-me0.x,n.z-me0.z)>6.5)close();}
 if(SC.on||UI.open){try{C()?.clearInput?.();}catch(_){}}
 /* the player's side of the install: phone out (0-2 s), and taking it back (6.6-8 s) */
 const me=modelOf(scene,sim.player.id||'player')?.userData?.rig;
 if(SC.on&&me){const out=S01(t,.5,1.4)*(1-S01(t,1.9,2.4)),back=S01(t,6.5,7.0)*(1-S01(t,7.6,LEN));setArm(me,'R',-1.12,.1,-.32,Math.max(out,back));setArm(me,'R',-.5,.15,-1.45,S01(t,7.2,7.6)*(1-S01(t,7.6,LEN)));
  if(t<2.05||t>6.95)hold(me,'R',P.phone,[0,-.075,-.03],[-Math.PI/2+.3,0,0]);if(me.propRoot)me.propRoot.visible=false;screen(t<6.95?'off':'done',1);}
 else if(P.phone.parent&&me&&P.phone.parent===me.handR)hide(P.phone);
 /* every supplier near enough to be drawn */
 const bubbleWant=[];
 for(const n of sim.npcs||[]){if(!n.supplier||!String(n.id).startsWith('poop:'))continue;const r=modelOf(scene,n.id)?.userData?.rig;if(!r)continue;const key=n.supplier.key,act=n.supplier.act;
  hide(P.bottle.parent===r.handR?P.bottle:null,P.crisps.parent===r.handL?P.crisps:null,P.poop.parent===r.handR?P.poop:null,P.cbox.parent===r.handR?P.cbox:null,P.paper.parent===r.handL?P.paper:null,P.sbox.parent===r.handR?P.sbox:null);
  /* V18.4: holding up the paper menu; handing a box over (picked up, held out, let go) */
  if(act==='menu'){setArm(r,'L',-1.05,-.2,-1.0,1);setArm(r,'R',-.95,.25,-1.15,1);hold(r,'L',P.paper,[.06,-.12,-.05],[-.25,.4,0]);}
  if(act==='hand'){const k=key+':h:'+(n.supplier.t0||0);if(seenInstall[k]===undefined)seenInstall[k]=CLK;const th=CLK-seenInstall[k],out=S01(th,.35,.9)*(1-S01(th,1.7,2.2));setArm(r,'L',-1.1,-.2,-.35,out);setArm(r,'R',-1.1,.2,-.35,out);if(th>.3&&th<1.45)hold(r,'R',P.sbox,[-.13,-.1,-.12],[0,0,0]);if(th>4)delete seenInstall[k];}
  if(act==='drink'&&n.mode==='drink'){if(r.cup)r.cup.visible=false;hold(r,'R',P.bottle,[0,-.07,-.045],[0,0,0]);}
  else if(act==='snack'){hold(r,'L',P.crisps,[0,-.08,-.04],[0,0,0]);const bite=Math.max(0,Math.sin(sim.time*1.7+key.length));setArm(r,'R',-.75,.25,-2.0,bite);}
  else if(act==='poop'){hold(r,'R',P.poop,[0,-.07,-.05],[0,0,0]);const bite=Math.max(0,Math.sin(sim.time*1.3+key.length));setArm(r,'R',-.85,.25,-1.95,bite);setArm(r,'R',-.35,.15,-1.2,1-bite);}
  else if(act==='boxes'&&n.mode==='idle'){hold(r,'R',P.cbox,[-.12,-.12,-.1],[0,0,0]);setArm(r,'R',-.5,.15,-1.15,1);setArm(r,'L',-.5,-.15,-1.15,1);}
  if(act==='talk'&&sim.player&&Math.hypot(sim.player.x-n.x,sim.player.z-n.z)<14&&!UI.open)bubbleWant.push(n);
  /* installing: the supplier's side, by the time since this page saw it start */
  if(act==='install'){const k=key+':'+(n.supplier.t0||0);if(seenInstall[k]===undefined)seenInstall[k]=CLK;const ti=CLK-seenInstall[k];
   setArm(r,'L',-1.12,-.1,-.32,S01(ti,1.2,1.9)*(1-S01(ti,2.0,2.5)));setArm(r,'L',-.55,-.3,-1.35,S01(ti,2.0,2.5)*(1-S01(ti,6.4,6.7)));setArm(r,'L',-1.12,-.1,-.32,S01(ti,6.4,6.8)*(1-S01(ti,7.1,7.6)));
   setArm(r,'R',.18,.08,-.4,S01(ti,2.0,2.4)*(1-S01(ti,2.5,2.9))+S01(ti,5.9,6.1)*(1-S01(ti,6.3,6.6)));setArm(r,'R',-.6,.35,-1.3,S01(ti,2.6,3.2)*(1-S01(ti,5.6,6.0)));
   const mine=SC.on&&SC.key===key;if(ti>=2.05&&ti<=6.95){hold(r,'L',P.phone,[0,-.075,-.035],[-Math.PI/2+.6,0,0]);const k2=S01(ti,3.4,5.6);screen(ti<3.4?'off':ti<5.6?'go':'done',k2);}
   else if(!mine&&P.phone.parent===r.handL)hide(P.phone);
   if(ti>=2.35&&ti<3.4||ti>=5.6&&ti<6.3){hold(r,'R',P.usb,[0,-.07,-.03],[Math.PI/2,0,0]);}else if(ti>=3.4&&ti<5.6&&P.phone.parent){if(P.usb.parent!==P.phone)P.phone.add(P.usb);P.usb.position.set(0,-.1,0);P.usb.rotation.set(0,0,Math.PI);P.usb.visible=true;}else hide(P.usb);
   if(ti>LEN+.5)delete seenInstall[k];}
  else if(P.phone.parent===r.handL&&!SC.on){hide(P.phone,P.usb);}}
 bubbles(scene,bubbleWant,sim);}
/* ---- a speech bubble over someone talking to themselves ---- */
const BUB={el:null,id:null,text:'',until:0};
function bubbles(scene,list,sim){const n=list.sort((a,b)=>Math.hypot(sim.player.x-a.x,sim.player.z-a.z)-Math.hypot(sim.player.x-b.x,sim.player.z-b.z))[0];if(!n){if(BUB.el)BUB.el.hidden=true;BUB.id=null;return;}
 if(!BUB.el){css();BUB.el=document.createElement('div');BUB.el.className='poop-bubble';holder().appendChild(BUB.el);}const now=performance.now();if(BUB.id!==n.id||now>BUB.until){BUB.id=n.id;BUB.text=SP().line(n.supplier.key,'self',Math.floor(now/6500));BUB.until=now+6500;BUB.el.textContent=BUB.text;}
 const cam=scene.camera,v=new scene.T.Vector3(n.x,(n.y||0)+2.15,n.z).project(cam);if(v.z>1||Math.abs(v.x)>1.1||Math.abs(v.y)>1.1){BUB.el.hidden=true;return;}const c=scene.renderer?.domElement||scene.canvas,rect=c?.getBoundingClientRect?.()||{left:0,top:0,width:innerWidth,height:innerHeight};
 BUB.el.hidden=false;BUB.el.style.left=(rect.left+(v.x+1)/2*rect.width)+'px';BUB.el.style.top=(rect.top+(1-v.y)/2*rect.height)+'px';}
root.CityPoopTalk={prompt,press,pose,hasApp,_props:()=>P3,_clock:()=>CLK,get open(){return UI.open||SC.on;},get scene(){return SC.on?{key:SC.key,t:CLK-SC.t0}:null;},_ui:UI};
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLATDO City: car trunks (V18.5). Game only. The rules (whose car, stopped, from its back, four slots, a box only ever in
 * one place) are poop-trunks.js (city-poop-trunks.js here; online the room host keeps them: cityTool 'trunk').
 * - At the back of your own car on foot, the game's F prompt says "Open Trunk" (E still gets in). On a phone it is the
 *   usual action button.
 * - F opens it: the lid swings up (the car model's own hinge) and the Trunk Storage screen opens, in the game's panel
 *   style: four slots, each with the poop's picture, name, stink tier in its colour and what you paid; "Trunk Storage — n/4".
 *   Put in the box from your hands, or Take one out (only with empty hands). Your character reaches in; the box is lowered
 *   in or lifted out. F, Esc or the cross closes it and the lid comes down; walking off closes it too.
 * - A closed trunk lets no smell out; open, the strongest tier inside leaks its trail (city-poop-carry.js). */
(function(root){'use strict';
const C=()=>root.PlatdoCity,TR=()=>root.CityPoopTrunks,G=()=>root.CityPoopGoods,M=()=>root.CityPoopModels,VV=()=>root.CityVehicles;
const online=sim=>!!sim?.onlineRoom;
const tool=(op,q={})=>root.PlatdoFriends.action('cityTool',{tool:'trunk',op,...q});
const sfx=(n,v=.8)=>{try{C()?.audio?.sample?.(n,v,0);}catch(_){}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>'$'+Math.round(v).toLocaleString('en-US');
const S={open:false,vid:null,trunk:null,busy:false,msg:'',el:null,clock:0,reach:0,reachKind:null};
/* a soft latch thunk for the lid (and a lighter one when a box goes in or out) */
function thunk(k=1){try{const a=C()?.audio,ctx=a?.context||a?.ctx;if(!ctx||ctx.state!=='running')return;const out=a.master||a.output||ctx.destination,t=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(150*k,t);o.frequency.exponentialRampToValueAtTime(55*k,t+.12);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.32/k,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.2);o.connect(g);g.connect(out);o.start(t);o.stop(t+.22);
 const n=ctx.createBuffer(1,Math.round(ctx.sampleRate*.06),ctx.sampleRate),d=n.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g2=ctx.createGain();src.buffer=n;f.type='lowpass';f.frequency.value=900*k;g2.gain.value=.18/k;src.connect(f);f.connect(g2);g2.connect(out);src.start(t);}catch(_){}}
function css(){if(document.getElementById('pt-style'))return;const s=document.createElement('style');s.id='pt-style';s.textContent=`
#poopTrunk{position:absolute;left:50%;bottom:max(18px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:56;width:min(860px,calc(100% - 24px));box-sizing:border-box;font-family:"Segoe UI",system-ui,sans-serif;color:var(--v2-ink,#f3f5f7);
 background:var(--v2-panel,rgba(18,23,30,.92));border:1px solid var(--v2-line,rgba(255,255,255,.12));border-radius:22px;box-shadow:var(--v2-shadow,0 24px 70px rgba(0,0,0,.55));padding:18px 20px 16px;backdrop-filter:blur(14px) saturate(1.1);-webkit-backdrop-filter:blur(14px) saturate(1.1);animation:pt-in .22s ease-out}
#poopTrunk[hidden]{display:none}
@keyframes pt-in{from{opacity:0;transform:translate(-50%,18px)}to{opacity:1;transform:translate(-50%,0)}}
#poopTrunk .pt-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:12px}
#poopTrunk .pt-eyebrow{font:800 11px/1 "Segoe UI",sans-serif;letter-spacing:.2em;text-transform:uppercase;color:var(--v2-accent,#c8f04f)}
#poopTrunk h2{margin:5px 0 0;font:800 clamp(20px,2.6vw,26px)/1.1 "Segoe UI",sans-serif;letter-spacing:-.01em}
#poopTrunk .pt-cap{display:inline-flex;gap:4px;margin-left:10px;vertical-align:middle}
#poopTrunk .pt-cap i{width:9px;height:9px;border-radius:50%;background:rgba(255,255,255,.14)}
#poopTrunk .pt-cap i.on{background:var(--v2-accent,#c8f04f)}
#poopTrunk .pt-x{width:42px;height:42px;flex:none;border-radius:50%;border:1px solid var(--v2-line,rgba(255,255,255,.12));background:var(--v2-raise,rgba(255,255,255,.06));color:inherit;font:700 20px/1 "Segoe UI",sans-serif;cursor:pointer}
#poopTrunk .pt-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
#poopTrunk .pt-slot{position:relative;border-radius:16px;border:1px solid var(--v2-line,rgba(255,255,255,.12));background:rgba(255,255,255,.03);padding:10px 10px 10px;display:grid;gap:6px;align-content:start;min-height:206px;box-sizing:border-box}
#poopTrunk .pt-slot.empty{border-style:dashed;place-content:center;text-align:center;color:var(--v2-dim,rgba(255,255,255,.45));font:600 13px/1.3 "Segoe UI",sans-serif}
#poopTrunk .pt-slot .pt-n{position:absolute;left:10px;top:8px;font:800 11px/1 "Segoe UI",sans-serif;color:var(--v2-dim,rgba(255,255,255,.45))}
#poopTrunk .pt-slot img{width:100%;aspect-ratio:1.25;object-fit:contain;border-radius:11px;background:radial-gradient(circle at 50% 60%,rgba(255,255,255,.1),rgba(255,255,255,.02) 70%)}
#poopTrunk .pt-name{font:750 14px/1.2 "Segoe UI",sans-serif}
#poopTrunk .pt-tier{display:inline-flex;align-items:center;gap:6px;font:800 11.5px/1 "Segoe UI",sans-serif;letter-spacing:.06em;text-transform:uppercase}
#poopTrunk .pt-tier i{width:11px;height:11px;border-radius:50%;flex:none}
#poopTrunk .pt-paid{font:600 12.5px/1.2 "Segoe UI",sans-serif;color:var(--v2-muted,rgba(255,255,255,.7))}
#poopTrunk button.pt-btn{min-height:40px;border-radius:12px;border:1px solid var(--v2-line,rgba(255,255,255,.12));background:var(--v2-raise,rgba(255,255,255,.06));color:inherit;font:650 14px/1 "Segoe UI",sans-serif;cursor:pointer;padding:0 14px}
#poopTrunk button.pt-btn:hover:not(:disabled){background:var(--v2-raise-hover,rgba(255,255,255,.12));border-color:var(--v2-line-strong,rgba(255,255,255,.22))}
#poopTrunk button.pt-btn.primary{background:var(--v2-ink,#f3f5f7);color:#12161c;border-color:transparent;font-weight:800}
#poopTrunk button.pt-btn:disabled{opacity:.42;cursor:default}
#poopTrunk .pt-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:12px;flex-wrap:wrap}
#poopTrunk .pt-hands{display:flex;align-items:center;gap:9px;font:600 13.5px/1.3 "Segoe UI",sans-serif;color:var(--v2-muted,rgba(255,255,255,.7))}
#poopTrunk .pt-hands b{color:var(--v2-ink,#f3f5f7)}
#poopTrunk .pt-msg{min-height:18px;margin-top:8px;font:600 13px/1.3 "Segoe UI",sans-serif;color:var(--v2-danger,#ff7a6b)}
#poopTrunk .pt-keys{font:600 12px/1 "Segoe UI",sans-serif;color:var(--v2-dim,rgba(255,255,255,.45))}
#poopTrunk .pt-keys kbd{font:700 11px/1 "Segoe UI",sans-serif;border:1px solid var(--v2-line-strong,rgba(255,255,255,.22));border-radius:6px;padding:2px 6px;margin:0 2px}
@media (max-width:640px){#poopTrunk{padding:14px 12px 12px;border-radius:18px}#poopTrunk .pt-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}#poopTrunk .pt-slot{min-height:0}#poopTrunk .pt-slot img{aspect-ratio:1.6}#poopTrunk .pt-keys{display:none}}
@media (max-height:560px){#poopTrunk .pt-slot img{aspect-ratio:2.2}#poopTrunk .pt-slot{min-height:0}}
`;document.head.appendChild(s);}
const holder=()=>document.getElementById('cityRoot')||document.body;
function box(){if(S.el)return S.el;css();const d=document.createElement('div');d.id='poopTrunk';d.hidden=true;d.setAttribute('role','dialog');d.setAttribute('aria-label','Trunk storage');
 d.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.classList.contains('pt-x'))return close();if(b.dataset.take!=null)return take(+b.dataset.take);if(b.classList.contains('pt-put'))return put();});
 d.addEventListener('pointerover',e=>{const b=e.target.closest('button');if(b&&!b.disabled&&b!==S.hoverBtn){S.hoverBtn=b;sfx('menuHover',.8);}});
 window.addEventListener('keydown',e=>{if(!S.open)return;if(e.code==='Escape'||e.code==='KeyF'){e.preventDefault();e.stopPropagation();close();}else if(/^Digit[1-4]$/.test(e.code)){e.preventDefault();e.stopPropagation();take(+e.code.slice(5)-1);}},true);
 holder().appendChild(d);return S.el=d;}
const carried=sim=>online(sim)?sim.onlinePoopCarry:sim.profile?.poopCarry;
const vehicleOf=(sim,id)=>(sim.vehicles||[]).find(v=>v.id===id)||null;
const carName=v=>VV()?.byId?.[v?.typeId]?.name||'Car';
function boxesOf(sim){if(S.trunk)return S.trunk.boxes;const rec=TR()?.ownedRec(sim.profile,{id:S.vid});return rec?.trunk||[];}
function render(){const sim=C()?.sim,d=box();if(!sim||!S.open){d.hidden=true;return;}const v=vehicleOf(sim,S.vid),list=boxesOf(sim),cap=TR().CAP,hand=carried(sim),hp=hand&&G()?.byId?.[hand.poop];
 const slot=i=>{const b=list[i];if(!b)return`<div class="pt-slot empty"><span class="pt-n">${i+1}</span>Empty</div>`;const p=G().byId[b.poop],t=G().tierOf(b.poop),pic=M()?.preview(b.poop)||'',dark=t.n===5;
  return`<div class="pt-slot"><span class="pt-n">${i+1}</span><img src="${pic}" alt="${esc(p?.name)}" draggable="false"><b class="pt-name">${esc(p?.name||b.poop)}</b><span class="pt-tier" style="color:${dark?'#cfcfcf':t.color}"><i style="background:${t.color};box-shadow:0 0 0 2px ${dark?t.rim:'rgba(0,0,0,.25)'}"></i>${esc(t.name)}</span><span class="pt-paid">Paid ${money(b.paid)}</span><button class="pt-btn" data-take="${i}" ${hand||S.busy?'disabled':''} title="${hand?'Your hands are full':'Take it out'}">Take</button></div>`;};
 d.innerHTML=`<div class="pt-head"><div><div class="pt-eyebrow">${esc(carName(v))}</div><h2>Trunk Storage — ${list.length}/${cap}<span class="pt-cap">${Array.from({length:cap},(_,i)=>`<i class="${i<list.length?'on':''}"></i>`).join('')}</span></h2></div><button class="pt-x" aria-label="Close the trunk">✕</button></div>
 <div class="pt-grid">${Array.from({length:cap},(_,i)=>slot(i)).join('')}</div>
 <div class="pt-foot"><div class="pt-hands">${hp?`<span style="width:12px;height:12px;border-radius:50%;background:${G().tierOf(hand.poop).color};box-shadow:0 0 0 2px ${G().tierOf(hand.poop).rim}"></span>In your hands: <b>${esc(hp.name)}</b>`:'Your hands are empty.'}</div>
 <div style="display:flex;align-items:center;gap:12px"><span class="pt-keys"><kbd>F</kbd> or <kbd>Esc</kbd> closes · <kbd>1</kbd>–<kbd>4</kbd> takes</span><button class="pt-btn primary pt-put" ${!hp||list.length>=cap||S.busy?'disabled':''}>${list.length>=cap?'Trunk full':'Put in trunk'}</button></div></div>
 <div class="pt-msg" role="status">${esc(S.msg)}</div>`;d.hidden=false;}
/* ---- the prompt and F ---- */
function nearMine(sim){const p=sim?.player,T=TR();if(!p||!T||p.vehicleId||p.mode!=='onFoot'||p.health<=0)return null;const n=T.near(sim,p);if(!n||!T.ownedRec(sim.profile,n.v))return null;if(Math.hypot(n.v.vx||0,n.v.vz||0)>.8)return null;return n.v;}
function prompt(sim){if(S.open||root.CityPoopShop?.isOpen||root.CityPoopTalk?.open)return null;const v=nearMine(sim);return v?{action:'interact',text:'Open Trunk',trunk:v.id}:null;}
function press(sim){if(S.open){close();return true;}if(root.CityPoopShop?.isOpen||root.CityPoopTalk?.open)return false;const v=nearMine(sim);if(!v)return false;openFor(sim,v);return true;}
async function openFor(sim,v){S.vid=v.id;S.trunk=null;S.msg='';S.busy=true;S.open=true;try{C()?.phone?.active&&C().phone.close?.();}catch(_){}
 let r;try{r=online(sim)?await tool('open',{vehicle:v.id}):TR().open(sim,v,{id:sim.player.id||'player',profile:sim.profile,actor:sim.player});}catch(e){r={ok:false,reason:e?.message||'Not now.'};}
 S.busy=false;if(!S.open)return;if(!r?.ok){S.open=false;box().hidden=true;try{sim.emit?.('notice',{message:r?.reason||'Not now.'});}catch(_){}return;}
 S.trunk=r.trunk||null;S.lastOp=S.clock;if(online(sim))v.trunkOpen=true;thunk(1);sfx('menuClick',.6);render();}
async function close(){if(!S.open)return;const sim=C()?.sim,v=sim&&vehicleOf(sim,S.vid);S.open=false;S.trunk=null;if(S.el)S.el.hidden=true;if(!sim||!v)return;
 if(online(sim)){v.trunkOpen=false;try{await tool('close',{vehicle:v.id});}catch(_){}}else TR().close(sim,v);setTimeout(()=>thunk(.85),520);}
async function put(){const sim=C()?.sim,v=sim&&vehicleOf(sim,S.vid);if(!v||S.busy)return;S.busy=true;S.msg='';render();let r;
 try{r=online(sim)?await tool('deposit',{vehicle:v.id}):TR().deposit(sim,v,{id:sim.player.id||'player',profile:sim.profile,actor:sim.player});}catch(e){r={ok:false,reason:e?.message||'Not now.'};}
 S.busy=false;if(!r?.ok){S.msg=r?.reason||'Not now.';render();return;}if(online(sim)){sim.onlinePoopCarry=null;v.trunkCount=r.trunk.boxes.length;}
 S.trunk=r.trunk;S.lastOp=S.clock;S.reach=.75;S.reachKind='put';sfx('menuClick',.8);setTimeout(()=>thunk(1.6),260);if(!online(sim))try{C()?.save?.();}catch(_){}render();}
async function take(i){const sim=C()?.sim,v=sim&&vehicleOf(sim,S.vid);if(!v||S.busy||!boxesOf(sim)[i])return;if(carried(sim)){S.msg='Your hands are full: put that box in first.';render();return;}S.busy=true;S.msg='';render();let r;
 try{r=online(sim)?await tool('take',{vehicle:v.id,index:i}):TR().take(sim,v,{id:sim.player.id||'player',profile:sim.profile,actor:sim.player},i);}catch(e){r={ok:false,reason:e?.message||'Not now.'};}
 S.busy=false;if(!r?.ok){S.msg=r?.reason||'Not now.';render();return;}if(online(sim)){sim.onlinePoopCarry=r.box;v.trunkCount=r.trunk.boxes.length;}
 S.trunk=r.trunk;S.lastOp=S.clock;S.reach=.75;S.reachKind='take';sfx('menuClick',.8);setTimeout(()=>thunk(1.6),120);if(!online(sim))try{C()?.save?.();}catch(_){}render();}
/* ---- every frame: alone, the trunks keep their counts and close when you walk off; the screen follows; you reach in ---- */
function frame(scene,sim,dt){dt=Math.min(.25,Math.max(0,Number(dt)||0));S.clock+=dt;const real=C()?.sim||sim;if(!real||!TR())return;
 if(!online(real))try{TR().step(real,[{id:real.player.id||'player',profile:real.profile,actor:real.player}]);}catch(_){}
 if(S.open){const v=vehicleOf(real,S.vid),p=real.player,b=v&&TR().backOf(v);
  if(!v||!(v.health>0)||p.vehicleId||p.health<=0||!b||Math.hypot(b.x-p.x,b.z-p.z)>3.4||(!online(real)&&!v.trunkOpen&&!S.busy)){close();}
  else{try{C()?.clearInput?.();}catch(_){}/* face the trunk */const want=Math.atan2(v.x-p.x,v.z-p.z);let dy=want-(p.yaw||0);dy=Math.atan2(Math.sin(dy),Math.cos(dy));p.yaw=(p.yaw||0)+dy*Math.min(1,dt*6);
   /* online the host's word on what is inside arrives with your saved cars: keep the screen in step */if(online(real)&&!S.busy){const rec=TR().ownedRec(real.profile,v);if(rec&&S.trunk&&JSON.stringify((rec.trunk||[]).map(x=>x.id))!==JSON.stringify(S.trunk.boxes.map(x=>x.id))&&S.clock-(S.lastOp||0)>1.5){S.trunk={...S.trunk,boxes:(rec.trunk||[]).map(x=>({...x}))};render();}}
   /* what is in your hands changed (online it arrives from the room host a moment later): the buttons follow */const hk=carried(real)?.id||'';if(hk!==S.handKey&&!S.busy){S.handKey=hk;render();}}}
 /* reaching in: both arms forward and down into the trunk, then back */
 if(S.reach>0){S.reach=Math.max(0,S.reach-dt);const r=scene?.playerMesh?.userData?.rig||scene?.meshes?.people?.get(real.player.id)?.mesh?.userData?.rig;if(r?.armL&&r?.armR){const k=Math.sin(Math.min(1,(.75-S.reach)/.75)*Math.PI);for(const s of['L','R']){const a=r['arm'+s],f=r['forearm'+s];a.rotation.x=-1.25*k+a.rotation.x*(1-k);a.rotation.z=(s==='L'?-.12:.12)*k+a.rotation.z*(1-k);if(f)f.rotation.x=-.35*k+f.rotation.x*(1-k);}}}}
root.CityPoopTrunkUI={prompt,press,frame,close,get open(){return S.open;},_S:S,_render:render};
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLATDO City: Dark Web buyers on the street (V18.6). Game only. The rules are poop-buyers.js (city-poop-buyers.js here;
 * online the room host runs the buyers: cityTool 'deals').
 * - Alone, the buyers' step runs with the game (solo()); online the host sends the buyer, their car and what they hold.
 * - At your waiting buyer, F: "Deliver The Royal Flush — $105,000" with the right box in your hands; with another box or
 *   empty hands you hear what they think of that.
 * - The handoff: you hold the box out, they take it (its trail goes with it), they hand you a bundle of cash and you take
 *   it; the money itself is paid once by the rules, with the money sound and a SALE COMPLETED notification.
 * - Dark Web notifications also show on the phone, whether or not the app is open.
 * - photo(buyerId): each buyer's photo, drawn from their own model (for the app). */
(function(root){'use strict';
const C=()=>root.PlatdoCity,BU=()=>root.CityPoopBuyers,G=()=>root.CityPoopGoods,online=sim=>!!sim?.onlineRoom;
const tool=(op,q={})=>root.PlatdoFriends.action('cityTool',{tool:'deals',op,...q});
const sfx=(n,v=.8)=>{try{C()?.audio?.sample?.(n,v,0);}catch(_){}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>'$'+Math.round(v).toLocaleString('en-US');
let CLK=0;
/* ---- alone: the buyers live in the game's own world ---- */
function solo(sim,dt,hour){if(!sim||online(sim)||!sim.profile?.darkWeb||!BU())return;try{BU().step(sim,dt,[{key:'player',profile:sim.profile,actor:sim.player}],{hour,notify:(k,m)=>{try{sim.emit('notice',{message:m});}catch(_){}},paid:()=>{try{C()?.save?.();}catch(_){}}});}catch(e){sim.poopBuyerError=String(e&&e.stack||e).slice(0,300);}}
/* ---- a Dark Web notice (alone or from the room host) also goes to the phone ---- */
function notice(msg){if(typeof msg!=='string'||!/^Dark Web:/.test(msg))return;const t=msg.replace(/^Dark Web:\s*/,'');try{C()?.phone?.notify?.('Dark Web',t);}catch(_){}if(/SALE COMPLETED/.test(t))sfx('cashPickup',1);root.CityDarkWebApp?.refresh?.();}
/* ---- your waiting buyer, near you ---- */
const carried=sim=>online(sim)?sim.onlinePoopCarry:sim.profile?.poopCarry;
function mine(sim){const p=sim?.player;if(!p||p.vehicleId||p.health<=0)return null;let best=null;for(const n of sim.npcs||[]){const b=n.buyer;if(!b)continue;const own=online(sim)?b.mine:b.key==='player';if(!own||b.phase!=='wait')continue;const d=Math.hypot(n.x-p.x,n.z-p.z);if(d<2.8&&(!best||d<best.d))best={n,d,b};}return best;}
const firstOf=b=>(BU()?.BY?.[b]?.name||'Buyer').split(' ')[0];
function prompt(sim){if(root.CityPoopTrunkUI?.open||root.CityPoopShop?.isOpen||root.CityPoopTalk?.open)return null;const m=mine(sim);if(!m)return null;const box=carried(sim),p=G()?.byId?.[m.b.poop];if(!p)return null;
 if(box&&box.poop===m.b.poop)return{action:'interact',text:'Deliver '+p.name+' — '+money(m.b.pay)};return{action:'interact',text:box?'Show '+firstOf(m.b.b)+' your box':'Talk to '+firstOf(m.b.b)};}
let busy=false;
/* (answers at once whether F was for a buyer; the request itself may finish a moment later online) */
function press(sim){const m=mine(sim);if(!m)return false;if(busy)return true;busy=true;const done=r=>{busy=false;if(r?.ok){sfx('menuClick',.6);return;}say(r?.who||BU()?.BY?.[m.b.b]?.name||'Buyer',r?.line||r?.reason||'Not now.');};
 if(online(sim))tool('deliver',{id:m.b.order}).then(done,e=>done({ok:false,reason:e?.message||'Not now.'}));else{let r;try{r=BU().deliver(sim,'player',m.b.order,{profile:sim.profile,actor:sim.player});}catch(e){r={ok:false,reason:e?.message||'Not now.'};}done(r);}return true;}
/* what a buyer says, under the middle of the screen for a few seconds */
let bubble=null,bubbleUntil=0;
function say(who,line){if(!bubble){bubble=document.createElement('div');bubble.id='poopDealSay';bubble.style.cssText='position:absolute;left:50%;bottom:22%;transform:translateX(-50%);z-index:55;max-width:min(560px,86vw);background:rgba(10,10,12,.86);color:#f1ece4;border:1px solid rgba(255,255,255,.14);border-radius:14px;padding:10px 16px;font:500 16px/1.35 "Segoe UI",system-ui,sans-serif;text-align:center;pointer-events:none;box-shadow:0 12px 30px rgba(0,0,0,.4)';(document.getElementById('cityRoot')||document.body).appendChild(bubble);}
 bubble.innerHTML='<b style="color:#e8574c;margin-right:6px">'+esc(String(who).split(' ')[0])+':</b>'+esc(line);bubble.style.display='block';bubbleUntil=CLK+3.6;sfx('menuHover',.7);}
/* ---- the handoff, drawn: the box held out and taken, then a bundle of cash handed back ---- */
const HAND=new Map();let CASH=null;
function cashModel(T){if(!CASH)CASH={bill:new T.MeshStandardMaterial({color:'#5f9a52',roughness:.8}),band:new T.MeshStandardMaterial({color:'#efe9d6',roughness:.7}),edge:new T.MeshStandardMaterial({color:'#3f7038',roughness:.85})};const g=new T.Group();g.name='poop-cash';
 const b=new T.Mesh(new T.BoxGeometry(.15,.032,.068),CASH.bill);g.add(b);const e=new T.Mesh(new T.BoxGeometry(.146,.026,.072),CASH.edge);g.add(e);/* the paper band round the middle sits just proud of the bills */const band=new T.Mesh(new T.BoxGeometry(.034,.038,.076),CASH.band);g.add(band);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false;}});/* a fat bundle, so it reads from the street */g.scale.setScalar(1.3);return g;}
const ease=k=>{k=Math.max(0,Math.min(1,k));return k*k*(3-2*k);};
function rigOf(scene,id){return scene?.meshes?.people?.get(id)?.mesh?.userData?.rig||null;}
function reach(r,k,lift=0){if(!r?.armL||!r?.armR)return;for(const s of['L','R']){const a=r['arm'+s],f=r['forearm'+s];a.rotation.x=a.rotation.x*(1-k)+(-1.25-lift)*k;a.rotation.z=a.rotation.z*(1-k)+(s==='L'?-.1:.1)*k;if(f)f.rotation.x=f.rotation.x*(1-k)+(-.3)*k;}}
function pose(scene,sim,dt){dt=Math.min(.25,Math.max(0,Number(dt)||0));CLK+=dt;if(bubble&&bubble.style.display!=='none'&&CLK>bubbleUntil)bubble.style.display='none';const T=scene?.T;if(!T||!sim)return;
 const me=sim.player,meId=me?.id||'player',seen=new Set();
 for(const n of sim.npcs||[]){const b=n.buyer;if(!b||b.phase!=='hand')continue;seen.add(n.id);let h=HAND.get(n.id);if(!h){h={t0:CLK,cash:null};HAND.set(n.id,h);}/* alone, the sale's own clock; online, from when the handoff was first seen */const run=!online(sim)&&sim.poopBuyers?.runs?.[b.order],t=run&&run.phase==='hand'?run.t:CLK-h.t0,own=online(sim)?b.mine:b.key==='player';
  /* the player it is handing to: you, or (online) whoever stands closest */const who=own?me:(sim.onlinePlayers||[]).reduce((m,p)=>!m||Math.hypot(p.x-n.x,p.z-n.z)<Math.hypot(m.x-n.x,m.z-n.z)?p:m,null);
  const nr=rigOf(scene,n.id);if(t<1.3)reach(nr,ease(t/.8)*(t<1.1?1:ease((1.3-t)/.2)));else if(t>1.35&&t<2.45)reach(nr,ease((t-1.35)/.4)*ease((2.45-t)/.25),-.1);
  if(own){const hold=root.CityPoopCarry?._holders?.get(meId),mr=rigOf(scene,meId)||scene.playerMesh?.userData?.rig;if(hold&&t<1.15){const k=ease(t/.9);hold.box.position.z=.33+.26*k;hold.box.position.y=.12+.05*k;reach(mr,k*.85);}if(t>1.8&&t<2.6)reach(mr,ease((t-1.8)/.35)*ease((2.6-t)/.25),-.05);}
  /* the cash bundle: from the buyer's hands to the player's, in a small arc */if(who&&t>1.45&&t<2.5){if(!h.cash){h.cash=cashModel(T);scene.scene.add(h.cash);}const k=ease((t-1.55)/.75),fy=n.yaw||0,from={x:n.x+Math.sin(fy)*.38,y:(n.y||0)+1.08,z:n.z+Math.cos(fy)*.38},wy=Math.atan2(n.x-who.x,n.z-who.z),to={x:who.x+Math.sin(wy)*.34,y:(who.y||0)+1.06,z:who.z+Math.cos(wy)*.34};
   h.cash.position.set(from.x+(to.x-from.x)*k,from.y+(to.y-from.y)*k+Math.sin(k*Math.PI)*.08,from.z+(to.z-from.z)*k);h.cash.rotation.set(0,fy,0);}else if(h.cash&&t>=2.5){h.cash.removeFromParent();h.cash=null;}}
 for(const[id,h]of HAND)if(!seen.has(id)){if(h.cash)h.cash.removeFromParent();HAND.delete(id);}}
/* ---- each buyer's photo, from their own model (drawn once, kept) ---- */
const PICS=new Map();
function photo(id,size=160){if(PICS.has(id))return PICS.get(id);const sc=C()?.scene,T=sc?.T,R=sc?.renderer,PM=root.CityPeopleModels,b=BU()?.BY?.[id];if(!T||!R||!PM||!b)return '';const a=BU().look(b);if(!a)return '';
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(24,1,.05,60);scene.add(new T.HemisphereLight(0xffffff,0x5d5650,1.5));const sun=new T.DirectionalLight(0xffffff,2.1);sun.position.set(1.4,2.6,2.6);scene.add(sun);const rim=new T.DirectionalLight(0xff8a7a,.9);rim.position.set(-2.4,2.2,-2.6);scene.add(rim);
 let url='';const m=PM.create(a,{modelDetail:5,lod:0});scene.add(m);m.updateMatrixWorld(true);PM.animate?.(m,{mode:'onFoot',speed:0},0,0);m.updateMatrixWorld(true);const box=new T.Box3().setFromObject(m),top=box.max.y;cam.position.set(.26,top-.12,1.12);cam.lookAt(0,top-.21,0);cam.updateProjectionMatrix();
 const rt=new T.WebGLRenderTarget(size,size,{samples:4});if(T.SRGBColorSpace)rt.texture.colorSpace=T.SRGBColorSpace;const prevRT=R.getRenderTarget(),prevC=R.getClearColor(new T.Color()),prevA=R.getClearAlpha();
 try{R.setRenderTarget(rt);R.setClearColor(0x17181b,1);R.clear(true,true,true);R.render(scene,cam);const px=new Uint8Array(size*size*4);R.readRenderTargetPixels(rt,0,0,size,size,px);const cv=document.createElement('canvas');cv.width=cv.height=size;const cx=cv.getContext('2d'),img=cx.createImageData(size,size);for(let y=0;y<size;y++)img.data.set(px.subarray((size-1-y)*size*4,(size-y)*size*4),y*size*4);cx.putImageData(img,0,0);url=cv.toDataURL('image/jpeg',.88);}
 catch(e){console.warn('buyer photo',id,e);}finally{R.setRenderTarget(prevRT);R.setClearColor(prevC,prevA);rt.dispose();m.traverse(o=>{if(o.isMesh)o.geometry?.dispose?.();});}
 if(url)PICS.set(id,url);return url;}
root.CityPoopDeals={solo,notice,prompt,press,pose,photo,say,_hand:HAND};
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLATDO City: noses, thieves and flushes on the street (V18.7). Game only. The rules are poop-thieves.js and
 * poop-buyers.js (city-poop-thieves.js / city-poop-buyers.js here; online the room host runs them).
 * - What people say when they smell a box shows in a small speech bubble over their head for a few seconds.
 * - A thief reaching for your box: arms out; then they run off with it, its trail behind them (city-poop-carry.js draws
 *   boxes in anyone's hands and boxes lying on the ground).
 * - A dropped box: F "Pick up box" when your hands are empty.
 * - A buyer home with a box: a few seconds after they go in, you hear the flush if you are near, and what they say. */
(function(root){'use strict';
const C=()=>root.PlatdoCity,TH=()=>root.CityPoopThieves,BU=()=>root.CityPoopBuyers,G=()=>root.CityPoopGoods,online=sim=>!!sim?.onlineRoom;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sfx=(n,v=.8)=>{try{C()?.audio?.sample?.(n,v,0);}catch(_){}};
let CLK=0;
/* ---- alone: the noses and thieves live in the game's own world ---- */
function solo(sim,dt){if(!sim||online(sim)||!TH())return;try{TH().step(sim,dt,[{key:'player',profile:sim.profile,actor:sim.player}],{notify:(k,m)=>{try{sim.emit('notice',{message:m});}catch(_){}},dirty:()=>{try{C()?.save?.();}catch(_){}}});}catch(e){sim.poopThiefError=String(e&&e.stack||e).slice(0,300);}}
/* ---- a dropped box near you ---- */
const carried=sim=>online(sim)?sim.onlinePoopCarry:sim.profile?.poopCarry;
function drops(sim){return online(sim)?(sim.onlinePoopDrops||[]):(sim.poopThieves?.drops||[]).map(d=>({id:d.id,poop:d.box.poop,x:d.x,y:d.y,z:d.z}));}
function near(sim){const p=sim?.player;if(!p||p.vehicleId||p.health<=0)return null;let best=null;for(const d of drops(sim)){const e=Math.hypot(d.x-p.x,d.z-p.z);if(e<1.7&&(!best||e<best.e))best={...d,e};}return best;}
function prompt(sim){const d=near(sim);if(!d)return null;if(carried(sim))return{action:'interact',text:'Your hands are full'};return{action:'interact',text:'Pick up box'};}
let busy=false;
function press(sim){const d=near(sim);if(!d)return false;if(carried(sim)||busy)return true;busy=true;const done=r=>{busy=false;if(r?.ok){sfx('menuClick',.7);if(online(sim)&&r.box)sim.onlinePoopCarry=r.box;}else try{root.CityPoopDeals?.say?.('You',r?.reason||'Not now.');}catch(_){}};
 if(online(sim))root.PlatdoFriends.action('cityTool',{tool:'thief',op:'pickup',id:d.id}).then(done,e=>done({ok:false,reason:e?.message}));else{let r;try{r=TH().pickup(sim,d.id,{profile:sim.profile,actor:sim.player});}catch(e){r={ok:false,reason:e?.message};}if(r.ok)try{C()?.save?.();}catch(_){}done(r);}return true;}
/* ---- speech bubbles over heads ---- */
const BUB=new Map();
function holder(){return document.getElementById('cityRoot')||document.body;}
function bubble(id){let b=BUB.get(id);if(!b){b=document.createElement('div');b.className='poop-say';b.style.cssText='position:absolute;z-index:54;transform:translate(-50%,-100%);max-width:240px;background:rgba(255,255,255,.95);color:#1d1b19;border-radius:12px;padding:6px 10px;font:600 13px/1.25 "Segoe UI",system-ui,sans-serif;box-shadow:0 6px 18px rgba(0,0,0,.28);pointer-events:none;text-align:center;white-space:normal';const tail=document.createElement('i');tail.style.cssText='position:absolute;left:50%;bottom:-6px;width:12px;height:12px;background:inherit;transform:translateX(-50%) rotate(45deg);border-radius:2px';b.appendChild(document.createElement('span'));b.appendChild(tail);holder().appendChild(b);b.t=0;BUB.set(id,b);}return b;}
function place(scene,b,x,y,z){const cam=scene?.camera,T=scene?.T,cv=scene?.renderer?.domElement;if(!cam||!T||!cv)return false;const v=new T.Vector3(x,y,z).project(cam);if(v.z>1||v.z<-1)return false;const r=cv.getBoundingClientRect(),hr=holder().getBoundingClientRect();b.style.left=(r.left-hr.left+(v.x+1)/2*r.width)+'px';b.style.top=(r.top-hr.top+(1-v.y)/2*r.height)+'px';return true;}
/* ---- the flush you hear from a buyer's house: a rush of water and a gurgle ---- */
function flushSound(gain){try{const a=C()?.audio,ctx=a?.context||a?.ctx;if(!ctx||ctx.state!=='running'||gain<=.01)return;const out=a.master||a.output||ctx.destination,t=ctx.currentTime,len=1.9,n=ctx.createBuffer(1,Math.round(ctx.sampleRate*len),ctx.sampleRate),d=n.getChannelData(0);
  for(let i=0;i<d.length;i++){const k=i/d.length;d[i]=(Math.random()*2-1)*Math.min(1,k*9)*Math.pow(1-k,1.6);}const src=ctx.createBufferSource(),bp=ctx.createBiquadFilter(),g=ctx.createGain();src.buffer=n;bp.type='bandpass';bp.Q.value=.9;bp.frequency.setValueAtTime(700,t);bp.frequency.exponentialRampToValueAtTime(260,t+len);g.gain.value=.55*gain;src.connect(bp);bp.connect(g);g.connect(out);src.start(t);
  for(let k=0;k<5;k++){const o=ctx.createOscillator(),og=ctx.createGain(),s=t+.7+k*.19;o.type='sine';o.frequency.setValueAtTime(220+Math.random()*90,s);o.frequency.exponentialRampToValueAtTime(90,s+.12);og.gain.setValueAtTime(.0001,s);og.gain.exponentialRampToValueAtTime(.16*gain,s+.02);og.gain.exponentialRampToValueAtTime(.0001,s+.14);o.connect(og);og.connect(out);o.start(s);o.stop(s+.16);}}catch(_){}}
const HEARD=new Set(),FL=new Map();
/* ---- every frame ---- */
function reach(r,k){if(!r?.armL||!r?.armR)return;for(const s of['L','R']){const a=r['arm'+s],f=r['forearm'+s];a.rotation.x=a.rotation.x*(1-k)+(-1.3)*k;if(f)f.rotation.x=f.rotation.x*(1-k)+(-.25)*k;}}
function pose(scene,sim,dt){dt=Math.min(.25,Math.max(0,Number(dt)||0));CLK+=dt;if(!scene||!sim)return;const me=sim.player,seen=new Set();
 /* what people say (alone: a line until a time; online: the line while it lasts) */
 for(const n of sim.npcs||[]){if(n.health<=0||n.dead||n.physical)continue;const line=online(sim)?n.poopLine:(n.poopLine&&n.poopLine.until>sim.time?n.poopLine.text:null);if(!line)continue;if(me&&Math.hypot(n.x-me.x,n.z-me.z)>30)continue;const b=bubble(n.id);if(b.firstChild.textContent!==line){b.firstChild.textContent=line;b.t=CLK;}b.style.display=place(scene,b,n.x,(n.y||0)+2.15,n.z)?'block':'none';seen.add(n.id);
  /* a thief grabbing: arms out */}
 for(const n of sim.npcs||[])if(n.thief&&n.thief.state==='grab')reach(scene.meshes?.people?.get(n.id)?.mesh?.userData?.rig,1);
 /* a buyer's flush, heard near their house */const fl=online(sim)?(sim.onlinePoopFlush||[]):(BU()?.flushesNear?.(sim,me)||[]);for(const f of fl){if(HEARD.has(f.id))continue;HEARD.add(f.id);const d=me?Math.hypot(f.x-me.x,f.z-me.z):99;flushSound(Math.max(0,1-d/45));FL.set(f.id,{...f,t:CLK});}
 for(const[id,f]of FL){if(CLK-f.t>4.2){FL.delete(id);continue;}const b=bubble('flush:'+id);const who=(BU()?.BY?.[f.b]?.name||'Someone').split(' ')[0];const txt=who+' (inside): '+f.line;if(b.firstChild.textContent!==txt)b.firstChild.textContent=txt;let gy=2.5;try{gy=sim.world.groundHeight(f.x,f.z,60);}catch(_){}b.style.display=place(scene,b,f.x,gy+3.4,f.z)?'block':'none';seen.add('flush:'+id);}
 for(const[id,b]of BUB)if(!seen.has(id)){b.remove();BUB.delete(id);}
 if(HEARD.size>200)HEARD.clear();}
root.CityPoopStreet={solo,prompt,press,pose,drops,_bub:BUB};
})(typeof globalThis!=='undefined'?globalThis:this);
/* V18.8: helmets for everyone on a bike, scooter or motorbike (the player, other players, people and the game's own riders).
 * - The kind follows the bike: a full-face helmet with a dark visor on a motorbike, a motocross helmet with a peak, chin bar
 *   and goggles on the dirt e-bikes, an open-face one on scooters and the other e-bikes, a vented cycling helmet on a bicycle.
 *   The colours come from who is wearing it, so the same rider always has the same helmet.
 * - Getting on, it is put on with both hands; it covers the hair (and any hat).
 * - Getting off normally, it is lifted off and tossed aside: it bounces and rolls, lies there for half a minute and goes.
 * - Thrown off in a crash it stays on. Once the rider is up again a few seconds pass (getting back on cancels them) and
 *   then it comes off and is tossed. A rider who is killed keeps it on.
 * Drawn only, on each page (it is never saved or sent). Called every frame after the people are posed (render loop). */
(function(root){'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,ease=q=>{q=clamp(q,0,1);return q*q*(3-2*q);},PI=Math.PI,TAU=PI*2;
const hash=s=>{let h=2166136261;s=String(s);for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return h>>>0;};
const SHELL=[0xd62d2d,0x1f5fbf,0xefefec,0x171717,0xf2b705,0x2a9d5c,0xe8641c,0x7b3fb5,0x9aa3ab,0xe83e8c,0x0f7c8c,0x3c4a5c];
const ACCENT=[0xffffff,0x111111,0xf2b705,0xd62d2d,0x1f5fbf,0x9aa3ab];
const PUT=.85,OFF=.8,RELEASE=.5,LIFE=30,POOL=12;
const recs=new Map(),lastFoot=new Map(),tossed=[],free=new Map();let clock=0;
/* which helmet for which bike */
function styleFor(d){if(!d)return'open';if(d.pedalOnly)return'bicycle';const s=d.bikeSpec;if(s)return['full-mx','pit-performance','compact-dirt'].includes(s.shape)?'dirt':'open';return d.silhouette==='scooter'?'open':'full';}
/* ---- the models: built round a unit head (centre at the origin, +y up, +z the face), then fitted to each skull ---- */
function build(T,style){const g=new T.Group();g.name='bike-helmet';g.userData.style=style;
 const shellM=new T.MeshStandardMaterial({color:0xffffff,roughness:.3,metalness:.08,side:T.DoubleSide}),accM=new T.MeshStandardMaterial({color:0xffffff,roughness:.42,metalness:.05,side:T.DoubleSide}),darkM=new T.MeshStandardMaterial({color:0x13171c,roughness:.16,metalness:.5,side:T.DoubleSide}),padM=new T.MeshStandardMaterial({color:0x1d1f23,roughness:.92,side:T.DoubleSide});
 g.userData.mats={shell:shellM,accent:accM};
 const add=(geo,m,f)=>{const o=new T.Mesh(geo,m);o.castShadow=true;if(f)f(o);g.add(o);return o;},S=(r,ws,hs,p0,pl,t0,tl)=>new T.SphereGeometry(r,ws,hs,p0,pl,t0,tl),W=PI/2/* the face, in three's sphere angles */;
 /* a stripe from the back over the top, stopping short of the face (half sunk in the shell, so nothing lies flat on it) */const stripe=(to,r=1)=>add(new T.TorusGeometry(r,.055,6,30,to),accM,o=>{o.rotation.y=PI/2;});
 if(style==='full'){
  add(S(1,28,9,0,TAU,0,1.12),shellM);add(S(1,24,6,W+.82,TAU-1.64,1.12,.64),shellM);add(S(1,28,7,0,TAU,1.76,.74),shellM);
  /* the visor over the face opening, a little proud of the shell, dark and solid */add(S(1.045,18,6,W-.92,1.84,1.07,.74),darkM);
  /* lining showing at the neck */add(new T.TorusGeometry(.6,.07,6,24),padM,o=>{o.rotation.x=PI/2;o.position.y=-.8;});stripe(2.5);
 }else if(style==='dirt'){
  add(S(1,28,9,0,TAU,0,1.15),shellM);add(S(1,24,6,W+.85,TAU-1.7,1.15,.85),shellM);add(S(1,22,5,W+.45,TAU-.9,2.0,.46),shellM);
  /* the chin bar, pushed out like a beak */add(S(1,14,6,W-.75,1.5,1.92,.62),accM,o=>{o.scale.set(.92,1,1.32);o.position.z=.04;});
  /* the peak */add(new T.BoxGeometry(1.3,.06,.66),accM,o=>{o.position.set(0,.6,.86);o.rotation.x=-.34;});
  /* goggles: a strap round the shell and a dark lens over the eyes */add(new T.TorusGeometry(1.02,.05,6,36),padM,o=>{o.rotation.x=PI/2;o.position.y=.12;});add(S(1.07,14,4,W-.78,1.56,1.28,.36),darkM);stripe(2.45);
 }else if(style==='bicycle'){
  const sx=.98,sy=.82,sz=1.22,dz=-.06;add(S(1,26,10,0,TAU,0,1.45),shellM,o=>{o.scale.set(sx,sy,sz);o.position.z=dz;});
  /* vents along the shell */for(const[v,u]of[[.42,.5],[.42,-.5],[.82,1.0],[.82,-1.0],[.6,PI-.45],[.6,PI+.45],[.25,0]])add(S(1,10,6),darkM,o=>{o.scale.set(.11,.07,.3);o.position.set(sx*Math.sin(v)*Math.sin(u),sy*Math.cos(v)+.01,sz*Math.sin(v)*Math.cos(u)+dz);o.rotation.order='YXZ';o.rotation.set(v,u,0);});
  /* a small peak */add(new T.BoxGeometry(.9,.04,.3),accM,o=>{o.position.set(0,.3,1.12);o.rotation.x=-.25;});
 }else{
  add(S(1,28,9,0,TAU,0,1.05),shellM);add(S(1,24,7,W+1.25,TAU-2.5,1.05,.97),shellM);
  /* a short peak */add(new T.BoxGeometry(1.0,.05,.34),accM,o=>{o.position.set(0,.5,.93);o.rotation.x=-.3;});stripe(2.5);
 }
 return g;}
function take(T,style,key){let g=free.get(style)?.pop();if(!g)g=build(T,style);const h=hash(key);g.userData.mats.shell.color.setHex(SHELL[h%SHELL.length]);g.userData.mats.accent.color.setHex(ACCENT[(h>>>5)%ACCENT.length]===SHELL[h%SHELL.length]?0x111111:ACCENT[(h>>>5)%ACCENT.length]);g.scale.set(1,1,1);g.rotation.set(0,0,0);g.position.set(0,0,0);g.visible=true;return g;}
function give(g){g.removeFromParent();const s=g.userData.style,l=free.get(s)||[];if(l.length<6)l.push(g);else g.traverse(o=>{o.geometry?.dispose?.();});free.set(s,l);}
/* fitted on a skull: the skull's own shape from the character (rig.headModel) */
function fit(rig,style){const H=rig.headModel;if(!H?.centre)return null;const c=H.centre,hw=H.halfWidth||.075,top=typeof H.yOf==='function'?H.yOf(.2334):c.y+.108,sx=hw*1.72;
 return style==='bicycle'?{x:0,y:c.y+.012,z:c.z,sx:sx*.98,sy:Math.max(.11,top-c.y+.03),sz:sx*1.08}:{x:0,y:c.y-.012,z:c.z,sx,sy:Math.max(.13,top-c.y+.042),sz:sx*1.12};}
/* the hair and any hat go under it */
function cover(rec,rig,on){if(on&&rig){rec.hid=rec.hid||new Map();const hair=rig._helmetHair!==undefined?rig._helmetHair:(rig._helmetHair=rig.head?.getObjectByName?.('hair')||null);for(const o of[hair,rig.clothingNodes?.hat])if(o){if(!rec.hid.has(o))rec.hid.set(o,o.visible);o.visible=false;}}else if(rec.hid){for(const[o,v]of rec.hid)o.visible=v;rec.hid=null;}}
function drop(rec){cover(rec,null,false);if(rec.g)give(rec.g);rec.g=null;recs.delete(rec.id);}
/* the arms: up to the head with both hands (k = 0 hands at the chest, 1 at the head), blended by b */
function arms(r,b,k,fling=0){if(!(b>.001))return;for(const s of['L','R']){const a=r['arm'+s],f=r['forearm'+s];if(!a||!f)continue;const sg=s==='L'?-1:1,fl=s==='R'?fling:0;
  /* upper arm forward and up, elbow out a little, forearm folded in so the hands meet the helmet's sides */a.rotation.x=mix(a.rotation.x,mix(-1.0,-2.0,k)+1.2*fl,b);a.rotation.y=mix(a.rotation.y,0,b);a.rotation.z=mix(a.rotation.z,sg*mix(.12,.42,k)+sg*.5*fl,b);f.rotation.x=mix(f.rotation.x,mix(-1.35,-2.15,k)*(1-.7*fl),b);}}
/* lifted off and thrown aside: from the head into the world */
function toss(scene,rec,e){const g=rec.g;if(!g)return;const T=scene.T||root.THREE,wp=new T.Vector3(),wq=new T.Quaternion(),ws=new T.Vector3();g.updateWorldMatrix(true,false);g.matrixWorld.decompose(wp,wq,ws);scene.scene.add(g);g.position.copy(wp);g.quaternion.copy(wq);g.scale.copy(ws);
 const yaw=Number(e?.yaw)||0,h=hash(rec.id+':'+clock.toFixed(2)),side=(h&1)?1:-1,sp=1.6+(h%7)*.12;
 tossed.push({g,vx:Math.cos(yaw)*side*sp+Math.sin(yaw)*.5,vy:2.5+(h%5)*.12,vz:-Math.sin(yaw)*side*sp+Math.cos(yaw)*.5,wx:(side*5+(h%3)),wz:(3-(h%6)),r:Math.max(.1,Math.min(ws.x,ws.y,ws.z)*.92),life:LIFE,rest:false,fade:0});
 rec.g=null;rec.tossed=true;cover(rec,null,false);while(tossed.filter(t=>!t.fade).length>POOL){const old=tossed.find(t=>!t.fade);if(!old)break;old.fade=.0001;}}
function stepTossed(scene,dt){const W=scene.world,T=scene.T||root.THREE;for(let i=tossed.length-1;i>=0;i--){const t=tossed[i],g=t.g;
  if(t.fade>0){t.fade+=dt*1.6;const s=Math.max(.001,1-t.fade);g.scale.multiplyScalar(s/Math.max(.001,t.lastS||1));t.lastS=s;if(t.fade>=1){tossed.splice(i,1);give(g);}continue;}
  t.life-=dt;if(t.life<=0){t.fade=.0001;t.lastS=1;continue;}if(t.rest)continue;
  const p=g.position;t.vy-=9.8*dt;p.x+=t.vx*dt;p.y+=t.vy*dt;p.z+=t.vz*dt;let gy=-Infinity;try{gy=W?.groundHeight?W.groundHeight(p.x,p.z,p.y+.6):0;}catch(_){gy=0;}if(!Number.isFinite(gy))gy=0;
  const floor=gy+t.r;let grounded=false;if(p.y<floor){p.y=floor;grounded=true;if(t.vy<-.6){t.vy=-t.vy*.38;t.vx*=.72;t.vz*=.72;t.wx*=.6;t.wz*=.6;}else t.vy=0;}
  const sp=Math.hypot(t.vx,t.vz);if(grounded&&t.vy===0){/* rolling along the ground, slowing */const k=Math.max(0,1-2.4*dt);t.vx*=k;t.vz*=k;if(sp>.02){const ax=new T.Vector3(t.vz,0,-t.vx).normalize();g.quaternion.premultiply(new T.Quaternion().setFromAxisAngle(ax,sp/t.r*dt));}else t.rest=true;}
  else{g.rotateX(t.wx*dt);g.rotateZ(t.wz*dt);}}}
/* every frame, after the game has posed everyone */
function pose(scene,sim,dt){const T=scene?.T||root.THREE,V=root.CityVehicles,people=scene?.meshes?.people;if(!T||!sim||!V||!people)return;dt=clamp(Number(dt)||0,0,.1);clock+=dt;
 const pid=sim.player?.id||'player',riding=new Map(),byId=new Map();
 for(const v of sim.vehicles||[]){const d=V.byId[v.typeId];if(d?.kind!=='bike')continue;const occ=v.seatOccupants||[];for(let i=0;i<occ.length;i++){let o=occ[i];if(!o)continue;if(o==='player')o=pid;riding.set(o,{v,d});}}
 for(const n of sim.npcs||sim.people||[]){byId.set(n.id,n);/* seen on foot: getting on soon after, the helmet is put on by hand */if(n.vehicleId==null&&!riding.has(n.id))lastFoot.set(n.id,clock);}if(sim.player){byId.set(pid,sim.player);if(sim.player.vehicleId==null&&!riding.has(pid))lastFoot.set(pid,clock);}
 if(lastFoot.size>600)for(const[k,t]of lastFoot)if(clock-t>10)lastFoot.delete(k);
 const ids=new Set([...riding.keys(),...recs.keys()]);for(const n of sim.npcs||[])if(n.thrownBike)ids.add(n.id);
 for(const id of ids){const ride=riding.get(id),e=byId.get(id),down=!!e&&(e.ragdoll?.active||!!e.physical||(e.health??100)<=0||['dead','incapacitated','fall','falling'].includes(e.mode));let rec=recs.get(id);
  if(!ride&&e&&!e.vehicleId&&!down)lastFoot.set(id,clock);
  if(ride){if(!rec){const style=styleFor(ride.d),key=String(id).startsWith('ambient-driver:')?ride.v.id:id;rec={id,style,key,state:clock-(lastFoot.get(id)??-99)<4?'putting':'on',t:0,g:null,model:null};recs.set(id,rec);}
   else if(rec.state==='crashed'||rec.state==='pending')rec.state='on';else if(rec.state==='removing'){rec.state='putting';rec.t=rec.tossed?0:PUT*.5;rec.tossed=false;}}
  else if(!rec){if(!e?.thrownBike)continue;rec={id,style:styleFor(V.byId[e.thrownBike]),key:e.thrownFrom||id,state:down?'crashed':'pending',t:0,delay:5+(hash(id)%5),g:null,model:null};recs.set(id,rec);}
  else{if(!e){drop(rec);continue;}
   if(rec.state==='on'||rec.state==='putting'){rec.state=down||e.thrownBike?'crashed':'removing';rec.t=0;}
   if(rec.state==='crashed'&&!down&&(e.health??100)>0){rec.state='pending';rec.t=0;rec.delay=5+(hash(id)%5);}
   if(rec.state==='pending'){if(!e.remounting)rec.t+=dt;if(rec.t>=rec.delay){rec.state='removing';rec.t=0;}}}
  /* on the head */const record=people.get(id),model=record?.mesh,rig=model?.userData?.rig;
  if(rec.model&&rec.model!==model){cover(rec,null,false);rec.model=null;}
  if(!rig?.head||!rig.headModel||!model.visible){if(rec.g)rec.g.visible=false;if(rec.state==='removing'){rec.t+=dt;if(rec.t>=RELEASE){if(rec.g)give(rec.g);rec.g=null;recs.delete(id);}}else if(rec.state==='putting'){rec.t+=dt;if(rec.t>=PUT)rec.state='on';}continue;}
  if(!rec.g&&!rec.tossed)rec.g=take(T,rec.style,rec.key);const F=rec.fit&&rec.fitRig===rig?rec.fit:(rec.fit=fit(rig,rec.style),rec.fitRig=rig,rec.fit);if(!F){if(rec.g)rec.g.visible=false;continue;}
  if(rec.g){if(rec.g.parent!==rig.head)rig.head.add(rec.g);rec.g.visible=!(id===pid&&scene.firstPerson);}rec.model=model;
  let ox=0,oy=0,oz=0,rx=0,b=0,k=1,fling=0;
  if(rec.state==='putting'){rec.t+=dt;const q=clamp(rec.t/PUT,0,1);k=ease(q*1.25);oy=-.36*(1-k)+.1*Math.sin(PI*k);oz=.3*(1-k);rx=.7*(1-k);b=ease(rec.t/.2)*(1-ease((q-.78)/.22));if(q>=1)rec.state='on';}
  else if(rec.state==='removing'){rec.t+=dt;const lift=ease((rec.t-.18)/(RELEASE-.18));oy=.13*lift;oz=.06*lift;rx=-.3*lift;b=ease(rec.t/.16)*(1-ease((rec.t-RELEASE)/(OFF-RELEASE)));k=1;fling=ease((rec.t-RELEASE+.12)/.16)*(1-ease((rec.t-RELEASE-.1)/.2));
   if(rec.t>=RELEASE&&rec.g){rec.g.position.set(F.x+ox,F.y+oy,F.z+oz);rec.g.rotation.set(rx,0,0);rec.g.scale.set(F.sx,F.sy,F.sz);toss(scene,rec,e);}
   if(rec.t>=OFF){recs.delete(id);}}
  if(rec.g){rec.g.position.set(F.x+ox,F.y+oy,F.z+oz);rec.g.rotation.set(rx,0,0);rec.g.scale.set(F.sx,F.sy,F.sz);cover(rec,rig,rec.state!=='putting'||k>.55);}
  const near=sim.player?Math.hypot((e?.x??model.position.x)-sim.player.x,(e?.z??model.position.z)-sim.player.z)<45:true;if(near&&rig.armL)arms(rig,b,k,fling);}
 stepTossed(scene,dt);}
root.CityHelmets={pose,styleFor,/* a loose helmet of a kind, for the model checks */make:(style,key='check')=>take(root.THREE,style,key),stats:()=>({worn:[...recs.values()].map(r=>({id:r.id,style:r.style,state:r.state})),tossed:tossed.length,free:[...free.values()].reduce((a,l)=>a+l.length,0)})};
})(typeof globalThis!=='undefined'?globalThis:this);
/* PLATDO City: the Dark Web app (V18.3 shell, V18.6 pages). Game only. Not on the phone until a poop supplier installs it
 * from a thumb drive (city-poop-talk.js); then it sits where the Admin Panel used to be on the home screen. Black, charcoal
 * cards, thin grey borders, white text, each poop's stink tier in its own colour. A fictional app inside the game: no real
 * network, no real services, no real people; every buyer is a made-up NPC (poop-buyers.js; online the room host keeps
 * your deals: cityTool 'deals').
 * - Marketplace: buyer requests, each for one exact poop: the buyer's photo and name, their message, the poop's picture,
 *   tier and usual price, the offer, where and when; Accept / Decline. If you already have that poop (in your hands or a
 *   trunk) it shows what you paid and the profit.
 * - Map: the city map with every request (rings) and booked meeting (pins); drag to move, buttons to zoom; tap one for
 *   its details, Accept or Set GPS Route (the game's own GPS, only when you ask).
 * - Schedule: "Today's Schedule — n/4" and every booked meeting in order, with how long until it starts or how long the
 *   buyer will still wait, a warning when two are close together, Set GPS Route and Cancel.
 * - History: every finished, missed, cancelled or called-off meeting, and totals (sales, money in, what the boxes cost,
 *   profit, the best sale, meetings missed).
 * - Contacts: the buyers you have dealt with: photo, about, their car, sales and what they asked for. */
(function(root){'use strict';
const Phone=root.CityPhone?.Phone;if(!Phone)return;
const APP=['darkweb','Dark Web','globe','#000000'];
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money=v=>(v<0?'-$':'$')+Math.abs(Math.round(v)).toLocaleString('en-US');
const BU=()=>root.CityPoopBuyers,M=()=>root.CityPoopModels,D=()=>root.CityPoopDeals,online=sim=>!!sim?.onlineRoom;
const tool=(op,q={})=>root.PlatdoFriends.action('cityTool',{tool:'deals',op,...q});
const sfx=(n,v=.8)=>{try{root.PlatdoCity?.audio?.sample?.(n,v,0);}catch(_){}};
function simOf(phone){try{return phone.sim||phone.ctx?.sim?.()||root.PlatdoCity?.sim;}catch(_){return null;}}
function has(phone){return !!root.CityPoopTalk?.hasApp?.(simOf(phone));}
const TABS=[['market','Marketplace'],['map','Map'],['schedule','Schedule'],['history','History'],['contacts','Contacts']];
const st=phone=>phone._dw||(phone._dw={tab:'market',view:null,at:0,loading:false,msg:'',sel:null,map:{x:null,z:null,s:.42}});
const I={pin:'<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2.5a7 7 0 0 0-7 7c0 5.2 7 12 7 12s7-6.8 7-12a7 7 0 0 0-7-7zm0 9.6a2.6 2.6 0 1 1 0-5.2 2.6 2.6 0 0 1 0 5.2z"/></svg>',clock:'<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/></svg>',car:'<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M5 11l1.6-4.2A2 2 0 0 1 8.5 5.5h7a2 2 0 0 1 1.9 1.3L19 11a2 2 0 0 1 1.5 1.9V17h-2v1.6h-2.2V17H7.7v1.6H5.5V17h-2v-4.1A2 2 0 0 1 5 11zm2.2-.2h9.6l-1.2-3.3H8.4zM7 15a1.3 1.3 0 1 0 0-2.6A1.3 1.3 0 0 0 7 15zm10 0a1.3 1.3 0 1 0 0-2.6 1.3 1.3 0 0 0 0 2.6z"/></svg>',warn:'<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d="M12 2.8 1.6 20.8h20.8zm-1 6.2h2v6h-2zm0 7.6h2v2h-2z"/></svg>'};
function css(){if(document.getElementById('dw-style'))return;const s=document.createElement('style');s.id='dw-style';s.textContent=`
.dw{background:#050506;color:#ece6dd;min-height:100%;margin:-1px;padding:0 0 22px;font-family:"Segoe UI",system-ui,sans-serif}
.dw .dw-head{display:flex;align-items:center;gap:12px;padding:16px 16px 12px;border-bottom:1px solid #241010;background:linear-gradient(#0b0505,#050506)}
.dw .dw-head img{width:54px;height:54px;border-radius:13px;display:block;border:1px solid #3a1010}
.dw .dw-head strong{display:block;font-size:19px;letter-spacing:.14em;color:#e23b30;font-weight:900}
.dw .dw-pill{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;color:#b8aea0;margin-top:3px}
.dw .dw-pill i{width:8px;height:8px;border-radius:50%;background:#4fd06a;box-shadow:0 0 6px #4fd06a}
.dw .dw-tabs{display:flex;gap:6px;overflow-x:auto;padding:10px 12px;scrollbar-width:none}
.dw .dw-tabs::-webkit-scrollbar{display:none}
.dw .dw-tabs button{flex:none;border:1px solid #2e2e33;background:#111114;color:#d8d2c8;border-radius:999px;padding:8px 13px;font:600 13px "Segoe UI",system-ui,sans-serif;min-height:38px;cursor:pointer;transition:background .15s,border-color .15s}
.dw .dw-tabs button.on{background:#c8322a!important;border-color:#c8322a!important;color:#fff!important}
.dw .dw-sub{display:flex;align-items:baseline;justify-content:space-between;gap:10px;margin:4px 14px 10px;color:#a8a097;font-size:12.5px}
.dw .dw-sub b{color:#f3ede4;font-size:16px;font-weight:800}
.dw .dw-card{margin:0 12px 12px;padding:12px;border-radius:16px;background:#151518;border:1px solid #2a2a30;display:grid;gap:9px}
.dw.dw-anim .dw-card{animation:dw-in .25s ease-out}
@keyframes dw-in{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.dw .dw-who{display:flex;align-items:center;gap:10px}
.dw .dw-face{width:44px;height:44px;border-radius:50%;object-fit:cover;background:#222227;border:1px solid #33333a;flex:none}
.dw .dw-who b{display:block;font-size:14.5px}.dw .dw-who small{display:flex;align-items:center;gap:4px;color:#9c958c;font-size:11.5px}
.dw .dw-pay{margin-left:auto;font:800 17px "Segoe UI",sans-serif;color:#f3ede4}
.dw .dw-msg{margin:0;font-size:13px;line-height:1.4;color:#d6cfc5;font-style:italic}
.dw .dw-item{display:flex;align-items:center;gap:10px;padding:8px;border-radius:12px;background:#0d0d10;border:1px solid #232328}
.dw .dw-item img{width:58px;height:58px;object-fit:contain;flex:none}
.dw .dw-item b{display:block;font-size:14px}.dw .dw-item small{display:block;color:#9c958c;font-size:11.5px;margin-top:2px}
.dw .dw-tier{display:inline-flex;align-items:center;gap:5px;font:800 10.5px "Segoe UI",sans-serif;letter-spacing:.07em;text-transform:uppercase;margin-top:3px}
.dw .dw-tier i{width:9px;height:9px;border-radius:50%;flex:none}
.dw .dw-meta{display:flex;flex-wrap:wrap;gap:6px 12px;color:#b9b2a8;font-size:12px}
.dw .dw-meta span{display:inline-flex;align-items:center;gap:5px}
.dw .dw-profit{font-size:12px;color:#8fd49a;background:#0f1a12;border:1px solid #1f3a25;border-radius:10px;padding:6px 9px}
.dw .dw-row{display:flex;gap:8px}
.dw .dw-row button{flex:1;min-height:40px;border-radius:12px!important;border:1px solid #33333a;background:#1d1d22;color:#ece6dd;font:650 13.5px "Segoe UI",sans-serif;cursor:pointer}
.dw .dw-row button.go{background:#c8322a!important;border-color:#c8322a!important;color:#fff!important;font-weight:800}
.dw .dw-row button:disabled{opacity:.45;cursor:default}
.dw .dw-state{font-size:12.5px;color:#e9c46a;display:flex;align-items:center;gap:6px}
.dw .dw-state.wait{color:#f08a5d}.dw .dw-state.ok{color:#8fd49a}
.dw .dw-warn{display:flex;align-items:center;gap:6px;font-size:12px;color:#f0b35d}
.dw .dw-chip{display:inline-block;font:800 10.5px "Segoe UI",sans-serif;letter-spacing:.06em;text-transform:uppercase;border-radius:999px;padding:3px 8px;border:1px solid}
.dw .dw-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0 12px 12px}
.dw .dw-stats div{background:#151518;border:1px solid #2a2a30;border-radius:12px;padding:8px}
.dw .dw-stats small{display:block;color:#9c958c;font-size:10.5px;text-transform:uppercase;letter-spacing:.06em}
.dw .dw-stats b{font-size:15px}
.dw .dw-line{display:grid;grid-template-columns:1fr auto;gap:2px 10px;font-size:12px;color:#b9b2a8}
.dw .dw-line b{color:#ece6dd;font-size:13.5px}
.dw .dw-empty{margin:26px 18px;text-align:center;color:#a99f92;font-size:13px}
.dw .dw-empty b{display:block;color:#efe7dc;font-size:16px;margin:10px 0 6px}
.dw .dw-msgbar{margin:0 12px 10px;padding:9px 12px;border-radius:12px;background:#1a1012;border:1px solid #3a1a1d;font-size:12.5px;color:#f1d3cf}
.dw .dw-map{position:relative;margin:0 12px 10px;border-radius:16px;overflow:hidden;border:1px solid #2a2a30;background:#0d1a22;touch-action:none}
.dw .dw-map canvas{display:block;width:100%;height:330px;cursor:grab}
.dw .dw-zoom{position:absolute;right:8px;top:8px;display:grid;gap:6px}
.dw .dw-zoom button{width:38px;height:38px;border-radius:50%;border:1px solid #33333a;background:rgba(10,10,12,.82);color:#fff;font:700 20px/1 "Segoe UI",sans-serif;cursor:pointer}
.dw .dw-key{display:flex;gap:12px;margin:0 14px 10px;font-size:11.5px;color:#a8a097}
.dw .dw-key span{display:inline-flex;align-items:center;gap:5px}
.dw .dw-note{margin:14px 16px 0;padding:12px 14px;border:1px dashed #2e2e33;border-radius:12px;font-size:12px;color:#9d9387;line-height:1.45}`;document.head.appendChild(s);}
/* ---- the data: alone, worked out here; online, asked of the room host (and kept fresh while the app is open) ---- */
function todOf(sim){return((((sim?.profile?.world?.time||0)%1)+1)%1)*24;}
function data(phone){const sim=simOf(phone),s=st(phone);if(!sim||!BU())return null;
 if(online(sim)){if(!s.loading&&(!s.view||Date.now()-s.at>1500)){s.loading=true;tool('view').then(r=>{s.view=r.view;s.at=Date.now();s.loading=false;if(phone.active&&phone.page===APP[0])phone.render();},e=>{s.loading=false;s.msg=e?.message||'The Dark Web is not answering.';s.at=Date.now();});}return s.view;}
 const B=BU(),d=B.deals(sim.profile);B.clock(d,todOf(sim));return B.view(sim,'player',sim.profile,B.busyBuyers(sim,[sim.profile]));}
/* V22.4: a delivery's GPS route stays until the box is handed over or the buyer leaves (it no longer clears when you
 * arrive); then it moves on to your next booked meeting, or goes. Accepting a meeting routes you to your soonest one. */
const KEEP={id:null,view:null,at:0,loading:false};
function keepNote(msg){const sim=root.PlatdoCity?.sim;try{if(online(sim))D()?.notice?.(msg);else sim?.emit?.('notice',{message:msg});}catch(_){}}
function keepView(sim){if(online(sim)){if(!KEEP.loading&&Date.now()-KEEP.at>1500){KEEP.loading=true;tool('view').then(r=>{KEEP.view=r?.view||null;KEEP.at=Date.now();KEEP.loading=false;},()=>{KEEP.loading=false;KEEP.at=Date.now();});}return KEEP.view;}
 const B=BU();if(!B||!sim?.profile)return null;const d=B.deals(sim.profile);B.clock(d,todOf(sim));return B.view(sim,'player',sim.profile,B.busyBuyers(sim,[sim.profile]));}
function keepRoute(c){const City=root.PlatdoCity;if(!c?.spot||!Number.isFinite(c.spot.wx)||!City?.setWaypoint)return false;KEEP.id=c.id;City.setWaypoint({x:c.spot.wx,z:c.spot.wz,label:c.spot.name,keep:{deal:c.id}});return true;}
const soonest=v=>[...(v?.schedule||[])].sort((a,b)=>a.at-b.at)[0]||null;
setInterval(()=>{if(!KEEP.id)return;const City=root.PlatdoCity,sim=City?.sim,wp=City?.getWaypoint?.();if(!sim)return;
 /* you set another waypoint or cleared it yourself: leave it */if(!wp||wp.keep?.deal!==KEEP.id){KEEP.id=null;return;}
 const v=keepView(sim);if(!v||v.ready===false)return;if((v.schedule||[]).some(c=>c.id===KEEP.id))return;
 const next=soonest(v);if(next&&keepRoute(next))keepNote('GPS route set to your next meeting: '+next.spot.name+'.');else{KEEP.id=null;City.setWaypoint(null);}},1000);
async function act(phone,op,id){const sim=simOf(phone),s=st(phone),B=BU();let r;
 try{if(online(sim))r=await tool(op,{id});else{const busy=B.busyBuyers(sim,[sim.profile]);r=op==='accept'?B.accept(sim,'player',sim.profile,id,busy):op==='decline'?B.decline(sim.profile,id):B.cancel(sim,sim.profile,id);try{root.PlatdoCity?.save?.();}catch(_){}}}catch(e){r={ok:false,reason:e?.message||'Not now.'};}
 if(r?.view){s.view=r.view;s.at=Date.now();}
 if(!r?.ok){s.msg=r?.reason||'Not now.';sfx('menuHover',.7);}else{sfx('menuClick',.8);if(op==='accept'){const o=r.order,v=data(phone),close=(v?.schedule||[]).filter(x=>x.id!==o?.id&&o&&Math.abs(x.at-o.at)<1);const w=o&&B.when(o.at,v?.now??o.at);s.msg='Booked: '+(w?w.day+' '+w.time:'')+(close.length?' · careful, that is close to your '+close.map(x=>x.when.time).join(' and ')+' meeting':'')+'.';/* V22.4: the GPS takes you to your soonest meeting and stays on it */const first=soonest(r.view||v);if(first&&first.id!==KEEP.id&&keepRoute(first))s.msg+=' GPS route set to '+first.spot.name+'.';}else s.msg=op==='decline'?'Declined.':'Cancelled. It still counts toward that day.';}
 phone.render();}
/* ---- pages ---- */
const tierPill=c=>`<span class="dw-tier" style="color:${c.tier===5?'#cfcfcf':c.color}"><i style="background:${c.color};box-shadow:0 0 0 2px ${c.tier===5?c.rim:'rgba(0,0,0,.3)'}"></i>${esc(c.tierName)}</span>`;
const face=id=>{const u=D()?.photo?.(id)||'';return`<img class="dw-face" src="${u}" alt="" draggable="false">`;};
const pic=id=>{const u=M()?.preview?.(id)||'';return`<img src="${u}" alt="" draggable="false">`;};
const span=min=>{min=Math.max(0,Math.round(min));const h=Math.floor(min/60),m=min%60;return h?h+' h'+(m?' '+m+' min':''):m+' min';};
function reqCard(c){return`<div class="dw-card"><div class="dw-who">${face(c.b)}<div><b>${esc(c.buyer.name)}</b><small>${I.car}${esc(c.buyer.car)}</small></div><span class="dw-pay">${money(c.pay)}</span></div>
 <p class="dw-msg">“${esc(c.msg)}”</p><div class="dw-item">${pic(c.poop)}<div><b>${esc(c.name)}</b>${tierPill(c)}<small>Usual price ${money(c.usual)}</small></div></div>
 <div class="dw-meta"><span>${I.pin}${esc(c.spot.name)}</span><span>${I.clock}${esc(c.when.day)} ${esc(c.when.time)}</span></div>
 ${c.cost!=null?`<div class="dw-profit">You have one · paid ${money(c.cost)} · profit ${money(c.pay-c.cost)}</div>`:''}
 <div class="dw-row"><button type="button" data-phone="dwDecline" data-value="${esc(c.id)}">Decline</button><button type="button" class="go" data-phone="dwAccept" data-value="${esc(c.id)}">Accept</button></div></div>`;}
function stateOf(c){if(c.phase==='wait')return`<div class="dw-state wait">${I.clock}${esc(c.buyer.name.split(' ')[0])} is waiting · ${span(c.left)} left</div>`;if(c.phase==='hand')return`<div class="dw-state ok">Handing over…</div>`;if(c.phase==='drive'||c.phase==='exit'||c.phase==='walk')return`<div class="dw-state">${I.car}${esc(c.buyer.name.split(' ')[0])} is on the way · starts in ${span(c.startsIn)}</div>`;return`<div class="dw-state">${I.clock}Starts in ${span(c.startsIn)}</div>`;}
function schedCard(c){return`<div class="dw-card"><div class="dw-who">${face(c.b)}<div><b>${esc(c.when.day)} · ${esc(c.when.time)}</b><small>${esc(c.buyer.name)}</small></div><span class="dw-pay">${money(c.pay)}</span></div>
 <div class="dw-item">${pic(c.poop)}<div><b>${esc(c.name)}</b>${tierPill(c)}${c.cost!=null?`<small>You have one · profit ${money(c.pay-c.cost)}</small>`:'<small>You do not have one yet</small>'}</div></div>
 <div class="dw-meta"><span>${I.pin}${esc(c.spot.name)}</span></div>${stateOf(c)}${c.close?`<div class="dw-warn">${I.warn}Close to another meeting</div>`:''}
 <div class="dw-row"><button type="button" data-phone="dwGps" data-value="${esc(c.id)}">Set GPS Route</button><button type="button" data-phone="dwCancel" data-value="${esc(c.id)}" ${c.phase==='wait'||c.phase==='hand'?'disabled':''}>Cancel</button></div></div>`;}
const CHIP={done:['Completed','#8fd49a'],missed:['Missed','#f08a5d'],cancelled:['Cancelled','#a8a097'],noshow:['Called off','#a8a097']};
function histCard(h){const [t,c]=CHIP[h.st]||['',''];return`<div class="dw-card"><div class="dw-who">${face(h.b)}<div><b>${esc(h.name)}</b><small>${esc(h.buyer.name)} · ${h.endWhen?esc(h.endWhen.day+' '+h.endWhen.time):''}</small></div><span class="dw-chip" style="color:${c};border-color:${c}">${t}</span></div>
 <div class="dw-line"><span>${tierPill(h)}</span><span></span>${h.st==='done'?`<span>Box cost</span><b>${money(h.cost||0)}</b><span>Sale price</span><b>${money(h.pay)}</b><span>Profit</span><b style="color:${(h.profit||0)>=0?'#8fd49a':'#f08a5d'}">${money(h.profit||0)}</b>`:`<span>Offer</span><b>${money(h.pay)}</b>`}</div></div>`;}
function page(phone){const s=st(phone),v=data(phone);s.lastView=v||s.lastView;/* the cards fade in when a page opens, not on every refresh */const anim=s.anim!==s.tab;s.anim=s.tab;const head=`<div class="dw"><div class="dw-head"><img src="${root.PlatdoDarkWebIcon||''}" alt=""><div><strong>DARK WEB</strong><span class="dw-pill"><i></i>Connected</span></div></div>
 <div class="dw-tabs" role="tablist">${TABS.map(([id,name])=>`<button type="button" data-phone="dwTab" data-value="${id}" role="tab" aria-selected="${s.tab===id}" class="${s.tab===id?'on':''}">${esc(name)}</button>`).join('')}</div>${s.msg?`<div class="dw-msgbar" role="status">${esc(s.msg)}</div>`:''}`;
 if(!v||!v.ready)return head+`<div class="dw-empty"><b>Connecting…</b>One moment.</div></div>`;
 let body='';
 if(s.tab==='market')body=`<div class="dw-sub"><span><b>Buyer requests</b></span><span>${esc(v.when.time)} · ${v.today}/${v.perDay} today</span></div>`+(v.requests.length?v.requests.map(reqCard).join(''):`<div class="dw-empty"><b>No requests right now.</b>New buyers post every few hours.</div>`)+`<p class="dw-note">Buyers meet you at the agreed time and wait one hour. Bring the right box in your hands; a box in your trunk has to come out first. Up to four meetings a day.</p>`;
 else if(s.tab==='schedule'){const today=v.schedule.filter(c=>c.when.dd===0);body=`<div class="dw-sub"><span><b>Today's Schedule — ${v.today}/${v.perDay}</b></span><span>${esc(v.when.time)}</span></div>`+(v.schedule.length?v.schedule.map(schedCard).join(''):`<div class="dw-empty"><b>No meetings booked.</b>Accept a request in the Marketplace.</div>`)+(today.length?'':'');}
 else if(s.tab==='history'){const t=v.stats;body=`<div class="dw-stats"><div><small>Sales</small><b>${t.sales}</b></div><div><small>Money in</small><b>${money(t.revenue)}</b></div><div><small>Box costs</small><b>${money(t.costs)}</b></div><div><small>Profit</small><b style="color:${t.profit>=0?'#8fd49a':'#f08a5d'}">${money(t.profit)}</b></div><div><small>Best sale</small><b>${t.best?money(t.best.pay):'—'}</b></div><div><small>Missed</small><b>${t.missed}</b></div></div>`+(v.history.length?v.history.map(histCard).join(''):`<div class="dw-empty"><b>No deals yet.</b>Every finished, missed or cancelled meeting is kept here.</div>`);}
 else if(s.tab==='contacts')body=v.contacts.length?v.contacts.map(c=>`<div class="dw-card"><div class="dw-who">${face(c.id)}<div><b>${esc(c.name)}</b><small>${I.car}${esc(c.car)} · ${c.deals} sale${c.deals===1?'':'s'}</small></div></div><p class="dw-msg" style="font-style:normal">${esc(c.about)}</p>${c.asked.length?`<div class="dw-meta"><span>Asked for: ${esc(c.asked.join(', '))}</span></div>`:''}</div>`).join(''):`<div class="dw-empty"><b>No contacts yet.</b>Buyers you book meetings with are saved here.</div>`;
 else if(s.tab==='map'){const sel=s.sel&&([...v.requests,...v.schedule].find(c=>c.id===s.sel));body=`<div class="dw-map"><canvas id="dwMap" width="720" height="660" aria-label="Map of buyer requests and meetings. Drag to move."></canvas><div class="dw-zoom"><button type="button" data-phone="dwZoom" data-value="in" aria-label="Zoom in">+</button><button type="button" data-phone="dwZoom" data-value="out" aria-label="Zoom out">−</button></div></div>
  <div class="dw-key"><span><i style="width:10px;height:10px;border-radius:50%;border:2px solid #e8574c;display:inline-block"></i>Request</span><span><i style="width:10px;height:10px;border-radius:50%;background:#e8574c;display:inline-block"></i>Booked meeting</span><span><i style="width:10px;height:10px;border-radius:50%;background:#59b7ff;display:inline-block"></i>You</span></div>`+(sel?(v.schedule.includes(sel)?schedCard(sel):reqCard(sel)):`<div class="dw-empty" style="margin-top:6px">Tap a ring or a pin for its details.</div>`);}
 return head+body+`</div>`;}
/* ---- the map: the game's own city map, with the requests and meetings on it ---- */
function drawMap(phone){const cv=document.getElementById('dwMap'),sim=simOf(phone),W=root.CityWorldMap,s=st(phone),v=s.lastView;if(!cv||!sim||!W)return;const m=s.map,r=cv.getBoundingClientRect();if(r.width>10&&Math.abs(cv.width-Math.round(r.width*2))>4){cv.width=Math.round(r.width*2);cv.height=Math.round(r.height*2);}
 if(m.x==null){const p=sim.player;m.x=p.x;m.z=p.z;}const center={x:m.x,z:m.z};try{/* (the game's place icons left off, so the buyers stand out) */W.draw(cv,sim.world,{player:sim.player,center,scale:m.s,pixelRatio:2,filter:'dark-web-none'});}catch(e){return;}
 const t=W.transform({width:cv.width/2,height:cv.height/2},center,m.s/2,0),c=cv.getContext('2d');c.setTransform(2,0,0,2,0,0);s.marks=[];
 const mark=(x,z,color,filled,id)=>{const P=t.worldToPixel({x,z});s.marks.push({x:P.x,y:P.y,id});c.beginPath();c.arc(P.x,P.y,filled?7:8,0,Math.PI*2);c.lineWidth=3;c.strokeStyle=color;c.fillStyle=filled?color:'rgba(0,0,0,.35)';c.fill();c.stroke();if(s.sel===id){c.beginPath();c.arc(P.x,P.y,13,0,Math.PI*2);c.lineWidth=2;c.strokeStyle='#fff';c.stroke();}};
 for(const q of v?.requests||[])mark(q.spot.wx,q.spot.wz,q.color==='#111111'?'#9a9a9a':q.color,false,q.id);for(const q of v?.schedule||[])mark(q.spot.wx,q.spot.wz,'#e8574c',true,q.id);
 const P=t.worldToPixel(sim.player);c.beginPath();c.arc(P.x,P.y,6,0,Math.PI*2);c.fillStyle='#59b7ff';c.fill();c.lineWidth=2;c.strokeStyle='#fff';c.stroke();c.setTransform(1,0,0,1,0,0);
 if(!cv._dw){cv._dw=true;let drag=null;cv.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,mx:m.x,mz:m.z,moved:false};cv.setPointerCapture?.(e.pointerId);});
  cv.addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>4)drag.moved=true;const rr=cv.getBoundingClientRect(),k=cv.width/rr.width/m.s;m.x=drag.mx-dx*k;m.z=drag.mz-dy*k;drawMap(phone);});
  cv.addEventListener('pointerup',e=>{const was=drag;drag=null;if(!was||was.moved)return;const rr=cv.getBoundingClientRect(),px=(e.clientX-rr.left)*(cv.width/2)/rr.width,py=(e.clientY-rr.top)*(cv.height/2)/rr.height;let best=null;for(const q of s.marks||[]){const d=Math.hypot(q.x-px,q.y-py);if(d<18&&(!best||d<best.d))best={...q,d};}if(best){s.sel=best.id;sfx('menuClick',.6);phone.render();}});
  cv.addEventListener('wheel',e=>{e.preventDefault();m.s=Math.max(.12,Math.min(2.4,m.s*(e.deltaY<0?1.2:1/1.2)));drawMap(phone);},{passive:false});}}
/* ---- the phone's hooks ---- */
let timer=null;
/* V22.2: the scrolled elements from the Dark Web page up to the phone screen, by their path in the page */function scrollPath(el){const p=[];while(el&&el.parentElement&&el!==document.body){p.unshift([...el.parentElement.children].indexOf(el));el=el.parentElement;}return p;}function byPath(p){let el=document.body;for(const i of p){el=el?.children?.[i];if(!el)return null;}return el;}function keepScroll(){const dw=document.querySelector('.dw');if(!dw)return[];const out=[];for(let el=dw;el&&el!==document.body;el=el.parentElement)if(el.scrollTop>0||el.scrollLeft>0)out.push([scrollPath(el),el.scrollTop,el.scrollLeft,el.className]);for(const el of dw.querySelectorAll('*'))if(el.scrollTop>0)out.push([scrollPath(el),el.scrollTop,el.scrollLeft,el.className]);return out;}function putScroll(list){for(const[p,top,left,cls]of list){const el=byPath(p);if(el&&el.className===cls){el.scrollTop=top;el.scrollLeft=left;}}}
const baseRender=Phone.prototype.render;Phone.prototype.render=function(){if(this.active&&this.page===APP[0]){if(!has(this)){this.page='home';return baseRender.call(this);}css();const s=st(this);/* V22.2: keep the scroll of everything scrolled inside the phone across the redraw */const kept=keepScroll();try{const html=page(this);this.shell(html,'Dark Web');if(s.tab==='map')requestAnimationFrame(()=>drawMap(this));}catch(e){this.fail?.(e);}putScroll(kept);
  /* countdowns and buyers on the move: the page keeps itself up to date while it is open (the map just redraws) */if(!timer){const self=this;timer=setInterval(()=>{if(!(self.active&&self.page===APP[0])){clearInterval(timer);timer=null;return;}const q=st(self);if(q.tab==='map'){q.lastView=data(self)||q.lastView;drawMap(self);}else self.render();/* (the redraw keeps the scroll itself) */},1000);}return;}
 return baseRender.call(this);};
const baseAction=Phone.prototype.action;Phone.prototype.action=async function(a,value,button){const s=st(this);
 if(a==='dwTab'){s.tab=TABS.some(t=>t[0]===value)?value:'market';s.msg='';sfx('menuClick',.5);this.render();return;}
 if(a==='dwAccept'||a==='dwDecline'||a==='dwCancel'){s.msg='';return act(this,a==='dwAccept'?'accept':a==='dwDecline'?'decline':'cancel',String(value||''));}
 if(a==='dwGps'){const v=s.lastView,c=v&&[...(v.schedule||[]),...(v.requests||[])].find(x=>x.id===value);if(c){try{/* V22.4: a booked meeting's route stays until it is done; a request's is an ordinary waypoint */if((v.schedule||[]).includes(c))keepRoute(c);else{KEEP.id=null;root.PlatdoCity?.setWaypoint?.({x:c.spot.wx,z:c.spot.wz,label:c.spot.name});}s.msg='GPS route set to '+c.spot.name+((v.schedule||[]).includes(c)?'. It stays until the delivery is done.':'.');sfx('menuClick',.8);}catch(_){s.msg='The GPS is not available here.';}}this.render();return;}
 if(a==='dwZoom'){s.map.s=Math.max(.12,Math.min(2.4,s.map.s*(value==='in'?1.35:1/1.35)));drawMap(this);return;}
 if(a==='app'&&value===APP[0]&&!has(this))return;return baseAction.call(this,a,value,button);};
root.CityDarkWebApp={APP,has,refresh(){const ph=root.PlatdoCity?.phone;if(ph&&ph.active&&ph.page===APP[0]){const s=st(ph);s.at=0;ph.render();}}};
})(typeof globalThis!=='undefined'?globalThis:this);
