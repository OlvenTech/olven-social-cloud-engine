#!/usr/bin/env node
/**
 * Olven Tech 13.0 — $0-Forever Enterprise IT Explainer & Mixed-Media Agency Video Engine (render_video.js)
 *
 * Style Benchmark:
 *   - ~75% What a Story (Enterprise IT, Cloud, AI & Corporate Profile Explainers, 35-40s):
 *       * enterprise_it_explainer     — Real corporate cinema + animated chaos->unified pipeline + Skuvo/Edict proof + outcomes
 *       * saas_dashboard_explainer    — Real team/tech cinema + animated interactive dark SaaS telemetry dashboard + outcomes
 *       * corporate_profile_explainer — Executive company profile blending cinema + 3 OlvenTech principles + real builds
 *   - ~25% Motion The Agency (Extended Mixed-Media Agency Sizzle Reels, 32-35s):
 *       * agency_sizzle_extended      — Fast-cut HD cinema + whip-wipes + Skuvo + Edict + 4-build GPU web showreel + services
 *
 * Two-Stage Broadcast Pipeline ($0 API forever):
 *   Stage 1 (FFmpeg, ~8s): Color-grades & concatenates real vetted Mixkit HD clips + live olventech.com builds
 *                          into an exact frame-locked 1080x1920@30fps cinema base track.
 *   Stage 2 (Playwright RGBA Alpha Compositor -> FFmpeg Overlay, ~45s):
 *                          Composites razor-sharp 1080x1920 animated architecture pipelines, interactive SaaS dashboards,
 *                          giant phone-legible kinetic headlines (96-156px), live voiceover subtitles, transparent
 *                          luma-alpha OV Olventech watermark, and the locked 2.50s Pure White Liquid Swash Outro.
 *
 * Hard Broadcast & Make.com Gate:
 *   < 4.55 MiB (Make.com Free 5 MB cap), 1080x1920, 30/1 CFR, yuv420p TV bt709, has_b_frames=0,
 *   2.0s closed GOP, 48 kHz stereo AAC -14 LUFS, zero elst, +faststart.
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
  const portfolio = existing.portfolio || {};
  const clipsOk = ['hook', 'coding', 'macro', 'team', 'scale', 'skyline'].every(
    (k) => clips[k] && fs.existsSync(clips[k])
  );
  const portOk = ['skuvo', 'edict', 'aphelion', 'caustic', 'solstice', 'claremont'].every(
    (k) => portfolio[k] && fs.existsSync(portfolio[k])
  );
  if (clipsOk && portOk) return existing;

  const seqIdx = String(spec.seq_index || 0);
  const vfmt = spec.video_format || spec.craft_format || 'enterprise_it_explainer';
  const raw = execFileSync('python3', [path.join(__dirname, 'free_cinema_media.py'), seqIdx, vfmt], {
    encoding: 'utf8',
  });
  const parsed = JSON.parse(raw);
  spec.media_bundle = parsed;
  return parsed;
}

// ============================================================================
// STAGE 1: BUILD EXACT FRAME-LOCKED 1080x1920 COLOR-GRADED CINEMA BASE TRACK
// ============================================================================
function buildCinemaBaseTrack(baseMp4, segDir, bundle, timings, videoFormat) {
  fs.mkdirSync(segDir, { recursive: true });
  const clips = bundle.clips || {};
  const port = bundle.portfolio || {};

  const pickClip = (...keys) => {
    for (const k of keys) {
      if (clips[k] && fs.existsSync(clips[k])) return clips[k];
    }
    const any = Object.values(clips).find((p) => p && fs.existsSync(p));
    if (!any) throw new Error('No vetted cinema clips available in media_bundle!');
    return any;
  };

  const totalFrames = timings.total_frames;
  const beats = timings.beats || [];
  if (beats.length < 6) {
    throw new Error(`Expected 6 beats in timings.json, got ${beats.length}`);
  }

  // Compute exact integer frame boundaries that sum to totalFrames with ZERO drift!
  const bStarts = beats.map((b) => Math.round(b.start * FPS));
  const outroStartF = Math.round(timings.outro_start * FPS);
  const bFrames = [];
  for (let i = 0; i < 6; i++) {
    const nextF = i < 5 ? bStarts[i + 1] : outroStartF;
    bFrames.push(Math.max(15, nextF - bStarts[i]));
  }
  const outroFrames = Math.max(15, totalFrames - outroStartF);

  const makeVideoSeg = (inFile, outFile, startSec, frames, extraGrade = '') => {
    const dur = (frames / FPS).toFixed(4);
    const vf = [
      `scale=${W}:${H}:force_original_aspect_ratio=increase`,
      `crop=${W}:${H}`,
      `fps=${FPS}`,
      extraGrade || 'eq=contrast=1.14:saturation=0.84:brightness=-0.06',
      'format=yuv420p,setsar=1',
    ].join(',');
    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-ss', String(startSec), '-stream_loop', '-1', '-i', inFile,
      '-t', dur, '-frames:v', String(frames),
      '-vf', vf, '-an',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p',
      outFile,
    ]);
  };

  const makeImageZoomSeg = (inImg, outFile, frames, zoomStart = 1.0, zoomEnd = 1.12, cropXExpr = '(in_w-out_w)/2') => {
    if (!inImg || !fs.existsSync(inImg)) {
      makeVideoSeg(pickClip('skyline', 'hook'), outFile, 1.0, frames, 'eq=contrast=1.15:saturation=0.80:brightness=-0.10');
      return;
    }
    const zStep = ((zoomEnd - zoomStart) / Math.max(1, frames)).toFixed(6);
    const vf = [
      'scale=2160:3840:force_original_aspect_ratio=increase',
      `crop=2160:3840:${cropXExpr}:(in_h-out_h)/2`,
      `zoompan=z='min(${zoomEnd},${zoomStart}+on*${zStep})':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=${W}x${H}:fps=${FPS}`,
      'eq=contrast=1.08:saturation=1.04:brightness=-0.03',
      'format=yuv420p,setsar=1',
    ].join(',');
    execFileSync('ffmpeg', [
      '-y', '-v', 'error',
      '-loop', '1', '-i', inImg,
      '-frames:v', String(frames),
      '-vf', vf, '-an',
      '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p',
      outFile,
    ]);
  };

  const segs = [];
  const add = (name) => {
    const p = path.join(segDir, name);
    segs.push(p);
    return p;
  };

  if (videoFormat === 'agency_sizzle_extended') {
    // Extended Motion-The-Agency 12-cut mixed-media showreel (32-35s)!
    const b0a = Math.floor(bFrames[0] * 0.52);
    const b0b = bFrames[0] - b0a;
    makeVideoSeg(pickClip('skyline', 'hook'), add('s00a.mp4'), 0.8, b0a, 'eq=contrast=1.16:saturation=0.90:brightness=-0.06');
    makeVideoSeg(pickClip('coding', 'hook'), add('s00b.mp4'), 1.0, b0b, 'eq=contrast=1.14:saturation=0.82:brightness=-0.08');

    // Beat 1: Skuvo floating showcase (first 50%) -> Edict floating showcase (second 50%)
    const b1a = Math.floor(bFrames[1] * 0.50);
    const b1b = bFrames[1] - b1a;
    makeVideoSeg(pickClip('macro', 'coding'), add('s01a.mp4'), 0.5, b1a, 'gblur=sigma=8,eq=contrast=1.15:saturation=0.45:brightness=-0.34');
    makeVideoSeg(pickClip('skyline', 'scale'), add('s01b.mp4'), 4.0, b1b, 'gblur=sigma=10,eq=contrast=1.12:saturation=0.48:brightness=-0.36');

    // Beat 2: Engineer macro eyes (38%) -> 4-Build Rapid-Fire Spatial Web Showreel (62%)!
    const b2a = Math.floor(bFrames[2] * 0.38);
    const rem2 = bFrames[2] - b2a;
    const q1 = Math.floor(rem2 / 4);
    const q2 = Math.floor(rem2 / 4);
    const q3 = Math.floor(rem2 / 4);
    const q4 = rem2 - q1 - q2 - q3;
    makeVideoSeg(pickClip('macro', 'coding'), add('s02a.mp4'), 0.8, b2a, 'eq=contrast=1.18:saturation=0.86:brightness=-0.08');
    makeImageZoomSeg(port.aphelion, add('s02b.mp4'), q1, 1.00, 1.12, 'in_w-out_w');
    makeImageZoomSeg(port.caustic, add('s02c.mp4'), q2, 1.04, 1.16);
    makeImageZoomSeg(port.solstice, add('s02d.mp4'), q3, 1.00, 1.12);
    makeImageZoomSeg(port.claremont, add('s02e.mp4'), q4, 1.02, 1.14);

    // Beat 3: Moody boardroom / architectural backdrop behind OlvenTech capabilities pipeline
    makeVideoSeg(pickClip('hook', 'scale'), add('s03.mp4'), 0.5, bFrames[3], 'gblur=sigma=8,eq=contrast=1.14:saturation=0.46:brightness=-0.34');

    // Beat 4: Studio team collaborating (60%) -> Upward glass skyscrapers (40%)
    const b4a = Math.floor(bFrames[4] * 0.60);
    const b4b = bFrames[4] - b4a;
    makeVideoSeg(pickClip('team', 'hook'), add('s04a.mp4'), 0.4, b4a, 'eq=contrast=1.14:saturation=0.72:brightness=-0.16');
    makeVideoSeg(pickClip('scale', 'skyline'), add('s04b.mp4'), 0.8, b4b, 'eq=contrast=1.16:saturation=0.84:brightness=-0.10');

    // Beat 5 + Outro: Dark macro code texture beneath Climax + Pure White Swash Outro
    makeVideoSeg(pickClip('macro', 'coding'), add('s05.mp4'), 2.0, bFrames[5] + outroFrames, 'eq=contrast=1.20:saturation=0.40:brightness=-0.38');
  } else {
    // What-a-Story Style Enterprise IT / SaaS Dashboard / Corporate Profile Explainer (35-40s)!
    // Beat 0 (Executive Cinema Hook): 2 brisk shots (Boardroom/Skyline -> Coding Craft)
    const b0a = Math.floor(bFrames[0] * 0.54);
    const b0b = bFrames[0] - b0a;
    makeVideoSeg(pickClip('hook', 'skyline'), add('s00a.mp4'), 0.6, b0a, 'eq=contrast=1.15:saturation=0.86:brightness=-0.06');
    makeVideoSeg(pickClip('coding', 'team'), add('s00b.mp4'), 0.8, b0b, 'eq=contrast=1.14:saturation=0.82:brightness=-0.08');

    // Beat 1 (Problem / Fragmented Chaos Diagram): Moody blurred code/tech canvas so floating Chaos Nodes pop!
    makeVideoSeg(pickClip('macro', 'coding'), add('s01.mp4'), 0.5, bFrames[1], 'gblur=sigma=9,eq=contrast=1.14:saturation=0.42:brightness=-0.36');

    // Beat 2 (Unified Architecture Pipeline): Deep obsidian blurred skyscraper motion behind 3-stage glowing pipeline!
    makeVideoSeg(pickClip('skyline', 'scale'), add('s02.mp4'), 1.2, bFrames[2], 'gblur=sigma=10,eq=contrast=1.12:saturation=0.46:brightness=-0.38');

    // Beat 3 (Live Proof — Interactive SaaS Dashboard OR Floating Skuvo/Edict Showcase):
    if (videoFormat === 'saas_dashboard_explainer') {
      makeVideoSeg(pickClip('coding', 'macro'), add('s03.mp4'), 1.5, bFrames[3], 'gblur=sigma=11,eq=contrast=1.12:saturation=0.40:brightness=-0.40');
    } else {
      const b3a = Math.floor(bFrames[3] * 0.72);
      const b3b = bFrames[3] - b3a;
      makeVideoSeg(pickClip('scale', 'skyline'), add('s03a.mp4'), 1.0, b3a, 'gblur=sigma=9,eq=contrast=1.12:saturation=0.45:brightness=-0.36');
      makeVideoSeg(pickClip('coding', 'hook'), add('s03b.mp4'), 1.4, b3b, 'eq=contrast=1.15:saturation=0.84:brightness=-0.10');
    }

    // Beat 4 (Partnership & 3 Bold Client Outcomes): Studio team collaboration + architectural scale
    const b4a = Math.floor(bFrames[4] * 0.65);
    const b4b = bFrames[4] - b4a;
    makeVideoSeg(pickClip('team', 'hook'), add('s04a.mp4'), 0.5, b4a, 'eq=contrast=1.14:saturation=0.72:brightness=-0.18');
    makeVideoSeg(pickClip('scale', 'skyline'), add('s04b.mp4'), 1.2, b4b, 'eq=contrast=1.15:saturation=0.80:brightness=-0.14');

    // Beat 5 + Outro: Sleek darkened macro texture behind 3-Word Climax + Pure White Swash Outro
    makeVideoSeg(pickClip('macro', 'coding'), add('s05.mp4'), 2.2, bFrames[5] + outroFrames, 'eq=contrast=1.20:saturation=0.40:brightness=-0.38');
  }

  const concatTxt = path.join(segDir, 'list.txt');
  fs.writeFileSync(concatTxt, segs.map((s) => `file '${s}'`).join('\n') + '\n');
  execFileSync('ffmpeg', [
    '-y', '-v', 'error',
    '-f', 'concat', '-safe', '0', '-i', concatTxt,
    '-c', 'copy',
    baseMp4,
  ]);
}

// ============================================================================
// STAGE 2: PLAYWRIGHT CRISP RGBA ALPHA EXPLAINER & MOTION-GRAPHICS OVERLAY
// ============================================================================
function startAssetServer(bundle, overlayHtml) {
  const port = bundle.portfolio || {};
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const cleanUrl = (req.url || '/').split('?')[0];
      let filePath = null;
      if (cleanUrl === '/overlay.html') {
        res.writeHead(200, { 'Content-Type': MIME['.html'] });
        res.end(overlayHtml);
        return;
      } else if (cleanUrl.startsWith('/assets/')) {
        filePath = path.join(ASSETS_DIR, cleanUrl.slice('/assets/'.length));
      } else if (cleanUrl.startsWith('/olven/')) {
        const key = cleanUrl.slice('/olven/'.length).replace(/\.png$/i, '');
        if (port[key]) filePath = port[key];
      }
      if (filePath && fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
        const ext = path.extname(filePath).toLowerCase();
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        fs.createReadStream(filePath).pipe(res);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    srv.listen(0, '127.0.0.1', () => resolve({ server: srv, port: srv.address().port }));
  });
}

function buildConfig(spec, timings, outroOnly = false) {
  const rs = spec.reel_script || {};
  const ex = spec.explainer || {};
  const videoFormat = spec.video_format || spec.craft_format || timings.video_format || 'enterprise_it_explainer';

  const chaos = Array.isArray(ex.chaos_nodes) && ex.chaos_nodes.length >= 4
    ? ex.chaos_nodes.slice(0, 4)
    : ['Spreadsheets', 'Manual Sync', 'Siloed Tools', 'Delayed Ops'];
  const pipeSteps = Array.isArray(ex.pipeline_steps) && ex.pipeline_steps.length === 3
    ? ex.pipeline_steps
    : ['Ingest & Signal', 'Unified Core', 'Live Control'];
  const kpis = Array.isArray(ex.dashboard_kpis) && ex.dashboard_kpis.length === 3
    ? ex.dashboard_kpis
    : [
        { label: 'SYSTEMS', value: 'Unified' },
        { label: 'WORKFLOWS', value: 'Automated' },
        { label: 'TELEMETRY', value: 'Real-Time' },
      ];
  const outcomes = Array.isArray(ex.outcomes) && ex.outcomes.length === 3
    ? ex.outcomes
    : [
        { num: '01', label: 'Custom Software & Platforms' },
        { num: '02', label: 'Web, Mobile & Cloud Systems' },
        { num: '03', label: 'Full-Stack & IT Services' },
      ];
  const climax = Array.isArray(ex.climax_words) && ex.climax_words.length === 3
    ? ex.climax_words
    : ['Design.', 'Engineer.', 'Ship.'];

  return {
    outro_only: outroOnly,
    video_format: videoFormat,
    series_tag: (spec.series_tag || 'OLVEN TECHNOLOGIES').toUpperCase().slice(0, 32),
    accent: (spec.accent_hex && spec.accent_hex.startsWith('#')) ? spec.accent_hex : '#E5B869',
    shot1_l1: rs.shot1_l1 || spec.poster_line1 || 'Most software',
    shot1_l2: rs.shot1_l2 || spec.poster_line2 || 'slows you down.',
    shot2_l1: rs.shot2_l1 || 'Disconnected tools',
    shot2_l2: rs.shot2_l2 || 'cost real momentum.',
    shot3_l1: rs.shot3_l1 || 'One unified',
    shot3_l2: rs.shot3_l2 || 'software core.',
    shot4_l1: rs.shot4_l1 || 'Built around',
    shot4_l2: rs.shot4_l2 || 'your workflow.',
    shot5_l1: rs.shot5_l1 || 'Clarity across',
    shot5_l2: rs.shot5_l2 || 'every layer.',
    explainer: {
      chaos_nodes: chaos,
      pipeline_title: (ex.pipeline_title || 'UNIFIED ARCHITECTURE').toUpperCase().slice(0, 34),
      pipeline_steps: pipeSteps,
      dashboard_title: (ex.dashboard_title || 'SYSTEM COMMAND · LIVE').toUpperCase().slice(0, 34),
      chart_label: (ex.chart_label || 'LIVE OPERATIONAL THROUGHPUT').toUpperCase().slice(0, 34),
      dashboard_kpis: kpis,
      portfolio_feature: (ex.portfolio_feature || 'skuvo').toLowerCase() === 'edict' ? 'edict' : 'skuvo',
      portfolio_title: ex.portfolio_title || 'Skuvo',
      portfolio_sub: ex.portfolio_sub || 'Manufacturing & B2B Ledger.',
      outcomes,
      climax_words: climax,
    },
    timings,
  };
}

function buildOverlayHtml(cfg) {
  const cfgJson = JSON.stringify(cfg).replace(/<\/script>/gi, '<\\/script>');
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @font-face { font-family: 'Instrument Serif'; src: url('/assets/InstrumentSerif-Regular.woff2') format('woff2'); font-weight: 400; font-style: normal; }
  @font-face { font-family: 'Instrument Serif'; src: url('/assets/InstrumentSerif-Italic.woff2') format('woff2'); font-weight: 400; font-style: italic; }
  @font-face { font-family: 'Plus Jakarta Sans'; src: url('/assets/PlusJakartaSans.woff2') format('woff2'); font-weight: 400 800; }
  @font-face { font-family: 'IBM Plex Mono'; src: url('/assets/IBMPlexMono.woff2') format('woff2'); font-weight: 400 700; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: transparent !important; }
  #c { position: fixed; inset: 0; width: ${W}px; height: ${H}px; display: block; background: transparent; }
</style>
</head>
<body>
<canvas id="c" width="${W}" height="${H}"></canvas>
<script>
const W = ${W}, H = ${H}, FPS = ${FPS};
const CFG = ${cfgJson};
const TIM = CFG.timings;
const BEATS = TIM.beats || [];
const OUTRO_START = TIM.outro_start || 0;
const CUES = TIM.word_cues || [];
const HAS_VO = Boolean(TIM.has_vo);
const FMT = CFG.video_format;
const EX = CFG.explainer;
const BRASS = '#E5B869';
const EMERALD = '#14B89A';
const DEEP_EMERALD = '#096A66';
const IVORY = '#F7F3EC';
const ALABASTER = '#F4EFE6';
const CRIMSON = '#EF5A5A';

const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeOutExpo = (x) => { const t = clamp(x); return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); };
const easeInOutQuart = (x) => { const t = clamp(x); return t < 0.5 ? 8*t*t*t*t : 1 - Math.pow(-2*t+2, 4)/2; };
const easeOutBack = (x) => { const t = clamp(x), c1 = 1.28, c3 = c1 + 1; return 1 + c3*Math.pow(t-1,3) + c1*Math.pow(t-1,2); };

function loadImg(src) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(im);
    im.src = src;
  });
}

function makeLumaAlphaLogo(img) {
  if (!img || !img.naturalWidth) return img;
  const oc = document.createElement('canvas');
  oc.width = img.naturalWidth;
  oc.height = img.naturalHeight;
  const octx = oc.getContext('2d');
  octx.drawImage(img, 0, 0);
  const id = octx.getImageData(0, 0, oc.width, oc.height);
  const d = id.data;
  for (let i = 0; i < d.length; i += 4) {
    const lum = Math.max(d[i], d[i + 1], d[i + 2]);
    d[i] = 255; d[i + 1] = 255; d[i + 2] = 255;
    d[i + 3] = lum < 24 ? 0 : Math.min(255, Math.round((lum - 24) * 1.15));
  }
  octx.putImageData(id, 0, 0);
  return oc;
}

let IMG_LOGO_B, IMG_LOGO_W, IMG_SKUVO, IMG_EDICT;
Promise.all([
  document.fonts.ready,
  loadImg('/assets/logo_black_on_white.png').then((im) => (IMG_LOGO_B = im)),
  loadImg('/assets/logo_white_on_black.png').then((im) => (IMG_LOGO_W = makeLumaAlphaLogo(im))),
  loadImg('/olven/skuvo.png').then((im) => (IMG_SKUVO = im)),
  loadImg('/olven/edict.png').then((im) => (IMG_EDICT = im)),
]).then(() => { window.__OVERLAY_READY__ = true; });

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

function fitFont(c, text, maxPx, maxW, family, weight = '800', style = 'normal', minPx = 36) {
  let sz = maxPx;
  while (sz > minPx) {
    c.font = style + ' ' + weight + ' ' + sz + 'px ' + family;
    if (c.measureText(String(text || '')).width <= maxW) break;
    sz -= 3;
  }
  return { sz, font: style + ' ' + weight + ' ' + sz + 'px ' + family };
}

function drawScrim(c, topA, midA, botA) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0.0, 'rgba(7,7,9,' + topA + ')');
  g.addColorStop(0.46, 'rgba(7,7,9,' + midA + ')');
  g.addColorStop(1.0, 'rgba(7,7,9,' + botA + ')');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}

function drawMaskedLine(c, text, x, y, font, color, prog, align = 'center', shadow = false) {
  const p = easeOutExpo(prog);
  if (p <= 0.005) return;
  c.save();
  c.font = font;
  const sz = parseInt((font.match(/(\\d+)px/) || [0, 100])[1], 10);
  c.beginPath();
  c.rect(0, y - sz * 1.18, W, sz * 1.58);
  c.clip();
  c.globalAlpha = clamp(p * 1.35);
  c.fillStyle = color;
  c.textAlign = align;
  c.textBaseline = 'alphabetic';
  if (shadow) {
    c.shadowColor = 'rgba(0,0,0,0.72)';
    c.shadowBlur = 28;
    c.shadowOffsetY = 8;
  }
  c.fillText(String(text || ''), x, y + lerp(sz * 0.88, 0, p));
  c.restore();
}

function drawDualHeadline(c, l1, l2, y1, y2, prog, accentCol = BRASS, maxPx1 = 98, maxPx2 = 114) {
  const f1 = fitFont(c, l1, maxPx1, W - 128, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 54);
  const f2 = fitFont(c, l2, maxPx2, W - 128, '"Instrument Serif", Georgia, serif', '400', 'italic', 60);
  drawMaskedLine(c, l1, W / 2, y1, f1.font, IVORY, prog, 'center', true);
  drawMaskedLine(c, l2, W / 2, y2, f2.font, accentCol, prog - 0.14, 'center', true);
}

function drawPill(c, text, cx, y, bg, fg, prog, fontSize = 26) {
  const p = easeOutBack(prog);
  if (p <= 0.01) return;
  c.save();
  c.globalAlpha = clamp(p);
  c.font = '700 ' + fontSize + 'px "IBM Plex Mono", monospace';
  const tw = c.measureText(String(text || '')).width;
  const pw = Math.min(W - 100, tw + 56), ph = fontSize + 30;
  c.translate(cx, y);
  c.scale(lerp(0.86, 1.0, clamp(p)), lerp(0.86, 1.0, clamp(p)));
  c.fillStyle = bg;
  rrect(c, -pw / 2, -ph / 2, pw, ph, ph / 2);
  c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.20)';
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = fg;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(String(text || ''), 0, 2);
  c.restore();
}

function drawWhipWipe(c, lt, dur, color) {
  const p = clamp(lt / dur);
  if (p <= 0 || p >= 1) return;
  const xStart = p < 0.5 ? lerp(-W, 0, easeOutExpo(p * 2)) : lerp(0, W, easeInOutQuart((p - 0.5) * 2));
  c.save();
  c.fillStyle = color;
  c.fillRect(xStart, 0, W, H);
  c.restore();
}

// ============================================================================
// MOTION GRAPHIC 1: ANIMATED FRAGMENTED CHAOS NODES (WHAT-A-STORY PAIN BEAT!)
// ============================================================================
function drawChaosNodesDiagram(c, lt, dur) {
  drawScrim(c, 0.56, 0.58, 0.78);
  drawPill(c, 'THE BOTTLENECK', W / 2, 206, 'rgba(239,90,90,0.22)', '#FF8A8A', lt / 0.28, 24);
  drawDualHeadline(c, CFG.shot2_l1, CFG.shot2_l2, 326, 434, lt / 0.34, BRASS, 90, 104);

  const cx = W / 2, cy = 985;
  const nodes = EX.chaos_nodes || ['Spreadsheets', 'Manual Sync', 'Siloed ERP', 'Delayed Ops'];
  const subTags = ['MANUAL ENTRY', 'BROKEN SYNC', 'DATA SILO', 'STALLED OPS'];
  const coords = [
    { x: 280, y: 695 },
    { x: 800, y: 745 },
    { x: 280, y: 1275 },
    { x: 800, y: 1225 },
  ];

  // Animated crimson fault lines radiating from central bottleneck core to each silo card
  c.save();
  for (let i = 0; i < 4; i++) {
    const p = easeOutCubic(clamp((lt - 0.16 - i * 0.16) / 0.45));
    if (p <= 0.01) continue;
    const tx = coords[i].x, ty = coords[i].y;
    const mx = lerp(cx, tx, p), my = lerp(cy, ty, p);
    c.strokeStyle = 'rgba(239,90,90,0.62)';
    c.lineWidth = 3.5;
    c.setLineDash([14, 12]);
    c.lineDashOffset = -lt * 95;
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(mx, my);
    c.stroke();
    c.setLineDash([]);

    // Pulsing warning packet sliding along fault wire
    const pkt = (lt * 0.85 + i * 0.27) % 1;
    const px = lerp(tx, cx, pkt), py = lerp(ty, cy, pkt);
    c.fillStyle = CRIMSON;
    c.beginPath(); c.arc(px, py, 8, 0, Math.PI * 2); c.fill();
  }
  c.restore();

  // Central Bottleneck Core Ring (smooth pulsing sonar rings!)
  const coreP = easeOutBack(clamp((lt - 0.10) / 0.40));
  c.save();
  c.translate(cx, cy);
  c.scale(coreP, coreP);
  for (let k = 1; k <= 3; k++) {
    const pulse = (lt * 0.9 + k * 0.33) % 1;
    c.strokeStyle = 'rgba(239,90,90,' + ((1 - pulse) * 0.45).toFixed(3) + ')';
    c.lineWidth = 2.5;
    c.beginPath(); c.arc(0, 0, 74 + pulse * 95, 0, Math.PI * 2); c.stroke();
  }
  c.fillStyle = 'rgba(24,14,16,0.92)';
  c.strokeStyle = CRIMSON;
  c.lineWidth = 3.5;
  c.beginPath(); c.arc(0, 0, 82, 0, Math.PI * 2); c.fill(); c.stroke();
  c.fillStyle = '#FF9C9C';
  c.font = '700 22px "IBM Plex Mono", monospace';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('FRICTION', 0, -12);
  c.fillStyle = IVORY;
  c.font = '800 28px "Plus Jakarta Sans", sans-serif';
  c.fillText('SILOS', 0, 20);
  c.restore();

  // 4 Floating Silo Pain Cards (crisp vector icon + auto-fitted 40px bold label!)
  for (let i = 0; i < 4; i++) {
    const np = easeOutBack(clamp((lt - 0.20 - i * 0.22) / 0.42));
    if (np <= 0.01) continue;
    const bob = Math.sin(lt * 2.6 + i * 1.5) * 9;
    const cw = 420, ch = 186;
    const bx = coords[i].x - cw / 2;
    const by = coords[i].y - ch / 2 + bob;

    c.save();
    c.globalAlpha = clamp(np);
    c.shadowColor = 'rgba(0,0,0,0.68)';
    c.shadowBlur = 34; c.shadowOffsetY = 14;
    c.fillStyle = 'rgba(16,17,22,0.92)';
    rrect(c, bx, by, cw, ch, 24);
    c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.strokeStyle = 'rgba(239,90,90,0.52)';
    c.lineWidth = 2.5;
    c.stroke();

    // Red left accent strip
    c.fillStyle = CRIMSON;
    rrect(c, bx, by + 26, 7, ch - 52, 4);
    c.fill();

    // Crisp status tag + warning dot
    c.fillStyle = '#FF8C8C';
    c.font = '700 21px "IBM Plex Mono", monospace';
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillText('✕  ' + subTags[i], bx + 32, by + 54);

    // Big phone-legible node title
    const nf = fitFont(c, nodes[i], 42, cw - 60, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 28);
    c.font = nf.font;
    c.fillStyle = IVORY;
    c.fillText(String(nodes[i]), bx + 32, by + 128);
    c.restore();
  }
}

// ============================================================================
// MOTION GRAPHIC 2: ANIMATED 3-STAGE UNIFIED ARCHITECTURE PIPELINE (WHAT-A-STORY!)
// ============================================================================
function drawUnifiedPipelineDiagram(c, lt, dur, badgeText, l1, l2) {
  drawScrim(c, 0.56, 0.56, 0.78);
  drawPill(c, badgeText || EX.pipeline_title, W / 2, 206, 'rgba(20,184,154,0.20)', '#5CEFD3', lt / 0.28, 23);
  drawDualHeadline(c, l1 || CFG.shot3_l1, l2 || CFG.shot3_l2, 322, 428, lt / 0.34, EMERALD, 92, 106);

  const steps = EX.pipeline_steps || ['Ingest', 'Core Ledger', 'Live Control'];
  const badges = ['STEP 01 · CONNECTED', 'STEP 02 · UNIFIED', 'STEP 03 · LIVE'];
  const stageY = [635, 930, 1225];
  const cardX = 86, cardW = W - 172, cardH = 212;

  // Top converging energy streams showing fragmented inputs merging smoothly into Stage 01!
  c.save();
  const inXs = [190, 420, 660, 890];
  for (let k = 0; k < 4; k++) {
    const sp = easeOutCubic(clamp((lt - 0.12 - k * 0.08) / 0.45));
    if (sp <= 0.01) continue;
    c.strokeStyle = 'rgba(229,184,105,0.50)';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(inXs[k], 515);
    c.bezierCurveTo(inXs[k], 575, W / 2, 565, W / 2, stageY[0]);
    c.stroke();

    // Glowing gold data dot flowing into Stage 01
    const pt = (lt * 0.95 + k * 0.25) % 1;
    const ix = lerp(inXs[k], W / 2, easeInOutQuart(pt));
    const iy = lerp(515, stageY[0], pt);
    c.fillStyle = BRASS;
    c.beginPath(); c.arc(ix, iy, 7, 0, Math.PI * 2); c.fill();
  }
  c.restore();

  // Connecting vertical glowing conduits between Stage 01 -> 02 -> 03
  for (let i = 0; i < 2; i++) {
    const lp = easeOutCubic(clamp((lt - 0.65 - i * 0.95) / 0.45));
    if (lp <= 0.01) continue;
    const yTop = stageY[i] + cardH;
    const yBot = stageY[i + 1];
    c.save();
    c.strokeStyle = EMERALD;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(W / 2, yTop);
    c.lineTo(W / 2, lerp(yTop, yBot, lp));
    c.stroke();
    // Moving energy pulse bead
    const pt = (lt * 1.4 + i * 0.5) % 1;
    c.fillStyle = '#A3FFF0';
    c.shadowColor = EMERALD; c.shadowBlur = 18;
    c.beginPath(); c.arc(W / 2, lerp(yTop, yBot, pt), 9, 0, Math.PI * 2); c.fill();
    c.restore();
  }

  // 3 Stacked Glassmorphic Architecture Modules
  for (let i = 0; i < 3; i++) {
    const appearAt = 0.22 + i * 0.95;
    const p = easeOutBack(clamp((lt - appearAt) / 0.44));
    if (p <= 0.01) continue;
    const barP = easeOutCubic(clamp((lt - appearAt - 0.22) / 0.75));
    const y = stageY[i] + lerp(42, 0, clamp(p));
    const isFinal = i === 2;

    c.save();
    c.globalAlpha = clamp(p);
    c.shadowColor = 'rgba(0,0,0,0.70)';
    c.shadowBlur = 40; c.shadowOffsetY = 16;
    c.fillStyle = isFinal ? 'rgba(9,44,44,0.92)' : 'rgba(16,18,24,0.92)';
    rrect(c, cardX, y, cardW, cardH, 26);
    c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.strokeStyle = isFinal ? EMERALD : (i === 1 ? BRASS : 'rgba(247,243,236,0.28)');
    c.lineWidth = isFinal ? 3.5 : 2.4;
    c.stroke();

    // Left circular geometric vector icon medallion
    const mx = cardX + 94, my = y + cardH / 2;
    c.fillStyle = isFinal ? 'rgba(20,184,154,0.22)' : 'rgba(229,184,105,0.16)';
    c.beginPath(); c.arc(mx, my, 52, 0, Math.PI * 2); c.fill();
    c.strokeStyle = isFinal ? EMERALD : BRASS;
    c.lineWidth = 3;
    c.stroke();
    c.fillStyle = isFinal ? '#6FF7DF' : BRASS;
    c.font = '700 36px "IBM Plex Mono", monospace';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('0' + (i + 1), mx, my + 2);

    // Stage badge + big phone-legible title
    c.fillStyle = isFinal ? '#6FF7DF' : BRASS;
    c.font = '700 22px "IBM Plex Mono", monospace';
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillText(badges[i], cardX + 180, y + 66);

    const sf = fitFont(c, steps[i], 50, cardW - 240, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 32);
    c.font = sf.font;
    c.fillStyle = IVORY;
    c.fillText(String(steps[i]), cardX + 180, y + 128);

    // Animated live activation bar inside module
    const bx = cardX + 180, bw = cardW - 230, by = y + 162;
    c.fillStyle = 'rgba(255,255,255,0.12)';
    rrect(c, bx, by, bw, 10, 5); c.fill();
    c.fillStyle = isFinal ? EMERALD : BRASS;
    rrect(c, bx, by, bw * barP, 10, 5); c.fill();
    c.restore();
  }
}

// ============================================================================
// MOTION GRAPHIC 3: ANIMATED INTERACTIVE DARK SAAS TELEMETRY DASHBOARD!
// ============================================================================
function drawLiveSaasDashboard(c, lt, dur) {
  drawScrim(c, 0.56, 0.62, 0.80);
  drawDualHeadline(c, CFG.shot4_l1, CFG.shot4_l2, 278, 384, lt / 0.34, EMERALD, 90, 104);

  const wp = easeOutExpo(clamp((lt - 0.08) / 0.48));
  const dx = 56, dy = lerp(640, 456, wp), dw = W - 112, dh = 1040;

  c.save();
  c.globalAlpha = clamp(wp);
  c.shadowColor = 'rgba(0,0,0,0.80)';
  c.shadowBlur = 65; c.shadowOffsetY = 26;
  c.fillStyle = 'rgba(12,14,19,0.96)';
  rrect(c, dx, dy, dw, dh, 30);
  c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;
  c.strokeStyle = 'rgba(20,184,154,0.48)';
  c.lineWidth = 3;
  c.stroke();

  // Top App Chrome Bar
  c.fillStyle = 'rgba(255,255,255,0.05)';
  rrect(c, dx + 2, dy + 2, dw - 4, 82, 28);
  c.fill();
  ['#EF5A5A', '#E5B869', '#14B89A'].forEach((col, i) => {
    c.fillStyle = col;
    c.beginPath(); c.arc(dx + 44 + i * 28, dy + 44, 8, 0, Math.PI * 2); c.fill();
  });
  c.fillStyle = '#D7D5CE';
  c.font = '700 22px "IBM Plex Mono", monospace';
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(EX.dashboard_title || 'CLOUD HEALTH · LIVE', dx + 148, dy + 44);

  // Pulsing Emerald LIVE badge right
  const livePulse = 0.72 + 0.28 * Math.sin(lt * 5.2);
  c.fillStyle = 'rgba(20,184,154,0.18)';
  rrect(c, dx + dw - 210, dy + 22, 178, 44, 22); c.fill();
  c.fillStyle = 'rgba(20,184,154,' + livePulse.toFixed(2) + ')';
  c.beginPath(); c.arc(dx + dw - 182, dy + 44, 7, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#6FF7DF';
  c.font = '700 20px "IBM Plex Mono", monospace';
  c.fillText('HEALTHY', dx + dw - 160, dy + 45);

  // Row 1: 3 Animated KPI Tiles
  const kpis = EX.dashboard_kpis || [
    { label: 'RELEASES', value: 'Automated' },
    { label: 'PIPELINES', value: 'Verified' },
    { label: 'TELEMETRY', value: 'Real-Time' },
  ];
  const kw = (dw - 96) / 3;
  const ky = dy + 114;
  const cursorClickT = 2.05;
  const clicked = lt >= cursorClickT;

  for (let i = 0; i < 3; i++) {
    const kp = easeOutBack(clamp((lt - 0.26 - i * 0.20) / 0.40));
    if (kp <= 0.01) continue;
    const kx = dx + 32 + i * (kw + 16);
    const isHi = (i === 1 && clicked);
    c.save();
    c.globalAlpha = clamp(kp);
    c.fillStyle = isHi ? 'rgba(20,184,154,0.18)' : 'rgba(255,255,255,0.045)';
    c.strokeStyle = isHi ? EMERALD : 'rgba(255,255,255,0.14)';
    c.lineWidth = isHi ? 3 : 2;
    rrect(c, kx, ky, kw, 186, 20);
    c.fill(); c.stroke();

    const lf = fitFont(c, String(kpis[i].label || '').toUpperCase(), 20, kw - 40, '"IBM Plex Mono", monospace', '700', 'normal', 13);
    c.fillStyle = isHi ? '#6FF7DF' : '#9DA6A8';
    c.font = lf.font;
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillText(String(kpis[i].label || '').toUpperCase(), kx + 24, ky + 48);

    const vf = fitFont(c, kpis[i].value, 42, kw - 44, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 26);
    c.font = vf.font;
    c.fillStyle = isHi ? '#FFFFFF' : (i === 0 ? BRASS : IVORY);
    c.fillText(String(kpis[i].value || ''), kx + 24, ky + 118);

    // Subtle accent bar
    c.fillStyle = isHi ? EMERALD : (i === 0 ? BRASS : 'rgba(20,184,154,0.65)');
    rrect(c, kx + 24, ky + 148, (kw - 48) * easeOutCubic(clamp((lt - 0.4 - i * 0.2) / 0.7)), 8, 4);
    c.fill();
    c.restore();
  }

  // Row 2: Live Left-to-Right Drawing Area Telemetry Chart!
  const cx0 = dx + 32, cy0 = dy + 334, cw = dw - 64, ch = 415;
  c.fillStyle = 'rgba(255,255,255,0.03)';
  c.strokeStyle = 'rgba(255,255,255,0.11)';
  c.lineWidth = 2;
  rrect(c, cx0, cy0, cw, ch, 22);
  c.fill(); c.stroke();

  c.fillStyle = BRASS;
  c.font = '700 21px "IBM Plex Mono", monospace';
  c.textAlign = 'left'; c.textBaseline = 'alphabetic';
  c.fillText(EX.chart_label || 'LIVE SYSTEM PERFORMANCE', cx0 + 28, cy0 + 46);

  // Subtle horizontal gridlines
  for (let g = 1; g <= 4; g++) {
    const gy = cy0 + 75 + g * 72;
    c.strokeStyle = 'rgba(255,255,255,0.07)';
    c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(cx0 + 26, gy); c.lineTo(cx0 + cw - 26, gy); c.stroke();
  }

  // Smooth ascending Bezier-like telemetry waveform drawn progressively left-to-right!
  const chartProg = easeOutCubic(clamp((lt - 0.45) / 2.20));
  const plotL = cx0 + 34, plotR = cx0 + cw - 34, plotTop = cy0 + 95, plotBot = cy0 + ch - 34;
  const ptsN = 48;
  const curvePt = (u) => {
    const x = lerp(plotL, plotR, u);
    const wave = 0.24 + 0.56 * Math.pow(u, 0.85) + 0.08 * Math.sin(u * 10.5) + 0.04 * Math.cos(u * 18.0);
    const y = lerp(plotBot, plotTop, clamp(wave, 0.08, 0.94));
    return [x, y];
  };

  if (chartProg > 0.01) {
    const maxI = Math.max(1, Math.floor(ptsN * chartProg));
    // Area gradient fill
    const ag = c.createLinearGradient(0, plotTop, 0, plotBot);
    ag.addColorStop(0, 'rgba(20,184,154,0.40)');
    ag.addColorStop(1, 'rgba(20,184,154,0.02)');
    c.beginPath();
    const [sx, sy] = curvePt(0);
    c.moveTo(sx, plotBot);
    c.lineTo(sx, sy);
    let lastX = sx, lastY = sy;
    for (let i = 1; i <= maxI; i++) {
      const [px, py] = curvePt(i / ptsN);
      c.lineTo(px, py);
      lastX = px; lastY = py;
    }
    c.lineTo(lastX, plotBot);
    c.closePath();
    c.fillStyle = ag;
    c.fill();

    // Glowing emerald stroke curve
    c.beginPath();
    c.moveTo(sx, sy);
    for (let i = 1; i <= maxI; i++) {
      const [px, py] = curvePt(i / ptsN);
      c.lineTo(px, py);
    }
    c.strokeStyle = '#3AF2CE';
    c.lineWidth = 5;
    c.lineCap = 'round';
    c.stroke();

    // Glowing live head beacon
    c.fillStyle = '#FFFFFF';
    c.shadowColor = EMERALD; c.shadowBlur = 22;
    c.beginPath(); c.arc(lastX, lastY, 10, 0, Math.PI * 2); c.fill();
    c.shadowBlur = 0;
  }

  // Row 3: Two Crisp Live Pipeline Verification Rows
  const rows = [
    { label: 'Core API & Cloud Layer', status: 'VERIFIED', at: 1.15 },
    { label: 'Automated Delivery Sync', status: 'ACTIVE', at: 1.75 },
  ];
  rows.forEach((r, idx) => {
    const rp = easeOutCubic(clamp((lt - r.at) / 0.42));
    if (rp <= 0.01) return;
    const ry = dy + 782 + idx * 110;
    c.save();
    c.globalAlpha = rp;
    c.fillStyle = 'rgba(255,255,255,0.045)';
    c.strokeStyle = 'rgba(255,255,255,0.12)';
    c.lineWidth = 2;
    rrect(c, cx0, ry, cw, 88, 18);
    c.fill(); c.stroke();

    c.fillStyle = EMERALD;
    c.beginPath(); c.arc(cx0 + 44, ry + 44, 15, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#071413';
    c.font = '800 20px "Plus Jakarta Sans", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('✓', cx0 + 44, ry + 45);

    c.fillStyle = IVORY;
    c.font = '700 32px "Plus Jakarta Sans", sans-serif';
    c.textAlign = 'left';
    c.fillText(r.label, cx0 + 84, ry + 45);

    c.fillStyle = '#6FF7DF';
    c.font = '700 22px "IBM Plex Mono", monospace';
    c.textAlign = 'right';
    c.fillText(r.status, cx0 + cw - 30, ry + 45);
    c.restore();
  });

  // Animated Glowing Vector Cursor gliding onto KPI #2 and clicking!
  const curMove = easeInOutQuart(clamp((lt - 1.10) / 0.90));
  if (lt >= 1.10 && lt <= dur - 0.25) {
    const curX = lerp(dx + dw - 140, dx + 32 + kw + 16 + kw * 0.55, curMove);
    const curY = lerp(dy + 680, ky + 115, curMove);
    // Click ripple
    if (clicked && lt < cursorClickT + 0.65) {
      const rp = clamp((lt - cursorClickT) / 0.65);
      c.strokeStyle = 'rgba(111,247,223,' + ((1 - rp) * 0.85).toFixed(3) + ')';
      c.lineWidth = 4;
      c.beginPath(); c.arc(curX, curY, 12 + rp * 64, 0, Math.PI * 2); c.stroke();
    }
    // Crisp white vector pointer
    c.save();
    c.translate(curX, curY);
    c.shadowColor = 'rgba(0,0,0,0.65)'; c.shadowBlur = 14;
    c.fillStyle = '#FFFFFF';
    c.strokeStyle = '#070709';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(0, 44);
    c.lineTo(13, 33);
    c.lineTo(24, 52);
    c.lineTo(32, 47);
    c.lineTo(21, 29);
    c.lineTo(36, 28);
    c.closePath();
    c.fill(); c.stroke();
    c.restore();
  }
  c.restore();
}

// ============================================================================
// MOTION GRAPHIC 4: REAL OLVENTECH FLAGSHIP PRODUCT SHOWCASE (SKUVO / EDICT)
// ============================================================================
function drawProductProofShowcase(c, lt, dur, forceProduct = null, showKpiStrip = true) {
  const prod = forceProduct || EX.portfolio_feature || 'skuvo';
  const isEdict = prod === 'edict';
  const img = isEdict ? IMG_EDICT : IMG_SKUVO;
  const accent = isEdict ? '#4EE1C5' : BRASS;

  drawScrim(c, 0.56, 0.50, 0.72);
  if (showKpiStrip) {
    drawDualHeadline(c, CFG.shot4_l1, CFG.shot4_l2, 278, 382, lt / 0.34, accent, 90, 104);
  } else {
    drawPill(c, isEdict ? 'FLAGSHIP BUILD · 02' : 'FLAGSHIP BUILD · 01', W / 2, 224,
      isEdict ? 'rgba(20,184,154,0.22)' : 'rgba(229,184,105,0.22)', accent, lt / 0.28, 25);
    drawMaskedLine(c, isEdict ? 'Edict' : 'Skuvo', W / 2, 375, '800 116px "Plus Jakarta Sans", sans-serif', IVORY, (lt - 0.08) / 0.30, 'center', true);
    drawMaskedLine(c, isEdict ? 'Speak messy. Act in under 2s.' : 'Manufacturing & B2B Ledger.', W / 2, 456,
      'italic 400 58px "Instrument Serif", Georgia, serif', '#D7CFC2', (lt - 0.16) / 0.34, 'center', true);
  }

  if (img && img.naturalWidth > 0) {
    const cardP = easeOutExpo(clamp((lt - 0.08) / 0.52));
    const cw = 960, ch = showKpiStrip ? 690 : 760;
    const cx = (W - cw) / 2;
    const cy = lerp(960, showKpiStrip ? 462 : 550, cardP);

    c.save();
    c.globalAlpha = cardP;
    c.shadowColor = 'rgba(0,0,0,0.75)';
    c.shadowBlur = 60; c.shadowOffsetY = 24;
    rrect(c, cx, cy, cw, ch, 28);
    c.fillStyle = '#090A0D';
    c.fill();
    c.clip();

    const sw = img.naturalWidth, sh = img.naturalHeight;
    const z = lerp(1.00, 1.11, clamp(lt / Math.max(1, dur)));
    if (isEdict) {
      // Strictly crop right 48% (ONLY the two sleek dark Android phones + glowing voice orb!)
      const srcW = (sw * 0.48) / z;
      const srcH = (sh * 0.94) / z;
      const srcX = sw * 0.51 + lerp(0, sw * 0.02, clamp(lt / Math.max(1, dur)));
      const srcY = sh * 0.03;
      c.drawImage(img, srcX, srcY, srcW, srcH, cx, cy, cw, ch);
    } else {
      // Strictly crop the 3 sleek dark Skuvo dashboard screens (skipping outer banner!)
      const srcW = (sw * 0.72) / z;
      const srcH = (sh * 0.62) / z;
      const srcX = (sw - srcW) / 2 + lerp(-22, 22, clamp(lt / Math.max(1, dur)));
      const srcY = sh * 0.275;
      c.drawImage(img, srcX, srcY, srcW, srcH, cx, cy, cw, ch);
    }
    c.restore();

    c.save();
    c.globalAlpha = cardP;
    c.strokeStyle = isEdict ? 'rgba(78,225,197,0.55)' : 'rgba(229,184,105,0.55)';
    c.lineWidth = 3;
    rrect(c, cx, cy, cw, ch, 28);
    c.stroke();
    c.restore();
  }

  if (showKpiStrip) {
    // 3 Crisp Qualitative KPI Strip Tiles beneath the real product showcase
    const kpis = EX.dashboard_kpis || [
      { label: 'INVENTORY', value: 'Synced' },
      { label: 'APPROVALS', value: 'Automated' },
      { label: 'VISIBILITY', value: 'Real-Time' },
    ];
    const tw = 304, gap = 24, x0 = (W - (tw * 3 + gap * 2)) / 2, ty = 1210;
    for (let i = 0; i < 3; i++) {
      const tp = easeOutBack(clamp((lt - 0.55 - i * 0.25) / 0.40));
      if (tp <= 0.01) continue;
      const x = x0 + i * (tw + gap);
      c.save();
      c.globalAlpha = clamp(tp);
      c.fillStyle = 'rgba(14,15,21,0.90)';
      c.strokeStyle = i === 2 ? accent : 'rgba(247,243,236,0.22)';
      c.lineWidth = 2.5;
      rrect(c, x, ty, tw, 178, 22);
      c.fill(); c.stroke();

      const klf = fitFont(c, String(kpis[i].label || '').toUpperCase(), 20, tw - 32, '"IBM Plex Mono", monospace', '700', 'normal', 13);
      c.fillStyle = accent;
      c.font = klf.font;
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      c.fillText(String(kpis[i].label || '').toUpperCase(), x + tw / 2, ty + 54);

      const vf = fitFont(c, kpis[i].value, 40, tw - 36, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 26);
      c.font = vf.font;
      c.fillStyle = IVORY;
      c.fillText(String(kpis[i].value || ''), x + tw / 2, ty + 124);
      c.restore();
    }
  } else {
    drawPill(c, isEdict ? 'MOBILE APPS & AI WORKFLOWS' : 'CUSTOM WEB PLATFORMS', W / 2, 1435, 'rgba(17,18,22,0.90)', IVORY, (lt - 0.38) / 0.34, 24);
  }
}

// ============================================================================
// MOTION GRAPHIC 5: 3 SPRING-POPPING EXECUTIVE OUTCOME / SERVICE CARDS!
// ============================================================================
function drawOutcomesCards(c, lt, dur, l1, l2, items) {
  drawScrim(c, 0.56, 0.54, 0.82);
  drawDualHeadline(c, l1, l2, 326, 442, lt / 0.34, BRASS, 94, 110);

  const list = (items && items.length ? items : EX.outcomes).slice(0, 3);
  list.forEach((s, i) => {
    const sp = easeOutBack(clamp((lt - 0.25 - i * 0.65) / 0.42));
    if (sp <= 0.01) return;
    const y = 665 + i * 230 + lerp(48, 0, clamp(sp));
    c.save();
    c.globalAlpha = clamp(sp);
    c.fillStyle = 'rgba(14,15,20,0.86)';
    c.strokeStyle = i === 2 ? BRASS : 'rgba(247,243,236,0.28)';
    c.lineWidth = i === 2 ? 3.2 : 2.5;
    rrect(c, 74, y, W - 148, 178, 26);
    c.fill(); c.stroke();

    c.fillStyle = BRASS;
    c.font = '700 44px "IBM Plex Mono", monospace';
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(String(s.num || ('0' + (i + 1))), 120, y + 90);

    const lf = fitFont(c, s.label, 48, W - 340, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 32);
    c.font = lf.font;
    c.fillStyle = IVORY;
    c.fillText(String(s.label || ''), 224, y + 90);
    c.restore();
  });
}

// ============================================================================
// MOTION GRAPHIC 6: 3-WORD RHYTHMIC DUAL-POLARITY CLIMAX!
// ============================================================================
function drawClimaxFlash(c, lt, dur) {
  const w3 = EX.climax_words || ['Design.', 'Engineer.', 'Ship.'];
  const seg = Math.max(0.5, dur / 3);
  if (lt < seg) {
    c.fillStyle = 'rgba(7,7,9,0.72)';
    c.fillRect(0, 0, W, H);
    const f = fitFont(c, w3[0], 150, W - 120, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 88);
    drawMaskedLine(c, w3[0], W / 2, H * 0.52, f.font, IVORY, lt / 0.24, 'center', false);
  } else if (lt < seg * 2) {
    c.fillStyle = ALABASTER;
    c.fillRect(0, 0, W, H);
    const f = fitFont(c, w3[1], 158, W - 120, '"Instrument Serif", Georgia, serif', '400', 'italic', 92);
    drawMaskedLine(c, w3[1], W / 2, H * 0.52, f.font, '#0B0B0E', (lt - seg) / 0.24, 'center', false);
  } else {
    c.fillStyle = DEEP_EMERALD;
    c.fillRect(0, 0, W, H);
    const f = fitFont(c, w3[2], 162, W - 120, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 92);
    drawMaskedLine(c, w3[2], W / 2, H * 0.52, f.font, IVORY, (lt - seg * 2) / 0.24, 'center', false);
  }
}

// ============================================================================
// CLEAN BOTTOM CINEMA VOICEOVER SUBTITLES (SHOWN ONLY WHEN REAL VO IS ACTIVE!)
// ============================================================================
function drawExecutiveSubtitles(c, t, isLightBg) {
  if (!HAS_VO || t >= OUTRO_START - 0.12) return;
  let active = null;
  for (let i = 0; i < CUES.length; i++) {
    if (t >= CUES[i].start && t <= CUES[i].end) { active = CUES[i]; break; }
  }
  if (!active || !active.words || !active.words.length) return;

  const font = '700 44px "Plus Jakarta Sans", sans-serif';
  c.save();
  c.font = font;
  const spaceW = c.measureText(' ').width;
  const widths = active.words.map((w) => c.measureText(w.word).width);
  const totalW = widths.reduce((a, b) => a + b, 0) + spaceW * Math.max(0, active.words.length - 1);
  const pillW = Math.min(W - 96, totalW + 76);
  const pillH = 88;
  const py = 1656;

  c.fillStyle = isLightBg ? 'rgba(11,11,14,0.88)' : 'rgba(9,10,14,0.82)';
  rrect(c, (W - pillW) / 2, py - pillH / 2, pillW, pillH, 22);
  c.fill();
  c.strokeStyle = 'rgba(229,184,105,0.34)';
  c.lineWidth = 2;
  c.stroke();

  let curX = (W - totalW) / 2;
  c.textAlign = 'left';
  c.textBaseline = 'middle';
  active.words.forEach((w, idx) => {
    const spoken = t >= w.start && t <= w.end + 0.08;
    c.fillStyle = spoken ? BRASS : IVORY;
    c.fillText(w.word, curX, py + 2);
    curX += widths[idx] + spaceW;
  });
  c.restore();
}

// ============================================================================
// MANDATORY LOCKED 2.50s PURE WHITE CURVED LIQUID SWASH OV OLVENTECH OUTRO!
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

function drawSignatureOutro(c, t) {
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
  if (swP > 0.01 && swP < 0.99) {
    c.beginPath();
    c.moveTo(0, frontY + 140);
    c.bezierCurveTo(W * 0.32, frontY - 190, W * 0.68, frontY + 230, W, frontY - 120);
    c.strokeStyle = '#D4D4D4';
    c.lineWidth = 6;
    c.stroke();
  }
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
    const sc = 1.05 * (1 + 0.022 * Math.sin(t * 2.8));
    c.scale(sc, sc);
    c.globalAlpha = loopFade * clamp((swP - 0.45) / 0.35);
    c.strokeStyle = '#000000';
    c.lineWidth = 18;
    c.lineCap = 'round';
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
    c.save();
    c.globalAlpha = logoIn;
    c.translate(cx, cy);
    c.scale(sc, sc);
    c.drawImage(IMG_LOGO_B, -tw / 2, -th / 2, tw, th);
    c.restore();
  }

  if (lt >= 0.76) {
    drawMaskedLine(c, "Engineered for what's next.", cx, 1320, '800 58px "Plus Jakarta Sans", sans-serif', '#0B0B0E', (lt - 0.76) / 0.34, 'center', false);
  }

  if (lt >= 1.04) {
    const ctaIn = easeOutCubic(clamp((lt - 1.04) / 0.32));
    const dy = 1445;
    c.save();
    c.globalAlpha = ctaIn;
    const dotX = cx - 156;
    const haloR = 16 * (1 + 0.32 * Math.abs(Math.sin(t * 3.8)));
    c.fillStyle = 'rgba(9,106,102,0.22)';
    c.beginPath(); c.arc(dotX, dy - 10, haloR, 0, Math.PI * 2); c.fill();
    c.fillStyle = DEEP_EMERALD;
    c.beginPath(); c.arc(dotX, dy - 10, 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2B2B30';
    c.font = '600 36px "IBM Plex Mono", monospace';
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillText('olventech.com', dotX + 30, dy);
    c.restore();
  }
}

// ============================================================================
// MAIN FRAME DISPATCHER (ALL 4 OLVEN 13.0 FORMATS!)
// ============================================================================
window.renderOverlay = function(frameIdx) {
  const t = frameIdx / FPS;
  ctx.clearRect(0, 0, W, H);

  if (CFG.outro_only) {
    ctx.fillStyle = '#070709';
    ctx.fillRect(0, 0, W, H);
    drawSignatureOutro(ctx, t);
    return;
  }

  let bIdx = 5;
  for (let i = 0; i < BEATS.length; i++) {
    if (t < BEATS[i].end) { bIdx = i; break; }
  }
  const b = BEATS[bIdx] || { start: 0, end: 5, dur: 5 };
  const lt = Math.max(0, t - b.start);
  const dur = Math.max(0.5, b.dur);
  let isLightFlash = false;
  let hideWm = (bIdx === 5) || t >= OUTRO_START;

  if (FMT === 'agency_sizzle_extended') {
    if (bIdx === 0) {
      const split = dur * 0.52;
      if (lt < split) {
        drawScrim(ctx, 0.36, 0.24, 0.78);
        drawDualHeadline(ctx, CFG.shot1_l1, CFG.shot1_l2, 1210, 1340, (lt - 0.05) / 0.36, BRASS, 106, 124);
      } else {
        const st = lt - split;
        drawScrim(ctx, 0.45, 0.28, 0.80);
        drawDualHeadline(ctx, CFG.shot2_l1, CFG.shot2_l2, 390, 515, st / 0.34, BRASS, 102, 122);
        drawPill(ctx, '●  CUSTOM SYSTEMS · CLOUD · AI', W / 2, 1465, 'rgba(9,106,102,0.92)', IVORY, (st - 0.35) / 0.34, 26);
      }
    } else if (bIdx === 1) {
      // Skuvo (first 50%) -> Edict (second 50%)!
      const half = dur * 0.50;
      if (lt < half) {
        drawProductProofShowcase(ctx, lt, half, 'skuvo', false);
      } else {
        drawProductProofShowcase(ctx, lt - half, dur - half, 'edict', false);
      }
    } else if (bIdx === 2) {
      // Engineer macro eyes (38%) -> 4-Build Rapid-Fire Spatial Web Showreel (62%)!
      const split = dur * 0.38;
      if (lt < split) {
        drawScrim(ctx, 0.42, 0.32, 0.74);
        ctx.fillStyle = '#070709';
        ctx.fillRect(0, 0, W, 124);
        ctx.fillRect(0, H - 124, W, 124);
        drawDualHeadline(ctx, CFG.shot3_l1, CFG.shot3_l2, 1245, 1375, lt / 0.34, BRASS, 98, 118);
      } else {
        const st = lt - split;
        const span = Math.max(0.8, dur - split);
        const q = span / 4;
        const items = [
          { name: 'APHELION', tag: 'REAL-TIME GPU WEB', light: false },
          { name: 'CAUSTIC', tag: 'SPATIAL OPTICS', light: true },
          { name: 'SOLSTICE', tag: '4-PASS LIGHT ENGINE', light: false },
          { name: 'CLAREMONT', tag: 'EDITORIAL ARCHITECTURE', light: false },
        ];
        const idx4 = Math.min(3, Math.floor(st / q));
        const it = items[idx4];
        const subT = st - idx4 * q;
        isLightFlash = it.light;
        if (it.light) hideWm = true;
        if (!it.light) {
          drawScrim(ctx, 0.25, 0.12, 0.80);
        } else {
          const g = ctx.createLinearGradient(0, H * 0.62, 0, H);
          g.addColorStop(0, 'rgba(244,239,230,0)');
          g.addColorStop(1, 'rgba(244,239,230,0.88)');
          ctx.fillStyle = g;
          ctx.fillRect(0, H * 0.62, W, H * 0.38);
        }
        const ink = it.light ? '#0B0B0E' : IVORY;
        const pillBg = it.light ? '#0B0B0E' : 'rgba(229,184,105,0.92)';
        const pillFg = it.light ? IVORY : '#0B0B0E';
        drawPill(ctx, it.tag, W / 2, 1295, pillBg, pillFg, subT / 0.18, 25);
        drawMaskedLine(ctx, it.name, W / 2, 1465, '800 124px "Plus Jakarta Sans", sans-serif', ink, subT / 0.20, 'center', !it.light);
      }
    } else if (bIdx === 3) {
      drawUnifiedPipelineDiagram(ctx, lt, dur, EX.pipeline_title, CFG.shot4_l1, CFG.shot4_l2);
    } else if (bIdx === 4) {
      const split = dur * 0.60;
      if (lt < split) {
        drawOutcomesCards(ctx, lt, split, 'One studio.', 'Every layer.', EX.outcomes);
      } else {
        const st = lt - split;
        drawScrim(ctx, 0.36, 0.30, 0.78);
        drawDualHeadline(ctx, CFG.shot5_l1, CFG.shot5_l2, 1220, 1355, st / 0.32, BRASS, 106, 126);
      }
    } else if (t < OUTRO_START + 0.45) {
      const seg = Math.max(0.5, dur / 3);
      isLightFlash = (lt >= seg && lt < seg * 2);
      drawClimaxFlash(ctx, lt, dur);
    }
  } else {
    // What-a-Story Style Enterprise IT / SaaS Dashboard / Corporate Profile Explainer (35-40s)!
    if (bIdx === 0) {
      drawScrim(ctx, 0.44, 0.28, 0.82);
      drawPill(ctx, CFG.series_tag, W / 2, 224, 'rgba(11,12,16,0.78)', BRASS, (lt - 0.10) / 0.30, 23);
      drawDualHeadline(ctx, CFG.shot1_l1, CFG.shot1_l2, 1205, 1335, (lt - 0.08) / 0.38, BRASS, 100, 118);
    } else if (bIdx === 1) {
      drawChaosNodesDiagram(ctx, lt, dur);
    } else if (bIdx === 2) {
      drawUnifiedPipelineDiagram(ctx, lt, dur, EX.pipeline_title, CFG.shot3_l1, CFG.shot3_l2);
    } else if (bIdx === 3) {
      if (FMT === 'saas_dashboard_explainer') {
        drawLiveSaasDashboard(ctx, lt, dur);
      } else {
        drawProductProofShowcase(ctx, lt, dur, EX.portfolio_feature, true);
      }
    } else if (bIdx === 4) {
      drawOutcomesCards(ctx, lt, dur, CFG.shot5_l1, CFG.shot5_l2, EX.outcomes);
    } else if (t < OUTRO_START + 0.45) {
      const seg = Math.max(0.5, dur / 3);
      isLightFlash = (lt >= seg && lt < seg * 2);
      drawClimaxFlash(ctx, lt, dur);
    }
  }

  // Crisp Motion-The-Agency horizontal whip-wipes at Beat 2 (Solution Reveal) & Beat 4 (Outcomes)!
  if (BEATS[2] && Math.abs(t - BEATS[2].start) <= 0.14) {
    drawWhipWipe(ctx, t - (BEATS[2].start - 0.14), 0.28, ALABASTER);
  }
  if (BEATS[4] && Math.abs(t - BEATS[4].start) <= 0.13) {
    drawWhipWipe(ctx, t - (BEATS[4].start - 0.13), 0.26, BRASS);
  }

  // Transparent top-left OV Olventech watermark (zero black box!)
  if (!hideWm && IMG_LOGO_W && IMG_LOGO_W.width > 0) {
    const lh = 38, lw = lh * (IMG_LOGO_W.width / IMG_LOGO_W.height);
    ctx.save();
    ctx.globalAlpha = 0.88;
    ctx.shadowColor = 'rgba(0,0,0,0.60)';
    ctx.shadowBlur = 14;
    ctx.drawImage(IMG_LOGO_W, 64, 72, lw, lh);
    ctx.restore();
  }

  // Clean bottom executive voiceover subtitles (only when real ElevenLabs VO is present!)
  drawExecutiveSubtitles(ctx, t, isLightFlash);

  // Sleek 4px progress bar
  if (t < OUTRO_START) {
    ctx.save();
    ctx.fillStyle = isLightFlash ? 'rgba(11,11,14,0.16)' : 'rgba(247,243,236,0.18)';
    ctx.fillRect(64, H - 56, W - 128, 4);
    ctx.fillStyle = isLightFlash ? '#0B0B0E' : BRASS;
    ctx.fillRect(64, H - 56, (W - 128) * clamp(t / Math.max(1, OUTRO_START)), 4);
    ctx.restore();
  }

  // Mandatory Locked 2.50s Pure White Curved Liquid Swash OV Olventech Outro!
  if (t >= OUTRO_START) {
    drawSignatureOutro(ctx, t);
  }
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

async function compositeOverlayToMp4(baseMp4, overlayHtml, bundle, totalFrames, audioPath, outMp4) {
  const exactDur = (totalFrames / FPS).toFixed(6);
  const durSec = totalFrames / FPS;
  const gop = FPS * 2;
  // Adaptive Make.com < 4.55 MiB bitrate calculator (keeps 32-40s HD video crisp & well inside 5 MB free cap!)
  const audioKbps = durSec > 28 ? 96 : 128;
  const targetVideoKbps = Math.max(540, Math.min(1380, Math.floor((3.92 * 8192) / durSec) - (audioKbps + 16)));
  const maxRateKbps = Math.round(targetVideoKbps * 1.28);
  const bufSizeKbps = Math.round(targetVideoKbps * 2.2);

  const { server, port } = await startAssetServer(bundle, overlayHtml);
  const browser = await chromium.launch({
    headless: true,
    executablePath: detectChrome(),
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => console.error('[OVERLAY PAGEERROR]', e.message));
    await page.goto(`http://127.0.0.1:${port}/overlay.html`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__OVERLAY_READY__ === true, { timeout: 20000 });

    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });

    const inputArgs = baseMp4
      ? [
          '-i', baseMp4,
          '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(FPS), '-i', 'pipe:0',
          '-i', audioPath,
          '-filter_complex', '[0:v][1:v]overlay=0:0:shortest=1,scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1[vout]',
          '-map', '[vout]', '-map', '2:a:0',
        ]
      : [
          '-f', 'image2pipe', '-vcodec', 'png', '-framerate', String(FPS), '-i', 'pipe:0',
          '-i', audioPath,
          '-map', '0:v:0', '-map', '1:a:0',
          '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1',
        ];

    const ffArgs = [
      '-y', '-loglevel', 'error',
      ...inputArgs,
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
    ];

    const ff = spawn('ffmpeg', ffArgs, { stdio: ['pipe', 'inherit', 'pipe'] });
    let errText = '';
    ff.stderr.on('data', (d) => { errText += d.toString(); });
    const done = new Promise((res, rej) => ff.on('close', (code) => (code === 0 ? res() : rej(new Error(errText || `ffmpeg exited ${code}`)))));

    const t0 = Date.now();
    for (let f = 0; f < totalFrames; f++) {
      await page.evaluate((idx) => window.renderOverlay(idx), f);
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png' });
      const buf = Buffer.from(data, 'base64');
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if ((f + 1) % 240 === 0 || f === totalFrames - 1) {
        console.log(`  [Olven 13.0 Compositor] ${f + 1}/${totalFrames}f (${((Date.now() - t0) / 1000).toFixed(1)}s)...`);
      }
    }
    ff.stdin.end();
    await done;
    await page.close();
  } finally {
    await browser.close();
    server.close();
  }

  // Automatic Make.com < 4.55 MiB adaptive safety cap re-encode loop
  let curKbps = targetVideoKbps;
  for (let pass = 0; pass < 3 && fs.statSync(outMp4).size > 4_750_000; pass++) {
    curKbps = Math.max(460, Math.floor(curKbps * 0.82));
    console.log(`  [Make.com Cap Guard] Output ${(fs.statSync(outMp4).size / 1048576).toFixed(2)} MiB > 4.53 MiB -> tightening video bitrate to ${curKbps}k...`);
    const tmpMp4 = `${outMp4}.cap.mp4`;
    execFileSync('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-i', outMp4,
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
      '-t', exactDur,
      '-map_metadata', '-1', '-use_editlist', '0', '-movflags', '+faststart',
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
      const timings = { duration: exactDur, total_frames: totalFrames, outro_start: 0.0, outro_dur: OUTRO_DUR, beats: [], word_cues: [], has_vo: false };
      const cfg = buildConfig({}, timings, true);
      const stats = await compositeOverlayToMp4(null, buildOverlayHtml(cfg), { portfolio: {} }, totalFrames, audioPath, outMp4);
      console.log(`[Olven 13.0 Locked 2.50s Outro OK] ${outMp4} (${stats.dur.toFixed(2)}s · ${stats.mb.toFixed(2)} MiB)`);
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
  const audioPath = path.join(outDir, '_olven13_audio.wav');
  const timingsPath = path.join(outDir, '_olven13_timings.json');
  const baseMp4 = path.join(outDir, '_olven13_cinema_base.mp4');
  const segDir = path.join(outDir, '_olven13_segs');

  try {
    const bundle = ensureMediaBundle(spec);
    execFileSync('python3', [path.join(__dirname, 'mix_reel_sfx.py'), specPath, audioPath, timingsPath], { stdio: 'inherit' });
    const timings = JSON.parse(fs.readFileSync(timingsPath, 'utf8'));
    const totalFrames = timings.total_frames || Math.round(timings.duration * FPS);
    const cfg = buildConfig(spec, timings, false);

    console.log(`[Olven 13.0 Stage 1] Building frame-locked ${timings.duration.toFixed(2)}s cinema base (${cfg.video_format})...`);
    buildCinemaBaseTrack(baseMp4, segDir, bundle, timings, cfg.video_format);

    console.log(`[Olven 13.0 Stage 2] Compositing RGBA Explainer & Motion-Graphics over real HD cinema (${totalFrames}f)...`);
    const stats = await compositeOverlayToMp4(baseMp4, buildOverlayHtml(cfg), bundle, totalFrames, audioPath, outMp4);
    console.log(
      `[Olven 13.0 Enterprise Video OK] ${outMp4} (${stats.dur.toFixed(2)}s · ${stats.mb.toFixed(2)} MiB · ` +
      `format=${cfg.video_format} · cues=${(timings.word_cues || []).length} · vo=${timings.has_vo} · $0 API)`
    );
  } finally {
    fs.rmSync(audioPath, { force: true });
    fs.rmSync(timingsPath, { force: true });
    fs.rmSync(baseMp4, { force: true });
    fs.rmSync(segDir, { recursive: true, force: true });
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
