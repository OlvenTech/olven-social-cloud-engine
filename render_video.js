#!/usr/bin/env node
/**
 * Olven Tech 11.0 — 2027 Hyper-Viral Multi-Format Cinema Reel Engine
 * (1080x1920 · 30fps · H.264 High Rec.709 · 48kHz Stereo AAC · -14 LUFS · <4.5 MiB Make.com Safe)
 *
 * 3 Rotated 2027 Viral Formats (never repeating back-to-back):
 *   1. cinema_ai_minidoc      : Full-bleed Gemini AI cinema keyframes + Ken Burns parallax + glass HUD + kinetic captions
 *   2. live_screen_drama      : Animated 2027 macOS/iOS glass UI drama (notifications, live terminal, split-screen flip)
 *   3. editorial_visual_essay : Wired x A24 x Apple kinetic magazine typography (Instrument Serif + Jakarta) + AI hero + stat slam
 *
 * Universal 2027 Retention Layer across all 3 formats:
 *   - Millisecond word-by-word kinetic subtitles synced directly to ElevenLabs `/with-timestamps`
 *   - 4-segment Stories top progress bar + living audio-reactive visualizer + comment-trigger pill
 *   - Snappy 2.30s OV Olventech White Swash Outro (exact signature liquid swash + infinity morph + 660px logo)
 *   - Hard Meta/TikTok/YouTube/Make.com MP4 gate (validateMetaReelsMp4: yuv420p TV, 30/1 CFR, 2s closed GOP, zero elst, <4.72 MiB)
 */
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

let chromium;
try { ({ chromium } = require('playwright')); } catch {
  const localCore = path.join(__dirname, 'node_modules/playwright-core');
  ({ chromium } = require(fs.existsSync(localCore) ? localCore : '/home/antigravity/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core'));
}

const W = 1080, H = 1920, FPS = 30;
const OUTRO_DUR = 2.30;
const ASSETS_DIR = path.join(__dirname, 'assets');
const b64 = (fp) => fs.readFileSync(fp).toString('base64');
const F_JAKARTA = b64(path.join(ASSETS_DIR, 'PlusJakartaSans.woff2'));
const F_MONO = b64(path.join(ASSETS_DIR, 'IBMPlexMono.woff2'));
const F_INTER = fs.existsSync(path.join(ASSETS_DIR, 'Inter.woff2')) ? b64(path.join(ASSETS_DIR, 'Inter.woff2')) : F_JAKARTA;
const F_SERIF = fs.existsSync(path.join(ASSETS_DIR, 'InstrumentSerif-Regular.woff2')) ? b64(path.join(ASSETS_DIR, 'InstrumentSerif-Regular.woff2')) : F_JAKARTA;
const F_SERIF_IT = fs.existsSync(path.join(ASSETS_DIR, 'InstrumentSerif-Italic.woff2')) ? b64(path.join(ASSETS_DIR, 'InstrumentSerif-Italic.woff2')) : F_SERIF;
const LOGO_BLACK_ON_WHITE = 'data:image/png;base64,' + b64(path.join(ASSETS_DIR, 'logo_black_on_white.png'));

function detectChrome() {
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function fileToDataUri(fp) {
  if (!fp || !fs.existsSync(fp)) return '';
  const ext = path.extname(fp).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : 'image/jpeg';
  return `data:${mime};base64,${fs.readFileSync(fp).toString('base64')}`;
}

function buildReelConfig(spec) {
  const rs = (spec && spec.reel_script) || {};
  const sd = (spec && spec.screen_drama) || rs.screen_drama || {};
  const scenePaths = (spec && spec.scene_images) || rs.scene_images || [];
  const sceneUris = (Array.isArray(scenePaths) ? scenePaths : []).map((p) => fileToDataUri(p));
  const heroUri = fileToDataUri((spec && spec.hero_art_path) || rs.hero_art_path || '');
  if (!sceneUris[0] && heroUri) sceneUris[0] = heroUri;

  return {
    viral_format: (spec && spec.viral_format) || rs.viral_format || 'cinema_ai_minidoc',
    world: (spec && spec.visual_archetype) || rs.world || 'cinema_obsidian_cobalt',
    accent_hex: (spec && spec.accent_hex) || rs.accent_hex || '#0070FF',
    hero_stat: (spec && spec.hero_stat) || (Array.isArray(rs.proof_rows) && rs.proof_rows[0] && rs.proof_rows[0].val) || '10×',
    figure_label: (spec && spec.figure_label) || rs.eyebrow_start || '2027 AI BRIEF',
    eyebrow_start: rs.eyebrow_start || '2027 AI BREAKTHROUGH',
    eyebrow_alert: rs.eyebrow_alert || 'THE REALITY CHECK',
    hook_line1: rs.hook_line1 || (spec && spec.poster_line1) || 'Wait 15 mins?',
    hook_line2: rs.hook_line2 || (spec && spec.poster_line2) || 'Lose the sale.',
    hook_sub: rs.hook_sub || 'Everything just changed in 2027.',
    proof_header: rs.proof_header || 'THE 2027 SHIFT',
    proof_rows: Array.isArray(rs.proof_rows) && rs.proof_rows.length === 3 ? rs.proof_rows : [
      { label: '2027 AI', pct: 0.95, val: '10×', count_to: 10, count_suffix: '×', tone: 'green' },
      { label: 'HYBRID',  pct: 0.48, val: '2×',  tone: 'gray' },
      { label: 'OLD WAY', pct: 0.16, val: '-90%', tone: 'red' },
    ],
    proof_line1: rs.proof_line1 || '10× faster.',
    proof_line2: rs.proof_line2 || 'Zero bloat.',
    morph_header_active: rs.morph_header_active || '2027 BREAKTHROUGH',
    morph_header_done: rs.morph_header_done || 'VERIFIED · LIVE',
    morph_left_tag: rs.morph_left_tag || '2027 AI',
    morph_right_before: rs.morph_right_before || 'OLD WAY',
    morph_right_after: rs.morph_right_after || 'SOLVED',
    morph_line1: rs.morph_line1 || 'The new baseline.',
    morph_line2: rs.morph_line2 || 'Starts right now.',
    comment_prompt: sd.comment_prompt || 'Would you switch in 2027?',
    screen_drama: {
      app_name: sd.app_name || 'LIVE 2027 FEED',
      notifications: Array.isArray(sd.notifications) && sd.notifications.length >= 2 ? sd.notifications : [
        { app: 'AI Monitor', title: 'New Breakthrough Live', body: 'Benchmark shattered by 10x', tone: 'blue' },
        { app: 'Legacy Stack', title: 'Cost Alert', body: 'Cloud bill spiked to $14,800', tone: 'red' },
        { app: '2027 Engine', title: 'Deployed Clean', body: 'Running local at $0/token', tone: 'green' },
      ],
      terminal_lines: Array.isArray(sd.terminal_lines) && sd.terminal_lines.length >= 2 ? sd.terminal_lines : [
        '$ olven deploy --2027-core',
        'latency=12ms  cost=-84%  uptime=99.9%',
        'status=LIVE  verified=TRUE',
      ],
      before_label: sd.before_label || 'OLD WAY',
      before_val: sd.before_val || '$14,800/mo',
      after_label: sd.after_label || '2027 AI',
      after_val: sd.after_val || '$0 / token',
    },
    scene_uris: sceneUris,
    seq_index: Number(spec.seq_index || process.env.OLVEN_SEQ_INDEX || 0),
  };
}

function buildHtml(cfg, timings, outroOnly = false) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: 'Plus Jakarta Sans'; src: url(data:font/woff2;base64,${F_JAKARTA}) format('woff2'); font-weight: 400 800; }
    @font-face { font-family: 'IBM Plex Mono'; src: url(data:font/woff2;base64,${F_MONO}) format('woff2'); font-weight: 400 700; }
    @font-face { font-family: 'Inter'; src: url(data:font/woff2;base64,${F_INTER}) format('woff2'); font-weight: 400 800; }
    @font-face { font-family: 'Instrument Serif'; src: url(data:font/woff2;base64,${F_SERIF}) format('woff2'); font-weight: 400; font-style: normal; }
    @font-face { font-family: 'Instrument Serif'; src: url(data:font/woff2;base64,${F_SERIF_IT}) format('woff2'); font-weight: 400; font-style: italic; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: #050609; position: relative; }
    canvas { position: absolute; inset: 0; width: ${W}px; height: ${H}px; display: block; }
  </style></head><body>
    <canvas id="main-cv" width="${W}" height="${H}"></canvas>
    <canvas id="fg-cv" width="${W}" height="${H}"></canvas>
  <script>
  const W = ${W}, H = ${H}, FPS = ${FPS}, OUTRO_DUR = ${OUTRO_DUR};
  const CFG = ${JSON.stringify(cfg)};
  const TM = ${JSON.stringify(timings)};
  const OUTRO_ONLY = ${JSON.stringify(outroOnly)};

  const ctx = document.getElementById('main-cv').getContext('2d');
  const fgCtx = document.getElementById('fg-cv').getContext('2d');
  const logoBlack = new Image(); logoBlack.src = ${JSON.stringify(LOGO_BLACK_ON_WHITE)};

  const SCENE_IMGS = (CFG.scene_uris || []).map((uri) => {
    if (!uri) return null;
    const im = new Image();
    im.src = uri;
    return im;
  });

  // Deterministic 35mm cinema micro-grain
  const grainCv = document.createElement('canvas');
  grainCv.width = 256; grainCv.height = 256;
  const gctx = grainCv.getContext('2d');
  const gImg = gctx.createImageData(256, 256);
  let seed = 2027;
  function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  for (let i = 0; i < gImg.data.length; i += 4) {
    const v = Math.floor(rand() * 255);
    gImg.data[i] = v; gImg.data[i + 1] = v; gImg.data[i + 2] = v; gImg.data[i + 3] = 255;
  }
  gctx.putImageData(gImg, 0, 0);
  const grainPat = fgCtx.createPattern(grainCv, 'repeat');

  function clamp(v, a = 0, b = 1) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { t = clamp(t); return 1 - Math.pow(1 - t, 3); }
  function easeInOutQuart(t) { t = clamp(t); return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2; }
  function easeOutBack(t) { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function impactImpulse(dt) { return (dt < 0 || dt > 0.40) ? 0 : Math.exp(-dt * 15.0) * Math.sin(dt * 36.0); }

  function hexToRgba(hex, a) {
    const h = (hex || '#0070FF').replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
    return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function rrect(c, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + rr, y); c.lineTo(x + w - rr, y);
    c.quadraticCurveTo(x + w, y, x + w, y + rr);
    c.lineTo(x + w, y + h - rr);
    c.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    c.lineTo(x + rr, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - rr);
    c.lineTo(x, y + rr);
    c.quadraticCurveTo(x, y, x + rr, y);
    c.closePath();
  }

  function fitFont(c, text, basePx, maxW, family = '"Plus Jakarta Sans", sans-serif', weight = '800', style = '') {
    let sz = basePx;
    const pre = (style ? style + ' ' : '') + weight + ' ';
    c.font = pre + sz + 'px ' + family;
    while (c.measureText(text).width > maxW && sz > 32) {
      sz -= 3;
      c.font = pre + sz + 'px ' + family;
    }
    return { font: pre + sz + 'px ' + family, size: sz };
  }

  function drawWrappedText(c, text, cx, startY, maxW, basePx, lineH, color, family = '"Plus Jakarta Sans", sans-serif', weight = '800', align = 'center') {
    const words = String(text || '').split(/\s+/).filter(Boolean);
    c.font = weight + ' ' + basePx + 'px ' + family;
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (c.measureText(test).width > maxW && cur) {
        lines.push(cur); cur = w;
      } else cur = test;
    }
    if (cur) lines.push(cur);
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = 'alphabetic';
    lines.forEach((ln, i) => c.fillText(ln, cx, startY + i * lineH));
    return lines.length;
  }

  function drawMaskedLine(c, text, x, y, font, color, revealP, align = 'center') {
    const p = easeOutCubic(revealP);
    if (p <= 0.001) return;
    c.save();
    c.font = font;
    const m = c.measureText(text);
    const sz = parseInt((font.match(/(\d+)px/) || [0, 72])[1], 10);
    c.beginPath();
    c.rect(0, y - sz * 1.15, W, sz * 1.48);
    c.clip();
    c.globalAlpha = clamp(p * 1.35);
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = 'alphabetic';
    c.fillText(text, x, y + lerp(sz * 0.95, 0, p));
    c.restore();
  }

  // ============================================================================
  // LUSH 2027 PROCEDURAL 3D STUDIO CINEMA BACKDROP (fallback + ambient lighting)
  // ============================================================================
  function drawStudioBackdrop(c, t, variant, accentHex, isLight = false) {
    if (isLight) {
      c.fillStyle = '#F5F3ED';
      c.fillRect(0, 0, W, H);
      // Subtle editorial paper grid
      c.strokeStyle = 'rgba(0,0,0,0.045)';
      c.lineWidth = 1;
      for (let x = 90; x < W; x += 90) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
      for (let y = 90; y < H; y += 90) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
      // Warm directional radial light wash
      const g = c.createRadialGradient(W * 0.78, H * 0.22, 40, W * 0.78, H * 0.22, 820);
      g.addColorStop(0, hexToRgba(accentHex, 0.14));
      g.addColorStop(1, 'rgba(245,243,237,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
      return;
    }

    // Deep obsidian 2027 studio lighting
    const bgGrad = c.createLinearGradient(0, 0, 0, H);
    bgGrad.addColorStop(0, '#07090F');
    bgGrad.addColorStop(0.5, '#0B0E17');
    bgGrad.addColorStop(1, '#040508');
    c.fillStyle = bgGrad;
    c.fillRect(0, 0, W, H);

    // Volumetric moving studio light orbs (smooth cinema depth, never flat black)
    const ox1 = W * (0.25 + 0.18 * Math.sin(t * 0.55 + variant));
    const oy1 = H * (0.28 + 0.08 * Math.cos(t * 0.42 + variant));
    const g1 = c.createRadialGradient(ox1, oy1, 20, ox1, oy1, 680);
    g1.addColorStop(0, hexToRgba(accentHex, 0.34));
    g1.addColorStop(0.5, hexToRgba(accentHex, 0.10));
    g1.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g1;
    c.fillRect(0, 0, W, H);

    const ox2 = W * (0.78 - 0.16 * Math.cos(t * 0.48 + variant * 1.4));
    const oy2 = H * (0.64 + 0.09 * Math.sin(t * 0.38));
    const secondary = variant === 1 ? '#FF2D2D' : (variant === 2 ? '#00E676' : '#38BDF8');
    const g2 = c.createRadialGradient(ox2, oy2, 20, ox2, oy2, 560);
    g2.addColorStop(0, hexToRgba(secondary, 0.24));
    g2.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g2;
    c.fillRect(0, 0, W, H);

    // Subtle 3D architectural perspective floor grid
    c.save();
    c.strokeStyle = 'rgba(255,255,255,0.045)';
    c.lineWidth = 1.2;
    const horizon = H * 0.58;
    for (let i = -8; i <= 8; i++) {
      c.beginPath();
      c.moveTo(W / 2 + i * 70, horizon);
      c.lineTo(W / 2 + i * 260, H);
      c.stroke();
    }
    for (let k = 0; k < 8; k++) {
      const yy = horizon + Math.pow((k + ((t * 0.35) % 1)) / 8, 1.8) * (H - horizon);
      c.beginPath(); c.moveTo(0, yy); c.lineTo(W, yy); c.stroke();
    }
    c.restore();

    // Rotate 6 radically distinct 2027 Apple-Keynote 3D studio sculptures across beats & waves
    const seqSeed = Number(CFG.seq_index || 0);
    const sceneId = ((Math.abs(Math.floor(variant)) + seqSeed) % 6 + 6) % 6;

    c.save();
    if (sceneId === 0) {
      // SCENE 0: 3D Isometric Obsidian Silicon Microprocessor Wafer + Streaming Data Traces
      c.translate(W / 2, H * 0.36);
      // Radiating etched copper/accent circuit bus traces + racing signal pulses
      for (let side = 0; side < 4; side++) {
        c.save();
        c.rotate(side * Math.PI / 2 + 0.06 * Math.sin(t * 0.6));
        for (let k = -3; k <= 3; k++) {
          const off = k * 28;
          c.strokeStyle = (Math.abs(k) % 2 === 0) ? hexToRgba(accentHex, 0.34) : 'rgba(255,255,255,0.12)';
          c.lineWidth = (k === 0) ? 2.5 : 1.4;
          c.beginPath();
          c.moveTo(off, 108);
          c.lineTo(off, 190);
          c.lineTo(off * 1.45, 290);
          c.stroke();
          // Moving glowing data packet along trace
          const p = ((t * 0.85 + side * 0.25 + (k + 3) * 0.17) % 1);
          const py = lerp(112, 285, p);
          const px = p < 0.45 ? off : lerp(off, off * 1.45, (p - 0.45) / 0.55);
          c.fillStyle = (k % 2 === 0) ? accentHex : '#FFFFFF';
          c.beginPath(); c.arc(px, py, 3.6, 0, Math.PI * 2); c.fill();
        }
        c.restore();
      }
      // Tilted layered obsidian silicon die
      c.save();
      c.rotate(Math.sin(t * 0.45) * 0.05);
      c.fillStyle = 'rgba(12,16,24,0.92)';
      c.strokeStyle = hexToRgba(accentHex, 0.62);
      c.lineWidth = 2.5;
      rrect(c, -118, -118, 236, 236, 28); c.fill(); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.18)';
      c.lineWidth = 1.5;
      rrect(c, -86, -86, 172, 172, 18); c.stroke();
      // Pulsing central die core
      const dieGlow = c.createRadialGradient(0, 0, 8, 0, 0, 96);
      dieGlow.addColorStop(0, '#FFFFFF');
      dieGlow.addColorStop(0.32, hexToRgba(accentHex, 0.92));
      dieGlow.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = dieGlow;
      c.beginPath(); c.arc(0, 0, 86 + 8 * Math.sin(t * 4), 0, Math.PI * 2); c.fill();
      c.restore();
    } else if (sceneId === 1) {
      // SCENE 1: 3D Rotating Neural Constellation & Synaptic Pulse Lattice
      c.translate(W / 2, H * 0.36);
      const pts = [];
      const N = 22;
      for (let i = 0; i < N; i++) {
        const phi = Math.acos(1 - 2 * (i + 0.5) / N);
        const theta = Math.PI * (1 + Math.sqrt(5)) * i + t * 0.38;
        const R = 235;
        const x3 = R * Math.sin(phi) * Math.cos(theta);
        const y3 = R * Math.cos(phi) * 0.85;
        const z3 = R * Math.sin(phi) * Math.sin(theta);
        const persp = 560 / (560 + z3);
        pts.push({ x: x3 * persp, y: y3 * persp, z: z3, s: persp });
      }
      // Synaptic edges
      for (let i = 0; i < N; i++) {
        for (let j = i + 1; j < N; j++) {
          const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
          const dist = Math.hypot(dx, dy);
          if (dist < 175) {
            const alpha = (1 - dist / 175) * 0.36;
            c.strokeStyle = ((i + j) % 4 === 0) ? hexToRgba(accentHex, alpha * 1.6) : ('rgba(255,255,255,' + alpha.toFixed(3) + ')');
            c.lineWidth = ((i + j) % 4 === 0) ? 2.0 : 1.1;
            c.beginPath(); c.moveTo(pts[i].x, pts[i].y); c.lineTo(pts[j].x, pts[j].y); c.stroke();
          }
        }
      }
      // Glowing neural nodes sorted by depth
      pts.sort((a, b) => b.z - a.z);
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const r = (5 + 6 * p.s) * (0.85 + 0.25 * Math.sin(t * 4.5 + i));
        c.fillStyle = (i % 3 === 0) ? accentHex : '#FFFFFF';
        c.shadowColor = (i % 3 === 0) ? accentHex : '#FFFFFF';
        c.shadowBlur = 16;
        c.beginPath(); c.arc(p.x, p.y, r, 0, Math.PI * 2); c.fill();
      }
      c.shadowBlur = 0;
    } else if (sceneId === 2) {
      // SCENE 2: 3D Architectural Glass Prism Splitting Volumetric Laser Beams
      c.translate(W / 2, H * 0.36);
      // Incoming razor-sharp light beam from left
      const inG = c.createLinearGradient(-540, -60, -20, 0);
      inG.addColorStop(0, 'rgba(255,255,255,0)');
      inG.addColorStop(1, 'rgba(255,255,255,0.92)');
      c.strokeStyle = inG; c.lineWidth = 6;
      c.beginPath(); c.moveTo(-540, -65 + 14 * Math.sin(t * 0.9)); c.lineTo(-24, 0); c.stroke();
      // Refracted volumetric fan to right
      const rayCols = [accentHex, '#38BDF8', '#FFFFFF', accentHex, '#00E676'];
      for (let r = 0; r < 5; r++) {
        const ang = (-0.32 + r * 0.16) + 0.03 * Math.sin(t * 1.4 + r);
        const ex = 540, ey = Math.tan(ang) * 520;
        const rg = c.createLinearGradient(25, 0, ex, ey);
        rg.addColorStop(0, hexToRgba(rayCols[r], 0.85));
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        c.strokeStyle = rg;
        c.lineWidth = 10 - r * 1.1;
        c.beginPath(); c.moveTo(22, (r - 2) * 14); c.lineTo(ex, ey); c.stroke();
      }
      // Faceted glass triangle monolith
      c.save();
      c.rotate(Math.sin(t * 0.5) * 0.04);
      const pGrad = c.createLinearGradient(-150, -160, 160, 170);
      pGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
      pGrad.addColorStop(0.5, hexToRgba(accentHex, 0.24));
      pGrad.addColorStop(1, 'rgba(8,12,20,0.88)');
      c.fillStyle = pGrad;
      c.strokeStyle = 'rgba(255,255,255,0.52)';
      c.lineWidth = 2.4;
      c.beginPath();
      c.moveTo(0, -195); c.lineTo(185, 145); c.lineTo(-185, 145); c.closePath();
      c.fill(); c.stroke();
      // Inner refraction ridge
      c.strokeStyle = hexToRgba(accentHex, 0.72); c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, -195); c.lineTo(18, 145); c.stroke();
      c.restore();
    } else if (sceneId === 3) {
      // SCENE 3: 3D Holographic Topographic Signal Wave Ribbons
      for (let layer = 0; layer < 8; layer++) {
        const yBase = H * 0.24 + layer * 44;
        const alpha = 0.16 + (layer / 8) * 0.62;
        c.strokeStyle = (layer % 2 === 0) ? hexToRgba(accentHex, alpha) : ('rgba(255,255,255,' + (alpha * 0.45).toFixed(3) + ')');
        c.lineWidth = layer === 6 ? 3.8 : 2.0;
        c.beginPath();
        for (let x = 0; x <= W; x += 24) {
          const nx = x / W;
          const env = Math.sin(nx * Math.PI);
          const y = yBase
            + Math.sin(nx * 6.5 + t * 1.9 + layer * 0.55) * 42 * env
            + Math.cos(nx * 12.0 - t * 1.3 + layer) * 18 * env;
          if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
        }
        c.stroke();
      }
    } else if (sceneId === 4) {
      // SCENE 4: 3D Architectural Titanium Server Monolith Corridor
      const cols = 7;
      for (let i = 0; i < cols; i++) {
        const norm = (i - (cols - 1) / 2) / 3;
        const cx = W / 2 + norm * 330;
        const mw = 92 - Math.abs(norm) * 26;
        const mh = 430 - Math.abs(norm) * 110;
        const cy = H * 0.36;
        const g = c.createLinearGradient(cx - mw / 2, cy - mh / 2, cx + mw / 2, cy + mh / 2);
        g.addColorStop(0, 'rgba(255,255,255,0.12)');
        g.addColorStop(1, 'rgba(8,10,16,0.92)');
        c.fillStyle = g;
        c.strokeStyle = Math.abs(i - 3) <= 1 ? hexToRgba(accentHex, 0.52) : 'rgba(255,255,255,0.14)';
        c.lineWidth = 1.8;
        rrect(c, cx - mw / 2, cy - mh / 2, mw, mh, 14); c.fill(); c.stroke();
        // Pulsing vertical optical strip inside each monolith
        const pulseH = mh * (0.28 + 0.36 * (0.5 + 0.5 * Math.sin(t * 2.8 + i * 0.9)));
        c.fillStyle = (i === 3) ? '#FFFFFF' : hexToRgba(accentHex, 0.82);
        rrect(c, cx - 3, cy + mh / 2 - 28 - pulseH, 6, pulseH, 3); c.fill();
      }
    } else {
      // SCENE 5: 3D Quantum Titanium Gyroscope Orbital Core
      c.translate(W / 2, H * 0.36);
      for (let r = 0; r < 3; r++) {
        c.save();
        c.rotate(t * (0.28 + r * 0.14) * (r % 2 === 0 ? 1 : -1) + variant);
        c.scale(1, 0.42 + r * 0.14);
        c.strokeStyle = r === 0 ? hexToRgba(accentHex, 0.52) : 'rgba(255,255,255,0.16)';
        c.lineWidth = r === 0 ? 3.2 : 1.5;
        c.beginPath();
        c.arc(0, 0, 210 + r * 68, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
      const core = c.createRadialGradient(-24, -24, 6, 0, 0, 96);
      core.addColorStop(0, '#FFFFFF');
      core.addColorStop(0.28, accentHex);
      core.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = core;
      c.beginPath(); c.arc(0, 0, 96, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  // Draw AI-generated cinema photo with Ken Burns dolly + pan + cinema scrim
  function drawCinemaPhoto(c, img, localT, dur, beatIdx, accentHex) {
    if (!img || !img.complete || img.naturalWidth === 0) {
      drawStudioBackdrop(c, localT + beatIdx * 1.7, beatIdx, accentHex, false);
      return;
    }
    const prog = clamp(localT / Math.max(1.5, dur));
    const zoom = beatIdx % 2 === 0 ? lerp(1.03, 1.14, prog) : lerp(1.13, 1.03, prog);
    const panX = (beatIdx % 2 === 0 ? lerp(-18, 18, prog) : lerp(18, -18, prog));
    const panY = lerp(12, -16, prog);

    const iw = img.naturalWidth, ih = img.naturalHeight;
    const scale = Math.max(W / iw, H / ih) * zoom;
    const dw = iw * scale, dh = ih * scale;
    const dx = (W - dw) / 2 + panX;
    const dy = (H - dh) / 2 + panY;

    c.save();
    c.drawImage(img, dx, dy, dw, dh);
    // Film grade contrast & dark readability scrims (top + bottom)
    const scrim = c.createLinearGradient(0, 0, 0, H);
    scrim.addColorStop(0.00, 'rgba(5,7,12,0.72)');
    scrim.addColorStop(0.26, 'rgba(5,7,12,0.22)');
    scrim.addColorStop(0.54, 'rgba(5,7,12,0.34)');
    scrim.addColorStop(0.76, 'rgba(5,7,12,0.82)');
    scrim.addColorStop(1.00, 'rgba(5,7,12,0.94)');
    c.fillStyle = scrim;
    c.fillRect(0, 0, W, H);
    // Subtle accent rim light leak
    const leak = c.createRadialGradient(W * 0.85, H * 0.16, 20, W * 0.85, H * 0.16, 620);
    leak.addColorStop(0, hexToRgba(accentHex, 0.22));
    leak.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = leak;
    c.fillRect(0, 0, W, H);
    c.restore();
  }

  // ============================================================================
  // UNIVERSAL 2027 RETENTION CHROME: 4-Segment Progress Bar + Word-Synced Captions
  // ============================================================================
  function drawTopChrome(c, t, beatIdx, eyebrow, isLight, accentHex) {
    const segs = [
      [0, TM.cut_1_2],
      [TM.cut_1_2, TM.cut_2_3],
      [TM.cut_2_3, TM.cut_3_4],
      [TM.cut_3_4, TM.outro_start],
    ];
    const barY = 112, padX = 64, gap = 12;
    const segW = (W - padX * 2 - gap * 3) / 4;
    for (let i = 0; i < 4; i++) {
      const sx = padX + i * (segW + gap);
      const [s0, s1] = segs[i];
      const fillP = i < beatIdx ? 1 : (i === beatIdx ? clamp((t - s0) / Math.max(0.2, s1 - s0)) : 0);
      c.fillStyle = isLight ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.20)';
      rrect(c, sx, barY, segW, 6, 3); c.fill();
      if (fillP > 0) {
        c.fillStyle = isLight ? '#0B0C10' : '#FFFFFF';
        rrect(c, sx, barY, segW * fillP, 6, 3); c.fill();
      }
    }

    // Frosted glass pill eyebrow + live pulsing signal dot
    const label = String(eyebrow || '2027 AI BRIEF').toUpperCase().slice(0, 38);
    c.font = '700 24px "IBM Plex Mono", monospace';
    const tw = c.measureText(label).width;
    const pw = Math.min(W - 120, tw + 74);
    const px = (W - pw) / 2, py = 148;
    c.save();
    c.fillStyle = isLight ? 'rgba(0,0,0,0.07)' : 'rgba(255,255,255,0.11)';
    c.strokeStyle = isLight ? 'rgba(0,0,0,0.14)' : 'rgba(255,255,255,0.22)';
    c.lineWidth = 1.5;
    rrect(c, px, py, pw, 50, 25); c.fill(); c.stroke();
    // Pulsing live dot
    const pulse = 0.65 + 0.35 * Math.sin(t * 7.5);
    c.fillStyle = accentHex;
    c.beginPath(); c.arc(px + 28, py + 25, 6.5 * pulse, 0, Math.PI * 2); c.fill();
    c.fillStyle = isLight ? '#111111' : '#FFFFFF';
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(label, px + 48, py + 26);
    c.restore();
  }

  function drawAudioWave(c, t, isLight, accentHex) {
    const cx = W / 2, cy = 1650;
    const bars = 19, bw = 6, gap = 8;
    const totalW = bars * bw + (bars - 1) * gap;
    const x0 = cx - totalW / 2;
    c.save();
    for (let i = 0; i < bars; i++) {
      const dist = Math.abs(i - (bars - 1) / 2) / ((bars - 1) / 2);
      const h = (10 + 34 * (1 - dist * 0.65) * (0.45 + 0.55 * Math.abs(Math.sin(t * 9.5 + i * 0.85))));
      c.fillStyle = i % 3 === 0 ? accentHex : (isLight ? 'rgba(0,0,0,0.22)' : 'rgba(255,255,255,0.28)');
      rrect(c, x0 + i * (bw + gap), cy - h / 2, bw, h, 3);
      c.fill();
    }
    c.restore();
  }

  function drawKineticSubtitles(c, t, isLight, accentHex) {
    const cues = TM.word_cues || [];
    let activeCue = null;
    for (let i = 0; i < cues.length; i++) {
      if (t >= cues[i].start - 0.04 && t <= cues[i].end + 0.06) {
        activeCue = cues[i];
        break;
      }
    }
    if (!activeCue || !activeCue.words || !activeCue.words.length) return;

    const words = activeCue.words;
    const basePx = 62;
    const family = '"Plus Jakarta Sans", sans-serif';
    c.save();
    c.font = '800 ' + basePx + 'px ' + family;
    let spaceW = 32;
    const widths = words.map((w) => c.measureText(w.word.toUpperCase()).width);
    let totalW = widths.reduce((a, b) => a + b, 0) + spaceW * (words.length - 1);

    // Shrink gracefully so even long hyphenated words stay strictly inside 1080px safe margins
    let fontSz = basePx;
    if (totalW > 810) {
      fontSz = Math.max(30, Math.floor(basePx * (810 / totalW)));
      spaceW = Math.max(20, Math.floor(32 * (fontSz / basePx)));
      c.font = '800 ' + fontSz + 'px ' + family;
      for (let i = 0; i < words.length; i++) widths[i] = c.measureText(words[i].word.toUpperCase()).width;
      totalW = widths.reduce((a, b) => a + b, 0) + spaceW * (words.length - 1);
    }

    const baseY = 1495;
    // Soft readable dark glass capsule behind subtitle chunk so contrast is ALWAYS 10:1
    const capPadX = 36, capPadY = 22;
    const capW = Math.min(950, totalW + capPadX * 2);
    const capH = fontSz + capPadY * 2;
    c.fillStyle = isLight ? 'rgba(12,13,18,0.88)' : 'rgba(6,8,14,0.74)';
    c.strokeStyle = 'rgba(255,255,255,0.14)';
    c.lineWidth = 1.5;
    rrect(c, (W - capW) / 2, baseY - capH / 2, capW, capH, 24);
    c.fill(); c.stroke();

    // Pick strictly ONE active word index so consecutive pills never double-glow or touch
    let activeIdx = -1;
    for (let i = 0; i < words.length; i++) {
      if (t >= words[i].start - 0.02) activeIdx = i;
    }
    if (activeIdx >= 0 && t > words[activeIdx].end + 0.10) activeIdx = -1;

    let curX = (W - totalW) / 2;
    c.textBaseline = 'middle';
    c.textAlign = 'center';

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const txt = w.word.toUpperCase();
      const ww = widths[i];
      const wx = curX + ww / 2;
      const isActive = (i === activeIdx);
      const isSpoken = (activeIdx >= 0 ? i <= activeIdx : t >= w.start - 0.02);
      const popT = isActive ? clamp((t - w.start) / 0.14) : 0;
      const sc = isActive ? lerp(1.0, 1.07, easeOutBack(popT)) : 1.0;

      c.save();
      c.translate(wx, baseY);
      c.scale(sc, sc);
      if (isActive) {
        // Glowing accent pill behind active spoken word!
        c.shadowColor = hexToRgba(accentHex, 0.72);
        c.shadowBlur = 22;
        c.fillStyle = accentHex;
        rrect(c, -ww / 2 - 12, -fontSz * 0.56, ww + 24, fontSz * 1.14, 15);
        c.fill();
        c.shadowBlur = 0;
        c.fillStyle = (accentHex === '#00E676' || accentHex === '#FF9500') ? '#06070A' : '#FFFFFF';
      } else {
        c.fillStyle = isSpoken ? '#FFFFFF' : 'rgba(255,255,255,0.52)';
      }
      c.font = '800 ' + fontSz + 'px ' + family;
      c.fillText(txt, 0, 2);
      c.restore();
      curX += ww + spaceW;
    }
    c.restore();
  }

  function drawCommentPill(c, t, localT, isLight, accentHex) {
    const p = easeOutBack(clamp((localT - 0.35) / 0.45));
    if (p <= 0.01) return;
    let promptRaw = String(CFG.comment_prompt || 'Would you switch?').trim();
    if (promptRaw.length > 56) {
      promptRaw = promptRaw.slice(0, 56).replace(/\s+\S*$/, '').trim();
      if (!/[?!.]$/.test(promptRaw)) promptRaw += '?';
    }
    const txt = 'COMMENT:  ' + promptRaw;
    c.save();
    let sz = 28;
    c.font = '700 ' + sz + 'px "Plus Jakarta Sans", sans-serif';
    while (c.measureText(txt).width > 820 && sz > 19) {
      sz -= 1;
      c.font = '700 ' + sz + 'px "Plus Jakarta Sans", sans-serif';
    }
    const tw = c.measureText(txt).width;
    const pw = Math.min(900, tw + 68), ph = 66;
    const cx = W / 2, cy = 1275;
    c.translate(cx, cy);
    const breathe = 1 + 0.02 * Math.sin(t * 5.2);
    c.scale(p * breathe, p * breathe);
    c.fillStyle = isLight ? '#0B0C10' : 'rgba(255,255,255,0.12)';
    c.strokeStyle = accentHex;
    c.lineWidth = 2.5;
    rrect(c, -pw / 2, -ph / 2, pw, ph, 33);
    c.fill(); c.stroke();
    c.fillStyle = '#FFFFFF';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(txt, 0, 2);
    c.restore();
  }

  // ============================================================================
  // FORMAT 1: AI CINEMA MINI-DOC (A24 x Cleo Abram x Apple Keynote 2027)
  // ============================================================================
  function renderCinemaMiniDoc(c, t, beatIdx, localT, beatDur) {
    const accent = CFG.accent_hex;
    const img = SCENE_IMGS[Math.min(beatIdx, Math.max(0, SCENE_IMGS.length - 1))] || SCENE_IMGS[0] || null;
    drawCinemaPhoto(c, img, localT, beatDur, beatIdx, accent);

    if (beatIdx === 0) {
      drawTopChrome(c, t, 0, CFG.eyebrow_start, false, accent);
      // Giant Frame-0 curiosity hook slam (visible immediately at t=0!)
      const f1 = fitFont(c, CFG.hook_line1, 108, 920);
      const f2 = fitFont(c, CFG.hook_line2, 108, 920);
      drawMaskedLine(c, CFG.hook_line1, W / 2, 1015, f1.font, '#FFFFFF', clamp((localT + 0.12) / 0.28));
      drawMaskedLine(c, CFG.hook_line2, W / 2, 1135, f2.font, accent, clamp((localT - 0.06) / 0.32));
      const subP = easeOutCubic(clamp((localT - 0.28) / 0.35));
      c.save();
      c.globalAlpha = subP;
      c.font = '600 34px "IBM Plex Mono", monospace';
      c.fillStyle = 'rgba(255,255,255,0.84)';
      c.textAlign = 'center';
      c.fillText(CFG.hook_sub, W / 2, 1218);
      c.restore();
    } else if (beatIdx === 1) {
      drawTopChrome(c, t, 1, CFG.eyebrow_alert, false, '#FF2D2D');
      // Frosted-glass floating data HUD card over Cinema Scene 2
      const cardP = easeOutCubic(clamp(localT / 0.38));
      const cx = 76, cy = 440, cw = W - 152, ch = 560;
      c.save();
      c.globalAlpha = cardP;
      c.translate(0, lerp(50, 0, cardP));
      c.fillStyle = 'rgba(10,12,18,0.74)';
      c.strokeStyle = 'rgba(255,255,255,0.18)';
      c.lineWidth = 2;
      rrect(c, cx, cy, cw, ch, 34); c.fill(); c.stroke();

      c.font = '700 24px "IBM Plex Mono", monospace';
      c.fillStyle = 'rgba(255,255,255,0.62)';
      c.textAlign = 'left';
      c.fillText(CFG.proof_header, cx + 44, cy + 62);

      CFG.proof_rows.forEach((row, idx) => {
        const ry = cy + 128 + idx * 136;
        const rp = easeOutCubic(clamp((localT - 0.14 - idx * 0.14) / 0.55));
        const toneColor = row.tone === 'green' ? '#00E676' : (row.tone === 'red' ? '#FF3B30' : '#94A3B8');
        c.font = '700 26px "IBM Plex Mono", monospace';
        c.fillStyle = '#FFFFFF'; c.textAlign = 'left';
        c.fillText(String(row.label || '').slice(0, 16), cx + 44, ry);
        c.fillStyle = toneColor; c.textAlign = 'right';
        let dispVal = row.val;
        if (row.count_to && rp < 1) {
          dispVal = Math.max(1, Math.round(row.count_to * rp)) + (row.count_suffix || '');
        }
        c.font = '800 34px "Plus Jakarta Sans", sans-serif';
        c.fillText(dispVal, cx + cw - 44, ry);

        const barW = cw - 88;
        c.fillStyle = 'rgba(255,255,255,0.10)';
        rrect(c, cx + 44, ry + 20, barW, 30, 15); c.fill();
        c.fillStyle = toneColor;
        rrect(c, cx + 44, ry + 20, Math.max(24, barW * clamp(row.pct || 0.5) * rp), 30, 15); c.fill();
      });
      c.restore();

      const f1 = fitFont(c, CFG.proof_line1, 86, 900);
      const f2 = fitFont(c, CFG.proof_line2, 86, 900);
      drawMaskedLine(c, CFG.proof_line1, W / 2, 1140, f1.font, '#FFFFFF', clamp((localT - 0.25) / 0.35));
      drawMaskedLine(c, CFG.proof_line2, W / 2, 1240, f2.font, accent, clamp((localT - 0.40) / 0.35));
    } else if (beatIdx === 2) {
      drawTopChrome(c, t, 2, CFG.morph_header_active, false, '#00E676');
      // Dramatic floating hero stat + Before -> After glass pill
      const statP = easeOutBack(clamp(localT / 0.45));
      c.save();
      c.translate(W / 2, 650);
      c.scale(statP, statP);
      c.shadowColor = hexToRgba('#00E676', 0.45);
      c.shadowBlur = 42;
      const sf = fitFont(c, CFG.hero_stat, 210, 880);
      c.font = sf.font;
      c.fillStyle = '#FFFFFF';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(CFG.hero_stat, 0, 0);
      c.restore();

      // Before -> After sleek glass comparison bar
      const pillP = easeOutCubic(clamp((localT - 0.25) / 0.42));
      const py = 860, pw = 880, px = (W - pw) / 2;
      c.save();
      c.globalAlpha = pillP;
      c.fillStyle = 'rgba(10,12,18,0.78)';
      c.strokeStyle = 'rgba(0,230,118,0.45)';
      c.lineWidth = 2;
      rrect(c, px, py, pw, 150, 32); c.fill(); c.stroke();

      c.font = '700 22px "IBM Plex Mono", monospace';
      c.fillStyle = '#FF5252'; c.textAlign = 'center';
      c.fillText(CFG.screen_drama.before_label, px + 210, py + 52);
      c.font = '800 44px "Plus Jakarta Sans", sans-serif';
      c.fillStyle = 'rgba(255,255,255,0.68)';
      c.fillText(CFG.screen_drama.before_val, px + 210, py + 108);

      c.font = '800 52px "Plus Jakarta Sans", sans-serif';
      c.fillStyle = '#00E676';
      c.fillText('→', W / 2, py + 92);

      c.font = '700 22px "IBM Plex Mono", monospace';
      c.fillStyle = '#00E676';
      c.fillText(CFG.screen_drama.after_label, px + pw - 210, py + 52);
      c.font = '800 48px "Plus Jakarta Sans", sans-serif';
      c.fillStyle = '#FFFFFF';
      c.fillText(CFG.screen_drama.after_val, px + pw - 210, py + 108);
      c.restore();

      const f1 = fitFont(c, CFG.morph_line1, 82, 900);
      drawMaskedLine(c, CFG.morph_line1, W / 2, 1145, f1.font, '#FFFFFF', clamp((localT - 0.30) / 0.35));
    } else {
      drawTopChrome(c, t, 3, CFG.morph_header_done, false, accent);
      const f1 = fitFont(c, CFG.morph_line1, 96, 900);
      const f2 = fitFont(c, CFG.morph_line2, 96, 900);
      drawMaskedLine(c, CFG.morph_line1, W / 2, 940, f1.font, '#FFFFFF', clamp(localT / 0.32));
      drawMaskedLine(c, CFG.morph_line2, W / 2, 1060, f2.font, '#00E676', clamp((localT - 0.14) / 0.32));
      drawCommentPill(c, t, localT, false, accent);
    }
    drawKineticSubtitles(c, t, false, accent);
    drawAudioWave(c, t, false, accent);
  }

  // ============================================================================
  // FORMAT 2: LIVE 2027 PHONE / macOS GLASS UI DRAMA (Huge TikTok/Shorts Hold!)
  // ============================================================================
  function renderLiveScreenDrama(c, t, beatIdx, localT, beatDur) {
    const accent = CFG.accent_hex;
    const sd = CFG.screen_drama;
    // Soft atmospheric studio backdrop (AI scene 1 if present, else lush obsidian volumetric studio)
    if (SCENE_IMGS[0] && SCENE_IMGS[0].complete && SCENE_IMGS[0].naturalWidth > 0) {
      c.save();
      c.filter = 'blur(14px) brightness(0.42)';
      drawCinemaPhoto(c, SCENE_IMGS[0], localT + beatIdx * 2, beatDur + 6, beatIdx, accent);
      c.restore();
    } else {
      drawStudioBackdrop(c, t, beatIdx, accent, false);
    }

    drawTopChrome(c, t, beatIdx, sd.app_name, false, accent);

    if (beatIdx === 0) {
      // 3 Frosted-Glass iOS/Slack Notification Banners dropping in with spring physics!
      const notifs = sd.notifications || [];
      notifs.slice(0, 3).forEach((nf, i) => {
        const delay = i * 0.58;
        const np = easeOutBack(clamp((localT - delay) / 0.42));
        if (np <= 0.01) return;
        const nx = 76, nw = W - 152, nh = 166;
        const ny = 285 + i * 192 + lerp(-40, 0, clamp((localT - delay) / 0.35));
        const tone = nf.tone === 'red' ? '#FF3B30' : (nf.tone === 'green' ? '#00E676' : '#0070FF');
        c.save();
        c.globalAlpha = clamp(np);
        c.fillStyle = 'rgba(18,22,32,0.88)';
        c.strokeStyle = hexToRgba(tone, 0.58);
        c.lineWidth = 2.2;
        c.shadowColor = 'rgba(0,0,0,0.45)';
        c.shadowBlur = 28;
        rrect(c, nx, ny, nw, nh, 30); c.fill(); c.stroke();
        c.shadowBlur = 0;

        // App icon square
        c.fillStyle = tone;
        rrect(c, nx + 28, ny + 38, 86, 86, 22); c.fill();
        c.fillStyle = tone === '#00E676' ? '#06070A' : '#FFFFFF';
        c.font = '800 36px "Plus Jakarta Sans", sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText((nf.app || 'AI').slice(0, 2).toUpperCase(), nx + 71, ny + 82);

        // App meta + timestamp
        c.textAlign = 'left'; c.textBaseline = 'alphabetic';
        c.font = '700 22px "IBM Plex Mono", monospace';
        c.fillStyle = tone;
        c.fillText((nf.app || 'ALERT').toUpperCase(), nx + 138, ny + 56);
        c.textAlign = 'right';
        c.fillStyle = 'rgba(255,255,255,0.48)';
        c.fillText(i === 0 ? 'now' : (i === 1 ? '1m ago' : 'just now'), nx + nw - 32, ny + 56);

        // Title + body
        c.textAlign = 'left';
        c.font = '800 34px "Inter", "Plus Jakarta Sans", sans-serif';
        c.fillStyle = '#FFFFFF';
        c.fillText(String(nf.title || '').slice(0, 28), nx + 138, ny + 100);
        c.font = '500 27px "Inter", "Plus Jakarta Sans", sans-serif';
        c.fillStyle = 'rgba(255,255,255,0.80)';
        c.fillText(String(nf.body || '').slice(0, 42), nx + 138, ny + 138);
        c.restore();
      });

      const f1 = fitFont(c, CFG.hook_line1, 88, 920);
      const f2 = fitFont(c, CFG.hook_line2, 88, 920);
      drawMaskedLine(c, CFG.hook_line1, W / 2, 1045, f1.font, '#FFFFFF', clamp((localT + 0.1) / 0.30));
      drawMaskedLine(c, CFG.hook_line2, W / 2, 1148, f2.font, accent, clamp((localT - 0.12) / 0.30));
    } else if (beatIdx === 1) {
      // Animated macOS Glass Terminal + Live Glowing Sparkline Monitor!
      const winP = easeOutCubic(clamp(localT / 0.36));
      const wx = 66, wy = 280, ww = W - 132, wh = 680;
      c.save();
      c.globalAlpha = winP;
      c.fillStyle = 'rgba(11,14,22,0.92)';
      c.strokeStyle = 'rgba(255,255,255,0.18)';
      c.lineWidth = 2;
      c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 40;
      rrect(c, wx, wy, ww, wh, 30); c.fill(); c.stroke();
      c.shadowBlur = 0;

      // macOS window header bar
      c.fillStyle = 'rgba(255,255,255,0.06)';
      rrect(c, wx, wy, ww, 64, 30); c.fill();
      ['#FF5F56', '#FFBD2E', '#27C93F'].forEach((col, i) => {
        c.fillStyle = col; c.beginPath(); c.arc(wx + 38 + i * 28, wy + 32, 8.5, 0, Math.PI * 2); c.fill();
      });
      c.font = '600 22px "IBM Plex Mono", monospace';
      c.fillStyle = 'rgba(255,255,255,0.58)'; c.textAlign = 'center';
      c.fillText('olven-2027-runtime — zsh', W / 2, wy + 39);

      // Character-by-character live typing lines
      const lines = sd.terminal_lines || [];
      lines.slice(0, 3).forEach((ln, idx) => {
        const startT = idx * 0.65;
        const chars = Math.floor(clamp((localT - startT) / 0.55) * ln.length);
        if (chars <= 0) return;
        const ly = wy + 132 + idx * 72;
        c.font = '700 29px "IBM Plex Mono", monospace';
        c.textAlign = 'left';
        c.fillStyle = idx === 2 ? '#00E676' : (idx === 1 ? '#38BDF8' : '#FFFFFF');
        const vis = ln.slice(0, chars) + (chars < ln.length ? '▋' : '');
        c.fillText(vis, wx + 40, ly);
      });

      // Live glowing real-time telemetry sparkline curve inside terminal
      const gx = wx + 42, gy = wy + 380, gw = ww - 84, gh = 240;
      c.fillStyle = 'rgba(255,255,255,0.03)';
      rrect(c, gx, gy, gw, gh, 20); c.fill();
      const curveP = easeOutCubic(clamp((localT - 0.35) / 1.4));
      const pts = 42;
      c.save();
      c.beginPath();
      for (let i = 0; i <= Math.floor(pts * curveP); i++) {
        const u = i / pts;
        const px = gx + 20 + u * (gw - 40);
        const py = gy + gh - 34 - (Math.pow(u, 1.55) * 0.78 + 0.08 * Math.sin(u * 14 + t * 4)) * (gh - 64);
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.strokeStyle = accent; c.lineWidth = 6; c.lineCap = 'round';
      c.shadowColor = accent; c.shadowBlur = 18;
      c.stroke();
      c.restore();
      c.restore();

      const f1 = fitFont(c, CFG.proof_line1, 86, 900);
      const f2 = fitFont(c, CFG.proof_line2, 86, 900);
      drawMaskedLine(c, CFG.proof_line1, W / 2, 1110, f1.font, '#FFFFFF', clamp((localT - 0.20) / 0.35));
      drawMaskedLine(c, CFG.proof_line2, W / 2, 1210, f2.font, '#00E676', clamp((localT - 0.36) / 0.35));
    } else if (beatIdx === 2) {
      // Split-screen interactive OLD WAY vs 2027 AI card flip!
      const p1 = easeOutCubic(clamp(localT / 0.35));
      const p2 = easeOutBack(clamp((localT - 0.38) / 0.45));
      const cx = 86, cw = W - 172;

      // Top card: OLD WAY (red warning glass)
      c.save();
      c.globalAlpha = p1 * (localT > 0.6 ? 0.62 : 1.0);
      c.fillStyle = 'rgba(42,14,18,0.84)';
      c.strokeStyle = 'rgba(255,59,48,0.65)'; c.lineWidth = 2.5;
      rrect(c, cx, 300, cw, 290, 34); c.fill(); c.stroke();
      c.font = '700 26px "IBM Plex Mono", monospace';
      c.fillStyle = '#FF5252'; c.textAlign = 'center';
      c.fillText('✕  ' + sd.before_label, W / 2, 382);
      const bf = fitFont(c, sd.before_val, 108, cw - 80);
      c.font = bf.font; c.fillStyle = '#FFFFFF';
      c.fillText(sd.before_val, W / 2, 510);
      c.restore();

      // Animated down arrow badge
      c.save();
      c.fillStyle = '#00E676';
      c.beginPath(); c.arc(W / 2, 648, 42 * clamp(p2), 0, Math.PI * 2); c.fill();
      c.fillStyle = '#06070A'; c.font = '800 44px "Plus Jakarta Sans", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      if (p2 > 0.2) c.fillText('↓', W / 2, 650);
      c.restore();

      // Bottom card: 2027 AI WIN (glowing emerald glass)
      c.save();
      c.translate(W / 2, 860);
      c.scale(clamp(p2), clamp(p2));
      c.shadowColor = 'rgba(0,230,118,0.34)'; c.shadowBlur = 45;
      c.fillStyle = 'rgba(10,34,24,0.92)';
      c.strokeStyle = '#00E676'; c.lineWidth = 3;
      rrect(c, -cw / 2, -160, cw, 320, 34); c.fill(); c.stroke();
      c.shadowBlur = 0;
      c.font = '700 28px "IBM Plex Mono", monospace';
      c.fillStyle = '#00E676'; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      c.fillText('✓  ' + sd.after_label, 0, -64);
      const af = fitFont(c, sd.after_val, 122, cw - 80);
      c.font = af.font; c.fillStyle = '#FFFFFF';
      c.fillText(sd.after_val, 0, 74);
      c.restore();

      const f1 = fitFont(c, CFG.morph_line1, 82, 900);
      drawMaskedLine(c, CFG.morph_line1, W / 2, 1170, f1.font, '#FFFFFF', clamp((localT - 0.45) / 0.35));
    } else {
      // Beat 4: Clean floating verdict card + debate comment prompt
      const cardP = easeOutCubic(clamp(localT / 0.38));
      c.save();
      c.globalAlpha = cardP;
      c.fillStyle = 'rgba(16,20,30,0.88)';
      c.strokeStyle = hexToRgba(accent, 0.55); c.lineWidth = 2.5;
      rrect(c, 84, 480, W - 168, 520, 40); c.fill(); c.stroke();
      c.font = '700 26px "IBM Plex Mono", monospace';
      c.fillStyle = '#00E676'; c.textAlign = 'center';
      c.fillText(CFG.morph_header_done, W / 2, 575);
      const f1 = fitFont(c, CFG.morph_line1, 84, 820);
      const f2 = fitFont(c, CFG.morph_line2, 84, 820);
      c.font = f1.font; c.fillStyle = '#FFFFFF'; c.fillText(CFG.morph_line1, W / 2, 725);
      c.font = f2.font; c.fillStyle = accent; c.fillText(CFG.morph_line2, W / 2, 845);
      c.restore();
      drawCommentPill(c, t, localT, false, accent);
    }
    drawKineticSubtitles(c, t, false, accent);
    drawAudioWave(c, t, false, accent);
  }

  // ============================================================================
  // FORMAT 3: EDITORIAL VISUAL ESSAY (Wired x A24 x Apple Keynote Magazine 2027)
  // ============================================================================
  function renderEditorialEssay(c, t, beatIdx, localT, beatDur) {
    const accent = CFG.accent_hex;
    const isLight = (beatIdx === 1 || beatIdx === 3); // Polarity pattern-interrupt Dark -> Ivory -> Dark -> Ivory!
    drawStudioBackdrop(c, t, beatIdx, accent, isLight);
    drawTopChrome(c, t, beatIdx, beatIdx % 2 === 0 ? CFG.figure_label : CFG.proof_header, isLight, accent);

    if (beatIdx === 0) {
      // Rounded cinema magazine frame in upper stage + giant mixed Instrument Serif + Jakarta slam!
      const fx = 90, fy = 250, fw = W - 180, fh = 640;
      c.save();
      rrect(c, fx, fy, fw, fh, 34); c.clip();
      const img = SCENE_IMGS[0] || null;
      if (img && img.complete && img.naturalWidth > 0) {
        const z = lerp(1.02, 1.12, clamp(localT / Math.max(1.5, beatDur)));
        const sc = Math.max(fw / img.naturalWidth, fh / img.naturalHeight) * z;
        const dw = img.naturalWidth * sc, dh = img.naturalHeight * sc;
        c.drawImage(img, fx + (fw - dw) / 2, fy + (fh - dh) / 2, dw, dh);
      } else {
        drawStudioBackdrop(c, t * 1.4, 0, accent, false);
      }
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,0.20)'; c.lineWidth = 2;
      rrect(c, fx, fy, fw, fh, 34); c.stroke();

      // Editorial Serif Italic + Heavy Sans Hook
      const f1 = fitFont(c, CFG.hook_line1, 108, 920, '"Instrument Serif", Georgia, serif', '400', 'italic');
      const f2 = fitFont(c, CFG.hook_line2, 96, 920, '"Plus Jakarta Sans", sans-serif', '800');
      drawMaskedLine(c, CFG.hook_line1, W / 2, 1035, f1.font, '#FFFFFF', clamp((localT + 0.1) / 0.30));
      // Accent highlight swipe bar behind line 2
      const barP = easeOutCubic(clamp((localT - 0.12) / 0.36));
      c.font = f2.font;
      const w2 = Math.min(900, c.measureText(CFG.hook_line2).width + 44);
      c.fillStyle = accent;
      rrect(c, (W - w2) / 2, 1072, w2 * barP, 110, 18); c.fill();
      drawMaskedLine(c, CFG.hook_line2, W / 2, 1156, f2.font, (accent === '#00E676' || accent === '#FF9500') ? '#06070A' : '#FFFFFF', clamp((localT - 0.08) / 0.32));
    } else if (beatIdx === 1) {
      // Warm Editorial Ivory Giant Stat Monolith + Crisp Contrast Bars
      const statP = easeOutBack(clamp(localT / 0.48));
      c.save();
      c.translate(W / 2, 470);
      c.scale(statP, statP);
      const sf = fitFont(c, CFG.hero_stat, 230, 900);
      c.font = sf.font; c.fillStyle = '#0A0B0E';
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(CFG.hero_stat, 0, 0);
      c.restore();

      c.strokeStyle = 'rgba(0,0,0,0.16)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(90, 620); c.lineTo(W - 90, 620); c.stroke();

      CFG.proof_rows.forEach((row, idx) => {
        const ry = 700 + idx * 145;
        const rp = easeOutCubic(clamp((localT - 0.15 - idx * 0.12) / 0.50));
        const col = row.tone === 'green' ? '#00B85C' : (row.tone === 'red' ? '#E52222' : '#555555');
        c.font = '700 28px "IBM Plex Mono", monospace';
        c.fillStyle = '#111111'; c.textAlign = 'left';
        c.fillText(String(row.label || '').slice(0, 18), 96, ry);
        c.font = '800 38px "Plus Jakarta Sans", sans-serif';
        c.fillStyle = col; c.textAlign = 'right';
        c.fillText(row.val, W - 96, ry);
        c.fillStyle = 'rgba(0,0,0,0.08)';
        rrect(c, 96, ry + 20, W - 192, 34, 17); c.fill();
        c.fillStyle = col;
        rrect(c, 96, ry + 20, Math.max(24, (W - 192) * clamp(row.pct || 0.5) * rp), 34, 17); c.fill();
      });

      const f1 = fitFont(c, CFG.proof_line1 + ' ' + CFG.proof_line2, 66, 920, '"Instrument Serif", Georgia, serif', '400', 'italic');
      drawMaskedLine(c, CFG.proof_line1 + ' ' + CFG.proof_line2, W / 2, 1225, f1.font, '#0A0B0E', clamp((localT - 0.35) / 0.35));
    } else if (beatIdx === 2) {
      // Obsidian Cinema Inset + Before/After Editorial Proof
      const img = SCENE_IMGS[1] || SCENE_IMGS[0] || null;
      const fx = 90, fy = 250, fw = W - 180, fh = 580;
      c.save();
      rrect(c, fx, fy, fw, fh, 34); c.clip();
      if (img && img.complete && img.naturalWidth > 0) {
        const z = lerp(1.10, 1.02, clamp(localT / Math.max(1.5, beatDur)));
        const sc = Math.max(fw / img.naturalWidth, fh / img.naturalHeight) * z;
        c.drawImage(img, fx + (fw - img.naturalWidth * sc) / 2, fy + (fh - img.naturalHeight * sc) / 2, img.naturalWidth * sc, img.naturalHeight * sc);
      } else {
        drawStudioBackdrop(c, t * 1.2, 2, '#00E676', false);
      }
      c.restore();
      c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 2;
      rrect(c, fx, fy, fw, fh, 34); c.stroke();

      const pillP = easeOutCubic(clamp((localT - 0.12) / 0.38));
      c.save();
      c.globalAlpha = pillP;
      c.fillStyle = 'rgba(255,255,255,0.07)';
      c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 1.8;
      rrect(c, 90, 880, W - 180, 190, 30); c.fill(); c.stroke();
      c.font = '700 24px "IBM Plex Mono", monospace';
      c.fillStyle = '#FF5252'; c.textAlign = 'center';
      c.fillText(CFG.screen_drama.before_label, 290, 945);
      c.font = '800 50px "Plus Jakarta Sans", sans-serif'; c.fillStyle = 'rgba(255,255,255,0.65)';
      c.fillText(CFG.screen_drama.before_val, 290, 1020);
      c.fillStyle = '#00E676'; c.fillText('→', W / 2, 1005);
      c.font = '700 24px "IBM Plex Mono", monospace';
      c.fillText(CFG.screen_drama.after_label, W - 290, 945);
      c.font = '800 54px "Plus Jakarta Sans", sans-serif'; c.fillStyle = '#FFFFFF';
      c.fillText(CFG.screen_drama.after_val, W - 290, 1020);
      c.restore();

      const f1 = fitFont(c, CFG.morph_line1, 80, 900);
      drawMaskedLine(c, CFG.morph_line1, W / 2, 1195, f1.font, '#FFFFFF', clamp((localT - 0.25) / 0.35));
    } else {
      // Warm Ivory Editorial Finale + Debate Question Pill
      const f1 = fitFont(c, CFG.morph_line1, 114, 900, '"Instrument Serif", Georgia, serif', '400', 'italic');
      const f2 = fitFont(c, CFG.morph_line2, 98, 900, '"Plus Jakarta Sans", sans-serif', '800');
      drawMaskedLine(c, CFG.morph_line1, W / 2, 760, f1.font, '#0A0B0E', clamp(localT / 0.32));
      drawMaskedLine(c, CFG.morph_line2, W / 2, 895, f2.font, accent, clamp((localT - 0.14) / 0.32));
      drawCommentPill(c, t, localT, true, accent);
    }

    drawKineticSubtitles(c, t, isLight, accent);
    drawAudioWave(c, t, isLight, accent);
  }

  // ============================================================================
  // SNAPPY 2.30s OV OLVENTECH WHITE SWASH OUTRO (Signature Brand Closer!)
  // ============================================================================
  const N = 128;
  const SHAPE_CIRCLE = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; return [Math.cos(a) * 152, Math.sin(a) * 152]; });
  const SHAPE_LOOP = Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; const d = 1 + Math.sin(a) * Math.sin(a); return [(240 * Math.cos(a)) / d, (150 * Math.sin(a) * Math.cos(a)) / d * 1.9]; });

  function drawMorphedLoop(c, morphT, cx, cy, scale, lineW) {
    const m = clamp(morphT);
    c.save(); c.translate(cx, cy); c.scale(scale, scale);
    c.beginPath();
    for (let i = 0; i < N; i++) {
      const x = lerp(SHAPE_CIRCLE[i][0], SHAPE_LOOP[i][0], m);
      const y = lerp(SHAPE_CIRCLE[i][1], SHAPE_LOOP[i][1], m);
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
    c.strokeStyle = '#000000'; c.lineWidth = lineW; c.stroke();
    c.restore();
  }

  function drawWhiteClose(c, t) {
    const lt = Math.max(0, t - (TM.outro_start + 0.03));
    c.fillStyle = '#FFFFFF';
    c.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.44;
    const breathe = 1 + 0.024 * Math.sin(t * 3.4);

    // 3 concentric studio breathing halos
    for (let k = 1; k <= 3; k++) {
      const rp = easeOutCubic(clamp((lt - 0.16 - k * 0.07) / 0.50));
      if (rp > 0.01) {
        c.save();
        c.strokeStyle = 'rgba(0,0,0,' + (0.09 - k * 0.022).toFixed(3) + ')';
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(cx, cy, (210 + k * 78) * rp * (1 + 0.028 * Math.sin(t * 3.2 - k * 0.6)), 0, Math.PI * 2);
        c.stroke(); c.restore();
      }
    }

    // Circle -> Infinity morph (0.00s -> 0.78s)
    const loopFade = 1 - clamp((lt - 0.50) / 0.28);
    if (loopFade > 0.01) {
      c.save(); c.globalAlpha = loopFade;
      drawMorphedLoop(c, easeInOutQuart(clamp(lt / 0.48)), cx, cy, 1.05 * breathe, 18);
      c.restore();
    }

    // Official 660px Black-on-White OV Olventech breathing mark (0.44s -> 2.30s)
    const logoIn = easeOutCubic(clamp((lt - 0.44) / 0.34));
    if (logoIn > 0.01 && logoBlack.complete && logoBlack.naturalWidth > 0) {
      c.save(); c.globalAlpha = logoIn;
      const targetW = 660, aspect = logoBlack.naturalHeight / logoBlack.naturalWidth;
      const sc = lerp(0.92, 1.0, logoIn) * breathe;
      const lw = targetW * sc, lh = targetW * aspect * sc;
      c.drawImage(logoBlack, cx - lw / 2, cy - lh / 2, lw, lh);
      c.restore();
    }

    // Crisp "Built clean." tagline (0.68s -> 2.30s)
    drawMaskedLine(c, 'Built clean.', W / 2, 1340, '800 84px "Plus Jakarta Sans", sans-serif', '#000000', clamp((lt - 0.68) / 0.34));

    // Living Signal Green dot + olventech.com (0.92s -> 2.30s)
    const ctaIn = easeOutCubic(clamp((lt - 0.92) / 0.32));
    if (ctaIn > 0.01) {
      const dy = 1465;
      c.save(); c.globalAlpha = ctaIn;
      const pDot = 1 + 0.35 * Math.abs(Math.sin(t * 4.4));
      c.fillStyle = 'rgba(0,200,83,0.22)';
      c.beginPath(); c.arc(W / 2 - 126, dy - 10, 14 * pDot, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#00C853';
      c.beginPath(); c.arc(W / 2 - 126, dy - 10, 7, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#333333'; c.font = '600 28px "IBM Plex Mono", monospace';
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      c.fillText('olventech.com', W / 2 - 100, dy);
      c.restore();
    }
  }

  function drawSwashInversion(c, t) {
    const p = easeInOutQuart(clamp((t - TM.outro_start) / 0.42));
    const frontY = lerp(H + 340, -340, p);
    c.save();
    c.beginPath();
    c.moveTo(0, H + 40);
    c.lineTo(0, frontY + 140);
    c.bezierCurveTo(W * 0.32, frontY - 190, W * 0.68, frontY + 230, W, frontY - 120);
    c.lineTo(W, H + 40);
    c.closePath();
    c.clip();
    drawWhiteClose(c, t);
    c.restore();

    const vel = Math.sin(Math.PI * p);
    for (let g = 2; g >= 1; g--) {
      c.save(); c.strokeStyle = 'rgba(212,212,212,' + (0.24 * vel / g).toFixed(3) + ')'; c.lineWidth = 10;
      c.beginPath(); c.moveTo(0, frontY + 140 + g * 16);
      c.bezierCurveTo(W * 0.32, frontY - 190 + g * 16, W * 0.68, frontY + 230 + g * 16, W, frontY - 120 + g * 16);
      c.stroke(); c.restore();
    }
    c.save(); c.strokeStyle = '#D4D4D4'; c.lineWidth = 6;
    c.beginPath(); c.moveTo(0, frontY + 140);
    c.bezierCurveTo(W * 0.32, frontY - 190, W * 0.68, frontY + 230, W, frontY - 120);
    c.stroke(); c.restore();
  }

  function renderBeat(c, t) {
    const cuts = [0, TM.cut_1_2, TM.cut_2_3, TM.cut_3_4, TM.outro_start];
    let beatIdx = 0;
    for (let i = 0; i < 4; i++) {
      if (t >= cuts[i]) beatIdx = i;
    }
    const localT = Math.max(0, t - cuts[beatIdx]);
    const beatDur = Math.max(1.0, cuts[beatIdx + 1] - cuts[beatIdx]);

    // Subtle micro-recoil camera snap right on cut entry
    const recoil = 1 + 0.022 * impactImpulse(localT);
    c.save();
    c.translate(W / 2, H / 2);
    c.scale(recoil, recoil);
    c.translate(-W / 2, -H / 2);
    if (CFG.viral_format === 'live_screen_drama') {
      renderLiveScreenDrama(c, t, beatIdx, localT, beatDur);
    } else if (CFG.viral_format === 'editorial_visual_essay') {
      renderEditorialEssay(c, t, beatIdx, localT, beatDur);
    } else {
      renderCinemaMiniDoc(c, t, beatIdx, localT, beatDur);
    }
    c.restore();

    // Subtle optical flash whip on cuts 1->2, 2->3, 3->4 (first 0.14s of new beat)
    if (beatIdx > 0 && localT < 0.14) {
      const fl = (1 - localT / 0.14) * 0.24;
      c.fillStyle = 'rgba(255,255,255,' + fl.toFixed(3) + ')';
      c.fillRect(0, 0, W, H);
    }
    return (CFG.viral_format === 'editorial_visual_essay' && (beatIdx === 1 || beatIdx === 3));
  }

  window.renderFrame = function(f) {
    const t = f / FPS;
    ctx.clearRect(0, 0, W, H);
    fgCtx.clearRect(0, 0, W, H);
    let isLight = false;

    if (OUTRO_ONLY) {
      if (t < 0.42) drawSwashInversion(fgCtx, t);
      else { drawWhiteClose(fgCtx, t); isLight = true; }
    } else if (t < TM.outro_start) {
      isLight = renderBeat(ctx, t);
    } else if (t < TM.outro_start + 0.42) {
      renderBeat(ctx, TM.outro_start - 0.01);
      drawSwashInversion(fgCtx, t);
    } else {
      drawWhiteClose(fgCtx, t);
      isLight = true;
    }

    // Subtle 35mm cinema grain (keeps video crisp & rich without flat digital banding)
    fgCtx.save();
    fgCtx.globalAlpha = isLight ? 0.014 : 0.024;
    const ox = (f * 73) % 256, oy = (f * 137) % 256;
    fgCtx.translate(-ox, -oy);
    fgCtx.fillStyle = grainPat;
    fgCtx.fillRect(ox, oy, W + 256, H + 256);
    fgCtx.restore();
  };

  const imgPromises = [
    document.fonts.ready,
    logoBlack.complete && logoBlack.naturalWidth > 0 ? Promise.resolve() : new Promise((r) => { logoBlack.onload = r; logoBlack.onerror = r; }),
    ...SCENE_IMGS.filter(Boolean).map((im) => im.complete && im.naturalWidth > 0 ? Promise.resolve() : new Promise((r) => { im.onload = r; im.onerror = r; })),
  ];
  Promise.all(imgPromises).then(() => {
    window.renderFrame(0);
    window.__READY__ = true;
  });
  </script></body></html>`;
}

async function renderToMp4(html, totalFrames, audioPath, outMp4) {
  const browser = await chromium.launch({
    executablePath: detectChrome(),
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await page.setContent(html, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__READY__ === true);

    const durSec = totalFrames / FPS;
    const exactDur = durSec.toFixed(6);
    const gop = FPS * 2; // Strict 2.000s closed GOP
    // Tight dynamic VBV bitrate ceiling guarantees every AI cinema Reel stays < 4.5 MiB for Make.com Free Tier
    const targetVideoKbps = Math.max(850, Math.min(1850, Math.floor((3_900_000 * 8) / (durSec * 1000) - 160)));
    const ff = spawn('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(FPS), '-i', '-',
      '-i', audioPath,
      '-map', '0:v:0', '-map', '1:a:0',
      '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1',
      '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.1',
      '-pix_fmt', 'yuv420p',
      '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-bf', '0', '-g', String(gop), '-keyint_min', String(gop), '-sc_threshold', '0',
      '-flags', '+cgop', '-x264-params', `open-gop=0:scenecut=0:keyint=${gop}:min-keyint=${gop}:bframes=0`,
      '-fps_mode', 'cfr', '-r', String(FPS), '-video_track_timescale', '15360',
      '-crf', '23', '-maxrate', `${targetVideoKbps}k`, '-bufsize', `${targetVideoKbps * 2}k`, '-preset', 'medium',
      '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '128k', '-ar', '48000', '-ac', '2',
      '-af', `apad,atrim=0:${exactDur},asetpts=(N+1024)/SR/TB`,
      '-t', exactDur,
      '-map_metadata', '-1', '-use_editlist', '0', '-movflags', '+faststart',
      outMp4,
    ]);
    let err = '';
    ff.stderr.on('data', (d) => { err += d.toString(); });
    const done = new Promise((res, rej) => ff.on('close', (c) => c === 0 ? res() : rej(new Error(err))));

    const client = await page.context().newCDPSession(page);
    for (let f = 0; f < totalFrames; f++) {
      await page.evaluate((idx) => window.renderFrame(idx), f);
      const { data } = await client.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
      const buf = Buffer.from(data, 'base64');
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await done;
    await page.close();
  } finally {
    await browser.close();
  }

  // Hard Make.com 5 MB safety cap: re-encode strictly under 4.3 MB if dense AI frames ever exceed 4.45 MiB
  const MAX_SAFE_BYTES = 4_650_000;
  if (fs.statSync(outMp4).size > MAX_SAFE_BYTES) {
    const durSec = totalFrames / FPS;
    const exactDur = durSec.toFixed(6);
    const gop = FPS * 2;
    const safeKbps = Math.max(700, Math.floor((3_750_000 * 8) / (durSec * 1000) - 160));
    const tmpMp4 = `${outMp4}.cap.mp4`;
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-i', outMp4,
      '-map', '0:v:0', '-map', '0:a:0',
      '-vf', 'scale=in_range=tv:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1',
      '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.1',
      '-pix_fmt', 'yuv420p',
      '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-bf', '0', '-g', String(gop), '-keyint_min', String(gop), '-sc_threshold', '0',
      '-flags', '+cgop', '-x264-params', `open-gop=0:scenecut=0:keyint=${gop}:min-keyint=${gop}:bframes=0`,
      '-fps_mode', 'cfr', '-r', String(FPS), '-video_track_timescale', '15360',
      '-b:v', `${safeKbps}k`, '-maxrate', `${safeKbps}k`, '-bufsize', `${safeKbps * 2}k`, '-preset', 'medium',
      '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '128k', '-ar', '48000', '-ac', '2',
      '-af', `apad,atrim=0:${exactDur},asetpts=(N+1024)/SR/TB`,
      '-t', exactDur,
      '-map_metadata', '-1', '-use_editlist', '0', '-movflags', '+faststart',
      tmpMp4,
    ], { stdio: 'inherit' });
    fs.renameSync(tmpMp4, outMp4);
  }

  validateMetaReelsMp4(outMp4);
}

function validateMetaReelsMp4(mp4Path) {
  const fileBytes = fs.statSync(mp4Path).size;
  if (fileBytes > 4_950_000) {
    throw new Error(`Meta/Make Gate FAIL: MP4 size ${(fileBytes / 1048576).toFixed(2)} MiB exceeds 4.72 MiB Make.com Free 5 MB limit`);
  }
  const probeRaw = execFileSync('ffprobe', [
    '-v', 'error', '-show_streams', '-show_format', '-of', 'json', mp4Path,
  ], { encoding: 'utf8' });
  const probe = JSON.parse(probeRaw);
  const v = (probe.streams || []).find((s) => s.codec_type === 'video');
  const a = (probe.streams || []).find((s) => s.codec_type === 'audio');
  if (!v || !a) throw new Error(`Meta Reels Gate FAIL: missing video/audio stream in ${mp4Path}`);
  if (v.pix_fmt !== 'yuv420p') throw new Error(`Meta Reels Gate FAIL: pix_fmt=${v.pix_fmt}`);
  if (v.color_range !== 'tv') throw new Error(`Meta Reels Gate FAIL: color_range=${v.color_range}`);
  if (v.has_b_frames !== 0) throw new Error(`Meta Reels Gate FAIL: has_b_frames=${v.has_b_frames}`);
  if (v.r_frame_rate !== '30/1' || v.avg_frame_rate !== '30/1') {
    throw new Error(`Meta Reels Gate FAIL: non-CFR fps r=${v.r_frame_rate} avg=${v.avg_frame_rate}`);
  }
  const avDiff = Math.abs(parseFloat(v.duration) - parseFloat(a.duration));
  if (avDiff > 0.08) throw new Error(`Meta Reels Gate FAIL: A/V duration mismatch ${avDiff.toFixed(3)}s`);

  const kfRaw = execFileSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'frame=key_frame,pts_time', '-of', 'csv=p=0', mp4Path,
  ], { encoding: 'utf8' });
  const kfs = kfRaw.split('\n').filter((l) => l.startsWith('1,')).map((l) => parseFloat(l.split(',')[1]));
  for (let i = 1; i < kfs.length; i++) {
    if (kfs[i] - kfs[i - 1] > 2.15) {
      throw new Error(`Meta Reels Gate FAIL: keyframe gap ${(kfs[i] - kfs[i - 1]).toFixed(2)}s > 2.0s`);
    }
  }
  const buf = fs.readFileSync(mp4Path);
  let moovPos = -1, mdatPos = -1, pos = 0;
  while (pos + 8 <= buf.length) {
    const sz = buf.readUInt32BE(pos);
    const typ = buf.toString('latin1', pos + 4, pos + 8);
    if (sz < 8 || pos + sz > buf.length) break;
    if (typ === 'moov') {
      moovPos = pos;
      if (buf.subarray(pos, pos + sz).includes(Buffer.from('elst'))) {
        throw new Error(`Meta Reels Gate FAIL: MP4 contains forbidden elst edit list`);
      }
    }
    if (typ === 'mdat' && mdatPos < 0) mdatPos = pos;
    pos += sz;
  }
  if (moovPos < 0 || mdatPos < 0 || moovPos > mdatPos) {
    throw new Error(`Meta Reels Gate FAIL: moov atom not before mdat (+faststart missing)`);
  }
}

async function main() {
  if (process.argv[2] === '--outro-only') {
    const outMp4 = process.argv[3];
    if (!outMp4) throw new Error('Usage: node render_video.js --outro-only <out.mp4>');
    fs.mkdirSync(path.dirname(outMp4), { recursive: true });
    const totalFrames = Math.round(OUTRO_DUR * FPS);
    const exactDur = totalFrames / FPS;
    const audioPath = path.join(path.dirname(outMp4), '_outro_audio.wav');
    execFileSync('python3', ['-c', `
import os, subprocess, tempfile, numpy as np
from pathlib import Path
import mix_reel_sfx
from mix_reel_sfx import load_stereo, place, synth_elevenlabs_clip, SR, SFX_DIR, DEFAULT_VOICE_ID
dur = ${exactDur.toFixed(6)}
n = int(round(dur * SR))
vo = np.zeros((n, 2), dtype=np.float32)
sfx = np.zeros((n, 2), dtype=np.float32)
vo_p = SFX_DIR / f"vo_outro_{DEFAULT_VOICE_ID}.mp3"
if not vo_p.exists() and os.environ.get("ELEVENLABS_API_KEY", "").strip():
  with tempfile.TemporaryDirectory() as td:
    tp = Path(td) / "outro.mp3"
    if synth_elevenlabs_clip(os.environ["ELEVENLABS_API_KEY"].strip(), "Olven Tech. Built clean.", tp):
      vo_p = SFX_DIR / f"vo_outro_{mix_reel_sfx._ACTIVE_VOICE_ID}.mp3"
      vo_p.write_bytes(tp.read_bytes())
if not vo_p.exists():
  vo_p = SFX_DIR / "vo_outro_cgSgspJ2msm6clMCkdW9.mp3"
if not vo_p.exists():
  vo_p = SFX_DIR / "vo_outro_olventech.mp3"
if vo_p.exists(): place(vo, 0.52, load_stereo(vo_p, trim_silence=True, thresh=0.02, max_dur=1.65, fade_in=0.008, fade_out=0.035), gain=1.0)
place(sfx, 0.00, load_stereo(SFX_DIR / "whoosh_swash.mp3", max_dur=0.48, fade_in=0.01, fade_out=0.12), gain=0.56)
place(sfx, 0.18, load_stereo(SFX_DIR / "deep_heartbeat.mp3", max_dur=0.75, fade_in=0.01, fade_out=0.20), gain=0.36)
place(sfx, 0.36, load_stereo(SFX_DIR / "logo_reveal.mp3", max_dur=0.95, fade_in=0.01, fade_out=0.25), gain=0.42)
place(sfx, 0.44, load_stereo(SFX_DIR / "crystal_chime.mp3", max_dur=1.00, fade_in=0.01, fade_out=0.30), gain=0.22)
place(sfx, 0.96, load_stereo(SFX_DIR / "ui_click.mp3", max_dur=0.18), gain=0.22, pan=0.15)
mix = np.tanh((vo + sfx * 0.85) * 1.04) * 0.92
tail = int(0.28 * SR)
mix[n - tail:] *= np.linspace(1.0, 0.0, tail, dtype=np.float32)[:, None]
pcm = (np.clip(mix, -1.0, 1.0) * 32767.0).astype("<i2").tobytes()
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
  "-af", f"highpass=f=65,loudnorm=I=-14:TP=-1.0:LRA=9,apad,atrim=0:{dur:.6f}", "-ar", "48000", "-ac", "2",
  "-c:a", "pcm_s16le", ${JSON.stringify(audioPath)}], input=pcm, check=True)
`], { cwd: __dirname, stdio: 'inherit' });
    try {
      const timings = { duration: exactDur, outro_start: 0.0, outro_dur: OUTRO_DUR };
      await renderToMp4(buildHtml({}, timings, true), totalFrames, audioPath, outMp4);
      console.log(`[Olven 11.0 Snappy 2.30s Outro OK] ${outMp4}`);
    } finally {
      fs.rmSync(audioPath, { force: true });
    }
    return;
  }

  const specPath = process.argv[2];
  const outDir = process.argv[3];
  if (!specPath || !outDir) {
    console.error('Usage: node render_video.js <spec.json> <out_dir>');
    process.exit(1);
  }
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  fs.mkdirSync(outDir, { recursive: true });
  const outMp4 = path.join(outDir, 'walkthrough-video.mp4');
  const audioPath = path.join(outDir, '_olven11_audio.wav');
  const timingsPath = path.join(outDir, '_olven11_timings.json');

  try {
    execFileSync('python3', [path.join(__dirname, 'mix_reel_sfx.py'), specPath, audioPath, timingsPath], { stdio: 'inherit' });
    const timings = JSON.parse(fs.readFileSync(timingsPath, 'utf8'));
    const totalFrames = timings.total_frames || Math.round(timings.duration * FPS);
    const cfg = buildReelConfig(spec);
    await renderToMp4(buildHtml(cfg, timings, false), totalFrames, audioPath, outMp4);
    const mb = (fs.statSync(outMp4).size / 1048576).toFixed(2);
    console.log(
      `[Olven 11.0 2027 Viral Reel OK] ${outMp4} (${(totalFrames / FPS).toFixed(2)}s · ${mb} MiB · ` +
      `format=${cfg.viral_format} · ai_scenes=${cfg.scene_uris.filter(Boolean).length} · cues=${(timings.word_cues || []).length} · vo=${timings.has_vo})`
    );
  } finally {
    fs.rmSync(audioPath, { force: true });
    fs.rmSync(timingsPath, { force: true });
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
