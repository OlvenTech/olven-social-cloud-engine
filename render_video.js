#!/usr/bin/env node
/**
 * Olven Tech 10.4 — Bespoke Per-Post Pure Monochrome Director's Cut Reel Engine
 * (1080x1920 · 30fps · H.264 High Rec.709 · 48kHz Stereo AAC · -14 LUFS)
 *
 * Strictly enforces agent.md Constitution:
 *   - SAME Pure Monochrome Swiss-Kinetic Theme across every Reel (#000 / #111 / #F2F2F2 / #FFF + surgical #FF2424 / #0057FF / #00C853)
 *   - DIFFERENT BESPOKE ART FOR EVERY POST:
 *       * PRIORITY #1: Topic-bespoke animated SVGs (act1_svg, act2_svg, act3_svg) audited & auto-fitted via Chromium getBBox()
 *         and driven smoothly at 30fps via declarative data-anim choreography synced to ElevenLabs VO beats!
 *       * FALLBACK / MULTI-ENGINE PARADIGMS (never repeating 3 horizontal bars or blue star->check!):
 *           - 10 Act 1 Hook visual animations
 *           - 6 distinct Act 2 Proof visual engines (radial_arc_gauge | decay_curve_graph | split_metric_duel | vertical_columns | ratio_matrix | horizontal_bars)
 *           - 6 distinct Act 3 Solution visual engines (pipeline_nodes | shield_lock | split_before_after | concentric_radar | layered_stack | liquid_morph_rail)
 *           - 4 rotated physical match-cut transitions (diagonal_shutter | vertical_curtain | horizontal_slide | radial_iris)
 *   - Millisecond-synced to ElevenLabs Studio VO ("Kristen - Upbeat social media influencer") + Authentic Mixkit Foley + Lowered Minimalist Pulse Bed
 *   - Living Virtual Camera push-in + 3-frame spring micro-recoil + 35mm monochrome micro-grain
 *   - ZERO tiny mid-video logo watermark
 *   - MANDATORY 100% LOCKED 4.85s Signature Company Logo Outro (Pure White Curved Swash -> Infinity Morph -> 660px OV Olventech)
 *   - MANDATORY Meta Reels MP4 Hard Build Gate (validateMetaReelsMp4: yuv420p TV, 30/1 CFR, 2s closed GOP, zero elst, +faststart)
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
    icon_scene: rs.icon_scene || (spec && spec.icon_scene) || 'cache_decay',
    act1_svg: typeof rs.act1_svg === 'string' && rs.act1_svg.includes('<svg') ? rs.act1_svg : '',
    act2_svg: typeof rs.act2_svg === 'string' && rs.act2_svg.includes('<svg') ? rs.act2_svg : '',
    act3_svg: typeof rs.act3_svg === 'string' && rs.act3_svg.includes('<svg') ? rs.act3_svg : '',
    act2_engine: rs.act2_engine || 'radial_arc_gauge',
    act3_engine: rs.act3_engine || 'pipeline_nodes',
    trans_1_2: rs.trans_1_2 || 'diagonal_shutter',
    trans_2_3: rs.trans_2_3 || 'radial_iris',
    act1_bg: rs.act1_bg || '#000000',
    act2_bg: rs.act2_bg || '#F2F2F2',
    act3_bg: rs.act3_bg || '#000000',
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
    html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: #000000; position: relative; }
    .act-layer {
      position: absolute; inset: 0; width: ${W}px; height: ${H}px;
      overflow: hidden; visibility: hidden; will-change: clip-path, transform;
    }
    .act-cam { position: absolute; inset: 0; width: ${W}px; height: ${H}px; transform-origin: 50% 50%; }
    .act-cv { position: absolute; inset: 0; width: ${W}px; height: ${H}px; display: block; }
    .svg-box {
      position: absolute; left: 90px; top: 345px; width: 900px; height: 590px;
      display: flex; align-items: center; justify-content: center; pointer-events: none;
    }
    .svg-box svg { width: 100%; height: 100%; display: block; overflow: visible; }
    #act1-layer { z-index: 1; --bg: #000000; --fg: #FFFFFF; --dim: #888888; --surf: #121212; --border: #262626; --ring: #383838; }
    #act2-layer { z-index: 2; --bg: #F2F2F2; --fg: #000000; --dim: #666666; --surf: #FFFFFF; --border: #D6D6D6; --ring: #CCCCCC; }
    #act3-layer { z-index: 3; --bg: #000000; --fg: #FFFFFF; --dim: #888888; --surf: #121212; --border: #262626; --ring: #383838; }
    #fg-canvas { position: absolute; inset: 0; width: ${W}px; height: ${H}px; z-index: 10; pointer-events: none; }
  </style></head><body>
    <div id="act1-layer" class="act-layer"><div id="act1-cam" class="act-cam"><canvas id="cv1" class="act-cv" width="${W}" height="${H}"></canvas><div id="svg1" class="svg-box"></div></div></div>
    <div id="act2-layer" class="act-layer"><div id="act2-cam" class="act-cam"><canvas id="cv2" class="act-cv" width="${W}" height="${H}"></canvas><div id="svg2" class="svg-box"></div></div></div>
    <div id="act3-layer" class="act-layer"><div id="act3-cam" class="act-cam"><canvas id="cv3" class="act-cv" width="${W}" height="${H}"></canvas><div id="svg3" class="svg-box"></div></div></div>
    <canvas id="fg-canvas" width="${W}" height="${H}"></canvas>
  <script>
  const W = ${W}, H = ${H}, FPS = ${FPS};
  const CFG = ${JSON.stringify(scriptCfg)};
  const TM = ${JSON.stringify(timings)};
  const OUTRO_ONLY = ${JSON.stringify(outroOnly)};

  const l1 = document.getElementById('act1-layer'), cam1 = document.getElementById('act1-cam'), ctx1 = document.getElementById('cv1').getContext('2d'), svgBox1 = document.getElementById('svg1');
  const l2 = document.getElementById('act2-layer'), cam2 = document.getElementById('act2-cam'), ctx2 = document.getElementById('cv2').getContext('2d'), svgBox2 = document.getElementById('svg2');
  const l3 = document.getElementById('act3-layer'), cam3 = document.getElementById('act3-cam'), ctx3 = document.getElementById('cv3').getContext('2d'), svgBox3 = document.getElementById('svg3');
  const fgCtx = document.getElementById('fg-canvas').getContext('2d');
  const logoBlack = new Image(); logoBlack.src = ${JSON.stringify(LOGO_BLACK_ON_WHITE)};

  // Deterministic 35mm monochrome luminance grain pattern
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
  const grainPattern = fgCtx.createPattern(grainCanvas, 'repeat');

  function applyFilmGrain(ctx, frameIdx, alpha) {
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

  // 128-Vertex Liquid Shape Morphing Primitives (used in Locked Outro + Liquid Morph engine)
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

  function drawMorphedShape(ctx, ptsA, ptsB, morphT, cx, cy, scale, rot, fill, stroke, lineW) {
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

  function rrect(ctx, x, y, w, h, r) {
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

  function fitFont(ctx, text, basePx, maxW = 920) {
    ctx.font = '800 ' + basePx + 'px "Plus Jakarta Sans", sans-serif';
    let sz = basePx;
    while (ctx.measureText(text).width > maxW && sz > 56) {
      sz -= 4;
      ctx.font = '800 ' + sz + 'px "Plus Jakarta Sans", sans-serif';
    }
    return '800 ' + sz + 'px "Plus Jakarta Sans", sans-serif';
  }

  function drawMaskedWord(ctx, text, x, y, font, color, progress, align = 'center') {
    const p = easeOutCubic(clamp(progress));
    if (p <= 0.01) return;
    ctx.save();
    ctx.font = font; ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
    ctx.beginPath(); ctx.rect(0, y - 140, W, 175); ctx.clip();
    ctx.globalAlpha = p; ctx.fillStyle = color;
    ctx.fillText(text, x, y + (1 - p) * 105);
    ctx.restore();
  }

  // =========================================================================
  // BESPOKE PER-TOPIC ANIMATED SVG CHOREOGRAPHY ENGINE (30fps Chromium Rig)
  // =========================================================================
  const BESPOKE_STATE = { 1: null, 2: null, 3: null };

  function initBespokeSvgAct(actIdx, boxEl, rawSvg) {
    boxEl.innerHTML = '';
    if (!rawSvg || !rawSvg.includes('<svg')) return null;
    boxEl.innerHTML = rawSvg;
    const svg = boxEl.querySelector('svg');
    if (!svg) return null;

    // Temporarily ensure visible for getBBox()
    const layer = boxEl.closest('.act-layer');
    const prevVis = layer.style.visibility;
    layer.style.visibility = 'visible';

    const ns = 'http://www.w3.org/2000/svg';
    const wrapG = document.createElementNS(ns, 'g');
    wrapG.setAttribute('class', 'olven-fit-root');
    const kids = Array.from(svg.childNodes).filter((n) => n.nodeType === 1 && n.tagName.toLowerCase() !== 'defs');
    kids.forEach((k) => wrapG.appendChild(k));
    svg.appendChild(wrapG);

    let bb;
    try { bb = wrapG.getBBox(); } catch { bb = null; }
    if (!bb || bb.width < 110 || bb.height < 80) {
      boxEl.innerHTML = '';
      layer.style.visibility = prevVis;
      return null;
    }

    // Center & fit cleanly inside [34..846, 28..532] preserving aspect ratio
    const padX = 34, padY = 28, tw = 880 - padX * 2, th = 560 - padY * 2;
    const sc = Math.min(tw / bb.width, th / bb.height, 1.24);
    const tx = (880 - bb.width * sc) / 2 - bb.x * sc;
    const ty = (560 - bb.height * sc) / 2 - bb.y * sc;
    wrapG.setAttribute('transform', 'translate(' + tx.toFixed(2) + ' ' + ty.toFixed(2) + ') scale(' + sc.toFixed(4) + ')');

    // Pairwise text-overlap check
    const texts = Array.from(svg.querySelectorAll('text')).map((t) => ({
      txt: (t.textContent || '').trim(),
      r: t.getBoundingClientRect(),
    })).filter((x) => x.txt.length > 0 && x.r.width > 1 && x.r.height > 1);
    for (let i = 0; i < texts.length; i++) {
      for (let j = i + 1; j < texts.length; j++) {
        const a = texts[i].r, b = texts[j].r;
        const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ox > 6 && oy > 6) {
          boxEl.innerHTML = '';
          layer.style.visibility = prevVis;
          return null;
        }
      }
    }

    // Collect explicit data-anim elements + auto-tag untagged top-level groups for guaranteed kinetic life
    const animNodes = [];
    const tagged = Array.from(wrapG.querySelectorAll('[data-anim]'));
    if (tagged.length < 3) {
      const topGroups = Array.from(wrapG.children).filter((el) => el.nodeType === 1);
      topGroups.forEach((el, idx) => {
        if (!el.hasAttribute('data-anim')) {
          const tg = el.tagName.toLowerCase();
          el.setAttribute('data-anim', (tg === 'path' || tg === 'line' || tg === 'polyline') ? 'draw' : 'pop');
          el.setAttribute('data-delay', (idx * 0.14).toFixed(2));
        }
      });
    }

    Array.from(wrapG.querySelectorAll('[data-anim]')).forEach((el, idx) => {
      const kind = (el.getAttribute('data-anim') || 'pop').toLowerCase().trim();
      const delay = parseFloat(el.getAttribute('data-delay') || (idx * 0.08));
      let len = 0;
      if (kind === 'draw' && typeof el.getTotalLength === 'function') {
        try { len = el.getTotalLength(); } catch { len = 0; }
      }
      if (kind === 'draw' && len <= 0) {
        const subPaths = Array.from(el.querySelectorAll('path,line,polyline,polygon,circle,rect,ellipse')).map((sp) => {
          let l = 0; try { l = sp.getTotalLength(); } catch { l = 0; }
          return { sp, l };
        }).filter((x) => x.l > 0);
        if (subPaths.length > 0) {
          animNodes.push({ el, kind: 'draw-group', delay, subPaths, baseTransform: el.style.transform || '' });
          return;
        }
      }
      el.style.transformBox = 'fill-box';
      el.style.transformOrigin = 'center center';
      const origText = el.textContent || '';
      animNodes.push({
        el, kind, delay, len,
        fromVal: parseFloat(el.getAttribute('data-from') || '0'),
        toVal: parseFloat(el.getAttribute('data-to') || '100'),
        suffix: el.getAttribute('data-suffix') || '',
        prefix: el.getAttribute('data-prefix') || '',
        origText,
      });
    });

    layer.style.visibility = prevVis;
    return { svg, wrapG, animNodes };
  }

  function driveBespokeSvg(actIdx, state, lt, t, impactHit, recoil) {
    if (!state) return;
    const isHit = impactHit > 0.01;
    state.animNodes.forEach((n, idx) => {
      const p = clamp((lt - n.delay) / 0.65);
      const el = n.el;
      if (n.kind === 'draw' && n.len > 0) {
        const ep = easeOutCubic(p);
        el.style.strokeDasharray = n.len.toFixed(1);
        el.style.strokeDashoffset = (n.len * (1 - ep)).toFixed(1);
        el.style.opacity = ep > 0.01 ? '1' : '0';
      } else if (n.kind === 'draw-group') {
        const ep = easeOutCubic(p);
        n.subPaths.forEach(({ sp, l }) => {
          sp.style.strokeDasharray = l.toFixed(1);
          sp.style.strokeDashoffset = (l * (1 - ep)).toFixed(1);
        });
        el.style.opacity = ep > 0.01 ? '1' : '0';
      } else if (n.kind === 'pop') {
        const s = lerp(0.76, 1.0, easeOutBack(p));
        el.style.opacity = clamp(p * 1.8).toFixed(3);
        el.style.transform = 'scale(' + s.toFixed(4) + ')';
      } else if (n.kind === 'pulse') {
        const s = 1 + 0.048 * Math.sin(t * 3.4 + idx * 0.7) + recoil * 0.04;
        el.style.opacity = clamp((lt + 0.15) * 2.5).toFixed(3);
        el.style.transform = 'scale(' + s.toFixed(4) + ')';
      } else if (n.kind === 'spin' || n.kind === 'orbit') {
        const deg = (t * (n.kind === 'spin' ? 54 : 26) + idx * 15) % 360;
        el.style.opacity = clamp((lt + 0.2) * 2.2).toFixed(3);
        el.style.transform = 'rotate(' + deg.toFixed(2) + 'deg)';
      } else if (n.kind === 'shake') {
        const mag = isHit ? (recoil * 9) : Math.sin(t * 36) * 4.5 * clamp(lt / 1.0);
        el.style.opacity = clamp((lt + 0.2) * 2.4).toFixed(3);
        el.style.transform = 'translateX(' + mag.toFixed(2) + 'px)';
      } else if (n.kind === 'alert') {
        const aP = easeOutBack(clamp(impactHit * 1.4));
        const s = lerp(0.92, 1.04, aP) + recoil * 0.05;
        el.style.opacity = lerp(0.28, 1.0, clamp(impactHit * 1.6)).toFixed(3);
        el.style.transform = 'scale(' + s.toFixed(4) + ')';
      } else if (n.kind === 'win') {
        const wP = easeOutBack(clamp(impactHit * 1.4));
        const s = lerp(0.84, 1.03, wP) + recoil * 0.06;
        el.style.opacity = lerp(0.24, 1.0, clamp(impactHit * 1.8)).toFixed(3);
        el.style.transform = 'scale(' + s.toFixed(4) + ')';
      } else if (n.kind === 'slide-x') {
        const dx = (1 - easeOutCubic(p)) * 46;
        el.style.opacity = clamp(p * 1.7).toFixed(3);
        el.style.transform = 'translateX(' + dx.toFixed(2) + 'px)';
      } else if (n.kind === 'slide-y') {
        const dy = (1 - easeOutCubic(p)) * 42;
        el.style.opacity = clamp(p * 1.7).toFixed(3);
        el.style.transform = 'translateY(' + dy.toFixed(2) + 'px)';
      } else if (n.kind === 'count') {
        const cp = easeOutCubic(clamp((lt - Math.max(0.15, n.delay)) / 1.35));
        const cur = lerp(n.fromVal, n.toVal, cp);
        const isFloat = Math.abs(n.toVal % 1) > 0.01;
        el.textContent = n.prefix + (isFloat ? cur.toFixed(1) : String(Math.round(cur))) + n.suffix;
        el.style.opacity = clamp(p * 2.0).toFixed(3);
      }
    });
  }

  // =========================================================================
  // ACT 1 NATIVE FALLBACK VISUALS (10 Distinct Scenes — used ONLY if act1_svg absent)
  // =========================================================================
  function drawChatBubble(ctx, cx, cy, w, h, strokeCol, fillCol, lineCol, unreadPulse, isLost, lostAlpha) {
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
    rrect(ctx, x + 42, y + 48, w - 92, 16, 8); ctx.fill();
    rrect(ctx, x + 42, y + 84, (w - 92) * 0.62, 16, 8); ctx.fill();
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

  function drawStopwatch(ctx, cx, cy, r, minutesVal, alertAmt) {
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
    ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(sweepA) * (r - 36), Math.sin(sweepA) * (r - 36)); ctx.stroke();
    ctx.fillStyle = '#FF2424'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
    const minsInt = Math.min(15, Math.floor(minutesVal));
    const secsInt = minsInt >= 15 ? 0 : Math.floor((minutesVal - minsInt) * 60);
    ctx.fillStyle = alertAmt > 0.5 ? '#FF2424' : '#FFFFFF';
    ctx.font = '700 38px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(minsInt).padStart(2, '0') + ':' + String(secsInt).padStart(2, '0'), 0, r * 0.44);
    ctx.restore();
  }

  function drawAct1Fallback(ctx, t, alertAmt, lostSlide, recoil) {
    const sc = CFG.icon_scene || 'cache_decay';
    const cx = W / 2, cy = 640;
    if (sc === 'cache_decay') {
      // Draining TTL memory tank spiking red on expiry
      const level = lerp(0.92, 0.08, easeOutCubic(clamp(t / TM.act1_impact)));
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1 + recoil * 0.05, 1 + recoil * 0.05);
      ctx.fillStyle = '#0D0D0D'; ctx.strokeStyle = alertAmt > 0.2 ? '#FF2424' : '#FFFFFF'; ctx.lineWidth = 4.5;
      rrect(ctx, -180, -170, 360, 340, 30); ctx.fill(); ctx.stroke();
      const fillH = Math.max(18, Math.round(290 * level));
      ctx.fillStyle = alertAmt > 0.2 ? 'rgba(255,36,36,0.28)' : 'rgba(0,200,83,0.22)';
      rrect(ctx, -155, 145 - fillH, 310, fillH, 16); ctx.fill();
      ctx.strokeStyle = alertAmt > 0.2 ? '#FF2424' : '#00C853'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-155, 145 - fillH); ctx.lineTo(155, 145 - fillH); ctx.stroke();
      ctx.fillStyle = alertAmt > 0.2 ? '#FF2424' : '#FFFFFF';
      ctx.font = '700 64px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(alertAmt > 0.2 ? 'EXPIRED' : Math.round(level * 100) + '%', 0, -8);
      ctx.fillStyle = '#888888'; ctx.font = '700 24px "IBM Plex Mono", monospace';
      ctx.fillText(alertAmt > 0.2 ? 'COLD REBUILD' : 'CACHE WARM', 0, 56);
      ctx.restore(); return;
    }
    if (sc === 'shield_lattice') {
      // Geometric padlock shackle cracking under sweeping fault wave
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1 + recoil * 0.05, 1 + recoil * 0.05);
      ctx.strokeStyle = alertAmt > 0.2 ? '#FF2424' : '#FFFFFF'; ctx.lineWidth = 10; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, -70, 74, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#0D0D0D'; ctx.strokeStyle = alertAmt > 0.2 ? '#FF2424' : '#FFFFFF'; ctx.lineWidth = 5;
      rrect(ctx, -124, -68, 248, 200, 28); ctx.fill(); ctx.stroke();
      ctx.fillStyle = alertAmt > 0.2 ? '#FF2424' : '#FFFFFF';
      ctx.beginPath(); ctx.arc(0, 14, 22, 0, Math.PI * 2); ctx.fill();
      rrect(ctx, -9, 26, 18, 52, 8); ctx.fill();
      if (alertAmt > 0.15) {
        ctx.strokeStyle = '#FF2424'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(-140, -140); ctx.lineTo(140, 140); ctx.stroke();
      }
      ctx.restore(); return;
    }
    if (sc === 'pipeline_router' || sc === 'orbital_nodes') {
      // Rotating orbital/network ring destabilizing into Signal Red fault
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1 + recoil * 0.05, 1 + recoil * 0.05);
      for (let k = 1; k <= 3; k++) {
        ctx.strokeStyle = alertAmt > 0.2 && k === 3 ? '#FF2424' : '#2C2C2C';
        ctx.lineWidth = k === 3 ? 3.5 : 2;
        ctx.beginPath(); ctx.arc(0, 0, 72 + k * 54, 0, Math.PI * 2); ctx.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const a = t * 1.1 + (i / 6) * Math.PI * 2;
        const rad = 180;
        ctx.fillStyle = (i === 0 && alertAmt > 0.15) ? '#FF2424' : '#FFFFFF';
        ctx.beginPath(); ctx.arc(Math.cos(a) * rad, Math.sin(a) * rad, i === 0 ? 18 : 10, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = '#0D0D0D'; ctx.strokeStyle = alertAmt > 0.2 ? '#FF2424' : '#FFFFFF'; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.arc(0, 0, 76, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = alertAmt > 0.2 ? '#FF2424' : '#FFFFFF';
      ctx.font = '700 32px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(alertAmt > 0.2 ? 'FAULT' : 'SYNC', 0, 2);
      ctx.restore(); return;
    }
    if (sc === 'spinner_bolt') {
      const r = 178, secs = lerp(0.4, 3.0, easeOutCubic(clamp(t / TM.act1_impact))), spinA = t * (alertAmt > 0.2 ? 0.5 : 4.2);
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1 + recoil * 0.05, 1 + recoil * 0.05);
      ctx.strokeStyle = '#242424'; ctx.lineWidth = 22; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.strokeStyle = alertAmt > 0.15 ? '#FF2424' : '#FFFFFF'; ctx.lineWidth = 22; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 0, r, spinA, spinA + Math.PI * 1.35); ctx.stroke();
      ctx.fillStyle = alertAmt > 0.15 ? '#FF2424' : '#FFFFFF';
      ctx.font = '700 72px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(secs.toFixed(1) + 's', 0, -10);
      ctx.fillStyle = '#888888'; ctx.font = '700 24px "IBM Plex Mono", monospace';
      ctx.fillText(alertAmt > 0.15 ? '-53% BOUNCED' : 'LOADING...', 0, 56);
      ctx.restore(); return;
    }
    if (sc === 'moon_bookings') {
      ctx.save(); ctx.translate(310, cy);
      ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(0, 0, 118, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = CFG.act1_bg || '#000000'; ctx.beginPath(); ctx.arc(46, -34, 102, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#888888'; ctx.font = '700 32px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText('02:14 AM', 0, 178);
      ctx.restore();
      drawChatBubble(ctx, 720, cy + Math.sin(t * 3.2) * 7, 330, 170, alertAmt > 0.3 ? '#FF2424' : '#FFFFFF', '#0E0E0E', '#CCCCCC', t + 0.2, lostSlide > 0.1, clamp(lostSlide * 1.4));
      return;
    }
    if (sc === 'five_steps') {
      const activeStep = Math.min(4, Math.floor(clamp(t / TM.act1_impact) * 5));
      for (let i = 0; i < 5; i++) {
        const bx = 130 + i * 172, by = 590, hit = i <= activeStep, isFail = i === 4 && alertAmt > 0.1;
        ctx.save();
        ctx.fillStyle = isFail ? 'rgba(255,36,36,0.18)' : (hit ? '#181818' : '#0B0B0B');
        ctx.strokeStyle = isFail ? '#FF2424' : (hit ? '#FFFFFF' : '#333333'); ctx.lineWidth = isFail ? 4.5 : 3;
        rrect(ctx, bx, by, 134, 118, 22); ctx.fill(); ctx.stroke();
        ctx.fillStyle = isFail ? '#FF2424' : (hit ? '#FFFFFF' : '#555555');
        ctx.font = '700 34px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('0' + (i + 1), bx + 67, by + 59); ctx.restore();
      }
      return;
    }
    if (sc === 'demo_crack') {
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1 + recoil * 0.05, 1 + recoil * 0.05);
      ctx.fillStyle = '#0D0D0D'; ctx.strokeStyle = alertAmt > 0.15 ? '#FF2424' : '#FFFFFF'; ctx.lineWidth = 4.5;
      rrect(ctx, -240, -135, 480, 270, 32); ctx.fill(); ctx.stroke();
      ctx.fillStyle = alertAmt > 0.15 ? '#FF2424' : '#00C853'; ctx.beginPath(); ctx.arc(-180, -76, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 34px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(alertAmt > 0.15 ? '500 ERROR · DOWN' : 'DEMO · LOCALHOST', 0, 10);
      if (alertAmt > 0.1) {
        ctx.strokeStyle = '#FF2424'; ctx.lineWidth = 6; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(-40, -135); ctx.lineTo(15, -20); ctx.lineTo(-22, 42); ctx.lineTo(48, 135); ctx.stroke();
      }
      ctx.restore(); return;
    }
    if (sc === 'missed_call') {
      const shake = alertAmt > 0.15 ? 0 : Math.sin(t * 42) * 0.08;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(shake); ctx.scale(1 + recoil * 0.06, 1 + recoil * 0.06);
      ctx.fillStyle = alertAmt > 0.15 ? 'rgba(255,36,36,0.16)' : '#0E0E0E';
      ctx.strokeStyle = alertAmt > 0.15 ? '#FF2424' : '#FFFFFF'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, 128, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = alertAmt > 0.15 ? '#FF2424' : '#FFFFFF'; ctx.lineWidth = 14; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 26, 56, Math.PI * 1.18, Math.PI * 1.82); ctx.stroke();
      if (alertAmt > 0.15) {
        ctx.strokeStyle = '#FF2424'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(-66, 66); ctx.lineTo(66, -66); ctx.stroke();
      }
      ctx.restore(); return;
    }
    const timeP = easeOutCubic(clamp(t / TM.act1_impact)), minutesVal = lerp(1.5, 15.0, timeP);
    const bubX = lerp(330, 260, lostSlide), bubY = cy + Math.sin(t * 3.2) * 7 * (1 - lostSlide);
    ctx.save(); ctx.globalAlpha = lerp(1.0, 0.38, lostSlide);
    drawChatBubble(ctx, bubX, bubY, 330, 170, lostSlide > 0.2 ? '#555555' : '#FFFFFF', '#0E0E0E', lostSlide > 0.2 ? '#444444' : '#D8D8D8', lostSlide > 0.3 ? 0 : t + 0.2, lostSlide > 0.05, clamp(lostSlide * 1.4));
    ctx.restore();
    ctx.save(); ctx.translate(755, cy); ctx.scale(1 + 0.03 * Math.sin(t * 4.5) + recoil * 0.06, 1 + 0.03 * Math.sin(t * 4.5) + recoil * 0.06);
    drawStopwatch(ctx, 0, 0, 152, minutesVal, alertAmt); ctx.restore();
  }

  // =========================================================================
  // ACT 1 RENDERER
  // =========================================================================
  function renderAct1(t) {
    ctx1.fillStyle = CFG.act1_bg || '#000000';
    ctx1.fillRect(0, 0, W, H);
    if (CFG.act1_bg === '#111111') {
      ctx1.strokeStyle = '#1B1B1B'; ctx1.lineWidth = 1;
      for (let x = 90; x < W; x += 90) { ctx1.beginPath(); ctx1.moveTo(x, 0); ctx1.lineTo(x, H); ctx1.stroke(); }
      for (let y = 90; y < H; y += 90) { ctx1.beginPath(); ctx1.moveTo(0, y); ctx1.lineTo(W, y); ctx1.stroke(); }
    }
    const pushIn = lerp(1.00, 1.044, clamp(t / TM.shutter_start));
    const recoil = impactImpulse(t - TM.act1_impact);
    const camScale = pushIn + recoil * 0.020;
    cam1.style.transform = 'scale(' + camScale.toFixed(4) + ') translateY(' + (recoil * 9).toFixed(2) + 'px)';

    const alertAmt = clamp((t - (TM.act1_impact - 0.04)) / 0.70);
    const lostSlide = easeInOutQuart(clamp((t - (TM.act1_impact + 0.10)) / 0.90));

    ctx1.fillStyle = alertAmt > 0.3 ? '#FF2424' : '#999999';
    ctx1.font = '700 28px "IBM Plex Mono", monospace'; ctx1.textAlign = 'center'; ctx1.textBaseline = 'middle';
    ctx1.fillText(alertAmt > 0.3 ? CFG.eyebrow_alert : CFG.eyebrow_start, W / 2, 260);

    if (BESPOKE_STATE[1]) {
      driveBespokeSvg(1, BESPOKE_STATE[1], t, t, alertAmt, recoil);
    } else {
      ctx1.strokeStyle = '#151515'; ctx1.lineWidth = 1.5;
      ctx1.beginPath(); ctx1.moveTo(W / 2, 310); ctx1.lineTo(W / 2, 1020); ctx1.moveTo(90, 640); ctx1.lineTo(W - 90, 640); ctx1.stroke();
      drawAct1Fallback(ctx1, t, alertAmt, lostSlide, recoil);
    }

    const h1Shift = (1 - easeOutCubic(clamp(t / 0.16))) * 12;
    ctx1.fillStyle = '#FFFFFF';
    ctx1.font = fitFont(ctx1, CFG.hook_line1, 104, 940);
    ctx1.textAlign = 'center'; ctx1.textBaseline = 'alphabetic';
    ctx1.fillText(CFG.hook_line1, W / 2, 1220 + h1Shift);

    drawMaskedWord(ctx1, CFG.hook_line2, W / 2, 1346, fitFont(ctx1, CFG.hook_line2, 104, 940), '#FF2424', clamp((t - 0.12) / 0.35));

    const subA = easeOutCubic(clamp((t - 1.15) / 0.45));
    if (subA > 0.01) {
      ctx1.save(); ctx1.globalAlpha = subA;
      ctx1.font = '600 28px "IBM Plex Mono", monospace'; ctx1.fillStyle = '#9A9A9A'; ctx1.textAlign = 'center';
      ctx1.fillText(CFG.hook_sub, W / 2, 1465); ctx1.restore();
    }
  }

  // =========================================================================
  // ACT 2 NATIVE MULTI-ENGINE PROOF VISUALS (6 Completely Distinct Paradigms!)
  // =========================================================================
  function getRow0Display(row, countP) {
    if (row && row.count_to && countP < 0.99) {
      return String(Math.max(1, Math.round(lerp(1, row.count_to, countP)))) + (row.count_suffix || '');
    }
    return row ? row.val : '10×';
  }

  function drawAct2FallbackEngine(ctx, lt, t, countP, pop10x) {
    const eng = CFG.act2_engine || 'radial_arc_gauge';
    const rows = CFG.proof_rows || [];
    const r0 = rows[0] || { label: 'WIN', pct: 0.95, val: '10×', tone: 'green' };
    const r1 = rows[1] || { label: 'MID', pct: 0.40, val: '2×', tone: 'gray' };
    const r2 = rows[2] || { label: 'LOSS', pct: 0.12, val: '-90%', tone: 'red' };
    const v0 = getRow0Display(r0, countP);

    if (eng === 'radial_arc_gauge') {
      // Precision Concentric Telemetry Rings (Apple Watch / Teenage Engineering Gauge)
      const cx = W / 2, cy = 665;
      const rings = [
        { rad: 245, pct: r0.pct || 0.94, col: '#00C853', lbl: r0.label, val: v0, delay: 0.15 },
        { rad: 185, pct: r1.pct || 0.40, col: '#787878', lbl: r1.label, val: r1.val, delay: 0.48 },
        { rad: 125, pct: r2.pct || 0.16, col: '#FF2424', lbl: r2.label, val: r2.val, delay: 0.80 },
      ];
      rings.forEach((rg, idx) => {
        const p = easeOutCubic(clamp((lt - rg.delay) / 0.80));
        ctx.strokeStyle = '#DFDFDF'; ctx.lineWidth = 28;
        ctx.beginPath(); ctx.arc(cx, cy, rg.rad, 0, Math.PI * 2); ctx.stroke();
        if (p > 0.01) {
          ctx.strokeStyle = rg.col; ctx.lineWidth = 28; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.arc(cx, cy, rg.rad, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(rg.pct) * p); ctx.stroke();
        }
      });
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1 + pop10x * 0.14, 1 + pop10x * 0.14);
      ctx.fillStyle = '#000000'; ctx.font = '700 66px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(v0, 0, -8);
      ctx.fillStyle = '#00A844'; ctx.font = '700 22px "IBM Plex Mono", monospace';
      ctx.fillText(r0.label.slice(0, 14), 0, 42);
      ctx.restore();
      // Crisp 3-chip centered legend row underneath (guaranteed inside safe margins)
      const xs = [220, 540, 860];
      rings.forEach((rg, i) => {
        const a = clamp((lt - rg.delay) * 2.5);
        ctx.save(); ctx.globalAlpha = a;
        ctx.fillStyle = rg.col; ctx.beginPath(); ctx.arc(xs[i], 985, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#000000'; ctx.font = '700 26px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(rg.val).slice(0, 7), xs[i], 1020);
        ctx.fillStyle = '#666666'; ctx.font = '600 19px "IBM Plex Mono", monospace';
        ctx.fillText(String(rg.lbl).slice(0, 12), xs[i], 1052);
        ctx.restore();
      });
      return;
    }

    if (eng === 'decay_curve_graph') {
      // Swiss Coordinate Plot: Live Stroke-Drawn Decay Curve (Red) vs Flat High Performance (Green)
      const gx = 120, gy = 430, gw = 840, gh = 540;
      ctx.strokeStyle = '#DCDCDC'; ctx.lineWidth = 1.5;
      for (let i = 0; i <= 4; i++) {
        const y = gy + (gh / 4) * i;
        ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + gw, y); ctx.stroke();
      }
      ctx.strokeStyle = '#999999'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();

      const p1 = easeOutCubic(clamp((lt - 0.18) / 1.15));
      const p2 = easeOutCubic(clamp((lt - 0.55) / 1.15));
      // Green flat high line
      if (p1 > 0.01) {
        const endX = gx + gw * p1;
        ctx.strokeStyle = '#00C853'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(gx, gy + 72); ctx.lineTo(endX, gy + 64); ctx.stroke();
        ctx.fillStyle = '#00C853'; ctx.beginPath(); ctx.arc(endX, gy + 64, 14, 0, Math.PI * 2); ctx.fill();
        ctx.save(); ctx.translate(endX - 18, gy + 26); ctx.scale(1 + pop10x * 0.14, 1 + pop10x * 0.14);
        ctx.font = '700 42px "IBM Plex Mono", monospace'; ctx.textAlign = 'right';
        ctx.fillText(r0.label.slice(0, 12) + ' · ' + v0, 0, 0); ctx.restore();
      }
      // Red exponential collapse curve
      if (p2 > 0.01) {
        ctx.strokeStyle = '#FF2424'; ctx.lineWidth = 8; ctx.lineCap = 'round';
        ctx.beginPath();
        const steps = Math.max(2, Math.floor(60 * p2));
        let lx = gx, ly = gy + 115;
        for (let i = 0; i <= steps; i++) {
          const u = i / 60;
          lx = gx + gw * u;
          ly = gy + 115 + (gh - 165) * (1 - Math.exp(-3.4 * u));
          if (i === 0) ctx.moveTo(lx, ly); else ctx.lineTo(lx, ly);
        }
        ctx.stroke();
        ctx.fillStyle = '#FF2424'; ctx.beginPath(); ctx.arc(lx, ly, 14, 0, Math.PI * 2); ctx.fill();
        ctx.font = '700 38px "IBM Plex Mono", monospace'; ctx.textAlign = 'right';
        ctx.fillText(r2.label.slice(0, 12) + ' · ' + r2.val, lx - 12, ly - 26);
      }
      return;
    }

    if (eng === 'split_metric_duel') {
      // Monumental Side-by-Side Inverted Contrast Cards (Black Win Monolith vs White Loss Card)
      const pL = easeOutBack(clamp((lt - 0.15) / 0.65));
      const pR = easeOutBack(clamp((lt - 0.55) / 0.65));
      // Left inverted black card
      ctx.save(); ctx.globalAlpha = clamp(pL * 1.4); ctx.translate(312, 700); ctx.scale(lerp(0.88, 1.0, clamp(pL)), lerp(0.88, 1.0, clamp(pL)));
      ctx.fillStyle = '#000000'; rrect(ctx, -212, -260, 424, 520, 32); ctx.fill();
      ctx.fillStyle = '#00C853'; ctx.font = '700 24px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(r0.label.slice(0, 16), 0, -172);
      ctx.save(); ctx.scale(1 + pop10x * 0.15, 1 + pop10x * 0.15);
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 102px "IBM Plex Mono", monospace'; ctx.textBaseline = 'middle';
      ctx.fillText(v0, 0, -8); ctx.restore();
      ctx.fillStyle = '#00C853'; rrect(ctx, -110, 145, 220, 52, 26); ctx.fill();
      ctx.fillStyle = '#000000'; ctx.font = '700 22px "IBM Plex Mono", monospace'; ctx.textBaseline = 'middle';
      ctx.fillText('VERIFIED WIN', 0, 172); ctx.restore();
      // Right clean white framed card
      ctx.save(); ctx.globalAlpha = clamp(pR * 1.4); ctx.translate(768, 700); ctx.scale(lerp(0.88, 1.0, clamp(pR)), lerp(0.88, 1.0, clamp(pR)));
      ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#CCCCCC'; ctx.lineWidth = 3; rrect(ctx, -212, -260, 424, 520, 32); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#666666'; ctx.font = '700 24px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(r2.label.slice(0, 16), 0, -172);
      ctx.fillStyle = '#FF2424'; ctx.font = '700 94px "IBM Plex Mono", monospace'; ctx.textBaseline = 'middle';
      ctx.fillText(r2.val, 0, -8);
      ctx.fillStyle = 'rgba(255,36,36,0.12)'; rrect(ctx, -110, 145, 220, 52, 26); ctx.fill();
      ctx.fillStyle = '#FF2424'; ctx.font = '700 22px "IBM Plex Mono", monospace'; ctx.textBaseline = 'middle';
      ctx.fillText('STATUS QUO', 0, 172); ctx.restore();
      return;
    }

    if (eng === 'vertical_columns') {
      // 3 Architectural Vertical Pill-Columns rising from baseline
      const baseY = 980, maxH = 470, colW = 190, xs = [180, 445, 710];
      const cols = [
        { row: r0, val: v0, bg: '#000000', cap: '#00C853', txt: '#00A844', delay: 0.16 },
        { row: r1, val: r1.val, bg: '#9E9E9E', cap: '#6E6E6E', txt: '#555555', delay: 0.48 },
        { row: r2, val: r2.val, bg: '#2A1616', cap: '#FF2424', txt: '#FF2424', delay: 0.80 },
      ];
      ctx.strokeStyle = '#C8C8C8'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(110, baseY); ctx.lineTo(W - 110, baseY); ctx.stroke();
      cols.forEach((c, idx) => {
        const p = easeOutCubic(clamp((lt - c.delay) / 0.72));
        if (p <= 0.01) return;
        const h = Math.max(58, Math.round(maxH * clamp(c.row.pct || 0.4) * p));
        const x = xs[idx], y = baseY - h;
        ctx.fillStyle = c.bg; rrect(ctx, x, y, colW, h, 24); ctx.fill();
        ctx.fillStyle = c.cap; rrect(ctx, x, y, colW, 24, 12); ctx.fill();
        ctx.save(); ctx.translate(x + colW / 2, y - 42);
        if (idx === 0) ctx.scale(1 + pop10x * 0.15, 1 + pop10x * 0.15);
        ctx.fillStyle = c.txt; ctx.font = '700 52px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(c.val, 0, 0); ctx.restore();
        ctx.fillStyle = idx === 0 ? '#000000' : '#666666'; ctx.font = '700 24px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
        ctx.fillText(c.row.label.slice(0, 12), x + colW / 2, baseY + 46);
      });
      return;
    }

    if (eng === 'ratio_matrix') {
      // 10x10 Architectural Dot Matrix showing exact win/loss share
      const startX = 128, startY = 445, step = 56;
      const winCells = Math.max(12, Math.min(92, Math.round((r0.pct || 0.85) * 100)));
      const p = easeOutCubic(clamp((lt - 0.12) / 1.25));
      const lit = Math.floor(100 * p);
      for (let i = 0; i < 100; i++) {
        const col = i % 10, row = Math.floor(i / 10);
        const cx = startX + col * step, cy = startY + row * step;
        let fill = '#DCDCDC';
        if (i < lit) fill = i < winCells ? '#00C853' : '#FF2424';
        ctx.fillStyle = fill;
        ctx.beginPath(); ctx.arc(cx, cy, 18, 0, Math.PI * 2); ctx.fill();
      }
      ctx.save(); ctx.translate(825, 625); ctx.scale(1 + pop10x * 0.14, 1 + pop10x * 0.14);
      ctx.fillStyle = '#00A844'; ctx.font = '700 76px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText(v0, 0, 0);
      ctx.fillStyle = '#000000'; ctx.font = '700 22px "IBM Plex Mono", monospace'; ctx.fillText(r0.label.slice(0, 14), 0, 48);
      ctx.restore();
      ctx.fillStyle = '#FF2424'; ctx.font = '700 60px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.fillText(r2.val, 825, 835);
      ctx.fillStyle = '#666666'; ctx.font = '700 22px "IBM Plex Mono", monospace'; ctx.fillText(r2.label.slice(0, 14), 825, 878);
      return;
    }

    // horizontal_bars (now 1 of 6, rotated cleanly!)
    const toneMap = {
      green: { barCol: '#000000', capCol: '#00C853', valCol: '#00A844', railCol: '#E3E3E3' },
      gray:  { barCol: '#9E9E9E', capCol: '#707070', valCol: '#666666', railCol: '#E6E6E6' },
      red:   { barCol: '#241414', capCol: '#FF2424', valCol: '#FF2424', railCol: '#E6E6E6' },
    };
    rows.forEach((row, idx) => {
      const st = toneMap[row.tone] || toneMap.gray;
      const y = 475 + idx * 210, delay = 0.16 + idx * 0.54, p = easeOutCubic(clamp((lt - delay) / 0.65));
      if (p <= 0.01) return;
      ctx.save(); ctx.globalAlpha = clamp(p * 1.4);
      ctx.fillStyle = idx === 0 ? '#000000' : '#666666'; ctx.font = '700 28px "IBM Plex Mono", monospace'; ctx.textAlign = 'left';
      ctx.fillText(row.label, 96, y - 22);
      ctx.fillStyle = st.railCol; rrect(ctx, 96, y, 660, 86, 16); ctx.fill();
      const bw = Math.max(36, Math.round(640 * (row.pct || 0.5)) * p);
      ctx.fillStyle = st.barCol; rrect(ctx, 96, y, bw, 86, 16); ctx.fill();
      ctx.fillStyle = st.capCol; rrect(ctx, 96 + bw - 22, y, 22, 86, 8); ctx.fill();
      const displayVal = idx === 0 ? v0 : row.val;
      ctx.save(); ctx.translate(W - 96, y + 45);
      if (idx === 0) ctx.scale(1 + pop10x * 0.16, 1 + pop10x * 0.16);
      ctx.fillStyle = st.valCol; ctx.font = '700 64px "IBM Plex Mono", monospace'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(displayVal, 0, 0); ctx.restore(); ctx.restore();
    });
  }

  function renderAct2(t) {
    const lt = Math.max(0, t - (TM.shutter_start + 0.18));
    ctx2.fillStyle = CFG.act2_bg || '#F2F2F2';
    ctx2.fillRect(0, 0, W, H);
    const pop10x = impactImpulse(t - TM.lock_10x_at);
    const camScale = lerp(1.00, 1.028, clamp(lt / 3.6)) + pop10x * 0.014;
    cam2.style.transform = 'scale(' + camScale.toFixed(4) + ')';

    const headA = easeOutCubic(clamp(lt / 0.30));
    ctx2.save(); ctx2.globalAlpha = headA;
    ctx2.fillStyle = '#555555'; ctx2.font = '700 27px "IBM Plex Mono", monospace'; ctx2.textAlign = 'left'; ctx2.textBaseline = 'middle';
    ctx2.fillText(CFG.proof_header, 96, 285);
    ctx2.strokeStyle = '#D6D6D6'; ctx2.lineWidth = 2;
    ctx2.beginPath(); ctx2.moveTo(96, 326); ctx2.lineTo(W - 96, 326); ctx2.stroke();
    ctx2.restore();

    const countP = easeOutCubic(clamp((t - (TM.act2_vo_at + 0.10)) / Math.max(0.8, TM.lock_10x_at - TM.act2_vo_at - 0.10)));
    if (BESPOKE_STATE[2]) {
      driveBespokeSvg(2, BESPOKE_STATE[2], lt, t, countP, pop10x);
    } else {
      drawAct2FallbackEngine(ctx2, lt, t, countP, pop10x);
    }

    if (lt >= 1.35) drawMaskedWord(ctx2, CFG.proof_line1, W / 2, 1280, fitFont(ctx2, CFG.proof_line1, 92, 920), '#7E7E7E', clamp((lt - 1.35) / 0.45));
    if (lt >= 1.72) drawMaskedWord(ctx2, CFG.proof_line2, W / 2, 1396, fitFont(ctx2, CFG.proof_line2, 100, 920), '#000000', clamp((lt - 1.72) / 0.45));
  }

  // =========================================================================
  // ACT 3 NATIVE MULTI-ENGINE SOLUTION VISUALS (6 Completely Distinct Paradigms!)
  // =========================================================================
  function drawAct3FallbackEngine(ctx, lt, t, beamP, isBooked, bookImpulse) {
    const eng = CFG.act3_engine || 'pipeline_nodes';
    const cy = 670, tgtS = CFG.timer_target_sec || 12;
    const liveSecs = isBooked ? tgtS : Math.min(tgtS, Math.floor(beamP * tgtS));

    if (eng === 'pipeline_nodes') {
      // 3-Stage Architectural Circuit: INPUT -> BLUE ENGINE -> GREEN VERIFIED
      const xs = [210, 540, 870];
      ctx.strokeStyle = '#2B2B2B'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(xs[0] + 76, cy); ctx.lineTo(xs[2] - 76, cy); ctx.stroke();
      const sigX = lerp(xs[0] + 76, xs[2] - 76, beamP);
      ctx.strokeStyle = isBooked ? '#00C853' : '#0057FF'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(xs[0] + 76, cy); ctx.lineTo(sigX, cy); ctx.stroke();
      if (!isBooked && beamP > 0.02) {
        ctx.fillStyle = 'rgba(0,87,255,0.32)'; ctx.beginPath(); ctx.arc(sigX, cy, 30, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#0057FF'; ctx.beginPath(); ctx.arc(sigX, cy, 12, 0, Math.PI * 2); ctx.fill();
      }
      // Node 1
      ctx.fillStyle = '#111111'; ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4;
      rrect(ctx, xs[0] - 74, cy - 74, 148, 148, 28); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#FFFFFF'; ctx.font = '700 26px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('INPUT', xs[0], cy);
      // Node 2 (Blue AI)
      ctx.fillStyle = '#0057FF'; rrect(ctx, xs[1] - 84, cy - 84, 168, 168, 34); ctx.fill();
      ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(xs[1] - 28, cy); ctx.lineTo(xs[1], cy - 28); ctx.lineTo(xs[1] + 28, cy); ctx.lineTo(xs[1], cy + 28); ctx.closePath(); ctx.stroke();
      ctx.fillStyle = '#3B82F6'; ctx.font = '700 24px "IBM Plex Mono", monospace'; ctx.fillText(CFG.morph_left_tag.slice(0, 14), xs[1], cy + 132);
      // Node 3 (Green Verified)
      ctx.save(); ctx.translate(xs[2], cy); ctx.scale(1 + bookImpulse * 0.14, 1 + bookImpulse * 0.14);
      ctx.fillStyle = isBooked ? '#00C853' : '#111111'; ctx.strokeStyle = isBooked ? '#00C853' : '#666666'; ctx.lineWidth = 4;
      rrect(ctx, -76, -76, 152, 152, 28); ctx.fill(); ctx.stroke();
      if (isBooked) {
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(-28, 4); ctx.lineTo(-8, 24); ctx.lineTo(32, -22); ctx.stroke();
      } else {
        ctx.fillStyle = '#888888'; ctx.font = '700 26px "IBM Plex Mono", monospace'; ctx.fillText('WAIT', 0, 0);
      }
      ctx.restore();
      ctx.fillStyle = isBooked ? '#00C853' : '#888888'; ctx.font = '700 24px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(isBooked ? CFG.morph_right_after.slice(0, 16) : CFG.morph_right_before.slice(0, 16), xs[2], cy + 132);
      ctx.fillStyle = isBooked ? '#00C853' : '#FFFFFF'; ctx.font = '700 34px "IBM Plex Mono", monospace';
      ctx.fillText('00:' + String(liveSecs).padStart(2, '0'), W / 2, cy - 140);
      return;
    }

    if (eng === 'shield_lock') {
      // Hexagonal Architectural Containment Shield Locking Anomaly -> Verified Green
      const cx = W / 2;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1 + bookImpulse * 0.10, 1 + bookImpulse * 0.10);
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = -Math.PI / 2 + (i / 6) * Math.PI * 2;
        pts.push([Math.cos(a) * 210, Math.sin(a) * 210]);
      }
      ctx.fillStyle = '#0D0D0D'; ctx.strokeStyle = isBooked ? '#00C853' : '#0057FF'; ctx.lineWidth = 6;
      ctx.beginPath(); pts.forEach((p, i) => i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])); ctx.closePath(); ctx.fill(); ctx.stroke();
      const innerR = lerp(175, 118, easeOutCubic(beamP));
      ctx.strokeStyle = isBooked ? 'rgba(0,200,83,0.45)' : 'rgba(0,87,255,0.45)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, innerR, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = isBooked ? '#00C853' : '#0057FF';
      ctx.beginPath(); ctx.arc(0, 0, 74, 0, Math.PI * 2); ctx.fill();
      if (isBooked) {
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(-28, 4); ctx.lineTo(-8, 26); ctx.lineTo(34, -22); ctx.stroke();
      } else {
        ctx.fillStyle = '#FFFFFF'; ctx.font = '700 32px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('00:' + String(liveSecs).padStart(2, '0'), 0, 2);
      }
      ctx.restore();
      ctx.fillStyle = isBooked ? '#00C853' : '#3B82F6'; ctx.font = '700 28px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(isBooked ? CFG.morph_right_after : CFG.morph_left_tag, cx, cy + 265);
      return;
    }

    if (eng === 'split_before_after') {
      // Mechanical Razor Wipe Slicing Red Chaos Into Green Stabilized Waveform
      const bx = 130, by = 480, bw = 820, bh = 380;
      const splitX = bx + bw * clamp(isBooked ? 1.0 : beamP);
      ctx.fillStyle = '#0D0D0D'; ctx.strokeStyle = '#333333'; ctx.lineWidth = 3;
      rrect(ctx, bx, by, bw, bh, 28); ctx.fill(); ctx.stroke();
      // Broken red jagged wave on right side
      ctx.save(); ctx.beginPath(); ctx.rect(splitX, by, bx + bw - splitX, bh); ctx.clip();
      ctx.strokeStyle = '#FF2424'; ctx.lineWidth = 5; ctx.beginPath();
      for (let x = bx + 30; x <= bx + bw - 30; x += 22) {
        const y = cy + Math.sin(x * 0.09 + t * 8) * 90;
        if (x === bx + 30) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke(); ctx.restore();
      // Clean stabilized green/blue flatline wave on left side
      ctx.save(); ctx.beginPath(); ctx.rect(bx, by, splitX - bx, bh); ctx.clip();
      ctx.strokeStyle = isBooked ? '#00C853' : '#0057FF'; ctx.lineWidth = 7; ctx.beginPath();
      for (let x = bx + 30; x <= bx + bw - 30; x += 18) {
        const y = cy + Math.sin(x * 0.02 - t * 3) * 14;
        if (x === bx + 30) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke(); ctx.restore();
      if (!isBooked) {
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(splitX, by + 16); ctx.lineTo(splitX, by + bh - 16); ctx.stroke();
      }
      ctx.fillStyle = isBooked ? '#00C853' : '#FFFFFF'; ctx.font = '700 32px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(isBooked ? CFG.morph_right_after : 'STABILIZING · 00:' + String(liveSecs).padStart(2, '0'), W / 2, by + bh + 66);
      return;
    }

    if (eng === 'concentric_radar') {
      // Polar Radar Sweep Locking Target Blips -> Signal Green
      const cx = W / 2, r = 225;
      for (let k = 1; k <= 3; k++) {
        ctx.strokeStyle = '#262626'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, (r / 3) * k, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.strokeStyle = '#1E1E1E'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
      const ang = -Math.PI / 2 + beamP * Math.PI * 2;
      ctx.fillStyle = isBooked ? 'rgba(0,200,83,0.14)' : 'rgba(0,87,255,0.16)';
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, ang - 0.65, ang); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = isBooked ? '#00C853' : '#0057FF'; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r); ctx.stroke();
      const blips = [[0.2, 130, 0.3], [0.5, 175, 1.9], [0.8, 115, 3.8]];
      blips.forEach(([thr, br, ba]) => {
        const locked = isBooked || beamP >= thr;
        ctx.fillStyle = locked ? '#00C853' : '#FF2424';
        ctx.beginPath(); ctx.arc(cx + Math.cos(ba) * br, cy + Math.sin(ba) * br, locked ? 14 : 11, 0, Math.PI * 2); ctx.fill();
      });
      ctx.fillStyle = isBooked ? '#00C853' : '#FFFFFF'; ctx.font = '700 30px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillText(isBooked ? CFG.morph_right_after : 'LOCKING · 00:' + String(liveSecs).padStart(2, '0'), cx, cy + r + 58);
      return;
    }

    if (eng === 'layered_stack') {
      // 3 Architectural System Planes Snapping Into Green Alignment
      const cx = W / 2, offsets = [-120, 0, 120], labels = ['EDGE LAYER', CFG.morph_left_tag.slice(0, 14), isBooked ? CFG.morph_right_after.slice(0, 16) : 'DEPLOY GATE'];
      offsets.forEach((dy, idx) => {
        const p = easeOutCubic(clamp((lt - idx * 0.28) / 0.65));
        const shiftX = (1 - p) * (idx % 2 === 0 ? -90 : 90);
        const isTop = idx === 0, isMid = idx === 1;
        ctx.save(); ctx.translate(cx + shiftX, cy + dy);
        ctx.fillStyle = isMid ? '#0057FF' : (isBooked && idx === 2 ? '#00C853' : '#141414');
        ctx.strokeStyle = isBooked ? '#00C853' : (isMid ? '#0057FF' : '#FFFFFF'); ctx.lineWidth = 3.5;
        rrect(ctx, -270, -44, 540, 88, 22); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#FFFFFF'; ctx.font = '700 28px "IBM Plex Mono", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(labels[idx], 0, 2); ctx.restore();
      });
      return;
    }

    // liquid_morph_rail (now 1 of 6, rotated cleanly!)
    const breath = 1 + 0.042 * Math.sin(t * 3.2);
    const mChaosToCircle = easeInOutQuart(clamp(lt / 0.78));
    const mCircleToSpark = easeInOutQuart(clamp((lt - 0.70) / 0.78));
    const slideStart = Math.max(1.35, TM.beam_at - (TM.iris_start + 0.22) - 0.35);
    const slideLeft = easeInOutQuart(clamp((lt - slideStart) / 0.62));
    const coreX = lerp(W / 2, 265, slideLeft), coreScale = lerp(1.0, 0.66, slideLeft) * breath;
    const coreColor = redToWhiteToBlue(clamp((lt - 0.16) / 0.72));
    if (slideLeft > 0.22) {
      const railA = clamp((slideLeft - 0.22) / 0.5), x1 = coreX + 115, x2 = 805, curBeamX = lerp(x1, x2, beamP);
      ctx.save(); ctx.globalAlpha = railA;
      ctx.strokeStyle = '#2A2A2A'; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(x1, cy); ctx.lineTo(x2, cy); ctx.stroke();
      if (beamP > 0.01) {
        ctx.strokeStyle = isBooked ? '#00C853' : '#0057FF'; ctx.lineWidth = 6;
        ctx.beginPath(); ctx.moveTo(x1, cy); ctx.lineTo(curBeamX, cy); ctx.stroke();
      }
      ctx.font = '700 34px "IBM Plex Mono", monospace'; ctx.textAlign = 'center';
      ctx.fillStyle = isBooked ? '#00C853' : '#FFFFFF'; ctx.fillText('00:' + String(liveSecs).padStart(2, '0'), (x1 + x2) / 2, cy - 52);
      const bx = 805;
      if (!isBooked) {
        drawMorphedShape(ctx, SHAPE_BUBBLE, SHAPE_CIRCLE, 0, bx, cy, 0.78, 0, '#0E0E0E', '#FFFFFF', 4.5);
      } else {
        drawMorphedShape(ctx, SHAPE_BUBBLE, SHAPE_CIRCLE, clamp((t - TM.book_at) / 0.40), bx, cy, 0.80, 0, '#00C853', '#00C853', 4);
        ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath(); ctx.moveTo(bx - 36, cy + 4); ctx.lineTo(bx - 10, cy + 32); ctx.lineTo(bx + 42, cy - 26); ctx.stroke();
      }
      ctx.font = '700 28px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#3B82F6'; ctx.fillText(CFG.morph_left_tag, coreX, cy + 215);
      ctx.fillStyle = isBooked ? '#00C853' : '#999999'; ctx.fillText(isBooked ? CFG.morph_right_after : CFG.morph_right_before, bx, cy + 215);
      ctx.restore();
    }
    if (lt < 0.78) {
      drawMorphedShape(ctx, SHAPE_CHAOS, SHAPE_CIRCLE, mChaosToCircle, coreX, cy, coreScale, (1 - mChaosToCircle) * 0.9, coreColor, null, 0);
    } else {
      drawMorphedShape(ctx, SHAPE_CIRCLE, SHAPE_CIRCLE, 1, coreX, cy, coreScale, 0, coreColor, null, 0);
      drawMorphedShape(ctx, SHAPE_CIRCLE, SHAPE_SPARK, mCircleToSpark, coreX, cy, coreScale * 0.56, 0, '#FFFFFF', null, 0);
    }
  }

  function renderAct3(t) {
    const lt = Math.max(0, t - (TM.iris_start + 0.18));
    ctx3.fillStyle = CFG.act3_bg || '#000000';
    ctx3.fillRect(0, 0, W, H);
    const bookImpulse = impactImpulse(t - TM.book_at);
    const camScale = lerp(1.028, 1.00, clamp(lt / 2.2)) + bookImpulse * 0.022;
    cam3.style.transform = 'scale(' + camScale.toFixed(4) + ') translateY(' + (bookImpulse * 8).toFixed(2) + 'px)';

    const beamDur = Math.max(0.50, TM.book_at - TM.beam_at);
    const beamP = easeInOutQuart(clamp((t - TM.beam_at) / beamDur));
    const isBooked = t >= TM.book_at;
    const winAmt = clamp((t - TM.book_at) / 0.45);

    ctx3.fillStyle = isBooked ? '#00C853' : '#3B82F6';
    ctx3.font = '700 28px "IBM Plex Mono", monospace'; ctx3.textAlign = 'center'; ctx3.textBaseline = 'middle';
    ctx3.fillText(isBooked ? CFG.morph_header_done : CFG.morph_header_active, W / 2, 260);

    if (BESPOKE_STATE[3]) {
      driveBespokeSvg(3, BESPOKE_STATE[3], lt, t, winAmt, bookImpulse);
    } else {
      drawAct3FallbackEngine(ctx3, lt, t, beamP, isBooked, bookImpulse);
    }

    if (lt >= 0.55) drawMaskedWord(ctx3, CFG.morph_line1, W / 2, 1255, fitFont(ctx3, CFG.morph_line1, 92, 920), '#FFFFFF', clamp((lt - 0.55) / 0.42));
    if (t >= TM.book_at - 0.08) drawMaskedWord(ctx3, CFG.morph_line2, W / 2, 1378, fitFont(ctx3, CFG.morph_line2, 98, 920), '#00C853', clamp((t - (TM.book_at - 0.08)) / 0.40));
  }

  // =========================================================================
  // 4 ROTATED PHYSICAL MATCH-CUT TRANSITIONS (Acts 1->2 & 2->3)
  // =========================================================================
  function applyIncomingTransition(layerEl, kind, p, sheenCtx) {
    const ep = easeInOutQuart(clamp(p));
    layerEl.style.visibility = 'visible';
    layerEl.style.transform = 'none';
    if (kind === 'vertical_curtain') {
      const inset = ((1 - ep) * 50).toFixed(2);
      layerEl.style.clipPath = 'inset(0% ' + inset + '% 0% ' + inset + '%)';
      return;
    }
    if (kind === 'horizontal_slide') {
      layerEl.style.clipPath = 'none';
      layerEl.style.transform = 'translateX(' + ((1 - ep) * W).toFixed(1) + 'px)';
      return;
    }
    if (kind === 'radial_iris') {
      const rad = lerp(24, 1540, ep);
      layerEl.style.clipPath = 'circle(' + rad.toFixed(1) + 'px at 540px 670px)';
      if (ep > 0.02 && ep < 0.92) {
        sheenCtx.save(); sheenCtx.strokeStyle = lerpColorHex('#FF2424', '#FFFFFF', clamp(ep * 1.4));
        sheenCtx.lineWidth = lerp(8, 2, ep); sheenCtx.globalAlpha = 1 - ep;
        sheenCtx.beginPath(); sheenCtx.arc(540, 670, rad, 0, Math.PI * 2); sheenCtx.stroke(); sheenCtx.restore();
      }
      return;
    }
    // diagonal_shutter
    const cutX = lerp(-60, W + 60, ep);
    layerEl.style.clipPath = 'polygon(0px 0px, ' + (cutX + 45).toFixed(1) + 'px 0px, ' + (cutX - 45).toFixed(1) + 'px ' + H + 'px, 0px ' + H + 'px)';
    const vel = Math.sin(Math.PI * ep);
    if (vel > 0.05) {
      for (let s = -2; s <= 2; s++) {
        sheenCtx.save(); sheenCtx.strokeStyle = 'rgba(255,255,255,' + (0.14 * vel * (1 - Math.abs(s) * 0.3)).toFixed(3) + ')';
        sheenCtx.lineWidth = 10; sheenCtx.beginPath(); sheenCtx.moveTo(cutX + 45 + s * 14, 0); sheenCtx.lineTo(cutX - 45 + s * 14, H); sheenCtx.stroke(); sheenCtx.restore();
      }
    }
  }

  // =========================================================================
  // ACT 4: 100% LOCKED 4.85s SIGNATURE COMPANY LOGO OUTRO (NEVER ALTERED!)
  // =========================================================================
  function drawWhiteClose(ctx, t) {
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
      drawMorphedShape(ctx, SHAPE_CIRCLE, SHAPE_LOOP, easeInOutQuart(clamp(lt / 0.85)), cx, cy, 1.05 * breath, 0, null, '#000000', 18);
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

    if (lt >= 1.25) drawMaskedWord(ctx, 'Built clean.', W / 2, 1340, '800 84px "Plus Jakarta Sans", sans-serif', '#000000', clamp((lt - 1.25) / 0.50));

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

  function drawSwashInversion(ctx, t) {
    const p = easeInOutQuart(clamp((t - TM.outro_start) / 0.60));
    if (OUTRO_ONLY) {
      ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, W, H);
    }
    const frontY = lerp(H + 340, -340, p);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, H + 40); ctx.lineTo(0, frontY + 140);
    ctx.bezierCurveTo(W * 0.32, frontY - 190, W * 0.68, frontY + 230, W, frontY - 120);
    ctx.lineTo(W, H + 40); ctx.closePath();
    ctx.clip(); drawWhiteClose(ctx, t); ctx.restore();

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

  function hideLayer(el) { el.style.visibility = 'hidden'; el.style.clipPath = 'none'; el.style.transform = 'none'; }
  function showFull(el) { el.style.visibility = 'visible'; el.style.clipPath = 'none'; el.style.transform = 'none'; }

  window.renderFrame = function(f) {
    const t = f / FPS;
    fgCtx.clearRect(0, 0, W, H);
    let isLight = false;

    if (OUTRO_ONLY) {
      hideLayer(l1); hideLayer(l2); hideLayer(l3);
      if (t < 0.60) drawSwashInversion(fgCtx, t);
      else { drawWhiteClose(fgCtx, t); isLight = true; }
    } else if (t < TM.shutter_start) {
      showFull(l1); hideLayer(l2); hideLayer(l3);
      renderAct1(t);
    } else if (t < TM.shutter_start + 0.44) {
      showFull(l1); hideLayer(l3);
      renderAct1(t);
      renderAct2(t);
      applyIncomingTransition(l2, CFG.trans_1_2, (t - TM.shutter_start) / 0.44, fgCtx);
    } else if (t < TM.iris_start) {
      hideLayer(l1); showFull(l2); hideLayer(l3);
      renderAct2(t); isLight = true;
    } else if (t < TM.iris_start + 0.48) {
      hideLayer(l1); showFull(l2);
      renderAct2(TM.iris_start - 0.01);
      renderAct3(t);
      applyIncomingTransition(l3, CFG.trans_2_3, (t - TM.iris_start) / 0.48, fgCtx);
    } else if (t < TM.outro_start) {
      hideLayer(l1); hideLayer(l2); showFull(l3);
      renderAct3(t);
    } else if (t < TM.outro_start + 0.60) {
      hideLayer(l1); hideLayer(l2); showFull(l3);
      renderAct3(TM.outro_start - 0.01);
      drawSwashInversion(fgCtx, t);
    } else {
      hideLayer(l1); hideLayer(l2); hideLayer(l3);
      drawWhiteClose(fgCtx, t); isLight = true;
    }
    applyFilmGrain(fgCtx, f, isLight ? 0.016 : 0.030);
  };

  Promise.all([
    document.fonts.ready,
    logoBlack.complete && logoBlack.naturalWidth > 0 ? Promise.resolve() : new Promise((r) => { logoBlack.onload = r; logoBlack.onerror = r; }),
  ]).then(() => {
    if (!OUTRO_ONLY) {
      BESPOKE_STATE[1] = initBespokeSvgAct(1, svgBox1, CFG.act1_svg);
      BESPOKE_STATE[2] = initBespokeSvgAct(2, svgBox2, CFG.act2_svg);
      BESPOKE_STATE[3] = initBespokeSvgAct(3, svgBox3, CFG.act3_svg);
      window.__BESPOKE_SUMMARY__ = {
        act1: Boolean(BESPOKE_STATE[1]),
        act2: Boolean(BESPOKE_STATE[2]),
        act3: Boolean(BESPOKE_STATE[3]),
      };
    }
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
  let bespokeSummary = { act1: false, act2: false, act3: false };
  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    await page.setContent(html, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__READY__ === true);
    bespokeSummary = await page.evaluate(() => window.__BESPOKE_SUMMARY__ || { act1: false, act2: false, act3: false });

    const durSec = totalFrames / FPS;
    const exactDur = durSec.toFixed(6);
    const gop = FPS * 2; // Strict 2.000s closed GOP (Meta Reels Graph API requirement: 2-5s closed GOP)
    // Cap video bitrate dynamically so every 9:16 Reel stays comfortably under Make.com's 5 MB Free tier limit
    // (target ~3.5-4.3 MB total MP4) while preserving razor-sharp pure monochrome vector graphics.
    const targetVideoKbps = Math.max(850, Math.min(1550, Math.floor((4_200_000 * 8) / (durSec * 1000) - 160)));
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
      '-crf', '24', '-maxrate', `${targetVideoKbps}k`, '-bufsize', `${targetVideoKbps * 2}k`, '-preset', 'medium',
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

  // Hard safety net: if an unusually dense animation still exceeds 4.5 MiB, re-encode tightly under 4.2 MB
  // so Make.com Free Tier (5 MB max file size) NEVER fails with MaxFileSizeExceededError.
  const MAX_SAFE_BYTES = 4_718_592; // 4.5 MiB
  if (fs.statSync(outMp4).size > MAX_SAFE_BYTES) {
    const durSec = totalFrames / FPS;
    const exactDur = durSec.toFixed(6);
    const gop = FPS * 2;
    const safeKbps = Math.max(700, Math.floor((3_900_000 * 8) / (durSec * 1000) - 160));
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
  return bespokeSummary;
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
  if (v.pix_fmt !== 'yuv420p') throw new Error(`Meta Reels Gate FAIL: pix_fmt=${v.pix_fmt} (must be yuv420p, never yuvj420p)`);
  if (v.color_range !== 'tv') throw new Error(`Meta Reels Gate FAIL: color_range=${v.color_range} (must be tv)`);
  if (v.has_b_frames !== 0) throw new Error(`Meta Reels Gate FAIL: has_b_frames=${v.has_b_frames} (must be 0 for zero edit lists)`);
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
      console.log(`[Olven 10.4 Locked Signature Outro OK] ${outMp4}`);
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
  const audioPath = path.join(outDir, '_olven104_audio.wav');
  const timingsPath = path.join(outDir, '_olven104_timings.json');

  try {
    execFileSync('python3', [path.join(__dirname, 'mix_reel_sfx.py'), specPath, audioPath, timingsPath], { stdio: 'inherit' });
    const timings = JSON.parse(fs.readFileSync(timingsPath, 'utf8'));
    const totalFrames = timings.total_frames || Math.round(timings.duration * FPS);
    const cfg = defaultReelScript(spec);
    const bespoke = await renderToMp4(buildHtml(cfg, timings, false), totalFrames, audioPath, outMp4);
    console.log(
      `[Olven 10.4 Bespoke Reel OK] ${outMp4} (${(totalFrames / FPS).toFixed(2)}s · ${totalFrames} frames · ` +
      `bespokeSVGs=${JSON.stringify(bespoke)} · act2=${cfg.act2_engine} · act3=${cfg.act3_engine} · vo=${timings.has_vo})`
    );
  } finally {
    fs.rmSync(audioPath, { force: true });
    fs.rmSync(timingsPath, { force: true });
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
