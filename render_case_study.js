#!/usr/bin/env node
/**
 * Olven Tech 11.0 — 2027 Magazine-Cover & Cinema Poster Engine
 *
 * Replaces flat wireframe SVG boxes with 4 rotated 2027 viral editorial cover layouts
 * showcasing bespoke Gemini AI cinema photography (hero_art.png) or a lush 3D-lit
 * procedural architectural studio render when offline:
 *   1. cinema_bleed_cover        — Full-bleed AI keyframe + cinema scrim + mixed Serif/Sans cover typography
 *   2. editorial_split_magazine  — Asymmetric Wired x A24 magazine spread + giant hero stat + rounded cinema frame
 *   3. floating_glass_hud        — Atmospheric studio canvas + floating rounded cinema card + Before->After glass pill
 *   4. high_impact_stat_cover    — Massive 200px impact number monolith + cinema inset + bold editorial hook
 *
 * Renders all 4 platform formats cleanly with zero EXIF/AI metadata:
 *   instagram.png (1080x1350), linkedin.png (1200x1200), facebook.png (1620x1080), x.png (1920x1080)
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
const F_SERIF = fs.existsSync(path.join(ASSETS_DIR, 'InstrumentSerif-Regular.woff2')) ? b64(path.join(ASSETS_DIR, 'InstrumentSerif-Regular.woff2')) : F_JAKARTA;
const F_SERIF_IT = fs.existsSync(path.join(ASSETS_DIR, 'InstrumentSerif-Italic.woff2')) ? b64(path.join(ASSETS_DIR, 'InstrumentSerif-Italic.woff2')) : F_SERIF;
const LOGO_WHITE = 'data:image/png;base64,' + b64(path.join(ASSETS_DIR, 'logo_white_on_black.png'));
const LOGO_BLACK = 'data:image/png;base64,' + b64(path.join(ASSETS_DIR, 'logo_black_on_white.png'));

const PLATFORMS = [
  { name: 'instagram.png', width: 1080, height: 1350, isWide: false },
  { name: 'linkedin.png',  width: 1200, height: 1200, isWide: false },
  { name: 'facebook.png',  width: 1620, height: 1080, isWide: true },
  { name: 'x.png',         width: 1920, height: 1080, isWide: true },
];

const WORLDS = {
  cinema_obsidian_cobalt: {
    isDark: true, bg: '#06080E', bg2: '#0D1220', fg: '#FFFFFF', dim: '#94A3B8',
    surface: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.16)',
    accent: '#0070FF', accentGlow: 'rgba(0,112,255,0.38)', logo: LOGO_WHITE,
  },
  editorial_ivory_crimson: {
    isDark: false, bg: '#F5F3EC', bg2: '#EAE6DC', fg: '#0B0C10', dim: '#57534E',
    surface: '#FFFFFF', border: 'rgba(11,12,16,0.14)',
    accent: '#E62424', accentGlow: 'rgba(230,36,36,0.22)', logo: LOGO_BLACK,
  },
  cinema_carbon_emerald: {
    isDark: true, bg: '#080B0A', bg2: '#101815', fg: '#FFFFFF', dim: '#9CA3AF',
    surface: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.16)',
    accent: '#00E676', accentGlow: 'rgba(0,230,118,0.34)', logo: LOGO_WHITE,
  },
  editorial_paper_amber: {
    isDark: false, bg: '#EFECE3', bg2: '#E5E0D3', fg: '#0C0D12', dim: '#52525B',
    surface: '#FAF8F3', border: 'rgba(12,13,18,0.14)',
    accent: '#E07000', accentGlow: 'rgba(224,112,0,0.24)', logo: LOGO_BLACK,
  },
  // Legacy aliases mapped cleanly onto 2027 studio palettes
  mono_pure_black:    { isDark: true,  bg: '#06080E', bg2: '#0E121B', fg: '#FFFFFF', dim: '#94A3B8', surface: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.16)', accent: '#0070FF', accentGlow: 'rgba(0,112,255,0.36)', logo: LOGO_WHITE },
  mono_obsidian_grid: { isDark: true,  bg: '#090B0E', bg2: '#12161E', fg: '#FFFFFF', dim: '#9CA3AF', surface: 'rgba(255,255,255,0.06)', border: 'rgba(255,255,255,0.16)', accent: '#00E676', accentGlow: 'rgba(0,230,118,0.34)', logo: LOGO_WHITE },
  mono_pure_white:    { isDark: false, bg: '#F5F3EC', bg2: '#EAE6DC', fg: '#0B0C10', dim: '#57534E', surface: '#FFFFFF', border: 'rgba(11,12,16,0.14)', accent: '#E62424', accentGlow: 'rgba(230,36,36,0.22)', logo: LOGO_BLACK },
  mono_arch_gray:     { isDark: false, bg: '#EFECE3', bg2: '#E4DFD2', fg: '#0C0D12', dim: '#52525B', surface: '#FAF8F3', border: 'rgba(12,13,18,0.14)', accent: '#E07000', accentGlow: 'rgba(224,112,0,0.24)', logo: LOGO_BLACK },
};

const VALID_LAYOUTS = new Set([
  'cinema_bleed_cover',
  'editorial_split_magazine',
  'floating_glass_hud',
  'high_impact_stat_cover',
]);

function detectChrome() {
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function fileToDataUri(fp) {
  if (!fp || !fs.existsSync(fp)) return '';
  const ext = path.extname(fp).toLowerCase();
  return `data:${ext === '.png' ? 'image/png' : 'image/jpeg'};base64,${fs.readFileSync(fp).toString('base64')}`;
}

function highlightAccent(line, accentWord, accentHex) {
  const safe = esc(line);
  if (!accentWord) return safe;
  const sw = esc(accentWord);
  const idx = safe.toLowerCase().indexOf(sw.toLowerCase());
  if (idx === -1) return safe;
  return (
    safe.slice(0, idx) +
    `<span style="color:${accentHex};font-family:'Instrument Serif',Georgia,serif;font-style:italic;font-weight:400;font-size:1.12em;">${safe.slice(idx, idx + sw.length)}</span>` +
    safe.slice(idx + sw.length)
  );
}

// Lush procedural 3D studio art SVG used ONLY when no Gemini AI hero_art.png is present
function proceduralCinemaArt(p, heroStat, seedNum) {
  const a = p.accent;
  const darkBg = p.isDark ? '#0A0D16' : '#10131C';
  const ringRot = (seedNum * 37) % 180;
  return `<div style="position:relative;width:100%;height:100%;background:radial-gradient(circle at 72% 28%, ${p.accentGlow}, transparent 58%), radial-gradient(circle at 24% 78%, rgba(255,255,255,0.10), transparent 52%), linear-gradient(155deg, ${darkBg} 0%, #05060A 100%);overflow:hidden;">
    <svg viewBox="0 0 800 800" preserveAspectRatio="xMidYMid slice" style="width:100%;height:100%;display:block;">
      <defs>
        <radialGradient id="coreG" cx="42%" cy="38%" r="58%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.95"/>
          <stop offset="32%" stop-color="${a}" stop-opacity="0.85"/>
          <stop offset="72%" stop-color="${a}" stop-opacity="0.14"/>
          <stop offset="100%" stop-color="#000000" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="beamG" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.45"/>
          <stop offset="50%" stop-color="${a}" stop-opacity="0.75"/>
          <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.06"/>
        </linearGradient>
      </defs>
      <g opacity="0.12" stroke="#FFFFFF" stroke-width="1">
        ${Array.from({ length: 12 }, (_, i) => `<line x1="${i * 72}" y1="0" x2="${i * 72}" y2="800"/>`).join('')}
        ${Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="${i * 72}" x2="800" y2="${i * 72}"/>`).join('')}
      </g>
      <g transform="translate(400 390) rotate(${ringRot})">
        <ellipse cx="0" cy="0" rx="285" ry="118" fill="none" stroke="url(#beamG)" stroke-width="3.2"/>
        <ellipse cx="0" cy="0" rx="235" ry="235" fill="none" stroke="rgba(255,255,255,0.18)" stroke-width="1.5" stroke-dasharray="6 10"/>
        <ellipse cx="0" cy="0" rx="310" ry="88" transform="rotate(56)" fill="none" stroke="${a}" stroke-opacity="0.55" stroke-width="2.2"/>
        <ellipse cx="0" cy="0" rx="260" ry="145" transform="rotate(-42)" fill="none" stroke="rgba(255,255,255,0.28)" stroke-width="1.8"/>
      </g>
      <circle cx="400" cy="390" r="158" fill="url(#coreG)"/>
      <circle cx="400" cy="390" r="76" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.34)" stroke-width="1.8"/>
      <text x="400" y="408" text-anchor="middle" fill="#FFFFFF" font-family="Plus Jakarta Sans" font-size="52" font-weight="800" letter-spacing="-0.03em">${esc(heroStat)}</text>
    </svg>
  </div>`;
}

function artBoxHtml(heroUri, p, heroStat, seedNum) {
  if (heroUri) {
    return `<img src="${heroUri}" style="width:100%;height:100%;object-fit:cover;display:block;"/>`;
  }
  return proceduralCinemaArt(p, heroStat, seedNum);
}

function buildPosterHtml(spec, plat, heroUri) {
  const worldKey = WORLDS[spec.visual_archetype] ? spec.visual_archetype : 'cinema_obsidian_cobalt';
  const p = WORLDS[worldKey];
  const accent = spec.accent_hex || p.accent;
  const layout = VALID_LAYOUTS.has(spec.poster_layout) ? spec.poster_layout : 'cinema_bleed_cover';
  const W = plat.width, H = plat.height, isWide = plat.isWide;
  const pad = isWide ? 64 : 58;

  const l1 = (spec.poster_line1 || (spec.poster_headline || '').split('\n')[0] || spec.headline || 'AI Just Shifted.').trim();
  const l2 = (spec.poster_line2 || (spec.poster_headline || '').split('\n')[1] || 'Watch Closely.').trim();
  const accentWord = (spec.poster_accent_word || '').trim();
  const h1Html = highlightAccent(l1, accentWord, accent);
  const h2Html = highlightAccent(l2, accentWord, accent);
  const figLabel = esc((spec.figure_label || '2027 AI BRIEF').toUpperCase().slice(0, 44));
  const heroStat = String(spec.hero_stat || ((spec.reel_script && spec.reel_script.proof_rows && spec.reel_script.proof_rows[0] && spec.reel_script.proof_rows[0].val) || '10×')).slice(0, 10);
  const hookSub = esc((spec.reel_script && spec.reel_script.hook_sub) || (spec.verified_facts && spec.verified_facts[0]) || '');
  const sd = spec.screen_drama || (spec.reel_script && spec.reel_script.screen_drama) || {};
  const beforeLbl = esc(sd.before_label || 'OLD WAY');
  const beforeVal = esc(sd.before_val || 'SLOW');
  const afterLbl = esc(sd.after_label || '2027 AI');
  const afterVal = esc(sd.after_val || heroStat);
  const seedNum = Number(spec.seq_index || 1);

  const headPx = isWide ? 82 : (H >= 1300 ? 88 : 78);
  const footerDark = layout === 'cinema_bleed_cover' ? true : p.isDark;
  const footerLogo = footerDark ? LOGO_WHITE : LOGO_BLACK;
  const footerTextCol = footerDark ? 'rgba(255,255,255,0.72)' : 'rgba(11,12,16,0.62)';
  const footerRule = footerDark ? 'rgba(255,255,255,0.18)' : 'rgba(11,12,16,0.14)';

  const pillHtml = (darkPill) => `
    <div style="display:inline-flex;align-items:center;gap:12px;padding:11px 22px;border-radius:999px;background:${darkPill ? 'rgba(255,255,255,0.10)' : 'rgba(11,12,16,0.06)'};border:1.5px solid ${darkPill ? 'rgba(255,255,255,0.22)' : 'rgba(11,12,16,0.15)'};backdrop-filter:blur(12px);">
      <span style="width:10px;height:10px;border-radius:50%;background:${accent};box-shadow:0 0 12px ${accent};"></span>
      <span style="font-family:'IBM Plex Mono',monospace;font-size:19px;font-weight:700;letter-spacing:0.08em;color:${darkPill ? '#FFFFFF' : '#0B0C10'};">${figLabel}</span>
    </div>`;

  const footerHtml = `
    <div style="display:flex;align-items:center;justify-content:space-between;padding-top:22px;border-top:1.5px solid ${footerRule};">
      <img src="${footerLogo}" style="height:36px;width:auto;display:block;object-fit:contain;mix-blend-mode:${footerDark ? 'lighten' : 'multiply'};"/>
      <div style="display:flex;align-items:center;gap:10px;">
        <span style="width:8px;height:8px;border-radius:50%;background:#00E676;"></span>
        <span style="font-family:'IBM Plex Mono',monospace;font-size:20px;font-weight:600;color:${footerTextCol};">olventech.com</span>
      </div>
    </div>`;

  let bodyHtml = '';

  if (layout === 'cinema_bleed_cover') {
    bodyHtml = `
      <div style="position:absolute;inset:0;">${artBoxHtml(heroUri, p, heroStat, seedNum)}</div>
      <div style="position:absolute;inset:0;background:linear-gradient(180deg, rgba(5,7,12,0.72) 0%, rgba(5,7,12,0.18) 38%, rgba(5,7,12,0.76) 72%, rgba(5,7,12,0.95) 100%);"></div>
      <div style="position:relative;height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:${pad}px;">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          ${pillHtml(true)}
          <div style="padding:10px 24px;border-radius:16px;background:${accent};color:${accent === '#00E676' ? '#06070A' : '#FFFFFF'};font-family:'Plus Jakarta Sans',sans-serif;font-weight:800;font-size:30px;letter-spacing:-0.02em;box-shadow:0 12px 30px ${p.accentGlow};">${esc(heroStat)}</div>
        </div>
        <div style="display:flex;flex-direction:column;gap:26px;">
          <div style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:800;font-size:${headPx + 8}px;line-height:1.02;letter-spacing:-0.035em;color:#FFFFFF;text-shadow:0 8px 34px rgba(0,0,0,0.55);">
            <div>${h1Html}</div>
            <div style="margin-top:6px;">${h2Html}</div>
          </div>
          ${hookSub ? `<div style="font-family:'IBM Plex Mono',monospace;font-size:24px;font-weight:500;color:rgba(255,255,255,0.82);max-width:92%;">${hookSub.slice(0, 74)}</div>` : ''}
          ${footerHtml}
        </div>
      </div>`;
  } else if (layout === 'editorial_split_magazine') {
    const dir = isWide ? 'row' : 'column';
    bodyHtml = `
      <div style="position:relative;z-index:4;height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:${pad}px;background:linear-gradient(155deg, ${p.bg} 0%, ${p.bg2} 100%);">
        <div style="flex:1;display:flex;flex-direction:${dir};gap:${isWide ? 48 : 34}px;align-items:stretch;min-height:0;">
          <div style="flex:${isWide ? '1.08' : '0 0 auto'};display:flex;flex-direction:column;justify-content:center;gap:24px;">
            <div>${pillHtml(p.isDark)}</div>
            <div style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:800;font-size:${isWide ? 78 : headPx}px;line-height:1.03;letter-spacing:-0.035em;color:${p.fg};">
              <div>${h1Html}</div>
              <div style="margin-top:6px;">${h2Html}</div>
            </div>
            <div style="display:inline-flex;align-items:baseline;gap:18px;padding:18px 26px;border-radius:22px;background:${p.surface};border:1.5px solid ${p.border};width:fit-content;">
              <span style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:800;font-size:58px;letter-spacing:-0.03em;color:${accent};">${esc(heroStat)}</span>
              <span style="font-family:'IBM Plex Mono',monospace;font-size:20px;font-weight:700;color:${p.dim};">${afterLbl}</span>
            </div>
          </div>
          <div style="flex:1;border-radius:30px;overflow:hidden;border:1.5px solid ${p.border};box-shadow:0 24px 60px rgba(0,0,0,${p.isDark ? '0.55' : '0.16'});min-height:${isWide ? 0 : 480}px;">
            ${artBoxHtml(heroUri, p, heroStat, seedNum)}
          </div>
        </div>
        <div style="margin-top:26px;">${footerHtml}</div>
      </div>`;
  } else if (layout === 'floating_glass_hud') {
    bodyHtml = `
      <div style="position:relative;z-index:4;height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:${pad}px;background:radial-gradient(circle at 80% 18%, ${p.accentGlow}, transparent 52%), linear-gradient(160deg, ${p.bg} 0%, ${p.bg2} 100%);">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          ${pillHtml(p.isDark)}
          <div style="font-family:'IBM Plex Mono',monospace;font-size:20px;font-weight:700;color:${accent};">${beforeVal} → ${afterVal}</div>
        </div>
        <div style="flex:1;display:flex;flex-direction:${isWide ? 'row' : 'column'};gap:34px;align-items:center;margin:26px 0;min-height:0;">
          <div style="flex:${isWide ? '1.05' : '1'};width:100%;height:100%;border-radius:32px;overflow:hidden;position:relative;border:1.5px solid ${p.border};box-shadow:0 28px 65px rgba(0,0,0,0.42);">
            ${artBoxHtml(heroUri, p, heroStat, seedNum)}
            <div style="position:absolute;left:26px;right:26px;bottom:24px;padding:18px 24px;border-radius:20px;background:rgba(8,10,16,0.82);border:1.5px solid rgba(255,255,255,0.20);backdrop-filter:blur(14px);display:flex;align-items:center;justify-content:space-between;">
              <div>
                <div style="font-family:'IBM Plex Mono',monospace;font-size:15px;font-weight:700;color:#FF5252;">${beforeLbl}</div>
                <div style="font-family:'Plus Jakarta Sans',sans-serif;font-size:32px;font-weight:800;color:rgba(255,255,255,0.75);">${beforeVal}</div>
              </div>
              <div style="font-family:'Plus Jakarta Sans',sans-serif;font-size:36px;font-weight:800;color:#00E676;">→</div>
              <div style="text-align:right;">
                <div style="font-family:'IBM Plex Mono',monospace;font-size:15px;font-weight:700;color:#00E676;">${afterLbl}</div>
                <div style="font-family:'Plus Jakarta Sans',sans-serif;font-size:34px;font-weight:800;color:#FFFFFF;">${afterVal}</div>
              </div>
            </div>
          </div>
          <div style="flex:${isWide ? '0.95' : '0 0 auto'};display:flex;flex-direction:column;gap:18px;width:100%;">
            <div style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:800;font-size:${isWide ? 74 : headPx - 4}px;line-height:1.04;letter-spacing:-0.035em;color:${p.fg};">
              <div>${h1Html}</div>
              <div style="margin-top:4px;">${h2Html}</div>
            </div>
            ${hookSub ? `<div style="font-family:'IBM Plex Mono',monospace;font-size:21px;font-weight:600;color:${p.dim};">${hookSub.slice(0, 74)}</div>` : ''}
          </div>
        </div>
        ${footerHtml}
      </div>`;
  } else {
    // high_impact_stat_cover
    bodyHtml = `
      <div style="position:relative;z-index:4;height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:${pad}px;background:linear-gradient(155deg, ${p.bg} 0%, ${p.bg2} 100%);">
        <div style="display:flex;align-items:center;justify-content:space-between;">
          ${pillHtml(p.isDark)}
          <span style="font-family:'IBM Plex Mono',monospace;font-size:19px;font-weight:700;color:${p.dim};">OLVEN 2027</span>
        </div>
        <div style="flex:1;display:flex;flex-direction:${isWide ? 'row' : 'column'};gap:${isWide ? 48 : 30}px;align-items:center;margin:24px 0;min-height:0;">
          <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:20px;">
            <div style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:800;font-size:${isWide ? 185 : 196}px;line-height:0.92;letter-spacing:-0.05em;color:${accent};">${esc(heroStat)}</div>
            <div style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:800;font-size:${isWide ? 68 : 74}px;line-height:1.05;letter-spacing:-0.03em;color:${p.fg};">
              <div>${h1Html}</div>
              <div style="margin-top:4px;">${h2Html}</div>
            </div>
          </div>
          <div style="flex:${isWide ? '0.92' : '1'};width:100%;height:${isWide ? '100%' : '460px'};border-radius:30px;overflow:hidden;border:1.5px solid ${p.border};box-shadow:0 24px 55px rgba(0,0,0,${p.isDark ? '0.50' : '0.16'});">
            ${artBoxHtml(heroUri, p, heroStat, seedNum)}
          </div>
        </div>
        ${footerHtml}
      </div>`;
  }

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: 'Plus Jakarta Sans'; src: url(data:font/woff2;base64,${F_JAKARTA}) format('woff2'); font-weight: 400 800; }
    @font-face { font-family: 'IBM Plex Mono'; src: url(data:font/woff2;base64,${F_MONO}) format('woff2'); font-weight: 400 700; }
    @font-face { font-family: 'Instrument Serif'; src: url(data:font/woff2;base64,${F_SERIF}) format('woff2'); font-weight: 400; font-style: normal; }
    @font-face { font-family: 'Instrument Serif'; src: url(data:font/woff2;base64,${F_SERIF_IT}) format('woff2'); font-weight: 400; font-style: italic; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: ${p.bg}; position: relative; }
  </style></head><body>${bodyHtml}</body></html>`;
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

  const heroFile = spec.hero_art_path && fs.existsSync(spec.hero_art_path)
    ? spec.hero_art_path
    : (fs.existsSync(path.join(outDir, 'hero_art.png')) ? path.join(outDir, 'hero_art.png') : '');
  const heroUri = fileToDataUri(heroFile);

  const browser = await chromium.launch({
    executablePath: detectChrome(),
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    for (const plat of PLATFORMS) {
      const page = await browser.newPage({ viewport: { width: plat.width, height: plat.height }, deviceScaleFactor: 1 });
      await page.setContent(buildPosterHtml(spec, plat, heroUri), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(outDir, plat.name), type: 'png' });
      await page.close();
    }
  } finally {
    await browser.close();
  }

  const meta = {
    version: '11.0',
    art_engine: spec.art_engine || 'olven-11.0-viral-2027-studio',
    viral_format: spec.viral_format || 'cinema_ai_minidoc',
    visual_archetype: spec.visual_archetype || 'cinema_obsidian_cobalt',
    scene_key: spec.visual_archetype || 'cinema_obsidian_cobalt',
    poster_layout: spec.poster_layout || 'cinema_bleed_cover',
    visual_metaphor: spec.visual_metaphor || spec.headline || '',
    svg_fingerprint: spec.svg_fingerprint || '',
    has_bespoke_svg: true,
    has_ai_hero: Boolean(heroUri),
    icon_scene: spec.icon_scene || 'orbital_nodes',
    content_pillar: spec.content_pillar || 'P1_MARKET_STORY',
  };
  fs.writeFileSync(path.join(outDir, 'visual-metadata.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');
  console.log(
    `[Olven 11.0 2027 Posters OK] world=${meta.visual_archetype} | layout=${meta.poster_layout} | ` +
    `format=${meta.viral_format} | ai_hero=${meta.has_ai_hero} -> ${outDir}`
  );
}

main().catch((e) => { console.error(e); process.exit(1); });
