#!/usr/bin/env node
/**
 * Olven Tech 15.0 — Story-Driven High-Retention Shorts Engine (render_video.js)
 *
 * Built from real YouTube Shorts + TikTok watch-time forensics (replacing recycled generic clipart
 * with bespoke, story-specific visual proofs placed strictly inside the mobile UI-safe zone):
 *
 *   6 Bespoke Story Visual Engines (driven directly by spec.story_visuals):
 *     1. live_terminal_hero   — Real-time syntax-highlighted macOS/Linux terminal executing the story
 *     2. kinetic_stat_hero    — Magazine-grade Warm Alabaster/Obsidian giant animated benchmark counter
 *     3. alert_stack_drama    — Tactile iOS/Slack/PagerDuty live incident & milestone pop-in stack
 *     4. before_after_split   — High-contrast Red vs Emerald visual showdown (killer 50% YT thumbnail!)
 *     5. code_diff_editor     — Real VS Code / GitHub red-deleted -> green-patched code diff card
 *     6. closing_cta_cinematic— Graded HD cinema backdrop + bold debate question (drives comments/replays)
 *
 *   + Real 3D Portfolio Showcases (Skuvo, Edict, Aphelion, Caustic, Solstice, The Claremont)
 *   + Instant Frame-0 Hook Title (0ms blank frames!)
 *   + Large 66px Broadcast Kinetic Subtitles at Y=1390 (100% clear of TikTok & Shorts bottom UI!)
 *   + Crisp 2.00s Locked OV Olventech Pure White Liquid Swash Outro
 *   + Strict Meta Reels / YouTube Shorts / Make.com (< 4.72 MiB) QA Gate (`validateMetaReelsMp4`)
 */
const fs = require('fs');
const http = require('http');
const path = require('path');
const { execFileSync, spawn } = require('child_process');
const { chromium } = require('playwright');

const W = 1080;
const H = 1920;
const FPS = 30;
const OUTRO_DUR = 2.00;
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

function stripMd(s) {
  return String(s || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|\s)_([^_]+)_(?=\s|$|[.,?!])/g, '$1$2')
    .replace(/^_+|_+$/g, '')
    .replace(/`/g, '')
    .trim();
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
      '-vf', `scale=${W}:${H}:force_original_aspect_ratio=increase,crop=${W}:${H},fps=${FPS},eq=contrast=1.18:saturation=0.85:brightness=-0.08`,
      '-q:v', '4',
      path.join(dir, 'f_%04d.jpg'),
    ]);
  };
  extract(c1, 'c1', 0.6, 120);
  extract(c2, 'c2', 1.0, 120);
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

// 5 Radically Distinct 6-Scene Story Arcs — unique Frame-0 opener polarity AND unique 50% midpoint thumbnail!
const SCENE_PLAYLISTS = {
  was_white_ai_agents: [
    'kinetic_stat_hero', 'alert_stack_drama', 'live_terminal_hero', 'before_after_split', 'code_diff_editor', 'closing_cta_cinematic',
  ],
  was_isometric_cloud: [
    'live_terminal_hero', 'kinetic_stat_hero', 'before_after_split', 'code_diff_editor', 'alert_stack_drama', 'closing_cta_cinematic',
  ],
  was_3d_telemetry_apm: [
    'alert_stack_drama', 'live_terminal_hero', 'code_diff_editor', 'kinetic_stat_hero', 'before_after_split', 'closing_cta_cinematic',
  ],
  was_orbital_architecture: [
    'code_diff_editor', 'kinetic_stat_hero', 'live_terminal_hero', 'before_after_split', 'alert_stack_drama', 'closing_cta_cinematic',
  ],
  agency_sizzle_fast: [
    'cinema_hook_opener', 'product_3d_skuvo', 'product_3d_edict', 'spatial_web_flash', 'kinetic_stat_hero', 'closing_cta_cinematic',
  ],
};

function buildStoryVisuals(spec) {
  const sv = spec.story_visuals || {};
  const ms = spec.motion_scenes || {};
  const ex = spec.explainer || {};
  const prod = ((sv.portfolio_feature || ms.portfolio_feature || ex.portfolio_feature || 'skuvo') + '').toLowerCase() === 'edict' ? 'edict' : 'skuvo';

  const fallbackStat = (() => {
    const hay = `${spec.headline || ''} ${spec.youtube_title || ''} ${spec.source_signal || ''}`;
    const m = hay.match(/\b(\d+(?:\.\d+)?\s*(?:%|GB|GiB|MB|ms|s|x|B|M|K))\b/i);
    return m ? m[1] : '10x';
  })();

  const rawLines = Array.isArray(sv.terminal_lines) && sv.terminal_lines.length >= 3
    ? sv.terminal_lines
    : [
        `$ ${(ms.typed_prompt || 'run --prod-check').slice(0, 38)}`,
        `> ${(ms.problem_caption || 'scanning active pipeline...').slice(0, 38)}`,
        `! ${(ms.silo_caption || 'unbounded failure detected').slice(0, 38)}`,
        `+ ${(ms.hub_caption || 'guardrail locked & verified').slice(0, 38)}`,
      ];

  const rawAlerts = Array.isArray(sv.alerts) && sv.alerts.length >= 3
    ? sv.alerts
    : [
        { app: 'MONITOR', time: 'now', msg: stripMd(ms.problem_caption || 'Unexpected production spike') },
        { app: 'TRACE', time: '1s ago', msg: stripMd(ms.silo_caption || 'Root bottleneck isolated') },
        { app: 'VERIFIED', time: '2s ago', msg: stripMd(ms.hub_caption || 'Clean architecture deployed') },
      ];

  return {
    accent_theme: sv.accent_theme || 'emerald_speed',
    hook_kicker: stripMd(sv.hook_kicker || spec.series_tag || 'TECH BREAKDOWN').toUpperCase().slice(0, 26),
    hook_l1: stripMd(sv.hook_l1 || ms.hook_l1 || spec.poster_line1 || 'Real systems'),
    hook_l2: stripMd(sv.hook_l2 || ms.hook_l2 || spec.poster_line2 || 'built clean.'),
    big_stat: stripMd(sv.big_stat || fallbackStat).slice(0, 10),
    big_stat_label: stripMd(sv.big_stat_label || spec.takeaway_one_liner || 'Verified production benchmark').slice(0, 48),
    terminal_title: String(sv.terminal_title || ms.dashboard_title || 'bash · prod-engine').slice(0, 34),
    terminal_lines: rawLines.slice(0, 4).map((l) => String(l || '').trim().slice(0, 46)),
    alerts: rawAlerts.slice(0, 3).map((a) => ({
      app: stripMd(a.app || 'SYSTEM').toUpperCase().slice(0, 14),
      time: stripMd(a.time || 'now').slice(0, 10),
      msg: stripMd(a.msg || 'Event captured').slice(0, 48),
    })),
    before_label: stripMd(sv.before_label || ms.problem_caption || 'Fragile Defaults').slice(0, 34),
    before_metric: stripMd(sv.before_metric || ms.silo_caption || 'Silent failures at scale').slice(0, 40),
    after_label: stripMd(sv.after_label || ms.hub_caption || 'Engineered Architecture').slice(0, 34),
    after_metric: stripMd(sv.after_metric || ms.gears_caption || 'Predictable & verified').slice(0, 40),
    code_file: String(sv.code_file || 'boundary.ts').slice(0, 28),
    code_bad: String(sv.code_bad || '- allow_unbounded_write(true)').slice(0, 44),
    code_good: String(sv.code_good || '+ enforce_scoped_guard(policy)').slice(0, 44),
    closing_question: stripMd(sv.closing_question || 'Would you run this in prod?').slice(0, 56),
    portfolio_feature: prod,
  };
}

function buildConfig(spec, timings, outroOnly = false) {
  let vfmt = spec.video_format || spec.craft_format || timings.video_format || 'was_white_ai_agents';
  if (!SCENE_PLAYLISTS[vfmt]) {
    const compat = {
      enterprise_it_explainer: 'was_white_ai_agents',
      saas_dashboard_explainer: 'was_3d_telemetry_apm',
      corporate_profile_explainer: 'was_orbital_architecture',
      agency_sizzle_extended: 'agency_sizzle_fast',
    };
    vfmt = compat[vfmt] || 'was_white_ai_agents';
  }
  return {
    outro_only: outroOnly,
    video_format: vfmt,
    playlist: SCENE_PLAYLISTS[vfmt],
    sv: buildStoryVisuals(spec),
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
    align-items: center; justify-content: center; overflow: hidden; padding-bottom: 180px;
  }
  #hud { position: fixed; inset: 0; width: ${W}px; height: ${H}px; display: block; z-index: 3; pointer-events: none; }
  .tilted-tablet {
    width: 980px; height: 730px; border-radius: 32px;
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
const SHOW_SUBS = Boolean(TIM.show_subtitles || TIM.has_vo);
const SV = CFG.sv;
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
const easeOutBack = (x) => { const t = clamp(x), c1 = 1.45, c3 = c1 + 1; return 1 + c3*Math.pow(t-1,3) + c1*Math.pow(t-1,2); };

const EMERALD = '#14C8A8';
const CYAN = '#38E8C6';
const DEEP_TEAL = '#096A66';
const BRASS = '#F5C469';
const GOLD = '#FFD166';
const INDIGO = '#6884FF';
const CRIMSON = '#FF4D5E';
const IVORY = '#F7F4EE';
const ALABASTER = '#F5F1E8';

const ACCENT_MAP = {
  crimson_alert: { main: CRIMSON, glow: 'rgba(255,77,94,0.22)', pillBg: 'rgba(255,77,94,0.16)' },
  emerald_speed: { main: EMERALD, glow: 'rgba(20,200,168,0.22)', pillBg: 'rgba(20,200,168,0.16)' },
  indigo_ai:     { main: INDIGO,  glow: 'rgba(104,132,255,0.24)', pillBg: 'rgba(104,132,255,0.18)' },
  amber_cost:    { main: BRASS,   glow: 'rgba(245,196,105,0.22)', pillBg: 'rgba(245,196,105,0.16)' },
};
const ACCENT = ACCENT_MAP[SV.accent_theme] || ACCENT_MAP.emerald_speed;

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
    for (let i = 1; i <= 116; i++) {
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

function fitFont(c, text, maxPx, maxW, family, weight = '800', style = 'normal', minPx = 24) {
  let sz = maxPx;
  while (sz > minPx) {
    c.font = style + ' ' + weight + ' ' + sz + 'px ' + family;
    if (c.measureText(String(text || '')).width <= maxW) break;
    sz -= 2;
  }
  return { sz, font: style + ' ' + weight + ' ' + sz + 'px ' + family };
}

function wrapLines(c, text, maxW, maxLines = 2) {
  const words = String(text || '').trim().split(/\\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const test = cur ? cur + ' ' + w : w;
    if (c.measureText(test).width <= maxW || !cur) {
      cur = test;
    } else if (lines.length < maxLines - 1) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

function fitWrappedText(c, text, startPx, minPx, maxW, maxLines, family, weight = '800') {
  let sz = startPx;
  let lines = [String(text || '')];
  while (sz >= minPx) {
    c.font = weight + ' ' + sz + 'px ' + family;
    lines = wrapLines(c, text, maxW, maxLines);
    const widest = Math.max(0, ...lines.map((ln) => c.measureText(ln).width));
    if (widest <= maxW) break;
    sz -= 3;
  }
  return { sz, font: weight + ' ' + sz + 'px ' + family, lines };
}

function drawDarkStudioBg(c, glowCol, baseTop = '#06080E', baseBot = '#0A101A') {
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, baseTop);
  bg.addColorStop(1, baseBot);
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  const rg = c.createRadialGradient(W / 2, H * 0.42, 40, W / 2, H * 0.42, 760);
  rg.addColorStop(0, glowCol);
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = rg;
  c.fillRect(0, 0, W, H);
  c.fillStyle = 'rgba(255,255,255,0.026)';
  for (let y = 96; y < H; y += 64) {
    for (let x = 64; x < W; x += 64) c.fillRect(x, y, 2, 2);
  }
}

function drawLightEditorialBg(c) {
  const bg = c.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#FAF8F3');
  bg.addColorStop(1, '#EFEADF');
  c.fillStyle = bg;
  c.fillRect(0, 0, W, H);
  c.strokeStyle = 'rgba(11,13,18,0.045)';
  c.lineWidth = 1;
  for (let x = 0; x <= W; x += 72) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
  for (let y = 0; y <= H; y += 72) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
}

// Instant Frame-0 Hook Header (100% readable at t=0.00s!)
function drawHookHeader(c, isLight, lt) {
  const p = easeOutExpo(clamp(0.65 + lt / 0.24));
  // Kicker badge
  c.save();
  const kTxt = SV.hook_kicker || 'TECH PROOF';
  c.font = '700 24px "IBM Plex Mono", monospace';
  const kw = c.measureText(kTxt).width + 52;
  const ky = 178;
  c.fillStyle = isLight ? 'rgba(9,106,102,0.12)' : ACCENT.pillBg;
  c.strokeStyle = isLight ? 'rgba(9,106,102,0.40)' : ACCENT.main;
  c.lineWidth = 2;
  rrect(c, (W - kw) / 2, ky - 26, kw, 52, 26); c.fill(); c.stroke();
  c.fillStyle = isLight ? DEEP_TEAL : ACCENT.main;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('● ' + kTxt, W / 2, ky + 1);

  // Giant 2-Line Hook Title
  const f1 = fitFont(c, SV.hook_l1, 92, W - 104, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 54);
  const f2 = fitFont(c, SV.hook_l2, 108, W - 104, '"Instrument Serif", Georgia, serif', '400', 'italic', 60);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  if (!isLight) { c.shadowColor = 'rgba(0,0,0,0.75)'; c.shadowBlur = 24; c.shadowOffsetY = 6; }
  c.font = f1.font;
  c.fillStyle = isLight ? '#0B0C10' : IVORY;
  c.fillText(SV.hook_l1, W / 2, 304 + lerp(12, 0, p));
  c.font = f2.font;
  c.fillStyle = isLight ? DEEP_TEAL : GOLD;
  c.fillText(SV.hook_l2, W / 2, 412 + lerp(14, 0, p));
  c.restore();
}

// Crisp Scene Context Header (for Scenes 1..4 so viewer always knows what they're seeing)
function drawSceneBadge(c, label, isLight, lt) {
  const p = easeOutExpo(clamp(0.4 + lt / 0.25));
  c.save();
  c.globalAlpha = p;
  c.font = '700 24px "IBM Plex Mono", monospace';
  const tw = c.measureText(label).width + 52;
  const y = 245;
  c.fillStyle = isLight ? 'rgba(11,13,18,0.08)' : 'rgba(255,255,255,0.07)';
  c.strokeStyle = isLight ? 'rgba(11,13,18,0.18)' : 'rgba(255,255,255,0.16)';
  c.lineWidth = 2;
  rrect(c, (W - tw) / 2, y - 26, tw, 52, 26); c.fill(); c.stroke();
  c.fillStyle = isLight ? '#0B0C10' : IVORY;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(label, W / 2, y + 1);
  c.restore();
}

// ============================================================================
// SCENE ENGINE 1: LIVE TERMINAL EXECUTION HERO
// ============================================================================
function drawLiveTerminal(c, lt, dur, isOpener) {
  drawDarkStudioBg(c, ACCENT.glow, '#05070C', '#0A1018');
  if (isOpener) drawHookHeader(c, false, lt);
  else drawSceneBadge(c, 'LIVE SYSTEM TRACE', false, lt);

  const bx = 62, by = isOpener ? 482 : 340, bw = W - 124, bh = 740;
  const enter = easeOutCubic(clamp(0.55 + lt / 0.28));
  c.save();
  c.translate(W / 2, by + bh / 2);
  c.scale(lerp(0.95, 1.0, enter), lerp(0.95, 1.0, enter));
  c.translate(-W / 2, -(by + bh / 2));

  // Terminal Shell Card
  c.shadowColor = 'rgba(0,0,0,0.75)'; c.shadowBlur = 54; c.shadowOffsetY = 24;
  c.fillStyle = '#0B0F17';
  rrect(c, bx, by, bw, bh, 28); c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.strokeStyle = 'rgba(255,255,255,0.14)'; c.lineWidth = 2.5; c.stroke();

  // Titlebar
  c.fillStyle = '#121824';
  rrect(c, bx + 2, by + 2, bw - 4, 72, 26); c.fill();
  c.fillRect(bx + 2, by + 48, bw - 4, 26);
  c.fillStyle = '#FF5F56'; c.beginPath(); c.arc(bx + 36, by + 38, 10, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#FFBD2E'; c.beginPath(); c.arc(bx + 68, by + 38, 10, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#27C93F'; c.beginPath(); c.arc(bx + 100, by + 38, 10, 0, Math.PI * 2); c.fill();

  c.fillStyle = '#9BA8B8'; c.font = '600 22px "IBM Plex Mono", monospace';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(SV.terminal_title, W / 2, by + 38);

  // Live blinking badge
  const pulse = 0.55 + 0.45 * Math.sin(lt * 8);
  c.fillStyle = 'rgba(20,200,168,' + (0.14 + 0.1 * pulse).toFixed(2) + ')';
  rrect(c, bx + bw - 134, by + 20, 108, 36, 18); c.fill();
  c.fillStyle = CYAN; c.font = '700 18px "IBM Plex Mono", monospace';
  c.fillText('● LIVE', bx + bw - 80, by + 38);

  // Render 4 story-specific terminal lines typing progressively
  const lines = SV.terminal_lines || [];
  const lineWindow = Math.max(0.45, (dur * 0.78) / Math.max(1, lines.length));
  let curY = by + 138;
  lines.forEach((rawLine, idx) => {
    const startT = idx * lineWindow * 0.72;
    const localP = clamp((lt - startT) / (lineWindow * 0.78));
    if (localP <= 0.01 && idx > 0) return;
    const chars = idx === 0
      ? Math.max(Math.floor(rawLine.length * 0.45), Math.floor(rawLine.length * localP))
      : Math.floor(rawLine.length * localP);
    const shown = rawLine.slice(0, Math.max(1, chars));

    const isAlert = rawLine.startsWith('!') || /fail|error|drop|alert|block|delete|warn/i.test(rawLine);
    const isOk = rawLine.startsWith('+') || /ok|pass|verified|saved|guard|fast|live/i.test(rawLine);
    const isCmd = rawLine.startsWith('$');

    if (isAlert || isOk) {
      c.fillStyle = isAlert ? 'rgba(255,77,94,0.14)' : 'rgba(20,200,168,0.14)';
      c.strokeStyle = isAlert ? 'rgba(255,77,94,0.45)' : 'rgba(20,200,168,0.45)';
      c.lineWidth = 2;
      rrect(c, bx + 28, curY - 40, bw - 56, 98, 16); c.fill(); c.stroke();
    }

    const lf = fitFont(c, rawLine, 31, bw - 96, '"IBM Plex Mono", monospace', '700', 'normal', 21);
    c.font = lf.font;
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillStyle = isAlert ? '#FF808C' : (isOk ? '#5CF3D8' : (isCmd ? GOLD : '#D7E0EC'));
    const cursor = localP < 0.99 && Math.floor(lt * 7) % 2 === 0 ? '█' : '';
    c.fillText(shown + cursor, bx + 48, curY + 8);
    curY += 136;
  });

  // Footer live progress bar inside terminal
  const prog = easeOutCubic(clamp(lt / Math.max(0.8, dur * 0.85)));
  c.fillStyle = 'rgba(255,255,255,0.08)';
  rrect(c, bx + 36, by + bh - 54, bw - 72, 16, 8); c.fill();
  c.fillStyle = ACCENT.main;
  rrect(c, bx + 36, by + bh - 54, Math.max(24, (bw - 72) * prog), 16, 8); c.fill();
  c.restore();
}

// ============================================================================
// SCENE ENGINE 2: GIANT ANIMATED STAT / BENCHMARK HERO (LIGHT EDITORIAL CONTRAST!)
// ============================================================================
function drawKineticStat(c, lt, dur, isOpener) {
  drawLightEditorialBg(c);
  if (isOpener) drawHookHeader(c, true, lt);
  else drawSceneBadge(c, 'VERIFIED BENCHMARK', true, lt);

  const cx = W / 2, cy = isOpener ? 850 : 755;
  const enter = easeOutBack(clamp(0.45 + lt / 0.35));

  // Crisp precision ring + animated progress arc
  const ringR = 295 * clamp(enter, 0.85, 1.04);
  c.save();
  c.strokeStyle = 'rgba(11,13,18,0.08)'; c.lineWidth = 14;
  c.beginPath(); c.arc(cx, cy, ringR, 0, Math.PI * 2); c.stroke();
  const arcP = easeOutExpo(clamp(0.25 + lt / 0.95));
  c.strokeStyle = DEEP_TEAL; c.lineWidth = 16; c.lineCap = 'round';
  c.beginPath(); c.arc(cx, cy, ringR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (0.82 * arcP)); c.stroke();

  // Animated count-up for numeric prefix in big_stat
  const rawStat = String(SV.big_stat || '10x');
  const numM = rawStat.match(/^([<>~]?\\s*)(\\d+(?:\\.\\d+)?)(.*)$/);
  let dispStat = rawStat;
  if (numM) {
    const pre = numM[1] || '';
    const target = parseFloat(numM[2]);
    const suf = numM[3] || '';
    const decimals = numM[2].includes('.') ? numM[2].split('.')[1].length : 0;
    const curVal = lerp(target * 0.35, target, easeOutExpo(clamp(lt / 0.72)));
    dispStat = pre + (decimals > 0 ? curVal.toFixed(decimals) : String(Math.round(curVal))) + suf;
  }

  const sf = fitFont(c, dispStat, 186, 510, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 84);
  c.font = sf.font;
  c.fillStyle = '#0B0C10';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(dispStat, cx, cy + 4);

  // Proof label underneath ring
  const lblY = cy + ringR + 82;
  const wrapped = fitWrappedText(c, SV.big_stat_label, 44, 32, W - 150, 2, '"Plus Jakarta Sans", sans-serif', '800');
  c.font = wrapped.font;
  c.fillStyle = '#1E293B';
  wrapped.lines.forEach((ln, i) => {
    c.fillText(ln, cx, lblY + i * (wrapped.sz + 12));
  });
  c.restore();
}

// ============================================================================
// SCENE ENGINE 3: LIVE INCIDENT / MILESTONE ALERT STACK
// ============================================================================
function drawAlertStack(c, lt, dur, isOpener) {
  drawDarkStudioBg(c, 'rgba(255,77,94,0.18)', '#07080E', '#100B12');
  if (isOpener) drawHookHeader(c, false, lt);
  else drawSceneBadge(c, 'LIVE EVENT FEED', false, lt);

  const alerts = SV.alerts || [];
  const startY = isOpener ? 495 : 375;
  const cardH = 195, gap = 30, bx = 68, bw = W - 136;

  alerts.forEach((al, idx) => {
    const delay = idx * 0.38;
    const p = idx === 0 ? easeOutBack(clamp(0.55 + lt / 0.25)) : easeOutBack(clamp((lt - delay) / 0.34));
    if (p <= 0.02) return;
    const cy = startY + idx * (cardH + gap);
    const isResolved = idx === alerts.length - 1;
    const col = isResolved ? EMERALD : (idx === 0 ? CRIMSON : BRASS);

    c.save();
    c.globalAlpha = clamp(p * 1.4);
    c.translate(W / 2, cy + cardH / 2 + lerp(48, 0, clamp(p)));
    c.scale(lerp(0.92, 1.0, clamp(p)), lerp(0.92, 1.0, clamp(p)));
    c.translate(-W / 2, -(cy + cardH / 2));

    c.shadowColor = 'rgba(0,0,0,0.55)'; c.shadowBlur = 36; c.shadowOffsetY = 14;
    c.fillStyle = isResolved ? 'rgba(13,34,32,0.92)' : 'rgba(20,22,32,0.92)';
    rrect(c, bx, cy, bw, cardH, 26); c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.strokeStyle = isResolved ? 'rgba(20,200,168,0.55)' : (idx === 0 ? 'rgba(255,77,94,0.52)' : 'rgba(245,196,105,0.42)');
    c.lineWidth = 2.5; c.stroke();

    // Icon badge
    c.fillStyle = isResolved ? 'rgba(20,200,168,0.18)' : (idx === 0 ? 'rgba(255,77,94,0.18)' : 'rgba(245,196,105,0.18)');
    rrect(c, bx + 28, cy + 44, 96, 96, 24); c.fill();
    c.fillStyle = col; c.font = '800 48px "Plus Jakarta Sans", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(isResolved ? '✓' : '!', bx + 76, cy + 94);

    // App + timestamp row
    c.fillStyle = col; c.font = '700 22px "IBM Plex Mono", monospace';
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(al.app, bx + 150, cy + 56);
    c.fillStyle = '#8B97AA'; c.textAlign = 'right';
    c.fillText(al.time, bx + bw - 34, cy + 56);

    // Crisp auto-fitted alert headline
    const wf = fitWrappedText(c, al.msg, 34, 24, bw - 196, 2, '"Plus Jakarta Sans", sans-serif', '700');
    c.fillStyle = IVORY; c.font = wf.font;
    c.textAlign = 'left'; c.textBaseline = 'middle';
    wf.lines.forEach((ln, li) => {
      c.fillText(ln, bx + 150, cy + (wf.lines.length === 1 ? 122 : 106 + li * (wf.sz + 8)));
    });
    c.restore();
  });
}

// ============================================================================
// SCENE ENGINE 4: BEFORE vs AFTER VISUAL SHOWDOWN (KILLER 50% YOUTUBE THUMBNAIL!)
// ============================================================================
function drawBeforeAfter(c, lt, dur, isOpener) {
  drawDarkStudioBg(c, 'rgba(20,200,168,0.18)', '#06080E', '#0A1216');
  if (isOpener) drawHookHeader(c, false, lt);
  else drawSceneBadge(c, 'BEFORE  VS  AFTER', false, lt);

  const bx = 66, bw = W - 132;
  const topY = isOpener ? 485 : 355;
  const cardH = 320;
  const p1 = easeOutCubic(clamp(0.55 + lt / 0.28));
  const p2 = easeOutBack(clamp((lt - 0.22) / 0.36));

  // TOP CARD: BROKEN / BEFORE
  c.save();
  c.globalAlpha = p1;
  c.fillStyle = 'rgba(34,12,18,0.92)';
  c.strokeStyle = 'rgba(255,77,94,0.58)'; c.lineWidth = 3;
  rrect(c, bx, topY, bw, cardH, 28); c.fill(); c.stroke();

  c.fillStyle = 'rgba(255,77,94,0.20)';
  rrect(c, bx + 36, topY + 34, 186, 46, 23); c.fill();
  c.fillStyle = '#FF7B88'; c.font = '700 22px "IBM Plex Mono", monospace';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('✕  BEFORE', bx + 129, topY + 58);

  const bf1 = fitFont(c, SV.before_label, 52, bw - 76, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 34);
  c.fillStyle = IVORY; c.font = bf1.font; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(SV.before_label, bx + 38, topY + 150);

  const bf2 = fitFont(c, SV.before_metric, 36, bw - 76, '"IBM Plex Mono", monospace', '700', 'normal', 24);
  c.fillStyle = '#FF8C97'; c.font = bf2.font;
  c.fillText(SV.before_metric, bx + 38, topY + 236);
  c.restore();

  // CENTER ARROW BADGE
  const arrowY = topY + cardH + 46;
  c.save();
  c.fillStyle = EMERALD;
  c.beginPath(); c.arc(W / 2, arrowY, 34, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#051512'; c.font = '800 38px "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('↓', W / 2, arrowY + 2);
  c.restore();

  // BOTTOM CARD: ENGINEERED / AFTER
  const botY = arrowY + 46;
  c.save();
  c.globalAlpha = clamp(p2 * 1.4);
  c.translate(W / 2, botY + cardH / 2 + lerp(30, 0, clamp(p2)));
  c.scale(lerp(0.95, 1.0, clamp(p2)), lerp(0.95, 1.0, clamp(p2)));
  c.translate(-W / 2, -(botY + cardH / 2));

  c.shadowColor = 'rgba(20,200,168,0.28)'; c.shadowBlur = 46;
  c.fillStyle = 'rgba(10,32,30,0.95)';
  c.strokeStyle = 'rgba(56,232,198,0.68)'; c.lineWidth = 3;
  rrect(c, bx, botY, bw, cardH, 28); c.fill(); c.stroke();
  c.shadowBlur = 0;

  c.fillStyle = 'rgba(20,200,168,0.22)';
  rrect(c, bx + 36, botY + 34, 174, 46, 23); c.fill();
  c.fillStyle = '#5CF3D8'; c.font = '700 22px "IBM Plex Mono", monospace';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('✓  AFTER', bx + 123, botY + 58);

  const af1 = fitFont(c, SV.after_label, 52, bw - 76, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 34);
  c.fillStyle = '#FFFFFF'; c.font = af1.font; c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(SV.after_label, bx + 38, botY + 150);

  const af2 = fitFont(c, SV.after_metric, 36, bw - 76, '"IBM Plex Mono", monospace', '700', 'normal', 24);
  c.fillStyle = '#5CF3D8'; c.font = af2.font;
  c.fillText(SV.after_metric, bx + 38, botY + 236);
  c.restore();
}

// ============================================================================
// SCENE ENGINE 5: REAL RED/GREEN CODE DIFF EDITOR (HIGH DEVELOPER REPLAY RATE!)
// ============================================================================
function drawCodeDiff(c, lt, dur, isOpener) {
  drawDarkStudioBg(c, 'rgba(104,132,255,0.20)', '#060812', '#0B1020');
  if (isOpener) drawHookHeader(c, false, lt);
  else drawSceneBadge(c, 'THE EXACT CODE FIX', false, lt);

  const bx = 58, by = isOpener ? 490 : 360, bw = W - 116, bh = 680;
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.72)'; c.shadowBlur = 50; c.shadowOffsetY = 22;
  c.fillStyle = '#0D1117';
  rrect(c, bx, by, bw, bh, 26); c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.strokeStyle = 'rgba(104,132,255,0.34)'; c.lineWidth = 2.5; c.stroke();

  // Editor header
  c.fillStyle = '#161B22';
  rrect(c, bx + 2, by + 2, bw - 4, 72, 24); c.fill();
  c.fillRect(bx + 2, by + 48, bw - 4, 26);
  c.fillStyle = '#E6EDF3'; c.font = '700 24px "IBM Plex Mono", monospace';
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(SV.code_file, bx + 34, by + 38);
  c.fillStyle = '#FF7B88'; c.textAlign = 'right';
  c.fillText('-1', bx + bw - 92, by + 38);
  c.fillStyle = '#5CF3D8';
  c.fillText('+1', bx + bw - 34, by + 38);

  // Context comment line
  c.fillStyle = '#6E7681'; c.font = '500 26px "IBM Plex Mono", monospace';
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText('14   // production safeguard', bx + 34, by + 148);

  // Red deleted line
  const badY = by + 220;
  c.fillStyle = 'rgba(255,77,94,0.16)';
  c.fillRect(bx + 12, badY, bw - 24, 134);
  c.fillStyle = CRIMSON;
  c.fillRect(bx + 12, badY, 8, 134);

  const badTxt = SV.code_bad.startsWith('-') ? SV.code_bad : '- ' + SV.code_bad;
  const fBad = fitFont(c, badTxt, 32, bw - 84, '"IBM Plex Mono", monospace', '700', 'normal', 20);
  c.font = fBad.font; c.fillStyle = '#FFA1AB';
  c.fillText(badTxt, bx + 42, badY + 68);

  // Animated strike-through sweep across bad line
  const strikeP = easeOutCubic(clamp((lt - 0.35) / 0.45));
  if (strikeP > 0.01) {
    const tw = Math.min(bw - 96, c.measureText(badTxt).width);
    c.strokeStyle = 'rgba(255,77,94,0.85)'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(bx + 42, badY + 68); c.lineTo(bx + 42 + tw * strikeP, badY + 68); c.stroke();
  }

  // Green added line typing in
  const goodY = badY + 160;
  const goodP = easeOutCubic(clamp((lt - 0.45) / 0.65));
  if (goodP > 0.02) {
    c.save();
    c.globalAlpha = clamp(goodP * 1.6);
    c.fillStyle = 'rgba(20,200,168,0.16)';
    c.fillRect(bx + 12, goodY, bw - 24, 134);
    c.fillStyle = EMERALD;
    c.fillRect(bx + 12, goodY, 8, 134);
    const goodTxt = SV.code_good.startsWith('+') ? SV.code_good : '+ ' + SV.code_good;
    const fGood = fitFont(c, goodTxt, 32, bw - 84, '"IBM Plex Mono", monospace', '700', 'normal', 20);
    c.font = fGood.font; c.fillStyle = '#7AF7DF';
    const vis = goodTxt.slice(0, Math.max(2, Math.floor(goodTxt.length * goodP)));
    c.fillText(vis, bx + 42, goodY + 68);
    c.restore();
  }

  // Passing status footer
  const passP = easeOutBack(clamp((lt - 0.95) / 0.35));
  if (passP > 0.02) {
    c.save();
    c.globalAlpha = clamp(passP);
    c.fillStyle = 'rgba(20,200,168,0.18)';
    c.strokeStyle = 'rgba(20,200,168,0.55)'; c.lineWidth = 2;
    rrect(c, bx + 36, by + bh - 102, bw - 72, 62, 16); c.fill(); c.stroke();
    c.fillStyle = '#5CF3D8'; c.font = '700 24px "IBM Plex Mono", monospace';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('✓  VERIFIED IN PRODUCTION · ZERO DRIFT', W / 2, by + bh - 70);
    c.restore();
  }
  c.restore();
}

// ============================================================================
// SCENE ENGINE 6: CINEMA CLOSING COMMENT-TRIGGER QUESTION (DRIVES COMMENTS!)
// ============================================================================
function drawClosingCta(c, lt, dur) {
  const fi = Math.min(Math.max(0, C1_FRAMES.length - 1), Math.floor(lt * FPS));
  if (C1_FRAMES[fi]) c.drawImage(C1_FRAMES[fi], 0, 0, W, H);
  else drawDarkStudioBg(c, 'rgba(20,200,168,0.22)');

  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(6,8,14,0.72)');
  g.addColorStop(0.5, 'rgba(6,8,14,0.62)');
  g.addColorStop(1, 'rgba(6,8,14,0.92)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);

  const p = easeOutBack(clamp(0.45 + lt / 0.34));
  c.save();
  c.translate(W / 2, 740);
  c.scale(lerp(0.93, 1.0, clamp(p)), lerp(0.93, 1.0, clamp(p)));
  c.translate(-W / 2, -740);

  // Debate Question Card
  c.fillStyle = 'rgba(10,14,22,0.84)';
  c.strokeStyle = 'rgba(245,196,105,0.52)'; c.lineWidth = 2.5;
  rrect(c, 68, 500, W - 136, 440, 32); c.fill(); c.stroke();

  c.fillStyle = GOLD; c.font = '700 24px "IBM Plex Mono", monospace';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('WHAT DO YOU THINK?', W / 2, 572);

  const qFit = fitWrappedText(c, SV.closing_question, 58, 38, W - 260, 2, '"Plus Jakarta Sans", sans-serif', '800');
  c.fillStyle = '#FFFFFF'; c.font = qFit.font;
  const lineStep = qFit.sz + 18;
  const qStart = 710 - ((qFit.lines.length - 1) * (lineStep / 2));
  qFit.lines.forEach((ln, idx) => {
    c.fillText(ln, W / 2, qStart + idx * lineStep);
  });

  // Subtle Comment CTA pill
  c.fillStyle = 'rgba(20,200,168,0.18)';
  rrect(c, W / 2 - 220, 846, 440, 52, 26); c.fill();
  c.fillStyle = '#5CF3D8'; c.font = '700 22px "IBM Plex Mono", monospace';
  c.fillText('DROP YOUR TAKE BELOW ↓', W / 2, 873);
  c.restore();
}

// ============================================================================
// REAL 3D PORTFOLIO SHOWCASES (FOR AGENCY SIZZLE SHOWREELS)
// ============================================================================
let last3d = '';
function update3dStage(mode, lt, dur) {
  if (!mode) {
    if (last3d !== '') { stage3d.style.display = 'none'; stage3d.innerHTML = ''; last3d = ''; }
    return;
  }
  stage3d.style.display = 'flex';
  const p = clamp(lt / Math.max(0.5, dur));
  if (mode === 'product_3d_skuvo' || mode === 'product_3d_edict') {
    const rx = lerp(12, 4, easeOutCubic(p));
    const ry = lerp(-12, 10, easeInOutQuart(p));
    const sc = lerp(0.86, 0.96, easeOutCubic(p));
    const isEdict = mode === 'product_3d_edict';
    const src = isEdict ? '/olven/edict_clean.png' : '/olven/skuvo_clean.png';
    const badge = isEdict ? 'EDICT · VOICE AI UNDER 2S' : 'SKUVO · B2B OPS PLATFORM';
    const bCol = isEdict ? '#38E8C6' : '#F5C469';
    stage3d.innerHTML =
      '<div class="tilted-tablet" style="transform:scale(' + sc + ') rotateX(' + rx + 'deg) rotateY(' + ry + 'deg);border-color:' + bCol + ';">' +
        '<img src="' + src + '" style="width:100%;height:100%;object-fit:cover;object-position:center;" />' +
        '<div style="position:absolute;bottom:22px;left:26px;padding:11px 22px;border-radius:99px;background:rgba(8,10,14,0.88);border:1.5px solid ' + bCol + ';font-family:IBM Plex Mono,monospace;font-size:17px;font-weight:700;color:' + bCol + ';">' + badge + '</div>' +
        '<div class="gloss-sheen"></div></div>';
  } else if (mode === 'spatial_web_flash') {
    const builds = [
      { img: '/olven/aphelion_clean.png', lbl: 'APHELION · REAL-TIME GPU WEB', col: '#F5C469' },
      { img: '/olven/caustic.png',        lbl: 'CAUSTIC · SPATIAL OPTICS',      col: '#38E8C6' },
      { img: '/olven/solstice_clean.png', lbl: 'SOLSTICE · 4-PASS LIGHT ENGINE',col: '#F5C469' },
      { img: '/olven/claremont.png',      lbl: 'THE CLAREMONT · EDITORIAL WEB', col: '#F7F4EE' },
    ];
    const idx = Math.min(3, Math.floor(p * 4));
    const subP = (p * 4) - idx;
    const b = builds[idx];
    const sc = lerp(0.92, 1.03, easeOutCubic(subP));
    const ry = idx % 2 === 0 ? lerp(-9, 6, subP) : lerp(9, -6, subP);
    stage3d.innerHTML =
      '<div class="tilted-tablet" style="transform:scale(' + sc + ') rotateX(7deg) rotateY(' + ry + 'deg);border-color:' + b.col + ';">' +
        '<img src="' + b.img + '" style="width:100%;height:100%;object-fit:cover;object-position:center;" />' +
        '<div style="position:absolute;bottom:22px;left:26px;padding:11px 22px;border-radius:99px;background:rgba(8,10,14,0.88);border:1.5px solid ' + b.col + ';font-family:IBM Plex Mono,monospace;font-size:17px;font-weight:700;color:' + b.col + ';">' + b.lbl + '</div>' +
        '<div class="gloss-sheen"></div></div>';
  }
  last3d = mode;
}

// ============================================================================
// CRISP 2.00s LOCKED OV OLVENTECH PURE WHITE LIQUID SWASH OUTRO
// ============================================================================
const CIRCLE_PTS = Array.from({ length: 128 }, (_, i) => {
  const a = (i / 128) * Math.PI * 2;
  return [Math.cos(a) * 150, Math.sin(a) * 150];
});
const INF_PTS = Array.from({ length: 128 }, (_, i) => {
  const a = (i / 128) * Math.PI * 2;
  const d = 1 + Math.sin(a) * Math.sin(a);
  return [(236 * Math.cos(a)) / d, ((148 * Math.sin(a) * Math.cos(a)) / d) * 1.9];
});

function drawOutro(c, t) {
  const ot = t - OUTRO_START;
  if (ot < 0) return;
  const swP = easeInOutQuart(clamp(ot / 0.36));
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
  if (lt >= 0.16) {
    c.save();
    for (let k = 1; k <= 3; k++) {
      const rp = easeOutCubic(clamp((lt - 0.16 - k * 0.06) / 0.45));
      if (rp <= 0.01) continue;
      const r = (206 + k * 76) * rp * (1 + 0.022 * Math.sin(t * 2.8 - k * 0.6));
      c.strokeStyle = 'rgba(0,0,0,' + (0.085 - k * 0.022).toFixed(3) + ')';
      c.lineWidth = 1.6;
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
  }
  const loopFade = 1 - clamp((lt - 0.38) / 0.22);
  if (loopFade > 0.01 && swP > 0.42) {
    const mp = easeOutCubic(clamp(lt / 0.42));
    c.save();
    c.translate(cx, cy);
    c.globalAlpha = loopFade * clamp((swP - 0.42) / 0.32);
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
  if (lt >= 0.36 && IMG_LOGO_B && IMG_LOGO_B.naturalWidth > 0) {
    const logoIn = easeOutCubic(clamp((lt - 0.36) / 0.30));
    const tw = 660, th = tw * (IMG_LOGO_B.naturalHeight / IMG_LOGO_B.naturalWidth);
    const sc = lerp(0.92, 1.0, logoIn) * (1 + 0.018 * Math.sin(t * 2.6));
    c.save(); c.globalAlpha = logoIn; c.translate(cx, cy); c.scale(sc, sc);
    c.drawImage(IMG_LOGO_B, -tw / 2, -th / 2, tw, th); c.restore();
  }
  if (lt >= 0.60) {
    const tp = easeOutExpo(clamp((lt - 0.60) / 0.30));
    c.save(); c.globalAlpha = tp;
    c.fillStyle = '#0B0B0E'; c.font = '800 56px "Plus Jakarta Sans", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillText("Engineered for what's next.", cx, 1300 + lerp(22, 0, tp));
    c.restore();
  }
  if (lt >= 0.82) {
    const ctaIn = easeOutCubic(clamp((lt - 0.82) / 0.28));
    const dy = 1415, dotX = cx - 156;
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
// HIGH-RETENTION SAFE-ZONE KINETIC SUBTITLES (Y = 1390 — 100% ABOVE SHORTS/TIKTOK UI!)
// ============================================================================
function drawSafeZoneSubtitles(c, t, isLight) {
  if (!SHOW_SUBS || t >= OUTRO_START - 0.08) return;
  let active = null;
  for (let i = 0; i < CUES.length; i++) {
    if (t >= CUES[i].start && t <= CUES[i].end) { active = CUES[i]; break; }
  }
  if (!active || !active.words || !active.words.length) return;

  const baseSize = 64;
  const maxW = W - 120;
  let sz = baseSize;
  let spW = 28;
  let ws = [];
  let totW = 0;
  c.save();
  while (sz >= 42) {
    c.font = '800 ' + sz + 'px "Plus Jakarta Sans", sans-serif';
    spW = Math.max(26, Math.round(c.measureText(' ').width * 1.85));
    ws = active.words.map((w) => c.measureText(w.word).width);
    totW = ws.reduce((a, b) => a + b, 0) + spW * Math.max(0, active.words.length - 1);
    if (totW <= maxW) break;
    sz -= 3;
  }

  const font = '800 ' + sz + 'px "Plus Jakarta Sans", sans-serif';
  c.font = font;

  const py = 1390; // 100% clear of TikTok & YouTube Shorts bottom UI overlays (1520..1920)
  let cx = (W - totW) / 2;
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.lineJoin = 'round';

  active.words.forEach((w, idx) => {
    const spoken = t >= w.start && t <= w.end + 0.08;
    const wordCx = cx + ws[idx] / 2;
    c.save();
    c.translate(wordCx, py);
    if (spoken) c.scale(1.06, 1.06);
    c.font = font;
    c.lineWidth = isLight ? 10 : 14;
    c.strokeStyle = isLight ? 'rgba(255,255,255,0.96)' : 'rgba(5,7,12,0.95)';
    c.strokeText(w.word, -ws[idx] / 2, 0);
    c.fillStyle = spoken ? (isLight ? DEEP_TEAL : GOLD) : (isLight ? '#0B0C10' : '#FFFFFF');
    c.fillText(w.word, -ws[idx] / 2, 0);
    c.restore();
    cx += ws[idx] + spW;
  });
  c.restore();
}

// ============================================================================
// MAIN FRAME DISPATCHER (6 STORY-DRIVEN SCENES + CRISP 2.00s SWASH OUTRO)
// ============================================================================
window.renderFrame = function(frameIdx) {
  const t = frameIdx / FPS;
  hctx.clearRect(0, 0, W, H);

  if (CFG.outro_only || t >= OUTRO_START) {
    update3dStage('', 0, 1);
    drawDarkStudioBg(ctx, 'rgba(245,196,105,0.14)', '#06080D', '#0B1018');
    drawOutro(ctx, t);
    return;
  }

  let sIdx = SCENES.length - 1;
  for (let i = 0; i < SCENES.length; i++) {
    if (t < SCENES[i].end) { sIdx = i; break; }
  }
  const sc = SCENES[sIdx] || { start: 0, end: 3.0, dur: 3.0 };
  const lt = Math.max(0, t - sc.start);
  const dur = Math.max(0.5, sc.dur);
  const kind = PLAYLIST[sIdx] || 'live_terminal_hero';
  const isOpener = sIdx === 0;
  let isLight = false;
  let mode3d = '';

  if (kind === 'live_terminal_hero') {
    drawLiveTerminal(ctx, lt, dur, isOpener);
  } else if (kind === 'kinetic_stat_hero') {
    isLight = true;
    drawKineticStat(ctx, lt, dur, isOpener);
  } else if (kind === 'alert_stack_drama') {
    drawAlertStack(ctx, lt, dur, isOpener);
  } else if (kind === 'before_after_split') {
    drawBeforeAfter(ctx, lt, dur, isOpener);
  } else if (kind === 'code_diff_editor') {
    drawCodeDiff(ctx, lt, dur, isOpener);
  } else if (kind === 'closing_cta_cinematic') {
    drawClosingCta(ctx, lt, dur);
  } else if (kind === 'cinema_hook_opener') {
    const fi = Math.min(Math.max(0, C2_FRAMES.length - 1), Math.floor(lt * FPS));
    if (C2_FRAMES[fi]) ctx.drawImage(C2_FRAMES[fi], 0, 0, W, H);
    else drawDarkStudioBg(ctx, ACCENT.glow);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, 'rgba(6,8,14,0.68)'); g.addColorStop(0.5, 'rgba(6,8,14,0.34)'); g.addColorStop(1, 'rgba(6,8,14,0.90)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    drawHookHeader(ctx, false, lt);
  } else if (kind === 'product_3d_skuvo' || kind === 'product_3d_edict' || kind === 'spatial_web_flash') {
    drawDarkStudioBg(ctx, 'rgba(245,196,105,0.18)', '#06080D', '#0B1018');
    drawSceneBadge(ctx, kind === 'spatial_web_flash' ? 'REAL-TIME GPU WEB' : 'BUILT BY OLVEN TECH', false, lt);
    mode3d = kind;
  }

  update3dStage(mode3d, lt, dur);

  // Top progress bar (never collides with TikTok/Shorts bottom scrubber!)
  hctx.fillStyle = isLight ? 'rgba(11,13,18,0.10)' : 'rgba(255,255,255,0.12)';
  hctx.fillRect(0, 0, W, 8);
  hctx.fillStyle = isLight ? DEEP_TEAL : ACCENT.main;
  hctx.fillRect(0, 0, W * clamp(t / Math.max(1, OUTRO_START)), 8);

  // Minimal corner OV watermark
  const wm = isLight ? IMG_LOGO_B : IMG_LOGO_W;
  if (wm && wm.naturalWidth > 0) {
    const lh = 34, lw = lh * (wm.naturalWidth / wm.naturalHeight);
    hctx.save();
    hctx.globalAlpha = 0.85;
    if (isLight) hctx.globalCompositeOperation = 'multiply';
    hctx.drawImage(wm, 58, 56, lw, lh);
    hctx.restore();
  }

  drawSafeZoneSubtitles(hctx, t, isLight);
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
  const targetVideoKbps = Math.max(760, Math.min(1480, Math.floor((3.85 * 8192) / durSec) - (audioKbps + 16)));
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
      if ((f + 1) % 180 === 0 || f === totalFrames - 1) {
        console.log(`  [Olven 15.0 Story Renderer] ${f + 1}/${totalFrames}f (${((Date.now() - t0) / 1000).toFixed(1)}s)...`);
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
  const args = process.argv.slice(2);
  if (args[0] === '--outro-only') {
    const outMp4 = path.resolve(args[1] || 'outro.mp4');
    const tmpDir = path.join(path.dirname(outMp4), '.tmp_outro15');
    fs.mkdirSync(tmpDir, { recursive: true });
    const totalFrames = Math.round(OUTRO_DUR * FPS);
    const audioWav = path.join(tmpDir, 'outro.wav');
    const pyOutro = `
import subprocess, numpy as np
from pathlib import Path
from mix_reel_sfx import load_stereo, place, SR, SFX_DIR, PREMADE_FEMALE_FALLBACK_ID
dur = ${OUTRO_DUR.toFixed(2)}
n = int(round(dur * SR))
buf = np.zeros((n, 2), dtype=np.float32)
def sfx(nm, **kw):
    p = SFX_DIR / nm
    return load_stereo(p, **kw) if p.exists() else np.zeros((1, 2), dtype=np.float32)
place(buf, 0.00, sfx("air_swash.mp3", max_dur=0.44, fade_in=0.03, fade_out=0.18, af="highpass=f=80,lowpass=f=1400"), gain=0.20)
place(buf, 0.26, sfx("logo_reveal.mp3", max_dur=0.95, fade_in=0.02, fade_out=0.28, af="lowpass=f=5500"), gain=0.40)
vo_p = SFX_DIR / f"vo_outro_{PREMADE_FEMALE_FALLBACK_ID}.mp3"
if not vo_p.exists(): vo_p = SFX_DIR / "vo_outro_olventech.mp3"
if vo_p.exists(): place(buf, 0.42, load_stereo(vo_p, trim_silence=True, thresh=0.02, max_dur=1.40), gain=0.95)
pcm = (np.clip(buf, -1.0, 1.0) * 32767.0).astype("<i2").tobytes()
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", f"loudnorm=I=-14:TP=-1.0:LRA=8,apad,atrim=0:{dur:.6f}", "-c:a", "pcm_s16le", "${audioWav}"], input=pcm, check=True)
`;
    execFileSync('python3', ['-c', pyOutro], { cwd: __dirname, stdio: 'inherit' });
    const bundle = ensureMediaBundle({ seq_index: 0, video_format: 'was_white_ai_agents' });
    const cfg = buildConfig({}, { duration: OUTRO_DUR, total_frames: totalFrames, outro_start: 0, scenes: [], word_cues: [], has_vo: false }, true);
    await renderStageToMp4(tmpDir, bundle, buildStageHtml(cfg), totalFrames, audioWav, outMp4);
    const meta = validateMetaReelsMp4(outMp4);
    fs.rmSync(tmpDir, { recursive: true, force: true });
    console.log(`[Olven 15.0 Outro OK] ${meta.dur.toFixed(2)}s (${meta.mb.toFixed(2)} MiB) -> ${outMp4}`);
    return;
  }

  const specPath = path.resolve(args[0]);
  const outDir = path.resolve(args[1] || path.dirname(specPath));
  fs.mkdirSync(outDir, { recursive: true });
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const bundle = ensureMediaBundle(spec);

  const tmpDir = path.join(outDir, '.tmp_olven15');
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(tmpDir, { recursive: true });

  const audioWav = path.join(tmpDir, 'master_audio.wav');
  const timingsJson = path.join(tmpDir, 'timings.json');
  execFileSync('python3', [path.join(__dirname, 'mix_reel_sfx.py'), specPath, audioWav, timingsJson], {
    cwd: __dirname,
    stdio: 'inherit',
  });
  const timings = JSON.parse(fs.readFileSync(timingsJson, 'utf8'));

  const framesDir = path.join(tmpDir, 'frames');
  extractCinemaSequences(framesDir, bundle);

  const cfg = buildConfig(spec, timings, false);
  const stageHtml = buildStageHtml(cfg);
  const outMp4 = path.join(outDir, 'walkthrough-video.mp4');

  console.log(
    `[Olven 15.0 Story Video] format=${cfg.video_format} | scenes=${timings.scenes.length} ` +
    `| opener=${cfg.playlist[0]} | midpoint=${cfg.playlist[3]} | dur=${timings.duration.toFixed(2)}s (${timings.total_frames}f)...`
  );
  await renderStageToMp4(framesDir, bundle, stageHtml, timings.total_frames, audioWav, outMp4);
  const meta = validateMetaReelsMp4(outMp4);
  fs.rmSync(tmpDir, { recursive: true, force: true });
  console.log(
    `[Olven 15.0 Meta/Shorts Gate PASS] ${meta.dur.toFixed(2)}s | ${meta.mb.toFixed(2)} MiB | ` +
    `1080x1920 30fps CFR H.264 High@4.1 +faststart -> ${outMp4}`
  );
}

main().catch((err) => {
  console.error('[Olven 15.0 Renderer ERROR]', err);
  process.exit(1);
});
