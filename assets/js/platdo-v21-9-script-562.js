
/* PLATDO City: the owner's tools in the Admin Panel (V16.4). Game only.
 * The Admin Panel (city-xmas-app.js) shows these under Christmas Mode, only for the owner's account. In an online room
 * each one is a request that the room's host checks against the account it verified at sign-in (cityTool 'admin' in
 * world.cjs); nothing on this page can claim it. Alone, they change only your own game.
 * - Drones: Free Cam and the Striker, straight from here (the Drone app keeps them too).
 * - Time and weather: the hour (a slider) and clear, cloudy or rain. Online for the whole room; "Own" gives the weather
 *   back to everybody's own choice.
 * - You: health, food and drink back to full; invincible (online the host holds it on your character only, never in
 *   your saved profile; alone it holds for this visit and is never saved); $100,000; your wanted level cleared.
 * - Players in this room: remove one from the room (a second tap confirms; never the room's owner). */
(function(root){'use strict';
if(typeof document==='undefined')return;
const C=()=>root.PlatdoCity,F=()=>root.PlatdoFriends,ui={msg:'',bad:false,busy:false,confirm:null,god:false};let godTimer=0;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const online=()=>!!C()?.sim?.onlineRoom;
const roomU=()=>{const v=F()?.view;return v?.entities?.get?.('u:'+v.self)?.value||null;};
const frac=t=>((Number(t)||0)%1+1)%1;
/* the phone's 12-hour clock, without AM or PM */const clock=t=>{const m=Math.round(frac(t)*1440)%1440,h=Math.floor(m/60);return(h%12||12)+':'+String(m%60).padStart(2,'0');};
const svg=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON={eye:svg('M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z M12 9.2a2.8 2.8 0 1 1 0 5.6 2.8 2.8 0 0 1 0-5.6Z'),striker:svg('M5 5l5 5M19 5l-5 5M5 19l5-5M19 19l-5-5M9.5 9.5h5v5h-5z'),sun:svg('M12 7.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9ZM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4'),heart:svg('M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z'),shield:svg('M12 3l7.5 3v5.5c0 4.6-3.1 8.1-7.5 9.5-4.4-1.4-7.5-4.9-7.5-9.5V6Z'),cash:svg('M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM6 10v4M18 10v4'),star:svg('M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9Z'),people:svg('M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c.5-3.4 3.2-5.5 6.5-5.5s6 2.1 6.5 5.5M16 4.3a3.5 3.5 0 0 1 0 6.4M18 14.8c2 .7 3.2 2.6 3.5 5.2')};
const row=(action,icon,colour,label,right='',extra='')=>`<button type="button" data-phone="${action}" class="pl-row adm-row" ${extra}><span class="adm-ic" style="background:${colour}">${icon}</span><span>${label}</span>${right}</button>`;
function html(phone,o={}){
 css();const sim=C()?.sim;if(!sim)return'';const on=online(),u=on?roomU():null,t=sim.profile?.world?.time??.5,weather=on?(u?.weather||'clear'):(sim.profile?.world?.weather||'clear'),god=on?!!u?.adminGod:ui.god,override=on?u?.roomWeather||null:null;
 let h=`<p class="os-fine adm-where">${on?'In this room: the time and weather change for everyone here; the rest is just for you.':'Playing alone: these change only your own game.'}</p>`;
 /* V19.4: the app shows for the owner's verified sign-in even when this room's host has not recognised it; say why its tools would be refused */
 if(on&&!root.CityXmas?.hostAdmin)h+=`<p class="os-fine adm-where" style="color:#ff9f0a">This room's host has not recognised this account as the owner yet, so it will refuse the room tools. Run the newest Platdo multiplayer server and join again.</p>`;
 h+=`<h3 class="pl-h">Drones</h3><div class="pl-group">${row('droneFreecam',ICON.eye,'#5e5ce6','Free Cam','<small class="adm-r">Fly</small>')}${row('droneStriker',ICON.striker,'#2c2c2e','Striker','<small class="adm-r">Fly</small>')}</div>`;
 const weathers=[['clear','Clear'],['overcast','Cloudy'],['rain','Rain']].concat(on?[['own','Own']]:[]),pressed=k=>on?(override?k===override:k==='own'):k===weather;
 h+=`<h3 class="pl-h">Time and weather${on?' in this room':''}</h3><div class="pl-group"><div class="pl-row adm-time"><span class="adm-ic" style="background:#ff9f0a">${ICON.sun}</span><input type="range" min="0" max="1425" step="15" value="${Math.round(frac(t)*96)%96*15}" data-adm-time aria-label="Time of day"><b data-adm-clock>${clock(t)}</b></div><div class="pl-row adm-seg" role="group" aria-label="Weather">${weathers.map(([k,l])=>`<button type="button" data-phone="admWeather" data-value="${k}" aria-pressed="${pressed(k)}">${l}</button>`).join('')}</div></div>`;
 h+=`<h3 class="pl-h">You</h3><div class="pl-group">${row('admHeal',ICON.heart,'#ff375f','Health, food and drink to full')}<button type="button" data-phone="admGod" class="pl-row adm-row" role="switch" aria-checked="${god}" aria-label="Invincible"><span class="adm-ic" style="background:#8e8e93">${ICON.shield}</span><span>Invincible</span><i class="xa-switch ${god?'on':''}"></i></button>${row('admMoney',ICON.cash,'#30d158','Add $100,000')}${row('admWanted',ICON.star,'#0a84ff','Clear wanted level')}</div>`;
 if(on){const so=F()?.getState?.()?.social,mine=so?.me?.code,list=(so?.session?.players||[]).filter(p=>p&&p.code&&p.code!==mine);
  h+=`<h3 class="pl-h">Players in this room</h3><div class="pl-group">${list.length?list.map(p=>`<div class="pl-row adm-player"><span class="adm-ic" style="background:#64d2ff">${ICON.people}</span><span>${esc(p.name||'Player')}</span><button type="button" data-phone="admRemove" data-value="${esc(p.code)}" class="${ui.confirm===p.code?'sure':''}">${ui.confirm===p.code?'Tap again to remove':'Remove'}</button></div>`).join(''):'<div class="pl-row adm-player"><span>Nobody else is here.</span></div>'}</div>`;}
 h+=`<p class="xa-status ${ui.bad?'bad':''}" data-adm-status role="status" aria-live="polite">${esc(ui.msg)}</p>`;
 return h;
}
/* the slider: the clock follows the thumb, the change is sent when it is let go */
function mount(phone){
 const box=phone?.ctx?.container,input=box?.querySelector('[data-adm-time]'),label=box?.querySelector('[data-adm-clock]');if(!input||input._adm)return;input._adm=true;
 input.addEventListener('input',()=>{if(label)label.textContent=clock(Number(input.value)/1440);});
 input.addEventListener('change',()=>{action(phone,'admTime',String(Number(input.value)/1440));});
}
const plain=e=>{const m=String(e&&e.message||e||'');return /Unknown City tool|Unknown action/i.test(m)?'Your Platdo host needs the V16.4 server zip for this.':/Too many/.test(m)?'Too many changes in a short time. Wait a moment.':/closed|lost|offline|timed? ?out|connect/i.test(m)?'The game server could not be reached. Nothing was changed.':m||'That did not work.';};
const tool=params=>F().action('cityTool',{tool:'admin',...params});
function holdGod(on){ui.god=!!on;clearInterval(godTimer);godTimer=0;if(on)godTimer=setInterval(()=>{const s=C()?.sim;if(!ui.god){clearInterval(godTimer);godTimer=0;return;}if(s&&!s.onlineRoom&&s.player)s.player.protection=Math.max(Number(s.player.protection)||0,1);},200);const s=C()?.sim;if(on&&s&&!s.onlineRoom&&s.player)s.player.protection=Math.max(Number(s.player.protection)||0,1);}
async function action(phone,a,value){
 const sim=C()?.sim;if(!sim||ui.busy)return;const on=online();ui.msg='';ui.bad=false;if(a!=='admRemove')ui.confirm=null;ui.busy=true;
 try{
  if(a==='admTime'){const t=frac(Number(value));if(on)await tool({action:'time',time:t});else{sim.profile.world.time=t;sim.dirty=true;}ui.msg='The time is now '+clock(t)+(on?' for everyone in this room.':'.');}
  else if(a==='admWeather'){const w=['clear','overcast','rain','own'].includes(value)?value:'clear';if(on){await tool({action:'weather',weather:w==='own'?null:w});ui.msg=w==='own'?'Everyone has their own weather again.':'The weather is '+({clear:'clear',overcast:'cloudy',rain:'rain'})[w]+' for everyone in this room.';}else if(w!=='own'){sim.profile.world.weather=w;sim.dirty=true;ui.msg='The weather is '+({clear:'clear',overcast:'cloudy',rain:'rain'})[w]+'.';}}
  else if(a==='admHeal'){if(on)await tool({action:'heal'});else{if(!(sim.player.health>0))throw Error('Get up first (respawn), then try again.');sim.player.health=Math.max(sim.player.health,sim.player.maxHealth||100);const R=root.CityRestaurants,S=R?.survivalOf?.(sim.profile);if(S)R.feed(S,1e6,1e6);sim.dirty=true;}ui.msg='Health, food and drink are full.';}
  else if(a==='admGod'){if(on){const now=!roomU()?.adminGod,r=await tool({action:'invincible',on:now});ui.msg=(r?.invincible??now)?'You are invincible in this room.':'You can be hurt again.';}else{holdGod(!ui.god);ui.msg=ui.god?'You are invincible until you switch it off or leave.':'You can be hurt again.';}}
  else if(a==='admMoney'){if(on)await tool({action:'money'});else{const add=Math.max(0,Math.min(100000,999999999-(Number(sim.profile.wallet)||0)));if(!add)throw Error('Your wallet is full.');if(!sim.commit(sim.uid?sim.uid('admin-money'):'admin-money-'+Date.now(),add,'Admin Panel'))throw Error('The money could not be added.');}ui.msg='$100,000 added.';}
  else if(a==='admWanted'){if(on)await tool({action:'wanted'});else{sim.wanted={level:0,heat:0,contact:false,lastSeen:null,lostTime:0,spawnTimer:0};sim.pendingReports=[];sim.dirty=true;}ui.msg='Your wanted level is cleared.';}
  else if(a==='admRemove'){if(!on)return;if(ui.confirm!==value){ui.confirm=value;return;}ui.confirm=null;const r=await tool({action:'remove',code:value});ui.msg=r?.message||'Removed from the room.';}
 }catch(e){ui.msg=plain(e);ui.bad=true;}
 finally{ui.busy=false;try{phone?.render?.();}catch(_){}}
}
function css(){if(document.getElementById('admToolsStyle'))return;const el=document.createElement('style');el.id='admToolsStyle';el.textContent=`
#cityRoot .platdo-os .adm-where{margin:2px 6px 10px}
#cityRoot .platdo-os .adm-row{width:100%;min-height:48px;cursor:pointer;text-align:left}
#cityRoot .platdo-os .adm-row>span:nth-child(2){flex:1;font-size:15px}
#cityRoot .platdo-os .adm-ic{flex:none!important;width:29px!important;min-width:29px;height:29px;border-radius:7px;display:grid;place-items:center;color:#fff}
#cityRoot .platdo-os .adm-ic svg{width:18px;height:18px}
#cityRoot .platdo-os .adm-r{color:var(--os-muted);font-size:14px}
#cityRoot .platdo-os .adm-time{gap:10px;min-height:52px}
#cityRoot .platdo-os .adm-time input{flex:1;min-width:0;accent-color:#ff9f0a;cursor:pointer}
#cityRoot .platdo-os .adm-time b{flex:none;min-width:44px;text-align:right;font-variant-numeric:tabular-nums;font-size:15px}
#cityRoot .platdo-os .adm-seg{gap:6px;padding:8px 10px}
#cityRoot .platdo-os .adm-seg button{flex:1;min-height:34px;border-radius:9px;border:0;background:rgba(120,120,128,.16);color:inherit;font-weight:600;font-size:14px;cursor:pointer;text-align:center}
#cityRoot .platdo-os .adm-seg button[aria-pressed=true]{background:#0a84ff;color:#fff}
#cityRoot .platdo-os .adm-player{gap:10px;min-height:48px}
#cityRoot .platdo-os .adm-player>span:nth-child(2),#cityRoot .platdo-os .adm-player>span:only-child{flex:1;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#cityRoot .platdo-os .adm-player button{flex:none;border:0;border-radius:9px;padding:7px 12px;background:#ff453a22;color:#ff453a;font-weight:600;font-size:13px;cursor:pointer;text-align:center}
#cityRoot .platdo-os .adm-player button.sure{background:#ff453a;color:#fff}`;document.head.appendChild(el);}
root.CityAdminTools={html,mount,action,get god(){return ui.god;}};
})(typeof window!=='undefined'?window:globalThis);
