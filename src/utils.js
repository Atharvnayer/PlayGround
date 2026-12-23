import * as THREE from 'three';

/* ───────────── deterministic random & math ───────────── */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (current, target, lambda, dt) => lerp(current, target, 1 - Math.exp(-lambda * dt));
export const smoothstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const TAU = Math.PI * 2;
export function angleDelta(from, to) { let d = (to - from) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
export function dampAngle(current, target, lambda, dt) { return current + angleDelta(current, target) * (1 - Math.exp(-lambda * dt)); }
export function easeInOut(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
export function easeOutCubic(t) { return 1 - Math.pow(1 - t, 3); }
export function easeOutBack(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }

/* ───────────── canvas texture helpers ───────────── */
export function canvasTexture(width, height, draw, opts = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width; canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = opts.linear ? THREE.NoColorSpace : THREE.SRGBColorSpace;
  tex.anisotropy = opts.anisotropy ?? 4;
  if (opts.repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(opts.repeat[0], opts.repeat[1]);
  }
  tex.needsUpdate = true;
  return tex;
}

export function makeConcreteTexture(seed = 1, base = '#1b2234', light = '#3b4863', dark = '#0b0f1c') {
  const rnd = mulberry32(seed);
  return canvasTexture(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, base); g.addColorStop(0.5, dark); g.addColorStop(1, base);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // broad blotches
    for (let i = 0; i < 26; i++) {
      const x = rnd() * w, y = rnd() * h, r = 30 + rnd() * 120;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      const c = rnd() > 0.5 ? light : dark;
      rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.08 + rnd() * 0.12;
      ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    ctx.globalAlpha = 1;
    // grain
    for (let i = 0; i < 5200; i++) {
      const x = rnd() * w, y = rnd() * h, s = rnd() * 2.4 + 0.4;
      ctx.fillStyle = rnd() > 0.55 ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.16)';
      ctx.fillRect(x, y, s, s);
    }
    // panel seams
    ctx.strokeStyle = 'rgba(0,0,0,0.38)'; ctx.lineWidth = 3;
    for (let y = 128; y < h; y += 128) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.06)'; ctx.lineWidth = 1;
    for (let y = 131; y < h; y += 128) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    for (const x of [128, 384]) { ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    // drip stains
    for (let i = 0; i < 14; i++) {
      const x = rnd() * w, len = 50 + rnd() * 190, wid = 2 + rnd() * 8;
      const lg = ctx.createLinearGradient(0, 0, 0, len);
      lg.addColorStop(0, 'rgba(0,0,0,0.36)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lg; ctx.fillRect(x, 0, wid, len);
    }
    // cracks
    ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 1.2;
    for (let i = 0; i < 10; i++) {
      let x = rnd() * w, y = rnd() * h; ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 7; k++) { x += (rnd() - 0.5) * 50; y += rnd() * 34; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  }, { repeat: [1, 1] });
}

export function makePanelTexture(seed = 3, base = '#141b2c', trim = '#26344f', accent = '#ff8b3d') {
  const rnd = mulberry32(seed);
  return canvasTexture(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, 0);
    g.addColorStop(0, '#0d1322'); g.addColorStop(0.5, base); g.addColorStop(1, '#0c111e');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // vertical ribs
    for (let x = 0; x < w; x += 64) {
      ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.fillRect(x, 0, 5, h);
      ctx.fillStyle = 'rgba(255,255,255,0.055)'; ctx.fillRect(x + 5, 0, 2, h);
    }
    // horizontal panel bands
    for (let y = 0; y < h; y += 170) {
      ctx.fillStyle = trim; ctx.fillRect(0, y, w, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(0, y, w, 2);
      ctx.fillStyle = 'rgba(0,0,0,0.32)'; ctx.fillRect(0, y + 9, w, 5);
      for (let x = 26; x < w; x += 64) {
        ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.arc(x, y + 26, 3, 0, TAU); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.beginPath(); ctx.arc(x - 1, y + 25, 1.2, 0, TAU); ctx.fill();
      }
    }
    // grime
    for (let i = 0; i < 1600; i++) {
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.14)';
      ctx.fillRect(rnd() * w, rnd() * h, rnd() * 3 + 1, rnd() * 7 + 1);
    }
    // hazard chevrons on a few panels
    ctx.strokeStyle = accent; ctx.globalAlpha = 0.36; ctx.lineWidth = 5;
    for (let y = 352; y < 432; y += 16) {
      for (let x = -40; x < w + 40; x += 28) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 18, y + 12); ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
  }, { repeat: [1, 1] });
}

export function makeAsphaltTexture(seed = 7) {
  const rnd = mulberry32(seed);
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#0c111e'); g.addColorStop(0.45, '#080c16'); g.addColorStop(1, '#0e1422');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // large wet patches
    for (let i = 0; i < 42; i++) {
      const x = rnd() * w, y = rnd() * h, r = 40 + rnd() * 160;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      const col = rnd() > 0.5 ? 'rgba(54,90,140,0.13)' : 'rgba(0,0,0,0.28)';
      rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // aggregate specks
    for (let i = 0; i < 9000; i++) {
      const x = rnd() * w, y = rnd() * h;
      ctx.fillStyle = rnd() > 0.5 ? 'rgba(170,200,255,0.06)' : 'rgba(0,0,0,0.24)';
      ctx.fillRect(x, y, 1 + rnd() * 2.6, 1 + rnd() * 2.6);
    }
    // cracks
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) {
      let x = rnd() * w, y = rnd() * h; ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 10; k++) { x += (rnd() - 0.5) * 80; y += (rnd() - 0.3) * 60; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // faint road paint scuffs
    ctx.globalAlpha = 0.12; ctx.fillStyle = '#d8c06b';
    ctx.fillRect(60, 512, 260, 12); ctx.fillRect(470, 512, 180, 12);
    ctx.globalAlpha = 1;
  }, { repeat: [8, 8], anisotropy: 8 });
}

export function makeGrateTexture() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#0b111d'; ctx.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 16) {
      const g = ctx.createLinearGradient(0, y, 0, y + 16);
      g.addColorStop(0, '#3a4a67'); g.addColorStop(0.35, '#1c263b'); g.addColorStop(0.65, '#090d17'); g.addColorStop(1, '#020409');
      ctx.fillStyle = g; ctx.fillRect(0, y, w, 16);
    }
    for (let x = 0; x < w; x += 64) { ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x, 0, 3, h); ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(x + 3, 0, 1, h); }
  }, { repeat: [2, 2] });
}

export function makeStripeTexture(c1 = '#ff7a2f', c2 = '#ffe3ba', stripe = 42) {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = c2; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = c1;
    for (let x = -h; x < w + h; x += stripe * 2) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + stripe, 0); ctx.lineTo(x + stripe - h, h); ctx.lineTo(x - h, h); ctx.closePath(); ctx.fill();
    }
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, 'rgba(0,0,0,0.25)'); g.addColorStop(0.3, 'rgba(255,255,255,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0.36)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }, { repeat: [1, 1] });
}

export function makeBuildingTexture(seed = 1, palette = ['#6af3ff', '#ffb347', '#ff5e9e', '#ffe6bf', '#7d8cff']) {
  const rnd = mulberry32(seed);
  return canvasTexture(256, 512, (ctx, w, h) => {
    ctx.fillStyle = '#0a0f1e'; ctx.fillRect(0, 0, w, h);
    // facade texture
    ctx.fillStyle = '#10182b'; ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 800; i++) { ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.16)'; ctx.fillRect(rnd() * w, rnd() * h, rnd() * 3 + 1, rnd() * 5 + 1); }
    const cols = 5, rows = 12, cw = w / cols, ch = h / rows;
    for (let r = 0; r < rows; r++) {
      ctx.fillStyle = 'rgba(0,0,0,0.38)'; ctx.fillRect(0, r * ch + ch - 5, w, 5);
      for (let c = 0; c < cols; c++) {
        const x = c * cw + 9, y = r * ch + 10, ww = cw - 18, hh = ch - 22;
        const lit = rnd() < 0.3;
        if (lit) {
          const col = palette[Math.floor(rnd() * palette.length)];
          ctx.fillStyle = col; ctx.globalAlpha = 0.32 + rnd() * 0.5;
          ctx.fillRect(x, y, ww, hh);
          ctx.globalAlpha = 0.18; ctx.fillStyle = '#000';
          if (rnd() > 0.5) { ctx.fillRect(x, y, ww, hh * 0.35); }
          ctx.globalAlpha = 1;
          // silhouettes / blinds
          ctx.fillStyle = 'rgba(3,6,15,0.7)';
          if (rnd() > 0.55) ctx.fillRect(x + ww * 0.2, y + hh * 0.45, ww * 0.25, hh * 0.55);
          if (rnd() > 0.5) { for (let k = 0; k < 4; k++) ctx.fillRect(x, y + hh * (0.2 + k * 0.16), ww, 2); }
        } else {
          const g = ctx.createLinearGradient(x, y, x + ww, y + hh);
          g.addColorStop(0, '#1a2742'); g.addColorStop(1, '#070b14');
          ctx.fillStyle = g; ctx.fillRect(x, y, ww, hh);
          ctx.fillStyle = 'rgba(106,180,255,0.08)'; ctx.fillRect(x, y, ww * 0.4, hh * 0.35);
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, ww, hh);
        ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(x - 4, y + hh + 3, ww + 8, 2);
      }
    }
    // vertical edges
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, 5, h); ctx.fillRect(w - 5, 0, 5, h);
  }, { repeat: [1, 1] });
}

/* ───────────── neon sign texture ───────────── */
export function makeSignTexture(text, opts = {}) {
  const {
    width = 512, height = 160, color = '#6af3ff', color2 = null, vertical = false,
    bg = 'rgba(4, 8, 18, 0.84)', border = true, fontSize = null, weight = 900,
    font = 'Orbitron', sub = null, padding = 18, rounded = true, glow = 28, raw = null
  } = opts;
  return canvasTexture(width, height, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    if (bg && bg !== 'none') {
      const r = rounded ? 14 : 0;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(1, 1, w - 2, h - 2, r); else ctx.rect(1, 1, w - 2, h - 2);
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, bg); g.addColorStop(1, 'rgba(2, 5, 12, 0.92)');
      ctx.fillStyle = g; ctx.fill();
      // hidden tubes / inner glow wash
      const rg = ctx.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.6);
      rg.addColorStop(0, hexA(color, 0.16)); rg.addColorStop(1, hexA(color, 0));
      ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
    }
    if (border) {
      ctx.save();
      ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.shadowColor = color; ctx.shadowBlur = 14; ctx.globalAlpha = 0.9;
      const r = rounded ? 12 : 0;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(5, 5, w - 10, h - 10, r); else ctx.rect(5, 5, w - 10, h - 10);
      ctx.stroke();
      ctx.restore();
    }
    // scanlines
    ctx.save(); ctx.globalAlpha = 0.09; ctx.fillStyle = '#000';
    for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1.5);
    ctx.restore();

    const drawNeonText = (t, x, y, size, fill, stroke = true, weightLocal = weight, fontLocal = font, maxWidth = w - padding * 2) => {
      ctx.save();
      ctx.font = `${weightLocal} ${size}px ${fontLocal}, "Trebuchet MS", sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      if (stroke) { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(1.5, size * 0.035); ctx.strokeStyle = fill; ctx.shadowColor = fill; ctx.shadowBlur = glow * 1.5; ctx.strokeText(t, x, y, maxWidth); ctx.strokeText(t, x, y, maxWidth); }
      ctx.shadowColor = fill; ctx.shadowBlur = glow;
      ctx.fillStyle = fill; ctx.globalAlpha = 0.92; ctx.fillText(t, x, y, maxWidth);
      ctx.shadowBlur = glow * 0.35; ctx.globalAlpha = 0.72; ctx.fillStyle = '#ffffff'; ctx.fillText(t, x, y, maxWidth);
      ctx.restore();
    };

    if (vertical) {
      const chars = Array.from(text);
      const topPad = padding + 14, bottomPad = (sub ? 42 : 14) + padding;
      const avail = h - topPad - bottomPad;
      const size = fontSize ?? Math.min(avail / chars.length * 0.92, w - padding * 2);
      const step = avail / chars.length;
      chars.forEach((ch, i) => {
        drawNeonText(ch, w / 2, topPad + step * (i + 0.5), size, color2 && i % 2 ? color2 : color, true);
      });
      if (sub) drawNeonText(sub, w / 2, h - padding - 20, 22, color2 || color, false, 700, 'Rajdhani');
    } else {
      const subH = sub ? 36 : 0;
      const cjk = /[\u2e80-\u9fff\uf900-\ufaff]/.test(text);
      const charFactor = cjk ? 0.92 : 0.64;
      const availH = h - padding * 2 - subH;
      const size = fontSize ?? Math.min((w - padding * 2) / Math.max(1, Array.from(text).length * charFactor), availH * 0.7);
      const y = sub ? h / 2 - subH * 0.36 : h / 2 + 2;
      drawNeonText(text, w / 2, y, size, color, true);
      if (sub) drawNeonText(sub, w / 2, h - padding - 16, 24, color2 || color, false, 700, 'Rajdhani');
    }
    if (raw) raw(ctx, w, h);
  }, { anisotropy: 8 });
}

function hexA(hex, a) {
  const c = new THREE.Color(hex);
  return `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${a})`;
}

export function makeBillboardTexture(open = false) {
  return canvasTexture(1024, 420, (ctx, w, h) => {
    // backdrop
    const g = ctx.createLinearGradient(0, 0, w, h);
    if (open) { g.addColorStop(0, '#2b1a3f'); g.addColorStop(0.5, '#4b2547'); g.addColorStop(1, '#1c152b'); }
    else { g.addColorStop(0, '#081225'); g.addColorStop(0.55, '#111a43'); g.addColorStop(1, '#1d0f35'); }
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // perspective grid
    ctx.save(); ctx.globalAlpha = 0.18; ctx.strokeStyle = open ? '#ffd58a' : '#5fdcff'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 13; i++) { const x = i * 92 - 40; ctx.beginPath(); ctx.moveTo(512 + (x - 512) * 0.2, 120); ctx.lineTo(x - 100, h); ctx.stroke(); }
    for (let i = 0; i < 7; i++) { const y = 150 + Math.pow(i / 6, 1.7) * (h - 150); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    ctx.restore();

    // header strip
    ctx.fillStyle = open ? '#ffe6b8' : '#6af3ff';
    ctx.fillRect(0, 0, w, 7);
    ctx.font = '600 22px Rajdhani, sans-serif'; ctx.fillStyle = open ? 'rgba(255,230,184,0.82)' : 'rgba(150,227,255,0.82)'; ctx.textBaseline = 'middle';
    ctx.fillText(open ? 'MIDTOWN TRANSIT AUTHORITY  //  SURFACE LINE OPEN' : 'MIDTOWN MUNICIPAL BROADCAST  //  CHANNEL 09', 44, 42);
    ctx.textAlign = 'right'; ctx.fillStyle = '#ff8b3d';
    ctx.fillText(open ? '● SUNRISE 05:12' : '● LIVE  02:47', w - 44, 42);
    ctx.textAlign = 'left';

    // left copy
    if (open) {
      ctx.save();
      ctx.font = '900 112px Orbitron, sans-serif'; ctx.shadowColor = '#ffc25e'; ctx.shadowBlur = 30;
      ctx.fillStyle = '#fff4d9'; ctx.fillText('THE WAY', 40, 172);
      ctx.fillStyle = '#ffb347'; ctx.fillText('OUT', 42, 292);
      ctx.restore();
      ctx.font = '600 31px Rajdhani, sans-serif'; ctx.fillStyle = 'rgba(255,238,214,0.9)';
      ctx.fillText('SURFACE LIFT 09  ·  NOW BOARDING', 48, 356);
    } else {
      ctx.save();
      ctx.font = '900 108px Orbitron, sans-serif'; ctx.shadowColor = '#5fdcff'; ctx.shadowBlur = 26;
      ctx.fillStyle = '#f4f6ff'; ctx.fillText('NO WAY', 40, 172);
      ctx.fillStyle = '#ff9a3c'; ctx.shadowColor = '#ff6a2c'; ctx.fillText('OUT', 42, 292);
      ctx.restore();
      // glitch bars
      for (let i = 0; i < 6; i++) { ctx.fillStyle = i % 2 ? 'rgba(255,79,157,0.5)' : 'rgba(106,243,255,0.45)'; ctx.fillRect(30 + i * 27, 300 + (i % 2) * 7, 220 - i * 18, 4); }
      ctx.font = '600 31px Rajdhani, sans-serif'; ctx.fillStyle = 'rgba(195,214,255,0.88)';
      ctx.fillText('THE SURFACE IS A MYTH. STAY IN MIDTOWN.', 48, 356);
    }
    // cat emblem right
    ctx.save();
    ctx.translate(812, 212);
    // rings
    for (let i = 0; i < 3; i++) {
      ctx.strokeStyle = open ? `rgba(255,214,138,${0.5 - i * 0.12})` : `rgba(106,243,255,${0.5 - i * 0.12})`;
      ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, 128 + i * 28, 0.3 + i, 5.6 + i); ctx.stroke();
      ctx.setLineDash([5, 12]); ctx.beginPath(); ctx.arc(0, 0, 118 - i * 14, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
    }
    // cat head silhouette
    ctx.shadowColor = open ? '#ffbd5c' : '#ff7a3c'; ctx.shadowBlur = 28;
    const cg = ctx.createLinearGradient(-90, -90, 90, 90);
    if (open) { cg.addColorStop(0, '#fff0c9'); cg.addColorStop(1, '#ff8c3f'); } else { cg.addColorStop(0, '#ffb057'); cg.addColorStop(1, '#ff4d8f'); }
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.moveTo(-82, -8); ctx.lineTo(-92, -96); ctx.lineTo(-32, -62);
    ctx.quadraticCurveTo(0, -78, 32, -62); ctx.lineTo(92, -96); ctx.lineTo(82, -8);
    ctx.quadraticCurveTo(102, 42, 54, 78); ctx.quadraticCurveTo(0, 108, -54, 78); ctx.quadraticCurveTo(-102, 42, -82, -8); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0;
    // eyes
    ctx.fillStyle = '#0a0d1b';
    ctx.beginPath(); ctx.ellipse(-36, 8, 12, 19, -0.12, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(36, 8, 12, 19, 0.12, 0, TAU); ctx.fill();
    ctx.fillStyle = open ? '#b8ff5a' : '#6af3ff';
    ctx.beginPath(); ctx.ellipse(-35, 8, 3.2, 13, -0.12, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(37, 8, 3.2, 13, 0.12, 0, TAU); ctx.fill();
    // nose + mouth
    ctx.fillStyle = '#2b0b12'; ctx.beginPath(); ctx.moveTo(-8, 34); ctx.lineTo(8, 34); ctx.lineTo(0, 44); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2b0b12'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 44); ctx.quadraticCurveTo(-4, 58, -18, 54); ctx.moveTo(0, 44); ctx.quadraticCurveTo(4, 58, 18, 54); ctx.stroke();
    // stripes
    ctx.strokeStyle = 'rgba(50,14,24,0.6)'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(0, -58); ctx.lineTo(0, -38); ctx.moveTo(-19, -56); ctx.lineTo(-14, -40); ctx.moveTo(19, -56); ctx.lineTo(14, -40); ctx.stroke();
    ctx.restore();

    // scanlines + noise
    ctx.fillStyle = 'rgba(0,0,0,0.16)'; for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1.5);
    ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 6; ctx.strokeRect(3, 3, w - 6, h - 6);
  }, { anisotropy: 8 });
}

export function makeFaceTexture(kind = 'happy', accent = '#6af3ff', label = '') {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#050a14'; ctx.fillRect(0, 0, w, h);
    // screen glass gradient
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, hexA(accent, 0.16)); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = hexA(accent, 0.55); ctx.lineWidth = 6; ctx.strokeRect(6, 6, w - 12, h - 12);
    ctx.shadowColor = accent; ctx.shadowBlur = 18; ctx.fillStyle = accent; ctx.strokeStyle = accent; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const eye = (x, y, rx, ry, mode = 'open') => {
      if (mode === 'happy') { ctx.lineWidth = 11; ctx.beginPath(); ctx.arc(x, y + 8, 22, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); }
      else if (mode === 'blink') { ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(x - 22, y); ctx.lineTo(x + 22, y); ctx.stroke(); }
      else { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, TAU); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#04101a'; ctx.beginPath(); ctx.ellipse(x + 4, y - 2, rx * 0.35, ry * 0.55, 0, 0, TAU); ctx.fill(); ctx.fillStyle = accent; ctx.shadowBlur = 18; }
    };
    if (kind === 'happy') { eye(82, 102, 20, 26); eye(174, 102, 20, 26); ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(128, 140, 36, 0.15, Math.PI - 0.15); ctx.stroke(); }
    else if (kind === 'wink') { eye(82, 102, 20, 26); eye(174, 102, 0, 0, 'happy'); ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(128, 142, 32, 0.15, Math.PI - 0.15); ctx.stroke(); }
    else if (kind === 'flat') { eye(82, 106, 19, 23); eye(174, 106, 19, 23); ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(104, 168); ctx.lineTo(152, 168); ctx.stroke(); }
    else if (kind === 'cool') { ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(58, 100); ctx.lineTo(102, 100); ctx.moveTo(154, 100); ctx.lineTo(198, 100); ctx.stroke(); ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(128, 138, 24, 0.1, Math.PI * 0.55); ctx.stroke(); }
    else if (kind === 'sleepy') { eye(82, 106, 20, 24, 'blink'); eye(174, 106, 20, 24, 'blink'); ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(128, 162, 14, 0, Math.PI); ctx.stroke(); }
    else if (kind === 'cat') { // little robot cat face
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(58, 96); ctx.lineTo(64, 50); ctx.lineTo(98, 76); ctx.moveTo(198, 96); ctx.lineTo(192, 50); ctx.lineTo(158, 76); ctx.stroke();
      eye(88, 118, 16, 22); eye(168, 118, 16, 22);
      ctx.beginPath(); ctx.moveTo(112, 158); ctx.lineTo(128, 170); ctx.lineTo(144, 158); ctx.stroke();
      ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(34, 140); ctx.lineTo(62, 146); ctx.moveTo(28, 164); ctx.lineTo(60, 162); ctx.moveTo(222, 140); ctx.lineTo(194, 146); ctx.moveTo(228, 164); ctx.lineTo(196, 162); ctx.stroke();
    }
    ctx.shadowBlur = 0;
    if (label) { ctx.font = '700 18px Rajdhani, sans-serif'; ctx.fillStyle = hexA(accent, 0.65); ctx.textAlign = 'center'; ctx.fillText(label, 128, 230); }
    // scanlines
    ctx.fillStyle = 'rgba(0,0,0,0.2)'; for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1.4);
  }, { anisotropy: 4 });
}

export function makeGlowTexture(inner = 'rgba(255,255,255,1)', mid = 'rgba(255,255,255,0.35)') {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, inner); g.addColorStop(0.28, mid); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  });
}

export function makeSteamTexture() {
  return canvasTexture(128, 128, (ctx, w, h) => {
    const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(0.4, 'rgba(220,235,255,0.28)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // wispy lobes
    const rnd = mulberry32(91);
    for (let i = 0; i < 12; i++) {
      const x = 24 + rnd() * 80, y = 24 + rnd() * 80, r = 12 + rnd() * 22;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, 'rgba(255,255,255,0.12)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
}

export function makePuddleAlpha() {
  return canvasTexture(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, w, h);
    const g = ctx.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w * 0.48);
    g.addColorStop(0, '#fff'); g.addColorStop(0.55, '#e8e8e8'); g.addColorStop(0.82, '#777'); g.addColorStop(1, '#000');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w * 0.44, h * 0.36, 0.22, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(w * 0.36, h * 0.62, w * 0.22, h * 0.17, -0.3, 0, TAU); ctx.fill();
    ctx.beginPath(); ctx.ellipse(w * 0.68, h * 0.35, w * 0.2, h * 0.16, 0.5, 0, TAU); ctx.fill();
    // soften edges
    ctx.globalCompositeOperation = 'destination-in';
    const rg = ctx.createRadialGradient(w / 2, h / 2, w * 0.2, w / 2, h / 2, w * 0.5);
    rg.addColorStop(0, 'rgba(255,255,255,1)'); rg.addColorStop(0.8, 'rgba(255,255,255,0.92)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg; ctx.fillRect(0, 0, w, h);
  }, { linear: true });
}

export function makeGroundDecalTexture() {
  return canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const cx = w / 2, cy = h / 2;
    ctx.translate(cx, cy);
    ctx.lineCap = 'round';
    const ring = (r, lw, color, dash = null, alpha = 1) => {
      ctx.save(); ctx.globalAlpha = alpha; ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.shadowColor = color; ctx.shadowBlur = 16;
      if (dash) ctx.setLineDash(dash);
      ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke(); ctx.restore();
    };
    ring(430, 5, '#5cd8ff', [40, 22], 0.7);
    ring(360, 2.5, '#5cd8ff', null, 0.5);
    ring(300, 13, '#ff9a3c', [210, 125], 0.6);
    ring(250, 2, '#96b9ff', [8, 14], 0.55);
    ring(150, 4, '#ff9a3c', null, 0.5);
    // tick marks
    ctx.save(); ctx.strokeStyle = '#84e8ff'; ctx.globalAlpha = 0.55; ctx.lineWidth = 3;
    for (let i = 0; i < 48; i++) { const a = (i / 48) * TAU; const r0 = i % 4 === 0 ? 378 : 392, r1 = 414; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.stroke(); }
    ctx.restore();
    // directional chevrons toward station
    ctx.save(); ctx.globalAlpha = 0.42; ctx.strokeStyle = '#ff9a3c'; ctx.lineWidth = 8; ctx.shadowColor = '#ff9a3c'; ctx.shadowBlur = 14;
    for (let i = 0; i < 3; i++) { const y = -405 - i * 40; ctx.beginPath(); ctx.moveTo(-36, y + 24); ctx.lineTo(0, y - 10); ctx.lineTo(36, y + 24); ctx.stroke(); }
    ctx.restore();
    // labels
    ctx.save(); ctx.fillStyle = 'rgba(160,220,255,0.62)'; ctx.font = '700 26px Orbitron, sans-serif'; ctx.textAlign = 'center'; ctx.shadowColor = '#5cd8ff'; ctx.shadowBlur = 10;
    ctx.fillText('SECTOR 09', 0, -306); ctx.fillStyle = 'rgba(255,170,90,0.7)'; ctx.font = '700 20px Orbitron, sans-serif'; ctx.fillText('NIGHT MARKET', 0, 322);
    ctx.restore();
    // radial spokes
    ctx.save(); ctx.strokeStyle = 'rgba(125,170,255,0.25)'; ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 155, Math.sin(a) * 155); ctx.lineTo(Math.cos(a) * 285, Math.sin(a) * 285); ctx.stroke(); }
    ctx.restore();
  }, { anisotropy: 8 });
}

export function makeTerminalScreenTexture(state = 'idle', cores = 0) {
  return canvasTexture(512, 384, (ctx, w, h) => {
    ctx.fillStyle = '#04101a'; ctx.fillRect(0, 0, w, h);
    const accent = state === 'docked' ? '#7ce4ff' : (cores >= 3 || state === 'open' ? '#ffb347' : '#6af3ff');
    const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, hexA(accent, 0.22)); g.addColorStop(0.5, 'rgba(0,0,0,0)'); g.addColorStop(1, hexA(accent, 0.1));
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = hexA(accent, 0.7); ctx.lineWidth = 6; ctx.strokeRect(8, 8, w - 16, h - 16);
    ctx.fillStyle = accent; ctx.font = '700 20px Rajdhani, sans-serif'; ctx.fillText('MIDTOWN TRANSIT // LIFT 09', 30, 46);
    ctx.textAlign = 'right'; ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fillText('NODE 09-A', w - 30, 46); ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(30, 60, w - 60, 2);
    // core sockets
    const labels = ['CORE A', 'CORE B', 'CORE C'];
    for (let i = 0; i < 3; i++) {
      const x = 50 + i * 145, y = 108, on = i < cores;
      ctx.save();
      ctx.strokeStyle = on ? '#6af3ff' : 'rgba(140,170,210,0.4)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(x + 40, y); ctx.lineTo(x + 74, y + 34); ctx.lineTo(x + 40, y + 68); ctx.lineTo(x + 6, y + 34); ctx.closePath(); ctx.stroke();
      if (on) { ctx.fillStyle = '#6af3ff'; ctx.shadowColor = '#6af3ff'; ctx.shadowBlur = 24; ctx.beginPath(); ctx.moveTo(x + 40, y + 18); ctx.lineTo(x + 56, y + 34); ctx.lineTo(x + 40, y + 50); ctx.lineTo(x + 24, y + 34); ctx.closePath(); ctx.fill(); }
      ctx.restore();
      ctx.fillStyle = on ? '#c9fbff' : 'rgba(160,180,210,0.55)'; ctx.font = '700 18px Rajdhani, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(labels[i], x + 40, y + 96); ctx.textAlign = 'left';
    }
    // status
    let msg;
    if (state === 'docked') msg = 'LUMEN // STANDBY';
    else if (state === 'linked') msg = cores >= 3 ? 'LUMEN ONLINE — ALL CORES FOUND' : `LUMEN ONLINE — AWAITING CORES ${cores}/3`;
    else if (state === 'open') msg = 'LIFT 09 ONLINE — STEP INTO THE LIGHT';
    else msg = cores >= 3 ? 'POWER READY — PRESS E TO ACTIVATE' : `AWAITING SIGNAL CORES  ${cores}/3`;
    ctx.fillStyle = accent; ctx.shadowColor = accent; ctx.shadowBlur = 12; ctx.font = '700 26px Orbitron, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(msg, w / 2, 288, w - 60);
    ctx.shadowBlur = 0;
    // bar graph
    for (let i = 0; i < 24; i++) {
      const active = i < (state === 'docked' ? 3 : state === 'open' ? 24 : Math.round(Math.min(1, cores / 3) * 18 + (cores >= 3 ? 6 : 0)));
      ctx.fillStyle = active ? accent : 'rgba(120,160,200,0.2)';
      ctx.fillRect(60 + i * 17, 338 - (active ? 12 + (i % 4) * 4 : 6), 9, active ? 12 + (i % 4) * 4 : 6);
    }
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; for (let y = 0; y < h; y += 4) ctx.fillRect(0, y, w, 1.5);
  }, { anisotropy: 4 });
}

export function makePosterTexture(seed = 1) {
  const rnd = mulberry32(seed);
  const palettes = [['#ff5e9e', '#ffb347', '#15142a'], ['#6af3ff', '#ff9a3c', '#0b1730'], ['#b8ff5a', '#ff4f9d', '#121329']];
  const p = palettes[seed % palettes.length];
  return canvasTexture(384, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h); g.addColorStop(0, p[2]); g.addColorStop(1, '#05070f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // geometric shapes
    ctx.fillStyle = p[0]; ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(w * 0.62, h * 0.38, 120, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.9; ctx.fillStyle = p[1]; ctx.beginPath(); ctx.arc(w * 0.46, h * 0.42, 92, 0, TAU); ctx.fill();
    ctx.globalAlpha = 0.85; ctx.fillStyle = p[2]; ctx.beginPath(); ctx.arc(w * 0.5, h * 0.42, 56, 0, TAU); ctx.fill();
    // diagonal stripes
    ctx.globalAlpha = 0.85; ctx.strokeStyle = p[1]; ctx.lineWidth = 6;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-20, 260 + i * 18); ctx.lineTo(w + 20, 110 + i * 18); ctx.stroke(); }
    ctx.globalAlpha = 1;
    // typography
    ctx.fillStyle = '#fff7e8'; ctx.font = '900 58px Orbitron, sans-serif'; ctx.fillText(seed % 2 ? 'MIDTOWN' : 'NEON', 26, 92);
    ctx.fillStyle = p[1]; ctx.font = '900 58px Orbitron, sans-serif'; ctx.fillText(seed % 2 ? 'NIGHTS' : 'DREAMS', 26, 152);
    ctx.fillStyle = 'rgba(255,255,255,0.88)'; ctx.font = '600 25px Rajdhani, sans-serif';
    ctx.fillText(seed % 3 ? 'THE CITY THAT NEVER SLEEPS' : 'STAY CONNECTED. STAY INSIDE.', 26, 440);
    ctx.fillStyle = p[0]; ctx.fillRect(26, 458, 150, 5);
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.font = '600 18px Rajdhani, sans-serif'; ctx.fillText('MIDTOWN MUNICIPAL ARTS BOARD // 2087', 26, 488);
    // grime overlay + torn corner
    for (let i = 0; i < 600; i++) { ctx.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.16)'; ctx.fillRect(rnd() * w, rnd() * h, rnd() * 4 + 1, rnd() * 8 + 1); }
    ctx.fillStyle = 'rgba(3,5,12,0.8)'; ctx.beginPath(); ctx.moveTo(w, h - 70); ctx.lineTo(w, h); ctx.lineTo(w - 80, h); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; for (let y = 0; y < h; y += 5) ctx.fillRect(0, y, w, 1.4);
  }, { anisotropy: 4 });
}

export function makeGraffitiTexture() {
  return canvasTexture(512, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(256, 140); ctx.rotate(-0.06);
    ctx.font = '900 112px Orbitron, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(255,79,157,0.75)'; ctx.lineWidth = 12; ctx.shadowColor = '#ff4f9d'; ctx.shadowBlur = 16; ctx.strokeText('NO SKY', 0, 10);
    ctx.fillStyle = 'rgba(255,188,100,0.82)'; ctx.fillText('NO SKY', 0, 10);
    ctx.restore();
    // little painted paw
    ctx.fillStyle = 'rgba(106,243,255,0.8)'; ctx.shadowColor = '#6af3ff'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.ellipse(430, 60, 16, 13, 0.2, 0, TAU); ctx.fill();
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(412 + i * 12, 40 - (i === 1 || i === 2 ? 6 : 0), 6, 0, TAU); ctx.fill(); }
  }, { anisotropy: 4 });
}

export function makeNameplateTexture(text, color = '#ffb347') {
  return canvasTexture(512, 96, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = 'rgba(5,8,17,0.88)'; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.strokeRect(4, 4, w - 8, h - 8);
    ctx.fillStyle = color; ctx.font = '900 48px Orbitron, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = color; ctx.shadowBlur = 14;
    ctx.fillText(text, w / 2, h / 2 + 3, w - 36);
  }, { anisotropy: 4 });
}
