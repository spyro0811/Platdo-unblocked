
// ---- V18.0 Puper's look --------------------------------------------------------------------------------
// The white Puper wordmark on both front doors (a decal that follows the door's curve and swings with it),
// the lit roof sign (black wordmark on a white face, front and back), and the Puper app's phone icon.
(function(root){'use strict';
  const WORD='assets/images/4c7f276da63265c7af09.png',ICON='assets/images/4c8c6aeef2aba0ba0e30.jpg';
  root.PlatdoAppPics=Object.assign(root.PlatdoAppPics||{},{puper:ICON});
  const ASPECT=1024/312;let kit=null;
  function materials(T){
    if(kit)return kit;
    const word=new T.Texture(),cv=document.createElement('canvas');cv.width=640;cv.height=128;const sign=new T.CanvasTexture(cv);
    for(const t of[word,sign]){if(T.SRGBColorSpace)t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;}
    const paint=img=>{const g=cv.getContext('2d');g.fillStyle='#f4f5f6';g.fillRect(0,0,640,128);g.fillStyle='#17191c';g.fillRect(0,0,640,6);g.fillRect(0,122,640,6);
      if(img){const h=84,w=h*ASPECT;g.save();g.filter='brightness(0)';g.drawImage(img,(640-w)/2,(128-h)/2,w,h);g.restore();}sign.needsUpdate=true;};
    paint(null);
    const img=new Image();img.onload=()=>{word.image=img;word.needsUpdate=true;paint(img);};img.src=WORD;
    kit={decal:new T.MeshStandardMaterial({map:word,color:0xffffff,roughness:.42,metalness:0,alphaTest:.5}),sign:new T.MeshBasicMaterial({map:sign,toneMapped:false,/* seen steeply from above, the face's back shows past the box's edge: both sides drawn (no see-through) */side:T.DoubleSide})};
    kit.decal.name='puper-decal';kit.sign.name='puper-sign';return kit;
  }
  // A grid laid on the body surface between two heights on the side (s) and two lengths (z), lifted along the normal.
  function decal(T,B,q,side,z0,z1,s0,s1,lift){
    const NU=10,NV=4,pos=[],nor=[],uv=[],idx=[],p={x:0,y:0,z:0},n={x:0,y:0,z:0};
    for(let j=0;j<=NV;j++)for(let i=0;i<=NU;i++){const u=i/NU,v=j/NV,z=side>0?z1+(z0-z1)*u:z0+(z1-z0)*u,s=side*(s1+(s0-s1)*v);B.at(s,q(z),p);B.normal(s,q(z),n);
      pos.push(p.x+n.x*lift,p.y+n.y*lift,p.z+n.z*lift);nor.push(n.x,n.y,n.z);uv.push(u,v);}
    for(let j=0;j<NV;j++)for(let i=0;i<NU;i++){const a=j*(NU+1)+i,b=a+1,c=a+NU+1,d=c+1;if(side>0)idx.push(a,c,b,b,c,d);else idx.push(a,b,c,b,d,c);}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);
    /* the winding must face out: check one triangle against its normal and flip if it faces in */
    const P=g.attributes.position,A=new T.Vector3().fromBufferAttribute(P,idx[0]),Bv=new T.Vector3().fromBufferAttribute(P,idx[1]),C=new T.Vector3().fromBufferAttribute(P,idx[2]),f=new T.Vector3().subVectors(Bv,A).cross(new T.Vector3().subVectors(C,A));
    if(f.x*side<0){const r=[];for(let k=0;k<idx.length;k+=3)r.push(idx[k],idx[k+2],idx[k+1]);g.setIndex(r);}
    return g;
  }
  function heightOf(B,q,s,z){const p={x:0,y:0,z:0};B.at(s,q(z),p);return p.y;}
  function brand(group,o){
    const T=o.T||root.THREE,B=o.B,q=o.q,M=materials(T);
    if(B.zDoorF!=null)for(const side of[-1,1]){
      /* on the front door: the wordmark's height fixed by two lines on the door's side, its length by the picture's shape */
      const zA=B.zDoorR+.1,zB=B.zDoorF-.12,zc=(zA+zB)/2,s0=.6,s1=.75,h=heightOf(B,q,s0,zc)-heightOf(B,q,s1,zc),len=Math.min(zB-zA,h*ASPECT);
      const mesh=new T.Mesh(decal(T,B,q,side,zc-len/2,zc+len/2,s0,s1,.009),M.decal);mesh.name='puper-door-logo';mesh.castShadow=false;mesh.receiveShadow=true;
      o.holder('door-'+(side<0?'left':'right')).add(mesh);
    }
    /* the roof sign's two lit faces (the box itself is part of the body) */
    const y=o.roofY+.065;for(const k of[1,-1]){const m=new T.Mesh(/* inside the flat of the sign's face (its corners are rounded 1.5 cm) */new T.PlaneGeometry(.6,.12),M.sign);m.name='puper-sign-face';m.position.set(0,y,-.06+k*.1245);if(k<0)m.rotation.y=Math.PI;group.add(m);}
    group.userData.puper=true;
  }
  root.PlatdoPuperLook={brand,materials,WORD,ICON};
})(window);
