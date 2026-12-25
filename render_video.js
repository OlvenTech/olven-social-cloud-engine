#!/usr/bin/env node
/**
 * Olven Tech 12.0 — Authentic Human Craft Documentary Video Studio (render_video.js)
 *
 * ZERO glowing orbs, ZERO neon grids, ZERO ALL-CAPS flashing CapCut boxes,
 * ZERO fake audio waveforms, ZERO blinking live dots, ZERO "COMMENT:" bait pills.
 *
 * Renders 1080x1920 @ 30fps tactile Stripe Press x Linear x Vox editorial visual essays
 * across 3 deeply human, story-bound formats:
 *   1. craft_ui_teardown   — Real Before -> After software UI craft teardown with designer callout
 *   2. visual_mental_model — Progressively animated conceptual diagram (6 bespoke archetypes)
 *   3. founder_field_note  — Archival studio monograph with pull-quote & 3-rule saveable playbook
 *
 * Closes cleanly with the signature snappy 2.30s OV Olventech White Swash Outro.
 * Hard Make.com Free Tier < 4.5 MiB cap + strict Meta/TikTok/YouTube broadcast gate.
 */
const fs = require('fs');
const path = require('path');
const { execFileSync, spawn } = require('child_process');
const { chromium } = require('playwright');

const W = 1080;
const H = 1920;
const FPS = 30;
const OUTRO_DUR = 2.30;

const ASSETS_DIR = path.join(__dirname, 'assets');
const b64 = (f) => fs.readFileSync(path.join(ASSETS_DIR, f)).toString('base64');

const F_JAKARTA = b64('PlusJakartaSans.woff2');
const F_INTER = b64('Inter.woff2');
const F_MONO = b64('IBMPlexMono.woff2');
const F_SERIF = b64('InstrumentSerif-Regular.woff2');
const F_SERIF_IT = b64('InstrumentSerif-Italic.woff2');
const LOGO_BLACK_ON_WHITE = `data:image/png;base64,${b64('logo_black_on_white.png')}`;

const WORLDS = {
  archival_linen: {
    isDark: false, bg: '#F6F2EA', bg2: '#EFE9DD', card: '#FCFBF8', cardAlt: '#F0EAE0',
    ink: '#18181B', muted: '#5E5A54', rule: 'rgba(24,24,27,0.14)',
    accent: '#C2412D', good: '#1F5E4B', warn: '#B45309', bad: '#B91C1C',
  },
  studio_charcoal: {
    isDark: true, bg: '#141518', bg2: '#1A1C20', card: '#1E2026', cardAlt: '#262930',
    ink: '#F4F1EA', muted: '#9E9A90', rule: 'rgba(244,241,234,0.15)',
    accent: '#D99138', good: '#4CA88B', warn: '#D99138', bad: '#E05D5D',
  },
  sage_monograph: {
    isDark: false, bg: '#EFECE4', bg2: '#E6E2D7', card: '#FAF8F3', cardAlt: '#E9E5DB',
    ink: '#141816', muted: '#565E59', rule: 'rgba(20,24,22,0.14)',
    accent: '#1F5E4B', good: '#1F5E4B', warn: '#B45309', bad: '#B93829',
  },
  midnight_espresso: {
    isDark: true, bg: '#171412', bg2: '#1F1B18', card: '#24201C', cardAlt: '#2D2823',
    ink: '#F5F0E6', muted: '#A69D93', rule: 'rgba(245,240,230,0.15)',
    accent: '#5A8EE6', good: '#4CA88B', warn: '#D99138', bad: '#DF6558',
  },
};

function resolveWorld(key) {
  if (WORLDS[key]) return { key, pal: WORLDS[key] };
  const map = {
    cinema_obsidian_cobalt: 'studio_charcoal',
    cinema_carbon_emerald: 'midnight_espresso',
    editorial_ivory_crimson: 'archival_linen',
    editorial_paper_amber: 'sage_monograph',
    mono_pure_black: 'studio_charcoal',
    mono_obsidian_grid: 'midnight_espresso',
    mono_pure_white: 'archival_linen',
    mono_arch_gray: 'sage_monograph',
  };
  const k = map[key] || 'archival_linen';
  return { key: k, pal: WORLDS[k] };
}

function detectChrome() {
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function buildReelConfig(spec) {
  const rs = spec.reel_script || {};
  const { key: worldKey, pal } = resolveWorld(spec.visual_archetype || rs.world);
  const altPal = pal.isDark ? WORLDS.archival_linen : WORLDS.studio_charcoal;
  const craftFmt = ['craft_ui_teardown', 'visual_mental_model', 'founder_field_note'].includes(spec.craft_format || spec.viral_format)
    ? (spec.craft_format || spec.viral_format)
    : 'craft_ui_teardown';

  const ui = spec.ui_teardown || {};
  const diag = spec.diagram || {};
  const fn = spec.field_note || {};

  return {
    craft_format: craftFmt,
    world: worldKey,
    pal,
    altPal,
    series_tag: (spec.series_tag || 'OLVEN FIELD NOTES').toUpperCase().slice(0, 34),
    doc_id: spec.doc_id || 'FIELD NOTE',
    headline: spec.headline || 'Build software people trust',
    takeaway: spec.takeaway_one_liner || 'Thoughtful software respects human patience.',
    chapter_1_title: rs.chapter_1_title || spec.poster_line1 || "Users don't leave bad code.",
    chapter_1_accent: rs.chapter_1_accent || spec.poster_line2 || 'They leave early friction.',
    chapter_2_title: rs.chapter_2_title || 'Where trust quietly breaks.',
    chapter_2_sub: rs.chapter_2_sub || 'Asking for commitment before showing ten seconds of real clarity.',
    chapter_3_title: rs.chapter_3_title || 'A calmer way forward.',
    chapter_3_sub: rs.chapter_3_sub || 'Design around human habits first, then build cleanly underneath.',
    chapter_4_title: rs.chapter_4_title || 'Good software feels generous.',
    chapter_4_reflection: rs.chapter_4_reflection || fn.reflection || 'What makes you trust a new product right away?',
    ui_teardown: {
      screen_title: ui.screen_title || 'Product Experience',
      before_badge: ui.before_badge || 'BEFORE · FRICTION',
      before_items: Array.isArray(ui.before_items) && ui.before_items.length ? ui.before_items.slice(0, 4) : [
        { label: 'Work Email', value: 'Required upfront', state: 'warn' },
        { label: 'Phone Check', value: '6-digit SMS code', state: 'warn' },
        { label: 'Billing Card', value: 'Before first preview', state: 'bad' },
      ],
      callout_note: ui.callout_note || '4 of 5 visitors leave right here before seeing the product once.',
      after_badge: ui.after_badge || 'AFTER · THOUGHTFUL CRAFT',
      after_heading: ui.after_heading || 'Try it on your own data',
      after_sub: ui.after_sub || 'No account required until you want to save your work.',
      after_cta: ui.after_cta || 'Open Workspace',
      after_metric: ui.after_metric || 'Trust earned before commitment',
    },
    diagram: {
      type: diag.type || spec.diagram_type || 'comparison_split',
      title: diag.title || spec.takeaway_one_liner || 'Mental model',
      stages: diag.stages || [],
      top_label: diag.top_label || 'CLEAR SHARED PATH',
      top_nodes: diag.top_nodes || ['Idea', 'Focused Scope', 'Ship'],
      bottom_label: diag.bottom_label || 'TANGLED FRICTION',
      bottom_nodes: diag.bottom_nodes || ['Huge PRs', 'Review Queue', 'Lost Context', 'Rework'],
      above_label: diag.above_label || 'VISIBLE ON SCREEN',
      above_items: diag.above_items || ['Clean layout', 'Fast clicks', 'Simple UI'],
      below_label: diag.below_label || 'HIDDEN CRAFT UNDERNEATH',
      below_items: diag.below_items || ['Safe retries on weak Wi-Fi', 'Zero double charges', 'Calm error copy', 'Data recovery'],
      x_axis: diag.x_axis || 'UNIQUE TO YOUR BUSINESS',
      y_axis: diag.y_axis || 'CLIENT IMPACT',
      quadrants: diag.quadrants || [
        { pos: 'tl', label: 'CONFIGURE', desc: 'Auth & checkout' },
        { pos: 'tr', label: 'BUILD CUSTOM', desc: 'Your signature edge' },
        { pos: 'bl', label: 'BUY SAAS', desc: 'Payroll & email' },
        { pos: 'br', label: 'CONNECT', desc: 'Internal workflows' },
      ],
      milestones: diag.milestones || [
        { step: '01', label: 'First Launch', desc: 'Ship cleanly to learn from real users', tone: 'muted' },
        { step: '02', label: 'Quiet Friction', desc: 'Hidden edge cases erode daily trust', tone: 'warn' },
        { step: '03', label: 'Intentional Craft', desc: 'Simplify around actual human habits', tone: 'good' },
        { step: '04', label: 'Lasting Trust', desc: 'People stay because it feels effortless', tone: 'good' },
      ],
      left_title: diag.left_title || 'THE COMMON TRAP',
      left_points: diag.left_points || ['Built on assumptions', 'Friction asked up front', 'Edge cases left raw'],
      right_title: diag.right_title || 'THE THOUGHTFUL WAY',
      right_points: diag.right_points || ['Built on real habits', 'Value felt immediately', 'Calm recovery everywhere'],
    },
    field_note: {
      quote: fn.quote || spec.takeaway_one_liner || 'Good software feels like a quiet room.',
      rules: Array.isArray(fn.rules) && fn.rules.length ? fn.rules.slice(0, 3) : [
        { num: '01', title: 'Show one real win first', detail: 'Let visitors experience usefulness before asking for signup.' },
        { num: '02', title: 'Design rainy-day states', detail: 'Handle weak connections and accidental clicks with calm care.' },
        { num: '03', title: 'Speak like a thoughtful person', detail: 'Replace technical jargon with plain, reassuring guidance.' },
      ],
      reflection: fn.reflection || rs.chapter_4_reflection || 'Which app do you genuinely enjoy opening every day?',
    },
  };
}

function buildHtml(cfg, timings, outroOnly = false) {
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: 'Plus Jakarta Sans'; src: url(data:font/woff2;base64,${F_JAKARTA}) format('woff2'); font-weight: 400 800; }
    @font-face { font-family: 'Inter'; src: url(data:font/woff2;base64,${F_INTER}) format('woff2'); font-weight: 400 700; }
    @font-face { font-family: 'IBM Plex Mono'; src: url(data:font/woff2;base64,${F_MONO}) format('woff2'); font-weight: 400 700; }
    @font-face { font-family: 'Instrument Serif'; src: url(data:font/woff2;base64,${F_SERIF}) format('woff2'); font-weight: 400; font-style: normal; }
    @font-face { font-family: 'Instrument Serif'; src: url(data:font/woff2;base64,${F_SERIF_IT}) format('woff2'); font-weight: 400; font-style: italic; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: #F6F2EA; position: relative; }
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

  // Subtle organic paper / film grain texture
  const grainCv = document.createElement('canvas');
  grainCv.width = 256; grainCv.height = 256;
  const gctx = grainCv.getContext('2d');
  const gImg = gctx.createImageData(256, 256);
  let seed = 1207;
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
  function easeOutBack(t) { t = clamp(t); const c1 = 1.45, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }

  function hexToRgba(hex, a) {
    const h = (hex || '#C2412D').replace('#', '');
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

  function wrapLines(c, text, maxW, font) {
    c.font = font;
    const words = String(text || '').split(/\\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (c.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
      else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawWrapped(c, text, x, y, maxW, lineH, font, color, align = 'left', alpha = 1) {
    const lines = wrapLines(c, text, maxW, font);
    c.save();
    c.globalAlpha = clamp(alpha);
    c.font = font;
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = 'alphabetic';
    lines.forEach((ln, i) => c.fillText(ln, x, y + i * lineH));
    c.restore();
    return lines.length;
  }

  function fitFont(c, text, basePx, maxW, family, weight = '400', style = '') {
    let sz = basePx;
    const pre = (style ? style + ' ' : '') + weight + ' ';
    c.font = pre + sz + 'px ' + family;
    while (c.measureText(text).width > maxW && sz > 28) {
      sz -= 2;
      c.font = pre + sz + 'px ' + family;
    }
    return { font: pre + sz + 'px ' + family, size: sz };
  }

  function drawMaskedLine(c, text, x, y, font, color, revealP, align = 'center') {
    const p = easeOutCubic(revealP);
    if (p <= 0.001) return;
    c.save();
    c.font = font;
    const sz = parseInt((font.match(/(\\d+)px/) || [0, 72])[1], 10);
    c.beginPath();
    c.rect(0, y - sz * 1.15, W, sz * 1.50);
    c.clip();
    c.globalAlpha = clamp(p * 1.25);
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = 'alphabetic';
    c.fillText(text, x, y + lerp(sz * 0.72, 0, p));
    c.restore();
  }

  // Organic hand-drawn ink underline stroke (feels warm, editorial, human!)
  function drawHandUnderline(c, x1, x2, y, color, prog) {
    const p = easeOutCubic(prog);
    if (p <= 0.01) return;
    const endX = lerp(x1, x2, p);
    c.save();
    c.strokeStyle = color;
    c.lineWidth = 4.5;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(x1, y);
    c.quadraticCurveTo((x1 + endX) / 2, y + 6, endX, y - 1.5);
    c.stroke();
    c.restore();
  }

  // ============================================================================
  // WARM TACTILE EDITORIAL CANVAS & QUIET MASTHEAD (ZERO BOT CHROME!)
  // ============================================================================
  function drawEditorialBackdrop(c, pal, t) {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, pal.bg);
    g.addColorStop(1, pal.bg2);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // Subtle warm studio daylight falloff (gentle, never neon!)
    const lx = W * (0.82 + 0.04 * Math.sin(t * 0.25));
    const ly = H * 0.12;
    const rad = c.createRadialGradient(lx, ly, 40, lx, ly, 860);
    rad.addColorStop(0, hexToRgba(pal.accent, pal.isDark ? 0.09 : 0.07));
    rad.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = rad;
    c.fillRect(0, 0, W, H);

    // Whisper-subtle book margin framing rules
    c.save();
    c.strokeStyle = pal.isDark ? 'rgba(255,255,255,0.032)' : 'rgba(24,24,27,0.038)';
    c.lineWidth = 1;
    for (let y = 240; y < H - 160; y += 120) {
      c.beginPath(); c.moveTo(76, y); c.lineTo(W - 76, y); c.stroke();
    }
    c.restore();
  }

  function drawMasthead(c, pal, beatIdx, t) {
    const pad = 76;
    c.save();
    // Small calm accent dot + quiet series label
    c.fillStyle = pal.accent;
    c.beginPath(); c.arc(pad + 6, 134, 5, 0, Math.PI * 2); c.fill();
    c.fillStyle = pal.muted;
    c.font = '600 20px "IBM Plex Mono", monospace';
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(CFG.series_tag, pad + 24, 135);

    // Quiet chapter index on right
    c.textAlign = 'right';
    c.fillText('0' + (beatIdx + 1) + ' / 04', W - pad, 135);

    // Delicate 1px editorial masthead hairline
    c.strokeStyle = pal.rule;
    c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(pad, 166); c.lineTo(W - pad, 166); c.stroke();

    // Whisper-thin bottom progress line (2.5px — calm, unobtrusive)
    const prog = clamp(t / Math.max(1, TM.outro_start));
    c.fillStyle = pal.rule;
    c.fillRect(pad, 1848, W - pad * 2, 2.5);
    c.fillStyle = pal.accent;
    c.fillRect(pad, 1848, (W - pad * 2) * prog, 2.5);
    c.restore();
  }

  // ============================================================================
  // A24 / VOX EDITORIAL DOCUMENTARY SUBTITLES (Sentence Case, Delicate Underline!)
  // ============================================================================
  function drawEditorialSubtitles(c, pal, t) {
    const cues = TM.word_cues || [];
    let activeCue = null;
    for (let i = 0; i < cues.length; i++) {
      if (t >= cues[i].start - 0.04 && t <= cues[i].end + 0.08) {
        activeCue = cues[i];
        break;
      }
    }
    if (!activeCue || !activeCue.words || !activeCue.words.length) return;

    const words = activeCue.words;
    const family = '"Plus Jakarta Sans", sans-serif';
    let fontSz = 42;
    let spaceW = 14;
    c.save();
    c.font = '600 ' + fontSz + 'px ' + family;
    let widths = words.map((w) => c.measureText(w.word).width);
    let totalW = widths.reduce((a, b) => a + b, 0) + spaceW * (words.length - 1);

    if (totalW > 830) {
      fontSz = Math.max(30, Math.floor(fontSz * (830 / totalW)));
      spaceW = Math.max(10, Math.floor(14 * (fontSz / 42)));
      c.font = '600 ' + fontSz + 'px ' + family;
      widths = words.map((w) => c.measureText(w.word).width);
      totalW = widths.reduce((a, b) => a + b, 0) + spaceW * (words.length - 1);
    }

    const baseY = 1620;
    const padX = 34, padY = 20;
    const boxW = Math.min(930, totalW + padX * 2);
    const boxH = fontSz + padY * 2;

    // Quiet warm frosted card (NO garish black neon box!)
    c.fillStyle = pal.isDark ? 'rgba(28,30,36,0.92)' : 'rgba(252,251,248,0.94)';
    c.strokeStyle = pal.rule;
    c.lineWidth = 1.4;
    c.shadowColor = pal.isDark ? 'rgba(0,0,0,0.38)' : 'rgba(24,24,27,0.08)';
    c.shadowBlur = 24;
    c.shadowOffsetY = 8;
    rrect(c, (W - boxW) / 2, baseY - boxH / 2, boxW, boxH, 16);
    c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.stroke();

    // Strictly ONE gently emphasized spoken word
    let activeIdx = -1;
    for (let i = 0; i < words.length; i++) {
      if (t >= words[i].start - 0.02) activeIdx = i;
    }
    if (activeIdx >= 0 && t > words[activeIdx].end + 0.12) activeIdx = -1;

    let curX = (W - totalW) / 2;
    c.textBaseline = 'middle';
    c.textAlign = 'left';

    for (let i = 0; i < words.length; i++) {
      const w = words[i];
      const ww = widths[i];
      const isActive = (i === activeIdx);
      const isSpoken = (activeIdx >= 0 ? i <= activeIdx : t >= w.start - 0.02);

      c.font = (isActive ? '700 ' : '600 ') + fontSz + 'px ' + family;
      c.fillStyle = isActive ? pal.accent : (isSpoken ? pal.ink : hexToRgba(pal.ink, 0.42));
      c.fillText(w.word, curX, baseY);

      if (isActive) {
        const up = easeOutCubic(clamp((t - w.start) / 0.14));
        c.fillStyle = pal.accent;
        rrect(c, curX, baseY + fontSz * 0.56, ww * up, 3.2, 1.6);
        c.fill();
      }
      curX += ww + spaceW;
    }
    c.restore();
  }

  // ============================================================================
  // SHARED QUIET FINALE (Beat 4 — Calm Editorial Principle + Honest Reflection)
  // ============================================================================
  function renderQuietFinale(c, pal, localT) {
    const p1 = easeOutCubic(clamp(localT / 0.50));
    const p2 = easeOutCubic(clamp((localT - 0.45) / 0.55));
    const pad = 92;

    // Delicate vertical accent book-rule
    c.save();
    c.fillStyle = pal.accent;
    rrect(c, pad, 560, 5, 220 * p1, 2.5);
    c.fill();
    c.restore();

    // Calm Instrument Serif closing principle
    const lines = wrapLines(c, CFG.chapter_4_title, W - pad * 2 - 42, '400 84px "Instrument Serif", Georgia, serif');
    lines.forEach((ln, idx) => {
      drawMaskedLine(c, ln, pad + 38, 635 + idx * 96, '400 84px "Instrument Serif", Georgia, serif', pal.ink, clamp((localT - idx * 0.14) / 0.48), 'left');
    });

    // Subtle hairline separator
    const sepY = 635 + lines.length * 96 + 44;
    c.save();
    c.strokeStyle = pal.rule; c.lineWidth = 1.4;
    c.beginPath(); c.moveTo(pad, sepY); c.lineTo(pad + (W - pad * 2) * p2, sepY); c.stroke();
    c.restore();

    // Genuine unhurried italicized human reflection (NO blinking "COMMENT:" box!)
    drawWrapped(c, CFG.chapter_4_reflection, pad, sepY + 66, W - pad * 2, 52, 'italic 400 42px "Instrument Serif", Georgia, serif', pal.accent, 'left', p2);
  }

  // ============================================================================
  // FORMAT 1: REAL PRODUCT CRAFT UI TEARDOWN (Before -> After Software Anatomy)
  // ============================================================================
  function renderCraftUITeardown(c, pal, beatIdx, localT) {
    const ui = CFG.ui_teardown;
    const pad = 76;

    if (beatIdx === 0) {
      // Beat 1: Opening human observation + tangible Before screen rising gently
      const f1 = fitFont(c, CFG.chapter_1_title, 86, W - pad * 2, '"Instrument Serif", Georgia, serif', '400');
      const f2 = fitFont(c, CFG.chapter_1_accent, 86, W - pad * 2, '"Instrument Serif", Georgia, serif', '400', 'italic');
      drawMaskedLine(c, CFG.chapter_1_title, pad, 315, f1.font, pal.ink, clamp((localT + 0.08) / 0.45), 'left');
      drawMaskedLine(c, CFG.chapter_1_accent, pad, 412, f2.font, pal.accent, clamp((localT - 0.15) / 0.45), 'left');
      c.font = f2.font;
      const ulW = Math.min(W - pad * 2, c.measureText(CFG.chapter_1_accent).width);
      drawHandUnderline(c, pad, pad + ulW, 434, pal.accent, clamp((localT - 0.45) / 0.48));

      // Crisp macOS Before Window Card sliding calmly into frame
      const cardP = easeOutCubic(clamp((localT - 0.30) / 0.65));
      const cy = lerp(640, 520, cardP);
      c.save();
      c.globalAlpha = cardP;
      drawBeforeUICard(c, pal, pad, cy, W - pad * 2, ui, localT - 0.45, false);
      c.restore();
    } else if (beatIdx === 1) {
      // Beat 2: Designer's margin callout annotating the exact friction point
      drawWrapped(c, CFG.chapter_2_title, pad, 290, W - pad * 2, 74, '400 66px "Instrument Serif", Georgia, serif', pal.ink, 'left', clamp(localT / 0.42));
      drawWrapped(c, CFG.chapter_2_sub, pad, 420, W - pad * 2, 40, '400 28px "Inter", sans-serif', pal.muted, 'left', clamp((localT - 0.20) / 0.45));

      drawBeforeUICard(c, pal, pad, 535, W - pad * 2, ui, 2.5, true, localT);
    } else if (beatIdx === 2) {
      // Beat 3: Smooth Crafted Redesign Reveal (After UI in warm botanical clarity!)
      drawWrapped(c, CFG.chapter_3_title, pad, 290, W - pad * 2, 74, '400 66px "Instrument Serif", Georgia, serif', pal.ink, 'left', clamp(localT / 0.42));
      drawWrapped(c, CFG.chapter_3_sub, pad, 412, W - pad * 2, 40, '400 28px "Inter", sans-serif', pal.muted, 'left', clamp((localT - 0.18) / 0.45));

      const cardP = easeOutCubic(clamp((localT - 0.12) / 0.60));
      const cy = lerp(640, 540, cardP);
      c.save();
      c.globalAlpha = cardP;
      drawAfterUICard(c, pal, pad, cy, W - pad * 2, ui, localT);
      c.restore();
    } else {
      renderQuietFinale(c, pal, localT);
    }
  }

  function drawBeforeUICard(c, pal, x, y, w, ui, animT, showCallout, calloutT = 0) {
    const items = ui.before_items || [];
    const cardH = 112 + items.length * 118 + (showCallout ? 175 : 32);
    c.save();
    c.fillStyle = pal.card;
    c.strokeStyle = pal.rule;
    c.lineWidth = 1.6;
    c.shadowColor = pal.isDark ? 'rgba(0,0,0,0.42)' : 'rgba(24,24,27,0.08)';
    c.shadowBlur = 34;
    c.shadowOffsetY = 14;
    rrect(c, x, y, w, cardH, 22);
    c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.stroke();

    // Minimal macOS-style quiet window bar
    for (let d = 0; d < 3; d++) {
      c.fillStyle = pal.rule;
      c.beginPath(); c.arc(x + 34 + d * 22, y + 40, 6, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = pal.muted;
    c.font = '600 18px "IBM Plex Mono", monospace';
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(ui.screen_title, x + 106, y + 41);

    // Subtle before pill
    c.font = '700 15px "IBM Plex Mono", monospace';
    const bw = c.measureText(ui.before_badge).width + 26;
    c.fillStyle = hexToRgba(pal.bad, 0.12);
    rrect(c, x + w - bw - 26, y + 24, bw, 34, 17); c.fill();
    c.fillStyle = pal.bad; c.textAlign = 'center';
    c.fillText(ui.before_badge, x + w - bw / 2 - 26, y + 42);

    // Header divider
    c.strokeStyle = pal.rule; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x + 26, y + 76); c.lineTo(x + w - 26, y + 76); c.stroke();

    // Concrete UI friction rows
    items.forEach((it, idx) => {
      const rp = easeOutCubic(clamp((animT - idx * 0.22) / 0.40));
      const ry = y + 102 + idx * 116 + lerp(16, 0, rp);
      const col = it.state === 'bad' ? pal.bad : pal.warn;
      c.save();
      c.globalAlpha = rp;
      c.fillStyle = pal.cardAlt;
      c.strokeStyle = (showCallout && idx === items.length - 1) ? hexToRgba(pal.bad, 0.65) : pal.rule;
      c.lineWidth = (showCallout && idx === items.length - 1) ? 2 : 1.2;
      rrect(c, x + 28, ry, w - 56, 94, 14); c.fill(); c.stroke();

      c.fillStyle = col;
      c.beginPath(); c.arc(x + 56, ry + 47, 6, 0, Math.PI * 2); c.fill();

      c.fillStyle = pal.ink;
      c.font = '700 26px "Plus Jakarta Sans", sans-serif';
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      c.fillText(String(it.label || '').slice(0, 32), x + 78, ry + 42);

      c.fillStyle = col;
      c.font = '500 20px "IBM Plex Mono", monospace';
      c.fillText(String(it.value || '').slice(0, 40), x + 78, ry + 74);
      c.restore();
    });

    if (showCallout) {
      const cp = easeOutCubic(clamp((calloutT - 0.50) / 0.55));
      const cy = y + 112 + items.length * 116;
      c.save();
      c.globalAlpha = cp;
      c.fillStyle = hexToRgba(pal.accent, 0.10);
      rrect(c, x + 28, cy, w - 56, 138, 14); c.fill();
      c.fillStyle = pal.accent;
      rrect(c, x + 28, cy, 5, 138, 2.5); c.fill();

      c.fillStyle = pal.accent;
      c.font = 'italic 400 26px "Instrument Serif", Georgia, serif';
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      c.fillText('Designer note', x + 54, cy + 38);

      drawWrapped(c, ui.callout_note, x + 54, cy + 78, w - 110, 34, '500 24px "Inter", sans-serif', pal.ink, 'left', cp);
      c.restore();
    }
    c.restore();
  }

  function drawAfterUICard(c, pal, x, y, w, ui, localT) {
    const cardH = 680;
    c.save();
    c.fillStyle = pal.card;
    c.strokeStyle = pal.good;
    c.lineWidth = 2.0;
    c.shadowColor = pal.isDark ? 'rgba(0,0,0,0.42)' : 'rgba(31,94,75,0.10)';
    c.shadowBlur = 38;
    c.shadowOffsetY = 16;
    rrect(c, x, y, w, cardH, 24);
    c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.stroke();

    // After badge + subtle check
    c.font = '700 16px "IBM Plex Mono", monospace';
    const bw = c.measureText(ui.after_badge).width + 30;
    c.fillStyle = hexToRgba(pal.good, 0.14);
    rrect(c, x + 38, y + 38, bw, 38, 19); c.fill();
    c.fillStyle = pal.good; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(ui.after_badge, x + 38 + bw / 2, y + 57);

    // Calm Instrument Serif redesigned heading (dynamically anchored so subtitle sits snugly below!)
    const hLines = drawWrapped(c, ui.after_heading, x + 38, y + 172, w - 76, 76, '400 68px "Instrument Serif", Georgia, serif', pal.ink, 'left', clamp((localT - 0.18) / 0.45));
    const subY = y + 172 + hLines * 76 + 18;
    drawWrapped(c, ui.after_sub, x + 38, subY, w - 76, 44, '400 30px "Inter", sans-serif', pal.muted, 'left', clamp((localT - 0.35) / 0.45));

    // Crisp animated CTA button with gentle tap confirmation
    const btnP = easeOutBack(clamp((localT - 0.55) / 0.45));
    const btnY = Math.max(y + 420, subY + 115);
    c.save();
    c.globalAlpha = clamp(btnP);
    c.fillStyle = pal.good;
    rrect(c, x + 38, btnY, w - 76, 86, 16); c.fill();
    c.fillStyle = '#FCFBF8';
    c.font = '700 28px "Plus Jakarta Sans", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(ui.after_cta + '  →', x + w / 2, btnY + 44);
    c.restore();

    // Quiet human outcome line underneath
    const footP = easeOutCubic(clamp((localT - 0.95) / 0.45));
    c.save();
    c.globalAlpha = footP;
    c.strokeStyle = pal.rule; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x + 38, y + 586); c.lineTo(x + w - 38, y + 586); c.stroke();
    c.fillStyle = pal.good;
    c.font = '600 21px "IBM Plex Mono", monospace';
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillText('✓  ' + ui.after_metric, x + 38, y + 634);
    c.restore();

    c.restore();
  }

  // ============================================================================
  // FORMAT 2: PROGRESSIVELY ANIMATED CONCEPTUAL DIAGRAM (6 Bespoke Archetypes)
  // ============================================================================
  function renderVisualMentalModel(c, pal, beatIdx, localT) {
    const pad = 76;
    const d = CFG.diagram;

    if (beatIdx === 0) {
      // Beat 1: Editorial Monograph Cover Intro
      const f1 = fitFont(c, CFG.chapter_1_title, 96, W - pad * 2, '"Instrument Serif", Georgia, serif', '400');
      const f2 = fitFont(c, CFG.chapter_1_accent, 96, W - pad * 2, '"Instrument Serif", Georgia, serif', '400', 'italic');
      drawMaskedLine(c, CFG.chapter_1_title, pad, 560, f1.font, pal.ink, clamp((localT + 0.08) / 0.48), 'left');
      drawMaskedLine(c, CFG.chapter_1_accent, pad, 672, f2.font, pal.accent, clamp((localT - 0.16) / 0.48), 'left');
      c.font = f2.font;
      const ulW = Math.min(W - pad * 2, c.measureText(CFG.chapter_1_accent).width);
      drawHandUnderline(c, pad, pad + ulW, 698, pal.accent, clamp((localT - 0.45) / 0.50));

      // Quiet editorial takeaway framed softly below
      const tp = easeOutCubic(clamp((localT - 0.55) / 0.55));
      c.save();
      c.globalAlpha = tp;
      c.strokeStyle = pal.rule; c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(pad, 780); c.lineTo(W - pad, 780); c.stroke();
      drawWrapped(c, CFG.takeaway, pad, 845, W - pad * 2, 48, '400 34px "Inter", sans-serif', pal.muted, 'left', tp);
      c.restore();
    } else if (beatIdx === 1 || beatIdx === 2) {
      // Beat 2 reveals tension half (phase = 1); Beat 3 completes clarity shift (phase = 2)!
      const phase = beatIdx === 1 ? 1 : 2;
      const title = phase === 1 ? CFG.chapter_2_title : CFG.chapter_3_title;
      const sub = phase === 1 ? CFG.chapter_2_sub : CFG.chapter_3_sub;
      drawWrapped(c, title, pad, 285, W - pad * 2, 70, '400 62px "Instrument Serif", Georgia, serif', pal.ink, 'left', clamp(localT / 0.40));
      drawWrapped(c, sub, pad, 405, W - pad * 2, 38, '400 26px "Inter", sans-serif', pal.muted, 'left', clamp((localT - 0.16) / 0.42));

      drawAnimatedDiagramCard(c, pal, pad, 505, W - pad * 2, 910, d, phase, localT);
    } else {
      renderQuietFinale(c, pal, localT);
    }
  }

  function drawAnimatedDiagramCard(c, pal, x, y, w, h, d, phase, localT) {
    c.save();
    c.fillStyle = pal.card;
    c.strokeStyle = pal.rule;
    c.lineWidth = 1.6;
    c.shadowColor = pal.isDark ? 'rgba(0,0,0,0.38)' : 'rgba(24,24,27,0.07)';
    c.shadowBlur = 32;
    c.shadowOffsetY = 12;
    rrect(c, x, y, w, h, 24);
    c.fill();
    c.shadowBlur = 0; c.shadowOffsetY = 0;
    c.stroke();

    // Diagram header
    c.fillStyle = pal.ink;
    c.font = '400 36px "Instrument Serif", Georgia, serif';
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillText(String(d.title || 'Visual framework').slice(0, 44), x + 36, y + 60);
    c.fillStyle = pal.muted;
    c.font = '600 16px "IBM Plex Mono", monospace';
    c.textAlign = 'right';
    c.fillText('FIG. 0' + phase, x + w - 36, y + 56);
    c.strokeStyle = pal.rule; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(x + 36, y + 84); c.lineTo(x + w - 36, y + 84); c.stroke();

    const ix = x + 38, iy = y + 122, iw = w - 76, ih = h - 160;
    const dtype = d.type || 'comparison_split';

    if (dtype === 'funnel_clarity') {
      const stages = (d.stages && d.stages.length ? d.stages : [
        { label: 'First visit', pct: 1.0, note: '100%' },
        { label: 'Early friction', pct: 0.45, note: '45%' },
        { label: 'Quiet exit', pct: 0.19, note: '19%' },
        { label: 'Value-first preview', pct: 0.72, note: '72% stay' },
      ]).slice(0, 4);
      const showCount = phase === 1 ? 3 : 4;
      for (let i = 0; i < showCount; i++) {
        const s = stages[i];
        const isLast = i === stages.length - 1;
        const rp = phase === 2 && i < 3 ? 1.0 : easeOutCubic(clamp((localT - (isLast ? 0.25 : i * 0.35)) / 0.55));
        const by = iy + i * 172 + (isLast ? 30 : 0);
        const col = isLast ? pal.good : (i === 0 ? pal.ink : (i === 2 ? pal.bad : pal.accent));
        if (isLast) {
          c.strokeStyle = pal.rule; c.setLineDash([6, 6]);
          c.beginPath(); c.moveTo(ix, by - 36); c.lineTo(ix + iw, by - 36); c.stroke();
          c.setLineDash([]);
        }
        c.fillStyle = isLast ? pal.good : pal.ink;
        c.font = (isLast ? '800 ' : '600 ') + '26px "Plus Jakarta Sans", sans-serif';
        c.textAlign = 'left';
        c.fillText(String(s.label || '').slice(0, 36), ix, by + 26);
        c.fillStyle = col;
        c.font = '700 24px "IBM Plex Mono", monospace';
        c.textAlign = 'right';
        c.fillText(String(s.note || ''), ix + iw, by + 26);

        c.fillStyle = pal.cardAlt;
        rrect(c, ix, by + 44, iw, 42, 10); c.fill();
        c.fillStyle = i === 0 ? hexToRgba(pal.ink, 0.28) : col;
        const fillW = Math.max(24, iw * clamp(Number(s.pct || 0.5)) * rp);
        rrect(c, ix, by + 44, fillW, 42, 10); c.fill();
      }
    } else if (dtype === 'loop_vs_line') {
      // Bottom tangled friction track first (Phase 1), then clean straight track illuminates on top (Phase 2)
      const topNodes = (d.top_nodes || ['Idea', 'Focused Scope', 'Ship']).slice(0, 3);
      const botNodes = (d.bottom_nodes || ['Huge PRs', 'Review Backlog', 'Lost Context', 'Rework']).slice(0, 4);

      const botP = phase === 1 ? easeOutCubic(clamp(localT / 0.65)) : 1.0;
      const topP = phase === 2 ? easeOutCubic(clamp(localT / 0.65)) : 0.42;

      // Top clear path box
      c.save();
      c.globalAlpha = topP;
      c.fillStyle = hexToRgba(pal.good, 0.10);
      c.strokeStyle = pal.good; c.lineWidth = 1.8;
      rrect(c, ix, iy, iw, 275, 18); c.fill(); c.stroke();
      c.fillStyle = pal.good;
      c.font = '700 18px "IBM Plex Mono", monospace';
      c.textAlign = 'left';
      c.fillText(d.top_label || 'CLEAR SHARED PATH', ix + 26, iy + 42);
      const nw = (iw - 112) / 3;
      topNodes.forEach((nd, i) => {
        const np = phase === 2 ? easeOutCubic(clamp((localT - 0.18 - i * 0.22) / 0.42)) : 1;
        const nx = ix + 26 + i * (nw + 30);
        c.save(); c.globalAlpha = topP * np;
        c.fillStyle = pal.card; c.strokeStyle = pal.good; c.lineWidth = 1.6;
        rrect(c, nx, iy + 86, nw, 134, 14); c.fill(); c.stroke();
        drawWrapped(c, nd, nx + nw / 2, iy + 160, nw - 24, 30, '700 24px "Plus Jakarta Sans", sans-serif', pal.ink, 'center', 1);
        if (i < 2) {
          c.fillStyle = pal.good; c.font = '700 28px "Plus Jakarta Sans", sans-serif'; c.textAlign = 'center';
          c.fillText('→', nx + nw + 15, iy + 162);
        }
        c.restore();
      });
      c.restore();

      // Bottom tangled loop box
      const by = iy + 320;
      c.save();
      c.globalAlpha = phase === 2 ? 0.55 : botP;
      c.fillStyle = hexToRgba(pal.bad, 0.09);
      c.strokeStyle = pal.bad; c.lineWidth = 1.6; c.setLineDash([8, 6]);
      rrect(c, ix, by, iw, 395, 18); c.fill(); c.stroke();
      c.setLineDash([]);
      c.fillStyle = pal.bad;
      c.font = '700 18px "IBM Plex Mono", monospace'; c.textAlign = 'left';
      c.fillText(d.bottom_label || 'TANGLED REVIEW FRICTION', ix + 26, by + 42);
      const cw = (iw - 76) / 2;
      botNodes.forEach((nd, i) => {
        const bp = phase === 1 ? easeOutCubic(clamp((localT - 0.15 - i * 0.24) / 0.42)) : 1;
        const colI = i % 2, rowI = Math.floor(i / 2);
        const bx = ix + 26 + colI * (cw + 24);
        const rby = by + 76 + rowI * 144;
        c.save(); c.globalAlpha = bp;
        c.fillStyle = pal.card; c.strokeStyle = hexToRgba(pal.bad, 0.55); c.lineWidth = 1.4;
        rrect(c, bx, rby, cw, 118, 14); c.fill(); c.stroke();
        c.fillStyle = pal.bad; c.font = '700 16px "IBM Plex Mono", monospace'; c.textAlign = 'left';
        c.fillText('↺ 0' + (i + 1), bx + 20, rby + 36);
        drawWrapped(c, nd, bx + 20, rby + 82, cw - 40, 28, '700 24px "Plus Jakarta Sans", sans-serif', pal.ink, 'left', 1);
        c.restore();
      });
      c.restore();
    } else if (dtype === 'iceberg_depth') {
      const above = (d.above_items || ['Clean layout', 'Fast clicks', 'Simple UI']).slice(0, 3);
      const below = (d.below_items || ['Safe retries', 'Zero duplicates', 'Calm error copy', 'Data recovery']).slice(0, 4);
      const ap = phase === 1 ? easeOutCubic(clamp(localT / 0.55)) : 1.0;

      // Above waterline
      c.save(); c.globalAlpha = ap;
      c.fillStyle = pal.cardAlt; c.strokeStyle = pal.rule; c.lineWidth = 1.4;
      rrect(c, ix, iy, iw, 195, 16); c.fill(); c.stroke();
      c.fillStyle = pal.muted; c.font = '700 17px "IBM Plex Mono", monospace'; c.textAlign = 'left';
      c.fillText('▲  ' + (d.above_label || 'VISIBLE ON SCREEN'), ix + 24, iy + 40);
      const pw = (iw - 72) / 3;
      above.forEach((item, i) => {
        const px = ix + 24 + i * (pw + 12);
        c.fillStyle = pal.card; c.strokeStyle = pal.rule;
        rrect(c, px, iy + 70, pw, 94, 12); c.fill(); c.stroke();
        drawWrapped(c, item, px + pw / 2, iy + 124, pw - 20, 26, '600 21px "Plus Jakarta Sans", sans-serif', pal.ink, 'center', 1);
      });
      c.restore();

      // Surface line
      const sy = iy + 236;
      c.strokeStyle = pal.accent; c.lineWidth = 2.2;
      c.beginPath(); c.moveTo(ix, sy); c.lineTo(ix + iw, sy); c.stroke();
      c.fillStyle = pal.card;
      rrect(c, x + w / 2 - 92, sy - 16, 184, 32, 16); c.fill();
      c.fillStyle = pal.accent; c.font = '700 15px "IBM Plex Mono", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('SURFACE LINE', x + w / 2, sy + 1);

      // Below waterline (illuminates richly in phase 2!)
      const bp = phase === 2 ? easeOutCubic(clamp(localT / 0.50)) : 0.25;
      const by = sy + 38;
      c.save(); c.globalAlpha = bp;
      c.fillStyle = hexToRgba(pal.accent, 0.09); c.strokeStyle = pal.accent; c.lineWidth = 1.8;
      rrect(c, ix, by, iw, 445, 18); c.fill(); c.stroke();
      c.fillStyle = pal.accent; c.font = '700 17px "IBM Plex Mono", monospace'; c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      c.fillText('▼  ' + (d.below_label || 'HIDDEN CRAFT UNDERNEATH'), ix + 26, by + 44);
      below.forEach((item, i) => {
        const rp = phase === 2 ? easeOutCubic(clamp((localT - 0.15 - i * 0.22) / 0.42)) : 0.6;
        const ry = by + 72 + i * 88;
        c.save(); c.globalAlpha = bp * rp;
        c.fillStyle = pal.card; c.strokeStyle = pal.rule; c.lineWidth = 1.2;
        rrect(c, ix + 24, ry, iw - 48, 72, 12); c.fill(); c.stroke();
        c.fillStyle = pal.accent; c.font = '700 20px "IBM Plex Mono", monospace'; c.textAlign = 'left';
        c.fillText('0' + (i + 1), ix + 46, ry + 44);
        c.fillStyle = pal.ink; c.font = '600 24px "Plus Jakarta Sans", sans-serif';
        c.fillText(String(item).slice(0, 42), ix + 96, ry + 44);
        c.restore();
      });
      c.restore();
    } else if (dtype === 'matrix_2x2') {
      const quads = (d.quadrants && d.quadrants.length === 4) ? d.quadrants : [
        { pos: 'tl', label: 'CONFIGURE', desc: 'Auth & checkout' },
        { pos: 'tr', label: 'BUILD CUSTOM', desc: 'Your signature edge' },
        { pos: 'bl', label: 'BUY SAAS', desc: 'Payroll & email' },
        { pos: 'br', label: 'CONNECT', desc: 'Internal workflows' },
      ];
      const byPos = {};
      quads.forEach((q) => { byPos[q.pos] = q; });
      const order = [byPos.tl || quads[0], byPos.tr || quads[1], byPos.bl || quads[2], byPos.br || quads[3]];

      c.fillStyle = pal.muted; c.font = '700 16px "IBM Plex Mono", monospace'; c.textAlign = 'left';
      c.fillText('↑  ' + (d.y_axis || 'CLIENT IMPACT'), ix, iy + 18);

      const cw = (iw - 22) / 2, ch = 285;
      order.forEach((q, idx) => {
        const isHero = idx === 1;
        const colI = idx % 2, rowI = Math.floor(idx / 2);
        const qx = ix + colI * (cw + 22);
        const qy = iy + 42 + rowI * (ch + 22);
        const qp = (phase === 1 && isHero) ? 0.25 : easeOutCubic(clamp((localT - idx * 0.18) / 0.45));
        c.save(); c.globalAlpha = qp;
        c.fillStyle = (isHero && phase === 2) ? hexToRgba(pal.good, 0.14) : pal.cardAlt;
        c.strokeStyle = (isHero && phase === 2) ? pal.good : pal.rule;
        c.lineWidth = (isHero && phase === 2) ? 2.4 : 1.4;
        rrect(c, qx, qy, cw, ch, 18); c.fill(); c.stroke();

        c.fillStyle = (isHero && phase === 2) ? pal.good : pal.accent;
        c.font = '700 19px "IBM Plex Mono", monospace'; c.textAlign = 'left';
        c.fillText(String(q.label || '').slice(0, 20), qx + 26, qy + 52);
        drawWrapped(c, q.desc, qx + 26, qy + 114, cw - 52, 38, '700 28px "Plus Jakarta Sans", sans-serif', pal.ink, 'left', 1);
        c.restore();
      });

      c.fillStyle = pal.muted; c.font = '700 16px "IBM Plex Mono", monospace'; c.textAlign = 'right';
      c.fillText((d.x_axis || 'UNIQUE TO YOUR BUSINESS') + '  →', ix + iw, iy + 675);
    } else if (dtype === 'timeline_evolution') {
      const ms = (d.milestones || []).slice(0, 4);
      const showN = phase === 1 ? 2 : ms.length;
      for (let i = 0; i < showN; i++) {
        const m = ms[i];
        const rp = (phase === 2 && i < 2) ? 1.0 : easeOutCubic(clamp((localT - (phase === 2 ? (i - 2) : i) * 0.35) / 0.50));
        const ry = iy + i * 176;
        const col = m.tone === 'good' ? pal.good : (m.tone === 'warn' ? pal.accent : pal.muted);
        c.save(); c.globalAlpha = rp;
        c.fillStyle = pal.cardAlt; c.strokeStyle = pal.rule; c.lineWidth = 1.4;
        rrect(c, ix, ry, iw, 146, 16); c.fill(); c.stroke();
        c.fillStyle = col;
        rrect(c, ix, ry, 7, 146, 3.5); c.fill();
        c.font = '700 26px "IBM Plex Mono", monospace'; c.textAlign = 'left';
        c.fillText(String(m.step || ('0' + (i + 1))), ix + 34, ry + 56);
        c.fillStyle = pal.ink; c.font = '800 30px "Plus Jakarta Sans", sans-serif';
        c.fillText(String(m.label || '').slice(0, 32), ix + 102, ry + 56);
        drawWrapped(c, m.desc, ix + 102, ry + 102, iw - 130, 32, '400 24px "Inter", sans-serif', pal.muted, 'left', 1);
        c.restore();
      }
    } else {
      // comparison_split
      const lPts = (d.left_points || ['Built on assumptions', 'Friction upfront', 'Raw errors']).slice(0, 3);
      const rPts = (d.right_points || ['Built on real habits', 'Value first', 'Calm recovery']).slice(0, 3);
      const lp = phase === 1 ? easeOutCubic(clamp(localT / 0.55)) : 0.72;
      const rp = phase === 2 ? easeOutCubic(clamp(localT / 0.55)) : 0.16;

      // Top/Left Trap Card
      c.save(); c.globalAlpha = lp;
      c.fillStyle = hexToRgba(pal.bad, 0.08); c.strokeStyle = pal.bad; c.lineWidth = 1.6;
      rrect(c, ix, iy, iw, 330, 18); c.fill(); c.stroke();
      c.fillStyle = pal.bad; c.font = '700 18px "IBM Plex Mono", monospace'; c.textAlign = 'left';
      c.fillText('✕  ' + (d.left_title || 'THE COMMON TRAP'), ix + 28, iy + 44);
      lPts.forEach((pt, i) => {
        const py = iy + 96 + i * 76;
        c.fillStyle = pal.ink; c.font = '500 26px "Inter", sans-serif';
        c.fillText('·  ' + String(pt).slice(0, 44), ix + 28, py);
      });
      c.restore();

      // Bottom/Right Crafted Way Card
      const ry = iy + 368;
      c.save(); c.globalAlpha = rp;
      c.fillStyle = hexToRgba(pal.good, 0.10); c.strokeStyle = pal.good; c.lineWidth = 2.0;
      rrect(c, ix, ry, iw, 340, 18); c.fill(); c.stroke();
      c.fillStyle = pal.good; c.font = '700 18px "IBM Plex Mono", monospace'; c.textAlign = 'left';
      c.fillText('✓  ' + (d.right_title || 'THE THOUGHTFUL WAY'), ix + 28, ry + 44);
      rPts.forEach((pt, i) => {
        const py = ry + 98 + i * 78;
        c.fillStyle = pal.ink; c.font = '700 27px "Plus Jakarta Sans", sans-serif';
        c.fillText('→  ' + String(pt).slice(0, 44), ix + 28, py);
      });
      c.restore();
    }

    c.restore();
  }

  // ============================================================================
  // FORMAT 3: TACTILE STUDIO FIELD NOTE & PROGRESSIVE 3-RULE PLAYBOOK
  // ============================================================================
  function renderFounderFieldNote(c, pal, beatIdx, localT) {
    const pad = 76;
    const fn = CFG.field_note;

    if (beatIdx === 0) {
      // Beat 1: Studio Monograph Opening Page
      const f1 = fitFont(c, CFG.chapter_1_title, 96, W - pad * 2, '"Instrument Serif", Georgia, serif', '400');
      const f2 = fitFont(c, CFG.chapter_1_accent, 96, W - pad * 2, '"Instrument Serif", Georgia, serif', '400', 'italic');
      drawMaskedLine(c, CFG.chapter_1_title, pad, 560, f1.font, pal.ink, clamp((localT + 0.08) / 0.48), 'left');
      drawMaskedLine(c, CFG.chapter_1_accent, pad, 672, f2.font, pal.accent, clamp((localT - 0.16) / 0.48), 'left');
      c.font = f2.font;
      const ulW = Math.min(W - pad * 2, c.measureText(CFG.chapter_1_accent).width);
      drawHandUnderline(c, pad, pad + ulW, 698, pal.accent, clamp((localT - 0.45) / 0.48));

      drawWrapped(c, CFG.takeaway, pad, 805, W - pad * 2, 48, '400 34px "Inter", sans-serif', pal.muted, 'left', clamp((localT - 0.55) / 0.55));
    } else if (beatIdx === 1) {
      // Beat 2: Candid Founder Pull-Quote Memo Card (snug dynamic height!)
      drawWrapped(c, CFG.chapter_2_title, pad, 310, W - pad * 2, 74, '400 66px "Instrument Serif", Georgia, serif', pal.ink, 'left', clamp(localT / 0.42));

      const qp = easeOutCubic(clamp((localT - 0.22) / 0.55));
      const cy = 485;
      const qFont = 'italic 400 54px "Instrument Serif", Georgia, serif';
      const subFont = '400 26px "Inter", sans-serif';
      const innerW = W - pad * 2 - 118;
      const qLinesCount = wrapLines(c, '“' + fn.quote + '”', innerW, qFont).length;
      const subLinesCount = wrapLines(c, CFG.chapter_2_sub, innerW, subFont).length;
      const subStartY = cy + 118 + qLinesCount * 66 + 34;
      const cardH = Math.max(400, (subStartY - cy) + subLinesCount * 38 + 56);

      c.save();
      c.globalAlpha = qp;
      c.fillStyle = pal.card; c.strokeStyle = pal.rule; c.lineWidth = 1.5;
      c.shadowColor = pal.isDark ? 'rgba(0,0,0,0.38)' : 'rgba(24,24,27,0.07)';
      c.shadowBlur = 34; c.shadowOffsetY = 14;
      rrect(c, pad, cy, W - pad * 2, cardH, 22); c.fill();
      c.shadowBlur = 0; c.shadowOffsetY = 0; c.stroke();

      // Sweeping vertical ink bar matched cleanly to content height
      c.fillStyle = pal.accent;
      rrect(c, pad + 38, cy + 54, 5, (cardH - 108) * qp, 2.5); c.fill();

      drawWrapped(c, '“' + fn.quote + '”', pad + 74, cy + 118, innerW, 66, qFont, pal.ink, 'left', qp);
      drawWrapped(c, CFG.chapter_2_sub, pad + 74, subStartY, innerW, 38, subFont, pal.muted, 'left', clamp((localT - 0.55) / 0.50));
      c.restore();
    } else if (beatIdx === 2) {
      // Beat 3: Progressive 3-Rule Saveable Playbook Card (collision-proof dynamic title/detail offsets!)
      drawWrapped(c, CFG.chapter_3_title, pad, 290, W - pad * 2, 72, '400 64px "Instrument Serif", Georgia, serif', pal.ink, 'left', clamp(localT / 0.40));

      const cy = 418;
      c.save();
      c.fillStyle = pal.card; c.strokeStyle = pal.rule; c.lineWidth = 1.6;
      c.shadowColor = pal.isDark ? 'rgba(0,0,0,0.38)' : 'rgba(24,24,27,0.07)';
      c.shadowBlur = 34; c.shadowOffsetY = 14;
      rrect(c, pad, cy, W - pad * 2, 950, 22); c.fill();
      c.shadowBlur = 0; c.shadowOffsetY = 0; c.stroke();

      const rules = (fn.rules || []).slice(0, 3);
      rules.forEach((r, idx) => {
        const rp = easeOutCubic(clamp((localT - 0.15 - idx * 0.55) / 0.50));
        const ry = cy + 72 + idx * 296 + lerp(18, 0, rp);
        c.save(); c.globalAlpha = rp;
        if (idx > 0) {
          c.strokeStyle = pal.rule; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(pad + 38, ry - 48); c.lineTo(W - pad - 38, ry - 48); c.stroke();
        }
        c.fillStyle = pal.accent;
        c.font = '700 24px "IBM Plex Mono", monospace';
        c.textAlign = 'left'; c.textBaseline = 'alphabetic';
        c.fillText(String(r.num || ('0' + (idx + 1))), pad + 40, ry + 14);

        const tLines = drawWrapped(c, r.title, pad + 104, ry + 14, W - pad * 2 - 148, 42, '800 33px "Plus Jakarta Sans", sans-serif', pal.ink, 'left', rp);
        const detailY = ry + 14 + tLines * 42 + 12;
        drawWrapped(c, r.detail, pad + 104, detailY, W - pad * 2 - 148, 38, '400 26px "Inter", sans-serif', pal.muted, 'left', rp);
        c.restore();
      });
      c.restore();
    } else {
      renderQuietFinale(c, pal, localT);
    }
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
    const breathe = 1 + 0.022 * Math.sin(t * 3.2);

    for (let k = 1; k <= 3; k++) {
      const rp = easeOutCubic(clamp((lt - 0.16 - k * 0.07) / 0.50));
      if (rp > 0.01) {
        c.save();
        c.strokeStyle = 'rgba(0,0,0,' + (0.08 - k * 0.020).toFixed(3) + ')';
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(cx, cy, (210 + k * 78) * rp * (1 + 0.024 * Math.sin(t * 3.0 - k * 0.6)), 0, Math.PI * 2);
        c.stroke(); c.restore();
      }
    }

    const loopFade = 1 - clamp((lt - 0.50) / 0.28);
    if (loopFade > 0.01) {
      c.save(); c.globalAlpha = loopFade;
      drawMorphedLoop(c, easeInOutQuart(clamp(lt / 0.48)), cx, cy, 1.05 * breathe, 18);
      c.restore();
    }

    const logoIn = easeOutCubic(clamp((lt - 0.44) / 0.34));
    if (logoIn > 0.01 && logoBlack.complete && logoBlack.naturalWidth > 0) {
      c.save(); c.globalAlpha = logoIn;
      const targetW = 660, aspect = logoBlack.naturalHeight / logoBlack.naturalWidth;
      const sc = lerp(0.92, 1.0, logoIn) * breathe;
      const lw = targetW * sc, lh = targetW * aspect * sc;
      c.drawImage(logoBlack, cx - lw / 2, cy - lh / 2, lw, lh);
      c.restore();
    }

    drawMaskedLine(c, 'Built clean.', W / 2, 1340, '800 84px "Plus Jakarta Sans", sans-serif', '#000000', clamp((lt - 0.68) / 0.34));

    const ctaIn = easeOutCubic(clamp((lt - 0.92) / 0.32));
    if (ctaIn > 0.01) {
      const dy = 1465;
      c.save(); c.globalAlpha = ctaIn;
      const pDot = 1 + 0.32 * Math.abs(Math.sin(t * 4.0));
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
    // Gentle polarity shift on Beat 4 for quiet editorial cadence!
    const pal = (beatIdx === 3) ? CFG.altPal : CFG.pal;

    drawEditorialBackdrop(c, pal, t);
    drawMasthead(c, pal, beatIdx, t);

    if (CFG.craft_format === 'visual_mental_model') {
      renderVisualMentalModel(c, pal, beatIdx, localT);
    } else if (CFG.craft_format === 'founder_field_note') {
      renderFounderFieldNote(c, pal, beatIdx, localT);
    } else {
      renderCraftUITeardown(c, pal, beatIdx, localT);
    }

    drawEditorialSubtitles(c, pal, t);
    return !pal.isDark;
  }

  window.renderFrame = function(f) {
    const t = f / FPS;
    ctx.clearRect(0, 0, W, H);
    fgCtx.clearRect(0, 0, W, H);
    let isLight = true;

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

    // Whisper-subtle organic tactile paper/film grain
    fgCtx.save();
    fgCtx.globalAlpha = isLight ? 0.022 : 0.032;
    fgCtx.fillStyle = grainPat;
    fgCtx.fillRect(0, 0, W, H);
    fgCtx.restore();
  };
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
    await page.evaluate(() => document.fonts.ready);

    const durSec = totalFrames / FPS;
    const exactDur = durSec.toFixed(6);
    const gop = FPS * 2;
    const targetVideoKbps = Math.min(1800, Math.max(900, Math.floor((3_900_000 * 8) / (durSec * 1000) - 160)));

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
      '-crf', '22', '-maxrate', `${targetVideoKbps}k`, '-bufsize', `${targetVideoKbps * 2}k`, '-preset', 'medium',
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

  // Hard Make.com 5 MB safety cap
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
if vo_p.exists(): place(vo, 0.52, load_stereo(vo_p, trim_silence=True, thresh=0.02, max_dur=1.65, fade_in=0.010, fade_out=0.040), gain=1.0)
place(sfx, 0.00, load_stereo(SFX_DIR / "whoosh_swash.mp3", max_dur=0.45, fade_in=0.01, fade_out=0.12), gain=0.42)
place(sfx, 0.36, load_stereo(SFX_DIR / "logo_reveal.mp3", max_dur=0.90, fade_in=0.02, fade_out=0.25), gain=0.32)
place(sfx, 0.44, load_stereo(SFX_DIR / "crystal_chime.mp3", max_dur=0.90, fade_in=0.02, fade_out=0.30), gain=0.16)
mix = np.tanh((vo + sfx * 0.85) * 1.02) * 0.92
tail = int(0.30 * SR)
mix[n - tail:] *= np.linspace(1.0, 0.0, tail, dtype=np.float32)[:, None]
pcm = (np.clip(mix, -1.0, 1.0) * 32767.0).astype("<i2").tobytes()
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-",
  "-af", f"highpass=f=65,loudnorm=I=-14:TP=-1.0:LRA=9,apad,atrim=0:{dur:.6f}", "-ar", "48000", "-ac", "2",
  "-c:a", "pcm_s16le", ${JSON.stringify(audioPath)}], input=pcm, check=True)
`], { cwd: __dirname, stdio: 'inherit' });
    try {
      const timings = { duration: exactDur, outro_start: 0.0, outro_dur: OUTRO_DUR };
      await renderToMp4(buildHtml({}, timings, true), totalFrames, audioPath, outMp4);
      console.log(`[Olven 12.0 Snappy 2.30s Outro OK] ${outMp4}`);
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
  const audioPath = path.join(outDir, '_olven12_audio.wav');
  const timingsPath = path.join(outDir, '_olven12_timings.json');

  try {
    execFileSync('python3', [path.join(__dirname, 'mix_reel_sfx.py'), specPath, audioPath, timingsPath], { stdio: 'inherit' });
    const timings = JSON.parse(fs.readFileSync(timingsPath, 'utf8'));
    const totalFrames = timings.total_frames || Math.round(timings.duration * FPS);
    const cfg = buildReelConfig(spec);
    await renderToMp4(buildHtml(cfg, timings, false), totalFrames, audioPath, outMp4);
    const mb = (fs.statSync(outMp4).size / 1048576).toFixed(2);
    console.log(
      `[Olven 12.0 Craft Documentary Reel OK] ${outMp4} (${(totalFrames / FPS).toFixed(2)}s · ${mb} MiB · ` +
      `format=${cfg.craft_format} · world=${cfg.world} · cues=${(timings.word_cues || []).length} · vo=${timings.has_vo})`
    );
  } finally {
    fs.rmSync(audioPath, { force: true });
    fs.rmSync(timingsPath, { force: true });
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
