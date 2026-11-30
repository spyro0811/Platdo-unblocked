
/* PLATDO volume effects (V21.1): smoke and fire with depth, used by Drive and the City. No image assets.
 * - Puffs: billowing smoke. Each puff is a round soft ball lit by the scene's sun and sky (bright on the sunny side, darker
 *   underneath), so a cloud of them has volume from every side. Puffs grow, rise, drift and thin out; they are drawn back
 *   to front. new Puffs(T, parent, max, {clock}) -> emit({x,y,z, vx,vy,vz, size, grow, life, color, alpha, rise, drag}),
 *   update(dt) (or let it run off `clock`, a function giving the time in seconds), clear(), setMax(n).
 * - Fire: a real volume of fire. A box whose inside is ray-marched through rising 3D noise, glowing from deep red through
 *   orange to a white-yellow core; it looks right from any side and from above. new Fire(T, {shape: 'flame'|'ball'}) ->
 *   .mesh (scale it to size), .set(time, heat). */
(function (root) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const NOISE = `
float vh(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float vnoise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);
 return mix(mix(mix(vh(i),vh(i+vec3(1,0,0)),f.x),mix(vh(i+vec3(0,1,0)),vh(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(vh(i+vec3(0,0,1)),vh(i+vec3(1,0,1)),f.x),mix(vh(i+vec3(0,1,1)),vh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vnoise(p);p=p*2.03+vec3(1.7,9.2,3.1);a*=.5;}return s;}`;

  // ---- lit smoke puffs -------------------------------------------------------------------------------------------
  const PUFF_VS = `
attribute vec3 iPos;attribute float iSize;attribute vec3 iColor;attribute float iAlpha;attribute float iRot;attribute float iSeed;
varying vec2 vUv;varying vec2 vQ;varying vec3 vColor;varying float vAlpha;varying float vSeed;
void main(){vec4 mv=modelViewMatrix*vec4(iPos,1.);mv.xy+=position.xy*iSize;float c=cos(iRot),s=sin(iRot);
 vQ=vec2(position.x*c-position.y*s,position.x*s+position.y*c)*2.2;vUv=uv;vColor=iColor;vAlpha=iAlpha;vSeed=iSeed;gl_Position=projectionMatrix*mv;}`;
  const PUFF_FS = `
uniform vec3 sunView;uniform vec3 upView;uniform vec3 sun;uniform vec3 ambient;
varying vec2 vUv;varying vec2 vQ;varying vec3 vColor;varying float vAlpha;varying float vSeed;
${NOISE}
void main(){vec2 p=vUv*2.-1.;float r2=dot(p,p);if(r2>1.)discard;
 float n=fbm(vec3(vQ,vSeed)),m=fbm(vec3(vQ*2.1+3.,vSeed*1.3));
 vec3 nrm=normalize(vec3(p,sqrt(max(0.,1.-r2)))+vec3((n-.5)*1.3,(m-.5)*1.3,0.));
 float lit=max(0.,dot(nrm,sunView)),up=dot(nrm,upView)*.5+.5;
 vec3 col=vColor*(ambient*(.36+.56*up)+sun*(.05+lit*1.05));
 float edge=1.-smoothstep(.12,1.,r2+(n-.5)*1.25+(m-.5)*.45);
 float a=edge*vAlpha*(.75+.5*m);if(a<.003)discard;
 gl_FragColor=vec4(col,min(a,1.));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
  const lightCache = new WeakMap(), _v = new Float32Array(3);
  function sceneLights(scene) {
    let L = lightCache.get(scene);
    if (!L || L.frame++ > 240) { L = { sun: null, fill: [], frame: 0 }; scene.traverse(o => { if (o.isDirectionalLight && o.visible && (!L.sun || o.intensity > L.sun.intensity)) L.sun = o; else if ((o.isAmbientLight || o.isHemisphereLight) && o.visible) L.fill.push(o); }); lightCache.set(scene, L); }
    return L;
  }
  class Puffs {
    constructor(T, parent, max = 160, options = {}) {
      this.T = T; this.list = []; this.max = 0; this.limit = 0; this.clock = options.clock || null; this.last = null;
      const quad = new T.PlaneGeometry(1, 1);
      this.geometry = new T.InstancedBufferGeometry(); this.geometry.index = quad.index;
      this.geometry.setAttribute('position', quad.attributes.position); this.geometry.setAttribute('uv', quad.attributes.uv); this.geometry.instanceCount = 0;
      this.material = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { sunView: { value: new T.Vector3(.3, .8, .5) }, upView: { value: new T.Vector3(0, 1, 0) }, sun: { value: new T.Color(.9, .87, .8) }, ambient: { value: new T.Color(.55, .58, .64) } }, vertexShader: PUFF_VS, fragmentShader: PUFF_FS });
      this.mesh = new T.Mesh(this.geometry, this.material); this.mesh.name = '3D smoke'; this.mesh.frustumCulled = false; this.mesh.renderOrder = 3;
      /* the instance data must be filled before three.js uploads it, which is before a mesh's own onBeforeRender: so the puffs register with the scene they are drawn in, and are prepared at the start of every render of it (each camera gets its own back-to-front order) */
      this.mesh.onBeforeRender = (renderer, scene, camera) => { if (!scene.userData.volumePuffs) { const set = scene.userData.volumePuffs = new Set(), prev = scene.onBeforeRender; scene.onBeforeRender = function (r, s, c, rt) { if (typeof prev === 'function') prev.call(this, r, s, c, rt); for (const p of set) if (p.mesh.parent) p.prepare(s, c); else set.delete(p); }; } if (!scene.userData.volumePuffs.has(this)) { scene.userData.volumePuffs.add(this); this.prepare(scene, camera); } };
      this._a = new T.Vector3(); this._b = new T.Vector3(); this._m = new T.Matrix4();
      parent.add(this.mesh); this.setMax(max);
    }
    setMax(n) {
      n = clamp(n | 0, 8, 800); this.limit = n; if (n <= this.max) return; this.max = n; const T = this.T;
      for (const [name, size] of [['iPos', 3], ['iSize', 1], ['iColor', 3], ['iAlpha', 1], ['iRot', 1], ['iSeed', 1]]) this.geometry.setAttribute(name, new T.InstancedBufferAttribute(new Float32Array(n * size), size).setUsage(T.DynamicDrawUsage));
    }
    emit(o) {
      if (!this.limit) return; while (this.list.length >= this.limit) this.list.shift();
      const c = o.color && o.color.isColor ? o.color : (this._c || (this._c = new this.T.Color())).set(o.color || '#d6d9d8');
      this.list.push({ x: o.x, y: o.y, z: o.z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, size: o.size || .6, grow: o.grow ?? 1.4, life: o.life || 2.8, age: 0,
        r: c.r, g: c.g, b: c.b, alpha: o.alpha ?? .55, rise: o.rise ?? .55, drag: o.drag ?? 1.6, floor: Number.isFinite(o.floor) ? o.floor : -Infinity, rot: Math.random() * 6.283, spin: (Math.random() - .5) * .5, seed: Math.random() * 40 });
    }
    update(dt) {
      dt = clamp(Number(dt) || 0, 0, .12); if (!dt) return; const keep = [];
      for (const p of this.list) {
        p.age += dt; if (p.age >= p.life) continue; const k = Math.exp(-p.drag * dt);
        p.vx *= k; p.vz *= k; p.vy = p.vy * k + p.rise * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt; keep.push(p);
      }
      this.list = keep;
    }
    clear() { this.list.length = 0; this.geometry.instanceCount = 0; }
    prepare(scene, camera) {
      if (this.clock) { const now = this.clock(); if (Number.isFinite(now)) { if (this.last !== null) this.update(now - this.last); this.last = now; } }
      const list = this.list, n = Math.min(list.length, this.max); this.geometry.instanceCount = n; if (!n) return;
      // back to front, seen from this camera
      const mw = this.mesh.matrixWorld.elements, cp = camera.position, f = this._a.set(0, 0, -1).transformDirection(camera.matrixWorld);
      for (const p of list) { const wx = mw[0] * p.x + mw[4] * p.y + mw[8] * p.z + mw[12], wy = mw[1] * p.x + mw[5] * p.y + mw[9] * p.z + mw[13], wz = mw[2] * p.x + mw[6] * p.y + mw[10] * p.z + mw[14]; p.depth = (wx - cp.x) * f.x + (wy - cp.y) * f.y + (wz - cp.z) * f.z; }
      const order = list.slice(list.length - n).sort((a, b) => b.depth - a.depth), A = this.geometry.attributes;
      const pos = A.iPos.array, size = A.iSize.array, col = A.iColor.array, al = A.iAlpha.array, rot = A.iRot.array, seed = A.iSeed.array;
      for (let i = 0; i < n; i++) {
        const p = order[i], t = p.age / p.life, fadeIn = Math.min(1, p.age * 6), fadeOut = Math.pow(1 - t, 1.3);
        const sz = p.size + p.grow * p.life * (1 - Math.exp(-p.age * 1.25)) * .62;/* a puff never sinks into the ground it came off (optional emit floor): it is kept a radius above it, so the road never slices it flat */
        pos[i * 3] = p.x; pos[i * 3 + 1] = Math.max(p.y, p.floor + sz * .42); pos[i * 3 + 2] = p.z; size[i] = sz;
        col[i * 3] = p.r; col[i * 3 + 1] = p.g; col[i * 3 + 2] = p.b; al[i] = p.alpha * fadeIn * fadeOut; rot[i] = p.rot; seed[i] = p.seed;
      }
      for (const k of ['iPos', 'iSize', 'iColor', 'iAlpha', 'iRot', 'iSeed']) A[k].needsUpdate = true;
      // lit by the scene's own sun and sky
      const L = sceneLights(scene), U = this.material.uniforms, view = camera.matrixWorldInverse;
      if (L.sun) { this._b.copy(L.sun.position); if (L.sun.target) this._b.sub(L.sun.target.position); this._b.normalize().transformDirection(view); U.sunView.value.copy(this._b); const k = clamp(L.sun.intensity / 2.6, 0, 1.15); U.sun.value.copy(L.sun.color).multiplyScalar(k); }
      else U.sun.value.setRGB(.25, .25, .27);
      let fr = 0, fg = 0, fb = 0; for (const o of L.fill) { const k = o.intensity; fr += o.color.r * k; fg += o.color.g * k; fb += o.color.b * k; if (o.groundColor) { fr += o.groundColor.r * k * .3; fg += o.groundColor.g * k * .3; fb += o.groundColor.b * k * .3; } }
      const s = .55; U.ambient.value.setRGB(clamp(fr * s, .05, .95), clamp(fg * s, .05, .95), clamp(fb * s, .06, .98));
      U.upView.value.set(0, 1, 0).transformDirection(view);
    }
    dispose() { this.mesh.removeFromParent(); this.geometry.dispose(); this.material.dispose(); }
  }

  // ---- ray-marched fire ------------------------------------------------------------------------------------------
  const FIRE_VS = `varying vec3 vObj;varying vec3 vCam;void main(){vObj=position;vCam=(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
  const FIRE_FS = `
uniform float time;uniform float heat;uniform float seed;uniform float shape;
varying vec3 vObj;varying vec3 vCam;
${NOISE}
float density(vec3 q){float h=q.y+.5;
 if(shape<.5){float hh=clamp(h,0.,1.),n=fbm(vec3(q.x*6.,q.y*4.-time*3.4,q.z*6.)+seed),n2=fbm(vec3(q.x*12.,q.y*8.-time*5.2,q.z*12.)+seed*1.7),rad=mix(.42,.02,pow(hh,.7)),r=length(q.xz+vec2(n-.5,n2-.5)*.35*hh),body=1.-r/rad;
  return clamp((body*1.3+(n-.5)*1.6+(n2-.5)*.8-hh*.45)*1.6,0.,1.)*(1.-smoothstep(.7,1.,hh))*smoothstep(0.,.05,hh);}
 float n=fbm(q*3.3+vec3(0.,-time*1.5,0.)+seed),n2=fbm(q*7.1+vec3(0.,-time*2.4,0.)+seed*1.3),r=length(q)*2.+(n-.5)*.8+(n2-.5)*.3;return clamp((1.-r)*2.,0.,1.);}
vec3 ramp(float t){t=clamp(t,0.,1.);vec3 a=vec3(.25,.02,.0),b=vec3(.95,.25,.03),c=vec3(1.,.55,.12),d=vec3(1.,.86,.46);
 return t<.33?mix(a,b,t/.33):t<.66?mix(b,c,(t-.33)/.33):mix(c,d,(t-.66)/.34);}
void main(){vec3 ro=vCam,rd=normalize(vObj-vCam),inv=1./rd,t0=(-.5-ro)*inv,t1=(.5-ro)*inv,mn=min(t0,t1),mx=max(t0,t1);
 float tn=max(max(max(mn.x,mn.y),mn.z),0.),tf=min(min(mx.x,mx.y),mx.z);if(tf<=tn)discard;
 const int N=24;float dt=(tf-tn)/float(N),t=tn+dt*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);
 vec3 col=vec3(0.);float tr=1.;
 for(int i=0;i<N;i++){vec3 p=ro+rd*t;float d=density(p)*heat;
  if(d>.002){float temp=shape<.5?d*(1.05-(p.y+.5)*.8):d*(1.1-length(p)*1.6);col+=ramp(temp)*d*dt*2.2*tr;tr*=exp(-d*dt*2.2);if(tr<.02)break;}t+=dt;}
 if(dot(col,vec3(1.))<.004)discard;
 gl_FragColor=vec4(col*1.1,1.);
 #include <colorspace_fragment>
}`;
  let fireBase = null;
  class Fire {
    constructor(T, options = {}) {
      if (!fireBase) fireBase = { geometry: new T.BoxGeometry(1, 1, 1) };
      this.material = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending, toneMapped: false,
        uniforms: { time: { value: 0 }, heat: { value: 1 }, seed: { value: options.seed ?? Math.random() * 30 }, shape: { value: options.shape === 'ball' ? 1 : 0 } }, vertexShader: FIRE_VS, fragmentShader: FIRE_FS });
      this.mesh = new T.Mesh(fireBase.geometry, this.material); this.mesh.name = options.shape === 'ball' ? '3D fireball' : '3D fire'; this.mesh.renderOrder = 4; this.mesh.userData.volumeFire = this;
    }
    set(time, heat = 1) { this.material.uniforms.time.value = time; this.material.uniforms.heat.value = clamp(heat, 0, 1.6); this.mesh.visible = heat > .01; }
    dispose() { this.mesh.removeFromParent(); this.material.dispose(); }
  }
  root.PlatdoVolumeFX = { Puffs, Fire, sceneLights };
})(typeof window !== 'undefined' ? window : globalThis);
