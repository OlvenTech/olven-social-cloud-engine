#!/usr/bin/env node
/**
 * Olven Tech 10.3 — Production Director's Cut Monochrome Kinetic Reel Engine
 * (1080x1920 · 30fps · H.264 High Rec.709 · 48kHz Stereo AAC · -14 LUFS)
 *
 * Strictly enforces agent.md Constitution:
 *   - Millisecond-synced to ElevenLabs Studio VO ("Eric") + Authentic Mixkit Foley + Lowered Minimalist Pulse Bed
 *   - Zero opacity crossfades -> Diagonal Polarity Shutter Whip (#000 -> #F2F2F2) + Physical Radial Iris Match-Cut
 *   - Living Virtual Camera push-in + 3-frame spring micro-recoil + directional velocity motion blur + 35mm grain
 *   - 6 Recognizable Act 1 Iconic Symbols (<1s blink-test comprehension)
 *   - Voice-Locked Live Counters (Act 2 Row 1 live count + Act 3 live 00:00 -> 00:XX rail timer)
 *   - ZERO tiny mid-video logo watermark
 *   - MANDATORY LOCKED 4.85s Signature Company Logo Outro (Pure White Curved Swash -> Infinity Morph -> 660px OV Olventech)
 *
 * Usage:
 *   node render_video.js <spec.json> <out_dir>              -> writes <out_dir>/walkthrough-video.mp4
 *   node render_video.js --outro-only <out_mp4>             -> writes standalone 4.85s Locked Outro clip for Hybrid Studio #2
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
const ASSETS_DIR = path.join(__dirname, 'assets');
const b64 = (fp) => fs.readFileSync(fp).toString('base64');
const F_JAKARTA = b64(path.join(ASSETS_DIR, 'PlusJakartaSans.woff2'));
const F_MONO = b64(path.join(ASSETS_DIR, 'IBMPlexMono.woff2'));
const LOGO_BLACK_ON_WHITE = 'data:image/png;base64,' + b64(path.join(ASSETS_DIR, 'logo_black_on_white.png'));

function detectChrome() {
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function defaultReelScript(spec) {
  const rs = (spec && spec.reel_script) || {};
  return {
    icon_scene: rs.icon_scene || (spec && spec.icon_scene) || 'chat_stopwatch',
    eyebrow_start: rs.eyebrow_start || 'NEW LEAD · NO REPLY',
    eyebrow_alert: rs.eyebrow_alert || 'UNREAD LEAD · 15:00 ELAPSED',
    hook_line1: rs.hook_line1 || 'Wait 15 mins?',
    hook_line2: rs.hook_line2 || 'Lose the lead.',
    hook_sub: rs.hook_sub || '78% buy from who replies first.',
    proof_header: rs.proof_header || 'REPLY SPEED   →   CLOSE RATE',
    proof_rows: Array.isArray(rs.proof_rows) && rs.proof_rows.length === 3 ? rs.proof_rows : [
      { label: '< 1 MIN', pct: 0.96, val: '10×', count_to: 10, count_suffix: '×', tone: 'green' },
      { label: '1 HOUR',  pct: 0.38, val: '2×',  tone: 'gray' },
      { label: '24 HRS',  pct: 0.11, val: '-90%', tone: 'red' },
    ],
    proof_line1: rs.proof_line1 || 'First to reply',
    proof_line2: rs.proof_line2 || 'gets paid.',
    morph_header_active: rs.morph_header_active || '24/7 AI RESPONSE ENGINE',
    morph_header_done: rs.morph_header_done || '24/7 INSTANT RESPONSE · VERIFIED',
    morph_left_tag: rs.morph_left_tag || '24/7 AI',
    morph_right_before: rs.morph_right_before || 'NEW LEAD',
    morph_right_after: rs.morph_right_after || 'BOOKED · 00:12',
    timer_target_sec: Number(rs.timer_target_sec || 12),
    morph_line1: rs.morph_line1 || 'AI replies in 12s.',
    morph_line2: rs.morph_line2 || 'Client booked.',
  };
}

function buildHtml(scriptCfg, timings, outroOnly = false) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: 'Plus Jakarta Sans'; src: url(data:font/woff2;base64,${F_JAKARTA}) format('woff2'); font-weight: 400 800; }
    @font-face { font-family: 'IBM Plex Mono'; src: url(data:font/woff2;base64,${F_MONO}) format('woff2'); font-weight: 400 700; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: #000000; }
    canvas { display: block; width: ${W}px; height: ${H}px; }
  </style></head><body>
  <canvas id="c" width="${W}" height="${H}"></canvas>
  <script>
  const W = ${W}, H = ${H}, FPS = ${FPS};
  const CFG = ${JSON.stringify(scriptCfg)};
  const TM = ${JSON.stringify(timings)};
  const OUTRO_ONLY = ${JSON.stringify(outroOnly)};

  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');
  const logoBlack = new Image(); logoBlack.src = ${JSON.stringify(LOGO_BLACK_ON_WHITE)};

  // Pre-rendered subtle 35mm monochrome luminance grain tile (256x256, deterministic)
  const grainCanvas = document.createElement('canvas');
  grainCanvas.width = 256; grainCanvas.height = 256;
  const gctx = grainCanvas.getContext('2d');
  const gImg = gctx.createImageData(256, 256);
  let seed = 1337;
  function rand() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
  for (let i = 0; i < gImg.data.length; i += 4) {
    const v = Math.floor(rand() * 255);
    gImg.data[i] = v; gImg.data[i + 1] = v; gImg.data[i + 2] = v; gImg.data[i + 3] = 255;
  }
  gctx.putImageData(gImg, 0, 0);
  const grainPattern = ctx.createPattern(grainCanvas, 'repeat');

  function applyFilmGrain(frameIdx, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    const ox = (frameIdx * 73) % 256, oy = (frameIdx * 137) % 256;
    ctx.translate(-ox, -oy);
    ctx.fillStyle = grainPattern;
    ctx.fillRect(ox, oy, W + 256, H + 256);
    ctx.restore();
  }

  function clamp(v, a = 0, b = 1) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { t = clamp(t); return 1 - Math.pow(1 - t, 3); }
  function easeInOutQuart(t) { t = clamp(t); return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2; }
  function easeOutBack(t) { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function impactImpulse(dt) {
    if (dt < 0 || dt > 0.45) return 0;
    return Math.exp(-dt * 15.0) * Math.sin(dt * 34.0);
  }
  function lerpColorHex(hexA, hexB, t) {
    t = clamp(t);
    const a = parseInt(hexA.slice(1), 16), b = parseInt(hexB.slice(1), 16);
    const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
    const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
    const bl = Math.round(lerp(a & 255, b & 255, t));
    return 'rgb(' + r + ',' + g + ',' + bl + ')';
  }
  function redToWhiteToBlue(t) {
    t = clamp(t);
    return t < 0.5 ? lerpColorHex('#FF2424', '#FFFFFF', t * 2) : lerpColorHex('#FFFFFF', '#0057FF', (t - 0.5) * 2);
  }

  // 128-Vertex Liquid Shape Morphing Primitives
  const N = 128;
  function sampleCircle(r) { return Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r]; }); }
  function sampleSpikyChaos(r) { return Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; const sp = r * (0.76 + 0.30 * Math.sin(a * 7) + 0.14 * Math.cos(a * 11)); return [Math.cos(a) * sp, Math.sin(a) * sp]; }); }
  function sampleAISpark(r) { return Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; const ca = Math.cos(a), sa = Math.sin(a); return [Math.sign(ca) * Math.pow(Math.abs(ca), 2.8) * r, Math.sign(sa) * Math.pow(Math.abs(sa), 2.8) * r]; }); }
  function sampleRoundedSquare(size) { const hs = size / 2; return Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; const ca = Math.cos(a), sa = Math.sin(a); return [Math.sign(ca) * Math.pow(Math.abs(ca), 0.36) * hs, Math.sign(sa) * Math.pow(Math.abs(sa), 0.36) * hs]; }); }
  function sampleInfinityRibbon(rx, ry) { return Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; const denom = 1 + Math.sin(a) * Math.sin(a); return [(rx * Math.cos(a)) / denom, (ry * Math.sin(a) * Math.cos(a)) / denom * 1.9]; }); }

  const SHAPE_CHAOS  = sampleSpikyChaos(190);
  const SHAPE_CIRCLE = sampleCircle(152);
  const SHAPE_SPARK  = sampleAISpark(215);
  const SHAPE_BUBBLE = sampleRoundedSquare(220);
  const SHAPE_LOOP   = sampleInfinityRibbon(240, 150);

  function drawMorphedShape(ptsA, ptsB, morphT, cx, cy, scale, rot, fill, stroke, lineW) {
    const m = clamp(morphT);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(scale, scale);
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = lerp(ptsA[i][0], ptsB[i][0], m), y = lerp(ptsA[i][1], ptsB[i][1], m);
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineW; ctx.stroke(); }
    ctx.restore();
  }

  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function fitFont(text, basePx, maxW = 920) {
    ctx.font = '800 ' + basePx + 'px "Plus Jakarta Sans", sans-serif';
    let sz = basePx;
    while (ctx.measureText(text).width > maxW && sz > 58) {
      sz -= 4;
      ctx.font = '800 ' + sz + 'px "Plus Jakarta Sans", sans-serif';
    }
    return '800 ' + sz + 'px "Plus Jakarta Sans", sans-serif';
  }

  function drawMaskedWord(text, x, y, font, color, progress, align = 'center') {
    const p = easeOutCubic(clamp(progress));
    if (p <= 0.01) return;
    ctx.save();
    ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    ctx.beginPath(); ctx.rect(0, y - 140, W, 175); ctx.clip();
    ctx.globalAlpha = p; ctx.fillStyle = color;
    ctx.fillText(text, x, y + (1 - p) * 105);
    ctx.restore();
  }

  // Reusable Act 1 Recognizable Iconic Symbols
  function drawChatBubble(cx, cy, w, h, strokeCol, fillCol, lineCol, unreadPulse, isLost, lostAlpha) {
    ctx.save(); ctx.translate(cx, cy);
    const x = -w / 2, y = -h / 2, r = 34;
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + 74, y + h); ctx.lineTo(x + 28, y + h + 38); ctx.lineTo(x + 36, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
    ctx.fillStyle = fillCol; ctx.fill();
    ctx.strokeStyle = strokeCol; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.fillStyle = lineCol;
    rrect(x + 42, y + 48, w - 92, 16, 8); ctx.fill();
    rrect(x + 42, y + 84, (w - 92) * 0.62, 16, 8); ctx.fill();
    if (unreadPulse > 0) {
      const bx = x + w - 8, by = y + 8;
      const ringR = 26 + ((unreadPulse * 48) % 44);
      ctx.strokeStyle = 'rgba(255,36,36,' + ((1 - ((unreadPulse * 48) % 44) / 44) * 0.65).toFixed(2) + ')';
      ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(bx, by, ringR, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#FF2424'; ctx.beginPath(); ctx.arc(bx, by, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 28px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('1', bx, by + 1);
    }
    if (isLost && lostAlpha > 0.01) {
      ctx.save(); ctx.globalAlpha = lostAlpha; ctx.strokeStyle = '#FF2424'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x - 16, y + h + 12); ctx.lineTo(x + w + 16, y - 16); ctx.stroke(); ctx.restore();
    }
    ctx.restore();
  }

  function drawStopwatch(cx, cy, r, minutesVal, alertAmt) {
    ctx.save(); ctx.translate(cx, cy);
    ctx.strokeStyle = alertAmt > 0.5 ? '#FF2424' : '#777777'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(0, -r - 22); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-26, -r - 22); ctx.lineTo(26, -r - 22); ctx.stroke();
    ctx.fillStyle = '#0A0A0A'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    const frac = clamp(minutesVal / 15.0);
    const startA = -Math.PI / 2, sweepA = startA + frac * Math.PI * 1.5;
    if (frac > 0.01) {
      ctx.fillStyle = 'rgba(255,36,36,' + lerp(0.14, 0.28, alertAmt).toFixed(2) + ')';
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r - 6, startA, sweepA); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#FF2424'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, r, startA, sweepA); ctx.stroke();
    }
    ctx.strokeStyle = alertAmt > 0.5 ? 'rgba(255,36,36,0.55)' : '#383838'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, major = i % 3 === 0;
      ctx.strokeStyle = major ? '#888888' : '#333333'; ctx.lineWidth = major ? 3 : 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (r - (major ? 22 : 14)), Math.sin(a) * (r - (major ? 22 : 14)));
      ctx.lineTo(Math.cos(a) * (r - 6), Math.sin(a) * (r - 6)); ctx.stroke();
    }
    if (minutesVal < 14.9) {
      for (let g = 1; g <= 3; g++) {
        ctx.strokeStyle = 'rgba(255,255,255,' + (0.18 - g * 0.05).toFixed(2) + ')'; ctx.lineWidth = 4; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(sweepA - g * 0.09) * (r - 36), Math.sin(sweepA - g * 0.09) * (r - 36)); ctx.stroke();
      }
    }
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(sweepA) * (r - 36), Math.sin(sweepA) * (r - 36)); ctx.stroke();
    ctx.fillStyle = '#FF2424'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    const minsInt = Math.min(15, Math.floor(minutesVal));
    const secsInt = minsInt >= 15 ? 0 : Math.floor((minutesVal - minsInt) * 60);
    ctx.fillStyle = alertAmt > 0.5 ? '#FF2424' : '#FFFFFF';
    ctx.font = '700 38px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(minsInt).padStart(2, '0') + ':' + String(secsInt).padStart(2, '0'), 0, r * 0.44);
    if (alertAmt > 0.05) {
      ctx.strokeStyle = 'rgba(255,36,36,' + ((1 - alertAmt) * 0.72).toFixed(2) + ')'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, r + 12 + alertAmt * 72, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }

  function drawAct1CenterVisual(t, alertAmt, lostSlide, recoil) {
    const sc = CFG.icon_scene || 'chat_stopwatch';
    if (sc === 'spinner_bolt') {
      // Stalling 3.0s loading spinner turning bright Signal Red at impact!
      const cx = W / 2, cy = 640, r = 178;
      const secs = lerp(0.4, 3.0, easeOutCubic(clamp(t / TM.act1_impact)));
      const spinA = t * (alertAmt > 0.2 ? 0.5 : 4.2);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1 + recoil * 0.05, 1 + recoil * 0.05);
      ctx.strokeStyle = '#242424'; ctx.lineWidth = 22;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = alertAmt > 0.15 ? '#FF2424' : '#FFFFFF'; ctx.lineWidth = 22; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, r, spinA, spinA + Math.PI * 1.35); ctx.stroke();
      ctx.fillStyle = alertAmt > 0.15 ? '#FF2424' : '#FFFFFF';
      ctx.font = '700 72px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(secs.toFixed(1) + 's', 0, -10);
      ctx.fillStyle = '#888888'; ctx.font = '700 24px "IBM Plex Mono", monospace';
      ctx.fillText(alertAmt > 0.15 ? '-53% BOUNCED' : 'LOADING...', 0, 56);
      if (alertAmt > 0.05) {
        ctx.strokeStyle = 'rgba(255,36,36,' + ((1 - alertAmt) * 0.7).toFixed(2) + ')'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, r + 18 + alertAmt * 80, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (sc === 'moon_bookings') {
      // Crisp 02:14 AM Crescent Moon + pulsing unanswered lead chat bubble
      ctx.save(); ctx.translate(310, 640);
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath(); ctx.arc(0, 0, 118, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#000000';
      ctx.beginPath(); ctx.arc(46, -34, 102, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#888888'; ctx.font = '700 32px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center'; ctx.fillText('02:14 AM', 0, 178);
      ctx.restore();
      drawChatBubble(720, 640 + Math.sin(t * 3.2) * 7, 330, 170, alertAmt > 0.3 ? '#FF2424' : '#FFFFFF', '#0E0E0E', '#CCCCCC', t + 0.2, lostSlide > 0.1, clamp(lostSlide * 1.4));
      return;
    }

    if (sc === 'five_steps') {
      // 5 friction step boxes lighting up and failing in Signal Red at step 5!
      const activeStep = Math.min(4, Math.floor(clamp(t / TM.act1_impact) * 5));
      for (let i = 0; i < 5; i++) {
        const bx = 130 + i * 172, by = 590;
        const hit = i <= activeStep;
        const isFail = i === 4 && alertAmt > 0.1;
        ctx.save();
        ctx.fillStyle = isFail ? 'rgba(255,36,36,0.18)' : (hit ? '#181818' : '#0B0B0B');
        ctx.strokeStyle = isFail ? '#FF2424' : (hit ? '#FFFFFF' : '#333333');
        ctx.lineWidth = isFail ? 4.5 : 3;
        rrect(bx, by, 134, 118, 22); ctx.fill(); ctx.stroke();
        ctx.fillStyle = isFail ? '#FF2424' : (hit ? '#FFFFFF' : '#555555');
        ctx.font = '700 34px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('0' + (i + 1), bx + 67, by + 59);
        ctx.restore();
      }
      return;
    }

    if (sc === 'demo_crack') {
      // Sleek demo card cracking in bright Signal Red under concurrent user dots
      const cx = W / 2, cy = 640;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1 + recoil * 0.05, 1 + recoil * 0.05);
      ctx.fillStyle = '#0D0D0D';
      ctx.strokeStyle = alertAmt > 0.15 ? '#FF2424' : '#FFFFFF'; ctx.lineWidth = 4.5;
      rrect(-240, -135, 480, 270, 32); ctx.fill(); ctx.stroke();
      ctx.fillStyle = alertAmt > 0.15 ? '#FF2424' : '#00C853';
      ctx.beginPath(); ctx.arc(-180, -76, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 34px "IBM Plex Mono", monospace';
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(alertAmt > 0.15 ? '500 ERROR · DOWN' : 'DEMO · LOCALHOST', 0, 10);
      if (alertAmt > 0.1) {
        ctx.strokeStyle = '#FF2424'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-40, -135); ctx.lineTo(15, -20); ctx.lineTo(-22, 42); ctx.lineTo(48, 135); ctx.stroke();
      }
      ctx.restore();
      return;
    }

    if (sc === 'missed_call') {
      // Crisp Minimalist Ringing Phone -> Drops into Signal Red Missed Call!
      const cx = W / 2, cy = 640;
      const shake = alertAmt > 0.15 ? 0 : Math.sin(t * 42) * 0.08;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(shake); ctx.scale(1 + recoil * 0.06, 1 + recoil * 0.06);
      // Expanding monochrome/red ring waves
      for (let k = 1; k <= 3; k++) {
        const rr = 128 + ((t * 140 + k * 42) % 120);
        const ra = (1 - ((t * 140 + k * 42) % 120) / 120) * 0.45;
        ctx.strokeStyle = alertAmt > 0.15 ? 'rgba(255,36,36,' + ra.toFixed(2) + ')' : 'rgba(255,255,255,' + ra.toFixed(2) + ')';
        ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, rr, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = alertAmt > 0.15 ? 'rgba(255,36,36,0.16)' : '#0E0E0E';
      ctx.strokeStyle = alertAmt > 0.15 ? '#FF2424' : '#FFFFFF'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, 128, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Minimalist geometric handset silhouette
      ctx.strokeStyle = alertAmt > 0.15 ? '#FF2424' : '#FFFFFF'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 26, 56, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
      ctx.fillStyle = alertAmt > 0.15 ? '#FF2424' : '#FFFFFF';
      ctx.beginPath(); ctx.arc(-44, 6, 13, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(44, 6, 13, 0, Math.PI * 2); ctx.fill();
      if (alertAmt > 0.15) {
        ctx.strokeStyle = '#FF2424'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-66, 66); ctx.lineTo(66, -66); ctx.stroke();
      }
      ctx.restore();
      return;
    }

    // Default (chat_stopwatch): Incoming Chat Bubble + Precision Sweeping Stopwatch
    const timeP = easeOutCubic(clamp(t / TM.act1_impact));
    const minutesVal = lerp(1.5, 15.0, timeP);
    const bubX = lerp(330, 260, lostSlide);
    const bubY = 640 + Math.sin(t * 3.2) * 7 * (1 - lostSlide);
    ctx.save(); ctx.globalAlpha = lerp(1.0, 0.38, lostSlide);
    drawChatBubble(bubX, bubY, 330, 170, lostSlide > 0.2 ? '#555555' : '#FFFFFF', '#0E0E0E', lostSlide > 0.2 ? '#444444' : '#D8D8D8', lostSlide > 0.3 ? 0 : t + 0.2, lostSlide > 0.05, clamp(lostSlide * 1.4));
    ctx.restore();
    const watchScale = 1 + 0.03 * Math.sin(t * 4.5) + recoil * 0.06;
    ctx.save(); ctx.translate(755, 640); ctx.scale(watchScale, watchScale);
    drawStopwatch(0, 0, 152, minutesVal, alertAmt);
    ctx.restore();
  }

  // =========================================================================
  // ACT 1: PURE BLACK · INSTANT <0.5s HOOK + LIVING CAMERA + RECOIL
  // =========================================================================
  function drawAct1Hook(t) {
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, W, H);
    const pushIn = lerp(1.00, 1.046, clamp(t / TM.shutter_start));
    const recoil = impactImpulse(t - TM.act1_impact);
    const camScale = pushIn + recoil * 0.022;

    ctx.save();
    ctx.translate(W / 2, H / 2 + recoil * 9); ctx.scale(camScale, camScale); ctx.translate(-W / 2, -H / 2);

    ctx.strokeStyle = '#151515'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(W / 2, 170); ctx.lineTo(W / 2, 1080); ctx.moveTo(90, 640); ctx.lineTo(W - 90, 640); ctx.stroke();

    const alertAmt = clamp((t - (TM.act1_impact - 0.04)) / 0.70);
    const lostSlide = easeInOutQuart(clamp((t - (TM.act1_impact + 0.10)) / 0.90));

    ctx.fillStyle = alertAmt > 0.3 ? '#FF2424' : '#999999';
    ctx.font = '700 28px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(alertAmt > 0.3 ? CFG.eyebrow_alert : CFG.eyebrow_start, W / 2, 270);

    drawAct1CenterVisual(t, alertAmt, lostSlide, recoil);

    const h1Shift = (1 - easeOutCubic(clamp(t / 0.16))) * 12;
    ctx.fillStyle = '#FFFFFF';
    ctx.font = fitFont(CFG.hook_line1, 106, 940);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillText(CFG.hook_line1, W / 2, 1220 + h1Shift);

    drawMaskedWord(CFG.hook_line2, W / 2, 1348, fitFont(CFG.hook_line2, 106, 940), '#FF2424', clamp((t - 0.12) / 0.35));

    const subA = easeOutCubic(clamp((t - 1.15) / 0.45));
    if (subA > 0.01) {
      ctx.save(); ctx.globalAlpha = subA;
      ctx.font = '600 28px "IBM Plex Mono", monospace'; ctx.fillStyle = '#9A9A9A'; ctx.textAlign = 'center';
      ctx.fillText(CFG.hook_sub, W / 2, 1465);
      ctx.restore();
    }
    ctx.restore();
  }

  // =========================================================================
  // ACT 2: ARCHITECTURAL LIGHT GRAY (#F2F2F2) · POLARITY SHOCK + LIVE COUNTER
  // =========================================================================
  function drawAct2ProofLight(t) {
    const lt = t - (TM.shutter_start + 0.20);
    ctx.fillStyle = '#F2F2F2'; ctx.fillRect(0, 0, W, H);
    const pop10x = impactImpulse(t - TM.lock_10x_at);
    const camScale = lerp(1.00, 1.028, clamp(lt / 3.6)) + pop10x * 0.014;

    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(camScale, camScale); ctx.translate(-W / 2, -H / 2);

    ctx.strokeStyle = '#E2E2E2'; ctx.lineWidth = 1.5;
    for (const gx of [96, 315, 534, 756]) { ctx.beginPath(); ctx.moveTo(gx, 360); ctx.lineTo(gx, 1080); ctx.stroke(); }

    const headA = easeOutCubic(clamp(lt / 0.30));
    ctx.save(); ctx.globalAlpha = headA;
    ctx.fillStyle = '#555555'; ctx.font = '700 27px "IBM Plex Mono", monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(CFG.proof_header, 96, 300);
    ctx.strokeStyle = '#D6D6D6'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(96, 345); ctx.lineTo(W - 96, 345); ctx.stroke();
    ctx.restore();

    const toneMap = {
      green: { barCol: '#000000', capCol: '#00C853', valCol: '#00A844', railCol: '#E3E3E3' },
      gray:  { barCol: '#9E9E9E', capCol: '#707070', valCol: '#666666', railCol: '#E6E6E6' },
      red:   { barCol: '#241414', capCol: '#FF2424', valCol: '#FF2424', railCol: '#E6E6E6' },
    };

    const countP = easeOutCubic(clamp((t - (TM.act2_vo_at + 0.10)) / Math.max(0.8, TM.lock_10x_at - TM.act2_vo_at - 0.10)));

    CFG.proof_rows.forEach((row, idx) => {
      const st = toneMap[row.tone] || toneMap.gray;
      const y = 475 + idx * 210;
      const delay = 0.16 + idx * 0.54;
      const p = easeOutCubic(clamp((lt - delay) / 0.65));
      if (p <= 0.01) return;

      ctx.save(); ctx.globalAlpha = clamp(p * 1.4);
      ctx.fillStyle = idx === 0 ? '#000000' : '#666666';
      ctx.font = '700 28px "IBM Plex Mono", monospace'; ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
      ctx.fillText(row.label, 96, y - 22);

      ctx.fillStyle = st.railCol; rrect(96, y, 660, 86, 16); ctx.fill();
      const bw = Math.max(36, Math.round(640 * (row.pct || 0.5)) * p);
      ctx.fillStyle = st.barCol; rrect(96, y, bw, 86, 16); ctx.fill();
      ctx.fillStyle = st.capCol; rrect(96 + bw - 22, y, 22, 86, 8); ctx.fill();

      if (idx === 0 && p > 0.85) {
        ctx.fillStyle = 'rgba(0,200,83,0.24)';
        ctx.beginPath(); ctx.arc(96 + bw - 11, y + 43, 30 * (1 + 0.25 * Math.sin(t * 4.0)), 0, Math.PI * 2); ctx.fill();
      } else if (idx === 2 && p > 0.85) {
        ctx.fillStyle = 'rgba(255,36,36,0.26)';
        ctx.beginPath(); ctx.arc(96 + bw - 11, y + 43, 26 * (1 + 0.30 * Math.abs(Math.sin(t * 5.0))), 0, Math.PI * 2); ctx.fill();
      }

      let displayVal = row.val;
      if (idx === 0 && row.count_to && countP < 0.99) {
        displayVal = String(Math.max(1, Math.round(lerp(1, row.count_to, countP)))) + (row.count_suffix || '');
      }

      ctx.save(); ctx.translate(W - 96, y + 45);
      if (idx === 0) { const sc = 1 + pop10x * 0.16; ctx.scale(sc, sc); }
      ctx.fillStyle = st.valCol; ctx.font = '700 66px "IBM Plex Mono", monospace';
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(displayVal, 0, 0);
      ctx.restore();
      ctx.restore();
    });

    if (lt >= 1.50) drawMaskedWord(CFG.proof_line1, W / 2, 1280, fitFont(CFG.proof_line1, 94, 920), '#7E7E7E', clamp((lt - 1.50) / 0.45));
    if (lt >= 1.88) drawMaskedWord(CFG.proof_line2, W / 2, 1396, fitFont(CFG.proof_line2, 102, 920), '#000000', clamp((lt - 1.88) / 0.45));
    ctx.restore();
  }

  function drawPolarityShutterWhip(t) {
    const p = easeInOutQuart(clamp((t - TM.shutter_start) / 0.44));
    drawAct1Hook(t);
    const cutX = lerp(-60, W + 60, p);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cutX + 45, 0); ctx.lineTo(cutX - 45, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.clip(); drawAct2ProofLight(t); ctx.restore();
    const vel = Math.sin(Math.PI * p);
    if (vel > 0.05) {
      for (let s = -2; s <= 2; s++) {
        ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,' + (0.14 * vel * (1 - Math.abs(s) * 0.3)).toFixed(3) + ')';
        ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(cutX + 45 + s * 14, 0); ctx.lineTo(cutX - 45 + s * 14, H); ctx.stroke(); ctx.restore();
      }
    }
  }

  // =========================================================================
  // ACT 3: PURE BLACK · 128-VERTEX MORPH + LIVE RAIL TIMER + GREEN BOOKING
  // =========================================================================
  function drawAct3MorphSolution(t) {
    const lt = t - (TM.iris_start + 0.22);
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, W, H);

    const bookImpulse = impactImpulse(t - TM.book_at);
    const camScale = lerp(1.03, 1.00, clamp(lt / 2.2)) + bookImpulse * 0.024;

    ctx.save();
    ctx.translate(W / 2, H / 2 + bookImpulse * 8); ctx.scale(camScale, camScale); ctx.translate(-W / 2, -H / 2);

    const cy = 670, breath = 1 + 0.042 * Math.sin(t * 3.2);
    const mChaosToCircle = easeInOutQuart(clamp(lt / 0.78));
    const mCircleToSpark = easeInOutQuart(clamp((lt - 0.70) / 0.78));
    const slideStart = Math.max(1.35, TM.beam_at - (TM.iris_start + 0.22) - 0.35);
    const slideLeft = easeInOutQuart(clamp((lt - slideStart) / 0.62));
    const beamDur = Math.max(0.50, TM.book_at - TM.beam_at);
    const beamP = easeInOutQuart(clamp((t - TM.beam_at) / beamDur));
    const isBooked = t >= TM.book_at;
    const bookedMorph = easeOutBack(clamp((t - TM.book_at) / 0.52));

    const coreX = lerp(W / 2, 265, slideLeft);
    const coreScale = lerp(1.0, 0.66, slideLeft) * breath;
    const coreColor = redToWhiteToBlue(clamp((lt - 0.16) / 0.72));

    for (let k = 1; k <= 4; k++) {
      const rp = easeOutCubic(clamp((lt - 0.25 - k * 0.10) / 0.65));
      if (rp <= 0) continue;
      const rad = (140 + k * 48) * rp * (1 + 0.045 * Math.sin(t * 3.2 - k * 0.55)) * lerp(1.0, 0.72, slideLeft);
      ctx.strokeStyle = 'rgba(255,255,255,' + ((0.24 - k * 0.045) * lerp(1.0, 0.85, slideLeft)).toFixed(3) + ')';
      ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(coreX, cy, rad, 0, Math.PI * 2); ctx.stroke();
    }

    if (slideLeft > 0.22) {
      const railA = clamp((slideLeft - 0.22) / 0.5);
      const x1 = coreX + 115, x2 = 805;
      const curBeamX = lerp(x1, x2, beamP);

      ctx.save(); ctx.globalAlpha = railA;
      ctx.strokeStyle = '#2A2A2A'; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(x1, cy); ctx.lineTo(x2, cy); ctx.stroke();

      if (beamP > 0.01) {
        ctx.strokeStyle = isBooked ? '#00C853' : '#0057FF'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(x1, cy); ctx.lineTo(curBeamX, cy); ctx.stroke();
        if (!isBooked) {
          for (let g = 1; g <= 4; g++) {
            const gx = Math.max(x1, curBeamX - g * 18);
            ctx.fillStyle = 'rgba(0,87,255,' + (0.24 - g * 0.05).toFixed(2) + ')';
            ctx.beginPath(); ctx.arc(gx, cy, 14 - g * 1.8, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = 'rgba(0,87,255,0.30)'; ctx.beginPath(); ctx.arc(curBeamX, cy, 34, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#0057FF'; ctx.beginPath(); ctx.arc(curBeamX, cy, 12, 0, Math.PI * 2); ctx.fill();
        }
      }

      const tgtS = CFG.timer_target_sec || 12;
      const liveSecs = isBooked ? tgtS : Math.min(tgtS, Math.floor(beamP * tgtS));
      ctx.save(); ctx.translate((x1 + x2) / 2, cy - 52);
      const tsc = 1 + bookImpulse * 0.18; ctx.scale(tsc, tsc);
      ctx.font = '700 34px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = isBooked ? '#00C853' : '#FFFFFF';
      ctx.fillText('00:' + String(liveSecs).padStart(2, '0'), 0, 0);
      ctx.restore();
      ctx.restore();

      const bx = 805;
      const targetScale = 0.78 * (1 + 0.03 * Math.sin(t * 3.2 - 1.2) + bookImpulse * 0.08);
      ctx.save(); ctx.globalAlpha = railA;
      if (!isBooked) {
        drawMorphedShape(SHAPE_BUBBLE, SHAPE_CIRCLE, 0, bx, cy, targetScale, 0, '#0E0E0E', '#FFFFFF', 4.5);
        ctx.fillStyle = '#CCCCCC';
        rrect(bx - 48, cy - 18, 96, 11, 5); ctx.fill();
        rrect(bx - 48, cy + 6, 62, 11, 5); ctx.fill();
      } else {
        const bm = clamp((t - TM.book_at) / 0.40);
        ctx.strokeStyle = 'rgba(0,200,83,' + ((1 - bm) * 0.75).toFixed(2) + ')'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.arc(bx, cy, 115 + bm * 86, 0, Math.PI * 2); ctx.stroke();
        drawMorphedShape(SHAPE_BUBBLE, SHAPE_CIRCLE, bm, bx, cy, targetScale * lerp(0.95, 1.04, clamp(bookedMorph)), 0, '#00C853', '#00C853', 4);
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(bx - 36, cy + 4); ctx.lineTo(bx - 10, cy + 32); ctx.lineTo(bx + 42, cy - 26); ctx.stroke();
      }

      ctx.font = '700 28px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = '#3B82F6'; ctx.fillText(CFG.morph_left_tag, coreX, cy + 215);
      ctx.fillStyle = isBooked ? '#00C853' : '#999999';
      ctx.fillText(isBooked ? CFG.morph_right_after : CFG.morph_right_before, bx, cy + 215);
      ctx.restore();
    }

    if (lt < 0.78) {
      drawMorphedShape(SHAPE_CHAOS, SHAPE_CIRCLE, mChaosToCircle, coreX, cy, coreScale, (1 - mChaosToCircle) * 0.9, coreColor, null, 0);
    } else {
      drawMorphedShape(SHAPE_CIRCLE, SHAPE_CIRCLE, 1, coreX, cy, coreScale, 0, coreColor, null, 0);
      drawMorphedShape(SHAPE_CIRCLE, SHAPE_SPARK, mCircleToSpark, coreX, cy, coreScale * 0.56, 0, '#FFFFFF', null, 0);
    }

    ctx.fillStyle = isBooked ? '#00C853' : '#3B82F6';
    ctx.font = '700 28px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(isBooked ? CFG.morph_header_done : CFG.morph_header_active, W / 2, 270);

    if (lt >= 0.70) drawMaskedWord(CFG.morph_line1, W / 2, 1255, fitFont(CFG.morph_line1, 94, 920), '#FFFFFF', clamp((lt - 0.70) / 0.42));
    if (t >= TM.book_at - 0.08) drawMaskedWord(CFG.morph_line2, W / 2, 1378, fitFont(CFG.morph_line2, 100, 920), '#00C853', clamp((t - (TM.book_at - 0.08)) / 0.40));
    ctx.restore();
  }

  function drawRadialIrisMatchCut(t) {
    const p = easeInOutQuart(clamp((t - TM.iris_start) / 0.48));
    drawAct2ProofLight(TM.iris_start - 0.01);
    const cx = lerp(157, W / 2, clamp(p * 1.6)), cy = lerp(938, 670, clamp(p * 1.6)), rad = lerp(24, 1520, p);
    ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.closePath(); ctx.clip();
    drawAct3MorphSolution(t); ctx.restore();
    if (p > 0.02 && p < 0.92) {
      ctx.save(); ctx.strokeStyle = lerpColorHex('#FF2424', '#FFFFFF', clamp(p * 1.4));
      ctx.lineWidth = lerp(8, 2, p); ctx.globalAlpha = 1 - p;
      ctx.beginPath(); ctx.arc(cx, cy, rad, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    }
  }

  // =========================================================================
  // ACT 4: LOCKED 4.85s SIGNATURE COMPANY LOGO OUTRO (agent.md Section 3 — MANDATORY)
  // =========================================================================
  function drawWhiteClose(t) {
    const lt = t - (TM.outro_start + 0.05);
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, W, H);
    const cx = W / 2, cy = H * 0.44, breath = 1 + 0.024 * Math.sin(t * 2.6);

    for (let k = 1; k <= 3; k++) {
      const rp = easeOutCubic(clamp((lt - 0.35 - k * 0.12) / 0.85));
      if (rp <= 0) continue;
      const r = (210 + k * 78) * rp * (1 + 0.03 * Math.sin(t * 2.6 - k * 0.6));
      ctx.strokeStyle = 'rgba(0,0,0,' + (0.09 - k * 0.022).toFixed(3) + ')'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }

    const loopFade = 1 - clamp((lt - 0.90) / 0.45);
    if (loopFade > 0.01) {
      ctx.save(); ctx.globalAlpha = loopFade;
      drawMorphedShape(SHAPE_CIRCLE, SHAPE_LOOP, easeInOutQuart(clamp(lt / 0.85)), cx, cy, 1.05 * breath, 0, null, '#000000', 18);
      ctx.restore();
    }

    const logoIn = easeOutCubic(clamp((lt - 0.85) / 0.55));
    if (logoIn > 0.01 && logoBlack.complete && logoBlack.naturalWidth > 0) {
      const targetW = 660, targetH = targetW * (logoBlack.naturalHeight / logoBlack.naturalWidth);
      ctx.save(); ctx.globalAlpha = logoIn; ctx.translate(cx, cy);
      ctx.scale(lerp(0.92, 1.0, logoIn) * breath, lerp(0.92, 1.0, logoIn) * breath);
      ctx.drawImage(logoBlack, -targetW / 2, -targetH / 2, targetW, targetH);
      ctx.restore();
    }

    if (lt >= 1.25) drawMaskedWord('Built clean.', W / 2, 1340, '800 84px "Plus Jakarta Sans", sans-serif', '#000000', clamp((lt - 1.25) / 0.50));

    const ctaIn = easeOutCubic(clamp((lt - 1.65) / 0.50));
    if (ctaIn > 0.01) {
      ctx.save(); ctx.globalAlpha = ctaIn;
      const dy = 1465, dotPulse = 1 + 0.35 * Math.abs(Math.sin(t * 3.8));
      ctx.fillStyle = 'rgba(0,200,83,0.20)'; ctx.beginPath(); ctx.arc(W / 2 - 126, dy, 14 * dotPulse, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#00C853'; ctx.beginPath(); ctx.arc(W / 2 - 126, dy, 7, 0, Math.PI * 2); ctx.fill();
      ctx.font = '600 28px "IBM Plex Mono", monospace'; ctx.fillStyle = '#333333';
      ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText('olventech.com', W / 2 - 100, dy + 1);
      ctx.restore();
    }
  }

  function drawSwashInversion(t) {
    const p = easeInOutQuart(clamp((t - TM.outro_start) / 0.60));
    if (OUTRO_ONLY) {
      ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, W, H);
    } else {
      drawAct3MorphSolution(TM.outro_start - 0.01);
    }
    const frontY = lerp(H + 340, -340, p);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, H + 40); ctx.lineTo(0, frontY + 140);
    ctx.bezierCurveTo(W * 0.32, frontY - 190, W * 0.68, frontY + 230, W, frontY - 120);
    ctx.lineTo(W, H + 40); ctx.closePath();
    ctx.clip(); drawWhiteClose(t); ctx.restore();

    const vel = Math.sin(Math.PI * p);
    for (let g = 2; g >= 1; g--) {
      ctx.save(); ctx.strokeStyle = 'rgba(212,212,212,' + (0.22 * vel / g).toFixed(3) + ')'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.moveTo(0, frontY + 140 + g * 18);
      ctx.bezierCurveTo(W * 0.32, frontY - 190 + g * 18, W * 0.68, frontY + 230 + g * 18, W, frontY - 120 + g * 18);
      ctx.stroke(); ctx.restore();
    }
    ctx.save(); ctx.strokeStyle = '#D4D4D4'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0, frontY + 140);
    ctx.bezierCurveTo(W * 0.32, frontY - 190, W * 0.68, frontY + 230, W, frontY - 120);
    ctx.stroke(); ctx.restore();
  }

  window.renderFrame = function(f) {
    const t = f / FPS;
    ctx.clearRect(0, 0, W, H);
    let isLight = false;
    if (OUTRO_ONLY) {
      if (t < 0.60) drawSwashInversion(t);
      else { drawWhiteClose(t); isLight = true; }
    } else if (t < TM.shutter_start) {
      drawAct1Hook(t);
    } else if (t < TM.shutter_start + 0.44) {
      drawPolarityShutterWhip(t);
    } else if (t < TM.iris_start) {
      drawAct2ProofLight(t); isLight = true;
    } else if (t < TM.iris_start + 0.48) {
      drawRadialIrisMatchCut(t);
    } else if (t < TM.outro_start) {
      drawAct3MorphSolution(t);
    } else if (t < TM.outro_start + 0.60) {
      drawSwashInversion(t);
    } else {
      drawWhiteClose(t); isLight = true;
    }
    applyFilmGrain(f, isLight ? 0.016 : 0.030);
  };

  Promise.all([
    document.fonts.ready,
    logoBlack.complete && logoBlack.naturalWidth > 0 ? Promise.resolve() : new Promise((r) => { logoBlack.onload = r; logoBlack.onerror = r; }),
  ]).then(() => { window.renderFrame(0); window.__READY__ = true; });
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

    const exactDur = (totalFrames / FPS).toFixed(6);
    const gop = FPS * 2; // Strict 2.000s closed GOP (Meta Reels Graph API requirement: 2-5s closed GOP)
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
      '-crf', '21', '-maxrate', '4500k', '-bufsize', '9000k', '-preset', 'medium',
      '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', '192k', '-ar', '48000', '-ac', '2',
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
      const { data } = await client.send('Page.captureScreenshot', { format: 'jpeg', quality: 93 });
      const buf = Buffer.from(data, 'base64');
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
    }
    ff.stdin.end();
    await done;
    await page.close();
  } finally {
    await browser.close();
  }
  validateMetaReelsMp4(outMp4);
}

function validateMetaReelsMp4(mp4Path) {
  const probeRaw = execFileSync('ffprobe', [
    '-v', 'error', '-show_streams', '-show_format', '-of', 'json', mp4Path,
  ], { encoding: 'utf8' });
  const probe = JSON.parse(probeRaw);
  const v = (probe.streams || []).find((s) => s.codec_type === 'video');
  const a = (probe.streams || []).find((s) => s.codec_type === 'audio');
  if (!v || !a) throw new Error(`Meta Reels Gate FAIL: missing video/audio stream in ${mp4Path}`);
  if (v.pix_fmt !== 'yuv420p') throw new Error(`Meta Reels Gate FAIL: pix_fmt=${v.pix_fmt} (must be yuv420p, never yuvj420p)`);
  if (v.color_range !== 'tv') throw new Error(`Meta Reels Gate FAIL: color_range=${v.color_range} (must be tv)`);
  if (v.has_b_frames !== 0) throw new Error(`Meta Reels Gate FAIL: has_b_frames=${v.has_b_frames} (must be 0 for zero edit lists)`);
  if (v.r_frame_rate !== '30/1' || v.avg_frame_rate !== '30/1') {
    throw new Error(`Meta Reels Gate FAIL: non-CFR fps r=${v.r_frame_rate} avg=${v.avg_frame_rate}`);
  }
  const avDiff = Math.abs(parseFloat(v.duration) - parseFloat(a.duration));
  if (avDiff > 0.08) throw new Error(`Meta Reels Gate FAIL: A/V duration mismatch ${avDiff.toFixed(3)}s`);

  // Verify exact 2s closed GOP & zero MP4 elst/edts atoms & +faststart moov before mdat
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
  let moovPos = -1, mdatPos = -1;
  let pos = 0;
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
    const totalFrames = Math.round(4.85 * FPS);
    const exactDur = totalFrames / FPS;
    const audioPath = path.join(path.dirname(outMp4), '_outro_audio.wav');
    execFileSync('python3', ['-c', `
import subprocess, numpy as np
from pathlib import Path
from mix_reel_sfx import load_stereo, place, SR, SFX_DIR
dur = ${exactDur.toFixed(6)}
n = int(round(dur * SR))
vo = np.zeros((n, 2), dtype=np.float32)
sfx = np.zeros((n, 2), dtype=np.float32)
vo_p = SFX_DIR / "vo_outro_olventech.mp3"
if vo_p.exists(): place(vo, 1.30, load_stereo(vo_p, trim_silence=True, thresh=0.02, fade_in=0.008, fade_out=0.04), gain=1.0)
place(sfx, 0.00, load_stereo(SFX_DIR / "whoosh_swash.mp3", max_dur=0.75, fade_in=0.01, fade_out=0.16), gain=0.56)
place(sfx, 0.28, load_stereo(SFX_DIR / "deep_heartbeat.mp3", max_dur=1.05, fade_in=0.01, fade_out=0.25), gain=0.38)
place(sfx, 0.60, load_stereo(SFX_DIR / "logo_reveal.mp3", max_dur=1.40, fade_in=0.01, fade_out=0.35), gain=0.44)
place(sfx, 0.75, load_stereo(SFX_DIR / "crystal_chime.mp3", max_dur=1.45, fade_in=0.02, fade_out=0.40), gain=0.24)
place(sfx, 1.90, load_stereo(SFX_DIR / "ui_click.mp3", max_dur=0.20), gain=0.22, pan=0.20)
mix = np.tanh((vo + sfx * 0.85) * 1.04) * 0.92
tail = int(0.60 * SR)
mix[n - tail:] *= np.linspace(1.0, 0.0, tail, dtype=np.float32)[:, None]
pcm = (np.clip(mix, -1.0, 1.0) * 32767.0).astype("<i2").tobytes()
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
  "-af", f"highpass=f=65,loudnorm=I=-14:TP=-1.0:LRA=9,apad,atrim=0:{dur:.6f}", "-ar", "48000", "-ac", "2",
  "-c:a", "pcm_s16le", ${JSON.stringify(audioPath)}], input=pcm, check=True)
`], { cwd: __dirname, stdio: 'inherit' });
    try {
      const timings = { duration: exactDur, outro_start: 0.0 };
      await renderToMp4(buildHtml({}, timings, true), totalFrames, audioPath, outMp4);
      console.log(`[Olven 10.3 Locked Signature Outro OK] ${outMp4}`);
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
  const audioPath = path.join(outDir, '_olven103_audio.wav');
  const timingsPath = path.join(outDir, '_olven103_timings.json');

  try {
    execFileSync('python3', [path.join(__dirname, 'mix_reel_sfx.py'), specPath, audioPath, timingsPath], { stdio: 'inherit' });
    const timings = JSON.parse(fs.readFileSync(timingsPath, 'utf8'));
    const totalFrames = timings.total_frames || Math.round(timings.duration * FPS);
    await renderToMp4(buildHtml(defaultReelScript(spec), timings, false), totalFrames, audioPath, outMp4);
    console.log(`[Olven 10.3 Director's Cut Reel OK] ${outMp4} (${(totalFrames / FPS).toFixed(2)}s · ${totalFrames} frames · vo=${timings.has_vo})`);
  } finally {
    fs.rmSync(audioPath, { force: true });
    fs.rmSync(timingsPath, { force: true });
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
