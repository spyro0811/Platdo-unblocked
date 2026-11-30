
/* PLATDO City: the sea's swells, drawn (V20.2). Game only. The swells themselves are in the shared world's waterHeight
 * (world.seaSwell: three long wave trains rolling in toward the coast, fading out where the water is shallower than about
 * 13 m), so boats, swimmers, splashes and floating things all ride them. The big sea plane is 40 m between points, too
 * coarse to show a swell, so a finer patch (2 m between points, 192 m across) follows the camera with the same material
 * (ripples, depth colour, shore foam and the beach cut-out all come with it) and draws them, fading them out toward its
 * edge (48 to 88 m out), where it meets the big plane, which keeps only the old slow ripple and is let down out of sight
 * under the patch. The beach surf fades its swell the same way (uniform seaNear). Slopes come from the heights next to
 * each point, so the light runs over the swells. Off on the lowest detail. */
(function(root){'use strict';
const SIZE=192,SEG=96,STEP=SIZE/SEG,EVERY=.09,DROP=2.5,FADE0=48,FADE1=88;
const old=(x,z,t)=>.08*Math.sin(x*.025+t*.7)+.055*Math.sin(z*.032-t*.5);
function build(scene){
 const T=scene.T,g=new T.PlaneGeometry(SIZE,SIZE,SEG,SEG);g.rotateX(-Math.PI/2);
 const n=g.attributes.position.count,m=new T.Mesh(g,scene.water.material);m.name='sea-near';m.receiveShadow=true;m.frustumCulled=false;m.renderOrder=scene.water.renderOrder||0;
 scene.environment.add(m);return{mesh:m,geo:g,n,last:-1,h:new Float32Array(n),cx:NaN,cz:NaN};
}
function beach(scene,cx,cz,on){const u=scene.beachSurf?.uniforms?.seaNear;if(u)u.value.set(cx||0,cz||0,on?1:0);}
function off(scene){const S=scene.seaSwellPatch;if(S?.mesh)S.mesh.visible=false;if(S)S.cx=NaN;beach(scene,0,0,false);}
function update(scene){
 const w=scene.world;if(!scene.water||!w?.waterHeight||!w.seaSwell)return;
 const gv=scene.menuGraphics||scene.graphicsValues,P=scene.water.geometry?.parameters,cell=P&&P.widthSegments?P.width/P.widthSegments:4000;
 /* the big plane is let down under the patch; that needs a whole big cell of margin inside the patch */scene.seaSwellMargin=cell+5;
 if(gv?.detail==='low'||SIZE/2-scene.seaSwellMargin<10){off(scene);return;}
 let S=scene.seaSwellPatch;if(!S){try{S=scene.seaSwellPatch=build(scene);}catch(e){scene.seaSwellPatch={failed:String(e)};return;}}if(S.failed)return;
 const cam=scene.camera.position,t=scene.time||0,sea=(x,z)=>w.waterHeight(x,z,t)!==null;
 if(cam.y>220||!(sea(cam.x,cam.z)||sea(cam.x+90,cam.z)||sea(cam.x-90,cam.z)||sea(cam.x,cam.z+90)||sea(cam.x,cam.z-90))){off(scene);return;}
 S.mesh.visible=true;
 const cx=Math.round(cam.x/STEP)*STEP,cz=Math.round(cam.z/STEP)*STEP,moved=cx!==S.cx||cz!==S.cz;
 if(!moved&&t-S.last<EVERY&&t>=S.last)return;S.last=t;S.cx=cx;S.cz=cz;S.mesh.position.set(cx,0,cz);beach(scene,cx,cz,true);
 const pos=S.geo.attributes.position,nor=S.geo.attributes.normal,H=S.h,R=SEG+1;
 for(let i=0;i<S.n;i++){const lx=pos.getX(i),lz=pos.getZ(i),x=cx+lx,z=cz+lz,y=w.waterHeight(x,z,t);if(Number.isFinite(y)){const o=old(x,z,t),e=Math.max(Math.abs(lx),Math.abs(lz)),u=(e-FADE0)/(FADE1-FADE0),k=e<=FADE0?1:e>=FADE1?0:1-u*u*(3-2*u);H[i]=o+(y-o)*k;}else H[i]=-3;pos.setY(i,H[i]);}
 for(let r=0;r<R;r++)for(let c=0;c<R;c++){const i=r*R+c,hl=H[r*R+Math.max(0,c-1)],hr=H[r*R+Math.min(SEG,c+1)],hu=H[Math.max(0,r-1)*R+c],hd=H[Math.min(SEG,r+1)*R+c],dx=(hr-hl)/(STEP*(c>0&&c<SEG?2:1)),dz=(hd-hu)/(STEP*(r>0&&r<SEG?2:1)),l=Math.hypot(dx,1,dz);nor.setXYZ(i,-dx/l,1/l,-dz/l);}
 pos.needsUpdate=true;nor.needsUpdate=true;
}
/* the big plane: the old slow ripple, let down under the patch so the two never cut through each other */
function far(scene,a){
 const t=scene.time||0,S=scene.seaSwellPatch,on=!!(S&&S.mesh&&S.mesh.visible&&Number.isFinite(S.cx)),hx=SIZE/2-(scene.seaSwellMargin||45);
 for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i);let v=old(x,z,t);if(on&&Math.abs(x-S.cx)<hx&&Math.abs(z-S.cz)<hx)v-=DROP;a.setY(i,v);}
 a.needsUpdate=true;
}
root.CitySea={update,far,stats:scene=>{const S=scene?.seaSwellPatch;return S?{visible:!!S.mesh?.visible,at:[S.cx,S.cz],failed:S.failed||null}:null;}};
})(typeof globalThis!=='undefined'?globalThis:this);
