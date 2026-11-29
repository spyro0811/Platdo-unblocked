
/* V18.9: Platdo Drive's instrument cluster (Drive only; City keeps its own interface).
 * - Speedometer: a round dial with a scale for the car's own top speed, a needle and a digital readout, from the car's
 *   real speed (sim.player.speed) in the player's units.
 * - Rev counter: a needle, a scale to past the car's own redline and a red band from the redline up, from the engine's
 *   real revs (player.engineRPM, which the gearbox and drivetrain already simulate); a shift light. The electric Volt has
 *   a power meter instead (real engine load forward, regeneration while braking or coasting).
 * - Gear: the real gearbox state. Automatic: P (standing, out of gear), R, N, D with the gear it is in; manual: the
 *   number, R or N.
 * - Damage: a top view of the very car being driven (its own model, drawn from above), each area coloured from the
 *   game's own per-area damage (front, rear, both sides, the four corners, glass, engine, each wheel): healthy grey-green,
 *   light amber, moderate orange, severe red, extreme deep red. New damage flashes. A repair or reset clears it.
 * Sides: the damage record calls the model's +x side "right"; seen from behind (and from above, nose up) that side is on
 * the left, so the diagram is drawn from the model's own geometry and the sides always match what you see. */
(function(root){'use strict';
const clamp=(v,a,b)=>v<a?a:v>b?b:v,mix=(a,b,t)=>a+(b-a)*t,sm=x=>{x=clamp(x,0,1);return x*x*(3-2*x);};
const ELECTRIC=new Set(['volt']);
const FONT="Inter,'Segoe UI',system-ui,sans-serif";
let host=null,el=null,last=0,cache=new Map(),state={speed:0,rpm:0,power:0,car:null,rev:-1,flash:{},flashT:0,shape:null,dmgKey:''};
/* ---- styles ---- */
function css(){if(document.getElementById('driveDashStyle'))return;const s=document.createElement('style');s.id='driveDashStyle';s.textContent=`
#driveRoot .drive-speed .dd{--dd:clamp(140px,18.5vmin,224px);display:flex;align-items:flex-end;justify-content:flex-end;gap:calc(var(--dd)*.07);pointer-events:none;font-family:${FONT};color:#eef1ea;font-variant-numeric:tabular-nums}
#driveRoot .drive-speed .dd canvas{display:block}
#driveRoot .drive-speed .dd-gauge{position:relative;filter:drop-shadow(0 6px 18px #0009)}
#driveRoot .drive-speed .dd-speed canvas{width:var(--dd);height:var(--dd)}
#driveRoot .drive-speed .dd-tach canvas{width:calc(var(--dd)*.8);height:calc(var(--dd)*.8)}
#driveRoot .drive-speed .dd-gear{display:flex;flex-direction:column;align-items:center;gap:calc(var(--dd)*.035);margin-bottom:calc(var(--dd)*.2)}
#driveRoot .drive-speed .dd-gear-main{min-width:calc(var(--dd)*.3);padding:calc(var(--dd)*.025) calc(var(--dd)*.05);border-radius:calc(var(--dd)*.06);background:#0d1218d9;border:1px solid #ffffff2e;font-size:calc(var(--dd)*.21);font-weight:700;line-height:1;text-align:center;letter-spacing:-.02em;box-shadow:0 6px 18px #0008;transition:opacity .12s}
#driveRoot .drive-speed .dd-gear-main sub{font-size:.45em;font-weight:600;color:#b9c3bb;vertical-align:baseline;margin-left:.08em}
#driveRoot .drive-speed .dd-gear-main.shifting{opacity:.55}
#driveRoot .drive-speed .dd-gear-row{display:flex;gap:calc(var(--dd)*.022);font-size:calc(var(--dd)*.072);font-weight:700;letter-spacing:.04em}
#driveRoot .drive-speed .dd-gear-row i{font-style:normal;color:#ffffff4d;min-width:1.1em;text-align:center}
#driveRoot .drive-speed .dd-gear-row i.on{color:#ffb15e}
#driveRoot .drive-speed .dd-gear-mode{font-size:calc(var(--dd)*.058);letter-spacing:.16em;color:#ffffff73;font-weight:600}
#driveRoot .drive-speed .dd-damage{display:flex;flex-direction:column;align-items:center;gap:calc(var(--dd)*.035);padding:calc(var(--dd)*.05) calc(var(--dd)*.05) calc(var(--dd)*.04);border-radius:calc(var(--dd)*.08);background:#0b1016c7;border:1px solid #ffffff22;box-shadow:0 6px 18px #0008}
#driveRoot .drive-speed .dd-dmg{height:calc(var(--dd)*.78)}
#driveRoot .drive-speed .dd-damage-title{font-size:calc(var(--dd)*.056);letter-spacing:.2em;font-weight:700;color:#ffffff80}
#driveRoot .drive-speed .dd-chips{display:flex;gap:calc(var(--dd)*.03)}
#driveRoot .drive-speed .dd-chips span{font-size:calc(var(--dd)*.05);font-weight:700;letter-spacing:.08em;padding:.2em .45em;border-radius:99px;background:#ffffff14;color:#0b1016;transition:background .25s}
#driveRoot.drive-mobile .drive-speed .dd{--dd:84px}
#driveRoot.drive-mobile .drive-speed .dd-chips span{font-size:calc(var(--dd)*.085);padding:.2em .45em}
#driveRoot.drive-mobile .drive-speed .dd-damage-title{font-size:calc(var(--dd)*.075)}
@media(orientation:landscape){#driveRoot.drive-mobile .drive-hud .drive-speed{top:auto!important;bottom:10px!important;left:50%!important}}
@media(max-height:480px){#driveRoot:not(.drive-mobile) .drive-speed .dd{--dd:100px}}
@media(max-width:600px) and (orientation:portrait){#driveRoot.drive-mobile .drive-hud .drive-speed{width:auto!important}#driveRoot.drive-mobile .drive-speed .dd{--dd:70px}#driveRoot.drive-mobile .drive-speed .dd-chips{display:none}}
`;document.head.appendChild(s);}
/* ---- building the cluster ---- */
function mount(where){if(!where)return;css();if(el&&el.isConnected&&host===where)return;host=where;where.innerHTML=`<div class="dd"><div class="dd-damage"><div class="dd-damage-title">DAMAGE</div><canvas class="dd-dmg"></canvas><div class="dd-chips"><span data-k="engine">ENGINE</span><span data-k="glass">GLASS</span></div></div><div class="dd-gauge dd-tach"><canvas></canvas></div><div class="dd-gear"><div class="dd-gear-main">P</div><div class="dd-gear-row"><i>P</i><i>R</i><i>N</i><i>D</i></div><div class="dd-gear-mode">AUTO</div></div><div class="dd-gauge dd-speed"><canvas></canvas></div></div>`;el=where.firstChild;state.rev=-1;state.dmgKey='';state.shape=null;}
/* ---- dials ---- */
const A0=Math.PI*.75,SWEEP=Math.PI*1.5,ang=f=>A0+clamp(f,0,1)*SWEEP;
function niceSpeed(max,units){const step=max<=130?10:max<=240?20:max<=420?40:50,top=Math.ceil(max*1.04/(step*2))*step*2;/* never more than nine numbers round the dial */return{top,step,label:step*(top/step>8?2:1)};}
function face(kind,px,o){const key=[kind,px,o.top,o.units,o.redline||0,o.label].join('|');let c=cache.get(key);if(c)return c;c=document.createElement('canvas');c.width=c.height=px;const g=c.getContext('2d'),r=px/2,cx=r,cy=r;
 /* the face */const bg=g.createRadialGradient(cx,cy*.8,r*.1,cx,cy,r);bg.addColorStop(0,'#1b222b');bg.addColorStop(1,'#090c11');g.fillStyle=bg;g.beginPath();g.arc(cx,cy,r*.985,0,Math.PI*2);g.fill();
 g.lineWidth=r*.025;g.strokeStyle='#ffffff38';g.beginPath();g.arc(cx,cy,r*.955,0,Math.PI*2);g.stroke();
 const R=r*.86;/* bands: the redline, or the regeneration side of the power meter */
 if(kind==='tach'&&o.redline){g.lineWidth=r*.07;g.strokeStyle='#e5463a';g.beginPath();g.arc(cx,cy,R-r*.035,ang(o.redline/o.top),ang(1));g.stroke();g.lineWidth=r*.07;g.strokeStyle='#e5463a55';g.beginPath();g.arc(cx,cy,R-r*.035,ang((o.redline-500)/o.top),ang(o.redline/o.top));g.stroke();}
 if(kind==='power'){g.lineWidth=r*.07;g.strokeStyle='#55c785';g.beginPath();g.arc(cx,cy,R-r*.035,ang(0),ang(o.zero));g.stroke();}
 /* ticks and numbers */g.lineCap='round';g.fillStyle='#e9ece4';g.textAlign='center';g.textBaseline='middle';
 const n=o.ticks;for(let i=0;i<=n;i++){const f=i/n,a=ang(f),major=i%o.every===0,len=major?r*.12:r*.065;g.strokeStyle=major?'#f2f4ee':'#ffffff80';g.lineWidth=major?r*.028:r*.016;g.beginPath();g.moveTo(cx+Math.cos(a)*R,cy+Math.sin(a)*R);g.lineTo(cx+Math.cos(a)*(R-len),cy+Math.sin(a)*(R-len));g.stroke();
  if(major){const t=o.text(i);g.font=`600 ${Math.round(r*(String(t).length>2?.13:.15))}px ${FONT}`;g.fillStyle=kind==='tach'&&o.redline&&o.value(i)>=o.redline?'#ff7d6e':'#e9ece4';g.fillText(t,cx+Math.cos(a)*(R-r*.25),cy+Math.sin(a)*(R-r*.25));}}
 g.font=`700 ${Math.round(r*.1)}px ${FONT}`;g.fillStyle='#ffffff8c';g.fillText(o.label,cx,cy+r*.7);
 cache.set(key,c);if(cache.size>40)cache.delete(cache.keys().next().value);return c;}
function needle(g,r,f,color){const a=ang(f),cx=r,cy=r,L=r*.8,w=r*.045;g.save();g.translate(cx,cy);g.rotate(a);g.shadowColor=color;g.shadowBlur=r*.12;g.fillStyle=color;g.beginPath();g.moveTo(-r*.14,-w*.8);g.lineTo(L,-w*.25);g.lineTo(L+r*.02,0);g.lineTo(L,w*.25);g.lineTo(-r*.14,w*.8);g.closePath();g.fill();g.restore();
 g.fillStyle='#20262e';g.beginPath();g.arc(cx,cy,r*.1,0,Math.PI*2);g.fill();g.strokeStyle='#ffffff40';g.lineWidth=r*.02;g.stroke();}
function sizeCanvas(c){const dpr=Math.min(2,root.devicePixelRatio||1),w=Math.max(40,Math.round(c.clientWidth*dpr)),h=Math.max(40,Math.round(c.clientHeight*dpr));if(c.width!==w||c.height!==h){c.width=w;c.height=h;}return{w,h,dpr};}
function drawSpeed(c,v,units,maxMs){const{w}=sizeCanvas(c),g=c.getContext('2d'),r=w/2,conv=units==='mph'?2.236936:3.6,ns=niceSpeed(maxMs*conv,units),ticks=ns.top/ns.step,every=ns.label/ns.step;
 g.clearRect(0,0,w,w);g.drawImage(face('speed',w,{top:ns.top,units,label:units==='mph'?'MPH':'KM/H',ticks:ticks*2,every:every*2,text:i=>i*ns.step/2,value:i=>i*ns.step/2}),0,0);
 const shown=Math.abs(v)*conv;needle(g,r,shown/ns.top,'#ff6a3a');
 /* the digital readout sits between the two ends of the scale, clear of their numbers */g.textAlign='center';g.textBaseline='alphabetic';g.font=`700 ${Math.round(r*.27)}px ${FONT}`;g.fillStyle='#f6f7f2';g.fillText(String(Math.round(shown)),r,r+r*.5);}
function drawTach(c,rpm,redline,shift,manual){const{w}=sizeCanvas(c),g=c.getContext('2d'),r=w/2,top=Math.ceil((redline+700)/1000)*1000,ticks=top/500;
 g.clearRect(0,0,w,w);g.drawImage(face('tach',w,{top,redline,units:'',label:'×1000 r/min',ticks,every:2,text:i=>i/2,value:i=>i*500}),0,0);
 needle(g,r,rpm/top,'#ff6a3a');/* shift light */const on=rpm>=shift*(manual?1:1.02),warn=rpm>=shift*.92;g.fillStyle=on?(Math.floor(performance.now()/90)%2?'#ff4b3a':'#ffb03a'):warn?'#ffb03a66':'#ffffff18';g.beginPath();g.arc(r,r-r*.42,r*.065,0,Math.PI*2);g.fill();}
function drawPower(c,p){const{w}=sizeCanvas(c),g=c.getContext('2d'),r=w/2,zero=40/140;
 g.clearRect(0,0,w,w);g.drawImage(face('power',w,{top:140,zero,units:'',label:'POWER %',ticks:14,every:2,text:i=>i*10-40,value:i=>i*10-40}),0,0);
 needle(g,r,(p+40)/140,p<0?'#55c785':'#ff6a3a');g.textAlign='center';g.font=`700 ${Math.round(r*.12)}px ${FONT}`;g.fillStyle=p<-1?'#7fe0a6':'#ffffff73';g.fillText(p<-1?'REGEN':'READY',r,r+r*.42);}
/* ---- the damage diagram ---- */
const STOPS=[[0,[122,160,132]],[.16,[236,204,74]],[.4,[244,140,44]],[.66,[226,58,46]],[.9,[128,16,30]],[1,[96,8,22]]];
function colour(s){s=clamp(s,0,1);for(let i=1;i<STOPS.length;i++)if(s<=STOPS[i][0]){const[a,ca]=STOPS[i-1],[b,cb]=STOPS[i],t=(s-a)/Math.max(1e-6,b-a);return[mix(ca[0],cb[0],t),mix(ca[1],cb[1],t),mix(ca[2],cb[2],t)];}return STOPS[STOPS.length-1][1];}
const css3=c=>`rgb(${c[0]|0},${c[1]|0},${c[2]|0})`;
/* the car seen from above, from its own model: every triangle of its body projected onto the ground (people, glass
 * effects, shadows and smoke left out). Canvas x is the model's -x, so the sides read as they look. */
function shape(model,dims){const W=dims.width||1.9,L=dims.length||4.5,mx=W*.62,mz=L*.54,H=200,Wpx=Math.round(H*mx/mz),cv=document.createElement('canvas');cv.width=Wpx;cv.height=H;const g=cv.getContext('2d');
 const toPx=(x,z)=>[(-x/mx*.5+.5)*Wpx,(-z/mz*.5+.5)*H],path=new Path2D();let tris=0;
 if(model&&root.THREE){const T=root.THREE;model.updateWorldMatrix(true,true);const inv=new T.Matrix4().copy(model.matrixWorld).invert(),m=new T.Matrix4(),v=new T.Vector3(),skip=o=>{for(let q=o;q&&q!==model;q=q.parent){const n=(q.name||'').toLowerCase();if(q.isSkinnedMesh||/occupant|person|people|driver|passenger|smoke|shadow|glow|exhaust-fx|spark|trail/.test(n)||q.userData?.occupant)return true;}return false;};
  model.traverse(o=>{if(!o.isMesh||!o.visible||o.isSprite||!o.geometry?.attributes?.position||skip(o))return;const mat=Array.isArray(o.material)?o.material[0]:o.material;if(mat&&(mat.transparent&&(mat.opacity??1)<.95||mat.blending===T.AdditiveBlending||mat.depthWrite===false))return;
   m.multiplyMatrices(inv,o.matrixWorld);const pos=o.geometry.attributes.position,idx=o.geometry.index,n=idx?idx.count:pos.count,P=[];const at=i=>{v.fromBufferAttribute(pos,i).applyMatrix4(m);return v;};
   for(let i=0;i+2<n;i+=3){const a=at(idx?idx.getX(i):i),ax=a.x,az=a.z,b=at(idx?idx.getX(i+1):i+1),bx=b.x,bz=b.z,c=at(idx?idx.getX(i+2):i+2);if(Math.abs(ax)>mx||Math.abs(bx)>mx||Math.abs(c.x)>mx||Math.abs(az)>mz||Math.abs(bz)>mz||Math.abs(c.z)>mz)continue;const p0=toPx(ax,az);let p1=toPx(bx,bz),p2=toPx(c.x,c.z);/* all wound the same way, so tops and undersides add up instead of cancelling */const area=(p1[0]-p0[0])*(p2[1]-p0[1])-(p1[1]-p0[1])*(p2[0]-p0[0]);if(Math.abs(area)<1e-4)continue;if(area<0){const t=p1;p1=p2;p2=t;}path.moveTo(p0[0],p0[1]);path.lineTo(p1[0],p1[1]);path.lineTo(p2[0],p2[1]);path.closePath();tris++;}});}
 g.fillStyle='#fff';if(tris>40)g.fill(path,'nonzero');else{/* no model: a rounded box of the car's size */const[x0,y0]=toPx(W/2,L/2),[x1,y1]=toPx(-W/2,-L/2);g.beginPath();g.roundRect?g.roundRect(Math.min(x0,x1),Math.min(y0,y1),Math.abs(x1-x0),Math.abs(y1-y0),Wpx*.22):g.rect(Math.min(x0,x1),Math.min(y0,y1),Math.abs(x1-x0),Math.abs(y1-y0));g.fill();}
 const mask=g.getImageData(0,0,Wpx,H).data;return{cv,mask,W:Wpx,H,mx,mz,dims:{width:W,length:L,wheelbase:dims.wheelbase||L*.6,wheelRadius:dims.wheelRadius||.34},tris};}
/* how damaged each point of the top view is, from the game's areas */
function fieldAt(d,x,z,s){const u=clamp(x/(s.dims.width/2),-1,1),v=clamp(z/(s.dims.length/2),-1,1),au=Math.abs(u),av=Math.abs(v),plus=x>=0;
 const wEnd=sm((av-.18)/.62),wSide=sm((au-.28)/.6),wCorner=wEnd*wSide,/* the glass: the windscreen and the side windows, ahead of the middle of the car */cabin=sm(1-(Math.abs(v-.12)/.32))*sm(1-(au/.72));
 const end=v>=0?d.front:d.rear,side=plus?d.right:d.left,corner=d[(v>=0?'front':'rear')+(plus?'Right':'Left')];
 return Math.max(end*Math.pow(wEnd,.55),side*Math.pow(wSide,.55),(corner||0)*Math.pow(wCorner,.4),(d.glass||0)*cabin*.9,d.engine*(v>.25?sm((v-.25)/.4)*sm(1-au/.55)*.85:0));}
function zoneOf(x,z,s){const v=z/(s.dims.length/2),u=x/(s.dims.width/2),out=[];if(Math.abs(v)>.18)out.push(v>=0?'front':'rear');if(Math.abs(u)>.28)out.push(x>=0?'right':'left');if(Math.abs(v)>.18&&Math.abs(u)>.28)out.push((v>=0?'front':'rear')+(x>=0?'Right':'Left'));if(Math.abs(v-.12)<.32&&Math.abs(u)<.72)out.push('glass');if(v>.25)out.push('engine');return out;}
function drawDamage(c,d,s,flash){const g0=c.getContext('2d'),dpr=Math.min(2,root.devicePixelRatio||1);const cssH=c.clientHeight||Math.round(s.H*.5),cssW=Math.round(cssH*s.W/s.H);if(c.style.width!==cssW+'px')c.style.width=cssW+'px';const w=Math.round(cssW*dpr),h=Math.round(cssH*dpr);if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
 const img=new ImageData(s.W,s.H),D=img.data,M=s.mask;for(let py=0;py<s.H;py++){const z=(.5-py/s.H)*2*s.mz;for(let px=0;px<s.W;px++){const k=(py*s.W+px)*4;if(M[k+3]<40)continue;const x=-(px/s.W-.5)*2*s.mx;let sev=fieldAt(d,x,z,s);let f=0;if(flash){for(const key of zoneOf(x,z,s))f=Math.max(f,flash[key]||0);}
   const col=colour(sev),shade=.82+.18*(1-Math.abs(x)/(s.dims.width/2));D[k]=Math.min(255,col[0]*shade+f*120);D[k+1]=Math.min(255,col[1]*shade+f*120);D[k+2]=Math.min(255,col[2]*shade+f*120);D[k+3]=M[k+3];}}
 const tmp=state.tmp||(state.tmp=document.createElement('canvas'));tmp.width=s.W;tmp.height=s.H;tmp.getContext('2d').putImageData(img,0,0);
 g0.setTransform(1,0,0,1,0,0);g0.clearRect(0,0,w,h);const k=w/s.W;g0.save();g0.scale(k,h/s.H);
 /* a soft light edge round the car, then the coloured body */g0.shadowColor='#ffffff55';g0.shadowBlur=3;g0.drawImage(tmp,0,0);g0.shadowBlur=0;g0.globalCompositeOperation='source-atop';g0.strokeStyle='#0b101666';g0.lineWidth=1.1;
 /* panel lines between the areas */const yAt=f=>(.5-f*s.dims.length/2/s.mz/2)*s.H,xAt=f=>(.5-f*s.dims.width/2/s.mx/2)*s.W;g0.beginPath();for(const f of[.18,-.18,.38,-.38]){g0.moveTo(0,yAt(f));g0.lineTo(s.W,yAt(f));}for(const f of[.28,-.28]){g0.moveTo(xAt(f),0);g0.lineTo(xAt(f),s.H);}g0.stroke();g0.globalCompositeOperation='source-over';
 /* the four wheels, each coloured by its own damage (index: front 0-1, rear 2-3; odd = the model's +x side) */const wb=s.dims.wheelbase/2,tw=s.dims.width/2*.86,wl=s.dims.wheelRadius*1.7,ww=.24;for(let i=0;i<4;i++){const z=i<2?wb:-wb,x=i%2?tw:-tw,[cx,cy]=[(-x/s.mx*.5+.5)*s.W,(-z/s.mz*.5+.5)*s.H],rw=ww/s.mx*.5*s.W,rh=wl/s.mz*.5*s.H;const col=colour((d.wheels||[])[i]||0);g0.fillStyle='#0b1016';g0.beginPath();(g0.roundRect?g0.roundRect(cx-rw/2-1,cy-rh/2-1,rw+2,rh+2,2):g0.rect(cx-rw/2-1,cy-rh/2-1,rw+2,rh+2));g0.fill();g0.fillStyle=css3(col);g0.beginPath();(g0.roundRect?g0.roundRect(cx-rw/2,cy-rh/2,rw,rh,1.5):g0.rect(cx-rw/2,cy-rh/2,rw,rh));g0.fill();}
 /* which way is the front */g0.fillStyle='#ffffff99';g0.beginPath();g0.moveTo(s.W/2,1.5);g0.lineTo(s.W/2-4,7);g0.lineTo(s.W/2+4,7);g0.closePath();g0.fill();
 g0.restore();}
function chips(d){if(!el)return;for(const sp of el.querySelectorAll('.dd-chips span')){const v=d[sp.dataset.k]||0;sp.style.background=v<.04?'#ffffff1f':css3(colour(v));sp.style.color=v<.04?'#ffffff8c':'#10151b';}}
/* ---- every frame ---- */
function update(o){if(!el||!el.isConnected||!o)return;const now=performance.now(),dt=clamp((now-(last||now))/1000,0,.1);last=now;
 const car=o.carId||'car',ev=ELECTRIC.has(car);
 /* needles follow the real values closely, without a jump */state.speed+=(o.speed-state.speed)*(1-Math.exp(-dt*16));state.rpm+=((o.rpm||0)-state.rpm)*(1-Math.exp(-dt*22));
 drawSpeed(el.querySelector('.dd-speed canvas'),state.speed,o.units,o.maxSpeed||60);
 if(ev){const regen=o.brake>.02&&Math.abs(o.speed)>1?-Math.min(1,o.brake)*Math.min(1,Math.abs(o.speed)/8)*40:(o.throttle<.02&&Math.abs(o.speed)>2?-6:0),pw=o.load>.02?o.load*100:regen;state.power+=(pw-state.power)*(1-Math.exp(-dt*10));drawPower(el.querySelector('.dd-tach canvas'),state.power);}
 else drawTach(el.querySelector('.dd-tach canvas'),state.rpm,o.redline||7000,o.shift||(o.redline||7000)*.9,o.transmission==='manual');
 /* the gear */const g=o.gear|0,manual=o.transmission==='manual',rev=g<0||o.speed<-.4,still=Math.abs(o.speed)<.15,main=el.querySelector('.dd-gear-main');
 let letter,sub='';if(manual&&!ev||manual&&g>0){letter=rev?'R':g===0?'N':String(g);}else{letter=rev?'R':g===0?(still?'P':'N'):'D';if(letter==='D'&&!ev)sub=String(g);}
 const html=letter+(sub?`<sub>${sub}</sub>`:'');if(main.dataset.h!==html){main.innerHTML=html;main.dataset.h=html;}main.classList.toggle('shifting',!!o.shifting);
 const row=el.querySelector('.dd-gear-row'),mode=el.querySelector('.dd-gear-mode');row.style.display=manual&&!ev?'none':'flex';for(const i of row.children)i.classList.toggle('on',i.textContent===letter);mode.textContent=ev?'ELECTRIC':manual?'MANUAL':'AUTO';
 /* the damage diagram: a new car gets its own outline; new damage flashes for a moment */
 /* the outline is made once the model on screen is this car's (just after a change of car the old model is still there for a frame) */
 const dims=o.dims||{},mk=o.model?.userData?.kind,skey=car+'|'+(mk||'?');if(state.shapeKey!==skey){if(mk&&mk!==car){if(state.car!==car||!state.shape){state.car=car;state.shape=shape(null,dims);state.shapeKey='';state.dirty=true;}}else{state.shapeKey=skey;state.car=car;state.shape=shape(o.model,dims);state.prev=null;state.dirty=true;}}
 const src=o.damage||{},d={wheels:[0,1,2,3].map(i=>+((src.wheels||[])[i])||0)};for(const k of['front','rear','left','right','frontLeft','frontRight','rearLeft','rearRight','glass','engine'])d[k]=clamp(+src[k]||0,0,1);const key=JSON.stringify([d.front,d.rear,d.left,d.right,d.frontLeft,d.frontRight,d.rearLeft,d.rearRight,d.glass,d.engine,d.wheels]);
 if(key!==state.dmgKey){const prev=state.prev||{};for(const k of['front','rear','left','right','frontLeft','frontRight','rearLeft','rearRight','glass','engine'])if((d[k]||0)>(prev[k]||0)+.02)state.flash[k]=1;state.prev={...d};state.dmgKey=key;state.dirty=true;chips(d);}
 let flashing=false;for(const k in state.flash){state.flash[k]-=dt*1.6;if(state.flash[k]<=0)delete state.flash[k];else flashing=true;}
 if(state.dirty||flashing||state.wasFlashing){drawDamage(el.querySelector('.dd-dmg'),d,state.shape,flashing?state.flash:null);state.dirty=false;}state.wasFlashing=flashing;}
/* one line for the results card: the worst area and how bad (sides as you see them: the model's +x is the left) */
const NAMES={front:'Front',rear:'Rear',left:'Right side',right:'Left side',frontLeft:'Front right',frontRight:'Front left',rearLeft:'Rear right',rearRight:'Rear left',glass:'Glass',engine:'Engine'};
function words(v){return v<.05?'none':v<.2?'light':v<.45?'moderate':v<.75?'severe':'extreme';}
function summary(d){if(!d)return'None';let best=null,bv=0;for(const k in NAMES)if((d[k]||0)>bv){bv=d[k];best=k;}const wheel=Math.max(0,...(d.wheels||[0]));if(wheel>bv){bv=wheel;best=null;}if(bv<.05)return'None';return(best?NAMES[best]:'A wheel')+' · '+words(bv);}
function reset(){state.flash={};state.dmgKey='';state.prev=null;state.dirty=true;}
root.DriveDash={mount,update,summary,reset,words,colour,_state:state};
})(typeof window!=='undefined'?window:globalThis);
