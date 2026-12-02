#!/usr/bin/env node
/**
 * Olven Tech 10.3 — Pure Monochrome Swiss-Kinetic Poster Engine
 * Enforces agent.md Constitution:
 *   - 4 Strict Dark <-> Light Monochrome Worlds (guaranteed spatial RGB distance >> 150):
 *       * mono_pure_black    (#000000)
 *       * mono_pure_white    (#FFFFFF)
 *       * mono_obsidian_grid (#111111 with subtle architectural hairline grid)
 *       * mono_arch_gray     (#F2F2F2)
 *   - Surgical Primary Accents ONLY: Signal Red (#FF2424), Electric Blue (#0057FF), Signal Green (#00C853).
 *   - 6 Universally Recognizable Iconic Visual Templates (<1.0s comprehension, ZERO text walls, ZERO AI slop):
 *       chat_stopwatch | spinner_bolt | moon_bookings | missed_call | demo_crack | five_steps
 *   - Renders all 4 Make.com platform formats:
 *       instagram.png (1080x1350), linkedin.png (1200x1200), facebook.png (1620x1080), x.png (1920x1080)
 */
const fs = require('fs');
const path = require('path');

let chromium;
try { ({ chromium } = require('playwright')); } catch {
  const localCore = path.join(__dirname, 'node_modules/playwright-core');
  ({ chromium } = require(fs.existsSync(localCore) ? localCore : '/home/antigravity/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core'));
}

const ASSETS_DIR = path.join(__dirname, 'assets');
const b64 = (fp) => fs.readFileSync(fp).toString('base64');
const F_JAKARTA = b64(path.join(ASSETS_DIR, 'PlusJakartaSans.woff2'));
const F_MONO = b64(path.join(ASSETS_DIR, 'IBMPlexMono.woff2'));
const LOGO_WHITE_ON_BLACK = 'data:image/png;base64,' + b64(path.join(ASSETS_DIR, 'logo_white_on_black.png'));
const LOGO_BLACK_ON_WHITE = 'data:image/png;base64,' + b64(path.join(ASSETS_DIR, 'logo_black_on_white.png'));

const PLATFORMS = [
  { name: 'instagram.png', width: 1080, height: 1350, isWide: false },
  { name: 'linkedin.png',  width: 1200, height: 1200, isWide: false },
  { name: 'facebook.png',  width: 1620, height: 1080, isWide: true },
  { name: 'x.png',         width: 1920, height: 1080, isWide: true },
];

const PALETTES = {
  mono_pure_black: {
    isDark: true, bg: '#000000', fg: '#FFFFFF', dim: '#787878', muted: '#555555',
    surface: '#0D0D0D', border: '#1E1E1E', ring: '#2B2B2B', ringOuter: '#1A1A1A', gridLine: null,
    logo: LOGO_WHITE_ON_BLACK, blend: 'normal',
  },
  mono_pure_white: {
    isDark: false, bg: '#FFFFFF', fg: '#000000', dim: '#868686', muted: '#777777',
    surface: '#F7F7F7', border: '#E5E5E5', ring: '#DCDCDC', ringOuter: '#EFEFEF', gridLine: null,
    logo: LOGO_BLACK_ON_WHITE, blend: 'normal',
  },
  mono_obsidian_grid: {
    isDark: true, bg: '#111111', fg: '#FFFFFF', dim: '#848484', muted: '#666666',
    surface: '#1A1A1A', border: '#272727', ring: '#363636', ringOuter: '#242424', gridLine: '#1B1B1B',
    logo: LOGO_WHITE_ON_BLACK, blend: 'lighten',
  },
  mono_arch_gray: {
    isDark: false, bg: '#F2F2F2', fg: '#000000', dim: '#828282', muted: '#6E6E6E',
    surface: '#FFFFFF', border: '#DCDCDC', ring: '#CCCCCC', ringOuter: '#DFDFDF', gridLine: '#E6E6E6',
    logo: LOGO_BLACK_ON_WHITE, blend: 'multiply',
  },
};

const ACCENT_HEX = {
  red: '#FF2424',
  blue: '#0057FF',
  green: '#00C853',
};

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function highlightAccent(line, accentWord, accentHex) {
  const safe = esc(line);
  if (!accentWord) return safe;
  const safeWord = esc(accentWord);
  const idx = safe.toLowerCase().indexOf(safeWord.toLowerCase());
  if (idx === -1) return safe;
  return (
    safe.slice(0, idx) +
    `<span style="color:${accentHex};">${safe.slice(idx, idx + safeWord.length)}</span>` +
    safe.slice(idx + safeWord.length)
  );
}

// ============================================================================
// 6 RECOGNIZABLE ICONIC VISUAL TEMPLATES (Monochrome + Surgical Red/Blue/Green)
// ============================================================================
function renderSceneSvg(scene, data, p) {
  const d = data || {};
  const fg = p.fg;
  const dim = p.dim;
  const border = p.border;
  const surf = p.surface;

  if (scene === 'spinner_bolt') {
    const lt = esc(d.left_top || 'LOAD TIME: 3.0s');
    const lb = esc(d.left_big || '-53%');
    const ls = esc(d.left_sub || 'USERS LEAVE');
    const lp = esc(d.left_pill || 'STALLED');
    const rt = esc(d.right_top || 'LOAD TIME: 0.4s');
    const rp = esc(d.right_pill || 'INSTANT');
    const track = p.isDark ? '#242424' : '#E8E8E8';
    const boltDisc = p.isDark ? '#FFFFFF' : '#000000';
    return `<svg viewBox="0 0 920 680" width="100%" height="100%">
      <line x1="460" y1="50" x2="460" y2="630" stroke="${border}" stroke-width="1.5"/>
      <text x="225" y="92" fill="${dim}" font-family="IBM Plex Mono" font-size="22" font-weight="600" letter-spacing="3" text-anchor="middle">${lt}</text>
      <g transform="translate(225 325)">
        <circle cx="0" cy="0" r="140" fill="none" stroke="${track}" stroke-width="18"/>
        <path d="M 0 -140 A 140 140 0 1 1 -99 99" fill="none" stroke="#FF2424" stroke-width="18" stroke-linecap="round"/>
        <text x="0" y="-8" fill="#FF2424" font-family="IBM Plex Mono" font-size="64" font-weight="700" text-anchor="middle">${lb}</text>
        <text x="0" y="38" fill="${dim}" font-family="IBM Plex Mono" font-size="21" font-weight="600" letter-spacing="2" text-anchor="middle">${ls}</text>
      </g>
      <rect x="135" y="530" width="180" height="44" rx="22" fill="rgba(255,36,36,0.12)"/>
      <circle cx="164" cy="552" r="6" fill="#FF2424"/>
      <text x="236" y="559" fill="#FF2424" font-family="IBM Plex Mono" font-size="19" font-weight="700" text-anchor="middle">${lp}</text>

      <text x="695" y="92" fill="${fg}" font-family="IBM Plex Mono" font-size="22" font-weight="700" letter-spacing="3" text-anchor="middle">${rt}</text>
      <g transform="translate(695 325)">
        <circle cx="0" cy="0" r="174" fill="none" stroke="${p.ringOuter}" stroke-width="1.8"/>
        <circle cx="0" cy="0" r="140" fill="${boltDisc}"/>
        <polygon points="14,-74 -52,12 2,12 -16,78 54,-10 0,-10" fill="#0057FF"/>
        <circle cx="95" cy="-95" r="18" fill="#00C853" stroke="${p.bg}" stroke-width="5"/>
      </g>
      <rect x="605" y="530" width="180" height="44" rx="22" fill="rgba(0,87,255,0.14)"/>
      <circle cx="634" cy="552" r="6" fill="#0057FF"/>
      <text x="706" y="559" fill="#0057FF" font-family="IBM Plex Mono" font-size="19" font-weight="700" text-anchor="middle">${rp}</text>
    </svg>`;
  }

  if (scene === 'moon_bookings') {
    const clockPill = esc(d.clock_pill || '02:14 AM');
    const coreTag = esc(d.core_tag || '24/7 AI');
    const slots = Array.isArray(d.slots) && d.slots.length === 3 ? d.slots : ['02:14 AM', '03:42 AM', '05:08 AM'];
    const pillBg = p.isDark ? '#FFFFFF' : '#000000';
    const pillFg = p.isDark ? '#000000' : '#FFFFFF';
    const cardBg = p.isDark ? '#181818' : '#FFFFFF';
    const cardHiBg = p.isDark ? '#FFFFFF' : '#000000';
    const cardHiFg = p.isDark ? '#000000' : '#FFFFFF';
    const cardStroke = p.isDark ? '#2B2B2B' : '#DCDCDC';
    return `<svg viewBox="0 0 920 680" width="100%" height="100%">
      <g transform="translate(320 34)">
        <rect x="0" y="0" width="280" height="58" rx="29" fill="${pillBg}"/>
        <path d="M 46 16 A 14 14 0 1 0 60 36 A 11 11 0 1 1 46 16 Z" fill="${pillFg}"/>
        <text x="166" y="37" fill="${pillFg}" font-family="IBM Plex Mono" font-size="25" font-weight="700" text-anchor="middle" letter-spacing="2">${clockPill}</text>
      </g>
      <path d="M 335 360 H 445 V 215 H 510" fill="none" stroke="${p.ring}" stroke-width="3"/>
      <path d="M 335 360 H 510" fill="none" stroke="#0057FF" stroke-width="4.5"/>
      <path d="M 335 360 H 445 V 505 H 510" fill="none" stroke="${p.ring}" stroke-width="3"/>
      <g transform="translate(210 360)">
        <circle cx="0" cy="0" r="168" fill="none" stroke="${p.ringOuter}" stroke-width="1.6"/>
        <circle cx="0" cy="0" r="130" fill="none" stroke="${p.ring}" stroke-width="1.8"/>
        <circle cx="0" cy="0" r="92" fill="#0057FF"/>
        <path d="M 0 -46 Q 8 -8 46 0 Q 8 8 0 46 Q -8 8 -46 0 Q -8 -8 0 -46 Z" fill="#FFFFFF"/>
        <text x="0" y="156" fill="${fg}" font-family="IBM Plex Mono" font-size="21" font-weight="700" letter-spacing="2" text-anchor="middle">${coreTag}</text>
      </g>
      ${slots.map((tm, i) => `
        <g transform="translate(510 ${165 + i * 145})">
          <rect x="0" y="0" width="380" height="100" rx="22" fill="${i === 1 ? cardHiBg : cardBg}" stroke="${i === 1 ? cardHiBg : cardStroke}" stroke-width="2"/>
          <circle cx="54" cy="50" r="24" fill="#00C853"/>
          <polyline points="43,51 51,59 66,42" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
          <text x="102" y="45" fill="${i === 1 ? cardHiFg : fg}" font-family="IBM Plex Mono" font-size="26" font-weight="700">${esc(tm)}</text>
          <text x="102" y="75" fill="${i === 1 ? '#00C853' : dim}" font-family="IBM Plex Mono" font-size="18" font-weight="600" letter-spacing="2">BOOKED</text>
        </g>
      `).join('')}
    </svg>`;
  }

  const fitStat = (s, maxW, maxSz) => Math.min(maxSz, Math.max(26, Math.floor(maxW / (Math.max(1, String(s).length) * 0.62))));

  if (scene === 'demo_crack') {
    const topTag = esc(d.top_tag || '01 · ENGINEERED PRODUCT');
    const topStatStr = String(d.top_stat || '99.9%');
    const botTag = esc(d.bot_tag || '02 · 10-MIN VIBE DEMO');
    const botStatStr = String(d.bot_stat || 'CRASH');
    const topStat = esc(topStatStr);
    const botStat = esc(botStatStr);
    const topSz = fitStat(topStatStr, 225, 58);
    const botSz = fitStat(botStatStr, 225, 48);
    return `<svg viewBox="0 0 920 680" width="100%" height="100%">
      <line x1="20" y1="340" x2="900" y2="340" stroke="${border}" stroke-width="1.5"/>
      <text x="24" y="66" fill="#00C853" font-family="IBM Plex Mono" font-size="22" font-weight="700" letter-spacing="3">${topTag}</text>
      <line x1="48" y1="196" x2="600" y2="196" stroke="${p.ring}" stroke-width="3.5"/>
      <line x1="48" y1="196" x2="395" y2="196" stroke="#0057FF" stroke-width="5.5"/>
      <rect x="148" y="150" width="92" height="92" rx="22" fill="${surf}" stroke="${fg}" stroke-width="3.5"/>
      <circle cx="194" cy="196" r="10" fill="${fg}"/>
      <circle cx="362" cy="196" r="66" fill="rgba(0,87,255,0.12)"/>
      <rect x="316" y="150" width="92" height="92" rx="22" fill="#0057FF"/>
      <path d="M 362 170 Q 367 191 388 196 Q 367 201 362 222 Q 357 201 336 196 Q 357 191 362 170 Z" fill="#FFFFFF"/>
      <g transform="translate(600 196)">
        <circle cx="0" cy="0" r="44" fill="#00C853"/>
        <polyline points="-18,2 -4,16 20,-14" fill="none" stroke="#FFFFFF" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <text x="898" y="214" fill="#00C853" font-family="IBM Plex Mono" font-size="${topSz}" font-weight="700" text-anchor="end">${topStat}</text>

      <text x="24" y="416" fill="${dim}" font-family="IBM Plex Mono" font-size="22" font-weight="600" letter-spacing="3">${botTag}</text>
      <path d="M 48 534 C 145 432, 200 622, 278 504 C 344 412, 268 606, 388 558 C 468 524, 448 442, 536 538" fill="none" stroke="${p.ring}" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M 80 548 C 194 626, 268 442, 382 520 C 446 566, 492 480, 550 534" fill="none" stroke="${fg}" stroke-width="2.5" stroke-dasharray="8 9" stroke-linecap="round" opacity="0.6"/>
      <g transform="translate(600 534)">
        <circle cx="0" cy="0" r="44" fill="rgba(255,36,36,0.12)" stroke="#FF2424" stroke-width="3.5"/>
        <line x1="-16" y1="-16" x2="16" y2="16" stroke="#FF2424" stroke-width="6" stroke-linecap="round"/>
        <line x1="16" y1="-16" x2="-16" y2="16" stroke="#FF2424" stroke-width="6" stroke-linecap="round"/>
      </g>
      <text x="898" y="550" fill="#FF2424" font-family="IBM Plex Mono" font-size="${botSz}" font-weight="700" text-anchor="end">${botStat}</text>
    </svg>`;
  }

  if (scene === 'five_steps') {
    const topTag = esc(d.top_tag || '01 · 1-TAP ENGINEERED FLOW');
    const topStatStr = String(d.top_stat || '3.2×');
    const botTag = esc(d.bot_tag || '02 · BLOATED 5-STEP FLOW');
    const botStatStr = String(d.bot_stat || '-70%');
    const topStat = esc(topStatStr);
    const botStat = esc(botStatStr);
    const topSz = fitStat(topStatStr, 310, 72);
    const botSz = fitStat(botStatStr, 290, 62);
    return `<svg viewBox="0 0 920 680" width="100%" height="100%">
      <line x1="20" y1="340" x2="900" y2="340" stroke="${border}" stroke-width="1.5"/>
      <text x="24" y="66" fill="#00C853" font-family="IBM Plex Mono" font-size="22" font-weight="700" letter-spacing="3">${topTag}</text>
      <circle cx="145" cy="196" r="102" fill="none" stroke="${p.ringOuter}" stroke-width="1.5"/>
      <circle cx="145" cy="196" r="74" fill="none" stroke="${p.ring}" stroke-width="1.8"/>
      <rect x="65" y="142" width="254" height="108" rx="54" fill="${fg}"/>
      <circle cx="122" cy="196" r="24" fill="#00C853"/>
      <polyline points="112,197 119,204 134,188" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="220" y="206" fill="${p.bg}" font-family="IBM Plex Mono" font-size="29" font-weight="700" text-anchor="middle">1 TAP</text>
      <line x1="344" y1="196" x2="545" y2="196" stroke="#00C853" stroke-width="5"/>
      <polyline points="530,182 546,196 530,210" fill="none" stroke="#00C853" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="898" y="216" fill="#00C853" font-family="IBM Plex Mono" font-size="${topSz}" font-weight="700" text-anchor="end">${topStat}</text>

      <text x="24" y="416" fill="${dim}" font-family="IBM Plex Mono" font-size="22" font-weight="600" letter-spacing="3">${botTag}</text>
      ${[0, 1, 2, 3, 4].map((i) => {
        const x = 24 + i * 112;
        const isLast = i === 4;
        return `
          <rect x="${x}" y="486" width="92" height="92" rx="18" fill="${isLast ? 'rgba(255,36,36,0.14)' : surf}" stroke="${isLast ? '#FF2424' : p.ring}" stroke-width="${isLast ? 3.5 : 2.5}"/>
          <text x="${x + 46}" y="542" fill="${isLast ? '#FF2424' : dim}" font-family="IBM Plex Mono" font-size="26" font-weight="700" text-anchor="middle">0${i + 1}</text>
          ${i < 4 ? `<line x1="${x + 95}" y1="532" x2="${x + 109}" y2="532" stroke="${p.ring}" stroke-width="2.5"/>` : ''}
        `;
      }).join('')}
      <text x="898" y="550" fill="#FF2424" font-family="IBM Plex Mono" font-size="${botSz}" font-weight="700" text-anchor="end">${botStat}</text>
    </svg>`;
  }

  // Default & missed_call / chat_stopwatch: Crisp 2-Row Iconic Flow Contrast (Green Win vs Red Loss)
  const isCall = scene === 'missed_call';
  const topTag = esc(d.top_tag || (isCall ? '01 · MISSED CALL + AI TEXT-BACK' : '01 · REPLY UNDER 60 SEC'));
  const topTime = esc(d.top_time || (isCall ? '00:08' : '00:12'));
  const botTag = esc(d.bot_tag || (isCall ? '02 · VOICEMAIL ONLY' : '02 · REPLY AFTER 24 HRS'));
  const botTime = esc(d.bot_time || (isCall ? 'NO REPLY' : '24:00:00'));
  const topStatStr = String(d.top_stat || (isCall ? '74%' : '10×'));
  const botStatStr = String(d.bot_stat || (isCall ? '-85%' : '-90%'));
  const topStat = esc(topStatStr);
  const botStat = esc(botStatStr);
  const topStatSize = topStatStr.length >= 6 ? 46 : (topStatStr.length === 5 ? 54 : (topStatStr.length === 4 ? 62 : 72));
  const botStatSize = botStatStr.length >= 6 ? 44 : (botStatStr.length === 5 ? 52 : (botStatStr.length === 4 ? 58 : 64));
  const fadedStroke = p.isDark ? '#525252' : '#B0B0B0';
  const fadedBar = p.isDark ? '#4A4A4A' : '#BDBDBD';

  return `<svg viewBox="0 0 920 680" width="100%" height="100%">
    <line x1="20" y1="340" x2="900" y2="340" stroke="${border}" stroke-width="1.5"/>
    <text x="24" y="66" fill="#00C853" font-family="IBM Plex Mono" font-size="22" font-weight="700" letter-spacing="3">${topTag}</text>

    <g transform="translate(24 112)">
      <path d="M 28 0 H 192 Q 220 0 220 28 V 112 Q 220 140 192 140 H 62 L 22 172 L 28 140 H 28 Q 0 140 0 112 V 28 Q 0 0 28 0 Z"
        fill="${surf}" stroke="${fg}" stroke-width="4"/>
      <rect x="34" y="42" width="152" height="14" rx="7" fill="${fg}"/>
      <rect x="34" y="74" width="98" height="14" rx="7" fill="${dim}"/>
      <circle cx="212" cy="8" r="14" fill="#00C853"/>
    </g>

    <line x1="280" y1="184" x2="500" y2="184" stroke="#00C853" stroke-width="5"/>
    <polyline points="486,170 502,184 486,198" fill="none" stroke="#00C853" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="390" y="160" fill="${fg}" font-family="IBM Plex Mono" font-size="24" font-weight="700" text-anchor="middle">${topTime}</text>

    <circle cx="602" cy="184" r="94" fill="none" stroke="${p.ringOuter}" stroke-width="1.5"/>
    <circle cx="602" cy="184" r="68" fill="none" stroke="${p.ring}" stroke-width="1.8"/>
    <circle cx="602" cy="184" r="46" fill="#00C853"/>
    <polyline points="582,186 596,200 625,168" fill="none" stroke="#FFFFFF" stroke-width="6.5" stroke-linecap="round" stroke-linejoin="round"/>
    <text x="898" y="202" fill="#00C853" font-family="IBM Plex Mono" font-size="${topStatSize}" font-weight="700" text-anchor="end">${topStat}</text>

    <text x="24" y="416" fill="${dim}" font-family="IBM Plex Mono" font-size="22" font-weight="600" letter-spacing="3">${botTag}</text>

    <g transform="translate(24 462)" opacity="0.6">
      <path d="M 28 0 H 192 Q 220 0 220 28 V 112 Q 220 140 192 140 H 62 L 22 172 L 28 140 H 28 Q 0 140 0 112 V 28 Q 0 0 28 0 Z"
        fill="${surf}" stroke="${fadedStroke}" stroke-width="3.5"/>
      <rect x="34" y="42" width="152" height="14" rx="7" fill="${fadedBar}"/>
      <rect x="34" y="74" width="98" height="14" rx="7" fill="${border}"/>
      <circle cx="212" cy="8" r="14" fill="#FF2424"/>
    </g>

    <line x1="280" y1="534" x2="500" y2="534" stroke="${fadedStroke}" stroke-width="3.5" stroke-dasharray="10 12"/>
    <text x="390" y="510" fill="#FF2424" font-family="IBM Plex Mono" font-size="24" font-weight="700" text-anchor="middle">${botTime}</text>

    <circle cx="602" cy="534" r="46" fill="rgba(255,36,36,0.12)" stroke="#FF2424" stroke-width="3.5"/>
    <line x1="585" y1="517" x2="619" y2="551" stroke="#FF2424" stroke-width="6" stroke-linecap="round"/>
    <line x1="619" y1="517" x2="585" y2="551" stroke="#FF2424" stroke-width="6" stroke-linecap="round"/>
    <text x="898" y="552" fill="#FF2424" font-family="IBM Plex Mono" font-size="${botStatSize}" font-weight="700" text-anchor="end">${botStat}</text>
  </svg>`;
}

function buildHtml(spec, plat) {
  const arch = PALETTES[spec.visual_archetype] ? spec.visual_archetype : 'mono_pure_black';
  const p = PALETTES[arch];
  const scene = spec.icon_scene || 'chat_stopwatch';
  const rawLines = (spec.poster_headline || 'Reply in 60s.\nClose 10× more.').split(/\n/);
  const l1 = spec.poster_line1 || rawLines[0] || 'Reply in 60s.';
  const l2 = spec.poster_line2 || rawLines[1] || 'Close 10× more.';
  const accentHex = ACCENT_HEX[spec.poster_accent_color] || '#00C853';
  const accentWord = spec.poster_accent_word || '';

  const hl1 = highlightAccent(l1, accentWord, accentHex);
  const hl2 = highlightAccent(l2, accentWord, accentHex);
  const isWide = plat.isWide;
  const headSize = isWide ? (plat.width >= 1900 ? 92 : 82) : (plat.height <= 1200 ? 84 : 94);
  const gridCss = p.gridLine
    ? `background-image: linear-gradient(to right, ${p.gridLine} 1px, transparent 1px), linear-gradient(to bottom, ${p.gridLine} 1px, transparent 1px); background-size: 90px 90px;`
    : '';

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: 'Plus Jakarta Sans'; src: url(data:font/woff2;base64,${F_JAKARTA}) format('woff2'); font-weight: 400 800; }
    @font-face { font-family: 'IBM Plex Mono'; src: url(data:font/woff2;base64,${F_MONO}) format('woff2'); font-weight: 400 700; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${plat.width}px; height: ${plat.height}px; overflow: hidden;
      background-color: ${p.bg}; color: ${p.fg}; ${gridCss}
      font-family: 'Plus Jakarta Sans', sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .wrap {
      width: 100%; height: 100%;
      padding: ${isWide ? '64px 80px' : '64px 68px'};
      display: flex; flex-direction: column; justify-content: space-between;
    }
    .body-area {
      flex: 1; min-height: 0;
      display: ${isWide ? 'grid' : 'flex'};
      ${isWide ? 'grid-template-columns: 44% 56%; align-items: center; gap: 40px;' : 'flex-direction: column; justify-content: space-between;'}
    }
    .visual {
      ${isWide ? 'height: 100%;' : 'flex: 1; min-height: 0;'}
      display: flex; align-items: center; justify-content: center;
    }
    .headline {
      font-size: ${headSize}px; font-weight: 800;
      line-height: 1.01; letter-spacing: -0.048em;
    }
    .line-dim { color: ${p.dim}; }
    .foot {
      display: flex; align-items: center; justify-content: space-between;
      padding-top: 24px; border-top: 1px solid ${p.border};
    }
    .logo { height: 36px; width: auto; display: block; mix-blend-mode: ${p.blend}; }
    .url { font-family: 'IBM Plex Mono', monospace; font-size: 16px; color: ${p.muted}; letter-spacing: 0.04em; }
  </style></head><body>
    <div class="wrap">
      <div class="body-area">
        ${isWide ? `<div class="headline">${hl1}<br/><span class="line-dim">${hl2}</span></div>` : ''}
        <div class="visual">${renderSceneSvg(scene, spec.poster_data, p)}</div>
        ${!isWide ? `<div class="headline" style="margin-bottom:12px;">${hl1}<br/><span class="line-dim">${hl2}</span></div>` : ''}
      </div>
      <div class="foot">
        <img class="logo" src="${p.logo}" alt="Olventech"/>
        <div class="url">olventech.com</div>
      </div>
    </div>
  </body></html>`;
}

function detectChrome() {
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

async function main() {
  const specPath = process.argv[2];
  const outDir = process.argv[3];
  if (!specPath || !outDir) {
    console.error('Usage: node render_case_study.js <spec.json> <out_dir>');
    process.exit(1);
  }
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  fs.mkdirSync(outDir, { recursive: true });

  const arch = PALETTES[spec.visual_archetype] ? spec.visual_archetype : 'mono_pure_black';
  const scene = spec.icon_scene || 'chat_stopwatch';

  const browser = await chromium.launch({
    executablePath: detectChrome(),
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    for (const plat of PLATFORMS) {
      const page = await browser.newPage({ viewport: { width: plat.width, height: plat.height }, deviceScaleFactor: 1 });
      await page.setContent(buildHtml(spec, plat), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const outPath = path.join(outDir, plat.name);
      await page.screenshot({ path: outPath, type: 'png' });
      await page.close();
      console.log(`[Olven 10.3 Poster OK] ${outPath} (${plat.width}x${plat.height})`);
    }
  } finally {
    await browser.close();
  }

  const meta = {
    engine: 'olven-10.3-monochrome-directors-cut',
    visual_archetype: arch,
    scene_key: `${arch}::${scene}`,
    icon_scene: scene,
    content_pillar: spec.content_pillar || 'P1_MARKET_STORY',
    topic_slug: spec.topic_slug || '',
    headline: spec.headline || '',
  };
  fs.writeFileSync(path.join(outDir, 'visual-metadata.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');
}

main().catch((e) => { console.error(e); process.exit(1); });
