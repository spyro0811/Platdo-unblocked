
/* PLATDO City: under the sea (V20.0). Game only. While the camera is under water (scene.underBlend, which already eases in
 * and out): fine motes drifting in the water around you, bubbles rising (your own breath while you swim under, and now and
 * then from the sea bed), soft shafts of light reaching down from the surface, and the surface itself seen from below as a
 * bright, slowly rippling sheet. Nothing here is a light source (the four-lamp rule); everything fades with the blend and is
 * hidden above water. CityUnderwater.update(scene, sim, dt) runs from the scene's render. */
(function(root){'use strict';
const MOTES=420,BOX=11,BUBBLES=160,RAYS=7;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function canvasTex(T,w,h,draw){const c=root.document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;}
function build(scene){
 const T=scene.T,g=new T.Group();g.name='under-fx';g.visible=false;g.renderOrder=5;
 // motes: tiny pale specks in a box round the camera; they wrap round it as you move
 const pos=new Float32Array(MOTES*3),seed=new Float32Array(MOTES);let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let i=0;i<MOTES;i++){pos[i*3]=(rnd()-.5)*BOX*2;pos[i*3+1]=(rnd()-.5)*BOX*2;pos[i*3+2]=(rnd()-.5)*BOX*2;seed[i]=rnd()*100;}
 const mg=new T.BufferGeometry();mg.setAttribute('position',new T.BufferAttribute(pos,3));
 const mm=new T.PointsMaterial({color:'#d6eef0',size:.045,sizeAttenuation:true,transparent:true,opacity:0,depthWrite:false});
 const motes=new T.Points(mg,mm);motes.frustumCulled=false;motes.name='under-motes';g.add(motes);
 // bubbles: one instanced sphere, scaled per bubble
 const bg=new T.SphereGeometry(1,10,8),bm=new T.MeshBasicMaterial({color:'#eefcff',transparent:true,opacity:0,depthWrite:false});
 const bubbles=new T.InstancedMesh(bg,bm,BUBBLES);bubbles.frustumCulled=false;bubbles.name='under-bubbles';bubbles.count=0;bubbles.visible=false;/* V20.1: on its own, so bubbles from a sinking car show from above the water too */(scene.dynamic||scene.scene).add(bubbles);
 // light shafts: tall soft strips, bright at the top, fading down; added on top of the water colour
 const rayTex=canvasTex(T,64,256,(c,w,h)=>{const v=c.createLinearGradient(0,0,0,h);v.addColorStop(0,'rgba(255,255,255,.9)');v.addColorStop(.35,'rgba(255,255,255,.35)');v.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=v;c.fillRect(0,0,w,h);const u=c.getImageData(0,0,w,h),d=u.data;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const e=Math.sin(Math.PI*x/(w-1));d[(y*w+x)*4+3]*=e*e;}c.putImageData(u,0,0);});
 const rays=[];for(let i=0;i<RAYS;i++){const m=new T.MeshBasicMaterial({map:rayTex,color:'#bfe6ee',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});const r=new T.Mesh(new T.PlaneGeometry(1,1),m);r.name='under-ray';r.userData={a:i/RAYS*Math.PI*2+i*.7,d:4+(i*37%9),w:1.1+(i%3)*.5,h:9+(i%4)*2.5,ph:i*1.9};rays.push(r);g.add(r);}
 // the surface from below: two drifting sheets of bright ripple pattern just under the water line
 // a soft, tiling network of bright lines like light through a moving surface (sums of waves at whole-number frequencies, so it repeats seamlessly)
 const rip=canvasTex(T,256,256,(c,w,h)=>{const img=c.createImageData(w,h),d=img.data,K=Math.PI*2/w,wave=(x,y)=>Math.sin(3*K*x+1.7*Math.sin(2*K*y))+Math.sin(4*K*y+1.5*Math.sin(3*K*x+1))+Math.sin(5*K*(x+y)+1.2*Math.sin(2*K*(x-y)))*.8;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const v=wave(x,y),line=Math.pow(Math.max(0,1-Math.abs(v)/.55),3),i=(y*w+x)*4;d[i]=230;d[i+1]=250;d[i+2]=255;d[i+3]=Math.round(255*clamp(line*.9,0,1));}c.putImageData(img,0,0);});
 rip.wrapS=rip.wrapT=T.RepeatWrapping;rip.repeat.set(9,9);const rip2=rip.clone();rip2.needsUpdate=true;rip2.wrapS=rip2.wrapT=T.RepeatWrapping;rip2.repeat.set(6.5,6.5);
 const sheet=(tex,o)=>{const m=new T.MeshBasicMaterial({map:tex,color:'#9fd8e2',transparent:true,opacity:0,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,fog:false});const p=new T.Mesh(new T.PlaneGeometry(90,90),m);p.rotation.x=Math.PI/2;p.name='under-surface';p.userData.o=o;g.add(p);return p;};
 const top=[sheet(rip,.34),sheet(rip2,.22)];
 (scene.dynamic||scene.scene).add(g);
 return{g,motes,mg,pos,seed,mm,bubbles,bm,list:[],rays,top,breath:0,bed:0,m4:new T.Matrix4(),q:new T.Quaternion(),v:new T.Vector3(),sc:new T.Vector3(),last:null};
}
function addBubble(U,x,y,z,r,vy,boil){if(U.list.length>=BUBBLES)U.list.shift();U.list.push({x,y,z,r,vy,ph:Math.random()*6.28,age:0,boil:!!boil});}
function update(scene,sim,dt){
 const k=clamp(scene.underBlend||0,0,1);let U=scene.underFx;const cam0=scene.camera.position;
 /* V20.1: cars and bikes sinking near you */const sinkers=(sim?.vehicles||[]).filter(v=>v&&v.sinking&&Math.hypot((v.x||0)-cam0.x,(v.z||0)-cam0.z)<90&&!(v.sinking.settled&&v.sinking.t>40));
 if(k<.005&&!sinkers.length&&!(U&&!U.failed&&U.list.length)){if(U&&!U.failed){U.g.visible=false;U.list.length=0;U.bubbles.visible=false;}return;}
 if(!U){try{U=scene.underFx=build(scene);}catch(e){scene.underFx={g:{visible:false},failed:String(e)};return;}}
 if(U.failed)return;U.g.visible=k>.005;U.bubbles.visible=true;
 const T=scene.T,cam=scene.camera.position,time=sim?.time??scene.time??0,world=scene.world,step=Math.min(.1,Math.max(0,dt||0));
 const level=world.waterHeight?.(cam.x,cam.z,time),wl=Number.isFinite(level)?level:cam.y+2;
 // motes drift slowly and wrap round the camera
 const P=U.pos;for(let i=0;i<MOTES;i++){const sd=U.seed[i],j=i*3;let x=P[j]+Math.sin(time*.3+sd)*.04*step*10,y=P[j+1]+(.05+Math.sin(sd)*.04)*step,z=P[j+2]+Math.cos(time*.25+sd)*.04*step*10;
  const rx=((x-cam.x+BOX)%(2*BOX)+2*BOX)%(2*BOX)-BOX,ry=((y-cam.y+BOX)%(2*BOX)+2*BOX)%(2*BOX)-BOX,rz=((z-cam.z+BOX)%(2*BOX)+2*BOX)%(2*BOX)-BOX;P[j]=cam.x+rx;P[j+1]=Math.min(wl-.05,cam.y+ry);P[j+2]=cam.z+rz;}
 U.mg.attributes.position.needsUpdate=true;U.mm.opacity=.55*k;
 // bubbles: breath from the player's head while under, a trail when swimming fast, and now and then from the sea bed
 const p=sim?.player;if(p&&p.mode==='swimming'&&p.y+.9<wl){U.breath-=step;const head={x:p.x+Math.sin(p.yaw||0)*.15,y:p.y+.85,z:p.z+Math.cos(p.yaw||0)*.15};if(U.breath<=0){U.breath=1.6+Math.random()*1.2;for(let i=0;i<4+((Math.random()*3)|0);i++)addBubble(U,head.x+(Math.random()-.5)*.08,head.y+i*.035,head.z+(Math.random()-.5)*.08,.012+Math.random()*.022,.7+Math.random()*.5);}
  if((p.speed||0)>1&&Math.random()<step*6)addBubble(U,p.x+(Math.random()-.5)*.4,p.y+.3+Math.random()*.6,p.z+(Math.random()-.5)*.4,.008+Math.random()*.012,.5+Math.random()*.4);}
 /* V20.1: a sinking car or bike: a burst as it goes in, a stream while it floats and sinks, fewer once it has settled; where they reach the surface the water boils */
 for(const v of sinkers){const S=v.sinking,t=S.t||0;if(S.settled&&S.settleAt===undefined)S.settleAt=t;const rate=t<1.5?34:S.settled?Math.max(0,7*Math.exp(-(t-(S.settleAt??t))/9)):(t<3.5?12:16);let n2=rate*step;while(n2>0){if(Math.random()<n2){const a=Math.random()*6.28,r0=Math.random()*1.1,yaw=v.yaw||0,lx=Math.cos(a)*r0*.8,lz=Math.sin(a)*r0*1.6,x=v.x+Math.cos(yaw)*lx+Math.sin(yaw)*lz,z=v.z-Math.sin(yaw)*lx+Math.cos(yaw)*lz;addBubble(U,x,(v.y||0)+.35+Math.random()*.8,z,.018+Math.random()*.05,.6+Math.random()*.7,true);}n2-=1;}}
 U.bed-=step;if(k>.005&&U.bed<=0){U.bed=.5+Math.random()*1.4;const a=Math.random()*6.28,d=2+Math.random()*7,x=cam.x+Math.sin(a)*d,z=cam.z+Math.cos(a)*d,floor=world.terrainHeight?.(x,z)??cam.y-4;if(Number.isFinite(floor)&&floor<wl-.4)for(let i=0;i<2+((Math.random()*4)|0);i++)addBubble(U,x+(Math.random()-.5)*.1,floor+.05+i*.06,z+(Math.random()-.5)*.1,.008+Math.random()*.018,.45+Math.random()*.4);}
 let n=0;for(let i=U.list.length-1;i>=0;i--){const b=U.list[i];b.age+=step;b.vy=Math.min(1.6,b.vy+step*.6);b.y+=b.vy*step;b.x+=Math.sin(time*5+b.ph)*.12*step;b.z+=Math.cos(time*4.3+b.ph)*.12*step;const top=world.waterHeight?.(b.x,b.z,time);if(Number.isFinite(top)&&b.y>=top-.01||!Number.isFinite(top)&&b.y>=wl-.01||b.age>14){if(b.boil&&Number.isFinite(top)&&(U.boilT=(U.boilT||0)-1)<0){U.boilT=6;try{root.CityWaterFx?.splash?.(scene,b.x,top,b.z,.02);}catch(_){}}U.list.splice(i,1);}}if(U.boilT>0)U.boilT-=step*30;
 for(const b of U.list){if(n>=BUBBLES)break;const wob=1+Math.sin(time*9+b.ph)*.12;U.v.set(b.x,b.y,b.z);U.sc.set(b.r*wob,b.r/wob,b.r*wob);U.m4.compose(U.v,U.q,U.sc);U.bubbles.setMatrixAt(n++,U.m4);}
 U.bubbles.count=n;U.bubbles.instanceMatrix.needsUpdate=true;U.bm.opacity=.35+.25*k;
 // light shafts hang from the surface round the camera, sway, turn to face it, and fade with depth
 const depth=Math.max(0,wl-cam.y),deepFade=clamp(1-depth/22,.15,1),day=clamp(scene.daylight??1,.15,1);
 for(const r of U.rays){const u=r.userData,a=u.a+Math.sin(time*.07+u.ph)*.25,x=cam.x+Math.sin(a)*u.d,z=cam.z+Math.cos(a)*u.d;r.scale.set(u.w,u.h,1);r.position.set(x+Math.sin(time*.4+u.ph)*.3,wl-u.h/2+.05,z);r.rotation.set(0,Math.atan2(cam.x-r.position.x,cam.z-r.position.z),Math.sin(time*.3+u.ph)*.08);r.material.opacity=k*.16*deepFade*day*(.7+.3*Math.sin(time*.6+u.ph));}
 // the surface from below: follows the camera, the pattern drifts two ways
 for(let i=0;i<U.top.length;i++){const m=U.top[i];m.position.set(cam.x,wl-.03-i*.02,cam.z);const t=m.material.map;t.offset.set((cam.x/90*t.repeat.x+time*(i?.013:-.009))%1,(-cam.z/90*t.repeat.y+time*(i?-.007:.011))%1);m.material.opacity=k*m.userData.o*day*clamp(1-depth/14,.25,1);}
}
root.CityUnderwater={update,stats:scene=>{const U=scene?.underFx;return U&&!U.failed?{visible:U.g.visible,bubbles:U.list.length,motes:MOTES,rays:RAYS}:{failed:U?.failed||'not built'};}};
})(typeof globalThis!=='undefined'?globalThis:this);
