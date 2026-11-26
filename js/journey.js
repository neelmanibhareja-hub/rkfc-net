// The voyage as pure functions of (stage, u): same scroll position, same frame — scrubbing back works.
import * as THREE from '../vendor/three.module.min.js';
import { CH, SLOT } from './models-a.js';
import { WATER_Y, BED } from './models-b.js';

export const SHIP_Z = -16, INDIA_X = 520, STORE_X = 690, ROAD_Z = 8;
const SLOT_Z = SHIP_Z + SLOT.z, SLOT_TOP = WATER_Y + SLOT.y + CH / 2, HIGH = 20, TRUCK_TOP = BED + CH;
export const laneZ = (i) => 6 + 3 * i;

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t) => t * t * (3 - 2 * t);
const lerp = (a, b, t) => a + (b - a) * t;
// position of u inside phase [a, b], eased
const ph = (u, a, b) => ease(clamp((u - a) / (b - a)));

// Crane transfer, shared by loading (quay → ship) and unloading (ship → truck).
function transfer(u, from, to, idleZ, P) {
  const s = { trolley: idleZ, spreader: HIGH, carried: false, at: 'from', z: from.z, y: from.top - CH / 2 };
  if (u < P[1]) { s.trolley = lerp(idleZ, from.z, ph(u, P[0], P[1])); }
  else if (u < P[2]) { s.trolley = from.z; s.spreader = lerp(HIGH, from.top, ph(u, P[1], P[2])); }
  else if (u < P[3]) { s.trolley = from.z; s.spreader = lerp(from.top, HIGH, ph(u, P[2], P[3])); s.carried = true; }
  else if (u < P[4]) { s.trolley = lerp(from.z, to.z, ph(u, P[3], P[4])); s.carried = true; }
  else if (u < P[5]) { s.trolley = to.z; s.spreader = lerp(HIGH, to.top, ph(u, P[4], P[5])); s.carried = true; }
  else { s.trolley = to.z; s.spreader = lerp(to.top, HIGH, ph(u, P[5], P[6])); s.at = 'to'; }
  if (s.carried) { s.z = s.trolley; s.y = s.spreader - CH / 2; s.at = 'air'; }
  return s;
}

// Where everything is at (stage, u). `sel` = index of the chosen reefer.
export function pose(stage, u, sel) {
  const p = { shipX: 0, truckX: INDIA_X, crane0: [SLOT_Z, HIGH], crane1: [ROAD_Z, HIGH], holder: 'quay', c: null, doors: 0, route: 0 };
  const quay = { z: laneZ(sel), top: CH };
  if (stage === 1) {
    const s = transfer(u, quay, { z: SLOT_Z, top: SLOT_TOP }, SLOT_Z, [0, .14, .28, .42, .66, .82, 1]);
    p.crane0 = [s.trolley, s.spreader];
    if (s.at === 'air') { p.holder = 'world'; p.c = [0, s.y, s.z]; } else p.holder = s.at === 'from' ? 'quay' : 'ship';
  } else if (stage === 2) {
    p.shipX = lerp(0, INDIA_X, ease(u)); p.holder = 'ship';
  } else if (stage === 3) {
    p.shipX = INDIA_X;
    const s = transfer(u, { z: SLOT_Z, top: SLOT_TOP }, { z: ROAD_Z, top: TRUCK_TOP }, ROAD_Z, [0, .12, .26, .4, .64, .82, 1]);
    p.crane1 = [s.trolley, s.spreader];
    if (s.at === 'air') { p.holder = 'world'; p.c = [INDIA_X, s.y, s.z]; } else p.holder = s.at === 'from' ? 'ship' : 'truck';
  } else if (stage >= 4) {
    p.shipX = INDIA_X; p.holder = 'truck';
    p.truckX = stage === 4 ? lerp(INDIA_X, STORE_X, ease(u)) : STORE_X;
    if (stage === 5) p.doors = ph(u, 0.12, 0.62);
    if (stage === 6) { p.doors = 1 - ph(u, 0.05, 0.3); p.route = ph(u, 0.25, 0.95); }
  }
  return p;
}

// Camera keyframes per stage: offset from the container and look-at offset. `shift` moves the
// subject across the frame so the text panel never covers it (fraction of viewport width).
// Every camera sits outside the cranes' frames (legs at x ±9, z 1 and 25 around each crane).
const K = [
  [[0, [-42, 8.5, 0], [8, 0.5, 0], 0.25], [1, [-41, 9, 0.5], [8, 0.5, -0.5], 0.25]],
  [[0, [-41, 9, 0.5], [8, 0.5, -0.5], 0.25], [0.35, [-34, 16, 30], [6, 3, -10], 0.18], [0.7, [-28, 10, 36], [4, -2, -12], 0.18], [1, [-40, 18, 40], [10, -2, -4], 0.18]],
  [[0, [-40, 18, 40], [10, -2, -4], 0.18], [0.35, [-36, 12, 60], [20, 2, -8], 0.12], [0.7, [8, 16, 68], [20, 0, -6], -0.1], [1, [-70, 22, 30], [20, 4, 0], -0.16]],
  [[0, [-70, 22, 30], [20, 4, 0], -0.16], [0.45, [-52, 20, 52], [8, 2, 4], -0.16], [1, [-30, 13, 40], [8, -1, -2], -0.16]],
  [[0, [-30, 13, 40], [8, -1, -2], -0.16], [0.5, [-34, 10, 24], [14, 0, -2], 0.16], [1, [-24, 4.5, 9], [6, 0.5, 0], 0.16]],
  [[0, [-24, 4.5, 9], [6, 0.5, 0], 0.16], [0.45, [-18, 2.4, 1.5], [-6, 0.6, 0], -0.18], [1, [-12.5, 2, 0.6], [-4, 0.4, 0], -0.18]],
  [[0, [-12.5, 2, 0.6], [-4, 0.4, 0], -0.18], [0.3, [-70, 70, 110], [20, 0, 20], 0.12], [1, [-930, 640, 840], [-300, -3, -8], 0.14]],
];

export function cameraPose(stage, u) {
  const keys = K[stage];
  let i = 0;
  while (i < keys.length - 2 && u > keys[i + 1][0]) i++;
  const [u0, o0, l0, s0] = keys[i], [u1, o1, l1, s1] = keys[i + 1];
  const t = ease(clamp((u - u0) / (u1 - u0)));
  return {
    off: new THREE.Vector3(lerp(o0[0], o1[0], t), lerp(o0[1], o1[1], t), lerp(o0[2], o1[2], t)),
    look: new THREE.Vector3(lerp(l0[0], l1[0], t), lerp(l0[1], l1[1], t), lerp(l0[2], l1[2], t)),
    shift: lerp(s0, s1, t),
  };
}

// Time of day across the voyage: dawn quay → noon sea → dusk port → night road → market morning.
const TOD = [[0, 0.02, 0.06], [1, 0.06, 0.14], [2, 0.14, 0.5], [3, 0.5, 0.62], [4, 0.62, 0.78], [5, 0.78, 0.84], [6, 0.84, 1]];
export const todAt = (stage, u) => lerp(TOD[stage][1], TOD[stage][2], u);

const SKY = [ // tod, zenith, horizon, sun colour, sun intensity, elevation°, azimuth°
  [0.00, '#22375f', '#f0a464', '#ffb07a', 1.5, 8, 200],
  [0.14, '#3a69a8', '#f6c48a', '#ffd2a0', 2.3, 18, 210],
  [0.35, '#2f6fbf', '#bfe0f2', '#fff6e8', 3.0, 58, 250],
  [0.50, '#3d6db0', '#f2d2a8', '#ffe1b8', 2.6, 30, 300],
  [0.60, '#2c2f60', '#ff8f52', '#ff9a5c', 1.6, 6, 320],
  [0.72, '#101a3c', '#3b3f73', '#6a7bd6', 0.5, 20, 30],
  [0.80, '#050a18', '#14223e', '#8fa6ff', 0.4, 45, 30],
  [0.90, '#1a2a52', '#8a6a8c', '#c0a0c0', 0.8, 4, 170],
  [1.00, '#4b84c6', '#f3d7ae', '#ffd9a8', 2.4, 22, 200],
];
const ca = new THREE.Color(), cb = new THREE.Color();
const mix = (a, b, t, out) => out.copy(ca.set(a)).lerp(cb.set(b), t);

export function skyAt(tod) {
  let i = 0;
  while (i < SKY.length - 2 && tod > SKY[i + 1][0]) i++;
  const A = SKY[i], B = SKY[i + 1], t = ease(clamp((tod - A[0]) / (B[0] - A[0])));
  const el = THREE.MathUtils.degToRad(lerp(A[5], B[5], t)), az = THREE.MathUtils.degToRad(lerp(A[6], B[6], t));
  const night = clamp((tod - 0.62) / 0.1) * (1 - clamp((tod - 0.88) / 0.08));
  return {
    top: mix(A[1], B[1], t, new THREE.Color()), horizon: mix(A[2], B[2], t, new THREE.Color()),
    sun: mix(A[3], B[3], t, new THREE.Color()), intensity: lerp(A[4], B[4], t),
    dir: new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el)), night,
  };
}
