#!/usr/bin/env node
/**
 * Olven Tech 16.0 — Real-Time GLSL Optical Cinema Engine (render_video.js)
 *
 * Replaces flat 2D canvas rectangles with genuine, real-time procedural WebGL GLSL raymarching
 * modeled directly after Olven Tech's flagship spatial builds (Aphelion, Caustic, Solstice, Claremont):
 *
 *   5 Bespoke Procedural GLSL Raymarched Cinema Worlds (all rendered live at 30fps, $0 API forever):
 *     0. CAUSTIC OPTICAL GLASS     — Raymarched twisting crystal lens physically refracting live story
 *                                    typography & hero stats (u_tex) with RGB chromatic dispersion (IOR)
 *     1. OBSIDIAN CATHEDRAL        — High-speed camera fly-through of an infinite 3D domain-repeated
 *                                    monolithic obsidian data canyon with volumetric laser veins & fog
 *     2. SOLSTICE VOLUMETRIC SEA   — Raymarched sunlit volumetric clouds, golden god-rays, and an endless
 *                                    rippling liquid-mirror ocean under translucent glass comparison plates
 *     3. FERROFLUID NEURAL CORE    — Raymarched liquid-chrome & black-obsidian harmonic ferrofluid sculpture
 *                                    with iridescent Fresnel rim lighting & floating bokeh sparks
 *     4. APHELION SINGULARITY      — Interstellar-style gravitational lensing black hole & glowing plasma
 *                                    accretion vortex blooming smoothly into the pure white OV Swash Outro
 *
 *   + VisionOS-Grade Translucent Architectural Glass HUD Overlays (Terminal Trace, Before/After, Code Diff, Debate CTA)
 *   + Instant Frame-0 Hook Typography + 35mm Film Grain + Anamorphic Light Streaks
 *   + Crisp 64px Broadcast Safe-Zone Subtitles at Y=1410 (100% clear of TikTok & YouTube Shorts UI)
 *   + Locked 2.00s OV Olventech Pure White Liquid Swash Outro + Meta/Shorts QA Gate
 */
const fs = require('fs');
const http = require('http');
const path = require('path');
const { execFileSync, spawn } = require('child_process');
const { chromium } = require('playwright');

const W = 1080;
const H = 1920;
const GL_W = 432;
const GL_H = 768;
const FPS = 30;
const OUTRO_DUR = 2.00;
const ASSETS_DIR = path.join(__dirname, 'assets');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
};

function detectChrome() {
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function stripMd(s) {
  return String(s || '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|\s)_([^_]+)_(?=\s|$|[.,?!])/g, '$1$2')
    .replace(/^_+|_+$/g, '')
    .replace(/`/g, '')
    .trim();
}

function ensureMediaBundle(spec) {
  const existing = spec.media_bundle || {};
  const clips = existing.clips || {};
  const port = existing.portfolio || {};
  const clipsOk = ['hook', 'coding', 'macro', 'team', 'scale', 'skyline'].every((k) => clips[k] && fs.existsSync(clips[k]));
  const portOk = ['skuvo_clean', 'edict_clean', 'logo_white_alpha', 'aphelion', 'caustic', 'solstice', 'claremont'].every(
    (k) => port[k] && fs.existsSync(port[k])
  );
  if (clipsOk && portOk) return existing;

  const seqIdx = String(spec.seq_index || 0);
  const vfmt = spec.video_format || spec.craft_format || 'was_white_ai_agents';
  const raw = execFileSync('python3', [path.join(__dirname, 'free_cinema_media.py'), seqIdx, vfmt], { encoding: 'utf8' });
  const parsed = JSON.parse(raw);
  spec.media_bundle = parsed;
  return parsed;
}

function startAssetServer(bundle, htmlContent) {
  const port = bundle.portfolio || {};
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const u = (req.url || '/').split('?')[0];
      let fp = null;
      if (u === '/stage.html') {
        res.writeHead(200, { 'Content-Type': MIME['.html'] });
        res.end(htmlContent);
        return;
      } else if (u.startsWith('/assets/')) {
        fp = path.join(ASSETS_DIR, u.slice('/assets/'.length));
      } else if (u.startsWith('/olven/')) {
        const key = u.slice('/olven/'.length).replace(/\.png$/i, '');
        if (port[key]) fp = port[key];
      }
      if (fp && fs.existsSync(fp) && fs.statSync(fp).isFile()) {
        res.writeHead(200, { 'Content-Type': MIME[path.extname(fp).toLowerCase()] || 'application/octet-stream' });
        fs.createReadStream(fp).pipe(res);
      } else {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    srv.listen(0, '127.0.0.1', () => resolve({ server: srv, port: srv.address().port }));
  });
}

// 5 Radically Distinct GLSL Raymarched 6-Scene Cinema Arcs — EVERY wave opens & hits 50% midpoint in a unique optical world!
const SCENE_PLAYLISTS = {
  was_white_ai_agents: [
    'caustic_light_opener', 'cathedral_terminal', 'ferrofluid_alerts', 'solstice_before_after', 'cathedral_codediff', 'aphelion_closing',
  ],
  was_isometric_cloud: [
    'ferrofluid_opener', 'caustic_light_stat', 'solstice_before_after', 'cathedral_codediff', 'cathedral_terminal', 'aphelion_closing',
  ],
  was_3d_telemetry_apm: [
    'cathedral_opener', 'caustic_light_stat', 'ferrofluid_alerts', 'cathedral_codediff', 'solstice_before_after', 'aphelion_closing',
  ],
  was_orbital_architecture: [
    'solstice_opener', 'cathedral_terminal', 'caustic_light_stat', 'ferrofluid_codediff', 'solstice_before_after', 'aphelion_closing',
  ],
  agency_sizzle_fast: [
    'caustic_dark_opener', 'product_3d_skuvo', 'product_3d_edict', 'spatial_web_flash', 'caustic_light_stat', 'aphelion_closing',
  ],
};

function buildStoryVisuals(spec) {
  const sv = spec.story_visuals || {};
  const ms = spec.motion_scenes || {};
  const ex = spec.explainer || {};
  const prod = ((sv.portfolio_feature || ms.portfolio_feature || ex.portfolio_feature || 'skuvo') + '').toLowerCase() === 'edict' ? 'edict' : 'skuvo';

  const fallbackStat = (() => {
    const hay = `${spec.headline || ''} ${spec.youtube_title || ''} ${spec.source_signal || ''}`;
    const m = hay.match(/\b(\d+(?:\.\d+)?\s*(?:%|GB|GiB|MB|ms|s|x|B|M|K))\b/i);
    return m ? m[1] : '10x';
  })();

  const rawLines = Array.isArray(sv.terminal_lines) && sv.terminal_lines.length >= 3
    ? sv.terminal_lines
    : [
        `$ ${(ms.typed_prompt || 'run --prod-check').slice(0, 38)}`,
        `> ${(ms.problem_caption || 'scanning active pipeline...').slice(0, 38)}`,
        `! ${(ms.silo_caption || 'unbounded failure detected').slice(0, 38)}`,
        `+ ${(ms.hub_caption || 'guardrail locked & verified').slice(0, 38)}`,
      ];

  const rawAlerts = Array.isArray(sv.alerts) && sv.alerts.length >= 3
    ? sv.alerts
    : [
        { app: 'MONITOR', time: 'now', msg: stripMd(ms.problem_caption || 'Unexpected production spike') },
        { app: 'TRACE', time: '1s ago', msg: stripMd(ms.silo_caption || 'Root bottleneck isolated') },
        { app: 'VERIFIED', time: '2s ago', msg: stripMd(ms.hub_caption || 'Clean architecture deployed') },
      ];

  return {
    accent_theme: sv.accent_theme || 'emerald_speed',
    hook_kicker: stripMd(sv.hook_kicker || spec.series_tag || 'OPTICAL BRIEF').toUpperCase().slice(0, 26),
    hook_l1: stripMd(sv.hook_l1 || ms.hook_l1 || spec.poster_line1 || 'Real systems'),
    hook_l2: stripMd(sv.hook_l2 || ms.hook_l2 || spec.poster_line2 || 'built clean.'),
    big_stat: stripMd(sv.big_stat || fallbackStat).slice(0, 10),
    big_stat_label: stripMd(sv.big_stat_label || spec.takeaway_one_liner || 'Verified production benchmark').slice(0, 48),
    terminal_title: String(sv.terminal_title || ms.dashboard_title || 'bash · prod-engine').slice(0, 34),
    terminal_lines: rawLines.slice(0, 4).map((l) => String(l || '').trim().slice(0, 46)),
    alerts: rawAlerts.slice(0, 3).map((a) => ({
      app: stripMd(a.app || 'SYSTEM').toUpperCase().slice(0, 14),
      time: stripMd(a.time || 'now').slice(0, 10),
      msg: stripMd(a.msg || 'Event captured').slice(0, 48),
    })),
    before_label: stripMd(sv.before_label || ms.problem_caption || 'Fragile Defaults').slice(0, 34),
    before_metric: stripMd(sv.before_metric || ms.silo_caption || 'Silent failures at scale').slice(0, 40),
    after_label: stripMd(sv.after_label || ms.hub_caption || 'Engineered Architecture').slice(0, 34),
    after_metric: stripMd(sv.after_metric || ms.gears_caption || 'Predictable & verified').slice(0, 40),
    code_file: String(sv.code_file || 'boundary.ts').slice(0, 28),
    code_bad: String(sv.code_bad || '- allow_unbounded_write(true)').slice(0, 44),
    code_good: String(sv.code_good || '+ enforce_scoped_guard(policy)').slice(0, 44),
    closing_question: stripMd(sv.closing_question || 'Would you run this in prod?').slice(0, 56),
    portfolio_feature: prod,
  };
}

function buildConfig(spec, timings, outroOnly = false) {
  let vfmt = spec.video_format || spec.craft_format || timings.video_format || 'was_white_ai_agents';
  if (!SCENE_PLAYLISTS[vfmt]) {
    const compat = {
      enterprise_it_explainer: 'was_white_ai_agents',
      saas_dashboard_explainer: 'was_3d_telemetry_apm',
      corporate_profile_explainer: 'was_orbital_architecture',
      agency_sizzle_extended: 'agency_sizzle_fast',
    };
    vfmt = compat[vfmt] || 'was_white_ai_agents';
  }
  return {
    outro_only: outroOnly,
    video_format: vfmt,
    seed: Number(spec.seq_index || 1) * 1.37,
    playlist: SCENE_PLAYLISTS[vfmt],
    sv: buildStoryVisuals(spec),
    timings,
  };
}

// ============================================================================
// MASTER GLSL RAYMARCHING SHADER (5 PROCEDURAL CINEMA WORLDS + LIVE OPTICAL REFRACTION)
// ============================================================================
const FRAG_SHADER = `
precision highp float;

uniform vec2 u_res;
uniform float u_t;       // local scene time
uniform float u_gt;      // global video time
uniform float u_dur;     // scene duration
uniform int u_mode;      // 0=CausticGlass, 1=ObsidianCathedral, 2=SolsticeSea, 3=FerrofluidCore, 4=AphelionSingularity
uniform float u_light;   // 0.0=Dark Obsidian, 1.0=Bright Warm Alabaster Daylight
uniform vec3 u_accent;   // Story accent RGB
uniform float u_seed;
uniform float u_flash;   // Bloom transition flash (0..1)
uniform sampler2D u_tex; // Live high-res story typography texture for physical optical glass refraction!

mat2 rot(float a) {
  float c = cos(a), s = sin(a);
  return mat2(c, -s, s, c);
}

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  mat2 m = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = m * p * 2.02 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

float sdBox(vec3 p, vec3 b) {
  vec3 q = abs(p) - b;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0);
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

// ----------------------------------------------------------------------------
// WORLD 0: CAUSTIC OPTICAL GLASS (Sculptural Twisted Crystal Ring Refracting Live u_tex!)
// ----------------------------------------------------------------------------
float mapCaustic(vec3 p) {
  vec3 q = p;
  float a = u_t * 0.56 + u_seed * 0.4;
  q.xz *= rot(a);
  q.xy *= rot(a * 0.42 + 0.35);
  // Elegant sculptural twist leaving center aperture crisp so refracted headline/stat reads cleanly!
  float tw = sin(u_t * 0.65) * 0.55 + 0.42;
  q.xz *= rot(q.y * tw);

  float torus = sdTorus(q, vec2(0.96, 0.255));
  float rip = 0.026 * sin(q.x * 7.0 + u_t * 2.2) * cos(q.y * 7.0 - u_t * 1.8) * sin(q.z * 7.0);
  return torus + rip;
}

vec3 normCaustic(vec3 p) {
  vec2 e = vec2(0.0028, 0.0);
  return normalize(vec3(
    mapCaustic(p + e.xyy) - mapCaustic(p - e.xyy),
    mapCaustic(p + e.yxy) - mapCaustic(p - e.yxy),
    mapCaustic(p + e.yyx) - mapCaustic(p - e.yyx)
  ));
}

vec3 renderCaustic(vec2 uv, vec2 screenUv) {
  vec2 texUv = vec2(screenUv.x, 1.0 - screenUv.y);
  vec3 bgSample = texture2D(u_tex, texUv).rgb;

  vec3 studioBg = mix(
    vec3(0.025, 0.032, 0.052) + u_accent * 0.14 * exp(-length(uv) * 2.1),
    vec3(0.962, 0.948, 0.920) - vec3(0.04, 0.035, 0.025) * length(uv),
    u_light
  );
  float shaft = pow(max(0.0, sin(uv.x * 5.0 - uv.y * 2.0 + u_t * 0.8)), 6.0);
  studioBg += mix(u_accent * 0.07, vec3(0.08, 0.14, 0.13) * 0.06, u_light) * shaft;

  vec3 col = mix(studioBg, bgSample, 0.94);

  vec3 ro = vec3(sin(u_t * 0.35) * 0.22, cos(u_t * 0.28) * 0.14, 3.35 - 0.16 * smoothstep(0.0, u_dur, u_t));
  vec3 rd = normalize(vec3(uv, -1.68));

  float d = 0.0, hit = 0.0;
  for (int i = 0; i < 38; i++) {
    float h = mapCaustic(ro + rd * d);
    if (h < 0.0025) { hit = 1.0; break; }
    d += h;
    if (d > 6.5) break;
  }

  if (hit > 0.5) {
    vec3 p = ro + rd * d;
    vec3 n = normCaustic(p);
    float ndv = clamp(dot(n, -rd), 0.0, 1.0);
    float fresnel = pow(1.0 - ndv, 3.0);

    // Physical RGB Chromatic Dispersion Refraction (Caustic Signature Optics!)
    vec3 rDirR = refract(rd, n, 1.0 / 1.45);
    vec3 rDirG = refract(rd, n, 1.0 / 1.52);
    vec3 rDirB = refract(rd, n, 1.0 / 1.60);

    vec2 offR = (rDirR.xy - rd.xy) * 0.38;
    vec2 offG = (rDirG.xy - rd.xy) * 0.38;
    vec2 offB = (rDirB.xy - rd.xy) * 0.38;

    float rCh = texture2D(u_tex, clamp(texUv + vec2(offR.x, -offR.y), 0.002, 0.998)).r;
    float gCh = texture2D(u_tex, clamp(texUv + vec2(offG.x, -offG.y), 0.002, 0.998)).g;
    float bCh = texture2D(u_tex, clamp(texUv + vec2(offB.x, -offB.y), 0.002, 0.998)).b;
    vec3 refrCol = vec3(rCh, gCh, bCh) * mix(vec3(0.80, 0.96, 0.95), vec3(0.94, 0.98, 0.97), u_light);

    vec3 l1 = normalize(vec3(1.2, 1.4, 1.0));
    vec3 l2 = normalize(vec3(-1.3, -0.8, 0.9));
    vec3 refl = reflect(rd, n);
    float spec1 = pow(max(dot(refl, l1), 0.0), 48.0);
    float spec2 = pow(max(dot(refl, l2), 0.0), 24.0);

    vec3 irid = 0.5 + 0.5 * cos(6.28318 * (fresnel * 1.45 + u_t * 0.25 + vec3(0.0, 0.33, 0.67)));
    vec3 rimCol = mix(u_accent, irid, 0.60);

    col = mix(refrCol, rimCol * mix(1.25, 0.95, u_light), fresnel * 0.55);
    col += vec3(1.0, 0.98, 0.94) * spec1 * 1.45;
    col += mix(u_accent, vec3(0.96, 0.80, 0.48), 0.45) * spec2 * 0.55;
  } else {
    float aura = exp(-abs(length(uv) - 0.38) * 7.0) * 0.12;
    col += mix(u_accent, vec3(0.06, 0.45, 0.42), u_light) * aura;
  }
  return col;
}

// ----------------------------------------------------------------------------
// WORLD 1: OBSIDIAN MONOLITH CATHEDRAL (Infinite 3D Domain-Repeated Architecture Canyon)
// ----------------------------------------------------------------------------
float mapCathedral(vec3 p) {
  vec3 q = p;
  q.z -= u_t * 2.8;
  float cell = 2.6;
  vec2 id = floor(q.xz / cell);
  q.xz = mod(q.xz, cell) - 0.5 * cell;

  float corridor = abs(p.x) - 1.15;
  float h = 1.4 + 1.3 * hash(id + vec2(u_seed, 3.1));
  float pillar = sdBox(q - vec3(0.0, h * 0.5 - 1.6, 0.0), vec3(0.46, h, 0.46)) - 0.04;
  pillar = max(pillar, -corridor);

  float floorPlane = p.y + 1.55;
  return min(pillar, floorPlane);
}

vec3 normCathedral(vec3 p) {
  vec2 e = vec2(0.004, 0.0);
  return normalize(vec3(
    mapCathedral(p + e.xyy) - mapCathedral(p - e.xyy),
    mapCathedral(p + e.yxy) - mapCathedral(p - e.yxy),
    mapCathedral(p + e.yyx) - mapCathedral(p - e.yyx)
  ));
}

vec3 renderCathedral(vec2 uv) {
  vec3 ro = vec3(sin(u_t * 0.5) * 0.22, -0.35 + cos(u_t * 0.4) * 0.12, 0.0);
  vec3 rd = normalize(vec3(uv.x, uv.y + 0.06, -1.35));
  rd.xy *= rot(sin(u_t * 0.3) * 0.06);

  float d = 0.0, glow = 0.0, hit = 0.0;
  for (int i = 0; i < 38; i++) {
    vec3 p = ro + rd * d;
    float h = mapCathedral(p);
    glow += exp(-max(h, 0.0) * 6.0) * 0.022;
    if (h < 0.005) { hit = 1.0; break; }
    d += h * 0.88;
    if (d > 20.0) break;
  }

  vec3 fogCol = vec3(0.02, 0.032, 0.055) + u_accent * 0.12;
  vec3 col = fogCol;

  if (hit > 0.5) {
    vec3 p = ro + rd * d;
    vec3 n = normCathedral(p);
    vec3 lDir = normalize(vec3(0.3, 0.9, 0.5));
    float diff = max(dot(n, lDir), 0.0);
    float spec = pow(max(dot(reflect(rd, n), lDir), 0.0), 28.0);
    float fres = pow(1.0 - max(dot(n, -rd), 0.0), 3.0);

    vec3 wp = p; wp.z -= u_t * 2.8;
    float veinY = smoothstep(0.95, 0.995, sin(wp.y * 5.0 - u_t * 4.5 + wp.z * 0.7));
    float grid = smoothstep(0.92, 0.99, max(abs(sin(wp.x * 3.0)), abs(sin(wp.z * 3.0))));
    float isFloor = step(0.8, n.y);

    vec3 baseMat = vec3(0.035, 0.045, 0.065);
    col = baseMat * (0.35 + diff * 0.7) + vec3(0.95, 0.9, 0.82) * spec * 0.55 + u_accent * fres * 0.65;
    col += u_accent * veinY * (1.0 - isFloor) * 1.45;
    col += mix(u_accent, vec3(0.96, 0.76, 0.42), 0.35) * grid * isFloor * 0.42;

    float fog = 1.0 - exp(-d * 0.11);
    col = mix(col, fogCol, fog);
  }
  float beam = exp(-abs(uv.x) * 4.2) * exp(-abs(uv.y - 0.12) * 2.5);
  col += u_accent * (glow * 0.65 + beam * 0.48);
  return col;
}

// ----------------------------------------------------------------------------
// WORLD 2: SOLSTICE VOLUMETRIC SANCTUARY (Sunlit Clouds + Liquid Mirror Ocean + Floating Monolith)
// ----------------------------------------------------------------------------
vec3 renderSolstice(vec2 uv) {
  float horizon = -0.06 + 0.02 * sin(u_t * 0.5);
  vec2 sunPos = vec2(0.0, 0.24 + 0.03 * cos(u_t * 0.4));
  float sunD = length(uv - sunPos);

  vec3 skyTop = vec3(0.035, 0.065, 0.125);
  vec3 skyMid = mix(vec3(0.08, 0.28, 0.32), u_accent * 0.45, 0.4);
  vec3 sunCol = vec3(1.0, 0.82, 0.48);

  vec3 col;
  if (uv.y >= horizon) {
    float tY = clamp((uv.y - horizon) / 0.95, 0.0, 1.0);
    col = mix(skyMid, skyTop, pow(tY, 0.65));

    vec2 cUv = vec2(uv.x / (tY + 0.22), 1.0 / (tY + 0.22)) * 0.65;
    cUv.y -= u_t * 0.18;
    float cl = fbm(cUv * 1.4 + vec2(u_seed, 0.0));
    float clLit = smoothstep(0.42, 0.78, cl);
    vec3 clCol = mix(vec3(0.12, 0.20, 0.28), sunCol * 1.15, exp(-sunD * 2.2));
    col = mix(col, clCol, clLit * 0.72 * (1.0 - tY * 0.45));

    float rays = 0.5 + 0.5 * sin(atan(uv.y - sunPos.y, uv.x - sunPos.x) * 10.0 + u_t * 0.6);
    col += sunCol * (exp(-sunD * 9.5) * 1.6 + exp(-sunD * 2.6) * (0.45 + 0.18 * rays));
  } else {
    float depth = max(0.015, horizon - uv.y);
    vec2 wUv = vec2(uv.x / depth * 0.35, 0.45 / depth + u_t * 0.85);
    float w1 = fbm(wUv * 1.8);
    float w2 = fbm(wUv * 3.4 - vec2(u_t * 0.3, u_t * 0.7));
    float ripple = (w1 - 0.5) * 0.06 + (w2 - 0.5) * 0.03;

    vec2 reflUv = vec2(uv.x + ripple * 1.6, horizon + depth * 0.9 + ripple);
    float rSunD = length(reflUv - sunPos);
    vec3 waterBase = mix(vec3(0.02, 0.07, 0.10), skyMid * 0.65, exp(-depth * 4.5));
    float sunTrack = exp(-abs(uv.x + ripple * 2.2) * (10.0 - depth * 5.0)) * exp(-depth * 1.6);
    float sparkle = pow(max(0.0, w2), 5.0) * exp(-abs(uv.x) * 5.5);

    col = waterBase + sunCol * (sunTrack * 1.25 + exp(-rSunD * 5.0) * 0.35 + sparkle * 1.4);
    col += u_accent * 0.16 * exp(-depth * 3.2);
  }

  vec3 ro = vec3(0.0, 0.05, 3.6);
  vec3 rd = normalize(vec3(uv, -1.75));
  float d = 0.0, hit = 0.0;
  for (int i = 0; i < 28; i++) {
    vec3 p = ro + rd * d;
    p.y -= 0.08 + 0.05 * sin(u_t * 1.8);
    p.xz *= rot(0.32 + u_t * 0.25);
    float h = sdBox(p, vec3(0.34, 0.62, 0.10)) - 0.02;
    if (h < 0.003) { hit = 1.0; break; }
    d += h;
    if (d > 6.0) break;
  }
  if (hit > 0.5) {
    vec3 p = ro + rd * d;
    float edge = smoothstep(0.22, 0.35, abs(p.x)) + smoothstep(0.48, 0.62, abs(p.y - 0.08));
    col = mix(col * 0.22 + vec3(0.03, 0.05, 0.08), sunCol * 0.95 + u_accent * 0.4, clamp(edge * 0.55, 0.0, 0.85));
  }
  col += mix(u_accent, sunCol, 0.5) * exp(-abs(uv.y - horizon) * 14.0) * 0.28;
  return col;
}

// ----------------------------------------------------------------------------
// WORLD 3: FERROFLUID LIQUID-CHROME NEURAL CORE (Mirror Obsidian & Molten Gold Octane Render!)
// ----------------------------------------------------------------------------
float mapFerro(vec3 p) {
  vec3 q = p - vec3(0.0, -0.04, 0.0);
  q.xz *= rot(u_t * 0.52 + u_seed);
  q.yz *= rot(u_t * 0.34);
  float r = length(q);
  float d1 = sin(q.x * 6.8 + u_t * 2.5) * sin(q.y * 6.8 - u_t * 2.0) * sin(q.z * 6.8 + u_t * 1.7);
  float d2 = cos(q.x * 12.0 - u_t * 3.0) * cos(q.y * 12.0 + u_t * 2.4) * 0.32;
  return r - (0.76 + 0.145 * d1 + 0.04 * d2);
}

vec3 normFerro(vec3 p) {
  vec2 e = vec2(0.0028, 0.0);
  return normalize(vec3(
    mapFerro(p + e.xyy) - mapFerro(p - e.xyy),
    mapFerro(p + e.yxy) - mapFerro(p - e.yxy),
    mapFerro(p + e.yyx) - mapFerro(p - e.yyx)
  ));
}

vec3 renderFerro(vec2 uv) {
  vec3 col = vec3(0.014, 0.018, 0.030);
  // Subtle dramatic rim studio glow behind the sculpture
  col += u_accent * 0.16 * exp(-length(uv - vec2(0.0, -0.02)) * 2.6);
  col += vec3(0.96, 0.72, 0.36) * 0.08 * exp(-length(uv - vec2(0.18, 0.14)) * 3.0);

  // Pinpoint glowing micro-bokeh sparks
  for (int k = 0; k < 6; k++) {
    float fk = float(k);
    vec2 sp = vec2(sin(fk * 2.3 + u_t * 0.45) * 0.42, cos(fk * 1.7 - u_t * 0.38) * 0.62);
    col += mix(u_accent, vec3(1.0, 0.84, 0.48), mod(fk, 2.0)) * exp(-length(uv - sp) * 26.0) * 0.48;
  }

  vec3 ro = vec3(0.0, 0.0, 3.20 - 0.14 * sin(u_t * 0.6));
  vec3 rd = normalize(vec3(uv, -1.72));
  float d = 0.0, hit = 0.0;
  for (int i = 0; i < 40; i++) {
    float h = mapFerro(ro + rd * d);
    if (h < 0.0025) { hit = 1.0; break; }
    d += h * 0.76;
    if (d > 5.8) break;
  }
  if (hit > 0.5) {
    vec3 p = ro + rd * d;
    vec3 n = normFerro(p);
    vec3 refl = reflect(rd, n);
    float ndv = clamp(dot(n, -rd), 0.0, 1.0);
    float fres = pow(1.0 - ndv, 3.2);

    // High-contrast dark obsidian liquid-metal chrome with razor-sharp studio softbox strips!
    float strip1 = smoothstep(0.76, 0.94, sin(refl.y * 7.5 + refl.x * 3.0 + u_t * 0.45));
    float strip2 = smoothstep(0.82, 0.96, cos(refl.x * 8.0 - refl.z * 4.0 - u_t * 0.35));
    vec3 goldCol = vec3(1.0, 0.82, 0.44);
    vec3 darkMetal = vec3(0.018, 0.024, 0.036);

    vec3 l1 = normalize(vec3(1.1, 1.4, 1.0));
    vec3 l2 = normalize(vec3(-1.3, -0.6, 0.9));
    float sp1 = pow(max(dot(refl, l1), 0.0), 64.0);
    float sp2 = pow(max(dot(refl, l2), 0.0), 28.0);

    // Glowing cyan/gold Fresnel rim + molten inner trough emission
    float trough = smoothstep(0.86, 0.64, length(p));
    col = darkMetal
      + mix(u_accent, goldCol, 0.48) * strip1 * 0.58
      + vec3(0.95, 0.97, 1.0) * strip2 * 0.45
      + mix(u_accent, goldCol, 0.35) * fres * 1.15
      + vec3(1.0, 0.98, 0.95) * sp1 * 1.85
      + goldCol * sp2 * 0.72
      + u_accent * trough * 0.38;
  }
  return col;
}

// ----------------------------------------------------------------------------
// WORLD 4: APHELION SINGULARITY (Elevated Interstellar Black Hole + Pinpoint Starfield!)
// ----------------------------------------------------------------------------
vec3 renderAphelion(vec2 uv) {
  // Position singularity cleanly in upper-center ABOVE the closing glass debate card!
  vec2 center = vec2(0.0, 0.30);
  vec2 p = uv - center;
  float r = length(p);
  float ang = atan(p.y, p.x);

  // Pinpoint twinkling gravitational-lensed starfield (ZERO blocky cells!)
  float lens = 0.042 / max(0.09, r);
  vec2 warpedUv = p * (1.0 - lens) + center;
  vec2 cellUv = warpedUv * 42.0;
  vec2 cellId = floor(cellUv);
  vec2 cellF = fract(cellUv) - 0.5;
  float sHash = hash(cellId + vec2(u_seed, 2.3));
  vec2 sOff = vec2(hash(cellId + 7.1) - 0.5, hash(cellId + 13.7) - 0.5) * 0.62;
  float starDot = smoothstep(0.11, 0.015, length(cellF - sOff)) * step(0.89, sHash);
  float twinkle = 0.65 + 0.35 * sin(u_t * 3.5 + sHash * 40.0);
  float starMask = smoothstep(0.21, 0.34, r);
  vec3 col = vec3(0.012, 0.016, 0.028) + mix(vec3(0.82, 0.90, 1.0), vec3(1.0, 0.88, 0.68), fract(sHash * 17.3)) * starDot * twinkle * starMask * 1.15;

  // Volumetric tilted plasma accretion ring (Interstellar double-bent disk!)
  vec2 tiltP = vec2(p.x * 0.92, p.y * 3.35 + sin(p.x * 3.4) * 0.032);
  float diskR = length(tiltP);
  float swirl = fbm(vec2(diskR * 7.5 - u_t * 1.15, ang * 2.4 + u_t * 0.95));
  float diskBand = exp(-abs(diskR - 0.34) * 14.5) * (0.58 + 0.78 * swirl);

  // Crisp Einstein photon ring curving over the event horizon
  float photonRing = exp(-abs(r - 0.195) * 48.0) * 1.95;
  float corona = exp(-abs(r - 0.20) * 8.5) * (0.52 + 0.48 * fbm(vec2(ang * 3.2 - u_t * 0.85, r * 12.0)));

  vec3 hotCore = vec3(1.0, 0.94, 0.78);
  vec3 plasmaA = vec3(0.98, 0.68, 0.28);
  vec3 plasmaB = mix(u_accent, vec3(0.22, 0.92, 0.82), 0.55);

  col += mix(plasmaA, hotCore, clamp(diskBand, 0.0, 1.0)) * diskBand * 1.5;
  col += mix(plasmaB, hotCore, 0.52) * (photonRing + corona * 0.78);

  // Pure void black event horizon sphere masking inner core
  float horizonMask = smoothstep(0.175, 0.192, r);
  col *= mix(0.015, 1.0, horizonMask);

  // Glowing front-pass accretion stream crossing in front of black horizon
  float frontArc = exp(-abs(p.y + 0.012) * 32.0) * exp(-abs(p.x) * 2.8) * (0.65 + 0.40 * swirl);
  col += hotCore * frontArc * 1.05;

  // Anamorphic horizontal cinema lens flare across singularity
  float flare = exp(-abs(p.y) * 28.0) * exp(-abs(p.x) * 2.0) * 0.45;
  col += mix(plasmaA, plasmaB, 0.42) * flare;

  return col;
}

void main() {
  vec2 screenUv = gl_FragCoord.xy / u_res;
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / u_res.x;

  vec3 col;
  if (u_mode == 0) {
    col = renderCaustic(uv, screenUv);
  } else if (u_mode == 1) {
    col = renderCathedral(uv);
  } else if (u_mode == 2) {
    col = renderSolstice(uv);
  } else if (u_mode == 3) {
    col = renderFerro(uv);
  } else {
    col = renderAphelion(uv);
  }

  // ACES-inspired cinema filmic tone curve + subtle 35mm organic grain
  if (u_light < 0.5) {
    col = (col * (2.45 * col + 0.04)) / (col * (2.35 * col + 0.58) + 0.14);
    float vig = 1.0 - dot(uv * vec2(0.85, 0.55), uv * vec2(0.85, 0.55)) * 0.48;
    col *= clamp(vig, 0.45, 1.0);
  }
  float g = (hash(gl_FragCoord.xy + fract(u_gt) * 197.3) - 0.5) * 0.028;
  col += g;

  // Smooth blinding optical light bloom into white swash outro (or crisp scene transition pulse)
  col = mix(col, vec3(1.0, 0.995, 0.985), clamp(u_flash, 0.0, 1.0));
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

function buildStageHtml(cfg) {
  const cfgJson = JSON.stringify(cfg).replace(/<\/script>/gi, '<\\/script>');
  const fragJson = JSON.stringify(FRAG_SHADER);
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8" />
<style>
  @font-face { font-family: 'Instrument Serif'; src: url('/assets/InstrumentSerif-Italic.woff2') format('woff2'); font-weight: 400; font-style: italic; }
  @font-face { font-family: 'Plus Jakarta Sans'; src: url('/assets/PlusJakartaSans.woff2') format('woff2'); font-weight: 400 800; }
  @font-face { font-family: 'IBM Plex Mono'; src: url('/assets/IBMPlexMono.woff2') format('woff2'); font-weight: 400 700; }
  * { margin: 0; padding: 0; box-sizing: border-box; }
  html, body { width: ${W}px; height: ${H}px; overflow: hidden; background: #04060B; position: relative; }
  #gl { position: fixed; inset: 0; width: ${W}px; height: ${H}px; display: block; z-index: 1; }
  #stage3d {
    position: fixed; inset: 0; width: ${W}px; height: ${H}px; z-index: 2;
    pointer-events: none; perspective: 1350px; display: none;
    align-items: center; justify-content: center; overflow: hidden; padding-bottom: 180px;
  }
  #hud { position: fixed; inset: 0; width: ${W}px; height: ${H}px; display: block; z-index: 3; pointer-events: none; }
  .tilted-tablet {
    width: 960px; height: 710px; border-radius: 32px;
    background: linear-gradient(155deg, rgba(16,22,32,0.88) 0%, rgba(8,12,18,0.92) 100%);
    border: 2.5px solid rgba(56, 232, 198, 0.45);
    box-shadow: 0 55px 120px rgba(0,0,0,0.85), 0 0 90px rgba(20,184,154,0.22), inset 0 1px 0 rgba(255,255,255,0.22);
    transform-style: preserve-3d; overflow: hidden; position: relative;
    font-family: 'Plus Jakarta Sans', sans-serif; color: #F5F7FA;
  }
  .gloss-sheen {
    position: absolute; inset: 0; pointer-events: none;
    background: linear-gradient(125deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.02) 34%, transparent 56%);
  }
</style>
</head>
<body>
<canvas id="gl" width="${GL_W}" height="${GL_H}"></canvas>
<div id="stage3d"></div>
<canvas id="hud" width="${W}" height="${H}"></canvas>
<script>
const W = ${W}, H = ${H}, GL_W = ${GL_W}, GL_H = ${GL_H}, FPS = ${FPS};
const CFG = ${cfgJson};
const TIM = CFG.timings;
const SCENES = TIM.scenes || [];
const OUTRO_START = TIM.outro_start || 0;
const CUES = TIM.word_cues || [];
const SHOW_SUBS = Boolean(TIM.show_subtitles || TIM.has_vo);
const SV = CFG.sv;
const PLAYLIST = CFG.playlist || [];

const glCanvas = document.getElementById('gl');
const gl = glCanvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false });
const hudCanvas = document.getElementById('hud');
const hctx = hudCanvas.getContext('2d');
const stage3d = document.getElementById('stage3d');

// Offscreen optical typography source canvas uploaded live into GLSL u_tex for Caustic refraction!
const texCanvas = document.createElement('canvas');
texCanvas.width = 540;
texCanvas.height = 960;
const tctx = texCanvas.getContext('2d');

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
const easeOutExpo = (x) => { const t = clamp(x); return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); };
const easeInOutQuart = (x) => { const t = clamp(x); return t < 0.5 ? 8*t*t*t*t : 1 - Math.pow(-2*t+2, 4)/2; };
const easeOutBack = (x) => { const t = clamp(x), c1 = 1.45, c3 = c1 + 1; return 1 + c3*Math.pow(t-1,3) + c1*Math.pow(t-1,2); };

const EMERALD = '#14C8A8';
const CYAN = '#38E8C6';
const DEEP_TEAL = '#096A66';
const GOLD = '#FFD166';
const BRASS = '#F5C469';
const INDIGO = '#6E8BFF';
const CRIMSON = '#FF4D5E';
const IVORY = '#F8F5EE';

const ACCENT_RGB = {
  crimson_alert: [1.0, 0.28, 0.36],
  emerald_speed: [0.08, 0.85, 0.72],
  indigo_ai:     [0.42, 0.54, 1.0],
  amber_cost:    [0.96, 0.74, 0.34],
}[SV.accent_theme] || [0.08, 0.85, 0.72];

const ACCENT_HEX = {
  crimson_alert: CRIMSON,
  emerald_speed: CYAN,
  indigo_ai:     INDIGO,
  amber_cost:    GOLD,
}[SV.accent_theme] || CYAN;

// ----------------------------------------------------------------------------
// COMPILE & LINK WEBGL RAYMARCHING PIPELINE
// ----------------------------------------------------------------------------
const vsSrc = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }';
const fsSrc = ${fragJson};
function mkShader(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error('GLSL compile error: ' + gl.getShaderInfoLog(s));
  }
  return s;
}
const glProg = gl.createProgram();
gl.attachShader(glProg, mkShader(gl.VERTEX_SHADER, vsSrc));
gl.attachShader(glProg, mkShader(gl.FRAGMENT_SHADER, fsSrc));
gl.linkProgram(glProg);
gl.useProgram(glProg);

const quadBuf = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
const aPos = gl.getAttribLocation(glProg, 'p');
gl.enableVertexAttribArray(aPos);
gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

const uRes = gl.getUniformLocation(glProg, 'u_res');
const uT = gl.getUniformLocation(glProg, 'u_t');
const uGt = gl.getUniformLocation(glProg, 'u_gt');
const uDur = gl.getUniformLocation(glProg, 'u_dur');
const uMode = gl.getUniformLocation(glProg, 'u_mode');
const uLight = gl.getUniformLocation(glProg, 'u_light');
const uAccent = gl.getUniformLocation(glProg, 'u_accent');
const uSeed = gl.getUniformLocation(glProg, 'u_seed');
const uFlash = gl.getUniformLocation(glProg, 'u_flash');
const uTexLoc = gl.getUniformLocation(glProg, 'u_tex');

const glTex = gl.createTexture();
gl.activeTexture(gl.TEXTURE0);
gl.bindTexture(gl.TEXTURE_2D, glTex);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
gl.uniform1i(uTexLoc, 0);
gl.uniform2f(uRes, GL_W, GL_H);
gl.uniform3f(uAccent, ACCENT_RGB[0], ACCENT_RGB[1], ACCENT_RGB[2]);
gl.uniform1f(uSeed, CFG.seed || 1.37);

function uploadOpticalTexture() {
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, glTex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texCanvas);
}

// ----------------------------------------------------------------------------
// ASSETS & TYPOGRAPHY HELPERS
// ----------------------------------------------------------------------------
function loadImg(src) {
  return new Promise((res) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = () => res(im);
    im.src = src;
  });
}

let IMG_LOGO_B, IMG_LOGO_W;
async function initAssets() {
  await Promise.all([
    document.fonts.ready,
    loadImg('/assets/logo_black_on_white.png').then((im) => (IMG_LOGO_B = im)),
    loadImg('/olven/logo_white_alpha.png').then((im) => (IMG_LOGO_W = im)),
  ]);
  window.__STAGE_READY__ = true;
}
initAssets();

function rrect(c, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + rr, y);
  c.arcTo(x + w, y, x + w, y + h, rr);
  c.arcTo(x + w, y + h, x, y + h, rr);
  c.arcTo(x, y + h, x, y, rr);
  c.arcTo(x, y, x + w, y, rr);
  c.closePath();
}

function fitFont(c, text, maxPx, maxW, family, weight = '800', style = 'normal', minPx = 22) {
  let sz = maxPx;
  while (sz > minPx) {
    c.font = style + ' ' + weight + ' ' + sz + 'px ' + family;
    if (c.measureText(String(text || '')).width <= maxW) break;
    sz -= 2;
  }
  return { sz, font: style + ' ' + weight + ' ' + sz + 'px ' + family };
}

function wrapLines(c, text, maxW, maxLines = 2) {
  const words = String(text || '').trim().split(/\\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const test = cur ? cur + ' ' + w : w;
    if (c.measureText(test).width <= maxW || !cur) {
      cur = test;
    } else if (lines.length < maxLines - 1) {
      lines.push(cur);
      cur = w;
    } else {
      cur = test;
    }
  }
  if (cur) lines.push(cur);
  return lines.slice(0, maxLines);
}

function fitWrappedText(c, text, startPx, minPx, maxW, maxLines, family, weight = '800') {
  let sz = startPx;
  let lines = [String(text || '')];
  while (sz >= minPx) {
    c.font = weight + ' ' + sz + 'px ' + family;
    lines = wrapLines(c, text, maxW, maxLines);
    const widest = Math.max(0, ...lines.map((ln) => c.measureText(ln).width));
    if (widest <= maxW) break;
    sz -= 3;
  }
  return { sz, font: weight + ' ' + sz + 'px ' + family, lines };
}

// ----------------------------------------------------------------------------
// CAUSTIC OPTICAL BACKDROP TEXTURE PAINTER (Refracted LIVE through 3D Glass!)
// ----------------------------------------------------------------------------
function paintCausticTexture(isLight, modeKind, lt) {
  const bg = tctx.createLinearGradient(0, 0, 0, 960);
  if (isLight) {
    bg.addColorStop(0, '#FBF9F4');
    bg.addColorStop(1, '#EBE4D5');
  } else {
    bg.addColorStop(0, '#04070D');
    bg.addColorStop(1, '#09131D');
  }
  tctx.fillStyle = bg;
  tctx.fillRect(0, 0, 540, 960);

  // Architectural hairline grid behind glass
  tctx.strokeStyle = isLight ? 'rgba(11,13,18,0.065)' : 'rgba(255,255,255,0.05)';
  tctx.lineWidth = 1;
  for (let x = 0; x <= 540; x += 45) { tctx.beginPath(); tctx.moveTo(x, 0); tctx.lineTo(x, 960); tctx.stroke(); }
  for (let y = 0; y <= 960; y += 45) { tctx.beginPath(); tctx.moveTo(0, y); tctx.lineTo(540, y); tctx.stroke(); }

  tctx.save();
  tctx.textAlign = 'center';
  tctx.textBaseline = 'middle';

  if (modeKind === 'caustic_light_stat') {
    // Giant animated hero stat physically refracted & split into RGB caustics by the glass lens!
    const rawStat = String(SV.big_stat || '8GB');
    const numM = rawStat.match(/^([<>~]?\\s*)(\\d+(?:\\.\\d+)?)(.*)$/);
    let disp = rawStat;
    if (numM) {
      const target = parseFloat(numM[2]);
      const dec = numM[2].includes('.') ? numM[2].split('.')[1].length : 0;
      const cv = lerp(target * 0.3, target, easeOutExpo(clamp(lt / 0.68)));
      disp = (numM[1] || '') + (dec > 0 ? cv.toFixed(dec) : String(Math.round(cv))) + (numM[3] || '');
    }
    const sf = fitFont(tctx, disp, 114, 240, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 62);
    tctx.font = sf.font;
    tctx.fillStyle = isLight ? '#090B10' : '#FFFFFF';
    tctx.fillText(disp, 270, 456);

    // Repeating editorial kinetic ticker band behind the crystal lens for hypnotic optical refraction!
    const bandTxt = (SV.hook_kicker + '  ·  ' + SV.big_stat + '  ·  ').repeat(3);
    tctx.font = '700 22px "IBM Plex Mono", monospace';
    tctx.fillStyle = isLight ? 'rgba(9,106,102,0.58)' : 'rgba(56,232,198,0.58)';
    const drift = (lt * 46) % 240;
    tctx.fillText(bandTxt, 270 - drift + 80, 296);
    tctx.fillText(bandTxt, 270 + drift - 80, 616);
  } else {
    // Monumental story typography refracted behind the spinning crystal lens!
    const f1 = fitFont(tctx, SV.hook_l1, 66, 430, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 40);
    const f2 = fitFont(tctx, SV.hook_l2, 76, 430, '"Instrument Serif", Georgia, serif', '400', 'italic', 44);
    tctx.font = f1.font;
    tctx.fillStyle = isLight ? '#0B0C10' : '#FFFFFF';
    tctx.fillText(SV.hook_l1, 270, 390);
    tctx.font = f2.font;
    tctx.fillStyle = isLight ? DEEP_TEAL : GOLD;
    tctx.fillText(SV.hook_l2, 270, 486);

    // Bold geometric accent bars for unmistakable chromatic bending through the crystal
    tctx.fillStyle = isLight ? DEEP_TEAL : ACCENT_HEX;
    tctx.fillRect(90, 558, 360, 10);
    tctx.fillStyle = isLight ? 'rgba(11,13,18,0.75)' : 'rgba(255,209,102,0.85)';
    tctx.font = '700 19px "IBM Plex Mono", monospace';
    tctx.fillText(SV.hook_kicker + '  //  ' + SV.big_stat, 270, 600);
  }
  tctx.restore();
  uploadOpticalTexture();
}

// ----------------------------------------------------------------------------
// VISIONOS TRANSLUCENT GLASS PANEL HELPER (Ultra-thin specular rim, lets 3D shader shine through!)
// ----------------------------------------------------------------------------
function drawGlassCard(c, x, y, w, h, r, borderCol, tintRgba = 'rgba(8,12,20,0.58)') {
  c.save();
  c.shadowColor = 'rgba(0,0,0,0.52)';
  c.shadowBlur = 44;
  c.shadowOffsetY = 18;
  c.fillStyle = tintRgba;
  rrect(c, x, y, w, h, r);
  c.fill();
  c.shadowBlur = 0; c.shadowOffsetY = 0;

  // Subtle glass top sheen
  const sheen = c.createLinearGradient(x, y, x, y + h * 0.55);
  sheen.addColorStop(0, 'rgba(255,255,255,0.12)');
  sheen.addColorStop(1, 'rgba(255,255,255,0.0)');
  c.fillStyle = sheen;
  rrect(c, x + 1, y + 1, w - 2, h - 2, r - 1);
  c.fill();

  c.strokeStyle = borderCol;
  c.lineWidth = 2;
  rrect(c, x, y, w, h, r);
  c.stroke();
  c.restore();
}

// ----------------------------------------------------------------------------
// ARCHITECTURAL HUD OVERLAYS (Floating over the Live Raymarched 3D Worlds!)
// ----------------------------------------------------------------------------
function drawCinemaOpenerHud(c, isLight, lt) {
  const p = easeOutExpo(clamp(0.70 + lt / 0.22));
  c.save();
  // Floating precision kicker badge
  const kTxt = SV.hook_kicker;
  c.font = '700 22px "IBM Plex Mono", monospace';
  const kw = c.measureText(kTxt).width + 58;
  const ky = 178;
  drawGlassCard(c, (W - kw) / 2, ky - 25, kw, 50, 25,
    isLight ? 'rgba(9,106,102,0.45)' : 'rgba(255,255,255,0.28)',
    isLight ? 'rgba(255,255,255,0.72)' : 'rgba(8,12,20,0.52)');
  c.fillStyle = isLight ? DEEP_TEAL : ACCENT_HEX;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('● ' + kTxt, W / 2, ky + 1);

  // Crisp editorial hook headline positioned cleanly in top third (leaving center 3D sculpture unobstructed!)
  const f1 = fitFont(c, SV.hook_l1, 90, W - 110, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 52);
  const f2 = fitFont(c, SV.hook_l2, 108, W - 110, '"Instrument Serif", Georgia, serif', '400', 'italic', 58);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  if (!isLight) { c.shadowColor = 'rgba(0,0,0,0.85)'; c.shadowBlur = 30; c.shadowOffsetY = 8; }
  c.font = f1.font;
  c.fillStyle = isLight ? '#0B0C10' : '#FFFFFF';
  c.fillText(SV.hook_l1, W / 2, 300 + lerp(10, 0, p));
  c.font = f2.font;
  c.fillStyle = isLight ? DEEP_TEAL : GOLD;
  c.fillText(SV.hook_l2, W / 2, 408 + lerp(12, 0, p));
  c.restore();
}

function drawTopPill(c, label, isLight, lt) {
  const p = easeOutExpo(clamp(0.45 + lt / 0.24));
  c.save();
  c.globalAlpha = p;
  c.font = '700 22px "IBM Plex Mono", monospace';
  const tw = c.measureText(label).width + 56;
  const y = 186;
  drawGlassCard(c, (W - tw) / 2, y - 24, tw, 48, 24,
    isLight ? 'rgba(11,13,18,0.22)' : 'rgba(255,255,255,0.24)',
    isLight ? 'rgba(255,255,255,0.72)' : 'rgba(8,12,20,0.52)');
  c.fillStyle = isLight ? '#0B0C10' : IVORY;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(label, W / 2, y + 1);
  c.restore();
}

function drawGlassTerminalHud(c, lt, dur, isOpener) {
  if (isOpener) drawCinemaOpenerHud(c, false, lt);
  else drawTopPill(c, 'LIVE SYSTEM TRACE', false, lt);

  const bx = 66, by = isOpener ? 520 : 370, bw = W - 132, bh = 640;
  const enter = easeOutCubic(clamp(0.60 + lt / 0.28));
  c.save();
  c.translate(W / 2, by + bh / 2);
  c.scale(lerp(0.95, 1.0, enter), lerp(0.95, 1.0, enter));
  c.translate(-W / 2, -(by + bh / 2));

  drawGlassCard(c, bx, by, bw, bh, 28, 'rgba(255,255,255,0.22)', 'rgba(6,10,18,0.62)');

  // Minimal header strip
  c.fillStyle = 'rgba(255,255,255,0.06)';
  rrect(c, bx + 2, by + 2, bw - 4, 64, 26); c.fill();
  c.fillStyle = '#FF5F56'; c.beginPath(); c.arc(bx + 34, by + 34, 8, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#FFBD2E'; c.beginPath(); c.arc(bx + 62, by + 34, 8, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#27C93F'; c.beginPath(); c.arc(bx + 90, by + 34, 8, 0, Math.PI * 2); c.fill();

  c.fillStyle = '#C6D2E2'; c.font = '600 20px "IBM Plex Mono", monospace';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(SV.terminal_title, W / 2, by + 34);

  const lines = SV.terminal_lines || [];
  const lineWindow = Math.max(0.42, (dur * 0.78) / Math.max(1, lines.length));
  let curY = by + 132;
  lines.forEach((rawLine, idx) => {
    const startT = idx * lineWindow * 0.68;
    const localP = clamp((lt - startT) / (lineWindow * 0.75));
    if (localP <= 0.01 && idx > 0) return;
    const chars = idx === 0
      ? Math.max(Math.floor(rawLine.length * 0.45), Math.floor(rawLine.length * localP))
      : Math.floor(rawLine.length * localP);
    const shown = rawLine.slice(0, Math.max(1, chars));

    const isAlert = rawLine.startsWith('!') || /fail|error|drop|alert|block|delete|oom/i.test(rawLine);
    const isOk = rawLine.startsWith('+') || /ok|pass|verified|live|zero-copy/i.test(rawLine);
    const isCmd = rawLine.startsWith('$');

    if (isAlert || isOk) {
      c.fillStyle = isAlert ? 'rgba(255,77,94,0.22)' : 'rgba(20,200,168,0.22)';
      c.strokeStyle = isAlert ? 'rgba(255,77,94,0.60)' : 'rgba(56,232,198,0.60)';
      c.lineWidth = 1.8;
      rrect(c, bx + 26, curY - 38, bw - 52, 88, 16); c.fill(); c.stroke();
    }

    const lf = fitFont(c, rawLine, 30, bw - 92, '"IBM Plex Mono", monospace', '700', 'normal', 20);
    c.font = lf.font;
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillStyle = isAlert ? '#FF98A2' : (isOk ? '#6FF7DF' : (isCmd ? GOLD : '#EDF2F9'));
    const cursor = localP < 0.99 && Math.floor(lt * 8) % 2 === 0 ? '█' : '';
    c.fillText(shown + cursor, bx + 44, curY + 5);
    curY += 120;
  });
  c.restore();
}

function drawCausticStatHud(c, isLight, lt) {
  drawTopPill(c, 'OPTICAL BENCHMARK', isLight, lt);
  const label = String(SV.big_stat_label || '');
  const single = fitFont(c, label, 36, W - 188, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 26);
  c.font = single.font;
  const useSingle = c.measureText(label).width <= W - 188;
  const wrapped = useSingle
    ? { font: single.font, sz: single.sz, lines: [label] }
    : fitWrappedText(c, label, 36, 26, W - 188, 2, '"Plus Jakarta Sans", sans-serif', '800');
  const pillH = wrapped.lines.length === 1 ? 88 : 132;
  const py = wrapped.lines.length === 1 ? 1224 : 1196;
  drawGlassCard(c, 64, py, W - 128, pillH, 26,
    isLight ? 'rgba(9,106,102,0.30)' : 'rgba(255,255,255,0.22)',
    isLight ? 'rgba(255,255,255,0.82)' : 'rgba(8,12,20,0.58)');
  c.save();
  c.font = wrapped.font;
  c.fillStyle = isLight ? '#0B0C10' : '#FFFFFF';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const step = wrapped.sz + 10;
  const startY = py + pillH / 2 - ((wrapped.lines.length - 1) * step) / 2;
  wrapped.lines.forEach((ln, i) => c.fillText(ln, W / 2, startY + i * step));
  c.restore();
}

function drawSolsticeBeforeAfterHud(c, lt, isOpener) {
  if (isOpener) drawCinemaOpenerHud(c, false, lt);
  else drawTopPill(c, 'BEFORE  VS  AFTER', false, lt);

  const bx = 68, bw = W - 136;
  const topY = isOpener ? 495 : 345;
  const cardH = 305;
  const p2 = easeOutBack(clamp((lt - 0.18) / 0.36));

  // TOP FROSTED GLASS PLATE: BEFORE
  drawGlassCard(c, bx, topY, bw, cardH, 28, 'rgba(255,95,110,0.68)', 'rgba(32,10,16,0.64)');
  c.save();
  c.fillStyle = 'rgba(255,77,94,0.26)';
  rrect(c, bx + 34, topY + 32, 180, 44, 22); c.fill();
  c.fillStyle = '#FF95A0'; c.font = '700 21px "IBM Plex Mono", monospace';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('✕  BEFORE', bx + 124, topY + 55);

  const bf1 = fitFont(c, SV.before_label, 50, bw - 74, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 32);
  c.fillStyle = '#FFFFFF'; c.font = bf1.font; c.textAlign = 'left';
  c.fillText(SV.before_label, bx + 36, topY + 144);
  const bf2 = fitFont(c, SV.before_metric, 34, bw - 74, '"IBM Plex Mono", monospace', '700', 'normal', 22);
  c.fillStyle = '#FFA3AD'; c.font = bf2.font;
  c.fillText(SV.before_metric, bx + 36, topY + 226);
  c.restore();

  // FLOATING TRANSITION ORB
  const arrowY = topY + cardH + 44;
  c.save();
  c.fillStyle = EMERALD; c.shadowColor = EMERALD; c.shadowBlur = 24;
  c.beginPath(); c.arc(W / 2, arrowY, 32, 0, Math.PI * 2); c.fill();
  c.shadowBlur = 0;
  c.fillStyle = '#041411'; c.font = '800 36px "Plus Jakarta Sans", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('↓', W / 2, arrowY + 2);
  c.restore();

  // BOTTOM FROSTED GLASS PLATE: AFTER
  const botY = arrowY + 44;
  c.save();
  c.globalAlpha = clamp(p2 * 1.4);
  c.translate(W / 2, botY + cardH / 2 + lerp(26, 0, clamp(p2)));
  c.scale(lerp(0.95, 1.0, clamp(p2)), lerp(0.95, 1.0, clamp(p2)));
  c.translate(-W / 2, -(botY + cardH / 2));

  drawGlassCard(c, bx, botY, bw, cardH, 28, 'rgba(56,232,198,0.75)', 'rgba(8,30,28,0.68)');
  c.fillStyle = 'rgba(20,200,168,0.28)';
  rrect(c, bx + 34, botY + 32, 168, 44, 22); c.fill();
  c.fillStyle = '#6FF7DF'; c.font = '700 21px "IBM Plex Mono", monospace';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('✓  AFTER', bx + 118, botY + 55);

  const af1 = fitFont(c, SV.after_label, 50, bw - 74, '"Plus Jakarta Sans", sans-serif', '800', 'normal', 32);
  c.fillStyle = '#FFFFFF'; c.font = af1.font; c.textAlign = 'left';
  c.fillText(SV.after_label, bx + 36, botY + 144);
  const af2 = fitFont(c, SV.after_metric, 34, bw - 74, '"IBM Plex Mono", monospace', '700', 'normal', 22);
  c.fillStyle = '#6FF7DF'; c.font = af2.font;
  c.fillText(SV.after_metric, bx + 36, botY + 226);
  c.restore();
}

function drawGlassCodeDiffHud(c, lt) {
  drawTopPill(c, 'THE EXACT CODE FIX', false, lt);
  const bx = 62, by = 365, bw = W - 124, bh = 635;
  drawGlassCard(c, bx, by, bw, bh, 28, 'rgba(130,158,255,0.48)', 'rgba(8,11,20,0.68)');

  c.save();
  c.fillStyle = 'rgba(255,255,255,0.06)';
  rrect(c, bx + 2, by + 2, bw - 4, 68, 26); c.fill();
  c.fillStyle = '#F0F5FC'; c.font = '700 23px "IBM Plex Mono", monospace';
  c.textAlign = 'left'; c.textBaseline = 'middle';
  c.fillText(SV.code_file, bx + 34, by + 36);
  c.fillStyle = '#FF8A96'; c.textAlign = 'right'; c.fillText('-1', bx + bw - 92, by + 36);
  c.fillStyle = '#6FF7DF'; c.fillText('+1', bx + bw - 34, by + 36);

  c.fillStyle = '#8B98AB'; c.font = '500 25px "IBM Plex Mono", monospace';
  c.textAlign = 'left';
  c.fillText('14   // production safeguard', bx + 34, by + 136);

  // Red deleted line
  const badY = by + 198;
  c.fillStyle = 'rgba(255,77,94,0.22)'; c.fillRect(bx + 14, badY, bw - 28, 128);
  c.fillStyle = CRIMSON; c.fillRect(bx + 14, badY, 8, 128);
  const badTxt = SV.code_bad.startsWith('-') ? SV.code_bad : '- ' + SV.code_bad;
  const fBad = fitFont(c, badTxt, 31, bw - 88, '"IBM Plex Mono", monospace', '700', 'normal', 20);
  c.font = fBad.font; c.fillStyle = '#FFACB5';
  c.fillText(badTxt, bx + 42, badY + 64);
  const strikeP = easeOutCubic(clamp((lt - 0.30) / 0.42));
  if (strikeP > 0.01) {
    const tw = Math.min(bw - 96, c.measureText(badTxt).width);
    c.strokeStyle = 'rgba(255,95,110,0.9)'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(bx + 42, badY + 64); c.lineTo(bx + 42 + tw * strikeP, badY + 64); c.stroke();
  }

  // Green fixed line
  const goodY = badY + 152;
  const goodP = easeOutCubic(clamp((lt - 0.38) / 0.58));
  if (goodP > 0.02) {
    c.globalAlpha = clamp(goodP * 1.6);
    c.fillStyle = 'rgba(20,200,168,0.24)'; c.fillRect(bx + 14, goodY, bw - 28, 128);
    c.fillStyle = EMERALD; c.fillRect(bx + 14, goodY, 8, 128);
    const goodTxt = SV.code_good.startsWith('+') ? SV.code_good : '+ ' + SV.code_good;
    const fGood = fitFont(c, goodTxt, 31, bw - 88, '"IBM Plex Mono", monospace', '700', 'normal', 20);
    c.font = fGood.font; c.fillStyle = '#7DF9E1';
    c.fillText(goodTxt.slice(0, Math.max(2, Math.floor(goodTxt.length * goodP))), bx + 42, goodY + 64);
    c.globalAlpha = 1.0;
  }

  const passP = easeOutBack(clamp((lt - 0.85) / 0.34));
  if (passP > 0.02) {
    c.globalAlpha = clamp(passP);
    c.fillStyle = 'rgba(20,200,168,0.22)';
    c.strokeStyle = 'rgba(56,232,198,0.62)'; c.lineWidth = 2;
    rrect(c, bx + 36, by + bh - 94, bw - 72, 58, 16); c.fill(); c.stroke();
    c.fillStyle = '#6FF7DF'; c.font = '700 22px "IBM Plex Mono", monospace';
    c.textAlign = 'center';
    c.fillText('✓  VERIFIED IN PRODUCTION · ZERO DRIFT', W / 2, by + bh - 64);
  }
  c.restore();
}

function drawGlassAlertsHud(c, lt) {
  drawTopPill(c, 'LIVE EVENT FEED', false, lt);
  const alerts = SV.alerts || [];
  const startY = 365, cardH = 188, gap = 28, bx = 68, bw = W - 136;
  alerts.forEach((al, idx) => {
    const delay = idx * 0.34;
    const p = idx === 0 ? easeOutBack(clamp(0.58 + lt / 0.24)) : easeOutBack(clamp((lt - delay) / 0.32));
    if (p <= 0.02) return;
    const cy = startY + idx * (cardH + gap);
    const isResolved = idx === alerts.length - 1;
    const col = isResolved ? CYAN : (idx === 0 ? CRIMSON : GOLD);

    c.save();
    c.globalAlpha = clamp(p * 1.4);
    c.translate(W / 2, cy + cardH / 2 + lerp(42, 0, clamp(p)));
    c.scale(lerp(0.93, 1.0, clamp(p)), lerp(0.93, 1.0, clamp(p)));
    c.translate(-W / 2, -(cy + cardH / 2));

    drawGlassCard(c, bx, cy, bw, cardH, 26,
      isResolved ? 'rgba(56,232,198,0.65)' : (idx === 0 ? 'rgba(255,77,94,0.62)' : 'rgba(255,209,102,0.52)'),
      isResolved ? 'rgba(8,30,28,0.66)' : 'rgba(14,16,26,0.66)');

    c.fillStyle = isResolved ? 'rgba(20,200,168,0.22)' : (idx === 0 ? 'rgba(255,77,94,0.22)' : 'rgba(255,209,102,0.22)');
    rrect(c, bx + 28, cy + 44, 92, 92, 22); c.fill();
    c.fillStyle = col; c.font = '800 46px "Plus Jakarta Sans", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(isResolved ? '✓' : '!', bx + 74, cy + 92);

    c.fillStyle = col; c.font = '700 21px "IBM Plex Mono", monospace';
    c.textAlign = 'left'; c.fillText(al.app, bx + 144, cy + 54);
    c.fillStyle = '#A6B2C6'; c.textAlign = 'right'; c.fillText(al.time, bx + bw - 32, cy + 54);

    const wf = fitWrappedText(c, al.msg, 33, 24, bw - 188, 2, '"Plus Jakarta Sans", sans-serif', '700');
    c.fillStyle = '#FFFFFF'; c.font = wf.font; c.textAlign = 'left';
    wf.lines.forEach((ln, li) => {
      c.fillText(ln, bx + 144, cy + (wf.lines.length === 1 ? 118 : 102 + li * (wf.sz + 8)));
    });
    c.restore();
  });
}

function drawAphelionClosingHud(c, lt) {
  const p = easeOutBack(clamp(0.55 + lt / 0.30));
  c.save();
  c.translate(W / 2, 1040);
  c.scale(lerp(0.94, 1.0, clamp(p)), lerp(0.94, 1.0, clamp(p)));
  c.translate(-W / 2, -1040);

  drawGlassCard(c, 68, 850, W - 136, 380, 32, 'rgba(255,209,102,0.58)', 'rgba(6,8,16,0.62)');

  c.fillStyle = GOLD; c.font = '700 22px "IBM Plex Mono", monospace';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('WHAT DO YOU THINK?', W / 2, 912);

  const qFit = fitWrappedText(c, SV.closing_question, 54, 34, W - 260, 2, '"Plus Jakarta Sans", sans-serif', '800');
  c.fillStyle = '#FFFFFF'; c.font = qFit.font;
  const lineStep = qFit.sz + 16;
  const qStart = 1034 - ((qFit.lines.length - 1) * (lineStep / 2));
  qFit.lines.forEach((ln, idx) => c.fillText(ln, W / 2, qStart + idx * lineStep));

  c.fillStyle = 'rgba(20,200,168,0.22)';
  rrect(c, W / 2 - 220, 1146, 440, 50, 25); c.fill();
  c.fillStyle = '#6FF7DF'; c.font = '700 21px "IBM Plex Mono", monospace';
  c.fillText('DROP YOUR TAKE BELOW ↓', W / 2, 1172);
  c.restore();
}

// ----------------------------------------------------------------------------
// REAL 3D PORTFOLIO SHOWCASES (Floating over Raymarched Aphelion/Caustic Space)
// ----------------------------------------------------------------------------
let last3d = '';
function update3dStage(mode, lt, dur) {
  if (!mode) {
    if (last3d !== '') { stage3d.style.display = 'none'; stage3d.innerHTML = ''; last3d = ''; }
    return;
  }
  stage3d.style.display = 'flex';
  const p = clamp(lt / Math.max(0.5, dur));
  if (mode === 'product_3d_skuvo' || mode === 'product_3d_edict') {
    const rx = lerp(12, 4, easeOutCubic(p));
    const ry = lerp(-12, 10, easeInOutQuart(p));
    const sc = lerp(0.86, 0.96, easeOutCubic(p));
    const isEdict = mode === 'product_3d_edict';
    const src = isEdict ? '/olven/edict_clean.png' : '/olven/skuvo_clean.png';
    const badge = isEdict ? 'EDICT · VOICE AI UNDER 2S' : 'SKUVO · B2B OPS PLATFORM';
    const bCol = isEdict ? '#38E8C6' : '#F5C469';
    stage3d.innerHTML =
      '<div class="tilted-tablet" style="transform:scale(' + sc + ') rotateX(' + rx + 'deg) rotateY(' + ry + 'deg);border-color:' + bCol + ';">' +
        '<img src="' + src + '" style="width:100%;height:100%;object-fit:cover;object-position:center;" />' +
        '<div style="position:absolute;bottom:22px;left:26px;padding:11px 22px;border-radius:99px;background:rgba(8,10,14,0.88);border:1.5px solid ' + bCol + ';font-family:IBM Plex Mono,monospace;font-size:17px;font-weight:700;color:' + bCol + ';">' + badge + '</div>' +
        '<div class="gloss-sheen"></div></div>';
  } else if (mode === 'spatial_web_flash') {
    const builds = [
      { img: '/olven/aphelion_clean.png', lbl: 'APHELION · REAL-TIME GPU WEB', col: '#F5C469' },
      { img: '/olven/caustic.png',        lbl: 'CAUSTIC · SPATIAL OPTICS',      col: '#38E8C6' },
      { img: '/olven/solstice_clean.png', lbl: 'SOLSTICE · 4-PASS LIGHT ENGINE',col: '#F5C469' },
      { img: '/olven/claremont.png',      lbl: 'THE CLAREMONT · EDITORIAL WEB', col: '#F7F4EE' },
    ];
    const idx = Math.min(3, Math.floor(p * 4));
    const subP = (p * 4) - idx;
    const b = builds[idx];
    const sc = lerp(0.92, 1.03, easeOutCubic(subP));
    const ry = idx % 2 === 0 ? lerp(-9, 6, subP) : lerp(9, -6, subP);
    stage3d.innerHTML =
      '<div class="tilted-tablet" style="transform:scale(' + sc + ') rotateX(7deg) rotateY(' + ry + 'deg);border-color:' + b.col + ';">' +
        '<img src="' + b.img + '" style="width:100%;height:100%;object-fit:cover;object-position:center;" />' +
        '<div style="position:absolute;bottom:22px;left:26px;padding:11px 22px;border-radius:99px;background:rgba(8,10,14,0.88);border:1.5px solid ' + b.col + ';font-family:IBM Plex Mono,monospace;font-size:17px;font-weight:700;color:' + b.col + ';">' + b.lbl + '</div>' +
        '<div class="gloss-sheen"></div></div>';
  }
  last3d = mode;
}

// ----------------------------------------------------------------------------
// LOCKED 2.00s OV OLVENTECH PURE WHITE LIQUID SWASH OUTRO
// ----------------------------------------------------------------------------
const CIRCLE_PTS = Array.from({ length: 128 }, (_, i) => {
  const a = (i / 128) * Math.PI * 2;
  return [Math.cos(a) * 150, Math.sin(a) * 150];
});
const INF_PTS = Array.from({ length: 128 }, (_, i) => {
  const a = (i / 128) * Math.PI * 2;
  const d = 1 + Math.sin(a) * Math.sin(a);
  return [(236 * Math.cos(a)) / d, ((148 * Math.sin(a) * Math.cos(a)) / d) * 1.9];
});

function drawOutro(c, t) {
  const ot = t - OUTRO_START;
  if (ot < 0) return;
  const swP = easeInOutQuart(clamp(ot / 0.36));
  const frontY = lerp(H + 340, -340, swP);
  c.save();
  c.beginPath();
  c.moveTo(0, H + 40);
  c.lineTo(0, frontY + 140);
  c.bezierCurveTo(W * 0.32, frontY - 190, W * 0.68, frontY + 230, W, frontY - 120);
  c.lineTo(W, H + 40);
  c.closePath();
  c.fillStyle = '#FFFFFF';
  c.fill();
  c.restore();

  const lt = ot - 0.04;
  if (lt <= 0) return;
  const cx = W / 2, cy = H * 0.44;
  if (lt >= 0.16) {
    c.save();
    for (let k = 1; k <= 3; k++) {
      const rp = easeOutCubic(clamp((lt - 0.16 - k * 0.06) / 0.45));
      if (rp <= 0.01) continue;
      const r = (206 + k * 76) * rp * (1 + 0.022 * Math.sin(t * 2.8 - k * 0.6));
      c.strokeStyle = 'rgba(0,0,0,' + (0.085 - k * 0.022).toFixed(3) + ')';
      c.lineWidth = 1.6;
      c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
  }
  const loopFade = 1 - clamp((lt - 0.38) / 0.22);
  if (loopFade > 0.01 && swP > 0.42) {
    const mp = easeOutCubic(clamp(lt / 0.42));
    c.save();
    c.translate(cx, cy);
    c.globalAlpha = loopFade * clamp((swP - 0.42) / 0.32);
    c.strokeStyle = '#000000'; c.lineWidth = 18; c.lineCap = 'round';
    c.beginPath();
    for (let i = 0; i < CIRCLE_PTS.length; i++) {
      const px = lerp(CIRCLE_PTS[i][0], INF_PTS[i][0], mp);
      const py = lerp(CIRCLE_PTS[i][1], INF_PTS[i][1], mp);
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath(); c.stroke();
    c.restore();
  }
  if (lt >= 0.36 && IMG_LOGO_B && IMG_LOGO_B.naturalWidth > 0) {
    const logoIn = easeOutCubic(clamp((lt - 0.36) / 0.30));
    const tw = 660, th = tw * (IMG_LOGO_B.naturalHeight / IMG_LOGO_B.naturalWidth);
    const sc = lerp(0.92, 1.0, logoIn) * (1 + 0.018 * Math.sin(t * 2.6));
    c.save(); c.globalAlpha = logoIn; c.translate(cx, cy); c.scale(sc, sc);
    c.drawImage(IMG_LOGO_B, -tw / 2, -th / 2, tw, th); c.restore();
  }
  if (lt >= 0.60) {
    const tp = easeOutExpo(clamp((lt - 0.60) / 0.30));
    c.save(); c.globalAlpha = tp;
    c.fillStyle = '#0B0B0E'; c.font = '800 56px "Plus Jakarta Sans", sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.fillText("Engineered for what's next.", cx, 1300 + lerp(22, 0, tp));
    c.restore();
  }
  if (lt >= 0.82) {
    const ctaIn = easeOutCubic(clamp((lt - 0.82) / 0.28));
    const dy = 1415, dotX = cx - 156;
    c.save(); c.globalAlpha = ctaIn;
    c.fillStyle = 'rgba(9,106,102,0.22)';
    c.beginPath(); c.arc(dotX, dy - 10, 16 * (1 + 0.3 * Math.abs(Math.sin(t * 3.8))), 0, Math.PI * 2); c.fill();
    c.fillStyle = DEEP_TEAL;
    c.beginPath(); c.arc(dotX, dy - 10, 8, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#2B2B30'; c.font = '600 36px "IBM Plex Mono", monospace';
    c.textAlign = 'left'; c.textBaseline = 'alphabetic';
    c.fillText('olventech.com', dotX + 30, dy);
    c.restore();
  }
}

// ----------------------------------------------------------------------------
// SAFE-ZONE BROADCAST KINETIC SUBTITLES (Y = 1410 — CLEAR OF TIKTOK/SHORTS UI!)
// ----------------------------------------------------------------------------
function drawSafeZoneSubtitles(c, t, isLight) {
  if (!SHOW_SUBS || t >= OUTRO_START - 0.08) return;
  let active = null;
  for (let i = 0; i < CUES.length; i++) {
    if (t >= CUES[i].start && t <= CUES[i].end) { active = CUES[i]; break; }
  }
  if (!active || !active.words || !active.words.length) return;

  let sz = 64, spW = 28, ws = [], totW = 0;
  const maxW = W - 120;
  c.save();
  while (sz >= 42) {
    c.font = '800 ' + sz + 'px "Plus Jakarta Sans", sans-serif';
    spW = Math.max(26, Math.round(c.measureText(' ').width * 1.85));
    ws = active.words.map((w) => c.measureText(w.word).width);
    totW = ws.reduce((a, b) => a + b, 0) + spW * Math.max(0, active.words.length - 1);
    if (totW <= maxW) break;
    sz -= 3;
  }

  const font = '800 ' + sz + 'px "Plus Jakarta Sans", sans-serif';
  c.font = font;
  const py = 1410;
  let cx = (W - totW) / 2;
  c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineJoin = 'round';

  active.words.forEach((w, idx) => {
    const spoken = t >= w.start && t <= w.end + 0.08;
    const wordCx = cx + ws[idx] / 2;
    c.save();
    c.translate(wordCx, py);
    if (spoken) c.scale(1.06, 1.06);
    c.font = font;
    c.lineWidth = isLight ? 10 : 15;
    c.strokeStyle = isLight ? 'rgba(255,255,255,0.96)' : 'rgba(4,6,12,0.95)';
    c.strokeText(w.word, -ws[idx] / 2, 0);
    c.fillStyle = spoken ? (isLight ? DEEP_TEAL : GOLD) : (isLight ? '#0B0C10' : '#FFFFFF');
    c.fillText(w.word, -ws[idx] / 2, 0);
    c.restore();
    cx += ws[idx] + spW;
  });
  c.restore();
}

// ----------------------------------------------------------------------------
// MASTER FRAME DISPATCHER (GLSL RAYMARCHED BACKGROUND + VISIONOS GLASS HUD + SWASH OUTRO)
// ----------------------------------------------------------------------------
window.renderFrame = function(frameIdx) {
  const t = frameIdx / FPS;
  hctx.clearRect(0, 0, W, H);

  if (CFG.outro_only || t >= OUTRO_START) {
    update3dStage('', 0, 1);
    gl.uniform1i(uMode, 4);
    gl.uniform1f(uLight, 0.0);
    gl.uniform1f(uT, t);
    gl.uniform1f(uGt, t);
    gl.uniform1f(uDur, 3.0);
    gl.uniform1f(uFlash, 0.0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    drawOutro(hctx, t);
    return;
  }

  let sIdx = SCENES.length - 1;
  for (let i = 0; i < SCENES.length; i++) {
    if (t < SCENES[i].end) { sIdx = i; break; }
  }
  const sc = SCENES[sIdx] || { start: 0, end: 3.0, dur: 3.0 };
  const lt = Math.max(0, t - sc.start);
  const dur = Math.max(0.5, sc.dur);
  const kind = PLAYLIST[sIdx] || 'caustic_light_opener';
  const isOpener = sIdx === 0;

  let shaderMode = 0;
  let isLight = false;
  let mode3d = '';

  // Map scene kind -> GLSL Raymarched Optical World + Glass HUD Overlay
  if (kind === 'caustic_light_opener' || kind === 'caustic_dark_opener') {
    shaderMode = 0;
    isLight = kind === 'caustic_light_opener';
    paintCausticTexture(isLight, kind, lt);
  } else if (kind === 'caustic_light_stat') {
    shaderMode = 0;
    isLight = true;
    paintCausticTexture(true, 'caustic_light_stat', lt);
  } else if (kind === 'cathedral_opener' || kind === 'cathedral_terminal' || kind === 'cathedral_codediff') {
    shaderMode = 1;
  } else if (kind === 'solstice_opener' || kind === 'solstice_before_after') {
    shaderMode = 2;
  } else if (kind === 'ferrofluid_opener' || kind === 'ferrofluid_alerts' || kind === 'ferrofluid_codediff') {
    shaderMode = 3;
  } else if (kind === 'aphelion_closing') {
    shaderMode = 4;
  } else if (kind === 'product_3d_skuvo' || kind === 'product_3d_edict' || kind === 'spatial_web_flash') {
    shaderMode = 4;
    mode3d = kind;
  }

  // Smooth optical white bloom right as final scene hands off into White Swash Outro!
  const toOutro = OUTRO_START - t;
  const flash = toOutro < 0.34 ? easeInOutQuart(clamp((0.34 - toOutro) / 0.34)) * 0.92 : 0.0;

  gl.uniform1i(uMode, shaderMode);
  gl.uniform1f(uLight, isLight ? 1.0 : 0.0);
  gl.uniform1f(uT, lt + sIdx * 1.13);
  gl.uniform1f(uGt, t);
  gl.uniform1f(uDur, dur);
  gl.uniform1f(uFlash, flash);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  // Draw floating architectural glass HUD over the live GLSL scene
  if (kind === 'caustic_light_opener' || kind === 'caustic_dark_opener') {
    // Minimal kicker + corner branding ONLY so the raymarched glass refracting giant typography owns the full frame!
    drawTopPill(hctx, '● ' + SV.hook_kicker, isLight, lt);
  } else if (kind === 'ferrofluid_opener') {
    drawCinemaOpenerHud(hctx, false, lt);
    // Floating glass quick-stat pill below the morphing liquid-chrome sculpture!
    const pillTxt = SV.big_stat + '  ·  ' + SV.after_label;
    const pf = fitFont(hctx, pillTxt, 30, W - 200, '"IBM Plex Mono", monospace', '700', 'normal', 20);
    drawGlassCard(hctx, 90, 1140, W - 180, 92, 46, 'rgba(56,232,198,0.52)', 'rgba(6,12,20,0.60)');
    hctx.save();
    hctx.font = pf.font; hctx.fillStyle = '#FFFFFF';
    hctx.textAlign = 'center'; hctx.textBaseline = 'middle';
    hctx.fillText(pillTxt, W / 2, 1187);
    hctx.restore();
  } else if (kind === 'cathedral_opener' || kind === 'cathedral_terminal') {
    drawGlassTerminalHud(hctx, lt, dur, isOpener);
  } else if (kind === 'caustic_light_stat') {
    drawCausticStatHud(hctx, true, lt);
  } else if (kind === 'solstice_opener' || kind === 'solstice_before_after') {
    drawSolsticeBeforeAfterHud(hctx, lt, isOpener);
  } else if (kind === 'cathedral_codediff' || kind === 'ferrofluid_codediff') {
    drawGlassCodeDiffHud(hctx, lt);
  } else if (kind === 'ferrofluid_alerts') {
    drawGlassAlertsHud(hctx, lt);
  } else if (kind === 'aphelion_closing') {
    drawAphelionClosingHud(hctx, lt);
  } else if (mode3d) {
    drawTopPill(hctx, mode3d === 'spatial_web_flash' ? 'REAL-TIME GPU WEB' : 'BUILT BY OLVEN TECH', false, lt);
  }

  update3dStage(mode3d, lt, dur);

  // Sleek top progress rail (never clashes with TikTok/Shorts bottom scrubber)
  hctx.fillStyle = isLight ? 'rgba(11,13,18,0.12)' : 'rgba(255,255,255,0.14)';
  hctx.fillRect(0, 0, W, 7);
  hctx.fillStyle = isLight ? DEEP_TEAL : ACCENT_HEX;
  hctx.fillRect(0, 0, W * clamp(t / Math.max(1, OUTRO_START)), 7);

  // Crisp OV watermark
  const wm = isLight ? IMG_LOGO_B : IMG_LOGO_W;
  if (wm && wm.naturalWidth > 0) {
    const lh = 34, lw = lh * (wm.naturalWidth / wm.naturalHeight);
    hctx.save();
    hctx.globalAlpha = 0.88;
    if (isLight) hctx.globalCompositeOperation = 'multiply';
    hctx.drawImage(wm, 58, 56, lw, lh);
    hctx.restore();
  }

  drawSafeZoneSubtitles(hctx, t, isLight);
};
</script>
</body>
</html>`;
}

function validateMetaReelsMp4(mp4Path) {
  const fileBytes = fs.statSync(mp4Path).size;
  if (fileBytes > 4_950_000) {
    throw new Error(`Meta/Make Gate FAIL: MP4 size ${(fileBytes / 1048576).toFixed(2)} MiB exceeds 4.72 MiB Make.com Free 5 MB limit`);
  }
  const probeRaw = execFileSync('ffprobe', [
    '-v', 'error', '-show_streams', '-show_format', '-of', 'json', mp4Path,
  ], { encoding: 'utf8' });
  const probe = JSON.parse(probeRaw);
  const v = (probe.streams || []).find((s) => s.codec_type === 'video');
  const a = (probe.streams || []).find((s) => s.codec_type === 'audio');
  if (!v || !a) throw new Error(`Meta Reels Gate FAIL: missing video/audio stream in ${mp4Path}`);
  if (v.width !== 1080 || v.height !== 1920) throw new Error(`Meta Reels Gate FAIL: invalid dimensions ${v.width}x${v.height}`);
  if (v.pix_fmt !== 'yuv420p') throw new Error(`Meta Reels Gate FAIL: pix_fmt=${v.pix_fmt}`);
  if (v.color_range !== 'tv') throw new Error(`Meta Reels Gate FAIL: color_range=${v.color_range}`);
  if (v.has_b_frames !== 0) throw new Error(`Meta Reels Gate FAIL: has_b_frames=${v.has_b_frames}`);
  if (v.r_frame_rate !== '30/1' || v.avg_frame_rate !== '30/1') {
    throw new Error(`Meta Reels Gate FAIL: non-CFR fps r=${v.r_frame_rate} avg=${v.avg_frame_rate}`);
  }
  const avDiff = Math.abs(parseFloat(v.duration) - parseFloat(a.duration));
  if (avDiff > 0.09) throw new Error(`Meta Reels Gate FAIL: A/V duration mismatch ${avDiff.toFixed(3)}s`);

  const kfRaw = execFileSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'frame=key_frame,pts_time', '-of', 'csv=p=0', mp4Path,
  ], { encoding: 'utf8' });
  const kfs = kfRaw.split('\n').filter((l) => l.startsWith('1,')).map((l) => parseFloat(l.split(',')[1]));
  for (let i = 1; i < kfs.length; i++) {
    if (kfs[i] - kfs[i - 1] > 2.15) {
      throw new Error(`Meta Reels Gate FAIL: keyframe gap ${(kfs[i] - kfs[i - 1]).toFixed(2)}s > 2.0s`);
    }
  }
  const buf = fs.readFileSync(mp4Path);
  let moovPos = -1, mdatPos = -1, pos = 0;
  while (pos + 8 <= buf.length) {
    const sz = buf.readUInt32BE(pos);
    const typ = buf.toString('latin1', pos + 4, pos + 8);
    if (sz < 8 || pos + sz > buf.length) break;
    if (typ === 'moov') {
      moovPos = pos;
      if (buf.subarray(pos, pos + sz).includes(Buffer.from('elst'))) {
        throw new Error(`Meta Reels Gate FAIL: MP4 contains forbidden elst edit list`);
      }
    }
    if (typ === 'mdat' && mdatPos < 0) mdatPos = pos;
    pos += sz;
  }
  if (moovPos < 0 || mdatPos < 0 || moovPos > mdatPos) {
    throw new Error(`Meta Reels Gate FAIL: moov atom not before mdat (+faststart missing)`);
  }
  return { mb: fileBytes / 1048576, dur: parseFloat(probe.format.duration || 0) };
}

async function renderStageToMp4(bundle, stageHtml, totalFrames, audioPath, outMp4) {
  const durSec = totalFrames / FPS;
  const exactDur = durSec.toFixed(6);
  const gop = FPS * 2;
  const audioKbps = 96;
  const targetVideoKbps = Math.max(820, Math.min(1580, Math.floor((3.95 * 8192) / durSec) - (audioKbps + 16)));
  const maxRateKbps = Math.round(targetVideoKbps * 1.28);
  const bufSizeKbps = Math.round(targetVideoKbps * 2.2);

  const { server, port } = await startAssetServer(bundle, stageHtml);
  const browser = await chromium.launch({
    headless: true,
    executablePath: detectChrome(),
    args: [
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--enable-webgl',
      '--ignore-gpu-blocklist',
      '--use-gl=angle',
      '--use-angle=swiftshader',
    ],
  });

  try {
    const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
    page.on('pageerror', (e) => console.error('[GLSL STAGE PAGEERROR]', e.message));
    await page.goto(`http://127.0.0.1:${port}/stage.html`, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => window.__STAGE_READY__ === true, { timeout: 25000 });

    const cdp = await page.context().newCDPSession(page);
    const ff = spawn('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(FPS), '-i', 'pipe:0',
      '-i', audioPath,
      '-map', '0:v:0', '-map', '1:a:0',
      '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1',
      '-c:v', 'libx264', '-preset', 'medium', '-profile:v', 'high', '-level', '4.1',
      '-b:v', `${targetVideoKbps}k`, '-maxrate', `${maxRateKbps}k`, '-bufsize', `${bufSizeKbps}k`,
      '-bf', '0', '-g', String(gop), '-keyint_min', String(gop), '-sc_threshold', '0', '-flags', '+cgop',
      '-x264-params', `open-gop=0:scenecut=0:keyint=${gop}:min-keyint=${gop}:bframes=0`,
      '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
      '-fps_mode', 'cfr', '-r', String(FPS), '-video_track_timescale', '15360',
      '-c:a', 'aac', '-profile:a', 'aac_low', '-b:a', `${audioKbps}k`, '-ar', '48000', '-ac', '2',
      '-af', `apad,atrim=0:${exactDur},asetpts=(N+1024)/SR/TB`,
      '-t', exactDur,
      '-map_metadata', '-1', '-use_editlist', '0', '-movflags', '+faststart',
      outMp4,
    ], { stdio: ['pipe', 'inherit', 'pipe'] });

    let errText = '';
    ff.stderr.on('data', (d) => { errText += d.toString(); });
    const done = new Promise((res, rej) => ff.on('close', (code) => (code === 0 ? res() : rej(new Error(errText || `ffmpeg exited ${code}`)))));

    const t0 = Date.now();
    for (let f = 0; f < totalFrames; f++) {
      await page.evaluate((idx) => window.renderFrame(idx), f);
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 });
      const buf = Buffer.from(data, 'base64');
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if ((f + 1) % 150 === 0 || f === totalFrames - 1) {
        console.log(`  [Olven 16.0 GLSL Cinema Renderer] ${f + 1}/${totalFrames}f (${((Date.now() - t0) / 1000).toFixed(1)}s)...`);
      }
    }
    ff.stdin.end();
    await done;
  } finally {
    await browser.close();
    server.close();
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args[0] === '--outro-only') {
    const outMp4 = path.resolve(args[1] || 'outro.mp4');
    const tmpDir = path.join(path.dirname(outMp4), '.tmp_outro16');
    fs.mkdirSync(tmpDir, { recursive: true });
    const totalFrames = Math.round(OUTRO_DUR * FPS);
    const audioWav = path.join(tmpDir, 'outro.wav');
    const pyOutro = `
import subprocess, numpy as np
from pathlib import Path
from mix_reel_sfx import load_stereo, place, SR, SFX_DIR, PREMADE_FEMALE_FALLBACK_ID
dur = ${OUTRO_DUR.toFixed(2)}
n = int(round(dur * SR))
buf = np.zeros((n, 2), dtype=np.float32)
def sfx(nm, **kw):
    p = SFX_DIR / nm
    return load_stereo(p, **kw) if p.exists() else np.zeros((1, 2), dtype=np.float32)
place(buf, 0.00, sfx("air_swash.mp3", max_dur=0.44, fade_in=0.03, fade_out=0.18, af="highpass=f=80,lowpass=f=1400"), gain=0.20)
place(buf, 0.26, sfx("logo_reveal.mp3", max_dur=0.95, fade_in=0.02, fade_out=0.28, af="lowpass=f=5500"), gain=0.40)
vo_p = SFX_DIR / f"vo_outro_{PREMADE_FEMALE_FALLBACK_ID}.mp3"
if not vo_p.exists(): vo_p = SFX_DIR / "vo_outro_olventech.mp3"
if vo_p.exists(): place(buf, 0.42, load_stereo(vo_p, trim_silence=True, thresh=0.02, max_dur=1.40), gain=0.95)
pcm = (np.clip(buf, -1.0, 1.0) * 32767.0).astype("<i2").tobytes()
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", "-af", f"loudnorm=I=-14:TP=-1.0:LRA=8,apad,atrim=0:{dur:.6f}", "-c:a", "pcm_s16le", "${audioWav}"], input=pcm, check=True)
`;
    execFileSync('python3', ['-c', pyOutro], { cwd: __dirname, stdio: 'inherit' });
    const bundle = ensureMediaBundle({ seq_index: 0, video_format: 'was_white_ai_agents' });
    const cfg = buildConfig({}, { duration: OUTRO_DUR, total_frames: totalFrames, outro_start: 0, scenes: [], word_cues: [], has_vo: false }, true);
    await renderStageToMp4(bundle, buildStageHtml(cfg), totalFrames, audioWav, outMp4);
    const meta = validateMetaReelsMp4(outMp4);
    fs.rmSync(tmpDir, { recursive: true, force: true });
    console.log(`[Olven 16.0 Outro OK] ${meta.dur.toFixed(2)}s (${meta.mb.toFixed(2)} MiB) -> ${outMp4}`);
    return;
  }

  const specPath = path.resolve(args[0]);
  const outDir = path.resolve(args[1] || path.dirname(specPath));
  fs.mkdirSync(outDir, { recursive: true });
  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const bundle = ensureMediaBundle(spec);

  const tmpDir = path.join(outDir, '.tmp_olven16');
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.mkdirSync(tmpDir, { recursive: true });

  const audioWav = path.join(tmpDir, 'master_audio.wav');
  const timingsJson = path.join(tmpDir, 'timings.json');
  execFileSync('python3', [path.join(__dirname, 'mix_reel_sfx.py'), specPath, audioWav, timingsJson], {
    cwd: __dirname,
    stdio: 'inherit',
  });
  const timings = JSON.parse(fs.readFileSync(timingsJson, 'utf8'));

  const cfg = buildConfig(spec, timings, false);
  const stageHtml = buildStageHtml(cfg);
  const outMp4 = path.join(outDir, 'walkthrough-video.mp4');

  console.log(
    `[Olven 16.0 GLSL Optical Cinema] format=${cfg.video_format} | scenes=${timings.scenes.length} ` +
    `| opener=${cfg.playlist[0]} | midpoint=${cfg.playlist[3]} | dur=${timings.duration.toFixed(2)}s (${timings.total_frames}f)...`
  );
  await renderStageToMp4(bundle, stageHtml, timings.total_frames, audioWav, outMp4);
  const meta = validateMetaReelsMp4(outMp4);
  fs.rmSync(tmpDir, { recursive: true, force: true });
  console.log(
    `[Olven 16.0 Meta/Shorts Gate PASS] ${meta.dur.toFixed(2)}s | ${meta.mb.toFixed(2)} MiB | ` +
    `1080x1920 30fps CFR H.264 High@4.1 +faststart -> ${outMp4}`
  );
}

main().catch((err) => {
  console.error('[Olven 16.0 GLSL Renderer ERROR]', err);
  process.exit(1);
});
