
/* PLATDO City: street lamps (V20.4). Game only. Where each lamp stands, and its solid post, is laid out by world.js, which
 * the multiplayer host runs too (world.streetLamps: on the pavement beside the kerb, staggered from side to side).
 * - build(): the lamps themselves (a base, a post, an arm out over the road, the head and a lens that glows at night),
 *   baked with the rest of the street; and the light each lamp throws on the ground: a soft warm pool that follows the
 *   road, the kerb, the pavement and the verge (never on a roof or inside a building), in one mesh per area of the city.
 * - draw(): every frame. After dark the pools come up; the four real lamp lights the scene has (see updateLamps) are put
 *   on the lamps nearest you, so people and cars under them are lit too, and the pool of a lamp that has a real light is
 *   faded out so it is not lit twice. Lights move only while dark (faded out), so nothing jumps. Indoors they go out.
 * The old lamp rows (props of kind 'streetlight', and Larkspan's) get pools and lights too. No two faces share a plane. */
(function(root){'use strict';
const C=(v,a,b)=>Math.max(a,Math.min(b,v)),R=11,GRID=11,CELL=192,LIGHTS=4,LIFT=.035,COLOR='#ffd39c',POWER=230,REACH=30;
/* every lamp's head: where the light comes from */
function heads(world){
 const out=[];
 for(const l of world.streetLamps||[])out.push({x:l.x+l.fx*l.reach,y:l.y+l.h-.14,z:l.z+l.fz*l.reach,gy:l.y,fx:l.fx,fz:l.fz});
 for(const p of world.props||[])if(p.kind==='streetlight')out.push({x:p.x,y:p.y+p.h-.3,z:p.z-2.3,gy:p.y,fx:0,fz:-1});
 return out;
}
function drawLamps(scene,b){
 for(const l of scene.world.streetLamps||[]){
  const{x,y,z,fx,fz,h}=l,r=l.reach,yaw=Math.atan2(fx,fz),hx=x+fx*(r+.12),hz=z+fz*(r+.12),hy=y+h-.02;
  scene.cylinder(b,'#4b5659',x,y+.235,z,.15,.53);                     // base, from 3 cm under the pavement to .5 m
  scene.cylinder(b,'#5a666a',x,y+(h-.05)/2,z,.075,h+.05);             // post, from 5 cm under the pavement to the top
  scene.beam(b,{x,y:y+h-.22,z},{x:x+fx*r,y:y+h+.02,z:z+fz*r},.09,'#5a666a','metal'); // arm, out over the road, rising a little
  scene.box(b,'#3c4649',hx,hy,hz,.32,.13,.66,yaw,'metal');            // head
  scene.box(b,'#ffe3ad',hx,hy-.08,hz,.24,.02,.52,yaw,'glow');         // lens, 5 mm clear of the head's underside
 }
}
/* the pools: a square of ground under each lamp, its corners following the ground; a vertex on a roof, in a building or
 * far above or below the lamp's own ground gets no light */
function buildPools(scene,list){
 const T=scene.T,w=scene.world,cells=new Map(),step=2*R/GRID;
 const ground=(x,z)=>{let g=-Infinity;for(const[dx,dz]of[[0,0],[step/2,0],[-step/2,0],[0,step/2],[0,-step/2]]){const v=w.groundHeight(x+dx,z+dz);if(Number.isFinite(v)&&v>g)g=v;}return g;};
 list.forEach((L,i)=>{
  const key=Math.floor(L.x/CELL)+','+Math.floor(L.z/CELL);let c=cells.get(key);if(!c)cells.set(key,c={pos:[],uv:[],a:[],id:[],index:[]});
  const base=c.pos.length/3,cx=L.x+L.fx*.6,cz=L.z+L.fz*.6,ax=L.fx,az=L.fz,bx=-L.fz,bz=L.fx;
  for(let j=0;j<=GRID;j++)for(let k=0;k<=GRID;k++){
   const u=-1+2*k/GRID,v=-1+2*j/GRID,x=cx+ax*u*R+bx*v*R,z=cz+az*u*R+bz*v*R;let g=ground(x,z),ok=Number.isFinite(g)&&g>L.gy-.35&&g<L.gy+.7;
   if(ok){try{if(w.interiorAt?.(x,z,g+1)||(w.capsuleClear&&!w.capsuleClear({x,y:g+.06,z},.04,1.2)))ok=false;}catch(_){}}
   if(!Number.isFinite(g))g=L.gy;
   c.pos.push(x,g+LIFT,z);c.uv.push(u,v);c.a.push(ok?1:0);c.id.push(i);
  }
  for(let j=0;j<GRID;j++)for(let k=0;k<GRID;k++){const q=base+j*(GRID+1)+k;c.index.push(q,q+GRID+1,q+1,q+1,q+GRID+1,q+GRID+2);}
 });
 const W=Math.max(1,list.length),data=new Uint8Array(W*4).fill(255),map=new T.DataTexture(data,W,1,T.RGBAFormat);map.needsUpdate=true;map.magFilter=T.NearestFilter;map.minFilter=T.NearestFilter;
 const material=new T.ShaderMaterial({name:'PLATDO street lamp pools',transparent:true,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,toneMapped:true,
  uniforms:{lampMap:{value:map},lampCount:{value:W},glow:{value:0},tint:{value:new T.Color(COLOR).multiplyScalar(.2)},fogNear:{value:200},fogFar:{value:900}},
  vertexShader:'attribute float lit;attribute float lamp;uniform sampler2D lampMap;uniform float lampCount;varying vec2 vUv;varying float vLit;varying vec3 vWorld;void main(){vUv=uv;vLit=lit*texture2D(lampMap,vec2((lamp+.5)/lampCount,.5)).r;vec4 p=modelMatrix*vec4(position,1.);vWorld=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
  fragmentShader:'uniform float glow;uniform vec3 tint;uniform float fogNear;uniform float fogFar;varying vec2 vUv;varying float vLit;varying vec3 vWorld;void main(){float d=length(vUv*vec2(1.,1.12)),f=1.-smoothstep(.12,1.,d);f=f*f*(.6+.4*(1.-smoothstep(0.,.4,d)));float fade=1.-smoothstep(fogNear,fogFar,length(vWorld-cameraPosition));gl_FragColor=vec4(tint*f*vLit*glow*fade,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'});
 const meshes=[];
 for(const c of cells.values()){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(c.pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(c.uv,2));g.setAttribute('lit',new T.Float32BufferAttribute(c.a,1));g.setAttribute('lamp',new T.Float32BufferAttribute(c.id,1));g.setIndex(c.index);g.computeBoundingSphere();
  const m=new T.Mesh(g,material);m.name='v204-lamp-pools';m.renderOrder=3;m.matrixAutoUpdate=false;m.updateMatrix();m.visible=false;m.castShadow=false;m.receiveShadow=false;scene.environment.add(m);meshes.push(m);
 }
 return{meshes,material,map,data};
}
function build(scene){
 const S={count:(scene.world.streetLamps||[]).length,heads:[],pools:null,lights:[],glow:0};
 try{const b=scene.batch();drawLamps(scene,b);scene.bake(b,scene.environment);}catch(e){console.warn('PLATDO street lamps',e);}
 try{S.heads=heads(scene.world);S.pools=buildPools(scene,S.heads);}catch(e){console.warn('PLATDO lamp pools',e);}
 /* ordinary lamp lights: the scene's lamp pool picks them up (never a light the renderer sees directly) */
 try{for(let i=0;i<LIGHTS;i++){const l=new scene.T.PointLight(COLOR,0,REACH,2);l.name='v204-street-light-'+i;scene.scene.add(l);S.lights.push({light:l,lamp:-1,fade:0});}}catch(e){console.warn('PLATDO street lights',e);}
 scene.streetLamps=S;return S;
}
function draw(scene,sim,dt){
 const S=scene.streetLamps;if(!S)return;dt=C(Number(dt)||0,0,.1);
 const k=scene.v2Look,d=Number.isFinite(k?.ephemeris?.daylight)?k.ephemeris.daylight:.5,glow=C((.4-d)/.28,0,1),indoor=(k?.interior||0)>.5||scene.underwater;S.glow=glow;
 if(S.pools){S.pools.material.uniforms.glow.value=glow;const f=scene.scene.fog;if(f){S.pools.material.uniforms.fogNear.value=f.near;S.pools.material.uniforms.fogFar.value=f.far;}for(const m of S.pools.meshes)m.visible=glow>.01;}
 /* the nearest lamps get the real lights */
 const cam=scene.camera.position,want=[];
 if(glow>.01&&!indoor){for(let i=0;i<S.heads.length;i++){const h=S.heads[i],dd=(h.x-cam.x)**2+(h.z-cam.z)**2;if(dd<70*70)want.push([dd,i]);}want.sort((a,b)=>a[0]-b[0]);want.length=Math.min(want.length,LIGHTS);}
 const wanted=new Set(want.map(w=>w[1]));
 for(const c of S.lights){if(c.lamp>=0&&!wanted.has(c.lamp)){c.fade=Math.max(0,c.fade-dt/.35);if(c.fade<=0)c.lamp=-1;}else if(c.lamp>=0)c.fade=Math.min(1,c.fade+dt/.35);}
 for(const i of wanted){if(S.lights.some(c=>c.lamp===i))continue;const c=S.lights.find(c=>c.lamp<0);if(!c)break;c.lamp=i;c.fade=0;const h=S.heads[i];c.light.position.set(h.x,h.y-.25,h.z);}
 /* a lamp with a real light that the scene is drawing has its pool faded out by as much */
 const P=S.pools,slots=scene.v109Lamps?.slots||[],next=new Map();
 for(const c of S.lights){c.light.intensity=c.lamp>=0?POWER*c.fade*glow:0;if(c.lamp>=0&&slots.some(s=>s.src===c.light))next.set(c.lamp,Math.round(255*(1-c.fade)));}
 if(P){let changed=false;const set=(i,v)=>{if(P.data[i*4]!==v){P.data[i*4]=v;changed=true;}};
  for(const i of S.shown||[])if(!next.has(i))set(i,255);for(const[i,v]of next)set(i,v);S.shown=[...next.keys()];
  /* uploaded only when a value changed */if(changed)P.map.needsUpdate=true;}
}
root.CityStreetLamps={build,draw,heads,stats:scene=>{const S=scene?.streetLamps;return S?{lamps:S.count,heads:S.heads.length,pools:S.pools?.meshes.length||0,glow:S.glow,lights:S.lights.map(c=>[c.lamp,+c.fade.toFixed(2),+c.light.intensity.toFixed(1)])}:null;}};
})(typeof globalThis!=='undefined'?globalThis:this);
