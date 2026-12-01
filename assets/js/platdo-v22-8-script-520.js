
/* V21.9: drunk effects in Platdo City. Visual only: nothing here touches walking, running, driving or controls.
 * drink(strength, kind) is called when an alcoholic drink is finished (strength 0..1: a light beer about .25, wine .4, a
 * cocktail .55, a short of spirits .7). Effects build up with more drinks but are capped; a weak drink holds for about two
 * minutes, a strong one for about five, more drinks extend it within reason; then the effect fades smoothly to nothing.
 * Dying clears it at once. What you see: a slow camera sway, soft focus, a faint double image, a slight colour drift.
 * Game time drives it (it waits while the game is paused). Game only. */
(function (root) {
  'use strict';
  const S = { level: 0, hold: 0, t: 0, lastSim: null, renderer: null, ghost: null, ghostCtx: null, canvas: null, filterOn: false };
  const CAP = .85, FADE = 20;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function drink(strength = .3, kind = 'beer') {
    const s = clamp(Number(strength) || 0, 0, 1);
    if (s <= 0) return S.level;
    const dur = s < .3 ? 75 : s < .5 ? 130 : s < .65 ? 190 : 230;
    S.level = Math.min(CAP, S.level + s * .45);
    S.hold = Math.min(540, S.hold > 0 ? Math.max(S.hold, dur) + dur * .35 : dur);
    return S.level;
  }
  function clear() { S.level = 0; S.hold = 0; paint(0); }
  function intensity() { return S.level; }
  function step(dt, sim) {
    const p = sim?.player;
    if (p && ((p.health ?? 100) <= 0 || p.dead || p.mode === 'dead')) { if (S.level > 0) clear(); return; }
    if (!(dt > 0)) return;
    S.t += dt;
    if (S.hold > 0) S.hold = Math.max(0, S.hold - dt);
    else if (S.level > 0) S.level = Math.max(0, S.level - dt * Math.max(.01, S.level) / FADE);
  }
  // the soft focus and colour drift go on the City picture itself; the double image is a faint copy drawn over it
  function paint(I) {
    const c = S.canvas;
    if (!c) return;
    if (I < .01) { if (S.filterOn) { c.style.filter = ''; S.filterOn = false; } if (S.ghost) S.ghost.style.opacity = '0'; return; }
    const t = S.t;
    c.style.filter = `blur(${(.85 * I).toFixed(2)}px) saturate(${(1 + .32 * I).toFixed(3)}) hue-rotate(${(Math.sin(t * .31) * 7 * I).toFixed(2)}deg) contrast(${(1 - .05 * I).toFixed(3)})`;
    S.filterOn = true;
  }
  function ghost(canvas, I) {
    if (I < .18) { if (S.ghost) S.ghost.style.opacity = '0'; return; }
    if (!S.ghost) {
      const g = document.createElement('canvas'); g.id = 'cityDrunkGhost'; g.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;opacity:0;mix-blend-mode:screen';
      canvas.after(g); S.ghost = g; S.ghostCtx = g.getContext('2d');
    }
    const g = S.ghost, w = Math.max(64, canvas.width >> 1), h = Math.max(36, canvas.height >> 1);
    if (g.width !== w || g.height !== h) { g.width = w; g.height = h; }
    const k = clamp((I - .18) / .55, 0, 1), dx = (5 + 4 * Math.sin(S.t * .7)) * k * (w / 640), dy = Math.sin(S.t * .43) * 2 * k * (h / 360);
    S.ghostCtx.clearRect(0, 0, w, h);
    try { S.ghostCtx.drawImage(canvas, dx, dy, w, h); } catch (e) { return; }
    g.style.opacity = (.22 * k).toFixed(3);
  }
  // wrap the City renderer once: a slow sway of the camera for the picture, then the picture effects
  function attach(scene) {
    const r = scene?.renderer;
    if (!r || r.__drunkWrapped) return;
    r.__drunkWrapped = true; S.renderer = r; S.canvas = r.domElement;
    const draw = r.render.bind(r);
    r.render = function (sc, cam) {
      const sim = root.PlatdoCity?.sim;
      if (sim && cam === scene.camera) {
        const now = Number(sim.time);
        if (Number.isFinite(now)) { const dt = S.lastSim === null ? 0 : clamp(now - S.lastSim, 0, .25); S.lastSim = now; step(dt, sim); }
      }
      const I = S.level;
      if (I > .01 && cam === scene.camera && cam.isPerspectiveCamera) {
        const q = cam.quaternion.clone(), t = S.t;
        cam.rotateY(Math.sin(t * .45) * .022 * I); cam.rotateX(Math.sin(t * .33 + 1) * .012 * I); cam.rotateZ(Math.sin(t * .27 + 2) * .03 * I);
        cam.updateMatrixWorld(true);
        draw(sc, cam);
        cam.quaternion.copy(q); cam.updateMatrixWorld(true);
        paint(I); ghost(S.canvas, I);
        return;
      }
      draw(sc, cam);
      if (cam === scene.camera) paint(I);
    };
  }
  // the City scene is made after this file loads: wait for it
  setInterval(() => { const sc = root.PlatdoCity?.scene; if (sc?.renderer) attach(sc); }, 1000);
  root.CityDrunk = { drink, clear, intensity, step, attach, get state() { return { level: S.level, hold: S.hold }; } };
})(typeof window !== 'undefined' ? window : globalThis);
