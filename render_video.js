#!/usr/bin/env node
/**
 * Olven Tech 14.0 — True What-a-Story 11-Scene Motion-Graphics & Agency Sizzle Engine (render_video.js)
 *
 * Replaces static 01/02/03 slide cards with high-retention 24-30s broadcast motion graphics (~2.2s per scene!)
 * modeled directly on What a Story's Enterprise IT & Consulting playlist (PLvr0s6WLGo2aVmvpZi9SGijnof6LlmLxy):
 *
 *   5 Radically Distinct Opening Worlds (guaranteeing 100% unique YouTube Shorts thumbnails every upload!):
 *     1. was_white_ai_agents      — Opens Bright Architectural White (App-Tile Hub Snap + Sculptural White Gears + Live Typing Bar + 3D Dash)
 *     2. was_isometric_cloud      — Opens Deep Emerald 3D Isometric Stacked DB Cylinders (+ Alert Clouds + White Hub + 3D Topology & Dash)
 *     3. was_3d_telemetry_apm     — Opens CSS 3D Perspective Glossy Dark Telemetry Tablet (+ Alert Clouds + Dark Gears + White Hub + 3D Sweep)
 *     4. was_orbital_architecture — Opens Luminous Indigo 3D Isometric Rising Glass Prism Towers (+ Orbital Ring + White Hub + Typing UI)
 *     5. agency_sizzle_fast       — Fast 25-28s Motion-The-Agency Mixed-Media Sizzle (Cinema + Skuvo/Edict 3D Sweep + 4-Build Spatial Flash)
 *
 * Technical Architecture ($0 API forever):
 *   - Ultra-fast single-pass Playwright Canvas + CSS 3D Perspective -> MJPEG pipe -> FFmpeg H.264 High@4.1
 *     (~75-95s total render time on GitHub Actions, 2.5-3.8 MiB MP4 well under Make.com's 5 MB cap!).
 *   - Pre-extracts ONLY the short real-cinema clips needed (~1.5s FFmpeg) for seamless iris/morph transitions.
 *   - Millisecond word-synced ElevenLabs voiceover subtitles + locked 2.50s OV Olventech White Swash Outro.
 *   - Strict Meta Reels / YouTube Shorts / Make.com broadcast QA gate (`validateMetaReelsMp4`).
 */
const fs = require('fs');
const http = require('http');
const path = require('path');
const { execFileSync, spawn } = require('child_process');
const { chromium } = require('playwright');

const W = 1080;
const H = 1920;
const FPS = 30;
const OUTRO_DUR = 2.50;
const ASSETS_DIR = path.join(__dirname, 'assets');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

function detectChrome() {
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function ensureMediaBundle(spec) {
  const existing = spec.media_bundle || {};
  const clips = existing.clips || {};
  const port = existing.portfolio || {};
  const clipsOk = ['hook', 'coding', 'macro', 'team', 'scale', 'skyline'].every((k) => clips[k] && fs.existsSync(clips[k]));
  const portOk = ['skuvo_clean', 'edict_clean', 'logo_white_alpha', 'aphelion', 'caustic', 'solstice', 'claremont'].every(
    (k) => port[k] && fs.existsSync(port[k])
  );
  if (clipsOk && portOk) return existing;

  const seqIdx = String(spec.seq_index || 0);
  const vfmt = spec.video_format || spec.craft_format || 'was_white_ai_agents';
  const raw = execFileSync('python3', [path.join(__dirname, 'free_cinema_media.py'), seqIdx, vfmt], { encoding: 'utf8' });
  const parsed = JSON.parse(raw);
  spec.media_bundle = parsed;
  return parsed;
}

// Extract short graded JPEG sequences ONLY for the 2 real cinema clips used in this wave (~1.5s total!)
function extractCinemaSequences(framesDir, bundle) {
  fs.mkdirSync(framesDir, { recursive: true });
  const clips = bundle.clips || {};
  const pick = (...keys) => {
    for (const k of keys) if (clips[k] && fs.existsSync(clips[k])) return clips[k];
    return Object.values(clips).find((p) => p && fs.existsSync(p));
  };
  const c1 = pick('coding', 'macro', 'hook');
  const c2 = pick('skyline', 'scale', 'team', 'hook');
  const extract = (src, sub, ss, count) => {
    const dir = path.join(framesDir, sub);
    fs.mkdirSync(dir, { recursive: true });
    if (!src) return;
    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-ss', String(ss), '-stream_loop', '-1', '-i', src,
      '-frames:v', String(count),
      '-vf', `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},fps=${FPS},eq=contrast=1.16:saturation=0.88:brightness=-0.07`,
      '-q:v', '4',
      path.join(dir, 'f_%04d.jpg'),
    ]);
  };
  extract(c1, 'c1', 0.8, 95);
  extract(c2, 'c2', 1.0, 95);
}

function startAssetServer(framesDir, bundle, htmlContent) {
  const port = bundle.portfolio || {};
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = (req.url || '/').split('?')[0];
      let fp = null;
      if (u === '/stage.html') {
        res.writeHead(200, { 'Content-Type': MIME['.html'] });
        res.end(htmlContent);
        return;
      } else if (u.startsWith('/assets/')) {
        fp = path.join(ASSETS_DIR, u.slice('/assets/'.length));
      } else if (u.startsWith('/olven/')) {
        const key = u.slice('/olven/'.length).replace(/\.png$/i, '');
        if (port[key]) fp = port[key];
      } else if (u.startsWith('/frames/')) {
        fp = path.join(framesDir, u.slice('/frames/'.length));
      }
      if (fp && fs.existsSync(fp) && fs.statSync(fp).isFile()) {
        res.writeHead(200, { 'Content-Type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
        fs.createReadStream(fp).pipe(res);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    srv.listen(0, '127.0.0.1', () => resolve({ server: srv, port: srv.address().port }));
  });
}

// 5 Radically Distinct 10-Scene Playlists — unique Opening Frame (0%) AND unique Midpoint Thumbnail Frame (~50%, idx 4-5)!
const SCENE_PLAYLISTS = {
  was_white_ai_agents: [
    'white_hub_snap', 'alert_clouds', 'white_gears', 'iso_databases', 'live_prompt_ui',
    'tilted_3d_dashboard', 'cinema_c1', 'tilted_3d_topology', 'orbital_ecosystem', 'product_3d_sweep',
  ],
  was_isometric_cloud: [
    'iso_databases', 'alert_clouds', 'cinema_c1', 'white_hub_snap', 'product_3d_sweep',
    'white_gears', 'tilted_3d_dashboard', 'dark_gears', 'iso_glass_towers', 'tilted_3d_topology',
  ],
  was_3d_telemetry_apm: [
    'tilted_3d_dashboard', 'alert_clouds', 'dark_gears', 'iso_databases', 'orbital_ecosystem',
    'cinema_c1', 'white_hub_snap', 'white_gears', 'iso_glass_towers', 'product_3d_sweep',
  ],
  was_orbital_architecture: [
    'iso_glass_towers', 'orbital_ecosystem', 'white_hub_snap', 'live_prompt_ui', 'alert_clouds',
    'tilted_3d_dashboard', 'white_gears', 'cinema_c2', 'tilted_3d_topology', 'product_3d_sweep',
  ],
  agency_sizzle_fast: [
    'cinema_c2', 'cinema_c1', 'product_3d_skuvo', 'product_3d_edict', 'spatial_web_flash',
    'iso_glass_towers', 'white_hub_snap', 'orbital_ecosystem', 'tilted_3d_dashboard', 'climax_3word',
  ],
};

function buildConfig(spec, timings, outroOnly = false) {
  const ms = spec.motion_scenes || {};
  const ex = spec.explainer || {};
  let vfmt = spec.video_format || spec.craft_format || timings.video_format || 'was_white_ai_agents';
  if (!SCENE_PLAYLISTS[vfmt]) {
    // Graceful compatibility if an older v13 spec format name is passed
    const compat = {
      enterprise_it_explainer: 'was_white_ai_agents',
      saas_dashboard_explainer: 'was_3d_telemetry_apm',
      corporate_profile_explainer: 'was_orbital_architecture',
      agency_sizzle_extended: 'agency_sizzle_fast',
    };
    vfmt = compat[vfmt] || 'was_white_ai_agents';
  }
  const prod = ((ms.portfolio_feature || ex.portfolio_feature || 'skuvo') + '').toLowerCase() === 'edict' ? 'edict' : 'skuvo';
  return {
    outro_only: outroOnly,
    video_format: vfmt,
    playlist: SCENE_PLAYLISTS[vfmt],
    ms: {
      hook_l1: ms.hook_l1 || spec.poster_line1 || 'Complex systems',
      hook_l2: ms.hook_l2 || spec.poster_line2 || 'fail silently.',
      mid_hook: ms.mid_hook || ms.dashboard_title || ms.hub_caption || spec.poster_line1 || 'Live system insight.',
      problem_caption: ms.problem_caption || 'Hidden bottlenecks.',
      silo_caption: ms.silo_caption || 'Fragmented data silos.',
      hub_caption: ms.hub_caption || 'One unified hub.',
      hub_tiles: Array.isArray(ms.hub_tiles) && ms.hub_tiles.length >= 8
        ? ms.hub_tiles.slice(0, 8)
        : ['ERP', 'CLOUD', 'API', 'MAIL', 'CRM', 'DOCS', 'OPS', 'DEV'],
      gears_caption: ms.gears_caption || 'Engineered in sync.',
      typed_prompt: (ms.typed_prompt || 'Automate ERP, cloud & webhooks').slice(0, 36),
      prompt_chips: Array.isArray(ms.prompt_chips) && ms.prompt_chips.length >= 3
        ? ms.prompt_chips.slice(0, 3)
        : ['Custom Platform', 'Cloud DevOps', 'Live APIs'],
      dashboard_title: (ms.dashboard_title || 'Unified Operations Telemetry').slice(0, 32),
      topology_nodes: Array.isArray(ms.topology_nodes) && ms.topology_nodes.length >= 6
        ? ms.topology_nodes.slice(0, 6)
        : ['WEB APP', 'MOBILE', 'CORE DB', 'WEBHOOKS', 'CLOUD OPS', 'AI ENGINE'],
      orbital_labels: Array.isArray(ms.orbital_labels) && ms.orbital_labels.length >= 6
        ? ms.orbital_labels.slice(0, 6)
        : ['WEB', 'MOBILE', 'CLOUD', 'AI', 'DEVOPS', 'IT'],
      payoff_caption: ms.payoff_caption || 'Built to scale.',
      portfolio_feature: prod,
    },
    timings,
  };
}

function buildStageHtml(cfg) {
  const cfgJson = JSON.stringify(cfg).replace(/<\/script>/gi, '<\\/script>');
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @font-face { font-family: 'Instrument Serif'; src: url('/assets/InstrumentSerif-Italic.woff2') format('woff2'); font-weight: 400; font-style: italic; }
  @font-face { font-family: 'Plus Jakarta Sans'; src: url('/assets/PlusJakartaSans.woff2') format('woff2'); font-weight: 400 800; }
  @font-face { font-family: 'IBM Plex Mono'; src: url('/assets/IBMPlexMono.woff2') format('woff2'); font-weight: 400 700; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: #06080D; position: relative; }
  #c { position: fixed; inset: 0; width: ${W}px; height: ${H}px; display: block; z-index: 1; }
  #stage3d {
    position: fixed; inset: 0; width: ${W}px; height: ${H}px; z-index: 2;
    pointer-events: none; perspective: 1350px; display: none;
    align-items: center; justify-content: center; overflow: hidden; padding-bottom: 130px;
  }
  #hud { position: fixed; inset: 0; width: ${W}px; height: ${H}px; display: block; z-index: 3; pointer-events: none; }
  .tilted-tablet {
    width: 1120px; height: 780px; border-radius: 34px;
    background: linear-gradient(155deg, #131922 0%, #0A0E14 100%);
    border: 3px solid rgba(56, 232, 198, 0.36);
    box-shadow: 0 55px 120px rgba(0,0,0,0.85), 0 0 80px rgba(20,184,154,0.18), inset 0 1px 0 rgba(255,255,255,0.16);
    transform-style: preserve-3d; overflow: hidden; position: relative;
    font-family: 'Plus Jakarta Sans', sans-serif; color: #F5F7FA;
  }
  .gloss-sheen {
    position: absolute; inset: 0; pointer-events: none;
    background: linear-gradient(125deg, rgba(255,255,255,0.11) 0%, rgba(255,255,255,0.02) 34%, transparent 56%);
  }
</style>
</head>
<body>
<canvas id="c" width="${W}" height="${H}"></canvas>
<div id="stage3d"></div>
<canvas id="hud" width="${W}" height="${H}"></canvas>
<script>
const W = ${W}, H = ${H}, FPS = ${FPS};
const CFG = ${cfgJson};
const TIM = CFG.timings;
const SCENES = TIM.scenes || [];
const OUTRO_START = TIM.outro_start || 0;
const CUES = TIM.word_cues || [];
const HAS_VO = Boolean(TIM.has_vo);
const MS = CFG.ms;
const PLAYLIST = CFG.playlist || [];

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const hudCanvas = document.getElementById('hud');
const hctx = hudCanvas.getContext('2d');
const stage3d = document.getElementById('stage3d');

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeOutExpo = (x) => { const t = clamp(x); return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); };
const easeInOutQuart = (x) => { const t = clamp(x); return t < 0.5 ? 8*t*t*t*t : 1 - Math.pow(-2*t+2, 4)/2; };
const easeOutBack = (x) => { const t = clamp(x), c1 = 1.42, c3 = c1 + 1; return 1 + c3*Math.pow(t-1,3) + c1*Math.pow(t-1,2); };

const EMERALD = '#14C8A8';
const CYAN = '#38E8C6';
const DEEP_TEAL = '#096A66';
const BRASS = '#E5B869';
const INDIGO = '#5D7BFF';
const VIOLET = '#8A63F8';
const CRIMSON = '#FF4D5E';
const IVORY = '#F7F4EE';
const ALABASTER = '#F4EFE6';

function loadImg(src) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(im);
    im.src = src;
  });
}

let IMG_LOGO_B, IMG_LOGO_W;
const C1_FRAMES = [], C2_FRAMES = [];

async function initAssets() {
  const jobs = [
    document.fonts.ready,
    loadImg('/assets/logo_black_on_white.png').then((im) => (IMG_LOGO_B = im)),
    loadImg('/olven/logo_white_alpha.png').then((im) => (IMG_LOGO_W = im)),
  ];
  if (!CFG.outro_only) {
    for (let i = 1; i <= 92; i++) {
      const pad = String(i).padStart(4, '0');
      jobs.push(loadImg('/frames/c1/f_' + pad + '.jpg').then((im) => { C1_FRAMES[i - 1] = im; }));
      jobs.push(loadImg('/frames/c2/f_' + pad + '.jpg').then((im) => { C2_FRAMES[i - 1] = im; }));
    }
  }
  await Promise.all(jobs);
  window.__STAGE_READY__ = true;
}
initAssets();

function rrect(c, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + h, rr);
  c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

function fitFont(c, text, maxPx, maxW, family, weight = '800', style = 'normal', minPx = 30) {
  let sz = maxPx;
  while (sz > minPx) {
    c.font = style + ' ' + weight + ' ' + sz + 'px ' + family;
    if (c.measureText(String(text || '')).width <= maxW) break;
    sz -= 3;
  }
  return { sz, font: style + ' ' + weight + ' ' + sz + 'px ' + family };
}

function drawStudioDarkBg(c, glowX, glowY, glowCol, baseTop = '#060A10', baseBot = '#0A1219') {
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, baseTop);
  bg.addColorStop(1, baseBot);
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  const rg = c.createRadialGradient(glowX, glowY, 40, glowX, glowY, 720);
  rg.addColorStop(0, glowCol);
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = rg;
  c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,0.030)';
  for (let y = 80; y < H; y += 64) {
    for (let x = 60; x < W; x += 64) c.fillRect(x, y, 2, 2);
  }
}

function drawStudioWhiteBg(c) {
  const bg = c.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#FAFBFC');
  bg.addColorStop(1, '#EEF2F6');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(15,23,42,0.042)';
  c.lineWidth = 1;
  for (let x = 0; x <= W; x += 72) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let y = 0; y <= H; y += 72) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
}

function drawSceneCaption(c, text, y, col, prog, italic = false, maxPx = 60) {
  const p = easeOutExpo(prog);
  if (p <= 0.01) return;
  c.save();
  const fam = italic ? '"Instrument Serif", Georgia, serif' : '"Plus Jakarta Sans", sans-serif';
  const f = fitFont(c, text, maxPx, W - 120, fam, italic ? '400' : '800', italic ? 'italic' : 'normal', 36);
  c.font = f.font;
  c.globalAlpha = clamp(p * 1.4);
  c.fillStyle = col;
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.fillText(String(text || ''), W / 2, y + lerp(32, 0, p));
  c.restore();
}

function drawHookTitle(c, l1, l2, isLight, prog) {
  const p = easeOutExpo(clamp(0.55 + clamp(prog) * 0.45));
  const f1 = fitFont(c, l1, 88, W - 110, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 52);
  const f2 = fitFont(c, l2, 104, W - 110, '"Instrument Serif", Georgia, serif', '400', 'italic', 58);
  c.save();
  c.globalAlpha = clamp(0.85 + p * 0.15);
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  if (!isLight) { c.shadowColor = 'rgba(0,0,0,0.72)'; c.shadowBlur = 24; c.shadowOffsetY = 6; }
  c.font = f1.font;
  c.fillStyle = isLight ? '#0B0B0E' : IVORY;
  c.fillText(l1, W / 2, 265 + lerp(16, 0, p));
  c.font = f2.font;
  c.fillStyle = isLight ? DEEP_TEAL : BRASS;
  c.fillText(l2, W / 2, 372 + lerp(18, 0, p));
  c.restore();
}

function drawVectorCloudMini(c, x, y, sc, fillCol, strokeCol) {
  c.save();
  c.translate(x, y); c.scale(sc, sc);
  c.beginPath();
  c.moveTo(-22, 10); c.bezierCurveTo(-34, 10, -34, -6, -20, -9);
  c.bezierCurveTo(-20, -24, 0, -28, 10, -14); c.bezierCurveTo(28, -16, 34, 10, 18, 10);
  c.closePath();
  if (fillCol) { c.fillStyle = fillCol; c.fill(); }
  if (strokeCol) { c.strokeStyle = strokeCol; c.lineWidth = 3.2; c.stroke(); }
  c.restore();
}

function drawGear(c, cx, cy, outerR, innerR, teeth, angle, fillStyle, strokeStyle, shadowCol, iconFn = null) {
  c.save();
  c.translate(cx, cy);
  c.rotate(angle);
  if (shadowCol) { c.shadowColor = shadowCol; c.shadowBlur = 42; c.shadowOffsetY = 16; }
  c.beginPath();
  const step = (Math.PI * 2) / teeth;
  const rIn = outerR * 0.84;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    if (i === 0) c.moveTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    else c.lineTo(Math.cos(a0) * rIn, Math.sin(a0) * rIn);
    c.lineTo(Math.cos(a0 + step * 0.22) * rIn, Math.sin(a0 + step * 0.22) * rIn);
    c.lineTo(Math.cos(a0 + step * 0.34) * outerR, Math.sin(a0 + step * 0.34) * outerR);
    c.lineTo(Math.cos(a0 + step * 0.66) * outerR, Math.sin(a0 + step * 0.66) * outerR);
    c.lineTo(Math.cos(a0 + step * 0.78) * rIn, Math.sin(a0 + step * 0.78) * rIn);
  }
  c.closePath();
  c.fillStyle = fillStyle;
  c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  if (strokeStyle) { c.strokeStyle = strokeStyle; c.lineWidth = 3; c.stroke(); }
  c.beginPath(); c.arc(0, 0, innerR, 0, Math.PI * 2);
  c.fillStyle = strokeStyle ? 'rgba(6,10,16,0.55)' : 'rgba(9,106,102,0.08)';
  c.fill();
  if (strokeStyle) { c.strokeStyle = strokeStyle; c.lineWidth = 2.5; c.stroke(); }
  if (iconFn) { c.rotate(-angle); iconFn(c); }
  c.restore();
}

function drawAlertCloud(c, cx, cy, sc, alertPulse) {
  c.save();
  c.translate(cx, cy); c.scale(sc, sc);
  c.beginPath();
  c.moveTo(-78, 32); c.bezierCurveTo(-110, 32, -116, -12, -82, -22);
  c.bezierCurveTo(-84, -62, -32, -82, 4, -56); c.bezierCurveTo(28, -82, 82, -62, 78, -22);
  c.bezierCurveTo(114, -14, 112, 32, 78, 32); c.closePath();
  const cg = c.createRadialGradient(0, -10, 10, 0, 0, 120);
  cg.addColorStop(0, 'rgba(255,77,94,' + (0.20 + 0.14 * alertPulse).toFixed(3) + ')');
  cg.addColorStop(1, 'rgba(20,200,168,0.06)');
  c.fillStyle = cg; c.fill();
  c.strokeStyle = 'rgba(56,232,198,0.62)'; c.lineWidth = 3.2; c.setLineDash([7, 7]); c.stroke(); c.setLineDash([]);
  c.shadowColor = CRIMSON; c.shadowBlur = 18 + 14 * alertPulse;
  c.strokeStyle = CRIMSON; c.fillStyle = 'rgba(255,77,94,' + (0.16 + 0.16 * alertPulse).toFixed(3) + ')';
  c.lineWidth = 3.5; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(0, -30); c.lineTo(28, 18); c.lineTo(-28, 18); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = '#FFE4E8'; c.fillRect(-2.5, -14, 5, 16);
  c.beginPath(); c.arc(0, 10, 3.2, 0, Math.PI * 2); c.fill();
  c.restore();
}

function drawIsoCylinderStack(c, cx, cy, rx, ry, discH, layers, pulse, isError = false) {
  c.save();
  const sg = c.createRadialGradient(cx, cy + 44, 6, cx, cy + 44, rx * 1.45);
  sg.addColorStop(0, isError ? 'rgba(255,77,94,0.34)' : 'rgba(20,200,168,0.34)');
  sg.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = sg;
  c.beginPath(); c.ellipse(cx, cy + 44, rx * 1.45, ry * 1.45, 0, 0, Math.PI * 2); c.fill();
  for (let i = 0; i < layers; i++) {
    const ly = cy - i * (discH + 10);
    const sideG = c.createLinearGradient(cx - rx, ly, cx + rx, ly);
    if (isError && i === layers - 1) {
      sideG.addColorStop(0, '#5A1622'); sideG.addColorStop(0.45, '#B82C42'); sideG.addColorStop(1, '#360B14');
    } else {
      sideG.addColorStop(0, '#0B3E3B'); sideG.addColorStop(0.42, '#1AA892'); sideG.addColorStop(1, '#072726');
    }
    c.beginPath();
    c.ellipse(cx, ly + discH, rx, ry, 0, 0, Math.PI);
    c.lineTo(cx - rx, ly);
    c.ellipse(cx, ly, rx, ry, 0, Math.PI, 0, true);
    c.closePath(); c.fillStyle = sideG; c.fill();
    const topG = c.createLinearGradient(cx - rx, ly - ry, cx + rx, ly + ry);
    if (isError && i === layers - 1) { topG.addColorStop(0, '#FF7A88'); topG.addColorStop(1, '#D6324A'); }
    else { topG.addColorStop(0, '#6AF7DE'); topG.addColorStop(1, '#128E7D'); }
    c.beginPath(); c.ellipse(cx, ly, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = topG; c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 2; c.stroke();
    if (i === layers - 1) {
      c.strokeStyle = 'rgba(255,255,255,' + (0.35 + 0.40 * pulse).toFixed(3) + ')';
      c.lineWidth = 2.5;
      c.beginPath(); c.ellipse(cx, ly, rx * 0.58, ry * 0.58, 0, 0, Math.PI * 2); c.stroke();
    }
  }
  c.restore();
}

function drawIsoPrism(c, cx, baseY, halfW, halfD, height, topCol, leftCol, rightCol) {
  if (height <= 2) return;
  const topY = baseY - height;
  c.save();
  c.shadowColor = topCol; c.shadowBlur = 26;
  c.beginPath(); c.moveTo(cx, baseY + halfD); c.lineTo(cx - halfW, baseY); c.lineTo(cx - halfW, topY); c.lineTo(cx, topY + halfD); c.closePath();
  c.fillStyle = leftCol; c.fill();
  c.beginPath(); c.moveTo(cx, baseY + halfD); c.lineTo(cx + halfW, baseY); c.lineTo(cx + halfW, topY); c.lineTo(cx, topY + halfD); c.closePath();
  c.fillStyle = rightCol; c.fill();
  c.beginPath(); c.moveTo(cx, topY - halfD); c.lineTo(cx + halfW, topY); c.lineTo(cx, topY + halfD); c.lineTo(cx - halfW, topY); c.closePath();
  c.fillStyle = topCol; c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.52)'; c.lineWidth = 2; c.stroke();
  c.restore();
}

function drawGlassOrb(c, x, y, r, col1, col2) {
  c.save();
  c.shadowColor = col1; c.shadowBlur = 28;
  const g = c.createRadialGradient(x - r * 0.32, y - r * 0.34, r * 0.08, x, y, r);
  g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.28, col1); g.addColorStop(1, col2);
  c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
  c.restore();
}

function drawPointer(c, x, y, clickRip = 0) {
  c.save();
  if (clickRip > 0 && clickRip < 1) {
    c.strokeStyle = 'rgba(20,200,168,' + ((1 - clickRip) * 0.9).toFixed(3) + ')';
    c.lineWidth = 4; c.beginPath(); c.arc(x, y, 10 + clickRip * 58, 0, Math.PI * 2); c.stroke();
  }
  c.translate(x, y);
  c.shadowColor = 'rgba(0,0,0,0.42)'; c.shadowBlur = 12;
  c.fillStyle = '#FFFFFF'; c.strokeStyle = '#0A0D12'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 42); c.lineTo(12, 31); c.lineTo(22, 49);
  c.lineTo(30, 45); c.lineTo(20, 27); c.lineTo(34, 26); c.closePath(); c.fill(); c.stroke();
  c.restore();
}

function escHtml(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ============================================================================
// CSS 3D PERSPECTIVE-TILTED GLOSSY UI SCENES (DASHBOARD / TOPOLOGY / PRODUCTS!)
// ============================================================================
let last3d = '';
function update3dStage(mode, lt, dur, isOpener = false) {
  if (!mode) {
    if (last3d !== '') { stage3d.style.display = 'none'; stage3d.innerHTML = ''; last3d = ''; }
    return;
  }
  stage3d.style.display = 'flex';
  const p = clamp(lt / Math.max(0.5, dur));

  if (mode === 'tilted_3d_dashboard') {
    const rx = lerp(19, 10, easeOutCubic(p));
    const ry = lerp(-20, -6, easeInOutQuart(p));
    const rz = lerp(5, 1.2, easeOutCubic(p));
    const sc = lerp(0.76, 0.90, easeOutCubic(p));
    const tx = lerp(24, -18, easeInOutQuart(p));
    const ty = (isOpener ? 115 : 15) + lerp(18, -14, easeOutCubic(p));
    const d1 = Math.round(lerp(18, 78, easeOutCubic(clamp((lt - 0.12) / 1.3))));
    const d2 = Math.round(lerp(12, 94, easeOutCubic(clamp((lt - 0.28) / 1.3))));
    const drawOff = Math.round(620 * (1 - easeOutCubic(clamp((lt - 0.15) / 1.5))));
    const activeTab = lt > dur * 0.45 ? 1 : 0;
    const curX = lerp(245, 130, easeInOutQuart(clamp((lt - 0.3) / 0.75)));
    const curY = lerp(490, 236, easeInOutQuart(clamp((lt - 0.3) / 0.75)));

    stage3d.innerHTML =
      '<div class="tilted-tablet" style="transform:translate3d(' + tx + 'px,' + ty + 'px,0) scale(' + sc + ') rotateX(' + rx + 'deg) rotateY(' + ry + 'deg) rotateZ(' + rz + 'deg);">' +
        '<div style="display:flex;height:100%;">' +
          '<div style="width:220px;background:rgba(255,255,255,0.03);border-right:1px solid rgba(255,255,255,0.08);padding:26px 18px;display:flex;flex-direction:column;gap:12px;">' +
            '<div style="display:flex;align-items:center;gap:10px;margin-bottom:18px;"><div style="width:14px;height:14px;border-radius:50%;background:#14C8A8;box-shadow:0 0 14px #14C8A8;"></div><span style="font-family:IBM Plex Mono,monospace;font-size:16px;font-weight:700;color:#E5B869;">OLVEN CORE</span></div>' +
            ['Overview','Live Traces','API Mesh','Cloud Sync','Audit Log'].map((lbl, idx) =>
              '<div style="padding:13px 15px;border-radius:14px;font-size:17px;font-weight:700;background:' + (idx===activeTab?'rgba(20,200,168,0.18)':'transparent') + ';border:1px solid ' + (idx===activeTab?'#14C8A8':'transparent') + ';color:' + (idx===activeTab?'#6FF7DF':'#8B98A6') + ';">' + lbl + '</div>'
            ).join('') +
          '</div>' +
          '<div style="flex:1;padding:26px 30px;display:flex;flex-direction:column;gap:20px;">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;">' +
              '<div style="font-size:25px;font-weight:800;">' + escHtml(MS.dashboard_title) + '</div>' +
              '<div style="padding:7px 16px;border-radius:99px;background:rgba(20,200,168,0.16);color:#5CF3D8;font-family:IBM Plex Mono,monospace;font-size:14px;font-weight:700;">● LIVE HEALTHY</div>' +
            '</div>' +
            '<div style="display:grid;grid-template-columns:1fr 1fr 1.3fr;gap:16px;height:224px;">' +
              '<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.09);border-radius:20px;padding:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;">' +
                '<svg width="128" height="128" viewBox="0 0 120 120"><circle cx="60" cy="60" r="46" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="14"/><circle cx="60" cy="60" r="46" fill="none" stroke="#14C8A8" stroke-width="14" stroke-dasharray="' + (d1*2.89) + ' 290" stroke-linecap="round" transform="rotate(-90 60 60)"/><circle cx="60" cy="60" r="46" fill="none" stroke="#E5B869" stroke-width="14" stroke-dasharray="48 290" stroke-dashoffset="-' + (d1*2.89+6) + '" stroke-linecap="round" transform="rotate(-90 60 60)"/></svg>' +
                '<span style="font-family:IBM Plex Mono,monospace;font-size:13px;color:#9BA8B4;">SYNC INTEGRITY</span>' +
              '</div>' +
              '<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.09);border-radius:20px;padding:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;">' +
                '<svg width="128" height="128" viewBox="0 0 120 120"><circle cx="60" cy="60" r="46" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="14"/><circle cx="60" cy="60" r="46" fill="none" stroke="#5D7BFF" stroke-width="14" stroke-dasharray="' + (d2*2.89) + ' 290" stroke-linecap="round" transform="rotate(-90 60 60)"/></svg>' +
                '<span style="font-family:IBM Plex Mono,monospace;font-size:13px;color:#9BA8B4;">CLOUD STABILITY</span>' +
              '</div>' +
              '<div style="background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.09);border-radius:20px;padding:16px;display:flex;flex-direction:column;justify-content:space-between;">' +
                '<span style="font-family:IBM Plex Mono,monospace;font-size:13px;color:#E5B869;">LIVE THROUGHPUT</span>' +
                '<div style="display:flex;align-items:flex-end;gap:9px;height:130px;">' +
                  [44,68,52,86,74,95,88,98].map((h,i) => {
                    const hh = Math.round(h * easeOutCubic(clamp((lt - i*0.07)/0.65)));
                    return '<div style="flex:1;height:' + hh + '%;border-radius:7px 7px 3px 3px;background:linear-gradient(180deg,' + (i>5?'#E5B869':'#38E8C6') + ',rgba(20,200,168,0.22));"></div>';
                  }).join('') +
                '</div>' +
              '</div>' +
            '</div>' +
            '<div style="flex:1;background:rgba(255,255,255,0.035);border:1px solid rgba(255,255,255,0.09);border-radius:22px;padding:20px;">' +
              '<div style="font-family:IBM Plex Mono,monospace;font-size:13px;color:#5CF3D8;margin-bottom:8px;">REAL-TIME STREAM · ACTIVE</div>' +
              '<svg width="800" height="250" viewBox="0 0 840 270"><defs><linearGradient id="ag1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#14C8A8" stop-opacity="0.42"/><stop offset="100%" stop-color="#14C8A8" stop-opacity="0"/></linearGradient></defs>' +
              '<path d="M 10 220 C 120 205, 190 150, 290 162 C 390 174, 460 88, 570 98 C 680 108, 740 42, 825 32 L 825 255 L 10 255 Z" fill="url(#ag1)" opacity="' + easeOutCubic(clamp(lt/1.0)) + '"/>' +
              '<path d="M 10 220 C 120 205, 190 150, 290 162 C 390 174, 460 88, 570 98 C 680 108, 740 42, 825 32" fill="none" stroke="#38E8C6" stroke-width="5" stroke-linecap="round" stroke-dasharray="620" stroke-dashoffset="' + drawOff + '"/>' +
              '<path d="M 10 238 C 140 225, 250 205, 360 190 C 480 172, 620 142, 825 110" fill="none" stroke="#E5B869" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="620" stroke-dashoffset="' + drawOff + '" opacity="0.82"/></svg>' +
            '</div>' +
          '</div>' +
          '<svg width="38" height="50" viewBox="0 0 40 52" style="position:absolute;left:' + curX + 'px;top:' + curY + 'px;filter:drop-shadow(0 6px 12px rgba(0,0,0,0.65));"><path d="M2 2 L2 40 L12 30 L21 47 L28 43 L19 26 L33 25 Z" fill="#FFF" stroke="#080B10" stroke-width="2.5"/></svg>' +
        '</div><div class="gloss-sheen"></div></div>';
  } else if (mode === 'tilted_3d_topology') {
    const rx = lerp(17, 9, easeOutCubic(p));
    const ry = lerp(16, 4, easeInOutQuart(p));
    const sc = lerp(0.78, 0.91, easeOutCubic(p));
    const nodes = MS.topology_nodes || ['WEB', 'MOBILE', 'CORE DB', 'WEBHOOKS', 'CLOUD', 'AI'];
    const coords = [
      { x: 160, y: 560 }, { x: 340, y: 635 }, { x: 540, y: 660 },
      { x: 750, y: 620 }, { x: 930, y: 525 }, { x: 950, y: 300 },
    ];
    const svgEdges = coords.map((ep, i) => {
      const epP = easeOutCubic(clamp((lt - 0.08 - i * 0.11) / 0.55));
      const cx1 = 440, cy1 = 220;
      const pathD = 'M ' + cx1 + ' ' + cy1 + ' C ' + cx1 + ' ' + ((cy1+ep.y)/2) + ', ' + ep.x + ' ' + ((cy1+ep.y)/2) + ', ' + ep.x + ' ' + ep.y;
      const dotT = (lt * 0.9 + i * 0.17) % 1;
      const dx = lerp(cx1, ep.x, dotT), dy = lerp(cy1, ep.y, dotT);
      return '<path d="' + pathD + '" fill="none" stroke="rgba(56,232,198,0.58)" stroke-width="3" stroke-dasharray="750" stroke-dashoffset="' + Math.round(750*(1-epP)) + '"/>' +
        '<circle cx="' + dx + '" cy="' + dy + '" r="6" fill="#E5B869" opacity="' + epP + '"/>' +
        '<g opacity="' + epP + '"><circle cx="' + ep.x + '" cy="' + ep.y + '" r="14" fill="#0B1419" stroke="#38E8C6" stroke-width="3"/><circle cx="' + ep.x + '" cy="' + ep.y + '" r="5" fill="#6FF7DF"/>' +
        '<text x="' + ep.x + '" y="' + (ep.y + 38) + '" fill="#D6E4E2" font-family="IBM Plex Mono" font-size="16" font-weight="700" text-anchor="middle">' + escHtml(String(nodes[i] || '').toUpperCase().slice(0, 16)) + '</text></g>';
    }).join('');
    stage3d.innerHTML =
      '<div class="tilted-tablet" style="transform:scale(' + sc + ') rotateX(' + rx + 'deg) rotateY(' + ry + 'deg);">' +
        '<svg width="1120" height="780" viewBox="0 0 1120 780">' + svgEdges +
        '<circle cx="440" cy="220" r="62" fill="rgba(20,200,168,0.16)" stroke="#38E8C6" stroke-width="3"/><circle cx="440" cy="220" r="36" fill="#14C8A8"/>' +
        '<text x="440" y="227" fill="#061210" font-family="Plus Jakarta Sans" font-size="22" font-weight="800" text-anchor="middle">OV</text>' +
        '<text x="440" y="132" fill="#E5B869" font-family="IBM Plex Mono" font-size="18" font-weight="700" text-anchor="middle">UNIFIED ARCHITECTURE MESH</text>' +
        '</svg><div class="gloss-sheen"></div></div>';
  } else if (mode === 'product_3d_sweep' || mode === 'product_3d_skuvo' || mode === 'product_3d_edict') {
    const rx = lerp(14, 5, easeOutCubic(p));
    const ry = lerp(-15, 11, easeInOutQuart(p));
    const sc = lerp(0.84, 0.96, easeOutCubic(p));
    const isEdict = mode === 'product_3d_edict' || (mode === 'product_3d_sweep' && MS.portfolio_feature === 'edict');
    const src = isEdict ? '/olven/edict_clean.png' : '/olven/skuvo_clean.png';
    const badge = isEdict ? 'EDICT · VOICE AI IN UNDER 2S' : 'SKUVO · MULTI-TENANT B2B LEDGER';
    const bCol = isEdict ? '#38E8C6' : '#E5B869';
    stage3d.innerHTML =
      '<div class="tilted-tablet" style="width:980px;height:740px;transform:scale(' + sc + ') rotateX(' + rx + 'deg) rotateY(' + ry + 'deg);border-color:' + bCol + ';">' +
        '<img src="' + src + '" style="width:100%;height:100%;object-fit:cover;object-position:center;" />' +
        '<div style="position:absolute;bottom:22px;left:26px;padding:11px 22px;border-radius:99px;background:rgba(8,10,14,0.88);border:1.5px solid ' + bCol + ';font-family:IBM Plex Mono,monospace;font-size:17px;font-weight:700;color:' + bCol + ';">' + badge + '</div>' +
        '<div class="gloss-sheen"></div></div>';
  } else if (mode === 'spatial_web_flash') {
    const builds = [
      { img: '/olven/aphelion_clean.png', lbl: 'APHELION · REAL-TIME GPU WEB', col: '#E5B869' },
      { img: '/olven/caustic.png',        lbl: 'CAUSTIC · SPATIAL OPTICS',      col: '#38E8C6' },
      { img: '/olven/solstice_clean.png', lbl: 'SOLSTICE · 4-PASS LIGHT ENGINE',col: '#E5B869' },
      { img: '/olven/claremont.png',      lbl: 'THE CLAREMONT · EDITORIAL WEB', col: '#F7F4EE' },
    ];
    const idx = Math.min(3, Math.floor(p * 4));
    const subP = (p * 4) - idx;
    const b = builds[idx];
    const sc = lerp(0.92, 1.04, easeOutCubic(subP));
    const ry = idx % 2 === 0 ? lerp(-10, 6, subP) : lerp(10, -6, subP);
    stage3d.innerHTML =
      '<div class="tilted-tablet" style="width:980px;height:760px;transform:scale(' + sc + ') rotateX(8deg) rotateY(' + ry + 'deg);border-color:' + b.col + ';">' +
        '<img src="' + b.img + '" style="width:100%;height:100%;object-fit:cover;object-position:center;" />' +
        '<div style="position:absolute;bottom:22px;left:26px;padding:11px 22px;border-radius:99px;background:rgba(8,10,14,0.88);border:1.5px solid ' + b.col + ';font-family:IBM Plex Mono,monospace;font-size:17px;font-weight:700;color:' + b.col + ';">' + b.lbl + '</div>' +
        '<div class="gloss-sheen"></div></div>';
  }
  last3d = mode;
}

// ============================================================================
// SIGNATURE LOCKED 2.50s OV OLVENTECH PURE WHITE LIQUID SWASH OUTRO!
// ============================================================================
const CIRCLE_PTS = Array.from({ length: 128 }, (_, i) => {
  const a = (i / 128) * Math.PI * 2;
  return [Math.cos(a) * 152, Math.sin(a) * 152];
});
const INF_PTS = Array.from({ length: 128 }, (_, i) => {
  const a = (i / 128) * Math.PI * 2;
  const d = 1 + Math.sin(a) * Math.sin(a);
  return [(240 * Math.cos(a)) / d, ((150 * Math.sin(a) * Math.cos(a)) / d) * 1.9];
});

function drawOutro(c, t) {
  const ot = t - OUTRO_START;
  if (ot < 0) return;
  const swP = easeInOutQuart(clamp(ot / 0.42));
  const frontY = lerp(H + 340, -340, swP);
  c.save();
  c.beginPath();
  c.moveTo(0, H + 40);
  c.lineTo(0, frontY + 140);
  c.bezierCurveTo(W * 0.32, frontY - 190, W * 0.68, frontY + 230, W, frontY - 120);
  c.lineTo(W, H + 40);
  c.closePath();
  c.fillStyle = '#FFFFFF';
  c.fill();
  c.restore();

  const lt = ot - 0.04;
  if (lt <= 0) return;
  const cx = W / 2, cy = H * 0.44;
  if (lt >= 0.20) {
    c.save();
    for (let k = 1; k <= 3; k++) {
      const rp = easeOutCubic(clamp((lt - 0.20 - k * 0.08) / 0.55));
      if (rp <= 0.01) continue;
      const r = (210 + k * 78) * rp * (1 + 0.024 * Math.sin(t * 2.8 - k * 0.6));
      c.strokeStyle = 'rgba(0,0,0,' + (0.085 - k * 0.022).toFixed(3) + ')';
      c.lineWidth = 1.6;
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
  }
  const loopFade = 1 - clamp((lt - 0.50) / 0.26);
  if (loopFade > 0.01 && swP > 0.45) {
    const mp = easeOutCubic(clamp(lt / 0.55));
    c.save();
    c.translate(cx, cy);
    c.globalAlpha = loopFade * clamp((swP - 0.45) / 0.35);
    c.strokeStyle = '#000000'; c.lineWidth = 18; c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < CIRCLE_PTS.length; i++) {
      const px = lerp(CIRCLE_PTS[i][0], INF_PTS[i][0], mp);
      const py = lerp(CIRCLE_PTS[i][1], INF_PTS[i][1], mp);
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath(); c.stroke();
    c.restore();
  }
  if (lt >= 0.48 && IMG_LOGO_B && IMG_LOGO_B.naturalWidth > 0) {
    const logoIn = easeOutCubic(clamp((lt - 0.48) / 0.36));
    const tw = 660, th = tw * (IMG_LOGO_B.naturalHeight / IMG_LOGO_B.naturalWidth);
    const sc = lerp(0.92, 1.0, logoIn) * (1 + 0.02 * Math.sin(t * 2.6));
    c.save(); c.globalAlpha = logoIn; c.translate(cx, cy); c.scale(sc, sc);
    c.drawImage(IMG_LOGO_B, -tw / 2, -th / 2, tw, th); c.restore();
  }
  if (lt >= 0.76) {
    drawSceneCaption(c, "Engineered for what's next.", 1320, '#0B0B0E', (lt - 0.76) / 0.34, false, 58);
  }
  if (lt >= 1.04) {
    const ctaIn = easeOutCubic(clamp((lt - 1.04) / 0.32));
    const dy = 1445, dotX = cx - 156;
    c.save(); c.globalAlpha = ctaIn;
    c.fillStyle = 'rgba(9,106,102,0.22)';
    c.beginPath(); c.arc(dotX, dy - 10, 16 * (1 + 0.3 * Math.abs(Math.sin(t * 3.8))), 0, Math.PI * 2); c.fill();
    c.fillStyle = DEEP_TEAL;
    c.beginPath(); c.arc(dotX, dy - 10, 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2B2B30'; c.font = '600 36px "IBM Plex Mono", monospace';
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillText('olventech.com', dotX + 30, dy);
    c.restore();
  }
}

// ============================================================================
// WORD-SYNCED SHORTS SUBTITLES (ON TOP HUD CANVAS SO NEVER OBSCURED BY 3D!)
// ============================================================================
function drawHudSubtitles(c, t, isLight) {
  if (!HAS_VO || t >= OUTRO_START - 0.10) return;
  let active = null;
  for (let i = 0; i < CUES.length; i++) {
    if (t >= CUES[i].start && t <= CUES[i].end) { active = CUES[i]; break; }
  }
  if (!active || !active.words || !active.words.length) return;
  const font = '800 44px "Plus Jakarta Sans", sans-serif';
  c.save();
  c.font = font;
  const spW = c.measureText(' ').width;
  const ws = active.words.map((w) => c.measureText(w.word).width);
  const totW = ws.reduce((a, b) => a + b, 0) + spW * Math.max(0, active.words.length - 1);
  const pw = Math.min(W - 96, totW + 76), ph = 86, py = 1670;
  c.fillStyle = isLight ? 'rgba(11,13,18,0.92)' : 'rgba(9,11,16,0.86)';
  rrect(c, (W - pw) / 2, py - ph / 2, pw, ph, 22); c.fill();
  c.strokeStyle = isLight ? 'rgba(20,200,168,0.45)' : 'rgba(229,184,105,0.38)';
  c.lineWidth = 2; c.stroke();
  let cx = (W - totW) / 2;
  c.textAlign = 'left'; c.textBaseline = 'middle';
  active.words.forEach((w, idx) => {
    const spoken = t >= w.start && t <= w.end + 0.08;
    c.fillStyle = spoken ? (isLight ? '#4EE8CE' : BRASS) : IVORY;
    c.fillText(w.word, cx, py + 2);
    cx += ws[idx] + spW;
  });
  c.restore();
}

// ============================================================================
// MAIN FRAME DISPATCHER (10 DYNAMIC WHAT-A-STORY SCENES + LOCKED 2.50s OUTRO!)
// ============================================================================
window.renderFrame = function(frameIdx) {
  const t = frameIdx / FPS;
  hctx.clearRect(0, 0, W, H);

  if (CFG.outro_only) {
    update3dStage('', 0, 1);
    drawStudioDarkBg(ctx, W / 2, H * 0.48, 'rgba(229,184,105,0.14)', '#06080D', '#0B1018');
    drawOutro(ctx, t);
    return;
  }

  if (t >= OUTRO_START) {
    update3dStage('', 0, 1);
    drawStudioDarkBg(ctx, W / 2, H * 0.48, 'rgba(229,184,105,0.14)', '#06080D', '#0B1018');
    drawOutro(ctx, t);
    return;
  }

  let sIdx = SCENES.length - 1;
  for (let i = 0; i < SCENES.length; i++) {
    if (t < SCENES[i].end) { sIdx = i; break; }
  }
  const sc = SCENES[sIdx] || { start: 0, end: 2.5, dur: 2.5 };
  const lt = Math.max(0, t - sc.start);
  const dur = Math.max(0.5, sc.dur);
  const kind = PLAYLIST[sIdx] || 'white_hub_snap';
  const isOpener = sIdx === 0;
  let isLight = false;
  let mode3d = '';
  const capY = HAS_VO ? 1515 : 1560;

  if (kind === 'white_hub_snap') {
    isLight = true;
    drawStudioWhiteBg(ctx);
    const cx = W / 2, cy = isOpener ? 960 : 880;
    const converge = easeInOutQuart(clamp((lt - 0.55) / Math.max(0.6, dur * 0.48)));
    const tileLbls = MS.hub_tiles || ['ERP','CLOUD','API','MAIL','CRM','DOCS','OPS','DEV'];
    const palette = ['#10B981','#3B82F6','#F59E0B','#EC4899','#8B5CF6','#EF4444','#06B6D4','#096A66'];
    const syms = ['⊞','CLOUD','⚡','✉','◈','▤','◉','⌘'];
    for (let i = 0; i < 8; i++) {
      const ang = -2.6 + i * (Math.PI * 2 / 8) + lt * 0.28;
      const dist = lerp(395, 178, converge);
      const tx = cx + Math.cos(ang) * dist;
      const ty = cy + Math.sin(ang) * dist * 1.04;
      ctx.strokeStyle = 'rgba(9,106,102,' + (0.14 + 0.34 * converge).toFixed(3) + ')';
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(tx, ty); ctx.stroke();
      const pop = easeOutBack(clamp((lt - i * 0.05) / 0.32));
      ctx.save(); ctx.translate(tx, ty); ctx.scale(pop, pop);
      ctx.shadowColor = 'rgba(15,23,42,0.13)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 12;
      ctx.fillStyle = '#FFFFFF'; rrect(ctx, -56, -56, 112, 112, 24); ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      if (syms[i] === 'CLOUD') {
        drawVectorCloudMini(ctx, 0, -6, 0.82, palette[i], null);
      } else {
        ctx.fillStyle = palette[i]; ctx.font = '800 40px "Plus Jakarta Sans", sans-serif';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(syms[i], 0, -10);
      }
      ctx.fillStyle = '#475569'; ctx.font = '700 16px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(tileLbls[i] || '').toUpperCase().slice(0, 6), 0, 32);
      ctx.restore();
    }
    const hubSc = easeOutBack(clamp(lt / 0.38)) * (1 + 0.07 * Math.sin(converge * Math.PI));
    ctx.save(); ctx.translate(cx, cy); ctx.scale(hubSc, hubSc);
    ctx.shadowColor = 'rgba(9,106,102,0.34)'; ctx.shadowBlur = 44; ctx.shadowOffsetY = 16;
    const hg = ctx.createLinearGradient(-90, -90, 90, 90);
    hg.addColorStop(0, '#0E8F89'); hg.addColorStop(1, '#074C49');
    ctx.fillStyle = hg; rrect(ctx, -92, -92, 184, 184, 40); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.fillStyle = '#FFFFFF'; ctx.font = '800 68px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('OV', 0, 4);
    ctx.restore();
    if (isOpener) drawHookTitle(ctx, MS.hook_l1, MS.hook_l2, true, lt / 0.34);
    else drawSceneCaption(ctx, MS.hub_caption, capY, '#0B0B0E', (lt - 0.25) / 0.36, false, 58);
    if (!isOpener && lt < 0.28) {
      const r = lerp(24, 1450, easeOutExpo(lt / 0.28));
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.arc(cx, cy, r, 0, Math.PI * 2, true);
      ctx.fillStyle = '#071118'; ctx.fill(); ctx.restore();
    }
  } else if (kind === 'white_gears') {
    isLight = true;
    drawStudioWhiteBg(ctx);
    const enter = easeOutBack(clamp(lt / 0.40));
    const spin = lt * 1.25;
    ctx.save(); ctx.translate(W/2, 900); ctx.scale(lerp(0.86, 1.0, enter), lerp(0.86, 1.0, enter)); ctx.translate(-W/2, -900);
    drawGear(ctx, 610, 840, 232, 102, 14, spin, '#FFFFFF', null, 'rgba(15,23,42,0.14)', (c) => {
      c.fillStyle = DEEP_TEAL; rrect(c, -62, -62, 124, 124, 28); c.fill();
      c.fillStyle = '#FFFFFF'; c.font = '800 50px "Plus Jakarta Sans", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('OV', 0, 3);
    });
    drawGear(ctx, 325, 1045, 158, 70, 10, -spin * 1.4 + 0.28, '#FFFFFF', null, 'rgba(15,23,42,0.13)', (c) => {
      c.fillStyle = '#E5B869'; c.beginPath(); c.arc(0, 0, 42, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#0B0B0E'; c.font = '800 36px "Plus Jakarta Sans", sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('⚡', 0, 3);
    });
    drawGear(ctx, 790, 1155, 128, 56, 8, -spin * 1.75 + 0.15, '#FFFFFF', null, 'rgba(15,23,42,0.12)', (c) => {
      c.fillStyle = '#0B0B0E'; c.beginPath(); c.arc(0, 0, 34, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#FFFFFF'; c.font = '700 28px "IBM Plex Mono", monospace';
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('{}', 0, 2);
    });
    ctx.restore();
    drawSceneCaption(ctx, MS.gears_caption, capY, '#0B0B0E', (lt - 0.22) / 0.36, false, 58);
  } else if (kind === 'live_prompt_ui') {
    isLight = true;
    drawStudioWhiteBg(ctx);
    const pop = easeOutExpo(clamp(lt / 0.34));
    const cy = 860;
    ctx.save(); ctx.globalAlpha = pop;
    ctx.shadowColor = 'rgba(15,23,42,0.13)'; ctx.shadowBlur = 44; ctx.shadowOffsetY = 18;
    ctx.fillStyle = '#FFFFFF'; rrect(ctx, 68, cy - 80, W - 136, 160, 30); ctx.fill();
    ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    ctx.strokeStyle = 'rgba(9,106,102,0.24)'; ctx.lineWidth = 2.5; ctx.stroke();

    const fullStr = MS.typed_prompt || 'Automate ERP, cloud & webhooks';
    const typedN = Math.floor(clamp((lt - 0.10) / Math.max(0.6, dur * 0.46)) * fullStr.length);
    const typed = fullStr.slice(0, typedN);
    const tf = fitFont(ctx, fullStr, 30, W - 465, '"Plus Jakarta Sans", sans-serif', '600', 'normal', 20);
    ctx.fillStyle = '#0F172A'; ctx.font = tf.font; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(typed + (Math.floor(lt * 4) % 2 === 0 && typedN < fullStr.length ? '|' : ''), 108, cy);

    const clickAt = dur * 0.62;
    const clicked = lt >= clickAt;
    const btnSc = clicked && lt < clickAt + 0.16 ? 0.94 : 1.0;
    ctx.save(); ctx.translate(W - 190, cy); ctx.scale(btnSc, btnSc);
    ctx.fillStyle = clicked ? EMERALD : DEEP_TEAL; rrect(ctx, -104, -42, 208, 84, 22); ctx.fill();
    ctx.fillStyle = '#FFFFFF'; ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(clicked ? '✓ Live' : 'Deploy', 0, 2);
    ctx.restore();

    const chipLbls = MS.prompt_chips || ['Custom Platform', 'Cloud DevOps', 'Live APIs'];
    const chipCols = [DEEP_TEAL, '#2563EB', '#B4651E'];
    const chipXs = [222, 540, 858];
    for (let i = 0; i < 3; i++) {
      const cp = easeOutBack(clamp((lt - (clicked ? clickAt + 0.04 : 99) - i * 0.07) / 0.28));
      if (cp <= 0.01) continue;
      ctx.save(); ctx.translate(chipXs[i], cy + 165); ctx.scale(cp, cp);
      ctx.shadowColor = 'rgba(15,23,42,0.11)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 10;
      ctx.fillStyle = '#FFFFFF'; rrect(ctx, -142, -36, 284, 72, 36); ctx.fill();
      ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
      const cf = fitFont(ctx, '● ' + chipLbls[i], 23, 250, '"Plus Jakarta Sans", sans-serif', '700', 'normal', 16);
      ctx.fillStyle = chipCols[i]; ctx.font = cf.font;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('● ' + String(chipLbls[i] || ''), 0, 2);
      ctx.restore();
    }
    const mv = easeInOutQuart(clamp((lt - dur * 0.28) / Math.max(0.4, dur * 0.32)));
    drawPointer(ctx, lerp(420, W - 175, mv), lerp(1180, cy + 10, mv), clicked ? clamp((lt - clickAt) / 0.45) : 0);
    ctx.restore();
  } else if (kind === 'alert_clouds') {
    drawStudioDarkBg(ctx, W / 2, H * 0.46, 'rgba(255,77,94,0.17)', '#060A10', '#091018');
    const clouds = [
      { x: 280, y: 600, s: 1.05, ph: 0.0 }, { x: 800, y: 550, s: 0.96, ph: 1.1 },
      { x: 540, y: 900, s: 1.38, ph: 2.2 }, { x: 270, y: 1200, s: 1.00, ph: 3.3 },
      { x: 810, y: 1165, s: 1.08, ph: 4.4 },
    ];
    ctx.save(); ctx.strokeStyle = 'rgba(255,77,94,0.30)'; ctx.lineWidth = 2.5; ctx.setLineDash([10, 12]);
    ctx.lineDashOffset = -lt * 75;
    clouds.forEach((cl, i) => { if (i !== 2) { ctx.beginPath(); ctx.moveTo(cl.x, cl.y); ctx.lineTo(540, 900); ctx.stroke(); } });
    ctx.restore();
    clouds.forEach((cl, i) => {
      const pop = easeOutBack(clamp((lt - i * 0.10) / 0.36));
      drawAlertCloud(ctx, cl.x, cl.y + Math.sin(lt * 3.0 + cl.ph) * 14, cl.s * pop, 0.5 + 0.5 * Math.sin(lt * 8.0 + cl.ph));
    });
    drawSceneCaption(ctx, MS.problem_caption, capY, '#FF8C97', (lt - 0.25) / 0.36, false, 58);
  } else if (kind === 'iso_databases') {
    drawStudioDarkBg(ctx, W / 2, H * 0.46, 'rgba(20,200,168,0.20)', '#050911', '#08151C');
    ctx.save(); ctx.strokeStyle = 'rgba(56,232,198,0.08)'; ctx.lineWidth = 1.5;
    for (let i = -6; i <= 6; i++) {
      ctx.beginPath(); ctx.moveTo(W/2 + i*110 - 600, 1140 + i*55 - 300); ctx.lineTo(W/2 + i*110 + 600, 1140 + i*55 + 300); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(W/2 + i*110 + 600, 1140 - i*55 - 300); ctx.lineTo(W/2 + i*110 - 600, 1140 - i*55 + 300); ctx.stroke();
    }
    ctx.restore();
    const yOff = isOpener ? 40 : 0;
    const stacks = [
      { x: 540, y: 670 + yOff, n: 3, err: false }, { x: 270, y: 840 + yOff, n: 2, err: true  },
      { x: 810, y: 840 + yOff, n: 3, err: false }, { x: 270, y: 1130 + yOff, n: 3, err: false },
      { x: 810, y: 1130 + yOff, n: 2, err: true  }, { x: 540, y: 1270 + yOff, n: 3, err: false },
    ];
    stacks.forEach((st, i) => {
      const p = easeOutBack(clamp((lt - i * 0.09) / 0.40));
      drawIsoCylinderStack(ctx, st.x, st.y + Math.sin(lt * 2.5 + i) * 10 + lerp(80, 0, clamp(p)), 94 * clamp(p), 37 * clamp(p), 27, st.n, 0.5 + 0.5 * Math.sin(lt * 5.2 + i), st.err);
    });
    if (isOpener) drawHookTitle(ctx, MS.hook_l1, MS.hook_l2, false, lt / 0.34);
    else drawSceneCaption(ctx, MS.silo_caption, capY, IVORY, (lt - 0.25) / 0.36, false, 58);
  } else if (kind === 'tilted_3d_dashboard') {
    drawStudioDarkBg(ctx, W / 2, H * 0.46, 'rgba(20,200,168,0.22)', '#05080E', '#08121B');
    mode3d = 'tilted_3d_dashboard';
    if (isOpener) drawHookTitle(hctx, MS.hook_l1, MS.hook_l2, false, lt / 0.34);
    else drawSceneCaption(hctx, MS.mid_hook || MS.dashboard_title, capY, IVORY, (lt - 0.16) / 0.34, false, 58);
  } else if (kind === 'tilted_3d_topology') {
    drawStudioDarkBg(ctx, W / 2, H * 0.46, 'rgba(93,123,255,0.20)', '#05080F', '#09101E');
    mode3d = 'tilted_3d_topology';
    drawSceneCaption(hctx, MS.mid_hook || MS.hub_caption, capY, CYAN, (lt - 0.18) / 0.34, false, 58);
  } else if (kind === 'orbital_ecosystem') {
    drawStudioDarkBg(ctx, W / 2, H * 0.46, 'rgba(93,123,255,0.26)', '#07091C', '#0A1026');
    const cx = W / 2, cy = 875;
    const enter = easeOutCubic(clamp(lt / 0.45));
    const R = 330 * enter;
    ctx.save();
    for (let k = 1; k <= 3; k++) {
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.06 + k * 0.03) + ')'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, R * (0.45 + k * 0.25), 0, Math.PI * 2); ctx.stroke();
    }
    [EMERALD, BRASS, INDIGO, VIOLET].forEach((col, i) => {
      ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.shadowColor = col; ctx.shadowBlur = 18;
      const a0 = lt * (1.9 + i * 0.25) + i * 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, 86 + i * 24, a0, a0 + 1.9); ctx.stroke();
    });
    ctx.shadowBlur = 0;
    const oLbls = MS.orbital_labels || ['WEB','MOBILE','CLOUD','AI','DEVOPS','IT'];
    const cols = [
      ['#5CF3D8','#096A66'],['#F7D08A','#9E6B1E'],['#8AA4FF','#283F9C'],
      ['#C49BFF','#4E2A9E'],['#5CF3D8','#0F766E'],['#F7D08A','#9A5B14'],
    ];
    const pts = oLbls.map((lbl, i) => {
      const a = (i / 6) * Math.PI * 2 + lt * 0.45 - Math.PI / 2;
      return { x: cx + Math.cos(a) * R, y: cy + Math.sin(a) * R, c1: cols[i][0], c2: cols[i][1], lbl };
    });
    ctx.strokeStyle = 'rgba(138,164,255,0.34)'; ctx.lineWidth = 2;
    ctx.beginPath(); pts.forEach((pt, i) => { if (i === 0) ctx.moveTo(pt.x, pt.y); else ctx.lineTo(pt.x, pt.y); }); ctx.closePath(); ctx.stroke();
    pts.forEach((pt) => {
      drawGlassOrb(ctx, pt.x, pt.y, 42 * enter, pt.c1, pt.c2);
      ctx.fillStyle = IVORY; ctx.font = '700 20px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(String(pt.lbl || '').toUpperCase().slice(0, 8), pt.x, pt.y + 72);
    });
    ctx.restore();
    drawSceneCaption(ctx, MS.mid_hook || MS.hub_caption, capY, IVORY, (lt - 0.25) / 0.36, false, 58);
  } else if (kind === 'iso_glass_towers') {
    drawStudioDarkBg(ctx, W / 2, H * 0.48, 'rgba(93,123,255,0.28)', '#0A0D28', '#151946');
    const cx = W / 2, cy = isOpener ? 1150 : 1090;
    const padP = easeOutCubic(clamp(lt / 0.36));
    const pw = 385 * padP, pd = 210 * padP;
    ctx.save(); ctx.shadowColor = '#38E8C6'; ctx.shadowBlur = 42;
    ctx.beginPath(); ctx.moveTo(cx, cy - pd); ctx.lineTo(cx + pw, cy); ctx.lineTo(cx, cy + pd); ctx.lineTo(cx - pw, cy); ctx.closePath();
    const pg = ctx.createLinearGradient(cx - pw, cy - pd, cx + pw, cy + pd);
    pg.addColorStop(0, 'rgba(56,232,198,0.45)'); pg.addColorStop(1, 'rgba(93,123,255,0.45)');
    ctx.fillStyle = pg; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
    const h1 = 185 * easeOutBack(clamp((lt - 0.14) / 0.55));
    const h2 = 330 * easeOutBack(clamp((lt - 0.28) / 0.55));
    const h3 = 250 * easeOutBack(clamp((lt - 0.40) / 0.55));
    const h4 = 445 * easeOutBack(clamp((lt - 0.52) / 0.58));
    drawIsoPrism(ctx, cx, cy - 72, 90, 49, h4, '#6FF7DF', '#169682', '#0E6E64');
    drawIsoPrism(ctx, cx - 122, cy + 4, 84, 46, h2, '#9EB4FF', '#4762D9', '#3145A6');
    drawIsoPrism(ctx, cx + 122, cy + 4, 84, 46, h3, '#F5D086', '#C89238', '#8F6421');
    drawIsoPrism(ctx, cx, cy + 76, 82, 45, h1, '#C9A8FF', '#794CE0', '#542FAD');
    if (lt > 0.60) drawGlassOrb(ctx, cx, cy - 72 - h4 - 70 + Math.sin(lt * 4.6) * 14, 21, '#FFFFFF', CYAN);
    if (isOpener) drawHookTitle(ctx, MS.hook_l1, MS.hook_l2, false, lt / 0.34);
    else drawSceneCaption(ctx, MS.payoff_caption, capY, IVORY, (lt - 0.28) / 0.36, false, 62);
  } else if (kind === 'dark_gears') {
    drawStudioDarkBg(ctx, W / 2, H * 0.46, 'rgba(20,200,168,0.20)', '#05080C', '#0A1014');
    const spin = lt * 1.25;
    const enter = easeOutBack(clamp(lt / 0.40));
    ctx.save(); ctx.translate(W/2, 900); ctx.scale(lerp(0.85, 1.0, enter), lerp(0.85, 1.0, enter)); ctx.translate(-W/2, -900);
    drawGear(ctx, 540, 900, 206, 90, 12, spin, 'rgba(20,200,168,0.22)', CYAN, 'rgba(20,200,168,0.35)', (c) => {
      c.strokeStyle = '#9BFDF0'; c.lineWidth = 4; c.beginPath(); c.arc(0, 0, 32, 0, Math.PI * 2); c.stroke();
      c.fillStyle = '#9BFDF0'; c.font = '700 28px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('AI', 0, 2);
    });
    drawGear(ctx, 810, 690, 148, 66, 9, -spin * 1.33 + 0.35, 'rgba(229,184,105,0.22)', BRASS, 'rgba(229,184,105,0.30)', (c) => {
      drawVectorCloudMini(c, 0, 2, 1.0, 'rgba(229,184,105,0.25)', BRASS);
    });
    drawGear(ctx, 275, 1100, 142, 62, 9, -spin * 1.33 + 0.20, 'rgba(138,164,255,0.22)', INDIGO, 'rgba(93,123,255,0.30)', (c) => {
      c.fillStyle = '#B8C9FF'; c.font = '700 28px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('</>', 0, 2);
    });
    ctx.restore();
    drawSceneCaption(ctx, MS.gears_caption, capY, BRASS, (lt - 0.24) / 0.36, false, 58);
  } else if (kind === 'product_3d_sweep' || kind === 'product_3d_skuvo' || kind === 'product_3d_edict' || kind === 'spatial_web_flash') {
    drawStudioDarkBg(ctx, W / 2, H * 0.46, 'rgba(229,184,105,0.18)', '#06080D', '#0B1018');
    mode3d = kind;
    const prodCap = kind === 'spatial_web_flash'
      ? 'Interactive GPU web.'
      : (kind === 'product_3d_skuvo'
          ? 'Multi-tenant ERP · Skuvo.'
          : (kind === 'product_3d_edict' ? 'Voice-first AI · Edict.' : MS.payoff_caption));
    drawSceneCaption(hctx, prodCap, capY, IVORY, (lt - 0.18) / 0.34, false, 58);
  } else if (kind === 'cinema_c1' || kind === 'cinema_c2') {
    const arr = kind === 'cinema_c1' ? C1_FRAMES : C2_FRAMES;
    const fi = Math.min(Math.max(0, arr.length - 1), Math.floor(lt * FPS));
    if (arr[fi]) ctx.drawImage(arr[fi], 0, 0, W, H);
    else drawStudioDarkBg(ctx, W / 2, H * 0.46, 'rgba(20,200,168,0.16)');
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(6,10,16,0.40)'); g.addColorStop(0.55, 'rgba(6,10,16,0.18)'); g.addColorStop(1, 'rgba(6,10,16,0.86)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    if (isOpener) drawHookTitle(ctx, MS.hook_l1, MS.hook_l2, false, lt / 0.34);
    else drawSceneCaption(ctx, MS.mid_hook || MS.payoff_caption, capY, IVORY, (lt - 0.16) / 0.36, false, 64);
  } else if (kind === 'climax_3word') {
    const seg = Math.max(0.4, dur / 3);
    if (lt < seg) {
      drawStudioDarkBg(ctx, W/2, H/2, 'rgba(229,184,105,0.15)', '#070709', '#0B0D12');
      drawSceneCaption(ctx, 'Design.', H * 0.52, IVORY, lt / 0.22, false, 148);
    } else if (lt < seg * 2) {
      isLight = true; ctx.fillStyle = ALABASTER; ctx.fillRect(0, 0, W, H);
      drawSceneCaption(ctx, 'Engineer.', H * 0.52, '#0B0B0E', (lt - seg) / 0.22, true, 158);
    } else {
      ctx.fillStyle = DEEP_TEAL; ctx.fillRect(0, 0, W, H);
      drawSceneCaption(ctx, 'Ship.', H * 0.52, IVORY, (lt - seg * 2) / 0.22, false, 162);
    }
  }

  update3dStage(mode3d, lt, dur, isOpener);

  // Top HUD: Transparent OV Olventech Watermark + Word-Synced Voiceover Subtitles + Thin Progress Bar
  const wm = isLight ? IMG_LOGO_B : IMG_LOGO_W;
  if (wm && wm.naturalWidth > 0 && kind !== 'climax_3word') {
    const lh = 36, lw = lh * (wm.naturalWidth / wm.naturalHeight);
    hctx.save();
    hctx.globalAlpha = 0.88;
    if (isLight) hctx.globalCompositeOperation = 'multiply';
    hctx.drawImage(wm, 62, 68, lw, lh);
    hctx.restore();
  }
  drawHudSubtitles(hctx, t, isLight);
  hctx.fillStyle = isLight ? 'rgba(11,11,14,0.12)' : 'rgba(247,243,236,0.14)';
  hctx.fillRect(62, H - 54, W - 124, 4);
  hctx.fillStyle = isLight ? DEEP_TEAL : BRASS;
  hctx.fillRect(62, H - 54, (W - 124) * clamp(t / Math.max(1, OUTRO_START)), 4);
};
</script>
</body>
</html>`;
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
  if (v.width !== 1080 || v.height !== 1920) throw new Error(`Meta Reels Gate FAIL: invalid dimensions ${v.width}x${v.height}`);
  if (v.pix_fmt !== 'yuv420p') throw new Error(`Meta Reels Gate FAIL: pix_fmt=${v.pix_fmt}`);
  if (v.color_range !== 'tv') throw new Error(`Meta Reels Gate FAIL: color_range=${v.color_range}`);
  if (v.has_b_frames !== 0) throw new Error(`Meta Reels Gate FAIL: has_b_frames=${v.has_b_frames}`);
  if (v.r_frame_rate !== '30/1' || v.avg_frame_rate !== '30/1') {
    throw new Error(`Meta Reels Gate FAIL: non-CFR fps r=${v.r_frame_rate} avg=${v.avg_frame_rate}`);
  }
  const avDiff = Math.abs(parseFloat(v.duration) - parseFloat(a.duration));
  if (avDiff > 0.09) throw new Error(`Meta Reels Gate FAIL: A/V duration mismatch ${avDiff.toFixed(3)}s`);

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
  return { mb: fileBytes / 1048576, dur: parseFloat(probe.format.duration || 0) };
}

async function renderStageToMp4(framesDir, bundle, stageHtml, totalFrames, audioPath, outMp4) {
  const durSec = totalFrames / FPS;
  const exactDur = durSec.toFixed(6);
  const gop = FPS * 2;
  const audioKbps = 96;
  const targetVideoKbps = Math.max(680, Math.min(1380, Math.floor((3.85 * 8192) / durSec) - (audioKbps + 16)));
  const maxRateKbps = Math.round(targetVideoKbps * 1.28);
  const bufSizeKbps = Math.round(targetVideoKbps * 2.2);

  const { server, port } = await startAssetServer(framesDir, bundle, stageHtml);
  const browser = await chromium.launch({
    headless: true,
    executablePath: detectChrome(),
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => console.error('[STAGE PAGEERROR]', e.message));
    await page.goto(`http://127.0.0.1:${port}/stage.html`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__STAGE_READY__ === true, { timeout: 25000 });

    const cdp = await page.context().newCDPSession(page);
    const ff = spawn('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(FPS), '-i', 'pipe:0',
      '-i', audioPath,
      '-map', '0:v:0', '-map', '1:a:0',
      '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1',
      '-c:v', 'libx264', '-preset', 'medium', '-profile:v', 'high', '-level', '4.1',
      '-b:v', `${targetVideoKbps}k`, '-maxrate', `${maxRateKbps}k`, '-bufsize', `${bufSizeKbps}k`,
      '-bf', '0', '-g', String(gop), '-keyint_min', String(gop), '-sc_threshold', '0', '-flags', '+cgop',
      '-x264-params', `open-gop=0:scenecut=0:keyint=${gop}:min-keyint=${gop}:bframes=0`,
      '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-fps_mode', 'cfr', '-r', String(FPS), '-video_track_timescale', '15360',
      '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', `${audioKbps}k`, '-ar', '48000', '-ac', '2',
      '-af', `apad,atrim=0:${exactDur},asetpts=(N+1024)/SR/TB`,
      '-t', exactDur,
      '-map_metadata', '-1', '-use_editlist', '0', '-movflags', '+faststart',
      outMp4,
    ], { stdio: ['pipe', 'inherit', 'pipe'] });

    let errText = '';
    ff.stderr.on('data', (d) => { errText += d.toString(); });
    const done = new Promise((res, rej) => ff.on('close', (code) => (code === 0 ? res() : rej(new Error(errText || `ffmpeg exited ${code}`)))));

    const t0 = Date.now();
    for (let f = 0; f < totalFrames; f++) {
      await page.evaluate((idx) => window.renderFrame(idx), f);
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
      const buf = Buffer.from(data, 'base64');
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if ((f + 1) % 240 === 0 || f === totalFrames - 1) {
        console.log(`  [Olven 14.0 Motion Renderer] ${f + 1}/${totalFrames}f (${((Date.now() - t0) / 1000).toFixed(1)}s)...`);
      }
    }
    ff.stdin.end();
    await done;
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }

  let curKbps = targetVideoKbps;
  for (let pass = 0; pass < 3 && fs.statSync(outMp4).size > 4_750_000; pass++) {
    curKbps = Math.max(480, Math.floor(curKbps * 0.82));
    const tmpMp4 = `${outMp4}.cap.mp4`;
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error', '-i', outMp4,
      '-map', '0:v:0', '-map', '0:a:0',
      '-vf', 'scale=in_range=tv:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1',
      '-c:v', 'libx264', '-preset', 'medium', '-profile:v', 'high', '-level', '4.1',
      '-b:v', `${curKbps}k`, '-maxrate', `${Math.round(curKbps * 1.15)}k`, '-bufsize', `${curKbps * 2}k`,
      '-bf', '0', '-g', String(gop), '-keyint_min', String(gop), '-sc_threshold', '0', '-flags', '+cgop',
      '-x264-params', `open-gop=0:scenecut=0:keyint=${gop}:min-keyint=${gop}:bframes=0`,
      '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-fps_mode', 'cfr', '-r', String(FPS), '-video_track_timescale', '15360',
      '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '96k', '-ar', '48000', '-ac', '2',
      '-af', `apad,atrim=0:${exactDur},asetpts=(N+1024)/SR/TB`,
      '-t', exactDur, '-map_metadata', '-1', '-use_editlist', '0', '-movflags', '+faststart',
      tmpMp4,
    ], { stdio: 'inherit' });
    fs.renameSync(tmpMp4, outMp4);
  }

  return validateMetaReelsMp4(outMp4);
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
if not vo_p.exists(): vo_p = SFX_DIR / "vo_outro_cgSgspJ2msm6clMCkdW9.mp3"
if not vo_p.exists(): vo_p = SFX_DIR / "vo_outro_olventech.mp3"
if vo_p.exists(): place(vo, 0.54, load_stereo(vo_p, trim_silence=True, thresh=0.02, max_dur=1.65, fade_in=0.010, fade_out=0.040), gain=1.0)
place(sfx, 0.00, load_stereo(SFX_DIR / "whoosh_swash.mp3", max_dur=0.45, fade_in=0.01, fade_out=0.12), gain=0.48)
place(sfx, 0.36, load_stereo(SFX_DIR / "logo_reveal.mp3", max_dur=0.95, fade_in=0.02, fade_out=0.25), gain=0.36)
place(sfx, 0.44, load_stereo(SFX_DIR / "crystal_chime.mp3", max_dur=1.00, fade_in=0.02, fade_out=0.32), gain=0.22)
mix = np.tanh((vo + sfx * 0.88) * 1.02) * 0.92
tail = int(0.30 * SR)
mix[n - tail:] *= np.linspace(1.0, 0.0, tail, dtype=np.float32)[:, None]
pcm = (np.clip(mix, -1.0, 1.0) * 32767.0).astype("<i2").tobytes()
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
  "-af", f"highpass=f=45,loudnorm=I=-14:TP=-1.0:LRA=8,apad,atrim=0:{dur:.6f}", "-ar", "48000", "-ac", "2",
  "-c:a", "pcm_s16le", ${JSON.stringify(audioPath)}], input=pcm, check=True)
`], { cwd: __dirname, stdio: 'inherit' });
    try {
      const timings = { duration: exactDur, total_frames: totalFrames, outro_start: 0.0, outro_dur: OUTRO_DUR, beats: [], scenes: [], word_cues: [], has_vo: false };
      const cfg = buildConfig({}, timings, true);
      const stats = await renderStageToMp4(path.dirname(outMp4), { portfolio: {} }, buildStageHtml(cfg), totalFrames, audioPath, outMp4);
      console.log(`[Olven 14.0 Locked 2.50s Outro OK] ${outMp4} (${stats.dur.toFixed(2)}s · ${stats.mb.toFixed(2)} MiB)`);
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
  const audioPath = path.join(outDir, '_olven14_audio.wav');
  const timingsPath = path.join(outDir, '_olven14_timings.json');
  const framesDir = path.join(outDir, '_olven14_cinema');

  try {
    const bundle = ensureMediaBundle(spec);
    extractCinemaSequences(framesDir, bundle);
    execFileSync('python3', [path.join(__dirname, 'mix_reel_sfx.py'), specPath, audioPath, timingsPath], { stdio: 'inherit' });
    const timings = JSON.parse(fs.readFileSync(timingsPath, 'utf8'));
    const totalFrames = timings.total_frames || Math.round(timings.duration * FPS);
    const cfg = buildConfig(spec, timings, false);

    console.log(`[Olven 14.0 Motion Studio] Rendering ${timings.duration.toFixed(2)}s 11-scene ${cfg.video_format} (${totalFrames}f)...`);
    const stats = await renderStageToMp4(framesDir, bundle, buildStageHtml(cfg), totalFrames, audioPath, outMp4);
    console.log(
      `[Olven 14.0 What-a-Story Video OK] ${outMp4} (${stats.dur.toFixed(2)}s · ${stats.mb.toFixed(2)} MiB · ` +
      `format=${cfg.video_format} · scenes=${(timings.scenes || []).length + 1} · cues=${(timings.word_cues || []).length} · vo=${timings.has_vo} · $0 API)`
    );
  } finally {
    fs.rmSync(audioPath, { force: true });
    fs.rmSync(timingsPath, { force: true });
    fs.rmSync(framesDir, { recursive: true, force: true });
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
