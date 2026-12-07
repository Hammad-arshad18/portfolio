// Shared building blocks for the three regions: merged geometry, materials, towers, signs, trees and local vehicles.

export function makeKit(K) {
  const { THREE, mergeGeometries, scene, M, C, FONT, std, bas, glow, paint, fit, rng, lowPower, spot, frame, mkFrame, facing, lerp } = K;
  const F = mkFrame();
  const E = new THREE.Euler(); const Q = new THREE.Quaternion(); const P = new THREE.Vector3(); const ONE = new THREE.Vector3(1, 1, 1); const T4 = new THREE.Matrix4();
  const UP = new THREE.Vector3(0, 1, 0); const DIR = new THREE.Vector3();

  const tile = (g, ru, rv) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv); return g; };

  // A bag collects many small pieces and turns them into one mesh per material, so detail stays cheap to draw.
  const bag = () => {
    const by = new Map();
    const keepGeo = (mat, geo) => { if (!by.has(mat)) by.set(mat, []); by.get(mat).push(geo); return geo; };
    const add = (mat, geo, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => {
      E.set(rx, ry, rz, 'YXZ'); T4.compose(P.set(x, y, z), Q.setFromEuler(E), ONE); geo.applyMatrix4(T4);
      return keepGeo(mat, geo);
    };
    const api = {
      add,
      box: (mat, w, h, d, x, y, z, ry, rx, rz) => add(mat, new THREE.BoxGeometry(w, h, d), x, y, z, ry, rx, rz),
      tbox: (mat, w, h, d, x, y, z, ry) => add(mat, tile(new THREE.BoxGeometry(w, h, d), Math.max(1, Math.round(Math.max(w, d) / 4)), Math.max(1, Math.round(h / 4))), x, y, z, ry),
      cyl: (mat, r1, r2, h, x, y, z, seg = 12, ry, rx, rz) => add(mat, new THREE.CylinderGeometry(r1, r2, h, seg), x, y, z, ry, rx, rz),
      tcyl: (mat, r1, r2, h, x, y, z, seg = 12, ry) => add(mat, tile(new THREE.CylinderGeometry(r1, r2, h, seg), Math.max(2, Math.round((r1 + r2) * 0.8)), Math.max(1, Math.round(h / 4))), x, y, z, ry),
      cone: (mat, r, h, x, y, z, seg = 12, ry, rx, rz) => add(mat, new THREE.ConeGeometry(r, h, seg), x, y, z, ry, rx, rz),
      ball: (mat, r, x, y, z, sx = 1, sy = 1, sz = 1, seg = 14) => { const g = new THREE.SphereGeometry(r, seg, Math.max(6, seg - 4)); g.scale(sx, sy, sz); return add(mat, g, x, y, z); },
      dome: (mat, r, x, y, z, sy = 1, seg = 18) => { const g = new THREE.SphereGeometry(r, seg, 8, 0, Math.PI * 2, 0, Math.PI / 2); g.scale(1, sy, 1); return add(mat, g, x, y, z); },
      torus: (mat, R, r, x, y, z, ry = 0, rx = 0, seg = 28) => add(mat, new THREE.TorusGeometry(R, r, 8, seg), x, y, z, ry, rx),
      // A straight bar from one point to another: cables, braces, spokes.
      beam: (mat, ax, ay, az, bx, by, bz, t = 0.2) => {
        DIR.set(bx - ax, by - ay, bz - az); const len = DIR.length() || 0.001; DIR.divideScalar(len);
        const g = new THREE.BoxGeometry(t, len, t);
        T4.compose(P.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), Q.setFromUnitVectors(UP, DIR), ONE); g.applyMatrix4(T4);
        return keepGeo(mat, g);
      },
      build: (parent, cast = true) => {
        const out = [];
        for (const [mat, list] of by) {
          const flat = list.map((g) => {
            const n = g.index ? g.toNonIndexed() : g;
            for (const k of Object.keys(n.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') n.deleteAttribute(k);
            return n;
          });
          const m = new THREE.Mesh(mergeGeometries(flat), mat);
          m.castShadow = cast && !lowPower; m.receiveShadow = !lowPower;
          parent.add(m); out.push(m);
        }
        by.clear();
        return out;
      },
    };
    return api;
  };

  /* Textures -------------------------------------------------------------- */
  const repeat = (t) => { t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
  const lit = repeat(paint(64, 64, (x) => {
    const r = rng(21); const tints = ['#ffd9a0', '#ffe9c4', '#7af2e4', '#ffc266', '#ffb37a'];
    x.fillStyle = '#000'; x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (r() > 0.6) { x.fillStyle = tints[Math.floor(r() * tints.length)]; x.fillRect(i * 16 + 4, j * 16 + 4, 8, 8); }
  }));
  lit.magFilter = THREE.NearestFilter;
  const facade = (wall, pane, pane2) => repeat(paint(64, 64, (x) => {
    const r = rng(8);
    x.fillStyle = wall; x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { x.fillStyle = r() > 0.5 ? pane : pane2; x.fillRect(i * 16 + 3, j * 16 + 3, 10, 10); }
  }));
  const squiggles = repeat(paint(256, 128, (x, w, h) => { // The flowing window bands of the ring building.
    const r = rng(33);
    x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.strokeStyle = '#fff'; x.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      x.lineWidth = 2 + r() * 5; x.beginPath(); const px = r() * w; const py = r() * h;
      x.moveTo(px, py); x.bezierCurveTo(px + 20 * (r() - 0.5), py + 30 * (r() - 0.5), px + 40 * (r() - 0.5), py + 20 * (r() - 0.5), px + 50 * (r() - 0.5), py + 40 * (r() - 0.5)); x.stroke();
    }
  }));
  const stripes = (a, b, n = 8) => repeat(paint(64, 64, (x) => { for (let i = 0; i < n; i++) { x.fillStyle = i % 2 ? a : b; x.fillRect(0, (i * 64) / n, 64, 64 / n + 1); } }));
  const bricks = repeat(paint(128, 128, (x) => {
    const r = rng(4);
    x.fillStyle = '#8f8072'; x.fillRect(0, 0, 128, 128);
    for (let j = 0; j < 8; j++) for (let i = -1; i < 4; i++) { const k = 205 + Math.floor(r() * 50); x.fillStyle = `rgb(${k},${k},${k})`; x.fillRect(i * 32 + (j % 2) * 16 + 1, j * 16 + 1, 30, 14); }
  }));
  const truckArt = paint(512, 256, (x, w, h) => {
    x.fillStyle = '#c81d25'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#ffd23f'; x.fillRect(0, 0, w, 22); x.fillRect(0, h - 22, w, 22);
    const tints = ['#1e8f6a', '#2f6fde', '#ffd23f', '#ff7a1a', '#fff1dc'];
    for (let i = 0; i < 16; i++) { x.fillStyle = tints[i % 5]; x.beginPath(); x.moveTo(i * 32 + 16, 2); x.lineTo(i * 32 + 30, 11); x.lineTo(i * 32 + 16, 20); x.lineTo(i * 32 + 2, 11); x.fill(); }
    for (let i = 0; i < 4; i++) {
      const cx = 64 + i * 128; const cy = h / 2;
      x.fillStyle = '#12356b'; x.beginPath(); x.roundRect(cx - 54, cy - 82, 108, 164, 26); x.fill();
      x.strokeStyle = '#ffd23f'; x.lineWidth = 6; x.stroke();
      for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; x.fillStyle = tints[(k + i) % 5]; x.beginPath(); x.ellipse(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26, 17, 9, a, 0, Math.PI * 2); x.fill(); }
      x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(cx, cy, 13, 0, Math.PI * 2); x.fill();
    }
    for (let i = 0; i < 32; i++) { x.fillStyle = tints[(i * 3) % 5]; x.beginPath(); x.arc(i * 16 + 8, h - 11, 6, 0, Math.PI * 2); x.fill(); }
  });

  /* Materials ------------------------------------------------------------- */
  const T = {
    glass: glow(std('#ffffff', '#4a5cae', { map: facade('#7fa9d6', '#a9cbea', '#93bbe2'), emissiveMap: lit, metalness: 0.45, roughness: 0.36 }), '#ffffff', 0.62),
    violet: glow(std('#ffffff', '#4a479c', { map: facade('#9a88c6', '#c3b5e4', '#b3a2d8'), emissiveMap: lit, metalness: 0.4, roughness: 0.42 }), '#ffffff', 0.62),
    stone: glow(std('#ffffff', '#58549a', { map: facade('#ecd6b4', '#7c93b4', '#6a84ab'), emissiveMap: lit, metalness: 0.1, roughness: 0.7 }), '#ffffff', 0.62),
    ring: glow(std('#c4c8d6', '#7d82c4', { emissiveMap: squiggles, metalness: 0.55, roughness: 0.42 }), '#bff7ff', 2.2, 0.1),
    silver: std('#dcdbe6', '#8f8dc4', { metalness: 0.9, roughness: 0.28 }),
    gold: glow(std('#e7b54a', '#c08f3c', { metalness: 0.85, roughness: 0.3 }), '#ffb030', 0.55),
    white: std('#fbf6ee', '#8a8dd2', { roughness: 0.6 }),
    marble: std('#f7f2ea', '#9a9cde', { roughness: 0.35, metalness: 0.05 }),
    concrete: std('#cfc6bb', '#4f4e90', { roughness: 0.95, side: THREE.DoubleSide }),
    sandWall: std('#e6c9a2', '#5a5596', { roughness: 0.95 }),
    mud: std('#c8966a', '#4b4582', { roughness: 1 }),
    brick: std('#c0694e', '#4d3274', { roughness: 0.95, map: bricks }),
    green: std('#1f8a55', '#17605c', { roughness: 0.6 }),
    grass: std('#6aa84f', '#2a4a78', { roughness: 1 }),
    canopy: std('#3f8f4d', '#1c4560', { roughness: 0.9, flatShading: true }),
    crop: std('#c9c452', '#4a5a8c', { roughness: 1 }),
    wood: std('#8a5a3c', '#35284f', { roughness: 0.9 }),
    red: std('#d8232a', '#7a1c4e', { roughness: 0.6 }),
    black: std('#1b1822', '#0c0a16', { roughness: 0.7 }),
    navy: std('#1c2f6b', '#141a4c', { roughness: 0.5, metalness: 0.2 }),
    carton: std('#c9a06a', '#5a4d86', { roughness: 0.95 }),
    cloth: std('#f4ecdc', '#8f8cc4', { roughness: 1, side: THREE.DoubleSide }),
    tent: std('#ffffff', '#6c6aa8', { roughness: 1, side: THREE.DoubleSide, map: stripes('#2a2530', '#f1e6d2', 8) }),
    kerb: std('#ffffff', '#6f6db0', { roughness: 0.9, side: THREE.DoubleSide, map: stripes('#f3c53c', '#22202b', 2) }),
    truck: std('#ffffff', '#8d86c4', { roughness: 0.6, map: truckArt }),
    neon: glow(std('#e9fbff', '#aef7ff', { roughness: 0.4 }), '#39e6ff', 3, 0.2),
    beacon: glow(std('#ffe9c2', '#ffe2a8', { roughness: 0.4 }), '#ffb347', 3.4, 0.9),
    redLight: glow(std('#ff6b5e', '#ff4d4d'), '#ff2a1c', 4, 0.6),
  };

  /* Placement ------------------------------------------------------------- */
  // A group standing beside the road with its front (+z) turned to the road.
  const stand = (d, side, ahead = 0, lookSide = 0) => facing(new THREE.Group(), spot(d, side, ahead), spot(d, lookSide));
  const yawAt = (d) => { frame(d, F); return Math.atan2(F.t.x, F.t.z); };
  // Where a point in a group's own space lands in the world.
  const out = (g, lx, ly, lz) => g.localToWorld(new THREE.Vector3(lx, ly, lz));

  /* Signs ------------------------------------------------------------------ */
  const plate = (text, bg, fg, w = 512, h = 160) => paint(w, h, (x) => {
    x.fillStyle = bg; x.fillRect(0, 0, w, h);
    x.strokeStyle = fg; x.lineWidth = 6; x.strokeRect(8, 8, w - 16, h - 16);
    x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
    fit(x, text, w - 48, h * 0.56); x.fillText(text, w / 2, h / 2 + 4);
  });
  const face = (parent, tex, w, h, x, y, z, ry = 0, both = false) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), bas('#f4eee6', '#c9c2dc', { map: tex, side: both ? THREE.DoubleSide : THREE.FrontSide }));
    m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
  };
  // A small blue road sign on a post, like the ones on Gulf highways.
  const roadPlate = (d, side, text, bg = '#1553a8') => {
    const g = stand(d, side); g.rotation.y = yawAt(d) + Math.PI; g.updateMatrixWorld(true);
    const b = bag(); b.cyl(M.metal, 0.07, 0.07, 3.6, 0, 1.8, 0, 6); b.box(M.dark, 3.5, 1.2, 0.08, 0, 3.4, 0); b.build(g);
    face(g, plate(text, bg, '#ffffff', 512, 170), 3.36, 1.08, 0, 3.4, 0.05);
    K.pin(g, 0, 0, 0.14);
    return g;
  };
  const flagTex = {
    uae: paint(256, 128, (x) => { x.fillStyle = '#00843d'; x.fillRect(0, 0, 256, 43); x.fillStyle = '#ffffff'; x.fillRect(0, 43, 256, 43); x.fillStyle = '#111111'; x.fillRect(0, 86, 256, 42); x.fillStyle = '#e4002b'; x.fillRect(0, 0, 66, 128); }),
    pk: paint(256, 170, (x) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, 64, 170); x.fillStyle = '#01411c'; x.fillRect(64, 0, 192, 170);
      x.fillStyle = '#ffffff'; x.beginPath(); x.arc(160, 85, 46, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#01411c'; x.beginPath(); x.arc(172, 74, 41, 0, Math.PI * 2); x.fill();
      x.fillStyle = '#ffffff'; x.translate(188, 58); x.rotate(-0.5); x.beginPath();
      for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const q = i % 2 ? 6 : 15; x.lineTo(Math.cos(a) * q, Math.sin(a) * q); }
      x.fill();
    }),
  };
  const waving = []; // Flags: their cloth ripples.
  const flag = (parent, tex, w, h, x, y, z, ry = 0) => {
    const geo = new THREE.PlaneGeometry(w, h, 12, 4); geo.translate(w / 2, 0, 0);
    const m = new THREE.Mesh(geo, bas('#ffffff', '#a9a4d6', { map: tex, side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.rotation.y = ry; parent.add(m);
    waving.push({ geo, w, base: Float32Array.from(geo.attributes.position.array), seed: waving.length * 1.7 });
    return m;
  };
  const wave = (time) => {
    for (const f of waving) {
      const p = f.geo.attributes.position;
      for (let i = 0; i < p.count; i++) { const x = f.base[i * 3]; p.setZ(i, Math.sin(x * 1.3 - time * 4 + f.seed) * 0.32 * (x / f.w)); }
      p.needsUpdate = true;
    }
  };
  // A pulsing ring and a light post where you can go inside a building.
  const doors = {};
  const door = (id, g, lx, lz) => {
    const p = out(g, lx, 0, lz);
    const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.9, 40), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false, fog: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.12, p.z); scene.add(ring);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 4), T.beacon); arrow.rotation.x = Math.PI; arrow.position.set(p.x, 4.4, p.z); scene.add(arrow);
    doors[id] = { x: p.x, z: p.z, ring, arrow };
  };

  /* Towers ----------------------------------------------------------------- */
  const tower = (b, style, mat, x, z, w, h, d, yaw, r) => {
    const cs = Math.cos(yaw); const sn = Math.sin(yaw);
    const off = (lx, lz) => [x + lx * cs + lz * sn, z - lx * sn + lz * cs];
    if (style === 0) { // A slab with a crown and a mast.
      b.tbox(mat, w, h, d, x, h / 2, z, yaw); b.box(T.silver, w * 0.86, 2.2, d * 0.86, x, h + 1.1, z, yaw); b.cyl(T.silver, 0.14, 0.14, 10, x, h + 7, z, 5);
    } else if (style === 1) { // Three setbacks and a point.
      b.tbox(mat, w, h * 0.55, d, x, h * 0.275, z, yaw); b.tbox(mat, w * 0.76, h * 0.28, d * 0.76, x, h * 0.69, z, yaw); b.tbox(mat, w * 0.5, h * 0.17, d * 0.5, x, h * 0.915, z, yaw);
      b.cone(T.silver, w * 0.24, h * 0.14, x, h * 1.07, z, 4, yaw + Math.PI / 4);
    } else if (style === 2) { // A sloping roof.
      b.tbox(mat, w, h, d, x, h / 2, z, yaw);
      const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, w * 0.7); s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2);
      b.add(T.silver, g, x, h, z, yaw);
    } else if (style === 3) { // A twist.
      const n = 14;
      for (let i = 0; i < n; i++) b.tbox(mat, w, h / n + 0.02, d, x, (i + 0.5) * (h / n), z, yaw + i * 0.1);
      b.cyl(T.silver, 0.14, 0.14, 7, x, h + 3.5, z, 5);
    } else if (style === 4) { // A pair of sharp prisms.
      const [ax, az] = off(-w * 0.55, 0); const [bx, bz] = off(w * 0.55, d * 0.3);
      b.tcyl(mat, w * 0.52, w * 0.52, h, ax, h / 2, az, 3, yaw); b.cone(T.silver, w * 0.52, h * 0.16, ax, h * 1.08, az, 3, yaw);
      b.tcyl(mat, w * 0.48, w * 0.48, h * 0.84, bx, h * 0.42, bz, 3, yaw + Math.PI); b.cone(T.silver, w * 0.48, h * 0.14, bx, h * 0.91, bz, 3, yaw + Math.PI);
    } else { // A round tower with a cap.
      b.tcyl(mat, w * 0.5, w * 0.5, h, x, h / 2, z, 18); b.cyl(T.silver, w * 0.56, w * 0.56, 0.8, x, h + 0.4, z, 18); b.dome(T.silver, w * 0.36, x, h + 0.8, z, 0.8);
    }
    if (r && r() > 0.5) { const [lx, lz] = off(0, 0); b.ball(T.redLight, 0.35, lx, h * (style === 1 ? 1.15 : 1.02) + (style === 0 ? 11 : style === 3 ? 7.4 : 1.4), lz, 1, 1, 1, 6); }
  };

  /* Vehicles ---------------------------------------------------------------- */
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 14); wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.26, 8); hubGeo.rotateZ(Math.PI / 2);
  const roll = (car, list) => {
    const ws = [];
    for (const [x, y, z, s = 1] of list) { const w = new THREE.Group(); w.add(new THREE.Mesh(wheelGeo, M.tyre), new THREE.Mesh(hubGeo, M.metal)); w.position.set(x, y, z); w.scale.setScalar(s); car.add(w); ws.push(w); }
    car.userData.wheels = ws; car.rotation.order = 'YXZ';
    return car;
  };
  const rickshaw = (bodyMat = T.green) => {
    const g = new THREE.Group(); const b = bag();
    b.box(bodyMat, 1.34, 0.62, 2.2, 0, 0.68, -0.1); b.box(bodyMat, 0.9, 0.5, 0.7, 0, 0.72, 1.2);
    b.box(M.wall, 1.36, 0.08, 1.9, 0, 1.86, -0.25); b.box(M.wall, 1.36, 0.86, 0.08, 0, 1.42, -1.18);
    for (const x of [-0.64, 0.64]) { b.box(T.black, 0.06, 0.9, 0.06, x, 1.4, 0.66); b.box(T.black, 0.06, 0.9, 0.06, x, 1.4, -0.3); }
    b.box(M.glass, 1.2, 0.62, 0.05, 0, 1.44, 0.72, 0, -0.16); b.box(T.black, 1.2, 0.4, 0.9, 0, 1.0, -0.6);
    b.box(M.amber, 1.38, 0.08, 2.24, 0, 0.98, -0.1); b.box(M.lamp, 0.22, 0.16, 0.06, 0, 0.82, 1.56);
    b.build(g);
    return roll(g, [[0, 0.3, 1.25, 0.86], [-0.62, 0.3, -0.85, 0.86], [0.62, 0.3, -0.85, 0.86]]);
  };
  const truck = () => { // A painted truck: every panel is decorated.
    const g = new THREE.Group(); const b = bag();
    b.box(T.black, 2.1, 0.4, 7, 0, 0.75, 0);
    b.tbox(T.truck, 2.4, 2.3, 4.4, 0, 2.1, -1.2); b.box(T.red, 2.2, 1.7, 1.6, 0, 1.8, 2.4); b.box(M.glass, 2, 0.7, 0.06, 0, 2.2, 3.22);
    b.box(T.truck, 2.5, 1.5, 0.3, 0, 3.6, 2.9, 0, -0.3); b.box(M.amber, 2.6, 0.14, 0.4, 0, 4.36, 3.1, 0, -0.3);
    b.box(M.amber, 2.3, 0.3, 0.3, 0, 0.8, 3.3); b.box(T.green, 2.44, 0.2, 4.44, 0, 3.3, -1.2);
    for (const x of [-0.7, 0.7]) b.box(M.lamp, 0.3, 0.2, 0.06, x, 1.2, 3.22);
    b.build(g);
    return roll(g, [[-1, 0.45, 2.3, 1.3], [1, 0.45, 2.3, 1.3], [-1, 0.45, -1.5, 1.3], [1, 0.45, -1.5, 1.3], [-1, 0.45, -2.6, 1.3], [1, 0.45, -2.6, 1.3]]);
  };
  const van = (bodyMat = T.white) => {
    const g = new THREE.Group(); const b = bag();
    b.box(bodyMat, 1.9, 1.8, 3.4, 0, 1.45, -0.8); b.box(bodyMat, 1.86, 1.2, 1.5, 0, 1.15, 1.6); b.box(M.glass, 1.7, 0.6, 0.06, 0, 1.5, 2.36, 0, -0.2);
    b.box(T.black, 1.92, 0.2, 5, 0, 0.5, 0); b.box(M.amber, 1.92, 0.16, 3.42, 0, 1.3, -0.8);
    b.build(g);
    return roll(g, [[-0.9, 0.36, 1.5, 1.05], [0.9, 0.36, 1.5, 1.05], [-0.9, 0.36, -1.6, 1.05], [0.9, 0.36, -1.6, 1.05]]);
  };

  /* Trees for the plains ------------------------------------------------------ */
  const treeGeo = (() => {
    const trunk = new THREE.CylinderGeometry(0.2, 0.3, 3.6, 7); trunk.translate(0, 1.8, 0);
    const band = new THREE.CylinderGeometry(0.31, 0.32, 1.1, 7); band.translate(0, 0.55, 0); // Roadside trunks are whitewashed.
    const a = new THREE.IcosahedronGeometry(2.2, 0); a.scale(1, 0.85, 1); a.translate(0, 5, 0);
    const c = new THREE.IcosahedronGeometry(1.6, 0); c.translate(0.9, 6.3, 0.4);
    const e = new THREE.IcosahedronGeometry(1.5, 0); e.translate(-1, 5.9, -0.5);
    return { trunk, band, crown: mergeGeometries([a, c, e]) };
  })();

  return { bag, T, tile, stand, yawAt, out, plate, face, roadPlate, flagTex, flag, wave, door, doors, tower, rickshaw, truck, van, treeGeo, stripes, lerp };
}
