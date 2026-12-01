
/* PLATDO City staff uniforms (V21.0). Every restaurant brand dresses its own staff: the person keeps their own face, skin,
 * hair, build and age, and wears the brand's uniform for the job they do: the counter staff of the 16 fast-food brands and
 * the 6-7 shops, the waiters, servers and cooks of the sit-down places and the diner, and the drive-through workers.
 * Game only: the uniform is put on when a person is drawn (the room host still decides who is there), so it works in single
 * player and online alike. dress(entity, appearance) -> the uniform appearance, or null if they do not wear one.
 * An entity says which uniform with entity.uniform = {kind, role} (the dining rooms do), or it is found from a staff
 * member's service (role 'staff'). Colours come from each brand's own building colours. */
(function (root) {
  'use strict';
  const DARK = '#24262b', BLACK = '#1b1c1f', WHITE = '#f4f2ec', CHARCOAL = '#33363b';
  // style: polo | tee | apron (a shirt with an apron over it) | shirt (a dress shirt) | chef (whites)
  // shirt / accent: the top's colour and its trim (panel, stripe) or the apron; cap: a cap in that colour (none if absent)
  const BRANDS = {
    burger: { style: 'polo', shirt: '#c8242b', accent: '#f6c21c', cap: '#f6c21c' },
    chicken: { style: 'polo', shirt: '#1f3a5f', accent: '#c8242b', cap: '#c8242b' },
    pizza: { style: 'apron', shirt: '#b3261e', accent: '#2f7d4f', cap: '#2f5a3d' },
    taco: { style: 'polo', shirt: '#6a3fa0', accent: '#1f9b96', cap: '#1f9b96' },
    coffee: { style: 'apron', shirt: '#2c3134', accent: '#1f4a3c' },
    donut: { style: 'polo', shirt: '#f06fa6', accent: '#f59a2e', cap: '#f59a2e' },
    duke: { style: 'polo', shirt: '#e8762a', accent: '#2a5fa8', cap: '#2a5fa8' },
    mandy: { style: 'polo', shirt: '#a8241c', accent: '#f2c230', cap: '#a8241c' },
    phil: { style: 'polo', shirt: '#b3261e', accent: WHITE },
    tube: { style: 'polo', shirt: '#1f6b3a', accent: '#f2c230', cap: '#1f6b3a' },
    bowl: { style: 'apron', shirt: '#2a2a2a', accent: '#c8342a' },
    duchess: { style: 'polo', shirt: '#c8242b', accent: '#3a8fd0', cap: '#3a8fd0' },
    pals: { style: 'tee', shirt: '#c8242b', accent: WHITE, cap: '#c8242b' },
    shed: { style: 'apron', shirt: '#1f2a26', accent: '#7ed957' },
    wayne: { style: 'tee', shirt: '#1d1d1f', accent: '#f2c230', cap: BLACK },
    wok: { style: 'apron', shirt: '#b3201f', accent: '#e8b23a' },
    // the sit-down places: waiters and servers, and their cooks in whites
    steak: { style: 'shirt', shirt: WHITE, trousers: BLACK, apron: BLACK, cook: 'chef' },
    italian: { style: 'apron', shirt: WHITE, accent: '#2f6b3a', cook: 'chef' },
    casual: { style: 'polo', shirt: '#1f3550', accent: WHITE, pattern: 'stripe', cook: 'apron-dark' },
    diner: { style: 'apron', shirt: '#cfe3ea', accent: '#b8692e', cook: 'chef' },
    // the 6-7 shops
    sixseven: { style: 'polo', shirt: '#0b7a4b', accent: '#f28c28' }
  };
  const UPPER = { polo: 2, tee: 0, apron: 21, shirt: 7, chef: 21 };
  const cache = new Map(), services = new Map();
  let world = null;
  function serviceById(id) {
    const w = root.PlatdoCity?.sim?.world; if (w !== world) { world = w; services.clear(); for (const s of w?.services || []) services.set(s.id, s); }
    return services.get(id) || null;
  }
  // which uniform a person wears, or null
  function which(e) {
    if (!e || e._player || e.sessionPlayer) return null;
    if (e.uniform && BRANDS[e.uniform.kind]) return e.uniform;
    if (e.role !== 'staff' || !e.service) return null;
    const s = serviceById(e.service); if (!s) return null;
    if (s.type === 'six-seven') return { kind: 'sixseven', role: 'counter' };
    if (s.id === 'diner' || s.type === 'diner') return { kind: 'diner', role: 'counter' };
    if (s.type === 'restaurant' && BRANDS[s.restaurant]) return { kind: s.restaurant, role: 'counter' };
    return null;
  }
  // the identity of the person (who they are) with the brand's clothes on
  function outfit(base, u) {
    const P = root.CityPeople, b = BRANDS[u.kind]; if (!P || !b) return null;
    const cook = u.role === 'cook', style = cook ? (b.cook === 'chef' ? 'chef' : b.cook === 'apron-dark' ? 'darkapron' : b.style) : b.style;
    const a = {
      id: base.id, body: base.body, face: base.face, skin: base.skin, hair: base.hair, hairColor: base.hairColor, brows: base.brows,
      facialHair: base.facialHair, movement: base.movement, palette: base.palette, heightScale: base.heightScale, widthScale: base.widthScale,
      age: base.age, family: base.family, accessory: [1, 10].includes(base.accessory) ? base.accessory : 0,
      upper: UPPER[style === 'darkapron' ? 'apron' : style], lower: style === 'shirt' ? 3 : 2, shoe: 0
    };
    for (const k of ['hairHex', 'beardHex']) if (base[k]) a[k] = base[k];
    if (style === 'chef') { a.topColor = WHITE; a.topAccentColor = WHITE; a.bottomColor = '#2b2d33'; }
    else if (style === 'darkapron') { a.topColor = CHARCOAL; a.topAccentColor = BLACK; a.bottomColor = BLACK; }
    else if (style === 'shirt') { a.topColor = b.shirt; a.bottomColor = b.trousers || BLACK; }
    else { a.topColor = b.shirt; a.topAccentColor = b.accent; a.bottomColor = DARK; if (b.pattern && style !== 'apron') a.topPattern = b.pattern; }
    a.shoeColor = BLACK; a.shoeAccentColor = '#3a3c42';
    // a cap at the counter, if the brand has one (not over a tall or full style: puffs, afros, a flat-top, buns)
    if (b.cap && !cook && ![4, 5, 6, 13, 14].includes(base.hair)) { a.hat = 3; a.hatColor = b.cap; }
    a.appearanceKey = (base.appearanceKey || base.id || 'p') + '|uniform:' + u.kind + ':' + (cook ? 'cook' : 'front');
    return (P.validateAppearance?.(a) || []).length ? null : a;
  }
  function dress(e, base) {
    if (!base) return null; const u = which(e); if (!u) return null;
    const key = (base.appearanceKey || base.id) + '|' + u.kind + '|' + u.role;
    if (cache.has(key)) return cache.get(key);
    let a = null; try { a = outfit(base, u); } catch (err) { a = null; }
    if (cache.size > 600) cache.clear(); cache.set(key, a); return a;
  }
  root.CityUniforms = { BRANDS, dress, which, outfit };
})(typeof window !== 'undefined' ? window : globalThis);
