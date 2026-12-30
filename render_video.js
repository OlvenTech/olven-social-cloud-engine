#!/usr/bin/env node
'use strict';
/**
 * Olven Tech 17.0 — Full-Power 3D Isometric & Camera-Choreographed Cinema Renderer (render_video.js)
 *
 * Production CLI: node render_video.js <spec.json> <waveDir>
 * Outputs: <waveDir>/walkthrough-video.mp4 (1080x1920 30fps CFR H.264 High@4.1 +faststart < 4.72 MiB)
 *
 * Features:
 *  - Calls mix_reel_sfx.py for 9-track non-repeating studio music, procedural cinema foley
 *    (zero high-pitched "shreeep" SFX), broadcast-EQ ElevenLabs / edge-tts voiceover, and punctuated captions.
 *  - Renders 6 dynamic 3D isometric engineering cinema acts driven directly by spec.cinema_3d
 *    across 4 rotating studio palette moods (crimson_emerald, violet_cyan, amber_mint, rose_sky).
 *  - Seamless 3.8x camera dolly-zoom into spinning core turbine, physical torn-paper sheet wipe with
 *    cotton paper grain, Skuvo-style cursor click + 3D stacking towers, desk whip-pan world map,
 *    curved holographic force-field ricochet physics, and split 3D dual-bridge isolated highway.
 *  - Strict Meta/Shorts/Make.com H.264 validation gate (<= 4.72 MiB, moov before mdat, no elst, keyframe <= 2s).
 */
const fs = require('fs');
const http = require('http');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const { chromium } = require('playwright');

const BASE_DIR = __dirname;
const ASSETS_DIR = path.join(BASE_DIR, 'assets');
const W = 1080;
const H = 1920;
const FPS = 30;

function detectChrome() {
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function stripMd(s) {
  return String(s || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|\s)_([^_]+)_(?=\s|$|[.,?!])/g, '$1$2')
    .replace(/[`*]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeCinemaData(spec) {
  const c3 = (spec && typeof spec.cinema_3d === 'object' && spec.cinema_3d) ? spec.cinema_3d : {};
  const sv = (spec && typeof spec.story_visuals === 'object' && spec.story_visuals) ? spec.story_visuals : {};
  const a1 = c3.act1 || {};
  const a2 = c3.act2 || {};
  const a3 = c3.act3 || {};
  const a4 = c3.act4 || {};
  const a5 = c3.act5 || {};
  const a6 = c3.act6 || {};

  const num = (v, fb) => (typeof v === 'number' && Number.isFinite(v) ? v : (Number.isFinite(parseFloat(v)) ? parseFloat(v) : fb));
  const str = (v, fb) => { const s = stripMd(v); return s || fb; };

  const rawCores = Array.isArray(a3.core_labels) && a3.core_labels.length === 4
    ? a3.core_labels.map((x, i) => str(x, `CORE ${i + 1}`).slice(0, 12))
    : ['CORE 1', 'CORE 2', 'CORE 3', 'CORE 4'];

  const rawSteps = Array.isArray(a5.steps) && a5.steps.length === 4
    ? a5.steps.map((s, i) => ({ lbl: str(s && s.lbl, `STEP ${i + 1}`).slice(0, 12), val: str(s && s.val, `${(i + 1) * 2}s`).slice(0, 12) }))
    : [
        { lbl: 'TRY 1-3', val: '0s' },
        { lbl: 'TRY 4', val: '2s' },
        { lbl: 'TRY 5', val: '8s' },
        { lbl: 'TRY 6+', val: '32s LOCK' },
      ];

  const moods = ['crimson_emerald', 'violet_cyan', 'amber_mint', 'rose_sky'];
  const seqIdx = Math.abs(parseInt(spec.seq_index || 0, 10) || 0);
  const mood = moods.includes(c3.palette_mood) ? c3.palette_mood : moods[seqIdx % moods.length];
  const validEngines = [
    'three_3d_globe_fiber',
    'three_3d_silicon_neural',
    'fern_forensic_dossier',
    'kurzgesagt_scale_cosmos',
    'isometric_systems_cinema',
  ];
  const rawEng = str(spec.engine_archetype || c3.engine_archetype, '');
  const engineArchetype = validEngines.includes(rawEng) ? rawEng : validEngines[seqIdx % validEngines.length];

  return {
    engine_archetype: engineArchetype,
    topic_id: num(spec.top100_id || c3.topic_id, seqIdx + 1),
    topic_slug: str(spec.topic_slug || c3.topic_slug, 'viral-tech'),
    palette_mood: mood,
    act1: {
      tag: str(a1.tag || sv.hook_kicker || spec.series_tag, 'SYSTEM DESIGN').toUpperCase(),
      title_l1: str(a1.title_l1 || sv.hook_l1 || spec.poster_line1, '50,000 FAILED LOGINS').toUpperCase(),
      title_l2: str(a1.title_l2 || sv.hook_l2 || spec.poster_line2, 'CRASH EVERYONE').toUpperCase(),
      endpoint: str(a1.endpoint, 'POST /login').slice(0, 20),
      counter_prefix: str(a1.counter_prefix, '401').slice(0, 12),
      counter_start: num(a1.counter_start, 16400),
      counter_end: num(a1.counter_end, 50000),
      tower_label: str(a1.tower_label, 'SERVER CPU').toUpperCase().slice(0, 18),
      tower_start: clampNum(num(a1.tower_start, 68), 10, 95),
      tower_end: clampNum(num(a1.tower_end, 100), 60, 100),
      victim_badge: str(a1.victim_badge, 'REAL BUYER').toUpperCase().slice(0, 18),
      victim_fail: str(a1.victim_fail, '503 LOCKED OUT').toUpperCase().slice(0, 24),
      wait_start: num(a1.wait_start, 8.6),
      wait_end: num(a1.wait_end, 16.4),
    },
    act2: {
      tag: str(a2.tag, 'THE HIDDEN COST').toUpperCase(),
      title_l1: str(a2.title_l1, '1 PASSWORD CHECK').toUpperCase(),
      title_l2: str(a2.title_l2, '= 250ms OF CPU').toUpperCase(),
      left_label: str(a2.left_label, 'PLAIN HASH CHECK').toUpperCase().slice(0, 22),
      left_val: str(a2.left_val, '0.001 ms').slice(0, 20),
      right_label: str(a2.right_label, 'BCRYPT · COST 12').toUpperCase().slice(0, 22),
      right_val: str(a2.right_val, '250,000x SLOWER').slice(0, 22),
      dial_start: num(a2.dial_start, 18),
      dial_end: num(a2.dial_end, 250),
      dial_unit: str(a2.dial_unit, 'ms').slice(0, 6),
      dial_rounds_label: str(a2.dial_rounds_label, 'ROUND').toUpperCase().slice(0, 8),
      math_top: str(a2.math_top, '4 CPU CORES  ÷  0.25s PER LOGIN').toUpperCase().slice(0, 42),
      math_bottom: str(a2.math_bottom, '= ONLY 16 LOGINS / SEC MAX').toUpperCase().slice(0, 36),
    },
    act3: {
      tag: str(a3.tag, 'CPU BOTTLENECK').toUpperCase(),
      title_l1: str(a3.title_l1, '4 CPU CORES.').toUpperCase(),
      title_l2: str(a3.title_l2, '49,812 WAITING.').toUpperCase(),
      core_labels: rawCores,
      core_sub: str(a3.core_sub, '100% · bcrypt').slice(0, 18),
      queue_label: str(a3.queue_label, 'BACKLOG QUEUE').toUpperCase().slice(0, 22),
      queue_start: num(a3.queue_start, 4800),
      queue_end: num(a3.queue_end, 49812),
      queue_unit: str(a3.queue_unit, 'WAITING').toUpperCase().slice(0, 14),
      buried_callout: str(a3.buried_callout, 'Your paying buyer (stuck 14s)').slice(0, 40),
      bottom_punch: str(a3.bottom_punch, 'Bots rent your CPU for $0.').slice(0, 60),
    },
    act4: {
      tag: str(a4.tag, "HERE'S THE CATCH").toUpperCase(),
      title_l1: str(a4.title_l1, 'NAIVE FIXES').toUpperCase(),
      title_l2: str(a4.title_l2, 'MAKE IT WORSE').toUpperCase(),
      toggle_label: str(a4.toggle_label, 'AWS AUTO-SCALE').toUpperCase().slice(0, 20),
      invoice_header: str(a4.invoice_header, 'CLOUD INVOICE · US-EAST-1').toUpperCase().slice(0, 32),
      fleet_start: num(a4.fleet_start, 4),
      fleet_end: num(a4.fleet_end, 64),
      fleet_unit: str(a4.fleet_unit, 'x c7g.xlarge').slice(0, 20),
      row1_k: str(a4.row1_k, 'Base fleet (4)').slice(0, 22),
      row1_v: str(a4.row1_v, '$420').slice(0, 18),
      row2_k: str(a4.row2_k, 'Bot flood').slice(0, 20),
      row3_k: str(a4.row3_k, 'Real buyers').slice(0, 22),
      row3_v: str(a4.row3_v, '$0').slice(0, 18),
      row4_k: str(a4.row4_k, 'CPU usage').slice(0, 22),
      row4_v: str(a4.row4_v, '100%').slice(0, 20),
      bill_label: str(a4.bill_label, 'PROJECTED MONTHLY BILL').toUpperCase().slice(0, 30),
      bill_start: num(a4.bill_start, 420),
      bill_end: num(a4.bill_end, 18400),
      bill_unit: str(a4.bill_unit, '/mo').slice(0, 6),
      stamp_a: str(a4.stamp_a, 'ATTACKER SETS YOUR BILL').toUpperCase().slice(0, 28),
      naive_quote: str(a4.naive_quote, '"Just block their IP address?"').slice(0, 48),
      hub_label: str(a4.hub_label, 'YOUR API').toUpperCase().slice(0, 14),
      map_metric_prefix: str(a4.map_metric_prefix, 'ACTIVE BOT IPs:').toUpperCase().slice(0, 24),
      map_start: num(a4.map_start, 1),
      map_end: num(a4.map_end, 10000),
      map_suffix: str(a4.map_suffix, '(ROTATING)').toUpperCase().slice(0, 18),
      stamp_b: str(a4.stamp_b, '10,000 RESIDENTIAL IPs').toUpperCase().slice(0, 28),
    },
    act5: {
      tag: str(a5.tag, 'PRODUCTION FIX').toUpperCase(),
      title_l1: str(a5.title_l1, 'STOP BOTS IN 0.2ms').toUpperCase(),
      title_l2: str(a5.title_l2, 'KEEP CHECKOUT LIVE').toUpperCase(),
      z1_title: str(a5.z1_title, '01  EDGE TOKEN BUCKET').toUpperCase().slice(0, 32),
      z1_badge: str(a5.z1_badge, '0.2 ms · ZERO BCRYPT').toUpperCase().slice(0, 32),
      vessel_label: str(a5.vessel_label, '5 TOKENS / MIN').toUpperCase().slice(0, 20),
      shield_headline: str(a5.shield_headline, '429 BLOCKED').toUpperCase().slice(0, 18),
      shield_start: num(a5.shield_start, 18200),
      shield_end: num(a5.shield_end, 49994),
      shield_sub: str(a5.shield_sub, 'bots deflected').slice(0, 26),
      z2_title: str(a5.z2_title, '02  PER-ACCOUNT EXPONENTIAL BACKOFF').toUpperCase().slice(0, 40),
      steps: rawSteps,
      z3_title: str(a5.z3_title, '03  HARD-ISOLATED WORKER POOLS').toUpperCase().slice(0, 38),
      lane_a: str(a5.lane_a, 'AUTH POOL (CAPPED)').toUpperCase().slice(0, 24),
      lane_b: str(a5.lane_b, 'CHECKOUT EXPRESS LANE').toUpperCase().slice(0, 28),
      result_big: str(a5.result_big, '14 ms').slice(0, 20),
      result_sub: str(a5.result_sub, 'CHECKOUT · CPU 18% · 200 OK').toUpperCase().slice(0, 36),
    },
    act6: {
      line1: str(a6.line1, 'ONE LOGIN ROUTE').toUpperCase().slice(0, 26),
      line2: str(a6.line2, 'CAN FREEZE YOUR').toUpperCase().slice(0, 26),
      line3: str(a6.line3, 'ENTIRE BUSINESS.').toUpperCase().slice(0, 26),
      question_pill: str(a6.question_pill || sv.closing_question, 'Is your auth worker isolated?').slice(0, 56),
    },
  };
}

function clampNum(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function startAssetServer(htmlStr) {
  const routes = new Map([
    ['/stage.html', { mime: 'text/html; charset=utf-8', buf: Buffer.from(htmlStr, 'utf8') }],
    ['/favicon.ico', { mime: 'image/x-icon', buf: Buffer.alloc(0) }],
  ]);
  const fontFiles = [
    ['PlusJakartaSans.woff2', path.join(ASSETS_DIR, 'PlusJakartaSans.woff2')],
    ['Inter.woff2', path.join(ASSETS_DIR, 'Inter.woff2')],
    ['IBMPlexMono.woff2', path.join(ASSETS_DIR, 'IBMPlexMono.woff2')],
    ['InstrumentSerif-Italic.woff2', path.join(ASSETS_DIR, 'InstrumentSerif-Italic.woff2')],
    ['BarlowCondensed-800.woff2', path.join(ASSETS_DIR, 'BarlowCondensed-800.woff2')],
    ['Anton.woff2', path.join(ASSETS_DIR, 'Anton.woff2')],
  ];
  for (const [name, p] of fontFiles) {
    if (fs.existsSync(p)) routes.set(`/fonts/${name}`, { mime: 'font/woff2', buf: fs.readFileSync(p) });
  }
  const imgs = [
    ['logo_black.png', path.join(ASSETS_DIR, 'logo_black_on_white.png')],
    ['logo_white.png', path.join(ASSETS_DIR, 'logo_white_on_black.png')],
  ];
  for (const [name, p] of imgs) {
    if (fs.existsSync(p)) routes.set(`/img/${name}`, { mime: 'image/png', buf: fs.readFileSync(p) });
  }
  const threeDir = path.join(BASE_DIR, 'node_modules', 'three', 'build');
  for (const f of ['three.module.js', 'three.core.js']) {
    const fp = path.join(threeDir, f);
    if (fs.existsSync(fp)) routes.set(`/${f}`, { mime: 'application/javascript; charset=utf-8', buf: fs.readFileSync(fp) });
  }
  const engDir = path.join(BASE_DIR, 'engines');
  if (fs.existsSync(engDir)) {
    for (const f of fs.readdirSync(engDir)) {
      if (f.endsWith('.js')) {
        routes.set(`/engines/${f}`, { mime: 'application/javascript; charset=utf-8', buf: fs.readFileSync(path.join(engDir, f)) });
      }
    }
  }

  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const hit = routes.get((req.url || '/').split('?')[0]);
      if (!hit) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': hit.mime });
      res.end(hit.buf);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ server: srv, port: srv.address().port }));
  });
}

function buildStageHtml(cinemaData, timings, hasBarlow, hasAnton) {
  const DISPLAY_FONT = hasBarlow
    ? '"Barlow Condensed", "Plus Jakarta Sans", sans-serif'
    : (hasAnton ? '"Anton", "Plus Jakarta Sans", sans-serif' : '"Plus Jakarta Sans", sans-serif');
  const CONDENSE_X = (hasBarlow || hasAnton) ? 1.0 : 0.84;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @font-face { font-family: 'Plus Jakarta Sans'; src: url('/fonts/PlusJakartaSans.woff2') format('woff2'); font-weight: 100 900; }
  @font-face { font-family: 'Inter'; src: url('/fonts/Inter.woff2') format('woff2'); font-weight: 100 900; }
  @font-face { font-family: 'IBM Plex Mono'; src: url('/fonts/IBMPlexMono.woff2') format('woff2'); font-weight: 400 700; }
  @font-face { font-family: 'Instrument Serif'; src: url('/fonts/InstrumentSerif-Italic.woff2') format('woff2'); font-style: italic; font-weight: 400; }
  ${hasBarlow ? "@font-face { font-family: 'Barlow Condensed'; src: url('/fonts/BarlowCondensed-800.woff2') format('woff2'); font-weight: 800; }" : ""}
  ${hasAnton ? "@font-face { font-family: 'Anton'; src: url('/fonts/Anton.woff2') format('woff2'); font-weight: 400; }" : ""}
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: #050811; position: relative; }
  #gl { display: none; }
  #c  { position: absolute; left: 0; top: 0; width: ${W}px; height: ${H}px; display: block; }
</style>
</head>
<body>
<canvas id="gl" width="540" height="960"></canvas>
<canvas id="c" width="${W}" height="${H}"></canvas>
<script>
const W = ${W}, H = ${H}, FPS = ${FPS};
const C3 = ${JSON.stringify(cinemaData)};
const TIMINGS = ${JSON.stringify(timings)};
const SCENES = TIMINGS.scenes || [];
const ACTS = {};
for (const sc of SCENES) ACTS[sc.id] = sc;
const CAPTIONS = (TIMINGS.word_cues || []).map((c) => ({
  start: c.start,
  end: c.end,
  words: (c.words || []).map((w) => ({ w: w.word || w.w, s: w.start ?? w.s, e: w.end ?? w.e })),
}));
const OUTRO_START = TIMINGS.outro_start;
const TOTAL_DUR = TIMINGS.duration;
const DISPLAY_FONT = ${JSON.stringify(DISPLAY_FONT)};
const CONDENSE_X = ${CONDENSE_X};

// 4 Curated High-Contrast Studio Palette Moods (rotated across waves for visual freshness!)
const PALETTES = {
  crimson_emerald: {
    threat: '#FF4557', threatDark: '#9F1239', threatDeep: '#6B0B24', threatRim: '#FFA3AE', threatRgb: '255,69,87',
    warn: '#FFB830', warnDark: '#C77D10', warnDeep: '#824C06',
    fix: '#22E3B5', fixDark: '#0F9E7D', fixDeep: '#065F46', fixRim: '#A7F3D0', fixRgb: '34,227,181',
    shield: '#38BDF8', shieldDark: '#0EA5E9', shieldDeep: '#0369A1',
    botTop: '#3B2878', botLeft: '#23174A', botRight: '#160E30', botRim: '#A78BFA', botRgb: '139,92,246',
    paperStamp: '#C81E32',
  },
  violet_cyan: {
    threat: '#F43F5E', threatDark: '#9F1239', threatDeep: '#660C24', threatRim: '#FDA4AF', threatRgb: '244,63,94',
    warn: '#A855F7', warnDark: '#7E22CE', warnDeep: '#4C1D95',
    fix: '#38BDF8', fixDark: '#0284C7', fixDeep: '#075985', fixRim: '#BAE6FD', fixRgb: '56,189,248',
    shield: '#22E3B5', shieldDark: '#0F9E7D', shieldDeep: '#065F46',
    botTop: '#4C1D95', botLeft: '#2E1065', botRight: '#1B0A3D', botRim: '#C084FC', botRgb: '168,85,247',
    paperStamp: '#BE123C',
  },
  amber_mint: {
    threat: '#F97316', threatDark: '#C2410C', threatDeep: '#7C2D12', threatRim: '#FDBA74', threatRgb: '249,115,22',
    warn: '#FACC15', warnDark: '#CA8A04', warnDeep: '#713F12',
    fix: '#34D399', fixDark: '#059669', fixDeep: '#065F46', fixRim: '#A7F3D0', fixRgb: '52,211,153',
    shield: '#38BDF8', shieldDark: '#0284C7', shieldDeep: '#075985',
    botTop: '#431407', botLeft: '#2A0D05', botRight: '#1A0803', botRim: '#FB923C', botRgb: '249,115,22',
    paperStamp: '#C2410C',
  },
  rose_sky: {
    threat: '#FB7185', threatDark: '#BE123C', threatDeep: '#881337', threatRim: '#FECDD3', threatRgb: '251,113,133',
    warn: '#F59E0B', warnDark: '#B45309', warnDeep: '#78350F',
    fix: '#2DD4BF', fixDark: '#0D9488', fixDeep: '#115E59', fixRim: '#99F6E4', fixRgb: '45,212,191',
    shield: '#60A5FA', shieldDark: '#2563EB', shieldDeep: '#1E40AF',
    botTop: '#312E81', botLeft: '#1E1B4B', botRight: '#110F30', botRim: '#818CF8', botRgb: '99,102,241',
    paperStamp: '#BE123C',
  },
};
const PAL = PALETTES[C3.palette_mood] || PALETTES.crimson_emerald;

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

// Cached procedural cotton-paper texture for Act 4 sunlit editorial desk
const paperCanvas = document.createElement('canvas');
paperCanvas.width = W; paperCanvas.height = H;
const pctx = paperCanvas.getContext('2d');
(function buildPaperTexture() {
  const g = pctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#F6F0E4');
  g.addColorStop(0.55, '#F0E8D9');
  g.addColorStop(1, '#E6DBC6');
  pctx.fillStyle = g;
  pctx.fillRect(0, 0, W, H);
  pctx.strokeStyle = 'rgba(22, 26, 36, 0.05)';
  pctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 48) { pctx.beginPath(); pctx.moveTo(x, 0); pctx.lineTo(x, H); pctx.stroke(); }
  for (let y = 0; y <= H; y += 48) { pctx.beginPath(); pctx.moveTo(0, y); pctx.lineTo(W, y); pctx.stroke(); }
  let seed = 1337;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  for (let i = 0; i < 6500; i++) {
    const x = rnd() * W, y = rnd() * H;
    pctx.fillStyle = rnd() > 0.45 ? 'rgba(65, 52, 34, 0.045)' : 'rgba(255, 255, 255, 0.25)';
    pctx.fillRect(x, y, rnd() * 2.5 + 0.8, rnd() * 1.5 + 0.6);
  }
  const vg = pctx.createRadialGradient(W * 0.5, H * 0.4, 220, W * 0.5, H * 0.45, 1150);
  vg.addColorStop(0, 'rgba(255,255,255,0)');
  vg.addColorStop(1, 'rgba(72, 54, 30, 0.14)');
  pctx.fillStyle = vg;
  pctx.fillRect(0, 0, W, H);
})();

const IMG_LOGO_W = new Image(); IMG_LOGO_W.src = '/img/logo_white.png';
const IMG_LOGO_B = new Image(); IMG_LOGO_B.src = '/img/logo_black.png';

const ASSETS_READY = Promise.all([
  document.fonts.ready,
  new Promise((r) => { IMG_LOGO_W.onload = r; IMG_LOGO_W.onerror = r; }),
  new Promise((r) => { IMG_LOGO_B.onload = r; IMG_LOGO_B.onerror = r; }),
]);

// ---------- Math, Springs & Helpers ----------
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t), 3);
const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp(t)));
const easeInOutCubic = (t) => { t = clamp(t); return t < 0.5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3)/2; };
const easeInOutQuart = (t) => { t = clamp(t); return t < 0.5 ? 8*t*t*t*t : 1 - Math.pow(-2*t + 2, 4)/2; };
const easeOutBack = (t) => { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };
const springOut = (t) => { t = clamp(t); if (t === 0 || t === 1) return t; return 1 - Math.exp(-7.5 * t) * Math.cos(14 * t); };
const hash1 = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

function rrect(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.arcTo(x + w, y, x + w, y + h, r);
  c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r);
  c.arcTo(x, y, x + w, y, r);
  c.closePath();
}

function fitMono(c, txt, maxPx, maxW, minPx = 14) {
  let sz = maxPx;
  while (sz > minPx) {
    c.font = '800 ' + sz + 'px "IBM Plex Mono", monospace';
    if (c.measureText(String(txt)).width <= maxW) break;
    sz -= 1;
  }
  c.font = '800 ' + sz + 'px "IBM Plex Mono", monospace';
  return sz;
}

// ---------- TRUE 3D ISOMETRIC GEOMETRY ENGINE ----------
const ISO_COS = 0.8660254, ISO_SIN = 0.5;
function isoPt(ox, oy, x, y, z) {
  return [ox + (x - y) * ISO_COS, oy + (x + y) * ISO_SIN - z];
}

function drawIsoBox(c, ox, oy, x, y, z, dx, dy, dz, colors, rimCol = null) {
  const p000 = isoPt(ox, oy, x, y, z);
  const p100 = isoPt(ox, oy, x + dx, y, z);
  const p110 = isoPt(ox, oy, x + dx, y + dy, z);
  const p010 = isoPt(ox, oy, x, y + dy, z);
  const p001 = isoPt(ox, oy, x, y, z + dz);
  const p101 = isoPt(ox, oy, x + dx, y, z + dz);
  const p111 = isoPt(ox, oy, x + dx, y + dy, z + dz);
  const p011 = isoPt(ox, oy, x, y + dy, z + dz);

  c.beginPath();
  c.moveTo(p010[0], p010[1]); c.lineTo(p110[0], p110[1]);
  c.lineTo(p111[0], p111[1]); c.lineTo(p011[0], p011[1]);
  c.closePath();
  c.fillStyle = colors.left; c.fill();

  c.beginPath();
  c.moveTo(p100[0], p100[1]); c.lineTo(p110[0], p110[1]);
  c.lineTo(p111[0], p111[1]); c.lineTo(p101[0], p101[1]);
  c.closePath();
  c.fillStyle = colors.right; c.fill();

  c.beginPath();
  c.moveTo(p001[0], p001[1]); c.lineTo(p101[0], p101[1]);
  c.lineTo(p111[0], p111[1]); c.lineTo(p011[0], p011[1]);
  c.closePath();
  c.fillStyle = colors.top; c.fill();

  if (rimCol) {
    c.strokeStyle = rimCol; c.lineWidth = 1.6; c.stroke();
    c.beginPath(); c.moveTo(p111[0], p111[1]); c.lineTo(p110[0], p110[1]); c.stroke();
  }
}

function drawIsoFloorGrid(c, ox, oy, halfN, step, col) {
  c.save(); c.strokeStyle = col; c.lineWidth = 1.2;
  for (let i = -halfN; i <= halfN; i++) {
    const a1 = isoPt(ox, oy, i * step, -halfN * step, 0), b1 = isoPt(ox, oy, i * step, halfN * step, 0);
    c.beginPath(); c.moveTo(a1[0], a1[1]); c.lineTo(b1[0], b1[1]); c.stroke();
    const a2 = isoPt(ox, oy, -halfN * step, i * step, 0), b2 = isoPt(ox, oy, halfN * step, i * step, 0);
    c.beginPath(); c.moveTo(a2[0], a2[1]); c.lineTo(b2[0], b2[1]); c.stroke();
  }
  c.restore();
}

function drawStudioDarkBg(c, accentRgba, gx = W / 2, gy = 900, gr = 560) {
  c.fillStyle = '#06070B';
  c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,0.032)';
  for (let y = 40; y < H; y += 44) {
    for (let x = 40; x < W; x += 44) c.fillRect(x, y, 2, 2);
  }
  const g = c.createRadialGradient(gx, gy, 20, gx, gy, gr);
  g.addColorStop(0, accentRgba); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}

function drawCinemaVignette(c, alpha = 0.36) {
  const vg = c.createRadialGradient(W / 2, H * 0.46, 360, W / 2, H * 0.5, 1180);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + alpha + ')');
  c.fillStyle = vg; c.fillRect(0, 0, W, H);
}

function drawPillTag(c, text, bg, fg, y = 132, tiltDeg = -1.6) {
  c.save();
  c.font = '800 25px "IBM Plex Mono", monospace';
  const tw = Math.min(W - 140, c.measureText(text).width + 44);
  c.translate(W / 2, y);
  c.rotate((tiltDeg * Math.PI) / 180);
  c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 18; c.shadowOffsetY = 6;
  c.fillStyle = bg; rrect(c, -tw / 2, -25, tw, 50, 10); c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, 0, 2);
  c.restore();
}

function drawPunchHeadline(c, line1, line2, col1, col2, y1 = 236, y2 = 334, size = 100, isLight = false) {
  c.save();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const maxW = (W - 88) / CONDENSE_X;
  const drawLine = (txt, y, col) => {
    let sz = size;
    c.font = '800 ' + sz + 'px ' + DISPLAY_FONT;
    while (sz > 50 && c.measureText(txt).width > maxW) { sz -= 3; c.font = '800 ' + sz + 'px ' + DISPLAY_FONT; }
    c.save();
    c.translate(W / 2, y);
    c.scale(CONDENSE_X, 1);
    if (!isLight) { c.shadowColor = 'rgba(0,0,0,0.75)'; c.shadowBlur = 24; }
    c.fillStyle = col;
    c.fillText(txt, 0, 0);
    c.restore();
  };
  drawLine(line1, y1, col1);
  drawLine(line2, y2, col2);
  c.restore();
}

function drawGear(c, cx, cy, outerR, innerR, teeth, angle, strokeCol, fillCol) {
  c.save(); c.translate(cx, cy); c.rotate(angle);
  c.beginPath();
  const step = (Math.PI * 2) / (teeth * 2);
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = i * step, a1 = a0 + step * 0.55;
    const r = i % 2 === 0 ? outerR : outerR - 15;
    if (i === 0) c.moveTo(Math.cos(a0) * r, Math.sin(a0) * r);
    else c.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
    c.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
  }
  c.closePath();
  c.fillStyle = fillCol; c.strokeStyle = strokeCol; c.lineWidth = 2.8;
  c.fill(); c.stroke();
  c.beginPath(); c.arc(0, 0, innerR, 0, Math.PI * 2);
  c.fillStyle = '#0A0D14'; c.fill(); c.stroke();
  c.restore();
}

function draw3DBotCube(c, cx, cy, pulse) {
  c.save();
  const g = c.createRadialGradient(cx, cy, 4, cx, cy, 52);
  g.addColorStop(0, 'rgba(' + PAL.botRgb + ', ' + (0.35 + 0.18 * pulse) + ')');
  g.addColorStop(1, 'rgba(' + PAL.botRgb + ', 0)');
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, 52, 0, Math.PI * 2); c.fill();

  drawIsoBox(c, cx, cy + 16, -24, -24, 0, 48, 48, 44, {
    top: PAL.botTop, left: PAL.botLeft, right: PAL.botRight,
  }, PAL.botRim);

  c.fillStyle = PAL.threat;
  c.shadowColor = PAL.threat; c.shadowBlur = 12;
  c.beginPath(); c.arc(cx - 18, cy + 8, 4.5, 0, Math.PI * 2); c.fill();
  c.beginPath(); c.arc(cx - 6, cy + 14, 4.5, 0, Math.PI * 2); c.fill();
  c.shadowBlur = 0;

  c.strokeStyle = PAL.botRim; c.lineWidth = 2.6;
  c.beginPath(); c.moveTo(cx, cy - 28); c.lineTo(cx, cy - 42); c.stroke();
  c.fillStyle = pulse > 0.5 ? PAL.threat : '#E9D5FF';
  c.beginPath(); c.arc(cx, cy - 45, 4.5, 0, Math.PI * 2); c.fill();
  c.restore();
}

function drawSparks(c, cx, cy, t, count, col, spread = 85) {
  c.save();
  for (let i = 0; i < count; i++) {
    const life = (t * (1.8 + hash1(i * 3) * 1.4) + hash1(i * 7)) % 1;
    const ang = -Math.PI * 0.9 + hash1(i * 11) * Math.PI * 1.8;
    const spd = spread * (0.45 + hash1(i * 17) * 0.85);
    const sx = cx + Math.cos(ang) * spd * life;
    const sy = cy + Math.sin(ang) * spd * life + 90 * life * life;
    c.globalAlpha = Math.max(0, 1 - life * 1.25);
    c.fillStyle = col;
    c.beginPath(); c.arc(sx, sy, (1 - life) * 4.2 + 1.2, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

// ============================================================================
// ACT 1: 3D ISOMETRIC SERVER UNDER SIEGE + RISING 3D THERMAL MONOLITH + DOLLY ZOOM
// ============================================================================
function renderAct1(c, lt, dur) {
  const A = C3.act1;
  const loadP = easeInOutCubic(clamp((lt + 0.55) / (dur * 0.65)));
  const cpuPct = Math.round(lerp(A.tower_start, A.tower_end, loadP));

  const zoomOutP = easeInOutQuart(clamp((lt - (dur - 0.42)) / 0.42));
  const shakeEnv = cpuPct >= 99 ? Math.max(0, 1 - Math.abs(lt - dur * 0.62) / 0.45) : 0;
  const shakeX = Math.sin(lt * 95) * 6 * shakeEnv;
  const shakeY = Math.cos(lt * 110) * 5 * shakeEnv;

  drawStudioDarkBg(c, 'rgba(' + PAL.threatRgb + ', ' + (0.15 + 0.22 * loadP) + ')', 540, 960, 560);

  const turbineX = 365, turbineY = 935;
  c.save();
  const camScale = lerp(1.0 + 0.03 * clamp(lt / dur), 3.7, zoomOutP);
  c.translate(W / 2 + shakeX, H / 2 + shakeY);
  c.scale(camScale, camScale);
  c.translate(lerp(-W / 2, -turbineX, zoomOutP), lerp(-H / 2, -turbineY, zoomOutP));

  drawIsoFloorGrid(c, 535, 1110, 7, 74, 'rgba(255,255,255,0.045)');

  const bots = [[165, 515], [320, 472], [495, 458], [670, 476], [835, 522]];
  bots.forEach(([bx, by], i) => {
    const bob = Math.sin(lt * 4.5 + i * 1.2) * 8;
    const tx = 270 + i * 48, ty = 855 + (i % 2) * 16;
    c.save();
    c.strokeStyle = 'rgba(' + PAL.threatRgb + ', 0.28)';
    c.lineWidth = 2.8;
    c.setLineDash([7, 8]);
    c.lineDashOffset = -lt * 110;
    c.beginPath();
    c.moveTo(bx, by + bob + 26);
    c.bezierCurveTo(bx, by + 150, tx, ty - 140, tx, ty);
    c.stroke();
    c.setLineDash([]);

    for (let k = 0; k < 2; k++) {
      const baseP = (lt * (1.35 + (i % 3) * 0.2) + i * 0.21 + k * 0.5) % 1;
      for (let tr = 5; tr >= 0; tr--) {
        const p = clamp(baseP - tr * 0.022);
        const u = 1 - p;
        const px = u*u*u*bx + 3*u*u*p*bx + 3*u*p*p*tx + p*p*p*tx;
        const py = u*u*u*(by+bob+26) + 3*u*u*p*(by+150) + 3*u*p*p*(ty-140) + p*p*p*ty;
        c.fillStyle = tr === 0 ? '#FFFFFF' : 'rgba(' + PAL.threatRgb + ', ' + ((6 - tr) / 7) * 0.85 + ')';
        c.beginPath(); c.arc(px, py, tr === 0 ? 7.5 : (7 - tr * 0.9), 0, Math.PI * 2); c.fill();
      }
    }
    c.restore();
    draw3DBotCube(c, bx, by + bob, 0.5 + 0.5 * Math.sin(lt * 10 + i));
  });

  // 3D ISOMETRIC SERVER CHASSIS
  const srvOx = 370, srvOy = 1090;
  c.save();
  c.fillStyle = 'rgba(0,0,0,0.65)';
  c.beginPath(); c.ellipse(srvOx, srvOy + 38, 225, 92, 0, 0, Math.PI * 2); c.fill();
  c.restore();

  drawIsoBox(c, srvOx, srvOy, -155, -130, 0, 310, 260, 44, {
    top: '#171D2B', left: '#0E121D', right: '#090C14',
  }, 'rgba(255,255,255,0.16)');

  for (let b = 0; b < 3; b++) {
    const bz = 52 + b * 42;
    drawIsoBox(c, srvOx, srvOy, -142, -118, bz, 284, 236, 32, {
      top: b === 2 ? '#1F2538' : '#151B28', left: '#111623', right: '#0A0E17',
    }, b === 2 ? 'rgba(255, 184, 48, 0.65)' : 'rgba(' + PAL.threatRgb + ', 0.35)');
    const lp1 = isoPt(srvOx, srvOy, -110, 118, bz + 16);
    const lp2 = isoPt(srvOx, srvOy, 85, 118, bz + 16);
    c.save();
    c.strokeStyle = b === 2 ? PAL.warn : PAL.threat;
    c.lineWidth = 4; c.shadowColor = c.strokeStyle; c.shadowBlur = 12;
    c.beginPath(); c.moveTo(lp1[0], lp1[1]); c.lineTo(lp2[0], lp2[1]); c.stroke();
    c.restore();
  }

  // Spinning Core Turbine
  const spin = lt * (3.8 + loadP * 6.0);
  const tGlow = c.createRadialGradient(turbineX, turbineY, 10, turbineX, turbineY, 115);
  tGlow.addColorStop(0, 'rgba(255, 140, 48, 0.55)'); tGlow.addColorStop(1, 'rgba(255, 140, 48, 0)');
  c.fillStyle = tGlow; c.beginPath(); c.arc(turbineX, turbineY, 115, 0, Math.PI * 2); c.fill();

  c.save();
  c.translate(turbineX, turbineY);
  c.scale(1.0, 0.62);
  drawGear(c, 0, 0, 82, 34, 12, spin, PAL.warn, '#24140D');
  c.restore();
  drawSparks(c, turbineX, turbineY - 12, lt, 14, PAL.warn, 95);

  // Floating Endpoint Pill (fades smoothly on dolly-zoom!)
  const rejCount = Math.floor(lerp(A.counter_start, A.counter_end, clamp((lt + 0.35) / (dur * 0.78))));
  c.save();
  c.globalAlpha = clamp(1 - zoomOutP * 2.4);
  c.fillStyle = 'rgba(10, 12, 18, 0.88)';
  c.strokeStyle = 'rgba(' + PAL.threatRgb + ', 0.72)'; c.lineWidth = 2.2;
  rrect(c, 134, 738, 455, 58, 14); c.fill(); c.stroke();
  c.fillStyle = '#FFFFFF';
  fitMono(c, A.endpoint, 21, 210, 16);
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(A.endpoint, 158, 768);
  c.fillStyle = PAL.threat;
  const cntStr = A.counter_prefix + ' · ' + rejCount.toLocaleString();
  fitMono(c, cntStr, 21, 200, 15);
  c.textAlign = 'right';
  c.fillText(cntStr, 566, 768);
  c.restore();

  // 3D ISOMETRIC RISING THERMAL MONOLITH TOWER
  const monOx = 825, monOy = 1105;
  c.save();
  c.fillStyle = 'rgba(0,0,0,0.6)';
  c.beginPath(); c.ellipse(monOx, monOy + 18, 105, 48, 0, 0, Math.PI * 2); c.fill();
  c.restore();

  const totalSlabs = 12;
  const litSlabs = Math.ceil((cpuPct / 100) * totalSlabs);
  for (let s = 0; s < totalSlabs; s++) {
    const sz = s * 28;
    const isLit = s < litSlabs;
    let topC = '#1A202E', leftC = '#121622', rightC = '#0B0E17', rim = 'rgba(255,255,255,0.08)';
    if (isLit) {
      if (s < 5) { topC = PAL.fix; leftC = PAL.fixDark; rightC = PAL.fixDeep; rim = PAL.fixRim; }
      else if (s < 8) { topC = PAL.warn; leftC = PAL.warnDark; rightC = PAL.warnDeep; rim = '#FFE08A'; }
      else { topC = PAL.threat; leftC = PAL.threatDark; rightC = PAL.threatDeep; rim = PAL.threatRim; }
    }
    drawIsoBox(c, monOx, monOy, -64, -64, sz, 128, 128, 21, { top: topC, left: leftC, right: rightC }, rim);
  }
  if (cpuPct >= 95) {
    const ringP = (lt * 1.9) % 1;
    c.save();
    c.strokeStyle = 'rgba(' + PAL.threatRgb + ', ' + (1 - ringP) * 0.7 + ')';
    c.lineWidth = 3;
    c.beginPath(); c.ellipse(monOx, monOy - 340 - ringP * 40, 50 + ringP * 75, 22 + ringP * 32, 0, 0, Math.PI * 2); c.stroke();
    c.restore();
  }
  c.save();
  c.font = '800 62px "IBM Plex Mono", monospace'; c.textAlign = 'center';
  c.fillStyle = cpuPct >= 95 ? PAL.threat : PAL.warn;
  c.shadowColor = c.fillStyle; c.shadowBlur = 22;
  c.fillText(cpuPct + '%', monOx, 695);
  c.shadowBlur = 0; c.fillStyle = '#CBD5E1';
  fitMono(c, A.tower_label, 22, 230, 16);
  c.fillText(A.tower_label, monOx, 738);
  c.restore();

  // FOREGROUND VICTIM BAR
  const by = 1320;
  c.save();
  c.fillStyle = '#0B121B';
  c.strokeStyle = 'rgba(' + PAL.threatRgb + ', 0.78)'; c.lineWidth = 2.8;
  rrect(c, 74, by - 46, W - 148, 92, 20); c.fill(); c.stroke();

  c.fillStyle = 'rgba(56, 189, 248, 0.16)';
  c.strokeStyle = PAL.shield; c.lineWidth = 2.2;
  rrect(c, 96, by - 28, 212, 56, 12); c.fill(); c.stroke();
  c.fillStyle = '#BAE6FD';
  fitMono(c, A.victim_badge, 21, 190, 15);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(A.victim_badge, 202, by + 1);

  const pktX = lerp(340, 505, easeOutCubic(clamp((lt % 1.8) / 0.85)));
  c.strokeStyle = 'rgba(' + PAL.fixRgb + ', 0.35)'; c.lineWidth = 3;
  c.beginPath(); c.moveTo(316, by); c.lineTo(558, by); c.stroke();
  c.fillStyle = PAL.fix; c.shadowColor = PAL.fix; c.shadowBlur = 14;
  rrect(c, pktX - 24, by - 14, 48, 28, 7); c.fill(); c.shadowBlur = 0;

  c.strokeStyle = 'rgba(255,255,255,0.16)'; c.lineWidth = 4.5;
  c.beginPath(); c.arc(598, by, 18, 0, Math.PI * 2); c.stroke();
  c.strokeStyle = PAL.threat;
  c.beginPath(); c.arc(598, by, 18, lt * 7, lt * 7 + Math.PI * 1.2); c.stroke();

  const waitS = lerp(A.wait_start, A.wait_end, loadP).toFixed(1);
  const failStr = waitS + 's · ' + A.victim_fail;
  c.fillStyle = '#FFFFFF';
  fitMono(c, failStr, 24, 355, 16);
  c.textAlign = 'left';
  c.fillText(failStr, 630, by + 1);
  c.restore();

  c.restore(); // end camera transform

  c.save();
  c.globalAlpha = 1 - easeOutCubic(zoomOutP * 1.4);
  drawPillTag(c, A.tag, '#FFFFFF', '#06070B', 132, -1.8);
  drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', PAL.threat, 236, 334, 100, false);
  c.restore();

  drawCinemaVignette(c, 0.36);
}

// ============================================================================
// ACT 2: COLOSSAL 12-RING MACHINED STEEL MECHANISM VAULT
// ============================================================================
function renderAct2(c, lt, dur) {
  const A = C3.act2;
  const enterP = easeOutExpo(clamp(lt / 0.42));
  const cycleP = easeInOutCubic(clamp((lt + 0.18) / (dur * 0.50)));
  const activeRounds = Math.min(12, Math.max(1, Math.ceil(cycleP * 12)));
  const dialVal = Math.round(lerp(A.dial_start, A.dial_end, cycleP));

  drawStudioDarkBg(c, 'rgba(255, 174, 42, ' + (0.14 + 0.14 * cycleP) + ')', W / 2, 835, 490);
  drawPillTag(c, A.tag, PAL.warn, '#090A0E', 132, 1.4);
  drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', PAL.warn, 236, 334, 100, false);

  c.save();
  c.fillStyle = 'rgba(56, 189, 248, 0.11)';
  c.strokeStyle = 'rgba(56, 189, 248, 0.45)'; c.lineWidth = 2;
  rrect(c, 74, 418, 368, 74, 16); c.fill(); c.stroke();
  c.fillStyle = '#7DD3FC';
  fitMono(c, A.left_label, 19, 320, 14);
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(A.left_label, 98, 444);
  c.fillStyle = '#FFFFFF';
  fitMono(c, A.left_val, 24, 320, 17);
  c.fillText(A.left_val, 98, 472);

  c.fillStyle = 'rgba(255, 184, 48, 0.14)';
  c.strokeStyle = 'rgba(255, 184, 48, 0.62)';
  rrect(c, W - 442, 418, 368, 74, 16); c.fill(); c.stroke();
  c.fillStyle = '#FFD166';
  fitMono(c, A.right_label, 19, 320, 14);
  c.textAlign = 'right';
  c.fillText(A.right_label, W - 98, 444);
  c.fillStyle = '#FFFFFF';
  fitMono(c, A.right_val, 24, 320, 17);
  c.fillText(A.right_val, W - 98, 472);
  c.restore();

  const cx = W / 2, cy = 835;
  c.save();
  const vaultScale = lerp(1.24, 1.0, enterP);
  c.translate(cx, cy); c.scale(vaultScale, vaultScale);

  c.fillStyle = '#0A0D15'; c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = 2;
  c.beginPath(); c.arc(0, 0, 326, 0, Math.PI * 2); c.fill(); c.stroke();

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const major = i % 5 === 0;
    const r0 = 294, r1 = major ? 318 : 307;
    c.strokeStyle = i <= cycleP * 60 ? PAL.warn : 'rgba(255,255,255,0.14)';
    c.lineWidth = major ? 3.5 : 2;
    c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); c.stroke();
  }

  for (let r = 0; r < 12; r++) {
    const radius = 104 + r * 15.4;
    const locked = r < activeRounds;
    const dir = r % 2 === 0 ? 1 : -1;
    const rot = locked ? (r * 0.45 * dir) : (lt * (2.1 + r * 0.18) * dir);
    c.save(); c.rotate(rot);
    c.strokeStyle = locked ? (r >= 9 ? PAL.threat : PAL.warn) : 'rgba(255,255,255,0.14)';
    c.lineWidth = locked ? 9 : 4.8; c.lineCap = 'round';
    if (locked && r === activeRounds - 1) { c.shadowColor = PAL.warn; c.shadowBlur = 18; }
    for (let seg = 0; seg < 3; seg++) {
      const a0 = seg * ((Math.PI * 2) / 3) + 0.17;
      c.beginPath(); c.arc(0, 0, radius, a0, a0 + 1.58); c.stroke();
    }
    c.restore();
  }

  c.fillStyle = '#090C13'; c.strokeStyle = cycleP >= 0.96 ? PAL.threat : PAL.warn; c.lineWidth = 4.5;
  c.beginPath(); c.arc(0, 0, 91, 0, Math.PI * 2); c.fill(); c.stroke();

  const dStr = dialVal + A.dial_unit;
  c.fillStyle = '#FFFFFF';
  fitMono(c, dStr, 48, 158, 28);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(dStr, 0, -9);
  c.fillStyle = PAL.warn;
  c.font = '700 18px "IBM Plex Mono", monospace';
  c.fillText(A.dial_rounds_label + ' ' + String(activeRounds).padStart(2, '0') + '/12', 0, 31);
  c.restore();

  const mathP = springOut(clamp((lt - dur * 0.45) / 0.65));
  c.save();
  c.globalAlpha = 0.20 + 0.80 * clamp(mathP);
  const my = 1265;
  c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(96, my - 64); c.lineTo(W - 96, my - 64); c.stroke();

  fitMono(c, A.math_top, 30, W - 120, 18);
  c.fillStyle = '#CBD5E1'; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(A.math_top, W / 2, my - 22);

  c.save();
  c.translate(W / 2, my + 48);
  const sc = lerp(0.82, 1.0, mathP);
  let bsz = 66;
  c.font = '800 ' + bsz + 'px ' + DISPLAY_FONT;
  while (bsz > 40 && c.measureText(A.math_bottom).width * CONDENSE_X > W - 100) { bsz -= 3; c.font = '800 ' + bsz + 'px ' + DISPLAY_FONT; }
  c.scale(CONDENSE_X * sc, sc);
  c.fillStyle = PAL.threat;
  c.shadowColor = 'rgba(' + PAL.threatRgb + ', 0.45)'; c.shadowBlur = 22;
  c.fillText(A.math_bottom, 0, 0);
  c.restore();
  c.restore();

  drawCinemaVignette(c, 0.36);
}

// ============================================================================
// ACT 3: 3D ISOMETRIC 4-CORE SILICON DIE + 3D CUBE AVALANCHE QUEUE
// ============================================================================
function renderAct3(c, lt, dur) {
  const A = C3.act3;
  drawStudioDarkBg(c, 'rgba(' + PAL.threatRgb + ', 0.18)', W / 2, 860, 520);
  drawPillTag(c, A.tag, PAL.threat, '#FFFFFF', 132, -1.4);
  drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', PAL.threat, 236, 334, 102, false);

  const chipOx = 540, chipOy = 765;
  drawIsoFloorGrid(c, chipOx, chipOy + 80, 6, 72, 'rgba(' + PAL.threatRgb + ', 0.065)');

  drawIsoBox(c, chipOx, chipOy, -200, -170, 0, 400, 340, 26, {
    top: '#141B29', left: '#0C111C', right: '#080B13',
  }, 'rgba(255, 184, 48, 0.45)');

  for (let p = 0; p < 10; p++) {
    const px = -165 + p * 36;
    const pt1 = isoPt(chipOx, chipOy, px, 170, 10);
    c.fillStyle = '#EAB308'; c.fillRect(pt1[0] - 4, pt1[1] - 3, 8, 12);
    const pt2 = isoPt(chipOx, chipOy, 200, -135 + p * 30, 10);
    c.fillRect(pt2[0] - 4, pt2[1] - 3, 8, 12);
  }

  const coreCoords = [
    { x: -165, y: -138, lbl: A.core_labels[0] },
    { x: 15, y: -138, lbl: A.core_labels[1] },
    { x: -165, y: 12, lbl: A.core_labels[2] },
    { x: 15, y: 12, lbl: A.core_labels[3] },
  ];
  coreCoords.forEach((cr, idx) => {
    const pulse = 0.5 + 0.5 * Math.sin(lt * 7.5 + idx * 1.5);
    const lift = 34 + pulse * 8;
    drawIsoBox(c, chipOx, chipOy, cr.x, cr.y, 26, 150, 124, lift, {
      top: idx % 2 === 0 ? PAL.threat : PAL.threatDark, left: PAL.threatDark, right: PAL.threatDeep,
    }, PAL.threatRim);
    const cp = isoPt(chipOx, chipOy, cr.x + 75, cr.y + 62, 26 + lift + 2);
    c.save();
    c.fillStyle = '#FFFFFF'; fitMono(c, cr.lbl, 22, 130, 15);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(cr.lbl, cp[0], cp[1] - 8);
    c.fillStyle = '#FFE4E8'; fitMono(c, A.core_sub, 16, 136, 12);
    c.fillText(A.core_sub, cp[0], cp[1] + 14);
    c.restore();
  });
  drawSparks(c, chipOx, chipOy - 40, lt, 16, PAL.warn, 120);

  const qy = 1040;
  const qCount = Math.floor(lerp(A.queue_start, A.queue_end, easeOutExpo(clamp(lt / (dur * 0.62)))));
  c.save();
  c.fillStyle = '#94A3B8'; fitMono(c, A.queue_label, 23, 440, 16); c.textAlign = 'left';
  c.fillText(A.queue_label, 82, qy);
  c.fillStyle = PAL.threat;
  const qStr = qCount.toLocaleString() + ' ' + A.queue_unit;
  fitMono(c, qStr, 31, 460, 20); c.textAlign = 'right';
  c.fillText(qStr, W - 82, qy);
  c.restore();

  const baseOx = 165, baseOy = 1155;
  let buyerScreen = [760, 1185];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 10; col++) {
      const idx = row * 10 + col;
      const isBuyer = row === 1 && col === 8;
      const cx = baseOx + col * 84 - row * 18, cy = baseOy + row * 68;
      const bob = isBuyer ? Math.sin(lt * 8) * 5 : Math.sin(lt * 11 + idx * 0.7) * 2.5;
      const cubeH = isBuyer ? 52 : (32 + (idx % 3) * 9);
      if (isBuyer) {
        buyerScreen = [cx, cy - cubeH * 0.4];
        const bg = c.createRadialGradient(cx, cy - 10, 4, cx, cy - 10, 68);
        bg.addColorStop(0, 'rgba(' + PAL.fixRgb + ', 0.55)'); bg.addColorStop(1, 'rgba(' + PAL.fixRgb + ', 0)');
        c.fillStyle = bg; c.beginPath(); c.arc(cx, cy - 10, 68, 0, Math.PI * 2); c.fill();
      }
      drawIsoBox(c, cx, cy + bob, -22, -22, 0, 44, 44, cubeH, isBuyer
        ? { top: PAL.fix, left: PAL.fixDark, right: PAL.fixDeep }
        : { top: col % 2 === 0 ? PAL.threat : PAL.threatDark, left: PAL.threatDark, right: PAL.threatDeep },
        isBuyer ? PAL.fixRim : 'rgba(255, 163, 174, 0.45)');
    }
  }

  c.save();
  c.strokeStyle = PAL.fix; c.lineWidth = 4;
  c.beginPath(); c.moveTo(buyerScreen[0] - 185, 1318);
  c.quadraticCurveTo(buyerScreen[0] - 20, 1318, buyerScreen[0], buyerScreen[1] + 44); c.stroke();
  c.fillStyle = PAL.fix;
  c.beginPath(); c.moveTo(buyerScreen[0], buyerScreen[1] + 36);
  c.lineTo(buyerScreen[0] - 11, buyerScreen[1] + 56); c.lineTo(buyerScreen[0] + 11, buyerScreen[1] + 56);
  c.closePath(); c.fill();

  c.fillStyle = PAL.fixRim;
  let cs = 30;
  c.font = '800 ' + cs + 'px "Plus Jakarta Sans", sans-serif';
  while (cs > 20 && c.measureText(A.buried_callout).width > buyerScreen[0] - 250) { cs -= 2; c.font = '800 ' + cs + 'px "Plus Jakarta Sans", sans-serif'; }
  c.textAlign = 'right';
  c.fillText(A.buried_callout, buyerScreen[0] - 200, 1326);

  c.fillStyle = '#E2E8F0';
  let bpSz = 30;
  c.font = '700 ' + bpSz + 'px "Plus Jakarta Sans", sans-serif';
  while (bpSz > 20 && c.measureText(A.bottom_punch).width > W - 120) { bpSz -= 1; c.font = '700 ' + bpSz + 'px "Plus Jakarta Sans", sans-serif'; }
  c.textAlign = 'center';
  c.fillText(A.bottom_punch, W / 2, 1396);
  c.restore();

  drawCinemaVignette(c, 0.35);
}

// ============================================================================
// ACT 4: TORN-PAPER WIPE -> SUNLIT EDITORIAL DESK (3D STACKING TOWERS + WORLD MAP)
// ============================================================================
const WORLD_DOTS = [
  [18,28],[22,26],[26,25],[30,27],[20,33],[24,32],[28,33],[32,34],[23,39],[27,39],[30,40],[26,45],
  [31,55],[34,54],[37,57],[33,61],[36,62],[38,65],[34,68],[35,74],
  [48,25],[51,24],[55,25],[58,26],[49,30],[52,30],[56,31],[59,30],[51,35],[55,35],
  [49,44],[53,43],[57,44],[60,46],[51,50],[55,50],[59,51],[53,57],[57,58],[55,65],
  [64,26],[69,25],[74,26],[79,27],[84,29],[66,32],[71,32],[76,33],[81,34],[85,36],[69,39],[74,39],[79,40],[83,42],[75,46],[80,48],
  [81,60],[85,61],[88,63],[83,66],[87,67],
];
const BOT_PINS = [
  { x: 24, y: 36 }, { x: 29, y: 31 }, { x: 35, y: 63 }, { x: 49, y: 29 },
  { x: 54, y: 28 }, { x: 53, y: 52 }, { x: 71, y: 40 }, { x: 78, y: 35 },
  { x: 85, y: 35 }, { x: 86, y: 65 }, { x: 66, y: 34 }, { x: 82, y: 33 },
  { x: 21, y: 30 }, { x: 58, y: 48 },
];

function drawEditorialStamp(c, text, x, y, tiltDeg, p, col = PAL.paperStamp) {
  if (p <= 0.01) return;
  const sc = lerp(1.75, 1.0, easeOutBack(clamp(p)));
  c.save();
  c.globalAlpha = clamp(p * 2.0);
  c.translate(x, y); c.rotate((tiltDeg * Math.PI) / 180); c.scale(sc, sc);
  fitMono(c, text, 36, W - 210, 22);
  const tw = c.measureText(text).width + 52;
  c.fillStyle = 'rgba(200, 30, 50, 0.11)'; c.strokeStyle = col; c.lineWidth = 6;
  rrect(c, -tw / 2, -37, tw, 74, 10); c.fill(); c.stroke();
  c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(text, 0, 2);
  c.restore();

  if (p > 0.15 && p < 0.95) {
    const dp = (p - 0.15) / 0.80;
    c.save();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + 0.3, dist = 120 + dp * 165;
      c.globalAlpha = (1 - dp) * 0.45; c.fillStyle = col;
      c.beginPath(); c.arc(x + Math.cos(a) * dist * 1.4, y + Math.sin(a) * dist * 0.45, (1 - dp) * 5 + 1.5, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
}

function drawCursor(c, x, y, clicking) {
  c.save(); c.translate(x, y);
  if (clicking) {
    c.strokeStyle = 'rgba(14, 165, 233, 0.65)'; c.lineWidth = 4;
    c.beginPath(); c.arc(0, 0, 26, 0, Math.PI * 2); c.stroke();
  }
  c.fillStyle = '#0F172A'; c.strokeStyle = '#FFFFFF'; c.lineWidth = 3;
  c.beginPath();
  c.moveTo(0, 0); c.lineTo(0, 38); c.lineTo(10, 29); c.lineTo(18, 44);
  c.lineTo(25, 40); c.lineTo(17, 25); c.lineTo(30, 24); c.closePath();
  c.fill(); c.stroke(); c.restore();
}

function renderAct4Content(c, lt, dur) {
  const A = C3.act4;
  c.drawImage(paperCanvas, 0, 0);

  c.fillStyle = '#06070B';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); c.lineTo(W, 54);
  for (let x = W; x >= 0; x -= 32) c.lineTo(x, 40 + Math.sin(x * 0.11) * 8 + Math.cos(x * 0.27) * 4);
  c.closePath(); c.fill();

  const splitT = dur * 0.52;
  const stamp1T = splitT * 0.56;
  const stamp2T = splitT + (dur - splitT) * 0.48;
  const sh = Math.max(Math.max(0, 1 - Math.abs(lt - stamp1T - 0.08) / 0.20), Math.max(0, 1 - Math.abs(lt - stamp2T - 0.08) / 0.20));
  c.save();
  c.translate(Math.sin(lt * 110) * 7 * sh, Math.cos(lt * 125) * 6 * sh);

  drawPillTag(c, A.tag, '#111319', '#F5EFE3', 132, -1.5);
  drawPunchHeadline(c, A.title_l1, A.title_l2, '#111319', PAL.paperStamp, 236, 334, 102, true);

  const panP = easeInOutQuart(clamp((lt - (splitT - 0.28)) / 0.52));
  const slideOffset = -panP * W;

  if (panP < 0.99) {
    c.save(); c.translate(slideOffset, 0);

    const clickT = Math.min(0.65, splitT * 0.14);
    const isOn = lt >= clickT;
    const tx = W / 2 - 230, ty = 412;
    c.fillStyle = '#FFFFFF';
    c.strokeStyle = isOn ? PAL.paperStamp : 'rgba(17,19,25,0.22)'; c.lineWidth = 3;
    rrect(c, tx, ty, 460, 72, 36); c.fill(); c.stroke();
    c.fillStyle = '#111319';
    fitMono(c, A.toggle_label, 23, 275, 16);
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(A.toggle_label, tx + 32, ty + 37);

    const swP = easeOutCubic(clamp((lt - clickT) / 0.18));
    c.fillStyle = isOn ? PAL.paperStamp : '#CBD5E1';
    rrect(c, tx + 338, ty + 16, 94, 40, 20); c.fill();
    c.fillStyle = '#FFFFFF';
    c.beginPath(); c.arc(tx + lerp(358, 412, swP), ty + 36, 15, 0, Math.PI * 2); c.fill();

    // Serrated-edge white paper invoice
    const rx = 68, ry = 532, rw = 570, rh = 655;
    c.save();
    c.shadowColor = 'rgba(20, 24, 34, 0.16)'; c.shadowBlur = 36; c.shadowOffsetY = 18;
    c.fillStyle = '#FFFFFF';
    c.beginPath();
    c.moveTo(rx + 16, ry); c.lineTo(rx + rw - 16, ry);
    c.quadraticCurveTo(rx + rw, ry, rx + rw, ry + 16);
    c.lineTo(rx + rw, ry + rh - 14);
    for (let sx = rx + rw; sx >= rx; sx -= 22) {
      c.lineTo(sx - 11, ry + rh);
      c.lineTo(Math.max(rx, sx - 22), ry + rh - 14);
    }
    c.lineTo(rx, ry + 16); c.quadraticCurveTo(rx, ry, rx + 16, ry);
    c.closePath(); c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.strokeStyle = 'rgba(17,19,25,0.12)'; c.lineWidth = 2; c.stroke();

    const scaleP = easeInOutCubic(clamp((lt - clickT) / (splitT * 0.56)));
    const srvCount = Math.round(lerp(A.fleet_start, A.fleet_end, scaleP));
    const bill = Math.round(lerp(A.bill_start, A.bill_end, scaleP));

    c.fillStyle = '#64748B'; fitMono(c, A.invoice_header, 19, rw - 68, 14); c.textAlign = 'left';
    c.fillText(A.invoice_header, rx + 34, ry + 54);
    c.fillStyle = '#111319'; c.font = '800 31px "Plus Jakarta Sans", sans-serif';
    c.fillText(srvCount + A.fleet_unit, rx + 34, ry + 106);

    c.strokeStyle = '#E2E8F0'; c.lineWidth = 2; c.setLineDash([7, 7]);
    c.beginPath(); c.moveTo(rx + 34, ry + 148); c.lineTo(rx + rw - 34, ry + 148); c.stroke();
    c.setLineDash([]);

    const deltaBill = Math.max(0, bill - A.bill_start);
    const rows = [
      [A.row1_k, A.row1_v],
      [A.row2_k + ' (+' + Math.max(0, srvCount - A.fleet_start) + ')', '+$' + deltaBill.toLocaleString()],
      [A.row3_k, A.row3_v],
      [A.row4_k, A.row4_v],
    ];
    rows.forEach(([k, v], i) => {
      const iy = ry + 206 + i * 62;
      c.font = '600 22px "Inter", sans-serif'; c.fillStyle = '#475569'; c.textAlign = 'left';
      c.fillText(k, rx + 34, iy);
      c.font = '800 23px "IBM Plex Mono", monospace';
      c.fillStyle = i === 1 || i === 3 ? PAL.paperStamp : '#111319'; c.textAlign = 'right';
      c.fillText(v, rx + rw - 34, iy);
    });

    c.fillStyle = '#64748B'; fitMono(c, A.bill_label, 19, rw - 68, 14); c.textAlign = 'left';
    c.fillText(A.bill_label, rx + 34, ry + 486);

    c.fillStyle = PAL.paperStamp;
    const bStr = '$' + bill.toLocaleString() + A.bill_unit;
    fitMono(c, bStr, 60, rw - 68, 34);
    c.fillText(bStr, rx + 34, ry + 558);
    c.restore();

    // 3D STACKING SERVER TOWERS
    const towerOx = 835, towerOy = 1105;
    c.save(); c.fillStyle = 'rgba(17, 19, 25, 0.14)';
    c.beginPath(); c.ellipse(towerOx, towerOy + 28, 155, 62, 0, 0, Math.PI * 2); c.fill(); c.restore();

    const maxBlocks = Math.ceil(lerp(4, 24, scaleP));
    for (let idx = 0; idx < maxBlocks; idx++) {
      const layer = Math.floor(idx / 4), pos = idx % 4;
      const gx = (pos % 2) * 78 - 78, gy = Math.floor(pos / 2) * 78 - 78;
      const appear = clamp((scaleP * 24 - idx) * 1.4);
      const gz = layer * 54 + lerp(280, 0, springOut(appear));
      const hot = layer >= 2;
      drawIsoBox(c, towerOx, towerOy, gx, gy, gz, 68, 68, 46, hot
        ? { top: '#FB7185', left: '#E11D48', right: '#9F1239' }
        : { top: '#475569', left: '#334155', right: '#1E293B' },
        hot ? '#FFE4E6' : '#94A3B8');
    }

    if (lt < 1.55) {
      const cP = easeInOutCubic(clamp(lt / Math.max(0.15, clickT)));
      c.save(); c.globalAlpha = lt > 1.15 ? clamp(1 - (lt - 1.15) / 0.4) : 1;
      drawCursor(c, lerp(740, tx + 385, cP), lerp(690, ty + 36, cP), Math.abs(lt - clickT) < 0.16);
      c.restore();
    }

    drawEditorialStamp(c, A.stamp_a, W / 2, 1285, -3.0, clamp((lt - stamp1T) / 0.32));
    c.restore();
  }

  if (panP > 0.01) {
    const st = Math.max(0, lt - splitT), sdur = Math.max(0.5, dur - splitT);
    c.save(); c.translate(slideOffset + W, 0);

    c.save();
    c.font = '800 34px "Plus Jakarta Sans", sans-serif'; c.fillStyle = '#334155'; c.textAlign = 'center';
    c.fillText(A.naive_quote, W / 2, 444);
    const qw = Math.min(720, c.measureText(A.naive_quote).width + 24);
    const sw = qw * easeOutCubic(clamp((st - 0.12) / 0.30));
    c.strokeStyle = PAL.paperStamp; c.lineWidth = 6;
    c.beginPath(); c.moveTo(W / 2 - qw / 2, 437); c.lineTo(W / 2 - qw / 2 + sw, 437); c.stroke();
    c.restore();

    const mx = 68, my = 496, mw = W - 136, mh = 640;
    c.save();
    c.shadowColor = 'rgba(17, 19, 25, 0.15)'; c.shadowBlur = 36; c.shadowOffsetY = 18;
    c.fillStyle = '#FFFFFF'; rrect(c, mx, my, mw, mh, 24); c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.strokeStyle = 'rgba(17,19,25,0.12)'; c.lineWidth = 2; c.stroke();

    for (const [dx, dy] of WORLD_DOTS) {
      c.fillStyle = 'rgba(15, 23, 42, 0.22)';
      c.beginPath(); c.arc(mx + (dx / 100) * mw, my + (dy / 100) * mh, 6.8, 0, Math.PI * 2); c.fill();
    }

    const tx = mx + mw * 0.36, ty = my + mh * 0.34;
    c.fillStyle = '#0F172A'; rrect(c, tx - 62, ty - 22, 124, 44, 10); c.fill();
    c.fillStyle = '#FFFFFF'; fitMono(c, A.hub_label, 17, 110, 12);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(A.hub_label, tx, ty + 1);

    const b1x = mx + mw * 0.56, b1y = my + mh * 0.28;
    c.fillStyle = '#94A3B8'; c.beginPath(); c.arc(b1x, b1y, 10, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#475569'; c.lineWidth = 3.5;
    c.beginPath(); c.moveTo(b1x - 14, b1y - 14); c.lineTo(b1x + 14, b1y + 14); c.stroke();
    c.beginPath(); c.moveTo(b1x + 14, b1y - 14); c.lineTo(b1x - 14, b1y + 14); c.stroke();

    const erupt = clamp((st - 0.15) / (sdur * 0.52));
    const shown = Math.floor(erupt * BOT_PINS.length);
    for (let i = 0; i < shown; i++) {
      const pin = BOT_PINS[i];
      const px = mx + (pin.x / 100) * mw, py = my + (pin.y / 100) * mh;
      const midX = (px + tx) / 2, midY = Math.min(py, ty) - 92;
      c.strokeStyle = 'rgba(200, 30, 50, 0.34)'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(midX, midY, tx, ty); c.stroke();

      const bp = (st * 1.3 + i * 0.19) % 1, u = 1 - bp;
      const qx = u*u*px + 2*u*bp*midX + bp*bp*tx, qy = u*u*py + 2*u*bp*midY + bp*bp*ty;
      c.fillStyle = '#E11D48'; c.beginPath(); c.arc(qx, qy, 5.5, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(225, 29, 72, 0.20)';
      c.beginPath(); c.arc(px, py, 16 + Math.sin(st * 10 + i) * 4, 0, Math.PI * 2); c.fill();
      c.fillStyle = '#E11D48'; c.beginPath(); c.arc(px, py, 7.5, 0, Math.PI * 2); c.fill();
    }

    const mCount = Math.round(lerp(A.map_start, A.map_end, easeOutExpo(erupt)));
    const mStr = A.map_metric_prefix + ' ' + mCount.toLocaleString() + '  ' + A.map_suffix;
    c.fillStyle = '#111319'; fitMono(c, mStr, 27, mw - 60, 17); c.textAlign = 'center';
    c.fillText(mStr, W / 2, my + mh - 36);
    c.restore();

    drawEditorialStamp(c, A.stamp_b, W / 2, 1275, 2.2, clamp((lt - stamp2T) / 0.32));
    c.restore();
  }
  c.restore();
}

function renderAct4(c, lt, dur) {
  const wipeP = easeOutExpo(clamp(lt / 0.42));
  if (wipeP < 0.995) {
    renderAct3(c, ACTS.act3_bottleneck ? ACTS.act3_bottleneck.dur : 6, ACTS.act3_bottleneck ? ACTS.act3_bottleneck.dur : 6);
    c.save();
    const edgeY = lerp(H + 100, -80, wipeP);
    c.beginPath(); c.moveTo(0, H); c.lineTo(W, H); c.lineTo(W, edgeY);
    for (let x = W; x >= 0; x -= 28) c.lineTo(x, edgeY + Math.sin(x * 0.08) * 18 + Math.cos(x * 0.22) * 10);
    c.closePath();
    c.shadowColor = 'rgba(0,0,0,0.65)'; c.shadowBlur = 45; c.shadowOffsetY = -18;
    c.fillStyle = '#F6F0E4'; c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.clip();
    renderAct4Content(c, lt, dur);
    c.restore();
  } else {
    renderAct4Content(c, lt, dur);
  }
}

// ============================================================================
// ACT 5: CONTINUOUS FULL-STAGE 3D DEFENSE ARCHITECTURE (ZERO FLAT BOXES!)
// ============================================================================
function renderAct5(c, lt, dur) {
  const A = C3.act5;
  drawStudioDarkBg(c, 'rgba(' + PAL.fixRgb + ', 0.16)', W / 2, 920, 560);
  drawIsoFloorGrid(c, W / 2, 1140, 8, 72, 'rgba(' + PAL.fixRgb + ', 0.045)');

  drawPillTag(c, A.tag, PAL.fix, '#041410', 132, -1.2);
  drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', PAL.fix, 236, 334, 98, false);

  const g1P = springOut(clamp((lt - 0.15) / 0.65));
  const g2P = springOut(clamp((lt - dur * 0.28) / 0.65));
  const g3P = springOut(clamp((lt - dur * 0.52) / 0.65));

  // ZONE 01: 3D TOKEN VESSEL + HOLOGRAPHIC FORCE-FIELD RICOCHET
  c.save();
  c.globalAlpha = 0.25 + 0.75 * clamp(g1P);
  c.fillStyle = PAL.shield; fitMono(c, A.z1_title, 22, 520, 16); c.textAlign = 'left';
  c.fillText(A.z1_title, 76, 422);
  c.fillStyle = PAL.fixRim; fitMono(c, A.z1_badge, 22, 400, 15); c.textAlign = 'right';
  c.fillText(A.z1_badge, W - 76, 422);

  const bkx = 225, bky = 588;
  drawIsoBox(c, bkx, bky, -48, -48, 0, 96, 96, 20, { top: '#0C4A6E', left: '#082F49', right: '#041D30' }, PAL.shield);
  for (let tk = 0; tk < 4; tk++) {
    const floatZ = 28 + tk * 26 + Math.sin(lt * 4 + tk) * 3;
    drawIsoBox(c, bkx, bky, -32, -32, floatZ, 64, 64, 14, {
      top: tk < 3 ? PAL.fix : 'rgba(' + PAL.fixRgb + ', 0.45)', left: PAL.fixDark, right: PAL.fixDeep,
    }, PAL.fixRim);
  }
  c.fillStyle = '#7DD3FC'; fitMono(c, A.vessel_label, 18, 220, 13); c.textAlign = 'center';
  c.fillText(A.vessel_label, bkx, 650);

  const arcX = 495, arcY = 548;
  c.save();
  c.strokeStyle = PAL.shield; c.lineWidth = 7; c.shadowColor = PAL.shield; c.shadowBlur = 24;
  c.beginPath(); c.arc(arcX + 95, arcY, 138, Math.PI * 0.66, Math.PI * 1.34); c.stroke();
  c.shadowBlur = 0;

  for (let b = 0; b < 5; b++) {
    const bp = (lt * 1.55 + b * 0.21) % 1;
    const hit = bp > 0.45, sy = 472 + b * 38, hitX = arcX - 38;
    if (!hit) {
      const px = lerp(310, hitX, bp / 0.45);
      c.strokeStyle = 'rgba(' + PAL.threatRgb + ', 0.55)'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(px - 28, sy); c.lineTo(px, sy); c.stroke();
      c.fillStyle = PAL.threat; c.beginPath(); c.arc(px, sy, 8.5, 0, Math.PI * 2); c.fill();
    } else {
      const rp = (bp - 0.45) / 0.55;
      const rx = hitX - rp * 115, ry = sy + rp * rp * 145 - rp * 35;
      if (rp < 0.25) {
        c.fillStyle = 'rgba(125, 211, 252, ' + (1 - rp * 4) + ')';
        c.beginPath(); c.arc(hitX + 4, sy, 18 * (1 - rp * 2), 0, Math.PI * 2); c.fill();
      }
      c.globalAlpha = (1 - rp) * 0.9; c.fillStyle = PAL.threatRim;
      c.beginPath(); c.arc(rx, ry, 6.5, 0, Math.PI * 2); c.fill();
      c.globalAlpha = 0.25 + 0.75 * clamp(g1P);
    }
  }
  c.restore();

  const blocked = Math.floor(lerp(A.shield_start, A.shield_end, clamp(lt / (dur * 0.52))));
  c.fillStyle = '#FFFFFF'; fitMono(c, A.shield_headline, 48, 440, 28); c.textAlign = 'left';
  c.fillText(A.shield_headline, 562, 535);
  c.fillStyle = '#7DD3FC';
  const subStr = blocked.toLocaleString() + ' ' + A.shield_sub;
  fitMono(c, subStr, 22, 445, 15);
  c.fillText(subStr, 562, 582);
  c.restore();

  // ZONE 02: 4-STEP MECHANICAL LOCK
  const z2Y = 710;
  c.save();
  c.globalAlpha = 0.16 + 0.84 * clamp(g2P);
  c.fillStyle = PAL.warn; fitMono(c, A.z2_title, 22, W - 152, 16); c.textAlign = 'left';
  c.fillText(A.z2_title, 76, z2Y);

  c.strokeStyle = 'rgba(255, 184, 48, 0.30)'; c.lineWidth = 4;
  c.beginPath(); c.moveTo(110, z2Y + 88); c.lineTo(W - 110, z2Y + 88); c.stroke();

  const cols4 = [PAL.fix, PAL.warn, '#F97316', PAL.threat];
  const widths4 = [175, 175, 185, 225];
  const xs4 = [170, 382, 598, 842];
  A.steps.forEach((st, idx) => {
    const sp = springOut(clamp((g2P - idx * 0.14) / 0.45));
    const sw = widths4[idx], scol = cols4[idx];
    c.save();
    c.translate(xs4[idx], z2Y + 88);
    const sc = lerp(0.8, 1.0, sp); c.scale(sc, sc);
    c.fillStyle = '#0D111A'; c.strokeStyle = scol; c.lineWidth = 3;
    rrect(c, -sw / 2, -52, sw, 104, 16); c.fill(); c.stroke();
    c.fillStyle = '#94A3B8'; fitMono(c, st.lbl, 17, sw - 22, 12); c.textAlign = 'center';
    c.fillText(st.lbl, 0, -18);
    c.fillStyle = scol; fitMono(c, st.val, 30, sw - 22, 18);
    c.fillText(st.val, 0, 22);
    c.restore();
  });
  c.restore();

  // ZONE 03: SPLIT 3D ISOMETRIC DUAL-BRIDGE ISOLATED HIGHWAY
  const z3Y = 932;
  c.save();
  c.globalAlpha = 0.16 + 0.84 * clamp(g3P);
  c.fillStyle = PAL.fix; fitMono(c, A.z3_title, 22, W - 152, 16); c.textAlign = 'left';
  c.fillText(A.z3_title, 76, z3Y);

  const authOx = 278, authOy = 1150;
  drawIsoBox(c, authOx, authOy, -160, -48, 0, 320, 96, 22, {
    top: '#261E14', left: '#18120B', right: '#0E0A06',
  }, 'rgba(255, 184, 48, 0.65)');
  const aq = (lt * 0.45) % 1;
  drawIsoBox(c, authOx, authOy, lerp(-125, 95, aq), -16, 24, 30, 30, 24, {
    top: PAL.warn, left: PAL.warnDark, right: PAL.warnDeep,
  }, '#FFE8A3');

  // Metallic Isolation Bulkhead Wall
  drawIsoBox(c, 505, 1218, -145, -7, 0, 290, 14, 58, {
    top: PAL.shield, left: PAL.shieldDark, right: PAL.shieldDeep,
  }, '#E0F2FE');

  const chkOx = 685, chkOy = 1280;
  drawIsoBox(c, chkOx, chkOy, -195, -62, 0, 390, 124, 24, {
    top: '#0D2922', left: '#071B16', right: '#04110E',
  }, PAL.fix);

  for (let m = 0; m < 3; m++) {
    const mp = (lt * 0.82 + m * 0.33) % 1;
    drawIsoBox(c, chkOx, chkOy, lerp(-165, 145, mp), -18, 26, 38, 38, 30, {
      top: PAL.fix, left: PAL.fixDark, right: PAL.fixDeep,
    }, PAL.fixRim);
  }

  // Labels drawn LAST so zero 3D geometry overlaps text
  c.fillStyle = '#FFD166'; fitMono(c, A.lane_a, 22, 460, 16); c.textAlign = 'left';
  c.fillText(A.lane_a, 78, 1022);

  c.fillStyle = '#06261D'; c.strokeStyle = PAL.fix; c.lineWidth = 3;
  c.shadowColor = 'rgba(' + PAL.fixRgb + ', 0.35)'; c.shadowBlur = 26;
  rrect(c, 650, 988, 354, 112, 18); c.fill(); c.stroke();
  c.shadowBlur = 0;
  c.fillStyle = '#FFFFFF'; fitMono(c, A.result_big, 46, 320, 28);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(A.result_big, 827, 1028);
  c.fillStyle = PAL.fix; fitMono(c, A.result_sub, 20, 326, 14);
  c.fillText(A.result_sub, 827, 1072);

  c.fillStyle = PAL.fixRim; fitMono(c, A.lane_b, 23, 520, 16); c.textAlign = 'center';
  c.fillText(A.lane_b, chkOx + 18, 1435);
  c.restore();

  drawCinemaVignette(c, 0.34);
}

// ============================================================================
// ACT 6: MINIMAL AUTHORITY CLOSER + LOCKED 1.85s OV OLVENTECH WHITE OUTRO
// ============================================================================
function renderAct6(c, lt, dur) {
  const A = C3.act6;
  drawStudioDarkBg(c, 'rgba(' + PAL.fixRgb + ', 0.14)', W / 2, H * 0.44, 520);
  const p1 = springOut(clamp(lt / 0.55));
  const p2 = springOut(clamp((lt - 0.50) / 0.60));

  c.save();
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.globalAlpha = clamp(p1 * 1.4);
  const maxW = (W - 100) / CONDENSE_X;
  const drawBig = (txt, y, col, glow) => {
    let sz = 104;
    c.font = '800 ' + sz + 'px ' + DISPLAY_FONT;
    while (sz > 54 && c.measureText(txt).width > maxW) { sz -= 3; c.font = '800 ' + sz + 'px ' + DISPLAY_FONT; }
    c.save(); c.translate(W / 2, y + lerp(26, 0, p1)); c.scale(CONDENSE_X, 1);
    if (glow) { c.shadowColor = 'rgba(' + PAL.threatRgb + ', 0.42)'; c.shadowBlur = 24; }
    c.fillStyle = col; c.fillText(txt, 0, 0); c.restore();
  };
  drawBig(A.line1, 695, '#FFFFFF', false);
  drawBig(A.line2, 809, PAL.threat, true);
  drawBig(A.line3, 923, '#FFFFFF', false);

  c.globalAlpha = clamp(p2 * 1.4);
  c.fillStyle = 'rgba(' + PAL.fixRgb + ', 0.14)';
  c.strokeStyle = 'rgba(' + PAL.fixRgb + ', 0.68)'; c.lineWidth = 2.8;
  rrect(c, 120, 1055, W - 240, 96, 48); c.fill(); c.stroke();
  c.fillStyle = PAL.fixRim;
  fitMono(c, A.question_pill, 33, W - 290, 20);
  c.fillText(A.question_pill, W / 2, 1104);
  c.restore();
  drawCinemaVignette(c, 0.35);
}

function renderOutro(c, ot, odur) {
  const fade = easeOutCubic(clamp(ot / 0.22));
  c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, W, H);
  c.save(); c.globalAlpha = fade * 0.20; c.strokeStyle = '#0D9488'; c.lineWidth = 3.2;
  c.beginPath(); c.arc(W / 2, H / 2 - 42, lerp(180, 320, easeOutExpo(clamp(ot / 0.85))), -0.6, Math.PI * 1.45); c.stroke();
  c.restore();

  c.save(); c.globalAlpha = fade;
  if (IMG_LOGO_B.naturalWidth > 0) {
    const lh = 104, lw = lh * (IMG_LOGO_B.naturalWidth / IMG_LOGO_B.naturalHeight);
    const sc = lerp(0.92, 1.0, easeOutExpo(clamp(ot / 0.45)));
    c.translate(W / 2, H / 2 - 70); c.scale(sc, sc);
    c.drawImage(IMG_LOGO_B, -lw / 2, -lh / 2, lw, lh);
  }
  c.restore();

  const tp = easeOutCubic(clamp((ot - 0.22) / 0.40));
  c.save(); c.globalAlpha = tp;
  c.fillStyle = '#0B0D12'; c.font = '700 44px "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText("Engineered for what's next.", W / 2, H / 2 + 125);
  c.fillStyle = '#0D9488'; c.font = '700 30px "IBM Plex Mono", monospace';
  c.fillText('olventech.com', W / 2, H / 2 + 195);
  c.restore();
}

// ============================================================================
// PUNCTUATED BROADCAST KINETIC CAPTIONS (Zero Merged Sentences, Semantic Colors)
// ============================================================================
const RED_WORDS = /^(wrong\\.?|crash|locked|solid\\.?|freeze|freezes|bill\\.?|breaks|eighteen|fifty|twice\\.?|double|zero|drift)$/i;
const MINT_WORDS = /^(token|bucket|backoff,?|isolate|isolated\\??|fourteen\\.?|nullable|idempotent\\??|skuvo|olven)$/i;

function drawCaptions(c, t, isLight) {
  if (t >= OUTRO_START - 0.05) return;
  let cue = null;
  for (let i = 0; i < CAPTIONS.length; i++) {
    if (t >= CAPTIONS[i].start && t <= CAPTIONS[i].end) { cue = CAPTIONS[i]; break; }
  }
  if (!cue || !cue.words || !cue.words.length) return;

  c.save();
  const isSolo = cue.words.length === 1;
  c.font = (isSolo ? '800 68px ' : '800 56px ') + '"Plus Jakarta Sans", sans-serif';
  c.textBaseline = 'middle';
  const gap = 26;
  const widths = cue.words.map((x) => c.measureText(x.w).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + gap * (cue.words.length - 1);
  // Reserve room for the active word's bounce and the vertical app controls.
  const fit = Math.min(1, (W - 210) / (totalW + Math.max(...widths) * 0.08));
  c.translate(W / 2 - 24, 1490);
  c.scale(fit, fit);
  let x = -totalW / 2;
  const y = 0;

  cue.words.forEach((wd, idx) => {
    const active = t >= wd.s - 0.02 && t <= wd.e + 0.05;
    const cx = x + widths[idx] / 2;
    c.save(); c.translate(cx, y);
    if (active) c.scale(1 + Math.min(0.08, 24 / widths[idx]), 1.08);
    c.textAlign = 'center';
    if (!isLight) {
      c.lineWidth = 13; c.lineJoin = 'round'; c.strokeStyle = 'rgba(4, 6, 10, 0.95)';
      c.strokeText(wd.w, 0, 0);
      let col = '#FFFFFF';
      if (active) {
        if (RED_WORDS.test(wd.w)) col = PAL.threat;
        else if (MINT_WORDS.test(wd.w) && wd.w.length > 2) col = PAL.fix;
        else col = '#FFD166';
      }
      c.fillStyle = col;
    } else {
      c.lineWidth = 11; c.lineJoin = 'round'; c.strokeStyle = 'rgba(246, 240, 228, 0.96)';
      c.strokeText(wd.w, 0, 0);
      c.fillStyle = active ? PAL.paperStamp : '#111319';
    }
    c.fillText(wd.w, 0, 0);
    c.restore();
    x += widths[idx] + gap;
  });
  c.restore();
}

// ============================================================================
// OLVEN 18.0 MULTI-ENGINE 3D WEBGL MULTIVERSE INITIALIZER & FRAME DISPATCHER
// ============================================================================
const glCanvas = document.getElementById('gl');
let ACTIVE_ENGINE = null;

(async function bootOlven18Engine() {
  try {
    await ASSETS_READY;
    const eng = C3.engine_archetype || 'isometric_systems_cinema';
    const helpers = {
      clamp, lerp, easeOutCubic, easeOutExpo, easeInOutCubic, springOut,
      rrect, fitMono, drawPillTag, drawPunchHeadline, drawCinemaVignette,
    };
    if (eng === 'three_3d_globe_fiber') {
      const THREE = await import('/three.module.js');
      const mod = await import('/engines/three_3d_globe_fiber.js');
      ACTIVE_ENGINE = mod.createThreeGlobeEngine({ THREE, glCanvas, W, H, C3, PAL, helpers });
    } else if (eng === 'three_3d_silicon_neural') {
      const THREE = await import('/three.module.js');
      const mod = await import('/engines/three_3d_silicon_neural.js');
      ACTIVE_ENGINE = mod.createThreeSiliconEngine({ THREE, glCanvas, W, H, C3, PAL, helpers });
    } else if (eng === 'fern_forensic_dossier') {
      const mod = await import('/engines/fern_forensic_dossier.js');
      ACTIVE_ENGINE = mod.createFernForensicEngine({ W, H, C3, PAL, helpers });
    } else if (eng === 'kurzgesagt_scale_cosmos') {
      const mod = await import('/engines/kurzgesagt_scale_cosmos.js');
      ACTIVE_ENGINE = mod.createKurzgesagtCosmosEngine({ W, H, C3, PAL, helpers });
    }
    window.__ACTIVE_ENGINE__ = ACTIVE_ENGINE ? eng : 'isometric_systems_cinema';
    window.__STAGE_READY__ = true;
  } catch (err) {
    console.error('[OLVEN 18.0 ENGINE BOOT FALLBACK]', err && err.message ? err.message : err);
    ACTIVE_ENGINE = null;
    window.__ACTIVE_ENGINE__ = 'isometric_systems_cinema_fallback';
    window.__STAGE_READY__ = true;
  }
})();

window.renderFrame = function (frameIdx) {
  const t = frameIdx / FPS;
  ctx.clearRect(0, 0, W, H);

  if (t >= OUTRO_START) {
    renderOutro(ctx, t - OUTRO_START, TOTAL_DUR - OUTRO_START);
    return;
  }

  let isLight = false;
  const a1 = ACTS.act1_siege || { start: 0, end: 8, dur: 8 };
  const a2 = ACTS.act2_mechanism || { start: a1.end, end: a1.end + 9, dur: 9 };
  const a3 = ACTS.act3_bottleneck || { start: a2.end, end: a2.end + 8, dur: 8 };
  const a4 = ACTS.act4_catch || { start: a3.end, end: a3.end + 10, dur: 10 };
  const a5 = ACTS.act5_defense || { start: a4.end, end: a4.end + 12, dur: 12 };
  const a6 = ACTS.act6_close || { start: a5.end, end: OUTRO_START, dur: Math.max(2, OUTRO_START - a5.end) };

  let actIdx = 5, lt = Math.max(0, t - a6.start), dur = a6.dur;
  if (t < a1.end) { actIdx = 0; lt = Math.max(0, t - a1.start); dur = a1.dur; }
  else if (t < a2.end) { actIdx = 1; lt = Math.max(0, t - a2.start); dur = a2.dur; }
  else if (t < a3.end) { actIdx = 2; lt = Math.max(0, t - a3.start); dur = a3.dur; }
  else if (t < a4.end) { actIdx = 3; lt = Math.max(0, t - a4.start); dur = a4.dur; }
  else if (t < a5.end) { actIdx = 4; lt = Math.max(0, t - a5.start); dur = a5.dur; }

  if (ACTIVE_ENGINE) {
    isLight = Boolean(ACTIVE_ENGINE.renderAct(actIdx, ctx, lt, dur, t));
  } else {
    if (actIdx === 0) renderAct1(ctx, lt, dur);
    else if (actIdx === 1) renderAct2(ctx, lt, dur);
    else if (actIdx === 2) renderAct3(ctx, lt, dur);
    else if (actIdx === 3) { isLight = lt > 0.08; renderAct4(ctx, lt, dur); }
    else if (actIdx === 4) renderAct5(ctx, lt, dur);
    else renderAct6(ctx, lt, dur);
  }

  const toOutro = OUTRO_START - t;
  if (toOutro < 0.24) {
    ctx.fillStyle = 'rgba(255,255,255,' + easeInOutCubic((0.24 - toOutro) / 0.24) + ')';
    ctx.fillRect(0, 0, W, H);
  }

  ctx.fillStyle = isLight ? 'rgba(17,19,25,0.12)' : 'rgba(255,255,255,0.12)';
  ctx.fillRect(0, 0, W, 6);
  ctx.fillStyle = isLight ? PAL.paperStamp : PAL.fix;
  ctx.fillRect(0, 0, W * clamp(t / Math.max(1, OUTRO_START)), 6);

  const wm = isLight ? IMG_LOGO_B : IMG_LOGO_W;
  if (wm && wm.naturalWidth > 0) {
    const lh = 30, lw = lh * (wm.naturalWidth / wm.naturalHeight);
    ctx.save(); ctx.globalAlpha = 0.86;
    if (isLight) ctx.globalCompositeOperation = 'multiply';
    ctx.drawImage(wm, 56, 62, lw, lh);
    ctx.restore();
  }

  drawCaptions(ctx, t, isLight);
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
  const probe = JSON.parse(execFileSync('ffprobe', [
    '-v', 'error', '-show_format', '-show_streams', '-of', 'json', mp4Path,
  ], { encoding: 'utf8' }));
  const v = probe.streams.find((s) => s.codec_type === 'video');
  const a = probe.streams.find((s) => s.codec_type === 'audio');
  if (!v || !a) throw new Error('Meta Reels Gate FAIL: missing video or audio stream');
  if (v.width !== W || v.height !== H) throw new Error(`Meta Reels Gate FAIL: bad dimensions ${v.width}x${v.height}`);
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
        throw new Error('Meta Reels Gate FAIL: MP4 contains forbidden elst edit list');
      }
    }
    if (typ === 'mdat' && mdatPos < 0) mdatPos = pos;
    pos += sz;
  }
  if (moovPos < 0 || mdatPos < 0 || moovPos > mdatPos) {
    throw new Error('Meta Reels Gate FAIL: moov atom not before mdat (+faststart missing)');
  }
  return { mb: fileBytes / 1048576, dur: parseFloat(probe.format.duration || 0) };
}

async function renderStageToMp4(stageHtml, totalFrames, audioPath, outMp4, engineArchetype) {
  const durSec = totalFrames / FPS;
  const exactDur = durSec.toFixed(6);
  const gop = FPS * 2;
  const audioKbps = 96;
  const targetVideoKbps = Math.max(380, Math.min(1150, Math.floor((3.72 * 8192) / durSec) - (audioKbps + 16)));
  const maxRateKbps = Math.round(targetVideoKbps * 1.25);
  const bufSizeKbps = Math.round(targetVideoKbps * 2.2);

  const needsWebGL = String(engineArchetype || '').startsWith('three_');
  const chromeArgs = ['--no-sandbox', '--disable-dev-shm-usage'];
  if (needsWebGL) {
    chromeArgs.push('--enable-webgl', '--ignore-gpu-blocklist', '--use-gl=angle', '--use-angle=swiftshader');
  }

  const { server, port } = await startAssetServer(stageHtml);
  const browser = await chromium.launch({
    headless: true,
    executablePath: detectChrome(),
    args: chromeArgs,
  });

  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => console.error('[OLVEN 18.0 PAGEERROR]', e.message));
    await page.goto(`http://127.0.0.1:${port}/stage.html`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__STAGE_READY__ === true, { timeout: 35000 });
    const booted = await page.evaluate(() => window.__ACTIVE_ENGINE__);
    console.log(`  [Olven 18.0 Active Engine] requested=${engineArchetype} | booted=${booted} | webgl=${needsWebGL}`);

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
        console.log(`  [Olven 18.0 ${booted}] ${f + 1}/${totalFrames}f (${((Date.now() - t0) / 1000).toFixed(1)}s)...`);
      }
    }
    ff.stdin.end();
    await done;
  } finally {
    await browser.close();
    server.close();
  }
}

async function main() {
  const specPath = path.resolve(process.argv[2]);
  const waveDir = path.resolve(process.argv[3]);
  fs.mkdirSync(waveDir, { recursive: true });

  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const tmpDir = path.join(waveDir, '.tmp_olven18');
  fs.mkdirSync(tmpDir, { recursive: true });
  const masterWav = path.join(tmpDir, 'master_audio.wav');
  const timingsPath = path.join(tmpDir, 'timings.json');

  try {
    // 1. Build 9-track rotating music + procedural cinema foley + broadcast-EQ voiceover + punctuated captions
    execFileSync('python3', [path.join(BASE_DIR, 'mix_reel_sfx.py'), specPath, masterWav, timingsPath], { stdio: 'inherit' });
    const timings = JSON.parse(fs.readFileSync(timingsPath, 'utf8'));
    const cinemaData = normalizeCinemaData(spec);

    const hasBarlow = fs.existsSync(path.join(ASSETS_DIR, 'BarlowCondensed-800.woff2'));
    const hasAnton = fs.existsSync(path.join(ASSETS_DIR, 'Anton.woff2'));
    const stageHtml = buildStageHtml(cinemaData, timings, hasBarlow, hasAnton);

    const outMp4 = path.join(waveDir, 'walkthrough-video.mp4');
    console.log(
      `[Olven 18.0 3D WebGL Multiverse] engine=${cinemaData.engine_archetype} | mood=${cinemaData.palette_mood} | ` +
      `music=${timings.music_track} | dur=${timings.duration.toFixed(2)}s (${timings.total_frames}f) -> ${outMp4}`
    );

    await renderStageToMp4(stageHtml, timings.total_frames, masterWav, outMp4, cinemaData.engine_archetype);
    const gate = validateMetaReelsMp4(outMp4);
    console.log(
      `[Olven 18.0 Meta/Shorts Gate PASS] ${gate.dur.toFixed(2)}s | ${gate.mb.toFixed(2)} MiB | ` +
      `1080x1920 30fps CFR H.264 High@4.1 +faststart -> ${outMp4}`
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
