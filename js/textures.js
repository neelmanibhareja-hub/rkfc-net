// Every texture on the port is drawn at runtime on a canvas: no image files, nothing to download.
import * as THREE from '../vendor/three.module.min.js';

const INK = '#18212a';
const STEEL = '#eef1f1';
const STENCIL = '"Big Shoulders Stencil Display", "Big Shoulders Display", sans-serif';
const SANS = 'Barlow, sans-serif';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return [c, c.getContext('2d')];
}

function toTexture(c, { repeat, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

// Corrugated steel: vertical ribs as light and shade bands, plus top and bottom rails.
function ribs(ctx, x0, y0, w, h, base, n) {
  ctx.fillStyle = base; ctx.fillRect(x0, y0, w, h);
  const step = w / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * step;
    const g = ctx.createLinearGradient(x, 0, x + step, 0);
    g.addColorStop(0, 'rgba(255,255,255,0.16)');
    g.addColorStop(0.3, 'rgba(255,255,255,0)');
    g.addColorStop(0.6, 'rgba(0,0,0,0.13)');
    g.addColorStop(1, 'rgba(0,0,0,0.03)');
    ctx.fillStyle = g; ctx.fillRect(x, y0, step, h);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.fillRect(x0, y0, w, h * 0.04); ctx.fillRect(x0, y0 + h * 0.96, w, h * 0.04);
}

// Text squeezed to fit a width, like a stencil painter would space it.
function fitText(ctx, text, font, size, maxW, x, y, align = 'left') {
  let s = size;
  do { ctx.font = `${font.weight} ${s}px ${font.family}`; s -= 2; } while (ctx.measureText(text).width > maxW && s > 8);
  ctx.textAlign = align; ctx.fillText(text, x, y);
}

// Shared rib texture for the hundreds of background containers (tinted per instance).
export function ribTexture() {
  const [c, x] = canvas(256, 64);
  ribs(x, 0, 0, 256, 64, '#ffffff', 22);
  return toTexture(c);
}

// The two container doors on one canvas: stencilled fruit and origin painted across both.
export function doorTexture({ fruit, origin, accent }) {
  const W = 512, H = 544, [c, x] = canvas(W, H);
  ribs(x, 0, 0, W, H, STEEL, 12);
  x.strokeStyle = 'rgba(24,33,42,0.55)'; x.lineWidth = 6;
  x.strokeRect(3, 3, W / 2 - 4, H - 6); x.strokeRect(W / 2 + 1, 3, W / 2 - 4, H - 6);
  // locking bars, keepers and handles
  for (const bx of [64, 190, 322, 448]) {
    x.fillStyle = '#7d8790'; x.fillRect(bx - 5, 18, 10, H - 36);
    x.fillStyle = '#4b545c'; x.fillRect(bx - 12, 14, 24, 16); x.fillRect(bx - 12, H - 30, 24, 16);
    x.fillStyle = '#3d454c'; x.fillRect(bx - 3, 300, 46, 10);
  }
  // hinges on the outer edges
  x.fillStyle = '#5b646c';
  for (const hy of [40, 190, 340, 490]) { x.fillRect(0, hy, 16, 26); x.fillRect(W - 16, hy, 16, 26); }
  // painted placard
  x.fillStyle = accent; x.fillRect(28, 56, W - 56, 14);
  x.fillStyle = INK;
  fitText(x, fruit.toUpperCase(), { weight: 900, family: STENCIL }, 120, W - 70, W / 2, 182, 'center');
  fitText(x, origin.toUpperCase(), { weight: 800, family: STENCIL }, 58, W - 120, W / 2, 246, 'center');
  x.font = `600 22px ${SANS}`; x.textAlign = 'center';
  x.fillText('CONSIGNEE  RKFC  ·  DELHI · MUMBAI', W / 2, 286);
  return toTexture(c);
}

// Long side of a reefer: fruit and origin in stencil, RKFC at the end.
export function sideTexture({ fruit, origin, accent }) {
  const W = 1024, H = 218, [c, x] = canvas(W, H);
  ribs(x, 0, 0, W, H, STEEL, 44);
  x.fillStyle = accent; x.fillRect(0, H - 22, W, 10);
  x.fillStyle = INK;
  fitText(x, `${fruit.toUpperCase()} · ${origin.toUpperCase()}`, { weight: 900, family: STENCIL }, 92, W - 260, 40, 128);
  x.fillRect(W - 190, 52, 150, 96);
  x.fillStyle = STEEL; x.font = `900 64px ${STENCIL}`; x.textAlign = 'center';
  x.fillText('RKFC', W - 115, 123);
  return toTexture(c);
}

// The refrigeration end: grille, control box and display.
export function machineryTexture() {
  const W = 256, H = 272, [c, x] = canvas(W, H);
  x.fillStyle = '#d9dddf'; x.fillRect(0, 0, W, H);
  x.fillStyle = '#9aa3aa'; x.fillRect(18, 22, W - 36, 150);
  x.fillStyle = '#5f686f';
  for (let gy = 30; gy < 165; gy += 9) x.fillRect(26, gy, W - 52, 4);
  x.fillStyle = '#c4cacd'; x.fillRect(30, 186, 92, 66); x.fillRect(136, 186, 90, 66);
  x.fillStyle = '#22303a'; x.fillRect(150, 200, 60, 22);
  x.fillStyle = '#7ee0a1'; x.font = `600 16px ${SANS}`; x.textAlign = 'center'; x.fillText('SET', 180, 216);
  return toTexture(c);
}

// Kraft fruit carton with its label block.
export function cartonTexture({ fruit, origin }) {
  const W = 256, H = 160, [c, x] = canvas(W, H);
  x.fillStyle = '#c39a68'; x.fillRect(0, 0, W, H);
  x.fillStyle = 'rgba(80,50,20,0.18)'; for (let i = 0; i < W; i += 6) x.fillRect(i, 0, 2, H);
  x.fillStyle = '#f7f3ea'; x.fillRect(24, 26, W - 48, H - 52);
  x.fillStyle = INK;
  fitText(x, fruit.toUpperCase(), { weight: 900, family: STENCIL }, 40, W - 70, W / 2, 70, 'center');
  x.font = `600 17px ${SANS}`; x.textAlign = 'center'; x.fillText(origin.toUpperCase(), W / 2, 96);
  x.font = `500 12px ${SANS}`; x.fillText('IMPORTED BY RKFC', W / 2, 118);
  return toTexture(c);
}

// Insulated cold-store wall panels.
export function panelTexture() {
  const [c, x] = canvas(128, 128);
  x.fillStyle = '#e6eaec'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = 'rgba(30,40,48,0.16)';
  for (let y = 0; y < 128; y += 16) x.fillRect(0, y, 128, 2);
  return toTexture(c, { repeat: [6, 2] });
}

// Tileable ripples for the water, turned into a normal map.
export function waterNormal() {
  const N = 256, [c, x] = canvas(N, N), img = x.createImageData(N, N);
  const waves = [[3, 1, 1], [1, 4, 0.8], [5, 3, 0.45], [7, -2, 0.35], [2, -5, 0.5]];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let dx = 0, dy = 0;
    for (const [kx, ky, a] of waves) {
      const ph = 2 * Math.PI * (kx * i + ky * j) / N, d = a * Math.cos(ph);
      dx += d * kx; dy += d * ky;
    }
    const nx = -dx * 0.06, ny = -dy * 0.06, nz = 1, l = Math.hypot(nx, ny, nz), o = (j * N + i) * 4;
    img.data[o] = (nx / l * 0.5 + 0.5) * 255; img.data[o + 1] = (ny / l * 0.5 + 0.5) * 255;
    img.data[o + 2] = (nz / l * 0.5 + 0.5) * 255; img.data[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  return toTexture(c, { repeat: [60, 60], srgb: false });
}

// A place name painted on a board, used as a sprite above the scene.
export function signSprite(text, { color = INK, bg = '#f4f1e8' } = {}) {
  const [c, x] = canvas(512, 128);
  x.fillStyle = bg; x.fillRect(0, 0, 512, 128);
  x.fillStyle = color; fitText(x, text, { weight: 900, family: STENCIL }, 86, 470, 256, 98, 'center');
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: toTexture(c), depthWrite: false }));
  s.scale.set(32, 8, 1);
  return s;
}
