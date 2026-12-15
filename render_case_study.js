#!/usr/bin/env node
/**
 * Olven Tech 10.4 — Bespoke Per-Post Pure Monochrome Swiss Poster Engine
 * Enforces agent.md Constitution:
 *   - 4 Strict Dark <-> Light Monochrome Worlds (guaranteed spatial RGB distance >> 150):
 *       * mono_pure_black    (#000000)
 *       * mono_pure_white    (#FFFFFF)
 *       * mono_obsidian_grid (#111111 with subtle architectural hairline grid)
 *       * mono_arch_gray     (#F2F2F2)
 *   - Surgical Primary Accents ONLY: Signal Red (#FF2424), Electric Blue (#0057FF), Signal Green (#00C853).
 *   - PRIORITY #1: Topic-bespoke monochrome SVG crafted fresh per post (spec.poster_svg)
 *     audited & auto-centered via live Chromium getBBox() + zero-text-overlap QA.
 *   - 6 Distinct Swiss Editorial Poster Layouts (rotated so consecutive posts NEVER share a skeleton):
 *       editorial_bottom_hero | editorial_top_headline | swiss_split_column |
 *       framed_specimen | metric_monolith | band_contrast
 *   - 10 Distinct Procedural Monochrome Fallback Scenes if LLM art is offline or fails geometry QA.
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

const VALID_LAYOUTS = new Set([
  'editorial_bottom_hero',
  'editorial_top_headline',
  'swiss_split_column',
  'framed_specimen',
  'metric_monolith',
  'band_contrast',
]);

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

function deriveHeroStat(spec) {
  if (spec.hero_stat && String(spec.hero_stat).trim()) return String(spec.hero_stat).trim().slice(0, 10);
  const pd = spec.poster_data || {};
  if (pd.top_stat && String(pd.top_stat).trim()) return String(pd.top_stat).trim().slice(0, 10);
  const rs = spec.reel_script || {};
  if (Array.isArray(rs.proof_rows) && rs.proof_rows[0] && rs.proof_rows[0].val) {
    return String(rs.proof_rows[0].val).trim().slice(0, 10);
  }
  const m = String(spec.poster_headline || spec.headline || '').match(/(\$?\d+(?:\.\d+)?(?:[%×xKkMmBb+]|ms|s|m|h)?)/);
  return m ? m[1] : '10×';
}

function deriveFigureLabel(spec) {
  if (spec.figure_label && String(spec.figure_label).trim()) return String(spec.figure_label).trim().slice(0, 38);
  const seq = Number(spec.seq_index || 1);
  const slug = String(spec.topic_slug || spec.icon_scene || 'SYSTEM').replace(/[-_]+/g, ' ').toUpperCase().split(/\s+/).slice(0, 3).join(' ');
  return `FIG ${String(seq).padStart(2, '0')} · ${slug}`;
}

// ============================================================================
// 10 DISTINCT PROCEDURAL MONOCHROME FALLBACK SCENES (used ONLY if bespoke SVG unavailable)
// ============================================================================
function renderSceneSvg(scene, data, p) {
  const d = data || {};
  const fg = p.fg;
  const dim = p.dim;
  const border = p.border;
  const surf = p.surface;
  const fitStat = (s, maxW, maxSz) => Math.min(maxSz, Math.max(26, Math.floor(maxW / (Math.max(1, String(s).length) * 0.62))));

  if (scene === 'cache_decay') {
    const winVal = esc(d.top_stat || '$0.04');
    const lossVal = esc(d.bot_stat || '$1.05');
    const winLbl = esc((d.top_tag || 'WARM CACHE').replace(/^0\d\s*[·.-]\s*/i, '').slice(0, 18));
    const lossLbl = esc((d.bot_tag || 'COLD REBUILD').replace(/^0\d\s*[·.-]\s*/i, '').slice(0, 18));
    return `<svg viewBox="0 0 920 680" width="100%" height="100%">
      <rect x="64" y="88" width="792" height="470" rx="28" fill="${surf}" stroke="${border}" stroke-width="2"/>
      <line x1="120" y1="168" x2="800" y2="168" stroke="${border}" stroke-width="1.2" stroke-dasharray="6 8"/>
      <line x1="120" y1="296" x2="800" y2="296" stroke="${border}" stroke-width="1.2" stroke-dasharray="6 8"/>
      <line x1="120" y1="424" x2="800" y2="424" stroke="${border}" stroke-width="1.2" stroke-dasharray="6 8"/>
      <line x1="120" y1="490" x2="800" y2="490" stroke="${p.ring}" stroke-width="2.5"/>
      <line x1="120" y1="140" x2="120" y2="490" stroke="${p.ring}" stroke-width="2.5"/>
      <path d="M 120 436 L 340 436 L 385 430 L 420 218 L 620 184 L 780 176" fill="none" stroke="#FF2424" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 120 448 L 780 442" fill="none" stroke="#00C853" stroke-width="5.5" stroke-linecap="round"/>
      <line x1="398" y1="142" x2="398" y2="490" stroke="${fg}" stroke-width="2" stroke-dasharray="8 7"/>
      <rect x="312" y="106" width="172" height="36" rx="18" fill="${fg}"/>
      <text x="398" y="130" fill="${p.bg}" font-family="IBM Plex Mono" font-size="18" font-weight="700" text-anchor="middle">TTL CLIFF</text>
      <circle cx="780" cy="176" r="14" fill="#FF2424"/>
      <circle cx="780" cy="176" r="32" fill="rgba(255,36,36,0.16)"/>
      <text x="760" y="150" fill="#FF2424" font-family="IBM Plex Mono" font-size="38" font-weight="700" text-anchor="end">${lossVal}</text>
      <text x="760" y="224" fill="${dim}" font-family="IBM Plex Mono" font-size="18" font-weight="600" text-anchor="end">${lossLbl}</text>
      <circle cx="780" cy="442" r="14" fill="#00C853"/>
      <circle cx="780" cy="442" r="30" fill="rgba(0,200,83,0.18)"/>
      <text x="760" y="422" fill="#00C853" font-family="IBM Plex Mono" font-size="38" font-weight="700" text-anchor="end">${winVal}</text>
      <text x="760" y="476" fill="${dim}" font-family="IBM Plex Mono" font-size="18" font-weight="600" text-anchor="end">${winLbl}</text>
      <text x="120" y="532" fill="${dim}" font-family="IBM Plex Mono" font-size="18" font-weight="600">00:00</text>
      <text x="460" y="532" fill="${dim}" font-family="IBM Plex Mono" font-size="18" font-weight="600" text-anchor="middle">ELAPSED TIME</text>
      <text x="800" y="532" fill="${dim}" font-family="IBM Plex Mono" font-size="18" font-weight="600" text-anchor="end">30:00</text>
    </svg>`;
  }

  if (scene === 'shield_lattice') {
    const winVal = esc(d.top_stat || '99.9%');
    const rawLbl = (d.top_tag || 'VERIFIED SHIELD').replace(/^0\d\s*[·.-]\s*/i, '').trim().slice(0, 24).trim();
    const badgeRaw = `${rawLbl} · ${String(d.top_stat || '99.9%').trim().slice(0, 8)}`;
    const badgeText = esc(badgeRaw);
    const fontSz = badgeRaw.length > 22 ? 20 : 23;
    const pillW = Math.min(760, Math.max(280, Math.round(badgeRaw.length * fontSz * 0.64 + 64)));
    const pillX = Math.round(460 - pillW / 2);
    return `<svg viewBox="0 0 920 680" width="100%" height="100%">
      <circle cx="460" cy="326" r="246" fill="none" stroke="${p.ringOuter}" stroke-width="1.8"/>
      <circle cx="460" cy="326" r="192" fill="none" stroke="${p.ring}" stroke-width="2" stroke-dasharray="10 10"/>
      <polygon points="460,110 630,206 630,414 460,538 290,414 290,206" fill="${surf}" stroke="${fg}" stroke-width="4"/>
      <polygon points="460,156 586,228 586,388 460,482 334,388 334,228" fill="none" stroke="#0057FF" stroke-width="3"/>
      <line x1="460" y1="156" x2="460" y2="482" stroke="${border}" stroke-width="1.8"/>
      <line x1="334" y1="228" x2="586" y2="388" stroke="${border}" stroke-width="1.8"/>
      <line x1="586" y1="228" x2="334" y2="388" stroke="${border}" stroke-width="1.8"/>
      <circle cx="460" cy="318" r="56" fill="#00C853"/>
      <polyline points="434,320 452,338 488,298" fill="none" stroke="#FFFFFF" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="290" cy="206" r="10" fill="#0057FF"/>
      <circle cx="630" cy="206" r="10" fill="#0057FF"/>
      <circle cx="290" cy="414" r="10" fill="${fg}"/>
      <circle cx="630" cy="414" r="10" fill="${fg}"/>
      <rect x="${pillX}" y="574" width="${pillW}" height="52" rx="26" fill="${fg}"/>
      <text x="460" y="608" fill="${p.bg}" font-family="IBM Plex Mono" font-size="${fontSz}" font-weight="700" text-anchor="middle">${badgeText}</text>
    </svg>`;
  }

  if (scene === 'waveform_pulse') {
    const winVal = esc(d.top_stat || '0.4s');
    const lossVal = esc(d.bot_stat || 'SPIKE');
    return `<svg viewBox="0 0 920 680" width="100%" height="100%">
      <rect x="64" y="80" width="792" height="500" rx="28" fill="${surf}" stroke="${border}" stroke-width="2"/>
      <line x1="112" y1="220" x2="808" y2="220" stroke="${border}" stroke-width="1.5" stroke-dasharray="6 8"/>
      <line x1="112" y1="430" x2="808" y2="430" stroke="${border}" stroke-width="1.5" stroke-dasharray="6 8"/>
      <path d="M 112 220 L 210 220 L 245 140 L 278 292 L 315 118 L 352 298 L 392 150 L 430 220 L 490 220" fill="none" stroke="#FF2424" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M 490 220 C 540 220, 560 430, 620 430 L 808 430" fill="none" stroke="#0057FF" stroke-width="4" stroke-dasharray="8 8"/>
      <path d="M 112 430 L 620 430 L 650 402 L 680 430 L 808 430" fill="none" stroke="#00C853" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
      <line x1="490" y1="108" x2="490" y2="548" stroke="${fg}" stroke-width="2.5" stroke-dasharray="8 8"/>
      <circle cx="315" cy="118" r="10" fill="#FF2424"/>
      <circle cx="776" cy="430" r="14" fill="#00C853"/>
      <circle cx="776" cy="430" r="30" fill="rgba(0,200,83,0.18)"/>
      <text x="116" y="138" fill="#FF2424" font-family="IBM Plex Mono" font-size="22" font-weight="700">RAW NOISE · ${lossVal}</text>
      <text x="802" y="388" fill="#00C853" font-family="IBM Plex Mono" font-size="34" font-weight="700" text-anchor="end">${winVal}</text>
      <text x="802" y="486" fill="${dim}" font-family="IBM Plex Mono" font-size="19" font-weight="700" text-anchor="end">CLEAN SIGNAL LOCKED</text>
      <rect x="380" y="514" width="220" height="40" rx="20" fill="${fg}"/>
      <text x="490" y="540" fill="${p.bg}" font-family="IBM Plex Mono" font-size="18" font-weight="700" text-anchor="middle">OLVEN FILTER</text>
    </svg>`;
  }

  if (scene === 'prism_funnel') {
    const winVal = esc(d.top_stat || '10×');
    const lossVal = esc(d.bot_stat || '-80%');
    return `<svg viewBox="0 0 920 680" width="100%" height="100%">
      <polygon points="150,120 770,120 560,360 360,360" fill="${surf}" stroke="${fg}" stroke-width="4" stroke-linejoin="round"/>
      <line x1="210" y1="196" x2="710" y2="196" stroke="${border}" stroke-width="2"/>
      <line x1="278" y1="278" x2="642" y2="278" stroke="${border}" stroke-width="2"/>
      <rect x="360" y="360" width="200" height="92" rx="18" fill="#0057FF"/>
      <text x="460" y="415" fill="#FFFFFF" font-family="IBM Plex Mono" font-size="24" font-weight="700" text-anchor="middle">AI CORE</text>
      <line x1="460" y1="452" x2="460" y2="528" stroke="#00C853" stroke-width="6"/>
      <rect x="310" y="528" width="300" height="68" rx="34" fill="rgba(0,200,83,0.14)" stroke="#00C853" stroke-width="4"/>
      <text x="460" y="572" fill="#00C853" font-family="IBM Plex Mono" font-size="32" font-weight="700" text-anchor="middle">${winVal} OUTPUT</text>
      <circle cx="260" cy="158" r="10" fill="#FF2424"/>
      <circle cx="460" cy="158" r="10" fill="${dim}"/>
      <circle cx="660" cy="158" r="10" fill="#FF2424"/>
      <text x="460" y="88" fill="${dim}" font-family="IBM Plex Mono" font-size="20" font-weight="700" text-anchor="middle">RAW INPUT CHAOS (${lossVal} WASTE)</text>
    </svg>`;
  }

  if (scene === 'pipeline_router') {
    const winVal = esc(d.top_stat || '0.4s');
    const lossVal = esc(d.bot_stat || 'CRASH');
    return `<svg viewBox="0 0 920 680" width="100%" height="100%">
      <path d="M 190 340 C 310 340, 320 190, 460 190 L 660 190" fill="none" stroke="#0057FF" stroke-width="5.5"/>
      <path d="M 190 340 C 310 340, 320 490, 460 490 L 660 490" fill="none" stroke="${p.ring}" stroke-width="3.5" stroke-dasharray="10 10"/>
      <rect x="64" y="276" width="140" height="128" rx="26" fill="${surf}" stroke="${fg}" stroke-width="4"/>
      <circle cx="134" cy="340" r="24" fill="${fg}"/>
      <text x="134" y="438" fill="${dim}" font-family="IBM Plex Mono" font-size="19" font-weight="700" text-anchor="middle">INPUT</text>
      <rect x="404" y="130" width="144" height="120" rx="24" fill="#0057FF"/>
      <polygon points="476,162 492,190 476,218 460,190" fill="#FFFFFF"/>
      <rect x="404" y="430" width="144" height="120" rx="24" fill="${surf}" stroke="${p.ring}" stroke-width="3"/>
      <line x1="454" y1="470" x2="498" y2="510" stroke="#FF2424" stroke-width="6" stroke-linecap="round"/>
      <line x1="498" y1="470" x2="454" y2="510" stroke="#FF2424" stroke-width="6" stroke-linecap="round"/>
      <circle cx="740" cy="190" r="68" fill="rgba(0,200,83,0.14)" stroke="#00C853" stroke-width="4"/>
      <text x="740" y="200" fill="#00C853" font-family="IBM Plex Mono" font-size="34" font-weight="700" text-anchor="middle">${winVal}</text>
      <text x="740" y="294" fill="#00C853" font-family="IBM Plex Mono" font-size="19" font-weight="700" text-anchor="middle">VERIFIED</text>
      <circle cx="740" cy="490" r="68" fill="rgba(255,36,36,0.12)" stroke="#FF2424" stroke-width="3.5"/>
      <text x="740" y="500" fill="#FF2424" font-family="IBM Plex Mono" font-size="30" font-weight="700" text-anchor="middle">${lossVal}</text>
      <text x="740" y="594" fill="${dim}" font-family="IBM Plex Mono" font-size="19" font-weight="700" text-anchor="middle">UNCHECKED</text>
    </svg>`;
  }

  if (scene === 'orbital_nodes') {
    const winVal = esc(d.top_stat || '10×');
    return `<svg viewBox="0 0 920 680" width="100%" height="100%">
      <circle cx="460" cy="340" r="248" fill="none" stroke="${p.ringOuter}" stroke-width="2"/>
      <ellipse cx="460" cy="340" rx="340" ry="128" transform="rotate(-18 460 340)" fill="none" stroke="${fg}" stroke-width="2.5" stroke-dasharray="10 8"/>
      <ellipse cx="460" cy="340" rx="340" ry="128" transform="rotate(18 460 340)" fill="none" stroke="#0057FF" stroke-width="3"/>
      <circle cx="460" cy="340" r="108" fill="${surf}" stroke="${fg}" stroke-width="4.5"/>
      <text x="460" y="356" fill="${fg}" font-family="IBM Plex Mono" font-size="56" font-weight="700" text-anchor="middle">${winVal}</text>
      <g transform="translate(152 246)">
        <rect x="-36" y="-22" width="72" height="44" rx="12" fill="#0057FF"/>
        <circle cx="0" cy="0" r="9" fill="#FFFFFF"/>
      </g>
      <g transform="translate(768 434)">
        <rect x="-36" y="-22" width="72" height="44" rx="12" fill="#00C853"/>
        <polyline points="-12,2 -3,11 14,-8" fill="none" stroke="#FFFFFF" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>
      </g>
      <g transform="translate(744 226)">
        <circle cx="0" cy="0" r="26" fill="rgba(255,36,36,0.16)" stroke="#FF2424" stroke-width="3.5"/>
        <circle cx="0" cy="0" r="8" fill="#FF2424"/>
      </g>
      <line x1="188" y1="262" x2="364" y2="310" stroke="#0057FF" stroke-width="3"/>
      <line x1="556" y1="370" x2="732" y2="424" stroke="#00C853" stroke-width="3.5"/>
    </svg>`;
  }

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

  if (scene === 'demo_crack') {
    const topTag = esc(d.top_tag || '01 · ENGINEERED PRODUCT');
    const topStatStr = String(d.top_stat || '99.9%');
    const botTag = esc(d.bot_tag || '02 · 10-MIN VIBE DEMO');
    const botStatStr = String(d.bot_stat || 'CRASH');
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
      <text x="898" y="214" fill="#00C853" font-family="IBM Plex Mono" font-size="${topSz}" font-weight="700" text-anchor="end">${esc(topStatStr)}</text>
      <text x="24" y="416" fill="${dim}" font-family="IBM Plex Mono" font-size="22" font-weight="600" letter-spacing="3">${botTag}</text>
      <path d="M 48 534 C 145 432, 200 622, 278 504 C 344 412, 268 606, 388 558 C 468 524, 448 442, 536 538" fill="none" stroke="${p.ring}" stroke-width="4.5" stroke-linecap="round"/>
      <path d="M 80 548 C 194 626, 268 442, 382 520 C 446 566, 492 480, 550 534" fill="none" stroke="${fg}" stroke-width="2.5" stroke-dasharray="8 9" stroke-linecap="round" opacity="0.6"/>
      <g transform="translate(600 534)">
        <circle cx="0" cy="0" r="44" fill="rgba(255,36,36,0.12)" stroke="#FF2424" stroke-width="3.5"/>
        <line x1="-16" y1="-16" x2="16" y2="16" stroke="#FF2424" stroke-width="6" stroke-linecap="round"/>
        <line x1="16" y1="-16" x2="-16" y2="16" stroke="#FF2424" stroke-width="6" stroke-linecap="round"/>
      </g>
      <text x="898" y="550" fill="#FF2424" font-family="IBM Plex Mono" font-size="${botSz}" font-weight="700" text-anchor="end">${esc(botStatStr)}</text>
    </svg>`;
  }

  if (scene === 'five_steps') {
    const topTag = esc(d.top_tag || '01 · 1-TAP ENGINEERED FLOW');
    const topStatStr = String(d.top_stat || '3.2×');
    const botTag = esc(d.bot_tag || '02 · BLOATED 5-STEP FLOW');
    const botStatStr = String(d.bot_stat || '-70%');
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
      <text x="898" y="216" fill="#00C853" font-family="IBM Plex Mono" font-size="${topSz}" font-weight="700" text-anchor="end">${esc(topStatStr)}</text>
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
      <text x="898" y="550" fill="#FF2424" font-family="IBM Plex Mono" font-size="${botSz}" font-weight="700" text-anchor="end">${esc(botStatStr)}</text>
    </svg>`;
  }

  const isCall = scene === 'missed_call';
  const topTag = esc(d.top_tag || (isCall ? '01 · MISSED CALL + AI TEXT-BACK' : '01 · REPLY UNDER 60 SEC'));
  const topTime = esc(d.top_time || (isCall ? '00:08' : '00:12'));
  const botTag = esc(d.bot_tag || (isCall ? '02 · VOICEMAIL ONLY' : '02 · REPLY AFTER 24 HRS'));
  const botTime = esc(d.bot_time || (isCall ? 'NO REPLY' : '24:00:00'));
  const topStatStr = String(d.top_stat || (isCall ? '74%' : '10×'));
  const botStatStr = String(d.bot_stat || (isCall ? '-85%' : '-90%'));
  const topStatSize = fitStat(topStatStr, 220, 72);
  const botStatSize = fitStat(botStatStr, 220, 64);
  const fadedStroke = p.isDark ? '#525252' : '#B0B0B0';
  const fadedBar = p.isDark ? '#4A4A4A' : '#BDBDBD';

  return `<svg viewBox="0 0 920 680" width="100%" height="100%">
    <line x1="20" y1="340" x2="900" y2="340" stroke="${border}" stroke-width="1.5"/>
    <text x="24" y="66" fill="#00C853" font-family="IBM Plex Mono" font-size="22" font-weight="700" letter-spacing="3">${topTag}</text>
    <g transform="translate(24 112)">
      <path d="M 28 0 H 192 Q 220 0 220 28 V 112 Q 220 140 192 140 H 62 L 22 172 L 28 140 H 28 Q 0 140 0 112 V 28 Q 0 0 28 0 Z" fill="${surf}" stroke="${fg}" stroke-width="4"/>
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
    <text x="898" y="202" fill="#00C853" font-family="IBM Plex Mono" font-size="${topStatSize}" font-weight="700" text-anchor="end">${esc(topStatStr)}</text>
    <text x="24" y="416" fill="${dim}" font-family="IBM Plex Mono" font-size="22" font-weight="600" letter-spacing="3">${botTag}</text>
    <g transform="translate(24 462)" opacity="0.6">
      <path d="M 28 0 H 192 Q 220 0 220 28 V 112 Q 220 140 192 140 H 62 L 22 172 L 28 140 H 28 Q 0 140 0 112 V 28 Q 0 0 28 0 Z" fill="${surf}" stroke="${fadedStroke}" stroke-width="3.5"/>
      <rect x="34" y="42" width="152" height="14" rx="7" fill="${fadedBar}"/>
      <rect x="34" y="74" width="98" height="14" rx="7" fill="${border}"/>
      <circle cx="212" cy="8" r="14" fill="#FF2424"/>
    </g>
    <line x1="280" y1="534" x2="500" y2="534" stroke="${fadedStroke}" stroke-width="3.5" stroke-dasharray="10 12"/>
    <text x="390" y="510" fill="#FF2424" font-family="IBM Plex Mono" font-size="24" font-weight="700" text-anchor="middle">${botTime}</text>
    <circle cx="602" cy="534" r="46" fill="rgba(255,36,36,0.12)" stroke="#FF2424" stroke-width="3.5"/>
    <line x1="585" y1="517" x2="619" y2="551" stroke="#FF2424" stroke-width="6" stroke-linecap="round"/>
    <line x1="619" y1="517" x2="585" y2="551" stroke="#FF2424" stroke-width="6" stroke-linecap="round"/>
    <text x="898" y="552" fill="#FF2424" font-family="IBM Plex Mono" font-size="${botStatSize}" font-weight="700" text-anchor="end">${esc(botStatStr)}</text>
  </svg>`;
}

// ============================================================================
// 6 SWISS EDITORIAL POSTER COMPOSITIONS (Same Monochrome Theme, Different Layout Every Post)
// ============================================================================
function buildHtml(spec, plat, forceProcedural = false) {
  const arch = PALETTES[spec.visual_archetype] ? spec.visual_archetype : 'mono_pure_black';
  const p = PALETTES[arch];
  const scene = spec.icon_scene || 'cache_decay';
  const layout = VALID_LAYOUTS.has(spec.poster_layout) ? spec.poster_layout : 'editorial_bottom_hero';
  const useBespoke = !forceProcedural && typeof spec.poster_svg === 'string' && spec.poster_svg.includes('<svg');
  const svgMarkup = useBespoke ? spec.poster_svg : renderSceneSvg(scene, spec.poster_data, p);

  const rawLines = (spec.poster_headline || 'Reply in 60s.\nClose 10× more.').split(/\n/);
  const l1 = spec.poster_line1 || rawLines[0] || 'Reply in 60s.';
  const l2 = spec.poster_line2 || rawLines[1] || 'Close 10× more.';
  const accentHex = ACCENT_HEX[spec.poster_accent_color] || '#00C853';
  const accentWord = spec.poster_accent_word || '';

  const hl1 = highlightAccent(l1, accentWord, accentHex);
  const hl2 = highlightAccent(l2, accentWord, accentHex);
  const heroStat = esc(deriveHeroStat(spec));
  const figLabel = esc(deriveFigureLabel(spec));
  const isWide = plat.isWide;
  const headSize = isWide ? (plat.width >= 1900 ? 86 : 78) : (plat.height <= 1200 ? 80 : 90);
  const gridCss = p.gridLine
    ? `background-image: linear-gradient(to right, ${p.gridLine} 1px, transparent 1px), linear-gradient(to bottom, ${p.gridLine} 1px, transparent 1px); background-size: 90px 90px;`
    : '';

  let bodyHtml = '';
  if (layout === 'editorial_top_headline') {
    bodyHtml = `
      <div class="body-top-head ${isWide ? 'wide-split-rev' : ''}">
        <div class="head-block">
          <div class="eyebrow"><span class="dot" style="background:${accentHex};"></span>${figLabel}</div>
          <div class="headline">${hl1}<br/><span class="line-dim">${hl2}</span></div>
        </div>
        <div class="visual">${svgMarkup}</div>
      </div>`;
  } else if (layout === 'swiss_split_column') {
    bodyHtml = `
      <div class="body-swiss-split ${isWide ? 'is-wide' : ''}">
        <div class="split-left">
          <div class="eyebrow"><span class="dot" style="background:${accentHex};"></span>${figLabel}</div>
          <div class="mono-stat" style="color:${accentHex};">${heroStat}</div>
          <div class="headline split-hl">${hl1}<br/><span class="line-dim">${hl2}</span></div>
        </div>
        <div class="split-divider"></div>
        <div class="visual split-art">${svgMarkup}</div>
      </div>`;
  } else if (layout === 'framed_specimen') {
    bodyHtml = `
      <div class="body-specimen ${isWide ? 'is-wide' : ''}">
        <div class="specimen-frame">
          <div class="specimen-bar">
            <span>${figLabel}</span>
            <span class="spec-status"><span class="dot" style="background:${accentHex};"></span>LIVE SPEC</span>
          </div>
          <div class="visual specimen-art">${svgMarkup}</div>
        </div>
        <div class="headline specimen-hl">${hl1}<br/><span class="line-dim">${hl2}</span></div>
      </div>`;
  } else if (layout === 'metric_monolith') {
    bodyHtml = `
      <div class="body-monolith ${isWide ? 'is-wide' : ''}">
        <div class="monolith-top">
          <div class="monolith-num" style="color:${accentHex};">${heroStat}</div>
          <div class="monolith-copy">
            <div class="eyebrow">${figLabel}</div>
            <div class="headline monolith-hl">${hl1}<br/><span class="line-dim">${hl2}</span></div>
          </div>
        </div>
        <div class="visual monolith-art">${svgMarkup}</div>
      </div>`;
  } else if (layout === 'band_contrast') {
    bodyHtml = `
      <div class="body-band ${isWide ? 'is-wide' : ''}">
        <div class="contrast-band">
          <div class="band-tag">${figLabel}</div>
          <div class="headline band-hl">${hl1}<br/><span class="band-dim">${hl2}</span></div>
        </div>
        <div class="visual band-art">${svgMarkup}</div>
      </div>`;
  } else {
    // editorial_bottom_hero
    bodyHtml = `
      <div class="body-bottom-hero ${isWide ? 'is-wide' : ''}">
        ${isWide ? `<div class="headline">${hl1}<br/><span class="line-dim">${hl2}</span></div>` : ''}
        <div class="visual">${svgMarkup}</div>
        ${!isWide ? `<div class="headline" style="margin-bottom:8px;">${hl1}<br/><span class="line-dim">${hl2}</span></div>` : ''}
      </div>`;
  }

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: 'Plus Jakarta Sans'; src: url(data:font/woff2;base64,${F_JAKARTA}) format('woff2'); font-weight: 400 800; }
    @font-face { font-family: 'IBM Plex Mono'; src: url(data:font/woff2;base64,${F_MONO}) format('woff2'); font-weight: 400 700; }
    :root {
      --bg: ${p.bg}; --fg: ${p.fg}; --dim: ${p.dim}; --muted: ${p.muted};
      --surf: ${p.surface}; --border: ${p.border}; --ring: ${p.ring}; --ring-outer: ${p.ringOuter};
      --accent: ${accentHex};
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body {
      width: ${plat.width}px; height: ${plat.height}px; overflow: hidden;
      background-color: var(--bg); color: var(--fg); ${gridCss}
      font-family: 'Plus Jakarta Sans', sans-serif;
      -webkit-font-smoothing: antialiased;
    }
    .wrap {
      width: 100%; height: 100%;
      padding: ${isWide ? '56px 76px' : '58px 64px'};
      display: flex; flex-direction: column; justify-content: space-between; gap: 22px;
    }
    .visual { display: flex; align-items: center; justify-content: center; min-height: 0; min-width: 0; overflow: hidden; }
    .visual svg { width: 100%; height: 100%; display: block; }
    .headline { font-size: ${headSize}px; font-weight: 800; line-height: 1.02; letter-spacing: -0.045em; }
    .line-dim { color: var(--dim); }
    .eyebrow {
      font-family: 'IBM Plex Mono', monospace; font-size: 18px; font-weight: 700;
      letter-spacing: 0.14em; color: var(--dim); text-transform: uppercase;
      display: flex; align-items: center; gap: 10px; margin-bottom: 16px;
    }
    .dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; flex-shrink: 0; }

    /* Layout 1: editorial_bottom_hero */
    .body-bottom-hero { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 20px; }
    .body-bottom-hero .visual { flex: 1; }
    .body-bottom-hero.is-wide { display: grid; grid-template-columns: 44% 56%; align-items: center; gap: 40px; }
    .body-bottom-hero.is-wide .visual { height: 100%; }

    /* Layout 2: editorial_top_headline */
    .body-top-head { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 24px; }
    .body-top-head .visual { flex: 1; }
    .body-top-head.wide-split-rev { display: grid; grid-template-columns: 56% 44%; align-items: center; gap: 40px; }
    .body-top-head.wide-split-rev .visual { order: 1; height: 100%; }
    .body-top-head.wide-split-rev .head-block { order: 2; }

    /* Layout 3: swiss_split_column */
    .body-swiss-split { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 24px; }
    .body-swiss-split .split-left { display: flex; flex-direction: column; gap: 8px; }
    .body-swiss-split .mono-stat { font-family: 'IBM Plex Mono', monospace; font-size: ${isWide ? '128px' : '118px'}; font-weight: 700; line-height: 0.94; letter-spacing: -0.05em; margin-bottom: 6px; }
    .body-swiss-split .split-hl { font-size: ${isWide ? '64px' : '70px'}; }
    .body-swiss-split .split-divider { height: 1px; background: var(--border); width: 100%; }
    .body-swiss-split .split-art { flex: 1; }
    .body-swiss-split.is-wide { display: grid; grid-template-columns: 44% 1px 1fr; align-items: stretch; gap: 36px; }
    .body-swiss-split.is-wide .split-left { justify-content: center; }
    .body-swiss-split.is-wide .split-divider { width: 1px; height: 100%; }

    /* Layout 4: framed_specimen */
    .body-specimen { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 26px; }
    .specimen-frame {
      flex: 1; min-height: 0; display: flex; flex-direction: column;
      background: var(--surf); border: 1.5px solid var(--border); border-radius: 26px; padding: 20px 26px 24px;
    }
    .specimen-bar {
      display: flex; justify-content: space-between; align-items: center;
      font-family: 'IBM Plex Mono', monospace; font-size: 16px; font-weight: 700;
      letter-spacing: 0.12em; color: var(--dim); padding-bottom: 14px; border-bottom: 1px solid var(--border);
    }
    .spec-status { display: flex; align-items: center; gap: 8px; color: var(--fg); }
    .specimen-art { flex: 1; padding-top: 12px; }
    .specimen-hl { text-align: center; font-size: ${isWide ? '72px' : '82px'}; }
    .body-specimen.is-wide { display: grid; grid-template-columns: 58% 42%; align-items: center; gap: 40px; }
    .body-specimen.is-wide .specimen-frame { height: 100%; }
    .body-specimen.is-wide .specimen-hl { text-align: left; }

    /* Layout 5: metric_monolith */
    .body-monolith { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 22px; }
    .monolith-top {
      display: flex; align-items: flex-end; justify-content: space-between; gap: 28px;
      padding-bottom: 22px; border-bottom: 1.5px solid var(--border);
    }
    .monolith-num {
      font-family: 'IBM Plex Mono', monospace; font-size: ${isWide ? '138px' : '136px'};
      font-weight: 700; line-height: 0.88; letter-spacing: -0.06em; flex-shrink: 0;
    }
    .monolith-copy { flex: 1; min-width: 0; }
    .monolith-hl { font-size: ${isWide ? '60px' : '62px'}; }
    .monolith-art { flex: 1; }
    .body-monolith.is-wide { display: grid; grid-template-columns: 46% 54%; align-items: center; gap: 38px; }
    .body-monolith.is-wide .monolith-top { flex-direction: column; align-items: flex-start; border-bottom: none; padding-bottom: 0; gap: 22px; }
    .body-monolith.is-wide .monolith-art { height: 100%; }

    /* Layout 6: band_contrast */
    .body-band { flex: 1; min-height: 0; display: flex; flex-direction: column; justify-content: space-between; gap: 24px; }
    .contrast-band {
      background: var(--fg); color: var(--bg); border-radius: 26px;
      padding: ${isWide ? '44px 44px' : '38px 42px'};
    }
    .band-tag {
      font-family: 'IBM Plex Mono', monospace; font-size: 16px; font-weight: 700;
      letter-spacing: 0.14em; opacity: 0.65; margin-bottom: 14px;
    }
    .band-hl { font-size: ${isWide ? '72px' : '78px'}; color: var(--bg); }
    .band-dim { opacity: 0.66; }
    .band-art { flex: 1; }
    .body-band.is-wide { display: grid; grid-template-columns: 46% 54%; align-items: stretch; gap: 36px; }
    .body-band.is-wide .contrast-band { display: flex; flex-direction: column; justify-content: center; }

    .foot {
      display: flex; align-items: center; justify-content: space-between;
      padding-top: 20px; border-top: 1px solid var(--border); flex-shrink: 0;
    }
    .logo { height: 36px; width: auto; display: block; mix-blend-mode: ${p.blend}; }
    .url { font-family: 'IBM Plex Mono', monospace; font-size: 16px; color: var(--muted); letter-spacing: 0.04em; }
  </style></head><body>
    <div class="wrap">
      ${bodyHtml}
      <div class="foot">
        <img class="logo" src="${p.logo}" alt="Olventech"/>
        <div class="url">olventech.com</div>
      </div>
    </div>
    <script>
      window.__auditAndFitSvg = function(isBespoke) {
        const svg = document.querySelector('.visual svg');
        if (!svg) return { ok: false, reason: 'missing svg' };
        if (!isBespoke) return { ok: true, mode: 'procedural' };
        const ns = 'http://www.w3.org/2000/svg';
        const wrapG = document.createElementNS(ns, 'g');
        const kids = Array.from(svg.childNodes).filter((n) => n.nodeType === 1 && n.tagName.toLowerCase() !== 'defs');
        kids.forEach((k) => wrapG.appendChild(k));
        svg.appendChild(wrapG);
        let bb;
        try { bb = wrapG.getBBox(); } catch (e) { return { ok: false, reason: 'getBBox failed' }; }
        if (!bb || bb.width < 120 || bb.height < 80) {
          return { ok: false, reason: 'svg bbox too small: ' + Math.round(bb ? bb.width : 0) + 'x' + Math.round(bb ? bb.height : 0) };
        }
        // Optical auto-fit inside [36..884, 30..650] preserving aspect ratio
        const padX = 36, padY = 30, targetW = 920 - padX * 2, targetH = 680 - padY * 2;
        const sc = Math.min(targetW / bb.width, targetH / bb.height, 1.25);
        const tx = (920 - bb.width * sc) / 2 - bb.x * sc;
        const ty = (680 - bb.height * sc) / 2 - bb.y * sc;
        wrapG.setAttribute('transform', 'translate(' + tx.toFixed(2) + ' ' + ty.toFixed(2) + ') scale(' + sc.toFixed(4) + ')');

        // Pairwise text-overlap audit inside bespoke SVG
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
              return { ok: false, reason: 'svg text overlap: "' + texts[i].txt + '" vs "' + texts[j].txt + '"' };
            }
          }
        }
        return { ok: true, mode: 'bespoke', bbox: { w: Math.round(bb.width), h: Math.round(bb.height) }, scale: Number(sc.toFixed(3)) };
      };
    </script>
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
  const scene = spec.icon_scene || 'cache_decay';
  const layout = VALID_LAYOUTS.has(spec.poster_layout) ? spec.poster_layout : 'editorial_bottom_hero';
  let hasBespoke = typeof spec.poster_svg === 'string' && spec.poster_svg.includes('<svg');

  const browser = await chromium.launch({
    executablePath: detectChrome(),
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    for (const plat of PLATFORMS) {
      const page = await browser.newPage({ viewport: { width: plat.width, height: plat.height }, deviceScaleFactor: 1 });
      await page.setContent(buildHtml(spec, plat, !hasBespoke), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      const audit = await page.evaluate((isB) => window.__auditAndFitSvg(isB), hasBespoke);
      if (hasBespoke && !audit.ok) {
        console.warn(`[Olven 10.4 Poster QA] Bespoke SVG rejected (${audit.reason}) — switching cleanly to procedural '${scene}'`);
        hasBespoke = false;
        await page.setContent(buildHtml(spec, plat, true), { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);
      }
      const outPath = path.join(outDir, plat.name);
      await page.screenshot({ path: outPath, type: 'png' });
      await page.close();
      console.log(`[Olven 10.4 Poster OK] ${outPath} (${plat.width}x${plat.height} · layout=${layout} · bespoke=${hasBespoke})`);
    }
  } finally {
    await browser.close();
  }

  const metaphorSlug = String(spec.visual_metaphor || scene)
    .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 32) || scene;
  const meta = {
    engine: 'olven-10.4-bespoke-monochrome',
    visual_archetype: arch,
    poster_layout: layout,
    visual_metaphor: spec.visual_metaphor || scene,
    has_bespoke_svg: hasBespoke,
    svg_fingerprint: hasBespoke ? (spec.svg_fingerprint || '') : '',
    scene_key: `${arch}::${layout}::${metaphorSlug}`,
    icon_scene: scene,
    content_pillar: spec.content_pillar || 'P1_MARKET_STORY',
    topic_slug: spec.topic_slug || '',
    headline: spec.headline || '',
  };
  fs.writeFileSync(path.join(outDir, 'visual-metadata.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');
}

main().catch((e) => { console.error(e); process.exit(1); });
