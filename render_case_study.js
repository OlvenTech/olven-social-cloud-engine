#!/usr/bin/env node
/**
 * Olven Tech 13.0 — $0-Forever Mixed-Media Agency Billboard Poster Studio (render_case_study.js)
 *
 * Replaces flat text-cards with high-impact agency billboard posters alternating strictly between
 * Obsidian Dark (#070709 / #090C0E) and Warm Alabaster Light (#F4EFE6 / #F6F1E8) across 4 styles:
 *   1. obsidian_cinema_showcase        — Graded cinema backdrop + giant 2-line headline + layered Skuvo/Edict & Aphelion showcase
 *   2. alabaster_portfolio_triptych    — Warm Alabaster gallery + giant headline + 3-panel real olventech.com work triptych
 *   3. obsidian_architecture_billboard — Dark cinema + giant headline + crisp 3-stage glowing architecture flow + real product frame
 *   4. alabaster_cinema_split          — Editorial Stone split + rounded HD cinema window + 3 bold executive outcome bars
 *
 * Outputs 2x crisp PNGs for every active/paused feed platform:
 *   linkedin.png (1200x1500), facebook.png (1080x1350), instagram.png (1080x1350), x.png (1920x1080)
 */
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { chromium } = require('playwright');

const ASSETS_DIR = path.join(__dirname, 'assets');
const b64File = (absPath) => fs.readFileSync(absPath).toString('base64');
const b64Asset = (f) => b64File(path.join(ASSETS_DIR, f));

const F_JAKARTA = b64Asset('PlusJakartaSans.woff2');
const F_SERIF_IT = b64Asset('InstrumentSerif-Italic.woff2');
const F_MONO = b64Asset('IBMPlexMono.woff2');
const LOGO_W = `data:image/png;base64,${b64Asset('logo_white_on_black.png')}`;
const LOGO_B = `data:image/png;base64,${b64Asset('logo_black_on_white.png')}`;

const PLATFORMS = [
  { name: 'linkedin.png',  width: 1200, height: 1500, isWide: false },
  { name: 'facebook.png',  width: 1080, height: 1350, isWide: false },
  { name: 'instagram.png', width: 1080, height: 1350, isWide: false },
  { name: 'x.png',         width: 1920, height: 1080, isWide: true  },
];

const WORLDS = {
  obsidian_brass:    { isDark: true,  bg: '#070709', surface: '#121318', ink: '#F7F3EC', muted: '#ABA59B', accent: '#E5B869', accentSoft: 'rgba(229,184,105,0.16)', accentBorder: 'rgba(229,184,105,0.48)', secondary: '#14B89A' },
  alabaster_emerald: { isDark: false, bg: '#F4EFE6', surface: '#FCFBF7', ink: '#0B0B0E', muted: '#55524C', accent: '#096A66', accentSoft: 'rgba(9,106,102,0.11)',   accentBorder: 'rgba(9,106,102,0.36)',   secondary: '#C59445' },
  obsidian_emerald:  { isDark: true,  bg: '#090C0E', surface: '#13191D', ink: '#F4F7F6', muted: '#9AA8A5', accent: '#18C2A2', accentSoft: 'rgba(24,194,162,0.16)',  accentBorder: 'rgba(24,194,162,0.48)',  secondary: '#E5B869' },
  alabaster_brass:   { isDark: false, bg: '#F6F1E8', surface: '#FDFCF9', ink: '#101013', muted: '#5C564D', accent: '#B86B22', accentSoft: 'rgba(184,107,34,0.12)',  accentBorder: 'rgba(184,107,34,0.38)',  secondary: '#096A66' },
};

function resolveWorld(key) {
  if (WORLDS[key]) return { key, pal: WORLDS[key] };
  const map = {
    studio_charcoal: 'obsidian_brass',
    midnight_espresso: 'obsidian_emerald',
    archival_linen: 'alabaster_emerald',
    sage_monograph: 'alabaster_brass',
  };
  const k = map[key] || 'obsidian_brass';
  return { key: k, pal: WORLDS[k] };
}

function detectChrome() {
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function esc(s) {
  return String(s || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function toDataUri(filePath, mime = 'image/png') {
  if (!filePath || !fs.existsSync(filePath)) return '';
  return `data:${mime};base64,${b64File(filePath)}`;
}

function ensureMediaBundle(spec) {
  const existing = spec.media_bundle || {};
  const port = existing.portfolio || {};
  if (
    existing.poster_still && fs.existsSync(existing.poster_still) &&
    port.skuvo_clean && fs.existsSync(port.skuvo_clean) &&
    port.logo_white_alpha && fs.existsSync(port.logo_white_alpha)
  ) {
    return existing;
  }
  const seqIdx = String(spec.seq_index || 0);
  const vfmt = spec.video_format || spec.craft_format || 'enterprise_it_explainer';
  const raw = execFileSync('python3', [path.join(__dirname, 'free_cinema_media.py'), seqIdx, vfmt], {
    encoding: 'utf8',
  });
  const parsed = JSON.parse(raw);
  spec.media_bundle = parsed;
  return parsed;
}

function computeHeadlineSizes(l1, l2, isWide, scale) {
  const maxLen = Math.max(String(l1 || '').length, String(l2 || '').length);
  let base1 = isWide ? 96 : 98;
  let base2 = isWide ? 114 : 116;
  if (maxLen > 18) { base1 -= 16; base2 -= 18; }
  else if (maxLen > 14) { base1 -= 8; base2 -= 10; }
  return {
    s1: Math.round(base1 * scale),
    s2: Math.round(base2 * scale),
  };
}

function fontCss(W, H, bg) {
  return `
    @font-face { font-family: 'Plus Jakarta Sans'; src: url(data:font/woff2;base64,${F_JAKARTA}) format('woff2'); font-weight: 400 800; }
    @font-face { font-family: 'Instrument Serif'; src: url(data:font/woff2;base64,${F_SERIF_IT}) format('woff2'); font-weight: 400; font-style: italic; }
    @font-face { font-family: 'IBM Plex Mono'; src: url(data:font/woff2;base64,${F_MONO}) format('woff2'); font-weight: 400 700; }
    * { margin:0; padding:0; box-sizing:border-box; }
    html, body { width:${W}px; height:${H}px; overflow:hidden; background:${bg}; position:relative; }
  `;
}

function renderProductCropHtml(prodKey, uris) {
  if (prodKey === 'edict' && uris.edict) {
    return `<img src="${uris.edict}" style="width:100%;height:100%;object-fit:cover;object-position:center;" />`;
  }
  if (uris.skuvo) {
    return `<img src="${uris.skuvo}" style="width:100%;height:100%;object-fit:cover;object-position:center;" />`;
  }
  return '';
}

function buildPosterHtml(spec, pal, styleKey, uris, plat) {
  const { width: W, height: H, isWide } = plat;
  const scale = isWide ? 1.0 : (W / 1080);
  const pad = Math.round((isWide ? 80 : 66) * scale);
  const l1 = spec.poster_line1 || 'Software';
  const l2 = spec.poster_line2 || 'built to last.';
  const badge = (spec.poster_badge || spec.series_tag || 'CUSTOM SOFTWARE · CLOUD · AI').toUpperCase().slice(0, 32);
  const { s1, s2 } = computeHeadlineSizes(l1, l2, isWide, scale);
  const ex = spec.explainer || {};
  const prodKey = (ex.portfolio_feature || 'skuvo').toLowerCase() === 'edict' ? 'edict' : 'skuvo';
  const pipeSteps = Array.isArray(ex.pipeline_steps) && ex.pipeline_steps.length === 3
    ? ex.pipeline_steps
    : ['Start With Signal', 'Unified Core', 'Live Control'];
  const outcomes = Array.isArray(ex.outcomes) && ex.outcomes.length === 3
    ? ex.outcomes
    : [
        { num: '01', label: 'Custom Software & Platforms' },
        { num: '02', label: 'Web, Mobile & Cloud Systems' },
        { num: '03', label: 'Full-Stack & IT Services' },
      ];

  const logoWhiteSrc = uris.logoWhiteAlpha || LOGO_W;
  const headerHtml = (dark) => `
    <div style="display:flex;align-items:center;justify-content:space-between;">
      <img src="${dark ? logoWhiteSrc : LOGO_B}" style="height:${Math.round(40 * scale)}px;${dark ? '' : 'mix-blend-mode:multiply;'}" />
      <span style="font-family:'IBM Plex Mono',monospace;font-size:${Math.round(20 * scale)}px;font-weight:700;letter-spacing:0.09em;color:${pal.accent};background:${pal.accentSoft};border:1.5px solid ${pal.accentBorder};padding:${Math.round(10 * scale)}px ${Math.round(22 * scale)}px;border-radius:999px;">${esc(badge)}</span>
    </div>`;

  const footerHtml = (dark) => `
    <div style="display:flex;align-items:center;justify-content:space-between;padding-top:${Math.round(22 * scale)}px;border-top:1.5px solid ${dark ? 'rgba(247,243,236,0.18)' : 'rgba(11,11,14,0.14)'};">
      <span style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:800;font-size:${Math.round(28 * scale)}px;color:${pal.ink};">Engineered for what's next.</span>
      <span style="font-family:'IBM Plex Mono',monospace;font-weight:700;font-size:${Math.round(26 * scale)}px;color:${pal.accent};">olventech.com</span>
    </div>`;

  const headlineHtml = `
    <div style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:800;font-size:${s1}px;line-height:0.99;letter-spacing:-0.03em;color:${pal.ink};">
      ${esc(l1)}<br/><span style="font-family:'Instrument Serif',Georgia,serif;font-style:italic;font-weight:400;font-size:${s2}px;color:${pal.accent};">${esc(l2)}</span>
    </div>`;

  // STYLE 1: OBSIDIAN CINEMA SHOWCASE (Cinema photography + layered real Skuvo/Edict & Aphelion showcase)
  if (styleKey === 'obsidian_cinema_showcase') {
    const body = isWide ? `
      <div style="display:flex;align-items:center;gap:60px;flex:1;margin:24px 0;">
        <div style="flex:0.94;display:flex;flex-direction:column;gap:26px;">${headlineHtml}</div>
        <div style="flex:1.06;position:relative;height:660px;">
          <div style="position:absolute;top:14px;right:0;width:82%;height:435px;border-radius:24px;overflow:hidden;border:2px solid ${pal.accentBorder};box-shadow:0 30px 80px rgba(0,0,0,0.78);background:#090A0D;">
            ${renderProductCropHtml(prodKey, uris)}
          </div>
          <div style="position:absolute;bottom:10px;left:0;width:54%;height:265px;border-radius:20px;overflow:hidden;border:2px solid rgba(247,243,236,0.34);box-shadow:0 24px 64px rgba(0,0,0,0.85);background:#070709;">
            <img src="${uris.aphelion}" style="width:100%;height:100%;object-fit:cover;object-position:center;" />
          </div>
        </div>
      </div>` : `
      <div style="display:flex;flex-direction:column;gap:${Math.round(36 * scale)}px;flex:1;justify-content:center;margin:${Math.round(20 * scale)}px 0;">
        ${headlineHtml}
        <div style="position:relative;width:100%;height:${Math.round(620 * scale)}px;">
          <div style="position:absolute;top:0;left:0;width:90%;height:${Math.round(460 * scale)}px;border-radius:${Math.round(26 * scale)}px;overflow:hidden;border:2px solid ${pal.accentBorder};box-shadow:0 32px 84px rgba(0,0,0,0.80);background:#090A0D;">
            ${renderProductCropHtml(prodKey, uris)}
          </div>
          <div style="position:absolute;bottom:0;right:0;width:56%;height:${Math.round(272 * scale)}px;border-radius:${Math.round(22 * scale)}px;overflow:hidden;border:2px solid rgba(247,243,236,0.38);box-shadow:0 24px 64px rgba(0,0,0,0.86);background:#070709;">
            <img src="${uris.aphelion}" style="width:100%;height:100%;object-fit:cover;object-position:center;" />
          </div>
        </div>
      </div>`;

    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${fontCss(W, H, pal.bg)}</style></head><body>
      ${uris.still ? `<img src="${uris.still}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:contrast(1.16) saturate(0.84) brightness(0.42);" />` : ''}
      <div style="position:absolute;inset:0;background:${isWide
        ? 'linear-gradient(95deg, rgba(7,7,9,0.92) 0%, rgba(7,7,9,0.68) 48%, rgba(7,7,9,0.28) 100%)'
        : 'linear-gradient(180deg, rgba(7,7,9,0.88) 0%, rgba(7,7,9,0.44) 48%, rgba(7,7,9,0.94) 100%)'};"></div>
      <div style="position:relative;z-index:2;width:100%;height:100%;padding:${pad}px;display:flex;flex-direction:column;justify-content:space-between;">
        ${headerHtml(true)}
        ${body}
        ${footerHtml(true)}
      </div>
    </body></html>`;
  }

  // STYLE 2: ALABASTER PORTFOLIO TRIPTYCH (Warm Alabaster light gallery + 3 real olventech.com builds)
  if (styleKey === 'alabaster_portfolio_triptych') {
    const body = isWide ? `
      <div style="display:flex;align-items:center;gap:56px;flex:1;margin:20px 0;">
        <div style="flex:0.88;">${headlineHtml}</div>
        <div style="flex:1.12;display:grid;grid-template-columns:1.12fr 0.88fr;gap:20px;height:660px;">
          <div style="border-radius:26px;overflow:hidden;box-shadow:0 24px 60px rgba(11,11,14,0.18);border:2px solid rgba(11,11,14,0.10);">
            <img src="${uris.solstice}" style="width:100%;height:100%;object-fit:cover;object-position:center;" />
          </div>
          <div style="display:flex;flex-direction:column;gap:20px;">
            <div style="flex:1;border-radius:24px;overflow:hidden;box-shadow:0 20px 50px rgba(11,11,14,0.16);border:2px solid rgba(11,11,14,0.10);background:#07080A;">
              ${renderProductCropHtml('edict', uris)}
            </div>
            <div style="flex:1;border-radius:24px;overflow:hidden;box-shadow:0 20px 50px rgba(11,11,14,0.16);border:2px solid rgba(11,11,14,0.10);">
              <img src="${uris.claremont}" style="width:100%;height:100%;object-fit:cover;object-position:center 16%;" />
            </div>
          </div>
        </div>
      </div>` : `
      <div style="display:flex;flex-direction:column;gap:${Math.round(34 * scale)}px;flex:1;justify-content:center;margin:${Math.round(18 * scale)}px 0;">
        ${headlineHtml}
        <div style="display:grid;grid-template-columns:1.15fr 0.85fr;gap:${Math.round(22 * scale)}px;height:${Math.round(620 * scale)}px;">
          <div style="border-radius:${Math.round(26 * scale)}px;overflow:hidden;box-shadow:0 24px 60px rgba(11,11,14,0.18);border:2px solid rgba(11,11,14,0.10);">
            <img src="${uris.solstice}" style="width:100%;height:100%;object-fit:cover;object-position:center;" />
          </div>
          <div style="display:flex;flex-direction:column;gap:${Math.round(22 * scale)}px;">
            <div style="flex:1;border-radius:${Math.round(24 * scale)}px;overflow:hidden;box-shadow:0 20px 50px rgba(11,11,14,0.16);border:2px solid rgba(11,11,14,0.10);background:#07080A;">
              ${renderProductCropHtml('edict', uris)}
            </div>
            <div style="flex:1;border-radius:${Math.round(24 * scale)}px;overflow:hidden;box-shadow:0 20px 50px rgba(11,11,14,0.16);border:2px solid rgba(11,11,14,0.10);">
              <img src="${uris.claremont}" style="width:100%;height:100%;object-fit:cover;object-position:center 16%;" />
            </div>
          </div>
        </div>
      </div>`;

    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${fontCss(W, H, pal.bg)}</style></head><body>
      <div style="position:relative;width:100%;height:100%;padding:${pad}px;display:flex;flex-direction:column;justify-content:space-between;">
        ${headerHtml(false)}
        ${body}
        ${footerHtml(false)}
      </div>
    </body></html>`;
  }

  // STYLE 3: OBSIDIAN ARCHITECTURE BILLBOARD (Dark cinema + 3-stage glowing pipeline strip + real product showcase)
  if (styleKey === 'obsidian_architecture_billboard') {
    const stepsHtml = pipeSteps.map((st, idx) => `
      <div style="flex:1;background:${idx === 2 ? 'rgba(20,184,154,0.18)' : 'rgba(18,20,27,0.88)'};border:2px solid ${idx === 2 ? pal.accent : 'rgba(247,243,236,0.22)'};border-radius:${Math.round(20 * scale)}px;padding:${Math.round(20 * scale)}px ${Math.round(22 * scale)}px;display:flex;flex-direction:column;gap:${Math.round(8 * scale)}px;">
        <span style="font-family:'IBM Plex Mono',monospace;font-size:${Math.round(18 * scale)}px;font-weight:700;color:${pal.accent};">0${idx + 1}</span>
        <span style="font-family:'Plus Jakarta Sans',sans-serif;font-size:${Math.round(28 * scale)}px;font-weight:800;color:${pal.ink};line-height:1.15;">${esc(st)}</span>
      </div>`).join('');

    const body = isWide ? `
      <div style="display:flex;align-items:center;gap:56px;flex:1;margin:22px 0;">
        <div style="flex:1.05;display:flex;flex-direction:column;gap:34px;">
          ${headlineHtml}
          <div style="display:flex;gap:16px;">${stepsHtml}</div>
        </div>
        <div style="flex:0.95;height:650px;border-radius:26px;overflow:hidden;border:2px solid ${pal.accentBorder};box-shadow:0 32px 84px rgba(0,0,0,0.82);background:#090A0D;">
          ${renderProductCropHtml(prodKey, uris)}
        </div>
      </div>` : `
      <div style="display:flex;flex-direction:column;gap:${Math.round(30 * scale)}px;flex:1;justify-content:center;margin:${Math.round(18 * scale)}px 0;">
        ${headlineHtml}
        <div style="display:flex;gap:${Math.round(16 * scale)}px;">${stepsHtml}</div>
        <div style="width:100%;height:${Math.round(455 * scale)}px;border-radius:${Math.round(26 * scale)}px;overflow:hidden;border:2px solid ${pal.accentBorder};box-shadow:0 30px 80px rgba(0,0,0,0.80);background:#090A0D;">
          ${renderProductCropHtml(prodKey, uris)}
        </div>
      </div>`;

    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${fontCss(W, H, pal.bg)}</style></head><body>
      ${uris.still ? `<img src="${uris.still}" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;filter:contrast(1.18) saturate(0.68) brightness(0.30) blur(3px);" />` : ''}
      <div style="position:absolute;inset:0;background:radial-gradient(circle at 80% 25%, rgba(20,184,154,0.16), transparent 55%), linear-gradient(180deg, rgba(9,12,14,0.86) 0%, rgba(9,12,14,0.68) 50%, rgba(9,12,14,0.95) 100%);"></div>
      <div style="position:relative;z-index:2;width:100%;height:100%;padding:${pad}px;display:flex;flex-direction:column;justify-content:space-between;">
        ${headerHtml(true)}
        ${body}
        ${footerHtml(true)}
      </div>
    </body></html>`;
  }

  // STYLE 4: ALABASTER CINEMA SPLIT (Editorial Stone light + crisp cinema window + 3 bold executive outcome rows!)
  const outcomesHtml = outcomes.map((o, idx) => `
    <div style="background:${idx === 2 ? pal.ink : pal.surface};border:2px solid ${idx === 2 ? pal.ink : 'rgba(11,11,14,0.12)'};border-radius:${Math.round(20 * scale)}px;padding:${Math.round(20 * scale)}px ${Math.round(26 * scale)}px;display:flex;align-items:center;gap:${Math.round(20 * scale)}px;box-shadow:0 10px 28px rgba(11,11,14,0.06);">
      <span style="font-family:'IBM Plex Mono',monospace;font-size:${Math.round(24 * scale)}px;font-weight:700;color:${idx === 2 ? '#E5B869' : pal.accent};">${esc(o.num || ('0' + (idx + 1)))}</span>
      <span style="font-family:'Plus Jakarta Sans',sans-serif;font-size:${Math.round(30 * scale)}px;font-weight:800;color:${idx === 2 ? '#F7F3EC' : pal.ink};line-height:1.15;">${esc(o.label)}</span>
    </div>`).join('');

  const splitMedia = uris.still || uris.claremont || uris.solstice;
  const body = isWide ? `
    <div style="display:flex;align-items:center;gap:56px;flex:1;margin:20px 0;">
      <div style="flex:1.02;display:flex;flex-direction:column;gap:32px;">
        ${headlineHtml}
        <div style="display:flex;flex-direction:column;gap:16px;">${outcomesHtml}</div>
      </div>
      <div style="flex:0.98;height:660px;border-radius:28px;overflow:hidden;box-shadow:0 28px 70px rgba(11,11,14,0.20);border:2px solid rgba(11,11,14,0.10);position:relative;">
        <img src="${splitMedia}" style="width:100%;height:100%;object-fit:cover;filter:contrast(1.10) saturate(0.92);" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, transparent 58%, rgba(11,11,14,0.72) 100%);"></div>
        <div style="position:absolute;bottom:26px;left:28px;right:28px;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-family:'IBM Plex Mono',monospace;font-size:20px;font-weight:700;color:#F7F3EC;letter-spacing:0.08em;">OLVEN TECHNOLOGIES</span>
          <span style="font-family:'IBM Plex Mono',monospace;font-size:20px;font-weight:700;color:#E5B869;">FULL-STACK · CLOUD</span>
        </div>
      </div>
    </div>` : `
    <div style="display:flex;flex-direction:column;gap:${Math.round(28 * scale)}px;flex:1;justify-content:center;margin:${Math.round(16 * scale)}px 0;">
      ${headlineHtml}
      <div style="width:100%;height:${Math.round(335 * scale)}px;border-radius:${Math.round(26 * scale)}px;overflow:hidden;box-shadow:0 22px 54px rgba(11,11,14,0.18);border:2px solid rgba(11,11,14,0.10);position:relative;">
        <img src="${splitMedia}" style="width:100%;height:100%;object-fit:cover;filter:contrast(1.10) saturate(0.92);" />
        <div style="position:absolute;inset:0;background:linear-gradient(180deg, transparent 55%, rgba(11,11,14,0.65) 100%);"></div>
      </div>
      <div style="display:flex;flex-direction:column;gap:${Math.round(14 * scale)}px;">${outcomesHtml}</div>
    </div>`;

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>${fontCss(W, H, pal.bg)}</style></head><body>
    <div style="position:relative;width:100%;height:100%;padding:${pad}px;display:flex;flex-direction:column;justify-content:space-between;">
      ${headerHtml(false)}
      ${body}
      ${footerHtml(false)}
    </div>
  </body></html>`;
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

  const bundle = ensureMediaBundle(spec);
  const { key: worldKey, pal } = resolveWorld(spec.visual_archetype || spec.editorial_mode);
  const validStyles = [
    'obsidian_cinema_showcase',
    'alabaster_portfolio_triptych',
    'obsidian_architecture_billboard',
    'alabaster_cinema_split',
  ];
  let styleKey = spec.poster_style || spec.poster_layout;
  if (!validStyles.includes(styleKey)) {
    styleKey = pal.isDark ? 'obsidian_cinema_showcase' : 'alabaster_portfolio_triptych';
  }
  // Enforce polarity alignment between world palette and billboard style
  if (pal.isDark && styleKey.startsWith('alabaster_')) styleKey = 'obsidian_cinema_showcase';
  if (!pal.isDark && styleKey.startsWith('obsidian_')) styleKey = 'alabaster_portfolio_triptych';

  const port = bundle.portfolio || {};
  const uris = {
    still: toDataUri(bundle.poster_still, 'image/jpeg'),
    logoWhiteAlpha: toDataUri(port.logo_white_alpha, 'image/png'),
    skuvo: toDataUri(port.skuvo_clean || port.skuvo, 'image/png'),
    edict: toDataUri(port.edict_clean || port.edict, 'image/png'),
    aphelion: toDataUri(port.aphelion_clean || port.aphelion, 'image/png'),
    caustic: toDataUri(port.caustic, 'image/png'),
    solstice: toDataUri(port.solstice_clean || port.solstice, 'image/png'),
    claremont: toDataUri(port.claremont, 'image/png'),
  };

  const browser = await chromium.launch({
    headless: true,
    executablePath: detectChrome(),
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
  });

  try {
    for (const plat of PLATFORMS) {
      const page = await browser.newPage({ viewport: { width: plat.width, height: plat.height }, deviceScaleFactor: 1 });
      const html = buildPosterHtml(spec, pal, styleKey, uris, plat);
      await page.setContent(html, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(outDir, plat.name), type: 'png' });
      await page.close();
    }
  } finally {
    await browser.close();
  }

  const meta = {
    version: '13.0',
    visual_archetype: worldKey,
    scene_key: worldKey,
    poster_layout: styleKey,
    poster_style: styleKey,
    craft_format: spec.video_format || spec.craft_format || 'enterprise_it_explainer',
    video_format: spec.video_format || spec.craft_format || 'enterprise_it_explainer',
    diagram_type: spec.diagram_type || 'pipeline_convergence',
    visual_metaphor: spec.visual_metaphor || `${spec.topic_slug || 'olven'}_${styleKey}`,
    svg_fingerprint: spec.svg_fingerprint || `v13_${worldKey}_${styleKey}`,
    has_bespoke_svg: true,
    icon_scene: spec.diagram_type || 'enterprise_billboard',
    content_pillar: spec.content_pillar || 'CUSTOM_SOFTWARE',
  };
  fs.writeFileSync(path.join(outDir, 'visual-metadata.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');
  console.log(
    `[Olven 13.0 Billboard Posters OK] world=${meta.visual_archetype} | style=${meta.poster_style} | ` +
    `format=${meta.video_format} -> ${outDir}`
  );
}

main().catch((e) => { console.error(e); process.exit(1); });
