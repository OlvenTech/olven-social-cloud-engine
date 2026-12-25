#!/usr/bin/env node
/**
 * Olven Tech 12.0 — Authentic Human Craft Editorial Poster Studio (render_case_study.js)
 *
 * ZERO glowing neon orbs, ZERO abstract cyber-shapes, ZERO spammy status pills.
 * Renders warm, tactile, saveable Stripe Press x Linear x 37signals editorial spreads
 * across 4 warm archival worlds (Light <-> Dark alternating) and 3 story-bound formats:
 *   1. craft_ui_teardown   — Tactile Before -> After real product interface anatomy
 *   2. visual_mental_model — 6 story-bound conceptual diagrams (funnel, loop_vs_line, iceberg, matrix_2x2, timeline, split)
 *   3. founder_field_note  — Collectible studio notebook spread & 3-rule practical playbook
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ASSETS_DIR = path.join(__dirname, 'assets');
const b64 = (f) => fs.readFileSync(path.join(ASSETS_DIR, f)).toString('base64');

const F_JAKARTA = b64('PlusJakartaSans.woff2');
const F_INTER = b64('Inter.woff2');
const F_MONO = b64('IBMPlexMono.woff2');
const F_SERIF = b64('InstrumentSerif-Regular.woff2');
const F_SERIF_IT = b64('InstrumentSerif-Italic.woff2');
const LOGO_BLACK = `data:image/png;base64,${b64('logo_black_on_white.png')}`;
const LOGO_WHITE = `data:image/png;base64,${b64('logo_white_on_black.png')}`;

const PLATFORMS = [
  { name: 'linkedin.png',  width: 1200, height: 1500, isWide: false },
  { name: 'facebook.png',  width: 1080, height: 1350, isWide: false },
  { name: 'instagram.png', width: 1080, height: 1350, isWide: false },
  { name: 'x.png',         width: 1920, height: 1080, isWide: true  },
];

const WORLDS = {
  archival_linen: {
    isDark: false,
    bg: '#F6F2EA',
    bg2: '#EFE9DD',
    card: '#FCFBF8',
    cardAlt: '#F2EDE2',
    ink: '#18181B',
    muted: '#5E5A54',
    rule: 'rgba(24,24,27,0.13)',
    accent: '#C2412D',
    accentSoft: 'rgba(194,65,45,0.10)',
    good: '#1F5E4B',
    goodSoft: 'rgba(31,94,75,0.10)',
    warn: '#B45309',
    warnSoft: 'rgba(180,83,9,0.10)',
    bad: '#B91C1C',
    badSoft: 'rgba(185,28,28,0.10)',
  },
  studio_charcoal: {
    isDark: true,
    bg: '#141518',
    bg2: '#1A1C20',
    card: '#1D1F24',
    cardAlt: '#24272E',
    ink: '#F4F1EA',
    muted: '#9E9A90',
    rule: 'rgba(244,241,234,0.14)',
    accent: '#D99138',
    accentSoft: 'rgba(217,145,56,0.14)',
    good: '#4CA88B',
    goodSoft: 'rgba(76,168,139,0.14)',
    warn: '#D99138',
    warnSoft: 'rgba(217,145,56,0.14)',
    bad: '#E05D5D',
    badSoft: 'rgba(224,93,93,0.14)',
  },
  sage_monograph: {
    isDark: false,
    bg: '#EFECE4',
    bg2: '#E6E2D7',
    card: '#FAF8F3',
    cardAlt: '#ECE8DF',
    ink: '#141816',
    muted: '#565E59',
    rule: 'rgba(20,24,22,0.13)',
    accent: '#1F5E4B',
    accentSoft: 'rgba(31,94,75,0.10)',
    good: '#1F5E4B',
    goodSoft: 'rgba(31,94,75,0.10)',
    warn: '#B45309',
    warnSoft: 'rgba(180,83,9,0.10)',
    bad: '#B93829',
    badSoft: 'rgba(185,56,41,0.10)',
  },
  midnight_espresso: {
    isDark: true,
    bg: '#171412',
    bg2: '#1F1B18',
    card: '#231F1C',
    cardAlt: '#2B2622',
    ink: '#F5F0E6',
    muted: '#A69D93',
    rule: 'rgba(245,240,230,0.14)',
    accent: '#5A8EE6',
    accentSoft: 'rgba(90,142,230,0.15)',
    good: '#4CA88B',
    goodSoft: 'rgba(76,168,139,0.15)',
    warn: '#D99138',
    warnSoft: 'rgba(217,145,56,0.14)',
    bad: '#DF6558',
    badSoft: 'rgba(223,101,88,0.14)',
  },
};

// Map any legacy world keys gracefully onto warm archival worlds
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

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function highlightAccentSerif(line, accentWord, accentHex) {
  const safe = esc(line);
  if (!accentWord) return safe;
  const sw = esc(accentWord);
  const idx = safe.toLowerCase().indexOf(sw.toLowerCase());
  if (idx === -1) return safe;
  return (
    safe.slice(0, idx) +
    `<span style="color:${accentHex};font-style:italic;">${safe.slice(idx, idx + sw.length)}</span>` +
    safe.slice(idx + sw.length)
  );
}

// ============================================================================
// VISUAL ENGINE 1: REAL PRODUCT CRAFT UI TEARDOWN (Before -> After Anatomy)
// ============================================================================
function renderUITeardownArtifact(spec, p, isWide) {
  const ui = spec.ui_teardown || {};
  const screenTitle = esc(ui.screen_title || 'Product Experience');
  const beforeBadge = esc(ui.before_badge || 'BEFORE · FRICTION');
  const afterBadge = esc(ui.after_badge || 'AFTER · THOUGHTFUL CRAFT');
  const items = Array.isArray(ui.before_items) && ui.before_items.length
    ? ui.before_items.slice(0, 4)
    : [
        { label: 'Step 1', value: 'Required before preview', state: 'warn' },
        { label: 'Step 2', value: 'Extra verification check', state: 'warn' },
        { label: 'Step 3', value: 'Commitment asked too early', state: 'bad' },
      ];
  const callout = esc(ui.callout_note || 'Friction appears before trust is earned.');
  const afterHeading = esc(ui.after_heading || 'One clear first step');
  const afterSub = esc(ui.after_sub || 'Let someone feel real value before asking them to commit.');
  const afterCta = esc(ui.after_cta || 'Continue cleanly');
  const afterMetric = esc(ui.after_metric || 'Calm, clear, human-first flow');

  const rowsHtml = items.map((it) => {
    const isBad = it.state === 'bad';
    const dotCol = isBad ? p.bad : p.warn;
    const tagBg = isBad ? p.badSoft : p.warnSoft;
    return `
      <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;padding:14px 18px;border-radius:12px;background:${p.cardAlt};border:1px solid ${p.rule};">
        <div style="display:flex;align-items:center;gap:12px;min-width:0;">
          <span style="width:9px;height:9px;border-radius:50%;background:${dotCol};flex-shrink:0;"></span>
          <span style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:700;font-size:${isWide ? 19 : 21}px;color:${p.ink};">${esc(it.label)}</span>
        </div>
        <span style="font-family:'IBM Plex Mono',monospace;font-size:${isWide ? 14 : 15}px;font-weight:500;color:${dotCol};background:${tagBg};padding:5px 11px;border-radius:7px;white-space:nowrap;">${esc(it.value)}</span>
      </div>`;
  }).join('');

  const beforeCard = `
    <div style="flex:${isWide ? '1' : '0 0 auto'};display:flex;flex-direction:column;background:${p.card};border:1.5px solid ${p.rule};border-radius:20px;padding:${isWide ? 24 : 26}px;box-shadow:0 14px 36px rgba(0,0,0,${p.isDark ? '0.32' : '0.06'});">
      <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:16px;margin-bottom:16px;border-bottom:1px solid ${p.rule};">
        <div style="display:flex;align-items:center;gap:8px;">
          <span style="width:10px;height:10px;border-radius:50%;background:${p.rule};"></span>
          <span style="width:10px;height:10px;border-radius:50%;background:${p.rule};"></span>
          <span style="font-family:'IBM Plex Mono',monospace;font-size:15px;font-weight:600;color:${p.muted};margin-left:6px;">${screenTitle}</span>
        </div>
        <span style="font-family:'IBM Plex Mono',monospace;font-size:13px;font-weight:700;letter-spacing:0.06em;color:${p.bad};background:${p.badSoft};padding:5px 11px;border-radius:999px;">${beforeBadge}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:12px;">${rowsHtml}</div>
      <div style="margin-top:18px;padding:14px 18px;border-left:3px solid ${p.accent};background:${p.accentSoft};border-radius:0 10px 10px 0;font-family:'Inter',sans-serif;font-size:${isWide ? 17 : 18}px;font-weight:500;line-height:1.4;color:${p.ink};">
        <span style="font-family:'Instrument Serif',serif;font-style:italic;color:${p.accent};font-size:${isWide ? 22 : 24}px;margin-right:6px;">Note:</span>${callout}
      </div>
    </div>`;

  const afterCard = `
    <div style="flex:${isWide ? '0.92' : '0 0 auto'};display:flex;flex-direction:column;justify-content:space-between;background:${p.card};border:1.5px solid ${p.good};border-radius:20px;padding:${isWide ? 28 : 28}px;box-shadow:0 16px 40px rgba(0,0,0,${p.isDark ? '0.35' : '0.07'});">
      <div>
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:18px;">
          <span style="font-family:'IBM Plex Mono',monospace;font-size:13px;font-weight:700;letter-spacing:0.06em;color:${p.good};background:${p.goodSoft};padding:6px 12px;border-radius:999px;">${afterBadge}</span>
          <span style="font-family:'IBM Plex Mono',monospace;font-size:14px;color:${p.good};font-weight:700;">✓ CLEAN FLOW</span>
        </div>
        <div style="font-family:'Instrument Serif',Georgia,serif;font-size:${isWide ? 44 : 44}px;line-height:1.05;color:${p.ink};margin-bottom:12px;">${afterHeading}</div>
        <div style="font-family:'Inter',sans-serif;font-size:${isWide ? 20 : 21}px;line-height:1.45;color:${p.muted};margin-bottom:24px;">${afterSub}</div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;padding-top:18px;border-top:1px solid ${p.rule};">
        <div style="display:inline-flex;align-items:center;gap:10px;background:${p.good};color:#FCFBF8;font-family:'Plus Jakarta Sans',sans-serif;font-weight:700;font-size:18px;padding:14px 24px;border-radius:12px;">
          ${afterCta} →
        </div>
        <span style="font-family:'IBM Plex Mono',monospace;font-size:14px;color:${p.muted};">${afterMetric}</span>
      </div>
    </div>`;

  return `
    <div style="display:flex;flex-direction:${isWide ? 'row' : 'column'};gap:${isWide ? 24 : 24}px;align-items:stretch;justify-content:center;width:100%;height:${isWide ? '100%' : 'auto'};">
      ${beforeCard}
      ${afterCard}
    </div>`;
}

// ============================================================================
// VISUAL ENGINE 2: 6 STORY-BOUND EDITORIAL CONCEPTUAL DIAGRAMS
// ============================================================================
function renderDiagramArtifact(spec, p, isWide) {
  const d = spec.diagram || {};
  const dtype = d.type || spec.diagram_type || 'comparison_split';
  const title = esc(d.title || spec.takeaway_one_liner || 'Visual mental model');

  let inner = '';

  if (dtype === 'funnel_clarity') {
    const stages = Array.isArray(d.stages) && d.stages.length ? d.stages.slice(0, 4) : [
      { label: 'First visit', pct: 1.0, note: '100%' },
      { label: 'Early friction', pct: 0.45, note: '45%' },
      { label: 'Quiet exit', pct: 0.20, note: '20%' },
      { label: 'Crafted flow', pct: 0.74, note: '74% stay' },
    ];
    inner = `<div style="display:flex;flex-direction:column;gap:20px;width:100%;">
      ${stages.map((s, idx) => {
        const isLast = idx === stages.length - 1;
        const pct = Math.max(12, Math.min(100, Math.round(Number(s.pct || 0.5) * 100)));
        const col = isLast ? p.good : (idx === 0 ? p.ink : (idx === 2 ? p.bad : p.accent));
        return `
          <div style="display:flex;flex-direction:column;gap:8px;${isLast ? `padding-top:16px;border-top:1px dashed ${p.rule};` : ''}">
            <div style="display:flex;justify-content:space-between;align-items:baseline;">
              <span style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:${isLast ? 800 : 600};font-size:${isWide ? 22 : 23}px;color:${isLast ? p.good : p.ink};">${esc(s.label)}</span>
              <span style="font-family:'IBM Plex Mono',monospace;font-weight:700;font-size:19px;color:${col};">${esc(s.note)}</span>
            </div>
            <div style="width:100%;height:${isWide ? 24 : 28}px;border-radius:8px;background:${p.cardAlt};overflow:hidden;border:1px solid ${p.rule};">
              <div style="width:${pct}%;height:100%;background:${col};border-radius:7px;opacity:${idx === 0 ? '0.26' : '0.92'};"></div>
            </div>
          </div>`;
      }).join('')}
    </div>`;
  } else if (dtype === 'loop_vs_line') {
    const topLabel = esc(d.top_label || 'CLEAR SHARED PATH');
    const topNodes = (Array.isArray(d.top_nodes) && d.top_nodes.length ? d.top_nodes : ['Idea', 'Focused Scope', 'Calm Release']).slice(0, 3);
    const botLabel = esc(d.bottom_label || 'UNBOUNDED FRICTION');
    const botNodes = (Array.isArray(d.bottom_nodes) && d.bottom_nodes.length ? d.bottom_nodes : ['Huge PRs', 'Review Queue', 'Lost Context', 'Rework']).slice(0, 4);

    inner = `
      <div style="display:flex;flex-direction:column;gap:28px;width:100%;">
        <div style="padding:24px;border-radius:16px;background:${p.goodSoft};border:1.5px solid ${p.good};">
          <div style="font-family:'IBM Plex Mono',monospace;font-size:14px;font-weight:700;letter-spacing:0.08em;color:${p.good};margin-bottom:18px;">${topLabel}</div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            ${topNodes.map((n, i) => `
              <div style="flex:1;padding:16px 14px;border-radius:12px;background:${p.card};border:1.5px solid ${p.good};text-align:center;font-family:'Plus Jakarta Sans',sans-serif;font-weight:700;font-size:${isWide ? 20 : 21}px;color:${p.ink};">${esc(n)}</div>
              ${i < topNodes.length - 1 ? `<div style="font-size:26px;font-weight:700;color:${p.good};">→</div>` : ''}
            `).join('')}
          </div>
        </div>
        <div style="padding:24px;border-radius:16px;background:${p.badSoft};border:1.5px dashed ${p.bad};">
          <div style="font-family:'IBM Plex Mono',monospace;font-size:14px;font-weight:700;letter-spacing:0.08em;color:${p.bad};margin-bottom:18px;">${botLabel}</div>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:14px;">
            ${botNodes.map((n, i) => `
              <div style="padding:14px 16px;border-radius:12px;background:${p.card};border:1px solid ${p.bad};display:flex;align-items:center;justify-content:space-between;font-family:'Plus Jakarta Sans',sans-serif;font-weight:600;font-size:${isWide ? 18 : 20}px;color:${p.ink};">
                <span>${esc(n)}</span>
                <span style="font-family:'IBM Plex Mono',monospace;color:${p.bad};font-size:16px;">↺ 0${i + 1}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>`;
  } else if (dtype === 'iceberg_depth') {
    const aboveLbl = esc(d.above_label || 'VISIBLE ON SCREEN');
    const above = (Array.isArray(d.above_items) && d.above_items.length ? d.above_items : ['Clean layout', 'Fast clicks', 'Simple controls']).slice(0, 3);
    const belowLbl = esc(d.below_label || 'HIDDEN CRAFT UNDERNEATH');
    const below = (Array.isArray(d.below_items) && d.below_items.length ? d.below_items : ['Safe retries on weak Wi-Fi', 'Zero duplicate charges', 'Calm human error copy', 'Clean data recovery']).slice(0, 4);

    inner = `
      <div style="display:flex;flex-direction:column;width:100%;gap:18px;">
        <div style="padding:22px;border-radius:16px;background:${p.cardAlt};border:1px solid ${p.rule};">
          <div style="font-family:'IBM Plex Mono',monospace;font-size:14px;font-weight:700;letter-spacing:0.08em;color:${p.muted};margin-bottom:14px;">▲ ${aboveLbl}</div>
          <div style="display:flex;gap:12px;flex-wrap:wrap;">
            ${above.map((a) => `<span style="padding:10px 18px;border-radius:999px;background:${p.card};border:1px solid ${p.rule};font-family:'Plus Jakarta Sans',sans-serif;font-weight:600;font-size:19px;color:${p.ink};">${esc(a)}</span>`).join('')}
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:12px;">
          <div style="flex:1;height:2px;background:${p.accent};opacity:0.65;"></div>
          <span style="font-family:'IBM Plex Mono',monospace;font-size:13px;font-weight:700;letter-spacing:0.10em;color:${p.accent};">SURFACE LINE</span>
          <div style="flex:1;height:2px;background:${p.accent};opacity:0.65;"></div>
        </div>
        <div style="padding:24px;border-radius:16px;background:${p.accentSoft};border:1.5px solid ${p.accent};">
          <div style="font-family:'IBM Plex Mono',monospace;font-size:14px;font-weight:700;letter-spacing:0.08em;color:${p.accent};margin-bottom:14px;">▼ ${belowLbl}</div>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:12px;">
            ${below.map((b, i) => `
              <div style="padding:14px 16px;border-radius:12px;background:${p.card};border:1px solid ${p.rule};font-family:'Plus Jakarta Sans',sans-serif;font-weight:600;font-size:${isWide ? 18 : 19}px;color:${p.ink};display:flex;gap:10px;align-items:flex-start;">
                <span style="font-family:'IBM Plex Mono',monospace;color:${p.accent};font-weight:700;">0${i + 1}</span>
                <span>${esc(b)}</span>
              </div>
            `).join('')}
          </div>
        </div>
      </div>`;
  } else if (dtype === 'matrix_2x2') {
    const xAxis = esc(d.x_axis || 'UNIQUE TO YOUR BUSINESS →');
    const yAxis = esc(d.y_axis || 'CLIENT IMPACT ↑');
    const quads = Array.isArray(d.quadrants) && d.quadrants.length === 4 ? d.quadrants : [
      { pos: 'tl', label: 'CONFIGURE', desc: 'Standard auth & payments' },
      { pos: 'tr', label: 'BUILD CUSTOM', desc: 'Your signature client edge' },
      { pos: 'bl', label: 'BUY SAAS', desc: 'Payroll, email, billing' },
      { pos: 'br', label: 'CONNECT', desc: 'Internal workflow glue' },
    ];
    const byPos = {};
    quads.forEach((q) => { byPos[q.pos] = q; });
    const order = [byPos.tl || quads[0], byPos.tr || quads[1], byPos.bl || quads[2], byPos.br || quads[3]];
    inner = `
      <div style="display:flex;flex-direction:column;gap:14px;width:100%;">
        <div style="font-family:'IBM Plex Mono',monospace;font-size:14px;font-weight:700;letter-spacing:0.08em;color:${p.muted};">↑ ${yAxis}</div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:16px;">
          ${order.map((q, idx) => {
            const isHero = idx === 1;
            return `
              <div style="padding:${isWide ? 22 : 26}px;border-radius:16px;background:${isHero ? p.goodSoft : p.cardAlt};border:1.5px solid ${isHero ? p.good : p.rule};display:flex;flex-direction:column;gap:8px;">
                <span style="font-family:'IBM Plex Mono',monospace;font-size:15px;font-weight:700;letter-spacing:0.07em;color:${isHero ? p.good : p.accent};">${esc(q.label)}</span>
                <span style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:700;font-size:${isWide ? 21 : 23}px;line-height:1.25;color:${p.ink};">${esc(q.desc)}</span>
              </div>`;
          }).join('')}
        </div>
        <div style="text-align:right;font-family:'IBM Plex Mono',monospace;font-size:14px;font-weight:700;letter-spacing:0.08em;color:${p.muted};">${xAxis} →</div>
      </div>`;
  } else if (dtype === 'timeline_evolution') {
    const ms = Array.isArray(d.milestones) && d.milestones.length ? d.milestones.slice(0, 4) : [
      { step: '01', label: 'First Launch', desc: 'Ship fast to learn from real users', tone: 'muted' },
      { step: '02', label: 'Quiet Friction', desc: 'Hidden edge cases erode daily trust', tone: 'warn' },
      { step: '03', label: 'Intentional Craft', desc: 'Simplify workflows around human habits', tone: 'good' },
      { step: '04', label: 'Lasting Adoption', desc: 'Teams stop falling back to spreadsheets', tone: 'good' },
    ];
    inner = `
      <div style="display:flex;flex-direction:column;gap:14px;width:100%;">
        ${ms.map((m) => {
          const col = m.tone === 'good' ? p.good : (m.tone === 'warn' ? p.accent : p.muted);
          return `
            <div style="display:flex;align-items:center;gap:18px;padding:16px 20px;border-radius:14px;background:${p.cardAlt};border-left:4px solid ${col};">
              <div style="font-family:'IBM Plex Mono',monospace;font-weight:700;font-size:20px;color:${col};min-width:38px;">${esc(m.step)}</div>
              <div style="display:flex;flex-direction:column;gap:3px;">
                <div style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:800;font-size:${isWide ? 20 : 22}px;color:${p.ink};">${esc(m.label)}</div>
                <div style="font-family:'Inter',sans-serif;font-size:${isWide ? 17 : 18}px;color:${p.muted};">${esc(m.desc)}</div>
              </div>
            </div>`;
        }).join('')}
      </div>`;
  } else {
    // comparison_split
    const lTitle = esc(d.left_title || 'THE COMMON TRAP');
    const rTitle = esc(d.right_title || 'THE THOUGHTFUL WAY');
    const lPts = (Array.isArray(d.left_points) && d.left_points.length ? d.left_points : ['Built around assumptions', 'Friction asked up front', 'Hidden edge cases ignored']).slice(0, 3);
    const rPts = (Array.isArray(d.right_points) && d.right_points.length ? d.right_points : ['Built around real habits', 'Value shown immediately', 'Calm recovery when things fail']).slice(0, 3);
    inner = `
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;width:100%;">
        <div style="padding:24px;border-radius:16px;background:${p.badSoft};border:1px solid ${p.bad};display:flex;flex-direction:column;gap:14px;">
          <div style="font-family:'IBM Plex Mono',monospace;font-size:14px;font-weight:700;letter-spacing:0.08em;color:${p.bad};">✕ ${lTitle}</div>
          ${lPts.map((pt) => `<div style="font-family:'Inter',sans-serif;font-size:${isWide ? 19 : 21}px;line-height:1.38;color:${p.ink};padding-top:10px;border-top:1px solid ${p.rule};">${esc(pt)}</div>`).join('')}
        </div>
        <div style="padding:24px;border-radius:16px;background:${p.goodSoft};border:1.5px solid ${p.good};display:flex;flex-direction:column;gap:14px;">
          <div style="font-family:'IBM Plex Mono',monospace;font-size:14px;font-weight:700;letter-spacing:0.08em;color:${p.good};">✓ ${rTitle}</div>
          ${rPts.map((pt) => `<div style="font-family:'Inter',sans-serif;font-size:${isWide ? 19 : 21}px;font-weight:600;line-height:1.38;color:${p.ink};padding-top:10px;border-top:1px solid ${p.rule};">${esc(pt)}</div>`).join('')}
        </div>
      </div>`;
  }

  const figNote = esc((spec.reel_script && spec.reel_script.chapter_3_sub) || (spec.field_note && spec.field_note.quote) || '');
  const figFooterHtml = figNote ? `
      <div style="padding-top:16px;border-top:1px solid ${p.rule};display:flex;align-items:baseline;gap:12px;">
        <span style="font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:700;letter-spacing:0.08em;color:${p.accent};white-space:nowrap;">KEY INSIGHT</span>
        <span style="font-family:'Inter',sans-serif;font-size:${isWide ? 16 : 18}px;line-height:1.4;color:${p.muted};">${figNote}</span>
      </div>` : '';

  return `
    <div style="width:100%;background:${p.card};border:1.5px solid ${p.rule};border-radius:22px;padding:${isWide ? 28 : 34}px;box-shadow:0 16px 40px rgba(0,0,0,${p.isDark ? '0.32' : '0.06'});display:flex;flex-direction:column;gap:${isWide ? 20 : 24}px;">
      <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:14px;border-bottom:1px solid ${p.rule};">
        <span style="font-family:'Instrument Serif',Georgia,serif;font-size:${isWide ? 32 : 36}px;color:${p.ink};">${title}</span>
        <span style="font-family:'IBM Plex Mono',monospace;font-size:13px;font-weight:600;color:${p.muted};text-transform:uppercase;">FIG. 01</span>
      </div>
      ${inner}
      ${figFooterHtml}
    </div>`;
}

// ============================================================================
// VISUAL ENGINE 3: SAVEABLE STUDIO FIELD NOTE & 3-RULE PLAYBOOK
// ============================================================================
function renderFieldNoteArtifact(spec, p, isWide) {
  const fn = spec.field_note || {};
  const quote = esc(fn.quote || spec.takeaway_one_liner || 'Good software respects human patience.');
  const rules = Array.isArray(fn.rules) && fn.rules.length ? fn.rules.slice(0, 3) : [
    { num: '01', title: 'Make the first win effortless', detail: 'Remove unnecessary steps before someone experiences usefulness.' },
    { num: '02', title: 'Design for rainy days', detail: 'Handle slow connections and human mistakes calmly.' },
    { num: '03', title: 'Speak plainly everywhere', detail: 'Write microcopy like a thoughtful person sitting beside the user.' },
  ];

  const rulesHtml = rules.map((r, i) => `
    <div style="display:flex;gap:18px;align-items:flex-start;padding:${isWide ? '15px 0' : '22px 0'};${i > 0 ? `border-top:1px solid ${p.rule};` : ''}">
      <span style="font-family:'IBM Plex Mono',monospace;font-size:18px;font-weight:700;color:${p.accent};padding-top:3px;min-width:34px;">${esc(r.num || `0${i + 1}`)}</span>
      <div style="display:flex;flex-direction:column;gap:6px;">
        <div style="font-family:'Plus Jakarta Sans',sans-serif;font-weight:800;font-size:${isWide ? 22 : 25}px;line-height:1.2;color:${p.ink};">${esc(r.title)}</div>
        <div style="font-family:'Inter',sans-serif;font-size:${isWide ? 18 : 21}px;line-height:1.42;color:${p.muted};">${esc(r.detail)}</div>
      </div>
    </div>`).join('');

  return `
    <div style="width:100%;display:flex;flex-direction:column;gap:${isWide ? 18 : 24}px;">
      <div style="padding:${isWide ? '18px 24px' : '26px 30px'};border-left:4px solid ${p.accent};background:${p.card};border-radius:0 16px 16px 0;box-shadow:0 10px 28px rgba(0,0,0,${p.isDark ? '0.26' : '0.05'});">
        <div style="font-family:'Instrument Serif',Georgia,serif;font-style:italic;font-size:${isWide ? 31 : 36}px;line-height:1.24;color:${p.ink};">“${quote}”</div>
      </div>
      <div style="background:${p.card};border:1.5px solid ${p.rule};border-radius:20px;padding:${isWide ? '10px 28px' : '14px 32px'};box-shadow:0 14px 36px rgba(0,0,0,${p.isDark ? '0.28' : '0.05'});">
        ${rulesHtml}
      </div>
    </div>`;
}

function buildPosterHtml(spec, plat) {
  const { key: worldKey, pal: p } = resolveWorld(spec.visual_archetype);
  const fmt = ['craft_ui_teardown', 'visual_mental_model', 'founder_field_note'].includes(spec.craft_format)
    ? spec.craft_format
    : 'visual_mental_model';
  const W = plat.width, H = plat.height, isWide = plat.isWide;
  const pad = isWide ? 64 : 58;

  const l1 = (spec.poster_line1 || (spec.poster_headline || '').split('\n')[0] || spec.headline || 'Build software people trust.').trim();
  const l2 = (spec.poster_line2 || (spec.poster_headline || '').split('\n')[1] || 'One quiet decision at a time.').trim();
  const accentWord = (spec.poster_accent_word || '').trim();
  const h1Html = highlightAccentSerif(l1, accentWord, p.accent);
  const h2Html = highlightAccentSerif(l2, accentWord, p.accent);
  const seriesTag = esc((spec.series_tag || 'OLVEN FIELD NOTES').toUpperCase().slice(0, 42));
  const docBadge = esc(spec.doc_id || 'OLVEN STUDIO');
  const takeaway = esc(spec.takeaway_one_liner || '');

  const footerLogo = p.isDark ? LOGO_WHITE : LOGO_BLACK;
  const headPx = isWide ? 72 : (H >= 1450 ? 86 : 78);

  let artifactHtml = '';
  if (fmt === 'craft_ui_teardown') {
    artifactHtml = renderUITeardownArtifact(spec, p, isWide);
  } else if (fmt === 'founder_field_note') {
    artifactHtml = renderFieldNoteArtifact(spec, p, isWide);
  } else {
    artifactHtml = renderDiagramArtifact(spec, p, isWide);
  }

  const headerHtml = `
    <div style="display:flex;align-items:center;justify-content:space-between;padding-bottom:18px;border-bottom:1px solid ${p.rule};">
      <div style="display:flex;align-items:center;gap:12px;">
        <span style="width:8px;height:8px;border-radius:50%;background:${p.accent};"></span>
        <span style="font-family:'IBM Plex Mono',monospace;font-size:17px;font-weight:600;letter-spacing:0.09em;color:${p.muted};">${seriesTag}</span>
      </div>
      <span style="font-family:'IBM Plex Mono',monospace;font-size:16px;font-weight:500;letter-spacing:0.06em;color:${p.muted};">${docBadge}</span>
    </div>`;

  const footerHtml = `
    <div style="display:flex;align-items:center;justify-content:space-between;padding-top:18px;border-top:1px solid ${p.rule};">
      <img src="${footerLogo}" style="height:34px;width:auto;display:block;object-fit:contain;mix-blend-mode:${p.isDark ? 'lighten' : 'multiply'};"/>
      <div style="display:flex;align-items:center;gap:10px;">
        <span style="font-family:'Instrument Serif',Georgia,serif;font-style:italic;font-size:22px;color:${p.muted};">Built clean.</span>
        <span style="color:${p.rule};">·</span>
        <span style="font-family:'IBM Plex Mono',monospace;font-size:17px;font-weight:500;color:${p.muted};">olventech.com</span>
      </div>
    </div>`;

  let mainSection = '';
  if (isWide) {
    // 16:9 Editorial Book Spread (Left: Essay Title + Insight, Right: Story-Specific Artifact)
    mainSection = `
      <div style="flex:1;display:flex;flex-direction:row;gap:48px;align-items:center;margin:24px 0;min-height:0;">
        <div style="flex:0.78;display:flex;flex-direction:column;justify-content:center;gap:22px;">
          <div style="font-family:'Instrument Serif',Georgia,serif;font-weight:400;font-size:${headPx}px;line-height:1.02;letter-spacing:-0.015em;color:${p.ink};">
            <div>${h1Html}</div>
            <div style="margin-top:4px;">${h2Html}</div>
          </div>
          ${takeaway ? `<div style="font-family:'Inter',sans-serif;font-size:23px;line-height:1.45;color:${p.muted};max-width:94%;">${takeaway}</div>` : ''}
        </div>
        <div style="flex:1.22;display:flex;align-items:center;">
          ${artifactHtml}
        </div>
      </div>`;
  } else {
    // 4:5 Portrait Editorial Monograph (Top: Essay Title, Middle: Story-Specific Artifact)
    mainSection = `
      <div style="flex:1;display:flex;flex-direction:column;justify-content:space-between;gap:28px;margin:30px 0 24px 0;min-height:0;">
        <div style="display:flex;flex-direction:column;gap:14px;">
          <div style="font-family:'Instrument Serif',Georgia,serif;font-weight:400;font-size:${headPx}px;line-height:1.03;letter-spacing:-0.015em;color:${p.ink};">
            <div>${h1Html}</div>
            <div style="margin-top:2px;">${h2Html}</div>
          </div>
          ${takeaway ? `<div style="font-family:'Inter',sans-serif;font-size:23px;line-height:1.42;color:${p.muted};max-width:96%;">${takeaway}</div>` : ''}
        </div>
        <div style="flex:1;display:flex;align-items:center;">
          ${artifactHtml}
        </div>
      </div>`;
  }

  return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
    @font-face { font-family: 'Plus Jakarta Sans'; src: url(data:font/woff2;base64,${F_JAKARTA}) format('woff2'); font-weight: 400 800; }
    @font-face { font-family: 'Inter'; src: url(data:font/woff2;base64,${F_INTER}) format('woff2'); font-weight: 400 700; }
    @font-face { font-family: 'IBM Plex Mono'; src: url(data:font/woff2;base64,${F_MONO}) format('woff2'); font-weight: 400 700; }
    @font-face { font-family: 'Instrument Serif'; src: url(data:font/woff2;base64,${F_SERIF}) format('woff2'); font-weight: 400; font-style: normal; }
    @font-face { font-family: 'Instrument Serif'; src: url(data:font/woff2;base64,${F_SERIF_IT}) format('woff2'); font-weight: 400; font-style: italic; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    html, body {
      width: ${W}px;
      height: ${H}px;
      overflow: hidden;
      background: radial-gradient(circle at 86% 10%, ${p.accentSoft}, transparent 48%), linear-gradient(165deg, ${p.bg} 0%, ${p.bg2} 100%);
      position: relative;
      -webkit-font-smoothing: antialiased;
    }
  </style></head><body>
    <div style="height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:${pad}px;">
      ${headerHtml}
      ${mainSection}
      ${footerHtml}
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

  const { key: worldKey } = resolveWorld(spec.visual_archetype);
  const browser = await chromium.launch({
    executablePath: detectChrome(),
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });
  try {
    for (const plat of PLATFORMS) {
      const page = await browser.newPage({ viewport: { width: plat.width, height: plat.height }, deviceScaleFactor: 1 });
      await page.setContent(buildPosterHtml(spec, plat), { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(outDir, plat.name), type: 'png' });
      await page.close();
    }
  } finally {
    await browser.close();
  }

  const meta = {
    version: '12.0',
    art_engine: 'olven-12.0-human-craft-studio',
    craft_format: spec.craft_format || spec.viral_format || 'visual_mental_model',
    viral_format: spec.craft_format || spec.viral_format || 'visual_mental_model',
    diagram_type: (spec.diagram && spec.diagram.type) || spec.diagram_type || 'comparison_split',
    visual_archetype: worldKey,
    scene_key: worldKey,
    poster_layout: spec.craft_format || spec.poster_layout || 'visual_mental_model',
    visual_metaphor: spec.visual_metaphor || spec.headline || '',
    svg_fingerprint: spec.svg_fingerprint || '',
    has_bespoke_svg: true,
    icon_scene: spec.diagram_type || 'editorial_craft',
    content_pillar: spec.content_pillar || 'CLIENT_REALITY',
  };
  fs.writeFileSync(path.join(outDir, 'visual-metadata.json'), JSON.stringify(meta, null, 2) + '\n', 'utf8');
  console.log(
    `[Olven 12.0 Craft Posters OK] world=${meta.visual_archetype} | format=${meta.craft_format} | ` +
    `diagram=${meta.diagram_type} -> ${outDir}`
  );
}

main().catch((e) => { console.error(e); process.exit(1); });
