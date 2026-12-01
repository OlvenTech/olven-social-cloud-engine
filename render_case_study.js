#!/usr/bin/env node
/**
 * Olven Tech 8.0 — 4-World Lofi Anime Studio Editorial Poster Engine
 * (World U Urban Cafe · World V Creator Setup · World W Tech Club & Hackathon · World X Maker Space)
 *
 * Renders 4 platform-native editorial spreads (Instagram 4:5, LinkedIn 1:1,
 * Facebook 3:2 two-column magazine spread, X 16:9 two-column magazine spread) via
 * deterministic offline Playwright + bundled woff2 fonts + bundled 11-artwork 4-world studio bank.
 *
 * Strict Light (World U & W) <-> Dark (World V & X) frame alternation guarantees
 * consecutive posts always clear spatial RGB distance >= 22.0 with unmistakable Olven DNA.
 */
const fs = require('fs');
const path = require('path');

let chromium;
try { ({ chromium } = require('playwright')); } catch {
  const localCore = path.join(__dirname, 'node_modules/playwright-core');
  ({ chromium } = require(fs.existsSync(localCore) ? localCore : '/home/antigravity/.npm/_npx/e41f203b7505f1fb/node_modules/playwright-core'));
}

const ASSETS_DIR = path.join(__dirname, 'assets');
const WORLDS_DIR = path.join(ASSETS_DIR, 'worlds');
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

const WORLD_SCENE_FILES = {
  world_u_urban_cafe: [
    'world_u_01_cafe_sunlit.jpg',
    'world_u_02_cafe_rainy.jpg',
    'world_u_03_cafe_rooftop.jpg',
  ],
  world_v_creator_setup: [
    'world_v_01_home_sunset.jpg',
    'world_v_02_home_midnight.jpg',
    'world_v_03_home_morning.jpg',
  ],
  world_w_hackathon_club: [
    'world_w_01_hackathon_clean.jpg',
    'world_w_02_hackathon_night.jpg',
  ],
  world_x_maker_space: [
    'world_x_01_maker_robotics.jpg',
    'world_x_02_maker_sunset.jpg',
    'world_x_03_maker_nightlab.jpg',
  ],
};

// 4 cohesive Lofi Anime Studio Editorial Worlds alternating Light <-> Dark frames
const WORLD_PALETTES = {
  world_u_urban_cafe: {
    worldTitle: 'URBAN CAFE',
    bg: '#FAF1E2',
    ink: '#1C1510',
    subInk: '#4B3E34',
    logoInk: '#1C1510',
    logoCut: '#FAF1E2',
    accent: '#D94E2A',
    tagBg: '#FFE380',
    tagInk: '#1C1510',
    tagBorder: '#1C1510',
    tagShadow: '#1C1510',
    pillLeftBg: '#FCE2D8',
    pillLeftInk: '#7A2010',
    pillRightBg: '#CBF3DE',
    pillRightInk: '#0D5236',
    pillBorder: '#1C1510',
    arrowInk: '#7D6A5B',
    frameBorder: '#1C1510',
    frameShadow: '#1C1510',
    bottomAccent: '#1F7A5A',
    ruleColor: 'rgba(28, 21, 16, 0.16)',
    isDark: false,
    bgRgb: [250, 241, 226],
  },
  world_v_creator_setup: {
    worldTitle: 'HOME STUDIO',
    bg: '#151828',
    ink: '#FFF7EA',
    subInk: '#C5CCE0',
    logoInk: '#FFF7EA',
    logoCut: '#151828',
    accent: '#FF9F43',
    tagBg: '#6EE7B7',
    tagInk: '#101820',
    tagBorder: '#FFF7EA',
    tagShadow: '#FF9F43',
    pillLeftBg: '#2C223B',
    pillLeftInk: '#FFC8D6',
    pillRightBg: '#163532',
    pillRightInk: '#93F5D2',
    pillBorder: 'rgba(255, 247, 234, 0.32)',
    arrowInk: '#8C97B8',
    frameBorder: '#FFF7EA',
    frameShadow: '#FF9F43',
    bottomAccent: '#5CE1B8',
    ruleColor: 'rgba(255, 247, 234, 0.18)',
    isDark: true,
    bgRgb: [21, 24, 40],
  },
  world_w_hackathon_club: {
    worldTitle: 'HACKATHON CLUB',
    bg: '#E2EFFF',
    ink: '#101B2D',
    subInk: '#304463',
    logoInk: '#101B2D',
    logoCut: '#E2EFFF',
    accent: '#1D4ED8',
    tagBg: '#FFE36E',
    tagInk: '#101B2D',
    tagBorder: '#101B2D',
    tagShadow: '#101B2D',
    pillLeftBg: '#FFE2D8',
    pillLeftInk: '#8A2411',
    pillRightBg: '#C8F6DF',
    pillRightInk: '#0D5236',
    pillBorder: '#101B2D',
    arrowInk: '#4A648C',
    frameBorder: '#101B2D',
    frameShadow: '#101B2D',
    bottomAccent: '#E04726',
    ruleColor: 'rgba(16, 27, 45, 0.16)',
    isDark: false,
    bgRgb: [226, 239, 255],
  },
  world_x_maker_space: {
    worldTitle: 'OLVEN LAB',
    bg: '#231A17',
    ink: '#FFF6EC',
    subInk: '#D6C4B8',
    logoInk: '#FFF6EC',
    logoCut: '#231A17',
    accent: '#F97316',
    tagBg: '#93C5FD',
    tagInk: '#121826',
    tagBorder: '#FFF6EC',
    tagShadow: '#F97316',
    pillLeftBg: '#3D2520',
    pillLeftInk: '#FFD4C6',
    pillRightBg: '#1D362B',
    pillRightInk: '#A7F3D0',
    pillBorder: 'rgba(255, 246, 236, 0.30)',
    arrowInk: '#B89D8B',
    frameBorder: '#FFF6EC',
    frameShadow: '#F97316',
    bottomAccent: '#FACC15',
    ruleColor: 'rgba(255, 246, 236, 0.18)',
    isDark: true,
    bgRgb: [35, 26, 23],
  },
};

const LEGACY_MAP = {
  zine_cream_tangerine: 'world_u_urban_cafe',
  zine_butter_sunday: 'world_v_creator_setup',
  zine_mint_notebook: 'world_w_hackathon_club',
  zine_coral_zine: 'world_x_maker_space',
  zine_sky_blueprint: 'world_w_hackathon_club',
  zine_ink_midnight_comic: 'world_v_creator_setup',
  parisian_ivory_monograph: 'world_u_urban_cafe',
  wall_street_wire_slip: 'world_w_hackathon_club',
  swiss_zurich_flow: 'world_u_urban_cafe',
  nordic_stockholm_slate: 'world_w_hackathon_club',
  milanese_oxblood_atelier: 'world_x_maker_space',
  palantir_monolith: 'world_v_creator_setup',
  mayfair_racing_green: 'world_x_maker_space',
  geneva_chronograph_noir: 'world_v_creator_setup',
};

function resolveThemeMode(spec) {
  const raw = spec.visual_archetype || spec.editorial_mode || 'world_u_urban_cafe';
  if (WORLD_PALETTES[raw]) return raw;
  if (LEGACY_MAP[raw]) return LEGACY_MAP[raw];
  return 'world_u_urban_cafe';
}

function resolveArtPath(spec, mode) {
  if (spec.hero_art_path && fs.existsSync(spec.hero_art_path)) {
    return spec.hero_art_path;
  }
  const files = WORLD_SCENE_FILES[mode] || WORLD_SCENE_FILES.world_u_urban_cafe;
  const idx = Math.abs(parseInt(spec.seq_index || 0, 10)) % files.length;
  const candidate = path.join(WORLDS_DIR, files[idx]);
  if (fs.existsSync(candidate)) return candidate;
  const fallback = path.join(WORLDS_DIR, 'world_u_01_cafe_sunlit.jpg');
  return fs.existsSync(fallback) ? fallback : null;
}

function imgDataUri(fp) {
  const ext = path.extname(fp).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : (ext === '.webp' ? 'image/webp' : 'image/jpeg');
  return `data:${mime};base64,${b64File(fp)}`;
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
  const txt = String(punch || 'Custom AI & software, built to actually ship.').trim();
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

function buildPosterHtml(spec, plat) {
  const mode = resolveThemeMode(spec);
  const theme = WORLD_PALETTES[mode];
  const fJakarta = b64File(path.join(ASSETS_DIR, 'PlusJakartaSans.woff2'));
  const fMono = b64File(path.join(ASSETS_DIR, 'IBMPlexMono.woff2'));
  const fPlayBI = b64File(path.join(ASSETS_DIR, 'PlayfairDisplay-BoldItalic.woff2'));

  const artPath = resolveArtPath(spec, mode);
  const artUri = artPath ? imgDataUri(artPath) : '';

  const isPortrait = plat.layout === 'portrait';
  const isSquare = plat.layout === 'square';
  const isLandscape = plat.layout === 'landscape32' || plat.layout === 'landscape169';
  const isWide = plat.layout === 'landscape169';

  const padX = isPortrait ? 60 : isSquare ? 64 : isWide ? 76 : 66;
  const padY = isPortrait ? 52 : isSquare ? 48 : 52;
  const logoH = isPortrait ? 38 : isSquare ? 36 : 40;

  const rawHead = String(spec.poster_headline || spec.headline || "You don't need 11 SaaS\napps in a trench coat.").trim();
  const headLines = rawHead.split('\n');
  const maxLineLen = Math.max(...headLines.map((l) => l.length), 14);
  let headSize = isPortrait ? 70 : isSquare ? 64 : isWide ? 68 : 62;
  if (maxLineLen > 24) headSize = Math.round(headSize * 0.90);
  if (maxLineLen > 29) headSize = Math.round(headSize * 0.88);

  const zineTag = String(spec.zine_tag || 'OLVEN TECH STUDIO').toUpperCase().slice(0, 28);
  const subline = String(spec.poster_subline || '').trim();
  const pillLeft = String(spec.comic_pill_left || spec.before_badge || 'OLD CHAOS').toUpperCase().slice(0, 28);
  const pillRight = String(spec.comic_pill_right || '1 CLEAN AI APP').toUpperCase().slice(0, 28);
  const pillar = spec.content_pillar || 'P1_MARKET_STORY';
  const domainText = pillar === 'P3_DIRECT_OFFER' ? 'contact@olventech.com' : 'olventech.com';
  const headHtml = formatHeadline(rawHead, spec.poster_accent_word, theme.accent);
  const punchHtml = formatBottomPunch(spec.bottom_punch, theme.bottomAccent);
  const logoHtml = buildLogoSvg(logoH, theme.logoInk, theme.logoCut);

  const POSTER_BUBBLES = {
    'eleven-saas-apps-in-a-trench-coat': 'Wait... we pay for 11 logins?!',
    'friday-ai-demo-melts-by-monday': 'It worked on my laptop Friday...',
    'ai-agents-are-three-prompts': 'Hold on — this is just 3 prompts?!',
    '400-slack-alerts-nobody-reads': '400 pings and nobody saw it...',
  };
  const rawBubble = (spec.comic_story && spec.comic_story.poster_bubble)
    || POSTER_BUBBLES[String(spec.topic_slug || '').toLowerCase()]
    || (spec.physics_reel && spec.physics_reel.twistPunch ? `Wait... ${String(spec.physics_reel.twistPunch).toLowerCase()}` : '');
  const posterBubble = String(rawBubble || '').trim().slice(0, 48);

  const grainSvg = `<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.82' numOctaves='2' stitchTiles='stitch'/></filter><rect width='180' height='180' filter='url(#n)' opacity='${theme.isDark ? '0.04' : '0.032'}'/></svg>`;
  const grainUri = 'data:image/svg+xml;base64,' + Buffer.from(grainSvg).toString('base64');

  const pillsHtml = `
    <div class="pills-strip">
      <div class="pill pill-left">${esc(pillLeft)}</div>
      <div class="pill-arrow">→</div>
      <div class="pill pill-right">${esc(pillRight)}</div>
    </div>
  `;

  const bubbleHtml = posterBubble
    ? `<div class="poster-bubble">${esc(posterBubble)}</div>`
    : '';

  const artStageHtml = `
    <div class="art-frame">
      <img id="heroArt" src="${artUri}" alt="" />
      ${bubbleHtml}
      <div class="art-sheen"></div>
    </div>
  `;

  const bodyContent = isLandscape
    ? `
      <div class="spread">
        <div class="spread-left">
          <div class="top-bar">
            <div class="logo-wrap">${logoHtml}</div>
          </div>
          <div class="spread-left-center">
            <h1 class="headline">${headHtml}</h1>
            ${subline ? `<p class="subline">${esc(subline)}</p>` : ''}
            <div class="spread-pills">${pillsHtml}</div>
          </div>
          <div class="footer-wrap">
            <div class="footer-rule"></div>
            <div class="footer-punch">${punchHtml}</div>
          </div>
        </div>
        <div class="spread-right">
          <div class="right-top">
            <div class="zine-tag">${esc(zineTag)}</div>
          </div>
          <div class="stage-col">
            ${artStageHtml}
          </div>
          <div class="footer-wrap right-bottom">
            <div class="footer-rule"></div>
            <div class="footer-domain">${esc(domainText)}</div>
          </div>
        </div>
      </div>
    `
    : `
      <div class="poster-col">
        <div class="top-bar">
          <div class="logo-wrap">${logoHtml}</div>
          <div class="zine-tag">${esc(zineTag)}</div>
        </div>
        <div class="hero-copy">
          <h1 class="headline">${headHtml}</h1>
          ${subline ? `<p class="subline">${esc(subline)}</p>` : ''}
        </div>
        <div class="stage-col">
          ${pillsHtml}
          ${artStageHtml}
        </div>
        <div class="footer-wrap">
          <div class="footer-rule"></div>
          <div class="footer-row">
            <div class="footer-punch">${punchHtml}</div>
            <div class="footer-domain">${esc(domainText)}</div>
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

  /* Portrait & Square Editorial Magazine Stack */
  .poster-col {
    position: relative; z-index: 5; width: 100%; height: 100%;
    padding: ${padY}px ${padX}px ${Math.round(padY * 0.84)}px;
    display: flex; flex-direction: column;
  }
  .top-bar {
    display: flex; align-items: center; justify-content: space-between;
    margin-bottom: ${isPortrait ? 26 : 18}px;
  }
  .zine-tag {
    display: inline-block; width: fit-content;
    background: ${theme.tagBg}; color: ${theme.tagInk};
    border: 2.5px solid ${theme.tagBorder};
    box-shadow: 4px 4px 0 ${theme.tagShadow};
    border-radius: 10px;
    padding: ${isPortrait ? '8px 18px' : '7px 16px'};
    font-family: 'IBM Plex Mono', monospace; font-weight: 700;
    font-size: ${isPortrait ? 16 : 15}px; letter-spacing: 0.08em;
    transform: rotate(-0.8deg);
  }
  .hero-copy {
    margin-bottom: ${isPortrait ? 22 : 16}px;
  }
  .headline {
    font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 800;
    font-size: ${headSize}px; line-height: 1.05; letter-spacing: -0.036em;
    color: ${theme.ink}; margin-bottom: ${isPortrait ? 14 : 11}px;
  }
  .subline {
    font-size: ${isPortrait ? 25 : isSquare ? 22 : 26}px;
    line-height: 1.38; font-weight: 500; color: ${theme.subInk};
    max-width: ${isLandscape ? '96%' : '94%'};
  }
  .stage-col {
    flex: 1; min-height: 0; display: flex; flex-direction: column;
    gap: ${isPortrait ? 16 : 12}px;
    padding-bottom: ${isPortrait ? 22 : 16}px;
  }
  .pills-strip {
    display: flex; align-items: center; gap: 14px; flex-wrap: nowrap;
  }
  .spread-pills {
    margin-top: 26px;
  }
  .pill {
    font-family: 'IBM Plex Mono', monospace; font-weight: 700;
    font-size: ${isPortrait ? 15 : isSquare ? 14 : 15}px;
    letter-spacing: 0.05em;
    border: 2px solid ${theme.pillBorder};
    border-radius: 999px;
    padding: 7px 16px;
    white-space: nowrap;
  }
  .pill-left { background: ${theme.pillLeftBg}; color: ${theme.pillLeftInk}; }
  .pill-right { background: ${theme.pillRightBg}; color: ${theme.pillRightInk}; }
  .pill-arrow {
    font-family: 'Plus Jakarta Sans', sans-serif; font-weight: 800;
    font-size: 20px; color: ${theme.arrowInk}; line-height: 1;
  }

  /* Full-bleed Framed Lofi Anime Scene Window */
  .art-frame {
    flex: 1; min-height: 0; width: 100%; position: relative;
    overflow: hidden; border-radius: 20px;
    border: 3px solid ${theme.frameBorder};
    box-shadow: 9px 9px 0 ${theme.frameShadow};
    background: ${theme.isDark ? '#0D101B' : '#EAE0CE'};
    ${isPortrait ? 'max-height: 718px;' : ''}
  }
  .art-frame img {
    width: 100%; height: 100%;
    object-fit: cover; object-position: 56% 48%;
    display: block;
  }
  .art-sheen {
    position: absolute; inset: 0; pointer-events: none;
    border-radius: 17px;
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.28), inset 0 0 28px rgba(0, 0, 0, 0.08);
  }
  .poster-bubble {
    position: absolute; top: 20px; left: 22px; z-index: 8;
    max-width: 56%;
    background: #FFFDF7; color: #181512;
    border: 2.8px solid #181512;
    box-shadow: 5px 5px 0 rgba(24, 21, 18, 0.90);
    border-radius: 22px;
    padding: ${isPortrait ? '11px 18px' : '10px 17px'};
    font-family: 'Plus Jakarta Sans', sans-serif;
    font-weight: 800; font-size: ${isPortrait ? 20 : 19}px; line-height: 1.24;
    letter-spacing: -0.015em;
  }
  .poster-bubble::before {
    content: ''; position: absolute; bottom: -15px; left: 48px;
    border-width: 15px 14px 0 0; border-style: solid;
    border-color: #181512 transparent transparent transparent;
    transform: skewX(18deg);
  }
  .poster-bubble::after {
    content: ''; position: absolute; bottom: -10px; left: 50px;
    border-width: 11px 10px 0 0; border-style: solid;
    border-color: #FFFDF7 transparent transparent transparent;
    transform: skewX(18deg);
  }

  .footer-wrap { margin-top: auto; }
  .footer-rule { width: 100%; height: 1.5px; background: ${theme.ruleColor}; margin-bottom: 16px; }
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
    padding: ${padY}px ${padX}px ${Math.round(padY * 0.84)}px;
    display: grid; grid-template-columns: ${isWide ? '41% 59%' : '43% 57%'}; gap: 44px;
  }
  .spread-left {
    display: flex; flex-direction: column; justify-content: flex-start;
  }
  .spread-left-center {
    flex: 1; display: flex; flex-direction: column; justify-content: center;
    padding-bottom: 24px;
  }
  .spread-left .headline { margin-bottom: 20px; }
  .spread-right {
    display: flex; flex-direction: column; min-height: 0;
  }
  .spread-right .stage-col {
    justify-content: center;
  }
  .spread-right .art-frame {
    flex: 0 0 auto; aspect-ratio: 4 / 3; max-height: 100%; width: 100%;
  }
  .right-top {
    display: flex; justify-content: flex-end; align-items: center; margin-bottom: 18px;
  }
  .right-bottom { margin-top: 6px; }
  .right-bottom .footer-domain { text-align: right; }
</style>
</head>
<body>
  ${bodyContent}
  <div class="grain"></div>
  <script>
    document.fonts.ready.then(() => {
      const img = document.getElementById('heroArt');
      if (img && (!img.complete || img.naturalWidth === 0)) {
        img.onload = () => { window.__RENDER_READY__ = true; };
        img.onerror = () => { window.__RENDER_READY__ = true; };
      } else {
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
      console.log(`[Olven 8.0 4-World Anime Poster OK] ${outPath} (${plat.width}x${plat.height})`);
    }
  } finally {
    await browser.close();
  }

  const mode = resolveThemeMode(spec);
  const artPath = resolveArtPath(spec, mode);
  const meta = {
    engine: 'olven-8.0-anime-4worlds',
    visual_archetype: mode,
    scene_key: mode,
    scene_file: artPath ? path.basename(artPath) : '',
    comic_scene: spec.comic_scene || 'saas_tower_vs_chill',
    content_pillar: spec.content_pillar || 'P1_MARKET_STORY',
    art_engine: spec.art_engine || 'olven-8.0-anime-4worlds',
    poster_headline: spec.poster_headline || spec.headline,
  };
  fs.writeFileSync(path.join(outDir, 'visual-metadata.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');
}

main().catch((err) => { console.error(err); process.exit(1); });
