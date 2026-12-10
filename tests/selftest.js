/* Self-test harness: runs the real game logic in Node with THREE/DOM stubs.
   Usage: node tests/selftest.js
   Simulates: menu -> fight -> random play -> KO/round end -> rematch -> menu.
   Fails (exit 1) on any runtime exception or missing game flow milestone. */
const fs = require('fs');
const vm = require('vm');
const path = require('path');

const html = fs.readFileSync(path.join(__dirname, '..', 'stickman-fighter-3d.html'), 'utf8');
const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]);
const code = scripts[scripts.length - 1];
if (!code) { console.error('FAIL: no game script found'); process.exit(1); }

/* ---------- stubs ---------- */
function vec3() {
  return { x: 0, y: 0, z: 0,
    set(x, y, z) { this.x = x; this.y = y; this.z = z; return this; },
    setScalar(v) { this.x = this.y = this.z = v; return this; },
    copy(v) { this.x = v.x; this.y = v.y; this.z = v.z; return this; },
    project() { return this; } };
}
class ColorStub {
  constructor(hex) { this.hex = hex || 0xffffff; }
  multiplyScalar() { return this; }
  getHex() { return this.hex; }
  setHex(h) { this.hex = h; return this; }
  setHSL() { return this; }
}
function materialStub(opts) {
  opts = opts || {};
  return { color: opts.color instanceof ColorStub ? opts.color : new ColorStub(opts.color),
    opacity: opts.opacity !== undefined ? opts.opacity : 1,
    transparent: !!opts.transparent, blending: opts.blending, depthWrite: opts.depthWrite,
    map: opts.map, side: opts.side, dispose() {} };
}
function geoStub() { return { attributes: {}, setAttribute(n, a) { this.attributes[n] = a; }, dispose() {} }; }
function meshStub(geo, mat) {
  const m = { position: vec3(), rotation: vec3(), scale: vec3(),
    material: mat || materialStub(), geometry: geo || geoStub(),
    add() {}, remove() {}, lookAt() {}, castShadow: false, receiveShadow: false,
    visible: true, children: [], userData: {} };
  m.clone = () => { const c = meshStub(); c.position.copy(m.position); c.rotation.copy(m.rotation); c.scale.copy(m.scale); c.material = m.material; c.geometry = m.geometry; return c; };
  return m;
}
const _LightCtor = function(color, intensity) { const l = meshStub(); l.color = new ColorStub(typeof color === 'number' ? color : 0xffffff); l.intensity = (typeof intensity === 'number') ? intensity : 1; l.shadow = { mapSize: { set() {} }, camera: {}, bias: 0 }; return l; };
const lightStub = _LightCtor;
const stats = { meshes: 0, points: 0, sprites: 0, lights: 0 };
const _meshCtor = function(g, m){ stats.meshes++; return meshStub(g, m); };
const _pointsCtor = function(g, m){ stats.points++; return meshStub(g, m); };
const _spriteCtor = function(){ stats.sprites++; return meshStub(); };
const _lightCtor2 = function(c, i){ stats.lights++; return _LightCtor(c, i); };

const THREEStub = {
  PCFSoftShadowMap: 1, ACESFilmicToneMapping: 2, sRGBEncoding: 3, AdditiveBlending: 4, DoubleSide: 5, RepeatWrapping: 6,
  Color: ColorStub,
  Vector2: function () { return { x: 0, y: 0, set() {} }; },
  Vector3: function () { return vec3(); },
  WebGLRenderer: function () { return { setPixelRatio() {}, setSize() {}, shadowMap: {}, domElement: { addEventListener() {} }, render() {}, toneMapping: 0, outputEncoding: 0, toneMappingExposure: 1 }; },
  Scene: function () { return { add() {}, remove() {}, background: null, fog: null, environment: null }; },
  PerspectiveCamera: function () { return { aspect: 1.7, fov: 50, position: vec3(), lookAt() {}, updateProjectionMatrix() {} }; },
  Fog: function () { return {}; },
  AmbientLight: _lightCtor2, HemisphereLight: _lightCtor2, DirectionalLight: _lightCtor2, PointLight: _lightCtor2, SpotLight: _lightCtor2,
  CubeTexture: function () { return { needsUpdate: false }; },
  CanvasTexture: function () { var t = { offset: { x: 0, y: 0 }, encoding: 0, wrapS: 0, wrapT: 0, needsUpdate: false, repeat: { set() {} } }; t.clone = () => { var c = THREEStub.CanvasTexture(); return c; }; return t; },
  EffectComposer: function () { return { addPass() {}, render() {}, setSize() {} }; },
  RenderPass: function () {}, UnrealBloomPass: function () {},
  MeshStandardMaterial: function (o) { return materialStub(o); },
  MeshBasicMaterial: function (o) { return materialStub(o); },
  PointsMaterial: function (o) { return materialStub(o); },
  SpriteMaterial: function (o) { return materialStub(o); },
  BoxGeometry: geoStub, PlaneGeometry: geoStub, CircleGeometry: geoStub, SphereGeometry: geoStub,
  CylinderGeometry: geoStub, ConeGeometry: geoStub, TorusGeometry: geoStub, RingGeometry: geoStub, BufferGeometry: geoStub,
  BufferAttribute: function (arr) { return { array: arr, needsUpdate: false, itemSize: 3 }; },
  Points: _pointsCtor, Mesh: _meshCtor, Group: meshStub, Sprite: _spriteCtor,
  Clock: function () { return { getDelta() { return 0.016; } }; }
};

function ctxStub() {
  return { createLinearGradient: () => ({ addColorStop() {} }), createRadialGradient: () => ({ addColorStop() {} }),
    fillRect() {}, strokeRect() {}, fillText() {}, beginPath() {}, arc() {}, stroke() {}, moveTo() {}, lineTo() {}, fill() {} };
}
const elements = {};
function makeEl(id) {
  return { id, style: {}, textContent: '', offsetWidth: 0, width: 300, height: 150,
    classList: { add() {}, remove() {}, toggle() {} }, _handlers: {},
    addEventListener(t, fn) { (this._handlers[t] = this._handlers[t] || []).push(fn); },
    appendChild() {}, remove() {}, getContext() { return ctxStub(); },
    getAttribute() { return ''; }, querySelectorAll() { return []; } };
}
const docStub = {
  getElementById(id) { return elements[id] || (elements[id] = makeEl(id)); },
  createElement(tag) { return makeEl(tag + Math.random()); },
  querySelectorAll() { return []; }
};
const winHandlers = {};
const winStub = { innerWidth: 1280, innerHeight: 720, devicePixelRatio: 1,
  addEventListener(t, fn) { (winHandlers[t] = winHandlers[t] || []).push(fn); } };

let rafCb = null;
const timeoutQueue = [];
const sandbox = { window: winStub, document: docStub, THREE: THREEStub, performance,
  requestAnimationFrame(cb) { rafCb = cb; },
  setTimeout(fn) { timeoutQueue.push(fn); return timeoutQueue.length; },
  console };
vm.createContext(sandbox);

/* ---------- drive ---------- */
const results = [];
function check(name, ok) { results.push([name, ok]); console.log((ok ? '  ✓ ' : '  ✗ ') + name); }
function frame() {
  const cb = rafCb; rafCb = null;
  if (!cb) throw new Error('no rAF callback registered');
  cb();
  while (timeoutQueue.length) timeoutQueue.shift()();
}
function kd(code) { winHandlers.keydown.forEach(f => f({ code, preventDefault() {} })); }
function ku(code) { winHandlers.keyup.forEach(f => f({ code, preventDefault() {} })); }
function click(id) { const h = elements[id] && elements[id]._handlers.click; if (h) h.forEach(f => f()); }

const seen = { announce: new Set(), hpChanged: false, maxFrames: 0 };
let frames = 0;
try {
  vm.runInContext(code, sandbox);
  check('script loads without error', true);

  for (let i = 0; i < 30; i++) { frame(); frames++; }
  check('menu renders 30 frames (orbit cam)', true);

  click('fight-btn');
  check('FIGHT button starts match (HUD visible)', elements['hud'].style.display === 'block');

  const held = new Set();
  const ALL = ['KeyA', 'KeyD', 'Space', 'KeyB', 'KeyF', 'KeyZ', 'KeyQ', 'KeyW', 'KeyR', 'KeyS', 'KeyK'];
  let endShown = false, pausedTested = false;
  for (let i = 0; i < 25000; i++) {
    const r = Math.random();
    if (r < 0.10) { const k = ALL[Math.floor(Math.random() * ALL.length)]; if (!held.has(k)) { held.add(k); kd(k); } }
    if (r < 0.05 && held.size) { const arr = [...held]; const k = arr[Math.floor(Math.random() * arr.length)]; held.delete(k); ku(k); }
    if (r < 0.015) { held.forEach(k => ku(k)); held.clear(); }
    if (i === 400 && !pausedTested) { pausedTested = true; kd('KeyP'); frame(); frames++;
      check('pause overlay shows', elements['paused'].style.display === 'flex');
      kd('KeyP'); frame(); frames++;
      check('pause resumes', elements['paused'].style.display === 'none'); }
    frame(); frames++;
    seen.announce.add(elements['announce'].textContent);
    const pw = elements['p-hp'].style.width, ew = elements['e-hp'].style.width;
    if ((pw && pw !== '100%') || (ew && ew !== '100%')) seen.hpChanged = true;
    if (elements['endpanel'].style.display === 'flex') { endShown = true; break; }
  }
  check('damage was dealt during fight', seen.hpChanged);
  check('announce saw FIGHT!', seen.announce.has('FIGHT!'));
  check('announce saw K.O.! or TIME UP!', seen.announce.has('K.O.!') || seen.announce.has('TIME UP!'));
  check('match ended (end panel shown)', endShown);
  check('winner text set', !!elements['winner-text'].textContent);

  if (endShown) {
    click('rematch-btn');
    for (let i = 0; i < 120; i++) { frame(); frames++; }
    check('rematch restarts match', elements['hud'].style.display === 'block' && elements['endpanel'].style.display === 'none');
    click('pause-btn'); frame(); frames++;
    check('pause button works', elements['paused'].style.display === 'flex');
    click('quit-btn');
    check('quit returns to menu', elements['menu'].style.display === 'flex');
    for (let i = 0; i < 30; i++) { frame(); frames++; }
    check('menu renders after quit', true);
  }
  console.log('\nFrames simulated: ' + frames);
} catch (e) {
  console.error('FAIL: exception during simulation');
  console.error(e && e.stack || e);
  process.exit(1);
}
check('scene graph built (meshes > 100)', stats.meshes > 100);
check('particle systems built (points > 0)', stats.points > 0);
check('flame sprites built (sprites >= 16)', stats.sprites >= 16);
check('dynamic lights built (lights >= 8)', stats.lights >= 8);
console.log('scene stats: ' + JSON.stringify(stats));
const failed = results.filter(r => !r[1]);
console.log(failed.length ? '\nSELF-TEST FAILED: ' + failed.length + ' check(s)' : '\nSELF-TEST PASSED: ' + results.length + ' checks');
process.exit(failed.length ? 1 : 0);
