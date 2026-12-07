// Inside the buildings. Each workplace on the road has a room you can walk around: its displays are the detail of that job.
// The words on the side panel come from the page itself (the .rooms blocks), so this file only builds the rooms.

export function buildInteriors(K, kit) {
  const { THREE, paint, fit, FONT, C, rng, clamp, lerp, damp, buildCar, M } = K;
  const { bag } = kit;
  const $ = (id) => document.getElementById(id);
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  const scene = new THREE.Scene(); scene.background = new THREE.Color('#120d26');
  const camera = new THREE.PerspectiveCamera(66, 1, 0.08, 90);
  scene.add(new THREE.HemisphereLight('#fff3e2', '#4a3a66', 0.85));
  const lamps = [[0, 0], [-5, 2], [5, -2]].map(([x, z]) => { const l = new THREE.PointLight('#ffe2b8', 13, 30, 1.5); l.position.set(x, 3, z); scene.add(l); return l; });

  /* Materials --------------------------------------------------------------- */
  const m = (color, o) => new THREE.MeshStandardMaterial({ color, roughness: 0.82, ...o });
  const I = {
    wood: m('#b07f52'), woodDark: m('#5c3d2a'), white: m('#f4eee6'), dark: m('#23202e', { roughness: 0.55 }), metal: m('#c9c7d6', { metalness: 0.85, roughness: 0.3 }),
    coral: m(C.CORAL), teal: m(C.TEAL), amber: m(C.AMBER), indigo: m('#2a2057'), green: m('#3f8f4d'), leaf: m('#3f8f4d', { flatShading: true }), clay: m('#b5653f'),
    gold: m('#e7b54a', { metalness: 0.85, roughness: 0.28 }), silver: m('#e4e3ee', { metalness: 0.95, roughness: 0.2 }), brick: m('#b5654a'), mud: m('#c8966a'), concrete: m('#bdb6ad', { roughness: 0.95 }),
    glass: new THREE.MeshPhysicalMaterial({ color: '#cfe6f4', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22 }),
    light: new THREE.MeshStandardMaterial({ color: '#fff', emissive: '#fff1d8', emissiveIntensity: 1.02 }),
    led: new THREE.MeshStandardMaterial({ color: '#000', emissive: C.TEAL, emissiveIntensity: 2.4 }),
  };
  const screenMat = (tex, power = 0.96) => new THREE.MeshStandardMaterial({ color: '#000', emissive: '#fff', emissiveMap: tex, emissiveIntensity: power, roughness: 0.4 });
  const posterMat = (tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 });

  /* What is on the screens --------------------------------------------------- */
  const PAL = [C.CORAL, C.AMBER, C.TEAL, '#3f7dff', '#9a6bff', C.CREAM];
  const base = (x, w, h, title, tint = C.TEAL) => {
    x.fillStyle = '#141029'; x.fillRect(0, 0, w, h); x.fillStyle = '#211a48'; x.fillRect(0, 0, w, 76);
    x.fillStyle = tint; x.fillRect(28, 26, 22, 22); x.fillStyle = C.CREAM; x.font = `700 36px ${FONT}`; x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillText(title, 68, 40);
  };
  const ui = {
    table: (title, rows, tint = C.TEAL) => paint(1024, 640, (x, w, h) => {
      base(x, w, h, title, tint); const step = Math.min(62, (h - 110) / rows.length);
      rows.forEach((r, i) => { const y = 120 + i * step; x.fillStyle = i % 2 ? '#19143a' : '#1f1846'; x.fillRect(24, y - step / 2 + 3, w - 48, step - 6); x.fillStyle = tint; x.beginPath(); x.arc(54, y, 8, 0, 6.3); x.fill(); x.fillStyle = C.CREAM; fit(x, r, w - 130, 30, 500); x.fillText(r, 80, y + 2); });
    }),
    tiles: (title, items, cols = 4, tint = C.AMBER) => paint(1024, 640, (x, w, h) => {
      base(x, w, h, title, tint); const rows = Math.ceil(items.length / cols); const cw = (w - 48 - (cols - 1) * 16) / cols; const ch = Math.min(150, (h - 116 - (rows - 1) * 16) / rows);
      items.forEach((t, i) => {
        const cx = 24 + (i % cols) * (cw + 16); const cy = 98 + Math.floor(i / cols) * (ch + 16);
        x.fillStyle = PAL[i % 6]; x.beginPath(); x.roundRect(cx, cy, cw, ch, 14); x.fill();
        x.fillStyle = C.INDIGO; x.textAlign = 'center'; fit(x, t, cw - 22, 40, 700); x.fillText(t, cx + cw / 2, cy + ch / 2 + 2);
      });
    }),
    dash: (title, cards, seed = 1, tint = C.TEAL) => paint(1024, 640, (x, w, h) => {
      base(x, w, h, title, tint); const r = rng(seed);
      cards.forEach(([n, l], i) => { const cx = 24 + i * 250; x.fillStyle = '#1f1846'; x.beginPath(); x.roundRect(cx, 98, 234, 130, 14); x.fill(); x.fillStyle = PAL[i % 6]; x.font = `800 60px ${FONT}`; x.textAlign = 'left'; x.fillText(n, cx + 18, 150); x.fillStyle = C.CREAM; fit(x, l, 200, 24, 500); x.fillText(l, cx + 18, 200); });
      x.fillStyle = '#1f1846'; x.beginPath(); x.roundRect(24, 248, 480, 366, 14); x.fill(); x.beginPath(); x.roundRect(520, 248, 480, 366, 14); x.fill();
      for (let i = 0; i < 9; i++) { const bh = 60 + r() * 230; x.fillStyle = PAL[i % 3]; x.fillRect(52 + i * 48, 590 - bh, 30, bh); }
      x.strokeStyle = C.AMBER; x.lineWidth = 6; x.lineJoin = 'round'; x.beginPath(); for (let i = 0; i < 10; i++) x.lineTo(548 + i * 47, 560 - r() * 220 - i * 6); x.stroke();
      x.strokeStyle = C.TEAL; x.beginPath(); for (let i = 0; i < 10; i++) x.lineTo(548 + i * 47, 580 - r() * 150); x.stroke();
    }),
    code: (seed, title = 'review') => paint(1024, 640, (x, w, h) => {
      base(x, w, h, title, C.CORAL); const r = rng(seed);
      for (let i = 0; i < 15; i++) { let px = 64 + (r() > 0.6 ? 44 : 0) + (r() > 0.8 ? 44 : 0); const y = 112 + i * 34; x.fillStyle = '#4a4470'; x.font = `500 20px ${FONT}`; x.fillText(String(i + 1), 24, y + 2); for (let k = 0; k < 2 + r() * 4; k++) { const len = 40 + r() * 150; x.fillStyle = PAL[Math.floor(r() * 5)]; x.globalAlpha = 0.85; x.fillRect(px, y - 8, len, 16); px += len + 14; } x.globalAlpha = 1; }
    }),
    kanban: (title, cols) => paint(1024, 640, (x, w, h) => {
      base(x, w, h, title, C.AMBER); const r = rng(12); const cw = (w - 48 - (cols.length - 1) * 14) / cols.length;
      cols.forEach((name, i) => { const cx = 24 + i * (cw + 14); x.fillStyle = '#1f1846'; x.beginPath(); x.roundRect(cx, 96, cw, h - 120, 14); x.fill(); x.fillStyle = C.CREAM; x.font = `700 26px ${FONT}`; x.fillText(name, cx + 16, 126); const n = 2 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { x.fillStyle = PAL[(i + k) % 6]; x.beginPath(); x.roundRect(cx + 12, 156 + k * 104, cw - 24, 88, 10); x.fill(); x.fillStyle = 'rgba(27,20,56,0.55)'; x.fillRect(cx + 26, 176 + k * 104, cw * (0.3 + r() * 0.4), 12); x.fillRect(cx + 26, 200 + k * 104, cw * (0.2 + r() * 0.3), 10); } });
    }),
    calendar: (title) => paint(1024, 640, (x, w, h) => {
      base(x, w, h, title, C.TEAL); const r = rng(31); const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu']; const cw = (w - 150) / 5;
      days.forEach((d, i) => { x.fillStyle = C.CREAM; x.font = `600 24px ${FONT}`; x.fillText(d, 130 + i * cw + 12, 110); });
      for (let j = 0; j < 6; j++) { x.fillStyle = '#6f6a94'; x.font = `500 20px ${FONT}`; x.fillText(`${8 + j * 2}:00`, 28, 162 + j * 80); x.fillStyle = '#231c4c'; x.fillRect(120, 138 + j * 80, w - 144, 2); }
      for (let i = 0; i < 5; i++) for (let k = 0; k < 3; k++) { const y = 148 + r() * 380; const hh = 50 + r() * 70; x.fillStyle = PAL[(i + k) % 5]; x.globalAlpha = 0.9; x.beginPath(); x.roundRect(130 + i * cw + 6, y, cw - 14, hh, 8); x.fill(); x.globalAlpha = 1; }
    }),
    big: (num, label, bg = C.INDIGO, fg = C.CREAM, accent = C.AMBER) => paint(1024, 640, (x, w, h) => {
      x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = accent; x.fillRect(64, 70, 120, 16); x.fillStyle = fg; x.textBaseline = 'alphabetic';
      fit(x, num, w - 128, 300); x.fillText(num, 58, 400); fit(x, label, w - 128, 56, 500); x.fillText(label, 64, 500);
    }),
    web: () => paint(1024, 640, (x, w, h) => {
      x.fillStyle = '#f4eee6'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b1438'; x.fillRect(0, 0, w, 64); x.fillStyle = C.AMBER; x.fillRect(28, 22, 120, 20);
      for (let i = 0; i < 4; i++) { x.fillStyle = '#6f6a94'; x.fillRect(620 + i * 96, 26, 70, 12); }
      x.fillStyle = '#c9d7e8'; x.fillRect(0, 64, w, 200); x.fillStyle = '#1b1438'; x.font = `800 54px ${FONT}`; x.textBaseline = 'middle'; x.fillText('Find a home in Sialkot', 40, 140);
      x.fillStyle = '#fff'; x.fillRect(40, 190, 560, 52); x.fillStyle = C.CORAL; x.fillRect(600, 190, 150, 52);
      for (let i = 0; i < 3; i++) { const cx = 40 + i * 322; x.fillStyle = '#fff'; x.fillRect(cx, 296, 300, 310); x.fillStyle = ['#9fc3a2', '#e3b98d', '#a9b7d9'][i]; x.fillRect(cx, 296, 300, 170); x.fillStyle = '#1b1438'; x.beginPath(); x.moveTo(cx + 80, 440); x.lineTo(cx + 150, 370); x.lineTo(cx + 220, 440); x.fill(); x.fillRect(cx + 100, 440, 100, 26); x.fillRect(cx + 20, 490, 180, 16); x.fillStyle = '#6f6a94'; x.fillRect(cx + 20, 524, 240, 10); x.fillStyle = C.CORAL; x.fillRect(cx + 20, 556, 110, 30); }
    }),
    phone: (title, lines, tint = C.TEAL) => paint(512, 1024, (x, w, h) => {
      x.fillStyle = '#141029'; x.fillRect(0, 0, w, h); x.fillStyle = tint; x.fillRect(0, 0, w, 150); x.fillStyle = C.INDIGO; x.textBaseline = 'middle'; fit(x, title, w - 60, 50, 800); x.fillText(title, 30, 96);
      lines.forEach((l, i) => { const y = 200 + i * 128; x.fillStyle = '#211a48'; x.beginPath(); x.roundRect(24, y, w - 48, 108, 18); x.fill(); x.fillStyle = PAL[i % 6]; x.beginPath(); x.arc(74, y + 54, 26, 0, 6.3); x.fill(); x.fillStyle = C.CREAM; fit(x, l, w - 180, 30, 600); x.fillText(l, 120, y + 56); });
    }),
    diagram: (title, hub, leaves) => paint(1024, 640, (x, w, h) => {
      base(x, w, h, title, C.CORAL);
      leaves.forEach((t, i) => { const cx = 110 + i * ((w - 220) / (leaves.length - 1)); x.strokeStyle = '#6f6a94'; x.lineWidth = 4; x.beginPath(); x.moveTo(w / 2, 250); x.lineTo(cx, 440); x.stroke(); x.fillStyle = PAL[i % 6]; x.beginPath(); x.roundRect(cx - 86, 440, 172, 110, 14); x.fill(); x.fillStyle = C.INDIGO; x.textAlign = 'center'; fit(x, t, 150, 30, 700); x.fillText(t, cx, 496); });
      x.fillStyle = C.CREAM; x.beginPath(); x.roundRect(w / 2 - 190, 130, 380, 120, 16); x.fill(); x.fillStyle = C.INDIGO; x.textAlign = 'center'; fit(x, hub, 340, 40, 800); x.fillText(hub, w / 2, 192);
    }),
    view: (kind) => paint(512, 384, (x, w, h) => { // What you see out of the window.
      const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#3b3f9a'); g.addColorStop(0.55, '#e0709a'); g.addColorStop(1, '#ffb878'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.fillStyle = '#ffe2b0'; x.beginPath(); x.arc(380, 250, 34, 0, 6.3); x.fill();
      x.fillStyle = kind === 'punjab' ? '#2f5d3a' : '#2a2057';
      if (kind === 'dubai') { const r = rng(5); for (let i = 0; i < 16; i++) { const bw = 20 + r() * 26; const bh = 60 + r() * 150; x.fillRect(i * 33, h - bh, bw, bh); } x.beginPath(); x.moveTo(236, h); x.lineTo(248, 30); x.lineTo(260, h); x.fill(); }
      if (kind === 'riyadh') { const r = rng(9); for (let i = 0; i < 14; i++) { const bw = 22 + r() * 26; const bh = 40 + r() * 90; x.fillRect(i * 38, h - bh, bw, bh); } x.fillRect(200, 110, 70, h); x.fillStyle = '#e0709a'; x.beginPath(); x.moveTo(206, 110); x.quadraticCurveTo(235, 210, 264, 110); x.fill(); x.fillStyle = '#2a2057'; x.beginPath(); x.moveTo(380, h); x.lineTo(410, 80); x.lineTo(440, h); x.fill(); }
      if (kind === 'punjab') { x.fillRect(0, h - 70, w, 70); for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(30 + i * 60, h - 86, 26 + (i % 3) * 6, 0, 6.3); x.fill(); x.fillRect(27 + i * 60, h - 80, 6, 30); } x.fillStyle = '#d9c64a'; x.fillRect(0, h - 40, w, 40); }
    }),
  };
  const label = (text) => paint(1024, 164, (x, w, h) => {
    x.fillStyle = C.INDIGO; x.fillRect(0, 0, w, h); x.fillStyle = C.AMBER; x.fillRect(0, 0, 18, h);
    x.fillStyle = C.CREAM; x.textBaseline = 'middle'; fit(x, text, w - 90, 84); x.fillText(text, 52, h / 2 + 4);
  });
  const floorTex = (a, b, kind = 'tile') => { const t = paint(128, 128, (x) => { x.fillStyle = a; x.fillRect(0, 0, 128, 128); x.fillStyle = b; if (kind === 'tile') { x.fillRect(0, 0, 64, 64); x.fillRect(64, 64, 64, 64); } else if (kind === 'plank') { for (let i = 0; i < 4; i++) x.fillRect(0, i * 32, 128, 2); x.fillRect(40, 0, 2, 32); x.fillRect(96, 32, 2, 32); x.fillRect(20, 64, 2, 32); x.fillRect(76, 96, 2, 32); } else { x.fillRect(0, 0, 128, 3); x.fillRect(0, 0, 3, 128); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

  /* Rooms and furniture ------------------------------------------------------- */
  const rooms = {};
  const titleOf = (room, ex) => { const el = document.querySelector(`.rooms[data-room="${room}"] [data-exhibit="${ex}"] h4`); return el ? el.textContent.trim() : ex; };
  // A flat thing on a wall: a screen or a poster in a dark frame. "ry" is the way it faces.
  const hang = (R, mat, w, h, x, y, z, ry = 0, frame = true) => {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); p.position.set(x, y, z); p.rotation.y = ry; R.g.add(p);
    if (frame) R.b.box(I.dark, w + 0.14, h + 0.14, 0.06, x - Math.sin(ry) * 0.035, y, z - Math.cos(ry) * 0.035, ry);
    return p;
  };
  const makeRoom = (id, w, d, h, o) => {
    const g = new THREE.Group(); g.visible = false; scene.add(g);
    const R = { id, g, w, d, h, b: bag(), solids: [], shows: [], ticks: [] };
    const ft = o.floor; ft.repeat.set(w / 2, d / 2);
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: ft, roughness: o.gloss ? 0.3 : 0.85, metalness: o.gloss ? 0.15 : 0 })); floor.rotation.x = -Math.PI / 2; g.add(floor);
    const wall = m(o.wall); const trim = m(o.trim || '#23202e');
    R.b.box(wall, w + 0.6, h, 0.3, 0, h / 2, -d / 2 - 0.15); R.b.box(wall, w + 0.6, h, 0.3, 0, h / 2, d / 2 + 0.15); R.b.box(wall, 0.3, h, d, -w / 2 - 0.15, h / 2, 0); R.b.box(wall, 0.3, h, d, w / 2 + 0.15, h / 2, 0);
    R.b.box(m(o.ceil || '#efe8dc'), w + 0.6, 0.2, d + 0.6, 0, h + 0.1, 0);
    for (const s of [-1, 1]) { R.b.box(trim, w, 0.14, 0.05, 0, 0.07, s * (d / 2 - 0.025)); R.b.box(trim, 0.05, 0.14, d, s * (w / 2 - 0.025), 0.07, 0); }
    if (o.band) for (const s of [-1, 1]) { R.b.box(m(o.band), w, 0.16, 0.04, 0, h - 0.5, s * (d / 2 - 0.02)); R.b.box(m(o.band), 0.04, 0.16, d, s * (w / 2 - 0.02), h - 0.5, 0); }
    for (let x = -w / 2 + 2.2; x < w / 2 - 1; x += 3.6) for (let z = -d / 2 + 2; z < d / 2 - 1; z += 3.4) R.b.box(I.light, 1.3, 0.04, 0.34, x, h - 0.02, z);
    // The way out.
    R.b.box(I.dark, 1.7, 2.4, 0.08, 0, 1.2, d / 2 - 0.04); R.b.box(I.glass, 1.4, 2.1, 0.1, 0, 1.15, d / 2 - 0.06);
    hang(R, screenMat(paint(256, 96, (x) => { x.fillStyle = '#0d3b2a'; x.fillRect(0, 0, 256, 96); x.fillStyle = '#7dffb8'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 58px ${FONT}`; x.fillText('Exit', 128, 52); }), 1.4), 0.8, 0.3, 0, 2.62, d / 2 - 0.05, Math.PI, false);
    rooms[id] = R; return R;
  };
  const block = (R, x, z, w, d) => R.solids.push({ x, z, hw: w / 2, hd: d / 2 });
  const show = (R, id, sx, sz, lx, ly, lz) => R.shows.push({ id, x: sx, z: sz, lx, ly, lz });
  const title = (R, id, x, y, z, ry, w = 3) => hang(R, posterMat(label(titleOf(R.id, id))), w, w * 0.16, x, y, z, ry, false);
  const windows = (R, side, z0, n, tex) => { const x = side * (R.w / 2 - 0.02); for (let i = 0; i < n; i++) { hang(R, screenMat(tex, 0.9), 2.1, 1.6, x, 1.95, z0 + i * 2.5, -side * Math.PI / 2); R.b.box(I.white, 0.08, 0.08, 2.2, x - side * 0.05, 1.12, z0 + i * 2.5); } };
  const desk = (R, x, z, ry = 0, w = 1.8, mat = I.wood) => {
    R.b.box(mat, w, 0.06, 0.8, x, 0.75, z, ry); const c = Math.cos(ry); const s = Math.sin(ry);
    for (const k of [-1, 1]) R.b.box(I.dark, 0.05, 0.72, 0.7, x + k * (w / 2 - 0.1) * c, 0.36, z - k * (w / 2 - 0.1) * s, ry);
    block(R, x, z, Math.abs(c) > 0.5 ? w : 0.8, Math.abs(c) > 0.5 ? 0.8 : w);
  };
  const monitor = (R, x, y, z, ry, tex, w = 0.66) => { R.b.box(I.dark, 0.05, 0.3, 0.05, x - Math.sin(ry) * 0.06, y - w * 0.31 - 0.12, z - Math.cos(ry) * 0.06); R.b.box(I.dark, 0.26, 0.02, 0.18, x - Math.sin(ry) * 0.06, y - w * 0.31 - 0.27, z - Math.cos(ry) * 0.06, ry); return hang(R, screenMat(tex), w, w * 0.62, x, y, z, ry); };
  const chair = (R, x, z, ry = 0, mat = I.indigo) => { R.b.box(mat, 0.48, 0.08, 0.48, x, 0.48, z, ry); R.b.box(mat, 0.48, 0.5, 0.07, x - Math.sin(ry) * 0.22, 0.78, z - Math.cos(ry) * 0.22, ry); R.b.cyl(I.metal, 0.03, 0.03, 0.44, x, 0.24, z, 6); R.b.cyl(I.dark, 0.26, 0.26, 0.04, x, 0.03, z, 10); };
  const plant = (R, x, z, s = 1) => { R.b.cyl(I.clay, 0.24 * s, 0.18 * s, 0.4 * s, x, 0.2 * s, z, 10); R.b.ball(I.leaf, 0.42 * s, x, 0.86 * s, z, 1, 1.25, 1, 7); R.b.ball(I.leaf, 0.3 * s, x + 0.2 * s, 1.3 * s, z, 1, 1.2, 1, 6); block(R, x, z, 0.5, 0.5); };
  const shelf = (R, x, z, ry, w = 1.8, items = 9) => {
    const c = Math.cos(ry); const s = Math.sin(ry);
    for (let i = 0; i < 4; i++) R.b.box(I.wood, w, 0.05, 0.36, x, 0.3 + i * 0.52, z, ry);
    for (const k of [-1, 1]) R.b.box(I.wood, 0.05, 1.92, 0.36, x + k * (w / 2) * c, 0.96, z - k * (w / 2) * s, ry);
    const r = rng(Math.round(x * 7 + z * 13) + 40);
    for (let i = 0; i < items; i++) { const lx = (-0.4 + ((i % 3) / 2) * 0.8) * w * 0.9; const hh = 0.2 + r() * 0.22; R.b.box([I.coral, I.teal, I.amber, I.indigo, I.white][i % 5], 0.16 + r() * 0.3, hh, 0.24, x + lx * c, 0.33 + Math.floor(i / 3) * 0.52 + hh / 2, z - lx * s, ry); }
    block(R, x, z, Math.abs(c) > 0.5 ? w : 0.4, Math.abs(c) > 0.5 ? 0.4 : w);
  };
  const rack = (R, x, z, ry) => { // A server rack with lights that never stop.
    R.b.box(I.dark, 0.72, 2.05, 0.9, x, 1.02, z, ry);
    const tex = paint(64, 128, (c) => { c.fillStyle = '#07060d'; c.fillRect(0, 0, 64, 128); });
    hang(R, screenMat(tex, 1.8), 0.6, 1.8, x + Math.sin(ry) * 0.46, 1.05, z + Math.cos(ry) * 0.46, ry, false);
    const c = tex.image.getContext('2d'); let next = 0;
    R.ticks.push((time) => { if (time < next) return; next = time + 0.28; c.fillStyle = '#07060d'; c.fillRect(0, 0, 64, 128); for (let j = 0; j < 14; j++) { c.fillStyle = '#17142a'; c.fillRect(4, j * 9 + 2, 56, 6); for (let i = 0; i < 6; i++) { if (Math.random() > 0.45) { c.fillStyle = Math.random() > 0.85 ? C.AMBER : '#3dffb0'; c.fillRect(8 + i * 5, j * 9 + 4, 3, 2); } } } tex.needsUpdate = true; });
    block(R, x, z, 0.9, 0.9);
  };
  const pendant = (R, x, z, y, mat = I.amber) => { R.b.cyl(I.dark, 0.012, 0.012, R.h - y, x, (R.h + y) / 2, z, 4); R.b.cone(mat, 0.3, 0.3, x, y + 0.1, z, 14); R.b.ball(I.light, 0.09, x, y - 0.04, z, 1, 1, 1, 8); };
  const rug = (R, x, z, w, d, mat) => R.b.box(mat, w, 0.02, d, x, 0.012, z);
  const finish = (R) => { R.b.build(R.g, false); };

  /* White Sea Star General Trading: the office ------------------------------------- */
  {
    const R = makeRoom('wss', 18, 13, 3.6, { floor: floorTex('#d9d2c6', '#cfc8bb'), wall: '#f1ebe1', band: '#1c2f6b', gloss: true });
    windows(R, -1, -2.4, 3, ui.view('dubai'));
    // Help desk.
    desk(R, -6.2, 1.6, Math.PI / 2, 2.2); desk(R, -6.2, 4, Math.PI / 2, 2.2);
    monitor(R, -6.4, 1.2, 1.2, Math.PI / 2, ui.table('Help desk', ['Printer offline', 'New starter: laptop and email', 'Wi-Fi slow in the meeting room', 'Shared drive access'], C.CORAL)); monitor(R, -6.4, 1.2, 2.1, Math.PI / 2, ui.code(3, 'network'));
    monitor(R, -6.4, 1.2, 4, Math.PI / 2, ui.dash('Devices', [['PCs', 'hardware'], ['Print', 'peripherals'], ['LAN', 'network']], 4));
    chair(R, -5.2, 1.6, -Math.PI / 2); chair(R, -5.2, 4, -Math.PI / 2, I.coral);
    title(R, 'support', -8.97, 3.3, 2.8, Math.PI / 2, 3.2); show(R, 'support', -4.2, 2.8, -7, 1.3, 2.4);
    // Servers and websites.
    rack(R, -8.2, -5.6, Math.PI / 2); rack(R, -8.2, -4.6, Math.PI / 2);
    hang(R, screenMat(ui.table('Live sites and systems', ['whiteseastar.com', 'dms.fenix-uae.com', 'chat.lbycargo.com', 'alserbmedical.com', 'aalam-alharth.com', 'anwar-althuraya.com', 'al-diqqa.com', 'sharpsparkgt.com'], C.TEAL)), 3.2, 2, -5, 1.75, -6.47, 0);
    title(R, 'web', -5, 3, -6.47, 0); show(R, 'web', -5.2, -3.6, -5.6, 1.6, -6.4);
    // AI and automation: a terminal that types.
    {
      const lines = ['$ assistant: draft this report', 'reading the spreadsheets ...', 'draft ready for review', '', '$ assistant: review this pull request', 'notes added for the author', '', '$ run nightly-backup', 'ok, copied to the cloud'];
      const tex = paint(1024, 640, (x, w, h) => base(x, w, h, 'automation', C.AMBER)); const c = tex.image.getContext('2d');
      hang(R, screenMat(tex), 3.2, 2, 0, 1.75, -6.47, 0); let next = 0; let n = 0;
      R.ticks.push((time) => {
        if (time < next) return; next = time + 0.07; n = (n + 1) % 330; let left = n;
        base(c, 1024, 640, 'automation', C.AMBER); c.font = `500 28px ui-monospace, Menlo, Consolas, monospace`;
        lines.forEach((l, i) => { if (left <= 0) return; const s = l.slice(0, left); left -= l.length + 4; c.fillStyle = l[0] === '$' ? C.AMBER : '#b9f5d0'; c.fillText(s, 34, 122 + i * 50); });
        tex.needsUpdate = true;
      });
      title(R, 'ai', 0, 3, -6.47, 0); show(R, 'ai', 0, -3.6, 0, 1.6, -6.4);
    }
    // Email, cloud and access.
    hang(R, screenMat(ui.tiles('Accounts and access', ['Email', 'Cloud drive', 'Domains', 'Hosting', 'VPN', 'Licences', 'New starters', 'Leavers'], 4, C.TEAL)), 3.2, 2, 5, 1.75, -6.47, 0);
    title(R, 'cloud', 5, 3, -6.47, 0); show(R, 'cloud', 5, -3.6, 5, 1.6, -6.4);
    // Security and backups.
    R.b.box(I.dark, 0.9, 1.3, 1.2, 8.4, 0.65, -1.6); for (let i = 0; i < 4; i++) R.b.box(I.led, 0.02, 0.05, 0.9, 7.94, 0.3 + i * 0.26, -1.6); block(R, 8.4, -1.6, 0.9, 1.2);
    hang(R, posterMat(paint(512, 640, (x, w, h) => { x.fillStyle = C.INDIGO; x.fillRect(0, 0, w, h); x.fillStyle = C.TEAL; x.beginPath(); x.moveTo(256, 90); x.lineTo(420, 150); x.lineTo(420, 320); x.quadraticCurveTo(410, 470, 256, 540); x.quadraticCurveTo(102, 470, 92, 320); x.lineTo(92, 150); x.closePath(); x.fill(); x.strokeStyle = C.INDIGO; x.lineWidth = 34; x.lineCap = 'round'; x.lineJoin = 'round'; x.beginPath(); x.moveTo(180, 310); x.lineTo(240, 370); x.lineTo(340, 250); x.stroke(); })), 1.3, 1.62, 8.97, 2.2, -1.6, -Math.PI / 2);
    title(R, 'security', 8.97, 3.2, -1.6, -Math.PI / 2, 2.6); show(R, 'security', 6.2, -1.2, 8.6, 1.5, -1.6);
    // Software, vendors and assets.
    shelf(R, 8.6, 3.2, -Math.PI / 2, 2.4, 12);
    hang(R, screenMat(ui.table('Asset register', ['Laptops, by owner', 'Software licences', 'Subscriptions and renewals', 'Vendors and support contacts'], C.AMBER)), 2.2, 1.38, 8.97, 2.5, 3.2, -Math.PI / 2);
    title(R, 'assets', 8.97, 3.36, 3.2, -Math.PI / 2, 2.6); show(R, 'assets', 6.2, 3.2, 8.6, 1.6, 3.2);
    // The stack, on the wall by the door.
    hang(R, screenMat(ui.tiles('Built with', ['Laravel', 'PHP', 'Vue.js', 'Nuxt', 'React', 'Three.js', 'TypeScript', 'MySQL', 'Docker', 'AWS', 'Hostinger', 'CI/CD', 'DNS', 'Servers', 'Claude Code', 'Cursor'], 4, C.AMBER)), 3.6, 2.25, -4.8, 1.8, 6.47, Math.PI);
    title(R, 'stack', -4.8, 3.14, 6.47, Math.PI, 3.2); show(R, 'stack', -4.8, 3.6, -4.8, 1.7, 6.4);
    // The middle of the room: a meeting table, and the company's star on the far wall.
    rug(R, 1.4, 0.6, 6.4, 3.6, m('#1c2f6b')); R.b.box(I.woodDark, 3.6, 0.07, 1.3, 1.4, 0.76, 0.6); R.b.box(I.dark, 0.5, 0.74, 0.5, 0.2, 0.37, 0.6); R.b.box(I.dark, 0.5, 0.74, 0.5, 2.6, 0.37, 0.6); block(R, 1.4, 0.6, 3.6, 1.3);
    for (const x of [0.2, 1.4, 2.6]) { chair(R, x, -0.5, 0); chair(R, x, 1.7, Math.PI); }
    desk(R, 4.2, 4.9, 0, 2.6, I.white); monitor(R, 4.2, 1.2, 4.8, Math.PI, ui.big('Hello', 'White Sea Star General Trading', C.INDIGO, C.CREAM, '#ffc24a'), 0.7); plant(R, 7.8, 5.6, 1.3); plant(R, -8, 5.7, 1.2); plant(R, 2.4, -5.8, 1.1);
    const star = new THREE.Mesh(K.starGeo, I.gold); star.scale.setScalar(0.52); star.position.set(2.9, 2.5, 6.4); R.g.add(star); R.ticks.push((time) => { star.rotation.y = time * 0.8; });
    pendant(R, 0.4, 0.6, 2.4); pendant(R, 2.4, 0.6, 2.4);
    finish(R);
  }

  /* Cyber Automotive Solutions: the workshop ------------------------------------------ */
  {
    const R = makeRoom('cyber', 22, 14, 5, { floor: floorTex('#8f8c96', '#86838d', 'slab'), wall: '#e9e4dc', band: C.TEAL, gloss: true, ceil: '#d8d2c8' });
    for (const z of [-3.2, 1.2]) R.b.box(I.amber, 13, 0.012, 0.12, -3.5, 0.01, z);
    // The lift, with a car up on it.
    for (const x of [-5.6, -2.4]) { R.b.box(I.coral, 0.3, 3.6, 0.44, x, 1.8, -1); R.b.box(I.dark, 0.2, 0.1, 1.5, x + (x < -4 ? 0.5 : -0.5), 1.36, -1); block(R, x, -1, 0.5, 0.6); }
    R.b.box(I.coral, 3.5, 0.2, 0.44, -4, 3.7, -1);
    const car = buildCar(M.paintC); car.position.set(-4, 1.28, -1); R.g.add(car);
    const kiosk = ui.calendar('Appointments and technicians'); R.b.box(I.dark, 0.08, 1.3, 0.08, -0.6, 0.65, 1.2); hang(R, screenMat(kiosk), 1.3, 0.82, -0.6, 1.5, 1.24, 0.5); block(R, -0.6, 1.2, 0.4, 0.4);
    title(R, 'features', -4, 4.3, -0.76, 0, 3.2); show(R, 'features', -2.2, 3.4, -3, 1.6, -0.6);
    // Sprint board.
    hang(R, screenMat(ui.kanban('Sprint board', ['Backlog', 'In progress', 'Review', 'Done'])), 3.4, 2.12, -10.97, 1.9, 3.4, Math.PI / 2);
    R.b.cyl(I.woodDark, 0.6, 0.6, 0.06, -8.6, 1.05, 3.4, 18); R.b.cyl(I.dark, 0.06, 0.2, 1.04, -8.6, 0.52, 3.4, 8); block(R, -8.6, 3.4, 1, 1);
    title(R, 'lead', -10.97, 3.3, 3.4, Math.PI / 2, 3.2); show(R, 'lead', -7, 4.4, -10.9, 1.8, 3.4);
    // Eleven integrations, one plaque each.
    hang(R, screenMat(ui.tiles('Integrated platforms', ['Twilio', 'Pusher', 'Wazzup', 'Axalta', 'ZATCA', 'SAP', 'KeyLoop', 'LINE', 'Akzo Nobel', 'DBS DMS', 'BASF', 'Webhooks'], 4, C.CORAL)), 4.2, 2.62, -6.2, 2.1, -6.97, 0);
    title(R, 'integrations', -6.2, 3.84, -6.97, 0, 3.6); show(R, 'integrations', -6.2, -4, -6.2, 2, -6.9);
    // The ERP.
    hang(R, screenMat(ui.dash('ERP', [['Stock', 'inventory'], ['Jobs', 'estimation'], ['Bills', 'invoice automation'], ['Roles', 'permissions']], 7, C.TEAL)), 4.2, 2.62, 1.6, 2.1, -6.97, 0);
    title(R, 'erp', 1.6, 3.84, -6.97, 0, 3.6); show(R, 'erp', 1.6, -4, 1.6, 2, -6.9);
    // The glass office: interfaces.
    R.b.box(I.glass, 0.06, 2.6, 5, 5.6, 1.3, -4.4); R.b.box(I.dark, 0.08, 0.08, 5, 5.6, 2.64, -4.4); block(R, 5.6, -4.4, 0.2, 5);
    desk(R, 9, -5.6, 0, 3, I.white); monitor(R, 8.3, 1.25, -5.8, 0, ui.dash('Job card', [['Bays', 'workshop'], ['Jobs', 'in progress'], ['Parts', 'on order']], 9, C.AMBER), 0.9); monitor(R, 9.5, 1.25, -5.8, 0, ui.kanban('Design system', ['Tokens', 'Forms', 'Tables']), 0.9);
    chair(R, 9, -4.6, Math.PI, I.teal); plant(R, 10.2, -2.6, 1.2);
    title(R, 'frontend', 8.3, 3.2, -6.97, 0, 3.2); show(R, 'frontend', 8.4, -3.2, 8.9, 1.4, -5.8);
    // Payments and code quality.
    R.b.box(I.white, 0.9, 1, 3, 10.4, 0.5, 3.4); R.b.box(I.dark, 0.3, 0.12, 0.2, 10.2, 1.08, 2.6, 0, 0, 0.5); block(R, 10.4, 3.4, 0.9, 3);
    hang(R, screenMat(ui.code(22, 'pull request')), 2.6, 1.62, 10.97, 2.4, 3.4, -Math.PI / 2);
    title(R, 'quality', 10.97, 3.5, 3.4, -Math.PI / 2, 3.2); show(R, 'quality', 8.2, 3.4, 10.9, 2, 3.4);
    // Tools, tyres and a second car being prepared.
    R.b.box(I.coral, 1.6, 1, 0.6, -10.4, 0.5, -3); R.b.box(I.dark, 0.06, 1.6, 2.6, -10.94, 2.1, -3); for (let i = 0; i < 6; i++) R.b.box(I.metal, 0.04, 0.5 + (i % 3) * 0.14, 0.07, -10.88, 2.1, -4 + i * 0.4); block(R, -10.4, -3, 0.7, 1.7);
    for (let i = 0; i < 4; i++) R.b.torus(M.tyre, 0.34, 0.17, -10.2, 0.18 + i * 0.34, -5.9, 0, Math.PI / 2, 14); block(R, -10.2, -5.9, 1, 1);
    const prep = buildCar(M.paintB); prep.position.set(3.4, 0, 3.6); prep.rotation.y = 2.2; R.g.add(prep); block(R, 3.4, 3.6, 3.6, 3.6);
    for (const [x, z] of [[-4, -1], [3, 2], [8.6, -3]]) pendant(R, x, z, 4.1, I.teal);
    finish(R);
  }

  /* Siraj Tech: the café the backend served --------------------------------------------- */
  {
    const R = makeRoom('siraj', 14, 11, 3.4, { floor: floorTex('#c9a27a', '#b88f66', 'plank'), wall: '#d9b48a', band: '#fbf6ee', trim: '#5c3d2a', ceil: '#e9d9c2' });
    windows(R, 1, 0.2, 2, ui.view('riyadh'));
    for (let i = 0; i < 16; i++) R.b.cone(I.white, 0.14, 0.26, -6.6 + i * 0.88, 3.16, -5.46, 3, 0, Math.PI / 2); // The triangles of a Najdi wall.
    // The counter.
    R.b.box(I.woodDark, 6, 1.05, 0.8, 0, 0.52, -4.2); R.b.box(I.white, 6.2, 0.06, 0.95, 0, 1.08, -4.2); block(R, 0, -4.2, 6, 0.9);
    R.b.box(I.silver, 0.8, 0.5, 0.5, -1.8, 1.36, -4.2); R.b.cyl(I.dark, 0.05, 0.05, 0.2, -2, 1.2, -3.94, 6); R.b.cyl(I.dark, 0.05, 0.05, 0.2, -1.6, 1.2, -3.94, 6);
    const pot = [[0.2, 0], [0.24, 0.05], [0.17, 0.14], [0.27, 0.34], [0.26, 0.46], [0.15, 0.62], [0.12, 0.72], [0.15, 0.76], [0.06, 0.92], [0.01, 1]].map(([r, y]) => new THREE.Vector2(r, y));
    R.b.add(I.gold, new THREE.LatheGeometry(pot, 16), 1.6, 1.11, -4.2); R.b.cone(I.gold, 0.06, 0.4, 1.9, 1.75, -4.2, 6, 0, 0, -1.05);
    for (let i = 0; i < 4; i++) R.b.cyl(I.white, 0.06, 0.045, 0.08, 0.6 + i * 0.2, 1.15, -4.0, 8);
    hang(R, screenMat(ui.table('What the API serves', ['Table reservations', 'Automated billing', 'Loyalty points', 'Customer profiles', 'Settings for each café'], C.AMBER)), 3, 1.86, 0, 1.94, -5.47, 0);
    title(R, 'apis', 4.5, 2.5, -5.47, 0, 2.8); show(R, 'apis', 0, -2.2, 0, 2, -5.4);
    // Many cafés, one backend.
    hang(R, screenMat(ui.diagram('One backend, many cafés', '1,000 people at once', ['Café A', 'Café B', 'Café C', 'Café D', 'Café E'])), 3.4, 2.12, -6.97, 1.8, 0.6, Math.PI / 2);
    title(R, 'tenants', -6.97, 3.06, 0.6, Math.PI / 2, 3); show(R, 'tenants', -4.2, 0.8, -6.9, 1.8, 0.6);
    // Tables, each with a card saying whether it is free.
    const spots = [[-3, 2.6], [0.4, 1.4], [3.4, 2.8], [-2.2, -1], [3, -0.8]];
    for (const [x, z] of spots) { R.b.cyl(I.wood, 0.5, 0.5, 0.05, x, 0.74, z, 16); R.b.cyl(I.dark, 0.04, 0.22, 0.74, x, 0.37, z, 8); block(R, x, z, 0.8, 0.8); for (const a of [0.6, 3.7]) { const cx = x + Math.cos(a) * 0.8; const cz = z + Math.sin(a) * 0.8; R.b.cyl(I.clay, 0.2, 0.2, 0.06, cx, 0.46, cz, 12); R.b.cyl(I.dark, 0.03, 0.14, 0.44, cx, 0.22, cz, 6); } }
    const tags = spots.map(([x, z]) => { const t = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.14, 0.03), new THREE.MeshStandardMaterial({ color: '#000', emissive: C.TEAL, emissiveIntensity: 2 })); t.position.set(x, 0.84, z); R.g.add(t); return t; });
    const plan = paint(1024, 640, (x, w, h) => base(x, w, h, 'Live tables', C.TEAL)); const pc = plan.image.getContext('2d'); let state = [1, 0, 1, 1, 0, 0, 1, 0]; let next = 0;
    hang(R, screenMat(plan), 2.4, 1.5, 6.97, 1.9, -2.6, -Math.PI / 2);
    R.ticks.push((time) => {
      if (time < next) return; next = time + 1.5; const k = Math.floor(Math.random() * 8); state[k] = 1 - state[k];
      base(pc, 1024, 640, 'Live tables', C.TEAL);
      for (let i = 0; i < 8; i++) { const cx = 150 + (i % 4) * 240; const cy = 230 + Math.floor(i / 4) * 240; pc.fillStyle = state[i] ? C.TEAL : C.CORAL; pc.beginPath(); pc.arc(cx, cy, 78, 0, 6.3); pc.fill(); pc.fillStyle = C.INDIGO; pc.textAlign = 'center'; pc.font = `800 44px ${FONT}`; pc.fillText(`T${i + 1}`, cx, cy - 8); pc.font = `600 24px ${FONT}`; pc.fillText(state[i] ? 'free' : 'taken', cx, cy + 34); }
      plan.needsUpdate = true; tags.forEach((t, i) => t.material.emissive.set(state[i] ? C.TEAL : C.CORAL));
    });
    title(R, 'realtime', 6.97, 3, -2.6, -Math.PI / 2, 3); show(R, 'realtime', 4.4, -2.4, 6.9, 1.9, -2.6);
    // Deployment.
    rack(R, 6.2, 4.6, -Math.PI / 2);
    hang(R, screenMat(ui.table('Scheduled jobs', ['Billing runs', 'Reservation clean-up', 'Loyalty updates', 'Health checks'], C.CORAL)), 2.2, 1.38, 3.6, 1.9, 5.47, Math.PI);
    title(R, 'deploy', 3.6, 2.9, 5.47, Math.PI, 2.6); show(R, 'deploy', 4.2, 3.2, 4.6, 1.8, 5.4);
    for (const [x, z] of [[-3, 2.6], [0.4, 1.4], [3.4, 2.8], [0, -4]]) pendant(R, x, z, 2.3, I.clay);
    rug(R, 0.2, 1.4, 9, 6, m('#8a2c2a')); plant(R, -6.2, 4.6, 1.2); plant(R, -6.2, -4.6, 1.1);
    finish(R);
  }

  /* Patronecs: a small office in Sialkot ---------------------------------------------------- */
  {
    const R = makeRoom('patronecs', 11, 9, 3.2, { floor: floorTex('#d8cdb8', '#c8bca4'), wall: '#eadfc8', band: C.AMBER, ceil: '#f1ebe1' });
    windows(R, -1, -2.6, 2, ui.view('punjab'));
    desk(R, -1.4, -3.7, 0, 2.4); monitor(R, -1.4, 1.3, -3.9, 0, ui.web(), 1.1); chair(R, -1.4, -2.7, Math.PI, I.amber);
    R.b.cyl(I.white, 0.06, 0.045, 0.09, -0.4, 0.83, -3.5, 8); // Tea.
    title(R, 'sites', -1.4, 2.6, -4.47, 0, 3.4); show(R, 'sites', -1.4, -1.4, -1.4, 1.3, -3.9);
    // The listings wall.
    hang(R, screenMat(ui.tiles('Listings', ['5 marla house', '10 marla plot', 'Shop, Cantt', 'Flat, 3 bed', 'Corner plot', 'Farm house'], 3, C.CORAL)), 3, 1.88, 5.47, 1.7, -0.6, -Math.PI / 2);
    title(R, 'listings', 5.47, 2.84, -0.6, -Math.PI / 2, 2.8); show(R, 'listings', 3, -0.6, 5.4, 1.7, -0.6);
    // One site on three screens.
    R.b.box(I.wood, 0.5, 0.06, 2.6, -5.1, 0.9, 2.2); R.b.box(I.dark, 0.4, 0.86, 0.06, -5.1, 0.45, 1.1); R.b.box(I.dark, 0.4, 0.86, 0.06, -5.1, 0.45, 3.3); block(R, -5.1, 2.2, 0.6, 2.6);
    hang(R, screenMat(ui.web()), 0.9, 0.56, -5.2, 1.36, 3, Math.PI / 2); hang(R, screenMat(ui.phone('Homes', ['5 marla house', '10 marla plot', 'Shop, Cantt'], C.AMBER)), 0.26, 0.52, -5.2, 1.24, 2.1, Math.PI / 2); hang(R, screenMat(ui.web()), 0.5, 0.36, -5.2, 1.18, 1.5, Math.PI / 2);
    title(R, 'quality', -5.47, 2.3, 2.2, Math.PI / 2, 2.6); show(R, 'quality', -3.2, 2.2, -5.4, 1.3, 2.2);
    // A model of a house on the table, and a fan turning overhead.
    R.b.cyl(I.woodDark, 0.8, 0.8, 0.06, 2, 0.74, 1.8, 18); R.b.cyl(I.dark, 0.06, 0.3, 0.74, 2, 0.37, 1.8, 8); block(R, 2, 1.8, 1.4, 1.4);
    R.b.box(I.white, 0.6, 0.34, 0.5, 2, 0.95, 1.8); { const s = new THREE.Shape(); s.moveTo(-0.36, 0); s.lineTo(0.36, 0); s.lineTo(0, 0.26); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.58, bevelEnabled: false }); g.translate(0, 0, -0.29); R.b.add(I.coral, g, 2, 1.12, 1.8); }
    R.b.box(I.green, 1, 0.02, 0.9, 2, 0.78, 1.8);
    const fan = new THREE.Group(); fan.position.set(0, 2.86, 0.4); R.g.add(fan); for (let i = 0; i < 3; i++) { const blade = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.02, 0.2), I.woodDark); blade.position.set(Math.cos(i * 2.094) * 0.7, 0, Math.sin(i * 2.094) * 0.7); blade.rotation.y = -i * 2.094; fan.add(blade); }
    R.b.cyl(I.metal, 0.12, 0.12, 0.14, 0, 2.88, 0.4, 12); R.b.cyl(I.metal, 0.02, 0.02, 0.3, 0, 3.05, 0.4, 6); R.ticks.push((time) => { fan.rotation.y = time * 7; });
    shelf(R, 3.6, -4.2, 0, 2, 9); plant(R, 4.8, 3.8, 1.2); rug(R, 0.4, 0.6, 5, 3.4, m('#2f6a4a'));
    finish(R);
  }

  /* University of Sialkot: the hall ------------------------------------------------------------ */
  {
    const R = makeRoom('edu', 16, 12, 4.2, { floor: floorTex('#e6ded0', '#d6cdbd'), wall: '#f1ebe1', band: '#b5654a', gloss: true });
    windows(R, -1, 4.3, 1, ui.view('punjab'));
    // The medal, in a glass case.
    R.b.box(I.indigo, 1.2, 1, 1.2, 0, 0.5, -0.4); R.b.box(I.glass, 1.1, 1.2, 1.1, 0, 1.6, -0.4); block(R, 0, -0.4, 1.3, 1.3);
    const medal = new THREE.Group(); medal.position.set(0, 1.6, -0.4); R.g.add(medal);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.05, 40), I.silver); disc.rotation.x = Math.PI / 2; medal.add(disc);
    const mf = paint(256, 256, (x, w, h) => { x.fillStyle = '#e9e6f2'; x.beginPath(); x.arc(w / 2, h / 2, w / 2, 0, 6.3); x.fill(); x.fillStyle = C.INDIGO; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 112px ${FONT}`; x.fillText('2nd', w / 2, h / 2 - 16); x.font = `600 34px ${FONT}`; x.fillText('3.7 CGPA', w / 2, h / 2 + 62); });
    for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.CircleGeometry(0.36, 40), posterMat(mf)); f.position.z = s * 0.03; if (s < 0) f.rotation.y = Math.PI; medal.add(f); }
    R.ticks.push((time) => { medal.rotation.y = time * 0.9; });
    rug(R, 0, -0.4, 4.6, 4.6, m('#7a2f2a')); title(R, 'medal', 0, 3.3, -5.97, 0, 3.4); show(R, 'medal', 0, 2.2, 0, 1.6, -0.4);
    // The capstone, in three parts.
    hang(R, screenMat(ui.dash('Smart Garbage: dashboard', [['Bins', 'on the map'], ['Full', 'reported'], ['Routes', 'planned']], 5, C.TEAL)), 3, 1.88, -4.6, 1.8, -5.97, 0);
    title(R, 'web', -4.6, 3.1, -5.97, 0, 2.8); show(R, 'web', -4.6, -3.2, -4.6, 1.7, -5.9);
    R.b.box(I.dark, 1.16, 2.24, 0.08, 4.6, 1.72, -5.94); hang(R, screenMat(ui.phone('Smart Garbage', ['Bins near you', 'Report a full bin', 'Pickup times', 'Your reports', 'Collector on the way'], C.AMBER)), 1.04, 2.08, 4.6, 1.72, -5.89, 0, false);
    title(R, 'mobile', 4.6, 3.3, -5.97, 0, 2.8); show(R, 'mobile', 4.6, -3.2, 4.6, 1.7, -5.9);
    {
      const tex = paint(1024, 640, (x, w, h) => base(x, w, h, 'detector', C.CORAL)); const c = tex.image.getContext('2d'); let next = 0;
      hang(R, screenMat(tex), 3, 1.88, 7.97, 1.9, 0.4, -Math.PI / 2);
      R.b.cyl(I.dark, 0.02, 0.02, 1.3, 6.4, 0.65, -1.6, 5); R.b.box(I.dark, 0.3, 0.2, 0.2, 6.4, 1.38, -1.6); R.b.cyl(I.glass, 0.07, 0.07, 0.1, 6.56, 1.38, -1.6, 10, 0, 0, Math.PI / 2); block(R, 6.4, -1.6, 0.5, 0.5);
      const bins = [[150, 330, 150, 200, 'bin, full'], [430, 360, 130, 170, 'bin, empty'], [690, 300, 170, 230, 'bin, full']];
      R.ticks.push((time) => {
        if (time < next) return; next = time + 0.22;
        base(c, 1024, 640, 'detector', C.CORAL); c.fillStyle = '#2b2552'; c.fillRect(24, 96, 976, 520); c.fillStyle = '#3a336a'; c.fillRect(24, 500, 976, 116);
        bins.forEach(([bx, by, bw, bh, name], i) => {
          c.fillStyle = i === 1 ? '#3f8f4d' : '#4a6a8a'; c.fillRect(bx + 20, by + 30, bw - 40, bh - 40); c.fillStyle = '#23202e'; c.fillRect(bx + 10, by + 18, bw - 20, 16);
          const j = () => (Math.random() - 0.5) * 6; c.strokeStyle = i === 1 ? C.TEAL : C.CORAL; c.lineWidth = 5; c.strokeRect(bx + j(), by + j(), bw + j(), bh + j());
          c.fillStyle = c.strokeStyle; c.fillRect(bx, by - 34, 190, 32); c.fillStyle = C.INDIGO; c.font = `700 22px ${FONT}`; c.textAlign = 'left'; c.fillText(`${name} ${(0.9 + Math.random() * 0.09).toFixed(2)}`, bx + 8, by - 17);
        });
        tex.needsUpdate = true;
      });
      title(R, 'vision', 7.97, 3.14, 0.4, -Math.PI / 2, 2.8); show(R, 'vision', 5.2, 0.6, 7.9, 1.8, 0.4);
    }
    // The degree, and four years of books.
    hang(R, posterMat(paint(640, 480, (x, w, h) => { x.fillStyle = '#fbf6ee'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b08a3a'; x.lineWidth = 10; x.strokeRect(22, 22, w - 44, h - 44); x.lineWidth = 2; x.strokeRect(38, 38, w - 76, h - 76); x.fillStyle = C.INDIGO; x.textAlign = 'center'; x.font = `800 46px ${FONT}`; x.fillText('University of Sialkot', w / 2, 120); x.font = `500 26px ${FONT}`; x.fillText('Bachelor of Science in', w / 2, 200); x.font = `800 40px ${FONT}`; x.fillText('Software Engineering', w / 2, 252); x.font = `600 28px ${FONT}`; x.fillText('Hammad Arshad', w / 2, 330); x.font = `500 22px ${FONT}`; x.fillText('2018 to 2022', w / 2, 372); x.fillStyle = '#c9c7d6'; x.beginPath(); x.arc(w / 2, 420, 22, 0, 6.3); x.fill(); })), 1.8, 1.35, -7.97, 2.1, -1, Math.PI / 2);
    shelf(R, -7.7, 1.6, Math.PI / 2, 2.4, 12); shelf(R, -7.7, -3.6, Math.PI / 2, 2, 9);
    title(R, 'grades', -7.97, 3.3, -1, Math.PI / 2, 2.8); show(R, 'grades', -5.2, -0.6, -7.9, 1.9, -1);
    for (const [x, z] of [[-3.4, 3.4], [3.4, 3.4]]) { R.b.box(I.wood, 2, 0.08, 0.5, x, 0.46, z); R.b.box(I.dark, 0.08, 0.44, 0.44, x - 0.8, 0.22, z); R.b.box(I.dark, 0.08, 0.44, 0.44, x + 0.8, 0.22, z); block(R, x, z, 2, 0.5); }
    plant(R, 7.2, 5.2, 1.4); plant(R, -7.2, 5.2, 1.4); for (const x of [-3, 0, 3]) pendant(R, x, -0.4, 3.2, I.white);
    finish(R);
  }

  /* The side panel and the list of displays ---------------------------------------------------- */
  const root = document.documentElement;
  const box = $('indoor'); const placeEl = $('indoor-place'); const panel = $('indoor-panel'); const list = $('indoor-list'); const exitBtn = $('indoor-exit');
  let cur = null; let px = 0; let pz = 0; let yaw = Math.PI; let pitch = 0; let pitchWant = 0; let bob = 0; let goal = null; let active; let stuck = 0; let onExit = () => {};
  let vw = 1; let vh = 1; let wide = true;
  const fill = () => {
    panel.replaceChildren();
    const src = active ? document.querySelector(`.rooms[data-room="${cur.id}"] [data-exhibit="${active.id}"]`) : document.querySelector(`.rooms[data-room="${cur.id}"] .rooms__intro`);
    if (src) for (const n of src.childNodes) panel.append(n.cloneNode(true));
    panel.scrollTop = 0;
    for (const b of list.children) { if (active && b.dataset.go === active.id) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); }
  };
  const go = (id) => { const s = cur.shows.find((q) => q.id === id); if (s) { goal = s; stuck = 0; } };
  const next = () => { if (!cur) return; const i = active ? cur.shows.indexOf(active) : -1; if (i >= cur.shows.length - 1 && !goal) { onExit(); return; } go(cur.shows[Math.min(cur.shows.length - 1, i + 1)].id); };
  const enter = (id) => {
    cur = rooms[id]; for (const k of Object.keys(rooms)) rooms[k].g.visible = k === id;
    px = 0; pz = cur.d / 2 - 1.4; yaw = Math.PI; pitch = pitchWant = 0; goal = null; active = null;
    lamps[0].position.set(0, cur.h - 0.6, 0); lamps[1].position.set(-cur.w * 0.3, cur.h - 0.7, cur.d * 0.2); lamps[2].position.set(cur.w * 0.3, cur.h - 0.7, -cur.d * 0.2);
    const src = document.querySelector(`.rooms[data-room="${id}"]`);
    placeEl.textContent = src ? src.dataset.name : id;
    list.replaceChildren();
    for (const s of cur.shows.slice().sort((a, b) => order(id, a.id) - order(id, b.id))) { const b = document.createElement('button'); b.type = 'button'; b.className = 'indoor__go'; b.dataset.go = s.id; b.textContent = titleOf(id, s.id); b.addEventListener('click', () => go(s.id)); list.append(b); }
    cur.shows.sort((a, b) => order(id, a.id) - order(id, b.id));
    box.hidden = false; root.classList.add('is-inside'); fill();
  };
  const order = (room, ex) => { const all = [...document.querySelectorAll(`.rooms[data-room="${room}"] [data-exhibit]`)].map((e) => e.dataset.exhibit); const i = all.indexOf(ex); return i < 0 ? 99 : i; };
  const exit = () => { box.hidden = true; root.classList.remove('is-inside'); cur = null; };
  if (exitBtn) exitBtn.addEventListener('click', () => onExit());

  const look = (dx, dy) => { yaw -= dx * 0.005; pitchWant = clamp(pitchWant - dy * 0.004, -0.6, 0.6); goal = null; };

  const step = (dt, time, fwd, turn) => {
    if (!cur) return;
    if (goal && (fwd || turn)) goal = null;
    let moving = false;
    if (goal) {
      const dx = goal.x - px; const dz = goal.z - pz; const dist = Math.hypot(dx, dz);
      const want = dist > 0.2 ? Math.atan2(dx, dz) : Math.atan2(goal.lx - px, goal.lz - pz);
      const da = wrap(want - yaw); yaw += clamp(da, -3.4 * dt, 3.4 * dt);
      if (dist > 0.2) {
        if (Math.abs(da) < 1.1) { const s = Math.min(4 * dt, dist); px += (dx / dist) * s; pz += (dz / dist) * s; moving = true; }
        stuck += dt; if (stuck > 5) { px = goal.x; pz = goal.z; }
      } else {
        pitchWant = Math.atan2(goal.ly - 1.62, Math.hypot(goal.lx - px, goal.lz - pz));
        if (Math.abs(da) < 0.02) goal = null;
      }
    } else {
      yaw += turn * 2.3 * dt;
      const s = fwd * (fwd > 0 ? 3.6 : 2.4) * dt; px += Math.sin(yaw) * s; pz += Math.cos(yaw) * s; moving = fwd !== 0;
    }
    // Walls and furniture.
    const rad = 0.42;
    for (const b of cur.solids) {
      const dx = px - b.x; const dz = pz - b.z; const ox = b.hw + rad - Math.abs(dx); const oz = b.hd + rad - Math.abs(dz);
      if (ox > 0 && oz > 0) { if (ox < oz) px += Math.sign(dx || 1) * ox; else pz += Math.sign(dz || 1) * oz; }
    }
    px = clamp(px, -cur.w / 2 + 0.5, cur.w / 2 - 0.5); pz = clamp(pz, -cur.d / 2 + 0.5, cur.d / 2 - 0.5);
    if (moving) bob += dt * 9;
    pitch = damp(pitch, pitchWant, 6, dt);
    camera.position.set(px, 1.62 + Math.sin(bob) * 0.025, pz);
    camera.lookAt(px + Math.sin(yaw) * Math.cos(pitch), camera.position.y + Math.sin(pitch), pz + Math.cos(yaw) * Math.cos(pitch));
    let best = null; let bd = 2.7;
    for (const s of cur.shows) { const q = Math.hypot(s.x - px, s.z - pz); if (q < bd) { bd = q; best = s; } }
    if (goal) best = Math.hypot(goal.x - px, goal.z - pz) < 2.5 ? goal : active; // On the way to a display, the others do not interrupt.
    if (best !== active) { active = best; fill(); }
    for (const f of cur.ticks) f(time, dt);
  };
  const resize = (w, h, isWide) => {
    vw = w; vh = h; wide = isWide; camera.aspect = w / h; camera.fov = isWide ? 64 : 78;
    if (wide) camera.setViewOffset(vw, vh, vw * 0.14, 0, vw, vh); else camera.setViewOffset(vw, vh, 0, -vh * 0.17, vw, vh);
    camera.updateProjectionMatrix();
  };

  return { scene, camera, has: (id) => id in rooms, enter, exit, step, next, look, resize, get open() { return !!cur; }, get label() { if (!cur) return ''; const i = active ? cur.shows.indexOf(active) : -1; return i >= cur.shows.length - 1 && !goal ? 'Back to the car' : 'Next display'; }, set onExit(f) { onExit = f; } };
}
