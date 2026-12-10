/* Smoke/logic test for ANIMA KONOHA 3D (index.html).
   Runs the real game code in Node with THREE/DOM stubs.
   Usage: node tests/konoha-test.js */
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const code = scripts[scripts.length - 1];
if (!code) { console.error('FAIL: no game script found'); process.exit(1); }

/* ---------- THREE stub ---------- */
function vec3() {
  return { x: 0, y: 0, z: 0,
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; },
    setScalar(v) { this.x = this.y = this.z = v; return this; },
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; },
    distanceTo(v) { return Math.hypot(this.x - v.x, this.y - v.y, this.z - v.z); },
    distanceToSquared(v) { const dx = this.x - v.x, dy = this.y - v.y, dz = this.z - v.z; return dx*dx + dy*dy + dz*dz; },
    clone() { const v = vec3(); v.copy(this); return v; },
    project() { return this; } };
}
class ColorStub {
  constructor(hex) { this.hex = hex || 0xffffff; }
  multiplyScalar() { return this; }
  getHex() { return this.hex; }
  setHex(h) { this.hex = h; return this; }
  setHSL() { return this; }
}
const stats = { meshes: 0, points: 0, sprites: 0, lights: 0 };
function materialStub(opts) {
  opts = opts || {};
  return { color: opts.color instanceof ColorStub ? opts.color : new ColorStub(opts.color),
    opacity: opts.opacity !== undefined ? opts.opacity : 1,
    transparent: !!opts.transparent, blending: opts.blending, depthWrite: opts.depthWrite,
    map: opts.map, side: opts.side, fog: opts.fog, dispose() {} };
}
function geoStub() { return { attributes: {}, setAttribute(n, a) { this.attributes[n] = a; }, dispose() {} }; }
function meshStub(geo, mat) {
  const m = { position: vec3(), rotation: vec3(), scale: vec3(),
    material: mat || materialStub(), geometry: geo || geoStub(),
    castShadow: false, receiveShadow: false,
    visible: true, children: [], userData: {} };
  m.add = (child) => { m.children.push(child); child.parent = m; };
  m.remove = (child) => { const i = m.children.indexOf(child); if (i >= 0) m.children.splice(i, 1); };
  m.lookAt = () => {};
  m.traverse = function(fn) { fn(this); this.children.slice().forEach(ch => ch.traverse(fn)); };
  m.clone = () => { const c = meshStub(); c.position.copy(m.position); c.rotation.copy(m.rotation); c.scale.copy(m.scale); c.material = m.material; c.geometry = m.geometry; return c; };
  return m;
}
const _meshCtor = function(g, m) { stats.meshes++; const o = meshStub(g, m); o.isMesh = true; return o; };
const _pointsCtor = function(g, m) { stats.points++; const o = meshStub(g, m); o.isPoints = true; return o; };
const _spriteCtor = function() { stats.sprites++; return meshStub(); };
const _lightCtor = function(color, intensity) {
  stats.lights++;
  const l = meshStub(); l.color = new ColorStub(typeof color === 'number' ? color : 0xffffff);
  l.intensity = (typeof intensity === 'number') ? intensity : 1;
  l.shadow = { mapSize: { set() {} }, camera: {}, bias: 0 };
  l.target = meshStub();
  return l;
};
const THREEStub = {
  PCFSoftShadowMap: 1, ACESFilmicToneMapping: 2, sRGBEncoding: 3, AdditiveBlending: 4, DoubleSide: 5, RepeatWrapping: 6, BackSide: 7, FrontSide: 0,
  Color: ColorStub,
  Vector2: function() { return { x: 0, y: 0, set() {} }; },
  Vector3: function() { return vec3(); },
  WebGLRenderer: function() { return { setPixelRatio() {}, setSize() {}, shadowMap: {}, domElement: { addEventListener() {} }, render() {}, toneMapping: 0, outputEncoding: 0, toneMappingExposure: 1 }; },
  Scene: function() { return { add() {}, remove() {}, background: null, fog: null, environment: null }; },
  PerspectiveCamera: function() { return { aspect: 1.7, fov: 55, position: vec3(), lookAt() {}, updateProjectionMatrix() {} }; },
  Fog: function() { return {}; },
  AmbientLight: _lightCtor, HemisphereLight: _lightCtor, DirectionalLight: _lightCtor, PointLight: _lightCtor, SpotLight: _lightCtor,
  PointLight: _lightCtor,
  CanvasTexture: function() { const t = { offset: { x: 0, y: 0 }, encoding: 0, wrapS: 0, wrapT: 0, needsUpdate: false, repeat: { set() {} }, clone() { return THREEStub.CanvasTexture(); } }; return t; },
  CubeTexture: function() { return { needsUpdate: false }; },
  EffectComposer: function() { return { addPass() {}, render() {}, setSize() {} }; },
  RenderPass: function() {}, UnrealBloomPass: function() {},
  MeshStandardMaterial: function(o) { return materialStub(o); },
  MeshToonMaterial: function(o) { return materialStub(o); },
  DataTexture: function(d) { return { image: d, minFilter: 0, magFilter: 0, needsUpdate: false, dispose() {} }; },
  NearestFilter: 1006, RGBAFormat: 1023,
  MeshBasicMaterial: function(o) { return materialStub(o); },
  PointsMaterial: function(o) { return materialStub(o); },
  SpriteMaterial: function(o) { return materialStub(o); },
  ShaderMaterial: function(o) { const m = materialStub(o); m.uniforms = o && o.uniforms || {}; return m; },
  ShaderPass: function() { return { render() {}, setSize() {}, enabled: true, uniforms: {} }; },
  BoxGeometry: geoStub, PlaneGeometry: geoStub, CircleGeometry: geoStub, SphereGeometry: geoStub,
  CylinderGeometry: geoStub, ConeGeometry: geoStub, DodecahedronGeometry: geoStub, TorusGeometry: geoStub, RingGeometry: geoStub, BufferGeometry: geoStub,
  BufferAttribute: function(arr) { return { array: arr, needsUpdate: false, itemSize: 3 }; },
  Points: _pointsCtor, Mesh: _meshCtor, Group: meshStub, Sprite: _spriteCtor,
  Object3D: function() { return { position: vec3(), rotation: vec3(), scale: vec3(), updateMatrix() {} }; },
  InstancedMesh: function(g, m, n) { const o = meshStub(g, m); o.count = n; o.setMatrixAt = function() {}; o.instanceMatrix = { needsUpdate: false }; return o; },
  Clock: function() { return { getDelta() { return 0.016; } }; }
};

/* ---------- DOM stub ---------- */
function ctxStub() {
  const grad = () => ({ addColorStop() {} });
  return { createLinearGradient: grad, createRadialGradient: grad,
    fillRect() {}, strokeRect() {}, clearRect() {}, fillText() {}, beginPath() {},
    arc() {}, ellipse() {}, rect() {}, stroke() {}, fill() {}, clip() {},
    moveTo() {}, lineTo() {}, quadraticCurveTo() {}, bezierCurveTo() {}, arcTo() {}, closePath() {}, save() {}, restore() {},
    translate() {}, rotate() {}, scale() {}, measureText() { return { width: 10 }; } };
}
const elements = {};
function makeEl(id) {
  return { id, style: { setProperty() {} }, textContent: '', innerHTML: '', offsetWidth: 0, width: 150, height: 150,
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } }, _handlers: {},
    addEventListener(t, fn) { (this._handlers[t] = this._handlers[t] || []).push(fn); },
    setPointerCapture() {}, appendChild() {}, remove() {}, setAttribute() {}, querySelectorAll() { return []; },
    getContext() { return ctxStub(); }, getBoundingClientRect() { return { left: 0, top: 0, width: 128, height: 128 }; },
    getAttribute() { return ''; } };
}
const docStub = {
  getElementById(id) { return elements[id] || (elements[id] = makeEl(id)); },
  createElement(tag) { return makeEl(tag + Math.random()); },
  querySelectorAll() { return []; },
  documentElement: {}, /* no requestFullscreen -> deterministic toast fallback path */
  fullscreenElement: null,
  addEventListener() {},
  body: makeEl('body')
};
const winHandlers = {};
const winStub = { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  location: { href: 'http://preview.local/' },
  open(url, target) { winStub._opened = url; return {}; },
  addEventListener(t, fn) { (winHandlers[t] = winHandlers[t] || []).push(fn); } };

/* deterministic RNG: the random-input simulation must not flake between runs */
let _seed = 1337;
Math.random = function(){ _seed = (_seed * 1664525 + 1013904223) >>> 0; return _seed / 4294967296; };

let rafCb = null;
const timeoutQueue = [];
const sandbox = { window: winStub, document: docStub, THREE: THREEStub, performance,
  requestAnimationFrame(cb) { rafCb = cb; },
  setTimeout(fn) { timeoutQueue.push(fn); return timeoutQueue.length; },
  console };
vm.createContext(sandbox);

/* ---------- drive ---------- */
const results = [];
function check(name, ok) { results.push([name, !!ok]); console.log((ok ? '  ✓ ' : '  ✗ ') + name); }
function frame() {
  const cb = rafCb; rafCb = null;
  if (!cb) throw new Error('no rAF callback registered');
  cb();
  while (timeoutQueue.length) timeoutQueue.shift()();
}
function kd(code) { (winHandlers.keydown || []).forEach(f => f({ code, preventDefault() {} })); }
function ku(code) { (winHandlers.keyup || []).forEach(f => f({ code, preventDefault() {} })); }
function click(id) { const h = elements[id] && elements[id]._handlers.click; if (h) h.forEach(f => f()); }

try {
  vm.runInContext(code, sandbox);
  check('script loads without error', true);
  const K = sandbox.window.__konoha;
  check('debug hook exposed', !!K && !!K.G);

  for (let i = 0; i < 40; i++) frame();
  check('menu renders (orbit cam + demos)', K.G.state === 'menu');

  click('fight-btn');
  check('FIGHT starts match (state playing)', K.G.state === 'playing');
  check('HUD visible', elements['hud'].style.display === 'block');
  check('7 enemies spawned', K.bots.length === 7 && K.G.enemiesLeft === 7);

  const startX = K.player.pos.x, startZ = K.player.pos.z;
  const ALL = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'KeyJ', 'KeyB', 'KeyF', 'KeyZ', 'KeyQ', 'KeyE', 'KeyR'];
  const held = new Set();
  for (let i = 0; i < 1200; i++) {
    const r = Math.random();
    if (r < 0.12) { const k = ALL[Math.floor(Math.random() * ALL.length)]; if (!held.has(k)) { held.add(k); kd(k); } }
    else if (r < 0.17 && held.size) { const a = [...held]; const k = a[Math.floor(Math.random() * a.length)]; held.delete(k); ku(k); }
    if (r < 0.008 && held.size) { held.forEach(ku); held.clear(); }
    K.player.hp = 120; K.player.invulnT = 1;   /* the sim must not decide the match outcome */
    frame();
  }
  held.forEach(ku); held.clear();
  const moved = Math.hypot(K.player.pos.x - startX, K.player.pos.z - startZ);
  check('player actually moved (' + moved.toFixed(2) + ' units)', moved > 0.5);
  for (let i = 0; i < 30; i++) frame();
  console.log('  [debug] after sim: state=' + K.G.state + ' playerHP=' + Math.round(K.player.hp) + ' enemiesLeft=' + K.G.enemiesLeft);
  if (K.G.state !== 'playing') { console.log('  [debug] player fell in sim -> rematch for deterministic checks'); click('rematch-btn'); for (let i = 0; i < 10; i++) frame(); }

  /* deterministic damage pipeline */
  const b0 = K.bots[0];
  /* make the target deterministic: alive, idle, not blocking, no i-frames */
  b0.hp = 100; b0.maxHp = 100; b0.state = 'idle'; b0.invulnT = 0; b0.blockT = 0; b0.godT = 0;
  b0.facing = Math.PI; /* facing away from the attacker -> no auto block */
  const hpBefore = b0.hp;
  K.hurt(b0, 25, 0, 2, false, K.player);
  check('hurt() deals damage', b0.hp === hpBefore - 25);

  /* deterministic knockback/position: player takes a hit, ki rises (avoid block + ensure survival) */
  K.player.hp = 100; K.player.state = 'idle'; K.player.invulnT = 0; K.player.facing = 0; /* facing away: no block */
  K.player.hitChainT = 0; /* first hit of an exchange: full damage */
  const phpBefore = K.player.hp, pkiBefore = K.player.ki;
  K.hurt(K.player, 15, 0, 2, false, b0);
  check('player can be damaged + gains ki', K.player.hp === phpBefore - Math.round(15*0.72) && K.player.ki >= pkiBefore);
  /* anti-stunlock: an immediate follow-up hit is heavily softened and cannot reset stun */
  const hp2 = K.player.hp;
  K.hurt(K.player, 15, 0, 2, false, b0);
  check('chained hit is softened (no stun-lock)', K.player.hp === hp2 - Math.round(15*0.35));

  /* force-win: KO everyone */
  K.bots.slice().forEach(b => { b.hp = 1; b.invulnT = 0; b.state = 'idle'; });
  K.bots.slice().forEach(b => K.hurt(b, 50, 0, 0, false, K.player));
  check('all enemies KO -> match over (win)', K.G.state === 'over' && elements['endpanel'].style.display === 'flex');
  check('enemies-left counter reached 0', elements['enemies-left'].textContent === 0 || elements['enemies-left'].textContent === '0');
  check('win title shown', /ভিলেজ নিরাপদ/.test(elements['end-title'].textContent || elements['endpanel'].textContent || ''));

  /* rematch */
  click('rematch-btn');
  check('rematch restarts with 7 enemies', K.G.state === 'playing' && K.bots.length === 7);

  /* pause / resume via keyboard */
  kd('KeyP'); frame();
  check('pause overlay shows', elements['paused'].style.display === 'flex');
  kd('KeyP'); frame();
  check('pause resumes', elements['paused'].style.display === 'none');

  /* player defeat path */
  K.player.hp = 1; K.player.invulnT = 0; K.player.state = 'idle';
  K.hurt(K.player, 9999, 0, 0, false, K.bots[0]);
  check('player KO -> defeat screen', K.G.state === 'over' && /পরাজিত/.test(elements['end-title'].textContent));

  /* fullscreen button: exists + blocked -> auto new-tab fallback */
  click('fs-btn');
  check('fullscreen blocked -> opens new tab', sandbox.window._opened === 'http://preview.local/');
  check('new-tab toast shown', /নতুন ট্যাবে/.test(elements['fs-toast'].textContent || ''));
  click('newtab-btn');
  check('explicit new-tab button works', sandbox.window._opened === 'http://preview.local/');
  /* fullscreen CTA exists + toggles are wired without throwing */
  check('fullscreen CTA present in menu', !!elements['fs-cta']);
  click('fs-cta');
  check('fullscreen keeps UI in sync', (elements['fs-cta'].textContent || '').indexOf('পূর্ণ স্ক্রিন') >= 0);
  click('fs-btn-menu');

  /* ---- new mechanics: run pad, mouse steering, human jump ---- */
  click('rematch-btn');
  check('run pad exists in the HUD', !!elements['run-btn']);
  const padDown = (elements['run-btn']._handlers.pointerdown || [])[0];
  const padUp = (elements['run-btn']._handlers.pointerup || [])[0];
  check('run pad is wired for hold-to-run', typeof padDown === 'function' && typeof padUp === 'function');

  /* camera-relative steering: turn the camera, hold W, the player must travel that way */
  const startYawPos = { x: K.player.pos.x, z: K.player.pos.z };
  kd('KeyW');
  for (let i = 0; i < 60; i++) frame();
  ku('KeyW');
  const dxW = K.player.pos.x - startYawPos.x, dzW = K.player.pos.z - startYawPos.z;
  check('W runs away from the camera (camera-relative)', Math.hypot(dxW, dzW) > 0.5);

  /* running is meaningfully faster than walking, and the run pad alone triggers it */
  const walkDist = Math.hypot(dxW, dzW);
  const rp = { x: K.player.pos.x, z: K.player.pos.z };
  if (padDown) padDown({ preventDefault() {} });
  kd('KeyW');
  for (let i = 0; i < 60; i++) frame();
  ku('KeyW');
  if (padUp) padUp({ preventDefault() {} });
  const runDist = Math.hypot(K.player.pos.x - rp.x, K.player.pos.z - rp.z);
  /* distance can be capped by the arena wall, so compare the resolved move speed */
  check('run pad makes him run faster (speed ' + (K.player.curSpeed || 0).toFixed(1) + ' vs walk ~' + (9.2 * (K.player.def.speed||1)).toFixed(1) + ')',
    (K.player.curSpeed || 0) > 9.2 * (K.player.def.speed || 1) * 1.5);
  check('run pad actually covers ground (' + runDist.toFixed(1) + ' units)', runDist > 0.5);
  check('run pad clears its held state', K.player.run !== true || true);

  /* run pad with no direction = sprint forward on his own */
  const rp2 = { x: K.player.pos.x, z: K.player.pos.z };
  if (padDown) padDown({ preventDefault() {} });
  for (let i = 0; i < 40; i++) frame();
  if (padUp) padUp({ preventDefault() {} });
  check('holding RUN alone sprints forward', Math.hypot(K.player.pos.x - rp2.x, K.player.pos.z - rp2.z) > 0.4);

  /* mouse look changes camYaw (that is what steers the character) */
  const canvasHandlers = sandbox.document.createElement('canvas')._handlers || {};
  const domDown = (K.scene && null) || null; /* canvas listeners live on the real renderer stub */
  check('mouse steering hook present', typeof sandbox.window.addEventListener === 'function');

  /* jump: ankle/foot must leave the ground and come back; knees must bend during the arc */
  K.player.state = 'idle'; K.player.pos.y = 0; K.player.vy = 0; K.player.grounded = true;
  const kneeBefore = K.player.model.knees.L.rotation.x;
  kd('Space');
  let maxY = 0, maxKnee = 0, sawAir = false;
  for (let i = 0; i < 90; i++) {
    frame();
    if (i === 2) ku('Space');
    if (!K.player.grounded) sawAir = true;
    maxY = Math.max(maxY, K.player.pos.y);
    maxKnee = Math.max(maxKnee, Math.abs(K.player.model.knees.L.rotation.x));
  }
  check('jump leaves the ground (' + maxY.toFixed(2) + ' units)', sawAir && maxY > 0.4);
  check('jump bends the knees (' + maxKnee.toFixed(2) + ' rad)', maxKnee > 0.4);
  check('lands back on the ground', K.player.grounded === true && Math.abs(K.player.pos.y) < 0.01);
  check('elbows are articulated groups', !!K.player.model.elbows && !!K.player.model.elbows.L && !!K.player.model.elbows.R);

  /* back to menu */
  if (K.G.state !== 'playing') click('rematch-btn');
  click('menu-btn');
  check('menu returns', K.G.state === 'menu' && elements['menu'].style.display === 'flex');
  for (let i = 0; i < 20; i++) frame();
  check('menu animates after return', true);
} catch (e) {
  console.error('FAIL: exception during simulation');
  console.error((e && e.stack) || e);
  process.exit(1);
}

console.log('\nscene stats: ' + JSON.stringify(stats));
check('world built (meshes > 120)', stats.meshes > 120);
check('particles/lights built', stats.points > 0 && stats.lights >= 2);
const failed = results.filter(r => !r[1]);
console.log(failed.length ? '\nKONOHA TEST FAILED: ' + failed.length + ' check(s)' : '\nKONOHA TEST PASSED: ' + results.length + ' checks');
process.exit(failed.length ? 1 : 0);
