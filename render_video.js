#!/usr/bin/env node
/**
 * Olven Tech 7.0 — World B Animated Editorial Comic Strip Reel Engine
 * (16.0s, 480 real animated frames @ 30fps, 1080x1920, H.264 High Rec.709 + 192k AAC)
 *
 * Frame 0 (t = 0.00s) ALWAYS renders the sharp, unmistakable Editorial Comic Zine cover
 * at 100% opacity so Instagram's auto-selected Reel cover matches static Zine posts 1:1.
 *
 * 4 Beat-Synced Comic Acts synchronized to mix_reel_sfx.py:
 *   Act 1 (0.00s - 3.20s): Crisp Comic Zine Cover + live wobbling/ringing comic chaos
 *   Act 2 (3.20s - 6.10s): Cheeky sticker stat slam + escalating comic motion
 *   Act 2b(6.10s - 7.45s): Vinyl-stop comedic freeze-frame + diagonal punch banner
 *   Act 3 (7.45s - 12.55s): Risograph paper wipe -> Calm smiling comic solution + sparkles
 *   Act 4 (12.55s - 16.00s): Graphic-novel payoff card + Olventech vector mark + domain/CTA
 */
const fs = require('fs');
const path = require('path');
const { spawn, execFileSync } = require('child_process');

let chromium;
try { ({ chromium } = require('playwright')); } catch {
  const localCore = path.join(__dirname, 'node_modules/playwright-core');
  ({ chromium } = require(fs.existsSync(localCore) ? localCore : '/home/antigravity/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core'));
}

const WIDTH = 1080;
const HEIGHT = 1920;
const FPS = 30;
const DURATION = 16.0;
const TOTAL_FRAMES = Math.round(FPS * DURATION); // 480 frames
const ASSETS_DIR = path.join(__dirname, 'assets');

const b64File = (fp) => fs.readFileSync(fp).toString('base64');
const RAW_LOGO_SVG = fs.readFileSync(path.join(ASSETS_DIR, 'horizontal_dark.svg'), 'utf8')
  .replace(/<\?xml[\s\S]*?\?>/g, '')
  .replace(/<path[^>]*id="path1-3"[^>]*\/>/g, '');

function logoDataUri(inkHex = '#161616', cutoutHex = '#FAF2E1') {
  const svg = RAW_LOGO_SVG
    .replace(/style="fill:#000000;/g, `style="fill:${cutoutHex};`)
    .replace(/style="fill:#ffffff;/g, `style="fill:${inkHex};`)
    .replace(/fill="#ffffff"/g, `fill="${inkHex}"`);
  return 'data:image/svg+xml;base64,' + Buffer.from(svg, 'utf8').toString('base64');
}

function detectChrome() {
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

const REEL_THEMES = {
  zine_reel_cream: {
    bg: '#FAF2E1', ink: '#161616', subInk: '#3D3730', accent: '#E04726',
    tagBg: '#FFE36E', tagInk: '#161616', pillL: '#FDE6DF', pillR: '#C6F6E0',
    calmBg: '#D7F5E5', endBg: '#181B26', endInk: '#FFF9EE', endAccent: '#FFE36E',
    isDarkCover: false, audio: 'zine_lofi_rhodes_coffee',
  },
  zine_reel_butter: {
    bg: '#FFE47A', ink: '#141414', subInk: '#38311F', accent: '#1D4ED8',
    tagBg: '#FFFDF5', tagInk: '#141414', pillL: '#FFD6E5', pillR: '#C6F6E0',
    calmBg: '#FAF2E1', endBg: '#1D4ED8', endInk: '#FFFDF5', endAccent: '#FFE47A',
    isDarkCover: false, audio: 'zine_vulf_indie_funk',
  },
  zine_reel_mint: {
    bg: '#D7F5E5', ink: '#121A16', subInk: '#2D3E35', accent: '#1D4ED8',
    tagBg: '#FFE36E', tagInk: '#121A16', pillL: '#FFE2D6', pillR: '#FFF9CC',
    calmBg: '#FAF2E1', endBg: '#141820', endInk: '#FFF9EE', endAccent: '#4ADE80',
    isDarkCover: false, audio: 'zine_tokyo_jazzhop_mint',
  },
  zine_reel_coral: {
    bg: '#FFC9B0', ink: '#1A120E', subInk: '#402E25', accent: '#1E40AF',
    tagBg: '#FFF2A6', tagInk: '#1A120E', pillL: '#FFFDF7', pillR: '#C6F6E0',
    calmBg: '#D9ECFF', endBg: '#181B26', endInk: '#FFF9EE', endAccent: '#FF6B4A',
    isDarkCover: false, audio: 'zine_bossa_studio_wink',
  },
  zine_reel_midnight: {
    bg: '#181B26', ink: '#FFF9EE', subInk: '#CBD5E1', accent: '#FFE36E',
    tagBg: '#FF6B4A', tagInk: '#141414', pillL: '#FFDDD2', pillR: '#C6F6E0',
    calmBg: '#FAF2E1', endBg: '#181B26', endInk: '#FFF9EE', endAccent: '#4ADE80',
    isDarkCover: true, audio: 'zine_midnight_groove_neon',
  },
};

const LEGACY_REEL_ALIAS = {
  flow_bottleneck_zurich: 'zine_reel_cream',
  flow_wire_ledger_geneva: 'zine_reel_butter',
  flow_monolith_milan: 'zine_reel_midnight',
  flow_optics_milan: 'zine_reel_coral',
  flow_chronograph_geneva: 'zine_reel_mint',
  physics_bottleneck: 'zine_reel_cream',
  domino_chain_reaction: 'zine_reel_mint',
  alarm_storm_signal: 'zine_reel_midnight',
  laser_cash_shredder: 'zine_reel_butter',
  retry_storm_wave: 'zine_reel_coral',
};

function resolveReelConfig(spec) {
  const rc = spec.physics_reel || {};
  const rawMode = rc.mode || spec.reel_mode || 'zine_reel_cream';
  const mode = REEL_THEMES[rawMode] ? rawMode : (LEGACY_REEL_ALIAS[rawMode] || 'zine_reel_cream');
  const lines = String(spec.poster_headline || 'You don\'t need 11 SaaS\napps in a trench coat.').split('\n');
  const m0 = (spec.metrics && spec.metrics[0]) || { value: '1 APP', label: 'CLEAN' };
  const pillar = spec.content_pillar || 'P1_MARKET_STORY';

  return {
    mode,
    theme: REEL_THEMES[mode],
    comicScene: rc.comicScene || spec.comic_scene || 'saas_tower_vs_chill',
    zineTag: String(rc.zineTag || spec.zine_tag || 'OLVEN TECH ZINE').toUpperCase().slice(0, 28),
    setupLine1: rc.setupLine1 || (lines[0] || 'Too many tools.').trim(),
    setupLine2: rc.setupLine2 || (lines[1] || 'One clean fix.').trim(),
    subline: String(rc.subline || spec.poster_subline || '').trim(),
    accentWord: rc.accentWord || spec.poster_accent_word || (lines[1] || '').trim(),
    pillLeft: String(rc.pillLeft || spec.comic_pill_left || 'OLD CHAOS').toUpperCase().slice(0, 26),
    pillRight: String(rc.pillRight || spec.comic_pill_right || '1 CLEAN AI APP').toUpperCase().slice(0, 26),
    stuckStat: String(rc.stuckStat || spec.before_badge || 'STUCK IN CHAOS').toUpperCase().slice(0, 26),
    twistPunch: String(rc.twistPunch || 'SOMETHING BROKE.').toUpperCase().slice(0, 26),
    fixLine1: String(rc.fixLine1 || '1 CLEAN AI SYSTEM.').slice(0, 26),
    fixLine2: String(rc.fixLine2 || 'ZERO DUCT TAPE.').slice(0, 26),
    payoffBig: String(rc.payoffBig || `${m0.value} WIN.`).toUpperCase().slice(0, 20),
    payoffSub: String(rc.payoffSub || 'BUILT TO ACTUALLY WORK.').toUpperCase().slice(0, 28),
    bottomPunch: String(rc.bottomPunch || spec.bottom_punch || 'Custom AI & software, minus the circus.').slice(0, 50),
    cta: pillar === 'P3_DIRECT_OFFER' ? 'contact@olventech.com' : (rc.cta || 'olventech.com'),
  };
}

function buildComicCinemaHtml(cfg) {
  const fJakarta = b64File(path.join(ASSETS_DIR, 'PlusJakartaSans.woff2'));
  const fMono = b64File(path.join(ASSETS_DIR, 'IBMPlexMono.woff2'));
  const fPlayBI = b64File(path.join(ASSETS_DIR, 'PlayfairDisplay-BoldItalic.woff2'));

  const th = cfg.theme;
  const logoLightUri = logoDataUri('#FFF9EE', th.endBg);
  const logoCoverUri = logoDataUri(th.ink, th.bg);
  const logoCalmUri = logoDataUri('#161616', th.calmBg);

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: 'Plus Jakarta Sans'; src: url(data:font/woff2;base64,${fJakarta}) format('woff2'); font-weight: 500 800; }
    @font-face { font-family: 'IBM Plex Mono'; src: url(data:font/woff2;base64,${fMono}) format('woff2'); font-weight: 500 700; }
    @font-face { font-family: 'Playfair Display'; src: url(data:font/woff2;base64,${fPlayBI}) format('woff2'); font-weight: 700; font-style: italic; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: ${th.bg}; }
    canvas { display: block; width: ${WIDTH}px; height: ${HEIGHT}px; }
  </style></head><body>
  <canvas id="c" width="${WIDTH}" height="${HEIGHT}"></canvas>
  <script>
  const CFG = ${JSON.stringify(cfg)};
  const TH = CFG.theme;
  const W = ${WIDTH}, H = ${HEIGHT}, FPS = ${FPS};
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');

  const imgCoverLogo = new Image(); imgCoverLogo.src = ${JSON.stringify(logoCoverUri)};
  const imgCalmLogo  = new Image(); imgCalmLogo.src  = ${JSON.stringify(logoCalmUri)};
  const imgEndLogo   = new Image(); imgEndLogo.src   = ${JSON.stringify(logoLightUri)};

  const INK = '#161616';
  const BLUE = '#2E67F8';
  const ORANGE = '#F57A31';
  const CORAL = '#F25A44';
  const YELLOW = '#FFE169';
  const MINT = '#7CE5B8';
  const LILAC = '#C6B8FF';
  const SKY = '#BFE2FF';
  const PAPER = '#FFFDF7';

  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const easeOutCubic = (x) => { const t = clamp01(x); return 1 - Math.pow(1 - t, 3); };
  const easeOutBack = (x) => {
    const t = clamp01(x), c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  const easeInOutCubic = (x) => {
    const t = clamp01(x);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };

  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawHalftone(cx, cy, rx, ry, color) {
    ctx.save();
    ctx.fillStyle = color;
    for (let y = cy - ry; y <= cy + ry; y += 22) {
      for (let x = cx - rx; x <= cx + rx; x += 22) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1) {
          ctx.beginPath(); ctx.arc(x, y, 3.0, 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  function drawStickerPill(text, cx, cy, bg, ink, tiltRad, scale = 1, shadowHex = INK, fontSize = 26, align = 'center') {
    if (scale <= 0.01) return;
    ctx.save();
    ctx.font = '700 ' + fontSize + 'px "IBM Plex Mono", monospace';
    const tw = ctx.measureText(text).width;
    const pw = tw + 46, ph = fontSize + 30;
    const drawCx = align === 'left' ? (cx + pw / 2) : (align === 'right' ? (cx - pw / 2) : cx);
    ctx.translate(drawCx, cy);
    ctx.rotate(tiltRad);
    ctx.scale(scale, scale);
    rrect(-pw / 2 + 6, -ph / 2 + 6, pw, ph, 14);
    ctx.fillStyle = shadowHex; ctx.fill();
    rrect(-pw / 2, -ph / 2, pw, ph, 14);
    ctx.fillStyle = bg; ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 0, 1);
    ctx.restore();
  }

  function drawWrappedSubline(text, x, y, maxW, color, fontSize = 31) {
    if (!text) return;
    ctx.save();
    ctx.font = '500 ' + fontSize + 'px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = color; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const words = text.split(/\\s+/);
    let line = '', curY = y, count = 0;
    for (const w of words) {
      const cand = line ? (line + ' ' + w) : w;
      if (ctx.measureText(cand).width > maxW && line) {
        ctx.fillText(line, x, curY);
        curY += Math.round(fontSize * 1.38);
        line = w;
        count += 1;
        if (count >= 2) break;
      } else {
        line = cand;
      }
    }
    if (line && count < 2) ctx.fillText(line, x, curY);
    ctx.restore();
  }

  function drawInkBox(x, y, w, h, r, fill, lw = 4.2, sx = 6, sy = 6) {
    if (sx || sy) {
      rrect(x + sx, y + sy, w, h, r);
      ctx.fillStyle = 'rgba(22,22,22,0.16)'; ctx.fill();
    }
    rrect(x, y, w, h, r);
    ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke();
  }

  function drawSparkle(cx, cy, r, fill = YELLOW, rot = 0) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.34;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill();
    ctx.lineWidth = 3.2; ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
  }

  function drawBell(cx, cy, tilt, fill, ringAmt = 1) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(tilt);
    ctx.strokeStyle = INK; ctx.lineWidth = 3.2;
    [-1, 1].forEach((s) => {
      ctx.beginPath();
      ctx.arc(s * (32 + ringAmt * 5), -6, 14, s < 0 ? Math.PI * 0.7 : -Math.PI * 0.3, s < 0 ? Math.PI * 1.3 : Math.PI * 0.3);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(-26, 20); ctx.quadraticCurveTo(-22, -22, 0, -26);
    ctx.quadraticCurveTo(22, -22, 26, 20); ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 4.0; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -30, 6, 0, Math.PI * 2); ctx.fillStyle = YELLOW; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 24, 7, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.restore();
  }

  function drawGear(cx, cy, r, teeth, fill, rot = 0) {
    ctx.save();
    ctx.translate(cx, cy); ctx.rotate(rot);
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i * Math.PI) / teeth;
      const rad = i % 2 === 0 ? r : r * 0.76;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = 3.8; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawCheck(cx, cy, r, scale = 1) {
    if (scale <= 0.01) return;
    ctx.save();
    ctx.translate(cx, cy); ctx.scale(scale, scale);
    ctx.beginPath(); ctx.arc(4, 4, r, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fillStyle = MINT; ctx.fill();
    ctx.lineWidth = 4.0; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-r * 0.42, 1); ctx.lineTo(-r * 0.1, r * 0.36); ctx.lineTo(r * 0.46, -r * 0.32);
    ctx.lineWidth = 5.2; ctx.stroke();
    ctx.restore();
  }

  function drawHead(cx, cy, r, mood) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(-r * 0.1, -r * 0.2, r * 1.03, Math.PI * 0.85, Math.PI * 2.05); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = PAPER; ctx.fill(); ctx.lineWidth = 4.2; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(0, -r * 0.16, r * 0.96, Math.PI * 1.05, Math.PI * 1.98);
    ctx.quadraticCurveTo(r * 0.2, -r * 0.35, -r * 0.88, -r * 0.12); ctx.fill();
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(r * 0.15, -r * 0.04, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(r * 0.52, -r * 0.04, 5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 3.5;
    if (mood === 'panic') {
      ctx.beginPath(); ctx.ellipse(r * 0.34, r * 0.36, r * 0.19, r * 0.25, 0, 0, Math.PI * 2);
      ctx.fillStyle = CORAL; ctx.fill(); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(r * 0.33, r * 0.22, r * 0.24, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
    }
    ctx.restore();
  }

  function drawRobot(cx, cy, mood, bobY = 0, bodyColor = MINT) {
    ctx.save();
    ctx.translate(cx, cy + bobY);
    if (mood === 'chaos') {
      // Flailing juggling arms behind body
      ctx.lineWidth = 14; ctx.strokeStyle = INK; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-48, 52); ctx.quadraticCurveTo(-130, 10, -120, -90); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(48, 52); ctx.quadraticCurveTo(130, 10, 120, -90); ctx.stroke();
    }
    ctx.lineWidth = 4.2; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(0, -104); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -110, 12, 0, Math.PI * 2);
    ctx.fillStyle = mood === 'chaos' ? CORAL : MINT; ctx.fill(); ctx.stroke();
    drawInkBox(-64, -72, 128, 86, 22, bodyColor, 4.4, 6, 6);
    drawInkBox(-46, -52, 92, 42, 14, PAPER, 3.6, 0, 0);
    if (mood === 'chaos') {
      [-20, 20].forEach((ex) => {
        ctx.beginPath(); ctx.arc(ex, -31, 11, 0, Math.PI * 1.7);
        ctx.lineWidth = 3.5; ctx.strokeStyle = CORAL; ctx.stroke();
      });
    } else {
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(-20, -31, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(20, -31, 6.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -24, 10, 0.1 * Math.PI, 0.9 * Math.PI); ctx.lineWidth = 3.2; ctx.stroke();
    }
    drawInkBox(-54, 22, 108, 102, 22, YELLOW, 4.4, 7, 7);
    drawInkBox(-32, 44, 64, 34, 8, PAPER, 3.2, 0, 0);
    ctx.fillStyle = mood === 'chaos' ? CORAL : MINT;
    ctx.beginPath(); ctx.arc(-12, 61, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = BLUE;
    ctx.beginPath(); ctx.arc(12, 61, 7, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function measureSegmentLine(text, accentWord, fs) {
    const idx = accentWord ? text.toLowerCase().indexOf(accentWord.toLowerCase()) : -1;
    if (idx === -1) {
      ctx.font = '800 ' + fs + 'px "Plus Jakarta Sans", sans-serif';
      return ctx.measureText(text).width;
    }
    const pre = text.slice(0, idx), mid = text.slice(idx, idx + accentWord.length), post = text.slice(idx + accentWord.length);
    let w = 0;
    ctx.font = '800 ' + fs + 'px "Plus Jakarta Sans", sans-serif';
    if (pre) w += ctx.measureText(pre).width;
    if (post) w += ctx.measureText(post).width;
    ctx.font = 'italic 700 ' + Math.round(fs * 1.04) + 'px "Playfair Display", Georgia, serif';
    w += ctx.measureText(mid).width;
    return w;
  }

  function drawHeadlineTwoLines(l1, l2, accentWord, yTop, mainColor, accentColor, startFs = 86) {
    ctx.save();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    const x = 76, maxW = W - 152;
    let fontSize = startFs;
    while (fontSize > 48 && Math.max(measureSegmentLine(l1, accentWord, fontSize), measureSegmentLine(l2, accentWord, fontSize)) > maxW) {
      fontSize -= 2;
    }
    const drawLine = (text, y) => {
      const idx = accentWord ? text.toLowerCase().indexOf(accentWord.toLowerCase()) : -1;
      if (idx === -1) {
        ctx.font = '800 ' + fontSize + 'px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = mainColor;
        ctx.fillText(text, x, y);
        return;
      }
      const pre = text.slice(0, idx);
      const mid = text.slice(idx, idx + accentWord.length);
      const post = text.slice(idx + accentWord.length);
      let cx = x;
      if (pre) {
        ctx.font = '800 ' + fontSize + 'px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = mainColor;
        ctx.fillText(pre, cx, y);
        cx += ctx.measureText(pre).width;
      }
      ctx.font = 'italic 700 ' + Math.round(fontSize * 1.04) + 'px "Playfair Display", Georgia, serif';
      ctx.fillStyle = accentColor;
      ctx.fillText(mid, cx, y - 3);
      cx += ctx.measureText(mid).width;
      if (post) {
        ctx.font = '800 ' + fontSize + 'px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = mainColor;
        ctx.fillText(post, cx, y);
      }
    };
    drawLine(l1, yTop);
    drawLine(l2, yTop + Math.round(fontSize * 1.12));
    ctx.restore();
    return yTop + Math.round(fontSize * 2.24);
  }

  // Animated CHAOS comic illustration (Acts 1 & 2, 0.00s -> 7.45s)
  function drawChaosStage(tAnim) {
    const freezeT = Math.min(tAnim, 6.10);
    const panic = 1 + clamp01(freezeT / 5.5) * 1.35;
    const sway = Math.sin(freezeT * 5.2 * panic) * (0.045 + clamp01(freezeT / 5.5) * 0.065);
    const bellShake = Math.sin(freezeT * 24) * 0.24;

    drawInkBox(72, 680, 936, 840, 28, PAPER, 4.6, 10, 10);
    drawHalftone(540, 1100, 320, 280, 'rgba(242, 90, 68, 0.09)');
    ctx.strokeStyle = INK; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(136, 1434); ctx.lineTo(944, 1434); ctx.stroke();

    const sc = CFG.comicScene;
    if (sc === 'demo_melting_vs_shipped') {
      ctx.save();
      ctx.translate(540, 1180);
      ctx.rotate(sway * 0.9);
      ctx.save(); ctx.rotate(-0.14); drawInkBox(-95, 10, 26, 250, 6, ORANGE, 4.0, 0, 0); ctx.restore();
      ctx.save(); ctx.rotate(0.15); drawInkBox(68, 10, 26, 250, 6, ORANGE, 4.0, 0, 0); ctx.restore();
      ctx.save(); ctx.rotate(-0.16); drawInkBox(-90, 100, 180, 34, 8, YELLOW, 3.6, 3, 3); ctx.restore();
      drawInkBox(-210, -250, 420, 275, 22, PAPER, 4.6, 8, 8);
      drawInkBox(-210, -250, 420, 56, 16, LILAC, 4.2, 0, 0);
      const drip = 18 + clamp01(freezeT / 5.5) * 65;
      ctx.beginPath();
      ctx.moveTo(-150, -150); ctx.lineTo(150, -150); ctx.lineTo(150, -70);
      ctx.quadraticCurveTo(100, -10 + drip, 65, -70);
      ctx.quadraticCurveTo(10, 10 + drip * 1.1, -30, -65);
      ctx.quadraticCurveTo(-95, -5 + drip * 0.8, -150, -72);
      ctx.closePath();
      ctx.fillStyle = CORAL; ctx.fill(); ctx.lineWidth = 4.0; ctx.stroke();
      ctx.restore();
      drawBell(230, 860, -0.25 + bellShake, YELLOW, panic);
      drawBell(850, 880, 0.25 - bellShake, CORAL, panic);
    } else if (sc === 'alarm_swarm_vs_zen_sleep') {
      const bells = [
        [270, 860, CORAL, -0.2], [540, 800, YELLOW, 0.1], [800, 870, ORANGE, 0.25],
        [230, 1030, YELLOW, -0.25], [840, 1040, CORAL, 0.2],
      ];
      bells.forEach(([bx, by, col, baseT], i) => {
        drawBell(bx, by + Math.sin(freezeT * 8 + i) * 10, baseT + Math.sin(freezeT * 22 + i) * 0.26, col, panic);
      });
      const bScale = 1 + Math.sin(freezeT * 10) * 0.08;
      drawStickerPill('99+ ALERTS', 540, 960, CORAL, PAPER, Math.sin(freezeT * 6) * 0.05, bScale, INK, 30);
      drawInkBox(448, 1214, 184, 218, 42, BLUE, 4.6, 7, 7);
      drawHead(540, 1138, 60, 'panic');
    } else if (sc === 'robot_chef_chaos_vs_conductor') {
      drawRobot(540, 1245, 'chaos', Math.sin(freezeT * 12) * 8, CORAL);
      for (let i = 0; i < 5; i++) {
        const a = freezeT * 3.8 + (i * Math.PI * 2) / 5;
        const ox = 540 + Math.cos(a) * 235;
        const oy = 960 + Math.sin(a) * 135;
        if (i % 2 === 0) {
          ctx.beginPath(); ctx.arc(ox, oy, 34, 0, Math.PI * 2);
          ctx.fillStyle = YELLOW; ctx.fill(); ctx.lineWidth = 4.0; ctx.strokeStyle = INK; ctx.stroke();
          ctx.fillStyle = INK; ctx.font = '800 32px "IBM Plex Mono", monospace';
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', ox, oy + 2);
        } else {
          ctx.save(); ctx.translate(ox, oy); ctx.rotate(a);
          drawInkBox(-38, -28, 76, 56, 10, PAPER, 3.8, 4, 4);
          ctx.restore();
        }
      }
      drawBell(216, 860, -0.3 + bellShake, ORANGE, panic);
      drawBell(864, 860, 0.3 - bellShake, YELLOW, panic);
    } else if (sc === 'agency_deck_vs_live_app') {
      const fills = [SKY, PAPER, LILAC, YELLOW, ORANGE, PAPER, CORAL];
      const count = Math.min(7, 4 + Math.floor(freezeT * 0.9));
      for (let i = 0; i < count; i++) {
        ctx.save();
        ctx.translate(480 + Math.sin(freezeT * 4 + i) * (i * 2.5), 1370 - i * 74);
        ctx.rotate((i % 2 === 0 ? -1 : 1) * 0.04 + sway * (i * 0.12));
        drawInkBox(-165, -34, 330, 68, 12, fills[i], 4.2, 6, 6);
        ctx.restore();
      }
      const sx = 720 + freezeT * 14;
      ctx.save(); ctx.translate(sx, 1404);
      ctx.beginPath(); ctx.ellipse(0, 12, 54, 18, 0, 0, Math.PI * 2);
      ctx.fillStyle = MINT; ctx.fill(); ctx.lineWidth = 4.0; ctx.strokeStyle = INK; ctx.stroke();
      ctx.beginPath(); ctx.arc(-8, -12, 34, 0, Math.PI * 2);
      ctx.fillStyle = ORANGE; ctx.fill(); ctx.stroke();
      ctx.restore();
    } else {
      const boxes = [
        { w: 230, h: 112, fill: ORANGE },
        { w: 196, h: 98,  fill: MINT },
        { w: 222, h: 112, fill: YELLOW },
        { w: 188, h: 88,  fill: CORAL },
        { w: 174, h: 106, fill: BLUE },
      ];
      drawInkBox(280, 1218, 132, 214, 34, BLUE, 4.4, 6, 6);
      drawHead(330, 1150, 52, 'panic');
      ctx.save();
      ctx.translate(580, 1380);
      let yOff = 0;
      boxes.forEach((b, idx) => {
        ctx.save();
        ctx.translate(Math.sin(freezeT * 4.8 + idx * 0.5) * (8 + idx * 6), yOff - b.h / 2);
        ctx.rotate(sway * (0.7 + idx * 0.45) + (idx % 2 === 0 ? -0.05 : 0.06));
        drawInkBox(-b.w / 2, -b.h / 2, b.w, b.h, 14, b.fill, 4.4, 6, 6);
        drawInkBox(-b.w * 0.34, -b.h * 0.22, b.w * 0.28, b.h * 0.34, 6, PAPER, 3.2, 0, 0);
        ctx.restore();
        yOff -= (b.h - 4);
      });
      ctx.restore();
      drawBell(245, 890, -0.3 + bellShake, YELLOW, panic);
      drawBell(835, 920, 0.28 - bellShake, CORAL, panic);
      drawBell(850, 1140, 0.2 + bellShake, YELLOW, panic);
    }
  }

  // Animated CALM SMART SOLUTION stage (Act 3, 7.45s -> 12.55s)
  function drawCalmStage(tLocal) {
    const bob = Math.sin(tLocal * 3.4) * 9;
    const gearRot = tLocal * 1.4;
    const pop1 = easeOutBack((tLocal - 0.35) / 0.45);
    const pop2 = easeOutBack((tLocal - 0.65) / 0.45);
    const pop3 = easeOutBack((tLocal - 0.95) / 0.45);

    drawInkBox(72, 680, 936, 840, 28, PAPER, 4.6, 10, 10);
    drawHalftone(540, 1100, 320, 280, 'rgba(37, 99, 235, 0.08)');
    ctx.strokeStyle = INK; ctx.lineWidth = 4.2;
    ctx.beginPath(); ctx.moveTo(136, 1434); ctx.lineTo(944, 1434); ctx.stroke();

    ctx.save();
    ctx.translate(540, 1140);
    drawInkBox(-260, -160, 520, 360, 26, PAPER, 4.8, 10, 10);
    drawInkBox(-260, -160, 520, 62, 20, BLUE, 4.4, 0, 0);
    [CORAL, YELLOW, MINT].forEach((c, idx) => {
      ctx.beginPath(); ctx.arc(-212 + idx * 32, -129, 9, 0, Math.PI * 2);
      ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 3.0; ctx.strokeStyle = INK; ctx.stroke();
    });
    drawInkBox(-220, -68, 210, 112, 16, MINT, 3.8, 5, 5);
    drawInkBox(16, -68, 204, 112, 16, YELLOW, 3.8, 5, 5);
    drawInkBox(-220, 68, 440, 94, 16, SKY, 3.8, 5, 5);
    const progW = 60 + easeOutCubic((tLocal - 0.4) / 2.2) * 320;
    drawInkBox(-192, 98, progW, 34, 10, BLUE, 3.2, 0, 0);
    ctx.restore();

    drawRobot(232, 1295, 'happy', bob, MINT);
    drawGear(820, 890, 44, 8, YELLOW, gearRot);
    drawGear(748, 822, 30, 7, ORANGE, -gearRot * 1.4);
    drawCheck(800, 1075, 42, pop1);
    drawCheck(856, 1230, 34, pop2);
    drawSparkle(242, 835, 30 * pop2, YELLOW, tLocal * 0.9);
    drawSparkle(870, 970, 24 * pop3, MINT, -tLocal * 1.1);
  }

  window.renderFrame = function(frameIdx) {
    const t = frameIdx / FPS;
    ctx.clearRect(0, 0, W, H);

    // =========================================================================
    // ACT 1 & 2 (0.00s -> 7.45s): Crisp Editorial Comic Cover + Chaos + Freeze Twist
    // =========================================================================
    if (t < 7.45) {
      ctx.fillStyle = TH.bg; ctx.fillRect(0, 0, W, H);

      drawStickerPill(CFG.zineTag, 76, 124, TH.tagBg, TH.tagInk, -0.014, 1, TH.isDarkCover ? '#FFE36E' : INK, 24, 'left');
      if (imgCoverLogo.complete) {
        const lh = 34, lw = (imgCoverLogo.naturalWidth / Math.max(1, imgCoverLogo.naturalHeight)) * lh;
        ctx.drawImage(imgCoverLogo, W - 76 - lw, 108, lw, lh);
      }

      const subY = drawHeadlineTwoLines(CFG.setupLine1, CFG.setupLine2, CFG.accentWord, 214, TH.ink, TH.accent, 86);
      drawWrappedSubline(CFG.subline, 76, subY + 18, W - 160, TH.subInk, 30);

      drawStickerPill(CFG.pillLeft, 86, 622, TH.pillL, INK, -0.024, 1, TH.isDarkCover ? '#FFE36E' : INK, 24, 'left');
      drawChaosStage(t);

      if (t >= 3.20 && t < 6.10) {
        const sc = easeOutBack((t - 3.20) / 0.36);
        drawStickerPill(CFG.stuckStat, 540, 1622, YELLOW, INK, 0.02, sc, TH.isDarkCover ? '#FFE36E' : INK, 34, 'center');
      }

      if (t >= 6.10) {
        const sc = easeOutBack((t - 6.10) / 0.28);
        ctx.fillStyle = 'rgba(22, 22, 22, 0.32)';
        ctx.fillRect(0, 0, W, H);
        ctx.save();
        ctx.translate(W / 2, H * 0.54);
        ctx.rotate(-0.05);
        ctx.scale(sc, sc);
        drawInkBox(-460, -96, 920, 192, 24, CORAL, 5.5, 12, 12);
        let twFs = 64;
        ctx.font = '800 ' + twFs + 'px "Plus Jakarta Sans", sans-serif';
        while (twFs > 38 && ctx.measureText(CFG.twistPunch).width > 840) {
          twFs -= 2;
          ctx.font = '800 ' + twFs + 'px "Plus Jakarta Sans", sans-serif';
        }
        ctx.fillStyle = PAPER;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(CFG.twistPunch, 0, 2);
        ctx.restore();
      }

      ctx.fillStyle = TH.isDarkCover ? 'rgba(255,249,238,0.22)' : 'rgba(22,22,22,0.18)';
      ctx.fillRect(72, 1744, W - 144, 2);
      ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = TH.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(CFG.bottomPunch, 72, 1806);
      ctx.font = '600 24px "IBM Plex Mono", monospace';
      ctx.fillStyle = TH.subInk; ctx.textAlign = 'right';
      ctx.fillText(CFG.cta, W - 72, 1806);
      return;
    }

    // =========================================================================
    // ACT 3 (7.45s -> 12.55s): Risograph Page-Wipe -> Calm Smart Solution!
    // =========================================================================
    if (t < 12.55) {
      const tLocal = t - 7.45;
      const wipe = easeInOutCubic(tLocal / 0.42);
      if (wipe < 1) { ctx.fillStyle = TH.bg; ctx.fillRect(0, 0, W, H); }

      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W * wipe, H); ctx.clip();

      ctx.fillStyle = TH.calmBg; ctx.fillRect(0, 0, W, H);
      drawStickerPill('THE CALM FIX', 76, 124, YELLOW, INK, -0.016, 1, INK, 24, 'left');
      if (imgCalmLogo.complete) {
        const lh = 34, lw = (imgCalmLogo.naturalWidth / Math.max(1, imgCalmLogo.naturalHeight)) * lh;
        ctx.drawImage(imgCalmLogo, W - 76 - lw, 108, lw, lh);
      }

      drawHeadlineTwoLines(CFG.fixLine1, CFG.fixLine2, CFG.fixLine2, 224, INK, BLUE, 82);
      const pillScale = easeOutBack((tLocal - 0.25) / 0.4);
      drawStickerPill(CFG.pillRight, W - 86, 622, MINT, INK, 0.022, pillScale, INK, 24, 'right');

      drawCalmStage(tLocal);

      ctx.fillStyle = 'rgba(22,22,22,0.18)'; ctx.fillRect(72, 1744, W - 144, 2);
      ctx.font = '700 28px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = INK; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillText(CFG.bottomPunch, 72, 1806);
      ctx.font = '600 24px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#334155'; ctx.textAlign = 'right';
      ctx.fillText(CFG.cta, W - 72, 1806);

      ctx.restore();
      return;
    }

    // =========================================================================
    // ACT 4 (12.55s -> 16.00s): Graphic-Novel Payoff Card + Olven Tech Mark
    // =========================================================================
    const tEnd = t - 12.55;
    const cardPop = easeOutBack(tEnd / 0.45);
    ctx.fillStyle = TH.endBg; ctx.fillRect(0, 0, W, H);
    drawHalftone(540, 920, 440, 460, 'rgba(255, 227, 110, 0.08)');

    ctx.save();
    ctx.translate(W / 2, 820);
    ctx.scale(cardPop, cardPop);
    drawInkBox(-440, -240, 880, 480, 32, PAPER, 5.5, 14, 14);
    drawStickerPill(CFG.zineTag, 0, -238, YELLOW, INK, -0.02, 1, INK, 24, 'center');

    let bigFs = 104;
    ctx.font = '800 ' + bigFs + 'px "Plus Jakarta Sans", sans-serif';
    while (bigFs > 58 && ctx.measureText(CFG.payoffBig).width > 760) {
      bigFs -= 2;
      ctx.font = '800 ' + bigFs + 'px "Plus Jakarta Sans", sans-serif';
    }
    ctx.fillStyle = INK; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(CFG.payoffBig, 0, -40);

    let subFs = 56;
    ctx.font = 'italic 700 ' + subFs + 'px "Playfair Display", Georgia, serif';
    while (subFs > 34 && ctx.measureText(CFG.payoffSub).width > 760) {
      subFs -= 2;
      ctx.font = 'italic 700 ' + subFs + 'px "Playfair Display", Georgia, serif';
    }
    ctx.fillStyle = CORAL;
    ctx.fillText(CFG.payoffSub, 0, 76);

    drawSparkle(-372, -148, 28, YELLOW, tEnd * 1.4);
    drawSparkle(380, 146, 26, MINT, -tEnd * 1.2);
    drawCheck(376, -146, 36, easeOutBack((tEnd - 0.2) / 0.4));
    ctx.restore();

    if (imgEndLogo.complete) {
      const lh = 54, lw = (imgEndLogo.naturalWidth / Math.max(1, imgEndLogo.naturalHeight)) * lh;
      ctx.drawImage(imgEndLogo, (W - lw) / 2, 1290, lw, lh);
    }
    ctx.fillStyle = TH.endInk;
    ctx.font = '600 32px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(CFG.bottomPunch, W / 2, 1404);

    drawStickerPill(CFG.cta, W / 2, 1520, TH.endAccent, INK, 0.012, easeOutBack((tEnd - 0.25) / 0.4), '#000000', 30, 'center');
  };

  document.fonts.ready.then(() => {
    const waitImgs = () => {
      if (imgCoverLogo.complete && imgCalmLogo.complete && imgEndLogo.complete) {
        window.renderFrame(0);
        window.__CINEMA_READY__ = true;
      } else {
        setTimeout(waitImgs, 20);
      }
    };
    waitImgs();
  });
  </script></body></html>`;
}

async function main() {
  const specPath = process.argv[2];
  const outDir = process.argv[3];
  if (!specPath || !outDir) {
    console.error('Usage: node render_video.js <spec.json> <out_dir>');
    process.exit(1);
  }
  fs.mkdirSync(outDir, { recursive: true });
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const cfg = resolveReelConfig(spec);

  const audioMode = cfg.theme.audio || 'zine_lofi_rhodes_coffee';
  const audioPath = path.join(outDir, '_score_70.m4a');
  execFileSync('python3', [path.join(__dirname, 'mix_reel_sfx.py'), String(DURATION), audioPath, audioMode], { stdio: 'inherit' });

  const browser = await chromium.launch({
    executablePath: detectChrome(),
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
  await page.setContent(buildComicCinemaHtml(cfg), { waitUntil: 'load' });
  await page.waitForFunction(() => window.__CINEMA_READY__ === true);

  const outMp4 = path.join(outDir, 'walkthrough-video.mp4');
  const ff = spawn('ffmpeg', [
    '-y', '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(FPS), '-i', '-',
    '-i', audioPath,
    '-map', '0:v:0', '-map', '1:a:0',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '18',
    '-profile:v', 'high', '-level', '4.1', '-pix_fmt', 'yuv420p',
    '-color_primaries', 'bt709', '-color_trc', 'bt709', '-colorspace', 'bt709',
    '-c:a', 'copy', '-movflags', '+faststart', '-shortest',
    outMp4,
  ], { stdio: ['pipe', 'ignore', 'pipe'] });

  let ffErr = '';
  ff.stderr.on('data', (d) => { ffErr += d.toString(); });

  try {
    for (let f = 0; f < TOTAL_FRAMES; f++) {
      await page.evaluate((idx) => window.renderFrame(idx), f);
      const buf = await page.screenshot({ type: 'jpeg', quality: 94 });
      if (!ff.stdin.write(buf)) {
        await new Promise((res) => ff.stdin.once('drain', res));
      }
    }
    ff.stdin.end();
    await new Promise((res, rej) => ff.on('close', (code) => code === 0 ? res() : rej(new Error(ffErr))));
  } finally {
    await browser.close();
    fs.rmSync(audioPath, { force: true });
  }

  const mb = (fs.statSync(outMp4).size / 1048576).toFixed(2);
  console.log(`[Olven 7.0 Editorial Comic Reel OK] ${outMp4} [world=${cfg.mode}, scene=${cfg.comicScene}, 16s, 480f @ 30fps, ${mb} MB]`);
}

main().catch((err) => { console.error(err); process.exit(1); });
