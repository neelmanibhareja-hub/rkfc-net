// Truck, cold store, markets, land, water, sky and the route line.
import * as THREE from '../vendor/three.module.min.js';
import { panelTexture, waterNormal, signSprite } from './textures.js';
import { CL, CW, CH } from './models-a.js';

export const WATER_Y = -1;
export const BED = 1.45; // trailer bed height: container centre sits at BED + CH/2

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, metalness: 0.15, ...o });

function box(parent, w, h, d, x, y, z, m) {
  const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  b.position.set(x, y, z); b.castShadow = true; b.receiveShadow = true; parent.add(b); return b;
}

// Tractor and skeletal trailer, facing +x. Group origin = trailer centre on the road.
export function makeTruck() {
  const g = new THREE.Group();
  const steel = mat('#2b3138'), cab = mat('#1f3f73', { metalness: 0.3, roughness: 0.4 });
  const tyre = new THREE.CylinderGeometry(0.52, 0.52, 0.42, 14).rotateX(Math.PI / 2), rubber = mat('#16191c', { roughness: 0.9 });
  box(g, CL + 0.4, 0.32, 0.5, 0, 1.15, -0.55, steel); box(g, CL + 0.4, 0.32, 0.5, 0, 1.15, 0.55, steel);
  for (const x of [-5.6, 0, 5.6]) box(g, 0.3, 0.2, CW, x, 1.32, 0, steel);
  const wheel = (x, z) => { const w = new THREE.Mesh(tyre, rubber); w.position.set(x, 0.52, z); w.castShadow = true; g.add(w); return w; };
  const wheels = [];
  for (const x of [-4.7, -3.5, -2.3]) for (const z of [-1.0, 1.0]) wheels.push(wheel(x, z));
  box(g, 0.3, 1.1, 0.3, 3.4, 0.55, -0.8, steel); box(g, 0.3, 1.1, 0.3, 3.4, 0.55, 0.8, steel);
  box(g, 5.2, 0.4, 1.2, 6.6, 1.0, 0, steel);                       // tractor chassis
  box(g, 2.3, 2.9, 2.5, 8.3, 2.35, 0, cab);                        // cab
  box(g, 0.06, 1.1, 2.2, 9.47, 2.9, 0, mat('#13202c', { roughness: 0.15, metalness: 0.5 })); // windscreen
  box(g, 0.06, 0.18, 2.5, 9.47, 1.6, 0, mat('#f2f2ee'));           // stripe
  for (const x of [8.6, 5.9, 4.8]) for (const z of [-1.0, 1.0]) wheels.push(wheel(x, z));
  const lights = new THREE.MeshStandardMaterial({ color: '#fff8e1', emissive: '#ffe6a8', emissiveIntensity: 0 });
  box(g, 0.1, 0.25, 0.45, 9.5, 1.35, -0.85, lights); box(g, 0.1, 0.25, 0.45, 9.5, 1.35, 0.85, lights);
  const tail = new THREE.MeshStandardMaterial({ color: '#5a0d0d', emissive: '#ff2a1a', emissiveIntensity: 0 });
  box(g, 0.1, 0.2, 0.4, -CL / 2 - 0.25, 1.1, -0.9, tail); box(g, 0.1, 0.2, 0.4, -CL / 2 - 0.25, 1.1, 0.9, tail);
  const beam = new THREE.SpotLight('#ffe9b8', 0, 90, 0.42, 0.55, 1.3);
  beam.position.set(9.6, 1.5, 0); beam.target.position.set(40, 0, 0);
  g.add(beam, beam.target);
  g.userData = {
    night(k) { lights.emissiveIntensity = 2.4 * k; tail.emissiveIntensity = 1.6 * k; beam.intensity = 260 * k; },
    roll(dist) { for (const w of wheels) w.rotation.z = -dist / 0.52; },
  };
  return g;
}

// A partner cold store beside the road: insulated panels, dock doors facing the road (-z).
export function makeColdStore() {
  const g = new THREE.Group();
  box(g, 64, 14, 32, 0, 7, 16, mat('#ffffff', { map: panelTexture(), roughness: 0.7 }));
  box(g, 65, 0.8, 33, 0, 14.2, 16, mat('#9aa3aa'));
  const glow = new THREE.MeshStandardMaterial({ color: '#fff2cf', emissive: '#ffd98a', emissiveIntensity: 0 });
  for (let i = 0; i < 5; i++) {
    const x = -22 + i * 11;
    box(g, 4, 4.6, 0.3, x, 2.6, -0.05, mat('#39424a'));
    box(g, 5.4, 0.25, 1.6, x, 5.3, -0.8, glow);
  }
  for (let i = 0; i < 4; i++) box(g, 4, 2, 3, -20 + i * 13, 15.6, 20, mat('#c9ced2'));
  g.userData.night = (k) => { glow.emissiveIntensity = 2.2 * k; };
  return g;
}

// A wholesale market: long sheds with pitched roofs and a painted name board.
export function makeMarket(name) {
  const g = new THREE.Group();
  const roof = new THREE.Shape([new THREE.Vector2(-5, 0), new THREE.Vector2(5, 0), new THREE.Vector2(0, 3.2)]);
  const roofGeo = new THREE.ExtrudeGeometry(roof, { depth: 44, bevelEnabled: false }).translate(0, 0, -22).rotateY(Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const z = i * 12;
    box(g, 44, 5, 10, 0, 2.5, z, mat(['#e9e3d2', '#dfe6e0', '#efe0cf'][i]));
    const r = new THREE.Mesh(roofGeo, mat(['#2c7a57', '#a8402f', '#1f4e9c'][i]));
    r.position.set(0, 5, z); r.castShadow = true; g.add(r);
  }
  const sign = signSprite(name, { bg: '#f2b705' });
  sign.position.set(0, 16, 12); sign.scale.set(30, 7.5, 1); g.add(sign);
  g.userData.sign = sign;
  return g;
}

// Ground: two coasts with open sea between, concrete quays, the road and its branches.
export function makeLand() {
  const g = new THREE.Group();
  const earth = mat('#8d9a6c', { roughness: 0.95, metalness: 0 }), concrete = mat('#bdb9ae', { roughness: 0.9, metalness: 0 });
  const slab = (x0, x1, z0, z1, m, y = 0, t = 5) => box(g, x1 - x0, t, z1 - z0, (x0 + x1) / 2, y - t / 2, (z0 + z1) / 2, m);
  slab(-600, 70, 0, 700, earth, -0.05); slab(440, 1500, 0, 700, earth, -0.05);
  slab(-110, 70, 0, 80, concrete); slab(440, 660, 0, 80, concrete);
  const asphalt = mat('#3a3f44', { roughness: 0.95, metalness: 0 }), paint = mat('#f4f1e8');
  const road = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0);
    const r = box(g, len, 0.1, 9, (x0 + x1) / 2, 0.05, (z0 + z1) / 2, asphalt); r.rotation.y = -a;
    for (let d = 3; d < len; d += 8) {
      const m = box(g, 3.6, 0.12, 0.25, x0 + Math.cos(a) * d, 0.06, z0 + Math.sin(a) * d, paint); m.rotation.y = -a;
    }
  };
  road(470, 8, 770, 8); road(770, 8, 815, 32); road(770, 8, 815, 78);
  return g;
}

// Street lights along the port road: lamp heads and soft pools of light on the asphalt (no real lights: cheap on phones).
export function makeStreetLights(x0, x1, z) {
  const g = new THREE.Group(), pole = mat('#59626a'), pools = [];
  const head = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffcf7a', emissiveIntensity: 0 });
  const poolMat = new THREE.MeshBasicMaterial({ color: '#ffcf8a', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  const disc = new THREE.CircleGeometry(9, 28).rotateX(-Math.PI / 2);
  for (let x = x0; x <= x1; x += 32) {
    box(g, 0.35, 10, 0.35, x, 5, z, pole); box(g, 0.3, 0.3, 3.2, x, 10, z - 1.5, pole);
    box(g, 1.2, 0.35, 0.8, x, 9.8, z - 3, head);
    const p = new THREE.Mesh(disc, poolMat); p.position.set(x, 0.14, z - 5); g.add(p); pools.push(p);
  }
  g.userData.night = (k) => { head.emissiveIntensity = 3 * k; poolMat.opacity = 0.32 * k; };
  return g;
}

export function makeWater() {
  const normalMap = waterNormal();
  const w = new THREE.Mesh(new THREE.PlaneGeometry(5000, 5000),
    new THREE.MeshStandardMaterial({ color: '#1c4a6e', roughness: 0.18, metalness: 0.1, normalMap, normalScale: new THREE.Vector2(0.55, 0.55) }));
  w.rotation.x = -Math.PI / 2; w.position.y = WATER_Y; w.receiveShadow = true;
  w.userData.flow = (t) => { normalMap.offset.set(t * 0.012, t * 0.007); };
  return w;
}

// Sky dome: horizon-to-zenith gradient with a sun disc and glow.
export function makeSky() {
  const u = { top: { value: new THREE.Color() }, horizon: { value: new THREE.Color() }, sunColor: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) } };
  const m = new THREE.ShaderMaterial({
    uniforms: u, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top, horizon, sunColor, sunDir; varying vec3 vDir;
      void main(){ float h = max(vDir.y, 0.0); vec3 c = mix(horizon, top, pow(h, 0.55));
        if (vDir.y < 0.0) c = horizon * 0.82;
        float s = max(dot(normalize(vDir), normalize(sunDir)), 0.0);
        c += sunColor * (pow(s, 900.0) * 3.0 + pow(s, 12.0) * 0.28);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(3500, 32, 16), m);
  sky.userData.u = u;
  return sky;
}

// The whole route as a dotted line, revealed dot by dot in the closing overview.
export function makeRoute(points) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.2);
  const n = Math.floor(curve.getLength() / 12);
  const dots = new THREE.InstancedMesh(new THREE.CylinderGeometry(3.6, 3.6, 0.5, 16),
    new THREE.MeshBasicMaterial({ color: '#ff7a1a', fog: false }), n);
  const m = new THREE.Matrix4(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { curve.getPointAt(i / (n - 1), v); m.makeTranslation(v.x, v.y, v.z); dots.setMatrixAt(i, m); }
  dots.count = 0;
  dots.userData = { total: n, reveal(k) { dots.count = Math.round(n * Math.min(1, Math.max(0, k))); } };
  return dots;
}

export { signSprite };
