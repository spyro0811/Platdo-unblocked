/* V22.5: the camera's line against the vehicles (boxes turned with each, grown by the camera's radius); returns the distance to the first one or Infinity */function cameraCarHit(list,o,d,max,ownId){const L=Math.hypot(d.x,d.y,d.z)||1,dx=d.x/L,dy=d.y/L,dz=d.z/L;let best=Infinity;if(!list||!(max>0))return best;for(const c of list){if(!c||c.id===ownId||c.destroyed||!Number.isFinite(c.x))continue;if(Math.abs(c.x-o.x)>max+7||Math.abs(c.z-o.z)>max+7)continue;const hw=(c.width||1.8)/2+.22,hl=(c.length||4.3)/2+.22,y0=(c.y||0)-.05,y1=(c.y||0)+(c.height||1.5)+.22,cs=Math.cos(c.yaw||0),sn=Math.sin(c.yaw||0),rx=o.x-c.x,rz=o.z-c.z,lx=rx*cs-rz*sn,lz=rx*sn+rz*cs,ldx=dx*cs-dz*sn,ldz=dx*sn+dz*cs;let t0=0,t1=max;const slab=(p,v,a,b)=>{if(Math.abs(v)<1e-9)return p>=a&&p<=b;let u=(a-p)/v,w=(b-p)/v;if(u>w){const q=u;u=w;w=q;}if(u>t0)t0=u;if(w<t1)t1=w;return t0<=t1;};if(slab(lx,ldx,-hw,hw)&&slab(lz,ldz,-hl,hl)&&slab(o.y,dy,y0,y1)&&t0>0&&t0<best)best=t0;}return best;}

/* Original procedural environment and bounded rendering adapter. Three.js r158. */

(function(root){'use strict';

const C=(n,a,b)=>Math.max(a,Math.min(b,n));
const projectionFov=raw=>root.PlatdoGraphics?.projectFov(raw)??Math.min(179,Math.max(1,Number(raw)||70));

class CityScene{

 constructor(canvas,world,options={}){

  const T=root.THREE;if(!T)throw new Error('The locally bundled Three.js runtime is missing.');this.T=T;this.world=world;this.canvas=canvas;this.options=options;this.disposed=false;this.meshes={people:new Map(),vehicles:new Map(),pickups:new Map()};this.peopleLODCache=new Map();this.peopleModelBuilds=0;this.detailChunks=new Map();this.detailQueue=[];this.lastChunk='';this.materials=new Map();this.geometries=new Map();this.modelDetail=5;this.signTextures=[];this.doorMeshes=new Map();this.time=0;this.lastSky=-1;this.cameraDistance=7;this.wetness=0;this.casings=[];this.casingEvents=new Set();

  this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.1;this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;

  this.scene=new T.Scene();this.scene.background=new T.Color('#9ecbd7');this.scene.fog=new T.Fog('#b5d4d8',650,3100);this.camera=new T.PerspectiveCamera(68,1,.08,4800);this.camera.position.set(-178,8,182);this.target=new T.Vector3();this.sun=new T.DirectionalLight('#ffe4bb',2.8);this.sun.position.set(-180,390,-210);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1536,1536);Object.assign(this.sun.shadow.camera,{left:-95,right:95,top:95,bottom:-95,near:1,far:1000});this.sun.shadow.bias=-.00012;this.sun.shadow.normalBias=.035;this.sun.shadow.camera.layers.enable(3)/* V9.1: shadow-only copies */;this.scene.add(this.sun,this.sun.target);this.hemi=new T.HemisphereLight('#d8e8f0','#8d886e',2.1);this.scene.add(this.hemi);this.fill=new T.AmbientLight('#d6dbdc',.15);this.scene.add(this.fill);

  this.sun.shadow.camera.layers.enable(1);this.environment=new T.Group();this.scene.add(this.environment);this.dynamic=new T.Group();this.scene.add(this.dynamic);this.createBlood();this.goreRenderer=root.CityGoreRender?new root.CityGoreRender.Renderer(this):null;this.goreLevel="ouch";this.createTireSmoke();this.breakup=root.CityVehicleBreakup?.create(T,this.dynamic,this.world);this.breakupTime=null;this.effects=new Map();this.targets=new Map();this.objectiveMarker=new T.Group();this.scene.add(this.objectiveMarker);this.buildTerrain();this.buildBase();root.CityGround?.scatter(this);this.buildWater();this.buildRain();this.buildSignals();this.buildStreetSigns();/* V9.1 */root.CityRoadside?.build(this);/* V20.4 */root.CityStreetLamps?.build(this);/* V9.2 */root.CityApartmentsLook?.build(this);/* V9.5 */root.CityHouseLook?.build(this);/* V15.3 */root.CityVillaLook?.build(this);/* V10.3 */root.CityShelterLook?.build(this);/* V22.7 */root.CityMotelLook?.build(this);/* V16.1 */root.CityShopsLook?.build(this);/* V13.1 */root.CityDealersLook?.build(this);/* V17.5 */root.CityBanksLook?.build(this);/* V17.8 */root.CityPoliceLook?.build(this);/* V18.3 */root.CityPoopAlleysLook?.build(this);/* V13.2 */root.CityHangarsLook?.build(this);this.headlights=[];for(let i=0;i<2;i++){const light=new T.SpotLight('#fff2cf',0,55,.4,.55,1.2);this.scene.add(light,light.target);this.headlights.push(light);}this.resize();

 }

 async prepare(sim,report=()=>{}){
  const yieldTask=()=>new Promise(resolve=>setTimeout(resolve,0));
  this.applySettings(sim.settings||{});
  report({progress:0,label:'City districts'});await yieldTask();
  await this.prepareDistricts((progress)=>report({progress:progress*.42,label:'City districts'}));
  // Compile shared previews below; live actor rigs are allocated only when
  // their conservative bounds enter the camera view. Simulation stays intact.
  this.render(sim,0);report({progress:.46,label:'City characters'});await yieldTask();
  // All six selectable characters stay cached; changing the character card never
  // constructs another rig. Procedural future citizens remain population bounded.
  for(let i=0;i<root.CityPeople.presets.length;i++){this.previewCharacter(root.CityPeople.presets[i],0);report({progress:.46+(i+1)/root.CityPeople.presets.length*.08,label:'City characters'});await yieldTask();}
  this.endPreview();
  const fleet=root.CityVehicles.definitions;
  for(let i=0;i<fleet.length;i++){this.vehiclePreview(fleet[i].id);report({progress:.54+(i+1)/fleet.length*.30,label:'City vehicle previews'});await yieldTask();}
  const weapons=root.CityConfig.weapons.filter(w=>w.id!=='unarmed');
  for(let i=0;i<weapons.length;i++){this.weaponPreview(weapons[i].id);report({progress:.84+(i+1)/weapons.length*.08,label:'City equipment'});await yieldTask();}
  report({progress:.94,label:'City shaders'});await yieldTask();
  this.render(sim,0);
  // Include retained off-camera district materials in shader compilation without
  // making the whole city visible or leaving another renderer/context alive.
  /* V11.3 */root.CityInside?.warm(this);/* V11.6 */this.prewarmVehicles();/* V11.7 */try{root.CityOcclusion?.prewarm?.(this);}catch(e){}const parked=[];for(const variants of this.preparedDistricts.values())for(const group of new Set(Object.values(variants)))if(!group.parent){parked.push(group);this.scene.add(group);}
  try{if(this.renderer.compileAsync)await this.renderer.compileAsync(this.scene,this.camera);else this.renderer.compile(this.scene,this.camera);}finally{for(const group of parked)group.removeFromParent();}
  this.prepared=true;report({progress:1,label:'City world ready'});
 }

 async prepareDistricts(report=()=>{}){
  const signature=JSON.stringify([this.graphics?.materialDetail,this.graphics?.detailFraction,this.modelDetail]);
  if(this.preparedDistrictSignature===signature){report(1);return;}
  this.clearPreparedDistricts();this.buildingsByCell=new Map();
  for(const building of this.world.buildings){const key=Math.floor(building.x/128)+','+Math.floor(building.z/128);if(!this.buildingsByCell.has(key))this.buildingsByCell.set(key,[]);this.buildingsByCell.get(key).push(building);}
  for(const group of this.detailChunks.values()){this.environment.remove(group);group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});}this.detailChunks.clear();this.detailQueue=[];
  const cells=[...this.buildingsByCell],preset=this.graphics||root.CityGraphics.get(this.quality);this.preparedDistricts=new Map();
  for(let index=0;index<cells.length;index++){
   const [key,buildings]=cells[index],variants={};
   for(const kind of ['far','near']){if(kind==='near'&&!preset.materialDetail){variants.near=variants.far;continue;}const batch=this.batch(),group=new this.T.Group();group.name='prepared-district:'+key+':'+kind;group.userData.nearDetail=kind==='near';for(const building of buildings)if(kind==='near'||(root.CityConfig.hash(building.id)%100)/100<preset.detailFraction)this.buildBuilding(batch,building,kind==='near'?true:'far');this.bake(batch,group);group.updateMatrixWorld(true);group.userData.viewBounds=new this.T.Box3().setFromObject(group);variants[kind]=group;}
   this.preparedDistricts.set(key,variants);report((index+1)/cells.length);if(index%3===0)await new Promise(resolve=>setTimeout(resolve,0));
  }
  this.preparedDistrictSignature=signature;this.lastChunk='';
 }

 clearPreparedDistricts(){
  if(!this.preparedDistricts)return;
  for(const variants of this.preparedDistricts.values())for(const group of new Set(Object.values(variants))){group.removeFromParent();group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});}
  this.preparedDistricts.clear();this.preparedDistrictSignature=null;this.detailChunks.clear();this.lastChunk='';
 }

 resetSession(){
  root.CityDrone.clear(this);
  // Keep static scenery, previews, renderer, shaders and undamaged actor meshes.
  // Damaged/detached car models must not leak into a new or restored session.
  this.goreRenderer?.clear();this.breakup?.clear();this.breakupTime=null;this.blood?.clear();this.bloodTime=null;this.clearTireSmoke();this.casings.forEach(s=>s.mesh.removeFromParent());this.casings=[];this.casingEvents.clear();
  for(const[id,r]of this.meshes.vehicles){const v=r.lastVehicle;if(v&&(v.health<v.maxHealth||v.destroyed||Object.values(v.damage||{}).some(n=>n>0))){r.mesh.removeFromParent();root.CityVehicleModels.dispose(r.mesh);this.meshes.vehicles.delete(id);}}
  // Match normal expiry ownership: projectile shapes/materials are shared;
  // tracer buffers, effect materials, target and cash geometry are per instance.
  for(const mesh of this.effects.values()){mesh.removeFromParent();if(!mesh.userData.projectile)mesh.children.forEach(p=>p.material.dispose());if(mesh.userData.tracer)mesh.children[0].geometry.dispose();}this.effects.clear();
  for(const map of [this.targets,this.meshes.pickups]){for(const mesh of map.values()){mesh.removeFromParent();mesh.traverse(o=>o.geometry?.dispose());}map.clear();}
  this.lastSky=-1;this.cameraDistance=7;this.playerMesh=null;this.casinoModel?.reset();
 }

 /* V16.2: twoSided gives the material drawn from both sides (shadows as before), for open pieces (flat panels, roofs with no
  * underside) that were see-through from behind: window reveals on every building, house eaves */
 material(color,kind='matte',twoSided=false){

  const key=color+':'+kind+(twoSided?':both':'');if(this.materials.has(key))return this.materials.get(key);const both=m=>{if(twoSided&&m&&!m.transparent&&m.side!==this.T.DoubleSide){m.side=this.T.DoubleSide;m.shadowSide=this.T.BackSide;}return m;};const isolated=root.CityArchitectureModels?.makeMaterial(this,color,kind);if(isolated){both(isolated);this.materials.set(key,isolated);return isolated;}const T=this.T,opts={color,roughness:.88,metalness:0};if(kind==='glass')Object.assign(opts,{roughness:.22,metalness:.35,color,transparent:false,opacity:1,side:T.DoubleSide});if(kind==='metal'||kind==='ramp')Object.assign(opts,{roughness:.48,metalness:.5});if(kind==='glow')Object.assign(opts,{emissive:color,emissiveIntensity:.55,roughness:.5});if(kind==='foliage'||kind==='cloth'||kind==='ramp')opts.side=T.DoubleSide;const m=new T.MeshStandardMaterial(opts);

  if(kind==='brick'||color==='#414e54'){m.onBeforeCompile=shader=>{shader.vertexShader='varying vec3 vCityWorld;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvec4 cityPosition = vec4(transformed,1.0);\n#ifdef USE_INSTANCING\ncityPosition=instanceMatrix*cityPosition;\n#endif\nvCityWorld=(modelMatrix*cityPosition).xyz;');shader.fragmentShader='varying vec3 vCityWorld;\n'+shader.fragmentShader;const pattern=kind==='brick'?'float cityRow=floor(vCityWorld.y/.28);vec2 cityUv=vec2(fract((vCityWorld.x+vCityWorld.z)/.74+mod(cityRow,2.0)*.5),fract(vCityWorld.y/.28));float cityMortar=smoothstep(.0,.055,cityUv.x)*smoothstep(.0,.085,cityUv.y);float cityGrain=fract(sin(dot(floor(vCityWorld*8.0),vec3(12.9898,78.233,37.719)))*43758.5453);diffuseColor.rgb*=mix(.73,.95+cityGrain*.08,cityMortar);':'float cityGrain=fract(sin(dot(floor(vCityWorld.xz*32.0),vec2(12.9898,78.233)))*43758.5453);diffuseColor.rgb*=.965+cityGrain*.065;';shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+pattern);};m.customProgramCacheKey=()=>kind==='brick'?'city-brick-v1':'city-asphalt-v1';}

  if(kind==='foliage'||kind==='cloth'){

   m.onBeforeCompile=shader=>{shader.uniforms.cityWind={value:this.time};m.userData.windUniform=shader.uniforms.cityWind;shader.vertexShader='uniform float cityWind;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec3 cityWindAnchor=vec3(0.0);\n#ifdef USE_INSTANCING\ncityWindAnchor=instanceMatrix[3].xyz;\n#endif\nfloat cityWindPhase=cityWind*1.2+cityWindAnchor.x*.071+cityWindAnchor.z*.053;transformed.x+=sin(cityWindPhase+position.y*2.5)*.012;transformed.z+=cos(cityWindPhase*.83+position.x*2.0)*.009;');/* V4.7: leaves are darker underneath and brighter on top, which gives a crown depth. */if(kind==='foliage'){shader.vertexShader='varying float vCityLeafUp;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvec3 cityLeafNormal=objectNormal;\n#ifdef USE_INSTANCING\ncityLeafNormal=mat3(instanceMatrix)*cityLeafNormal;\n#endif\nvCityLeafUp=normalize(mat3(modelMatrix)*cityLeafNormal).y;');shader.fragmentShader='varying float vCityLeafUp;\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.62,1.1,smoothstep(-.75,.8,vCityLeafUp));');}};m.customProgramCacheKey=()=>kind+'-gentle-wind-v2';

  }

  root.CityGround?.dressMaterial(this,m,color,kind);both(m);this.materials.set(key,m);return m;

 }

 /* V16.2: whether a shape has edges that belong to only one triangle (a flat panel, a roof with no underside): such a shape
  * is seen from behind somewhere, so it gets the both-sides material. Worked out once per shape. */
 openShape(type){this.openShapes??=new Map();if(this.openShapes.has(type))return this.openShapes.get(type);let open=false;try{const g=this.geometry(type),pos=g.attributes.position,idx=g.index,n=idx?idx.count:pos.count,key=i=>{const v=idx?idx.getX(i):i;return Math.round(pos.getX(v)*1e4)+','+Math.round(pos.getY(v)*1e4)+','+Math.round(pos.getZ(v)*1e4);},edges=new Map();for(let k=0;k+2<n;k+=3){const a=key(k),b=key(k+1),c=key(k+2);for(const[p,q]of[[a,b],[b,c],[c,a]]){if(p===q)continue;const e=p<q?p+'|'+q:q+'|'+p;edges.set(e,(edges.get(e)||0)+1);}}for(const v of edges.values())if(v===1){open=true;break;}}catch(_){}this.openShapes.set(type,open);return open;}
 geometry(type){if(this.geometries.has(type))return this.geometries.get(type);const isolated=root.CityArchitectureModels?.geometry(this,type)||root.PlatdoFlora?.cityGeometry(this,type);if(isolated){this.geometries.set(type,isolated);return isolated;}const T=this.T;let g;if(type==='cylinder')g=new T.CylinderGeometry(.5,.5,1,[0,5,6,7,8,10][this.modelDetail]);else if(type==='cone')g=new T.ConeGeometry(.5,1,[0,4,5,6,7,8][this.modelDetail]);else if(type==='sphere')g=new T.IcosahedronGeometry(.5,this.modelDetail<=2?0:1);else if(type==='panel')g=new T.PlaneGeometry(1,1);else if(type==='frond'){const positions=[],indices=[];for(let i=0,n=[0,2,3,4,6,8][this.modelDetail];i<=n;i++){const t=i/n,width=Math.sin(Math.PI*t)*.5;positions.push(-width,.17*Math.sin(Math.PI*t)-.36*t*t,t-.5,width,.17*Math.sin(Math.PI*t)-.36*t*t,t-.5);if(i)indices.push(2*i-2,2*i,2*i-1,2*i-1,2*i,2*i+1);}g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();}else if(type==='roof'){const s=new T.Shape();s.moveTo(-.5,0);s.lineTo(.5,0);s.lineTo(0,1);s.closePath();g=new T.ExtrudeGeometry(s,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);}else g=new T.BoxGeometry(1,1,1);g.userData.citySharedShape=type;this.geometries.set(type,g);return g;}

 batch(){return{parts:new Map(),signs:[]};}

 part(batch,type,color,x,y,z,w,h,d,rx=0,ry=0,rz=0,kind='matte'){

  const key=type+'|'+color+'|'+kind;if(!batch.parts.has(key))batch.parts.set(key,[]);batch.parts.get(key).push([x,y,z,w,h,d,rx,ry,rz]);

 }

 bake(batch,parent){const T=this.T,tmp=new T.Object3D(),spatial=parent===this.environment,groups=new Map(),merged=new Map();for(const[key,parts]of batch.parts){const[type,color,kind]=key.split('|'),tint=kind==='glow'||color==='#414e54'?color:'#ffffff',combined=type+'|'+tint+'|'+kind;if(!merged.has(combined))merged.set(combined,[]);for(const part of parts)merged.get(combined).push([...part,color]);}for(const [key,parts]of merged){
  // Whole-city material batches prevent frustum culling. Keep the same shared
  // geometry/materials, but group instances into spatially bounded batches.
  const batchKind=key.split('|')[2],sections=new Map();for(const part of parts){const cellSize=batchKind.startsWith('arch30-')?128:256,cell=spatial?(batchKind.startsWith('arch30-')?'architecture:':'')+Math.floor(part[0]/cellSize)+','+Math.floor(part[2]/cellSize):'local';if(!sections.has(cell))sections.set(cell,[]);sections.get(cell).push(part);}
  for(const[cell,items]of sections){let target=parent;if(spatial){if(!groups.has(cell)){const group=new T.Group();group.name='static-cell:'+cell;groups.set(cell,group);parent.add(group);}target=groups.get(cell);}const[type,color,kind]=key.split('|'),mesh=new T.InstancedMesh(this.geometry(type),this.material(color,kind,this.openShape(type)),items.length);for(let i=0;i<items.length;i++){const[x,y,z,w,h,d,rx,ry,rz,tint]=items[i];tmp.position.set(x,y,z);tmp.scale.set(w,h,d);tmp.rotation.set(rx,ry,rz);tmp.updateMatrix();mesh.setMatrixAt(i,tmp.matrix);if(color==='#ffffff')mesh.setColorAt(i,new T.Color(tint));}mesh.instanceMatrix.needsUpdate=true;mesh.castShadow=kind!=='arch30-glass'&&kind!=='arch30-interior'/* V8.5 */;mesh.receiveShadow=true;mesh.frustumCulled=true;mesh.computeBoundingSphere();mesh.computeBoundingBox();mesh.matrixAutoUpdate=false;target.add(mesh);}}
  for(const group of groups.values()){const bounds=new T.Box3().setFromObject(group);this.trackStatic(group,bounds);}return parent;}

 trackStatic(object,bounds){if(!bounds||bounds.isEmpty())return;this.staticRanges??=[];this.staticRanges.push({object,bounds:bounds.clone(),minX:bounds.min.x,maxX:bounds.max.x,minZ:bounds.min.z,maxZ:bounds.max.z});}

 cullStatic(position){const distance=this.graphics?.distance||4800;for(const r of this.staticRanges||[]){const dx=Math.max(r.minX-position.x,0,position.x-r.maxX),dz=Math.max(r.minZ-position.z,0,position.z-r.maxZ),margin=r.object.visible?32:0;r.object.visible=dx*dx+dz*dz<(distance+margin)*(distance+margin)&&(!this.menuPresentation||!this.actorFrustum||this.actorFrustum.intersectsBox(r.bounds));}}

 box(b,c,x,y,z,w,h,d,ry=0,kind='matte'){this.part(b,'box',c,x,y,z,w,h,d,0,ry,0,kind);}

 cylinder(b,c,x,y,z,r,h,ry=0){this.part(b,'cylinder',c,x,y,z,r*2,h,r*2,0,ry);}

 maskMansionExcavation(material){
  const home=this.world.mansion;if(!home)return;const a=home.toWorld(0,0,0),b=home.toWorld(25,0,36),bounds=[Math.min(a.x,b.x),Math.max(a.x,b.x),Math.min(a.z,b.z),Math.max(a.z,b.z)].map(v=>Number(v).toFixed(4));
  material.userData.mansionExcavation=bounds.map(Number);
  material.onBeforeCompile=shader=>{shader.vertexShader='varying vec3 vMansionExcavation;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvMansionExcavation=(modelMatrix*vec4(transformed,1.0)).xyz;');shader.fragmentShader='varying vec3 vMansionExcavation;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>','#include <clipping_planes_fragment>\nif(vMansionExcavation.x>'+bounds[0]+'&&vMansionExcavation.x<'+bounds[1]+'&&vMansionExcavation.z>'+bounds[2]+'&&vMansionExcavation.z<'+bounds[3]+')discard;');};
  material.customProgramCacheKey=()=> 'city-mansion-excavation-v26:'+bounds.join(',');
 }
 excavateMansionTerrain(positions,colors,indices){
  const home=this.world.mansion;if(!home)return indices;
  const a=home.toWorld(0,0,0),b=home.toWorld(25,0,36),x0=Math.min(a.x,b.x),x1=Math.max(a.x,b.x),z0=Math.min(a.z,b.z),z1=Math.max(a.z,b.z),out=[],cuts=new Map();
  // Subtract the exact basement footprint from each intersecting triangle.
  // Interpolate its existing surface rather than resampling terrainHeight at
  // the excavation edge: that preserves the lawn/road surface outside the house.
  const cut=(u,v,axis,bound)=>{const key=Math.min(u,v)+':'+Math.max(u,v)+':'+axis+':'+bound;if(cuts.has(key))return cuts.get(key);const t=(bound-positions[u*3+axis])/(positions[v*3+axis]-positions[u*3+axis]),id=positions.length/3;for(let k=0;k<3;k++){positions.push(k===axis?bound:positions[u*3+k]+(positions[v*3+k]-positions[u*3+k])*t);colors.push(colors[u*3+k]+(colors[v*3+k]-colors[u*3+k])*t);}cuts.set(key,id);return id;};
  const clip=(polygon,axis,bound,sign)=>{const result=[];if(!polygon.length)return result;for(let i=0;i<polygon.length;i++){const u=polygon[i],v=polygon[(i+1)%polygon.length],du=(positions[u*3+axis]-bound)*sign,dv=(positions[v*3+axis]-bound)*sign;if(du>=0)result.push(u);if(du<0&&dv>0||du>0&&dv<0)result.push(cut(u,v,axis,bound));}return result;};
  const emit=polygon=>{for(let i=1;i+1<polygon.length;i++){const a=polygon[0],b=polygon[i],c=polygon[i+1],area=(positions[b*3]-positions[a*3])*(positions[c*3+2]-positions[a*3+2])-(positions[c*3]-positions[a*3])*(positions[b*3+2]-positions[a*3+2]);if(Math.abs(area)>1e-10)out.push(a,b,c);}};
  for(let i=0;i<indices.length;i+=3){const a=indices[i],b=indices[i+1],c=indices[i+2];if(Math.max(positions[a*3],positions[b*3],positions[c*3])<=x0||Math.min(positions[a*3],positions[b*3],positions[c*3])>=x1||Math.max(positions[a*3+2],positions[b*3+2],positions[c*3+2])<=z0||Math.min(positions[a*3+2],positions[b*3+2],positions[c*3+2])>=z1){out.push(a,b,c);continue;}let p=[a,b,c];for(const[axis,bound,sign]of[[0,x0,-1],[0,x1,1],[2,z0,-1],[2,z1,1]]){emit(clip(p,axis,bound,sign));p=clip(p,axis,bound,-sign);if(!p.length)break;}}
  return out;
 }
 buildTerrain(){const T=this.T,step=20,n=200,paths=this.world.roads,fine=new Set(),key=(x,z)=>x+','+z;

  for(const r of paths){const pad=r.width/2+42;for(let x=Math.max(0,Math.floor((Math.min(r.a.x,r.b.x)-pad+2000)/step));x<=Math.min(n-1,Math.floor((Math.max(r.a.x,r.b.x)+pad+2000)/step));x++)for(let z=Math.max(0,Math.floor((Math.min(r.a.z,r.b.z)-pad+2000)/step));z<=Math.min(n-1,Math.floor((Math.max(r.a.z,r.b.z)+pad+2000)/step));z++)fine.add(key(x,z));}

  // V2.1: the mansion's basement makes terrainHeight drop to the basement floor inside its footprint. The drawn
  // ground used those heights, so the lawn sloped down toward the basement just outside every wall. Inside the
  // footprint the drawn ground now takes the height of the lawn beside it (the excavation cut still removes it),
  // which leaves the lawn flat right up to the walls. Collision heights are not touched.
  const pit=(()=>{const home=this.world.mansion;if(!home?.toWorld||!home.terrainAt)return null;const a=home.toWorld(0,0,0),b=home.toWorld(25,0,36);return{x0:Math.min(a.x,b.x),x1:Math.max(a.x,b.x),z0:Math.min(a.z,b.z),z1:Math.max(a.z,b.z)};})();
  const lawnBeside=(x,z)=>{const near=[[x-pit.x0,pit.x0-.6,z],[pit.x1-x,pit.x1+.6,z],[z-pit.z0,x,pit.z0-.6],[pit.z1-z,x,pit.z1+.6]].sort((p,q)=>p[0]-q[0])[0];return this.world.terrainHeight(near[1],near[2]);};
  /* V4: the whole beach is drawn at the fine spacing so the dunes, the wet strip and the waterline are smooth. */
  const Beach=root.CityBeach;if(Beach)for(let x=Math.max(0,Math.floor((Beach.ZONE.x0+2000)/step));x<=Math.min(n-1,Math.floor((Beach.ZONE.x1+2000)/step));x++)for(let z=Math.max(0,Math.floor((Beach.ZONE.z0+2000)/step));z<=Math.min(n-1,Math.floor((Beach.shoreZ(-2000+x*step+10)+75+2000)/step));z++)fine.add(key(x,z));
  /* V4.2: the motocross park is drawn at the fine spacing for its bare earth. Its jumps are drawn by the park itself, so the ground mesh stays flat under them. */
  const Park=root.CityRecreation,park=Park?.zone();if(park)for(const q of Park.zones())for(let x=Math.max(0,Math.floor((q.x0+2000)/step));x<=Math.min(n-1,Math.floor((q.x1+2000)/step));x++)for(let z=Math.max(0,Math.floor((q.z0+2000)/step));z<=Math.min(n-1,Math.floor((q.z1+2000)/step));z++)fine.add(key(x,z));
  /* V4.5: every cell the waterline passes through is drawn at the fine spacing, so shores are smooth curves and not 20 m zigzags (the sea's foam edge follows them). */
  {const m=n+1,H=new Float32Array(m*m);for(let ix=0;ix<m;ix++)for(let iz=0;iz<m;iz++)H[ix*m+iz]=this.world.terrainHeight(-2000+ix*step,-2000+iz*step);for(let ix=0;ix<n;ix++)for(let iz=0;iz<n;iz++){const a=H[ix*m+iz],b=H[(ix+1)*m+iz],c=H[ix*m+iz+1],d=H[(ix+1)*m+iz+1];if(Math.min(a,b,c,d)<.3&&Math.max(a,b,c,d)>-.6)fine.add(key(ix,iz));}
   /* V12.7: on high ground, every square the 20 m grid would draw more than 35 cm off the real ground is drawn at the fine spacing (the hills were up to 4 m off) */
   for(let ix=0;ix<n;ix++)for(let iz=0;iz<n;iz++){if(fine.has(key(ix,iz)))continue;const a=H[ix*m+iz],b=H[(ix+1)*m+iz],c=H[ix*m+iz+1],d=H[(ix+1)*m+iz+1];if(Math.max(a,b,c,d)<5)continue;const x0=-2000+ix*step,z0=-2000+iz*step;let worst=0;for(const u of[.25,.5,.75]){for(const v of[.25,.5,.75]){const est=a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v;worst=Math.max(worst,Math.abs(est-this.world.terrainHeight(x0+u*step,z0+v*step)));if(worst>.35)break;}if(worst>.35)break;}if(worst>.35)fine.add(key(ix,iz));}}
  let indices=[];const positions=[],colors=[],vertices=new Map(),vertex=(x,z)=>{const k=key(x,z);if(vertices.has(k))return vertices.get(k);let y=this.world.terrainHeight(x,z);if(park&&x>=park.x0&&x<=park.x1&&z>=park.z0&&z<=park.z1)y=Math.min(y,Park.GROUND);if(pit&&x>=pit.x0&&x<=pit.x1&&z>=pit.z0&&z<=pit.z1)y=Math.max(y,lawnBeside(x,z));for(const r of paths){if(x<Math.min(r.a.x,r.b.x)-r.width||x>Math.max(r.a.x,r.b.x)+r.width||z<Math.min(r.a.z,r.b.z)-r.width||z>Math.max(r.a.z,r.b.z)+r.width)continue;const dx=r.b.x-r.a.x,dz=r.b.z-r.a.z,t=C(((x-r.a.x)*dx+(z-r.a.z)*dz)/(dx*dx+dz*dz),0,1);if(Math.hypot(x-r.a.x-dx*t,z-r.a.z-dz*t)<r.width/2+2.8){y-=.16;break;}}

  // Keep the terrain below the airport's authored paved surfaces, including
  // coarse edge triangles. These are visual vertices only; support stays exact.
  const airport=this.world.airport,runway=this.world.runway;if(airport&&runway&&root.CityIsland){const q=root.CityIsland.runwayCoordinates(this.world,x,z),ap=airport.apron,pk=airport.parking;if(Math.abs(q.along)<runway.length/2+20&&Math.abs(q.cross)<runway.width/2+20||Math.abs(q.along)<380&&Math.abs(q.cross-85)<28||Math.abs(x-ap.x)<ap.w/2+20&&Math.abs(z-ap.z)<ap.d/2+20||Math.abs(x-pk.x)<pk.w/2+20&&Math.abs(z-pk.z)<pk.d/2+20)y=Math.min(y,runway.y-.22);}
  const shore=root.CityWorld.landHeight(x,z),/* V2: living greens and warmer sand in place of the old grey-green wash. */color=new T.Color(shore<0?'#7f9684':shore<2.5?'#dcc793':z<(globalThis.CityCompact?globalThis.CityCompact.Z(-450):-450)?(y>48?'#6c8460':'#73945a'):x>800?'#7d9c60':'#83a262');color.multiplyScalar(.97+.03*Math.sin(x*.032)*Math.cos(z*.021));/* V6.2: wide patches of lush and dry grass */if(shore>=2.5&&root.CityGround){const k=root.CityGround.tone(x,z,y);color.r*=k[0];color.g*=k[1];color.b*=k[2];}if(Beach){const beach=Beach.weight(x,z);if(beach>0){const c=Beach.sand(x,z,y);color.lerp(new T.Color().setRGB(c[0],c[1],c[2],T.SRGBColorSpace),beach);}}if(park){const tint=Park.groundTint(x,z);if(tint)color.lerp(new T.Color().setRGB(tint.c[0],tint.c[1],tint.c[2],T.SRGBColorSpace),tint.w);}const id=positions.length/3;positions.push(x,y,z);colors.push(color.r,color.g,color.b);vertices.set(k,id);return id;};

  for(let ix=0;ix<n;ix++)for(let iz=0;iz<n;iz++){const x=-2000+ix*step,z=-2000+iz*step;if(fine.has(key(ix,iz))){for(let a=0;a<5;a++)for(let b=0;b<5;b++){const px=x+a*4,pz=z+b*4,v=[vertex(px,pz),vertex(px+4,pz),vertex(px+4,pz+4),vertex(px,pz+4)];indices.push(v[0],v[2],v[1],v[0],v[3],v[2]);}}else{const ring=[],edges=[[0,0,1,0,ix,iz-1],[20,0,0,1,ix+1,iz],[20,20,-1,0,ix,iz+1],[0,20,0,-1,ix-1,iz]];for(const[ox,oz,dx,dz,nx,nz]of edges){const count=fine.has(key(nx,nz))?5:1;for(let j=0;j<count;j++)ring.push(vertex(x+ox+dx*j*20/count,z+oz+dz*j*20/count));}const center=vertex(x+10,z+10);for(let j=0;j<ring.length;j++)indices.push(center,ring[(j+1)%ring.length],ring[j]);}}

  indices=this.excavateMansionTerrain(positions,colors,indices);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();
  // Share terrain vertex buffers across bounded index chunks. The authoritative
  // graded surface is unchanged, including fine road edges and all collisions.
  const uv=new Float32Array(positions.length/3*2);for(let i=0;i<positions.length/3;i++){uv[i*2]=positions[i*3]/9;uv[i*2+1]=positions[i*3+2]/9;}g.setAttribute('uv',new T.BufferAttribute(uv,2));
  // A shared mipmapped grain adds scale cues without extra triangles or draw calls.
  const pixels=new Uint8Array(128*128*4);let seed=17461;for(let z=0;z<128;z++)for(let x=0;x<128;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const grain=(seed>>>24)/255,streak=Math.sin(x*.49+Math.sin(z*.18)*2)*.5+.5,value=Math.round(179+grain*55+streak*17),i=(z*128+x)*4;pixels[i]=pixels[i+1]=pixels[i+2]=value;pixels[i+3]=255;}
  this.terrainTexture=new T.DataTexture(pixels,128,128);this.terrainTexture.wrapS=this.terrainTexture.wrapT=T.RepeatWrapping;this.terrainTexture.magFilter=T.LinearFilter;this.terrainTexture.minFilter=T.LinearMipmapLinearFilter;this.terrainTexture.generateMipmaps=true;this.terrainTexture.anisotropy=Math.min(4,this.renderer.capabilities.getMaxAnisotropy());this.terrainTexture.needsUpdate=true;
  const cells=new Map(),material=new T.MeshStandardMaterial({vertexColors:true,roughness:1,map:this.terrainTexture,bumpMap:this.terrainTexture,bumpScale:.055}),group=new T.Group();group.name='terrain-graded';this.maskMansionExcavation(material);/* V6.2: the ground's own detail, and the drawn heights for the grass */root.CityGround?.dressTerrain(this,material);this.groundGrid={fine,vertices,positions,step,n};for(let i=0;i<indices.length;i+=3){const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3,key=Math.floor((positions[a]+positions[b]+positions[c])/768)+','+Math.floor((positions[a+2]+positions[b+2]+positions[c+2])/768);if(!cells.has(key))cells.set(key,[]);cells.get(key).push(indices[i],indices[i+1],indices[i+2]);}
  for(const[key,list]of cells){const geo=new T.BufferGeometry();for(const name of ['position','normal','color','uv'])geo.setAttribute(name,g.attributes[name]);geo.setIndex(list);const bounds=new T.Box3();for(const i of list)bounds.expandByPoint(new T.Vector3(positions[i*3],positions[i*3+1],positions[i*3+2]));geo.boundingBox=bounds;geo.boundingSphere=bounds.getBoundingSphere(new T.Sphere());const mesh=new T.Mesh(geo,material);mesh.name='terrain:'+key;mesh.receiveShadow=true;mesh.matrixAutoUpdate=false;group.add(mesh);this.trackStatic(mesh,bounds);}this.environment.add(group);this.terrain=group;

 }

 roadBox(batch,road,width,height,offset,color,lateral=0,trimA=0,trimB=0,kind='matte'){const a=road.a,b=road.b,dx=b.x-a.x,dz=b.z-a.z,dy=b.y-a.y,len=Math.hypot(dx,dz),yaw=Math.atan2(dx,dz),pitch=-Math.atan2(dy,len),t=.5+(trimA-trimB)/(2*len);if(len<=trimA+trimB)return;this.part(batch,'box',color,a.x+dx*t-dz/len*lateral,a.y+dy*t+offset,a.z+dz*t+dx/len*lateral,width,height,Math.hypot(len,dy)*(1-(trimA+trimB)/len),pitch,yaw,0,kind);}

 buildRoadSurface(b,r){const junctionTrim=n=>n.links.length>=3?Math.max(...n.links.map(l=>this.world.roads.find(r=>r.id===l.road).width/2))+2.7:0,a=junctionTrim(r.a),c=junctionTrim(r.b);this.roadBox(b,r,r.width,.1,-.05,'#414e54');for(const side of[-1,1]){/* V7.6: the pavement starts where the kerb ends (they shared a top and flickered); the kerb is 2 cm higher */this.roadBox(b,r,2.53,.15,.045,'#b8b6a9',side*(r.width/2+1.435),a,c,'pave');this.roadBox(b,r,.185,.2,.04,'#ded9c6',side*(r.width/2+.0875),a,c);this.roadBox(b,r,.10,.014,.015,'#e5e3ce',side*(r.width/2-.48),a+3,c+3);}}

 roadFurniture(b,r){if(r.length<25)return;const len=r.length,tx=(r.b.x-r.a.x)/len,tz=(r.b.z-r.a.z)/len,yaw=Math.atan2(tx,tz),pitch=-Math.atan2(r.b.y-r.a.y,len);for(let along=18;along<len-14;along+=18){const x=r.a.x+tx*along,z=r.a.z+tz*along,y=r.a.y+(r.b.y-r.a.y)*along/len;for(const side of[-1,1]){const off=side*(r.width/2+1.3);this.part(b,'box','#929b95',x-tz*off,y+.121,z+tx*off,2.45,.006,.028,pitch,yaw);if(Math.floor(along/18)%3===1){const curb=side*(r.width/2-.36),xx=x-tz*curb,zz=z+tx*curb;this.part(b,'box','#344b50',xx,y+.009,zz,.48,.008,.9,pitch,yaw);for(let n=-2;n<=2;n++)this.part(b,'box','#899992',xx+tx*n*.15,y+.016,zz+tz*n*.15,.45,.008,.04,pitch,yaw);}}}const cx=(r.a.x+r.b.x)/2,cz=(r.a.z+r.b.z)/2,cy=(r.a.y+r.b.y)/2;this.cylinder(b,'#536267',cx,cy+.006,cz,.37,.008);}

 /* V13.6: the corners of the pavements. Each street's pavement stops short of a junction by the widest crossing street's
  * half-width plus 2.7 m (so the zebra crossings have room), and nothing filled the square between two of them, so every
  * corner was a patch of grass and the crossings ended on it. This fills it: between two streets at right angles, the
  * square between their kerbs (and, where one street is wider, the short strip left beside it); on the far side of a
  * T-junction, the straight piece between the two pavement ends. The pieces only meet the pavements edge to edge (no two
  * faces on one plane overlap); junctions with curved or bridge streets, or other angles, are left as they are. */
 buildCorners(b){const roads=new Map(this.world.roads.map(r=>[r.id,r])),nodes=new Map(this.world.nodes.map(n=>[n.id,n])),W=2.7;
  for(const n of this.world.nodes){if(n.links.length<3||n.layer!=='ground')continue;const arms=[];let ok=true;
   for(const l of n.links){const r=roads.get(l.road),o=nodes.get(l.to);if(!r||!o||r.pathId||r.bridgeId||r.layer!=='ground'){ok=false;break;}const dx=o.x-n.x,dz=o.z-n.z,L=Math.hypot(dx,dz);if(L<8){ok=false;break;}arms.push({r,w:r.width,dx:dx/L,dz:dz/L,len:L,ang:Math.atan2(dx,dz)});}
   if(!ok||arms.length<3)continue;const T=Math.max(...arms.map(a=>a.w/2))+W;arms.sort((p,q)=>p.ang-q.ang);
   /* one flat piece along an arm: from s0 to s1 metres out from the junction, between l0 and l1 metres to one side */
   const piece=(a,s0,s1,l0,l1,side)=>{if(s1-s0<.05||l1-l0<.05)return;const lx=a.dz*side,lz=-a.dx*side,sm=(s0+s1)/2,lm=(l0+l1)/2,x=n.x+a.dx*sm+lx*lm,z=n.z+a.dz*sm+lz*lm;this.part(b,'box','#b8b6a9',x,n.y+.045,z,l1-l0,.15,s1-s0,0,Math.atan2(a.dx,a.dz),0,'pave');};
   for(let i=0;i<arms.length;i++){const A=arms[i],B=arms[(i+1)%arms.length];let th=B.ang-A.ang;if(i===arms.length-1)th+=Math.PI*2;
    /* the side of A that faces B, and of B that faces A: towards the middle of the gap between them */const mx=Math.sin(A.ang+th/2),mz=Math.cos(A.ang+th/2),sideA=(A.dz*mx-A.dx*mz)>0?1:-1,sideB=(B.dz*mx-B.dx*mz)>0?1:-1;
    if(th>Math.PI*.4&&th<Math.PI*.6){/* at right angles: the square and any strip beside it on B's pavement, the rest on A's */piece(B,A.w/2,T,B.w/2,B.w/2+W,sideB);piece(A,B.w/2+W,T,A.w/2,A.w/2+W,sideA);}
    else if(th>Math.PI*.85&&th<Math.PI*1.15&&Math.abs(A.w-B.w)<.1){/* straight across (the far side of a T): join the two pavement ends */piece(A,0,T,A.w/2,A.w/2+W,sideA);piece(B,0,T,B.w/2,B.w/2+W,sideB);}}}}

 buildCrossings(b){const roads=new Map(this.world.roads.map(r=>[r.id,r])),nodes=new Map(this.world.nodes.map(n=>[n.id,n])),way=r=>r.pathId||r.bridgeId||r.name;

  // Follow the authored curve instead of extrapolating its first short sample.

  const along=(origin,link,distance)=>{let a=origin,r=roads.get(link.road),end=nodes.get(link.to),remaining=distance;for(let count=0;count<60;count++){const len=Math.hypot(end.x-a.x,end.z-a.z);if(remaining<=len||end.links.length!==2){const f=Math.min(1,remaining/len);return{x:a.x+(end.x-a.x)*f,y:a.y+(end.y-a.y)*f,z:a.z+(end.z-a.z)*f,dx:(end.x-a.x)/len,dz:(end.z-a.z)/len,slope:(end.y-a.y)/len};}remaining-=len;const next=end.links.find(l=>l.to!==a.id);a=end;end=nodes.get(next.to);r=roads.get(next.road);}return null;};

  const inOtherRoad=(p,own)=>this.world.roads.some(r=>{if(way(r)===own||Math.abs((r.a.y+r.b.y)/2-p.y)>.8)return false;const dx=r.b.x-r.a.x,dz=r.b.z-r.a.z,t=C(((p.x-r.a.x)*dx+(p.z-r.a.z)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(p.x-r.a.x-dx*t,p.z-r.a.z-dz*t)<r.width/2+.25;});

  for(const n of this.world.nodes){if(n.links.length<3||n.layer!=='ground')continue;const half=Math.max(...n.links.map(l=>roads.get(l.road).width/2));for(const link of n.links){const r=roads.get(link.road);let offset=half+1.2,p=along(n,link,offset);if(r.pathId)for(;offset<42;offset+=2){p=along(n,link,offset);if(!p)break;const clear=[-.45,-.225,0,.225,.45].every(side=>!inOtherRoad({...p,x:p.x-p.dz*r.width*side,z:p.z+p.dx*r.width*side},way(r)));if(clear)break;}if(!p||offset>=42)continue;const yaw=Math.atan2(p.dx,p.dz),pitch=-Math.atan(p.slope);for(let s=-r.width/2+1.2;s<r.width/2-1;s+=1.15)this.part(b,'box','#e5e3ce',p.x-p.dz*s,p.y+.024,p.z+p.dx*s,.60,.018,2.6,pitch,yaw);const stop=along(n,link,offset+2.4);if(stop)this.part(b,'box','#e5e3ce',stop.x,stop.y+.025,stop.z,r.width-1.5,.016,.22,-Math.atan(stop.slope),Math.atan2(stop.dx,stop.dz));}}

 }

 // Bridge deck, markings and edges share the authoritative curved centerline.

 buildCurvedBridges(batch){const T=this.T,junctions=this.world.nodes.filter(n=>n.layer==='ground'&&n.links.length>=3);

  const cutPolygon=(polygon,plane,inside)=>{const output=[];for(let i=0;i<polygon.length;i++){const a=polygon[i],b=polygon[(i+1)%polygon.length],da=plane(a),db=plane(b),keepA=inside?da>=-.00001:da<=.00001,keepB=inside?db>=-.00001:db<=.00001;if(keepA)output.push(a);if(keepA!==keepB){const t=da/(da-db);output.push({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t});}}return output;};

  const masksFor=(bridge)=>this.world.roads.filter(r=>(r.pathId||r.bridgeId)!==bridge.id&&junctions.some(n=>n.links.some(l=>bridge.roadIds.includes(l.road))&&Math.hypot((r.a.x+r.b.x)/2-n.x,(r.a.z+r.b.z)/2-n.z)<55)).map(r=>{const tx=(r.b.x-r.a.x)/r.length,tz=(r.b.z-r.a.z)/r.length,ja=r.jointA||{x:tx,z:tz},jb=r.jointB||{x:tx,z:tz},half=r.width/2+.035;return{minX:Math.min(r.a.x,r.b.x)-r.width,maxX:Math.max(r.a.x,r.b.x)+r.width,minZ:Math.min(r.a.z,r.b.z)-r.width,maxZ:Math.max(r.a.z,r.b.z)+r.width,y:(r.a.y+r.b.y)/2,planes:[p=>(p.x-r.a.x)*ja.x+(p.z-r.a.z)*ja.z,p=>-(p.x-r.b.x)*jb.x-(p.z-r.b.z)*jb.z,p=>half+(p.x-r.a.x)*tz-(p.z-r.a.z)*tx,p=>half-(p.x-r.a.x)*tz+(p.z-r.a.z)*tx]};});

  for(const bridge of [...(this.world.bridges||[]),...(this.world.roadPaths||[])]){

   const points=bridge.points,total=[0],frames=points.map((p,i)=>{const prev=points[Math.max(0,i-1)],next=points[Math.min(points.length-1,i+1)],ax=p.x-prev.x,az=p.z-prev.z,bx=next.x-p.x,bz=next.z-p.z,al=Math.hypot(ax,az)||1,bl=Math.hypot(bx,bz)||1;let nx=-(i?az/al:bz/bl)-(i<points.length-1?bz/bl:az/al),nz=(i?ax/al:bx/bl)+(i<points.length-1?bx/bl:ax/al),length=Math.hypot(nx,nz)||1;nx/=length;nz/=length;const divisor=Math.max(.8,i<points.length-1?nx*(-bz/bl)+nz*(bx/bl):1);if(i)total.push(total[i-1]+Math.hypot(ax,az));return{nx:nx/divisor,nz:nz/divisor};});

   const offset=(i,side,y=0)=>({x:points[i].x+frames[i].nx*side,y:points[i].y+y,z:points[i].z+frames[i].nz*side});

   const masks=masksFor(bridge);

   const ribbon=(name,lo,hi,top,bottom,color)=>{const positions=[],indices=[],solid=bottom!==null,trim=/^(walk|curb|edge-line):/.test(name),emit=polygon=>{const base=positions.length/3;for(const p of polygon)positions.push(p.x,p.y,p.z);for(let i=1;i<polygon.length-1;i++)indices.push(base,base+i,base+i+1);},face=polygon=>{let pieces=[polygon];if(trim)for(const mask of masks){const relevant=polygon.some(p=>p.x>=mask.minX&&p.x<=mask.maxX&&p.z>=mask.minZ&&p.z<=mask.maxZ&&Math.abs(p.y-mask.y)<3);if(!relevant)continue;const outside=[];for(const piece of pieces){let remaining=piece;for(const plane of mask.planes){const part=cutPolygon(remaining,plane,false);if(part.length>=3)outside.push(part);remaining=cutPolygon(remaining,plane,true);if(remaining.length<3)break;}}pieces=outside;if(!pieces.length)break;}for(const piece of pieces)emit(piece);};

    for(let i=1;i<points.length;i++){const a=offset(i-1,lo,top),b=offset(i-1,hi,top),c=offset(i,lo,top),d=offset(i,hi,top);face([a,b,d,c]);if(solid){const e=offset(i-1,lo,bottom),f=offset(i-1,hi,bottom),g=offset(i,lo,bottom),h=offset(i,hi,bottom);face([e,g,h,f]);face([a,c,g,e]);face([b,f,h,d]);if(i===1)face([a,e,f,b]);if(i===points.length-1)face([c,d,h,g]);}}

    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setIndex(indices);g.computeVertexNormals();const mesh=new T.Mesh(g,this.material(color,name.startsWith('walk')?'pave':'matte'));mesh.name=(bridge.supports?'bridge:':'road:')+bridge.id+':'+name;mesh.castShadow=mesh.receiveShadow=true;this.environment.add(mesh);};

   const half=bridge.width/2,walk=bridge.sidewalkWidth||2.8,rail=bridge.railOffset||half+walk+.3;

   ribbon('deck',-half-walk,half+walk,-.1,-(bridge.deckDepth||.65),'#87918c');

   ribbon('asphalt',-half,half,0,null,'#414e54');

   for(const side of[-1,1]){const lo=side<0?-half-walk:half,hi=side<0?-half:half+walk;ribbon('walk:'+side,lo,hi,.12,-.1,'#b8b6a9');ribbon('curb:'+side,side*half-.09,side*half+.09,.14,0,'#ded9c6');ribbon('edge-line:'+side,side*(half-.48)-.055,side*(half-.48)+.055,.012,null,'#e5e3ce');}

   const beam=(a,b,width,height,color)=>{const delta=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z),length=delta.length();if(!length)return;const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),delta.normalize()));this.part(batch,'box',color,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,width,height,length,e.x,e.y,e.z,'metal');};

   const at=(distance,side=0,y=0)=>{let i=1;while(i<total.length-1&&total[i]<distance)i++;const f=(distance-total[i-1])/(total[i]-total[i-1]),a=offset(i-1,side,y),b=offset(i,side,y);return{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f,z:a.z+(b.z-a.z)*f};};

   const length=total[total.length-1];for(let d=10;d<length-12;d+=16){const p=at(d,0,.016);if(junctions.some(n=>Math.hypot(p.x-n.x,p.z-n.z)<18&&Math.abs(p.y-n.y)<1))continue;beam(p,at(Math.min(d+5,length),0,.016),.18,.018,'#d7c784');}

   if(!bridge.supports)continue;

   // Open ends join the junctions; outer parapets leave continuous sidewalks.

   for(const side of[-1,1]){for(let i=1;i<points.length-2;i++){beam(offset(i,side*rail,.34),offset(i+1,side*rail,.34),.28,.68,'#8a9c9a');beam(offset(i,side*rail,1.08),offset(i+1,side*rail,1.08),.26,.16,'#d5dacf');}for(let d=18;d<length-18;d+=6){const p=at(d,side*rail,.74);this.box(batch,'#657f82',p.x,p.y,p.z,.16,.65,.16,0,'metal');}for(let d=46;d<length-40;d+=76){const p=at(d,side*(bridge.lightOffset||half+walk));this.box(batch,'#557277',p.x,p.y+3.7,p.z,.16,7.4,.16,0,'metal');this.box(batch,'#dce5d8',p.x,p.y+7.35,p.z,.55,.12,.55,0,'glow');}}

   for(const support of bridge.supports||[]){const i=support.pointIndex,p=points[i],height=support.deckY-support.y-(bridge.deckDepth||.65);this.box(batch,'#8f9c94',support.x,support.y+height/2,support.z,3,height,9);const left=offset(i,-rail,-1),right=offset(i,rail,-1);beam(left,right,1.1,1.2,'#7f918e');}

   if(bridge.kind==='cable-bridge')for(const fraction of[.3,.7]){const index=Math.round((points.length-1)*fraction),base=points[index];for(const side of[-1,1]){const foot=offset(index,side*(rail+.4)),top={...foot,y:base.y+32};beam({...foot,y:base.y-1},top,1.35,1.35,'#5b7b81');for(const step of[-12,-9,-6,-3,3,6,9,12]){const j=index+step;if(j>2&&j<points.length-3)beam(top,offset(j,side*rail,1.1),.085,.085,'#c5d3ce');}}beam(offset(index,-rail-.4,29),offset(index,rail+.4,29),1.15,1.15,'#5b7b81');}

   else for(const support of bridge.supports||[]){const i=support.pointIndex;for(const side of[-1,1]){const base=offset(i,side*rail,-2.2);for(const direction of[-1,1]){const j=i+direction*3;if(j>0&&j<points.length-1)beam(base,offset(j,side*rail,-.72),.8,.8,'#71908b');}}}

  }

 }

 buildBase(){const b=this.batch(),T=this.T,w=this.world;

  for(const r of w.roads){if(r.layer==='bridge'&&w.bridges?.length||r.pathId&&w.roadPaths?.length)continue;this.buildRoadSurface(b,r);this.roadFurniture(b,r);const dx=r.b.x-r.a.x,dz=r.b.z-r.a.z,len=r.length,n=Math.floor(len/16),yaw=Math.atan2(dx,dz),pitch=-Math.atan2(r.b.y-r.a.y,len);for(let i=1;i<n;i++){const t=i/n;this.part(b,'box','#d7c784',r.a.x+dx*t,r.a.y+(r.b.y-r.a.y)*t+.016,r.a.z+dz*t,.18,.018,5,pitch,yaw);}}

  this.buildCurvedBridges(b);

  this.buildCrossings(b);/* V13.6 */this.buildCorners(b);

  for(const building of w.buildings)this.buildBuilding(b,building,false);

  for(const p of w.props)if(!p.breakable)this.buildProp(b,p,false);

  root.CityIsland?.renderAirport(this,b);root.CityIsland?.renderFacilities(this,b);root.CityBeach?.render(this,b);const ap=w.airport?.apron;if(ap){for(let z=ap.z-ap.d/2+15;z<ap.z+ap.d/2-10;z+=25)this.box(b,'#e1c475',ap.x,ap.y+.015,z,.25,.02,17);}

  for(const j of w.jumps)this.buildRamp(b,j);

  this.bake(b,this.environment);this.buildBreakables();

  for(const s of w.services){if(s.customWorkshop||s.customHome||s.casino||s.type==='casino'||s.type==='dealer'||/* V17.5: a bank hangs its own signs */s.type==='bank'||/* V17.8: so does a police station */s.type==='police')continue;const custom=root.CityStorefronts?.has(s.id);if(custom)root.CityStorefronts.signs(this,s);else{const pw=Math.min(s.w-1,s.type==='safehouse'?7:18),ph=s.type==='safehouse'?.82:s.type==='terminal'?1.1:1.7,tex=this.sign(s.name,s.signSubtitle||(s.type==='safehouse'?'HOME':s.type.toUpperCase()),pw,ph);const mesh=new T.Mesh(new T.PlaneGeometry(pw,ph),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}));mesh.position.set(s.x,s.y+(s.type==='hangar'?13.55/* V19.9: above the door beam that hid its bottom line */:s.type==='garage'?5.6:s.type==='terminal'?5.94:3.6),s.z+s.d/2+(s.shopKind?.50:s.type==='terminal'?.68/* V19.9: in front of the entrance frame */:.40));this.environment.add(mesh);}const d=w.doors.find(d=>d.serviceId===s.id);if(root.CityArchitectureModels&&!root.CityArchitectureModels.excluded(s)){const door=root.CityDoors?.eligible(s)?root.CityDoors.build(this,s,d,root.CityArchitectureModels):root.CityArchitectureModels.buildDoor(this,s,d);this.environment.add(door);this.doorMeshes.set(d.id,door);continue;}const doorMesh=new T.Mesh(new T.BoxGeometry(d.w,d.h,.12),this.material(['garage','hangar','warehouse'].includes(s.type)?'#81938e':'#66908d','metal'));const pivot=new T.Group();pivot.position.set(d.x-d.w/2,d.y,d.z+.12);doorMesh.position.set(d.w/2,d.h/2,0);pivot.add(doorMesh);const doorBatch=this.batch(),industrial=['garage','hangar','warehouse'].includes(s.type);if(industrial){for(let yy=.4;yy<d.h;yy+=.5)this.box(doorBatch,'#60777a',d.w/2,yy,.065,d.w-.15,.045,.025);}else{this.box(doorBatch,'#304e58',d.w/2,d.h*.64,.067,d.w*.60,d.h*.44,.02,0,'glass');for(const xx of[d.w*.19,d.w*.81])this.box(doorBatch,'#bec7bb',xx,d.h*.64,.071,.06,d.h*.48,.02);this.box(doorBatch,'#c9c0a3',d.w*.83,d.h*.40,.075,.06,.25,.025);}this.bake(doorBatch,pivot);pivot.rotation.y=-Math.PI/2;this.environment.add(pivot);this.doorMeshes.set(d.id,pivot);}

  root.CityWorkshop?.render(this);this.buildShopDisplays();
  if(w.casino&&root.CityCasinoModel)this.casinoModel=root.CityCasinoModel.create(this,w.casino);

 }

 buildShopDisplays(){

  const T=this.T,P=root.CityPeopleModels,A=root.CityPeople;if(!P||!A)return;this.shopDisplays=[];

  const label=(group,title,subtitle,x,y,z,width=6,height=.85)=>{const m=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:this.sign(title,subtitle,width,height),side:T.DoubleSide}));m.position.set(x,y,z);group.add(m);};

  const one=(service,lazyMake=false)=>{

   const g=new T.Group();g.name='shop-displays:'+service.id;g.position.set(service.x,service.y,service.z);g.userData.serviceId=service.id;g.userData.models=[];g.userData.pending=[];this.environment.add(g);this.shopDisplays.push(g);

   label(g,service.name,service.signSubtitle,0,3.70,-service.d/2+.28,service.w*.72,1.0);

   const stands=service.furnishings.filter(f=>f.kind==='mannequin'||f.kind==='armorstand');

   const later=fn=>{if(lazyMake)g.userData.pending.push(fn);else fn();};stands.forEach((f,i)=>later(()=>{const a={...A.presets[i%3],id:service.id+'-display-'+i,accessory:0,hat:i===0?3:0,upper:[0,3,6][i],lower:[0,1,4][i],shoe:[0,3,1][i],topColor:['#d7b28b','#557b7b','#a67d65'][i],topAccentColor:'#e4d5b6',topPattern:['stripe','chevron','plain'][i]};if(service.shopKind==='equipment'){Object.assign(a,{upper:0,lower:1,hat:0,topColor:'#c8c5b2',armorVest:['simple','reinforced','swat'][i]});}if(service.shopKind==='clothing'&&root.CityCosmetics){for(const category of ['hats','tops','bottoms','shoes']){const choices=root.CityCosmetics.items.filter(item=>item.category===category&&item.stores.includes(service.id));if(choices.length)Object.assign(a,choices[(i*17)%choices.length].appearance);}}a.appearanceKey=A.appearanceKey(a);const model=P.create(a,{lod:0});model.name='shop-'+f.kind+':'+(a.armorVest||i);P.animate(model,{mode:'idle',speed:0,weapon:null},0,0);model.position.set(f.x-service.x,.28,f.z-service.z);model.rotation.y=(i-1)*-.15;g.add(model);g.userData.models.push(model);if(service.shopKind==='equipment')label(g,['Simple vest','Reinforced vest','SWAT vest'][i],'ARMOR',f.x-service.x,2.6,f.z-service.z,2.8,.45);}));

   if(service.shopKind==='clothing'){

    for(const[kind,title,subtitle]of[['hatdisplay','HEADWEAR','CAPS · BEANIES'],['shoedisplay','FOOTWEAR','SHOES · BOOTS'],['clothesrack','Everyday layers','TEES · HOODIES · JACKETS']]){const fixture=service.furnishings.find(f=>f.kind===kind);if(fixture)label(g,title,subtitle,fixture.x-service.x,fixture.h+.55,fixture.z-service.z+.10,fixture.w,.52);}

   }else{

    /* V17.3: the new Field Supply (shops-interior.js): long guns on the back wall, sidearms and compacts under the glass, sticky bombs in the explosives case */
    const SI=root.CityShopsInterior,fx=service.shopKind==='equipment'&&SI?.has?.(service.id)?SI.fixtures(service.id):null;
    if(fx){const put=(id,x,y,z,ry,roll=0,s=1.3)=>{const gun=P.weaponModel(id);gun.name='shop-weapon:'+id;/* roll: on its side, lying under the glass */gun.rotation.set(0,ry,roll,'YXZ');gun.scale.setScalar(s);gun.position.set(x,y,z);g.add(gun);g.userData.models.push(gun);};
     const wall=fx.find(f=>f.t==='gunwall');if(wall){const n=Math.floor((wall.w-1.2)/1.9)+1,longs=['ridgeline','breakwater','horizon','comet','kestrel'];let k=0;for(const y of[1.0,1.6,2.2])for(let i=0;i<n;i++){const x=wall.x-wall.w/2+1.1+i*1.9;put(longs[k++%longs.length],x,y-.02,wall.z-wall.d/2+.2,Math.PI/2,0,1.25);}label(g,'FIREARMS','RIFLES · SHOTGUNS · LAUNCHERS',wall.x,3.0,wall.z+.2,6,.4);}
     const counter=fx.find(f=>f.t==='guncounter');if(counter)for(let i=0;i<4;i++)put(i%2?'kestrel':'swift',counter.x-counter.w/2+1.0+i*(counter.w-2)/3,counter.h-.38,counter.z,Math.PI/2,-Math.PI/2,1.1);
     for(const c of fx.filter(f=>f.t==='guncase')){const y=c.h-.38;if(c.goods==='explosives'){if(root.CitySticky)for(let i=0;i<4;i++){const m=root.CitySticky.model(T);m.position.set(c.x-c.w/2+.35+i*.3,y,c.z+.12);m.rotation.y=-.3+i*.2;m.scale.setScalar(1.4);g.add(m);g.userData.models.push(m);}label(g,'EXPLOSIVES','STICKY BOMBS · GRENADES',c.x,2.0,c.z-c.d/2-.02,3.2,.48);}
      else for(let i=0;i<3;i++)put(c.goods==='compact'?(i%2?'swift':'kestrel'):'swift',c.x-c.w/2+.55+i*(c.w-1.1)/2,y,c.z,Math.PI/2,-Math.PI/2,1.1);}
     const am=fx.filter(f=>f.t==='ammoshelf');if(am.length)label(g,'AMMUNITION','ROUNDS · SHELLS · ROCKETS',-13.2+.05,2.75,4,5.2,.6);g.children[g.children.length-1].rotation.y=Math.PI/2;
     const vw=fx.find(f=>f.t==='vestwall');if(vw)label(g,'ARMOR','VESTS · PLATES',13.2-.05,2.75,-5.5,4,.6);g.children[g.children.length-1].rotation.y=-Math.PI/2;
    }else{
    const board=service.furnishings.find(f=>f.kind==='weaponboard');

    for(const [i,id]of ['swift','kestrel','ridgeline','breakwater','horizon','comet'].entries()){

     // Same weapon meshes as held in gameplay, displayed broadside on brackets.

     const gun=P.weaponModel(id);gun.name='shop-weapon:'+id;gun.rotation.y=Math.PI/2;gun.scale.setScalar(1.45);gun.position.set(board.x-service.x-3.3+(i%3)*3.15,1.0+Math.floor(i/3)*1.1,board.z-service.z+.65);g.add(gun);g.userData.models.push(gun);

    }

    label(g,'AMMUNITION','ROUNDS · SHELLS · ROCKETS',-9,2.9,3,5.2,.7);

    label(g,'WEAPONS','FIELD SUPPLY',3.5,3.6,-8.4,7,.6);

    const caseGun=P.weaponModel('swift');caseGun.name='shop-weapon:counter';caseGun.rotation.y=Math.PI/2;caseGun.position.set(8,1.18,4.7);g.add(caseGun);g.userData.models.push(caseGun);const glass=new T.Mesh(new T.BoxGeometry(4.18,.43,1.48),new T.MeshStandardMaterial({color:'#9ac5c6',transparent:true,opacity:.12,roughness:.18,metalness:.10,depthWrite:false}));glass.name='shop-glass-case';glass.position.set(8,1.24,4.7);g.add(glass);}

   }

  return g;};
  /* V11.3: the mannequins, weapons and labels of a shop are made the first time you come close; they are people models
     that share parts with the crowd, so once made they are only taken out of the scene when you leave, not thrown away */
  const In=root.CityInside;
  for(const service of this.world.services.filter(s=>s.shopKind)){
   if(!In?.lazy(this)){one(service);continue;}
   let made=null;In.register(this,{id:'displays:'+service.id,box:In.boxOf(service),range:45,keep:60,build:()=>{if(made){this.environment.add(made);return made;}return made=one(service,true);},drop:(scene,g)=>g.removeFromParent()});
  }

 }

 buildRamp(batch,j){const T=this.T,positions=[],indices=[];const face=(a,b,c,d)=>{const n=positions.length/3;for(const p of[a,b,c,d])positions.push(p.x,p.y,p.z);indices.push(n,n+2,n+1,n,n+3,n+2);};for(let i=1;i<j.profile.length;i++){const a=j.profile[i-1],b=j.profile[i],x=j.width/2;face({...a,x:a.x-x},{...a,x:a.x+x},{...b,x:b.x+x},{...b,x:b.x-x});face({...a,x:a.x-x,y:a.y-j.deckThickness},{...b,x:b.x-x,y:b.y-j.deckThickness},{...b,x:b.x+x,y:b.y-j.deckThickness},{...a,x:a.x+x,y:a.y-j.deckThickness});for(const side of[-1,1])face({...a,x:a.x+side*x},{...b,x:b.x+side*x},{...b,x:b.x+side*x,y:b.y-j.deckThickness},{...a,x:a.x+side*x,y:a.y-j.deckThickness});}for(const p of[j.profile[0],j.profile.at(-1)])face({...p,x:p.x-j.width/2},{...p,x:p.x-j.width/2,y:p.y-j.deckThickness},{...p,x:p.x+j.width/2,y:p.y-j.deckThickness},{...p,x:p.x+j.width/2});const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setIndex(indices);geo.computeVertexNormals();const mesh=new T.Mesh(geo,this.material('#6d797b','ramp'));mesh.name=j.id+':authoritative-deck';mesh.castShadow=mesh.receiveShadow=true;this.environment.add(mesh);

  for(const c of j.structure){if(c.floor&&!c.structure)continue;if(c.span){const q=c.span,mid=(q.startU+q.endU)/2;this.part(batch,'box','#455d63',q.x+q.tx*mid,q.y+q.slope*mid+(q.base+q.top)/2,q.z+q.tz*mid,q.halfWidth*2,q.top-q.base,Math.hypot(q.endU-q.startU,q.slope*(q.endU-q.startU)),-Math.atan(q.slope),Math.atan2(q.tx,q.tz),0,'metal');}else this.box(batch,'#455d63',c.x,c.y+c.h/2,c.z,c.w,c.h,c.d,0,'metal');}

  for(let z=j.z-j.length/2+1;z<j.z+j.length/2-.15;z+=.75){const a=this.world.rampHeight(j,z),slope=(this.world.rampHeight(j,z+.05)-a)/.05;for(const side of[-1,1])this.part(batch,'box','#e3bf63',j.x+side*(j.width/2-.15),a+.009,z,.12,.012,.34,-Math.atan(slope),0);this.part(batch,'box','#879296',j.x,a+.006,z,j.width-.6,.009,.035,-Math.atan(slope),0);}

 }

 // Essential construction remains at every LOD. Optional facade detail adds

 // upper storeys; it never substitutes the basic street-facing architecture.

 buildingConstruction(b,s){const{x,y,z,w,d,h,style}=s,trim='#d3c6af',metal='#536871',glass='#547582',bay=s.bays||Math.max(3,Math.floor(w/5));for(const side of[-1,1]){const face=z+side*(d/2+(s.shopKind?.30:.15));for(let i=0;i<bay;i++){const xx=x-w/2+(i+.5)*w/bay;if(s.interior&&side===1&&Math.abs(xx-x)<s.doorWidth/2+.6)continue;this.box(b,glass,xx,y+1.65,face,w/bay*.68,2.2,.06,0,'glass');for(const k of[-1,1])this.box(b,trim,xx+k*w/bay*.36,y+1.65,face+side*.025,.10,2.45,.10);this.box(b,metal,xx,y+2.86,face+side*.04,w/bay*.77,.12,.13);this.box(b,trim,xx,y+.49,face+side*.035,w/bay*.77,.14,.12);}for(let xx=x-w/2+.18;xx<x+w/2;xx+=w/Math.max(2,Math.round(w/8)))this.box(b,style==='industrial'?metal:trim,xx,y+h/2,face,.18,h,.13);}

  for(const side of[-1,1])for(let zz=z-d/2+3;zz<z+d/2-2;zz+=5){this.box(b,glass,x+side*(w/2+.16),y+2,zz,.07,1.8,2.7,0,'glass');this.box(b,trim,x+side*(w/2+.20),y+1.02,zz,.13,.12,2.92);}

  const rows=Math.min(14,Math.floor((h-3.5)/3.5)),bays=s.bays||Math.floor(w/4.5),bayW=w/bays;

  for(const side of[-1,1])for(let row=0;row<rows;row++){for(let col=0;col<bays;col++){const xx=x-w/2+(col+.5)*bayW,zz=z+side*(d/2+(s.interior?.31:style==='tower'?.22:.04)),lit=((col*17+row*13+(s.tint||0)*7)%9)<3;this.part(b,'panel',lit?'#d0bf83':'#476e7c',xx,y+5+row*3.5,zz,bayW*.56,1.7,1,0,side<0?Math.PI:0,0,lit?'glow':'glass');}for(let col=0;col<Math.floor(d/5.4);col++){const zz=z-d/2+(col+.5)*d/Math.floor(d/5.4);this.part(b,'panel','#547783',x+side*(w/2+(s.interior?.31:style==='tower'?.22:.045)),y+5+row*3.5,zz,2.3,1.7,1,0,side*Math.PI/2,0,'glass');}if(style==='tower'){this.box(b,'#a4b9b7',x,y+3.7+row*3.5,z+side*(d/2+.23),w+.35,.10,.08);this.box(b,'#a4b9b7',x+side*(w/2+.23),y+3.7+row*3.5,z,.08,.10,d+.35);}}

  if(!s.interior){for(const side of[-1,1])this.box(b,metal,x+side*w*.36,y+h+.42,z,w*.12,.42,d*.6);if(style==='industrial'){for(let zz=z-d*.3;zz<=z+d*.31;zz+=d*.3)this.box(b,'#879b9b',x,y+h+.3,zz,w*.62,.3,.75,0,'glass');}else if(style==='tower'){for(const side of[-1,1])for(let k=-1;k<=1;k++)this.box(b,'#bdc9c5',x+side*(w/2+.18),y+h*.53,z+k*d*.29,.10,h*.76,.20,0,'metal');}else{this.box(b,'#736c61',x-w*.25,y+h+(style==='townhouse'||s.roof===1?2.15:.8),z-d*.25,.8,1.6,.85);this.box(b,trim,x-w*.25,y+h+(style==='townhouse'||s.roof===1?2.99:1.64),z-d*.25,1,.15,1.05);}}

 }

 buildArchitecture(batch,s,detail){
  const a=s.architecture,style=s.style;
  const palettes={brick:['#a97155','#b47d65','#975f4d','#ba9279','#936953'],tower:['#748d92','#809a9e','#657e87','#9aa9a6','#789596'],townhouse:['#a47162','#b6987a','#967563','#bc9778','#a9907b'],industrial:['#7f8d87','#999b8b','#62777b','#998e74','#718183'],coast:['#d8ccb0','#c5c6af','#e0d6ba','#c8b9a6','#b9c9bd']};
  const wall=(palettes[style]||palettes.brick)[s.tint||0],trim=style==='tower'?'#b3c1bb':style==='industrial'?'#6e7978':'#d2c3a4';
  const colors={wall,roof:style==='industrial'?'#5f6e72':style==='coast'?'#a98069':'#655f58',trim,metal:'#4c6267',accent:['#597b70','#8d664e','#bd995c','#486874'][a.ordinal%4]};
  if(!detail)for(const p of a.parts){
   const color=colors[p.role]||wall;
   if(p.type==='gable')this.part(batch,'roof',color,s.x+p.x,s.y+p.y,s.z+p.z,p.w,p.h,p.d,0,0,0,'matte');
   else this.box(batch,color,s.x+p.x,s.y+p.y+p.h/2,s.z+p.z,p.w,p.h,p.d,0,p.role==='wall'&&style!=='tower'?'brick':p.role==='metal'?'metal':'matte');
  }
  if(s.interior)return;
  const front=a.volumes[0],doorX=front.x+(a.entry-1)*front.w*.10;
  const place=(f,color,along,yy,ww,hh,depth=.07,out=.055,material='matte')=>{
   const x=s.x+f.x+(f.axis==='z'?along:f.side*out),z=s.z+f.z+(f.axis==='x'?along:f.side*out);
   this.box(batch,color,x,s.y+yy,z,f.axis==='z'?ww:depth,hh,f.axis==='x'?ww:depth,0,material);
  };
  const exposed=(f,along,yy,width=0)=>{
   for(const t of[-.48,0,.48]){
    const x=f.x+(f.axis==='z'?along+width*t:f.side*.13),z=f.z+(f.axis==='x'?along+width*t:f.side*.13);
    if(a.volumes.some((v,i)=>i!==f.volume&&x>v.x-v.w/2-.015&&x<v.x+v.w/2+.015&&z>v.z-v.d/2-.015&&z<v.z+v.d/2+.015&&yy>v.y-.02&&yy<v.y+v.h+.15))return false;
   }return true;
  };
  for(const f of a.faces){
   const cols=Math.max(1,Math.floor(f.w/a.bayWidth)),bay=f.w/cols,rows=Math.max(1,Math.min(16,Math.floor(f.h/a.storeyHeight))),storey=f.h/rows;
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
    const along=-f.w/2+(col+.5)*bay,yy=f.y+(row+.5)*storey;
    const isDoor=f.volume===0&&f.axis==='z'&&f.side===1&&row===0&&Math.abs(f.x+along-doorX)<bay*.65;
    const rhythm=(col+row*(a.rhythm===2?1:0)+a.ordinal)%5;
    if(!exposed(f,along,yy,bay*.83))continue;
    const windowW=style==='tower'&&a.facade!=='punched'?bay*(a.facade==='vertical'?.66:.96):Math.min(bay*.82,bay*a.windowRatio*(a.rhythm===1&&col%2===0?1.30:1)),windowH=style==='tower'&&a.facade!=='punched'?storey*(a.facade==='ribbon'?.67:.95):Math.min(style==='industrial'?2.5:2.05,storey*.67);
    const glass=(row+col*3+a.ordinal)%11<2?'#979c87':style==='tower'?'#4b6c78':'#3f5b62';
    if(!detail){
     if(isDoor){
      place(f,'#293f42',along,f.y+1.30,Math.min(bay*.7,2.5),2.6,.09,.06);
      place(f,trim,along,f.y+2.65,Math.min(bay*.86,2.9),.16,.12,.12);
      place(f,'#bda97e',along+Math.min(bay*.22,.65),f.y+1.25,.07,.35,.09,.13);
     }else if(style==='industrial'&&row===0&&col%3!==2){
      place(f,'#4b5e60',along,yy,bay*.80,storey*.84,.09,.05,'metal');
      for(let rib=0;rib<3;rib++)place(f,'#86938c',along,yy-windowH*.38+rib*windowH*.38,bay*.79,.06,.10,.11);
     }else{
      place(f,glass,along,yy,windowW,windowH,.065,.045,'glass');
      // Deeply readable rhythm remains at base LOD; only tiny frames stream with distance.
      if(style==='tower'&&a.facade==='vertical'&&col%2===0)place(f,trim,along+bay*.42,yy,.16,storey,.10,.10);
      if(style==='brick'||style==='townhouse')place(f,trim,along,yy+windowH/2+.13,windowW+.24,.20,.15,.12);
      if(style==='coast'||a.rhythm===3)for(const side of[-1,1])place(f,colors.accent,along+side*(windowW/2+.16),yy,.22,windowH,.08,.10);
      if(a.rhythm===4&&rhythm===0)place(f,trim,along,yy,.12,windowH,.12,.12);
     }
    }else if(!isDoor&&!(style==='tower'&&a.facade!=='punched')){
     for(const side of[-1,1])place(f,trim,along+side*(windowW/2+.045),yy,.09,windowH+.16,.10,.12);
     place(f,trim,along,yy-windowH/2-.065,windowW+.24,.13,.24,.15);
     if(a.rhythm===1||a.rhythm===2)place(f,'#788c88',along,yy,windowW,.075,.10,.12);
    }
   }
   if(!detail){
    // Short individual bays keep bands out of courts and adjoining upper wings.
    const every=style==='tower'?(a.facade==='ribbon'?1:a.facade==='vertical'?6:3):style==='industrial'?2:1;
    for(let row=1;row<=rows;row+=every){
     const yy=f.y+row*storey-.12;let start=-1;
     for(let col=0;col<=cols;col++){
      const clear=col<cols&&exposed(f,-f.w/2+(col+.5)*bay,yy,bay*.98);
      if(clear&&start<0)start=col;
      if(!clear&&start>=0){place(f,trim,-f.w/2+(start+col)*bay/2,yy,(col-start)*bay,.16,.14,.09);start=-1;}
     }
    }
    if(style==='industrial')for(let col=0;col<=cols;col++){
     const along=-f.w/2+col*bay,yy=f.y+f.h/2;
     if(exposed(f,along,yy,.2))place(f,'#54666a',along,yy,.16,f.h,.16,.12);
    }
   }
  }
 }

 buildBuilding(b,s,detail){/* V11.3: a building with rooms keeps what is inside its room as a recipe (city-inside.js), built only when you go in */const In=root.CityInside;if(In&&s.interior&&detail!=='far'&&!s.customWorkshop&&!s.customHome&&!s.casino&&s.type!=='casino'&&s.type!=='dealer'&&s.type!=='bank'&&In.lazy(this)){const t=this.batch(),keep=this.batch();this.buildBuildingRaw(t,s,detail);In.split(t,q=>In.inRoom(s,q),b,keep);In.recipe(this,'service:'+s.id,detail===true?'near':'base',keep,In.boxOf(s));return;}return this.buildBuildingRaw(b,s,detail);}

 buildBuildingRaw(b,s,detail){if(s.customWorkshop||s.customHome||s.casino||s.type==='casino'||s.type==='dealer'||/* V17.5: drawn by city-banks-look.js */s.type==='bank'||/* V17.8: drawn by city-police-look.js */s.type==='police'||/* V18.3: drawn by city-poop-alleys-look.js */s.type==='alley')return;if(root.CityArchitectureModels?.build(this,b,s,detail))return;if(s.architecture){this.buildArchitecture(b,s,detail);if(!s.interior)return;}const x=s.x,y=s.y,z=s.z,w=s.w,d=s.d,h=s.h,style=s.style;const palettes={brick:['#b47e65','#ac715a','#be8d75','#c2a088','#93796d'],tower:['#7896a1','#6a8893','#90aab0','#a4b5b7','#728c98'],townhouse:['#ad7767','#bf9a80','#a7856e','#b18f78','#d0b39a'],industrial:['#8a9695','#989d92','#697f85','#a79a83','#758a8c'],coast:['#ded2b0','#c9c1a6','#b7c1b3','#dab599','#b3c3c0']};const c=s.shopTone||(palettes[style]||palettes.brick)[s.tint||0];

  if(!detail){if(s.interior){const door=s.doorWidth,side=(w-door)/2,dh=style==='hangar'?12:style==='garage'||style==='warehouse'?5:2.8;this.box(b,c,x-w/2,y+h/2,z,.45,h,d,0,'brick');this.box(b,c,x+w/2,y+h/2,z,.45,h,d,0,'brick');this.box(b,c,x,y+h/2,z-d/2,w,h,.45,0,'brick');this.box(b,c,x-door/2-side/2,y+h/2,z+d/2,side,h,.45,0,'brick');this.box(b,c,x+door/2+side/2,y+h/2,z+d/2,side,h,.45,0,'brick');this.box(b,c,x,y+dh+(h-dh)/2,z+d/2,door,h-dh,.45,0,'brick');this.box(b,'#bcb9a5',x,y-.035,z,w,.1,d);this.box(b,'#ddd5bd',x,y+h-.1,z,w,.22,d);for(const f of s.furnishings)this.furniture(b,f);}

   else{this.box(b,c,x,y+h/2,z,w,h,d,0,style==='tower'?'matte':'brick');this.box(b,'#d1c3a9',x,y+1.7,z,w+.25,3.4,d+.25);if(style==='tower'){this.box(b,'#517786',x,y+h*.52,z,w+.3,h*.76,d+.3,0,'glass');const setback=w*.72;this.box(b,'#b2c3c1',x,y+h+3,z,setback,6,d*.72);this.box(b,'#8caaab',x,y+h+7,z,setback*.68,2,d*.6);}if(style==='townhouse'||s.roof===1){this.part(b,'roof','#71675d',x,y+h,z,w+1.3,3.5,d+1.3);}else this.box(b,'#787d74',x,y+h+.18,z,w+1,.36,d+1);}

   this.box(b,'#d3c6af',x,y+h-.5,z,w+.5,.35,d+.5);this.buildingConstruction(b,s);if(s.shopKind){const retail=s.shopKind==='clothing',accent=retail?'#4e7c7c':'#d0ae64';for(let tileX=-w/2+2;tileX<w/2-1;tileX+=2.6){this.box(b,retail?'#aaa78e':'#909a92',x+tileX,y+.019,z,.022,.006,d-.5);}for(let tileZ=-d/2+2;tileZ<d/2-1;tileZ+=2.6)this.box(b,retail?'#aaa78e':'#909a92',x,y+.019,z+tileZ,w-.5,.006,.022);this.box(b,retail?'#f0dec0':'#30464c',x,y+3.6,z+d/2+.20,w-.8,2.0,.12);this.box(b,accent,x,y+2.78,z+d/2+.37,w-.6,.14,.62);for(const side of[-1,1]){this.box(b,accent,x+side*(w/2-.6),y+1.45,z+d/2+.27,.22,2.7,.18);this.box(b,'#e2d8b8',x+side*(w/2-1.5),y+.06,z+d/2+.9,2.4,.12,1.7);}for(let xx=-w*.38;xx<w*.39;xx+=w*.19)this.box(b,'#e6dfc9',x+xx,y+h-.25,z-2,.9,.09,1.5,0,'glow');}return;}

  const rows=Math.min(14,Math.floor((h-3.5)/3.5)),bays=s.bays||Math.floor(w/4.5),bayW=w/bays;

  for(const side of[-1,1])for(let row=0;row<rows;row++)for(let col=0;col<bays;col++){const wx=x-w/2+(col+.5)*bayW,wy=y+5+row*3.5,wz=z+side*(d/2+(s.interior?.31:style==='tower'?.22:.04)),lit=((col*17+row*13+(s.tint||0)*7)%9)<3;this.box(b,'#ccbaa0',wx,wy-.96,wz+side*.16,bayW*.67,.18,.36);this.box(b,'#b5ada0',wx,wy,wz+side*.08,.085,1.8,.08);if(style==='brick'||style==='townhouse'){this.box(b,'#7b665b',wx,wy+1.04,wz+side*.09,bayW*.68,.18,.14);}if(style==='townhouse'&&row===0){this.box(b,'#475f64',wx,wy-.7,wz+side*.9,bayW*.77,.1,1.8);this.box(b,'#516966',wx,wy-.24,wz+side*1.7,bayW*.77,.1,.1);}}

  for(const side of[-1,1])for(let row=0;row<rows;row++)for(let col=0;col<Math.floor(d/5.4);col++){const wz=z-d/2+(col+.5)*d/Math.floor(d/5.4);this.box(b,'#ccbaa0',x+side*(w/2+(s.interior?.36:style==='tower'?.27:.095)),y+4.04+row*3.5,wz,.16,.12,2.6);this.box(b,'#b5ada0',x+side*(w/2+(s.interior?.36:style==='tower'?.27:.095)),y+5+row*3.5,wz,.09,1.8,.085);}

  if(!s.interior){if(style!=='tower'&&style!=='industrial'){this.part(b,'box',['#7c9b91','#b78969','#e2c07b'][s.tint%3||0],x,y+3.13,z+d/2+1.1,w*.94,.13,2.4,-.12);for(let i=0;i<Math.floor(w/2);i++)this.box(b,'#d7cab0',x-w*.46+i*2,y+2.95,z+d/2+2.15,.75,.32,.16);}this.box(b,'#5a665f',x+w*.22,y+h+.7,z-d*.2,3,1.1,4);}

 }

 furniture(b,f){if(f.custom)return;/* V6.3: furniture a place draws itself (city-dining.js) */const{x,y,z,w,h,d,kind}=f,c=f.color||'#a29b83',metal='#4b6164',wood='#a99271';const box=(color,dx,dy,dz,ww,hh,dd,material='matte')=>this.box(b,color,x+dx,y+dy,z+dz,ww,hh,dd,0,material),legs=(height,width=.10)=>{for(const a of[-1,1])for(const b of[-1,1])box(metal,a*(w/2-width),height/2,b*(d/2-width),width,height,width,'metal');};

  if(kind==='rug'){box(c,0,h/2,0,w,h,d);for(const side of[-1,1]){box('#cfb78e',side*(w/2-.16),h+.005,0,.1,.009,d-.2);box('#cfb78e',0,h+.005,side*(d/2-.16),w-.2,.009,.1);}return;}

  if(kind==='bed'){legs(.18,.15);box('#756956',0,.27,0,w,.25,d);box('#e6dcc5',0,.44,0,w*.98,.23,d*.95);box(c,0,.57,d*.14,w*.99,.09,d*.65);for(const side of[-1,1])box('#eee5cf',side*w*.24,.56,-d*.34,w*.43,.08,d*.19);return;}

  if(kind==='sofa'||kind==='booth'){legs(h*.15,.12);box(c,0,h*.4,0,w,h*.5,d);box(c,0,h*.75,-d*.4,w,h*.5,d*.2);for(const side of[-1,1])box(c,side*w*.46,h*.64,0,w*.08,h*.62,d);const sections=Math.max(1,Math.round(w/1.1));for(let i=0;i<sections;i++)box('#8ea09a',-w*.4+(i+.5)*w*.8/sections,h*.67,d*.08,w*.77/sections,h*.06,d*.65);return;}

  if(['table','diner-table','workbench','counter'].includes(kind)){legs(h*.9,kind==='workbench'?.13:.10);box(kind==='counter'?c:'#daceb2',0,h-.07,0,w,.14,d);if(kind==='counter')box(c,0,h*.5,-d*.36,w,h*.8,.1);if(kind==='workbench'){box(metal,0,h*.26,0,w*.86,.10,d*.74);for(let n=0;n<3;n++)box('#9ab0ac',(n-1)*w*.23,h-.16,d*.38,w*.18,.07,.05);}return;}

  if(['shelf','rack','toolcabinet','wardrobe','display'].includes(kind)){for(const side of[-1,1])box(metal,side*(w/2-.06),h/2,0,.12,h,d);/* V8.9: back and shelves 1 cm inside the metal sides, top shelf under their tops */box(c,0,h/2,-d/2+.06,w-.02,.98*h,.1);for(let n=0;n<4;n++)box(wood,0,.07+n*(h-.13)/3,0,w-.02,.10,d-.02);if(kind==='wardrobe'||kind==='toolcabinet'){for(const side of[-1,1]){box(c,side*w*.246,h*.51,d*.47,w*.48,h*.94,.08);box('#d0c3a1',side*w*.08,h*.55,d*.5,.05,h*.17,.05);}}else for(let row=0;row<3;row++)for(let n=0;n<3;n++){const ww=Math.min(w*.23,.4);box(['#ba8060','#8da497','#cebd86'][(row+n)%3],(n-1)*w*.28,.24+row*h*.28,d*.1,ww,h*.18,d*.5);}return;}

  if(kind==='clothesrack'){for(const side of[-1,1]){box(metal,side*w*.45,h/2,0,.06,h,.06);box(metal,side*w*.45,.06,0,.12,.12,d);}box(metal,0,h-.04,0,w,.055,.055);for(let n=0;n<5;n++){const xx=-w*.37+n*w*.185,col=['#bd795c','#557f8c','#ddd0a9','#546c59','#393f57'][n],yy=h*.55;box(col,xx,yy,0,.44,.66,.12,'cloth');for(const side of[-1,1])this.part(b,'box',col,x+xx+side*.27,y+yy+.17,z,.19,.29,.13,0,0,side*.50,'cloth');box(metal,xx,h*.87,0,.025,h*.21,.025);box('#ddc7a2',xx,h*.75,.003,.45,.025,.04);box('#ddd1b8',xx,yy+.33,.07,.13,.028,.025);}return;}

  if(kind==='retailcounter'){box(c,0,h*.45,0,w,h*.9,d*.94);box('#d8cbb0',0,h-.045,0,w+.12,.09,d+.12);for(let i=0;i<9;i++)box('#786f5b',-w*.45+i*w*.1125,h*.43,d*.479,.035,h*.72,.025);box('#1f343c',w*.30,h+.07,-.07,.50,.14,.36);box('#354e55',w*.30,h+.29,-.10,.46,.35,.075);box('#a2c3b0',w*.30,h+.30,-.055,.37,.24,.015);box('#dbd3b6',-w*.25,h+.035,.14,.36,.035,.48);return;}

  if(kind==='mannequin'||kind==='armorstand'){box(c,0,.10,0,w,.20,d);box('#56656a',0,.23,0,w*.65,.06,d*.65);return;}

  if(kind==='weaponboard'){box(c,0,h/2,0,w,h,d);for(let row=0;row<7;row++)for(let col=0;col<23;col++)box('#7b898b',-w*.46+col*w*.042,h*.10+row*h*.13,d*.505,.025,.025,.01);return;}

  if(kind==='weaponcase'){box(c,0,.48,0,w,.96,d);box('#1d343b',0,1.0,0,w*.96,.08,d*.94);for(const side of[-1,1]){box('#819ca2',side*w*.48,1.24,0,.045,.44,.045);for(const front of[-1,1])box('#819ca2',side*w*.48,1.24,front*d*.48,.045,.44,.045);box('#b9c7c0',side*w*.48,1.45,0,.045,.045,d);box('#b9c7c0',0,1.45,side*d*.48,w,.045,.045);}return;}

  if(['ammodisplay','shoedisplay','hatdisplay','foldeddisplay','foldedtable'].includes(kind)){

   const table=kind==='foldedtable',levels=table?1:3;for(const side of[-1,1])box(metal,side*w*.48,h/2,0,.08,h,d);if(!table)box(c,0,h/2,-d*.46,w,h,.08);

   for(let row=0;row<levels;row++){const yy=table?h-.05:.18+row*(h-.30)/3;box('#c8b596',0,yy,0,w,.075,d);for(let n=0;n<4;n++){const xx=(n-1.5)*w*.23,col=['#527b87','#b58b67','#65775d','#d8c195'][(n+row)%4];if(kind==='ammodisplay'){for(let layer=0;layer<2;layer++){box(['#63735d','#b5a36e','#77544c'][row],xx,yy+.11+layer*.19,0,w*.20,.18,d*.59);box('#eee0b4',xx,yy+.12+layer*.19,d*.30,w*.12,.075,.012);}for(let k=0;k<4;k++)this.cylinder(b,'#ba9654',x+xx+(k-1.5)*.08,y+yy+.49,z+.02,.025,.20);}else if(kind==='shoedisplay'){for(const side of[-1,1]){box('#ded7be',xx+side*.13,yy+.065,.07,.19,.085,.42);box(col,xx+side*.13,yy+.17,.02,.18,.18,.31);box(col,xx+side*.13,yy+.12,.18,.18,.12,.17);for(let k=0;k<3;k++)box('#ece6d6',xx+side*.13,yy+.263,-.01+k*.055,.14,.017,.018);}}else if(kind==='hatdisplay'){this.part(b,'sphere',col,x+xx,y+yy+.19,z,.36,.32,.38);box(col,xx,yy+.075,.21,.33,.035,.25);}else{for(let layer=0;layer<3;layer++){box(col,xx,yy+.05+layer*.07,0,w*.19,.066,d*.56,'cloth');box('#ddd2b8',xx,yy+.085+layer*.07,d*.28,.08,.009,.025);}}}}

   return;

  }

  if(kind==='lamp'){this.cylinder(b,metal,x,y+.04,z,w*.43,.08);this.cylinder(b,metal,x,y+h*.46,z,.035,h*.86);this.part(b,'cone',c,x,y+h*.85,z,w,h*.29,d,0,0,0,'cloth');return;}

  if(kind==='tires'){for(let n=0;n<4;n++){this.cylinder(b,'#28383d',x,y+(n+.5)*h/4,z,w*.46,h*.23);this.cylinder(b,metal,x,y+(n+.96)*h/4,z,w*.20,.018);}return;}

  if(kind==='lift'){box(c,0,h/2,0,w,h,d);for(const side of[-1,1])box('#777e78',side*w*.30,h+.005,0,w*.22,.008,d*.94);return;}

  if(kind==='fuel-cart'){legs(.35,.17);box(c,0,h*.52,0,w*.94,h*.6,d*.90);for(const side of[-1,1])for(const front of[-1,1])this.part(b,'cylinder','#293c41',x+side*w*.46,y+.28,z+front*d*.35,.5,.18,.5,0,0,Math.PI/2);box(metal,0,h*.9,0,w*.36,.15,d*.30);box('#e3cf97',0,h*.57,d*.46,w*.55,.16,.03);return;}

  if(kind==='crate'){box(c,0,h/2,0,w,h,d);for(const side of[-1,1]){for(let n=0;n<4;n++)box('#c0a577',0,h*(n+.5)/4,side*d*.501,w*.96,.06,.03);for(const a of[-1,1])box('#675b48',a*w*.44,h/2,side*d*.502,.16,h,.04);}return;}

  if(kind==='console'){legs(h*.7,.14);box(c,0,h*.74,0,w,h*.48,d);box('#304b56',0,h*.93,-d*.20,w*.78,h*.13,d*.35);for(let n=0;n<8;n++)box('#b1b994',-w*.32+n*w*.09,h*.992,d*.18,.10,.016,.09);return;}

  box(c,0,h/2,0,w,h,d);if(kind==='office'){for(const side of[-1,1])box('#718f97',side*w*.26,h*.6,d*.501,w*.43,h*.52,.025,'glass');box(metal,0,h*.53,d*.501,.12,h*.88,.04);}

 }

 beam(batch,a,b,width,color,kind='metal'){const T=this.T,delta=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z),length=delta.length();if(length<.001)return;const e=new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,0,1),delta.normalize()));this.part(batch,'box',color,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,width,width,length,e.x,e.y,e.z,kind);}

 buildProp(b,p,detail){const{x,y,z,w,d,h,kind}=p;

  if(kind==='woodcrate'){for(const side of[-1,1])for(let n=1;n<5;n++)this.box(b,'#675b48',x,y+n*h/5,z+side*(d/2+.015),w*.94,.02,.03);this.box(b,'#a98b61',x,y+h/2,z,w,h,d);for(const side of[-1,1]){this.box(b,'#675b48',x+side*w*.38,y+h/2,z,w*.10,h*1.04,d*1.02);this.box(b,'#cfb482',x,y+h/2,z+side*d*.51,w*.94,.09,.06);}}

  if(kind==='bin'){this.cylinder(b,'#5e8380',x,y+h*.46,z,w*.48,h*.92);this.cylinder(b,'#345a5c',x,y+h*.96,z,w*.54,.12);this.box(b,'#d6c8a2',x,y+h*.65,z+w*.49,w*.32,.20,.03);for(const side of[-1,1])this.box(b,'#345a5c',x+side*w*.42,y+h*.77,z,.06,.16,.23);for(let n=0;n<8;n++){const a=n*Math.PI/4;this.box(b,'#345a5c',x+Math.sin(a)*w*.465,y+h*.46,z+Math.cos(a)*w*.465,.035,h*.72,.035);}}

  if(kind==='cone'){this.box(b,'#3a5559',x,y+.055,z,w,.11,d);this.part(b,'cone','#c28a56',x,y+h*.5,z,w*.65,h,w*.65);this.cylinder(b,'#e8d7ad',x,y+h*.54,z,w*.12,.11);this.cylinder(b,'#e8d7ad',x,y+h*.32,z,w*.19,.08);for(const side of[-1,1])this.box(b,'#263c43',x+side*w*.40,y+.065,z,.04,.14,d*.75);}

  if(kind==='planter'){this.box(b,'#a4aaa0',x,y+h/2,z,w,h,d);this.box(b,'#c6c8b5',x,y+h-.08,z,w+.12,.18,d+.12);this.box(b,'#59694e',x,y+h+.02,z,w-.25,.12,d-.25);for(let n=0;n<5;n++)this.part(b,'sphere','#698462',x-w*.37+n*w*.185,y+h+.22,z,.65,.40,.7);}

  /* V4.7: four kinds of tree, each grown from its own seed (platdo-flora.js). */
  /* V9.1: a boulder, the flora module's broken stone, turned by its number */if(kind==='rock'){let s=0;for(const ch of String(p.id))s=(Math.imul(s,31)+ch.charCodeAt(0))|0;this.part(b,'flora-rock',p.color||'#8d887c',x,y+h*.1,z,w,h,d,0,((s>>>0)%628)/100,0,'matte');return;}
   if(kind==='tree'&&root.PlatdoFlora)root.PlatdoFlora.cityTree(this,b,p);else if(kind==='tree'){this.part(b,'cone','#766b52',x,y+h*.24,z,.44,h*.48,.44);for(let n=0;n<5;n++){const a=n*2.399,px=x+Math.cos(a)*w*.22,pz=z+Math.sin(a)*w*.22,py=y+h*(.57+.045*(n%3));this.beam(b,{x,y:y+h*.31,z},{x:px,y:py,z:pz},.12,'#766b52','matte');this.part(b,'sphere',['#54765d','#67826a','#719078'][n%3],px,py+h*.14,pz,w*.65,h*.42,w*.65,0,a,0,'foliage');}this.part(b,'sphere','#719078',x+w*.2,y+h*.93,z,w*.56,h*.38,w*.56,0,0,0,'foliage');}

  if(kind==='palm'){this.part(b,'cone','#a39470',x,y+h*.46,z,.38,h*.93,.38);for(let n=0;n<9;n++)this.cylinder(b,'#817759',x,y+.3+n*h*.096,z,.175-n*.004,.055);for(let i=0;i<8;i++){const a=i*Math.PI/4;this.part(b,'frond',i%2?'#6d8768':'#56795e',x+Math.sin(a)*1.0,y+h-.02,z+Math.cos(a)*1.0,1.15,.82,2.65,0,a,0,'foliage');}for(let i=0;i<3;i++)this.part(b,'sphere','#8c7853',x+Math.sin(i*2.1)*.20,y+h-.4,z+Math.cos(i*2.1)*.20,.28,.35,.28);}

  if(kind==='streetlight'){this.cylinder(b,'#536368',x,y+h/2,z,.095,h);this.cylinder(b,'#43585c',x,y+.2,z,.14,.4);this.box(b,'#63797b',x,y+h,z-1.2,.12,.12,2.4);this.box(b,'#394f54',x,y+h-.105,z-2.3,.6,.17,.75,0,'metal');this.box(b,'#f8d99f',x,y+h-.195,z-2.3,.48,.025,.62,0,'glow');}

  if(kind==='dock'){this.box(b,'#987e58',x,y-.2,z,w,.4,d);for(let px=x-w/2+.15;px<x+w/2;px+=.45)this.box(b,'#766c52',px,y-.003,z,.025,.006,d-.02);for(let px=x-w/2+3;px<x+w/2;px+=9){this.cylinder(b,'#5f6f65',px,y-5,z,.24,10);for(const side of[-1,1])this.box(b,'#766c52',px,y-.32,z+side*(d/2-.16),.4,.15,.28);}}

  if(kind==='container'){const c=p.color||'#66868a';this.box(b,c,x,y+h/2,z,w,h,d);for(const side of[-1,1]){for(let i=0;i<Math.floor(w/.65);i++)this.box(b,'#617b7b',x-w/2+.3+i*.65,y+h/2,z+side*(d/2-.018),.065,h*.95,.065);for(const top of[.10,h-.1])this.box(b,'#445b60',x,y+top,z+side*(d/2-.04),w,.12,.12);for(let i=0;i<2;i++){const zz=z+(i===0?-.24:.24)*d;this.box(b,'#445b60',x+w/2+.014,y+h/2,zz,.028,h*.94,d*.47);this.box(b,'#b5b7a2',x+w/2+.033,y+h/2,zz,.025,h*.86,.06);}}}

  if(kind==='bench'){for(let n=0;n<5;n++)this.box(b,'#a6956f',x,y+.45,z-.28+n*.14,w,.14,.12);for(let n=0;n<3;n++)this.box(b,'#a6956f',x,y+.65+n*.16,z-.27,w,.13,.12);for(const side of[-1,1]){this.box(b,'#52625c',x+side*w*.37,y+.22,z,.15,.45,.7);this.box(b,'#52625c',x+side*w*.37,y+.61,z-.27,.10,.82,.08);}}

  if(kind==='umbrella'){this.cylinder(b,'#e1d2a8',x,y+1.25,z,.05,2.5);this.part(b,'cone','#d8ad74',x,y+2.6,z,4,.6,4,0,0,0,'cloth');for(let n=0;n<8;n++){const a=n*Math.PI/4;this.beam(b,{x,y:y+2.87,z},{x:x+Math.sin(a)*1.7,y:y+2.30,z:z+Math.cos(a)*1.7},.025,'#806f56');}}

  if(kind==='crane'){this.box(b,'#bb9a65',x-5,y+h/2,z,1.3,h,1.3);this.box(b,'#bb9a65',x+5,y+h/2,z,1.3,h,1.3);this.box(b,'#bb9a65',x,y+h-2,z,30,1.5,1.4);this.box(b,'#bb9a65',x,y+h-10,z+14,1.2,1.2,36);this.box(b,'#6c7e7b',x,y+h-7,z+5,4,4,5);this.cylinder(b,'#505f62',x,y+h*.58,z+28,.05,h*.67);for(const side of[-1,1]){for(let n=1;n<8;n++){const yy=y+n*h/8;this.box(b,'#ddbc7d',x+side*5,yy,z,1.31,.09,1.31);}}for(let n=-14;n<14;n+=2)this.beam(b,{x:x+n,y:y+h-2.65,z:z+.65},{x:x+n+2,y:y+h-1.35,z:z+.65},.10,'#dec48a');this.box(b,'#345561',x,y+h-6.8,z+7.51,3.2,2.4,.04,0,'glass');for(let yy=8;yy<h-12;yy+=6){this.beam(b,{x:x-4.5,y:y+yy,z},{x:x+4.5,y:y+yy+6,z},.18,'#bb9a65');this.beam(b,{x:x+4.5,y:y+yy,z},{x:x-4.5,y:y+yy+6,z},.18,'#bb9a65');}}

  if(kind==='tower'){for(const side of[-1,1])this.box(b,'#778f90',x+side*2,y+h/2,z, .6,h,.6);for(let sy=4;sy<h;sy+=5)this.box(b,'#9da49b',x,y+sy,z,4.5,.2,.4);this.part(b,'sphere','#d7cec1',x+2,y+h*.75,z,3,3,.4);for(let yy=4;yy<h-5;yy+=5)this.beam(b,{x:x-1.8,y:y+yy,z},{x:x+1.8,y:y+yy+5,z},.12,'#778f90');this.cylinder(b,'#475f68',x,y+h*.5,z,.07,h);}

  if(kind==='helipad'){this.box(b,'#687976',x,y+.06,z,w,.12,d);this.box(b,'#dbc77f',x-2,y+.14,z,1,.02,8);this.box(b,'#dbc77f',x+2,y+.14,z,1,.02,8);this.box(b,'#dbc77f',x,y+.14,z,5,.02,1);for(const side of[-1,1]){this.box(b,'#a1a994',x+side*(w/2-.3),y+.123,z,.09,.006,d-.6);this.box(b,'#a1a994',x,y+.123,z+side*(d/2-.3),w-.6,.006,.09);}for(let n=-3;n<=3;n++){this.box(b,'#344e55',x+n*w*.12,y+.121,z,.018,.005,d);this.box(b,'#344e55',x,y+.121,z+n*d*.12,w,.005,.018);}}

  if(kind==='windsock'){this.cylinder(b,'#c2c4b7',x,y+4,z,.06,8);this.part(b,'cone','#d79972',x+1.1,y+7.65,z,.8,2.2,.8,0,0,-Math.PI/2,'cloth');for(let n=0;n<3;n++)this.part(b,'cylinder','#e5d7b7',x+.27+n*.63,y+7.65,z,.71-n*.19,.23,.71-n*.19,0,0,-Math.PI/2,'cloth');}

 }

 buildBreakables(){this.breakableMeshes=new Map();for(const p of this.world.props.filter(p=>p.breakable)){const group=new this.T.Group(),intact=new this.T.Group(),broken=new this.T.Group(),normalBatch=this.batch(),debrisBatch=this.batch();this.buildProp(normalBatch,p,false);this.bake(normalBatch,intact);for(let n=0;n<4;n++){const a=n*2.399;this.part(debrisBatch,'box',p.kind==='woodcrate'?'#947750':p.kind==='bin'?'#557873':'#bd895c',p.x+Math.cos(a)*.46,p.y+.045+n*.014,p.z+Math.sin(a)*.44,p.w*.68,.07,p.d*.18,0,a,.025*n);}this.bake(debrisBatch,broken);group.add(intact,broken);this.environment.add(group);this.breakableMeshes.set(p.id,{group,intact,broken,p,collider:this.world.colliders.find(c=>c.id===p.id)});}this.syncBreakables(this.world.spawn);}

 syncBreakables(position){for(const r of this.breakableMeshes.values()){r.group.visible=Math.hypot(r.p.x-position.x,r.p.z-position.z)<180;const broken=r.collider.enabled===false;r.intact.visible=!broken;r.broken.visible=broken;}}

 sign(title,subtitle,pw,ph){/* V19.8: drawn at the shape of the board it goes on (it was always 1024 x 128, stretched on wider boards), the name fitted */const T=this.T,c=document.createElement('canvas'),W=pw>0&&ph>0?Math.max(256,Math.min(2048,Math.round(128*pw/ph))):1024;c.width=W;c.height=128;const ctx=c.getContext('2d'),F=globalThis.CitySignText;ctx.fillStyle='#243d43';ctx.fillRect(0,0,W,128);ctx.strokeStyle='#c5aa74';ctx.lineWidth=6;ctx.strokeRect(8,8,W-16,112);ctx.fillStyle='#eee1bd';ctx.font='600 49px Georgia';ctx.textAlign='center';if(F)F.fit(ctx,title,{x:W/2,y:65,w:W-64,size:49,font:s=>'600 '+s+'px Georgia'});else ctx.fillText(title,W/2,65);ctx.fillStyle='#b6c8c5';ctx.font='18px sans-serif';ctx.letterSpacing='4px';if(F)F.fit(ctx,subtitle,{x:W/2,y:102,w:W-64,size:18,font:s=>s+'px sans-serif'});else ctx.fillText(subtitle,W/2,102);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;this.signTextures.push(t);return t;}

 buildWater(){const T=this.T,g=new T.PlaneGeometry(4000,4000,100,100);g.rotateX(-Math.PI/2);const m=new T.MeshStandardMaterial({color:'#477f8b',roughness:.28,metalness:.22,transparent:true,opacity:.94,side:T.DoubleSide});this.maskMansionExcavation(m);/* V4.5: ripples, clear shallows and shore foam. */root.CityWater?.install(this,m);this.water=new T.Mesh(g,m);this.water.receiveShadow=true;this.environment.add(this.water);this.waterLast=-1;/* V4: the beach draws its own surf in a cut-out of the sea. */if(root.CityBeach){root.CityBeach.cutWater(m);root.CityBeach.buildSurf(this);root.CityWater?.surf(this);}}

 buildRain(){const T=this.T,n=350,a=new Float32Array(n*3);for(let i=0;i<n;i++){a[i*3]=(Math.sin(i*127.1)*.5)*70;a[i*3+1]=(i*7.71)%35;a[i*3+2]=(Math.cos(i*311.7)*.5)*70;}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(a,3));const m=new T.PointsMaterial({color:'#c5d6d8',size:.075,transparent:true,opacity:.5,depthWrite:false});this.rain=new T.Points(g,m);this.rain.visible=false;this.scene.add(this.rain);}

 buildSignals(){const T=this.T,b=this.batch();this.signals=[];for(const n of this.world.nodes){if(n.links.length<3||n.layer!=='ground'||n.x>800||n.z<(globalThis.CityCompact?globalThis.CityCompact.Z(-450):-450))continue;for(const heading of[0,Math.PI/2]){const x=n.x+10.9,z=n.z+(heading===0?-10.9:10.9);this.cylinder(b,'#596b6b',x,n.y+2.2,z,.08,4.4);this.box(b,'#2c4248',x,n.y+3.9,z,.55,1.35,.5,heading);for(let i=0;i<3;i++)this.signals.push({x:x+Math.sin(heading)*.28,y:n.y+4.34-i*.43,z:z+Math.cos(heading)*.28,heading,color:['red','amber','green'][i]});}}this.bake(b,this.environment);const mat=new T.MeshStandardMaterial({color:'#ffffff',emissive:'#ffffff',emissiveIntensity:.8,roughness:.5});this.signalMesh=new T.InstancedMesh(this.geometry('sphere'),mat,this.signals.length);const dummy=new T.Object3D();this.signals.forEach((s,i)=>{dummy.position.set(s.x,s.y,s.z);dummy.scale.set(.23,.23,.23);dummy.updateMatrix();this.signalMesh.setMatrixAt(i,dummy.matrix);});this.environment.add(this.signalMesh);}

 updateSignals(sim){const T=this.T,signalTime=Math.floor((sim.time||0)%24);if(signalTime!==this.lastSignalTime){this.lastSignalTime=signalTime;this.signals.forEach((s,i)=>{const phase=((sim.time||0)%24+24)%24,ns=Math.abs(Math.cos(s.heading))>.5,signal=root.CityLife?.signalState?root.CityLife.signalState(sim.time||0,s.heading):ns?(phase<8?'green':phase<10?'amber':'red'):(phase>=12&&phase<20?'green':phase<22&&phase>=20?'amber':'red');this.signalMesh.setColorAt(i,new T.Color(s.color===signal?{red:'#e1745e',amber:'#edd080',green:'#82c4ad'}[s.color]:'#253c3e'));});if(this.signalMesh.instanceColor)this.signalMesh.instanceColor.needsUpdate=true;}const v=(sim.vehicles||[]).find(v=>v.id===sim.player?.vehicleId);for(let i=0;i<this.headlights.length;i++){const l=this.headlights[i];const mode=v?(v.headlightMode??((v.lights??v.headlights??(sim.dayTime<.24||sim.dayTime>.78))?1:0)):0;l.intensity=mode===2?68:mode===1?38:0;l.distance=mode===2?100:55;l.angle=mode===2?.25:.38;if(v){const side=i===0?-.6:.6,forward=(v.length||4)*.49,yaw=v.yaw||0,x=v.x+Math.sin(yaw)*forward+Math.cos(yaw)*side,z=v.z+Math.cos(yaw)*forward-Math.sin(yaw)*side;l.position.set(x,v.y+.7,z);const reach=mode===2?75:35;l.target.position.set(x+Math.sin(yaw)*reach,v.y-.1,z+Math.cos(yaw)*reach);}}
  /* V9.0: the phone camera's flash is a real light: a weak torch while it is on, a short burst for a photo. On foot it borrows the first headlight lamp. */
  {const l=this.headlights[0],torch=!v&&sim.phoneCameraActive&&sim.phoneTorch,burst=!v&&sim.phoneCameraActive&&(sim.phoneFlashUntil||0)>performance.now();
   if(l){if(torch||burst){if(l.userData.presetVisible===undefined)l.userData.presetVisible=l.visible;l.visible=true;l.intensity=burst?60:14;l.distance=burst?30:24;l.angle=.5;l.penumbra=.65;const c=this.camera,d=c.getWorldDirection(this._phoneDir||(this._phoneDir=new this.T.Vector3()));l.position.copy(c.position).addScaledVector(d,.25);l.target.position.copy(c.position).addScaledVector(d,10);l.target.updateMatrixWorld();}
    else if(l.userData.presetVisible!==undefined){l.visible=l.userData.presetVisible;delete l.userData.presetVisible;l.penumbra=.55;}}}}

 stream(position,speed=0){if(this.disposed)return;if(this.preparedDistricts?.size){const cx=Math.floor(position.x/128),cz=Math.floor(position.z/128),radius=(this.graphics||root.CityGraphics.get(this.quality)).detailRadius;for(const[key,variants]of this.preparedDistricts){const[x,z]=key.split(',').map(Number),d=Math.max(Math.abs(x-cx),Math.abs(z-cz)),candidate=d<=radius?(d<=1?variants.near:variants.far):null,chosen=candidate&&(!this.menuPresentation||!this.actorFrustum||!candidate.userData.viewBounds||this.actorFrustum.intersectsBox(candidate.userData.viewBounds))?candidate:null,previous=this.detailChunks.get(key);if(previous!==chosen){previous?.removeFromParent();if(chosen){this.environment.add(chosen);this.detailChunks.set(key,chosen);}else this.detailChunks.delete(key);}}this.lastChunk=cx+','+cz;return;}const cx=Math.floor(position.x/128),cz=Math.floor(position.z/128),key=cx+','+cz;const preset=this.graphics||root.CityGraphics.get(this.quality),radius=preset.detailRadius;if(!this.buildingsByCell){this.buildingsByCell=new Map();for(const building of this.world.buildings){const k=Math.floor(building.x/128)+','+Math.floor(building.z/128);if(!this.buildingsByCell.has(k))this.buildingsByCell.set(k,[]);this.buildingsByCell.get(k).push(building);}}if(this.lastChunk!==key){this.lastChunk=key;this.detailQueue=[];for(let x=cx-radius;x<=cx+radius;x++)for(let z=cz-radius;z<=cz+radius;z++){const k=x+','+z,existing=this.detailChunks.get(k),near=Math.max(Math.abs(x-cx),Math.abs(z-cz))<=1&&preset.materialDetail>0;if(existing&&near&&!existing.userData.nearDetail){this.environment.remove(existing);existing.traverse(o=>{if(o.isInstancedMesh)o.dispose();});this.detailChunks.delete(k);}if(!this.detailChunks.has(k))this.detailQueue.push({key:k,x,z,d:Math.hypot(x-cx,z-cz)});}this.detailQueue.sort((a,b)=>a.d-b.d);for(const[k,g]of this.detailChunks){const[x,z]=k.split(',').map(Number);if(Math.abs(x-cx)>radius+1||Math.abs(z-cz)>radius+1){this.environment.remove(g);g.traverse(o=>{if(o.isInstancedMesh)o.dispose();});this.detailChunks.delete(k);}}}

  for(let count=0;count<2&&this.detailQueue.length;count++){const job=this.detailQueue.shift();if(this.disposed)return;const b=this.batch(),g=new this.T.Group();g.userData.nearDetail=Math.max(Math.abs(job.x-cx),Math.abs(job.z-cz))<=1&&preset.materialDetail>0;for(const s of this.buildingsByCell.get(job.key)||[])if((Math.max(Math.abs(job.x-cx),Math.abs(job.z-cz))<=1&&preset.materialDetail>0||(root.CityConfig.hash(s.id)%100)/100<preset.detailFraction))this.buildBuilding(b,s,g.userData.nearDetail?true:'far');this.bake(b,g);this.environment.add(g);this.detailChunks.set(job.key,g);}

 }

 appearance(entity){if(entity.appearance){/* V21.0: staff wear their brand's uniform (city-uniforms.js) */const u=root.CityUniforms?.dress?.(entity,entity.appearance);return u||entity.appearance;}const P=root.CityPeople;if(P){if(entity.appearanceId&&P.catalog)return P.catalog.find(a=>a.id===entity.appearanceId)||P.catalog[0];if(P.generate)return P.generate(entity.seed||0);if(P.presets)return P.presets[0]?.appearance;}return null;}

 personLOD(entity,sim,previous){

  if(entity._player)return 0;/* V13.4: a drive-through worker leaning out of the window is drawn in full (the lighter models do not bend at the waist) */if(entity.animState==='dtwindow'){const q=sim.dronePosition||sim.player||this.camera?.position||entity;if(Math.hypot((entity.x||0)-(q.x||0),(entity.z||0)-(q.z||0))<70)return 0;}

  const limits=(this.graphics||root.CityGraphics.get(sim.settings?.quality)).peopleLOD,p=sim.dronePosition||sim.player||this.camera?.position||entity;

  const distance=Math.hypot((entity.x||0)-(p.x||0),(entity.y||0)-(p.y||0),(entity.z||0)-(p.z||0));

  if(previous===undefined)return distance<limits[0]?0:distance<limits[1]?1:2;

  let lod=previous;while(lod<2&&distance>limits[lod]*1.15)lod++;while(lod>0&&distance<limits[lod-1]*.85)lod--;return lod;

 }

 updateViewFrustum(){
  // A close near plane is needed for hands/cockpit, but loses pavement depth
  // precision in aerial views. Scale it with altitude only in third person.
  const altitude=Math.max(0,this.camera.position.y-this.world.terrainHeight(this.camera.position.x,this.camera.position.z)),near=this.firstPerson?.06:Math.min(2,Math.max(.2,altitude*.008));if(Math.abs(this.camera.near-near)>.001){this.camera.near=near;this.camera.updateProjectionMatrix();}
  const T=this.T;this.camera.updateMatrixWorld(true);this.actorFrustum??=new T.Frustum();this.actorSphere??=new T.Sphere();this.actorProjection??=new T.Matrix4();this.actorProjection.multiplyMatrices(this.camera.projectionMatrix,this.camera.matrixWorldInverse);this.actorFrustum.setFromProjectionMatrix(this.actorProjection);
 }

 actorInView(actor,radius,distance){
  if(!this.actorFrustum)return true;const center=this.actorSphere.center;center.set(actor.x||0,(actor.y||0)+(actor.height||1.8)*.5,actor.z||0);if(center.distanceToSquared(this.camera.position)>(distance+radius)**2)return false;
  // A small conservative margin prevents edge popping, while completely hidden
  // actors never build a rig or run skeletal/model animation. Collision and AI
  // remain authoritative in Simulation, including behind the player.
  this.actorSphere.radius=radius+.65;return this.actorFrustum.intersectsSphere(this.actorSphere);
 }

 createBlood(){
  if(!root.CityBlood)return;const T=this.T;this.blood=new root.CityBlood.Fluid(this.world);this.bloodGroup=new T.Group();this.bloodGroup.name='surface-fluid';this.dynamic.add(this.bloodGroup);
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const context=canvas.getContext('2d');context.fillStyle='#fff';context.beginPath();for(let i=0;i<=64;i++){const angle=i/64*Math.PI*2,r=36+Math.sin(angle*5)*7+Math.cos(angle*9)*4, x=64+Math.cos(angle)*r,y=64+Math.sin(angle)*r;if(i)context.lineTo(x,y);else context.moveTo(x,y);}context.closePath();context.fill();for(let i=0;i<13;i++){const angle=i*2.399,r=43+i%3*4;context.beginPath();context.ellipse(64+Math.cos(angle)*r,64+Math.sin(angle)*r,1.5+i%3,1+i%2,angle,0,Math.PI*2);context.fill();}
  this.bloodTexture=new T.CanvasTexture(canvas);this.bloodTexture.colorSpace=T.SRGBColorSpace;this.bloodTexture.needsUpdate=true;
  this.bloodDropMesh=new T.InstancedMesh(new T.SphereGeometry(1,7,5),new T.MeshStandardMaterial({color:'#6e0710',roughness:.23,metalness:0}),224);this.bloodDropMesh.count=0;this.bloodDropMesh.frustumCulled=false;
  this.bloodStainMesh=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshStandardMaterial({color:'#790a12',map:this.bloodTexture,transparent:true,opacity:.88,alphaTest:.03,depthWrite:false,roughness:.35,metalness:0,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),144);this.bloodStainMesh.count=0;this.bloodStainMesh.frustumCulled=false;this.bloodStainMesh.receiveShadow=true;
  this.bloodGroup.add(this.bloodDropMesh,this.bloodStainMesh);this.bloodTransform=new T.Object3D();this.bloodUp=new T.Vector3(0,1,0);this.bloodForward=new T.Vector3(0,0,1);this.bloodVector=new T.Vector3();this.bloodColor=new T.Color();
 }

 syncBlood(sim,dt){
  if(!this.blood)return;const active=this.goreLevel!=="none"&&sim.settings?.effects!==false;this.bloodGroup.visible=active;if(!active){this.blood.clear();this.bloodDropMesh.count=this.bloodStainMesh.count=0;return;}this.blood.setEnabled(true);this.blood.budget(this.graphics?.particles||5);
  for(const event of sim.effects||[])if(event.type==='blood')this.blood.emit(event);const elapsed=this.bloodTime===undefined||this.bloodTime===null?0:Math.max(0,Math.min(.075,(sim.time||0)-this.bloodTime));this.bloodTime=sim.time||0;this.blood.step(elapsed,sim.vehicles||[]);const m=this.bloodTransform,v=this.bloodVector;let count=0;
  for(const drop of this.blood.drops){if(!this.actorInView(drop,.1,180))continue;v.set(drop.vx,drop.vy,drop.vz);const speed=v.length();m.position.set(drop.x,drop.y,drop.z);m.quaternion.setFromUnitVectors(this.bloodUp,v.normalize());m.scale.set(drop.radius,drop.radius*Math.min(2.3,1+speed*.08),drop.radius);m.updateMatrix();this.bloodDropMesh.setMatrixAt(count++,m.matrix);}this.bloodDropMesh.count=count;this.bloodDropMesh.instanceMatrix.needsUpdate=true;
  count=0;for(const stain of this.blood.stains){if(!this.actorInView(stain.point,stain.size,180))continue;const s=stain.size*(.55+.45*Math.min(1,stain.age/.26))*Math.min(1,(stain.life-stain.age)/5),normal=stain.normal;m.position.set(stain.point.x+normal.x*.012,stain.point.y+normal.y*.012,stain.point.z+normal.z*.012);v.set(normal.x,normal.y,normal.z);m.quaternion.setFromUnitVectors(this.bloodForward,v);m.rotateZ(stain.angle);m.scale.set(s*2,s*(Math.abs(normal.y)<.45?2.4:1.65),1);m.updateMatrix();this.bloodStainMesh.setMatrixAt(count,m.matrix);this.bloodColor.setRGB(.55+stain.wet*.45,.55+stain.wet*.45,.55+stain.wet*.45);this.bloodStainMesh.setColorAt(count++,this.bloodColor);}this.bloodStainMesh.count=count;this.bloodStainMesh.instanceMatrix.needsUpdate=true;if(this.bloodStainMesh.instanceColor)this.bloodStainMesh.instanceColor.needsUpdate=true;
 }

 // Recently used LODs are retained independently of camera visibility. Bound the
 // cache and evict on actor removal so death/respawn cannot accumulate models.
 cachePersonLOD(id,record){const key=id+'\0'+record.key+'\0'+record.lod;this.peopleLODCache.delete(key);this.peopleLODCache.set(key,{...record,id});while(this.peopleLODCache.size>24){const oldest=this.peopleLODCache.keys().next().value;root.CityPeopleModels.dispose(this.peopleLODCache.get(oldest).mesh);this.peopleLODCache.delete(oldest);}}
 takePersonLOD(id,key,lod){const cacheKey=id+'\0'+key+'\0'+lod,record=this.peopleLODCache.get(cacheKey);if(record)this.peopleLODCache.delete(cacheKey);return record;}
 clearPersonLODs(id){for(const[key,record]of this.peopleLODCache)if(record.id===id){root.CityPeopleModels.dispose(record.mesh);this.peopleLODCache.delete(key);}}

 syncPeople(sim,dt){const P=root.CityPeopleModels;if(!P)return;this.peopleLODCache??=new Map();this.peopleModelBuilds??=0;
  // V3: building a character takes a few milliseconds, so only a little of that work is done in any one frame.
  // A person who is still waiting keeps the model they have, or appears a frame or two later.
  const buildStart=performance.now();let builtNow=0;/* V11.6 */const ownCar=sim.player?.vehicleId!=null?(sim.vehicles||[]).find(v=>v.id===sim.player.vehicleId):null,fast=Math.abs(ownCar?.speed||0)>9;const mayBuild=()=>this.warmBurst>0/* V16.2: everyone at once behind the entry cover */||builtNow===0||performance.now()-buildStart<(this.peopleBuildBudget??5);root.PlatdoForge?.setQuality?.((this.graphics?.materialDetail??2)>=2);
  const entities=[...(sim.npcs||sim.people||[])];if(sim.player&&!sim.menuCamera?.hidePlayer)entities.push({...sim.player,id:sim.player.id||'player',_player:true});/* V8.5: who is in which vehicle, looked up once per frame */const entityIds=new Set(),inVehicle=new Map(),vehicleById=new Map();for(const v of sim.vehicles||[])if(!vehicleById.has(v.id))vehicleById.set(v.id,v);const seated=e=>{if(e.vehicleId==null)return;const list=inVehicle.get(e.vehicleId);if(list)list.push(e);else inVehicle.set(e.vehicleId,[e]);};for(const e of entities){entityIds.add(e.id);seated(e);}
for(const v of sim.vehicles||[]){const occupant=v.seatOccupants?.[0];if(occupant&&occupant!=='player'&&v.driverAppearance&&!entityIds.has(occupant)&&!(inVehicle.get(v.id)||[]).some(e=>v.seatOccupants?.indexOf(e.id)===0||!v.seatOccupants?.includes(e.id)&&(e.seatIndex??e.seat??0)===0)){const seat=root.CityVehicles.getSeatTransform(v,0);const driver={id:occupant,...seat,yaw:v.yaw,appearance:v.driverAppearance,vehicleId:v.id,seatIndex:0,mode:'driver',health:100};/* V21.2: a menu scene's riders are built first */if(String(v.id).startsWith('menu-'))entities.unshift(driver);else entities.push(driver);entityIds.add(occupant);seated(driver);}}const live=new Set();for(const e of entities){if(e.hidden)continue;const id=e.id;live.add(id);let record=this.meshes.people.get(id);const limit=Math.min(e.vehicleId?220:e.beach?120:140,Math.max(160,this.graphics?.distance||4800))/* V8.5: not past about 180 m */,visible=e._player||this.actorInView(e,Math.max(1.25,e.ragdoll?2.8:1.25),limit+40)&&!(e.vehicleId==null&&root.CityInside?.hides(this,e.x||0,e.y||0,e.z||0))/* V11.3: not drawn inside a building whose inside is not built */;if(!visible){if(record){record.mesh.visible=false;record.posed=false;}continue;}const appearance=this.appearance(e),key=appearance?.appearanceKey||appearance?.id||e.appearanceId||'default';let lod=this.personLOD(e,sim,record?.lod);/* V11.6: while the player drives fast, somebody seen for the first time gets a light model (3 to 5 ms to build instead of 15 to 60), and nobody is rebuilt in finer detail until the player slows down */if(fast&&!e._player&&!this.peopleLODCache.has(id+'\0'+key+'\0'+lod)){if(!record||record.key!==key)lod=Math.max(lod,2);else if(lod<record.lod)lod=record.lod;}if(record&&record.key===key&&record.lod!==lod&&!e._player&&!mayBuild()&&!this.peopleLODCache.has(id+'\0'+key+'\0'+lod))lod=record.lod;let motion=null;if(record&&(record.key!==key||record.lod!==lod||record.modelDetail!==(this.modelDetail||5))){if(record.key===key){const rig=record.mesh.userData.rig;motion={};for(const field of['phase','travel','blendSpeed','mode','landTime','lastGrounded','flashTime','lastRecoil'])if(rig&&rig[field]!==undefined)motion[field]=rig[field];}this.dynamic.remove(record.mesh);if(record.key===key&&record.modelDetail===(this.modelDetail||5))this.cachePersonLOD(id,record);else{P.dispose?.(record.mesh);this.clearPersonLODs(id);}this.meshes.people.delete(id);record=null;}if(!record){record=this.takePersonLOD(id,key,lod);if(!record){if(!e._player&&!mayBuild())continue;record={mesh:P.create(appearance,{lod,modelDetail:this.modelDetail||5}),key,lod,modelDetail:this.modelDetail||5};this.peopleModelBuilds++;builtNow++;}const mesh=record.mesh;if(motion)Object.assign(mesh.userData.rig,motion);this.meshes.people.set(id,record);this.dynamic.add(mesh);record.posed=false;}const mesh=record.mesh;mesh.position.set(e.x||0,e.y||0,e.z||0);mesh.rotation.set(0,e.yaw??e.heading??0,0,'YXZ');const rawMode=e.animation?.mode||e.anim?.mode||e.animState||e.pose||((e.health??100)<=0?'dead':e.mode)||'idle',mode=({onFoot:'idle','on-foot':'idle',swimming:'swim',falling:'fall',vaulting:'vault',parachuting:'parachute',panic:'sprint',handsUp:'handsup'})[rawMode]||rawMode,state={...e,...e.animation,...e.anim,mode,crouching:e.crouched||e.crouching,velocityY:e.vy,lookPitch:e.pitch||sim.camera?.pitch||0,reloadProgress:e.reload?e.reloadProgress:null,weapon:e.weapon||sim.weapon?.id||null};/* V21.7: people drawn in full put their feet on the real ground */if(record.lod===0&&e.vehicleId==null&&this.world?.groundHeight){const W=this.world,ry=(e.y||0)+.6;state.groundAt=(x,z)=>W.groundHeight(x,z,ry);}/* V20.0: how far the water stands over this person's feet (or a swimmer's origin), for treading and wading */if(e.vehicleId==null&&(mode==='swim'||e._player||(e.y||0)<1.6)){const wl=this.world.waterHeight?.(e.x||0,e.z||0,sim.time??this.time);if(Number.isFinite(wl))state.waterAbove=wl-(e.y||0);}const vehicle=e.vehicleId==null?undefined:vehicleById.get(e.vehicleId);if(vehicle&&!['entering','exiting'].includes(mode)){/* V18.8: drawn with the bike's extra lean (stand, foot down) */const vud=this.meshes.vehicles.get(vehicle.id)?.mesh?.userData,roll0=vehicle.roll,xroll=vud?.standRoll||0;if(xroll)vehicle.roll=(roll0||0)+xroll;try{const seat=root.CityVehicles.getSeatTransform(vehicle,vehicle.seatOccupants?.includes(e.id)?vehicle.seatOccupants.indexOf(e.id):(e.seatIndex??e.seat??0));if(seat){mesh.position.set(seat.x,seat.y,seat.z);mesh.rotation.set(-vehicle.pitch,vehicle.yaw,-vehicle.roll,'YXZ');state.mode='seated';state.seatPose=seat.pose;state.steer=vehicle.visual?.steer||0;state.bikeLean=vehicle.bikeBalance?.lean||0;state.bikeTuck=vehicle.bikeBalance?.tuck||0;state.bikeSport=root.CityVehicles.definition(vehicle).bikeSport||false;state.bikeTargets=root.CityVehicles.bikeRiderTargets?.(vehicle,e.seatIndex??e.seat??0);/* V21.2: a hand trailing by the road (handDragSide 'L' or 'R') */state.handDrag=vehicle.handDrag||0;state.handDragSide=vehicle.handDragSide||'L';state.carTargets=root.CityVehicles.carRiderTargets?.(vehicle,e.seatIndex??e.seat??0);if(!state.carTargets&&root.CityVehicles.definition(vehicle).kind==='car')state.vehicleGForce={lateral:(vehicle.yawRate||0)*(vehicle.speed||0)/9.81,longitudinal:(vehicle.longitudinalAcceleration||0)/9.81};/* V18.8: stopped, the rider's left foot goes down */if(vud?.footK>.001&&(vehicle.seatOccupants?.includes(e.id)?vehicle.seatOccupants.indexOf(e.id):(e.seatIndex??e.seat??0))===0){const yw=vehicle.yaw||0;state.bikeFoot={k:vud.footK,y:vehicle.y||0,lx:-Math.cos(yw),lz:Math.sin(yw),fx:Math.sin(yw),fz:Math.cos(yw)};}}}finally{if(xroll)vehicle.roll=roll0;}}/* V8.5: far people move every other frame and cast no shadow. V10.9: the further away, the fewer frames a person is re-posed in (every 2nd past 30 m, every 3rd past 60 m), and somebody lying or sitting still more than 8 m away is re-posed five times a second. On the frames in between their bones are left as they are (record.hold, see the render budget). */const eye=this.camera.position,d2=(mesh.position.x-eye.x)**2+(mesh.position.z-eye.z)**2;let animDt=dt+(record.animDt||0);record.animDt=0;record.hold=false;if(record.posed&&!e._player&&!e.ragdoll&&!e.physical){const restKey=mode+'|'+(e.yaw||0)+'|'+(e.x||0)+'|'+(e.z||0),rest=(e.pose==='sunbathe'||e.pose==='sunbatheFront'||e.pose==='sitSand'||e.pose==='lounge')&&!(e.speed>0)&&record.restKey===restKey,every=rest&&d2>64?12:d2>3600?3:d2>900?2:1;record.restKey=restKey;if(every>1){record.animTick=(record.animTick??mesh.id%12)+1;if(record.animTick%every){record.animDt=animDt;animDt=-1;record.hold=e.vehicleId==null;}}}if(animDt>=0){P.animate(mesh,state,sim.time||this.time,animDt);record.posed=true;}mesh.visible=true;const castOn=!!e._player||d2<3025/* V13.6: people cast shadows out to 55 m (40 m before) */;if(record.castOn!==castOn){record.castOn=castOn;mesh.traverse(o=>{if(o.isMesh){if(o.userData.v85Cast===undefined)o.userData.v85Cast=o.castShadow;o.castShadow=castOn&&o.userData.v85Cast;}});}if(e._player){P.setFirstPerson?.(mesh,this.firstPerson);mesh.visible=!sim.casinoView;this.playerMesh=mesh;}}

  for(const[id,r]of this.meshes.people)if(!live.has(id)){this.dynamic.remove(r.mesh);P.dispose?.(r.mesh);this.meshes.people.delete(id);this.clearPersonLODs(id);}

 }

 /* V11.6: one model of every land vehicle and boat (the cars, vans and bikes that drive, park and wait in racks, the boats at the marina and the beach), built while the City loads (about a second) and kept for reuse */
 prewarmVehicles(){const V=root.CityVehicleModels,D=root.CityVehicles;if(!V||!D?.definitions)return;/* V16.2: also the detail the game itself will use (the menu shows everything at full detail, so the game's own cars were all built in its first seconds: the freeze on first entering Sandbox) */let game=null;try{const g=this.graphicsValues;game=g?root.CityGraphics.resolve(g).modelDetail:null;}catch(_){}const pool=this.vehiclePool??=new Map(),levels=[...new Set([game,this.modelDetail||5].filter(n=>Number.isInteger(n)&&n>=1&&n<=5))];this.vehiclePoolMd=this.modelDetail||5;const types=D.definitions.filter(d=>d.category==='land'||d.category==='boat').map(d=>d.id);for(const md of levels)for(const type of types){const key=type+'|'+md+'|{}';if(pool.get(key)?.length)continue;try{const mesh=V.create(type,{},{modelDetail:md});mesh.visible=false;const r={mesh,type,modelDetail:md,details:[],poolKey:key};mesh.traverse(part=>{if(part.userData.cityDetail!==undefined)r.details.push(part);});pool.set(key,[r]);}catch(e){}}}
 syncVehicles(sim,dt){const V=root.CityVehicleModels;if(!V)return;const live=new Set();/* V11.6: building a vehicle model takes 10 to 50 ms, which froze the picture whenever cars came into view while driving. Models of vehicles that leave are kept (undamaged ones, a few of each kind) and reused by the next vehicle of the same kind with its own paint; at most one new model is built a frame (the player's own vehicle always), the others appear a frame or two later; the common traffic cars are built while the City loads. */let builds=0;const md=this.modelDetail||5,pool=this.vehiclePool??=new Map();if(this.vehiclePoolMd!==md){for(const list of pool.values())for(const q of list)V.dispose?.(q.mesh);pool.clear();this.vehiclePoolMd=md;}/* only what changes a model's shape or look picks it (zeros, paint and engine or grip upgrades do not) */const poolKey=(type,c)=>{const k={};for(const f of['spoiler','wheelStyle','trim','wheelColor','powerPack','speedDongle','wrap','livery','decal'])if(c?.[f])k[f]=c[f];return type+'|'+md+'|'+JSON.stringify(k);};for(const e of sim.vehicles||[]){live.add(e.id);let r=this.meshes.vehicles.get(e.id);const visible=e.id===sim.player?.vehicleId||this.actorInView(e,Math.max(2,Math.hypot(e.length||4,e.width||2,e.height||1.5)*.55),/* V13.1: the dealerships' delivery trucks are only drawn within 380 m (a whole yard of them a kilometre off cost 200 draw calls) */e.fleet?380:/* V22.1: vehicles are drawn within a distance that follows the preset (they were drawn out to the whole view distance) */Math.min((this.graphics?.distance||4800)+80,({low:170,medium:230,high:300,ultra:380,expert:420,insane:460})[this.graphics?.id]||300));if(!visible){if(r)r.mesh.visible=false;continue;}if(r&&(r.type!==e.typeId||r.modelDetail!==(this.modelDetail||5))){this.dynamic.remove(r.mesh);V.dispose?.(r.mesh);this.meshes.vehicles.delete(e.id);r=null;}if(!r){const type=e.typeId||e.type||'pebble',cust=e.customization||{paint:e.color||e.paint},key=poolKey(type,cust),spare=pool.get(key)?.pop();if(spare){r=spare;r.mesh.userData.customization={...cust};r.mesh.userData.dent=undefined;r.mesh.visible=true;}else{if(builds>=1&&e.id!==sim.player?.vehicleId&&!(this.warmBurst>0))continue;builds++;const mesh=V.create(type,cust,{modelDetail:md});r={mesh,type:e.typeId,modelDetail:md,details:[],poolKey:key};mesh.traverse(part=>{if(part.userData.cityDetail!==undefined)r.details.push(part);});}this.meshes.vehicles.set(e.id,r);this.dynamic.add(r.mesh);}r.lastVehicle=e;const m=r.mesh;m.visible=true;m.position.set(e.x||0,e.y||0,e.z||0);m.rotation.set(e.pitch||0,e.yaw||0,e.roll||0,'YXZ');if(V.animate)V.animate(m,e,sim.time||this.time,dt);else if(V.update)V.update(m,e,dt,{lights:e.lights??e.headlights??(sim.dayTime<.24||sim.dayTime>.78)});this.breakup?.sync(m,e,{effects:sim.settings?.effects!==false});if(r.detailLevel!==this.graphics?.materialDetail){r.detailLevel=this.graphics?.materialDetail;for(const part of r.details)part.visible=part.userData.cityDetail<=(r.detailLevel||0);}}

  for(const[id,r]of this.meshes.vehicles)if(!live.has(id)){this.dynamic.remove(r.mesh);this.meshes.vehicles.delete(id);/* V11.6: an undamaged model is kept for the next vehicle of its kind */const e=r.lastVehicle,clean=!!e&&!e.destroyed&&e.health>=e.maxHealth&&!Object.values(e.damage||{}).some(n=>n>0)&&!Object.values(e.componentDamage||{}).some(n=>n>0)&&r.modelDetail===md&&!!r.poolKey;let total=0;for(const list of pool.values())total+=list.length;const list=clean?(pool.get(r.poolKey)||(pool.set(r.poolKey,[]),pool.get(r.poolKey))):null;if(list&&list.length<4&&total<72){r.mesh.visible=false;r.lastVehicle=null;list.push(r);}else V.dispose?.(r.mesh);}

 }

 syncPickups(sim){const T=this.T,live=new Set();for(const p of sim.pickups||sim.drops||[]){if(p.claimed)continue;live.add(p.id);let m=this.meshes.pickups.get(p.id);if(!m){m=new T.Group();const cash=new T.Mesh(new T.BoxGeometry(.32,.12,.22),this.material('#829876'));cash.castShadow=true;m.add(cash);const band=new T.Mesh(new T.BoxGeometry(.075,.125,.23),this.material('#e2cc92'));m.add(band);this.dynamic.add(m);this.meshes.pickups.set(p.id,m);}m.position.set(p.x,p.y+.12+Math.abs(Math.sin((p.age||0)*9))*.18*Math.exp(-(p.age||0)*2),p.z);m.rotation.y=this.time*.5;}for(const[id,m]of this.meshes.pickups)if(!live.has(id)){this.dynamic.remove(m);m.traverse(n=>n.geometry?.dispose());this.meshes.pickups.delete(id);}}

 updateSwimmingCamera(sim,dt){

  const T=this.T,p=sim.player,c=sim.camera,water=this.world.waterHeight(p.x,p.z,sim.time),yaw=c.yaw,pitch=C(c.pitch,-1.15,1.15),under=p.y+.9<water;

  this.firstPerson=['first','first-person','cockpit',2].includes(c.mode)/* V8.6: not the hood camera */;

  /* V14.6: the camera follows the swimmer's bobbing on the waves smoothly */this.swimY=Number.isFinite(this.swimY)&&Math.abs(this.swimY-p.y)<1.5?this.swimY+(p.y-this.swimY)*(1-Math.exp(-(dt||0)*6)):p.y;
  const pivot=new T.Vector3(p.x,this.swimY+(this.firstPerson?.86:.72),p.z),forward=new T.Vector3(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch));

  if(this.firstPerson)this.camera.position.copy(pivot);else{

   const distance=under?2.6:4.0,desired=pivot.clone().addScaledVector(forward,-distance);desired.x+=Math.cos(yaw)*.24;desired.z-=Math.sin(yaw)*.24;desired.y=pivot.y+(under?.35:1.0)-Math.sin(pitch)*distance*.35;

   desired.y=under?Math.min(desired.y,water-.18):Math.max(desired.y,water+.3);

   const offset=desired.clone().sub(pivot),length=offset.length(),hit=this.world.raycast(pivot,offset,length,.18);if(hit)desired.copy(pivot).add(offset.normalize().multiplyScalar(Math.max(.15,hit.distance-.2)));

   this.camera.position.lerp(desired,1-Math.exp(-dt*12));

  }

  this.camera.position.y=Math.max(this.camera.position.y,this.world.terrainHeight(this.camera.position.x,this.camera.position.z)+.2);

  // Keep the camera with the diver rather than orbiting several metres above

  // the surface when looking down. The waterline is decided by actual depth.

  if(under)this.camera.position.y=Math.min(this.camera.position.y,water-.12);

  this.target.copy(pivot).addScaledVector(forward,4);this.camera.lookAt(this.target);

  const fov=projectionFov(sim.settings?.fov||68);if(this.camera.fov!==fov){this.camera.fov=fov;this.camera.updateProjectionMatrix();}

  this.sun.position.set(p.x-180,390,p.z-210);this.sun.target.position.copy(pivot);

 }

 updatePhoneCamera(sim,dt){

  const T=this.T,p=sim.player,yaw=p.yaw||0,right=new T.Vector3(Math.cos(yaw),0,-Math.sin(yaw)),forward=new T.Vector3(Math.sin(yaw),0,Math.cos(yaw));

  this.firstPerson=false;

  const pivot=new T.Vector3(p.x,p.y+1.28,p.z),desired=pivot.clone().addScaledVector(right,1.7).addScaledVector(forward,2.55);desired.y+=.42;

  const direction=desired.clone().sub(pivot),distance=direction.length(),hit=this.world.raycast(pivot,direction,distance,.18);

  if(hit)desired.copy(pivot).add(direction.normalize().multiplyScalar(Math.max(.55,hit.distance-.2)));

  desired.y=Math.max(desired.y,this.world.terrainHeight(desired.x,desired.z)+.3);

  this.camera.position.lerp(desired,1-Math.exp(-dt*10));this.target.copy(pivot);

  // Leave the head and held phone above the device UI on narrow portrait screens.

  if(this.canvas.clientWidth<560&&this.canvas.clientHeight>this.canvas.clientWidth)this.target.y-=1.25;

  this.camera.lookAt(this.target);

  const fov=projectionFov(sim.settings?.fov||68);if(this.camera.fov!==fov){this.camera.fov=fov;this.camera.updateProjectionMatrix();}

  this.sun.position.set(p.x-180,390,p.z-210);this.sun.target.position.copy(pivot);

 }

 /* V5.7: while a delivered order is eaten the view comes round to the front of the player, so the bag, the gunk
  * and the face can be seen. The side is picked once: the first direction with room, starting a little to one side
  * of straight ahead of where the player will be facing once they have turned round with the bag. */
 updateToiletCamera(sim,dt){/* V11.3: sitting on a toilet, a fixed view from in front of the player and a little to one side, from the first spot no wall hides (or the clearest one, pulled in short of the wall) */const T=this.T,p=sim.player,t=p.toilet;if(!t)return false;let cam=this.toiletCamera;if(!cam||cam.id!==t.id||cam.x!==t.x||cam.z!==t.z)cam=this.toiletCamera={id:t.id,x:t.x,z:t.z,side:null,room:2.3,snap:true};
  const face=Math.atan2(t.fx,t.fz),py=p.y||0,h=t.h||.42,pivot=new T.Vector3(p.x+t.fx*.3,py+h+.55,p.z+t.fz*.3)/* in front of the chest, clear of the cistern behind */,rise=.28;
  if(cam.side===null){let best=.45,room=-1;for(const a of[.45,-.45,.3,-.3,.6,-.6,.15,-.15,0,.8,-.8]){const dir=new T.Vector3(Math.sin(face+a),rise,Math.cos(face+a)).normalize(),hit=this.world.raycast(pivot,dir,2.1,.1),free=hit?hit.distance:2.1;if(free>=1.9){best=a;room=free;break;}if(free>room+.05){room=free;best=a;}}cam.side=best;cam.room=room;}
  const dist=Math.max(.45,Math.min(1.75,cam.room-.2)),ang=face+cam.side,desired=pivot.clone().addScaledVector(new T.Vector3(Math.sin(ang),rise,Math.cos(ang)).normalize(),dist);
  this.firstPerson=false;if(cam.snap){this.camera.position.copy(desired);cam.snap=false;}else this.camera.position.lerp(desired,1-Math.exp(-dt*6));
  this.target.set(p.x+t.fx*.15,py+h+.35,p.z+t.fz*.15);this.camera.lookAt(this.target);return true;}
 updateFeastCamera(sim,dt){const T=this.T,p=sim.player,A=p.feastAt;if(!A)return false;const q=p.feastT||0,py=p.y||0;let cam=this.feastCamera;if(!cam||cam.at!==A)cam=this.feastCamera={at:A,side:null,room:3.2};
  const face=A.yaw+Math.PI,pivot=new T.Vector3(A.x,py+1.36,A.z);
  if(cam.side===null){let best=0,room=-1;for(const a of[.4,-.4,.9,-.9,0,1.4,-1.4,2,-2]){const dir=new T.Vector3(Math.sin(face+a),.1,Math.cos(face+a)).normalize(),hit=this.world.raycast(pivot,dir,3.2,.25),free=hit?hit.distance:3.2;if(free>=2.9){best=a;room=free;break;}if(free>room){room=free;best=a;}}cam.side=best;cam.room=room;}
  const dist=Math.max(.9,Math.min(2.05,cam.room-.35)),ang=face+cam.side,desired=new T.Vector3(A.x+Math.sin(ang)*dist,py+1.5,A.z+Math.cos(ang)*dist);desired.y=Math.max(desired.y,this.world.terrainHeight(desired.x,desired.z)+.3);
  this.firstPerson=false;this.camera.position.lerp(desired,1-Math.exp(-dt*(q>0?5:3.2)));
  const u=root.CityPeopleModels?.feastStage?.(q)??q,down=Math.min(1,Math.max(0,u/.09))*(1-Math.min(1,Math.max(0,(u-.11)/.1))),look=new T.Vector3(p.x,py+1.3-.45*down,p.z);this.target.lerp(look,1-Math.exp(-dt*8));this.camera.lookAt(this.target);
  /* the view closes in a little while the food is eaten, and opens out again at the end */cam.blend=(cam.blend||0)+((q<.965?1:0)-(cam.blend||0))*(1-Math.exp(-dt*4));const wide=projectionFov(sim.settings?.fov||68),fov=wide+(Math.min(wide,projectionFov(46))-wide)*cam.blend;if(this.camera.fov!==fov){this.camera.fov=fov;this.camera.updateProjectionMatrix();}this.sun.position.set(p.x-180,390,p.z-210);this.sun.target.position.copy(pivot);return true;}
 updateCamera(sim,dt){this.camera.up.set(0,1,0);/* V12.4: a view may ask to see further (the drone high up); every other view keeps the city's own distance */if(this.baseFar==null)this.baseFar=this.camera.far;{const f=sim.menuCamera?.far||this.baseFar;if(this.camera.far!==f){this.camera.far=f;this.camera.updateProjectionMatrix();}}if(this.workshopCameraOffset&&sim.menuCamera?.kind!=='workshop'){this.camera.clearViewOffset();this.workshopCameraOffset=false;}if(sim.casinoView&&!sim.menuCamera&&this.casinoModel?.focus(sim))return;if(sim.menuCamera){const c=sim.menuCamera;this.firstPerson=false;this.camera.position.set(c.position.x,c.position.y,c.position.z);this.target.set(c.target.x,c.target.y,c.target.z);/* V12.0: a view may bring its own up direction (the drone's, upside down in a flip) */if(c.up)this.camera.up.set(c.up.x,c.up.y,c.up.z);this.camera.lookAt(this.target);if(this.camera.fov!==c.fov){this.camera.fov=c.fov;this.camera.updateProjectionMatrix();}if(c.kind==='workshop'){const w=this.canvas.clientWidth||1280,h=this.canvas.clientHeight||720;this.camera.setViewOffset(w,h,w*(c.framing?.x||0),h*(c.framing?.y||0),w,h);this.workshopCameraOffset=true;}if(c.kind==='interior')this.camera.setViewOffset(this.canvas.clientWidth||1280,this.canvas.clientHeight||720,-(this.canvas.clientWidth||1280)*.17,0,this.canvas.clientWidth||1280,this.canvas.clientHeight||720);this.sun.position.set(c.target.x-180,390,c.target.z-210);this.sun.target.position.copy(this.target);return;}const T=this.T,p=sim.player||this.world.spawn,c=sim.camera||{},v=(sim.vehicles||[]).find(v=>v.id===p.vehicleId),mode=p.ragdoll?'third':c.mode??p.cameraMode??0;if(p.feastT!==undefined&&!v&&!p.ragdoll&&this.updateFeastCamera(sim,dt))return;if(p.toilet&&!v&&!p.ragdoll&&this.updateToiletCamera(sim,dt))return;if(sim.phoneCameraActive&&!v){this.firstPerson=true;const yaw=sim.camera.yaw,pitch=sim.camera.pitch;this.camera.position.set(p.x,p.y+1.58,p.z);this.target.set(p.x+Math.sin(yaw)*Math.cos(pitch),p.y+1.58+Math.sin(pitch),p.z+Math.cos(yaw)*Math.cos(pitch));this.camera.lookAt(this.target);const fov=60/(sim.phoneZoom||1);if(this.camera.fov!==fov){this.camera.fov=fov;this.camera.updateProjectionMatrix();}return;}if(sim.phoneOpen&&!v&&!(mode===2||mode==='first'||mode==='first-person')){if((p.speed||0)>.35)this.phoneWalkUntil=this.time+1.1;if(!(this.time<this.phoneWalkUntil)){this.updatePhoneCamera(sim,dt);return;}}if(p.mode==='swimming'&&!v){this.updateSwimmingCamera(sim,dt);return;}this.firstPerson=(p.aiming&&p.weapon==='horizon')||mode===2||mode==='first'||mode==='first-person'||mode==='cockpit'||mode==='hood';const yaw=c.yaw??p.cameraYaw??p.yaw??0,pitch=C(c.pitch??p.cameraPitch??.1,-1.15,1.15),aim=p.aiming||c.aiming;let pivot=new T.Vector3(p.x||0,(p.y||0)+(p.crouching||p.crouched?1.05:1.5)+(this.firstPerson?.25:0),p.z||0),dist=mode===1||mode==='far'?10:mode==='near'?3.5:5.2;if(aim)dist=3.1;if(v){pivot.set(v.x,v.y+Math.max(1.2,(v.height||1.5)*.75),v.z);dist=Math.max(7,(v.length||4)*1.5)+(Math.abs(v.speed||0)*.035);const socket=root.CityVehicles?.byId[v.typeId]?.cameraSockets?.[mode==='hood'?'hood':'cockpit'];if(this.firstPerson&&socket&&root.CityVehicles?.worldPoint){const socketWorld=root.CityVehicles.worldPoint(v,socket);pivot.set(socketWorld.x,socketWorld.y,socketWorld.z);}}

  if(this.firstPerson&&v){/* V3.6: in first person the view is fixed to the vehicle, so it pitches and rolls with it. */const tilt=new T.Quaternion().setFromEuler(new T.Euler(-(v.pitch||0),v.yaw||0,-(v.roll||0),'YXZ')),turn=yaw-(v.yaw||0),look=new T.Vector3(Math.sin(turn)*Math.cos(pitch),Math.sin(pitch),Math.cos(turn)*Math.cos(pitch)).applyQuaternion(tilt);this.camera.position.copy(pivot);this.target.copy(pivot).addScaledVector(look,20);this.camera.up.set(0,1,0).applyQuaternion(tilt);}else if(this.firstPerson){this.camera.position.copy(pivot);this.target.set(pivot.x+Math.sin(yaw)*Math.cos(pitch)*20,pivot.y+Math.sin(pitch)*20,pivot.z+Math.cos(yaw)*Math.cos(pitch)*20);}else{const shoulder=(c.shoulder??1)*(aim?.64:.3),offset=new T.Vector3(-Math.sin(yaw)*Math.cos(pitch)*dist+Math.cos(yaw)*shoulder,2-Math.sin(pitch)*dist,-Math.cos(yaw)*Math.cos(pitch)*dist-Math.sin(yaw)*shoulder),desired=pivot.clone().add(offset),dir=desired.clone().sub(pivot),max=dir.length(),hit=this.world.raycast(pivot,dir,max,.22),/* V22.5 */carHit=cameraCarHit(sim?.vehicles,pivot,dir,max,v?.id),nearest=Math.min(hit?hit.distance:Infinity,carHit),allowed=Number.isFinite(nearest)?Math.max(.45,nearest-.3):max;this.cameraDistance=allowed<this.cameraDistance?allowed:this.cameraDistance+(allowed-this.cameraDistance)*(1-Math.exp(-dt*4));dir.normalize().multiplyScalar(Math.min(max,this.cameraDistance));desired.copy(pivot).add(dir);desired.y=Math.max(desired.y,this.world.terrainHeight(desired.x,desired.z)+.3);this.camera.position.lerp(desired,1-Math.exp(-dt*14));const smoothed=this.camera.position.clone().sub(pivot),smoothLength=smoothed.length(),smoothHit=this.world.raycast(pivot,smoothed,smoothLength,.22),/* V22.5 */smoothCar=cameraCarHit(sim?.vehicles,pivot,smoothed,smoothLength,v?.id),smoothNear=Math.min(smoothHit?smoothHit.distance:Infinity,smoothCar);if(smoothNear<smoothLength)this.camera.position.copy(pivot).add(smoothed.normalize().multiplyScalar(Math.max(.025,smoothNear-.04)));this.target.copy(pivot).add(new T.Vector3(Math.sin(yaw)*4,Math.sin(pitch)*4,Math.cos(yaw)*4));}

  const settings=sim.settings||{},motion=settings.reducedMotion?0:1;if(this.firstPerson&&!v&&motion){const bob=(settings.bob??.25)*C(p.speed||0,0,7)*.005*Math.sin(this.time*11);this.camera.position.y+=bob;this.target.y+=bob;}if(motion&&(settings.shake??.35)>0){const strength=C(p.recoil||0,0,1)*(settings.shake??.35)*.022;this.camera.position.x+=Math.sin(this.time*71)*strength;this.camera.position.y+=Math.cos(this.time*57)*strength;}/* V14.6: a car plunging into deep water shakes the camera a little (city-water-fx.js sets waterShake) */{const ws=this.waterShake||0;if(motion&&ws>.01&&(settings.shake??.35)>0){const k=ws*(settings.shake??.35)*.12;this.camera.position.x+=Math.sin(this.time*43)*k;this.camera.position.y+=Math.sin(this.time*37+1.3)*k*.8;this.camera.position.z+=Math.cos(this.time*51)*k;}}this.camera.lookAt(this.target);const scoped=aim&&p.weapon==='horizon';const fov=scoped?projectionFov(settings.fov||68)/C(sim.camera.scopeZoom||3,2,12):projectionFov(settings.fov||settings.fieldOfView||68)*(aim?.86:1);if(this.camera.fov!==fov){this.camera.fov=fov;this.camera.updateProjectionMatrix();}this.sun.position.set(pivot.x-180,390,pivot.z-210);this.sun.target.position.copy(pivot);

 }

 atmosphere(sim,dt){const viewValues=this.menuGraphics||this.graphicsValues;const time=sim.dayTime??sim.worldTime??(sim.timeOfDay??.5),hour=time<=1?time*24:time>24?(time/90)%24:time,daylight=C(Math.sin((hour-6)/24*Math.PI*2)*.7+.45,.08,1),dusk=1-Math.abs(daylight-.42)*2;this.hemi.intensity=.5+daylight*1.65;this.sun.intensity=.14+daylight*2.7;const color=new this.T.Color('#102a41').lerp(new this.T.Color('#a9d0db'),daylight);const duskIn=C((hour-16)/1.2,0,1),duskOut=C((20-hour)/1.2,0,1);color.lerp(new this.T.Color('#d1a88c'),C(dusk,0,.32)*duskIn*duskIn*(3-2*duskIn)*duskOut*duskOut*(3-2*duskOut));this.scene.background.copy(color);this.scene.fog.color.copy(color);this.water.material.color.copy(new this.T.Color('#0e2f4d').lerp(new this.T.Color('#1a5a82'),daylight));this.renderer.toneMappingExposure=(sim.settings?.brightness||1)*(1+daylight*.08);

  const cameraWater=this.world.waterHeight(this.camera.position.x,this.camera.position.z,this.time);this.underwater=Number.isFinite(cameraWater)&&this.camera.position.y<cameraWater-.04&&this.camera.position.y>this.world.terrainHeight(this.camera.position.x,this.camera.position.z);const altitude=viewValues?Math.max(0,(sim.player?.y||0)-this.world.groundHeight(sim.player?.x||0,sim.player?.z||0)):0;/* V14.6: going under (and coming up) eases in over a moment instead of switching at once */this.underBlend=(this.underBlend||0)+((this.underwater?1:0)-(this.underBlend||0))*(1-Math.exp(-(dt||0)*7));if(Math.abs(this.underBlend-(this.underwater?1:0))<.01)this.underBlend=this.underwater?1:0;/* V20.0 */try{root.CityUnderwater?.update(this,sim,dt||0);}catch(_){}const ub=this.underBlend,fogMix=(a,b)=>Math.exp(Math.log(a)*(1-ub)+Math.log(b)*ub);this.scene.fog.near=fogMix(viewValues?Math.max(1,viewValues.distance*.65+altitude):650,1.8);this.scene.fog.far=fogMix(viewValues?viewValues.distance+128+altitude:3100,46);if(viewValues){const far=Math.max(600,viewValues.distance+400+altitude);if(Math.abs(this.camera.far-far)>2){this.camera.far=far;this.camera.updateProjectionMatrix();}}this.water.material.opacity=.94-.22*ub;if(ub>0){const blue=new this.T.Color('#164857').multiplyScalar(.75+daylight*.25);if(this.scene.background?.isColor)this.scene.background.lerp(blue,ub);this.scene.fog.color.lerp(blue,ub);this.hemi.intensity+=(.85-this.hemi.intensity)*ub;this.sun.intensity*=1-.45*ub;}

  if(this.graphics?.lighting==='ambient'){this.hemi.intensity=1.3+daylight*1.4;this.fill.intensity=.25;}else this.fill.intensity=.15;
  const raining=sim.weather==='rain'||sim.weather==='light-rain';this.wetness+=( (raining?1:0)-this.wetness)*(1-Math.exp(-dt*.6));

  for(const[key,m]of this.materials){if(m.userData.windUniform)m.userData.windUniform.value=this.time;if(key.startsWith('#414e54:')){m.roughness=(m.userData.dryRoughness??.88)-this.wetness*.25;m.color.set(m.userData.dryColor||'#414e54').multiplyScalar(1-this.wetness*.12);}}

  for(const[key,m]of this.materials)if(key.endsWith(':glow'))m.emissiveIntensity=.15+(1-daylight)*1.7;

  root.CityBeach?.update(this,this.time);root.CityRecreation?.update?.(this);root.CityWater?.update(this,this.time);root.CityParking?.draw(this);/* V20.4 */root.CityStreetLamps?.draw(this,sim,dt);/* V9.2 */root.CityApartmentsLook?.draw(this);/* V9.5 */root.CityHouseLook?.draw(this);/* V15.3 */root.CityVillaLook?.draw(this);/* V10.3 */root.CityShelterLook?.draw(this);/* V22.7 */root.CityMotelLook?.draw(this,sim);/* V16.1 */root.CityShopsLook?.draw(this);/* V13.1: the dealerships' displays, trailers, straps and truck logos */root.CityDealersLook?.draw(this,sim);/* V17.5: the banks' doors, signs and lights */root.CityBanksLook?.draw(this,sim);/* V17.8: the police stations' doors, lights and signs */root.CityPoliceLook?.draw(this,sim);/* V18.3: the alleys' lamps */root.CityPoopAlleysLook?.draw(this,sim);/* V17.7: the robbery panel, the vault cash, the drawers' EMPTY signs, the sounds */root.CityBankRobLook?.draw(this,sim);/* V13.2: the hangars, their doors and plaques */root.CityHangarsLook?.draw(this,sim);root.CityApartmentsRooms?.update(this);/* V11.3 */root.CityInside?.update(this,sim);root.CityGuardrails?.draw(this);root.CityDelivery?.draw(this);root.CitySixSeven?.draw(this);root.CityDiningPlay?.draw(this);/* V9.6 */root.CityDiningOnline?.draw(this);/* V20.2: the fine patch of sea round the camera (swells) */try{root.CitySea?.update(this,sim);}catch(_){}/* V14.6: splashes, spray and ripples */root.CityWaterFx?.draw(this,sim,dt);if(this.time-this.waterLast>(this.menuPresentation?.18:viewValues?.detail==='low'?.3:.12)){const a=this.water.geometry.attributes.position;/* V20.2 */if(root.CitySea)root.CitySea.far(this,a);else{for(let i=0;i<a.count;i++)a.setY(i,.08*Math.sin(a.getX(i)*.025+this.time*.7)+.055*Math.sin(a.getZ(i)*.032-this.time*.5));a.needsUpdate=true;}this.waterLast=this.time;}

  const p=sim.player||this.world.spawn,interior=this.world.interiorAt(p.x,p.z,p.y);this.rain.visible=this.wetness>.015&&!interior;this.rain.material.opacity=.5*this.wetness;if(this.rain.visible){this.rain.position.set(p.x,p.y,p.z);const a=this.rain.geometry.attributes.position;for(let i=0;i<Math.min(a.count,this.rain.geometry.drawRange.count);i++){let y=a.getY(i)-dt*18;if(y<0)y+=35;a.setY(i,y);}a.needsUpdate=true;}

 }

 render(sim={},dt=1/60){if(this.disposed)return;this.time=sim.time??this.time+dt;this.applySettings(sim.settings||{});this.endPreview();const p=sim.dronePosition||sim.player||this.world.spawn;this.updateCamera(sim,dt);const currentVisibility=this.visibility?.stages.enabled;if(currentVisibility){this.atmosphere(sim,dt);this.updateSignals(sim);}this.updateViewFrustum();this.stream(p,p.speed||0);this.cullStatic(p);this.syncVehicles(sim,dt);if(this.breakup){const elapsed=this.breakupTime===null?0:Math.max(0,this.time-this.breakupTime);this.breakup.update(elapsed);this.breakup.group.visible=true;this.breakupTime=this.time;}this.syncPeople(sim,dt);root.CityDiningPlay?.pose(this,sim,dt);/* V22.8: the bartender at work and your drink */root.CityBarCounter?.pose(this,sim,dt);/* V18.3: what the poop suppliers hold, the thumb-drive install */root.CityPoopTalk?.pose(this,sim,dt);/* V18.4: a carried poop box and its stink trail; the paper menu */root.CityPoopCarry?.pose(this,sim,dt);root.CityPoopShop?.frame(this,sim,dt);/* V18.5: car trunks (the screen, reaching in; alone the trunks' own step) */root.CityPoopTrunkUI?.frame(this,sim,dt);/* V18.6: the box-for-cash handoff with a Dark Web buyer, and what buyers say */root.CityPoopDeals?.pose(this,sim,dt);/* V18.7: what people say about stink trails, thieves grabbing, flushes heard from buyers' houses */root.CityPoopStreet?.pose(this,sim,dt);/* V18.8: helmets on everyone riding a bike, tossed ones bouncing */root.CityHelmets?.pose(this,sim,dt);/* V10.6: other players' drones, and a drone that was put away coming down to land */root.CityDrone.update(this,sim,dt);this.goreRenderer?.sync(sim);this.syncPickups(sim);this.syncBreakables(p);for(const display of this.shopDisplays||[])display.visible=Math.hypot(display.position.x-p.x,display.position.z-p.z)<100;this.syncEffects(sim);this.syncBlood(sim,dt);this.syncTireSmoke(sim);this.syncCasings(sim,dt);this.updateObjective(sim);this.updatePhysicalDebug(sim);if(!currentVisibility)this.atmosphere(sim,dt);this.casinoModel?.update(sim);if(!currentVisibility)this.updateSignals(sim);root.CityWorkshop?.updateRender(this);const doorEye=this.camera.position;for(const d of this.world.doors){const m=this.doorMeshes.get(d.id);/* V8.5: a door far away is not drawn or moved */if(m&&Number.isFinite(d.x)&&Number.isFinite(d.z)){const far=Math.abs(d.x-doorEye.x)>240||Math.abs(d.z-doorEye.z)>240;if(m.visible===far)m.visible=!far;if(far)continue;}if(m?.userData.swingDoor){/* a push door that an old save left shut is opened again unless it is locked */if(d.open===false&&!d.locked)this.world.setDoorOpen(d.id,true);root.CityDoors.pose(m,d,sim,dt);}else if(m&&!root.CityArchitectureModels?.updateDoor(m,d,dt))m.rotation.y+=( (d.open?-Math.PI/2:0)-m.rotation.y)*(1-Math.exp(-dt*9));}root.CityDoors?.hands(sim,dt);root.CityGround?.update(this,dt);root.CityOcclusion?.update(this);this.renderer.render(this.scene,this.camera);}

 syncEffects(sim){/* V17.3: sticky bomb beeps and the touch Detonate button */window.CitySticky?.frame?.(sim);const T=this.T,live=new Set(),visualEffects=(sim.settings?.effects===false?[]:(sim.effects||[]).filter(e=>e.type!=='blood')).slice(-(this.graphics?.effectCap||32));visualEffects.push(...(sim.projectiles||[]).map(p=>({...p,_projectile:true})));for(const e of visualEffects){live.add(e.id);let m=this.effects.get(e.id);const explosion=e.type==='explosion',age=e.age||0,life=e.life||.4;if(!m){m=new T.Group();if(e.type==='tracer'&&e.end){const geometry=new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3(e.end.x-e.x,e.end.y-e.y,e.end.z-e.z)]);m.add(new T.Line(geometry,new T.LineBasicMaterial({color:'#e6c98c',transparent:true,opacity:.7})));m.userData.tracer=true;}else if(e._projectile&&e.type==='sticky'&&window.CitySticky){/* V17.3 */m.add(CitySticky.model(T));m.userData.projectile=true;m.userData.sticky=true;}else if(e._projectile){m.add(new T.Mesh(this.geometry(e.type==='rocket'?'cylinder':'sphere'),this.material(e.type==='rocket'?'#ba9365':'#7f8a63','metal')));m.children[0].scale.set(e.type==='rocket'?.13:.23,e.type==='rocket'?.65:.23,e.type==='rocket'?.13:.23);m.userData.projectile=true;}else for(let i=0;i<(explosion?(this.graphics?.particles||5):Math.max(1,Math.ceil((this.graphics?.particles||5)/3)));i++){const part=new T.Mesh(this.geometry(e.type==='sparks'?'box':'sphere'),new T.MeshBasicMaterial({color:explosion?'#e6ae5c':e.material==='metal'?'#e8cf8c':e.material==='water'?'#a1cbd1':'#b8b49c',transparent:true,opacity:1,depthWrite:false}));part.userData.phase=i*2.399;m.add(part);}/* V17.3: flash, fireball, smoke, sparks and debris */if(explosion&&window.CitySticky)CitySticky.blast(T,m);this.effects.set(e.id,m);this.dynamic.add(m);}m.position.set(e.x,e.y,e.z);if(m.userData.sticky){CitySticky.pose(m,e,T);continue;}if(m.userData.projectile){m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(e.vx,e.vy,e.vz).normalize());continue;}if(m.userData.tracer){m.children[0].material.opacity=C(1-age/life,0,1)*.7;continue;}for(let i=0;i<m.children.length;i++){const p=m.children[i];if(p.userData.fx)continue;const a=p.userData.phase,r=age*(explosion?6:2);if(e.type==='sparks'){const vx=Math.cos(a)*2+(e.velocity?.x||0)*.12,vz=Math.sin(a)*2+(e.velocity?.z||0)*.12,vy=.9+(i%3)*.35;p.position.set(vx*age,Math.abs(vy*age-4.9*age*age),vz*age);p.scale.set(.012,.012,.14);p.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3(vx,vy-9.8*age,vz).normalize());p.material.opacity=C(1-age/life,0,1);continue;}p.position.set(Math.cos(a)*r,age*(explosion?4:1.4)+(i%3)*.1,Math.sin(a)*r);p.scale.setScalar(explosion?.4+age*2.3:.025+age*.1);p.material.opacity=C(1-age/life,0,1);if(explosion&&age>life*.2)p.material.color.set('#74796e');}if(m.userData.blast)CitySticky.blastStep(m,age,life,this.camera);if(e.normal&&!explosion)m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(e.normal.x,e.normal.y,e.normal.z).normalize());}for(const[id,m]of this.effects)if(!live.has(id)){this.dynamic.remove(m);if(!m.userData.projectile)m.children.forEach(p=>p.material.dispose());if(m.userData.tracer)m.children[0].geometry.dispose();this.effects.delete(id);}

  const targets=new Set();for(const e of sim.targets||[]){if(e.destroyed)continue;targets.add(e.id);let m=this.targets.get(e.id);if(!m){m=new T.Group();const plate=new T.Mesh(new T.CylinderGeometry(.5,.5,.07,20),this.material('#d6ad78'));plate.rotation.x=Math.PI/2;plate.position.y=1.3;m.add(plate);const bull=new T.Mesh(new T.CylinderGeometry(.19,.19,.08,18),this.material('#a35645'));bull.rotation.x=Math.PI/2;bull.position.set(0,1.3,.015);m.add(bull);const stand=new T.Mesh(new T.BoxGeometry(.1,1.15,.1),this.material('#5c7876'));stand.position.y=.58;m.add(stand);this.targets.set(e.id,m);this.dynamic.add(m);}m.position.set(e.x,e.y-1.3,e.z);m.rotation.y=e.yaw||0;}for(const[id,m]of this.targets)if(!targets.has(id)){this.dynamic.remove(m);m.traverse(o=>o.geometry?.dispose());this.targets.delete(id);}

 }

 buildStreetSigns(){

  const T=this.T,b=this.batch();this.streetSignMeshes=[];const posts=new Set();/* V19.0: sign rims - the box's first four groups are its edges (+x, -x, +y, -y); its two big faces are left out */const rimGeo=new T.BoxGeometry(4.8,.6,.116);
  /* V19.9: two names on one post stand one above the other (they crossed by 10 cm), and the post runs up inside each board, between its two faces 11.6 cm apart (it showed through the middle of the name) */const stack=new Map(),lift=new Map();for(const sg of this.world.streetSigns||[]){const k=sg.x+','+sg.z;if(!stack.has(k))stack.set(k,[]);stack.get(k).push(sg);}for(const list of stack.values()){list.sort((p,q)=>p.y-q.y);let top=-Infinity;for(const sg of list){const y=Math.max(sg.y,top+.66);lift.set(sg,y);top=y;}}rimGeo.clearGroups();rimGeo.addGroup(0,24,0);const rimMat=[new T.MeshBasicMaterial({color:'#234c48',side:T.DoubleSide})];

  for(const sign of this.world.streetSigns||[]){

   const key=sign.x+','+sign.z,sy=lift.get(sign)??sign.y;if(!posts.has(key)){posts.add(key);const list=stack.get(key)||[sign],lo=Math.min(...list.map(q=>q.y))-3.2,hi=Math.max(...list.map(q=>lift.get(q)??q.y))+.22;this.cylinder(b,'#657778',sign.x,(lo+hi)/2,sign.z,.045,hi-lo);}

   const c=document.createElement('canvas');c.width=768;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle='#234c48';ctx.fillRect(0,0,768,96);ctx.strokeStyle='#ecedd6';ctx.lineWidth=5;ctx.strokeRect(5,5,758,86);ctx.fillStyle='#f4efd9';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 40px sans-serif';/* V19.8: shrunk to fit, no longer squeezed */if(globalThis.CitySignText)globalThis.CitySignText.fit(ctx,sign.name,{x:384,y:49,w:714,size:40,font:s=>'600 '+s+'px sans-serif'});else ctx.fillText(sign.name,384,49,714);

   const texture=new T.CanvasTexture(c);texture.colorSpace=T.SRGBColorSpace;this.signTextures.push(texture);/* V11.1: the name reads the right way round from both sides. It was one face seen from both sides, so the back read mirrored; now there are two faces back to back, 2 cm apart, each seen only from its own side. */const material=new T.MeshBasicMaterial({map:texture}),geometry=new T.PlaneGeometry(4.8,.60);for(const turn of[0,Math.PI]){const mesh=new T.Mesh(geometry,material),yaw=sign.yaw+turn;mesh.position.set(sign.x+Math.sin(yaw)*.058,sy,sign.z+Math.cos(yaw)*.058);mesh.rotation.y=yaw;mesh.userData={roadId:sign.roadId,streetName:sign.name};this.environment.add(mesh);this.streetSignMeshes.push(mesh);}{const rim=new T.Mesh(rimGeo,rimMat);rim.position.set(sign.x,sy,sign.z);rim.rotation.y=sign.yaw;rim.userData.signRim=true;this.environment.add(rim);}

  }

  this.bake(b,this.environment);

 }

 createTireSmoke(){
  if(this.tireSmoke)return;this.tireSmoke=[];this.tireSmokeGroup=new this.T.Group();this.dynamic.add(this.tireSmokeGroup);this.smokeTrail=new root.PlatdoVehicleVFX.SmokeTrail(this.T,this.tireSmokeGroup,72);this.tireSmokeTime=null;this.smokeSequence=0;this.smokeEmitters=new Set();
 }
 clearTireSmoke(){this.smokeTrail?.clear();this.smokeEmitters?.clear();this.tireSmokeTime=null;}
 syncTireSmoke(sim){
  if(!this.smokeTrail)this.createTireSmoke();const elapsed=this.tireSmokeTime===null?0:C((sim.time||0)-this.tireSmokeTime,0,.12);this.tireSmokeTime=sim.time||0;
  const detail=this.graphics?.particles||2,cap=sim.settings?.effects===false?0:C(Math.round(this.graphics?.smokeParticleBudget??(detail<=2?32:detail<=5?72:128)),0,1000);this.smokeTrail.setBudget(cap);if(!cap){this.clearTireSmoke();return;}
  const live=new Set();for(const v of sim.vehicles||[]){if(v.category!=='land'||v.health<=0||!v.grounded||v.rollover||v.bikeFallen||Math.hypot(v.x-sim.player.x,v.z-sim.player.z)>100||!this.actorInView(v,8,120))continue;
   const speed=Math.hypot(v.vx,v.vz),slip=Math.abs(v.vx*Math.cos(v.yaw)-v.vz*Math.sin(v.yaw)),strength=C(Math.max(v.driftIntensity||0,(slip-1.5)/5),0,1);if(speed<5||strength<.18)continue;
   const d=root.CityVehicles.byId[v.typeId],sin=Math.sin(v.yaw),cos=Math.cos(v.yaw);for(const front of[-1,1])for(const side of(v.kind==='bike'?[0]:[-1,1])){const id=v.id+':'+front+':'+side,axle=front*d.wheelbase*.5,track=side*d.track*.51,x=v.x+sin*axle+cos*track,z=v.z+cos*axle-sin*track;live.add(id);this.smokeTrail.emit(id,{x,y:this.world.groundHeight(x,z,v.y)+.12,z},strength*(sim.weather==='rain'?.55:1),'#d3d7d7',v.kind==='bike'?null:{body:v,width:d.width,length:d.length});}
  }for(const id of this.smokeEmitters)if(!live.has(id))this.smokeTrail.stop(id);this.smokeEmitters=live;this.smokeTrail.update(elapsed);this.smokeSequence=this.smokeTrail.stats.emitted;
 }

 syncCasings(sim,dt){

  const T=this.T,enabled=sim.settings?.effects!==false;

  // Cosmetic only: capped meshes, short lifetimes, no simulation bodies or save data.

  for(const event of sim.events||[]){if(!enabled||event.type!=='shot'||event.weapon==='comet'||event.weapon==='unarmed'||this.time-event.time>.15||this.casingEvents.has(event.id))continue;this.casingEvents.add(event.id);while(this.casingEvents.size>256)this.casingEvents.delete(this.casingEvents.values().next().value);if(this.casings.length>=48){this.dynamic.remove(this.casings.shift().mesh);}const mesh=new T.Mesh(this.geometry('cylinder'),this.material(event.weapon==='breakwater'?'#a26448':'#bfa365','metal'));mesh.scale.set(.035,.11,.035);mesh.position.set(event.x,event.y,event.z);this.dynamic.add(mesh);const yaw=sim.camera?.yaw||0,phase=this.casings.length*2.399;this.casings.push({mesh,age:0,bounces:0,vx:Math.cos(yaw)*1.35+Math.sin(phase)*.2,vz:-Math.sin(yaw)*1.35,vy:1.7,spin:phase});}

  const step=C(dt,0,.05);for(let i=this.casings.length-1;i>=0;i--){const shell=this.casings[i];shell.age+=step;if(!enabled||shell.age>5){this.dynamic.remove(shell.mesh);this.casings.splice(i,1);continue;}if(shell.bounces<3){const p=shell.mesh.position;shell.vy-=9.8*step;p.x+=shell.vx*step;p.y+=shell.vy*step;p.z+=shell.vz*step;const floor=this.world.groundHeight(p.x,p.z,p.y)+.022;if(p.y<=floor){p.y=floor;shell.vy=Math.abs(shell.vy)*.28;shell.vx*=.38;shell.vz*=.38;shell.bounces++;}shell.mesh.rotation.set(shell.age*11,shell.spin+shell.age*8,Math.PI/2);}else shell.mesh.rotation.x=Math.PI/2;}

 }

 observations(npcs,player){this.camera.updateMatrixWorld();const T=this.T,cam=this.camera.position,out=[];for(const n of npcs){const distance=Math.hypot(n.x-cam.x,n.y-cam.y,n.z-cam.z),head=new T.Vector3(n.x,n.y+1.7,n.z).project(this.camera),feet=new T.Vector3(n.x,n.y,n.z).project(this.camera),onScreen=head.z>-1&&head.z<1&&Math.abs(head.x)<1.05&&head.y>-1.1&&feet.y<1.1,screenHeight=Math.abs(head.y-feet.y)/2,occluded=onScreen&&distance<100?!this.world.lineOfSight({x:cam.x,y:cam.y,z:cam.z},{x:n.x,y:n.y+1.25,z:n.z}):true;out.push({id:n.id,entityId:n.id,onScreen,screenHeight,distance,occluded,readable:onScreen&&!occluded&&screenHeight>.025,playerPosition:{x:player.x,y:player.y,z:player.z}});}return out;}

 previewCharacter(appearance,time=0,opts={}){const P=root.CityPeopleModels;if(!P)return;/* V12.2: on the character choice for a new game you stand on a drone 300 m above the beach, the camera in front of you looking down past you at the whole island; the wardrobe keeps the plain spot */const sky=!!opts.sky,base=sky?{x:-150,y:300,z:700}:{x:-181,y:2.56,z:174};const key=appearance.appearanceKey||appearance.id;const was=this.preview;if(this.previewKey!==key){if(this.preview&&!sky)this.preview.visible=false;this.characterPreviews??=new Map();this.preview=this.characterPreviews.get(key);if(!this.preview){this.preview=P.create(appearance,{lod:0,modelDetail:this.modelDetail});this.characterPreviews.set(key,this.preview);}this.previewKey=key;this.scene.add(this.preview);}this.preview.position.set(base.x,base.y,base.z);
 /* V12.4: on the sky drone the character drops in from 16 m up and lands (the drone dips under the weight); choosing the other one knocks the first off the side of the drone, tumbling away below, and the new one drops in. Over and over, as often as you switch. The screen opening again starts with a drop. */
 const fx=this.skyFx??={key:null,drop:null,leavers:[],last:-1};
 if(sky){const fresh=fx.last<0||time-fx.last>.6;if(fresh){for(const l of fx.leavers)if(l.model!==this.preview)l.model.visible=false;fx.leavers=[];if(was&&was!==this.preview)was.visible=false;fx.key=key;/* V12.6: the screen opens with the character already standing on the drone */fx.drop=null;this.preview.rotation.set(0,this.preview.rotation.y,0);}
  else if(fx.key!==key){if(was&&was!==this.preview){fx.leavers.push({model:was,start:time,side:Math.random()<.5?-1:1,x0:was.position.x,y0:was.position.y,z0:was.position.z});was.visible=true;}fx.leavers=fx.leavers.filter(l=>l.model!==this.preview);this.preview.rotation.set(0,this.preview.rotation.y,0);fx.key=key;/* V12.6: the new one drops in at once, while the other falls away */fx.drop={start:time};}
  fx.last=time;}
 else if(fx.leavers.length){for(const l of fx.leavers)if(l.model!==this.preview)l.model.visible=false;fx.leavers=[];}
 let dropY=0,dip=0,pose='idle',fallV=0;if(sky&&fx.drop){/* a fall with air drag: it reaches a steady 5.6 m/s at once, so the drop is seen coming down rather than flashing past *//* V12.6: a quicker drop (about 0.8 s) */const t=time-fx.drop.start,vt=9,tau=.15,Hd=6.5,fallen=s=>vt*s-vt*tau*(1-Math.exp(-s/tau));if(fx.drop.Tf==null){let s=0;while(fallen(s)<Hd&&s<9)s+=.005;fx.drop.Tf=s;}const Tf=fx.drop.Tf;if(t<0)dropY=Hd+60;else if(t<Tf){dropY=Hd-fallen(t);fallV=-vt*(1-Math.exp(-t/tau));pose='fall';}else{const u=t-Tf;dip=-.32*Math.exp(-u*5)*Math.cos(u*12);if(u<.5)pose='land';if(u>1.6)fx.drop=null;}}
 if(sky&&root.CityDrone?.model){if(!this.previewDrone){const c=root.CityDrone.model(this.T,0);c.drone.scale.setScalar(3.4);this.scene.add(c.drone);c.drone.updateMatrixWorld(true);const box=new this.T.Box3().setFromObject(c.drone);c.top=box.max.y-c.drone.position.y;this.previewDrone=c;}const d=this.previewDrone;d.drone.visible=true;d.drone.position.set(base.x,base.y-d.top,base.z);d.drone.rotation.set(Math.sin(time*.9)*.025,.3+Math.sin(time*.15)*.3,Math.sin(time*.7)*.03);try{d.animate?.(1/60,{climb:.05,grounded:false});}catch(_){}d.drone.position.y+=Math.sin(time*1.6)*.04+dip;this.preview.position.y=d.drone.position.y+d.top+Math.max(0,dropY);}else if(this.previewDrone)this.previewDrone.drone.visible=false;
 this.dynamic.visible=false;this.preview.visible=true;this.preview.rotation.y=.3+Math.sin(time*.15)*.3;P.animate(this.preview,{mode:pose,speed:0,velocityY:fallV,grounded:pose!=='fall'},time,1/60);
 /* V12.4: the one knocked off: pushed sideways off the drone, a little hop, then falling and tumbling until it is far below */
 if(sky){for(const l of fx.leavers){const t=time-l.start;if(t>3.2){l.model.visible=false;continue;}l.model.visible=true;l.model.position.set(l.x0+l.side*2.6*t,l.y0+1.8*t-13*t*t,l.z0+.5*t);l.model.rotation.set(t*1.2,l.model.rotation.y,-l.side*t*2.4);P.animate(l.model,{mode:'fall',speed:0,velocityY:-12,grounded:false},time,1/60);}fx.leavers=fx.leavers.filter(l=>time-l.start<=3.2);}
 if(sky){/* the city round the view, and the sky round the camera */this.stream({x:base.x,y:2.6,z:base.z-380},0);this.camera.position.set(base.x+1.6,base.y+3.1,base.z+5.6);this.camera.lookAt(base.x,base.y+.85,base.z);if(this.v2Look?.dome)this.v2Look.dome.position.copy(this.camera.position);if(this.citySky?.group)this.citySky.group.position.copy(this.camera.position);}
 else{this.stream(this.preview.position,0);this.camera.position.set(-179.1,3.88,178.1);this.camera.lookAt(-181,3.5,174);}const width=this.canvas.clientWidth||1440,height=this.canvas.clientHeight||900;this.camera.setViewOffset(width,height,width*.24,0,width,height);this.renderer.render(this.scene,this.camera);}

 endPreview(){if(this.preview)this.preview.visible=false;if(this.previewDrone)this.previewDrone.drone.visible=false;/* V12.4 */if(this.skyFx){for(const l of this.skyFx.leavers)l.model.visible=false;this.skyFx.leavers=[];this.skyFx.last=-1;}this.dynamic.visible=true;if(this.camera.view?.enabled)this.camera.clearViewOffset();}

 vehiclePreview(typeId,customization={},options={}){

  if(this.disposed||!root.CityVehicles.byId[typeId])return '';

  // Render the same fleet model used in the world. Only cosmetic choices affect

  // the thumbnail; the bounded cache never stores another live WebGL model.

  const appearance={...customization,wheelStyle:customization.wheelStyle||0,trim:customization.trim||0},angle=Number.isFinite(options.angle)?options.angle:.637,key=JSON.stringify([typeId,appearance,angle]);

  this.vehiclePreviews??=new Map();if(this.vehiclePreviews.has(key))return this.vehiclePreviews.get(key);

  const T=this.T,size=root.Platdo?.renderSize?.(480,300)||{width:480,height:300},width=Math.max(1,Math.round(size.width||size.w||480)),height=Math.max(1,Math.round(size.height||size.h||300)),model=root.CityVehicleModels.create(typeId,appearance),preview=new T.Scene(),camera=new T.PerspectiveCamera(32,width/height,.01,1000),target=new T.WebGLRenderTarget(width,height),renderer=this.renderer,previous=renderer.getRenderTarget(),viewport=renderer.getViewport(new T.Vector4()),scissor=renderer.getScissor(new T.Vector4()),scissorTest=renderer.getScissorTest(),shadows=renderer.shadowMap.enabled;

  const parts=model.userData.parts;for(const o of [...parts.blur,parts.wake,parts.downwash])if(o)o.visible=false;

  // Bounding only visible detailed geometry excludes hidden smoke and the far

  // LOD copy, keeping bikes and the largest aircraft equally well framed.

  const lod=model.userData.lod;lod.autoUpdate=false;lod.levels.forEach((l,i)=>l.object.visible=i===0);model.updateMatrixWorld(true);

  const bounds=new T.Box3();model.traverseVisible(o=>{if(o.isMesh){o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));}});

  const center=bounds.getCenter(new T.Vector3());model.position.sub(center);

  const direction=new T.Vector3(Math.sin(angle)*1.68,.65,Math.cos(angle)*1.68).normalize();camera.position.copy(direction);camera.lookAt(0,0,0);camera.updateMatrixWorld(true);

  const right=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,0),up=new T.Vector3().setFromMatrixColumn(camera.matrixWorld,1),tanV=Math.tan(16*Math.PI/180),tanH=tanV*camera.aspect;let distance=1;

  for(const x of[bounds.min.x,bounds.max.x])for(const y of[bounds.min.y,bounds.max.y])for(const z of[bounds.min.z,bounds.max.z]){const corner=new T.Vector3(x,y,z).sub(center),depth=corner.dot(direction);distance=Math.max(distance,depth+Math.abs(corner.dot(right))*1.12/tanH,depth+Math.abs(corner.dot(up))*1.12/tanV);}

  camera.position.copy(direction).multiplyScalar(distance);camera.lookAt(0,0,0);camera.far=Math.max(100,distance*5);camera.updateProjectionMatrix();

  target.texture.colorSpace=T.SRGBColorSpace;preview.background=new T.Color('#102a32');preview.add(model,new T.HemisphereLight('#e9f4ff','#5a6966',2.5));const light=new T.DirectionalLight('#fff0d7',3);light.position.set(3,6,5);preview.add(light);const rim=new T.DirectionalLight('#8ac5ea',1.7);rim.position.set(-4,2,-3);preview.add(rim);

  try{renderer.shadowMap.enabled=false;renderer.setRenderTarget(target);renderer.setViewport(0,0,width,height);renderer.setScissorTest(false);renderer.render(preview,camera);const pixels=new Uint8Array(width*height*4);renderer.readRenderTargetPixels(target,0,0,width,height,pixels);const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d'),data=ctx.createImageData(width,height);for(let y=0;y<height;y++)data.data.set(pixels.subarray((height-1-y)*width*4,(height-y)*width*4),y*width*4);ctx.putImageData(data,0,0);const image=canvas.toDataURL('image/png');if(this.vehiclePreviews.size>=Math.max(96,root.CityVehicles.definitions.length+24))this.vehiclePreviews.delete(this.vehiclePreviews.keys().next().value);this.vehiclePreviews.set(key,image);return image;}

  finally{renderer.setRenderTarget(previous);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);renderer.shadowMap.enabled=shadows;target.dispose();root.CityVehicleModels.dispose(model);}

 }

 renderShopPreview(appearance,weaponId=null,rotation=.24,framing='body'){

  if(this.disposed||!appearance||!root.CityPeopleModels||root.CityPeople?.validateAppearance(appearance).length)return '';

  if(weaponId)return this.weaponPreview(weaponId);

  const key=JSON.stringify(appearance)+':angle:'+rotation.toFixed(2)+':'+framing;this.shopPreviewCache??=new Map();

  if(this.shopPreviewCache.has(key)){const image=this.shopPreviewCache.get(key);this.shopPreviewCache.delete(key);this.shopPreviewCache.set(key,image);return image;}

  // A separate actor, scene, camera and render target make browsing side-effect

  // free. Only PNGs are cached; no extra character/target survives rendering.

  const T=this.T,P=root.CityPeopleModels,width=360,height=420,model=P.create({...appearance},{lod:0}),scene=new T.Scene(),camera=new T.PerspectiveCamera(31,width/height,.01,30),target=new T.WebGLRenderTarget(width,height),renderer=this.renderer,previous=renderer.getRenderTarget(),viewport=renderer.getViewport(new T.Vector4()),scissor=renderer.getScissor(new T.Vector4()),scissorTest=renderer.getScissorTest(),shadows=renderer.shadowMap.enabled;

  model.rotation.y=rotation;P.animate(model,{mode:'idle',speed:0,weapon:null},0,0);model.updateMatrixWorld(true);const bounds=new T.Box3();model.traverseVisible(o=>{if(o.isMesh){o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));}});const center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());model.position.sub(center);const distance=Math.max(size.y/(2*Math.tan(31*Math.PI/360))*1.13,size.x/(2*Math.tan(31*Math.PI/360)*camera.aspect)*1.13);camera.position.set(0,.05,distance);camera.lookAt(0,0,0);if(framing==='head'){model.updateMatrixWorld(true);const head=model.userData.rig.head.getWorldPosition(new T.Vector3());camera.position.set(head.x,head.y+.025,head.z+1.05);camera.lookAt(head.x,head.y,head.z);}/* V16.5: the shoes on their own: the feet and lower legs from a little above and to the side */if(framing==='feet'){model.updateMatrixWorld(true);const floor=-size.y/2;camera.position.set(.42,floor+.5,.92);camera.lookAt(0,floor+.11,.02);}

  target.texture.colorSpace=T.SRGBColorSpace;scene.background=new T.Color('#142b32');scene.add(model,new T.HemisphereLight('#e7f4f2','#596873',2.4));const keyLight=new T.DirectionalLight('#fff0d7',3.2);keyLight.position.set(-2,4,5);const rim=new T.DirectionalLight('#9bbecb',2);rim.position.set(3,2,-4);scene.add(keyLight,rim);

  try{renderer.shadowMap.enabled=false;renderer.setRenderTarget(target);renderer.setViewport(0,0,width,height);renderer.setScissorTest(false);renderer.render(scene,camera);const pixels=new Uint8Array(width*height*4);renderer.readRenderTargetPixels(target,0,0,width,height,pixels);const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d'),image=ctx.createImageData(width,height);for(let y=0;y<height;y++)image.data.set(pixels.subarray((height-1-y)*width*4,(height-y)*width*4),y*width*4);ctx.putImageData(image,0,0);const url=canvas.toDataURL('image/png');if(this.shopPreviewCache.size>=48)this.shopPreviewCache.delete(this.shopPreviewCache.keys().next().value);this.shopPreviewCache.set(key,url);return url;}

  finally{renderer.setRenderTarget(previous);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);renderer.shadowMap.enabled=shadows;target.dispose();P.dispose(model);scene.clear();}

 }

 weaponPreview(id){

  if(id==='unarmed'||this.disposed)return '';this.weaponPreviews??=new Map();if(this.weaponPreviews.has(id))return this.weaponPreviews.get(id);

  const T=this.T,width=320,height=128,model=root.CityPeopleModels.weaponModel(id),preview=new T.Scene(),camera=new T.PerspectiveCamera(32,width/height,.01,20),target=new T.WebGLRenderTarget(width,height),previous=this.renderer.getRenderTarget(),viewport=this.renderer.getViewport(new T.Vector4());

  target.texture.colorSpace=T.SRGBColorSpace;preview.background=new T.Color('#12343d');preview.add(model,new T.HemisphereLight('#eef6ff','#536369',3));const light=new T.DirectionalLight('#fff0d8',3);light.position.set(2,3,4);preview.add(light);

  const bounds=new T.Box3().setFromObject(model),center=bounds.getCenter(new T.Vector3()),size=bounds.getSize(new T.Vector3());model.position.sub(center);const distance=Math.max(.45,size.y/(2*Math.tan(16*Math.PI/180))*1.25,Math.max(size.x,size.z)/(2*Math.tan(16*Math.PI/180)*(width/height))*1.35);camera.position.set(1,.25,.35).normalize().multiplyScalar(distance);camera.lookAt(0,0,0);

  try{this.renderer.setRenderTarget(target);this.renderer.render(preview,camera);const pixels=new Uint8Array(width*height*4);this.renderer.readRenderTargetPixels(target,0,0,width,height,pixels);const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const ctx=canvas.getContext('2d'),data=ctx.createImageData(width,height);for(let y=0;y<height;y++)data.data.set(pixels.subarray((height-1-y)*width*4,(height-y)*width*4),y*width*4);ctx.putImageData(data,0,0);const image=canvas.toDataURL('image/png');this.weaponPreviews.set(id,image);return image;}

  finally{this.renderer.setRenderTarget(previous);this.renderer.setViewport(viewport);target.dispose();root.CityPeopleModels.dispose(model);}

 }

 updatePhysicalDebug(sim){if(this.physicalDebug){this.scene.remove(this.physicalDebug);this.physicalDebug.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});this.physicalDebug=null;}if(sim.debugPhysics!==true||!root.CityPhysicalReactions)return;const T=this.T,R=root.CityPhysicalReactions,group=new T.Group();group.name='physical-diagnostics';this.scene.add(group);this.physicalDebug=group;const p=sim.player,actors=[p,...sim.npcs].filter(n=>n.physical&&Math.hypot(n.x-p.x,n.z-p.z)<30).slice(0,4),addLine=(a,b,color)=>{const g=new T.BufferGeometry().setFromPoints([new T.Vector3(a.x,a.y,a.z),new T.Vector3(b.x,b.y,b.z)]),m=new T.LineBasicMaterial({color,depthTest:false});group.add(new T.Line(g,m));};for(const n of actors){for(const body of R.bodies(n)){addLine(body.start,body.end,'#fb74d8');for(const endpoint of[body.start,body.end]){const ring=[];for(let i=0;i<=16;i++)ring.push(new T.Vector3(endpoint.x+Math.cos(i*Math.PI/8)*body.radius,endpoint.y,endpoint.z+Math.sin(i*Math.PI/8)*body.radius));group.add(new T.Line(new T.BufferGeometry().setFromPoints(ring),new T.LineBasicMaterial({color:'#fb74d8',depthTest:false})));}}for(const point of Object.values(n.physical.points))if(point.contact)addLine(point,{...point,y:point.y+.15},'#ffe152');const hit=n.physical.lastImpact;if(hit)addLine(hit.point,{x:hit.point.x+hit.direction.x,y:hit.point.y+hit.direction.y,z:hit.point.z+hit.direction.z},'#52ddff');}}

 updateObjective(sim){const T=this.T,o=root.CityMissions?.objective?root.CityMissions.objective(sim):null;let pos=o?.pos;if(o?.type==='board'){const candidates=(sim.vehicles||[]).filter(v=>v.health>0&&(o.typeId?v.typeId===o.typeId:v.category==='land'));candidates.sort((a,b)=>Math.hypot(a.x-sim.player.x,a.z-sim.player.z)-Math.hypot(b.x-sim.player.x,b.z-sim.player.z));pos=candidates[0];}const cargo=!!o&&['interact','deliver'].includes(o.type)&&o.key!=='clue',key=o?(o.id||sim.mission?.id+':'+sim.mission?.index):'';this.objectiveMarker.visible=!!pos;if(!pos)return;if(this.objectiveKey!==key){this.objectiveKey=key;for(const m of [...this.objectiveMarker.children]){this.objectiveMarker.remove(m);m.geometry?.dispose();m.material?.dispose();}const air=o.type==='gate'&&o.category==='plane',radius=air?o.radius:Math.max(1.2,Math.min(o.radius||2.8,o.type==='gate'?14:9));const ring=new T.Mesh(new T.TorusGeometry(radius,air?.48:.075,6,air?48:32),new T.MeshBasicMaterial({color:cargo?'#66dfef':'#e6c270',transparent:true,opacity:.9,depthWrite:false}));if(!air)ring.rotation.x=Math.PI/2;this.objectiveMarker.add(ring);if(!air){const marker=new T.Mesh(new T.ConeGeometry(.35,.75,5),new T.MeshBasicMaterial({color:cargo?'#66dfef':'#e6c270'}));marker.rotation.x=Math.PI;marker.position.y=3;this.objectiveMarker.add(marker);}if(cargo&&o.type==='interact'){const crate=new T.Mesh(new T.BoxGeometry(.8,.56,.6),new T.MeshStandardMaterial({color:'#326d81',roughness:.6,metalness:.2}));crate.position.y=.35;this.objectiveMarker.add(crate);for(const x of[-.26,.26]){const stripe=new T.Mesh(new T.BoxGeometry(.08,.59,.63),new T.MeshStandardMaterial({color:'#8aecf0',emissive:'#8aecf0',emissiveIntensity:.35}));stripe.position.set(x,.35,0);this.objectiveMarker.add(stripe);}}this.objectiveMarker.userData.air=air;this.objectiveMarker.userData.cargo=cargo;}const air=this.objectiveMarker.userData.air;this.objectiveMarker.position.set(pos.x,air?pos.y:Math.max(pos.y||0,this.world.groundHeight(pos.x,pos.z,pos.y??Infinity))+.13,pos.z);if(air){const normal=sim.mission?.gateNormal||o.normal||{x:0,z:1};this.objectiveMarker.rotation.y=Math.atan2(normal.x,normal.z);}else{this.objectiveMarker.rotation.y=0;if(this.objectiveMarker.children[1])this.objectiveMarker.children[1].position.y=2.8+Math.sin(this.time*2)*.2;}}

 aimRay(){const v=new this.T.Vector3();this.camera.getWorldDirection(v);return{origin:{x:this.camera.position.x,y:this.camera.position.y,z:this.camera.position.z},direction:{x:v.x,y:v.y,z:v.z}};}

 setGoreLevel(value){this.goreLevel=["none","ouch","oh shoot!","AAAAHHH!"].includes(value)?value:"ouch";this.goreRenderer?.setLevel(this.goreLevel);if(this.goreLevel==="none"){this.blood?.clear();if(this.bloodDropMesh)this.bloodDropMesh.count=this.bloodStainMesh.count=0;if(this.bloodGroup)this.bloodGroup.visible=false;}else if(this.bloodGroup)this.bloodGroup.visible=true;}
 gorePose(actor){return this.goreRenderer?.pose(typeof actor==="string"?actor:actor?.id,true);}
 setMenuPresentation(enabled,kind='front'){
  const entering=!!enabled&&!this.menuPresentation,leaving=!enabled&&this.menuPresentation;
  // The menu may use maximum detail without throwing away the gameplay load.
  // Detached districts still share geometry, and are updated by setModelDetail.
  if(entering){this.menuRetained={districts:this.preparedDistricts,signature:this.preparedDistrictSignature,vehiclePreviews:new Map(this.vehiclePreviews||[]),shopPreviewCache:new Map(this.shopPreviewCache||[]),characterPreviews:this.characterPreviews};for(const variants of this.preparedDistricts?.values()||[])for(const group of new Set(Object.values(variants)))group.removeFromParent();this.preparedDistricts=new Map();this.preparedDistrictSignature=null;this.detailChunks.clear();this.characterPreviews=new Map();this.preview?.removeFromParent();this.preview=null;this.previewKey=null;}
  // V2: the menu scene used to run at Insane on every device. Devices on Potato, Low or
  // Medium now show it with their own settings, so the first screen is not the slowest one.
  /* V22.1: and every device now: the menu at Insane cost High players most of their frame rate on the first screen */const lean=true;
  this.menuPresentation=!!enabled;this.menuGraphics=enabled?(lean?{...this.graphicsValues,smokeParticles:0}:{...root.CityGraphics.profiles.insane,preset:'insane',modelDetail:5,modelDetailLevel:5,smokeParticles:0}):null;this.lastChunk='';
  if(!this.menuFill){this.menuFill=new this.T.PointLight('#fff0dc',2.4,14,1.4);this.menuFill.name='menu-character-fill';this.scene.add(this.menuFill);}
  this.menuFill.visible=enabled&&kind==='interior';const h=this.world.home;if(h)this.menuFill.position.set(h.x+1,h.y+2.7,h.z+5.5);this.applySettings(this.lastSettings||{});this.resize();
  if(leaving&&this.menuRetained){const saved=this.menuRetained,signature=JSON.stringify([this.graphics?.materialDetail,this.graphics?.detailFraction,this.modelDetail]);if(saved.signature===signature){this.clearPreparedDistricts();this.preparedDistricts=saved.districts;this.preparedDistrictSignature=saved.signature;this.vehiclePreviews=saved.vehiclePreviews;this.shopPreviewCache=saved.shopPreviewCache;for(const model of this.characterPreviews?.values()||[]){model.removeFromParent();root.CityPeopleModels.dispose(model);}this.characterPreviews=saved.characterPreviews;this.preview=null;this.previewKey=null;}else{for(const variants of saved.districts?.values()||[])for(const group of new Set(Object.values(variants)))group.traverse(o=>{if(o.isInstancedMesh)o.dispose();});for(const model of saved.characterPreviews?.values()||[])root.CityPeopleModels.dispose(model);}this.menuRetained=null;this.lastChunk='';}
 }

 setGraphics(values,controller){this.graphicsValues=values;this.graphicsController=controller||this.graphicsController;this.applySettings(this.lastSettings||{});this.resize();}

 applySettings(settings){this.lastSettings=settings;const values=this.menuGraphics||this.graphicsValues,quality=values?JSON.stringify([values.preset,values.distance,values.lighting,values.shadows,values.detail,values.particles,values.reflections,values.modelDetail,values.modelDetailLevel,values.modelDetailPreset,values.smokeParticles,values.smokeParticleBudget]):settings.quality||'medium',preset=values?root.CityGraphics.resolve(values):root.CityGraphics.get(quality),scale=values?1:Math.min(C(settings.scale??1,.25,1),preset.scale);if(quality!==this.quality){

  const rebuild=!this.graphics||['detailRadius','materialDetail','detailFraction'].some(k=>this.graphics[k]!==preset[k]);this.quality=quality;this.graphics=preset;this.setModelDetail(preset.modelDetail);if(rebuild){this.clearPreparedDistricts();this.lastChunk='';for(const g of this.detailChunks.values()){this.environment.remove(g);g.traverse(o=>{if(o.isInstancedMesh)o.dispose();});}this.detailChunks.clear();this.detailQueue=[];}

  this.renderer.shadowMap.enabled=!!preset.shadowSize;this.renderer.shadowMap.type=preset.shadowFilter==='soft'?this.T.PCFSoftShadowMap:this.T.PCFShadowMap;this.sun.shadow.radius=preset.shadowRadius;this.sun.shadow.normalBias=.055;this.sun.shadow.bias=-.0003;this.sun.visible=preset.lighting!=='ambient';for(const light of this.headlights||[])light.visible=!values||preset.lighting==='full';

  const shadowSize=Math.min(preset.shadowSize||512,this.renderer.capabilities.maxTextureSize);if(this.sun.shadow.mapSize.x!==shadowSize||!preset.shadowSize){this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.sun.shadow.mapSize.set(shadowSize,shadowSize);}const extent=Math.max(1,preset.shadowExtent);Object.assign(this.sun.shadow.camera,{left:-extent,right:extent,top:extent,bottom:-extent});this.sun.shadow.camera.updateProjectionMatrix();this.renderer.shadowMap.needsUpdate=true;

  if(this.environmentSize!==preset.environmentSize){this.setEnvironment(preset.environmentSize);this.environmentSize=preset.environmentSize;}for(const texture of this.signTextures){texture.anisotropy=Math.min(preset.anisotropy,this.renderer.capabilities.getMaxAnisotropy());texture.needsUpdate=true;}this.rain.geometry.setDrawRange(0,values?.particles==='low'?80:values?.particles==='medium'?180:350);this.camera.far=values?Math.max(600,values.distance+400):4800;this.camera.updateProjectionMatrix();

  this.scene.traverse(o=>{if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{m.needsUpdate=true;});});

 }if(scale!==this.resolutionScale){this.resolutionScale=scale;this.resize();}}

 setModelDetail(level=5){level=C(Math.round(level||5),1,5);if(level===this.modelDetail)return;this.modelDetail=level;
  // Shared scenery geometry is replaced in place; authoritative world colliders never change.
  const old=new Map(this.geometries),replacements=new Map();this.geometries.clear();for(const[type,geo]of old)replacements.set(geo,this.geometry(type));const replace=o=>{if(replacements.has(o.geometry)){o.geometry=replacements.get(o.geometry);if(o.isInstancedMesh){o.computeBoundingSphere();o.computeBoundingBox();}}};this.scene.traverse(replace);for(const districts of [this.preparedDistricts,this.menuRetained?.districts])for(const variants of districts?.values()||[])for(const group of new Set(Object.values(variants)))group.traverse(replace);for(const geo of old.values())geo.dispose();
  const water=this.water.geometry,n=[0,20,32,50,72,100][level];this.water.geometry=new this.T.PlaneGeometry(4000,4000,n,n);this.water.geometry.rotateX(-Math.PI/2);water.dispose();this.waterLast=-Infinity;
  for(const r of this.peopleLODCache.values())root.CityPeopleModels.dispose(r.mesh);this.peopleLODCache.clear();
  for(const display of this.shopDisplays||[])display.userData.models=display.userData.models.map(model=>{const appearance=model.userData.rig?.appearance;if(!appearance)return model;const replacement=root.CityPeopleModels.create(appearance,{lod:0,modelDetail:level});replacement.position.copy(model.position);replacement.quaternion.copy(model.quaternion);replacement.name=model.name;display.remove(model);root.CityPeopleModels.dispose(model);display.add(replacement);return replacement;});
  if(this.characterPreviews){for(const model of this.characterPreviews.values()){model.removeFromParent();root.CityPeopleModels.dispose(model);}this.characterPreviews.clear();}else if(this.preview){this.preview.removeFromParent();root.CityPeopleModels.dispose(this.preview);}this.preview=null;this.previewKey=null;this.vehiclePreviews?.clear();this.shopPreviewCache?.clear();
 }

 setEnvironment(size){this.environmentMap?.dispose();this.environmentMap=null;this.scene.environment=null;if(!size)return;const canvas=document.createElement('canvas');canvas.width=size*2;canvas.height=size;const c=canvas.getContext('2d'),sky=c.createLinearGradient(0,0,0,size);sky.addColorStop(0,'#597a91');sky.addColorStop(.46,'#d3dfdf');sky.addColorStop(.53,'#939484');sky.addColorStop(1,'#3e4744');c.fillStyle=sky;c.fillRect(0,0,canvas.width,size);for(let i=0;i<28;i++){const height=(.02+(i*17%23)/300)*size;c.fillStyle=i%2?'#a7b8ba':'#85999e';c.fillRect(i*canvas.width/28,size*.49-height,canvas.width/29,height);}const texture=new this.T.CanvasTexture(canvas);texture.mapping=this.T.EquirectangularReflectionMapping;texture.colorSpace=this.T.SRGBColorSpace;this.environmentMap=texture;this.scene.environment=texture;}

 resize(){const w=this.canvas.clientWidth||window.innerWidth,h=this.canvas.clientHeight||window.innerHeight;const size=this.menuPresentation&&root.Platdo?.renderSize?root.Platdo.renderSize(w*1.25,h*1.25):this.graphicsController?this.graphicsController.renderSize(w,h):root.Platdo?.renderSize?root.Platdo.renderSize(w,h):{width:w,height:h},scale=this.resolutionScale||1;this.renderer.setPixelRatio(1);this.renderer.setSize(Math.max(1,Math.round((size.width||size.w||w)*scale)),Math.max(1,Math.round((size.height||size.h||h)*scale)),false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}

 stats(){return{...this.renderer.info.render,width:this.canvas.width,height:this.canvas.height,geometries:this.renderer.info.memory.geometries,textures:this.renderer.info.memory.textures,detailChunks:this.detailChunks.size,preparedDistricts:this.preparedDistricts?.size||0,prepared:this.prepared===true,staticVisible:(this.staticRanges||[]).filter(r=>r.object.visible).length,staticTotal:this.staticRanges?.length||0,people:this.meshes.people.size,cachedPeopleLODs:this.peopleLODCache.size,peopleModelBuilds:this.peopleModelBuilds,blood:this.blood?.diagnostics(),gore:this.goreRenderer?.diagnostics(),viewCulling:true,menuPresentation:!!this.menuPresentation,menuPreset:this.menuPresentation?'insane':null,vehicles:this.meshes.vehicles.size,collisionReady:true,tireSmoke:this.smokeTrail?.stats.points||0,smokeEmitted:this.smokeSequence,shadowSize:this.renderer.shadowMap.enabled?this.sun.shadow.mapSize.x:0,lighting:this.graphics?.lighting||'full',modelDetail:this.modelDetail,waterVertices:this.water.geometry.attributes.position.count,peopleVisible:[...this.meshes.people.values()].filter(r=>r.mesh.visible).length,vehiclesVisible:[...this.meshes.vehicles.values()].filter(r=>r.mesh.visible).length};}

 dispose(){if(this.disposed)return;this.disposed=true;this.smokeTrail?.dispose();this.clearPreparedDistricts();this.shopPreviewCache?.clear();this.vehiclePreviews?.clear();this.weaponPreviews?.clear();this.breakup?.dispose();this.goreRenderer?.dispose();this.detailQueue.length=0;for(const r of this.peopleLODCache.values())root.CityPeopleModels?.dispose?.(r.mesh);this.peopleLODCache.clear();for(const r of this.meshes.people.values())root.CityPeopleModels?.dispose?.(r.mesh);for(const r of this.meshes.vehicles.values())root.CityVehicleModels?.dispose?.(r.mesh);const geometries=new Set(),materials=new Set();this.scene.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());this.signTextures.forEach(t=>t.dispose());this.terrainTexture?.dispose();this.tireSmokeTexture?.dispose();this.bloodTexture?.dispose();this.environmentMap?.dispose();this.renderer.dispose();this.scene.clear();}

}

CityScene.create=(canvas,world,options)=>new CityScene(canvas,world,options);root.CityScene=CityScene;

})(typeof globalThis!=='undefined'?globalThis:this);


























