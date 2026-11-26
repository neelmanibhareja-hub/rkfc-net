// Containers, container yards, the ship and the ship-to-shore crane.
import * as THREE from '../vendor/three.module.min.js';
import { ribTexture, doorTexture, sideTexture, machineryTexture, cartonTexture } from './textures.js';

export const CL = 12.19, CW = 2.44, CH = 2.59; // a 40-foot reefer, in metres
export const DECK = 4.5;                        // ship deck height above the waterline
export const SLOT = new THREE.Vector3(0, DECK + CH * 1.5, 5.08); // our container's place on deck (ship-local)

const RIBS = ribTexture();
const PALETTE = ['#a8402f', '#1f4e9c', '#2c7a57', '#e2711d', '#8b949c', '#c9ced2', '#5b3b6e', '#b3872c', '#1f4e9c', '#a8402f'];

export function rng(seed) { // mulberry32: same yard every visit
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// One of the six reefers on the quay: stencilled doors that open, cartons inside.
export function makeReefer(spec) {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0xffffff, map: RIBS, roughness: 0.5, metalness: 0.15 });
  const side = new THREE.MeshStandardMaterial({ map: sideTexture(spec), roughness: 0.5, metalness: 0.1 });
  const mach = new THREE.MeshStandardMaterial({ map: machineryTexture(), roughness: 0.6 });
  const open = new THREE.MeshBasicMaterial({ visible: false });
  const body = new THREE.Mesh(new THREE.BoxGeometry(CL, CH, CW), [mach, open, steel, steel, side, side]);
  body.castShadow = body.receiveShadow = true;
  body.userData.containerId = spec.id;
  g.add(body);
  g.add(new THREE.Mesh(new THREE.BoxGeometry(CL - 0.08, CH - 0.08, CW - 0.08),
    new THREE.MeshStandardMaterial({ color: 0x353e46, side: THREE.BackSide, roughness: 0.9 })));

  // cartons stacked behind the doors: 3 deep, 5 across, 8 high
  const box = new THREE.BoxGeometry(0.5, 0.27, 0.42);
  const cartons = new THREE.InstancedMesh(box, new THREE.MeshStandardMaterial({ map: cartonTexture(spec), roughness: 0.85 }), 120);
  const m = new THREE.Matrix4();
  let n = 0;
  for (let d = 0; d < 3; d++) for (let a = 0; a < 5; a++) for (let h = 0; h < 8; h++) {
    m.makeTranslation(-CL / 2 + 0.35 + d * 0.52, -CH / 2 + 0.17 + h * 0.275, -0.88 + a * 0.44);
    cartons.setMatrixAt(n++, m);
  }
  g.add(cartons);

  // doors: left half of the painted texture on the -z door, right half on the +z door
  const tex = doorTexture(spec), texR = tex.clone();
  tex.repeat.set(0.5, 1); texR.repeat.set(0.5, 1); texR.offset.set(0.5, 0); texR.needsUpdate = true;
  const doorGeo = new THREE.BoxGeometry(0.06, CH - 0.06, CW / 2 - 0.01);
  const doors = [[-1, tex], [1, texR]].map(([s, t]) => {
    const face = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, metalness: 0.1 });
    const door = new THREE.Mesh(doorGeo, [steel, face, steel, steel, steel, steel]);
    door.castShadow = true;
    door.position.set(-0.03, 0, -s * CW / 4);
    const pivot = new THREE.Group();
    pivot.position.set(-CL / 2, 0, s * CW / 2);
    pivot.add(door); g.add(pivot);
    return { pivot, s };
  });

  // chosen-container outline
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(CL + 0.12, CH + 0.12, CW + 0.12)),
    new THREE.LineBasicMaterial({ color: spec.accent, transparent: true, opacity: 0 }));
  g.add(edge);

  g.userData = {
    spec, body,
    setDoors(t) { for (const { pivot, s } of doors) pivot.rotation.y = s * t * Math.PI * 0.86; },
    setSelected(on) { edge.material.opacity = on ? 1 : 0; },
  };
  return g;
}

// A yard of stacked containers, drawn as one instanced mesh.
export function makeStacks({ x0, x1, z0, z1, seed, tiers = 4, blockRows = 6 }) {
  const r = rng(seed), cells = [];
  for (let x = x0; x + CL <= x1; x += CL + 0.9) {
    for (let z = z0, row = 0; z + CW <= z1; z += CW + 0.22, row++) {
      if (row % (blockRows + 1) === blockRows) { z += 4; continue; } // a lane between blocks
      const h = 1 + Math.floor(r() * tiers);
      for (let t = 0; t < h; t++) cells.push([x + CL / 2, CH / 2 + t * CH, z + CW / 2, PALETTE[Math.floor(r() * PALETTE.length)]]);
    }
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(CL, CH, CW),
    new THREE.MeshStandardMaterial({ map: RIBS, roughness: 0.62, metalness: 0.1 }), cells.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  cells.forEach(([x, y, z, col], i) => { m.makeTranslation(x, y, z); mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.set(col)); });
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// A feeder container ship, bow towards +x, with containers on deck and one empty place for ours.
export function makeShip(seed = 7) {
  const g = new THREE.Group();
  const hull = (pts, depth, top, color) => {
    const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)));
    const geo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    geo.rotateX(Math.PI / 2); geo.translate(0, top, 0);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.2 }));
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  const outline = [[-70, -11], [45, -11], [62, -7], [70, 0], [62, 7], [45, 11], [-70, 11]];
  g.add(hull(outline, 6.2, 0, '#9b2f25'));      // antifouling red below the waterline
  g.add(hull(outline, DECK, DECK, '#1c2b3a'));    // navy topsides
  const white = new THREE.MeshStandardMaterial({ color: '#f2f2ee', roughness: 0.6 });
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(10, 18, 18), white);
  bridge.position.set(-60, DECK + 9, 0); bridge.castShadow = true; g.add(bridge);
  const glass = new THREE.Mesh(new THREE.BoxGeometry(10.2, 1.6, 18.2), new THREE.MeshStandardMaterial({ color: '#1d2a36', roughness: 0.2, metalness: 0.4, emissive: '#000000' }));
  glass.position.set(-60, DECK + 16.2, 0); g.add(glass);
  const funnel = new THREE.Mesh(new THREE.BoxGeometry(4, 9, 5), new THREE.MeshStandardMaterial({ color: '#e2711d', roughness: 0.5 }));
  funnel.position.set(-66, DECK + 20, 0); g.add(funnel);

  // deck containers: 7 bays x 7 rows, 1-3 tiers; our slot (bay 0, row +2) keeps one tier below it and nothing above
  const r = rng(seed), cells = [];
  for (let b = -3; b <= 3; b++) for (let row = -3; row <= 3; row++) {
    const slot = b === 0 && row === 2, near = Math.abs(b) <= 1 && Math.abs(row - 2) <= 1;
    const h = slot ? 1 : near ? 1 + Math.floor(r() * 2) : 1 + Math.floor(r() * 3);
    for (let t = 0; t < h; t++) cells.push([b * 13, DECK + CH / 2 + t * CH, row * 2.54, PALETTE[Math.floor(r() * PALETTE.length)]]);
  }
  const deck = new THREE.InstancedMesh(new THREE.BoxGeometry(CL, CH, CW),
    new THREE.MeshStandardMaterial({ map: RIBS, roughness: 0.62, metalness: 0.1 }), cells.length);
  const m = new THREE.Matrix4(), c = new THREE.Color();
  cells.forEach(([x, y, z, col], i) => { m.makeTranslation(x, y, z); deck.setMatrixAt(i, m); deck.setColorAt(i, c.set(col)); });
  deck.castShadow = deck.receiveShadow = true;
  g.add(deck);
  g.userData.glass = glass;
  return g;
}

// Ship-to-shore crane: legs on the quay, boom out over the water (towards -z), trolley and spreader on cables.
export function makeCrane() {
  const g = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color: '#d6dadd', roughness: 0.5, metalness: 0.35 });
  const yellow = new THREE.MeshStandardMaterial({ color: '#f2b705', roughness: 0.5, metalness: 0.2 });
  const add = (w, h, d, x, y, z, mat = frame) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    b.position.set(x, y, z); b.castShadow = true; g.add(b); return b;
  };
  for (const x of [-9, 9]) for (const z of [1, 25]) add(1.3, 30, 1.3, x, 15, z);
  for (const x of [-9, 9]) add(1.2, 1.6, 26, x, 30, 13);
  add(19.3, 1.6, 1.4, 0, 30, 1); add(19.3, 1.6, 1.4, 0, 30, 25);
  add(5, 2.2, 76, 0, 32.2, -5);                      // boom, backreach +33 to outreach -43
  add(6, 4, 7, 0, 35.3, 29);                         // machinery house
  for (const x of [-2.2, 2.2]) {                    // A-frame and stays
    const leg = add(0.9, 22, 0.9, x, 42, 18); leg.rotation.x = -0.35;
  }
  const stay = (z1, y1) => {
    const a = new THREE.Vector3(0, 52, 14.5), b = new THREE.Vector3(0, y1, z1), len = a.distanceTo(b);
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, len, 6), frame);
    cyl.position.copy(a).add(b).multiplyScalar(0.5);
    cyl.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    g.add(cyl);
  };
  stay(-42, 33); stay(-20, 33); stay(32, 33);
  const trolley = add(4.4, 1.8, 5, 0, 30.2, -12, yellow);
  const spreader = add(CL + 0.3, 0.45, CW + 0.2, 0, 20, -12, yellow);
  const cable = new THREE.CylinderGeometry(0.05, 0.05, 1, 4);
  const cables = [[-4, -0.9], [4, -0.9], [-4, 0.9], [4, 0.9]].map(([dx, dz]) => {
    const c = new THREE.Mesh(cable, new THREE.MeshStandardMaterial({ color: '#30363b' }));
    c.userData.d = [dx, dz]; g.add(c); return c;
  });
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.4, 1.2), new THREE.MeshStandardMaterial({ color: '#fff4d6', emissive: '#ffcf7a', emissiveIntensity: 0 }));
  lamp.position.set(0, 31, -40); g.add(lamp);

  g.userData = {
    lamp,
    // z of the trolley along the boom (crane-local), y of the spreader's underside
    set(z, y) {
      trolley.position.z = z;
      spreader.position.set(0, y + 0.22, z);
      for (const c of cables) {
        const [dx, dz] = c.userData.d, top = 29.3, bot = y + 0.45, len = Math.max(0.1, top - bot);
        c.position.set(dx, (top + bot) / 2, z + dz); c.scale.y = len;
      }
    },
  };
  g.userData.set(-12, 20);
  return g;
}
