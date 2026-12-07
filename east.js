// East of Dubai: the desert road to Riyadh, the bridge over the sea, and Sialkot in the Punjab, where it all started.

export function buildEast(K, kit) {
  const { THREE, scene, M, C, FONT, paint, fit, spot, frame, mkFrame, at, PLAN, END, BRIDGE, roadY, HALF, LANE, ribbon, instanced, pin, solid, keep, block, blocks, rng, lowPower,
    buildCar, nameplate, height, lerp, clamp, std, bas, spinners, ramps } = K;
  const { bag, T, stand, yawAt, out, face, roadPlate, flagTex, flag, door, tower, plate, rickshaw, truck, treeGeo } = kit;
  const F = mkFrame();
  const anim = [];
  const claim = (g, r) => keep.push({ x: g.position.x, z: g.position.z, r });
  const cast = (o) => { o.traverse((m) => { if (m.isMesh) m.castShadow = !lowPower; }); return o; };
  const one = (b) => { const tmp = new THREE.Group(); return b.build(tmp)[0].geometry; }; // The single merged geometry of a one-material bag.
  const free = (x, z, pad) => !keep.some((k) => Math.hypot(k.x - x, k.z - z) < k.r + pad) && !blocks.some((q) => Math.hypot(q.x - x, q.z - z) < Math.max(q.hw, q.hd) + pad);
  const GREEN = '#1f7a4d';

  /* The desert road ------------------------------------------------------------------ */
  {
    // Camels: a caravan on the left, and a few loose ones.
    const b = bag(); const fur = std('#c79a62', '#5a4f8a', { roughness: 1 });
    b.ball(fur, 1, 0, 2, 0, 1.25, 0.72, 0.6, 12); b.ball(fur, 0.55, -0.1, 2.75, 0, 1, 1.1, 0.8, 10);
    b.cyl(fur, 0.2, 0.27, 1.7, 1.42, 2.85, 0, 7, 0, 0, -0.46); b.box(fur, 0.72, 0.34, 0.34, 1.98, 3.62, 0); b.box(fur, 0.1, 0.9, 0.1, -1.3, 1.9, 0);
    for (const [x, z] of [[0.82, 0.28], [0.82, -0.28], [-0.82, 0.28], [-0.82, -0.28]]) b.cyl(fur, 0.11, 0.09, 1.7, x, 0.85, z, 6);
    const geo = one(b);
    const list = [];
    for (let i = 0; i < 6; i++) { const d = at(984 + i * 5.2); const p = spot(d, -19 - i * 0.6); list.push([p.x, p.z, yawAt(d) - Math.PI / 2, 1]); }
    const r = rng(19);
    for (let i = 0; i < 6; i++) { const d = at(968 + r() * 96); const p = spot(d, (i % 2 ? 1 : -1) * (30 + r() * 30)); list.push([p.x, p.z, r() * 6.28, 0.85 + r() * 0.3]); }
    instanced(geo, fur, list.length, (o, i) => { const [x, z, a, s] = list[i]; o.position.set(x, Math.max(0, height(x, z)) - 0.05, z); o.rotation.set(0, a, 0); o.scale.setScalar(s); });
    for (const [x, z] of list) { K.rounds.push({ x, z, r: 1.1 }); keep.push({ x, z, r: 2.5 }); }
  }
  { // Power lines stride across the dunes.
    const b = bag(); const tips = [];
    for (let i = 0; i < 5; i++) {
      const d = at(962 + i * 28); const p = spot(d, 46); const y = Math.max(0, height(p.x, p.z)) - 0.4; const yaw = yawAt(d);
      for (const [x, z] of [[-1.7, -1.7], [1.7, -1.7], [-1.7, 1.7], [1.7, 1.7]]) b.beam(M.metal, p.x + x, y, p.z + z, p.x + x * 0.22, y + 15, p.z + z * 0.22, 0.18);
      for (const [h, w] of [[10.4, 7.6], [13, 5.6]]) b.box(M.metal, w, 0.16, 0.16, p.x, y + h, p.z, yaw + Math.PI / 2);
      for (const h of [3.4, 7]) b.box(M.metal, 2.6 - h * 0.2, 0.12, 2.6 - h * 0.2, p.x, y + h, p.z);
      const c = Math.cos(yaw + Math.PI / 2); const s = Math.sin(yaw + Math.PI / 2);
      tips.push([[p.x - 3.6 * c, y + 10.2, p.z + 3.6 * s], [p.x + 3.6 * c, y + 10.2, p.z - 3.6 * s], [p.x - 2.6 * c, y + 12.8, p.z + 2.6 * s], [p.x + 2.6 * c, y + 12.8, p.z - 2.6 * s]]);
      keep.push({ x: p.x, z: p.z, r: 3 });
    }
    for (let i = 0; i < tips.length - 1; i++) for (let k = 0; k < 4; k++) b.beam(T.black, ...tips[i][k], ...tips[i + 1][k], 0.05);
    b.build(scene, false);
  }
  { // A camp off the road: a striped tent, a fire and a pickup.
    const g = stand(at(1034), -25); const b = bag();
    const s = new THREE.Shape(); s.moveTo(-4, 0); s.lineTo(4, 0); s.lineTo(0, 3.2); s.closePath();
    const tent = new THREE.ExtrudeGeometry(s, { depth: 9, bevelEnabled: false }); tent.translate(0, 0, -4.5); kit.tile(tent, 0.4, 0.4); b.add(T.tent, tent, 0, 0, 0);
    b.box(T.red, 5, 0.06, 4, 0, 0.05, 7); b.box(M.amber, 1.6, 0.3, 0.6, -1.4, 0.2, 6.4); b.box(T.navy, 1.6, 0.3, 0.6, 1.4, 0.2, 7.6);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28; b.beam(T.wood, Math.cos(a) * 0.5, 0.05, 10 + Math.sin(a) * 0.5, 0, 0.5, 10, 0.1); }
    b.cone(T.beacon, 0.3, 0.8, 0, 0.5, 10, 6);
    b.build(g);
    const c = buildCar(M.paintB); c.position.set(-7.5, 0, 4); c.rotation.y = 0.5; g.add(c);
    solid(g, 8, 9); pin(g, -7.5, 4, 1.9); pin(g, 0, 10, 0.5); claim(g, 13);
  }
  { // The escarpment on the horizon.
    const b = bag(); const r = rng(61);
    for (let i = 0; i < 8; i++) {
      const d = at(996 + i * 15); const p = spot(d, 128 + r() * 30); const w = 28 + r() * 22; const h = 24 + r() * 16; const y = height(p.x, p.z) - 3;
      b.box(M.rock, w, h, 22, p.x, y + h / 2, p.z, r() * 0.4); b.box(M.rock, w * 1.3, h * 0.45, 30, p.x, y + h * 0.22, p.z, r() * 0.4);
    }
    b.build(scene, false);
  }
  {
    roadPlate(at(962), HALF + 2.6, 'Riyadh 1,000 km', GREEN);
    const warn = paint(256, 256, (x) => {
      x.fillStyle = '#d8232a'; x.beginPath(); x.moveTo(128, 8); x.lineTo(250, 236); x.lineTo(6, 236); x.closePath(); x.fill();
      x.fillStyle = '#fff'; x.beginPath(); x.moveTo(128, 44); x.lineTo(216, 214); x.lineTo(40, 214); x.closePath(); x.fill();
      x.fillStyle = '#111'; x.beginPath(); x.ellipse(126, 150, 40, 20, 0, 0, 6.3); x.fill(); x.beginPath(); x.ellipse(120, 128, 16, 16, 0, 0, 6.3); x.fill();
      x.fillRect(96, 160, 9, 44); x.fillRect(148, 160, 9, 44); x.save(); x.translate(160, 142); x.rotate(-1); x.fillRect(0, -6, 44, 12); x.restore(); x.fillRect(176, 100, 26, 11);
    });
    for (const zr of [974, 1052]) {
      const g = stand(at(zr), -(HALF + 2.6)); g.rotation.y = yawAt(at(zr)) + Math.PI; g.updateMatrixWorld(true);
      const b = bag(); b.cyl(M.metal, 0.06, 0.06, 3, 0, 1.5, 0, 6); b.build(g);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), bas('#f4eee6', '#c9c2dc', { map: warn, transparent: true })); m.position.set(0, 3, 0.05); g.add(m); pin(g, 0, 0, 0.12);
    }
  }

  /* Riyadh ------------------------------------------------------------------------------ */
  {
    roadPlate(at(1080), HALF + 2.6, 'Riyadh الرياض', GREEN);
    // The skyline: the tower with the arch cut out of its crown, and the pyramid with a globe.
    const g = new THREE.Group(); const at0 = spot(PLAN.siraj, 96, 18); g.position.set(at0.x, Math.min(0, height(at0.x, at0.z)) - 1, at0.z); g.rotation.y = yawAt(PLAN.siraj) + Math.PI / 2; scene.add(g); g.updateMatrixWorld(true);
    const b = bag();
    const body = new THREE.CylinderGeometry(1, 1, 60, 26); body.scale(11, 1, 5.6); b.add(T.glass, kit.tile(body, 9, 15), 0, 30, 0);
    for (let i = 0; i < 11; i++) { const t = (i + 0.5) / 11; const gap = 9.4 * Math.sqrt(t); const edge = 10.6 * (1 - 0.05 * t); const w = Math.max(0.5, edge - gap); for (const s of [-1, 1]) b.tbox(T.glass, w, 2.8, 8 - t * 2, s * (gap + w / 2), 60 + (i + 0.5) * 2.75, 0); }
    b.box(T.silver, 21.6, 1.6, 5.4, 0, 91, 0); b.box(T.neon, 21.8, 0.2, 5.6, 0, 91.9, 0);
    const pyr = new THREE.ConeGeometry(10, 78, 4); b.add(T.glass, kit.tile(pyr, 5, 10), -42, 39, 8, Math.PI / 4);
    for (const [x, z] of [[-7, -7], [7, -7], [-7, 7], [7, 7]]) b.beam(T.silver, -42 + x, 0, 8 + z, -42, 79, 8, 0.6);
    b.ball(T.gold, 3.5, -42, 58, 8); b.cone(T.silver, 0.5, 9, -42, 83, 8, 6);
    const r = rng(88);
    for (let i = 0; i < (lowPower ? 5 : 10); i++) { const x = -80 + i * 17 + r() * 6; if (Math.abs(x) < 16 || Math.abs(x + 42) < 15) continue; const w = 8 + r() * 6; tower(b, Math.floor(r() * 6), [T.stone, T.glass, T.violet][i % 3], x, -14 + r() * 34, w, 18 + r() * 34, w, r(), r); }
    b.build(g, false); claim(g, 60);
  }
  { // The old fort: mud walls, round towers and a wooden gate.
    const g = stand(at(1098), -32); const b = bag(); const W = 22;
    for (const s of [-1, 1]) { b.box(T.mud, W, 8, 1.6, 0, 3, s * (W / 2 - 0.8)); b.box(T.mud, 1.6, 8, W, s * (W / 2 - 0.8), 3, 0); b.box(T.white, W, 0.22, 1.7, 0, 6.5, s * (W / 2 - 0.8)); b.box(T.white, 1.7, 0.22, W, s * (W / 2 - 0.8), 6.5, 0); }
    for (let i = 0; i < 12; i++) { const q = -W / 2 + 1.6 + i * 1.7; for (const s of [-1, 1]) { b.cone(T.mud, 0.5, 1, q, 7.5, s * (W / 2 - 0.8), 4, Math.PI / 4); b.cone(T.mud, 0.5, 1, s * (W / 2 - 0.8), 7.5, q, 4, Math.PI / 4); } }
    for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      const cx = x * (W / 2 - 0.6); const cz = z * (W / 2 - 0.6);
      b.cyl(T.mud, 2.5, 3.2, 12, cx, 5, cz, 18); b.cyl(T.white, 2.56, 2.56, 0.24, cx, 9.6, cz, 18);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * 6.28; b.cone(T.mud, 0.45, 1, cx + Math.cos(a) * 2.2, 11.5, cz + Math.sin(a) * 2.2, 4); }
    }
    b.box(T.mud, 8, 10, 8, -2, 4, -2); b.box(T.white, 8.1, 0.22, 8.1, -2, 8.4, -2); for (let i = 0; i < 5; i++) b.cone(T.mud, 0.5, 1, -5.4 + i * 1.7, 9.5, 1.9, 4, Math.PI / 4);
    b.box(T.wood, 3.2, 4.4, 0.3, 0, 2.2, W / 2 + 0.05); b.box(T.mud, 4.4, 1, 0.5, 0, 4.9, W / 2);
    for (const x of [-6, -3.6, 3.6, 6]) b.cone(M.dark, 0.3, 0.6, x, 4.6, W / 2 + 0.06, 3, 0, Math.PI / 2);
    b.build(g); solid(g, W, W); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) pin(g, x * 10.4, z * 10.4, 3.2); claim(g, 18);
  }
  { // Siraj Tech: a café in the Najdi style, because the backend ran a café app.
    const g = K.facing(new THREE.Group(), K.place.cafe, spot(PLAN.siraj, LANE)); const b = bag();
    b.box(T.concrete, 20, 0.5, 18, 0, -0.22, 3);
    b.box(T.mud, 12, 6, 9, 0, 2, 0); b.box(T.white, 12.1, 0.26, 9.1, 0, 4.5, 0);
    for (let i = 0; i < 8; i++) { b.cone(T.mud, 0.55, 1, -5.25 + i * 1.5, 5.5, 4.2, 4, Math.PI / 4); b.cone(T.mud, 0.55, 1, -5.25 + i * 1.5, 5.5, -4.2, 4, Math.PI / 4); }
    for (const x of [-5.7, 5.7]) for (let i = 0; i < 5; i++) b.cone(T.mud, 0.55, 1, x, 5.5, -3 + i * 1.5, 4, Math.PI / 4);
    b.box(M.window, 5, 1.9, 0.16, -2.4, 2.2, 4.52); b.box(T.white, 5.3, 0.14, 0.2, -2.4, 3.22, 4.54); b.box(T.white, 5.3, 0.14, 0.2, -2.4, 1.18, 4.54);
    for (const x of [-4.4, -3.4, -2.4, -1.4, -0.4]) b.cone(T.white, 0.26, 0.5, x, 3.7, 4.56, 3, 0, Math.PI / 2);
    b.box(T.tent, 6.4, 0.14, 2.6, -2.4, 3.5, 5.7, 0, 0.22);
    b.box(M.dark, 7, 1.8, 0.3, 0, 7, 3.4); b.box(M.metal, 0.16, 1.2, 0.16, -3, 5.6, 3.4); b.box(M.metal, 0.16, 1.2, 0.16, 3, 5.6, 3.4);
    for (const x of [-3.2, 1.2]) { b.cyl(M.wall, 0.8, 0.8, 0.09, x, 1, 8.4, 16); b.cyl(M.dark, 0.07, 0.07, 3, x, 1.5, 8.4, 6); b.cone(M.amber, 1.7, 0.8, x, 3.2, 8.4, 10); for (const s of [-1.2, 1.2]) b.box(T.wood, 0.5, 0.5, 0.5, x + s, 0.25, 8.4); }
    for (const x of [-7, 7]) b.cyl(M.dark, 0.06, 0.06, 4.2, x, 2.1, 10, 6);
    b.beam(T.black, -7, 4.1, 10, 7, 4.1, 10, 0.03); for (let i = 0; i < 11; i++) b.ball(T.beacon, 0.14, -6.4 + i * 1.28, 3.92 - Math.sin((i / 10) * Math.PI) * 0.2, 10, 1, 1, 1, 6);
    b.box(T.wood, 0.9, 1.3, 0.08, 6.4, 0.7, 7, 0, -0.2);
    b.build(g);
    face(g, nameplate('Siraj Tech', C.INDIGO, C.AMBER), 6.7, 1.6, 0, 7, 3.57);
    face(g, paint(256, 512, (x, w, h) => { // The door, painted the Najdi way.
      x.fillStyle = '#7a4a2c'; x.fillRect(0, 0, w, h);
      const tints = ['#ffd23f', '#d8232a', '#1e8f6a', '#2f6fde'];
      for (let j = 0; j < 8; j++) for (let i = 0; i < 4; i++) { x.fillStyle = tints[(i + j) % 4]; x.beginPath(); x.moveTo(i * 64 + 32, j * 64 + 8); x.lineTo(i * 64 + 56, j * 64 + 32); x.lineTo(i * 64 + 32, j * 64 + 56); x.lineTo(i * 64 + 8, j * 64 + 32); x.fill(); }
      x.strokeStyle = '#2a1a10'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10);
    }), 1.5, 2.9, 3.6, 1.45, 4.53);
    face(g, plate('1,000 guests at once', C.INDIGO, C.CREAM, 256, 256), 0.8, 0.8, 6.4, 0.86, 7.06);
    solid(g, 12, 9); pin(g, -3.2, 8.4, 0.9); pin(g, 1.2, 8.4, 0.9); pin(g, -7, 10, 0.2); pin(g, 7, 10, 0.2); claim(g, 16);
    door('siraj', g, 3.6, 6.2);
  }
  { // A coffee pot on a plinth, as stands on roundabouts across the Gulf.
    const g = stand(PLAN.siraj + 4, -13.5); const b = bag();
    const prof = [[0.9, 0], [1, 0.2], [0.75, 0.5], [1.15, 1.4], [1.2, 1.9], [0.7, 2.7], [0.5, 3.1], [0.62, 3.3], [0.3, 3.9], [0.04, 4.3]].map(([r, y]) => new THREE.Vector2(r * 1.5, y * 1.5));
    b.add(T.gold, new THREE.LatheGeometry(prof, 22), 0, 1, 0);
    b.cone(T.gold, 0.4, 2.8, 2.1, 5.2, 0, 8, 0, 0, -1.05); b.torus(T.gold, 1.1, 0.13, -1.8, 4.4, 0);
    b.cyl(T.concrete, 3.2, 3.5, 1, 0, 0.5, 0, 20);
    for (let i = 0; i < 3; i++) { const a = 0.6 + i * 0.9; b.cyl(T.white, 0.42, 0.3, 0.55, Math.cos(a) * 2.4, 1.28, Math.sin(a) * 2.4, 12); }
    b.build(g); pin(g, 0, 0, 3.5); claim(g, 5);
  }

  /* The bridge over the sea ---------------------------------------------------------------- */
  const [b0, b1] = BRIDGE; const W = HALF + 2.9;
  {
    const add = (geo, mat = T.concrete) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = !lowPower; scene.add(m); return m; };
    add(ribbon(b0 - 10, b1 + 10, -W, W, -0.03));
    for (const s of [-1, 1]) { add(ribbon(b0 - 10, b1 + 10, s * W, s * W, -0.03, 2, -1.3)); add(ribbon(b0 - 10, b1 + 10, s * W, s * W, 0, 2, 1)); add(ribbon(b0 - 10, b1 + 10, s * (W - 0.3), s * W, 1), T.white); }
    add(ribbon(b0 - 10, b1 + 10, -W, W, -1.3));
    const b = bag();
    const towers = [lerp(b0, b1, 0.3), lerp(b0, b1, 0.7)];
    for (const d of towers) {
      const yaw = yawAt(d); const y = roadY(d); const top = y + 46;
      for (const s of [-1, 1]) { const p = spot(d, s * (W + 1.3)); b.box(T.white, 2, top + 10, 2.8, p.x, (top - 10) / 2, p.z, yaw); b.ball(T.redLight, 0.5, p.x, top + 0.5, p.z, 1, 1, 1, 6); K.rounds.push({ x: p.x, z: p.z, r: 1.6 }); }
      const c = spot(d, 0); for (const h of [y - 2.6, y + 30, top - 1.4]) b.box(T.white, 2 * W + 4.6, 2, 2.2, c.x, h, c.z, yaw);
      for (let k = 1; k <= 6; k++) for (const dir of [-1, 1]) for (const s of [-1, 1]) {
        const a = spot(d, s * (W + 0.4)); const q = spot(d + dir * k * 11, s * W); const qy = roadY(d + dir * k * 11) + 1;
        b.beam(T.white, a.x, top - 2 - k * 3.4, a.z, q.x, qy, q.z, 0.14);
      }
    }
    for (let d = b0 + 14; d < b1 - 8; d += 28) {
      if (towers.some((t) => Math.abs(t - d) < 14)) continue;
      const y = roadY(d); for (const s of [-4.6, 4.6]) { const p = spot(d, s); b.cyl(T.concrete, 1, 1.2, y + 9, p.x, (y - 1.3 - 10.3) / 2 + 0.6, p.z, 12); }
    }
    for (let d = b0; d < b1; d += 12) for (const s of [-1, 1]) { const p = spot(d, s * (W - 0.15)); b.box(T.beacon, 0.26, 0.22, 0.26, p.x, roadY(d) + 1.12, p.z); }
    b.build(scene);

    // Dhows under sail, and a plane on the same route overhead.
    const mx = spot((b0 + b1) / 2).x; const mz = spot((b0 + b1) / 2).z; const boats = [];
    for (let i = 0; i < 3; i++) {
      const g = kit.dhow();
      const sail = new THREE.Mesh(new THREE.BufferGeometry(), T.cloth);
      sail.geometry.setAttribute('position', new THREE.Float32BufferAttribute([-2.5, 5.4, 0.1, 6.5, 9.6, 0.1, 5, 2.6, 1.6], 3)); sail.geometry.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 1, 1, 0], 2)); sail.geometry.computeVertexNormals();
      g.add(sail); scene.add(g); boats.push(g);
    }
    const plane = new THREE.Group(); const q = bag();
    q.cyl(T.white, 1.3, 1.3, 15, 0, 0, 0, 14, 0, Math.PI / 2); q.cone(T.white, 1.3, 3.4, 0, 0, 9.2, 14, 0, Math.PI / 2); q.cone(T.white, 1.3, 5, 0, 0.3, -10, 14, 0, -Math.PI / 2);
    for (const s of [-1, 1]) { q.box(T.white, 11, 0.24, 3, s * 6, -0.3, 0.6, s * -0.36); q.box(T.white, 4.4, 0.2, 1.7, s * 2.6, 0.5, -10.4, s * -0.3); q.cyl(T.silver, 0.62, 0.62, 2.6, s * 4.4, -1.1, 2, 10, 0, Math.PI / 2); }
    q.box(T.green, 0.24, 4.2, 2.6, 0, 2.6, -10.6, 0, -0.5); q.box(T.green, 2.64, 0.3, 15.02, 0, -0.5, 0);
    q.ball(T.redLight, 0.3, 0, -1.4, 0, 1, 1, 1, 6);
    q.build(plane, false); plane.scale.setScalar(1.3); scene.add(plane);
    anim.push((time) => {
      boats.forEach((g, i) => { const k = (time * 0.006 + i / 3) % 1; g.position.set(mx + (i - 1) * 70 + Math.sin(k * 6.28) * 16, -1.5 + Math.sin(time * 0.9 + i) * 0.1, mz + lerp(110, -110, k) * (i % 2 ? -1 : 1)); g.rotation.y = (i % 2 ? -1 : 1) * Math.PI / 2 + Math.cos(k * 6.28) * 0.14; });
      const k = (time * 0.012) % 1; const a = k * Math.PI * 2;
      plane.position.set(mx + Math.sin(a) * 150, 62 + Math.sin(a * 2) * 6, mz + Math.cos(a) * 250);
      plane.rotation.set(0, Math.atan2(Math.cos(a) * 150, -Math.sin(a) * 250), -0.3);
    });
    roadPlate(b0 - 26, HALF + 2.6, 'Sialkot سیالکوٹ', GREEN);
  }

  /* Sialkot --------------------------------------------------------------------------------- */
  const P0 = b1 + 24;
  { // Whitewashed trees line the road, as they do along every canal road in the Punjab.
    const list = [];
    for (let d = P0, i = 0; d < END - 36; d += 6.5, i++) {
      const s = i % 2 ? -1 : 1;
      if (ramps.some((q) => q.s === s && d > q.d - 38 && d < q.d + 56)) continue;
      if (s > 0 && d > PLAN.tools - 8 && d < PLAN.tools + 30) continue;
      if (s > 0 && Math.abs(d - PLAN.edu) < 9) continue;
      const p = spot(d, s * 8.6); list.push([p.x, p.z, (i * 2.4) % 6.28, 0.9 + ((i * 7) % 5) * 0.06]);
    }
    const put = (o, i) => { const [x, z, a, s] = list[i]; o.position.set(x, -0.1, z); o.rotation.set(0, a, 0); o.scale.setScalar(s); };
    instanced(treeGeo.trunk, T.wood, list.length, put); instanced(treeGeo.band, T.white, list.length, put, false); instanced(treeGeo.crown, T.canopy, list.length, put);
    for (const [x, z] of list) { K.rounds.push({ x, z, r: 0.36 }); keep.push({ x, z, r: 1.5 }); }
    roadPlate(P0 + 8, HALF + 2.3, 'Welcome to Sialkot', GREEN);
  }
  { // The clock tower at the square.
    const g = stand(at(1412), -22); const b = bag();
    b.cyl(T.concrete, 7.5, 7.8, 0.5, 0, 0.25, 0, 28); b.cyl(T.grass, 6.4, 6.4, 0.2, 0, 0.55, 0, 28);
    b.box(T.marble, 5.2, 4, 5.2, 0, 2.4, 0); b.tbox(T.brick, 3.6, 12, 3.6, 0, 10.4, 0); b.box(T.marble, 4.4, 0.5, 4.4, 0, 16.5, 0);
    b.box(T.marble, 4.2, 3.8, 4.2, 0, 18.6, 0); b.box(T.marble, 4.8, 0.4, 4.8, 0, 20.7, 0);
    for (const [x, z] of [[-1.9, -1.9], [1.9, -1.9], [-1.9, 1.9], [1.9, 1.9]]) { b.cyl(T.marble, 0.2, 0.2, 2.2, x, 22, z, 8); b.dome(T.marble, 0.5, x, 23.1, z, 1.1, 8); }
    b.cyl(T.marble, 1.5, 1.7, 1.4, 0, 21.6, 0, 8); b.dome(T.green, 1.7, 0, 22.3, 0, 1.15, 16); b.cyl(T.gold, 0.06, 0.06, 1.6, 0, 25, 0, 5);
    for (let i = 0; i < 4; i++) b.box(M.window, 0.9, 2.4, 0.1, Math.sin(i * 1.5708) * 1.82, 9, Math.cos(i * 1.5708) * 1.82, i * 1.5708);
    b.build(g);
    const dial = paint(256, 256, (x) => {
      x.fillStyle = '#fbf6ee'; x.beginPath(); x.arc(128, 128, 122, 0, 6.3); x.fill(); x.strokeStyle = '#1b1438'; x.lineWidth = 10; x.stroke();
      for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; x.lineWidth = i % 3 ? 5 : 11; x.beginPath(); x.moveTo(128 + Math.sin(a) * 98, 128 - Math.cos(a) * 98); x.lineTo(128 + Math.sin(a) * 114, 128 - Math.cos(a) * 114); x.stroke(); }
      x.lineCap = 'round'; x.lineWidth = 12; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 - 52, 128 - 34); x.stroke(); x.lineWidth = 8; x.beginPath(); x.moveTo(128, 128); x.lineTo(128 + 74, 128 - 44); x.stroke();
    });
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(1.6, 28), bas('#f4eee6', '#fff4d6', { map: dial })); m.position.set(Math.sin(i * 1.5708) * 2.12, 18.6, Math.cos(i * 1.5708) * 2.12); m.rotation.y = i * 1.5708; g.add(m); }
    pin(g, 0, 0, 7.4); claim(g, 9);
  }
  { // The bazaar: what the city makes and sells.
    const g = stand(at(1396), 17.5); const b = bag();
    const shops = [['Sports Goods', '#d8232a', '#fff1dc'], ['Chai and Paratha', '#ffd23f', '#1b1438'], ['Cricket Bats', '#1e8f6a', '#fff1dc'], ['Surgical Instruments', '#2f6fde', '#fff1dc'], ['Mobile Repair', '#ff7a1a', '#1b1438']];
    const walls = [T.white, T.sandWall, T.white, T.sandWall, T.white];
    shops.forEach(([name, bg, fg], i) => {
      const x = (i - 2) * 5.7; const tall = i % 2 === 0;
      b.box(walls[i], 5.5, tall ? 7.6 : 4.6, 6, x, tall ? 2.8 : 1.3, 0); b.box(M.dark, 4.6, 2.7, 0.2, x, 1.35, 3.02); b.box(T.concrete, 5.7, 0.2, 6.2, x, tall ? 6.7 : 3.7, 0);
      b.box(i % 2 ? M.coral : M.teal, 5.4, 0.12, 1.8, x, 3.1, 3.8, 0, 0.3);
      if (tall) { b.box(M.window, 1.3, 1.5, 0.12, x - 1.3, 5.2, 3.02); b.box(M.window, 1.3, 1.5, 0.12, x + 1.3, 5.2, 3.02); b.cyl(T.navy, 0.8, 0.8, 1.4, x + 1.2, 7.5, -1.4, 12); }
      face(g, plate(name, bg, fg, 512, 110), 5, 1, x, 3.9 + (tall ? 0 : 0.3), 3.14 + (tall ? 0 : 0.5));
    });
    for (let i = 0; i < 5; i++) b.ball(T.white, 0.26, -12.6 + (i % 3) * 0.56, 0.3 + Math.floor(i / 3) * 0.5, 3.8 + (i % 2) * 0.3, 1, 1, 1, 8); // Footballs out front.
    b.box(T.wood, 1.6, 0.9, 0.8, -11.6, 0.45, 4.2); for (let i = 0; i < 5; i++) b.box(T.wood, 0.14, 1.1, 0.06, 0.4 - i * 0.28, 0.62, 3.6, 0, -0.2);
    b.cyl(M.metal, 0.3, 0.3, 0.5, -5.6, 1.05, 4, 10); b.box(T.wood, 1.2, 0.8, 0.8, -5.6, 0.4, 4);
    b.beam(T.black, -14.2, 4.6, 5, 14.2, 4.6, 5, 0.03); const tints = [M.coral, M.amber, T.green, M.teal];
    for (let i = 0; i < 22; i++) b.cone(tints[i % 4], 0.22, 0.5, -13.6 + i * 1.3, 4.3, 5, 3, 0, Math.PI);
    for (const x of [-14.2, 14.2]) b.cyl(M.dark, 0.07, 0.07, 4.7, x, 2.35, 5, 6);
    b.build(g); solid(g, 28.6, 6); pin(g, -14.2, 5, 0.2); pin(g, 14.2, 5, 0.2); claim(g, 17);
  }
  { // A brick kiln out in the fields, with its chimney smoking.
    const g = stand(at(1392), -62); const b = bag();
    b.cyl(T.brick, 11, 15, 3.4, 0, 1.2, 0, 4, Math.PI / 4); b.cyl(T.brick, 1.1, 1.9, 30, 0, 15, 0, 12); b.cyl(T.black, 1.2, 1.2, 0.6, 0, 30.2, 0, 12);
    for (let i = 0; i < 6; i++) b.box(T.brick, 2.4, 1.2 + (i % 3) * 0.5, 1.6, -13 + i * 2.6, 0.5, 14);
    b.build(g, false); claim(g, 18);
    const top = out(g, 0, 31, 0); const mat = bas('#d9d0c8', '#55528e', { transparent: true, opacity: 0.5, depthWrite: false });
    const smoke = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), mat, 7); smoke.frustumCulled = false; scene.add(smoke);
    anim.push((time) => {
      for (let i = 0; i < 7; i++) { const k = (time * 0.07 + i / 7) % 1; K.dummy.position.set(top.x + k * 14, top.y + k * 16, top.z + Math.sin(k * 5 + i) * 1.6); K.dummy.rotation.set(0, 0, 0); K.dummy.scale.setScalar((0.9 + k * 3.4) * Math.sin(k * Math.PI)); K.dummy.updateMatrix(); smoke.setMatrixAt(i, K.dummy.matrix); }
      smoke.instanceMatrix.needsUpdate = true;
    });
  }
  { // Patronecs: an office in a plaza, beside the kind of homes its websites sold.
    const g = K.facing(new THREE.Group(), K.place.house, spot(PLAN.patronecs, LANE)); const b = bag();
    b.box(T.concrete, 36, 0.5, 18, 7, -0.22, 2);
    b.box(T.white, 12, 8.4, 8, 0, 3.2, 0); b.tbox(T.brick, 12.2, 0.9, 8.2, 0, 3.7, 0); b.box(T.concrete, 12.6, 0.3, 8.6, 0, 7.5, 0);
    b.box(M.glass, 8, 2.7, 0.2, -1.4, 1.5, 4.02); b.box(M.dark, 1.5, 2.7, 0.24, 4.4, 1.35, 4.02); b.box(M.window, 9.6, 1.7, 0.16, 0, 5.6, 4.02);
    b.box(T.concrete, 12.4, 0.2, 1.6, 0, 4.2, 4.8); for (let i = 0; i < 9; i++) b.box(M.dark, 0.06, 0.9, 0.06, -6 + i * 1.5, 4.75, 5.5); b.box(M.dark, 12.4, 0.07, 0.07, 0, 5.2, 5.5);
    b.cyl(T.navy, 1, 1, 1.7, 3.8, 8.5, -2, 14); b.box(T.concrete, 1.3, 0.8, 1, -3.6, 8, -2);
    b.box(M.dark, 8.4, 1.9, 0.3, 0, 9, 3.4);
    // Three homes for sale, and one still going up.
    const roofs = [M.coral, T.green, M.amber];
    for (let i = 0; i < 3; i++) {
      const x = 11.5 + i * 7.2;
      b.box(T.sandWall, 5.4, 3.6, 5.4, x, 1.6, -0.5); b.box(T.wood, 1, 2, 0.1, x - 1, 1, 2.22); b.box(M.window, 1.3, 1.1, 0.1, x + 1.2, 2, 2.22);
      const s = new THREE.Shape(); s.moveTo(-3.1, 0); s.lineTo(3.1, 0); s.lineTo(0, 2); s.closePath();
      const roof = new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: false }); roof.translate(0, 0, -3); b.add(roofs[i], roof, x, 3.4, -0.5);
      b.box(T.grass, 6.4, 0.1, 3, x, 0.08, 4.2); for (const sx of [-3.2, 3.2]) b.box(T.white, 0.12, 0.6, 0.12, x + sx, 0.3, 5.7);
      b.box(M.metal, 0.08, 1.6, 0.08, x - 2.4, 0.8, 5.2);
    }
    for (const [w, d, x, z] of [[5.4, 0.3, 33.4, 2], [5.4, 0.3, 33.4, -3], [0.3, 5.3, 30.85, -0.5], [0.3, 5.3, 35.95, -0.5]]) b.tbox(T.brick, w, 2.4, d, x, 1, z);
    for (const x of [30.4, 36.4]) for (const z of [2.6, -3.6]) b.cyl(T.wood, 0.06, 0.06, 4.4, x, 2.2, z, 5);
    b.box(T.wood, 6.4, 0.08, 0.6, 33.4, 3, 2.6); b.cone(T.sandWall, 1.4, 1.1, 29, 0.5, 5, 10); for (let i = 0; i < 4; i++) b.tbox(T.brick, 1.2, 0.5, 0.6, 37.4, 0.25 + i * 0.5, 4);
    b.build(g);
    face(g, nameplate('Patronecs', C.AMBER, C.INDIGO), 8.1, 1.6, 0, 9, 3.57);
    ['For sale', 'Sold', 'For sale'].forEach((t, i) => face(g, plate(t, i === 1 ? '#d8232a' : '#fff1dc', i === 1 ? '#fff1dc' : '#1b1438', 256, 128), 1.5, 0.75, 9.1 + i * 7.2, 1.5, 5.24, 0, true));
    solid(g, 12, 8); for (let i = 0; i < 3; i++) solid(g, 5.4, 5.4, 11.5 + i * 7.2, -0.5); solid(g, 5.6, 5.4, 33.4, -0.5); pin(g, 29, 5, 1.3); claim(g, 12);
    keep.push({ x: out(g, 22, 0, 0).x, z: out(g, 22, 0, 0).z, r: 18 });
    door('patronecs', g, 4.4, 6.2);
  }
  { // The football: most of the world's hand-stitched footballs come from this city.
    const g = stand(at(1486), -17.5); const b = bag();
    b.cyl(T.concrete, 3.4, 3.8, 1, 0, 0.5, 0, 20); b.cyl(T.marble, 1.2, 1.6, 2.6, 0, 2.2, 0, 12);
    b.build(g);
    const geo = new THREE.IcosahedronGeometry(3.2, 4); const pos = geo.attributes.position; const col = new Float32Array(pos.count * 3);
    const t = (1 + Math.sqrt(5)) / 2; const poles = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map((v) => new THREE.Vector3(...v).normalize());
    const c = new THREE.Vector3();
    for (let i = 0; i < pos.count; i += 3) {
      c.set(0, 0, 0); for (let k = 0; k < 3; k++) c.add(new THREE.Vector3().fromBufferAttribute(pos, i + k)); c.normalize();
      const dark = poles.some((p) => p.angleTo(c) < 0.36); const v = dark ? 0.06 : 0.97;
      for (let k = 0; k < 3; k++) { col[(i + k) * 3] = v; col[(i + k) * 3 + 1] = v; col[(i + k) * 3 + 2] = v * (dark ? 1.4 : 0.97); }
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const ball = new THREE.Mesh(geo, std('#ffffff', '#9a9cde', { vertexColors: true, roughness: 0.45 })); ball.position.y = 6.6; ball.castShadow = !lowPower; g.add(ball);
    anim.push((time) => { ball.rotation.set(0.4, time * 0.25, 0); });
    face(g, plate('Made in Sialkot', C.INDIGO, C.CREAM, 512, 128), 3, 0.75, 0, 1.6, 3.5, 0, true);
    pin(g, 0, 0, 3.7); claim(g, 5);
  }
  { // The University of Sialkot: a brick block with a white colonnade, a domed tower, a lawn and a gate.
    const g = K.facing(new THREE.Group(), K.place.campus, spot(PLAN.edu, LANE)); const b = bag();
    b.box(T.grass, 46, 0.4, 20, 0, -0.1, 11); b.box(T.concrete, 4, 0.44, 20, 0, -0.1, 11); b.box(T.concrete, 48, 0.5, 14, 0, -0.2, -3);
    b.tbox(T.brick, 36, 13, 10, 0, 5.4, -2); for (const y of [4.2, 8.2, 11.8]) b.box(T.marble, 36.2, 0.4, 10.2, 0, y, -2);
    for (let i = 0; i < 12; i++) { const x = -16.5 + i * 3; if (Math.abs(x) < 3) continue; b.box(T.marble, 0.5, 4, 0.5, x, 2, 3.4); b.box(M.dark, 1.9, 3.2, 0.2, x + 1.5 > 16.6 ? x - 1.5 : x + 1.5, 1.7, 3.02); }
    b.box(T.marble, 36.2, 0.5, 1.2, 0, 4.1, 3.4);
    for (const y of [6.2, 10]) for (let i = 0; i < 11; i++) { const x = -15 + i * 3; if (Math.abs(x) < 3.6) continue; b.box(M.window, 1.5, 1.8, 0.16, x, y, 3.02); b.box(T.marble, 1.8, 0.2, 0.3, x, y - 1.05, 3.06); }
    b.tbox(T.brick, 7, 18, 7, 0, 8.4, -0.4); b.box(T.marble, 7.4, 0.6, 7.4, 0, 17.6, -0.4); b.cyl(T.marble, 2.9, 3.1, 1.6, 0, 18.7, -0.4, 12); b.dome(T.marble, 3, 0, 19.5, -0.4, 1.1, 22); b.cyl(T.gold, 0.08, 0.08, 2, 0, 23.6, -0.4, 5);
    b.box(M.dark, 2.6, 4, 0.3, 0, 2, 3.14); b.box(T.marble, 3.6, 0.6, 0.6, 0, 4.4, 3.2); b.box(M.window, 2, 2.6, 0.2, 0, 9, 3.12);
    for (const s of [-1, 1]) { b.tbox(T.brick, 8, 9, 12, s * 22.4, 3.6, 0); b.box(T.marble, 8.2, 0.4, 12.2, s * 22.4, 8, 0); for (let i = 0; i < 2; i++) b.box(M.window, 1.5, 1.8, 0.16, s * 22.4 - 1.6 + i * 3.2, 5.6, 6.02); }
    // The gate on the road.
    for (const x of [-7, 7]) { b.tbox(T.brick, 2.2, 7, 2.2, x, 3.5, 19); b.box(T.marble, 2.6, 0.5, 2.6, x, 7.2, 19); b.dome(T.marble, 0.9, x, 7.45, 19, 1.1, 10); }
    b.box(T.marble, 16.4, 1.9, 1.4, 0, 6.2, 19);
    for (const [x, z] of [[-13, 9], [13, 9]]) { b.box(T.wood, 2.4, 0.14, 0.7, x, 0.6, z); b.box(M.dark, 0.14, 0.5, 0.6, x - 1, 0.3, z); b.box(M.dark, 0.14, 0.5, 0.6, x + 1, 0.3, z); }
    b.cyl(M.metal, 0.1, 0.14, 13, 15, 6.5, 15, 8); b.box(M.wall, 1.8, 1.6, 1.8, -12, 0.8, 16);
    for (const x of [-18, -6, 6, 18]) b.ball(T.canopy, 1.3, x, 1.2, 4.6, 1, 0.9, 1, 7);
    b.build(g);
    for (const s of [1, -1]) face(g, nameplate('University of Sialkot', C.INDIGO, C.CREAM), 12, 1.5, 0, 6.2, 19 + s * 0.72, s > 0 ? 0 : Math.PI);
    flag(g, flagTex.pk, 4.2, 2.8, 15.1, 11.4, 15, 0.4);
    const medal = new THREE.Group(); medal.position.set(-12, 3.3, 16); g.add(medal); spinners.push(medal);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 0.22, 40), M.metal); disc.rotation.x = Math.PI / 2; disc.castShadow = !lowPower; medal.add(disc);
    const mface = paint(256, 256, (x, w, h) => {
      x.fillStyle = '#e9e6f2'; x.beginPath(); x.arc(w / 2, h / 2, w / 2, 0, Math.PI * 2); x.fill();
      x.fillStyle = C.INDIGO; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 112px ${FONT}`; x.fillText('2nd', w / 2, h / 2 - 16); x.font = `600 34px ${FONT}`; x.fillText('3.7 CGPA', w / 2, h / 2 + 62);
    });
    for (const s of [1, -1]) { const f = new THREE.Mesh(new THREE.CircleGeometry(1.36, 40), bas('#f4eee6', '#c9c2dc', { map: mface })); f.position.z = s * 0.12; if (s < 0) f.rotation.y = Math.PI; medal.add(f); }
    solid(g, 36, 10, 0, -2); solid(g, 7, 7, 0, -0.4); solid(g, 8, 12, -22.4, 0); solid(g, 8, 12, 22.4, 0); pin(g, -7, 19, 1.5); pin(g, 7, 19, 1.5); pin(g, 15, 15, 0.3); pin(g, -12, 16, 1.2); claim(g, 30);
    door('edu', g, 0, 6);
  }
  { // A mosque in the Mughal manner: three marble domes and four minarets.
    const g = stand(at(1578), -50); const b = bag();
    b.box(T.concrete, 30, 0.8, 22, 0, 0, 3); b.tbox(T.brick, 24, 8.4, 12, 0, 4, 0); b.box(T.marble, 24.3, 0.5, 12.3, 0, 8.3, 0);
    b.box(T.marble, 7.4, 11, 1.2, 0, 5.3, 6); b.box(M.dark, 4, 7.4, 0.3, 0, 3.7, 6.56); b.dome(M.dark, 2, 0, 7.3, 6.5, 1.2, 14);
    for (const x of [-8, 8]) { b.box(T.marble, 4.2, 6.6, 0.4, x, 3.5, 6.02); b.box(M.dark, 2.6, 4.6, 0.2, x, 2.6, 6.2); }
    for (const [x, r] of [[0, 4.2], [-8, 3], [8, 3]]) { b.cyl(T.marble, r * 0.96, r, 1.6, x, 9.2, -0.5, 18); b.dome(T.marble, r, x, 10, -0.5, 1.2, 22); b.cyl(T.gold, 0.07, 0.07, 1.8, x, 10 + r * 1.2 + 0.8, -0.5, 5); }
    for (const [x, z] of [[-12.8, -6.6], [12.8, -6.6], [-12.8, 6.6], [12.8, 6.6]]) {
      b.cyl(T.brick, 0.9, 1.1, 17, x, 8.5, z, 8); for (const y of [6, 11, 16]) b.cyl(T.marble, 1.2, 1.2, 0.36, x, y, z, 8);
      b.cyl(T.marble, 0.12, 0.12, 1.8, x, 17.9, z, 6); b.dome(T.marble, 1.1, x, 18.7, z, 1.2, 10); b.cyl(T.gold, 0.05, 0.05, 1.1, x, 20.5, z, 5);
    }
    b.build(g, false); claim(g, 20);
  }
  { // A tractor and its trolley in the wheat.
    const g = stand(at(1474), 44); g.rotation.y += 1.1; const b = bag();
    b.box(T.red, 1.1, 0.9, 2.4, 0, 1.3, 0.4); b.box(T.red, 1.3, 0.8, 1, 0, 1.9, -0.8); b.box(T.black, 1.5, 0.1, 1.4, 0, 2.9, -0.8); for (const x of [-0.7, 0.7]) b.cyl(T.black, 0.04, 0.04, 1, x, 2.4, -0.2, 5);
    b.cyl(T.black, 0.06, 0.06, 1.3, 0.4, 2.3, 1.2, 6);
    for (const x of [-0.85, 0.85]) { b.cyl(M.tyre, 0.85, 0.85, 0.4, x, 0.85, -0.8, 14, 0, 0, Math.PI / 2); b.cyl(M.tyre, 0.45, 0.45, 0.26, x * 0.8, 0.45, 1.4, 12, 0, 0, Math.PI / 2); }
    b.box(T.navy, 2.2, 0.9, 3.6, 0, 1.2, -4.4); b.box(T.crop, 2, 0.6, 3.4, 0, 1.9, -4.4); for (const x of [-1, 1]) b.cyl(M.tyre, 0.5, 0.5, 0.3, x, 0.5, -4.6, 12, 0, 0, Math.PI / 2);
    b.build(g); claim(g, 6);
  }
  { // Fields: plots of wheat and of young green crop.
    const tuft = new THREE.ConeGeometry(0.42, 1.1, 5); tuft.translate(0, 0.5, 0);
    const r = rng(27); const gold = []; const green = [];
    for (let k = 0, tries = 0; k < (lowPower ? 6 : 16) && tries < 200; tries++) {
      const d = lerp(P0 + 10, END - 20, r()); const side = (r() > 0.5 ? 1 : -1) * (24 + r() * 60); const p = spot(d, side); const yaw = yawAt(d);
      if (!free(p.x, p.z, 16) || height(p.x, p.z) < 0.02) continue;
      const list = k % 3 === 2 ? green : gold; const cs = Math.cos(yaw); const sn = Math.sin(yaw);
      for (let i = -5; i <= 5; i++) for (let j = -6; j <= 6; j++) { const lx = i * 1.9; const lz = j * 1.5; list.push([p.x + lx * cs + lz * sn, p.z - lx * sn + lz * cs, 0.8 + r() * 0.5]); }
      keep.push({ x: p.x, z: p.z, r: 13 }); k++;
    }
    const put = (list) => (o, i) => { const [x, z, s] = list[i]; o.position.set(x, Math.max(0, height(x, z)), z); o.scale.set(1, s, 1); };
    if (gold.length) instanced(tuft, T.crop, gold.length, put(gold), false);
    if (green.length) instanced(tuft, T.canopy, green.length, put(green), false);
  }
  { // At the pit stop: a painted truck and a tea stall.
    const t = truck(); const p = spot(PLAN.tools - 6, 31); t.position.set(p.x, 0, p.z); t.rotation.y = yawAt(PLAN.tools) + 2.3; scene.add(cast(t)); t.updateMatrixWorld(true);
    solid(t, 2.5, 7.2); keep.push({ x: p.x, z: p.z, r: 5 });
    const g = stand(PLAN.tools + 34, 16); const b = bag();
    b.box(T.wood, 4, 0.2, 3, 0, 2.7, 0, 0, 0.12); for (const [x, z] of [[-1.8, -1.3], [1.8, -1.3], [-1.8, 1.3], [1.8, 1.3]]) b.cyl(T.wood, 0.07, 0.07, 2.7, x, 1.35, z, 5);
    b.box(T.wood, 3, 0.9, 0.8, 0, 0.45, 0.6); b.cyl(M.metal, 0.26, 0.2, 0.4, -0.8, 1.1, 0.6, 10); b.cone(M.metal, 0.2, 0.3, -0.8, 1.45, 0.6, 8); for (let i = 0; i < 3; i++) b.cyl(T.white, 0.09, 0.07, 0.14, 0.2 + i * 0.3, 0.97, 0.6, 8);
    for (const x of [-4.2, 4.4]) { b.box(T.wood, 2, 0.1, 1, x, 0.5, 2.6); b.box(T.cloth, 1.84, 0.06, 0.84, x, 0.53, 2.6); for (const [lx, lz] of [[-0.9, -0.4], [0.9, -0.4], [-0.9, 0.4], [0.9, 0.4]]) b.cyl(T.wood, 0.05, 0.05, 0.5, x + lx, 0.25, 2.6 + lz, 5); }
    b.build(g); solid(g, 4, 3); pin(g, -4.2, 2.6, 0.9); pin(g, 4.4, 2.6, 0.9); claim(g, 7);
    face(g, plate('Chai', '#ffd23f', '#1b1438', 256, 110), 1.6, 0.7, 0, 3.3, 1.6);
  }
  { // The flag over the end of the road.
    const g = stand(END + 4, -23); const b = bag();
    b.cyl(M.metal, 0.18, 0.26, 24, 0, 12, 0, 8); b.cyl(T.concrete, 1.4, 1.7, 0.8, 0, 0.4, 0, 12); b.ball(T.gold, 0.36, 0, 24.2, 0);
    b.build(g); flag(g, flagTex.pk, 7.5, 5, 0.2, 21, 0, 0.6); pin(g, 0, 0, 1.5); claim(g, 4);
  }

  /* Local traffic ---------------------------------------------------------------------------- */
  const vehicles = [];
  {
    const coat = (color) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
    vehicles.push({ car: buildCar(coat('#f4efe6'), true), lo: at(940), hi: b1 + 10, v: 15 });
    if (!lowPower) vehicles.push({ car: buildCar(coat('#c9a25e'), true), lo: at(940), hi: b1 + 10, v: 12.5 });
    vehicles.push({ car: cast(rickshaw()), lo: P0, hi: END - 38, v: 8.5 });
    if (!lowPower) vehicles.push({ car: cast(rickshaw(T.navy)), lo: P0, hi: END - 38, v: 9.5 });
    vehicles.push({ car: cast(truck()), lo: P0, hi: END - 38, v: 10.5 });
  }

  return { update: (time) => { for (const f of anim) f(time); }, vehicles };
}
