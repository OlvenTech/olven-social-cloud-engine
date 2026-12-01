#!/usr/bin/env node
/**
 * Olven Tech 8.1 — Immersive 4-World Anime Storybook / Motion-Comic Reel Engine
 * (16.0s, 480 animated frames @ 30fps, 1080x1920, H.264 High Rec.709 + 192k AAC)
 *
 * Keeps the exact 4 Lofi Anime Worlds (World U Cafe, World V Creator Setup,
 * World W Tech Club & Hackathon, World X Maker Space) and turns each Reel into a
 * true full-bleed 9:16 anime comic / picture-book story episode:
 *   - Full-bleed intimate anime camera framing gliding between characters
 *   - Crisp hand-inked comic speech bubbles, thought clouds & spiky lightbulb bubbles
 *     anchored to exact per-scene speaker coordinates (never covering faces!)
 *   - Warm graphic-novel narration boxes + smooth word-by-word dialogue reveals
 *   - World-accurate atmospheric FX (rain streaks, golden sunbeams, floating dust motes,
 *     coffee steam wisps, and radial manga focus speed-lines on the 6.10s twist!)
 *   - Crisp manga gutter page-turn wipes across a 3-world journey (Panel 1 -> 2 -> 3)
 *   - Studio lo-fi / jazzy indie music + synced comic bubble pops & page-turn swishes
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

// Cross-world 3-panel visual journey per opening scene
const STORY_TRILOGIES = {
  'world_u_01_cafe_sunlit.jpg':     ['world_u_01_cafe_sunlit.jpg',     'world_v_02_home_midnight.jpg',    'world_x_01_maker_robotics.jpg'],
  'world_u_02_cafe_rainy.jpg':      ['world_u_02_cafe_rainy.jpg',      'world_w_02_hackathon_night.jpg',  'world_u_03_cafe_rooftop.jpg'],
  'world_u_03_cafe_rooftop.jpg':    ['world_u_03_cafe_rooftop.jpg',    'world_v_01_home_sunset.jpg',      'world_x_02_maker_sunset.jpg'],
  'world_v_01_home_sunset.jpg':     ['world_v_01_home_sunset.jpg',     'world_w_01_hackathon_clean.jpg',  'world_u_03_cafe_rooftop.jpg'],
  'world_v_02_home_midnight.jpg':   ['world_v_02_home_midnight.jpg',   'world_w_02_hackathon_night.jpg',  'world_v_03_home_morning.jpg'],
  'world_v_03_home_morning.jpg':    ['world_v_03_home_morning.jpg',    'world_u_01_cafe_sunlit.jpg',      'world_x_02_maker_sunset.jpg'],
  'world_w_01_hackathon_clean.jpg': ['world_w_01_hackathon_clean.jpg', 'world_v_02_home_midnight.jpg',    'world_x_01_maker_robotics.jpg'],
  'world_w_02_hackathon_night.jpg': ['world_w_02_hackathon_night.jpg', 'world_x_03_maker_nightlab.jpg',   'world_u_03_cafe_rooftop.jpg'],
  'world_x_01_maker_robotics.jpg':  ['world_x_01_maker_robotics.jpg',  'world_w_01_hackathon_clean.jpg',  'world_u_03_cafe_rooftop.jpg'],
  'world_x_02_maker_sunset.jpg':    ['world_x_02_maker_sunset.jpg',    'world_v_01_home_sunset.jpg',      'world_v_03_home_morning.jpg'],
  'world_x_03_maker_nightlab.jpg':  ['world_x_03_maker_nightlab.jpg',  'world_u_02_cafe_rainy.jpg',       'world_w_01_hackathon_clean.jpg'],
};

// Exact calibrated camera & character head anchors (normalized 0..1 on 1200x900 artwork)
// so every speech bubble tail points accurately at a real character without blocking faces!
const SCENE_CAMERA_ANCHORS = {
  'world_u_01_cafe_sunlit.jpg':     { mood: 'sunlit',   panA: -0.45, panB: 0.62,  headA: [0.32, 0.34], headB: [0.81, 0.34], solo: false },
  'world_u_02_cafe_rainy.jpg':      { mood: 'rainy',    panA: -0.48, panB: 0.44,  headA: [0.27, 0.51], headB: [0.76, 0.52], solo: false },
  'world_u_03_cafe_rooftop.jpg':    { mood: 'sunlit',   panA: -0.32, panB: 0.36,  headA: [0.36, 0.43], headB: [0.73, 0.45], solo: false },
  'world_v_01_home_sunset.jpg':     { mood: 'sunset',   panA: -0.18, panB: 0.12,  headA: [0.40, 0.44], headB: [0.42, 0.44], solo: true  },
  'world_v_02_home_midnight.jpg':   { mood: 'midnight', panA: -0.12, panB: 0.14,  headA: [0.47, 0.47], headB: [0.47, 0.47], solo: true  },
  'world_v_03_home_morning.jpg':    { mood: 'sunlit',   panA: 0.15,  panB: 0.32,  headA: [0.64, 0.40], headB: [0.64, 0.40], solo: true  },
  'world_w_01_hackathon_clean.jpg': { mood: 'sunlit',   panA: -0.44, panB: 0.42,  headA: [0.28, 0.39], headB: [0.79, 0.37], solo: false },
  'world_w_02_hackathon_night.jpg': { mood: 'midnight', panA: -0.38, panB: 0.34,  headA: [0.30, 0.47], headB: [0.72, 0.46], solo: false },
  'world_x_01_maker_robotics.jpg':  { mood: 'sunlit',   panA: -0.10, panB: 0.48,  headA: [0.47, 0.40], headB: [0.84, 0.36], solo: false },
  'world_x_02_maker_sunset.jpg':    { mood: 'sunset',   panA: -0.22, panB: 0.40,  headA: [0.42, 0.46], headB: [0.80, 0.46], solo: false },
  'world_x_03_maker_nightlab.jpg':  { mood: 'midnight', panA: -0.05, panB: 0.32,  headA: [0.53, 0.38], headB: [0.70, 0.37], solo: false },
};

const WORLD_THEMES = {
  world_u_urban_cafe:     { accent: '#D94E2A', tagBg: '#FFE380', endBg: '#171310', endAccent: '#FFE380', audio: 'zine_lofi_rhodes_coffee' },
  world_v_creator_setup:  { accent: '#FF9F43', tagBg: '#6EE7B7', endBg: '#111424', endAccent: '#6EE7B7', audio: 'zine_tokyo_jazzhop_mint' },
  world_w_hackathon_club: { accent: '#1D4ED8', tagBg: '#FFE36E', endBg: '#101B2D', endAccent: '#FFE36E', audio: 'zine_vulf_indie_funk' },
  world_x_maker_space:    { accent: '#F97316', tagBg: '#93C5FD', endBg: '#1C1412', endAccent: '#F97316', audio: 'zine_bossa_studio_wink' },
};

const LEGACY_REEL_ALIAS = {
  zine_reel_cream: 'world_u_urban_cafe',
  zine_reel_butter: 'world_w_hackathon_club',
  zine_reel_mint: 'world_v_creator_setup',
  zine_reel_coral: 'world_x_maker_space',
  zine_reel_midnight: 'world_v_creator_setup',
  physics_bottleneck: 'world_u_urban_cafe',
  laser_cash_shredder: 'world_w_hackathon_club',
  domino_chain_reaction: 'world_v_creator_setup',
  retry_storm_wave: 'world_x_maker_space',
  alarm_storm_signal: 'world_v_creator_setup',
};

// Hand-crafted hilarious anime story scripts for well-known topic slugs + smart synthesizer for any live topic!
const BUILTIN_STORIES = {
  'eleven-saas-apps-in-a-trench-coat': {
    panel1_narration: 'Tuesday, 2:14 PM · Monthly SaaS renewal day.',
    panel1_bubble_a: 'Wait... we just got billed $14,000 across 11 different apps?!',
    panel1_bubble_b: 'And half the team forgot their password to 6 of them.',
    panel2_narration: 'Late that night, 14 browser tabs deep...',
    panel2_bubble_a: 'We only click 15% of the features and STILL pay per seat.',
    panel2_twist_bubble: 'Wait... what if we built ONE clean AI app instead?!',
    panel3_narration: '3 weeks later · One custom system shipped.',
    panel3_bubble_a: 'One login. AI handles the busywork automatically.',
    panel3_bubble_b: 'Wait... we can cancel all 11 renewals today?!',
  },
  'friday-ai-demo-melts-by-monday': {
    panel1_narration: 'Friday, 4:50 PM · Fresh off a 20-minute AI prototype.',
    panel1_bubble_a: 'Built this whole AI app in 20 minutes! Slack is losing it!',
    panel1_bubble_b: 'Looks clean... wait, did anyone test weird user inputs?',
    panel2_narration: 'Monday, 9:04 AM · 50 real users log in...',
    panel2_bubble_a: 'Someone uploaded a 14MB blurry PDF and it replied in raw JSON!',
    panel2_twist_bubble: 'Demos win applause. Real engineering wins Monday!',
    panel3_narration: 'After proper guardrails & backend engineering...',
    panel3_bubble_a: 'Validation, retries, and clean fallbacks are all live.',
    panel3_bubble_b: 'Finally — an AI app that survives real customers!',
  },
  'ai-agents-are-three-prompts': {
    panel1_narration: 'Product review · Auditing an "autonomous AI agent"...',
    panel1_bubble_a: 'So our "autonomous AI agent" crashed at 2 AM again...',
    panel1_bubble_b: 'Let me check the repo... wait, this is just 3 chained prompts?!',
    panel2_narration: 'Digging through fragile webhook zaps...',
    panel2_bubble_a: 'Zero schema checks. One bad JSON reply breaks the whole chain.',
    panel2_twist_bubble: 'Let AI reason — let real code enforce the rules!',
    panel3_narration: 'Rebuilt as a deterministic AI workflow...',
    panel3_bubble_a: 'Typed outputs, strict rails, and clean audit logs.',
    panel3_bubble_b: 'Less hype buzzwords, way more working automation.',
  },
  '400-slack-alerts-nobody-reads': {
    panel1_narration: '3:12 AM · Inside the #prod-alerts Slack channel...',
    panel1_bubble_a: '400 alerts overnight and we STILL missed the real outage?!',
    panel1_bubble_b: 'When every tiny hiccup screams, everybody hits mute.',
    panel2_narration: 'Staring at endless red notifications...',
    panel2_bubble_a: 'Half of these auto-recovered in 3 seconds anyway!',
    panel2_twist_bubble: 'Group the noise. Only page humans for real pain!',
    panel3_narration: 'One smart triage layer later...',
    panel3_bubble_a: '96% fewer pings. Only real customer-facing issues page us.',
    panel3_bubble_b: 'Wait... I can actually sleep through the night now?!',
  },
};

function synthesizeStoryFromSpec(spec) {
  const cs = spec.comic_story || {};
  const slug = String(spec.topic_slug || '').toLowerCase();
  const preset = BUILTIN_STORIES[slug] || {};
  const rc = spec.physics_reel || {};
  const head = String(spec.poster_headline || spec.headline || '').replace(/\n/g, ' ').trim();
  const sub = String(spec.poster_subline || '').trim();
  const leftPill = String(spec.comic_pill_left || rc.pillLeft || 'messy tools').trim();
  const rightPill = String(spec.comic_pill_right || rc.pillRight || 'one clean AI app').trim();
  const stuck = String(rc.stuckStat || spec.before_badge || 'stuck in manual chaos').trim();
  const twist = String(rc.twistPunch || 'There has to be a cleaner way!').trim();
  const fix1 = String(rc.fixLine1 || rightPill).trim();
  const fix2 = String(rc.fixLine2 || 'Built cleanly to ship').trim();

  const cleanSentence = (s) => {
    const t = String(s || '').trim();
    if (!t) return '';
    return t.charAt(0).toUpperCase() + t.slice(1);
  };

  return {
    panel1_narration: cs.panel1_narration || preset.panel1_narration || `Meanwhile · ${String(spec.zine_tag || 'Engineering Life').toLowerCase().replace(/\b\w/g, (m) => m.toUpperCase())}.`,
    panel1_bubble_a: cs.panel1_bubble_a || preset.panel1_bubble_a || `Wait... ${head}`,
    panel1_bubble_b: cs.panel1_bubble_b || preset.panel1_bubble_b || `Still juggling ${leftPill.toLowerCase()} every single week?`,
    panel2_narration: cs.panel2_narration || preset.panel2_narration || 'Later that night, trying to patch it together...',
    panel2_bubble_a: cs.panel2_bubble_a || preset.panel2_bubble_a || (sub.length <= 64 && sub.length > 15 ? sub : `${cleanSentence(stuck.toLowerCase())}... this duct tape won't last.`),
    panel2_twist_bubble: cs.panel2_twist_bubble || preset.panel2_twist_bubble || `Hold on — ${twist.toLowerCase().replace(/\.$/, '')}! Let's build ${rightPill.toLowerCase()}!`,
    panel3_narration: cs.panel3_narration || preset.panel3_narration || 'A few focused sprints later...',
    panel3_bubble_a: cs.panel3_bubble_a || preset.panel3_bubble_a || `${cleanSentence(fix1.toLowerCase())} ${cleanSentence(fix2.toLowerCase())}`,
    panel3_bubble_b: cs.panel3_bubble_b || preset.panel3_bubble_b || `Clean, fast, and the whole team actually loves using it!`,
  };
}

function resolveReelConfig(spec) {
  const rc = spec.physics_reel || {};
  const rawMode = spec.visual_archetype || rc.mode || spec.reel_mode || 'world_u_urban_cafe';
  const mode = WORLD_THEMES[rawMode] ? rawMode : (LEGACY_REEL_ALIAS[rawMode] || 'world_u_urban_cafe');
  const theme = { ...WORLD_THEMES[mode] };

  let p1 = (spec.hero_art_path && fs.existsSync(spec.hero_art_path)) ? spec.hero_art_path : null;
  if (!p1) {
    const bank = WORLD_SCENE_FILES[mode] || WORLD_SCENE_FILES.world_u_urban_cafe;
    const seq = Math.abs(parseInt(spec.seq_index || process.env.OLVEN_SEQ_INDEX || '0', 10));
    p1 = path.join(WORLDS_DIR, bank[seq % bank.length]);
  }
  const base1 = path.basename(p1);
  const trilogy = STORY_TRILOGIES[base1] || [base1, 'world_v_02_home_midnight.jpg', 'world_x_01_maker_robotics.jpg'];

  const p2 = (spec.hero_art_mid_path && fs.existsSync(spec.hero_art_mid_path))
    ? spec.hero_art_mid_path
    : path.join(WORLDS_DIR, trilogy[1]);
  const p3 = (spec.hero_art_secondary_path && fs.existsSync(spec.hero_art_secondary_path))
    ? spec.hero_art_secondary_path
    : path.join(WORLDS_DIR, trilogy[2]);

  if (base1.includes('nightlab')) theme.audio = 'zine_midnight_groove_neon';

  const lines = String(spec.poster_headline || "You don't need 11 SaaS\napps in a trench coat.").split('\n');
  const m0 = (spec.metrics && spec.metrics[0]) || { value: '1 APP', label: 'CLEAN' };
  const pillar = spec.content_pillar || 'P1_MARKET_STORY';

  return {
    mode,
    theme,
    story: synthesizeStoryFromSpec(spec),
    scenes: [
      { uri: imgDataUri(p1), name: path.basename(p1), anchor: SCENE_CAMERA_ANCHORS[path.basename(p1)] || SCENE_CAMERA_ANCHORS['world_u_01_cafe_sunlit.jpg'] },
      { uri: imgDataUri(p2), name: path.basename(p2), anchor: SCENE_CAMERA_ANCHORS[path.basename(p2)] || SCENE_CAMERA_ANCHORS['world_v_02_home_midnight.jpg'] },
      { uri: imgDataUri(p3), name: path.basename(p3), anchor: SCENE_CAMERA_ANCHORS[path.basename(p3)] || SCENE_CAMERA_ANCHORS['world_x_01_maker_robotics.jpg'] },
    ],
    zineTag: String(rc.zineTag || spec.zine_tag || 'OLVEN TECH STORY').toUpperCase().slice(0, 28),
    titleLine1: (rc.setupLine1 || lines[0] || '').trim(),
    titleLine2: (rc.setupLine2 || lines[1] || '').trim(),
    accentWord: rc.accentWord || spec.poster_accent_word || (lines[1] || '').trim(),
    payoffBig: String(rc.payoffBig || `${m0.value} WIN.`).toUpperCase().slice(0, 22),
    payoffSub: String(rc.payoffSub || 'BUILT TO ACTUALLY SHIP.').toUpperCase().slice(0, 30),
    bottomPunch: String(rc.bottomPunch || spec.bottom_punch || 'Custom AI & software, built around your team.').slice(0, 52),
    cta: pillar === 'P3_DIRECT_OFFER' ? 'contact@olventech.com' : (rc.cta || 'olventech.com'),
  };
}

function buildStorybookHtml(cfg) {
  const fJakarta = b64File(path.join(ASSETS_DIR, 'PlusJakartaSans.woff2'));
  const fMono = b64File(path.join(ASSETS_DIR, 'IBMPlexMono.woff2'));
  const fPlayBI = b64File(path.join(ASSETS_DIR, 'PlayfairDisplay-BoldItalic.woff2'));

  const logoLightUri = logoDataUri('#FFF8EE', '#161412');
  const logoDarkUri = logoDataUri('#181512', '#FAF2DF');

  const lightCfg = {
    ...cfg,
    scenes: cfg.scenes.map((s) => ({ name: s.name, anchor: s.anchor })),
  };

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: 'Plus Jakarta Sans'; src: url(data:font/woff2;base64,${fJakarta}) format('woff2'); font-weight: 400 800; }
    @font-face { font-family: 'IBM Plex Mono'; src: url(data:font/woff2;base64,${fMono}) format('woff2'); font-weight: 500 700; }
    @font-face { font-family: 'Playfair Display'; src: url(data:font/woff2;base64,${fPlayBI}) format('woff2'); font-weight: 700; font-style: italic; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: ${WIDTH}px; height: ${HEIGHT}px; overflow: hidden; background: #141210; }
    canvas { display: block; width: ${WIDTH}px; height: ${HEIGHT}px; }
  </style></head><body>
  <canvas id="c" width="${WIDTH}" height="${HEIGHT}"></canvas>
  <script>
  const CFG = ${JSON.stringify(lightCfg)};
  const TH = CFG.theme;
  const ST = CFG.story;
  const W = ${WIDTH}, H = ${HEIGHT}, FPS = ${FPS};
  const canvas = document.getElementById('c');
  const ctx = canvas.getContext('2d');

  const imgLogoLight = new Image(); imgLogoLight.src = ${JSON.stringify(logoLightUri)};
  const imgLogoDark  = new Image(); imgLogoDark.src  = ${JSON.stringify(logoDarkUri)};
  const sceneImgs = [
    Object.assign(new Image(), { src: ${JSON.stringify(cfg.scenes[0].uri)} }),
    Object.assign(new Image(), { src: ${JSON.stringify(cfg.scenes[1].uri)} }),
    Object.assign(new Image(), { src: ${JSON.stringify(cfg.scenes[2].uri)} }),
  ];
  const ALL_IMAGES = [imgLogoLight, imgLogoDark, ...sceneImgs];

  // Atmospheric particles (dust motes, rain drops, warm coffee steam)
  const MOTES = Array.from({ length: 34 }, (_, i) => ({
    x: ((i * 197.3) % 1000) / 1000,
    y: ((i * 313.7 + 90) % 1000) / 1000,
    r: 2.5 + (i % 5) * 1.6,
    vx: ((i % 2 === 0 ? 1 : -1) * (0.008 + (i % 4) * 0.005)),
    vy: -(0.014 + (i % 6) * 0.005),
    phase: i * 0.83,
  }));
  const RAINDROPS = Array.from({ length: 55 }, (_, i) => ({
    x: ((i * 173.1) % 1000) / 1000,
    y: ((i * 419.7) % 1000) / 1000,
    len: 36 + (i % 4) * 18,
    speed: 0.72 + (i % 5) * 0.14,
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

  function wrapWords(text, maxW, font) {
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

  // Draws full-bleed anime scene and returns helper worldToScreen(nx, ny)
  function drawFullBleedAnimeScene(img, mood, zoom, panX, panY, t, speedLinesAlpha = 0) {
    const iw = img.naturalWidth || 1200, ih = img.naturalHeight || 900;
    const baseScale = Math.max(W / iw, H / ih) * zoom;
    const dw = iw * baseScale;
    const dh = ih * baseScale;
    const ox = W / 2 - dw / 2 - panX * (dw - W) * 0.5;
    const oy = H / 2 - dh / 2 - panY * (dh - H) * 0.5;

    ctx.drawImage(img, ox, oy, dw, dh);

    // Living atmospheric FX matching scene mood
    ctx.save();
    if (mood === 'rainy') {
      ctx.strokeStyle = 'rgba(215, 232, 255, 0.34)';
      ctx.lineWidth = 2.2;
      for (const rd of RAINDROPS) {
        const rx = ((rd.x - t * 0.12) % 1 + 1) % 1 * W;
        const ry = ((rd.y + t * rd.speed) % 1) * H;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - rd.len * 0.24, ry + rd.len);
        ctx.stroke();
      }
    } else if (mood === 'midnight') {
      for (const m of MOTES) {
        const mx = (((m.x + m.vx * t) % 1 + 1) % 1) * W;
        const my = (((m.y + m.vy * t) % 1 + 1) % 1) * H;
        const a = 0.18 + 0.36 * Math.abs(Math.sin(t * 1.8 + m.phase));
        ctx.fillStyle = 'rgba(255, 212, 132,' + a.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(mx, my, m.r * 1.4, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // Sunlit / Sunset warm sunbeam sheen + floating golden dust motes
      const beamX = W * 0.2 + Math.sin(t * 0.45) * 90;
      const g = ctx.createLinearGradient(beamX, 0, beamX + 420, H * 0.72);
      g.addColorStop(0, 'rgba(255, 244, 200, 0.14)');
      g.addColorStop(0.5, 'rgba(255, 232, 165, 0.05)');
      g.addColorStop(1, 'rgba(255, 232, 165, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      for (const m of MOTES) {
        const mx = (((m.x + m.vx * t) % 1 + 1) % 1) * W;
        const my = (((m.y + m.vy * t) % 1 + 1) % 1) * H;
        const a = 0.20 + 0.36 * Math.abs(Math.sin(t * 1.5 + m.phase));
        ctx.fillStyle = 'rgba(255, 240, 185,' + a.toFixed(2) + ')';
        ctx.beginPath(); ctx.arc(mx, my, m.r, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Dramatic manga radial focus speed-lines on the twist/lightbulb beat!
    if (speedLinesAlpha > 0.01) {
      ctx.save();
      ctx.translate(W / 2, H * 0.52);
      const count = 46;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.sin(t * 14 + i) * 0.015;
        const rInner = 460 + (i % 4) * 65;
        const rOuter = 1280;
        ctx.strokeStyle = 'rgba(24, 20, 18, ' + (0.26 * speedLinesAlpha).toFixed(2) + ')';
        ctx.lineWidth = 2.2 + (i % 3) * 1.4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * rInner, Math.sin(ang) * rInner);
        ctx.lineTo(Math.cos(ang) * rOuter, Math.sin(ang) * rOuter);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Subtle cinema gradient top & bottom so narration & page border feel like a printed graphic novel
    const topFade = ctx.createLinearGradient(0, 0, 0, 310);
    topFade.addColorStop(0, 'rgba(14, 12, 10, 0.56)');
    topFade.addColorStop(1, 'rgba(14, 12, 10, 0)');
    ctx.fillStyle = topFade;
    ctx.fillRect(0, 0, W, 310);

    const botFade = ctx.createLinearGradient(0, H - 300, 0, H);
    botFade.addColorStop(0, 'rgba(14, 12, 10, 0)');
    botFade.addColorStop(1, 'rgba(14, 12, 10, 0.72)');
    ctx.fillStyle = botFade;
    ctx.fillRect(0, H - 300, W, 300);

    // Crisp manga panel inner border frame
    ctx.strokeStyle = 'rgba(255, 250, 240, 0.85)';
    ctx.lineWidth = 10;
    ctx.strokeRect(26, 26, W - 52, H - 52);
    ctx.strokeStyle = '#181512';
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, W - 64, H - 64);
    ctx.restore();

    return {
      toScreen(nx, ny) {
        return [ox + nx * dw, oy + ny * dh];
      },
    };
  }

  // Warm cream picture-book narration box (top safe-zone)
  function drawNarrationBox(text, y, alpha = 1) {
    if (!text || alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = clamp(alpha);
    const font = 'italic 700 30px "Playfair Display", Georgia, serif';
    const lines = wrapWords(text, W - 210, font).slice(0, 2);
    ctx.font = font;
    const maxTw = Math.max(...lines.map((l) => ctx.measureText(l).width), 240);
    const bw = Math.min(W - 140, maxTw + 64);
    const bh = lines.length * 40 + 34;
    const bx = 68;

    ctx.fillStyle = '#181512';
    rrect(bx + 7, y + 7, bw, bh, 12); ctx.fill();
    ctx.fillStyle = '#FAF2DC';
    ctx.strokeStyle = '#181512'; ctx.lineWidth = 3.5;
    rrect(bx, y, bw, bh, 12); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#1E1915';
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    lines.forEach((ln, i) => ctx.fillText(ln, bx + 32, y + 17 + i * 40));
    ctx.restore();
  }

  // Expressive hand-inked comic speech / thought / shout bubble with speaker tail + word reveal!
  function drawComicBubble(opts) {
    const {
      text, cx, cy, targetX, targetY,
      style = 'speech', // 'speech' | 'thought' | 'idea'
      popProgress = 1,
      revealProgress = 1,
      maxW = 680,
      sfx = '',
    } = opts;
    if (popProgress <= 0.01 || !text) return;

    const scale = easeOutBack(clamp(popProgress));
    const font = style === 'idea'
      ? '800 38px "Plus Jakarta Sans", sans-serif'
      : '700 35px "Plus Jakarta Sans", sans-serif';
    const lh = style === 'idea' ? 48 : 45;
    const allLines = wrapWords(text, maxW - 76, font).slice(0, 3);
    ctx.font = font;
    const textW = Math.max(...allLines.map((l) => ctx.measureText(l).width), 200);
    const bw = Math.min(maxW, textW + 76);
    const bh = allLines.length * lh + 52;

    // Keep bubble cleanly inside Reels safe zone (avoid right-edge IG buttons & top/bottom UI)
    const bx = clamp(cx - bw / 2, 62, W - bw - 110);
    const by = clamp(cy - bh / 2, 270, H - bh - 330);
    const midX = bx + bw / 2;
    const midY = by + bh / 2;

    // Subtle word-by-word reveal for storybook pacing
    const totalChars = text.length;
    const showChars = Math.max(1, Math.round(totalChars * easeOutCubic(clamp(revealProgress))));

    ctx.save();
    ctx.translate(midX, midY);
    ctx.scale(scale, scale);
    ctx.translate(-midX, -midY);

    const fillCol = style === 'idea' ? '#FFE46B' : '#FFFDF8';
    const shadowCol = style === 'idea' ? '#D94E2A' : 'rgba(20, 16, 12, 0.88)';
    const inkCol = '#181512';

    // Draw comic pointer tail FIRST behind bubble body (or floating thought dots!)
    const tx = clamp(targetX, 90, W - 90);
    const ty = clamp(targetY, by + bh + 30, H - 180);

    if (style === 'thought') {
      const dots = [
        { f: 0.25, r: 15 },
        { f: 0.55, r: 11 },
        { f: 0.82, r: 7 },
      ];
      for (const d of dots) {
        const dx = lerp(midX, tx, d.f);
        const dy = lerp(by + bh - 4, ty, d.f);
        ctx.fillStyle = shadowCol;
        ctx.beginPath(); ctx.arc(dx + 4, dy + 4, d.r, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = fillCol; ctx.strokeStyle = inkCol; ctx.lineWidth = 3.5;
        ctx.beginPath(); ctx.arc(dx, dy, d.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
    } else {
      const baseAnchorX = clamp(tx, bx + 64, bx + bw - 64);
      const tailBaseY = by + bh - 6;
      const tipX = lerp(baseAnchorX, tx, 0.72);
      const tipY = Math.min(ty - 24, by + bh + 92);

      // Tail shadow
      ctx.fillStyle = shadowCol;
      ctx.beginPath();
      ctx.moveTo(baseAnchorX - 18 + 7, tailBaseY + 7);
      ctx.quadraticCurveTo(baseAnchorX - 4 + 7, tipY - 12 + 7, tipX + 7, tipY + 7);
      ctx.quadraticCurveTo(baseAnchorX + 20 + 7, tailBaseY + 26 + 7, baseAnchorX + 24 + 7, tailBaseY + 7);
      ctx.closePath();
      ctx.fill();

      // Main bubble offset shadow
      ctx.fillStyle = shadowCol;
      rrect(bx + 8, by + 8, bw, bh, 34); ctx.fill();

      // Tail fill & ink border
      ctx.fillStyle = fillCol; ctx.strokeStyle = inkCol; ctx.lineWidth = 4.2;
      ctx.beginPath();
      ctx.moveTo(baseAnchorX - 20, tailBaseY - 4);
      ctx.quadraticCurveTo(baseAnchorX - 4, tipY - 14, tipX, tipY);
      ctx.quadraticCurveTo(baseAnchorX + 20, tailBaseY + 24, baseAnchorX + 24, tailBaseY - 4);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    }

    if (style === 'thought') {
      ctx.fillStyle = shadowCol;
      rrect(bx + 8, by + 8, bw, bh, 42); ctx.fill();
    }

    // Bubble main body
    ctx.fillStyle = fillCol;
    ctx.strokeStyle = inkCol;
    ctx.lineWidth = style === 'idea' ? 4.8 : 4.2;
    rrect(bx, by, bw, bh, style === 'thought' ? 42 : 34);
    ctx.fill();
    ctx.stroke();

    // Seamlessly mask the top seam of the speech tail inside the bubble
    if (style !== 'thought') {
      const baseAnchorX = clamp(tx, bx + 64, bx + bw - 64);
      ctx.fillStyle = fillCol;
      ctx.fillRect(baseAnchorX - 19, by + bh - 12, 42, 11);
    }

    // Subtle accent top-left comic badge for idea/twist bubble
    if (style === 'idea') {
      ctx.save();
      ctx.translate(bx + 26, by - 18);
      ctx.rotate(-0.04);
      ctx.fillStyle = '#D94E2A'; ctx.strokeStyle = '#181512'; ctx.lineWidth = 3;
      rrect(0, 0, 178, 38, 10); ctx.fill(); ctx.stroke();
      ctx.font = '800 18px "IBM Plex Mono", monospace';
      ctx.fillStyle = '#FFFDF8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('LIGHTBULB!', 89, 20);
      ctx.restore();
    } else if (sfx) {
      ctx.save();
      ctx.translate(bx + bw - 18, by - 16);
      ctx.rotate(0.08);
      ctx.font = '800 24px "IBM Plex Mono", monospace';
      ctx.lineWidth = 6; ctx.strokeStyle = '#181512';
      ctx.strokeText(sfx, 0, 0);
      ctx.fillStyle = '#FFE46B';
      ctx.fillText(sfx, 0, 0);
      ctx.restore();
    }

    // Draw revealed comic text
    ctx.font = font;
    ctx.fillStyle = inkCol;
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    let remaining = showChars;
    allLines.forEach((ln, idx) => {
      if (remaining <= 0) return;
      const slice = ln.slice(0, remaining);
      remaining -= (ln.length + 1);
      ctx.fillText(slice, bx + 38, by + 26 + idx * lh);
    });

    ctx.restore();
  }

  // Opening Storybook Title Header Overlay (Frame-0 IG Grid Cover, glides cleanly away at 1.9s)
  function drawEpisodeHeader(t) {
    const outP = t > 1.75 ? easeInOutCubic(clamp((t - 1.75) / 0.45)) : 0;
    if (outP >= 1) return;
    ctx.save();
    ctx.globalAlpha = 1 - outP;
    ctx.translate(0, -outP * 240);

    // Crisp cream graphic-novel cover strip across top
    ctx.fillStyle = '#FAF2DF';
    ctx.fillRect(34, 34, W - 68, 316);
    ctx.fillStyle = '#181512';
    ctx.fillRect(34, 348, W - 68, 5);

    // Logo + Episode Tag
    if (imgLogoDark.complete && imgLogoDark.naturalWidth > 0) {
      const lh = 36, lw = imgLogoDark.naturalWidth * (lh / imgLogoDark.naturalHeight);
      ctx.drawImage(imgLogoDark, 68, 66, lw, lh);
    }
    ctx.font = '700 18px "IBM Plex Mono", monospace';
    const tagTxt = CFG.zineTag;
    const tw = ctx.measureText(tagTxt).width + 32;
    ctx.fillStyle = '#181512';
    rrect(W - 68 - tw + 4, 62 + 4, tw, 38, 9); ctx.fill();
    ctx.fillStyle = TH.tagBg; ctx.strokeStyle = '#181512'; ctx.lineWidth = 2.6;
    rrect(W - 68 - tw, 62, tw, 38, 9); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#181512'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(tagTxt, W - 68 - tw + 16, 82);

    // Bold 2-line Episode Headline
    let fz = 66;
    const maxLen = Math.max(CFG.titleLine1.length, CFG.titleLine2.length);
    if (maxLen > 22) fz = 58;
    const lh = Math.round(fz * 1.12);
    const accLow = String(CFG.accentWord || '').trim().toLowerCase();
    ctx.textBaseline = 'top';
    [CFG.titleLine1, CFG.titleLine2].forEach((ln, idx) => {
      const ly = 136 + idx * lh;
      const pos = accLow ? ln.toLowerCase().indexOf(accLow) : -1;
      if (pos >= 0) {
        const pre = ln.slice(0, pos), mid = ln.slice(pos, pos + CFG.accentWord.length), post = ln.slice(pos + CFG.accentWord.length);
        let cx = 68;
        ctx.font = '800 ' + fz + 'px "Plus Jakarta Sans", sans-serif'; ctx.fillStyle = '#181512';
        if (pre) { ctx.fillText(pre, cx, ly); cx += ctx.measureText(pre).width; }
        ctx.font = 'italic 700 ' + (fz + 2) + 'px "Playfair Display", Georgia, serif'; ctx.fillStyle = TH.accent;
        ctx.fillText(mid, cx, ly - 3); cx += ctx.measureText(mid).width;
        if (post) { ctx.font = '800 ' + fz + 'px "Plus Jakarta Sans", sans-serif'; ctx.fillStyle = '#181512'; ctx.fillText(post, cx, ly); }
      } else {
        ctx.font = '800 ' + fz + 'px "Plus Jakarta Sans", sans-serif'; ctx.fillStyle = '#181512';
        ctx.fillText(ln, 68, ly, W - 136);
      }
    });
    ctx.restore();
  }

  // Subtle persistent bottom storyboard progress strip + brand mark (inside cinema frame)
  function drawStoryProgressBar(t, panelIdx) {
    ctx.save();
    if (imgLogoLight.complete && imgLogoLight.naturalWidth > 0) {
      const lh = 28, lw = imgLogoLight.naturalWidth * (lh / imgLogoLight.naturalHeight);
      ctx.globalAlpha = 0.92;
      ctx.drawImage(imgLogoLight, 68, H - 114, lw, lh);
    }
    ctx.font = '700 18px "IBM Plex Mono", monospace';
    ctx.fillStyle = 'rgba(255, 250, 240, 0.88)';
    ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText('PART ' + (panelIdx + 1) + ' / 3  ·  ' + CFG.cta.toUpperCase(), W - 68, H - 100);

    // Sleek 3-segment manga chapter progress bar
    const segW = (W - 136 - 24) / 3;
    const segTimes = [[0, 4.20], [4.20, 7.45], [7.45, 12.60]];
    for (let i = 0; i < 3; i++) {
      const sx = 68 + i * (segW + 12);
      const sy = H - 68;
      ctx.fillStyle = 'rgba(255, 250, 240, 0.28)';
      rrect(sx, sy, segW, 6, 3); ctx.fill();
      const frac = clamp((t - segTimes[i][0]) / (segTimes[i][1] - segTimes[i][0]));
      if (frac > 0) {
        ctx.fillStyle = TH.tagBg;
        rrect(sx, sy, segW * frac, 6, 3); ctx.fill();
      }
    }
    ctx.restore();
  }

  // PANEL 1 (0.00s - 4.20s): Relatable Problem Setup + 2-Character Dialogue
  function drawPanel1(t) {
    const s = CFG.scenes[0];
    const anc = s.anchor;
    // Camera starts framed on Speaker A, then smoothly glides across the room to Speaker B at 1.95s!
    const panProgress = easeInOutCubic(clamp((t - 1.85) / 0.75));
    const panX = lerp(anc.panA, anc.panB, panProgress) + Math.sin(t * 0.6) * 0.02;
    const zoom = lerp(1.04, 1.12, clamp(t / 4.20));
    const cam = drawFullBleedAnimeScene(sceneImgs[0], anc.mood, zoom, panX, 0.04, t, 0);

    const [ax, ay] = cam.toScreen(anc.headA[0], anc.headA[1]);
    const [bx, by] = cam.toScreen(anc.headB[0], anc.headB[1]);

    // Frame-0 cover header glides out cleanly as Speaker B enters
    drawEpisodeHeader(t);
    if (t >= 1.95) {
      drawNarrationBox(ST.panel1_narration, 92, clamp((t - 1.95) / 0.35));
    }

    // Speech Bubble #1 (appears immediately on Frame 0.45s — also visible at gentle preview alpha on Frame 0? Keep crisp on 0.00s!)
    const b1Start = 0.0;
    const b1Fade = t > 2.15 ? 1 - clamp((t - 2.15) / 0.25) : 1;
    if (b1Fade > 0.02) {
      ctx.save();
      ctx.globalAlpha = b1Fade;
      drawComicBubble({
        text: ST.panel1_bubble_a,
        cx: clamp(ax + 40, 380, 620),
        cy: 500,
        targetX: ax,
        targetY: ay,
        style: 'speech',
        popProgress: t === 0 ? 1 : clamp((t - b1Start) / 0.28 + 0.35),
        revealProgress: t === 0 ? 1 : clamp((t - 0.10) / 0.75),
        sfx: t > 0.35 ? '!?' : '',
      });
      ctx.restore();
    }

    // Speech Bubble #2 (Reply across the table/room at 2.25s!)
    if (t >= 2.25) {
      drawComicBubble({
        text: ST.panel1_bubble_b,
        cx: clamp(bx - 60, 410, 660),
        cy: 500,
        targetX: bx,
        targetY: by,
        style: anc.solo ? 'thought' : 'speech',
        popProgress: clamp((t - 2.25) / 0.28),
        revealProgress: clamp((t - 2.30) / 0.75),
      });
    }

    drawStoryProgressBar(t, 0);
  }

  // PANEL 2 (4.20s - 7.45s): Complication & 6.10s Lightbulb Turning Point
  function drawPanel2(t) {
    const localT = t - 4.20;
    const s = CFG.scenes[1];
    const anc = s.anchor;
    const isTwist = t >= 6.10;
    const twistP = isTwist ? clamp((t - 6.10) / 0.28) : 0;

    const panX = lerp(anc.panA, anc.panB, easeInOutCubic(clamp(localT / 3.25)));
    const zoom = 1.06 + 0.08 * clamp(localT / 1.9) + (isTwist ? 0.09 * easeOutCubic(twistP) : 0);
    const cam = drawFullBleedAnimeScene(sceneImgs[1], anc.mood, zoom, panX, 0.02, t, twistP);

    const [ax, ay] = cam.toScreen(anc.headA[0], anc.headA[1]);
    const [bx, by] = cam.toScreen(anc.headB[0], anc.headB[1]);

    drawNarrationBox(ST.panel2_narration, 92, clamp(localT / 0.30));

    // Bubble #3 (4.55s - 6.08s): Relatable pain / thought cloud
    const b3Fade = isTwist ? 1 - clamp((t - 6.10) / 0.16) : 1;
    if (t >= 4.50 && b3Fade > 0.02) {
      ctx.save();
      ctx.globalAlpha = b3Fade;
      drawComicBubble({
        text: ST.panel2_bubble_a,
        cx: clamp(ax + 30, 390, 630),
        cy: 470,
        targetX: ax,
        targetY: ay,
        style: anc.solo ? 'thought' : 'speech',
        popProgress: clamp((t - 4.50) / 0.28),
        revealProgress: clamp((t - 4.55) / 0.75),
        sfx: '*SIGH*',
      });
      ctx.restore();
    }

    // Bubble #4 (6.10s - 7.45s): Spiky Yellow Lightbulb Twist synced to music break!
    if (isTwist) {
      drawComicBubble({
        text: ST.panel2_twist_bubble,
        cx: W / 2 - 20,
        cy: 485,
        targetX: bx,
        targetY: by,
        style: 'idea',
        popProgress: clamp((t - 6.10) / 0.28),
        revealProgress: clamp((t - 6.12) / 0.55),
        maxW: 760,
      });
    }

    drawStoryProgressBar(t, 1);
  }

  // PANEL 3 (7.45s - 12.60s): Joyful Music Drop + Shipped Breakthrough Dialogue
  function drawPanel3(t) {
    const localT = t - 7.45;
    const s = CFG.scenes[2];
    const anc = s.anchor;
    const panProgress = easeInOutCubic(clamp((t - 9.75) / 0.75));
    const panX = lerp(anc.panA, anc.panB, panProgress);
    const zoom = lerp(1.03, 1.11, clamp(localT / 5.15));
    const cam = drawFullBleedAnimeScene(sceneImgs[2], anc.mood, zoom, panX, 0.02, t, 0);

    const [ax, ay] = cam.toScreen(anc.headA[0], anc.headA[1]);
    const [bx, by] = cam.toScreen(anc.headB[0], anc.headB[1]);

    drawNarrationBox(ST.panel3_narration, 92, clamp(localT / 0.30));

    // Speech Bubble #5 (8.00s): Engineer showing clean shipped fix
    const b5Fade = t >= 10.05 ? 1 - clamp((t - 10.05) / 0.22) : 1;
    if (t >= 7.95 && b5Fade > 0.02) {
      ctx.save();
      ctx.globalAlpha = b5Fade;
      drawComicBubble({
        text: ST.panel3_bubble_a,
        cx: clamp(ax + 30, 390, 620),
        cy: 470,
        targetX: ax,
        targetY: ay,
        style: 'speech',
        popProgress: clamp((t - 7.95) / 0.28),
        revealProgress: clamp((t - 8.00) / 0.80),
        sfx: 'SHIPPED!',
      });
      ctx.restore();
    }

    // Speech Bubble #6 (10.15s): Delighted teammate reaction
    if (t >= 10.15) {
      drawComicBubble({
        text: ST.panel3_bubble_b,
        cx: clamp(bx - 40, 410, 660),
        cy: 480,
        targetX: bx,
        targetY: by,
        style: 'speech',
        popProgress: clamp((t - 10.15) / 0.28),
        revealProgress: clamp((t - 10.20) / 0.75),
        sfx: '✨',
      });
    }

    drawStoryProgressBar(t, 2);
  }

  // PANEL 4 (12.60s - 16.00s): Cozy Anime Storybook Epilogue + 3-World Mini Comic Strip Recap
  function drawPanel4(t) {
    const localT = t - 12.60;
    const p = easeOutCubic(clamp(localT / 0.45));

    ctx.fillStyle = TH.endBg;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.globalAlpha = 0.22;
    const iw = sceneImgs[2].naturalWidth || 1200, ih = sceneImgs[2].naturalHeight || 900;
    const sc = Math.max(W / iw, H / ih) * 1.12;
    ctx.drawImage(sceneImgs[2], (W - iw * sc) / 2, (H - ih * sc) / 2, iw * sc, ih * sc);
    ctx.restore();

    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(16, 14, 20, 0.70)');
    grad.addColorStop(0.5, 'rgba(16, 14, 20, 0.84)');
    grad.addColorStop(1, 'rgba(16, 14, 20, 0.95)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Floating warm bokeh particles
    for (const m of MOTES) {
      const mx = (((m.x + m.vx * t) % 1 + 1) % 1) * W;
      const my = (((m.y + m.vy * t) % 1 + 1) % 1) * H;
      const a = 0.16 + 0.26 * Math.abs(Math.sin(t * 1.6 + m.phase));
      ctx.fillStyle = 'rgba(255, 228, 150,' + a.toFixed(2) + ')';
      ctx.beginPath(); ctx.arc(mx, my, m.r * 1.4, 0, Math.PI * 2); ctx.fill();
    }

    ctx.save();
    ctx.globalAlpha = p;
    ctx.translate(0, (1 - p) * 34);

    // 3-Panel Mini Comic Strip Recap of the Episode's 3 Worlds!
    const stripW = 292, stripH = 220, gap = 22;
    const startX = (W - (stripW * 3 + gap * 2)) / 2;
    const stripY = 300;
    sceneImgs.forEach((im, idx) => {
      const sx = startX + idx * (stripW + gap);
      ctx.save();
      ctx.fillStyle = TH.endAccent;
      rrect(sx + 6, stripY + 6, stripW, stripH, 14); ctx.fill();
      rrect(sx, stripY, stripW, stripH, 14);
      ctx.save(); ctx.clip();
      const s = Math.max(stripW / (im.naturalWidth || 1200), stripH / (im.naturalHeight || 900));
      const dw = (im.naturalWidth || 1200) * s, dh = (im.naturalHeight || 900) * s;
      ctx.drawImage(im, sx + (stripW - dw) / 2, stripY + (stripH - dh) / 2, dw, dh);
      ctx.restore();
      ctx.strokeStyle = '#FFF8EE'; ctx.lineWidth = 3.5;
      rrect(sx, stripY, stripW, stripH, 14); ctx.stroke();
      ctx.restore();
    });

    ctx.font = '800 104px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = TH.endAccent; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(CFG.payoffBig, W / 2, 650, W - 120);

    ctx.font = '700 40px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#FFF8EE';
    ctx.fillText(CFG.payoffSub, W / 2, 786, W - 120);

    ctx.fillStyle = 'rgba(255, 248, 238, 0.24)';
    ctx.fillRect(W / 2 - 140, 892, 280, 2);

    if (imgLogoLight.complete && imgLogoLight.naturalWidth > 0) {
      const lh = 56, lw = imgLogoLight.naturalWidth * (lh / imgLogoLight.naturalHeight);
      ctx.drawImage(imgLogoLight, (W - lw) / 2, 964, lw, lh);
    }

    ctx.font = '600 30px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = 'rgba(255, 248, 238, 0.88)';
    ctx.fillText(CFG.bottomPunch, W / 2, 1064, W - 120);

    ctx.font = '700 32px "IBM Plex Mono", monospace';
    const ctaW = ctx.measureText(CFG.cta).width + 82;
    const ctaH = 82;
    const ctaX = (W - ctaW) / 2, ctaY = 1170;
    ctx.fillStyle = TH.endAccent;
    rrect(ctaX + 6, ctaY + 6, ctaW, ctaH, 18); ctx.fill();
    ctx.fillStyle = '#FFF9EE'; ctx.strokeStyle = '#181512'; ctx.lineWidth = 3;
    rrect(ctaX, ctaY, ctaW, ctaH, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#181512'; ctx.textBaseline = 'middle';
    ctx.fillText(CFG.cta, W / 2, ctaY + ctaH / 2 + 2);
    ctx.restore();
  }

  // Manga Page-Turn Gutter Wipe Transition
  function drawWipeTransition(drawOld, drawNew, progress) {
    const p = easeInOutCubic(clamp(progress));
    drawOld();
    const wx = W * (1 - p);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(wx + 70, 0);
    ctx.lineTo(W + 100, 0);
    ctx.lineTo(W + 100, H);
    ctx.lineTo(wx - 70, H);
    ctx.closePath();
    ctx.clip();
    drawNew();
    ctx.restore();

    // Bold black-and-cream comic gutter bar along wipe seam
    ctx.save();
    ctx.strokeStyle = '#181512'; ctx.lineWidth = 22;
    ctx.beginPath(); ctx.moveTo(wx + 70, -10); ctx.lineTo(wx - 70, H + 10); ctx.stroke();
    ctx.strokeStyle = '#FAF2DF'; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(wx + 70, -10); ctx.lineTo(wx - 70, H + 10); ctx.stroke();
    ctx.restore();
  }

  window.renderFrame = function(frameIdx) {
    const t = frameIdx / FPS;
    ctx.clearRect(0, 0, W, H);

    if (t < 4.20) {
      drawPanel1(t);
    } else if (t < 4.55) {
      drawWipeTransition(() => drawPanel1(4.19), () => drawPanel2(t), (t - 4.20) / 0.35);
    } else if (t < 7.45) {
      drawPanel2(t);
    } else if (t < 7.82) {
      drawWipeTransition(() => drawPanel2(7.44), () => drawPanel3(t), (t - 7.45) / 0.37);
    } else if (t < 12.60) {
      drawPanel3(t);
    } else if (t < 12.95) {
      const fp = easeOutCubic((t - 12.60) / 0.35);
      drawPanel3(12.59);
      ctx.save(); ctx.globalAlpha = fp; drawPanel4(t); ctx.restore();
    } else {
      drawPanel4(t);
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
  const audioPath = path.join(outDir, '_score_81.m4a');
  execFileSync('python3', [path.join(__dirname, 'mix_reel_sfx.py'), String(DURATION), audioPath, audioMode], { stdio: 'inherit' });

  const outMp4 = path.join(outDir, 'walkthrough-video.mp4');
  const browser = await chromium.launch({
    executablePath: detectChrome(),
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    const page = await browser.newPage({ viewport: { width: WIDTH, height: HEIGHT }, deviceScaleFactor: 1 });
    await page.setContent(buildStorybookHtml(cfg), { waitUntil: 'load' });
    await page.waitForFunction(() => window.__VIDEO_READY__ === true);

    const ff = spawn('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-f', 'image2pipe', '-vcodec', 'mjpeg', '-r', String(FPS), '-i', '-',
      '-i', audioPath,
      '-map', '0:v:0', '-map', '1:a:0',
      '-c:v', 'libx264', '-profile:v', 'high', '-level', '4.1',
      '-pix_fmt', 'yuv420p', '-crf', '23', '-preset', 'medium',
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
      `[Olven 8.1 Anime Storybook Reel OK] ${outMp4} (${DURATION}s @ ${FPS}fps, world=${cfg.mode}, ` +
      `journey=${cfg.scenes.map((s) => s.name).join(' -> ')}, audio=${audioMode})`
    );
  } finally {
    await browser.close();
    fs.rmSync(audioPath, { force: true });
  }
}

main().catch((err) => { console.error(err); process.exit(1); });
