// The drive. You steer a car from Dubai, across the desert to Riyadh and over the sea to Sialkot: every place on the road is a part of the portfolio.
// Everything in the scene is built here from primitives: there are no model files to download.

import * as THREE from 'three';
import { mergeGeometries, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeKit } from './kit.js';
import { buildDubai } from './dubai.js';
import { buildEast } from './east.js';
import { buildInteriors } from './inside.js';

const DEG = Math.PI / 180;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, rate, dt) => lerp(a, b, 1 - Math.exp(-rate * dt));
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

const CREAM = '#fff1dc';
const INDIGO = '#1b1438';
const AMBER = '#ffb347';
const CORAL = '#ff5f45';
const TEAL = '#16d4c0';
const FONT = '"Bricolage Grotesque", system-ui, sans-serif';

function rng(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export async function start() {
  const root = document.documentElement;
  const $ = (id) => document.getElementById(id);
  const canvas = $('scene');
  const flash = $('flash');

  const coarse = window.matchMedia('(pointer: coarse)').matches;
  const lowPower = coarse || (navigator.hardwareConcurrency || 8) <= 4;

  // The loader counts up as the world is built. Each stage hands the page one frame to paint the new number.
  const loadCount = $('loader-count'); const loadNote = $('loader-note');
  const stage = (share, note) => {
    root.style.setProperty('--load', share);
    if (loadCount) loadCount.textContent = Math.round(share * 100);
    if (loadNote && note) loadNote.textContent = note;
    return new Promise((r) => setTimeout(r, 24));
  };
  // Things the page may want to know about: a star, a jump, a door. Each is announced once.
  const told = new Set();
  const tell = (type, value = '') => {
    const key = `${type}:${value}`;
    if (told.has(key)) return;
    told.add(key);
    window.dispatchEvent(new CustomEvent('drive', { detail: { type, value } }));
  };
  await stage(0.06, 'Laying the road');

  // Signs are drawn with the page's typeface, so wait for it (briefly) before painting any canvas.
  if (document.fonts && document.fonts.load) {
    await Promise.race([
      Promise.all([document.fonts.load(`800 64px ${FONT}`), document.fonts.load(`500 32px ${FONT}`)]),
      new Promise((r) => setTimeout(r, 2500)),
    ]);
  }
  await new Promise((r) => setTimeout(r, 30)); // Let the loader paint before the world is built.

  /* Renderer ----------------------------------------------------------- */
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  const pixelRatio = Math.min(window.devicePixelRatio || 1, lowPower ? 1.5 : 2);
  renderer.setPixelRatio(pixelRatio);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = !lowPower;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const maxAniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, 1, 0.8, 2600);
  scene.add(camera);

  /* Sunset and night: every themed value is a pair that gets blended ----- */
  const themedColors = [];
  const themedNumbers = [];
  const theme = (color, day, night) => { themedColors.push([color, new THREE.Color(day), new THREE.Color(night)]); color.set(day); return color; };
  const themeNumber = (set, day, night) => { themedNumbers.push([set, day, night]); set(day); };
  const std = (day, night, extra) => { const m = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, ...extra }); theme(m.color, day, night); return m; };
  const bas = (day, night, extra) => { const m = new THREE.MeshBasicMaterial(extra); theme(m.color, day, night); return m; };
  const glow = (m, color, power, dayPower = 0) => { m.emissive.set(color); themeNumber((v) => { m.emissiveIntensity = v; }, dayPower, power); return m; };
  themeNumber((v) => { renderer.toneMappingExposure = v; }, 1.02, 1.0);

  const M = {
    sand: std('#ffffff', '#5a66c2', { vertexColors: true, roughness: 1 }),
    road: std('#2e2937', '#1c1a33', { roughness: 0.8 }),
    shoulder: std('#b88865', '#3e3d78', { roughness: 1 }),
    line: bas('#ffefd2', '#bcb8e0'),
    trunk: std('#6e4838', '#2c2449'),
    leaf: std('#2f8f62', '#1a4a64', { side: THREE.DoubleSide, roughness: 0.65 }),
    rock: std('#b47d5d', '#3b396b', { flatShading: true }),
    wall: std('#f8ecdb', '#6a64a8', { roughness: 0.9 }),
    dark: std('#2c2440', '#15122a', { roughness: 0.6 }),
    metal: std('#d2ccdd', '#9a96c2', { metalness: 0.95, roughness: 0.28 }),
    coral: glow(std(CORAL, '#ff4f7b', { roughness: 0.5 }), '#ff2d6f', 1.8),
    teal: glow(std(TEAL, '#2af3df', { roughness: 0.5 }), '#19e6d0', 1.8),
    amber: glow(std(AMBER, '#ffc468', { roughness: 0.5 }), '#ffa92e', 1.6),
    window: glow(std('#4b4268', '#1b1733', { metalness: 0.7, roughness: 0.2 }), '#ffc978', 0.95),
    lamp: glow(std('#f0e7da', '#fff3d2'), '#ffe2a8', 3.2),
    tyre: std('#18151f', '#0d0b15', { roughness: 0.92 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#0b0a14', metalness: 0.92, roughness: 0.07, envMapIntensity: 1.4 }),
    paint: new THREE.MeshPhysicalMaterial({ color: '#06b8c9', metalness: 0.55, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 1.2 }),
    paintB: new THREE.MeshPhysicalMaterial({ color: '#f4efe6', metalness: 0.3, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.1 }),
    paintC: new THREE.MeshPhysicalMaterial({ color: '#ff5f45', metalness: 0.4, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.08 }),
  };

  /* The road ------------------------------------------------------------ */
  // The road runs back through a career: Dubai, the desert to Riyadh, a bridge over the sea, then Sialkot.
  // Places are set out by how far they are from the start line. The road wanders between them and runs straight where it has to.
  const START_Z = 4;
  const STRAIGHT = [[-400, 40, 0], [95, 185, 0], [826, 950, 10], [1168, 1392, 0], [1688, 1800, 0]]; // [from, to, x]
  const roadX = (zr) => {
    let x = 24 * Math.sin(zr / 88 + 0.6) + 9 * Math.sin(zr / 37 + 2);
    for (const [a, b, tx] of STRAIGHT) x = lerp(x, tx, smooth(a - 55, a, zr) * smooth(b + 55, b, zr));
    return x;
  };
  const curve = new THREE.CatmullRomCurve3(Array.from({ length: 33 }, (_, i) => { const zr = -166 + i * 59; return new THREE.Vector3(roadX(zr), 0, START_Z - zr); }), false, 'centripetal');
  curve.arcLengthDivisions = 2400;
  const L = curve.getLength();
  const LANE = 2.15; // Traffic keeps to the right-hand lane.
  const HALF = 4.6;
  const zTable = []; { const p = new THREE.Vector3(); for (let i = 0; i <= 2400; i++) zTable.push(curve.getPointAt(i / 2400, p).z); }
  // How far along the road you are once you have gone a given distance from the start line.
  const at = (zr) => {
    const z = START_Z - zr; let lo = 0; let hi = 2400;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (zTable[m] > z) lo = m; else hi = m; }
    return ((lo + clamp((zTable[lo] - z) / ((zTable[lo] - zTable[hi]) || 1), 0, 1)) / 2400) * L;
  };
  const D0 = at(0);
  const END = at(1700);

  // The road leaves the ground twice: a hump over Dubai Creek, and the long bridge over the sea.
  const CREEK = [at(100), at(180)]; const BRIDGE = [at(1190), at(1370)];
  const roadY = (d) => {
    if (d > CREEK[0] && d < CREEK[1]) { const s = Math.sin(((d - CREEK[0]) / (CREEK[1] - CREEK[0])) * Math.PI); return 3.4 * s * s; }
    if (d > BRIDGE[0] && d < BRIDGE[1]) return 9 * smooth(BRIDGE[0], BRIDGE[0] + 62, d) * smooth(BRIDGE[1], BRIDGE[1] - 62, d);
    return 0;
  };

  const mkFrame = () => ({ p: new THREE.Vector3(), t: new THREE.Vector3(), r: new THREE.Vector3() });
  const frame = (d, f) => {
    const u = clamp(d / L, 0, 1);
    curve.getPointAt(u, f.p);
    curve.getTangentAt(u, f.t);
    f.t.y = 0; f.t.normalize();
    f.r.set(-f.t.z, 0, f.t.x);
    f.p.y = roadY(u * L);
    return f;
  };
  const F = mkFrame();
  const spot = (d, side = 0, ahead = 0, y = 0) => {
    frame(d + ahead, F);
    return new THREE.Vector3(F.p.x + F.r.x * side, y, F.p.z + F.r.z * side);
  };

  // Where each stop sits, as a distance along the road.
  const projects = ['orbit', 'dms', 'smackchat', 'frinder', 'cognishift', 'counterflow', 'alserb', 'dapoco', 'hunarraah', 'inventory', 'smartgarbage', 'sites'];
  const PLAN = { hero: D0, about: at(72), wss: at(215), cyber: at(300), github: at(860), siraj: at(1120), patronecs: at(1440), edu: at(1530), tools: at(1610), contact: END };
  projects.forEach((id, i) => { PLAN[id] = at(380 + i * 38); });

  // Jump ramps beside the road: [distance along the road, side].
  const RAMP = { hw: 2.1, len: 7.5, H: 1.9, side: HALF + 6 };
  const ramps = [[at(18), -1], [at(1012), 1], [at(1642), -1]].map(([d, s]) => {
    frame(d, F);
    const side = s * RAMP.side;
    return { d, s, x: F.p.x + F.r.x * side, z: F.p.z + F.r.z * side, tx: F.t.x, tz: F.t.z, yaw: Math.atan2(F.t.x, F.t.z) };
  });
  const onRunUp = (x, z, w = 3) => { // Each ramp has a paved strip before and after it.
    for (const q of ramps) {
      const dx = x - q.x; const dz = z - q.z; const lz = dx * q.tx + dz * q.tz;
      if (lz > -32 && lz < RAMP.len + 40 && Math.abs(dx * -q.tz + dz * q.tx) < w) return true;
    }
    return false;
  };
  const rampH = (x, z) => {
    for (const q of ramps) {
      const dx = x - q.x; const dz = z - q.z;
      const lz = dx * q.tx + dz * q.tz; if (lz < 0 || lz > RAMP.len) continue;
      if (Math.abs(dx * -q.tz + dz * q.tx) > RAMP.hw) continue;
      return RAMP.H * (lz / RAMP.len);
    }
    return 0;
  };

  await stage(0.3, 'Shaping the desert');

  /* Terrain ------------------------------------------------------------- */
  const STEP = 5;
  const samples = []; const tangents = [];
  for (let d = 0; d <= L; d += STEP) { samples.push(curve.getPointAt(d / L)); const t = curve.getTangentAt(d / L); t.y = 0; tangents.push(t.normalize()); }
  // The nearest point of the road. The road only ever heads one way, so the search starts where the road is level with the point.
  let nearD2 = 0;
  const nearSample = (x, z, win) => {
    const c = clamp(Math.round(at(START_Z - z) / STEP), 0, samples.length - 1);
    let best = Infinity; let bi = c;
    for (let i = Math.max(0, c - win); i <= Math.min(samples.length - 1, c + win); i++) { const dx = samples[i].x - x; const dz = samples[i].z - z; const q = dx * dx + dz * dz; if (q < best) { best = q; bi = i; } }
    nearD2 = best;
    return bi;
  };
  const roadDist = (x, z, win = 30) => { nearSample(x, z, win); return Math.sqrt(nearD2); };
  const probe = { d: 0, lat: 0, off: 0 };
  const project = (x, z, win = 12) => {
    const bi = nearSample(x, z, win); const s = samples[bi]; const t = tangents[bi]; const dx = x - s.x; const dz = z - s.z;
    probe.d = clamp(bi * STEP + dx * t.x + dz * t.z, 0, L); probe.lat = dx * -t.z + dz * t.x; probe.off = Math.sqrt(nearD2);
    return probe;
  };
  const noise = (x, z) => Math.sin(x * 0.045 + 1.3) * Math.cos(z * 0.038) * 0.55 + Math.sin(x * 0.11 + z * 0.07) * 0.28 + Math.sin(z * 0.19 - x * 0.13) * 0.14;
  const band = (v, a, b, soft) => smooth(a - soft, a + soft, v) * smooth(b + soft, b - soft, v);
  const desertAt = (zr) => smooth(935, 1005, zr) * smooth(1215, 1180, zr);
  const townAt = (zr) => band(zr, 1086, 1166, 16);

  // Landmarks stand on flattened ground, so their places are worked out before the terrain is shaped.
  const place = {
    yard: spot(PLAN.github + 34, -36),
    office: spot(PLAN.wss, 25, 14),
    workshop: spot(PLAN.cyber, 26, 15),
    cafe: spot(PLAN.siraj, 19, 14),
    house: spot(PLAN.patronecs, 19, 12),
    campus: spot(PLAN.edu, 36, 14),
    pit: spot(PLAN.tools, 16, 11),
    plaza: spot(END, 0, 0),
  };
  const boards = projects.map((id) => spot(PLAN[id], 13.5, 17));
  const padAt = (p, r) => ({ x: p.x, z: p.z, r });
  const pads = [
    padAt(place.yard, 50), padAt(place.cafe, 18), padAt(place.pit, 13), padAt(place.plaza, 26),
    padAt(spot(at(1098), -32), 20), padAt(spot(PLAN.siraj, 96, 18), 60), padAt(spot(at(1034), -25), 14), padAt(spot(PLAN.siraj + 4, -13.5), 6),
    ...boards.map((b) => ({ x: b.x, z: b.z, r: 5 })),
    ...ramps.flatMap((q) => [{ x: q.x - q.tx * 22, z: q.z - q.tz * 22, r: 6 }, { x: q.x + q.tx * 4, z: q.z + q.tz * 4, r: 6 }, { x: q.x + q.tx * 28, z: q.z + q.tz * 28, r: 8 }]),
  ];
  const SHORE = -72;
  let lastDist = 0;
  const height = (x, z) => {
    const zr = START_Z - z; const dist = roadDist(x, z); lastDist = dist;
    const desert = desertAt(zr);
    const rough = desert * (1 - 0.86 * townAt(zr)) + (1 - desert) * 0.1; // Dunes in the desert; the cities and the plains are close to flat.
    const far = lerp(70, 34, desert);
    let h = (smooth(8, 42, dist) * (0.7 + 3.4 * (0.5 + 0.5 * noise(x, z))) + smooth(far, far + 145, dist) * (22 + 16 * noise(x * 0.5 + 40, z * 0.5))) * rough;
    for (const p of pads) { const dx = x - p.x; const dz = z - p.z; if (Math.abs(dx) < p.r + 14 && Math.abs(dz) < p.r + 14) h *= smooth(p.r, p.r + 14, Math.hypot(dx, dz)); }
    const inland = smooth(962, 1030, zr); // Past the port the coast turns away.
    h += smooth(185, 265, Math.abs(x)) * (18 + 12 * noise(x * 0.5 + 40, z * 0.5)) * (x > 0 ? 1 : inland) * smooth(-40, 60, zr); // Hills on the horizon.
    const shore = lerp(SHORE, -900, inland);
    h = lerp(h, -6, smooth(shore, shore - 56, x)); // In Dubai the land falls away to the sea on the left.
    h = lerp(h, -5, band(zr, 118, 162, 7)); // Dubai Creek.
    return lerp(h, -7, band(zr, 1212, 1348, 20)); // The sea between Arabia and the Punjab.
  };

  {
    const sx = lowPower ? 110 : 170; const sz = lowPower ? 400 : 650;
    const geo = new THREE.PlaneGeometry(540, 2100, sx, sz);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, -760);
    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const lo = new THREE.Color('#c98659'); const hi = new THREE.Color('#f4c896'); const wet = new THREE.Color('#9c6c58'); const c = new THREE.Color();
    const redLo = new THREE.Color('#b9542f'); const redHi = new THREE.Color('#ee9a5c'); const red = new THREE.Color(); const plot = new THREE.Color(); const verge = new THREE.Color('#b08a60');
    const fields = ['#4fae3a', '#7fd04a', '#3f9a34', '#e3d038', '#8a6a48', '#62c04a', '#c6dc46'].map((v) => new THREE.Color(v));
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i); const z = pos.getZ(i); const zr = START_Z - z;
      const h = height(x, z); const dist = lastDist;
      pos.setY(i, h);
      const k = clamp(0.5 + 0.5 * noise(x * 1.7 + 9, z * 1.7) + h * 0.03, 0, 1);
      c.copy(lo).lerp(hi, k).lerp(red.copy(redLo).lerp(redHi, k), desertAt(zr));
      const plains = smooth(1340, 1384, zr);
      if (plains > 0) { // The Punjab is a patchwork of fields.
        const px = Math.floor(x / 26); const pz = Math.floor(z / 21);
        const pick = Math.abs(Math.sin(px * 12.9898 + pz * 78.233) * 43758.5453) % 1;
        plot.copy(fields[Math.floor(pick * fields.length)]).multiplyScalar(0.86 + 0.2 * k).lerp(verge, smooth(15, 8, dist));
        c.lerp(plot, plains);
      }
      if (h < 1.4 && h > -6.5) c.lerp(wet, smooth(1.4, -1.2, h) * 0.8);
      colors[i * 3] = c.r; colors[i * 3 + 1] = c.g; colors[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const land = new THREE.Mesh(geo, M.sand);
    land.receiveShadow = true;
    scene.add(land);
  }

  await stage(0.55, 'Filling the sea');

  /* The sea -------------------------------------------------------------- */
  const waves = (() => {
    const n = 128; const data = new Uint8Array(n * n * 4);
    const set = [[1, 2, 0.5], [3, 1, 0.3], [2, -3, 0.26], [5, 2, 0.15], [-4, 5, 0.13], [7, -3, 0.09], [9, 6, 0.06]];
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        let dx = 0; let dy = 0;
        for (const [kx, ky, amp] of set) { const cs = Math.cos((Math.PI * 2 * (kx * x + ky * y)) / n + kx * 1.7) * amp; dx += cs * kx; dy += cs * ky; }
        const nx = -dx * 0.3; const ny = -dy * 0.3; const len = Math.hypot(nx, ny, 1); const i = (y * n + x) * 4;
        data[i] = (nx / len * 0.5 + 0.5) * 255; data[i + 1] = (ny / len * 0.5 + 0.5) * 255; data[i + 2] = (1 / len * 0.5 + 0.5) * 255; data[i + 3] = 255;
      }
    }
    const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(130, 130); t.needsUpdate = true;
    return t;
  })();
  {
    const mat = std('#12708a', '#0a1038', { metalness: 0.9, roughness: 0.14, normalMap: waves, normalScale: new THREE.Vector2(0.55, 0.55) });
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(4400, 4400), mat);
    sea.rotation.x = -Math.PI / 2; sea.position.set(-400, -1.5, -760);
    scene.add(sea);
  }

  await stage(0.67, 'Painting the lines');

  /* Road surface, lines and lamps --------------------------------------- */
  // A strip that follows the road between two offsets from its centre line. Give "yb" to stand it on edge.
  const ribbon = (d0, d1, a, b, y, step = 2, yb = y, tile = 4) => {
    const pos = []; const uv = []; const idx = [];
    for (let d = d0, n = 0; ; d += step, n++) {
      const dd = Math.min(d, d1);
      frame(dd, F);
      pos.push(F.p.x + F.r.x * a, F.p.y + y, F.p.z + F.r.z * a, F.p.x + F.r.x * b, F.p.y + yb, F.p.z + F.r.z * b);
      uv.push(0, dd / tile, 1, dd / tile);
      if (n > 0) { const k = (n - 1) * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
      if (dd >= d1) break;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  {
    const paved = std('#d6cabb', '#4c4b8e', { roughness: 1 }); const dirt = std('#a98561', '#3f3d74', { roughness: 1 });
    const lay = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = true; scene.add(m); };
    lay(ribbon(0, at(948), -HALF - 1.5, HALF + 1.5, 0.012), paved);
    lay(ribbon(at(948), at(1082), -HALF - 1.5, HALF + 1.5, 0.012), M.shoulder);
    lay(ribbon(at(1082), BRIDGE[0] + 8, -HALF - 1.5, HALF + 1.5, 0.012), paved);
    lay(ribbon(BRIDGE[1] - 8, L, -HALF - 1.5, HALF + 1.5, 0.012), dirt);
    lay(ribbon(0, L, -HALF, HALF, 0.03), M.road);
    scene.add(new THREE.Mesh(ribbon(0, END, -HALF + 0.35, -HALF + 0.55, 0.05), M.line));
    scene.add(new THREE.Mesh(ribbon(0, END, HALF - 0.55, HALF - 0.35, 0.05), M.line));
    // The broken centre line.
    const pos = []; const idx = [];
    for (let d = 6, n = 0; d < END - 4; d += 9, n += 6) {
      for (const dd of [d, d + 1.6, d + 3.2]) { frame(dd, F); pos.push(F.p.x - F.r.x * 0.1, F.p.y + 0.05, F.p.z - F.r.z * 0.1, F.p.x + F.r.x * 0.1, F.p.y + 0.05, F.p.z + F.r.z * 0.1); }
      for (const k of [n, n + 2]) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
    scene.add(new THREE.Mesh(g, M.line));
  }

  const dummy = new THREE.Object3D();
  const instanced = (geo, mat, count, each, cast = true) => {
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    for (let i = 0; i < count; i++) { dummy.position.set(0, 0, 0); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); each(dummy, i); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); }
    mesh.castShadow = cast && !lowPower;
    mesh.frustumCulled = false;
    scene.add(mesh);
    return mesh;
  };
  const along = (o, d, side, y = 0) => {
    frame(d, F);
    o.position.set(F.p.x + F.r.x * side, F.p.y + y, F.p.z + F.r.z * side);
    o.rotation.y = Math.atan2(F.t.x, F.t.z);
  };

  { const line = new THREE.Mesh(new THREE.BoxGeometry(HALF * 2 - 1.3, 0.02, 0.7), M.line); along(line, D0 - 3.6, 0, 0.055); scene.add(line); }

  // Things the car can hit. Circles for posts and trunks, turned boxes for buildings.
  const rounds = []; const blocks = [];
  const keep = []; // Circles that trees and rocks stay out of.
  const yawOf = (g) => new THREE.Euler().setFromQuaternion(g.quaternion, 'YXZ').y;
  const pin = (g, lx, lz, r) => { const a = yawOf(g); rounds.push({ x: g.position.x + lx * Math.cos(a) + lz * Math.sin(a), z: g.position.z - lx * Math.sin(a) + lz * Math.cos(a), r }); };
  const solid = (g, w, d, lx = 0, lz = 0) => { const a = yawOf(g); blocks.push({ x: g.position.x + lx * Math.cos(a) + lz * Math.sin(a), z: g.position.z - lx * Math.sin(a) + lz * Math.cos(a), hw: w / 2, hd: d / 2, c: Math.cos(a), s: Math.sin(a) }); };
  const block = (x, z, w, d, yaw) => blocks.push({ x, z, hw: w / 2, hd: d / 2, c: Math.cos(yaw), s: Math.sin(yaw) });

  const lampSpots = [];
  for (let d = D0 - 132, i = 0; d < END - 30; d += 38, i++) { const s = i % 2 ? -1 : 1; if (!ramps.some((q) => q.s === s && d > q.d - 8 && d < q.d + 34)) lampSpots.push([d, s]); }
  {
    const pole = new THREE.CylinderGeometry(0.09, 0.14, 7, 8); pole.translate(0, 3.5, 0);
    const arm = new THREE.BoxGeometry(2.3, 0.12, 0.12); arm.translate(-1.05, 6.95, 0);
    const head = new THREE.BoxGeometry(1.1, 0.12, 0.44); head.translate(-1.9, 6.85, 0);
    const put = (o, i) => { const [d, s] = lampSpots[i]; along(o, d, s * (HALF + 2)); if (s > 0) o.rotation.y += Math.PI; };
    instanced(mergeGeometries([pole, arm]), M.dark, lampSpots.length, put);
    instanced(head, M.lamp, lampSpots.length, put, false);
    for (const [d, s] of lampSpots) { const p = spot(d, s * (HALF + 2)); rounds.push({ x: p.x, z: p.z, r: 0.28 }); }
    // At night each lamp throws a soft pool of light on the road. It is painted on, not calculated.
    const pool = new THREE.CircleGeometry(6.4, 28); pool.rotateX(-Math.PI / 2);
    const poolMat = new THREE.MeshBasicMaterial({ map: radial('rgba(255,214,150,0.24)', 'rgba(255,214,150,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    themeNumber((v) => { poolMat.opacity = v; poolMat.visible = v > 0.01; }, 0, 1);
    instanced(pool, poolMat, lampSpots.length, (o, i) => { const [d, s] = lampSpots[i]; along(o, d, s * (HALF + 0.1), 0.07); }, false);
  }

  /* Canvas-drawn textures ----------------------------------------------- */
  function paint(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const x = c.getContext('2d');
    if ('fontStretch' in x) x.fontStretch = 'condensed';
    draw(x, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = maxAniso;
    return t;
  }
  function radial(inner, outer) {
    return paint(128, 128, (x) => {
      const g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, inner); g.addColorStop(1, outer);
      x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    });
  }
  const fit = (x, text, max, size, weight = 800) => {
    for (; size > 18; size -= 4) { x.font = `${weight} ${size}px ${FONT}`; if (x.measureText(text).width <= max) break; }
    return size;
  };

  const roadSign = (text) => paint(1024, 320, (x, w, h) => {
    x.fillStyle = INDIGO; x.fillRect(0, 0, w, h);
    x.strokeStyle = CREAM; x.lineWidth = 8; x.beginPath(); x.roundRect(18, 18, w - 36, h - 36, 26); x.stroke();
    x.fillStyle = CREAM; x.textBaseline = 'middle';
    fit(x, text, w - 300, 190);
    x.fillText(text, 64, h / 2 + 8);
    x.strokeStyle = AMBER; x.lineWidth = 26; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(w - 130, 86); x.lineTo(w - 130, 230); x.moveTo(w - 186, 176); x.lineTo(w - 130, 234); x.lineTo(w - 74, 176); x.stroke();
  });
  // A billboard is a browser window: three dots, and the address the project lives at.
  const poster = (title, sub, bg, fg, accent, url) => paint(1024, 512, (x, w, h) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(0, 0, w, 86);
    [CORAL, AMBER, TEAL].forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.arc(54 + i * 42, 43, 13, 0, Math.PI * 2); x.fill(); });
    x.fillStyle = fg; x.globalAlpha = 0.16; x.beginPath(); x.roundRect(190, 19, w - 238, 48, 24); x.fill(); x.globalAlpha = 1;
    if ('fontStretch' in x) x.fontStretch = 'normal';
    x.textBaseline = 'middle'; x.font = '500 27px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
    x.fillText(url, 216, 44);
    if ('fontStretch' in x) x.fontStretch = 'condensed';
    x.fillStyle = accent; x.fillRect(64, 134, 120, 16);
    x.fillStyle = fg; x.textBaseline = 'alphabetic';
    fit(x, title, w - 128, 200);
    x.fillText(title, 58, h - 150);
    x.font = `500 46px ${FONT}`;
    x.fillText(sub, 64, h - 68);
  });
  const nameplate = (title, bg, fg) => paint(1024, 256, (x, w, h) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.fillStyle = fg; x.textBaseline = 'middle';
    fit(x, title, w - 96, 130);
    x.fillText(title, 48, h / 2 + 6);
  });
  const crateLabel = (text, bg, fg) => paint(256, 256, (x, w, h) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.strokeStyle = fg; x.lineWidth = 10; x.strokeRect(14, 14, w - 28, h - 28);
    x.fillStyle = fg; x.textBaseline = 'middle'; x.textAlign = 'center';
    fit(x, text, w - 64, 84);
    x.fillText(text, w / 2, h / 2 + 4);
  });

  /* Small building helpers ---------------------------------------------- */
  const box = (parent, w, h, d, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = !lowPower; m.receiveShadow = !lowPower;
    parent.add(m);
    return m;
  };
  const panel = (parent, w, h, tex, x, y, z) => {
    const mat = bas('#f4eee6', '#c9c2dc', { map: tex });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  const facing = (group, at, toward) => {
    group.position.copy(at);
    group.lookAt(toward.x, at.y, toward.z);
    scene.add(group);
    group.updateMatrixWorld(true);
    return group;
  };

  await stage(0.72, 'Putting up the signs');

  /* Gantry signs: each section is announced like a motorway exit -------- */
  const gantry = (d, text) => {
    const g = new THREE.Group();
    const span = HALF * 2 + 4.6;
    box(g, 0.36, 8.6, 0.36, M.metal, -span / 2, 4.3, 0);
    box(g, 0.36, 8.6, 0.36, M.metal, span / 2, 4.3, 0);
    box(g, span + 0.36, 0.3, 0.36, M.metal, 0, 8.45, 0);
    box(g, span + 0.36, 0.2, 0.26, M.metal, 0, 6.3, 0);
    box(g, 9.6, 3.2, 0.16, M.dark, LANE * 0.5, 7.35, 0.14);
    panel(g, 9.2, 2.88, roadSign(text), LANE * 0.5, 7.35, 0.24);
    box(g, 9.6, 0.1, 0.1, M.amber, LANE * 0.5, 5.68, 0.2);
    frame(d, F);
    g.position.copy(F.p);
    g.lookAt(F.p.x - F.t.x, F.p.y, F.p.z - F.t.z); // Faces oncoming traffic.
    scene.add(g);
    pin(g, -span / 2, 0, 0.32); pin(g, span / 2, 0, 0.32);
  };
  gantry(PLAN.about - 26, 'About');
  gantry(PLAN.wss - 30, 'Experience');
  gantry(PLAN.orbit - 24, 'Work');
  gantry(PLAN.github - 40, 'GitHub');
  gantry(at(1066), 'Riyadh');
  gantry(BRIDGE[1] + 16, 'Sialkot');
  gantry(PLAN.tools - 28, 'Tools');
  gantry(END - 44, 'Contact');

  /* Billboards: one per project ----------------------------------------- */
  const loader = new THREE.TextureLoader();
  const posters = {
    orbit: ['Orbit Admin', 'Admin template for Vue 3', INDIGO, CREAM, AMBER, 'assets/orbit-admin.jpg'],
    dms: ['Fenix DMS', 'Dealership management, live', INDIGO, CREAM, TEAL],
    smackchat: ['SmackChat', 'Office chat that writes your timesheet', AMBER, INDIGO, CORAL],
    frinder: ['Frinder', 'Dating with nothing locked', CORAL, CREAM, INDIGO, 'assets/frinder.png'],
    cognishift: ['CogniShift', 'AI-powered HR platform', INDIGO, CREAM, TEAL],
    counterflow: ['Counterflow POS', 'Local-first point of sale', TEAL, INDIGO, CREAM],
    alserb: ['Alserb Medical', 'Bilingual medical storefront', CREAM, INDIGO, CORAL],
    dapoco: ['Dapoco', '3D furniture showroom', CORAL, CREAM, INDIGO],
    hunarraah: ['HunarRaah', 'Course platform', TEAL, INDIGO, CREAM],
    inventory: ['Inventory', 'Desktop stock and point of sale', AMBER, INDIGO, CORAL],
    smartgarbage: ['Smart Garbage', 'Django, Flutter and YOLO', INDIGO, AMBER, CREAM],
    sites: ['Live websites', '25 sites and apps online', CORAL, CREAM, INDIGO],
  };
  const addressOf = (id) => {
    const a = document.querySelector(`[data-stop="${id}"] .links a`);
    if (!a) return id === 'sites' ? '25 sites online' : 'private repository';
    const u = new URL(a.href);
    return (u.host.replace(/^www\./, '') + u.pathname).replace(/\/$/, '');
  };
  projects.forEach((id, i) => {
    const [title, sub, bg, fg, accent, image] = posters[id];
    const g = new THREE.Group();
    box(g, 0.4, 4.2, 0.4, M.metal, -3.6, 2.1, -0.3);
    box(g, 0.4, 4.2, 0.4, M.metal, 3.6, 2.1, -0.3);
    box(g, 12.7, 6.7, 0.4, M.dark, 0, 7.2, -0.22);
    box(g, 12.7, 0.12, 0.12, i % 2 ? M.teal : M.coral, 0, 3.78, 0);
    const face = panel(g, 12, 6, poster(title, sub, bg, fg, accent, addressOf(id)), 0, 7.2, 0);
    if (image) {
      loader.load(image, (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = maxAniso;
        face.material.map = tex; face.material.needsUpdate = true;
      });
    }
    facing(g, boards[i], spot(PLAN[id] - 14, LANE));
    pin(g, -3.6, -0.3, 0.34); pin(g, 3.6, -0.3, 0.34);
  });

  await stage(0.76, 'Stacking 55 containers');

  /* The port: every repository on GitHub is a container ------------------ */
  const repoItems = [...document.querySelectorAll('.repos__list li')].map((li) => ({
    name: li.dataset.name, lang: li.dataset.lang, group: li.dataset.group, year: li.dataset.made, priv: li.dataset.private === '1',
    url: li.querySelector('a') ? li.querySelector('a').href : '',
  }));
  const BLUE = '#3f7dff'; const VIOLET = '#9a6bff';
  const LANG = { PHP: [CORAL, CREAM], JavaScript: [AMBER, INDIGO], TypeScript: [BLUE, CREAM], Vue: [TEAL, INDIGO], 'HTML and CSS': [CREAM, INDIGO], Other: [VIOLET, CREAM] };
  const stacks = []; // One entry per stack of containers: where it is and which repositories are in it.
  const yard = new THREE.Group();
  frame(PLAN.github + 34, F);
  facing(yard, place.yard, new THREE.Vector3(place.yard.x + F.t.x, 0, place.yard.z + F.t.z)); // Local +z runs along the road, local +x runs out to sea.
  const yardAt = new THREE.Vector3();
  const inYard = (x, z) => { yard.worldToLocal(yardAt.set(x, 0, z)); return Math.abs(yardAt.z) < 47 && yardAt.x > -31.5 && yardAt.x < 64; };
  const CW = 2.44; const CH = 2.59; const CL = 6.06;
  const containerGeo = new THREE.BoxGeometry(CW, CH, CL);
  const craneRig = {};
  const ship = new THREE.Group();
  {
    // The two long faces of a container carry its label. A second set of UVs tiles the corrugation over every face.
    const uv = containerGeo.attributes.uv; const uv1 = new Float32Array(uv.count * 2);
    for (let i = 0; i < uv.count; i++) {
      const long = i < 8;
      uv1[i * 2] = uv.getX(i) * (long ? 16 : 6); uv1[i * 2 + 1] = uv.getY(i);
      if (!long) uv.setXY(i, 0.01, 0.01);
    }
    containerGeo.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2));
    const ridges = (() => {
      const n = 16; const data = new Uint8Array(n * 4);
      for (let x = 0; x < n; x++) { const s = Math.cos((x / n) * Math.PI * 2) * 0.8; const len = Math.hypot(s, 1); data[x * 4] = (s / len * 0.5 + 0.5) * 255; data[x * 4 + 1] = 128; data[x * 4 + 2] = (1 / len * 0.5 + 0.5) * 255; data[x * 4 + 3] = 255; }
      const t = new THREE.DataTexture(data, n, 1, THREE.RGBAFormat);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.channel = 1; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
      return t;
    })();
    const label = (r) => paint(lowPower ? 256 : 512, lowPower ? 110 : 220, (x, w, h) => {
      const [bg, fg] = LANG[r.group] || LANG.Other; const k = w / 512;
      x.fillStyle = bg; x.fillRect(0, 0, w, h);
      x.fillStyle = fg; x.textBaseline = 'alphabetic';
      x.fillRect(28 * k, 24 * k, 70 * k, 9 * k);
      fit(x, r.name, w - 56 * k, 96 * k);
      x.fillText(r.name, 26 * k, h * 0.6);
      x.font = `600 ${Math.round(30 * k)}px ${FONT}`; x.globalAlpha = 0.86;
      x.fillText(`${r.lang} ${r.year}${r.priv ? ', private' : ''}`, 29 * k, h * 0.84);
    });

    const concrete = std('#d8cbc2', '#55539a', { roughness: 0.95 });
    box(yard, 63, 0.04, 96, M.road, 0, 0, 0).castShadow = false;
    box(yard, 34, 1.6, 102, concrete, 48.4, -0.77, 0).castShadow = false; // The quay.
    box(yard, 0.6, 0.03, 102, M.amber, 64.4, 0.045, 0).castShadow = false;
    for (const x of [-23.5, -10.5, 2.5, 15.5]) box(yard, 0.18, 0.02, 56, M.line, x, 0.035, 0).castShadow = false;

    const rowsX = [-17, -4, 9]; let n = 0;
    for (let s = 0; s < 21 && n < repoItems.length; s++) {
      const lx = rowsX[Math.floor(s / 7)]; const lz = ((s % 7) - 3) * 7.5; const tall = s % 3 === 2 ? 2 : 3; const items = [];
      for (let k = 0; k < tall && n < repoItems.length; k++, n++) {
        const r = repoItems[n];
        const face = label(r);
        const mat = glow(std('#ffffff', '#a19dd0', { map: face, emissiveMap: face, normalMap: ridges, normalScale: new THREE.Vector2(0.9, 0.9), roughness: 0.62, metalness: 0.2 }), '#ffffff', 0.5); // The labels stay readable at night.
        const m = new THREE.Mesh(containerGeo, mat);
        m.position.set(lx, 0.02 + CH / 2 + k * CH, lz); m.castShadow = !lowPower; m.receiveShadow = !lowPower;
        yard.add(m); items.push(r);
      }
      const w = yard.localToWorld(new THREE.Vector3(lx, 0, lz));
      stacks.push({ x: w.x, z: w.z, top: items.length * CH, items });
      solid(yard, CW, CL, lx, lz);
    }

    // A ship-to-shore crane. Its trolley carries one container back and forth all day.
    const crane = new THREE.Group(); crane.position.set(47, 0.03, 4); yard.add(crane);
    for (const [x, z] of [[-7, -8], [-7, 8], [9, -8], [9, 8]]) { box(crane, 1.1, 24, 1.1, M.coral, x, 12, z); pin(yard, 47 + x, 4 + z, 0.8); }
    for (const x of [-7, 9]) { box(crane, 0.9, 0.9, 16, M.coral, x, 9, 0); box(crane, 0.9, 0.9, 16, M.coral, x, 23.6, 0); }
    for (const z of [-2.6, 2.6]) box(crane, 64, 1.3, 1, M.coral, 15, 25, z); // The boom reaches out over the ship.
    box(crane, 5.4, 3.6, 7, M.dark, -13, 27.4, 0);
    box(crane, 0.8, 10, 0.8, M.coral, 1, 30.6, 0);
    for (const [x, len, tilt] of [[-8, 19.5, 0.52], [14.5, 28.5, -0.32]]) { const stay = box(crane, len, 0.3, 0.3, M.metal, x, 30.6, 0); stay.rotation.z = tilt; }
    box(crane, 0.5, 0.5, 0.5, M.lamp, 1, 35.9, 0);
    const trolley = new THREE.Group(); crane.add(trolley);
    box(trolley, 3.4, 0.9, 6.2, M.dark, 0, 24.1, 0);
    const cable = box(trolley, 0.14, 1, 0.14, M.metal, 0, 0, 0); cable.castShadow = false;
    const load = new THREE.Mesh(containerGeo, std(TEAL, '#2bbfb4', { normalMap: ridges, roughness: 0.6, metalness: 0.2 }));
    load.castShadow = !lowPower; trolley.add(load);
    Object.assign(craneRig, { trolley, cable, load, top: yard.localToWorld(new THREE.Vector3(47, 30, 4)) });

    // Flood lights at the corners of the yard.
    const poolMat = new THREE.MeshBasicMaterial({ map: radial('rgba(255,224,170,0.3)', 'rgba(255,224,170,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    themeNumber((v) => { poolMat.opacity = v; poolMat.visible = v > 0.01; }, 0, 1);
    for (const [x, z] of [[-28, -42], [-28, 42], [26, -42], [26, 42]]) {
      box(yard, 0.34, 15, 0.34, M.metal, x, 7.5, z); box(yard, 2.6, 0.3, 1, M.lamp, x, 15.1, z); pin(yard, x, z, 0.3);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(24, 32), poolMat); pool.rotation.x = -Math.PI / 2; pool.position.set(x * 0.6, 0.06, z * 0.62); yard.add(pool);
    }

    // The ship at the quay, loaded.
    ship.position.set(82, -3, 4); yard.add(ship);
    const outline = new THREE.Shape(); outline.moveTo(-43, -6.6); outline.lineTo(-43, 6.6); outline.lineTo(30, 6.6); outline.lineTo(44, 0); outline.lineTo(30, -6.6); outline.closePath();
    const hullGeo = new THREE.ExtrudeGeometry(outline, { depth: 7, bevelEnabled: false });
    { const p = hullGeo.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getY(i), p.getZ(i), p.getX(i)); hullGeo.computeVertexNormals(); }
    const hull = new THREE.Mesh(hullGeo, std('#24306e', '#161a4c', { roughness: 0.55, metalness: 0.3 })); hull.castShadow = !lowPower; ship.add(hull);
    box(ship, 13.4, 0.9, 72.6, M.coral, 0, 2.2, -6.6).castShadow = false;
    box(ship, 11, 9, 8, M.wall, 0, 11.5, -36); box(ship, 11.2, 1.3, 8.2, M.window, 0, 14.4, -36); box(ship, 3, 4.4, 3, M.coral, 0, 18.2, -37.5);
    const cargo = new THREE.InstancedMesh(containerGeo, std('#ffffff', '#8f8bc2', { normalMap: ridges, roughness: 0.65, metalness: 0.15 }), 96);
    const r = rng(41); const tint = new THREE.Color(); const tints = [CORAL, AMBER, TEAL, BLUE, CREAM, VIOLET]; let c = 0;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) {
      const tiers = 1 + Math.floor(r() * 3);
      for (let k = 0; k < tiers; k++, c++) {
        dummy.position.set(-4.2 + i * 2.8, 7 + CH / 2 + k * CH, -28 + j * 6.9); dummy.rotation.set(0, 0, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        cargo.setMatrixAt(c, dummy.matrix); cargo.setColorAt(c, tint.set(tints[Math.floor(r() * tints.length)]));
      }
    }
    cargo.count = c; cargo.castShadow = !lowPower; ship.add(cargo);
  }
  // A marker that hangs over the stack you are closest to.
  const beacon = new THREE.Mesh(new THREE.ConeGeometry(0.8, 1.7, 4), M.amber);
  beacon.rotation.x = Math.PI; beacon.visible = false; scene.add(beacon);

  // Gulls over the crane.
  const gulls = (() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1.5, 0, 0, 0, 0, 0.4, 0, 0, -0.4, 1.5, 0, 0, 0, 0, -0.4, 0, 0, 0.4], 3));
    const mesh = new THREE.InstancedMesh(g, bas('#fff6ea', '#b9b6de', { side: THREE.DoubleSide }), 12);
    mesh.frustumCulled = false; scene.add(mesh);
    return mesh;
  })();

  /* A gold star: White Sea Star's sign, and the thing to collect ---------- */
  const starGeo = (() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 + Math.PI / 2; const q = i % 2 ? 0.42 : 1; if (i) s.lineTo(Math.cos(a) * q, Math.sin(a) * q); else s.moveTo(Math.cos(a) * q, Math.sin(a) * q); }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.06, bevelSegments: 2 });
    g.translate(0, 0, -0.12);
    return g;
  })();
  const gold = new THREE.MeshStandardMaterial({ color: '#ffc24a', metalness: 0.85, roughness: 0.25, emissive: '#ff9d1e' });
  themeNumber((v) => { gold.emissiveIntensity = v; }, 0.5, 1.7);
  const spinners = [];
  const drawStar = (x, cx, cy, R) => { x.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const q = i % 2 ? R * 0.42 : R; x.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } x.closePath(); x.fill(); };

  {
    // Before the body shop: one flag for each platform integrated there.
    const names = ['Twilio', 'Pusher', 'Wazzup', 'Axalta', 'ZATCA', 'SAP', 'KeyLoop', 'LINE', 'Akzo Nobel', 'DBS DMS', 'BASF'];
    const pole = new THREE.CylinderGeometry(0.05, 0.05, 5.4, 6); pole.translate(0, 2.7, 0);
    names.forEach((name, i) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(pole, M.metal));
      const [bg, fg] = [[INDIGO, CREAM], [CORAL, CREAM], [AMBER, INDIGO], [TEAL, INDIGO]][i % 4];
      const tex = paint(128, 420, (x, w, h) => {
        x.fillStyle = bg; x.fillRect(0, 0, w, h);
        x.translate(w / 2, h / 2); x.rotate(Math.PI / 2);
        x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
        fit(x, name, h - 56, 78); x.fillText(name, 0, 4);
      });
      const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 3.6), bas('#f4eee6', '#c9c2dc', { map: tex, side: THREE.DoubleSide }));
      flag.position.set(-0.62, 3.5, 0); g.add(flag);
      along(g, PLAN.cyber - 54 + i * 4.6, HALF + 3.2); g.rotation.y += Math.PI;
      scene.add(g);
    });
  }

  // Jump ramps.
  {
    const slope = Math.atan2(RAMP.H, RAMP.len); const run = Math.hypot(RAMP.H, RAMP.len);
    const side = new THREE.Shape(); side.moveTo(0, 0); side.lineTo(RAMP.len, RAMP.H); side.lineTo(RAMP.len, 0); side.closePath();
    const geo = new THREE.ExtrudeGeometry(side, { depth: RAMP.hw * 2, bevelEnabled: false }); geo.rotateY(-Math.PI / 2); geo.translate(RAMP.hw, 0, 0);
    const arrows = paint(256, 480, (x, w, h) => {
      x.fillStyle = INDIGO; x.fillRect(0, 0, w, h);
      x.strokeStyle = AMBER; x.lineWidth = 34; x.lineJoin = 'miter';
      for (let i = 0; i < 4; i++) { const y = 60 + i * 118; x.beginPath(); x.moveTo(34, y); x.lineTo(w / 2, y + 74); x.lineTo(w - 34, y); x.stroke(); }
    });
    for (const q of ramps) {
      const g = new THREE.Group();
      const wedge = new THREE.Mesh(geo, M.coral); wedge.castShadow = !lowPower; g.add(wedge);
      const top = new THREE.Mesh(new THREE.PlaneGeometry(RAMP.hw * 2 - 0.3, run - 0.2), bas('#f4eee6', '#c9c2dc', { map: arrows }));
      top.rotation.x = -(Math.PI / 2 + slope); top.position.set(0, RAMP.H / 2 + 0.03, RAMP.len / 2); g.add(top);
      const strip = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.04, RAMP.len + 72), M.road); strip.position.set(0, 0.005, RAMP.len / 2 + 4); strip.receiveShadow = !lowPower; g.add(strip);
      for (const x of [-2.6, 2.6]) { const edge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.02, RAMP.len + 72), M.amber); edge.position.set(x, 0.035, RAMP.len / 2 + 4); g.add(edge); }
      g.position.set(q.x, 0, q.z); g.rotation.y = q.yaw;
      scene.add(g);
    }
  }

  await stage(0.82, 'Building the car');

  /* The car -------------------------------------------------------------- */
  const tailMat = new THREE.MeshStandardMaterial({ color: '#5a0d10', emissive: '#ff2a1c', emissiveIntensity: 1.2 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff4d6' });
  themeNumber((v) => { headMat.emissiveIntensity = v; }, 1.4, 5);

  const tyreGeo = new THREE.LatheGeometry([[0.24, -0.14], [0.36, -0.14], [0.4, -0.09], [0.4, 0.09], [0.36, 0.14], [0.24, 0.14]].map(([r, y]) => new THREE.Vector2(r, y)), 26);
  tyreGeo.rotateZ(Math.PI / 2);
  const rimGeo = (() => {
    const parts = [];
    const disc = new THREE.CylinderGeometry(0.255, 0.255, 0.2, 22); disc.rotateZ(Math.PI / 2); parts.push(disc);
    return mergeGeometries(parts);
  })();
  const spokeGeo = (() => {
    const parts = [];
    for (let i = 0; i < 5; i++) { const s = new THREE.BoxGeometry(0.235, 0.25, 0.06); s.translate(0, 0.125, 0); s.rotateX((i / 5) * Math.PI * 2); parts.push(s); }
    const cap = new THREE.CylinderGeometry(0.07, 0.07, 0.25, 12); cap.rotateZ(Math.PI / 2); parts.push(cap);
    const ring = new THREE.TorusGeometry(0.245, 0.022, 8, 28); ring.rotateY(Math.PI / 2);
    const a = ring.clone(); a.translate(0.115, 0, 0); const b = ring.clone(); b.translate(-0.115, 0, 0); parts.push(a, b);
    return mergeGeometries(parts);
  })();

  const shellGeo = (() => {
    const s = new THREE.Shape();
    s.moveTo(-2.14, 0.36);
    s.lineTo(-1.8, 0.33); s.absarc(-1.32, 0.33, 0.48, Math.PI, 0, true);
    s.lineTo(0.86, 0.33); s.absarc(1.34, 0.33, 0.48, Math.PI, 0, true);
    s.lineTo(2.08, 0.31);
    s.quadraticCurveTo(2.3, 0.33, 2.27, 0.52);
    s.quadraticCurveTo(2.25, 0.68, 1.95, 0.74);
    s.quadraticCurveTo(1.3, 0.85, 0.78, 0.89);
    s.quadraticCurveTo(-0.6, 0.97, -1.7, 0.95);
    s.quadraticCurveTo(-2.1, 0.95, -2.2, 0.87);
    s.quadraticCurveTo(-2.27, 0.6, -2.14, 0.36);
    let g = new THREE.ExtrudeGeometry(s, { depth: 1.74, bevelEnabled: true, bevelThickness: 0.08, bevelSize: 0.07, bevelSegments: 4, curveSegments: 18 });
    g.translate(0, 0, -0.87); g.rotateY(-Math.PI / 2);
    // Pull the nose and tail in, so the car is not a slab when seen from above.
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = p.getZ(i); p.setX(i, p.getX(i) * (1 - 0.14 * smooth(1.0, 2.3, z) - 0.15 * smooth(-1.1, -2.27, z))); }
    g = toCreasedNormals(g, 28 * DEG);
    return g;
  })();
  const cabinGeo = (() => {
    const c = new THREE.Shape();
    c.moveTo(0.84, 0.88);
    c.quadraticCurveTo(0.46, 1.2, 0.1, 1.26);
    c.quadraticCurveTo(-0.45, 1.32, -0.85, 1.24);
    c.quadraticCurveTo(-1.4, 1.1, -1.84, 0.93);
    c.lineTo(0.84, 0.88);
    let g = new THREE.ExtrudeGeometry(c, { depth: 1.54, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 3, curveSegments: 14 });
    g.translate(0, 0, -0.77); g.rotateY(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i); const z = p.getZ(i); p.setX(i, p.getX(i) * lerp(1, 0.74, smooth(0.9, 1.3, y)) * (1 - 0.1 * smooth(-0.6, -1.84, z))); }
    g = toCreasedNormals(g, 28 * DEG);
    return g;
  })();

  function buildCar(paintMat, live) {
    const car = new THREE.Group();
    car.rotation.order = 'YXZ';
    const body = new THREE.Group();
    car.add(body);
    const add = (geo, mat, x = 0, y = 0, z = 0, cast = false) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = cast && !lowPower; body.add(m); return m; };
    add(shellGeo, paintMat, 0, 0, 0, true);
    add(cabinGeo, M.glass, 0, 0, 0, true);
    add(new THREE.BoxGeometry(1.1, 0.04, 0.92), paintMat, 0, 1.3, -0.38);
    add(new THREE.BoxGeometry(1.64, 0.05, 0.5), M.dark, 0, 0.3, 2.02); // Splitter
    add(new THREE.BoxGeometry(1.4, 0.16, 0.3), M.dark, 0, 0.37, -2.12); // Diffuser
    add(new THREE.BoxGeometry(1.16, 0.13, 0.06), M.dark, 0, 0.46, 2.245); // Grille
    add(new THREE.BoxGeometry(1.36, 0.04, 0.3), paintMat, 0, 1.0, -2.02).rotation.x = -0.12; // Spoiler
    for (const sx of [-1, 1]) {
      add(new THREE.BoxGeometry(0.4, 0.045, 0.08), headMat, sx * 0.5, 0.655, 2.2).rotation.y = sx * -0.22;
      add(new THREE.BoxGeometry(0.09, 0.14, 1.75), M.dark, sx * 0.9, 0.34, 0.01); // Skirt
      add(new THREE.BoxGeometry(0.16, 0.08, 0.2), paintMat, sx * 0.92, 0.98, 0.6); // Mirror
      add(new THREE.BoxGeometry(0.08, 0.1, 0.06), M.dark, sx * 0.54, 0.95, -2.02);
    }
    add(new THREE.BoxGeometry(1.34, 0.07, 0.08), tailMat, 0, 0.8, -2.245);
    add(new THREE.BoxGeometry(0.46, 0.13, 0.05), M.wall, 0, 0.56, -2.25); // Number plate

    const wheels = []; const steer = [];
    for (const [x, z] of [[-0.86, 1.34], [0.86, 1.34], [-0.86, -1.32], [0.86, -1.32]]) {
      const pivot = new THREE.Group(); pivot.position.set(x, 0.4, z);
      const spin = new THREE.Group(); pivot.add(spin);
      const tyre = new THREE.Mesh(tyreGeo, M.tyre); tyre.castShadow = !lowPower;
      spin.add(tyre, new THREE.Mesh(rimGeo, M.dark), new THREE.Mesh(spokeGeo, M.metal));
      car.add(pivot);
      wheels.push(spin);
      if (z > 0) steer.push(pivot);
    }
    if (live) Object.assign(car.userData, { body, wheels, steer });
    return car;
  }

  const car = buildCar(M.paint, true);
  scene.add(car);

  // Headlights: a real spotlight for the road, and two painted beams so the light is visible in the air.
  const beamMat = new THREE.MeshBasicMaterial({
    map: paint(8, 128, (x) => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,240,200,0.5)'); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.fillRect(0, 0, 8, 128); }),
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
  });
  themeNumber((v) => { beamMat.opacity = v * 0.32; beamMat.visible = v > 0.01; }, 0, 1);
  {
    const cone = new THREE.ConeGeometry(1.5, 11, 18, 1, true);
    cone.translate(0, -5.5, 0); cone.rotateX(-Math.PI / 2);
    for (const sx of [-0.5, 0.5]) { const beam = new THREE.Mesh(cone, beamMat); beam.position.set(sx, 0.66, 2.2); beam.rotation.x = 0.045; car.add(beam); }
  }
  const headlight = new THREE.SpotLight('#fff0c8', 0, 80, 0.5, 0.6, 1.5);
  headlight.position.set(0, 1.0, 1.8);
  headlight.target.position.set(0, 0, 16);
  car.add(headlight, headlight.target);
  themeNumber((v) => { headlight.intensity = v * 150; headlight.visible = v > 0.01; }, 0, 1);

  // A teal glow under the car at night, and a painted shadow on phones where real shadows are off.
  {
    const mat = new THREE.MeshBasicMaterial({ map: radial('rgba(40,240,220,0.55)', 'rgba(40,240,220,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    themeNumber((v) => { mat.opacity = v; mat.visible = v > 0.01; }, 0, 0.9);
    const under = new THREE.Mesh(new THREE.PlaneGeometry(4, 6.6), mat); under.rotation.x = -Math.PI / 2; under.position.y = 0.09; car.add(under);
    if (lowPower) {
      const blob = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 6.4), new THREE.MeshBasicMaterial({ map: radial('rgba(10,6,24,0.6)', 'rgba(10,6,24,0)'), transparent: true, depthWrite: false }));
      blob.rotation.x = -Math.PI / 2; blob.position.y = 0.08; car.add(blob);
    }
  }

  /* Things you can knock over -------------------------------------------- */
  const props = []; // { p, v, q, w, r, rest, apply() }
  const addProp = (x, y, z, r, group, apply, quat) => {
    const o = { p: new THREE.Vector3(x, y, z), v: new THREE.Vector3(), q: quat ? quat.clone() : new THREE.Quaternion(), w: new THREE.Vector3(), r, rest: true, group, apply };
    props.push(o); apply(o);
    return o;
  };

  await stage(0.85, 'Raising Dubai, Riyadh and Sialkot');

  /* The three regions: Dubai, Riyadh and Sialkot ------------------------------ */
  const K = {
    THREE, mergeGeometries, scene, M, C: { CREAM, INDIGO, AMBER, CORAL, TEAL }, FONT, DEG, clamp, lerp, smooth, damp, rng, lowPower,
    std, bas, glow, theme, themeNumber, paint, radial, fit, nameplate, box, panel, facing, frame, mkFrame, spot, along, ribbon, instanced, dummy,
    pin, solid, block, rounds, blocks, keep, ramps, PLAN, at, D0, END, L, HALF, LANE, CREEK, BRIDGE, roadY, height, place,
    buildCar, starGeo, gold, drawStar, spinners, addProp,
  };
  const kit = makeKit(K);
  const dubai = buildDubai(K, kit);
  const east = buildEast(K, kit);
  { // Striped kerbs, as on every road in the Gulf.
    const runs = [[6, PLAN.github - 16, [-1, 1]], [PLAN.github - 16, PLAN.github + 84, [1]], [PLAN.github + 84, at(944), [-1, 1]], [at(1084), at(1168), [-1, 1]]];
    for (const [d0, d1, sides] of runs) for (const s of sides) {
      scene.add(new THREE.Mesh(ribbon(d0, d1, s * (HALF + 1.5), s * (HALF + 1.9), 0.17, 2, 0.17, 2.4), kit.T.kerb));
      scene.add(new THREE.Mesh(ribbon(d0, d1, s * (HALF + 1.5), s * (HALF + 1.5), 0.02, 2, 0.17, 2.4), kit.T.kerb));
    }
  }

  /* Tools: a pit stop with the stack in crates --------------------------- */
  {
    const g = new THREE.Group();
    box(g, 13, 0.6, 9, M.wall, 0, 5.5, 0);
    box(g, 13.1, 0.3, 9.1, M.amber, 0, 5.05, 0);
    for (const [x, z] of [[-5.6, -3.6], [5.6, -3.6], [-5.6, 3.6], [5.6, 3.6]]) box(g, 0.5, 5, 0.5, M.metal, x, 2.5, z);
    box(g, 4.2, 2.2, 1.1, M.dark, 0, 1.1, -3.2);
    box(g, 4.3, 0.14, 1.2, M.teal, 0, 2.25, -3.2);
    facing(g, place.pit, spot(PLAN.tools, LANE));
    for (const [x, z] of [[-5.6, -3.6], [5.6, -3.6], [-5.6, 3.6], [5.6, 3.6]]) pin(g, x, z, 0.42);
    solid(g, 4.2, 1.1, 0, -3.2);

    // The crates are loose. Drive into them.
    const labels = [['Laravel', CREAM, INDIGO], ['Vue', TEAL, INDIGO], ['Nuxt', INDIGO, TEAL], ['PHP', CORAL, CREAM], ['MySQL', AMBER, INDIGO], ['TypeScript', CREAM, CORAL], ['Docker', INDIGO, CREAM], ['Python', AMBER, INDIGO]];
    const at = [[-2.7, 0.86, 6.4], [-0.9, 0.86, 6.6], [0.9, 0.86, 6.4], [2.7, 0.86, 6.6], [-1.8, 2.58, 6.5], [0, 2.58, 6.5], [1.8, 2.58, 6.5], [-0.9, 4.3, 6.5]];
    const r = rng(5);
    labels.forEach(([text, bg, fg], i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.7, 1.7), std('#ffffff', '#b9b6de', { map: crateLabel(text, bg, fg), roughness: 0.7 }));
      m.castShadow = !lowPower; m.receiveShadow = !lowPower;
      scene.add(m);
      const w = g.localToWorld(new THREE.Vector3(...at[i]));
      const q = g.quaternion.clone().multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (r() - 0.5) * 0.3));
      addProp(w.x, w.y, w.z, 0.86, 'crates', (o) => { m.position.copy(o.p); m.quaternion.copy(o.q); }, q);
    });
  }

  // Traffic cones in the oncoming lane and around the stops.
  {
    const cone = new THREE.ConeGeometry(0.24, 0.66, 12); cone.translate(0, 0.06, 0);
    const base = new THREE.BoxGeometry(0.56, 0.07, 0.56); base.translate(0, -0.3, 0);
    const spots = [];
    for (let i = 0; i < 7; i++) spots.push(spot(D0 + 22 + i * 7, HALF + 1.1 + (i % 2) * 0.8));
    for (let i = 0; i < 5; i++) spots.push(spot(PLAN.tools - 14 + i * 4, HALF + 2.6 + i * 1.6));
    for (let i = 0; i < 6; i++) spots.push(spot(PLAN.cyber + 2 + i * 4.2, HALF + 3.2));
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; spots.push(new THREE.Vector3(place.plaza.x + Math.cos(a) * 11, 0, place.plaza.z + Math.sin(a) * 11)); }
    const mesh = new THREE.InstancedMesh(mergeGeometries([cone, base]), M.coral, spots.length);
    mesh.castShadow = !lowPower; mesh.frustumCulled = false;
    scene.add(mesh);
    spots.forEach((s, i) => addProp(s.x, 0.335, s.z, 0.335, 'cones', (o) => { dummy.position.copy(o.p); dummy.quaternion.copy(o.q); dummy.scale.set(1, 1, 1); dummy.updateMatrix(); mesh.setMatrixAt(i, dummy.matrix); mesh.instanceMatrix.needsUpdate = true; }));
  }

  /* Contact: the road ends in a turning circle --------------------------- */
  {
    const pad = new THREE.Mesh(new THREE.CircleGeometry(18, 56), M.road);
    pad.rotation.x = -Math.PI / 2; pad.position.copy(place.plaza); pad.position.y = 0.025; pad.receiveShadow = true;
    scene.add(pad);
    const ring = new THREE.Mesh(new THREE.RingGeometry(14.4, 14.8, 72), M.line);
    ring.rotation.x = -Math.PI / 2; ring.position.copy(place.plaza); ring.position.y = 0.055;
    scene.add(ring);

    const g = new THREE.Group();
    box(g, 0.4, 3.4, 0.4, M.metal, -2.8, 1.7, -0.3);
    box(g, 0.4, 3.4, 0.4, M.metal, 2.8, 1.7, -0.3);
    box(g, 10.6, 5, 0.4, M.dark, 0, 5.6, -0.22);
    box(g, 10.6, 0.12, 0.12, M.teal, 0, 3.02, 0);
    panel(g, 10.2, 4.66, paint(1024, 468, (x, w, h) => {
      x.fillStyle = AMBER; x.fillRect(0, 0, w, h);
      x.fillStyle = INDIGO; x.textBaseline = 'middle';
      fit(x, 'Let’s talk', w - 120, 250);
      x.fillText('Let’s talk', 56, h / 2 - 26);
      x.font = `500 46px ${FONT}`;
      x.fillText('WhatsApp or LinkedIn', 64, h - 74);
    }), 0, 5.6, 0);
    frame(END, F);
    const at = new THREE.Vector3(F.p.x + F.t.x * 15.5 + F.r.x * 3, 0, F.p.z + F.t.z * 15.5 + F.r.z * 3);
    facing(g, at, spot(END - 10, LANE));
    pin(g, -2.8, -0.3, 0.34); pin(g, 2.8, -0.3, 0.34);
  }

  /* Palms and rocks ------------------------------------------------------ */
  {
    const r = rng(3);
    const open = spot(D0, 0);
    const blocked = (x, z, pad) => pads.some((p) => Math.hypot(x - p.x, z - p.z) < p.r + pad) || keep.some((k) => Math.hypot(x - k.x, z - k.z) < k.r + pad) || blocks.some((b) => Math.hypot(x - b.x, z - b.z) < Math.max(b.hw, b.hd) * 1.25 + pad);
    const scatter = (count, min, max, pad, tall) => {
      const out = [];
      for (let tries = 0; out.length < count && tries < count * 80; tries++) {
        const x = (r() - 0.5) * 320; const z = 200 - r() * 1385; const zr = START_Z - z;
        const dist = roadDist(x, z);
        if (dist < min || dist > max || blocked(x, z, pad) || onRunUp(x, z, 7.5) || height(x, z) < 0.05) continue;
        const open = desertAt(zr) > 0.5 && townAt(zr) < 0.5;
        if (tall ? open && r() > 0.22 : !open && r() > 0.3) continue; // Few palms in the open desert, few rocks in town.
        project(x, z); if (zr > 340 && zr < 830 && probe.lat < -11.5 && probe.lat > -20) continue; // Not under the metro.
        if (tall && x > 3 && z > open.z - 24 && z < open.z + 60 && dist < 30) continue; // Keeps the sky behind the headline clear.
        out.push([x, height(x, z), z, r(), r()]);
      }
      return out;
    };

    // A palm: a leaning trunk and nine fronds that arc out and droop.
    const trunk = new THREE.CylinderGeometry(0.15, 0.27, 6.2, 8, 7); trunk.translate(0, 3.1, 0);
    { const p = trunk.attributes.position; for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 6.2; p.setX(i, p.getX(i) + t * t * 0.95); } trunk.computeVertexNormals(); }
    const fronds = [];
    for (let i = 0; i < 9; i++) {
      const len = 4.4 - (i % 3) * 0.5; const up = (58 - (i % 3) * 22) * DEG; const k = (118 * DEG) / len;
      const g = new THREE.PlaneGeometry(1.1, len, 2, 8); g.translate(0, len / 2, 0);
      const p = g.attributes.position;
      for (let j = 0; j < p.count; j++) {
        const s = p.getY(j); const t = s / len; const side = p.getX(j) * (1 - t * 0.9) * (0.4 + 0.6 * Math.sin(Math.min(1, t * 3.2) * Math.PI / 2));
        // The spine of the frond starts at the angle "up" and curls over by a fixed amount per metre.
        const out = (Math.sin(up) - Math.sin(up - k * s)) / k; const rise = (Math.cos(up - k * s) - Math.cos(up)) / k;
        p.setXYZ(j, out, rise - Math.abs(side) * 0.45, side);
      }
      g.rotateY((i / 9) * Math.PI * 2 + (i % 3) * 0.3);
      g.translate(0.95, 6.1, 0);
      g.computeVertexNormals();
      fronds.push(g);
    }
    const crown = mergeGeometries(fronds);
    const palms = scatter(lowPower ? 80 : 190, 11.5, 58, 4, true);
    const setPalm = (o, i) => { const [x, y, z, a, b] = palms[i]; o.position.set(x, y - 0.15, z); o.rotation.set(0, a * 6.28, 0); o.scale.setScalar(0.85 + b * 0.6); };
    instanced(trunk, M.trunk, palms.length, setPalm);
    instanced(crown, M.leaf, palms.length, setPalm);
    for (const [x, , z, , b] of palms) rounds.push({ x, z, r: 0.34 * (0.85 + b * 0.6) });

    const rocks = scatter(lowPower ? 50 : 130, 11.5, 90, 2, false);
    instanced(new THREE.DodecahedronGeometry(1, 0), M.rock, rocks.length, (o, i) => {
      const [x, y, z, a, b] = rocks[i];
      const sc = 0.5 + a * a * 2.4;
      o.position.set(x, y + sc * 0.22, z); o.rotation.set(a * 3, b * 6, a * 2); o.scale.set(sc, sc * (0.55 + b * 0.5), sc);
    });
    for (const [x, , z, a] of rocks) { const sc = 0.5 + a * a * 2.4; if (sc > 0.9) rounds.push({ x, z, r: sc * 0.85 }); }
  }

  /* Stars to collect ------------------------------------------------------ */
  // A bridge deck under a point, if there is one.
  const deck = (x, z) => {
    const zr = START_Z - z; if (!((zr > 94 && zr < 186) || (zr > 1184 && zr < 1376))) return 0;
    project(x, z, 8); const y = roadY(probe.d);
    return y > 0.01 && Math.abs(probe.lat) < HALF + 3 ? y : 0;
  };
  const ground = (x, z) => Math.max(Math.max(0, height(x, z)), deck(x, z)) + rampH(x, z);
  const starSpots = [];
  const starAt = (d, side, y = 1.5) => { const p = spot(d, side); starSpots.push(new THREE.Vector3(p.x, y, p.z)); };
  for (const q of ramps) { const side = q.s * RAMP.side; starAt(q.d + RAMP.len + 7, side, 3.7); starAt(q.d + RAMP.len + 13, side, 3.3); }
  for (const id of ['frinder', 'counterflow', 'hunarraah', 'sites']) starAt(PLAN[id] - 20, LANE);
  starAt(PLAN.about + 30, -LANE); starAt(PLAN.cyber + 36, -LANE); starAt(PLAN.siraj + 32, LANE); starAt(PLAN.edu + 40, -LANE); starAt(PLAN.tools + 30, LANE);
  for (const [d, side] of [[(CREEK[0] + CREEK[1]) / 2, -LANE], [lerp(BRIDGE[0], BRIDGE[1], 0.3), LANE], [lerp(BRIDGE[0], BRIDGE[1], 0.5), -LANE], [lerp(BRIDGE[0], BRIDGE[1], 0.7), LANE]]) starAt(d, side, roadY(d) + 1.5);
  for (const [lx, lz] of [[-10.5, -22], [2.5, 0], [15.5, 22], [-23.5, 18], [45, -30], [50, 30], [24, -41]]) starSpots.push(yard.localToWorld(new THREE.Vector3(lx, 1.5, lz)));
  for (const [d, side] of [[D0 + 40, -24], [at(1046), 22], [PLAN.patronecs + 46, -30], [PLAN.edu + 52, -26]]) { const p = spot(d, side); starSpots.push(new THREE.Vector3(p.x, ground(p.x, p.z) + 1.6, p.z)); }
  starSpots.push(new THREE.Vector3(place.plaza.x, 1.5, place.plaza.z));
  const starMesh = new THREE.InstancedMesh(starGeo, gold, starSpots.length);
  starMesh.frustumCulled = false; scene.add(starMesh);
  const starGot = new Float32Array(starSpots.length); // 0 = waiting, then counts up to 1 as it pops.
  let starCount = 0;

  // Sparks: star bursts and the boost flame.
  const SPARKS = lowPower ? 24 : 56;
  const sparkMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: radial('rgba(255,255,255,1)', 'rgba(255,255,255,0)'), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }), SPARKS);
  sparkMesh.frustumCulled = false; scene.add(sparkMesh);
  const sparks = Array.from({ length: SPARKS }, () => ({ life: 1, dur: 1, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, size: 1, g: 0 }));
  const sparkTint = new THREE.Color(); let sparkNext = 0;
  for (let i = 0; i < SPARKS; i++) sparkMesh.setColorAt(i, sparkTint.set('#ffffff'));
  const spark = (x, y, z, vx, vy, vz, size, color, dur = 0.6, g = 9) => {
    const q = sparks[sparkNext]; sparkMesh.setColorAt(sparkNext, sparkTint.set(color)); sparkMesh.instanceColor.needsUpdate = true;
    sparkNext = (sparkNext + 1) % SPARKS;
    Object.assign(q, { life: 0, dur, x, y, z, vx, vy, vz, size, g });
  };

  // Skid marks: short dark strips laid behind the rear wheels in a slide.
  const SKIDS = lowPower ? 160 : 420;
  const skidGeo = new THREE.PlaneGeometry(0.26, 1); skidGeo.rotateX(-Math.PI / 2);
  const skidMesh = new THREE.InstancedMesh(skidGeo, new THREE.MeshBasicMaterial({ color: '#0b0913', transparent: true, opacity: 0.4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), SKIDS);
  skidMesh.frustumCulled = false; scene.add(skidMesh);
  { dummy.position.set(0, -9, 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(0.0001); dummy.updateMatrix(); for (let i = 0; i < SKIDS; i++) skidMesh.setMatrixAt(i, dummy.matrix); }
  let skidNext = 0; const skidLast = [null, null];

  /* Traffic: other cars use the oncoming lane ----------------------------- */
  const traffic = [];
  [...dubai.vehicles, ...east.vehicles].forEach((v, i) => {
    scene.add(v.car);
    traffic.push({ car: v.car, lo: v.lo, hi: v.hi, d: lerp(v.lo, v.hi, 0.1 + ((i * 0.37) % 1) * 0.8), v: v.v, cur: v.v, stun: 0, x: 0, z: 0, h: 0 });
  });

  await stage(0.93, 'Lighting the sky');

  /* Sky, sun and light --------------------------------------------------- */
  const sunDir = new THREE.Vector3(-0.83, 0.2, -0.52).normalize();
  const moonDir = new THREE.Vector3(-0.45, 0.72, -0.35).normalize();
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      top: { value: new THREE.Color() }, mid: { value: new THREE.Color() }, horizon: { value: new THREE.Color() },
      sunColor: { value: new THREE.Color('#ffd9a0') }, cloudLit: { value: new THREE.Color() }, cloudDark: { value: new THREE.Color() },
      sunDir: { value: sunDir }, sunPower: { value: 1 }, cloudAmt: { value: 1 }, time: { value: 0 },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `
      uniform vec3 top; uniform vec3 mid; uniform vec3 horizon; uniform vec3 sunColor; uniform vec3 cloudLit; uniform vec3 cloudDark;
      uniform vec3 sunDir; uniform float sunPower; uniform float cloudAmt; uniform float time;
      varying vec3 vDir;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float vnoise(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      float fbm(vec2 p){ float a = 0.5; float s = 0.0; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = p * 2.03 + vec2(17.0, 9.0); a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vDir);
        float y = max(d.y, 0.0);
        vec3 col = mix(horizon, mid, smoothstep(0.0, 0.2, y));
        col = mix(col, top, smoothstep(0.14, 0.7, y));
        float s = max(dot(d, sunDir), 0.0);
        col += sunColor * (pow(s, 1400.0) * 7.0 + pow(s, 60.0) * 0.55 + pow(s, 7.0) * 0.3) * sunPower;
        vec2 uv = d.xz / (d.y + 0.2);
        float c = fbm(uv * vec2(0.8, 2.3) + vec2(time * 0.012, 0.0));
        c = smoothstep(0.5, 0.82, c) * smoothstep(0.015, 0.22, d.y) * cloudAmt;
        vec3 cc = mix(cloudDark, cloudLit, clamp(pow(s, 3.0) * 0.9 + 0.25 + 0.35 * (1.0 - y), 0.0, 1.0));
        col = mix(col, cc, c * 0.86);
        col = mix(horizon * 0.82, col, smoothstep(-0.09, 0.0, d.y));
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  theme(skyMat.uniforms.top.value, '#232c72', '#04061c');
  theme(skyMat.uniforms.mid.value, '#c9628c', '#141a5c');
  theme(skyMat.uniforms.horizon.value, '#ffab68', '#6a2c8e');
  theme(skyMat.uniforms.cloudLit.value, '#ffc98f', '#2a2a66');
  theme(skyMat.uniforms.cloudDark.value, '#8a4f86', '#0a0b28');
  themeNumber((v) => { skyMat.uniforms.sunPower.value = v; }, 1, 0);
  themeNumber((v) => { skyMat.uniforms.cloudAmt.value = v; }, 1, 0.55);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), skyMat);
  sky.renderOrder = -2;
  scene.add(sky);

  scene.fog = new THREE.Fog('#f4a472', 30, 420);
  theme(scene.fog.color, '#f2a070', '#3a2070');
  themeNumber((v) => { scene.fog.far = v; }, 430, 300);

  const starMat = new THREE.PointsMaterial({ color: '#ffffff', size: lowPower ? 1.6 : 2.2, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false });
  themeNumber((v) => { starMat.opacity = v; starMat.visible = v > 0.01; }, 0, 0.95);
  {
    const r = rng(9); const pos = [];
    for (let i = 0; i < 900; i++) {
      const a = r() * Math.PI * 2; const e = 0.1 + r() * 1.4; const q = 1700;
      pos.push(Math.cos(a) * Math.cos(e) * q, Math.sin(e) * q, Math.sin(a) * Math.cos(e) * q);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const stars = new THREE.Points(g, starMat); stars.renderOrder = -1;
    sky.add(stars);
    const moonMat = new THREE.MeshBasicMaterial({ color: '#f6f2ff', transparent: true, fog: false, depthWrite: false });
    themeNumber((v) => { moonMat.opacity = v; moonMat.visible = v > 0.01; moonMat.color.setScalar(1 + v * 1.6); }, 0, 1);
    const moon = new THREE.Mesh(new THREE.CircleGeometry(46, 48), moonMat);
    moon.position.copy(moonDir).multiplyScalar(1650); moon.lookAt(0, 0, 0); moon.renderOrder = -1;
    sky.add(moon);
  }

  // Reflections on the car and the sea come from the sky itself.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.add(new THREE.Mesh(sky.geometry, skyMat));
  let envTarget = null; let envAt = -1;
  const bakeSky = (k) => {
    const next = pmrem.fromScene(envScene, 0, 1, 4000);
    if (envTarget) envTarget.dispose();
    envTarget = next; envAt = k;
    scene.environment = next.texture;
  };
  themeNumber((v) => { scene.environmentIntensity = v; }, 0.75, 0.9);

  const hemi = new THREE.HemisphereLight('#ffffff', '#ffffff', 1);
  theme(hemi.color, '#a596ea', '#4553c9'); theme(hemi.groundColor, '#e59460', '#0d0a26');
  themeNumber((v) => { hemi.intensity = v; }, 0.55, 1.1);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight('#ffffff', 2);
  theme(sun.color, '#ffb078', '#93a4ff');
  themeNumber((v) => { sun.intensity = v; }, 3.6, 1.5);
  const lightDir = new THREE.Vector3();
  if (!lowPower) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 1, far: 320 });
    sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.5;
  }
  scene.add(sun, sun.target);

  /* Dust and tyre smoke -------------------------------------------------- */
  const DUST = lowPower ? 24 : 70;
  const dustMat = bas('#ffdcb4', '#7f84d0', { map: radial('rgba(255,255,255,0.55)', 'rgba(255,255,255,0)'), transparent: true, opacity: 0.6, depthWrite: false });
  const dust = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.6, 1.6), dustMat, DUST); // Soft sprites that always face the camera.
  dust.frustumCulled = false;
  const puffs = Array.from({ length: DUST }, () => ({ life: 1, x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0, size: 1 }));
  let puffNext = 0; let puffClock = 0;
  scene.add(dust);
  const puff = (x, z, vx, vz, size) => {
    const q = puffs[puffNext]; puffNext = (puffNext + 1) % DUST;
    q.life = 0; q.size = size; q.x = x; q.z = z; q.y = S.y + 0.25;
    q.vx = vx + (Math.random() - 0.5) * 1.6; q.vz = vz + (Math.random() - 0.5) * 1.6; q.vy = 0.9 + Math.random() * 1.2;
  };

  /* Bloom and grade ------------------------------------------------------ */
  let composer = null; let bloom = null; let grade = null; let renderPass = null;
  if (!lowPower) {
    const target = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 });
    composer = new EffectComposer(renderer, target);
    composer.setPixelRatio(pixelRatio);
    renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);
    bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), 0.2, 0.6, 1);
    themeNumber((v) => { bloom.strength = v; }, 0.2, 0.7);
    themeNumber((v) => { bloom.threshold = v; }, 1.15, 0.82);
    composer.addPass(bloom);
    grade = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, time: { value: 0 } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `uniform sampler2D tDiffuse; uniform float time; varying vec2 vUv;
        void main(){ vec4 c = texture2D(tDiffuse, vUv); vec2 p = (vUv - 0.5) * vec2(1.0, 0.86);
          float v = 1.0 - smoothstep(0.32, 0.9, length(p)); c.rgb *= mix(0.5, 1.0, v);
          float n = fract(sin(dot(vUv * 937.0 + time, vec2(12.9898, 78.233))) * 43758.5453);
          c.rgb *= 1.0 + (n - 0.5) * 0.05; gl_FragColor = c; }`,
    });
    composer.addPass(grade);
    composer.addPass(new OutputPass());
  }

  /* Page: stops, cards, nav, HUD ----------------------------------------- */
  const zones = [...document.querySelectorAll('[data-stop]')].filter((el) => el.dataset.stop in PLAN).map((el) => {
    const d = PLAN[el.dataset.stop]; const p = spot(d, LANE);
    const id = el.dataset.stop; const head = el.querySelector('.where') || el.querySelector('h3');
    const name = { about: 'About', github: 'GitHub', sites: 'Live sites', tools: 'Tools', contact: 'Contact' }[id] || (head ? head.textContent.trim() : '');
    return { el, id, name, section: el.dataset.section, side: el.dataset.side === 'left' ? -1 : 1, d, x: p.x, z: p.z };
  }).sort((a, b) => a.d - b.d);
  const navLinks = [...document.querySelectorAll('.pill a[href^="#"]')];
  const progress = $('progress'); const nextBtn = $('next'); const soundBtn = $('sound');
  const gauge = $('gauge'); let nextShown = '';
  const speedEl = $('speed'); const modeEl = $('mode'); const route = $('route'); const stick = $('stick');
  const nearEl = $('near'); const boostEl = $('boost'); const boostBtn = $('boost-btn'); const starsEl = $('stars'); const starsBox = $('stars-box');
  $('stars-all').textContent = starSpots.length;
  let vw = 1; let vh = 1; let wide = true;

  /* Driving state -------------------------------------------------------- */
  const S = { x: 0, z: 0, h: 0, vx: 0, vz: 0, vf: 0, vl: 0, steer: 0, d: D0, lat: 0, off: 0, y: 0, pitch: 0, roll: 0, tiltX: 0, tiltZ: 0, vy: 0, air: false, airTime: 0, rise: 0, gy: 0, yv: 0, landed: 0 };
  let boost = 1; let boostLock = false; let boostHeld = false; let nitroNow = 0;
  let camYaw = 0; let snap = true; let moved = false; let auto = null; let jump = null; let stuck = 0; let shake = 0;

  const locate = () => { project(S.x, S.z); S.d = probe.d; S.lat = probe.lat; S.off = probe.off; };
  const placeOnRoad = (d) => {
    frame(clamp(d, 6, END), F);
    S.x = F.p.x + F.r.x * LANE; S.z = F.p.z + F.r.z * LANE; S.h = Math.atan2(F.t.x, F.t.z);
    S.vx = S.vz = S.vf = S.vl = 0; S.steer = 0; S.vy = 0; S.air = false; S.rise = 0; S.y = S.yv = S.gy = F.p.y; camYaw = S.h; snap = true; stuck = 0;
    locate();
  };
  const teleport = (d) => { jump = { t: 0, d, done: false }; flash.classList.add('is-on'); };
  const driveTo = (goal) => {
    moved = true;
    const gap = goal - S.d;
    if (gap < -70 || S.off > 30) teleport(Math.max(8, goal - 34));
    else if (gap > 250) teleport(goal - 80);
    auto = { goal };
  };
  const nextStop = () => {
    const z = zones.find((q) => q.d > S.d + 6);
    if (z) driveTo(z.d); else { auto = null; teleport(D0); }
  };
  placeOnRoad(D0);

  /* Input ---------------------------------------------------------------- */
  const held = new Set();
  const KEYS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', Space: 'hand', ShiftLeft: 'boost', ShiftRight: 'boost' };
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const el = e.target instanceof HTMLElement ? e.target : null;
    if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
    if (e.code === 'Space' && el && /^(BUTTON|A)$/.test(el.tagName)) return; // Space still presses a focused button.
    if (e.code === 'KeyE') { if (insideOn) goOutside(); else if (enterId) goInside(enterId); return; }
    if (e.code === 'Escape' && insideOn) { goOutside(); return; }
    if (e.code === 'KeyR' && insideOn) return;
    if (e.code === 'KeyR') { placeOnRoad(S.d); auto = null; flash.classList.add('is-on'); setTimeout(() => flash.classList.remove('is-on'), 120); return; }
    if (!(e.code in KEYS)) return;
    held.add(KEYS[e.code]);
    e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { if (e.code in KEYS) held.delete(KEYS[e.code]); });
  window.addEventListener('blur', () => held.clear());

  // The scroll wheel cruises along the road, for anyone who would rather not steer.
  window.addEventListener('wheel', (e) => {
    if (insideOn || (e.target instanceof Element && e.target.closest('.card, .repos, .near, .indoor'))) return;
    moved = true;
    const base = auto ? auto.goal : S.d;
    auto = { goal: clamp(base + clamp(e.deltaY, -160, 160) * 0.08, 8, END) };
  }, { passive: true });

  const joy = { x: 0, y: 0, id: null };
  if (stick) {
    const knob = stick.firstElementChild;
    const move = (e) => {
      const r = stick.getBoundingClientRect(); const max = r.width * 0.34;
      let dx = e.clientX - (r.left + r.width / 2); let dy = e.clientY - (r.top + r.height / 2);
      const len = Math.hypot(dx, dy); if (len > max) { dx *= max / len; dy *= max / len; }
      joy.x = -dx / max; joy.y = -dy / max;
      knob.style.translate = `${dx}px ${dy}px`;
    };
    const end = (e) => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; knob.style.translate = '0 0'; };
    stick.addEventListener('pointerdown', (e) => { joy.id = e.pointerId; stick.setPointerCapture(e.pointerId); move(e); e.preventDefault(); });
    stick.addEventListener('pointermove', (e) => { if (e.pointerId === joy.id) move(e); });
    stick.addEventListener('pointerup', end); stick.addEventListener('pointercancel', end);
  }

  if (boostBtn) {
    const off = () => { boostHeld = false; };
    boostBtn.addEventListener('pointerdown', (e) => { boostHeld = true; boostBtn.setPointerCapture(e.pointerId); e.preventDefault(); });
    boostBtn.addEventListener('pointerup', off); boostBtn.addEventListener('pointercancel', off);
  }
  nextBtn.addEventListener('click', () => { if (insideOn) rooms.next(); else nextStop(); });
  const tourBtn = $('tour');
  if (tourBtn) tourBtn.addEventListener('click', (e) => { e.preventDefault(); nextStop(); });
  for (const a of navLinks) {
    a.addEventListener('click', (e) => {
      const id = a.getAttribute('href').slice(1);
      const z = id === 'top' ? zones[0] : zones.find((q) => q.section === id);
      if (!z) return;
      e.preventDefault();
      if (z === zones[0]) { auto = null; moved = false; teleport(D0); } else driveTo(z.d);
    });
  }

  // The menu can send the car to any stop by name.
  let leave = () => {};
  window.addEventListener('goto', (e) => {
    const z = zones.find((q) => q.id === e.detail);
    if (!z) return;
    const go = () => { if (z === zones[0]) { auto = null; moved = false; teleport(D0); } else driveTo(z.d); };
    if (leave()) setTimeout(go, 480); else go();
  });

  let mx = 0; let my = 0; let px = 0; let py = 0;
  if (!coarse) window.addEventListener('pointermove', (e) => { mx = (e.clientX / vw) * 2 - 1; my = (e.clientY / vh) * 2 - 1; });

  /* Sound: off until asked for ------------------------------------------- */
  let audio = null;
  const makeAudio = () => {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 400; lp.connect(master);
    const eg = ctx.createGain(); eg.gain.value = 0; eg.connect(lp);
    const o1 = ctx.createOscillator(); o1.type = 'sawtooth'; o1.connect(eg);
    const o2 = ctx.createOscillator(); o2.type = 'square'; const g2 = ctx.createGain(); g2.gain.value = 0.35; o2.connect(g2); g2.connect(eg);
    o1.start(); o2.start();
    const buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const ch = buf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    const ns = ctx.createBufferSource(); ns.buffer = buf; ns.loop = true;
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1700; bp.Q.value = 1.6;
    const ng = ctx.createGain(); ng.gain.value = 0; ns.connect(bp); bp.connect(ng); ng.connect(master); ns.start();
    const thump = (v) => {
      const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'sine'; o.frequency.value = 95;
      o.frequency.exponentialRampToValueAtTime(40, ctx.currentTime + 0.16);
      g.gain.value = clamp(v, 0.05, 0.6); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
      o.connect(g); g.connect(master); o.start(); o.stop(ctx.currentTime + 0.22);
    };
    const chime = (n) => {
      for (const [k, f] of [[0, 880], [1, 1318.5]]) {
        const o = ctx.createOscillator(); const g = ctx.createGain(); o.type = 'triangle'; o.frequency.value = f * (1 + (n % 5) * 0.06);
        const at = ctx.currentTime + k * 0.07; g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.16, at + 0.02); g.gain.exponentialRampToValueAtTime(0.001, at + 0.35);
        o.connect(g); g.connect(master); o.start(at); o.stop(at + 0.4);
      }
    };
    return { ctx, o1, o2, eg, lp, ng, thump, chime, on: false };
  };
  soundBtn.addEventListener('click', () => {
    if (!audio) audio = makeAudio();
    audio.on = !audio.on;
    if (audio.on) audio.ctx.resume(); else audio.ctx.suspend();
    soundBtn.setAttribute('aria-pressed', String(audio.on));
    soundBtn.textContent = audio.on ? 'Sound on' : 'Sound off';
  });
  const thump = (v) => { shake = Math.max(shake, clamp(v * 0.05, 0, 0.5)); if (audio && audio.on) audio.thump(v * 0.05); };

  await stage(0.96, 'Furnishing the offices');

  /* Going inside ---------------------------------------------------------- */
  // Each workplace has a room. Going in swaps the scene and the camera; the car waits where you left it.
  const rooms = buildInteriors(K, kit);
  const enterBtn = $('enter');
  let insideOn = false; let swap = null; let enterId = null;
  const goInside = (id) => { if (insideOn || swap || !rooms.has(id)) return; swap = { t: 0, id, done: false }; auto = null; held.clear(); flash.classList.add('is-on'); };
  const goOutside = () => { if (!insideOn || swap) return; swap = { t: 0, id: null, done: false }; held.clear(); flash.classList.add('is-on'); };
  rooms.onExit = goOutside;
  leave = () => { if (!insideOn) return false; goOutside(); return true; };
  window.addEventListener('badge', () => { if (audio && audio.on) audio.chime(2); });
  if (enterBtn) enterBtn.addEventListener('click', () => { if (enterId) goInside(enterId); });
  for (const b of document.querySelectorAll('[data-enter]')) b.addEventListener('click', () => goInside(b.dataset.enter));
  { // Indoors, dragging looks around.
    let id = null; let lx = 0; let ly = 0;
    canvas.addEventListener('pointerdown', (e) => { if (!insideOn) return; id = e.pointerId; lx = e.clientX; ly = e.clientY; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return; rooms.look(e.clientX - lx, e.clientY - ly); lx = e.clientX; ly = e.clientY; });
    for (const name of ['pointerup', 'pointercancel']) canvas.addEventListener(name, (e) => { if (e.pointerId === id) id = null; });
  }

  /* Route map ------------------------------------------------------------ */
  const RW = 132; const RH = 340;
  const routeBase = document.createElement('canvas');
  const rctx = route.getContext('2d');
  const zTop = samples[Math.round(END / STEP)].z; const zBottom = samples[Math.round((D0 - 12) / STEP)].z;
  const mapScale = (RH - 40) / (zBottom - zTop);
  const mapPoint = (x, z) => [RW - 26 + x * mapScale * 1.5, 20 + (z - zTop) * mapScale];
  const drawRouteBase = () => {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    for (const c of [route, routeBase]) { c.width = RW * ratio; c.height = RH * ratio; }
    route.style.width = `${RW}px`; route.style.height = `${RH}px`;
    const x = routeBase.getContext('2d');
    x.setTransform(ratio, 0, 0, ratio, 0, 0);
    x.clearRect(0, 0, RW, RH);
    x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = 'rgba(255,241,220,0.55)'; x.lineWidth = 3;
    x.beginPath();
    for (let i = Math.round((D0 - 12) / STEP); i <= Math.round(END / STEP); i++) { const [a, b] = mapPoint(samples[i].x, samples[i].z); x.lineTo(a, b); }
    x.stroke();
    x.font = `600 11.5px ${FONT}`; x.textAlign = 'right'; x.textBaseline = 'middle';
    x.fillStyle = 'rgba(255,241,220,0.6)';
    for (const z of zones) { const [a, b] = mapPoint(z.x, z.z); x.beginPath(); x.arc(a, b, 2.2, 0, Math.PI * 2); x.fill(); }
    x.fillStyle = '#fff1dc';
    for (const [d, name] of [[D0, 'Dubai'], [PLAN.orbit, 'Work'], [PLAN.github, 'Port'], [PLAN.siraj, 'Riyadh'], [(BRIDGE[0] + BRIDGE[1]) / 2, 'Sea'], [PLAN.patronecs, 'Sialkot'], [END, 'Contact']]) {
      const p = spot(d, LANE); const [a, b] = mapPoint(p.x, p.z);
      x.beginPath(); x.arc(a, b, 4, 0, Math.PI * 2); x.fill(); x.fillText(name, a - 12, b);
    }
    rctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  route.addEventListener('click', (e) => {
    const r = route.getBoundingClientRect(); const y = e.clientY - r.top;
    let best = zones[0]; let bd = Infinity;
    for (const z of zones) { const q = Math.abs(mapPoint(z.x, z.z)[1] - y); if (q < bd) { bd = q; best = z; } }
    if (best === zones[0]) { auto = null; moved = false; teleport(D0); } else driveTo(best.d);
  });
  const drawRoute = (night) => {
    rctx.clearRect(0, 0, RW, RH);
    rctx.drawImage(routeBase, 0, 0, RW, RH);
    const [a, b] = mapPoint(S.x, S.z);
    rctx.fillStyle = night > 0.5 ? '#3df2de' : '#ffb347';
    rctx.shadowColor = rctx.fillStyle; rctx.shadowBlur = 12;
    rctx.beginPath(); rctx.arc(a, clamp(b, 8, RH - 8), 6, 0, Math.PI * 2); rctx.fill();
    rctx.shadowBlur = 0;
  };

  const resize = () => {
    vw = window.innerWidth; vh = window.innerHeight; wide = vw >= 900;
    renderer.setSize(vw, vh, false);
    if (composer) composer.setSize(vw, vh);
    camera.aspect = vw / vh;
    camera.updateProjectionMatrix();
    drawRouteBase();
    rooms.resize(vw, vh, wide);
    shiftDrawn = -9;
  };

  /* Day or night --------------------------------------------------------- */
  let night = root.dataset.theme === 'dark' ? 1 : 0;
  let nightNow = night; let nightDrawn = -1;
  window.addEventListener('themechange', (e) => { night = e.detail === 'dark' ? 1 : 0; });
  const applyTheme = (k) => {
    for (const [c, day, dark] of themedColors) c.copy(day).lerp(dark, k);
    for (const [set, day, dark] of themedNumbers) set(lerp(day, dark, k));
    lightDir.copy(sunDir).lerp(moonDir, k).normalize();
    if (Math.abs(k - envAt) > 0.14 || ((k === 0 || k === 1) && envAt !== k)) bakeSky(k);
  };

  /* Physics -------------------------------------------------------------- */
  const WB = 2.66; const MAXV = 36; const REVV = 11;
  const carCircles = [1.25, -1.25]; const CR = 1.02;
  const up = new THREE.Vector3(0, 1, 0); const dq = new THREE.Quaternion(); const axis = new THREE.Vector3();

  const collide = (cx, cz) => {
    let hit = 0; let px2 = 0; let pz2 = 0;
    for (const c of rounds) {
      const dx = cx - c.x; const dz = cz - c.z; const min = c.r + CR;
      if (Math.abs(dx) > min || Math.abs(dz) > min) continue;
      const d2 = dx * dx + dz * dz; if (d2 >= min * min) continue;
      const d = Math.sqrt(d2) || 0.001; const nx = dx / d; const nz = dz / d; const pen = min - d;
      px2 += nx * pen; pz2 += nz * pen;
      const vn = S.vx * nx + S.vz * nz;
      if (vn < 0) { S.vx -= vn * nx * 1.3; S.vz -= vn * nz * 1.3; hit = Math.max(hit, -vn); }
    }
    for (const b of blocks) {
      const dx = cx - b.x; const dz = cz - b.z;
      if (Math.abs(dx) > b.hw + b.hd + CR || Math.abs(dz) > b.hw + b.hd + CR) continue;
      const lx = dx * b.c - dz * b.s; const lz = dx * b.s + dz * b.c;
      const qx = clamp(lx, -b.hw, b.hw); const qz = clamp(lz, -b.hd, b.hd);
      let ex = lx - qx; let ez = lz - qz; let d = Math.hypot(ex, ez); let pen;
      if (d < 0.0001) { // The centre is inside: leave by the nearest wall.
        const ox = b.hw - Math.abs(lx); const oz = b.hd - Math.abs(lz);
        if (ox < oz) { ex = Math.sign(lx) || 1; ez = 0; pen = ox + CR; } else { ex = 0; ez = Math.sign(lz) || 1; pen = oz + CR; }
      } else { if (d >= CR) continue; ex /= d; ez /= d; pen = CR - d; }
      const nx = ex * b.c + ez * b.s; const nz = -ex * b.s + ez * b.c;
      px2 += nx * pen; pz2 += nz * pen;
      const vn = S.vx * nx + S.vz * nz;
      if (vn < 0) { S.vx -= vn * nx * 1.3; S.vz -= vn * nz * 1.3; hit = Math.max(hit, -vn); }
    }
    S.x += px2; S.z += pz2;
    return hit;
  };

  const stepProps = (dt) => {
    const fx = Math.sin(S.h); const fz = Math.cos(S.h);
    for (const o of props) {
      for (const off of carCircles) {
        const cx = S.x + fx * off; const cz = S.z + fz * off;
        const dx = o.p.x - cx; const dz = o.p.z - cz; const min = o.r + CR;
        if (Math.abs(dx) > min || Math.abs(dz) > min || o.p.y > 2.3) continue;
        const d = Math.hypot(dx, dz); if (d >= min) continue;
        const nx = dx / (d || 1); const nz = dz / (d || 1);
        const closing = Math.max(0, S.vx * nx + S.vz * nz);
        o.p.x = cx + nx * min; o.p.z = cz + nz * min;
        if (closing > 0.4) {
          o.v.x += nx * closing * 1.15 + S.vx * 0.2; o.v.z += nz * closing * 1.15 + S.vz * 0.2; o.v.y += 1.6 + closing * 0.24;
          o.w.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(closing * 0.9);
          S.vx *= 0.97; S.vz *= 0.97;
          if (o.rest) thump(closing);
          o.rest = false;
          if (o.group === 'crates') for (const q of props) if (q.group === 'crates') q.rest = false;
        }
      }
    }
    for (let i = 0; i < props.length; i++) {
      const a = props[i];
      for (let j = i + 1; j < props.length; j++) {
        const b = props[j];
        if (a.rest && b.rest) continue;
        const dx = b.p.x - a.p.x; const dy = b.p.y - a.p.y; const dz = b.p.z - a.p.z; const min = a.r + b.r;
        if (Math.abs(dx) > min || Math.abs(dz) > min || Math.abs(dy) > min) continue;
        const d = Math.hypot(dx, dy, dz); if (d >= min || d < 0.0001) continue;
        const nx = dx / d; const ny = dy / d; const nz = dz / d; const pen = (min - d) * 0.5;
        a.p.x -= nx * pen; a.p.y -= ny * pen; a.p.z -= nz * pen; b.p.x += nx * pen; b.p.y += ny * pen; b.p.z += nz * pen;
        const rv = (b.v.x - a.v.x) * nx + (b.v.y - a.v.y) * ny + (b.v.z - a.v.z) * nz;
        if (rv < 0) { const jv = -rv * 0.62; a.v.x -= nx * jv; a.v.y -= ny * jv; a.v.z -= nz * jv; b.v.x += nx * jv; b.v.y += ny * jv; b.v.z += nz * jv; }
        if (Math.abs(rv) > 0.6) { a.rest = false; b.rest = false; }
      }
    }
    for (const o of props) {
      if (o.rest) continue;
      o.v.y -= 24 * dt;
      o.p.addScaledVector(o.v, dt);
      const floor = Math.max(0, height(o.p.x, o.p.z)) + o.r;
      let grounded = false;
      if (o.p.y < floor) {
        o.p.y = floor; grounded = true;
        o.v.y = o.v.y < -2 ? -o.v.y * 0.36 : 0;
        const f = Math.exp(-3.2 * dt); o.v.x *= f; o.v.z *= f; o.w.multiplyScalar(Math.exp(-2.4 * dt));
      }
      const wl = o.w.length();
      if (wl > 0.001) { dq.setFromAxisAngle(axis.copy(o.w).divideScalar(wl), wl * dt); o.q.premultiply(dq); }
      if (grounded && o.v.lengthSq() < 0.06 && wl < 0.5) { o.rest = true; o.v.set(0, 0, 0); o.w.set(0, 0, 0); }
      o.apply(o);
    }
  };

  const physics = (dt, thr, steerIn, hand, nitro) => {
    const yardNow = inYard(S.x, S.z);
    const onRoad = Math.abs(S.lat) < HALF + 1.2 || yardNow || roadY(S.d) > 0.2 || onRunUp(S.x, S.z) || Math.hypot(S.x - place.plaza.x, S.z - place.plaza.z) < 18;
    if (S.air) { // In the air nothing steers or grips: the car just carries on.
      S.x += S.vx * dt; S.z += S.vz * dt;
    } else {
    const speed = Math.hypot(S.vx, S.vz);
    S.steer = damp(S.steer, steerIn * lerp(0.56, 0.13, clamp(speed / MAXV, 0, 1)), 9, dt);
    S.h += (S.vf / WB) * Math.tan(S.steer) * (hand ? 1.3 : 1) * dt;
    const fx = Math.sin(S.h); const fz = Math.cos(S.h); const rx = -fz; const rz = fx;
    let vf = S.vx * fx + S.vz * fz; let vl = S.vx * rx + S.vz * rz;
    const top = MAXV * (onRoad ? 1 : 0.58) * (nitro ? 1.42 : 1);
    if (thr > 0) vf += vf < -0.5 ? 34 * thr * dt : (nitro ? 42 : 17) * thr * (1 - clamp(vf / top, 0, 1)) * dt;
    else if (thr < 0) vf += vf > 0.5 ? 36 * thr * dt : 10 * thr * (1 - clamp(-vf / REVV, 0, 1)) * dt;
    vf -= vf * (onRoad ? 0.12 : 0.55) * dt;
    if (thr === 0) vf -= Math.sign(vf) * Math.min(Math.abs(vf), (Math.abs(vf) < 2.5 ? 7 : 2.4) * dt);
    if (hand) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 15 * dt);
    vl *= Math.exp(-(hand ? 1.5 : onRoad ? 6.5 : 3.6) * dt);
    S.vf = vf; S.vl = vl;
    S.vx = fx * vf + rx * vl; S.vz = fz * vf + rz * vl;
    S.x += S.vx * dt; S.z += S.vz * dt;
    }

    // Out of bounds: the dunes and the water push back.
    locate();
    const deckNow = roadY(S.d) > 0.2 && Math.abs(S.lat) < HALF + 3.2;
    const out = Math.max(yardNow ? 0 : S.off - 64, yardNow || deckNow ? 0 : Math.max(0, -0.3 - height(S.x, S.z)) * 5);
    if (out > 0) {
      const s = samples[clamp(Math.round(S.d / STEP), 0, samples.length - 1)];
      const dx = s.x - S.x; const dz = s.z - S.z; const len = Math.hypot(dx, dz) || 1;
      S.vx += (dx / len) * out * 6 * dt; S.vz += (dz / len) * out * 6 * dt;
      const f = Math.exp(-out * 0.5 * dt); S.vx *= f; S.vz *= f;
    }
    if (deckNow && !S.air && Math.abs(S.lat) > HALF + 1.7) { // The rails of a bridge.
      const t = tangents[clamp(Math.round(S.d / STEP), 0, tangents.length - 1)]; const rx = -t.z; const rz = t.x;
      const over = S.lat - Math.sign(S.lat) * (HALF + 1.7); S.x -= rx * over; S.z -= rz * over;
      const vn = (S.vx * rx + S.vz * rz) * Math.sign(S.lat);
      if (vn > 0) { S.vx -= vn * Math.sign(S.lat) * rx * 1.25; S.vz -= vn * Math.sign(S.lat) * rz * 1.25; if (vn > 3) thump(vn); }
    }
    // Up and down. The car leaves the ground when the ground under it was rising and suddenly is not: the lip of a ramp.
    const g = ground(S.x, S.z);
    if (S.air) {
      S.vy -= 26 * dt; S.y += S.vy * dt;
      if (S.y <= g) { S.y = g; S.air = false; S.landed = -S.vy; S.vy = 0; S.rise = 0; }
    } else {
      const rise = (g - S.gy) / dt;
      if (S.rise > 2 && S.rise < 40 && rise < S.rise - 4 && Math.hypot(S.vx, S.vz) > 9) { S.air = true; S.airTime = 0; S.vy = Math.min(S.rise, 12); S.y = S.gy; } else S.y = g;
      S.rise = rise > 40 ? 0 : rise;
    }
    S.gy = g;
    let hit = 0;
    for (const off of carCircles) hit = Math.max(hit, collide(S.x + Math.sin(S.h) * off, S.z + Math.cos(S.h) * off));
    if (hit > 2.5) thump(hit);
    return onRoad;
  };

  /* The loop -------------------------------------------------------------- */
  window.addEventListener('resize', resize);
  let shiftDrawn = -9; let shift = 0;
  resize();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawRouteBase);

  const camPos = new THREE.Vector3(); const camLook = new THREE.Vector3();
  const wantPos = new THREE.Vector3(); const wantLook = new THREE.Vector3();
  const { body, wheels, steer: steerPivots } = car.userData;
  let showcase = 1; let reveal = 0; let intro = 0; let active = null; let activeSection = ''; let speedShown = -1; let modeShown = '';
  let last = performance.now(); let frameNo = 0; let nearStack = null; let big = 0;

  const tick = (now) => {
    requestAnimationFrame(tick);
    const real = Math.min(0.25, (now - last) / 1000) || 0.016;
    last = now;
    const time = now / 1000;
    frameNo++;

    /* Input */
    let thr = (held.has('up') ? 1 : 0) - (held.has('down') ? 1 : 0) + (Math.abs(joy.y) > 0.18 ? joy.y : 0);
    let steerIn = (held.has('left') ? 1 : 0) - (held.has('right') ? 1 : 0) + (Math.abs(joy.x) > 0.15 ? joy.x : 0);
    const hand = held.has('hand');
    thr = clamp(thr, -1, 1); steerIn = clamp(steerIn, -1, 1);

    /* Through a door: a short fade, then the other scene */
    if (swap) {
      swap.t += real;
      if (swap.t > 0.22 && !swap.done) {
        swap.done = true;
        if (swap.id) { rooms.scene.environment = scene.environment; rooms.scene.environmentIntensity = 0.35; rooms.enter(swap.id); insideOn = true; tell('inside', swap.id); } else { rooms.exit(); insideOn = false; }
        if (renderPass) { renderPass.scene = insideOn ? rooms.scene : scene; renderPass.camera = insideOn ? rooms.camera : camera; }
        if (insideOn) { renderer.toneMappingExposure = 0.92; if (bloom) { bloom.strength = 0.16; bloom.threshold = 1.05; } } else applyTheme(nightNow); // Rooms are lit the same by day and by night.
      }
      if (swap.t > 0.42) { flash.classList.remove('is-on'); swap = null; }
    }
    if (insideOn) {
      rooms.step(real, time, thr, steerIn);
      if (frameNo % 10 === 0) { nextBtn.textContent = rooms.label; nextShown = ''; }
      if (audio && audio.on) { const t = audio.ctx.currentTime; audio.eg.gain.setTargetAtTime(0, t, 0.1); audio.ng.gain.setTargetAtTime(0, t, 0.1); }
      if (composer) { grade.uniforms.time.value = time % 10; composer.render(real); } else renderer.render(rooms.scene, rooms.camera);
      return;
    }
    if (thr !== 0 || steerIn !== 0 || hand) { auto = null; moved = true; if (thr > 0) tell('drive'); }
    if (boost < 0.03) boostLock = true; else if (boost > 0.3) boostLock = false;
    const nitro = (held.has('boost') || boostHeld) && !boostLock && thr > 0 && !S.air && !auto;
    boost = clamp(boost + (nitro ? -0.4 : 0.15) * real, 0, 1);
    nitroNow = damp(nitroNow, nitro ? 1 : 0, 6, real);

    /* Autopilot: follows the right-hand lane to a distance along the road */
    if (auto && !jump) {
      const gap = auto.goal - S.d; const dir = gap >= 0 ? 1 : -1; const rem = Math.abs(gap);
      frame(clamp(S.d + dir * (5 + Math.abs(S.vf) * 0.5), 0, L), F);
      const tx = F.p.x + F.r.x * LANE; const tz = F.p.z + F.r.z * LANE;
      const bearing = Math.atan2(tx - S.x, tz - S.z);
      if (dir > 0) {
        steerIn = clamp(wrap(bearing - S.h) * 2.4, -1, 1);
        thr = clamp((Math.min(27, Math.sqrt(2 * 8 * rem)) - S.vf) * 0.5, -1, 1);
      } else {
        steerIn = clamp(-wrap(bearing - S.h - Math.PI) * 2.4, -1, 1);
        thr = -clamp((Math.min(9, Math.sqrt(2 * 5 * rem)) + S.vf) * 0.5, -1, 1);
      }
      if (rem < 1.4) { auto = null; thr = 0; steerIn = 0; }
      stuck = Math.abs(S.vf) < 0.6 && rem > 6 ? stuck + real : 0;
      if (stuck > 2.2 || S.off > 34) { stuck = 0; teleport(S.d + dir * 4); }
    }

    /* A cut: used for long hops instead of racing the car across the map */
    if (jump) {
      jump.t += real;
      if (jump.t > 0.2 && !jump.done) { placeOnRoad(jump.d); jump.done = true; }
      if (jump.t > 0.34) { flash.classList.remove('is-on'); jump = null; }
    }

    /* Physics, in small steps */
    let onRoad = true;
    const steps = Math.max(1, Math.min(6, Math.ceil(real / 0.011)));
    for (let i = 0; i < steps; i++) onRoad = physics(real / steps, thr, steerIn, hand, nitro);
    stepProps(Math.min(real, 0.05));
    const speed = Math.hypot(S.vx, S.vz);

    /* Car pose: it follows the ground under each axle */
    const fx = Math.sin(S.h); const fz = Math.cos(S.h); const rx = -fz; const rz = fx;
    const hf = ground(S.x + fx * 1.33, S.z + fz * 1.33); const hb = ground(S.x - fx * 1.33, S.z - fz * 1.33);
    const hl = ground(S.x - rx * 0.86, S.z - rz * 0.86); const hr = ground(S.x + rx * 0.86, S.z + rz * 0.86);
    if (S.air) {
      S.airTime += real; S.yv = S.y;
      S.tiltX = damp(S.tiltX, clamp(-S.vy * 0.028, -0.3, 0.3), 3, real); S.tiltZ = damp(S.tiltZ, 0, 3, real);
    } else {
      S.yv = damp(S.yv, Math.max(S.y, (hf + hb + hl + hr) / 4), 26, real);
      S.tiltX = damp(S.tiltX, -Math.atan2(hf - hb, 2.66), 12, real);
      S.tiltZ = damp(S.tiltZ, Math.atan2(hl - hr, 1.72), 12, real);
    }
    if (S.landed > 5) { thump(S.landed * 0.9); for (let i = 0; i < 6; i++) puff(S.x + rx * (i % 2 ? 0.9 : -0.9) + fx * (i - 2.5) * 0.7, S.z + rz * (i % 2 ? 0.9 : -0.9) + fz * (i - 2.5) * 0.7, 0, 0, 1.2); }
    S.landed = 0;
    car.position.set(S.x, S.yv, S.z);
    car.rotation.set(S.tiltX, S.h, S.tiltZ);
    for (const s of steerPivots) s.rotation.y = S.steer * 1.25;
    for (const w of wheels) w.rotation.x += (S.vf * real) / 0.4;
    S.pitch = damp(S.pitch, clamp(-thr * 0.022 * (Math.sign(S.vf) || 1) * (speed < MAXV * 0.9 ? 1 : 0.3), -0.04, 0.04), 5, real);
    S.roll = damp(S.roll, clamp(S.vf * Math.tan(S.steer) * 0.012 + S.vl * 0.012, -0.09, 0.09), 6, real);
    body.rotation.set(S.pitch, 0, S.roll);
    body.position.y = S.air ? 0.06 : onRoad ? Math.sin(time * 33) * 0.002 : Math.sin(S.x * 1.9 + S.z * 2.3) * 0.03 * clamp(speed / 12, 0, 1);
    tailMat.emissiveIntensity = (thr < 0 && S.vf > 0.5) || hand ? 5 : 1.2 + nightNow * 1.2;

    /* Dust: off the road, in a slide, or on a hard launch */
    puffClock += real;
    const slide = Math.abs(S.vl);
    if (puffClock > 0.035 && !S.air && ((!onRoad && speed > 4) || slide > 3.2 || (hand && speed > 6) || (thr > 0.8 && S.vf > 1 && S.vf < 9))) {
      puffClock = 0;
      const side = puffNext % 2 ? 0.86 : -0.86;
      puff(S.x + rx * side - fx * 1.5, S.z + rz * side - fz * 1.5, -S.vx * 0.06, -S.vz * 0.06, 0.6 + Math.random() * 0.8 + slide * 0.07);
    }
    for (let i = 0; i < DUST; i++) {
      const q = puffs[i];
      if (q.life < 1) { q.life = Math.min(1, q.life + real * 1.1); q.x += q.vx * real; q.y += q.vy * real; q.z += q.vz * real; }
      const sc = q.life >= 1 ? 0.0001 : Math.sin(q.life * Math.PI) * q.size * (0.7 + q.life * 1.4);
      dummy.position.set(q.x, q.y, q.z); dummy.quaternion.copy(camera.quaternion); dummy.scale.setScalar(sc); dummy.updateMatrix();
      dust.setMatrixAt(i, dummy.matrix);
    }
    dust.instanceMatrix.needsUpdate = true;

    /* Skid marks */
    const skidding = !S.air && onRoad && (slide > 3.4 || (hand && speed > 5));
    for (let w = 0; w < 2; w++) {
      const sx = S.x + rx * (w ? 0.86 : -0.86) - fx * 1.32; const sz = S.z + rz * (w ? 0.86 : -0.86) - fz * 1.32;
      if (!skidding) { skidLast[w] = null; continue; }
      const lastAt = skidLast[w];
      if (!lastAt) { skidLast[w] = [sx, sz]; continue; }
      const dx = sx - lastAt[0]; const dz = sz - lastAt[1]; const len = Math.hypot(dx, dz);
      if (len < 0.3) continue;
      dummy.position.set((sx + lastAt[0]) / 2, S.y + 0.045, (sz + lastAt[1]) / 2); dummy.rotation.set(0, Math.atan2(dx, dz), 0); dummy.scale.set(1, 1, len + 0.05); dummy.updateMatrix();
      skidMesh.setMatrixAt(skidNext, dummy.matrix); skidMesh.instanceMatrix.needsUpdate = true; skidNext = (skidNext + 1) % SKIDS;
      lastAt[0] = sx; lastAt[1] = sz;
    }

    /* Boost flame, star bursts */
    if (nitro) for (const sx of [-0.5, 0.5]) spark(S.x + rx * sx - fx * 2.3, S.y + 0.42, S.z + rz * sx - fz * 2.3, S.vx * 0.55 + (Math.random() - 0.5), 0.4 + Math.random() * 0.8, S.vz * 0.55 + (Math.random() - 0.5), 0.45 + Math.random() * 0.3, Math.random() > 0.4 ? '#39d6ff' : '#ffd08a', 0.24, 0);
    for (let i = 0; i < SPARKS; i++) {
      const q = sparks[i];
      if (q.life < 1) { q.life = Math.min(1, q.life + real / q.dur); q.vy -= q.g * real; q.x += q.vx * real; q.y += q.vy * real; q.z += q.vz * real; }
      dummy.position.set(q.x, q.y, q.z); dummy.quaternion.copy(camera.quaternion); dummy.scale.setScalar(q.life >= 1 ? 0.0001 : q.size * (1 - q.life)); dummy.updateMatrix();
      sparkMesh.setMatrixAt(i, dummy.matrix);
    }
    sparkMesh.instanceMatrix.needsUpdate = true;

    /* Stars */
    for (let i = 0; i < starSpots.length; i++) {
      const p = starSpots[i];
      if (starGot[i] === 0 && Math.abs(p.x - S.x) < 2.4 && Math.abs(p.z - S.z) < 2.4 && Math.hypot(p.x - S.x, p.y - S.y - 0.9, p.z - S.z) < 2.4) {
        starGot[i] = 0.001; starCount++;
        starsEl.textContent = starCount; starsBox.classList.add('is-on'); starsBox.classList.toggle('is-done', starCount === starSpots.length);
        for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; spark(p.x, p.y, p.z, Math.cos(a) * 5 + S.vx * 0.5, 3 + Math.random() * 4, Math.sin(a) * 5 + S.vz * 0.5, 1.1, '#ffd45e', 0.7); }
        if (audio && audio.on) audio.chime(starCount);
        tell('stars', starCount);
      }
      if (starGot[i] >= 1) continue;
      if (starGot[i] > 0) starGot[i] = Math.min(1, starGot[i] + real * 3.4);
      const k = starGot[i];
      dummy.position.set(p.x, p.y + Math.sin(time * 2 + i) * 0.16 + k * 2.4, p.z); dummy.rotation.set(0, time * 1.7 + i + k * 9, 0); dummy.scale.setScalar(k >= 1 ? 0.0001 : 0.82 * (1 - k)); dummy.updateMatrix();
      starMesh.setMatrixAt(i, dummy.matrix);
    }
    starMesh.instanceMatrix.needsUpdate = true;

    if (frameNo % 6 === 0) {
      const reach = scene.fog.far + 30;
      for (const q of farList) {
        const near = Math.hypot(q.o.position.x + q.ox - camera.position.x, q.o.position.z + q.oz - camera.position.z) < reach + q.r;
        if (near) { if (q.hid) { q.o.visible = true; q.hid = false; } } else if (q.o.visible) { q.o.visible = false; q.hid = true; }
      }
    }

    /* Traffic */
    for (const t of traffic) {
      const gap = t.d - S.d; // It drives toward the start, so the car is in its way when it is a little further back along the road.
      const blocked = gap > 0 && gap < 22 && Math.abs(S.lat + LANE) < 2.7;
      t.stun = Math.max(0, t.stun - real);
      t.cur = damp(t.cur, blocked || t.stun > 0 ? 0 : t.v, blocked ? 4.5 : 1.4, real);
      t.d -= t.cur * real; if (t.d < t.lo) t.d = t.hi;
      frame(t.d, F);
      t.x = F.p.x - F.r.x * LANE; t.z = F.p.z - F.r.z * LANE; t.h = Math.atan2(-F.t.x, -F.t.z);
      const ty = F.p.y; const sc = smooth(t.lo, t.lo + 20, t.d) * smooth(t.hi, t.hi - 20, t.d);
      t.car.position.set(t.x, ty, t.z); t.car.rotation.set(-Math.atan2(roadY(t.d - 1.33) - roadY(t.d + 1.33), 2.66), t.h, 0); t.car.scale.setScalar(Math.max(0.001, sc));
      for (const w of t.car.userData.wheels) w.rotation.x += (t.cur * real) / 0.4;
      if (sc < 0.9 || Math.abs(S.y - ty) > 1.5 || Math.abs(t.x - S.x) > 6 || Math.abs(t.z - S.z) > 6) continue;
      const tfx = Math.sin(t.h); const tfz = Math.cos(t.h);
      for (const a of carCircles) for (const b of carCircles) {
        const dx = S.x + fx * a - (t.x + tfx * b); const dz = S.z + fz * a - (t.z + tfz * b); const d = Math.hypot(dx, dz);
        if (d >= CR * 2 || d < 0.001) continue;
        const nx = dx / d; const nz = dz / d;
        S.x += nx * (CR * 2 - d); S.z += nz * (CR * 2 - d);
        const rv = (S.vx - tfx * t.cur) * nx + (S.vz - tfz * t.cur) * nz;
        if (rv < 0) { S.vx -= rv * nx * 1.25; S.vz -= rv * nz * 1.25; if (-rv > 2.5) thump(-rv); t.stun = 1.6; t.cur *= 0.3; }
      }
    }

    /* The port: crane, ship, gulls, and the stack you are next to */
    {
      const tri = Math.abs(((time * 0.045) % 1) * 2 - 1); const s = smooth(0.12, 0.88, tri);
      const lift = Math.min(1, Math.sin(tri * Math.PI) * 2.2);
      const ly = lerp(lerp(1.4, 12.2, s), 20, lift);
      craneRig.trolley.position.x = lerp(3, 35, s);
      craneRig.load.position.y = ly;
      const len = 23.6 - (ly + CH / 2); craneRig.cable.scale.y = len; craneRig.cable.position.y = 23.6 - len / 2;
      ship.position.y = -3 + Math.sin(time * 0.6) * 0.16; ship.rotation.z = Math.sin(time * 0.45) * 0.008;
      for (let i = 0; i < 12; i++) {
        const a = time * (0.22 + i * 0.014) + i * 1.7; const R = 14 + (i % 5) * 8;
        dummy.position.set(craneRig.top.x + Math.cos(a) * R, craneRig.top.y + 3 + (i % 4) * 2.6 + Math.sin(time * 0.7 + i) * 1.3, craneRig.top.z + Math.sin(a) * R);
        dummy.rotation.set(0, -a, Math.sin(time * 6 + i * 2) * 0.35); dummy.scale.set(0.8 + 0.2 * Math.cos(time * 6 + i * 2), 1, 1); dummy.updateMatrix();
        gulls.setMatrixAt(i, dummy.matrix);
      }
      gulls.instanceMatrix.needsUpdate = true;
      for (const o of spinners) o.rotation.y = time * 0.9;
      dubai.update(time); east.update(time); kit.wave(time);
      for (const k of Object.keys(kit.doors)) { const q = kit.doors[k]; q.ring.scale.setScalar(1 + Math.sin(time * 3) * 0.12); q.arrow.position.y = 4.4 + Math.sin(time * 2.4) * 0.3; q.arrow.rotation.y = time * 2; }
    }
    if (frameNo % 6 === 0) {
      let best = null; let bd = 8.5;
      for (const st of stacks) { const q = Math.hypot(st.x - S.x, st.z - S.z); if (q < bd) { bd = q; best = st; } }
      if (best !== nearStack) {
        nearStack = best;
        nearEl.replaceChildren();
        nearEl.classList.toggle('is-on', !!best);
        if (best) {
          for (const r of [...best.items].reverse()) {
            const row = document.createElement('p'); const name = document.createElement(r.url ? 'a' : 'b'); const meta = document.createElement('span');
            name.textContent = r.name; if (r.url) { name.href = r.url; name.target = '_blank'; name.rel = 'noopener'; }
            meta.textContent = `${r.lang}, ${r.year}${r.priv ? ', private' : ''}`;
            row.style.setProperty('--dot', (LANG[r.group] || LANG.Other)[0]);
            row.append(name, meta); nearEl.append(row);
          }
          beacon.position.set(best.x, best.top + 2.2, best.z);
          tell('port');
        }
        beacon.visible = !!best;
      }
    }
    if (beacon.visible) { beacon.rotation.y = time * 2; beacon.position.y = nearStack.top + 2.2 + Math.sin(time * 3) * 0.25; }

    /* Which stop is this? */
    let near = null; let nd = 22; let byRoad = zones[0]; let rd = Infinity;
    for (const z of zones) {
      const q = Math.hypot(S.x - z.x, S.z - z.z); if (q < nd) { nd = q; near = z; }
      const e = Math.abs(S.d - z.d); if (e < rd) { rd = e; byRoad = z; }
    }
    if (!moved) near = zones[0];
    else if (near === zones[0] && speed > 0.6) near = null;
    if (near !== active) {
      if (active) active.el.classList.remove('is-active');
      if (near) near.el.classList.add('is-active');
      active = near;
    }
    if (byRoad.section !== activeSection) {
      activeSection = byRoad.section;
      for (const a of navLinks) { if (a.getAttribute('href') === `#${activeSection}`) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }
    }
    if (frameNo % 6 === 0) { // Near a door, or stopped at a workplace: offer the way in.
      let id = active && rooms.has(active.id) ? active.id : null;
      if (!id) for (const k of Object.keys(kit.doors)) { const q = kit.doors[k]; if (Math.hypot(q.x - S.x, q.z - S.z) < 15) id = k; }
      if (speed > 16 || auto) id = null;
      if (id !== enterId) { enterId = id; if (enterBtn) enterBtn.classList.toggle('is-on', !!id); }
    }
    if (frameNo % 6 === 0) {
      const ahead = S.d > END - 8 ? null : zones.find((q) => q.d > S.d + 6);
      const nextText = ahead ? `Next: ${ahead.name}` : 'Back to the start'; // The button names the stop it will drive to.
      if (nextText !== nextShown) { nextShown = nextText; nextBtn.textContent = nextText; }
      root.classList.toggle('is-moving', moved);
      const shown = Math.round(speed * 3.6);
      if (shown !== speedShown) { speedShown = shown; speedEl.textContent = shown; if (gauge) gauge.style.strokeDasharray = `${(clamp(speed / 52, 0, 1) * 75).toFixed(1)} 100`; }
      if (S.air && S.airTime > 0.45) tell('air');
      if (nitro && speed > 20) tell('boost');
      if (moved && S.d > END - 10) tell('end');
      const mode = auto ? 'Auto' : S.air && S.airTime > 0.25 ? 'Air' : nitro ? 'Boost' : S.vf < -0.5 ? 'Reverse' : !onRoad ? 'Off road' : '';
      if (mode !== modeShown) { modeShown = mode; modeEl.textContent = mode; }
      progress.style.transform = `scaleX(${clamp((S.d - D0) / (END - D0), 0, 1).toFixed(4)})`;
      boostEl.style.transform = `scaleX(${boost.toFixed(3)})`;
    }
    if (wide && frameNo % 2 === 0) drawRoute(nightNow);

    /* Camera: a showcase orbit at the start, a chase camera once you drive */
    showcase = damp(showcase, moved ? 0 : 1, 2.4, real);
    if (intro < 1) intro = Math.min(1, intro + real / 2.8);
    const ease = 1 - (1 - intro) ** 3;
    px = damp(px, mx, 3, real); py = damp(py, my, 3, real);
    camYaw += wrap(S.h - camYaw) * (1 - Math.exp(-real * lerp(3.4, 12, showcase)));
    const show = showcase * showcase * (3 - 2 * showcase);
    // At a stop the camera swings out to the left, so the landmark on the right comes into the frame beside the car.
    reveal = damp(reveal, active && active !== zones[0] ? (1 - smooth(5, 15, speed)) * active.side : 0, 2.2, real);
    big = damp(big, active && active.id === 'github' ? 1 - smooth(5, 15, speed) : 0, 1.8, real); // The yard is large: pull back and up to take it in.
    const rv = Math.abs(reveal);
    const yaw = camYaw + show * (-150 * DEG + Math.sin(time * 0.2) * 5 * DEG) + reveal * -34 * DEG + (1 - ease) * -0.75 - px * 0.06;
    const dist = lerp(8.8 + speed * 0.075, wide ? 10.6 : 15, show) + rv * 4.5 + big * 13 + (1 - ease) * 10;
    const hgt = lerp(3.3 + speed * 0.02, 0.95, show) + big * 9 + (1 - ease) * 5 - py * 0.3;
    wantPos.set(S.x - Math.sin(yaw) * dist, S.y + hgt, S.z - Math.cos(yaw) * dist);
    wantPos.y = Math.max(wantPos.y, height(wantPos.x, wantPos.z) + 1.1);
    const lead = lerp(3.2, 0, show) + rv * 4 + big * 12; const aside = reveal * 5.5 - big * 16;
    wantLook.set(S.x + fx * lead + rx * aside, S.y + lerp(1.15, wide ? 2.7 : 1.6, show) + rv * 1.4, S.z + fz * lead + rz * aside);
    if (snap) { camPos.copy(wantPos); camLook.copy(wantLook); snap = false; } else {
      const k = 1 - Math.exp(-real * 6.5);
      camPos.lerp(wantPos, k); camLook.lerp(wantLook, 1 - Math.exp(-real * 9));
    }
    shake = damp(shake, 0, 7, real);
    camera.position.copy(camPos);
    if (shake > 0.002) camera.position.add(axis.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(shake));
    camera.lookAt(camLook);
    const fov = lerp(48 + clamp(speed, 0, MAXV) * 0.36, 36, show) + nitroNow * 7 + (wide ? 0 : 9);
    if (Math.abs(fov - camera.fov) > 0.02) { camera.fov = fov; camera.updateProjectionMatrix(); }
    // The car is framed off-centre while a card is up, so the card never covers it.
    shift = damp(shift, active ? (wide ? active.side : 1) : 0, 3.2, real);
    if (Math.abs(shift - shiftDrawn) > 0.004) {
      shiftDrawn = shift;
      if (wide) camera.setViewOffset(vw, vh, -vw * 0.14 * shift, 0, vw, vh); else camera.setViewOffset(vw, vh, 0, -vh * 0.1 * Math.abs(shift), vw, vh);
    }
    sky.position.copy(camera.position);

    /* Light */
    nightNow = Math.abs(night - nightNow) < 0.002 ? night : damp(nightNow, night, 2.4, real);
    if (nightNow !== nightDrawn) { applyTheme(nightNow); nightDrawn = nightNow; }
    sun.position.copy(car.position).addScaledVector(lightDir, 150);
    sun.target.position.copy(car.position);
    skyMat.uniforms.time.value = time;
    waves.offset.set(time * 0.006, time * 0.011);

    /* Sound */
    if (audio && audio.on) {
      const t = audio.ctx.currentTime; const load = Math.abs(thr);
      const rpm = 46 + speed * 3.3 + load * 16;
      audio.o1.frequency.setTargetAtTime(rpm, t, 0.06); audio.o2.frequency.setTargetAtTime(rpm * 0.5, t, 0.06);
      audio.eg.gain.setTargetAtTime(0.05 + load * 0.06 + speed * 0.0012, t, 0.1);
      audio.lp.frequency.setTargetAtTime(280 + speed * 34 + load * 320, t, 0.1);
      audio.ng.gain.setTargetAtTime(clamp((slide - 3) * 0.035, 0, 0.14) + (!onRoad ? clamp(speed * 0.004, 0, 0.06) : 0), t, 0.05);
    }

    if (composer) { grade.uniforms.time.value = time % 10; composer.render(real); } else renderer.render(scene, camera);
  };

  /* Small things past the haze are a few pixels of fog colour, so they are measured once here and skipped while they are that far away. Buildings stay, because their outlines against the sky are part of the view. */
  const farList = [];
  {
    const box = new THREE.Box3(); const mid = new THREE.Vector3(); const size = new THREE.Vector3();
    const keepsShowing = (o) => { let far = false; o.traverse((m) => { if (m.isLight || m.isInstancedMesh || m.isPoints || m.isSprite) far = true; for (const mm of m.material ? [].concat(m.material) : []) if (mm.fog === false) far = true; }); return far; };
    scene.updateMatrixWorld(true);
    for (const o of scene.children) {
      if (!o.visible || o === car || !(o.isMesh || o.isGroup) || keepsShowing(o)) continue;
      if (o.isGroup && o.position.lengthSq() < 1e-6) continue; // Its parts are placed in world space and may move on their own.
      box.setFromObject(o); if (box.isEmpty()) continue;
      box.getCenter(mid); box.getSize(size); const r = Math.hypot(size.x, size.z) / 2;
      if (r > 16) continue;
      farList.push({ o, ox: mid.x - o.position.x, oz: mid.z - o.position.z, r: r + 20, hid: false });
    }
  }

  applyTheme(nightNow); nightDrawn = nightNow;
  zones[0].el.classList.add('is-active'); active = zones[0];
  await stage(1, 'Ready');
  requestAnimationFrame((now) => { last = now; tick(now); root.classList.add('is-ready'); });
}
