import * as THREE from 'three';
import { canvasTexture, makeTerminalScreenTexture, makeBillboardTexture } from './utils.js';
import { neonMat, stdMat } from './world-kit.js';

/* ═══════════════════════════════════════════════════════════
   Texture helpers local to the north station
   ═══════════════════════════════════════════════════════════ */
function makeLiftFloorTexture() {
  return canvasTexture(1024, 600, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0a1324'); g.addColorStop(0.5, '#0a1020'); g.addColorStop(1, '#070b16');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    // long polished floor tiles
    c.strokeStyle = 'rgba(120,160,230,0.12)'; c.lineWidth = 2;
    for (let x = 0; x <= w; x += 128) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
    for (let y = 0; y <= h; y += 100) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }
    const cx = 512, cy = 326;
    // pad surround rings
    c.save(); c.lineCap = 'round';
    const ring = (r, lw, col, dash = null, blur = 16, alpha = 0.75) => {
      c.save(); c.globalAlpha = alpha; c.strokeStyle = col; c.lineWidth = lw; c.shadowColor = col; c.shadowBlur = blur;
      if (dash) c.setLineDash(dash);
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke(); c.restore();
    };
    ring(252, 10, '#ffb347', [34, 20], 18, 0.85);
    ring(236, 3, '#ffe2b4', null, 12, 0.6);
    ring(120, 4, '#6af3ff', [10, 14], 12, 0.45);
    // spokes
    c.save(); c.strokeStyle = 'rgba(140,190,255,0.3)'; c.lineWidth = 2;
    for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12; c.beginPath(); c.moveTo(cx + Math.cos(a) * 256, cy + Math.sin(a) * 256); c.lineTo(cx + Math.cos(a) * 292, cy + Math.sin(a) * 292); c.stroke(); }
    c.restore();
    // approach chevrons from the entrance (bottom) toward the pad
    c.save(); c.strokeStyle = 'rgba(255,179,71,0.75)'; c.lineWidth = 12; c.lineJoin = 'round'; c.shadowColor = '#ff9a3c'; c.shadowBlur = 16;
    for (let i = 0; i < 3; i++) { const y = 560 - i * 34; c.beginPath(); c.moveTo(cx - 70, y); c.lineTo(cx, y - 30); c.lineTo(cx + 70, y); c.stroke(); }
    c.restore();
    // side runway lines
    for (const sx of [-1, 1]) {
      c.save(); c.strokeStyle = 'rgba(106,243,255,0.28)'; c.lineWidth = 4; c.shadowColor = '#6af3ff'; c.shadowBlur = 10;
      c.beginPath(); c.moveTo(cx + sx * 420, h - 20); c.lineTo(cx + sx * 420, 120); c.lineTo(cx + sx * 330, 60); c.stroke(); c.restore();
    }
    // labels
    c.save(); c.fillStyle = 'rgba(190,225,255,0.55)'; c.font = '900 42px Orbitron, sans-serif'; c.textAlign = 'center'; c.shadowColor = '#6af3ff'; c.shadowBlur = 14;
    c.fillText('PLATFORM 09', cx, 62); c.fillStyle = 'rgba(255,190,120,0.65)'; c.font = '700 24px Rajdhani, sans-serif';
    c.fillText('SURFACE LIFT  ·  HOLD THE RAIL', cx, 96); c.restore();
    c.restore();
    // scuffs / grain
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.12)';
      c.fillRect((i * 197) % w, (i * 331) % h, 2 + (i % 5), 1 + (i % 3));
    }
  }, { anisotropy: 8 });
}

function makeForecourtDecalTexture() {
  return canvasTexture(512, 512, (c, w, h) => {
    c.clearRect(0, 0, w, h);
    c.translate(w / 2, h / 2); c.lineCap = 'round';
    const ring = (r, lw, col, dash = null, alpha = 1) => {
      c.save(); c.globalAlpha = alpha; c.strokeStyle = col; c.lineWidth = lw; c.shadowColor = col; c.shadowBlur = 18;
      if (dash) c.setLineDash(dash);
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke(); c.restore();
    };
    ring(236, 6, '#5fdcff', [40, 24], 0.7);
    ring(196, 2.5, '#ffb347', null, 0.65);
    ring(120, 10, '#ff9a3c', [90, 40], 0.65);
    ring(64, 2, '#6af3ff', [8, 12], 0.55);
    // chevrons pointing north (up)
    c.save(); c.strokeStyle = '#ffb347'; c.lineWidth = 13; c.lineJoin = 'round'; c.lineCap = 'round'; c.shadowColor = '#ff9a3c'; c.shadowBlur = 16; c.globalAlpha = 0.85;
    for (let i = 0; i < 3; i++) { const y = 80 + i * 36; c.beginPath(); c.moveTo(-62, y + 26); c.lineTo(0, y - 8); c.lineTo(62, y + 26); c.stroke(); }
    c.restore();
    c.save(); c.fillStyle = 'rgba(180,228,255,0.72)'; c.font = '900 34px Orbitron, sans-serif'; c.textAlign = 'center'; c.shadowColor = '#6af3ff'; c.shadowBlur = 12;
    c.fillText('LIFT 09', 0, -130); c.fillStyle = 'rgba(255,200,140,0.65)'; c.font = '700 20px Rajdhani, sans-serif';
    c.fillText('SURFACE LINE  ·  ALL ABOARD', 0, 196); c.restore();
  }, { anisotropy: 8 });
}

function makeBoardTexture(open = false) {
  return canvasTexture(768, 320, (c, w, h) => {
    c.fillStyle = '#03070f'; c.fillRect(0, 0, w, h);
    const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(60,110,190,0.22)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    c.strokeStyle = 'rgba(120,170,255,0.5)'; c.lineWidth = 5; c.strokeRect(7, 7, w - 14, h - 14);
    c.fillStyle = '#ffb347'; c.font = '900 30px Orbitron, sans-serif'; c.textShadow = '0 0 14px #ff9a3c';
    c.fillText('DEPARTURES', 28, 48);
    c.textAlign = 'right'; c.fillStyle = '#8fe9ff'; c.font = '700 24px Rajdhani, sans-serif'; c.fillText(open ? '02:47  ·  LIFT ONLINE' : '02:47  ·  NIGHT SERVICE', w - 28, 46); c.textAlign = 'left';
    c.fillStyle = 'rgba(140,180,240,0.25)'; c.fillRect(26, 64, w - 52, 2);
    const rows = open ? [
      ['05:12', 'SURFACE  ·  LIFT 09', 'NOW BOARDING', '#ffcf7a', true],
      ['02:47', 'NIGHT MARKET LOOP', 'DEPARTING', '#8fe9ff', false],
      ['—', 'SECTOR 12 EXPRESS', 'CLOSED', '#4d5f7d', false],
      ['—', 'OLD TOWN LINE', 'CLOSED', '#4d5f7d', false],
    ] : [
      ['—', 'SURFACE  ·  LIFT 09', 'NO SIGNAL', '#ffb347', true],
      ['02:47', 'NIGHT MARKET LOOP', 'RUNNING', '#8fe9ff', false],
      ['—', 'SECTOR 12 EXPRESS', 'CLOSED', '#4d5f7d', false],
      ['—', 'OLD TOWN LINE', 'CLOSED', '#4d5f7d', false],
    ];
    rows.forEach(([time, name, state, col, hot], i) => {
      const y = 108 + i * 48;
      if (hot) { c.fillStyle = open ? 'rgba(255,170,80,0.14)' : 'rgba(255,170,80,0.08)'; c.fillRect(16, y - 32, w - 32, 42); }
      c.fillStyle = hot ? col : '#7d90ad'; c.font = '700 28px Rajdhani, sans-serif'; c.textAlign = 'left';
      c.fillText(time, 30, y);
      c.fillStyle = hot ? '#fff3df' : '#93a4c0'; c.font = '700 28px Rajdhani, sans-serif';
      c.fillText(name, 128, y);
      c.textAlign = 'right'; c.fillStyle = col; c.fillText(state, w - 30, y); c.textAlign = 'left';
      c.fillStyle = 'rgba(140,180,240,0.12)'; c.fillRect(26, y + 12, w - 52, 1.5);
      if (hot && open) { c.save(); c.fillStyle = col; c.beginPath(); c.arc(w - 252, y - 9, 6, 0, Math.PI * 2); c.fill(); c.restore(); }
    });
    c.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1.5);
  }, { anisotropy: 8 });
}

function makeMuralTexture() {
  return canvasTexture(1024, 640, (c, w, h) => {
    // warm dawn sky
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#231437'); g.addColorStop(0.32, '#6b2f55'); g.addColorStop(0.58, '#ff8c4a'); g.addColorStop(0.78, '#ffd88a'); g.addColorStop(1, '#3a1d2d');
    c.fillStyle = g; c.fillRect(0, 0, w, h);
    const sx = w / 2, sy = h * 0.66;
    // sun halo + disc
    const rg = c.createRadialGradient(sx, sy, 10, sx, sy, 300);
    rg.addColorStop(0, 'rgba(255,246,214,0.95)'); rg.addColorStop(0.35, 'rgba(255,196,110,0.5)'); rg.addColorStop(1, 'rgba(255,150,70,0)');
    c.fillStyle = rg; c.fillRect(0, 0, w, h);
    c.save(); c.fillStyle = '#fff3cf'; c.shadowColor = '#ffca7a'; c.shadowBlur = 50;
    c.beginPath(); c.arc(sx, sy, 112, Math.PI, 0); c.lineTo(sx + 112, sy + 26); c.lineTo(sx - 112, sy + 26); c.closePath(); c.fill(); c.restore();
    // rays
    c.save(); c.translate(sx, sy); c.strokeStyle = 'rgba(255,232,180,0.35)'; c.lineWidth = 4;
    for (let i = 0; i < 22; i++) { const a = Math.PI + (i / 21) * Math.PI; c.beginPath(); c.moveTo(Math.cos(a) * 150, Math.sin(a) * 150); c.lineTo(Math.cos(a) * (340 + (i % 3) * 60), Math.sin(a) * (340 + (i % 3) * 60)); c.stroke(); }
    c.restore();
    // far skyline
    let x = 0, i = 0; const rnd = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;
    while (x < w) { const bw = 34 + rnd(i) * 54, bh = 60 + rnd(i + 9) * 150; c.fillStyle = '#391b33'; c.fillRect(x, sy + 20 - bh, bw, bh + 40); x += bw + 4; i++; }
    // near skyline
    x = -10; i = 40;
    while (x < w) { const bw = 46 + rnd(i) * 70, bh = 36 + rnd(i + 5) * 110; c.fillStyle = '#1c0f22'; c.fillRect(x, h - bh, bw, bh); c.fillStyle = 'rgba(255,190,110,0.75)';
      for (let k = 0; k < 6; k++) { const r = rnd(i * 3 + k); if (r > 0.45) c.fillRect(x + 8 + ((k * 17) % (bw - 16)), h - bh + 12 + ((k * 23) % Math.max(20, bh - 30)), 5, 7); }
      x += bw + 6; i++; }
    // rising lift beam
    const bg = c.createLinearGradient(0, sy, 0, h); bg.addColorStop(0, 'rgba(255,240,200,0.9)'); bg.addColorStop(1, 'rgba(255,190,100,0.05)');
    c.fillStyle = bg; c.fillRect(sx - 20, sy - 26, 40, h - sy + 26);
    // copy
    c.save(); c.textAlign = 'center'; c.fillStyle = '#fff6e2'; c.shadowColor = '#ffb65a'; c.shadowBlur = 26;
    c.font = '900 74px Orbitron, sans-serif'; c.fillText('THE WAY OUT', w / 2, 104);
    c.font = '700 30px Rajdhani, sans-serif'; c.fillStyle = 'rgba(255,236,208,0.88)'; c.shadowBlur = 10;
    c.fillText('IS ONLY A LITTLE FURTHER UP', w / 2, 150); c.restore();
    // scanlines
    c.fillStyle = 'rgba(0,0,0,0.13)'; for (let y = 0; y < h; y += 4) c.fillRect(0, y, w, 1.4);
  }, { anisotropy: 8 });
}

function torus(radius, tube, mat, x, y, z, parent = null, radial = 8, tubular = 56) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(radius, tube, radial, tubular), mat);
  m.rotation.x = Math.PI / 2; m.position.set(x, y, z); (parent || null)?.add(m);
  return m;
}

/* ═══════════════════════════════════════════════════════════
   NORTH STATION — “Surface Lift 09”
   Facade at z = -31, interior corridor x∈[-6,6], z∈[-38,-31]
   ═══════════════════════════════════════════════════════════ */
export function buildStation(ctx) {
  const { mats, scene, kitTex: K } = ctx;
  const box = ctx.box, cyl = ctx.cyl, sign = ctx.sign, plane = ctx.plane;
  const conc = (rx, ry, seed, o = {}) => ctx.concreteMat(seed, rx, ry, { tex: K.concrete2, ...o });

  /* ── main building masses ── */
  const wL = ctx.facadeMat(121, 2.6, 1.7, { emissive: 0.72, tint: 0xb4c1e0 });
  const wR = ctx.facadeMat(122, 2.6, 1.7, { emissive: 0.68, tint: 0xb0bedc });
  const lintelMat = ctx.facadeMat(125, 2.4, 0.85, { emissive: 0.62, tint: 0xa9b7d8 });
  box(wL, -12.7, 0, -34.5, 13.4, 17.5, 7.0, { cast: false });
  box(wR, 12.7, 0, -34.5, 13.4, 17.5, 7.0, { cast: false });
  box(lintelMat, 0, 9.2, -34.5, 12.1, 8.3, 7.0, { cast: false });
  ctx.addCollider(-12.7, 0, -34.5, 13.4, 17.5, 7.0);
  ctx.addCollider(12.7, 0, -34.5, 13.4, 17.5, 7.0);

  // back wall of the lift chamber
  box(conc(3.2, 1.0, 131, { tint: 0xa9b6d4 }), 0, 0, -38.15, 12.6, 9.4, 0.5, { cast: false });
  ctx.addCollider(0, 0, -38.15, 12.6, 9.4, 0.5);

  // forecourt side walls bridging plaza perimeter to the station wings
  for (const s of [-1, 1]) {
    const fm = ctx.facadeMat(s < 0 ? 123 : 124, 1.6, 1.5, { emissive: 0.58, tint: 0xa7b5d6 });
    box(fm, s * 21.2, 0, -27.6, 3.6, 14.0, 7.2, { cast: false });
    ctx.addCollider(s * 21.2, 0, -27.6, 3.6, 14.0, 7.2);
    box(conc(0.9, 0.44, s < 0 ? 136 : 137, { tint: 0x93a2c2 }), s * 19.37, 0, -27.6, 0.16, 2.3, 7.2, { cast: false });
    box(neonMat(s < 0 ? 0x6af3ff : 0xff9a3c, 1.25), s * 19.28, 2.32, -27.6, 0.05, 0.05, 7.0, { cast: false });
  }

  /* ── grand facade trim ── */
  for (const s of [-1, 1]) {
    box(conc(3.4, 0.42, s < 0 ? 134 : 135, { tint: 0x9aa8c8 }), s * 12.7, 0, -31.03, 13.35, 2.3, 0.18, { cast: false });
    box(neonMat(0xffb347, 1.15), s * 12.7, 2.31, -30.92, 13.1, 0.05, 0.045, { cast: false });
    for (const px of [-18.9, -6.95, 6.95, 18.9]) box(mats.metalDark, px, 0, -30.92, 0.36, 17.5, 0.22, { cast: false });
  }
  box(mats.metalDark, 0, 12.55, -30.9, 38.9, 0.3, 0.4, { cast: false });
  box(mats.metalDark, 0, 16.6, -30.9, 38.9, 0.28, 0.36, { cast: false });
  box(neonMat(0x6af3ff, 1.15), 0, 12.88, -30.86, 38.6, 0.04, 0.04, { cast: false });

  // rooftop masts + beacons
  for (const [mx, mz] of [[-16.2, -34.0], [16.2, -35.4]]) {
    ctx.cyl(mats.metalDark, 0.12, 0.22, 7.4, mx, 21.2, mz, { seg: 8, cast: false });
    box(mats.metalDark, mx, 20.4, mz, 2.4, 0.12, 0.12, { cast: false });
    const bm = neonMat(0xff4050, 2.5);
    ctx.sphere(bm, 0.22, mx, 25.0, mz, { cast: false, seg: 10, seg2: 8 });
    ctx.glow(mx, 25.0, mz, 0xff4050, 2.4, 0.5);
    ctx.flickerMats.push({ mat: bm, base: 1, phase: mx * 0.37, beacon: true });
  }

  /* ── portal frame ── */
  for (const s of [-1, 1]) {
    box(mats.metalDark, s * 6.18, 0, -30.86, 0.62, 9.5, 0.95, { cast: false });
    ctx.addCollider(s * 6.18, 0, -30.86, 0.62, 9.5, 0.95);
    box(mats.metal, s * 6.18, 0, -30.76, 0.86, 0.55, 1.2, { cast: false });
    box(neonMat(0xffb347, 1.7), s * 6.18, 0.55, -30.375, 0.085, 8.35, 0.05, { cast: false });
    box(neonMat(0x6af3ff, 1.35), s * 5.85, 0.55, -30.48, 0.05, 8.35, 0.05, { cast: false });
    box(mats.metalDark, s * 5.86, 0, -31.0, 0.1, 9.4, 0.9, { cast: false });
  }
  box(mats.metalDark, 0, 9.0, -30.82, 13.3, 0.78, 1.05, { cast: false });
  box(neonMat(0xffb347, 1.75), 0, 8.97, -30.275, 12.2, 0.085, 0.05, { cast: false });
  box(neonMat(0x6af3ff, 1.3), 0, 9.52, -30.3, 9.8, 0.045, 0.05, { cast: false });

  sign('SURFACE LIFT 09', {
    x: 0, y: 11.1, z: -30.82, w: 9.6, h: 1.42, rotY: 0, color: '#ffd79a', color2: '#ff9a3c',
    bg: 'rgba(10,7,16,0.95)', frame: true, sub: 'MIDTOWN TRANSIT AUTHORITY  ·  PLATFORM −412 m', fontSize: 96, glow: 34,
  });
  sign('THE WAY OUT IS UP', {
    x: 0, y: 13.15, z: -30.82, w: 7.0, h: 0.62, rotY: 0, color: '#8fe9ff', bg: 'rgba(5,9,20,0.9)', border: true, fontSize: 58,
  });
  sign('SURFACE', {
    x: 7.7, y: 6.4, z: -30.84, w: 0.95, h: 4.6, rotY: 0, vertical: true, color: '#ffb347', color2: '#6af3ff',
    bg: 'rgba(14,7,20,0.94)', frame: true, fontSize: 84, flicker: true,
  });

  /* ── billboard & departure board on the wings ── */
  const billboardMat = new THREE.MeshBasicMaterial({ map: makeBillboardTexture(false), toneMapped: false });
  billboardMat.color.setScalar(1.04);
  plane(billboardMat, -12.9, 6.2, -30.83, 7.4, 3.1, 0, 0, {});
  ctx.glow(-12.9, 6.2, -30.4, 0xff9a5c, 6.0, 0.12);
  const boardMat = new THREE.MeshBasicMaterial({ map: makeBoardTexture(false), toneMapped: false });
  plane(boardMat, 12.75, 6.35, -30.83, 6.9, 2.85, 0, 0, {});
  sign('TICKETS', { x: 12.75, y: 3.35, z: -30.84, w: 3.0, h: 0.6, rotY: 0, color: '#ffb347', bg: 'rgba(10,8,18,0.9)', border: true, fontSize: 60 });
  sign('ARRIVALS  ·  NIGHT MARKET', { x: -12.9, y: 3.45, z: -30.84, w: 4.6, h: 0.52, rotY: 0, color: '#8fe9ff', bg: 'rgba(6,10,22,0.88)', border: true, fontSize: 46 });
  // window shutters under the signs
  for (const [px, w2] of [[-16.4, 2.6], [-9.4, 2.4], [15.6, 2.2], [9.7, 2.2]]) {
    plane(conc(1.4, 1.0, 140 + Math.round(px), { tint: 0x8a98b8 }), px, 1.25, -30.93, w2, 2.0, 0, 0, {});
    box(mats.metalDark, px, 2.3, -30.88, w2 + 0.2, 0.1, 0.12, { cast: false });
  }

  /* ── forecourt: pylons, planters, bench, floor decal ── */
  for (const s of [-1, 1]) {
    box(mats.metalDark, s * 7.9, 0, -26.6, 0.5, 5.3, 0.5, { cast: false });
    ctx.addCollider(s * 7.9, 0, -26.6, 0.5, 5.3, 0.5);
    box(mats.metal, s * 7.9, 0, -26.6, 0.74, 0.4, 0.74, { cast: false });
    box(mats.metal, s * 7.9, 5.3, -26.6, 0.74, 0.18, 0.74, { cast: false });
    box(neonMat(s < 0 ? 0x6af3ff : 0xff9a3c, 1.45), s * 7.9 - s * 0.265, 0.5, -26.6, 0.04, 4.7, 0.07, { cast: false });
    ctx.bulb(0xffc477, s * 7.9, 5.62, -26.6, 0.2, { glowScale: 9, intensity: 2.2 });
  }
  // planters with little bio-lantern shrubs
  for (const s of [-1, 1]) {
    const px = s * 11.2, pz = -29.3;
    box(conc(1.3, 0.3, s < 0 ? 151 : 152, { tint: 0x8594b6 }), px, 0, pz, 2.6, 0.72, 1.2, { collide: true, cast: false });
    box(mats.metalDark, px, 0.72, pz, 2.72, 0.1, 1.32, { cast: false });
    box(stdMat(0x14211c, { roughness: 0.95 }), px, 0.82, pz, 2.38, 0.05, 1.0, { cast: false });
    for (let i = 0; i < 6; i++) {
      const bx = px - 0.95 + i * 0.38, bz = pz + (i % 2 ? 0.22 : -0.2), hgt = 0.55 + ((i * 37) % 5) * 0.13;
      ctx.cyl(stdMat(0x27462e, { roughness: 0.9 }), 0.035, 0.05, hgt, bx, 0.87 + hgt / 2, bz, { seg: 6, cast: false });
      const leaf = neonMat(i % 3 === 0 ? 0xb8ff5a : (i % 3 === 1 ? 0x6af3ff : 0x7ee08a), 0.75);
      ctx.sphere(leaf, 0.15 + (i % 3) * 0.035, bx, 0.9 + hgt, bz, { scale: [1, 1.35, 1], seg: 8, seg2: 6, cast: false });
      ctx.glow(bx, 0.9 + hgt, bz, i % 3 === 0 ? 0xb8ff5a : 0x6af3ff, 1.1, 0.18);
    }
  }
  // bench on the west side of the forecourt
  {
    const bx = -14.2, bz = -27.2;
    box(mats.woodDark, bx, 0.42, bz, 2.3, 0.14, 0.6, { collide: true, cast: true });
    box(mats.woodDark, bx, 0.86, bz - 0.27, 2.3, 0.5, 0.1, { cast: true });
    for (const lx of [bx - 0.95, bx + 0.95]) box(mats.metalDark, lx, 0, bz, 0.1, 0.42, 0.56, { cast: false });
    ctx.addCollider(bx, 0, bz - 0.27, 2.3, 1.36, 0.16, false);
  }
  // forecourt floor decal
  const decalMat = new THREE.MeshBasicMaterial({ map: makeForecourtDecalTexture(), transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  plane(decalMat, 0, 0.026, -27.9, 8.6, 8.6, 0, -Math.PI / 2, {});
  // tiny ground guide lights from plaza into the portal
  for (let i = 0; i < 5; i++) {
    for (const s of [-1, 1]) {
      ctx.bulb(0xffb347, s * 3.1, 0.07, -24.9 - i * 1.35, 0.075, { glowScale: 6, intensity: 1.7, cap: false });
    }
  }

  /* ── lift chamber interior ── */
  // floor plate
  const floorMat = new THREE.MeshStandardMaterial({ map: makeLiftFloorTexture(), roughness: 0.3, metalness: 0.7, envMapIntensity: 1.3, color: 0xc4cfe6 });
  plane(floorMat, 0, 0.022, -34.5, 11.9, 6.9, 0, -Math.PI / 2, {});
  // interior wall panels
  const innerL = conc(2.2, 2.7, 138, { tint: 0x8e9cbb });
  const innerR = conc(2.2, 2.7, 139, { tint: 0x8e9cbb });
  plane(innerL, -5.975, 4.6, -34.5, 6.95, 9.2, Math.PI / 2, 0, {});
  plane(innerR, 5.975, 4.6, -34.5, 6.95, 9.2, -Math.PI / 2, 0, {});
  // ceiling
  plane(conc(1.4, 3.4, 141, { tint: 0x667390 }), 0, 9.18, -34.5, 11.9, 6.9, 0, Math.PI / 2, {});
  for (const cz of [-32.0, -34.2, -36.4]) {
    box(mats.metalDark, 0, 8.98, cz, 11.9, 0.24, 0.36, { cast: false });
    box(neonMat(0x6af3ff, 1.05), 0, 8.95, cz + 0.2, 10.6, 0.04, 0.045, { cast: false });
  }
  // wall pilasters + neon trim + posters
  for (const s of [-1, 1]) {
    for (const pz of [-32.3, -34.2, -36.1]) box(mats.metalDark, s * 5.92, 0, pz, 0.16, 9.2, 0.34, { cast: false });
    box(neonMat(0xffb347, 1.25), s * 5.9, 4.35, -34.5, 0.05, 0.07, 6.7, { cast: false });
    box(neonMat(0x6af3ff, 1.05), s * 5.9, 1.1, -34.5, 0.05, 0.05, 6.7, { cast: false });
    // corner light rails
    for (const rz of [-31.6, -37.2]) {
      box(mats.metalDark, s * 5.68, 0, rz, 0.16, 9.1, 0.16, { cast: false });
      box(neonMat(0x6af3ff, 1.2), s * 5.58, 0.2, rz, 0.035, 8.7, 0.05, { cast: false });
    }
  }
  // hazard band around the chamber floor edges
  for (const s of [-1, 1]) {
    box(neonMat(0xffb347, 0.65), s * 5.55, 0.03, -34.5, 0.12, 0.02, 6.6, { cast: false });
  }
  sign('MIND THE GAP', { x: -5.9, y: 2.4, z: -34.5, w: 2.2, h: 0.42, rotY: Math.PI / 2, color: '#ffcf7a', bg: 'rgba(12,8,16,0.88)', border: true, fontSize: 40 });
  sign('LIFT 09', { x: 5.9, y: 2.5, z: -34.5, w: 2.6, h: 0.62, rotY: -Math.PI / 2, color: '#8fe9ff', bg: 'rgba(5,10,22,0.88)', frame: true, fontSize: 58 });

  // sunrise mural on the back wall
  const muralMat = new THREE.MeshBasicMaterial({ map: makeMuralTexture(), toneMapped: false });
  muralMat.color.setScalar(0.96);
  plane(muralMat, 0, 4.55, -37.88, 8.2, 5.15, 0, 0, {});
  box(mats.metalDark, 0, 7.2, -37.86, 8.9, 0.3, 0.3, { cast: false });
  box(mats.metalDark, 0, 1.86, -37.86, 8.9, 0.3, 0.3, { cast: false });
  for (const s of [-1, 1]) box(mats.metalDark, s * 4.25, 1.86, -37.86, 0.3, 5.64, 0.3, { cast: false });
  ctx.glow(0, 4.6, -37.4, 0xffb866, 7.5, 0.16);

  /* ── the lift pad (moves upward during the ascent) ── */
  const padGroup = new THREE.Group(); padGroup.position.set(0, 0, -34.2); scene.add(padGroup);
  const padDiscMat = new THREE.MeshStandardMaterial({ color: 0x1c2d48, metalness: 0.8, roughness: 0.26, emissive: 0x0a2438, emissiveIntensity: 0.8, envMapIntensity: 1.4 });
  const padDisc = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 2.58, 0.05, 56), padDiscMat);
  padDisc.position.y = 0.028; padDisc.receiveShadow = true; padGroup.add(padDisc);
  // static outer collar
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(2.92, 3.05, 0.09, 56), mats.metalDark);
  collar.position.set(0, 0.04, -34.2); collar.receiveShadow = true; scene.add(collar);
  const padRingA = neonMat(0x6af3ff, 1.5);
  const padRingB = neonMat(0xffb347, 1.3);
  torus(2.43, 0.042, padRingA, 0, 0.07, 0, padGroup);
  torus(1.72, 0.022, padRingB, 0, 0.062, 0, padGroup);
  const padInnerMat = new THREE.MeshBasicMaterial({ color: 0x6af3ff, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const padInner = new THREE.Mesh(new THREE.CircleGeometry(1.62, 48), padInnerMat);
  padInner.rotation.x = -Math.PI / 2; padInner.position.y = 0.058; padGroup.add(padInner);
  const padSpokeMat = neonMat(0x8fe9ff, 1.3);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + Math.PI / 8;
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.016, 0.05), padSpokeMat);
    spoke.position.set(Math.cos(a) * 2.06, 0.058, Math.sin(a) * 2.06); spoke.rotation.y = -a; padGroup.add(spoke);
  }
  // a little meow-cat emblem on the pad centre
  const emblemMat = neonMat(0xffb347, 1.15);
  const emb = new THREE.Mesh(new THREE.RingGeometry(0.46, 0.52, 24), emblemMat);
  emb.rotation.x = -Math.PI / 2; emb.position.y = 0.06; padGroup.add(emb);
  // ascending light shafts (static relative to chamber)
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x6af3ff, transparent: true, opacity: 0.03, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 2.5, 9.0, 40, 1, true), beamMat);
  beam.position.set(0, 4.52, -34.2); scene.add(beam);
  const beamCoreMat = new THREE.MeshBasicMaterial({ color: 0xffe2a8, transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const beamCore = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 1.25, 8.95, 28, 1, true), beamCoreMat);
  beamCore.position.set(0, 4.5, -34.2); scene.add(beamCore);
  const ceilRingMat = neonMat(0x6af3ff, 1.25);
  torus(2.35, 0.09, ceilRingMat, 0, 8.88, -34.2);
  torus(1.2, 0.05, neonMat(0xffb347, 1.3), 0, 8.86, -34.2);
  const ceilGlow = ctx.glow(0, 8.7, -34.2, 0xffd08a, 7.0, 0.0);
  const padLight = ctx.light(0x86b6ff, 0, 20, 0, 4.2, -34.2);

  /* ── core sockets on the west side of the chamber ── */
  const sockets = [];
  for (let i = 0; i < 3; i++) {
    const sx = -4.35, sz = -32.55 - i * 1.65;
    box(mats.metalDark, sx, 0, sz, 0.58, 1.05, 0.58, { cast: false });
    ctx.addCollider(sx, 0, sz, 0.62, 1.3, 0.62);
    box(mats.metal, sx, 1.05, sz, 0.68, 0.09, 0.68, { cast: false });
    const orbMat = new THREE.MeshStandardMaterial({ color: 0x1b2a3e, emissive: 0x0a1a2a, emissiveIntensity: 0.5, roughness: 0.25, metalness: 0.45, toneMapped: false });
    ctx.sphere(orbMat, 0.17, sx, 1.31, sz, { seg: 16, seg2: 12, cast: false });
    torusRingStatic(sx, 1.31, sz);
    ctx.glow(sx, 1.31, sz, 0x6af3ff, 0.0, 0.0);
    sockets.push({ orbMat, glow: null, x: sx, y: 1.31, z: sz });
  }
  const socketRings = [];
  for (const sq of sockets) {
    const rm = new THREE.Mesh(new THREE.TorusGeometry(0.225, 0.018, 6, 24), neonMat(0x3d6f8a, 0.8));
    rm.position.set(sq.x, sq.y, sq.z); rm.rotation.x = 0.5; scene.add(rm); socketRings.push(rm); sq.ringMat = rm.material;
  }
  function torusRingStatic() {}

  /* ── station terminal console (forecourt, east of the portal) ── */
  const tx = 4.9, tz = -29.35;
  box(mats.metalDark, tx, 0, tz, 1.15, 1.08, 0.55, { cast: false });
  ctx.addCollider(tx, 0, tz, 1.2, 1.15, 0.62);
  box(mats.metal, tx, 1.08, tz, 1.38, 0.12, 0.82, { cast: false });
  box(mats.metalDark, tx, 1.18, tz - 0.16, 1.28, 0.98, 0.2, { cast: false });
  box(neonMat(0x6af3ff, 1.35), tx, 0.12, tz + 0.285, 0.9, 0.06, 0.035, { cast: false });
  box(mats.metal, tx - 0.5, 1.2, tz + 0.1, 0.08, 0.7, 0.5, { cast: false });
  box(mats.metal, tx + 0.5, 1.2, tz + 0.1, 0.08, 0.7, 0.5, { cast: false });
  // keypad slab
  box(mats.metalDark, tx, 1.2, tz + 0.33, 0.86, 0.045, 0.3, { cast: false });
  for (let i = 0; i < 4; i++) box(neonMat(i === 3 ? 0xffb347 : 0x6af3ff, 1.2), tx - 0.3 + i * 0.2, 1.25, tz + 0.34, 0.11, 0.02, 0.12, { cast: false });
  const termMat = new THREE.MeshBasicMaterial({ map: makeTerminalScreenTexture('idle', 0), toneMapped: false });
  const scr = plane(termMat, tx, 1.65, tz + 0.195, 1.14, 0.85, 0, -0.1, {});
  const termGlow = ctx.glow(tx, 1.65, tz + 0.5, 0x6af3ff, 3.2, 0.26);
  ctx.light(0x6adfff, 7, 8, tx, 1.8, tz + 0.7);

  /* ── forecourt & interior fill lights ── */
  ctx.light(0x8eb6ff, 22, 24, 0, 8.2, -27.2);
  ctx.light(0xffc27a, 8, 12, -10.8, 2.6, -29.0);

  /* ── dynamic state ── */
  let cores = 0, active = false, power = 0, ascend = 0, boardOpen = false;
  const ASCEND_H = 6.6;
  const station = {
    pad: { x: 0, z: -34.2, radius: 2.35, height: ASCEND_H },
    terminal: {
      x: tx, z: tz + 0.25, screen: scr,
      setState(state, c = 0) {
        const old = termMat.map;
        termMat.map = makeTerminalScreenTexture(state, c);
        termMat.needsUpdate = true;
        if (old) old.dispose();
        const warm = c >= 3 || state === 'open';
        termGlow.material.color.set(warm ? 0xffb04a : 0x6af3ff);
      },
    },
    setCores(n) {
      cores = Math.max(0, Math.min(3, n));
      sockets.forEach((sq, i) => {
        const on = i < cores;
        sq.orbMat.color.set(on ? 0x0e4658 : 0x1b2a3e);
        sq.orbMat.emissive.set(on ? 0x62efff : 0x0a1a2a);
        sq.orbMat.emissiveIntensity = on ? 2.8 : 0.5;
        sq.ringMat.color.set(on ? 0x9ff6ff : 0x3d6f8a).multiplyScalar(on ? 1.9 : 0.8);
      });
      setBoard(cores >= 3 || active);
    },
    setActive(v) {
      active = !!v;
      if (active) setBoard(true);
    },
    setAscend(k) {
      ascend = Math.max(0, Math.min(1, k));
      padGroup.position.y = ascend * ASCEND_H;
    },
    get power() { return power; },
    get cores() { return cores; },
    get active() { return active; },
  };

  function setBoard(open) {
    if (open === boardOpen) return;
    boardOpen = open;
    const oldB = billboardMat.map, oldD = boardMat.map;
    billboardMat.map = makeBillboardTexture(open);
    boardMat.map = makeBoardTexture(open);
    billboardMat.needsUpdate = true; boardMat.needsUpdate = true;
    if (oldB) oldB.dispose(); if (oldD) oldD.dispose();
  }

  const cCyan = new THREE.Color(0x6af3ff), cWarm = new THREE.Color(0xffb347), cGold = new THREE.Color(0xffd98a);
  const tmp = new THREE.Color();
  station.update = (t, dt) => {
    power = Math.max(0, Math.min(1, power + (active ? 1 : -1) * dt * 1.1));
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.4);
    // pad colours & glow
    tmp.copy(cCyan).lerp(cWarm, power);
    padRingA.color.copy(tmp).multiplyScalar(1.2 + power * (1.0 + pulse * 0.5) + ascend * 1.2);
    padRingB.color.copy(tmp).lerp(cCyan, 0.5).multiplyScalar(1.0 + power * 0.8);
    ceilRingMat.color.copy(tmp).multiplyScalar(1.0 + power * 0.9);
    padInnerMat.color.copy(tmp);
    padInnerMat.opacity = 0.08 + power * (0.16 + pulse * 0.08) + ascend * 0.25;
    padDiscMat.emissive.copy(tmp).multiplyScalar(0.35);
    padDiscMat.emissiveIntensity = 0.7 + power * 1.7 + pulse * 0.4 + ascend * 2.0;
    // beam
    const co = cores / 3;
    beamMat.color.copy(cCyan).lerp(cGold, Math.max(power * 0.6, ascend));
    beamMat.opacity = 0.015 + co * 0.02 + power * (0.075 + pulse * 0.025) + ascend * 0.16;
    beamCoreMat.opacity = power * (0.03 + pulse * 0.015) + ascend * 0.2;
    beam.rotation.y += dt * 0.12; beamCore.rotation.y -= dt * 0.2;
    ceilGlow.material.color.copy(tmp);
    ceilGlow.material.opacity = power * (0.28 + pulse * 0.1) + ascend * 0.4;
    padLight.color.copy(tmp);
    padLight.intensity = power * (11 + pulse * 4) + ascend * 46;
    // socket pulse when lit
    sockets.forEach((sq, i) => {
      if (i < cores) sq.orbMat.emissiveIntensity = 2.3 + Math.sin(t * 3.1 + i * 1.7) * 0.6 + power * 0.5;
    });
    // terminal glow pulse
    termGlow.material.opacity = 0.2 + 0.08 * Math.sin(t * 2.8) + (cores >= 3 ? 0.1 : 0);
    // mural brightens when powered
    muralMat.color.setScalar(0.9 + power * 0.25 + ascend * 0.2);
  };
  ctx.modules.update.push(station.update);

  // initial visual sync
  station.setCores(0);
  station.terminal.setState('idle', 0);
  ctx.station = station;
  ctx.spots.stationTerminal = { x: tx, y: 1.65, z: tz + 0.5 };
  ctx.spots.liftPad = { x: 0, y: 1.2, z: -34.2 };
  return station;
}
