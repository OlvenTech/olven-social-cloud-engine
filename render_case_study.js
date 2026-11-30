#!/usr/bin/env node
/**
 * Olven Tech 7.0 — World B Editorial Comic / Zine Poster Engine
 * (PostHog x Mailchimp x Notion x The New Yorker — Smart, Witty & Non-Serious)
 *
 * Renders 4 platform-native editorial comic spreads (Instagram 4:5, LinkedIn 1:1,
 * Facebook 3:2 two-column spread, X 16:9 two-column spread) via deterministic offline
 * Playwright + bundled woff2 fonts (Plus Jakarta Sans, Playfair Display Bold Italic, IBM Plex Mono).
 *
 * Supports Hybrid Studio Mode:
 *   - When Gemini Nano Banana / Image Gen provides `hero_art.png`, intelligently blends matching
 *     paper tones seamlessly OR wraps contrasting tones in a crisp graphic-novel comic panel.
 *   - When image API is unavailable or rate-limited, draws 1 of 6 expressive, hand-inked
 *     procedural Editorial Comic scenes with risograph halftone textures & offset pop-color fills.
 */
const fs = require('fs');
const path = require('path');

let chromium;
try { ({ chromium } = require('playwright')); } catch {
  const localCore = path.join(__dirname, 'node_modules/playwright-core');
  ({ chromium } = require(fs.existsSync(localCore) ? localCore : '/home/antigravity/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core'));
}

const ASSETS_DIR = path.join(__dirname, 'assets');
const b64File = (fp) => fs.readFileSync(fp).toString('base64');
const RAW_LOGO_SVG = fs.readFileSync(path.join(ASSETS_DIR, 'horizontal_dark.svg'), 'utf8')
  .replace(/<\?xml[\s\S]*?\?>/g, '')
  .replace(/<path[^>]*id="path1-3"[^>]*\/>/g, '');

const PLATFORMS = [
  { name: 'instagram.png', width: 1080, height: 1350, layout: 'portrait' },
  { name: 'linkedin.png',  width: 1200, height: 1200, layout: 'square' },
  { name: 'facebook.png',  width: 1620, height: 1080, layout: 'landscape32' },
  { name: 'x.png',         width: 1920, height: 1080, layout: 'landscape169' },
];

// 6 cohesive World B Editorial Comic / Zine palettes with high pairwise RGB contrast
const ZINE_PALETTES = {
  zine_cream_tangerine: {
    bg: '#FAF2E1',
    panelBg: '#FAF2E1',
    ink: '#161616',
    subInk: '#3D3730',
    logoInk: '#161616',
    logoCut: '#FAF2E1',
    accent: '#E04726',
    tagBg: '#FFE36E',
    tagInk: '#161616',
    pillLeftBg: '#FDE6DF',
    pillRightBg: '#C6F6E0',
    pillInk: '#161616',
    bottomAccent: '#2563EB',
    ruleColor: 'rgba(22, 22, 22, 0.16)',
    shadowColor: '#161616',
    isDark: false,
    usePanelOnProcedural: false,
    bgRgb: [250, 242, 225],
    halftone: 'rgba(224, 71, 38, 0.10)',
  },
  zine_butter_sunday: {
    bg: '#FFDC5E',
    panelBg: '#FFFDF5',
    ink: '#141414',
    subInk: '#38311F',
    logoInk: '#141414',
    logoCut: '#FFDC5E',
    accent: '#1D4ED8',
    tagBg: '#FFFDF5',
    tagInk: '#141414',
    pillLeftBg: '#FFD6E5',
    pillRightBg: '#C6F6E0',
    pillInk: '#141414',
    bottomAccent: '#DC2626',
    ruleColor: 'rgba(20, 20, 20, 0.22)',
    shadowColor: '#141414',
    isDark: false,
    usePanelOnProcedural: true,
    bgRgb: [255, 220, 94],
    halftone: 'rgba(29, 78, 216, 0.08)',
  },
  zine_mint_notebook: {
    bg: '#D7F5E5',
    panelBg: '#D7F5E5',
    ink: '#121A16',
    subInk: '#2D3E35',
    logoInk: '#121A16',
    logoCut: '#D7F5E5',
    accent: '#1D4ED8',
    tagBg: '#FFE36E',
    tagInk: '#121A16',
    pillLeftBg: '#FFE2D6',
    pillRightBg: '#FFF9CC',
    pillInk: '#121A16',
    bottomAccent: '#E04726',
    ruleColor: 'rgba(18, 26, 22, 0.18)',
    shadowColor: '#121A16',
    isDark: false,
    usePanelOnProcedural: false,
    bgRgb: [215, 245, 229],
    halftone: 'rgba(29, 78, 216, 0.08)',
  },
  zine_coral_zine: {
    bg: '#FFB090',
    panelBg: '#FFF9F2',
    ink: '#1A120E',
    subInk: '#402E25',
    logoInk: '#1A120E',
    logoCut: '#FFB090',
    accent: '#1E40AF',
    tagBg: '#FFF2A6',
    tagInk: '#1A120E',
    pillLeftBg: '#FFFDF7',
    pillRightBg: '#C6F6E0',
    pillInk: '#1A120E',
    bottomAccent: '#047857',
    ruleColor: 'rgba(26, 18, 14, 0.20)',
    shadowColor: '#1A120E',
    isDark: false,
    usePanelOnProcedural: true,
    bgRgb: [255, 176, 144],
    halftone: 'rgba(30, 64, 175, 0.08)',
  },
  zine_sky_blueprint: {
    bg: '#D9ECFF',
    panelBg: '#D9ECFF',
    ink: '#0F172A',
    subInk: '#2B3B55',
    logoInk: '#0F172A',
    logoCut: '#D9ECFF',
    accent: '#EA580C',
    tagBg: '#FFE36E',
    tagInk: '#0F172A',
    pillLeftBg: '#FFE4E6',
    pillRightBg: '#C6F6E0',
    pillInk: '#0F172A',
    bottomAccent: '#1D4ED8',
    ruleColor: 'rgba(15, 23, 42, 0.18)',
    shadowColor: '#0F172A',
    isDark: false,
    usePanelOnProcedural: false,
    bgRgb: [217, 236, 255],
    halftone: 'rgba(234, 88, 12, 0.08)',
  },
  zine_ink_midnight_comic: {
    bg: '#181B26',
    panelBg: '#FFF8EC',
    ink: '#FFF9EE',
    subInk: '#D1D8E6',
    logoInk: '#FFF9EE',
    logoCut: '#181B26',
    accent: '#FFE36E',
    tagBg: '#FF6B4A',
    tagInk: '#141414',
    pillLeftBg: '#FFDDD2',
    pillRightBg: '#C6F6E0',
    pillInk: '#141414',
    bottomAccent: '#4ADE80',
    ruleColor: 'rgba(255, 249, 238, 0.22)',
    shadowColor: '#FFE36E',
    isDark: true,
    usePanelOnProcedural: true,
    bgRgb: [24, 27, 38],
    halftone: 'rgba(255, 227, 110, 0.10)',
  },
};

// Map legacy archetype names seamlessly into World B Zine worlds
const LEGACY_MAP = {
  parisian_ivory_monograph: 'zine_cream_tangerine',
  wall_street_wire_slip: 'zine_butter_sunday',
  swiss_zurich_flow: 'zine_mint_notebook',
  nordic_stockholm_slate: 'zine_sky_blueprint',
  milanese_oxblood_atelier: 'zine_coral_zine',
  palantir_monolith: 'zine_ink_midnight_comic',
  mayfair_racing_green: 'zine_ink_midnight_comic',
  geneva_chronograph_noir: 'zine_ink_midnight_comic',
};

function resolveThemeMode(spec) {
  const raw = spec.visual_archetype || spec.editorial_mode || 'zine_cream_tangerine';
  if (ZINE_PALETTES[raw]) return raw;
  if (LEGACY_MAP[raw]) return LEGACY_MAP[raw];
  return 'zine_cream_tangerine';
}

function buildLogoSvg(h, inkHex, cutoutHex) {
  return RAW_LOGO_SVG
    .replace(/style="fill:#000000;/g, `style="fill:${cutoutHex};`)
    .replace(/style="fill:#ffffff;/g, `style="fill:${inkHex};`)
    .replace(/fill="#ffffff"/g, `fill="${inkHex}"`)
    .replace(/<svg\b([^>]*)>/, `<svg $1 style="height:${h}px; width:auto; display:block;">`);
}

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function formatHeadline(headline, accentWord, accentHex) {
  let html = esc(String(headline || '').trim()).replace(/\n/g, '<br/>');
  if (!accentWord) return html;
  const escapedAccent = esc(String(accentWord).trim());
  const re = new RegExp(`(${escapedAccent.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'i');
  const styleCss = `color:${accentHex};font-family:'Playfair Display',Georgia,serif;font-style:italic;font-weight:700;letter-spacing:-0.012em;`;
  return html.replace(re, `<span style="${styleCss}">$1</span>`);
}

function formatBottomPunch(punch, accentHex) {
  const txt = String(punch || 'Custom AI & software, minus the circus.').trim();
  const idx = txt.indexOf(',');
  if (idx > 0 && idx < txt.length - 3) {
    return `${esc(txt.slice(0, idx + 1))} <span style="color:${accentHex};">${esc(txt.slice(idx + 1).trim())}</span>`;
  }
  return esc(txt);
}

function detectChrome() {
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

// Procedural Editorial Comic Vector Artist (6 expressive hand-inked World B gags!)
const COMIC_ART_SCRIPT = `
function drawEditorialComic(canvas, sceneName, isDarkPanel, paletteInfo) {
  const rect = canvas.getBoundingClientRect();
  const dpr = 2;
  const W = Math.max(400, Math.round(rect.width * dpr));
  const H = Math.max(300, Math.round(rect.height * dpr));
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Tight logical 840 x 470 stage centered cleanly inside any aspect ratio (zero dead top gap!)
  const LW = 840, LH = 470;
  const scale = Math.min(W / LW, H / LH) * 0.96;
  const ox = (W - LW * scale) / 2 - 30 * scale;
  const oy = (H - LH * scale) / 2 - 48 * scale;

  ctx.clearRect(0, 0, W, H);
  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  const INK = '#161616';
  const BLUE = '#2E67F8';
  const ORANGE = '#F57A31';
  const CORAL = '#F25A44';
  const YELLOW = '#FFE169';
  const MINT = '#7CE5B8';
  const LILAC = '#C6B8FF';
  const SKY = '#BFE2FF';
  const PAPER = '#FFFDF7';

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  function rrect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function inkBox(x, y, w, h, r, fill, lw = 3.4, shadowDx = 5, shadowDy = 5) {
    if (shadowDx || shadowDy) {
      rrect(x + shadowDx, y + shadowDy, w, h, r);
      ctx.fillStyle = 'rgba(22,22,22,0.14)';
      ctx.fill();
    }
    rrect(x, y, w, h, r);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = lw;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }

  function halftoneBlob(cx, cy, rx, ry, color) {
    ctx.save();
    ctx.fillStyle = color;
    for (let y = cy - ry; y <= cy + ry; y += 15) {
      for (let x = cx - rx; x <= cx + rx; x += 15) {
        const dx = (x - cx) / rx, dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.0) {
          ctx.beginPath();
          ctx.arc(x, y, 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.restore();
  }

  function drawGround(y = 495) {
    ctx.save();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(836, y);
    ctx.stroke();
    // Playful tiny floor dash marks
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(118, y + 12); ctx.lineTo(174, y + 12);
    ctx.moveTo(680, y + 12); ctx.lineTo(754, y + 12);
    ctx.stroke();
    ctx.restore();
  }

  function drawSparkle(cx, cy, r, fill = YELLOW) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const rad = i % 2 === 0 ? r : r * 0.34;
      const px = cx + Math.cos(a) * rad;
      const py = cy + Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }

  function drawAlarmBell(cx, cy, tilt, fill) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    // Ringing motion arcs
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.5;
    [-1, 1].forEach((s) => {
      ctx.beginPath();
      ctx.arc(s * 24, -4, 10, s < 0 ? Math.PI * 0.7 : -Math.PI * 0.3, s < 0 ? Math.PI * 1.3 : Math.PI * 0.3);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s * 30, -4, 14, s < 0 ? Math.PI * 0.72 : -Math.PI * 0.28, s < 0 ? Math.PI * 1.28 : Math.PI * 0.28);
      ctx.stroke();
    });
    // Bell body
    ctx.beginPath();
    ctx.moveTo(-18, 14);
    ctx.quadraticCurveTo(-16, -16, 0, -18);
    ctx.quadraticCurveTo(16, -16, 18, 14);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 3.1;
    ctx.stroke();
    // Clapper + knob
    ctx.beginPath(); ctx.arc(0, -21, 4.2, 0, Math.PI * 2); ctx.fillStyle = YELLOW; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 17, 5, 0, Math.PI * 2); ctx.fillStyle = INK; ctx.fill();
    ctx.restore();
  }

  function drawGear(cx, cy, r, teeth, fill) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath();
    for (let i = 0; i < teeth * 2; i++) {
      const a = (i * Math.PI) / teeth;
      const rad = i % 2 === 0 ? r : r * 0.76;
      const px = Math.cos(a) * rad, py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 3.0;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawComicHead(cx, cy, r, mood = 'happy', lookRight = true) {
    ctx.save();
    ctx.translate(cx, cy);
    // Hair tuft
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(-r * 0.12, -r * 0.22, r * 1.03, Math.PI * 0.85, Math.PI * 2.05);
    ctx.quadraticCurveTo(r * 0.7, -r * 0.9, -r * 0.75, -r * 0.3);
    ctx.fill();
    // Face
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = PAPER;
    ctx.fill();
    ctx.lineWidth = 3.4;
    ctx.strokeStyle = INK;
    ctx.stroke();
    // Hair swoop top
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(0, -r * 0.16, r * 0.96, Math.PI * 1.05, Math.PI * 1.98);
    ctx.quadraticCurveTo(r * 0.2, -r * 0.35, -r * 0.88, -r * 0.12);
    ctx.fill();
    // Ear
    const earX = lookRight ? -r * 0.96 : r * 0.96;
    ctx.beginPath(); ctx.arc(earX, r * 0.08, r * 0.23, 0, Math.PI * 2);
    ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke();
    // Eyes & Mouth
    const d = lookRight ? 1 : -1;
    ctx.fillStyle = INK;
    ctx.beginPath(); ctx.arc(d * r * 0.15, -r * 0.04, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(d * r * 0.52, -r * 0.04, 3.6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2.8;
    if (mood === 'panic') {
      // Raised worried brows + O mouth
      ctx.beginPath();
      ctx.moveTo(d * r * 0.02, -r * 0.32); ctx.lineTo(d * r * 0.24, -r * 0.22);
      ctx.moveTo(d * r * 0.62, -r * 0.32); ctx.lineTo(d * r * 0.42, -r * 0.22);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(d * r * 0.34, r * 0.36, r * 0.18, r * 0.24, 0, 0, Math.PI * 2);
      ctx.fillStyle = CORAL; ctx.fill(); ctx.stroke();
    } else if (mood === 'zen') {
      // Closed happy eyes + warm smile
      ctx.fillStyle = PAPER;
      ctx.fillRect(-r * 0.7, -r * 0.2, r * 1.4, r * 0.3);
      ctx.beginPath();
      ctx.arc(d * r * 0.14, 0, 6.5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(d * r * 0.52, 0, 6.5, Math.PI * 1.1, Math.PI * 1.9);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(d * r * 0.32, r * 0.26, r * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else {
      // Friendly cheeky smile
      ctx.beginPath();
      ctx.arc(d * r * 0.32, r * 0.22, r * 0.24, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawSweatDrop(x, y, angle = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.quadraticCurveTo(9, 2, 0, 10);
    ctx.quadraticCurveTo(-9, 2, 0, -11);
    ctx.fillStyle = SKY;
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = INK;
    ctx.stroke();
    ctx.restore();
  }

  function drawCoffeeMug(x, y, scaleM = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scaleM, scaleM);
    // Handle
    ctx.beginPath(); ctx.arc(20, 2, 10, -Math.PI * 0.5, Math.PI * 0.5);
    ctx.lineWidth = 3.2; ctx.strokeStyle = INK; ctx.stroke();
    // Body
    inkBox(-18, -18, 36, 40, 6, PAPER, 3.2, 0, 0);
    // Steam curls
    ctx.lineWidth = 2.4; ctx.strokeStyle = INK;
    [-6, 6].forEach((sx) => {
      ctx.beginPath();
      ctx.moveTo(sx, -25);
      ctx.bezierCurveTo(sx - 6, -34, sx + 6, -42, sx, -50);
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawLaptop(x, y, tilt = 0) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    // Screen tilted open
    ctx.beginPath();
    ctx.moveTo(-48, 0); ctx.lineTo(-30, -56); ctx.lineTo(54, -56); ctx.lineTo(36, 0);
    ctx.closePath();
    ctx.fillStyle = SKY; ctx.fill(); ctx.lineWidth = 3.3; ctx.strokeStyle = INK; ctx.stroke();
    // Little emblem dot on lid
    ctx.beginPath(); ctx.arc(10, -28, 7, 0, Math.PI * 2);
    ctx.fillStyle = PAPER; ctx.fill(); ctx.lineWidth = 2.4; ctx.stroke();
    // Base
    inkBox(-76, 0, 120, 14, 5, PAPER, 3.3, 0, 0);
    ctx.restore();
  }

  function drawCuteRobot(cx, cy, mood = 'happy', bodyColor = SKY) {
    ctx.save();
    ctx.translate(cx, cy);
    // Antenna
    ctx.lineWidth = 3.2; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(0, -74); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, -78, 8, 0, Math.PI * 2);
    ctx.fillStyle = mood === 'chaos' ? CORAL : MINT; ctx.fill(); ctx.stroke();
    // Head
    inkBox(-44, -52, 88, 60, 16, bodyColor, 3.5, 4, 4);
    // Visor
    inkBox(-32, -38, 64, 30, 10, PAPER, 2.8, 0, 0);
    // Eyes
    if (mood === 'chaos') {
      // Spiral / dizzy eyes
      [-14, 14].forEach((ex) => {
        ctx.beginPath(); ctx.arc(ex, -23, 8, 0, Math.PI * 1.7);
        ctx.lineWidth = 2.6; ctx.strokeStyle = CORAL; ctx.stroke();
      });
    } else {
      ctx.fillStyle = INK;
      ctx.beginPath(); ctx.arc(-14, -23, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(14, -23, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, -18, 7, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.lineWidth = 2.5; ctx.strokeStyle = INK; ctx.stroke();
    }
    // Torso
    inkBox(-38, 14, 76, 72, 16, YELLOW, 3.5, 5, 5);
    // Chest panel
    inkBox(-22, 30, 44, 24, 6, PAPER, 2.6, 0, 0);
    ctx.fillStyle = mood === 'chaos' ? CORAL : MINT;
    ctx.beginPath(); ctx.arc(-8, 42, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = BLUE;
    ctx.beginPath(); ctx.arc(8, 42, 5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  function drawCheckBadge(cx, cy, r = 20) {
    ctx.save();
    ctx.beginPath(); ctx.arc(cx + 3, cy + 3, r, 0, Math.PI * 2);
    ctx.fillStyle = INK; ctx.fill();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = MINT; ctx.fill();
    ctx.lineWidth = 3.2; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.42, cy + 1);
    ctx.lineTo(cx - r * 0.1, cy + r * 0.35);
    ctx.lineTo(cx + r * 0.46, cy - r * 0.3);
    ctx.lineWidth = 4.0; ctx.stroke();
    ctx.restore();
  }

  // Subtle decorative background halftone clouds
  halftoneBlob(255, 290, 175, 165, paletteInfo.halftone || 'rgba(22,22,22,0.06)');
  halftoneBlob(665, 295, 165, 155, 'rgba(37, 99, 235, 0.06)');
  drawGround(496);

  // =========================================================================
  // SCENE 1: WOBBLING 11-BOX SAAS TOWER VS CHILL COFFEE LAPTOP BUILDER
  // =========================================================================
  if (sceneName === 'saas_tower_vs_chill') {
    // Left: Stressed character carrying a precarious tower of colorful SaaS boxes
    // Legs walking
    ctx.lineWidth = 3.5; ctx.strokeStyle = INK;
    ctx.beginPath();
    ctx.moveTo(205, 385); ctx.lineTo(168, 482); ctx.lineTo(192, 488); ctx.lineTo(234, 405);
    ctx.lineTo(278, 480); ctx.lineTo(304, 466); ctx.lineTo(260, 376);
    ctx.closePath();
    ctx.fillStyle = PAPER; ctx.fill(); ctx.stroke();
    // Shoes
    inkBox(148, 476, 48, 20, 8, ORANGE, 3.2, 0, 0);
    inkBox(276, 468, 52, 22, 9, ORANGE, 3.2, 0, 0);
    // Blue hoodie torso leaning back
    ctx.beginPath();
    ctx.moveTo(188, 296); ctx.lineTo(256, 292); ctx.lineTo(268, 392); ctx.lineTo(196, 392);
    ctx.closePath();
    ctx.fillStyle = BLUE; ctx.fill(); ctx.stroke();
    drawComicHead(174, 268, 32, 'panic', true);
    drawSweatDrop(122, 250, -0.5);
    drawSweatDrop(116, 276, -0.8);

    // Precarious tower of 6 colorful SaaS boxes tilted playfully!
    const boxes = [
      { x: 242, y: 312, w: 118, h: 72, rot: -0.09, fill: ORANGE },
      { x: 254, y: 250, w: 96,  h: 64, rot: 0.08,  fill: MINT },
      { x: 238, y: 176, w: 116, h: 74, rot: -0.07, fill: YELLOW },
      { x: 256, y: 124, w: 96,  h: 52, rot: 0.09,  fill: CORAL },
      { x: 236, y: 54,  w: 84,  h: 72, rot: -0.11, fill: BLUE },
    ];
    boxes.forEach((b) => {
      ctx.save();
      ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
      ctx.rotate(b.rot);
      inkBox(-b.w / 2, -b.h / 2, b.w, b.h, 8, b.fill, 3.5, 4, 4);
      // Little comic window / tape stripe detail
      inkBox(-b.w * 0.34, -b.h * 0.22, b.w * 0.28, b.h * 0.32, 4, PAPER, 2.6, 0, 0);
      ctx.restore();
    });
    // Arms gripping bottom orange box
    ctx.beginPath();
    ctx.moveTo(212, 336); ctx.quadraticCurveTo(234, 366, 268, 362);
    ctx.lineWidth = 14; ctx.strokeStyle = BLUE; ctx.stroke();
    ctx.lineWidth = 3.4; ctx.strokeStyle = INK; ctx.stroke();

    // Tangled cables & ringing alarm bells
    ctx.beginPath();
    ctx.moveTo(255, 118); ctx.bezierCurveTo(185, 130, 180, 220, 240, 260);
    ctx.bezierCurveTo(385, 290, 395, 390, 345, 420);
    ctx.lineWidth = 3.2; ctx.strokeStyle = INK; ctx.stroke();
    drawAlarmBell(195, 108, -0.3, YELLOW);
    drawAlarmBell(385, 118, 0.25, CORAL);
    drawAlarmBell(398, 250, 0.2, YELLOW);

    // Right: Calm smiling builder sipping coffee at clean laptop
    // Bench
    ctx.lineWidth = 3.2; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(506, 404); ctx.lineTo(676, 404); ctx.stroke();
    // Seated mint pants + yellow sneakers
    ctx.beginPath();
    ctx.moveTo(548, 362); ctx.lineTo(664, 362); ctx.quadraticCurveTo(698, 362, 706, 400);
    ctx.lineTo(724, 468); ctx.lineTo(682, 474); ctx.lineTo(656, 408); ctx.lineTo(548, 408);
    ctx.closePath();
    ctx.fillStyle = MINT; ctx.fill(); ctx.stroke();
    inkBox(688, 472, 54, 22, 8, YELLOW, 3.2, 0, 0);
    // Warm orange sweater
    inkBox(518, 266, 94, 102, 24, ORANGE, 3.5, 4, 4);
    drawComicHead(572, 224, 33, 'happy', true);
    drawCoffeeMug(572, 326, 0.85);
    drawLaptop(712, 344, 0);

    // Effortless floating workflow icons rising from the laptop!
    ctx.beginPath();
    ctx.moveTo(718, 286); ctx.bezierCurveTo(734, 222, 668, 178, 706, 102);
    ctx.setLineDash([7, 8]); ctx.lineWidth = 2.6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.setLineDash([]);
    drawGear(690, 176, 26, 8, YELLOW);
    drawGear(644, 212, 20, 7, BLUE);
    drawCheckBadge(742, 134, 22);
    inkBox(602, 118, 56, 42, 8, PAPER, 3.0, 3, 3);
    ctx.fillStyle = ORANGE; ctx.fillRect(612, 140, 8, 12);
    ctx.fillStyle = MINT; ctx.fillRect(625, 132, 8, 20);
    ctx.fillStyle = BLUE; ctx.fillRect(638, 125, 8, 27);
    drawSparkle(768, 186, 15, YELLOW);
    drawSparkle(636, 86, 12, MINT);

  // =========================================================================
  // SCENE 2: FRAGILE TAPED DEMO ON WOBBLY STILTS VS STURDY STUDIO WORKSHOP
  // =========================================================================
  } else if (sceneName === 'demo_melting_vs_shipped') {
    // Left: Shiny glittery demo screen balanced on wobbly crossed sticks held with tape!
    ctx.save();
    ctx.translate(235, 310);
    // Wobbly wooden stilts
    ctx.lineWidth = 3.4; ctx.strokeStyle = INK;
    ctx.save(); ctx.rotate(-0.14); inkBox(-58, 14, 16, 178, 4, ORANGE, 3.2, 0, 0); ctx.restore();
    ctx.save(); ctx.rotate(0.16); inkBox(44, 14, 16, 178, 4, ORANGE, 3.2, 0, 0); ctx.restore();
    // Comic band-aid / duct tape holding stilts together
    ctx.save(); ctx.rotate(-0.18); inkBox(-54, 72, 108, 24, 5, PAPER, 3.0, 2, 2); ctx.restore();
    ctx.save(); ctx.rotate(0.14); inkBox(-44, 96, 94, 22, 5, YELLOW, 3.0, 2, 2); ctx.restore();
    // Wobbling tilted browser window on top
    ctx.save();
    ctx.rotate(-0.12);
    inkBox(-116, -158, 232, 162, 14, PAPER, 3.6, 6, 6);
    inkBox(-116, -158, 232, 34, 10, LILAC, 3.4, 0, 0);
    // Little traffic light dots
    [CORAL, YELLOW, MINT].forEach((c, idx) => {
      ctx.beginPath(); ctx.arc(-92 + idx * 18, -141, 5, 0, Math.PI * 2);
      ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 2.2; ctx.stroke();
    });
    // Melting drippy blob inside demo screen!
    ctx.beginPath();
    ctx.moveTo(-78, -96); ctx.lineTo(78, -96); ctx.lineTo(78, -56);
    ctx.quadraticCurveTo(60, -18, 46, -54);
    ctx.quadraticCurveTo(26, -12, 8, -50);
    ctx.quadraticCurveTo(-18, -4, -36, -52);
    ctx.quadraticCurveTo(-60, -24, -78, -58);
    ctx.closePath();
    ctx.fillStyle = CORAL; ctx.fill(); ctx.lineWidth = 3.0; ctx.stroke();
    // Comic crack zig-zag
    ctx.beginPath(); ctx.moveTo(42, -124); ctx.lineTo(26, -98); ctx.lineTo(44, -84); ctx.lineTo(24, -64);
    ctx.lineWidth = 3.2; ctx.strokeStyle = INK; ctx.stroke();
    ctx.restore();
    drawAlarmBell(-128, -128, -0.32, YELLOW);
    drawSweatDrop(124, -92, 0.45);
    drawSweatDrop(134, -56, 0.7);
    ctx.restore();

    // Right: Solid, cheerful architectural studio block with gears, cute bot & green flag
    ctx.save();
    ctx.translate(658, 336);
    // Sturdy foundation base
    inkBox(-136, 128, 272, 32, 8, BLUE, 3.6, 5, 5);
    // Main solid building / product workstation
    inkBox(-114, -72, 228, 200, 18, PAPER, 3.8, 7, 7);
    // Header bar
    inkBox(-114, -72, 228, 40, 14, MINT, 3.5, 0, 0);
    // Clean app UI cards inside
    inkBox(-88, -10, 82, 56, 10, SKY, 3.0, 3, 3);
    inkBox(10, -10, 78, 56, 10, YELLOW, 3.0, 3, 3);
    inkBox(-88, 60, 176, 44, 10, '#F6EFE0', 3.0, 3, 3);
    // Shield / lock badge on top
    drawCheckBadge(0, -96, 32);
    drawGear(-118, -112, 24, 8, YELLOW);
    drawGear(118, -88, 22, 7, ORANGE);
    drawSparkle(128, -152, 16, YELLOW);
    drawSparkle(-124, -162, 13, MINT);
    drawCoffeeMug(-164, 124, 0.9);
    ctx.restore();

  // =========================================================================
  // SCENE 3: TANGLED WORKFLOW SPAGHETTI VS ONE BIG TACTILE BUTTON + HAPPY BOT
  // =========================================================================
  } else if (sceneName === 'spaghetti_bot_vs_clean_button') {
    // Left: Huge comical knot of multi-color tangled workflow cables + confused builder
    const wires = [
      { c: CORAL,  pts: [105, 190, 290, 85, 130, 355, 365, 220] },
      { c: BLUE,   pts: [120, 310, 210, 100, 345, 340, 145, 155] },
      { c: ORANGE, pts: [340, 130, 125, 235, 355, 290, 175, 380] },
      { c: YELLOW, pts: [165, 120, 360, 180, 140, 290, 315, 365] },
    ];
    wires.forEach((w) => {
      ctx.beginPath();
      ctx.moveTo(w.pts[0], w.pts[1]);
      ctx.bezierCurveTo(w.pts[2], w.pts[3], w.pts[4], w.pts[5], w.pts[6], w.pts[7]);
      ctx.lineWidth = 11; ctx.strokeStyle = INK; ctx.stroke();
      ctx.lineWidth = 5.5; ctx.strokeStyle = w.c; ctx.stroke();
    });
    // Flying tiny sticky notes & loose plugs
    ctx.save(); ctx.translate(148, 122); ctx.rotate(-0.22); inkBox(-26, -24, 52, 48, 6, YELLOW, 3.0, 3, 3); ctx.restore();
    ctx.save(); ctx.translate(344, 128); ctx.rotate(0.18); inkBox(-26, -22, 52, 44, 6, MINT, 3.0, 3, 3); ctx.restore();
    // Confused little builder peeking from bottom of knot
    inkBox(186, 362, 86, 132, 22, BLUE, 3.5, 4, 4);
    drawComicHead(229, 326, 33, 'panic', true);
    // Comic ?! speech bubble
    inkBox(306, 260, 74, 54, 16, PAPER, 3.2, 4, 4);
    ctx.fillStyle = CORAL;
    ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?!', 343, 288);

    // Right: Sleek chunky desk console with ONE glorious big tactile button + happy helper bot
    inkBox(515, 344, 300, 150, 22, PAPER, 3.8, 7, 7);
    // Button socket
    ctx.beginPath(); ctx.ellipse(665, 344, 96, 32, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#CBD5E1'; ctx.fill(); ctx.lineWidth = 3.5; ctx.strokeStyle = INK; ctx.stroke();
    // Chunky bright coral tactile button
    ctx.beginPath();
    ctx.moveTo(592, 338); ctx.lineTo(592, 294);
    ctx.ellipse(665, 294, 73, 25, 0, Math.PI, 0, false);
    ctx.lineTo(738, 338);
    ctx.ellipse(665, 338, 73, 25, 0, 0, Math.PI, false);
    ctx.closePath();
    ctx.fillStyle = CORAL; ctx.fill(); ctx.lineWidth = 3.6; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.ellipse(665, 294, 73, 25, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#FF7B63'; ctx.fill(); ctx.stroke();
    // Crisp white lightning bolt on console front
    ctx.beginPath();
    ctx.moveTo(672, 390); ctx.lineTo(646, 426); ctx.lineTo(668, 426);
    ctx.lineTo(658, 464); ctx.lineTo(690, 420); ctx.lineTo(668, 420);
    ctx.closePath();
    ctx.fillStyle = YELLOW; ctx.fill(); ctx.lineWidth = 3.0; ctx.stroke();

    // Cheerful little helper robot hovering behind console giving thumbs-up energy
    drawCuteRobot(665, 168, 'happy', MINT);
    drawSparkle(544, 152, 16, YELLOW);
    drawSparkle(786, 174, 18, ORANGE);
    drawCheckBadge(792, 276, 22);

  // =========================================================================
  // SCENE 4: 3 AM RINGING ALARM STORM VS PEACEFUL UMBRELLA SHIELD + ZEN DEV
  // =========================================================================
  } else if (sceneName === 'alarm_swarm_vs_zen_sleep') {
    // Left: Swarm of ringing alarm bells & red badges hovering over a wide-eyed dev
    drawAlarmBell(148, 126, -0.32, CORAL);
    drawAlarmBell(248, 92, 0.18, YELLOW);
    drawAlarmBell(342, 134, 0.28, ORANGE);
    drawAlarmBell(124, 224, -0.22, YELLOW);
    drawAlarmBell(356, 232, 0.24, CORAL);
    // Red notification badge pill "99+"
    inkBox(212, 168, 84, 42, 20, CORAL, 3.2, 4, 4);
    ctx.fillStyle = PAPER;
    ctx.font = '800 22px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('99+', 254, 190);

    // Wide-eyed stressed dev clutching oversized coffee mug
    inkBox(188, 356, 114, 138, 28, BLUE, 3.6, 5, 5);
    drawComicHead(245, 304, 38, 'panic', true);
    drawCoffeeMug(324, 388, 1.1);
    drawSweatDrop(176, 278, -0.5);

    // Right: Crisp mint/cobalt comic umbrella deflecting chaos while calm dev sips coffee
    ctx.save();
    ctx.translate(662, 260);
    // Umbrella pole
    ctx.beginPath(); ctx.moveTo(0, -108); ctx.lineTo(0, 126);
    ctx.lineWidth = 5.5; ctx.strokeStyle = INK; ctx.stroke();
    // Umbrella canopy
    ctx.beginPath();
    ctx.arc(0, -14, 146, Math.PI, 0, false);
    ctx.quadraticCurveTo(96, -34, 48, -14);
    ctx.quadraticCurveTo(0, -34, -48, -14);
    ctx.quadraticCurveTo(-96, -34, -146, -14);
    ctx.closePath();
    ctx.fillStyle = BLUE; ctx.fill(); ctx.lineWidth = 3.8; ctx.stroke();
    // Yellow middle stripe on umbrella
    ctx.beginPath();
    ctx.moveTo(0, -160);
    ctx.quadraticCurveTo(42, -90, 48, -14);
    ctx.quadraticCurveTo(0, -34, -48, -14);
    ctx.quadraticCurveTo(-42, -90, 0, -160);
    ctx.fillStyle = YELLOW; ctx.fill(); ctx.stroke();
    // Bouncing deflected harmless green checkmarks above canopy!
    drawCheckBadge(-82, -164, 18);
    drawCheckBadge(74, -158, 20);
    drawSparkle(4, -192, 15, MINT);
    ctx.restore();

    // Zen smiling dev calmly chilling under umbrella
    inkBox(592, 354, 114, 140, 28, ORANGE, 3.6, 5, 5);
    drawComicHead(649, 302, 36, 'zen', false);
    drawCoffeeMug(732, 412, 0.95);
    // Floating peaceful Zz
    ctx.fillStyle = INK;
    ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('z', 728, 276);
    ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillText('Z', 750, 250);

  // =========================================================================
  // SCENE 5: GIANT AGENCY BINDER STACK + SNAIL VS SHIPPED WEB & MOBILE ROCKET
  // =========================================================================
  } else if (sceneName === 'agency_deck_vs_live_app') {
    // Left: Comical towering stack of heavy agency slide decks + tiny snail crawling past!
    const decks = [
      { x: 140, y: 422, w: 196, h: 48, rot: -0.02, fill: SKY },
      { x: 152, y: 374, w: 184, h: 48, rot: 0.03,  fill: PAPER },
      { x: 136, y: 326, w: 204, h: 48, rot: -0.04, fill: LILAC },
      { x: 156, y: 278, w: 178, h: 48, rot: 0.04,  fill: YELLOW },
      { x: 144, y: 230, w: 190, h: 48, rot: -0.05, fill: ORANGE },
      { x: 162, y: 182, w: 166, h: 48, rot: 0.06,  fill: PAPER },
      { x: 150, y: 134, w: 174, h: 48, rot: -0.07, fill: CORAL },
    ];
    decks.forEach((d) => {
      ctx.save();
      ctx.translate(d.x + d.w / 2, d.y + d.h / 2);
      ctx.rotate(d.rot);
      inkBox(-d.w / 2, -d.h / 2, d.w, d.h, 8, d.fill, 3.4, 4, 4);
      // Spine lines
      ctx.beginPath(); ctx.moveTo(-d.w * 0.3, -8); ctx.lineTo(d.w * 0.25, -8);
      ctx.moveTo(-d.w * 0.3, 6); ctx.lineTo(d.w * 0.1, 6);
      ctx.lineWidth = 2.6; ctx.strokeStyle = INK; ctx.stroke();
      ctx.restore();
    });
    // Cute slow comic snail near base
    ctx.save();
    ctx.translate(362, 476);
    ctx.beginPath(); ctx.ellipse(0, 8, 36, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = MINT; ctx.fill(); ctx.lineWidth = 3.2; ctx.strokeStyle = INK; ctx.stroke();
    ctx.beginPath(); ctx.arc(-6, -8, 22, 0, Math.PI * 2);
    ctx.fillStyle = ORANGE; ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(-6, -8, 10, 0, Math.PI * 1.6); ctx.stroke();
    // Little eye stalks
    ctx.beginPath(); ctx.moveTo(26, 2); ctx.lineTo(34, -14); ctx.moveTo(20, 2); ctx.lineTo(24, -14); ctx.stroke();
    ctx.restore();

    // Right: Crisp shipped Web App + Mobile App popping out with rocket speed lines & sparkles!
    // Speed swoosh lines
    ctx.strokeStyle = INK; ctx.lineWidth = 3.0;
    [[506, 420, 560, 380], [520, 456, 578, 412], [776, 434, 824, 396]].forEach(([x1, y1, x2, y2]) => {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    });
    // Gleaming Web Browser Window
    ctx.save();
    ctx.translate(642, 260);
    ctx.rotate(-0.04);
    inkBox(-142, -118, 284, 214, 18, PAPER, 3.8, 7, 7);
    inkBox(-142, -118, 284, 38, 14, BLUE, 3.5, 0, 0);
    [CORAL, YELLOW, MINT].forEach((c, idx) => {
      ctx.beginPath(); ctx.arc(-116 + idx * 18, -99, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = c; ctx.fill(); ctx.lineWidth = 2.2; ctx.stroke();
    });
    // Clean app widgets inside
    inkBox(-118, -60, 118, 66, 10, MINT, 3.0, 3, 3);
    inkBox(16, -60, 102, 66, 10, YELLOW, 3.0, 3, 3);
    inkBox(-118, 22, 236, 52, 10, SKY, 3.0, 3, 3);
    ctx.restore();
    // Sleek Mobile Phone overlapping bottom-right
    ctx.save();
    ctx.translate(768, 356);
    ctx.rotate(0.06);
    inkBox(-54, -92, 108, 184, 20, '#161616', 3.6, 6, 6);
    inkBox(-44, -78, 88, 152, 12, PAPER, 2.8, 0, 0);
    inkBox(-32, -62, 64, 42, 8, ORANGE, 2.6, 0, 0);
    inkBox(-32, -8, 64, 62, 8, MINT, 2.6, 0, 0);
    ctx.restore();
    drawCheckBadge(518, 144, 24);
    drawSparkle(786, 134, 20, YELLOW);
    drawSparkle(538, 376, 15, CORAL);

  // =========================================================================
  // SCENE 6: HYPERACTIVE JUGGLING ROGUE ROBOT VS CALM GUIDED CO-PILOT BOT
  // =========================================================================
  } else {
    // Left: Over-eager dizzy robot juggling coins, paper planes & sparks in chaos!
    drawCuteRobot(244, 344, 'chaos', CORAL);
    // Juggling arms flailing up
    ctx.lineWidth = 10; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.moveTo(204, 368); ctx.quadraticCurveTo(148, 332, 154, 266); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(284, 368); ctx.quadraticCurveTo(342, 332, 334, 266); ctx.stroke();
    // Flying juggled chaos objects overhead
    ctx.setLineDash([6, 8]); ctx.lineWidth = 2.6; ctx.strokeStyle = INK;
    ctx.beginPath(); ctx.arc(244, 228, 108, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.setLineDash([]);
    // Flying dollar coin
    ctx.beginPath(); ctx.arc(160, 156, 22, 0, Math.PI * 2);
    ctx.fillStyle = YELLOW; ctx.fill(); ctx.lineWidth = 3.2; ctx.stroke();
    ctx.fillStyle = INK; ctx.font = '800 22px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('$', 160, 157);
    // Flying tilted invoice card
    ctx.save(); ctx.translate(248, 114); ctx.rotate(0.2); inkBox(-28, -22, 56, 44, 7, PAPER, 3.0, 3, 3); ctx.restore();
    // Flying alarm bell
    drawAlarmBell(336, 158, 0.3, ORANGE);
    drawSweatDrop(134, 314, -0.6);

    // Right: Calm happy co-pilot robot + smiling human engineer checking off a clean rail!
    drawCuteRobot(602, 344, 'happy', MINT);
    // Clean glowing checklist card floating right beside the guided bot
    inkBox(672, 162, 146, 206, 16, PAPER, 3.6, 6, 6);
    inkBox(672, 162, 146, 38, 12, BLUE, 3.4, 0, 0);
    [228, 276, 324].forEach((ry) => {
      drawCheckBadge(704, ry, 14);
      ctx.beginPath(); ctx.moveTo(730, ry - 4); ctx.lineTo(792, ry - 4);
      ctx.moveTo(730, ry + 7); ctx.lineTo(776, ry + 7);
      ctx.lineWidth = 3.0; ctx.strokeStyle = INK; ctx.stroke();
    });
    drawSparkle(566, 152, 18, YELLOW);
    drawSparkle(806, 118, 15, ORANGE);
    drawCoffeeMug(518, 456, 0.9);
  }

  ctx.restore();
}
`;

function buildPosterHtml(spec, plat) {
  const mode = resolveThemeMode(spec);
  const theme = ZINE_PALETTES[mode];
  const fJakarta = b64File(path.join(ASSETS_DIR, 'PlusJakartaSans.woff2'));
  const fMono = b64File(path.join(ASSETS_DIR, 'IBMPlexMono.woff2'));
  const fPlayBI = b64File(path.join(ASSETS_DIR, 'PlayfairDisplay-BoldItalic.woff2'));

  const isPortrait = plat.layout === 'portrait';
  const isSquare = plat.layout === 'square';
  const isLandscape = plat.layout === 'landscape32' || plat.layout === 'landscape169';
  const isWide = plat.layout === 'landscape169';

  const zineTag = String(spec.zine_tag || spec.before_badge || 'OLVEN TECH ZINE').trim().toUpperCase().slice(0, 28);
  const headline = String(spec.poster_headline || spec.headline || "You don't need 11 SaaS\napps in a trench coat.").trim();
  const accentWord = String(spec.poster_accent_word || '').trim();
  const subline = String(spec.poster_subline || '').trim();
  const pillLeft = String(spec.comic_pill_left || spec.before_badge || 'OLD CHAOS').trim().toUpperCase().slice(0, 28);
  const pillRight = String(spec.comic_pill_right || '1 CLEAN AI APP').trim().toUpperCase().slice(0, 26);
  const bottomPunch = String(spec.bottom_punch || 'Custom AI & software, minus the circus.').trim();
  const pillar = spec.content_pillar || 'P1_MARKET_STORY';
  const footerRight = pillar === 'P3_DIRECT_OFFER' ? 'contact@olventech.com' : 'olventech.com';
  const comicScene = spec.comic_scene || 'saas_tower_vs_chill';

  // Auto-size headline safely based on longest line character count
  const lines = headline.split('\n');
  const maxChars = Math.max(...lines.map((l) => l.trim().length), 14);
  let headSize = isPortrait ? 80 : isSquare ? 68 : isWide ? 82 : 74;
  if (maxChars > 24) headSize = Math.round(headSize * 0.85);
  else if (maxChars > 20) headSize = Math.round(headSize * 0.93);

  const logoH = isPortrait ? 24 : isSquare ? 24 : 26;
  const logoSvg = buildLogoSvg(logoH, theme.logoInk, theme.logoCut);

  let heroArtUri = '';
  if (spec.hero_art_path && fs.existsSync(spec.hero_art_path)) {
    const ext = path.extname(spec.hero_art_path).toLowerCase();
    const mime = ext === '.jpg' || ext === '.jpeg' ? 'image/jpeg' : 'image/png';
    heroArtUri = `data:${mime};base64,${b64File(spec.hero_art_path)}`;
  }

  // Subtle organic risograph paper grain overlay
  const grainSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="180" height="180"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" stitchTiles="stitch"/></filter><rect width="180" height="180" filter="url(#n)" opacity="${theme.isDark ? '0.045' : '0.032'}"/></svg>`;
  const grainUri = 'data:image/svg+xml;base64,' + Buffer.from(grainSvg).toString('utf8').toString('base64');

  const padX = isPortrait ? 66 : isSquare ? 68 : isWide ? 80 : 68;
  const padY = isPortrait ? 52 : isSquare ? 48 : 54;
  const panelShadow = theme.isDark ? `7px 7px 0 ${theme.shadowColor}` : `7px 7px 0 #161616`;
  const panelBorder = theme.isDark ? `3px solid #FFE36E` : `2.8px solid #161616`;

  const stageMarkup = `
    <div class="pills-row">
      <div class="comic-pill pill-left">${esc(pillLeft)}</div>
      <div class="comic-pill pill-right">${esc(pillRight)}</div>
    </div>
    <div class="art-frame ${(!heroArtUri && theme.usePanelOnProcedural) ? 'is-panel' : ''}" id="artFrame">
      ${heroArtUri
        ? `<img id="heroArt" src="${heroArtUri}" alt="" />`
        : `<canvas id="comicCanvas"></canvas>`}
    </div>
  `;

  const bodyContent = isLandscape
    ? `
      <div class="spread">
        <div class="spread-left">
          <div class="zine-tag">${esc(zineTag)}</div>
          <div class="spread-left-center">
            <h1 class="headline">${formatHeadline(headline, accentWord, theme.accent)}</h1>
            ${subline ? `<p class="subline">${esc(subline)}</p>` : ''}
          </div>
          <div class="footer-rule"></div>
          <div class="footer-punch">${formatBottomPunch(bottomPunch, theme.bottomAccent)}</div>
        </div>
        <div class="spread-right">
          <div class="right-top">${logoSvg}</div>
          <div class="stage-col">${stageMarkup}</div>
          <div class="right-bottom">
            <div class="footer-rule"></div>
            <div class="footer-domain">${esc(footerRight)}</div>
          </div>
        </div>
      </div>
    `
    : `
      <div class="poster-col">
        <div class="top-bar">
          <div class="zine-tag">${esc(zineTag)}</div>
          <div class="logo-wrap">${logoSvg}</div>
        </div>
        <div class="hero-copy">
          <h1 class="headline">${formatHeadline(headline, accentWord, theme.accent)}</h1>
          ${subline ? `<p class="subline">${esc(subline)}</p>` : ''}
        </div>
        <div class="stage-col">${stageMarkup}</div>
        <div class="footer-wrap">
          <div class="footer-rule"></div>
          <div class="footer-row">
            <div class="footer-punch">${formatBottomPunch(bottomPunch, theme.bottomAccent)}</div>
            <div class="footer-domain">${esc(footerRight)}</div>
          </div>
        </div>
      </div>
    `;

  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
  @font-face { font-family: 'Plus Jakarta Sans'; src: url(data:font/woff2;base64,${fJakarta}) format('woff2'); font-weight: 400 800; }
  @font-face { font-family: 'IBM Plex Mono'; src: url(data:font/woff2;base64,${fMono}) format('woff2'); font-weight: 500 700; }
  @font-face { font-family: 'Playfair Display'; src: url(data:font/woff2;base64,${fPlayBI}) format('woff2'); font-weight: 700; font-style: italic; }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${plat.width}px; height: ${plat.height}px; overflow: hidden;
    background: ${theme.bg}; color: ${theme.ink}; position: relative;
    font-family: 'Plus Jakarta Sans', sans-serif;
    -webkit-font-smoothing: antialiased; text-rendering: geometricPrecision;
  }
  .grain {
    position: absolute; inset: 0; background-image: url("${grainUri}");
    background-repeat: repeat; pointer-events: none; z-index: 20;
  }

  /* Portrait & Square Editorial Zine Stack */
  .poster-col {
    position: relative; z-index: 5; width: 100%; height: 100%;
    padding: ${padY}px ${padX}px ${Math.round(padY * 0.85)}px;
    display: flex; flex-direction: column;
  }
  .top-bar {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: ${isPortrait ? 30 : 22}px;
  }
  .zine-tag {
    display: inline-block; width: fit-content;
    background: ${theme.tagBg}; color: ${theme.tagInk};
    border: 2.5px solid #161616;
    box-shadow: 4px 4px 0 ${theme.isDark ? '#FFE36E' : '#161616'};
    border-radius: 10px;
    padding: ${isPortrait ? '9px 18px' : '8px 16px'};
    font-family: 'IBM Plex Mono', monospace; font-weight: 700;
    font-size: ${isPortrait ? 17 : 16}px; letter-spacing: 0.08em;
    transform: rotate(-0.8deg);
  }
  .hero-copy {
    margin-bottom: ${isPortrait ? 28 : 20}px;
  }
  .headline {
    font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 800;
    font-size: ${headSize}px; line-height: 1.05; letter-spacing: -0.036em;
    color: ${theme.ink}; margin-bottom: ${isPortrait ? 18 : 14}px;
  }
  .subline {
    font-size: ${isPortrait ? 26 : isSquare ? 23 : 27}px;
    line-height: 1.40; font-weight: 500; color: ${theme.subInk};
    max-width: ${isLandscape ? '96%' : '92%'};
  }
  .stage-col {
    flex: 1; min-height: 0; display: flex; flex-direction: column;
    justify-content: center; gap: ${isPortrait ? 18 : 14}px;
    padding: ${isPortrait ? '10px 0 22px' : '4px 0 14px'};
  }
  .pills-row {
    display: flex; align-items: center; justify-content: space-between;
    padding: 0 ${isLandscape ? 8 : 24}px; z-index: 6;
  }
  .comic-pill {
    font-family: 'IBM Plex Mono', monospace; font-weight: 700;
    font-size: ${isPortrait ? 16 : isSquare ? 15 : 16}px;
    letter-spacing: 0.05em; color: ${theme.pillInk};
    border: 2.3px solid #161616;
    box-shadow: 3.5px 3.5px 0 ${theme.isDark ? '#FFE36E' : '#161616'};
    border-radius: 10px; padding: 8px 16px; white-space: nowrap;
  }
  .pill-left { background: ${theme.pillLeftBg}; transform: rotate(-1.5deg); }
  .pill-right { background: ${theme.pillRightBg}; transform: rotate(1.4deg); }

  .art-frame {
    flex: 1; min-height: 0; width: 100%; position: relative;
    display: flex; align-items: center; justify-content: center;
    overflow: hidden; border-radius: 18px;
  }
  .art-frame.is-panel {
    background: ${theme.panelBg};
    border: ${panelBorder};
    box-shadow: ${panelShadow};
    padding: 14px;
  }
  .art-frame canvas {
    width: 100%; height: 100%; display: block;
  }
  .art-frame img {
    max-width: 100%; max-height: 100%; width: 100%; height: 100%;
    object-fit: contain; display: block; border-radius: 10px;
  }
  .art-frame.seamless-art img {
    -webkit-mask-image: radial-gradient(ellipse 94% 94% at 50% 50%, #000 82%, transparent 100%);
    mask-image: radial-gradient(ellipse 94% 94% at 50% 50%, #000 82%, transparent 100%);
  }

  .footer-wrap { margin-top: auto; }
  .footer-rule { width: 100%; height: 1.5px; background: ${theme.ruleColor}; margin-bottom: 18px; }
  .footer-row { display: flex; align-items: baseline; justify-content: space-between; gap: 20px; }
  .footer-punch {
    font-size: ${isPortrait ? 24 : isSquare ? 22 : 24}px; font-weight: 800;
    letter-spacing: -0.02em; color: ${theme.ink};
  }
  .footer-domain {
    font-family: 'IBM Plex Mono', monospace; font-weight: 600;
    font-size: ${isPortrait ? 18 : 17}px; color: ${theme.subInk};
    white-space: nowrap;
  }

  /* 2-Column Editorial Magazine Spread for Facebook (3:2) & X (16:9) */
  .spread {
    position: relative; z-index: 5; width: 100%; height: 100%;
    padding: ${padY}px ${padX}px ${Math.round(padY * 0.85)}px;
    display: grid; grid-template-columns: ${isWide ? '46% 54%' : '45% 55%'}; gap: 48px;
  }
  .spread-left {
    display: flex; flex-direction: column; justify-content: flex-start;
  }
  .spread-left-center {
    flex: 1; display: flex; flex-direction: column; justify-content: center;
    padding-bottom: 36px;
  }
  .spread-left .headline { margin-bottom: 24px; }
  .spread-right {
    display: flex; flex-direction: column; min-height: 0;
  }
  .right-top {
    display: flex; justify-content: flex-end; align-items: center; margin-bottom: 18px;
  }
  .right-bottom { margin-top: 12px; }
  .right-bottom .footer-domain { text-align: right; }
</style>
</head>
<body>
  ${bodyContent}
  <div class="grain"></div>
  <script>
    ${COMIC_ART_SCRIPT}
    document.fonts.ready.then(() => {
      const hasHero = ${JSON.stringify(Boolean(heroArtUri))};
      const bgRgb = ${JSON.stringify(theme.bgRgb)};
      const isDark = ${JSON.stringify(theme.isDark)};
      if (hasHero) {
        const img = document.getElementById('heroArt');
        const frame = document.getElementById('artFrame');
        const finalizeHero = () => {
          try {
            // Inspect corner color & auto-trim excessive solid paper margin from generated spot art!
            const sw = Math.min(320, img.naturalWidth || 320);
            const sh = Math.min(320, img.naturalHeight || 320);
            const probe = document.createElement('canvas');
            probe.width = sw; probe.height = sh;
            const pctx = probe.getContext('2d');
            pctx.drawImage(img, 0, 0, sw, sh);
            const data = pctx.getImageData(0, 0, sw, sh).data;
            const br = data[0], bg = data[1], bb = data[2];
            const distBg = (Math.abs(br - bgRgb[0]) + Math.abs(bg - bgRgb[1]) + Math.abs(bb - bgRgb[2])) / 3;
            if (!isDark && distBg <= 22) {
              frame.classList.add('seamless-art');
            } else {
              frame.classList.add('is-panel');
            }
            // Scan tight bounding box of non-background pixels
            let minX = sw, minY = sh, maxX = 0, maxY = 0;
            for (let y = 0; y < sh; y++) {
              for (let x = 0; x < sw; x++) {
                const i = (y * sw + x) * 4;
                const d = (Math.abs(data[i] - br) + Math.abs(data[i + 1] - bg) + Math.abs(data[i + 2] - bb)) / 3;
                if (d > 18) {
                  if (x < minX) minX = x;
                  if (x > maxX) maxX = x;
                  if (y < minY) minY = y;
                  if (y > maxY) maxY = y;
                }
              }
            }
            if (maxX > minX + 20 && maxY > minY + 20) {
              const pad = 0.04;
              const rx0 = Math.max(0, (minX / sw) - pad);
              const ry0 = Math.max(0, (minY / sh) - pad);
              const rx1 = Math.min(1, (maxX / sw) + pad);
              const ry1 = Math.min(1, (maxY / sh) + pad);
              const cropW = Math.round((rx1 - rx0) * img.naturalWidth);
              const cropH = Math.round((ry1 - ry0) * img.naturalHeight);
              const cropCanvas = document.createElement('canvas');
              cropCanvas.width = cropW; cropCanvas.height = cropH;
              cropCanvas.getContext('2d').drawImage(
                img,
                Math.round(rx0 * img.naturalWidth), Math.round(ry0 * img.naturalHeight), cropW, cropH,
                0, 0, cropW, cropH
              );
              img.src = cropCanvas.toDataURL('image/png');
            }
          } catch (e) {
            frame.classList.add('is-panel');
          }
          window.__RENDER_READY__ = true;
        };
        if (img.complete && img.naturalWidth > 0) finalizeHero();
        else { img.onload = finalizeHero; img.onerror = finalizeHero; }
      } else {
        const canvas = document.getElementById('comicCanvas');
        drawEditorialComic(canvas, ${JSON.stringify(comicScene)}, isDark, { halftone: ${JSON.stringify(theme.halftone)} });
        window.__RENDER_READY__ = true;
      }
    });
  </script>
</body>
</html>`;
}

async function main() {
  const specPath = process.argv[2];
  const outDir = process.argv[3];
  const onlyPlat = process.argv[4] || '';
  if (!specPath || !outDir) {
    console.error('Usage: node render_case_study.js <spec.json> <out_dir> [single_platform_name]');
    process.exit(1);
  }
  fs.mkdirSync(outDir, { recursive: true });
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));

  const browser = await chromium.launch({
    executablePath: detectChrome(),
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    const targets = onlyPlat ? PLATFORMS.filter((p) => p.name === onlyPlat) : PLATFORMS;
    for (const plat of targets) {
      const page = await browser.newPage({ viewport: { width: plat.width, height: plat.height }, deviceScaleFactor: 1 });
      await page.setContent(buildPosterHtml(spec, plat), { waitUntil: 'load' });
      await page.waitForFunction(() => window.__RENDER_READY__ === true);
      const outPath = path.join(outDir, plat.name);
      await page.screenshot({ path: outPath, type: 'png' });
      await page.close();
      console.log(`[Olven 7.0 Editorial Comic OK] ${outPath} (${plat.width}x${plat.height})`);
    }
  } finally {
    await browser.close();
  }

  const mode = resolveThemeMode(spec);
  const meta = {
    engine: 'olven-7.0-editorial-comic-zine',
    visual_archetype: mode,
    scene_key: mode,
    comic_scene: spec.comic_scene || 'saas_tower_vs_chill',
    content_pillar: spec.content_pillar || 'P1_MARKET_STORY',
    art_engine: spec.art_engine || (spec.hero_art_path ? 'gemini-comic-art' : 'procedural-zine-comic'),
    poster_headline: spec.poster_headline || spec.headline,
  };
  fs.writeFileSync(path.join(outDir, 'visual-metadata.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');
}

main().catch((err) => { console.error(err); process.exit(1); });
