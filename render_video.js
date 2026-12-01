#!/usr/bin/env node
/**
 * Olven Tech 8.0 — 4-World Living Lofi Anime Cinema Reel Engine
 * (16.0s, 480 real animated frames @ 30fps, 1080x1920, H.264 High Rec.709 + 192k AAC)
 *
 * Brings all 4 Lofi Anime Tech Worlds (World U Cafe, World V Creator Setup,
 * World W Hackathon Club, World X Maker Space) to life with smooth cinematic Ken Burns motion,
 * drifting sunlit dust motes / coffee steam / warm bokeh, manga halftone freeze-frame,
 * horizontal film-strip cut to a companion World scene, and bundled studio lo-fi/jazzy indie grooves!
 *
 * Frame 0 (t = 0.00s) renders the exact crisp Editorial Anime Magazine Cover at 100% opacity
 * so Instagram's auto-selected Reel cover matches static 4-World posts seamlessly.
 *
 * 4 Beat-Synced Cinema Acts synchronized to mix_reel_sfx.py:
 *   Act 1 (0.00s - 3.20s): Crisp Anime Cover + smooth Ken Burns pan + floating sunlit dust motes
 *   Act 2 (3.20s - 6.10s): Cheeky pain-stat sticker pop + gentle zoom-in across primary world scene
 *   Act 2b(6.10s - 7.45s): Music break freeze-frame (manga screen-tone wash + bold twist punch banner)
 *   Act 3 (7.45s - 12.55s): Horizontal cinema wipe -> Companion World anime scene + sunlit bloom + solution checks
 *   Act 4 (12.55s - 16.00s): Soft anime bokeh studio end-card + big payoff + Olventech logo + domain/CTA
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
const WORLDS_DIR = path.join(ASSETS_DIR, 'worlds');

const b64File = (fp) => fs.readFileSync(fp).toString('base64');
const RAW_LOGO_SVG = fs.readFileSync(path.join(ASSETS_DIR, 'horizontal_dark.svg'), 'utf8')
  .replace(/<\?xml[\s\S]*?\?>/g, '')
  .replace(/<path[^>]*id="path1-3"[^>]*\/>/g, '');

function logoDataUri(inkHex = '#1C1510', cutoutHex = '#FAF1E2') {
  const svg = RAW_LOGO_SVG
    .replace(/style="fill:#000000;/g, `style="fill:${cutoutHex};`)
    .replace(/style="fill:#ffffff;/g, `style="fill:${inkHex};`)
    .replace(/fill="#ffffff"/g, `fill="${inkHex}"`);
  return 'data:image/svg+xml;base64,' + Buffer.from(svg, 'utf8').toString('base64');
}

function imgDataUri(fp) {
  const ext = path.extname(fp).toLowerCase();
  const mime = ext === '.png' ? 'image/png' : (ext === '.webp' ? 'image/webp' : 'image/jpeg');
  return `data:${mime};base64,${b64File(fp)}`;
}

function detectChrome() {
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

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

const COMPANION_SCENE_MAP = {
  'world_u_01_cafe_sunlit.jpg': 'world_x_01_maker_robotics.jpg',
  'world_u_02_cafe_rainy.jpg': 'world_u_03_cafe_rooftop.jpg',
  'world_u_03_cafe_rooftop.jpg': 'world_v_03_home_morning.jpg',
  'world_v_01_home_sunset.jpg': 'world_u_03_cafe_rooftop.jpg',
  'world_v_02_home_midnight.jpg': 'world_v_03_home_morning.jpg',
  'world_v_03_home_morning.jpg': 'world_x_02_maker_sunset.jpg',
  'world_w_01_hackathon_clean.jpg': 'world_x_01_maker_robotics.jpg',
  'world_w_02_hackathon_night.jpg': 'world_u_01_cafe_sunlit.jpg',
  'world_x_01_maker_robotics.jpg': 'world_u_03_cafe_rooftop.jpg',
  'world_x_02_maker_sunset.jpg': 'world_v_03_home_morning.jpg',
  'world_x_03_maker_nightlab.jpg': 'world_w_01_hackathon_clean.jpg',
};

const REEL_THEMES = {
  world_u_urban_cafe: {
    bg: '#FAF1E2', ink: '#1C1510', subInk: '#4B3E34', accent: '#D94E2A',
    tagBg: '#FFE380', tagInk: '#1C1510', frameBorder: '#1C1510', frameShadow: '#1C1510',
    pillLBg: '#FCE2D8', pillLInk: '#7A2010', pillRBg: '#CBF3DE', pillRInk: '#0D5236',
    calmBg: '#E6F5EC', calmInk: '#12211A', calmAccent: '#1D7A56',
    endBg: '#171310', endInk: '#FFF8EE', endAccent: '#FFE380',
    particleRgba: '255, 224, 150', isDarkCover: false, audio: 'zine_lofi_rhodes_coffee',
  },
  world_v_creator_setup: {
    bg: '#151828', ink: '#FFF7EA', subInk: '#C5CCE0', accent: '#FF9F43',
    tagBg: '#6EE7B7', tagInk: '#101820', frameBorder: '#FFF7EA', frameShadow: '#FF9F43',
    pillLBg: '#2C223B', pillLInk: '#FFC8D6', pillRBg: '#163532', pillRInk: '#93F5D2',
    calmBg: '#FAF1E2', calmInk: '#1C1510', calmAccent: '#D94E2A',
    endBg: '#111424', endInk: '#FFF7EA', endAccent: '#6EE7B7',
    particleRgba: '255, 198, 128', isDarkCover: true, audio: 'zine_tokyo_jazzhop_mint',
  },
  world_w_hackathon_club: {
    bg: '#E2EFFF', ink: '#101B2D', subInk: '#304463', accent: '#1D4ED8',
    tagBg: '#FFE36E', tagInk: '#101B2D', frameBorder: '#101B2D', frameShadow: '#101B2D',
    pillLBg: '#FFE2D8', pillLInk: '#8A2411', pillRBg: '#C8F6DF', pillRInk: '#0D5236',
    calmBg: '#FAF1E2', calmInk: '#1C1510', calmAccent: '#1D4ED8',
    endBg: '#101B2D', endInk: '#FFF9EE', endAccent: '#FFE36E',
    particleRgba: '255, 232, 148', isDarkCover: false, audio: 'zine_vulf_indie_funk',
  },
  world_x_maker_space: {
    bg: '#231A17', ink: '#FFF6EC', subInk: '#D6C4B8', accent: '#F97316',
    tagBg: '#93C5FD', tagInk: '#121826', frameBorder: '#FFF6EC', frameShadow: '#F97316',
    pillLBg: '#3D2520', pillLInk: '#FFD4C6', pillRBg: '#1D362B', pillRInk: '#A7F3D0',
    calmBg: '#E2EFFF', calmInk: '#101B2D', calmAccent: '#E04726',
    endBg: '#1C1412', endInk: '#FFF6EC', endAccent: '#F97316',
    particleRgba: '255, 210, 140', isDarkCover: true, audio: 'zine_bossa_studio_wink',
  },
};

const LEGACY_REEL_ALIAS = {
  zine_reel_cream: 'world_u_urban_cafe',
  zine_reel_butter: 'world_w_hackathon_club',
  zine_reel_mint: 'world_v_creator_setup',
  zine_reel_coral: 'world_x_maker_space',
  zine_reel_midnight: 'world_v_creator_setup',
  flow_bottleneck_zurich: 'world_u_urban_cafe',
  flow_wire_ledger_geneva: 'world_w_hackathon_club',
  flow_monolith_milan: 'world_v_creator_setup',
  flow_optics_milan: 'world_x_maker_space',
  flow_chronograph_geneva: 'world_v_creator_setup',
  physics_bottleneck: 'world_u_urban_cafe',
  domino_chain_reaction: 'world_v_creator_setup',
  alarm_storm_signal: 'world_v_creator_setup',
  laser_cash_shredder: 'world_w_hackathon_club',
  retry_storm_wave: 'world_x_maker_space',
};

function resolveReelAssets(spec, mode) {
  let primary = (spec.hero_art_path && fs.existsSync(spec.hero_art_path)) ? spec.hero_art_path : null;
  if (!primary) {
    const bank = WORLD_SCENE_FILES[mode] || WORLD_SCENE_FILES.world_u_urban_cafe;
    const seq = Math.abs(parseInt(spec.seq_index || process.env.OLVEN_SEQ_INDEX || '0', 10));
    const cand = path.join(WORLDS_DIR, bank[seq % bank.length]);
    primary = fs.existsSync(cand) ? cand : path.join(WORLDS_DIR, 'world_u_01_cafe_sunlit.jpg');
  }
  let secondary = (spec.hero_art_secondary_path && fs.existsSync(spec.hero_art_secondary_path))
    ? spec.hero_art_secondary_path
    : null;
  if (!secondary) {
    const baseName = path.basename(primary);
    const compName = COMPANION_SCENE_MAP[baseName] || 'world_x_01_maker_robotics.jpg';
    const cand2 = path.join(WORLDS_DIR, compName);
    secondary = fs.existsSync(cand2) ? cand2 : primary;
  }
  return { primary, secondary };
}

function resolveReelConfig(spec) {
  const rc = spec.physics_reel || {};
  const rawMode = spec.visual_archetype || rc.mode || spec.reel_mode || 'world_u_urban_cafe';
  const mode = REEL_THEMES[rawMode] ? rawMode : (LEGACY_REEL_ALIAS[rawMode] || 'world_u_urban_cafe');
  const lines = String(spec.poster_headline || "You don't need 11 SaaS\napps in a trench coat.").split('\n');
  const m0 = (spec.metrics && spec.metrics[0]) || { value: '1 APP', label: 'CLEAN' };
  const pillar = spec.content_pillar || 'P1_MARKET_STORY';
  const assets = resolveReelAssets(spec, mode);
  const theme = { ...REEL_THEMES[mode] };
  // Give twilight nightlab / midnight desk extra atmospheric groove variety
  if (path.basename(assets.primary).includes('nightlab')) {
    theme.audio = 'zine_midnight_groove_neon';
  }

  return {
    mode,
    theme,
    primaryArtUri: imgDataUri(assets.primary),
    secondaryArtUri: imgDataUri(assets.secondary),
    primarySceneName: path.basename(assets.primary),
    secondarySceneName: path.basename(assets.secondary),
    zineTag: String(rc.zineTag || spec.zine_tag || 'OLVEN TECH STUDIO').toUpperCase().slice(0, 28),
    setupLine1: rc.setupLine1 || (lines[0] || 'Too many tools.').trim(),
    setupLine2: rc.setupLine2 || (lines[1] || 'One clean fix.').trim(),
    subline: String(rc.subline || spec.poster_subline || '').trim(),
    accentWord: rc.accentWord || spec.poster_accent_word || (lines[1] || '').trim(),
    pillLeft: String(rc.pillLeft || spec.comic_pill_left || 'OLD CHAOS').toUpperCase().slice(0, 28),
    pillRight: String(rc.pillRight || spec.comic_pill_right || '1 CLEAN AI APP').toUpperCase().slice(0, 28),
    stuckStat: String(rc.stuckStat || spec.before_badge || 'STUCK IN CHAOS').toUpperCase().slice(0, 28),
    twistPunch: String(rc.twistPunch || 'SOMETHING BROKE.').toUpperCase().slice(0, 28),
    fixLine1: String(rc.fixLine1 || '1 CLEAN AI SYSTEM.').slice(0, 28),
    fixLine2: String(rc.fixLine2 || 'ZERO DUCT TAPE.').slice(0, 28),
    payoffBig: String(rc.payoffBig || `${m0.value} WIN.`).toUpperCase().slice(0, 22),
    payoffSub: String(rc.payoffSub || 'BUILT TO ACTUALLY SHIP.').toUpperCase().slice(0, 30),
    bottomPunch: String(rc.bottomPunch || spec.bottom_punch || 'Custom AI & software, built to actually ship.').slice(0, 52),
    cta: pillar === 'P3_DIRECT_OFFER' ? 'contact@olventech.com' : (rc.cta || 'olventech.com'),
  };
}

function buildAnimeCinemaHtml(cfg) {
  const fJakarta = b64File(path.join(ASSETS_DIR, 'PlusJakartaSans.woff2'));
  const fMono = b64File(path.join(ASSETS_DIR, 'IBMPlexMono.woff2'));
  const fPlayBI = b64File(path.join(ASSETS_DIR, 'PlayfairDisplay-BoldItalic.woff2'));

  const th = cfg.theme;
  const logoCoverUri = logoDataUri(th.ink, th.bg);
  const logoCalmUri = logoDataUri(th.calmInk, th.calmBg);
  const logoEndUri = logoDataUri(th.endInk, th.endBg);

  // Strip base64 URIs from embedded CFG JSON to keep script payload compact and pass separately
  const lightCfg = { ...cfg, primaryArtUri: '', secondaryArtUri: '' };

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: 'Plus Jakarta Sans'; src: url(data:font/woff2;base64,${fJakarta}) format('woff2'); font-weight: 400 800; }
    @font-face { font-family: 'IBM Plex Mono'; src: url(data:font/woff2;base64,${fMono}) format('woff2'); font-weight: 500 700; }
    @font-face { font-family: 'Playfair Display'; src: url(data:font/woff2;base64,${fPlayBI}) format('woff2'); font-weight: 700; font-style: italic; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: ${th.bg}; }
    canvas { display: block; width: ${WIDTH}px; height: ${HEIGHT}px; }
  </style></head><body>
  <canvas id="c" width="${WIDTH}" height="${HEIGHT}"></canvas>
  <script>
  const CFG = ${JSON.stringify(lightCfg)};
  const TH = CFG.theme;
  const W = ${WIDTH}, H = ${HEIGHT}, FPS = ${FPS};
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');

  const imgCoverLogo = new Image(); imgCoverLogo.src = ${JSON.stringify(logoCoverUri)};
  const imgCalmLogo  = new Image(); imgCalmLogo.src  = ${JSON.stringify(logoCalmUri)};
  const imgEndLogo   = new Image(); imgEndLogo.src   = ${JSON.stringify(logoEndUri)};
  const imgPrimary   = new Image(); imgPrimary.src   = ${JSON.stringify(cfg.primaryArtUri)};
  const imgSecondary = new Image(); imgSecondary.src = ${JSON.stringify(cfg.secondaryArtUri)};

  const ALL_IMAGES = [imgCoverLogo, imgCalmLogo, imgEndLogo, imgPrimary, imgSecondary];

  // Deterministic ambient sunlit dust motes / lo-fi sparkles
  const MOTES = Array.from({ length: 28 }, (_, i) => ({
    x: ((i * 197.3) % 1000) / 1000,
    y: ((i * 313.7 + 120) % 1000) / 1000,
    r: 2.2 + (i % 5) * 1.4,
    vx: ((i % 2 === 0 ? 1 : -1) * (0.008 + (i % 4) * 0.004)),
    vy: -(0.012 + (i % 6) * 0.0045),
    phase: i * 0.9,
  }));

  function clamp(v, a = 0, b = 1) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function easeOutCubic(t) { t = clamp(t); return 1 - Math.pow(1 - t, 3); }
  function easeOutBack(t) { t = clamp(t); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
  function easeInOutCubic(t) { t = clamp(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }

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

  function drawStickerTag(text, x, y, bg, ink, borderCol, shadowCol, rot = -0.015, fontSize = 20) {
    ctx.save();
    ctx.translate(x, y); ctx.rotate(rot);
    ctx.font = '700 ' + fontSize + 'px "IBM Plex Mono", monospace';
    const tw = ctx.measureText(text).width;
    const pw = tw + 36, ph = fontSize + 24;
    ctx.fillStyle = shadowCol;
    rrect(5, 5, pw, ph, 11); ctx.fill();
    ctx.fillStyle = bg; ctx.strokeStyle = borderCol; ctx.lineWidth = 2.8;
    rrect(0, 0, pw, ph, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, 18, ph / 2 + 1);
    ctx.restore();
    return pw;
  }

  function drawPill(text, x, y, bg, ink, borderCol, fontSize = 19) {
    ctx.save();
    ctx.font = '700 ' + fontSize + 'px "IBM Plex Mono", monospace';
    const tw = ctx.measureText(text).width;
    const pw = tw + 34, ph = fontSize + 20;
    ctx.fillStyle = bg; ctx.strokeStyle = borderCol; ctx.lineWidth = 2.2;
    rrect(x, y, pw, ph, ph / 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(text, x + 17, y + ph / 2 + 1);
    ctx.restore();
    return pw;
  }

  function drawCoverImage(img, x, y, w, h, zoom = 1.0, panX = 0.0, panY = 0.0) {
    if (!img || !img.complete || img.naturalWidth === 0) return;
    const iw = img.naturalWidth, ih = img.naturalHeight;
    const baseScale = Math.max(w / iw, h / ih) * zoom;
    const dw = iw * baseScale;
    const dh = ih * baseScale;
    const cx = x + w / 2 + panX * (dw - w) * 0.5;
    const cy = y + h / 2 + panY * (dh - h) * 0.5;
    ctx.drawImage(img, cx - dw / 2, cy - dh / 2, dw, dh);
  }

  function drawFramedAnimeWindow(img, x, y, w, h, zoom, panX, panY, t, opts = {}) {
    const borderCol = opts.borderCol || TH.frameBorder;
    const shadowCol = opts.shadowCol || TH.frameShadow;
    const radius = opts.radius || 24;

    ctx.save();
    // Graphic-novel crisp offset shadow
    ctx.fillStyle = shadowCol;
    rrect(x + 11, y + 11, w, h, radius); ctx.fill();

    // Clip into rounded art window
    rrect(x, y, w, h, radius);
    ctx.save();
    ctx.clip();
    drawCoverImage(img, x, y, w, h, zoom, panX, panY);

    // Subtle warm sunlit sheen sweep
    const sheenX = x + ((t * 90) % (w + 320)) - 160;
    const grad = ctx.createLinearGradient(sheenX - 120, y, sheenX + 120, y + h);
    grad.addColorStop(0, 'rgba(255, 248, 224, 0)');
    grad.addColorStop(0.5, 'rgba(255, 248, 224, 0.08)');
    grad.addColorStop(1, 'rgba(255, 248, 224, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    // Living floating golden dust motes / lo-fi sparkles
    const rgb = opts.particleRgba || TH.particleRgba || '255, 224, 150';
    for (const m of MOTES) {
      const mx = x + (((m.x + m.vx * t) % 1 + 1) % 1) * w;
      const my = y + (((m.y + m.vy * t) % 1 + 1) % 1) * h;
      const alpha = 0.22 + 0.34 * Math.abs(Math.sin(t * 1.4 + m.phase));
      ctx.fillStyle = 'rgba(' + rgb + ',' + alpha.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(mx, my, m.r, 0, Math.PI * 2); ctx.fill();
    }

    // Optional manga freeze-frame wash + screen-tone halftone dots (Act 2b)
    if (opts.freezeMix > 0) {
      const fm = clamp(opts.freezeMix);
      ctx.fillStyle = 'rgba(24, 20, 32, ' + (0.34 * fm).toFixed(2) + ')';
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = 'rgba(255, 227, 110, ' + (0.14 * fm).toFixed(2) + ')';
      for (let gx = x + 16; gx < x + w; gx += 22) {
        for (let gy = y + 16; gy < y + h; gy += 22) {
          ctx.beginPath(); ctx.arc(gx, gy, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // Subtle crisp inner highlight vignette
    const vig = ctx.createRadialGradient(x + w / 2, y + h / 2, w * 0.32, x + w / 2, y + h / 2, w * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.14)');
    ctx.fillStyle = vig;
    ctx.fillRect(x, y, w, h);
    ctx.restore();

    // Crisp studio ink border
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 3.5;
    rrect(x, y, w, h, radius); ctx.stroke();
    ctx.restore();
  }

  function drawEditorialHeadline(line1, line2, accentWord, x, y, maxW, inkCol, accentCol) {
    let fz = 78;
    const maxLen = Math.max(line1.length, line2.length);
    if (maxLen > 21) fz = 70;
    if (maxLen > 25) fz = 64;
    const lh = Math.round(fz * 1.12);
    const lines = [line1, line2];
    const accLower = String(accentWord || '').trim().toLowerCase();

    ctx.textBaseline = 'top';
    lines.forEach((ln, idx) => {
      const ly = y + idx * lh;
      const lower = ln.toLowerCase();
      const pos = accLower ? lower.indexOf(accLower) : -1;
      if (pos >= 0) {
        const before = ln.slice(0, pos);
        const match = ln.slice(pos, pos + accentWord.length);
        const after = ln.slice(pos + accentWord.length);
        let cx = x;
        ctx.font = '800 ' + fz + 'px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = inkCol; ctx.textAlign = 'left';
        if (before) { ctx.fillText(before, cx, ly); cx += ctx.measureText(before).width; }
        ctx.font = 'italic 700 ' + (fz + 2) + 'px "Playfair Display", Georgia, serif';
        ctx.fillStyle = accentCol;
        ctx.fillText(match, cx, ly - 3); cx += ctx.measureText(match).width;
        if (after) {
          ctx.font = '800 ' + fz + 'px "Plus Jakarta Sans", sans-serif';
          ctx.fillStyle = inkCol;
          ctx.fillText(after, cx, ly);
        }
      } else {
        ctx.font = '800 ' + fz + 'px "Plus Jakarta Sans", sans-serif';
        ctx.fillStyle = inkCol; ctx.textAlign = 'left';
        ctx.fillText(ln, x, ly, maxW);
      }
    });
    return y + lines.length * lh;
  }

  function wrapLines(text, maxW, font) {
    ctx.font = font;
    const words = String(text || '').split(/\\s+/).filter(Boolean);
    const lines = [];
    let cur = '';
    for (const w of words) {
      const test = cur ? cur + ' ' + w : w;
      if (ctx.measureText(test).width > maxW && cur) { lines.push(cur); cur = w; }
      else cur = test;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawFooter(y, inkCol, subCol, ruleAlpha, punch, domain) {
    ctx.save();
    ctx.fillStyle = TH.isDarkCover && inkCol === TH.ink ? 'rgba(255,247,234,0.20)' : 'rgba(22,22,22,0.16)';
    ctx.fillRect(68, y, W - 136, 2);
    ctx.font = '800 25px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = inkCol; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(punch, 68, y + 22, 650);
    ctx.font = '600 20px "IBM Plex Mono", monospace';
    ctx.fillStyle = subCol; ctx.textAlign = 'right';
    ctx.fillText(domain, W - 68, y + 25);
    ctx.restore();
  }

  function drawAct1And2(t) {
    ctx.fillStyle = TH.bg;
    ctx.fillRect(0, 0, W, H);

    // Top Header Bar (Frame-0 exact match with static posters!)
    if (imgCoverLogo.complete && imgCoverLogo.naturalWidth > 0) {
      const lh = 42, lw = imgCoverLogo.naturalWidth * (lh / imgCoverLogo.naturalHeight);
      ctx.drawImage(imgCoverLogo, 68, 96, lw, lh);
    }
    ctx.font = '700 19px "IBM Plex Mono", monospace';
    const tagW = ctx.measureText(CFG.zineTag).width + 36;
    drawStickerTag(CFG.zineTag, W - 68 - tagW, 92, TH.tagBg, TH.tagInk, TH.frameBorder, TH.frameShadow, -0.015, 19);

    // Editorial 2-line Headline + Subline (weight 600 avoids Linux Skia canvas variable-font hinting quirks)
    const headEndY = drawEditorialHeadline(CFG.setupLine1, CFG.setupLine2, CFG.accentWord, 68, 196, W - 136, TH.ink, TH.accent);
    let cursorY = headEndY + 20;
    if (CFG.subline) {
      const subFont = '600 27px "Plus Jakarta Sans", sans-serif';
      const subLines = wrapLines(CFG.subline, W - 144, subFont).slice(0, 2);
      ctx.font = subFont; ctx.fillStyle = TH.subInk; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
      subLines.forEach((sl, i) => ctx.fillText(sl, 68, cursorY + i * 38));
      cursorY += subLines.length * 38 + 28;
    } else {
      cursorY += 20;
    }

    // Slim Contrast Pill Bar (sits cleanly ABOVE artwork so zero anime details are covered!)
    const pillBorder = TH.isDarkCover ? 'rgba(255,247,234,0.34)' : TH.frameBorder;
    const p1w = drawPill(CFG.pillLeft, 68, cursorY, TH.pillLBg, TH.pillLInk, pillBorder, 18);
    ctx.font = '800 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = TH.subInk; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('→', 68 + p1w + 16, cursorY + 19);
    drawPill(CFG.pillRight, 68 + p1w + 52, cursorY, TH.pillRBg, TH.pillRInk, pillBorder, 18);

    // Crisp 4:3-proportioned Living Framed Anime World Window (944 x 756)
    const artY = cursorY + 64;
    const artH = 756;
    const isFreeze = t >= 6.10;
    const freezeT = isFreeze ? clamp((t - 6.10) / 0.25) : 0;
    const activeT = isFreeze ? 6.10 : t;
    const zoom = 1.02 + 0.10 * easeInOutCubic(activeT / 6.10);
    const panX = lerp(-0.35, 0.35, easeInOutCubic(activeT / 6.10));
    const panY = lerp(-0.08, 0.10, activeT / 6.10);

    drawFramedAnimeWindow(imgPrimary, 68, artY, W - 136, artH, zoom, panX, panY, activeT, {
      freezeMix: freezeT,
    });

    // Act 2 (3.20s+): Cheeky Pain-Stat Sticker pops cleanly below the anime window!
    if (t >= 3.20) {
      const popP = easeOutBack(clamp((t - 3.20) / 0.36));
      ctx.save();
      ctx.translate(W / 2, artY + artH + 116);
      ctx.scale(popP, popP);
      ctx.rotate(-0.022);
      ctx.font = '800 32px "IBM Plex Mono", monospace';
      const sw = ctx.measureText(CFG.stuckStat).width + 64;
      const sh = 78;
      ctx.fillStyle = TH.frameShadow;
      rrect(-sw / 2 + 7, -sh / 2 + 7, sw, sh, 16); ctx.fill();
      ctx.fillStyle = '#FFE36E'; ctx.strokeStyle = '#161616'; ctx.lineWidth = 3.2;
      rrect(-sw / 2, -sh / 2, sw, sh, 16); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#161616'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(CFG.stuckStat, 0, 2);
      ctx.restore();
    }

    // Act 2b (6.10s - 7.45s): Bold Manga Slanted Twist Banner snaps across bottom-third of scene!
    if (isFreeze) {
      const slam = easeOutBack(clamp((t - 6.10) / 0.30));
      ctx.save();
      ctx.translate(W / 2, artY + artH * 0.62);
      ctx.scale(slam, slam);
      ctx.rotate(-0.045);
      ctx.fillStyle = '#161616';
      ctx.fillRect(-W * 0.62, -62, W * 1.24, 132);
      ctx.fillStyle = '#E04726';
      ctx.fillRect(-W * 0.62, -70, W * 1.24, 128);
      ctx.font = '800 56px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = '#FFF9EE'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(CFG.twistPunch, 0, -4, W - 120);
      ctx.restore();
    }

    drawFooter(H - 132, TH.ink, TH.subInk, 0.16, CFG.bottomPunch, CFG.cta);
  }

  function drawAct3(t) {
    const localT = t - 7.45;
    ctx.fillStyle = TH.calmBg;
    ctx.fillRect(0, 0, W, H);

    // Top bar
    if (imgCalmLogo.complete && imgCalmLogo.naturalWidth > 0) {
      const lh = 42, lw = imgCalmLogo.naturalWidth * (lh / imgCalmLogo.naturalHeight);
      ctx.drawImage(imgCalmLogo, 68, 96, lw, lh);
    }
    const solTag = 'THE CLEAN FIX';
    ctx.font = '700 19px "IBM Plex Mono", monospace';
    const tw = ctx.measureText(solTag).width + 36;
    drawStickerTag(solTag, W - 68 - tw, 92, '#CBF3DE', '#0D5236', '#161616', '#161616', 0.015, 19);

    // Crisp Solution Headline with clean breathing room
    const slideIn = easeOutCubic(clamp(localT / 0.45));
    ctx.save();
    ctx.globalAlpha = slideIn;
    ctx.translate(0, (1 - slideIn) * 32);
    ctx.font = '800 66px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = TH.calmInk; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.fillText(CFG.fixLine1, 68, 206, W - 136);
    ctx.font = 'italic 700 68px "Playfair Display", Georgia, serif';
    ctx.fillStyle = TH.calmAccent;
    ctx.fillText(CFG.fixLine2, 68, 294, W - 136);
    ctx.restore();

    // Companion World Anime Scene (4:3 proportioned, zero clipping!)
    const artY = 430, artH = 756;
    const zoom = 1.03 + 0.08 * easeOutCubic(clamp(localT / 5.1));
    const panX = lerp(0.32, -0.32, clamp(localT / 5.1));
    const panY = lerp(0.06, -0.06, clamp(localT / 5.1));
    drawFramedAnimeWindow(imgSecondary, 68, artY, W - 136, artH, zoom, panX, panY, t, {
      borderCol: '#161616', shadowCol: '#161616', particleRgba: '255, 238, 172',
    });

    // Animated Checkmark Badges popping in cleanly at 7.95s & 8.30s (synced with mix_reel_sfx.py ticks!)
    const checks = [
      { at: 7.95, text: '✓  ' + CFG.pillRight, y: artY + artH + 74 },
      { at: 8.30, text: '✓  BUILT TO SHIP IN WEEKS', y: artY + artH + 172 },
    ];
    for (const c of checks) {
      if (t >= c.at) {
        const p = easeOutBack(clamp((t - c.at) / 0.34));
        ctx.save();
        ctx.translate(W / 2, c.y + 34);
        ctx.scale(p, p);
        ctx.font = '700 26px "IBM Plex Mono", monospace';
        const bw = Math.min(W - 136, ctx.measureText(c.text).width + 64);
        const bh = 68;
        ctx.fillStyle = '#161616';
        rrect(-bw / 2 + 6, -bh / 2 + 6, bw, bh, 15); ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.strokeStyle = '#161616'; ctx.lineWidth = 3;
        rrect(-bw / 2, -bh / 2, bw, bh, 15); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#0D5236'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(c.text, 0, 2, bw - 32);
        ctx.restore();
      }
    }

    drawFooter(H - 132, TH.calmInk, '#3C4A42', 0.16, CFG.bottomPunch, CFG.cta);
  }

  function drawAct4(t) {
    const localT = t - 12.55;
    const p = easeOutCubic(clamp(localT / 0.45));

    // Warm darkened anime scene softly glowing behind end-card
    ctx.fillStyle = TH.endBg;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalAlpha = 0.24;
    drawCoverImage(imgSecondary, 0, 0, W, H, 1.16 + 0.04 * (localT / 3.45), 0, 0);
    ctx.restore();

    const ov = ctx.createLinearGradient(0, 0, 0, H);
    ov.addColorStop(0, 'rgba(16, 15, 22, 0.72)');
    ov.addColorStop(0.5, 'rgba(16, 15, 22, 0.84)');
    ov.addColorStop(1, 'rgba(16, 15, 22, 0.94)');
    ctx.fillStyle = ov;
    ctx.fillRect(0, 0, W, H);

    // Floating warm golden bokeh dust
    for (const m of MOTES) {
      const mx = (((m.x + m.vx * t) % 1 + 1) % 1) * W;
      const my = (((m.y + m.vy * t) % 1 + 1) % 1) * H;
      const alpha = 0.16 + 0.26 * Math.abs(Math.sin(t * 1.6 + m.phase));
      ctx.fillStyle = 'rgba(255, 226, 145,' + alpha.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(mx, my, m.r * 1.4, 0, Math.PI * 2); ctx.fill();
    }

    // Center Graphic-Novel Payoff Card
    ctx.save();
    ctx.globalAlpha = p;
    ctx.translate(0, (1 - p) * 36);

    // Crisp miniature framed anime thumbnail peek at top of card
    const thumbW = 620, thumbH = 380;
    drawFramedAnimeWindow(imgPrimary, (W - thumbW) / 2, 260, thumbW, thumbH, 1.06, 0, 0, t, {
      borderCol: '#FFF7EA', shadowCol: TH.endAccent, radius: 20,
    });

    ctx.font = '800 108px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = TH.endAccent; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(CFG.payoffBig, W / 2, 742, W - 120);

    ctx.font = '700 42px "IBM Plex Mono", monospace';
    ctx.fillStyle = TH.endInk;
    ctx.fillText(CFG.payoffSub, W / 2, 878, W - 120);

    // Crisp divider rule
    ctx.fillStyle = 'rgba(255, 247, 234, 0.24)';
    ctx.fillRect(W / 2 - 140, 982, 280, 2);

    // Olventech vector mark
    if (imgEndLogo.complete && imgEndLogo.naturalWidth > 0) {
      const lh = 58, lw = imgEndLogo.naturalWidth * (lh / imgEndLogo.naturalHeight);
      ctx.drawImage(imgEndLogo, (W - lw) / 2, 1054, lw, lh);
    }

    ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = 'rgba(255, 247, 234, 0.86)';
    ctx.fillText(CFG.bottomPunch, W / 2, 1152, W - 120);

    // Tactile CTA Pill
    ctx.font = '700 32px "IBM Plex Mono", monospace';
    const ctaW = ctx.measureText(CFG.cta).width + 80;
    const ctaH = 82;
    const ctaX = (W - ctaW) / 2, ctaY = 1252;
    ctx.fillStyle = TH.endAccent;
    rrect(ctaX + 6, ctaY + 6, ctaW, ctaH, 18); ctx.fill();
    ctx.fillStyle = '#FFF9EE'; ctx.strokeStyle = '#161616'; ctx.lineWidth = 3;
    rrect(ctaX, ctaY, ctaW, ctaH, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#161616'; ctx.textBaseline = 'middle';
    ctx.fillText(CFG.cta, W / 2, ctaY + ctaH / 2 + 2);

    ctx.restore();
  }

  window.renderFrame = function(frameIdx) {
    const t = frameIdx / FPS;
    ctx.clearRect(0, 0, W, H);

    if (t < 7.45) {
      drawAct1And2(t);
    } else if (t < 12.55) {
      const wipeP = easeInOutCubic(clamp((t - 7.45) / 0.42));
      if (wipeP < 1) {
        drawAct1And2(7.44);
        ctx.save();
        const wx = W * (1 - wipeP);
        ctx.beginPath(); ctx.rect(wx, 0, W - wx, H); ctx.clip();
        drawAct3(t);
        ctx.restore();
        // Crisp dark ink wipe divider edge
        ctx.fillStyle = '#161616';
        ctx.fillRect(wx - 4, 0, 8, H);
      } else {
        drawAct3(t);
      }
    } else {
      const fadeP = easeOutCubic(clamp((t - 12.55) / 0.35));
      if (fadeP < 1) {
        drawAct3(12.54);
        ctx.save(); ctx.globalAlpha = fadeP; drawAct4(t); ctx.restore();
      } else {
        drawAct4(t);
      }
    }
  };

  Promise.all([
    document.fonts.ready,
    ...ALL_IMAGES.map((im) => im.complete && im.naturalWidth > 0
      ? Promise.resolve()
      : new Promise((res) => { im.onload = res; im.onerror = res; })),
  ]).then(() => {
    window.renderFrame(0);
    window.__VIDEO_READY__ = true;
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
  const audioPath = path.join(outDir, '_score_80.m4a');
  execFileSync('python3', [path.join(__dirname, 'mix_reel_sfx.py'), String(DURATION), audioPath, audioMode], { stdio: 'inherit' });

  const outMp4 = path.join(outDir, 'walkthrough-video.mp4');
  const browser = await chromium.launch({
    executablePath: detectChrome(),
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
    await page.setContent(buildAnimeCinemaHtml(cfg), { waitUntil: 'load' });
    await page.waitForFunction(() => window.__VIDEO_READY__ === true);

    const ff = spawn('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(FPS), '-i', '-',
      '-i', audioPath,
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.1',
      '-pix_fmt', 'yuv420p', '-crf', '18', '-preset', 'medium',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-c:a', 'copy', '-shortest', '-movflags', '+faststart',
      outMp4,
    ]);

    let ffErr = '';
    ff.stderr.on('data', (d) => { ffErr += d.toString(); });
    const ffDone = new Promise((resolve, reject) => {
      ff.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}: ${ffErr}`))));
      ff.on('error', reject);
    });

    const client = await page.context().newCDPSession(page);
    for (let f = 0; f < TOTAL_FRAMES; f++) {
      await page.evaluate((idx) => window.renderFrame(idx), f);
      const { data } = await client.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
      const buf = Buffer.from(data, 'base64');
      if (!ff.stdin.write(buf)) {
        await new Promise((r) => ff.stdin.once('drain', r));
      }
    }
    ff.stdin.end();
    await ffDone;
    await page.close();
    console.log(
      `[Olven 8.0 4-World Anime Reel OK] ${outMp4} (${DURATION}s @ ${FPS}fps, world=${cfg.mode}, ` +
      `scenes=${cfg.primarySceneName} -> ${cfg.secondarySceneName}, audio=${audioMode})`
    );
  } finally {
    await browser.close();
    fs.rmSync(audioPath, { force: true });
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
