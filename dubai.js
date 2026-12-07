// Dubai: where the drive starts. Downtown behind the start line, the creek and the old town, the two workplaces,
// the towers and the metro along the highway, and the wheel out at sea.

export function buildDubai(K, kit) {
  const { THREE, scene, M, C, FONT, paint, fit, spot, frame, mkFrame, at, PLAN, D0, CREEK, roadY, HALF, LANE, ribbon, pin, solid, keep, block, rng, lowPower,
    buildCar, starGeo, gold, drawStar, spinners, nameplate, height, lerp, smooth, bas } = K;
  const { bag, T, stand, yawAt, out, face, roadPlate, flagTex, flag, door, tower, van, plate } = kit;
  const F = mkFrame();
  const anim = [];
  const claim = (g, r) => keep.push({ x: g.position.x, z: g.position.z, r });
  const cast = (o) => { o.traverse((m) => { if (m.isMesh) m.castShadow = !lowPower; }); return o; };

  /* Downtown, behind the start line ------------------------------------------ */
  {
    const g = new THREE.Group(); scene.add(g); const b = bag();
    const H = 124; const x0 = 158; const z0 = 214; const n = 13; const lvl = (H * 0.72) / n; const tops = [6, 9, 12];
    for (let i = 0; i < n; i++) { // The spire: three wings that step back as it climbs.
      const r = lerp(10, 3.2, i / (n - 1)); const y = i * lvl + lvl / 2;
      b.tcyl(T.glass, r * 0.62, r * 0.66, lvl, x0, y, z0, 6);
      for (let k = 0; k < 3; k++) if (i < tops[k]) { const a = k * 2.094 + 0.5; b.tcyl(T.glass, r * 0.5, r * 0.54, lvl, x0 + Math.cos(a) * r * 0.78, y, z0 + Math.sin(a) * r * 0.78, 6); }
    }
    b.cyl(T.silver, 0.9, 2.3, H * 0.16, x0, H * 0.8, z0, 6); b.cone(T.silver, 0.9, H * 0.12, x0, H * 0.94, z0, 6); b.ball(T.redLight, 0.7, x0, H + 0.4, z0, 1, 1, 1, 6);
    const r = rng(52); const spots = [];
    for (let i = 0, tries = 0; i < (lowPower ? 10 : 22) && tries < 300; tries++) {
      const a = r() * 6.28; const q = 24 + r() * 70; const x = x0 + Math.cos(a) * q; const z = z0 + Math.sin(a) * q * 0.62; const w = 8 + r() * 7;
      if (spots.some((s) => Math.hypot(s[0] - x, s[1] - z) < 15)) continue;
      spots.push([x, z]); tower(b, Math.floor(r() * 6), [T.glass, T.violet, T.stone][i % 3], x, z, w, 20 + r() * 44, w, r() * 3, r); i++;
    }
    b.build(g, false);
  }
  { // A mosque by the start: one dome and two minarets.
    const g = stand(D0 - 64, 40); const b = bag();
    b.box(T.sandWall, 20, 7, 14, 0, 2.5, 0); b.box(T.sandWall, 21, 0.5, 15, 0, 6.2, 0);
    b.cyl(T.sandWall, 5.6, 5.6, 2.2, 0, 7.5, 0, 22); b.dome(T.sandWall, 5.4, 0, 8.6, 0, 1.05, 24); b.cyl(T.gold, 0.08, 0.08, 2, 0, 15.2, 0, 5); b.torus(T.gold, 0.5, 0.08, 0, 16.5, 0);
    for (const [x, z] of [[-7.6, -4.6], [7.6, -4.6], [-7.6, 4.6], [7.6, 4.6]]) b.dome(T.sandWall, 1.9, x, 6.4, z);
    for (const x of [-11.6, 11.6]) {
      b.cyl(T.sandWall, 1.1, 1.3, 17, x, 7.5, 6, 10); b.cyl(T.sandWall, 1.8, 1.5, 0.5, x, 13.2, 6, 10); b.cyl(T.sandWall, 0.8, 0.9, 5, x, 18.5, 6, 10);
      b.cyl(T.sandWall, 1.3, 1.1, 0.4, x, 21.1, 6, 10); b.cone(T.sandWall, 1, 2.8, x, 22.7, 6, 10); b.cyl(T.gold, 0.06, 0.06, 1.2, x, 24.6, 6, 5);
    }
    b.box(M.dark, 4, 4.8, 0.3, 0, 2.4, 7.05); b.box(T.sandWall, 5.2, 0.5, 0.6, 0, 5, 7.1);
    for (const x of [-7.2, -4.4, 4.4, 7.2]) b.box(M.window, 1.3, 2.8, 0.2, x, 2.9, 7.02);
    b.build(g); solid(g, 20, 14); pin(g, -11.6, 6, 1.4); pin(g, 11.6, 6, 1.4); claim(g, 16);
  }
  { // The flag.
    const g = stand(D0 - 30, 26); const b = bag();
    b.cyl(M.metal, 0.2, 0.3, 30, 0, 15, 0, 8); b.cyl(T.concrete, 1.6, 1.9, 0.8, 0, 0.4, 0, 12); b.ball(T.gold, 0.4, 0, 30.2, 0);
    b.build(g); flag(g, flagTex.uae, 10, 5, 0.2, 27, 0, -0.5); pin(g, 0, 0, 1.6); claim(g, 4);
  }
  { // The sail-shaped hotel on its own island.
    const g = new THREE.Group(); g.position.set(-152, 0, spot(PLAN.about).z + 24); scene.add(g); const b = bag();
    const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0, 60); s.bezierCurveTo(11, 58, 24, 36, 26, 0); s.closePath();
    const body = new THREE.ExtrudeGeometry(s, { depth: 9, bevelEnabled: false, curveSegments: 22 }); body.translate(-13, 0, -4.5); b.add(T.white, body, 0, 0.4, 0);
    const pane = new THREE.ExtrudeGeometry(s, { depth: 5.6, bevelEnabled: false, curveSegments: 22 }); pane.translate(-13, 0, -2.8); pane.scale(1.02, 0.985, 1); b.add(T.glass, kit.tile(pane, 0.12, 0.12), 0.1, 0.4, 0);
    b.cyl(T.white, 0.3, 0.5, 76, -13.6, 38, 0, 8); b.cyl(T.white, 3.6, 3.6, 0.4, 2, 49, 6.4, 20); b.box(T.white, 0.5, 0.5, 5, 2, 48.6, 4.4);
    for (let i = 0; i < 3; i++) for (const z of [-4.62, 4.62]) { const y = 6 + i * 15; b.beam(T.white, -12.5, y, z, 4 - i * 4.4, y + 15, z, 0.5); b.beam(T.white, 4 - i * 2.8, y, z, -12.5, y + 15, z, 0.5); }
    b.cyl(M.shoulder, 18, 20, 2.6, 0, -0.9, 0, 26); b.box(T.concrete, 64, 0.5, 2.6, 46, 0.25, 0); b.ball(T.redLight, 0.6, -13.6, 76.4, 0, 1, 1, 1, 6);
    b.build(g, false);
  }
  { // The beach: parasols and sunbeds.
    const b = bag(); const r = rng(14); const tints = [M.coral, M.teal, M.amber, T.white];
    for (let i = 0; i < (lowPower ? 8 : 16); i++) {
      const x = -46 - r() * 16; const z = -6 - r() * 84; const y = Math.max(0.05, height(x, z));
      b.cyl(M.metal, 0.05, 0.05, 2.4, x, y + 1.2, z, 5); b.cone(tints[i % 4], 1.5, 0.6, x, y + 2.5, z, 10);
      b.box(T.white, 0.7, 0.16, 1.9, x + 1.1, y + 0.3, z + 0.3, r()); b.box(T.white, 0.7, 0.16, 1.9, x - 1.1, y + 0.3, z - 0.2, r());
      keep.push({ x, z, r: 2.4 });
    }
    b.build(scene);
  }
  { // The golden frame.
    const g = stand(PLAN.about, 62, 24); const b = bag();
    for (const x of [-11, 11]) b.tbox(T.gold, 4, 34, 4, x, 17, 0);
    b.tbox(T.gold, 26, 4, 4, 0, 36, 0); b.box(T.gold, 26, 1.6, 4, 0, 0.8, 0); b.box(M.window, 21.6, 1.2, 4.1, 0, 36, 0);
    b.build(g); solid(g, 26, 4); claim(g, 15);
  }

  /* The creek ------------------------------------------------------------------ */
  const mid = (CREEK[0] + CREEK[1]) / 2; const creekZ = spot(mid).z; const creekX = spot(mid).x;
  {
    const d0 = CREEK[0] - 6; const d1 = CREEK[1] + 6; const w = HALF + 2.9;
    const add = (geo) => { const m = new THREE.Mesh(geo, T.concrete); m.receiveShadow = !lowPower; scene.add(m); };
    add(ribbon(d0, d1, -w, w, -0.03));
    for (const s of [-1, 1]) { add(ribbon(d0, d1, s * w, s * w, -0.03, 2, -1)); add(ribbon(d0, d1, s * w, s * w, 0, 2, 0.95)); add(ribbon(d0, d1, s * (w - 0.3), s * w, 0.95)); }
    const b = bag();
    for (const zr of [124, 140, 156]) { const d = at(zr); const h = roadY(d) + 6; for (const s of [-5, 5]) { const p = spot(d, s); b.box(T.concrete, 1.4, h, 2.2, p.x, roadY(d) - 1 - h / 2, p.z); } }
    b.build(scene);

    const hull = (len, h, stern, bow) => { const s = new THREE.Shape(); s.moveTo(-len / 2, 0); s.lineTo(-len / 2 - 0.5, stern); s.lineTo(len * 0.28, h); s.quadraticCurveTo(len * 0.46, h * 1.1, len / 2 + 0.9, bow); s.lineTo(len * 0.3, 0); s.closePath(); return s; };
    const dhow = () => {
      const g = new THREE.Group(); const q = bag();
      const geo = new THREE.ExtrudeGeometry(hull(16, 2, 3.4, 3.2), { depth: 4.4, bevelEnabled: false }); geo.translate(0, 0, -2.2); q.add(T.wood, geo, 0, -0.5, 0);
      q.box(T.white, 4, 1.8, 3.4, -4.6, 3.2, 0); q.box(T.navy, 4.3, 0.2, 3.7, -4.6, 4.2, 0); q.box(M.window, 0.1, 0.7, 2.6, -2.58, 3.4, 0);
      q.cyl(T.wood, 0.14, 0.18, 8, 1.5, 5.4, 0, 6); q.beam(T.wood, -2.5, 5.4, 0, 6.5, 9.6, 0, 0.16);
      const tints = [T.carton, M.coral, M.teal, T.carton, M.amber, T.carton];
      for (let i = 0; i < 6; i++) q.box(tints[i], 1.1, 1, 1.1, 0.4 + (i % 3) * 1.3, 2.2 + Math.floor(i / 3), -0.8 + (i % 2) * 1.4);
      q.build(g); return g;
    };
    kit.dhow = dhow;
    const dhows = [[34, -15, 0.05], [56, -16, -0.04], [80, -15, 0.03], [-36, 15, 3.1]].map(([x, z, a], i) => {
      const g = dhow(); g.position.set(creekX + x, -1.5, creekZ + z); g.rotation.y = a; scene.add(g); return { g, i };
    });
    const abra = () => {
      const g = new THREE.Group(); const q = bag();
      const geo = new THREE.ExtrudeGeometry(hull(8, 0.9, 1.3, 1.5), { depth: 2.4, bevelEnabled: false }); geo.translate(0, 0, -1.2); q.add(T.wood, geo, 0, -0.3, 0);
      q.box(T.cloth, 5, 0.14, 2.7, -0.4, 2.5, 0); q.box(T.wood, 4, 0.3, 0.7, -0.4, 0.9, 0);
      for (const [x, z] of [[-2.6, -1.1], [-2.6, 1.1], [1.8, -1.1], [1.8, 1.1]]) q.cyl(T.wood, 0.05, 0.05, 1.8, x, 1.6, z, 5);
      q.box(M.lamp, 0.2, 0.2, 0.2, 2.2, 2.3, 0);
      q.build(g); scene.add(g); return g;
    };
    const abras = [abra(), abra(), abra()];
    anim.push((time) => {
      abras.forEach((g, i) => {
        const tri = Math.abs((((time * 0.016 + i * 0.37) % 1) * 2) - 1); const dir = ((time * 0.016 + i * 0.37) % 1) < 0.5 ? 1 : -1;
        g.position.set(creekX + lerp(-58, 132, tri), -1.3 + Math.sin(time * 1.6 + i) * 0.06, creekZ + (i - 1) * 6.5); g.rotation.y = dir > 0 ? Math.PI : 0;
      });
      for (const { g, i } of dhows) { g.position.y = -1.5 + Math.sin(time * 0.9 + i * 2) * 0.07; g.rotation.z = Math.sin(time * 0.7 + i) * 0.012; }
    });
    roadPlate(at(84), HALF + 2.6, 'Dubai Creek');
  }

  /* The old town: wind-tower houses on the far bank ------------------------------ */
  {
    const b = bag();
    const homes = [[170, 15.5, 8, 7, 4.6, 1], [171, 27, 7, 8, 5.4, 0], [173, 39, 9, 7, 4.4, 1], [172, 52, 8, 8, 5, 1], [186, 33, 8, 7, 4.8, 0], [187, 46, 9, 9, 5.6, 1], [185, 60, 7, 7, 4.4, 0], [188, 20, 7, 6.5, 4.2, 1],
      [174, -17, 8, 7, 4.8, 1], [187, -20, 7, 8, 4.4, 0], [176, -30, 8, 8, 5.2, 1], [190, -33, 7, 7, 4.6, 1]];
    for (const [zr, side, w, d, h, wind] of homes) {
      const dd = at(zr); const p = spot(dd, side); const yaw = yawAt(dd) + Math.sign(side) * Math.PI / 2;
      const cs = Math.cos(yaw); const sn = Math.sin(yaw); const o = (lx, lz) => [p.x + lx * cs + lz * sn, p.z - lx * sn + lz * cs];
      b.box(T.sandWall, w, h + 1, d, p.x, (h + 1) / 2 - 1, p.z, yaw); b.box(T.sandWall, w + 0.3, 0.5, d + 0.3, p.x, h + 0.1, p.z, yaw);
      { const [x, z] = o(-w * 0.2, d / 2 + 0.03); b.box(T.wood, 1.2, 2.2, 0.12, x, 1.1, z, yaw); }
      { const [x, z] = o(w * 0.22, d / 2 + 0.03); b.box(M.window, 0.9, 1.1, 0.1, x, 2.5, z, yaw); }
      for (let i = 0; i < 5; i++) { const [x, z] = o(-w / 2 + (i + 0.5) * (w / 5), d / 2 + 0.2); b.box(T.wood, 0.16, 0.16, 0.5, x, h - 0.5, z, yaw); }
      if (wind) { // The wind tower that cooled the house.
        const [x, z] = o(w * 0.2, -d * 0.16);
        b.box(T.sandWall, 2.3, 1.6, 2.3, x, h + 0.8, z, yaw); b.box(M.dark, 1.9, 2.3, 1.9, x, h + 2.7, z, yaw);
        b.box(T.sandWall, 0.24, 2.3, 2.3, x, h + 2.7, z, yaw); b.box(T.sandWall, 2.3, 2.3, 0.24, x, h + 2.7, z, yaw);
        b.box(T.sandWall, 2.6, 0.4, 2.6, x, h + 4, z, yaw);
        for (const [lx, lz] of [[-1.05, -1.05], [1.05, -1.05], [-1.05, 1.05], [1.05, 1.05]]) { const [cx, cz] = o(w * 0.2 + lx, -d * 0.16 + lz); b.box(T.sandWall, 0.3, 3.4, 0.3, cx, h + 2.9, cz, yaw); }
      }
      block(p.x, p.z, w, d, yaw); keep.push({ x: p.x, z: p.z, r: Math.max(w, d) * 0.72 });
    }
    b.build(scene);
  }

  /* White Sea Star General Trading ------------------------------------------------ */
  {
    const g = K.facing(new THREE.Group(), K.place.office, spot(PLAN.wss, LANE)); const b = bag();
    b.box(T.concrete, 30, 0.6, 22, -2, -0.26, 3);
    b.box(T.white, 18, 11.4, 9, 0, 4.7, -1); b.box(M.dark, 18.6, 0.4, 9.6, 0, 10.6, -1);
    for (let i = 0; i < 3; i++) b.box(M.window, 16.4, 1.7, 0.2, 0, 2.5 + i * 3.1, 3.52);
    for (let i = 0; i < 9; i++) b.box(T.navy, 0.22, 10, 0.5, -8.2 + i * 2.05, 5.2, 3.66);
    b.box(M.amber, 18.1, 0.3, 9.1, 0, 0.5, -1);
    b.box(M.glass, 6, 3.4, 2.4, 0, 1.75, 4.6); b.box(T.white, 7.6, 0.26, 3.6, 0, 3.7, 5); b.box(M.amber, 7.7, 0.1, 0.12, 0, 3.6, 6.8); b.box(M.dark, 2, 2.6, 0.1, 0, 1.35, 5.84);
    for (const x of [-3.4, 3.4]) { b.box(T.concrete, 1.3, 0.8, 1.3, x, 0.4, 6.6); b.ball(T.canopy, 0.8, x, 1.3, 6.6, 1, 1.1, 1, 7); }
    for (const [x, z] of [[-6, -2], [-2, -3], [3, -1.5]]) { b.box(T.concrete, 1.5, 1, 1.2, x, 11.3, z); b.cyl(T.black, 0.5, 0.5, 0.06, x, 11.84, z, 12); } // Air conditioning on the roof.
    b.cyl(T.white, 1, 1, 1.8, 6.6, 11.7, -3.4, 14); b.cone(T.silver, 1.1, 0.6, -7, 12.2, 1.6, 14, 0, -2.2); b.cyl(M.metal, 0.06, 0.06, 5, 7.6, 13.3, 1, 5); b.ball(T.redLight, 0.18, 7.6, 15.9, 1, 1, 1, 1, 6);
    b.box(M.dark, 12.6, 2.6, 0.3, 0, 12.4, 3.1); b.box(M.metal, 0.2, 1.2, 0.2, -5.4, 11.4, 2.9); b.box(M.metal, 0.2, 1.2, 0.2, 5.4, 11.4, 2.9);
    // The loading dock: this is a trading company.
    b.box(T.concrete, 5.4, 1.1, 7, -11.7, 0.55, -1); b.box(M.dark, 0.2, 3.2, 4, -9.06, 2.8, -1); b.box(T.white, 5.6, 0.2, 7.4, -11.7, 4.6, -1);
    for (const [x, z] of [[-13.4, -3.6], [-13.4, 1.6], [-10, -3.6], [-10, 1.6]]) b.box(M.metal, 0.16, 3.4, 0.16, x, 2.8, z);
    const r = rng(6);
    for (let i = 0; i < 12; i++) b.box(i % 4 === 3 ? T.white : T.carton, 0.9, 0.8, 0.9, -13 + (i % 3) * 0.96, 1.5 + Math.floor(i / 6) * 0.82, -3 + (Math.floor(i / 3) % 2) * 1.1, r() * 0.2);
    for (let i = 0; i < 5; i++) b.box(T.carton, 1, 0.8, 1, -6.2 - (i % 3) * 1.1, 0.4 + Math.floor(i / 3) * 0.82, 6.4, r() * 0.3);
    b.box(T.wood, 3.4, 0.16, 1.2, -6.9, 0.08, 6.4);
    // A forklift.
    b.box(M.amber, 1.2, 0.9, 1.9, -11, 0.85, 7.4); b.box(T.black, 1.1, 1.3, 0.1, -11, 1.9, 6.6); b.box(T.black, 1.1, 0.1, 1.3, -11, 2.6, 7.1);
    for (const x of [-11.4, -10.6]) { b.box(M.metal, 0.1, 2.6, 0.1, x, 1.5, 8.4); b.box(M.metal, 0.12, 0.08, 1.2, x, 0.4, 9); }
    for (const [x, z] of [[-11.6, 6.9], [-10.4, 6.9], [-11.6, 8], [-10.4, 8]]) b.cyl(M.tyre, 0.34, 0.34, 0.24, x, 0.34, z, 10, 0, 0, Math.PI / 2);
    for (const x of [4, 7, 10, 13]) b.box(M.line, 0.12, 0.02, 4.4, x, 0.06, 9); // Parking bays.
    b.build(g);
    face(g, paint(1024, 192, (x, w, h) => {
      x.fillStyle = C.INDIGO; x.fillRect(0, 0, w, h); x.fillStyle = '#ffc24a'; drawStar(x, 104, h / 2, 62);
      x.fillStyle = C.CREAM; x.textBaseline = 'middle'; fit(x, 'White Sea Star', w - 250, 128); x.fillText('White Sea Star', 196, h / 2 + 6);
    }), 12.2, 2.3, 0, 12.4, 3.27);
    face(g, plate('General Trading LLC', C.CREAM, C.INDIGO, 512, 96), 5.6, 1, 0, 4.4, 5.86);
    const v = van(); v.position.set(-13.4, 0, 7.6); v.rotation.y = 0.2; g.add(cast(v));
    const starOn = paint(128, 128, (x) => { x.fillStyle = '#ffc24a'; drawStar(x, 64, 64, 52); });
    face(v, starOn, 1, 1, 0.96, 1.7, -0.8, Math.PI / 2); face(v, starOn, 1, 1, -0.96, 1.7, -0.8, -Math.PI / 2);
    const c = buildCar(M.paintB); c.position.set(8.5, 0, 9); g.add(c);
    b.cyl(M.metal, 0.12, 0.16, 8.6, 14, 4.3, 7.4, 8); b.build(g);
    const star = new THREE.Mesh(starGeo, gold); star.scale.setScalar(1.8); star.position.set(14, 10.6, 7.4); star.castShadow = !lowPower; g.add(star); spinners.push(star);
    const pole = bag(); pole.cyl(M.metal, 0.08, 0.1, 9, -16, 4.5, 9.6, 6); pole.build(g); flag(g, flagTex.uae, 3.2, 1.6, -15.9, 8, 9.6, 0.3);
    solid(g, 18, 9, 0, -1); solid(g, 6, 2.4, 0, 4.6); solid(g, 5.4, 7, -11.7, -1); solid(g, 2, 5, -13.4, 7.6); solid(g, 1.4, 3.4, -11, 7.8); solid(g, 3.6, 1.2, -6.9, 6.4);
    pin(g, 8.5, 9, 1.9); pin(g, 14, 7.4, 0.4); pin(g, -16, 9.6, 0.2); pin(g, -3.4, 6.6, 0.8); pin(g, 3.4, 6.6, 0.8); claim(g, 22);
    door('wss', g, 0, 8.4);
  }

  /* Cyber Automotive Solutions ----------------------------------------------------- */
  {
    const g = K.facing(new THREE.Group(), K.place.workshop, spot(PLAN.cyber, LANE)); const b = bag();
    b.box(M.road, 34, 0.5, 13, 0, -0.2, 9); b.box(T.concrete, 36, 0.6, 14, 0, -0.27, -1.5);
    b.box(M.wall, 22, 7.4, 11, 0, 2.7, -1); b.box(M.dark, 22.6, 0.4, 11.6, 0, 6.5, -1); b.box(M.teal, 22.1, 0.3, 11.1, 0, 5.6, -1);
    for (const x of [-6, 0, 6]) b.box(T.concrete, 5.4, 0.5, 2.4, x, 7, -1); // Skylights.
    const shutter = bas('#d9d2c8', '#55528e', { map: kit.stripes('#f1ece4', '#c9c2b8', 12) });
    for (const x of [-7, 7]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(5, 4.2), shutter); m.position.set(x, 2.1, 4.53); g.add(m); }
    b.box(M.dark, 5.2, 4.4, 0.3, -7, 2.2, 4.42); b.box(M.dark, 5.2, 4.4, 0.3, 7, 2.2, 4.42); b.box(M.glass, 5.2, 4.4, 0.3, 0, 2.2, 4.42);
    for (const x of [-3.5, 3.5, -10.5, 10.5]) b.box(M.amber, 0.3, 4.6, 0.4, x, 2.3, 4.5);
    // The reception, where you can go in.
    b.box(T.white, 7, 5.2, 8, 14.5, 2.3, 0.5); b.box(M.dark, 7.4, 0.3, 8.4, 14.5, 5, 0.5); b.box(M.window, 5.4, 1.8, 0.2, 14.5, 3, 4.52); b.box(M.dark, 1.6, 2.5, 0.2, 14.5, 1.25, 4.54); b.box(M.coral, 7.1, 0.24, 0.2, 14.5, 4.2, 4.5);
    // The paint booth, with its extractors.
    b.box(T.white, 7, 6, 9, -14.6, 2.5, -1); b.box(M.coral, 7.1, 0.5, 9.1, -14.6, 4.2, -1); b.box(M.dark, 4.2, 3.8, 0.2, -14.6, 1.9, 3.52);
    for (const x of [-16, -13.2]) { b.cyl(M.metal, 0.4, 0.4, 4, x, 7.4, -2, 10); b.cone(M.metal, 0.6, 0.5, x, 9.6, -2, 10); }
    // Sprayed panels on a rack: the paint systems were three of the integrations.
    const coats = ['#06b8c9', '#ff5f45', '#ffb347', '#6d4bff', '#f4efe6', '#22242e'];
    b.box(M.metal, 7.4, 0.1, 0.1, -14.6, 2.3, 6.4); for (const x of [-18.2, -11]) b.box(M.metal, 0.1, 2.3, 0.1, x, 1.15, 6.4);
    coats.forEach((col, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.4, 0.08), new THREE.MeshPhysicalMaterial({ color: col, metalness: 0.5, roughness: 0.3, clearcoat: 1 })); m.position.set(-17.5 + i * 1.16, 1.5, 6.4); m.rotation.x = 0.12; m.castShadow = !lowPower; g.add(m); });
    // A two-post lift with a car up on it.
    for (const x of [-1.5, 1.5]) { b.box(M.coral, 0.34, 3.8, 0.5, x * 1.02, 1.9, 9); b.box(M.dark, 1.3, 0.12, 0.2, x * 0.55, 1.5, 9.6); b.box(M.dark, 1.3, 0.12, 0.2, x * 0.55, 1.5, 8.4); }
    b.box(M.coral, 3.4, 0.24, 0.5, 0, 3.9, 9);
    for (const [x, z, n] of [[5, 6.3, 4], [6, 6.5, 3], [5.5, 7.3, 2]]) for (let i = 0; i < n; i++) b.torus(M.tyre, 0.34, 0.17, x, 0.18 + i * 0.34, z, 0, Math.PI / 2, 14); // Tyres.
    [M.coral, M.teal, T.navy, M.amber].forEach((m, i) => b.cyl(m, 0.38, 0.38, 1.1, -9.6 + (i % 2) * 0.86, 0.55, 6.3 + Math.floor(i / 2) * 0.86, 12));
    b.box(T.red, 1.5, 1.1, 0.7, 9.4, 0.6, 5.2); b.box(M.metal, 1.56, 0.06, 0.74, 9.4, 1.18, 5.2);
    b.box(M.dark, 13.4, 2.5, 0.3, 0, 8.3, 4.2); b.box(M.coral, 13.4, 0.12, 0.12, 0, 6.98, 4.4);
    b.build(g);
    face(g, nameplate('Cyber Automotive Solutions', C.INDIGO, C.CREAM), 13, 2.2, 0, 8.3, 4.37);
    face(g, plate('Reception', C.CREAM, C.INDIGO, 256, 80), 2.6, 0.8, 14.5, 4.2, 4.64);
    const up = buildCar(M.paintC); up.position.set(0, 1.42, 9); up.rotation.y = Math.PI / 2; g.add(up);
    const a = buildCar(M.paintB); a.position.set(-5.4, 0, 10.6); a.rotation.y = Math.PI * 0.5 + 0.2; g.add(a);
    const c = buildCar(new THREE.MeshPhysicalMaterial({ color: '#6d4bff', metalness: 0.45, roughness: 0.3, clearcoat: 1 })); c.position.set(9.6, 0, 10.4); c.rotation.y = -0.5; g.add(c);
    solid(g, 22, 11, 0, -1); solid(g, 7, 8, 14.5, 0.5); solid(g, 7, 9, -14.6, -1); solid(g, 7.4, 0.5, -14.6, 6.4); solid(g, 4.6, 2.2, 0, 9);
    pin(g, -5.4, 10.6, 1.9); pin(g, 9.6, 10.4, 1.9); pin(g, 5.5, 6.7, 1); pin(g, -9.2, 6.7, 0.9); pin(g, 9.4, 5.2, 0.8); claim(g, 24);
    door('cyber', g, 14.5, 6.6);
  }

  /* The ring building on its green hill --------------------------------------------- */
  {
    const g = stand(at(343), 36); const b = bag();
    b.ball(T.grass, 15, 0, -9.6, 0, 1, 0.84, 1, 20); b.box(T.white, 9, 1.6, 5, 0, 2.6, 0);
    b.build(g);
    const ring = new THREE.TorusGeometry(8, 3, 16, 56); ring.scale(1, 1.22, 1); kit.tile(ring, 5, 2);
    const m = new THREE.Mesh(ring, T.ring); m.position.y = 16.6; m.castShadow = !lowPower; g.add(m);
    solid(g, 20, 14); claim(g, 15);
  }

  /* Towers along the highway --------------------------------------------------------- */
  const metro0 = at(350); const metro1 = at(822);
  {
    const g = new THREE.Group(); scene.add(g); const b = bag(); const r = rng(77); const made = [];
    const want = lowPower ? 18 : 40;
    for (let i = 0, tries = 0; i < want && tries < 600; tries++) {
      const d = at(lerp(362, 838, r())); const right = r() > 0.24; const side = right ? 30 + r() * 68 : -(29 + r() * 16);
      const p = spot(d, side); if (!right && p.x < -56) continue;
      const w = 9 + r() * 7; const dp = 9 + r() * 6;
      if (made.some((q) => Math.hypot(q.x - p.x, q.z - p.z) < 17)) continue;
      made.push(p);
      const h = (right ? 30 + r() * 62 : 22 + r() * 30) * (1 - Math.abs(side) / 300); const yaw = yawAt(d);
      tower(b, Math.floor(r() * 6), [T.glass, T.violet, T.stone][i % 3], p.x, p.z, w, h, dp, yaw, r);
      keep.push({ x: p.x, z: p.z, r: Math.max(w, dp) * 0.8 + 1 });
      if (Math.abs(side) < 60) block(p.x, p.z, w + 0.6, dp + 0.6, yaw);
      i++;
    }
    b.build(g);
    roadPlate(at(322), HALF + 2.6, 'E11 Sheikh Zayed Rd');
  }

  /* The metro ------------------------------------------------------------------------- */
  {
    const SIDE = -15.6; const TOP = 7;
    const add = (geo) => { const m = new THREE.Mesh(geo, T.concrete); m.castShadow = !lowPower; scene.add(m); };
    add(ribbon(metro0, metro1, SIDE - 1.9, SIDE + 1.9, TOP));
    add(ribbon(metro0, metro1, SIDE - 1.9, SIDE + 1.9, TOP - 0.8));
    for (const s of [-1.9, 1.9]) add(ribbon(metro0, metro1, SIDE + s, SIDE + s, TOP - 0.8, 2, TOP + 0.5));
    const b = bag();
    for (let d = metro0 + 6; d < metro1; d += 23) {
      const p = spot(d, SIDE); const yaw = yawAt(d);
      b.cyl(T.concrete, 0.75, 0.9, TOP - 0.8, p.x, (TOP - 0.8) / 2, p.z, 10); b.box(T.concrete, 3.4, 0.7, 1.8, p.x, TOP - 1.1, p.z, yaw);
      K.rounds.push({ x: p.x, z: p.z, r: 1 }); keep.push({ x: p.x, z: p.z, r: 2 });
    }
    for (const zr of [470, 690]) { // Stations: gold shells over the track.
      const d = at(zr); const p = spot(d, SIDE); const yaw = yawAt(d);
      const shell = new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2); shell.scale(4.4, 4.4, 14);
      b.add(T.gold, shell, p.x, TOP + 0.2, p.z, yaw);
      const q = spot(d, SIDE - 5); b.box(T.concrete, 2.6, TOP, 4, q.x, TOP / 2, q.z, yaw); b.box(M.window, 2.7, 1.6, 3, q.x, TOP - 1.4, q.z, yaw);
      block(q.x, q.z, 2.6, 4, yaw); keep.push({ x: q.x, z: q.z, r: 4 });
    }
    b.build(scene);
    const cars = [];
    for (let i = 0; i < 4; i++) {
      const c = new THREE.Group(); const q = bag();
      q.box(T.silver, 2.5, 2.4, 8.6, 0, 1.5, 0); q.box(M.window, 2.54, 0.8, 7.6, 0, 1.9, 0); q.box(T.navy, 2.54, 0.24, 8.62, 0, 0.9, 0); q.box(T.black, 2, 0.4, 7.6, 0, 0.2, 0);
      if (i === 0 || i === 3) q.box(M.glass, 2.2, 1.2, 0.4, 0, 1.8, (i ? -1 : 1) * 4.3);
      q.build(c, false); scene.add(c); cars.push(c);
    }
    anim.push((time) => {
      const tri = Math.abs((((time * 0.011) % 1) * 2) - 1); const head = lerp(metro0 + 34, metro1 - 8, smooth(0, 1, tri));
      cars.forEach((c, i) => { const d = head - i * 9; frame(d, F); c.position.set(F.p.x + F.r.x * SIDE, TOP + 0.02, F.p.z + F.r.z * SIDE); c.rotation.y = Math.atan2(F.t.x, F.t.z); });
    });
  }

  /* The wheel, out at sea --------------------------------------------------------------- */
  {
    const g = new THREE.Group(); g.position.set(-132, 0, spot(at(590)).z); g.rotation.y = Math.PI / 2; scene.add(g);
    const b = bag(); const R = 25; const hubY = 28.5;
    b.cyl(M.shoulder, 21, 23, 2.6, 0, -0.9, 0, 26); b.cyl(T.grass, 16, 16, 0.2, 0, 0.5, 0, 26);
    for (const x of [-12, 12]) for (const z of [-3.4, 3.4]) b.beam(T.white, x, 0.4, z, 0, hubY, z * 0.5, 0.9);
    b.cyl(T.white, 1.6, 1.6, 5, 0, hubY, 0, 14, 0, Math.PI / 2);
    b.build(g, false);
    const wheel = new THREE.Group(); wheel.position.y = hubY; g.add(wheel); const w = bag();
    w.torus(T.white, R, 0.5, 0, 0, 0, 0, 0, 64); w.torus(T.neon, R + 0.7, 0.14, 0, 0, 0, 0, 0, 64); w.torus(T.white, R * 0.5, 0.2, 0, 0, 0, 0, 0, 40);
    for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; w.beam(T.white, 0, 0, 0, Math.cos(a) * R, Math.sin(a) * R, 0, 0.16); if (i % 2 === 0) w.box(T.glass, 2.4, 1.6, 1.8, Math.cos(a) * (R + 1.5), Math.sin(a) * (R + 1.5), 0, 0, 0, a); }
    w.build(wheel, false);
    anim.push((time) => { wheel.rotation.z = time * 0.05; });
  }

  /* The port's tank farm, across the road from the yard ------------------------------- */
  {
    const g = stand(PLAN.github + 34, 32); const b = bag();
    for (const x of [-15, 0, 15]) { b.cyl(T.white, 6, 6, 8, x, 4, 0, 24); b.dome(T.white, 6, x, 8, 0, 0.22, 24); b.box(M.coral, 0.3, 8, 0.6, x, 4, 6.05); b.cyl(M.metal, 0.2, 0.2, 9, x, 1.2, 7.4, 6, 0, 0, Math.PI / 2); }
    b.cyl(M.metal, 0.2, 0.2, 40, 0, 0.5, 7.6, 6, 0, 0, Math.PI / 2);
    b.build(g); for (const x of [-15, 0, 15]) pin(g, x, 0, 6.1); claim(g, 24);
    roadPlate(PLAN.github - 16, HALF + 2.6, 'Jebel Ali Port');
  }

  /* Bus shelters ---------------------------------------------------------------------- */
  for (const zr of [258, 520, 742]) {
    const g = stand(at(zr), HALF + 4.4); const b = bag();
    b.box(M.glass, 3.6, 2.2, 1.5, 0, 1.2, 0); b.box(T.navy, 4, 0.2, 1.9, 0, 2.4, 0); b.box(T.silver, 4, 0.1, 0.1, 0, 2.52, 0.9); b.box(T.concrete, 4.2, 0.12, 2.2, 0, 0.06, 0);
    b.build(g); solid(g, 3.6, 1.5); claim(g, 3);
  }

  /* Taxis and other traffic ------------------------------------------------------------- */
  const vehicles = [];
  {
    const coat = (color) => new THREE.MeshPhysicalMaterial({ color, metalness: 0.45, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
    const taxi = buildCar(coat('#efe3c4'), true);
    { const roof = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.05, 0.94), coat('#d8232a')); roof.position.set(0, 1.325, -0.38); taxi.userData.body.add(roof); const sign = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.16, 0.2), T.beacon); sign.position.set(0, 1.42, -0.2); taxi.userData.body.add(sign); }
    const list = [taxi, buildCar(M.paintC, true), buildCar(coat('#22242e'), true), buildCar(M.paintB, true)];
    list.slice(0, lowPower ? 2 : 4).forEach((car, i) => vehicles.push({ car, lo: at(64), hi: at(950), v: 12.5 + (i % 3) * 2.2 }));
  }

  return { update: (time) => { for (const f of anim) f(time); }, vehicles };
}
