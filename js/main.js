// rkfc.net — the port: builds the scene, maps scroll to the voyage, wires the picker and the rail.
import * as THREE from '../vendor/three.module.min.js';
import { CONTAINERS } from './data.js';
import { CH, SLOT, makeReefer, makeStacks, makeShip, makeCrane } from './models-a.js';
import { WATER_Y, BED, makeTruck, makeColdStore, makeMarket, makeLand, makeWater, makeSky, makeRoute, makeStreetLights, signSprite } from './models-b.js';
import { pose, cameraPose, todAt, skyAt, laneZ, SHIP_Z, INDIA_X, STORE_X, ROAD_Z } from './journey.js';

const root = document.documentElement;
const canvas = document.getElementById('port');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const stages = [...document.querySelectorAll('[data-stage]')];
const railItems = [...document.querySelectorAll('[data-goto]')];
let sel = 0, onSelect = () => {};

// ---------- DOM: works with or without 3D ----------
// The proof photo in the cold-store card: RKFC's own photo of the chosen fruit when one exists.
const PHOTOS = {
  'mandarins-za': ['img/mandarins-top-900.jpg', 'Mandarins in two open cartons, seen from above', 'Mandarins in an RKFC shipment. Photo: RKFC'],
  'oranges-eg': ['img/oranges-carton-900.jpg', 'An open carton of oranges, seen from above', 'Oranges in an RKFC shipment. Photo: RKFC'],
};
const OTHER = ['img/oranges-carton-900.jpg', 'An open carton of oranges, seen from above', 'From an RKFC orange shipment. Photo: RKFC'];

function select(i) {
  sel = i;
  const c = CONTAINERS[i];
  const [src, alt, note] = PHOTOS[c.id] || OTHER;
  document.querySelectorAll('.proof img').forEach((img) => { if (!img.src.endsWith(src)) { img.src = src; img.alt = alt; } });
  document.querySelectorAll('.proof figcaption').forEach((fc) => { fc.textContent = note; });
  document.querySelectorAll('[data-pick]').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.pick === i)));
  document.querySelectorAll('[data-fruit]').forEach((e) => { e.textContent = c.fruit.toLowerCase(); });
  document.querySelectorAll('[data-origin]').forEach((e) => { e.textContent = c.origin; });
  root.style.setProperty('--chosen', c.accent);
  onSelect(i);
}
document.querySelectorAll('[data-pick]').forEach((b) => b.addEventListener('click', () => select(+b.dataset.pick)));
railItems.forEach((b) => b.addEventListener('click', () => {
  const s = stages[+b.dataset.goto], r = s.getBoundingClientRect();
  scrollTo({ top: scrollY + r.top + (+b.dataset.goto === 0 ? 0 : r.height * 0.3), behavior: reduce ? 'auto' : 'smooth' });
}));

let marks = [], journeyEnd = 0;
function measure() {
  marks = stages.map((s) => { const r = s.getBoundingClientRect(); return [r.top + scrollY, r.height]; });
  const last = marks[marks.length - 1];
  journeyEnd = last[0] + last[1];
}
function target() { // scroll → continuous progress 0..7 (stage + u)
  const line = scrollY + innerHeight * 0.5;
  for (let i = marks.length - 1; i >= 1; i--) {
    const [top, h] = marks[i];
    if (line >= top) return Math.min(i + (line - top) / h, marks.length - 1e-4);
  }
  return Math.min(scrollY / Math.max(1, marks[0][1] - innerHeight * 0.5), 0.9999);
}
// One caption over the voyage (the frutanza.in/story pattern): it shows the current stage's card, fading between them.
// The cards themselves stay in the page, so without 3D they still read as before.
const capBox = document.getElementById('cap'), capIn = document.getElementById('capin');
let capStage = -1, capTimer = 0;
function caption(stage) {
  const card = stages[stage] ? stages[stage].querySelector(':scope > .card:not(.card-hero)') : null;
  capBox.classList.toggle('show', !!card && root.classList.contains('port-ready'));
  if (!card || stage === capStage) return;
  capStage = stage;
  capIn.classList.add('out');
  clearTimeout(capTimer);
  capTimer = setTimeout(() => {
    capIn.innerHTML = card.innerHTML;
    capIn.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
    capIn.classList.remove('out');
  }, reduce ? 0 : 200);
}
let shownStage = -1;
function markRail(stage) {
  if (stage === shownStage) return;
  shownStage = stage;
  railItems.forEach((b) => b.toggleAttribute('aria-current', +b.dataset.goto === stage));
  root.dataset.at = String(stage);
}
measure(); addEventListener('resize', measure); addEventListener('load', measure);
// past the voyage: solid header, no rail (works without 3D too)
const past = () => root.classList.toggle('past-voyage', scrollY + innerHeight * 0.5 > journeyEnd);
addEventListener('scroll', past, { passive: true }); past();
select(0);

// ---------- 3D ----------
async function boot() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { root.classList.add('no-3d'); return; }
  await Promise.race([
    Promise.all(['900 64px "Big Shoulders Stencil Display"', '800 64px "Big Shoulders Stencil Display"', '600 20px Barlow'].map((f) => document.fonts.load(f))),
    new Promise((r) => setTimeout(r, 2500)),
  ]);
  const small = Math.min(innerWidth, innerHeight) < 700;
  renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#f0a464', 0.0011);
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 9000);
  const sky = makeSky(); scene.add(sky);
  const water = makeWater(); scene.add(water);
  scene.add(makeLand());
  scene.add(makeStacks({ x0: -104, x1: 62, z0: 31, z1: 79, seed: 11 }));
  scene.add(makeStacks({ x0: 448, x1: 652, z0: 31, z1: 79, seed: 23 }));

  const hemi = new THREE.HemisphereLight('#bcd4ff', '#5c5747', 0.8); scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffffff', 2);
  sun.castShadow = true; sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 600 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
  scene.add(sun, sun.target);

  const ship = makeShip(7); scene.add(ship);
  const others = [makeShip(3), makeShip(5)];
  others[0].rotation.y = Math.PI; others.forEach((s) => scene.add(s));
  const crane0 = makeCrane(), crane1 = makeCrane(), cranes = [crane0, crane1];
  crane1.position.x = INDIA_X; scene.add(crane0, crane1);
  for (const [x, z] of [[-46, -4], [46, 6], [INDIA_X - 46, -20], [INDIA_X + 46, 2]]) {
    const c = makeCrane(); c.position.x = x; c.userData.set(z, 16 + (x % 5)); scene.add(c); cranes.push(c);
  }
  const truck = makeTruck(); truck.position.set(INDIA_X, 0, ROAD_Z); scene.add(truck);
  const store = makeColdStore(); store.position.set(STORE_X + 18, 0, 14); scene.add(store);
  const lamps = makeStreetLights(486, 770, 13.5); scene.add(lamps);
  const dock = new THREE.PointLight('#ffd9a0', 0, 0, 2); dock.position.set(679, 6.5, 12); scene.add(dock);
  for (const [name, z] of [['DELHI', 26], ['MUMBAI', 72]]) { const m = makeMarket(name); m.position.set(846, 0, z); scene.add(m); }
  const routes = [
    makeRoute([[0, 0.6, 12], [0, 0.4, -12], [140, 0.4, -46], [380, 0.4, -46], [INDIA_X, 0.4, -12], [INDIA_X, 0.6, ROAD_Z], [770, 0.6, ROAD_Z], [818, 0.6, 32]]),
    makeRoute([[770, 0.6, ROAD_Z], [790, 0.6, 40], [818, 0.6, 78]]),
  ];
  routes.forEach((r) => scene.add(r));
  const labels = [['YOUR PORT', 0, 52, 46], ['AT SEA', 260, 34, -60], ['INDIAN PORT', INDIA_X, 52, 46], ['COLD STORE', STORE_X + 18, 38, 30]].map(([t, x, y, z]) => {
    const s = signSprite(t); s.position.set(x, y * 1.4, z); s.scale.set(64, 16, 1); s.material.transparent = true; s.material.opacity = 0; scene.add(s); return s;
  });

  const reefers = CONTAINERS.map((spec, i) => {
    const r = makeReefer(spec); r.position.set(0, CH / 2, laneZ(i)); scene.add(r); return r;
  });
  const bodies = reefers.map((r) => r.userData.body);
  onSelect = (i) => {
    reefers.forEach((r, k) => {
      r.userData.setSelected(k === i);
      if (k !== i) { scene.add(r); r.position.set(0, CH / 2, laneZ(k)); r.userData.setDoors(0); }
    });
  };
  onSelect(sel);

  // click or hover a reefer on the quay to choose it
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  const hit = (e) => {
    if (Ps > 0.95) return -1;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const h = ray.intersectObjects(bodies, false)[0];
    return h ? CONTAINERS.findIndex((c) => c.id === h.object.userData.containerId) : -1;
  };
  canvas.addEventListener('click', (e) => { const i = hit(e); if (i >= 0) select(i); });
  canvas.addEventListener('pointermove', (e) => { canvas.style.cursor = hit(e) >= 0 ? 'pointer' : ''; });

  function size() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  size(); addEventListener('resize', size);

  const clock = new THREE.Clock(), focus = new THREE.Vector3(), look = new THREE.Vector3(), ROW = new THREE.Vector3(0, CH / 2, 13.5);
  const waterDay = new THREE.Color('#1c4a6e'), waterNight = new THREE.Color('#0a1626'), white = new THREE.Color('#ffffff'), moon = new THREE.Color('#7f95d6');
  let Ps = target(), ready = false;

  function frame() {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    const dt = Math.min(clock.getDelta(), 0.1), t = clock.elapsedTime, Pt = target();
    Ps = reduce ? Pt : Ps + (Pt - Ps) * (1 - Math.exp(-dt * 4.5));
    if (Math.abs(Pt - Ps) < 1e-4) Ps = Pt;
    const stage = Math.min(6, Math.floor(Ps)), u = Ps - stage;
    markRail(stage); caption(stage);
    if (ready && scrollY > journeyEnd + innerHeight) return; // page below the journey covers the canvas

    const p = pose(stage, u, sel), chosen = reefers[sel];
    const bob = stage === 2 && !reduce ? Math.sin(Math.PI * u) : 0;
    ship.position.set(p.shipX, WATER_Y + 0.18 * bob * Math.sin(t * 1.1), SHIP_Z);
    ship.rotation.x = 0.012 * bob * Math.sin(t * 0.8);
    others[0].position.set(900 - ((t * 4) % 1300), WATER_Y, -150);
    others[1].position.set(-250 + ((t * 3) % 1300), WATER_Y, -300);
    crane0.userData.set(...p.crane0); crane1.userData.set(...p.crane1);
    truck.position.x = p.truckX; truck.userData.roll(p.truckX - INDIA_X);

    const want = p.holder === 'ship' ? ship : p.holder === 'truck' ? truck : scene;
    if (chosen.parent !== want) want.add(chosen);
    if (p.holder === 'ship') chosen.position.copy(SLOT);
    else if (p.holder === 'truck') chosen.position.set(0, BED + CH / 2, 0);
    else if (p.holder === 'world') chosen.position.set(...p.c);
    else chosen.position.set(0, CH / 2, laneZ(sel));
    chosen.userData.setDoors(p.doors);
    routes[0].userData.reveal(p.route * 1.12); routes[1].userData.reveal((p.route - 0.75) / 0.25);
    labels.forEach((s) => { s.material.opacity = Math.min(1, p.route * 2.5); });

    scene.updateMatrixWorld();
    chosen.getWorldPosition(focus);
    if (stage <= 1) { // the hero frames the whole row; loading then settles on the chosen container
      const k = stage === 0 ? 0 : Math.min(1, u / 0.3), e = k * k * (3 - 2 * k);
      focus.lerpVectors(ROW, look.copy(focus), e);
    }
    const cp = cameraPose(stage, u), portrait = innerWidth < innerHeight * 0.9;
    camera.position.copy(focus).addScaledVector(cp.off, portrait ? 1.5 : 1);
    camera.lookAt(look.copy(focus).add(cp.look));
    const w = innerWidth, h = innerHeight;
    // phones: hero text sits on top (subject low), story cards sit low (subject high)
    // desktop: the caption sits bottom-left, so the action is framed a little right and up of centre
    const k = Math.min(1, Ps);
    if (portrait) camera.setViewOffset(w, h, 0, h * THREE.MathUtils.lerp(-0.3, 0.2, k), w, h);
    else {
      const story = 0.08 + 0.4 * Math.max(0, cp.shift), sx = stage === 0 ? THREE.MathUtils.lerp(cp.shift, story, k) : story;
      camera.setViewOffset(w, h, -sx * w, h * 0.06 * (stage === 0 ? k : 1), w, h);
    }
    sky.position.copy(camera.position);

    const s = skyAt(todAt(stage, u)), U = sky.userData.u;
    U.top.value.copy(s.top); U.horizon.value.copy(s.horizon); U.sunColor.value.copy(s.sun); U.sunDir.value.copy(s.dir);
    scene.fog.color.copy(s.horizon).lerp(s.top, 0.22);
    scene.fog.density = stage === 6 ? THREE.MathUtils.lerp(0.0011, 0.00028, Math.min(1, u * 1.6)) : 0.0011;
    sun.color.copy(s.sun); sun.intensity = s.intensity;
    sun.position.copy(focus).addScaledVector(look.copy(s.dir).setY(Math.max(0.12, s.dir.y)).normalize(), 260);
    sun.target.position.copy(focus);
    hemi.color.copy(s.top).lerp(white, 0.55).lerp(moon, s.night * 0.6); hemi.intensity = 0.62 + 0.75 * (1 - s.night);
    water.material.color.copy(waterDay).lerp(waterNight, s.night);
    if (!reduce) water.userData.flow(t);
    cranes.forEach((c) => { c.userData.lamp.material.emissiveIntensity = 3 * s.night; });
    truck.userData.night(s.night); store.userData.night(s.night); lamps.userData.night(s.night);
    dock.intensity = 140 * s.night * (stage >= 5 ? 1 : 0.25);
    ship.userData.glass.material.emissive.setRGB(0.9 * s.night, 0.75 * s.night, 0.45 * s.night);
    renderer.toneMappingExposure = 1.22 + 0.25 * s.night;

    renderer.render(scene, camera);
    if (!ready) { ready = true; root.classList.add('port-ready'); }
  }
  frame();
}
boot().catch((e) => { console.error(e); root.classList.add('no-3d'); });
