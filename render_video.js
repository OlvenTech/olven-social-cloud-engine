// Olven studio. Render and validate locally. No publishing side effects.
const fs = require('fs');
const http = require('http');
const path = require('path');
const { spawn, execFileSync } = require('child_process');
const { chromium } = require('playwright');

const BASE_DIR = __dirname;
const ASSETS_DIR = path.join(BASE_DIR, 'assets');
const W = 1080;
const H = 1920;
const FPS = 30;

function detectChrome() {
  for (const p of ['/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser']) {
    if (fs.existsSync(p)) return p;
  }
  return undefined;
}

function startAssetServer(htmlStr) {
  const routes = new Map([
    ['/stage.html', { mime: 'text/html; charset=utf-8', buf: Buffer.from(htmlStr, 'utf8') }],
    ['/favicon.ico', { mime: 'image/x-icon', buf: Buffer.alloc(0) }],
  ]);
  const fontFiles = [
    ['PlusJakartaSans.woff2', path.join(ASSETS_DIR, 'PlusJakartaSans.woff2')],
    ['Inter.woff2', path.join(ASSETS_DIR, 'Inter.woff2')],
    ['IBMPlexMono.woff2', path.join(ASSETS_DIR, 'IBMPlexMono.woff2')],
    ['InstrumentSerif-Italic.woff2', path.join(ASSETS_DIR, 'InstrumentSerif-Italic.woff2')],
    ['BarlowCondensed-800.woff2', path.join(ASSETS_DIR, 'BarlowCondensed-800.woff2')],
    ['Anton.woff2', path.join(ASSETS_DIR, 'Anton.woff2')],
  ];
  for (const [name, p] of fontFiles) {
    if (fs.existsSync(p)) routes.set(`/fonts/${name}`, { mime: 'font/woff2', buf: fs.readFileSync(p) });
  }
  const imgs = [
    ['logo_black.png', path.join(ASSETS_DIR, 'logo_black_on_white.png')],
    ['logo_white.png', path.join(ASSETS_DIR, 'logo_white_on_black.png')],
  ];
  for (const [name, p] of imgs) {
    if (fs.existsSync(p)) routes.set(`/img/${name}`, { mime: 'image/png', buf: fs.readFileSync(p) });
  }
  const threeDir = path.join(BASE_DIR, 'node_modules', 'three', 'build');
  for (const f of ['three.module.js', 'three.core.js']) {
    const fp = path.join(threeDir, f);
    if (fs.existsSync(fp)) routes.set(`/${f}`, { mime: 'application/javascript; charset=utf-8', buf: fs.readFileSync(fp) });
  }
  routes.set('/rounded.js', {mime:'application/javascript', buf:fs.readFileSync(
    path.join(threeDir,'../examples/jsm/geometries/RoundedBoxGeometry.js'))});
  const engDir = path.join(BASE_DIR, 'engines');
  if (fs.existsSync(engDir)) {
    for (const f of fs.readdirSync(engDir)) {
      if (f.endsWith('.js')) {
        routes.set(`/engines/${f}`, { mime: 'application/javascript; charset=utf-8', buf: fs.readFileSync(path.join(engDir, f)) });
      }
    }
  }

  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const hit = routes.get((req.url || '/').split('?')[0]);
      if (!hit) { res.writeHead(404); res.end(); return; }
      res.writeHead(200, { 'Content-Type': hit.mime });
      res.end(hit.buf);
    });
    srv.listen(0, '127.0.0.1', () => resolve({ server: srv, port: srv.address().port }));
  });
}

function validateMetaReelsMp4(mp4Path, compact=true) {
  const fileBytes = fs.statSync(mp4Path).size;
  if (compact && fileBytes > 4.72 * 1024 * 1024) {
    throw new Error(`Meta/Make Gate FAIL: MP4 size ${(fileBytes / 1048576).toFixed(2)} MiB exceeds 4.72 MiB Make.com Free 5 MB limit`);
  }
  const probe = JSON.parse(execFileSync('ffprobe', [
    '-v', 'error', '-show_format', '-show_streams', '-of', 'json', mp4Path,
  ], { encoding: 'utf8' }));
  const v = probe.streams.find((s) => s.codec_type === 'video');
  const a = probe.streams.find((s) => s.codec_type === 'audio');
  if (!v || !a) throw new Error('Meta Reels Gate FAIL: missing video or audio stream');
  if (v.width !== W || v.height !== H) throw new Error(`Meta Reels Gate FAIL: bad dimensions ${v.width}x${v.height}`);
  if (v.codec_name !== 'h264' || v.profile !== 'High' || v.level !== 41 ||
      v.pix_fmt !== 'yuv420p' || v.avg_frame_rate !== '30/1' ||
      a.codec_name !== 'aac' || a.channels !== 2 || Number(a.sample_rate) !== 48000) {
    throw new Error('Expected 30 fps H.264 High 4.1 yuv420p and 48 kHz stereo AAC');
  }
  const kfRaw = execFileSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'frame=key_frame,pts_time', '-of', 'csv=p=0', mp4Path,
  ], { encoding: 'utf8' });
  const kfs = kfRaw.split('\n').filter((l) => l.startsWith('1,')).map((l) => parseFloat(l.split(',')[1]));
  const frames=kfRaw.split('\n').filter(l=>/^[01],/.test(l)).map(l=>Number(l.split(',')[1]));
  if (!frames.length || kfs[0] !== frames[0] || frames.some((t,i)=>!Number.isFinite(t) || Math.abs(t-frames[0]-i/FPS)>.00001)) {
    throw new Error('Missing keyframe or irregular video timestamps');
  }
  kfs.push(frames.at(-1)+1/FPS);
  for (let i = 1; i < kfs.length; i++) {
    if (kfs[i] - kfs[i - 1] > 2.00001) {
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
        throw new Error('Meta Reels Gate FAIL: MP4 contains forbidden elst edit list');
      }
    }
    if (typ === 'mdat' && mdatPos < 0) mdatPos = pos;
    pos += sz;
  }
  if (moovPos < 0 || mdatPos < 0 || moovPos > mdatPos) {
    throw new Error('Meta Reels Gate FAIL: moov atom not before mdat (+faststart missing)');
  }
  return { mb: fileBytes / 1048576, dur: parseFloat(probe.format.duration || 0) };
}

function stageHtml() {
  return `<!doctype html><style>
    @font-face{font-family: Anton;src:url('/fonts/Anton.woff2')}
    @font-face{font-family:"Plus Jakarta Sans";src:url('/fonts/PlusJakartaSans.woff2');font-weight:100 900}
    @font-face{font-family:"IBM Plex Mono";src:url('/fonts/IBMPlexMono.woff2')}
    body{margin:0}#gl{display:none}
  </style>
  <script type="importmap">{"imports":{"three":"/three.module.js"}}</script>
  <canvas id="gl" width="720" height="960"></canvas>
  <canvas id="c" width="1080" height="1920"></canvas>`;
}

async function renderStageToMp4(timings, audioPath, outMp4, seed, {plates, proofs} = {}) {
  const totalFrames = timings.total_frames;
  const durSec = totalFrames / FPS;
  const exactDur = durSec.toFixed(6);
  const gop = FPS * 2;
  const audioKbps = plates ? 256 : timings.direction ? 192 : 128;
  const targetVideoKbps = Math.max(180, Math.min(2200, Math.floor((4.18 * 8192) / durSec) - (audioKbps + 16)));
  const maxRateKbps = Math.round(targetVideoKbps * 1.25);
  const bufSizeKbps = Math.round(targetVideoKbps * 2.2);

  const { server, port } = await startAssetServer(stageHtml());
  let browser;
  try {
    browser = await chromium.launch({
      headless:true, executablePath:detectChrome(),
      args:['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle',
            '--use-angle=swiftshader','--enable-unsafe-swiftshader'],
    });
    const page=await browser.newPage({viewport:{width:W,height:H}});
    if (plates) {
      timings={...timings,checkoutFilm:true};
      await page.route(/\/plates\/(card|chip|server|latte)_\d{4}\.png$/,route=>
        route.fulfill({path:path.join(plates,path.basename(route.request().url()))}));
    }
    await page.goto(`http://127.0.0.1:${port}/stage.html`);
    await page.evaluate(async ({timings,seed})=>{
      const {createStudio}=await import('/engines/studio.js');
      const canvas=document.querySelector('#c');
      const draw=await createStudio(canvas,document.querySelector('#gl'),timings,seed);
      window.capture=frame=>{
        draw(frame);
        return canvas.toDataURL('image/jpeg',.95).split(',')[1];
      };
    },{timings,seed});
    if (proofs) {
      for (const t of proofs) {
        const data=await page.evaluate(idx=>window.capture(idx),Math.round(t*FPS));
        fs.writeFileSync(path.join(path.dirname(outMp4),'proof-'+String(Math.round(t*FPS)).padStart(4,'0')+'.jpg'),Buffer.from(data,'base64'));
      }
      return;
    }
    const ff = spawn('ffmpeg', [
      '-y', '-loglevel', 'error',
      '-f', 'image2pipe', '-vcodec', 'mjpeg', '-framerate', String(FPS), '-i', 'pipe:0',
      '-i', audioPath,
      '-map', '0:v:0', '-map', '1:a:0',
      '-vf', 'scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1',
      '-c:v', 'libx264', '-preset', plates || timings.direction ? 'veryfast' : 'medium', '-profile:v', 'high', '-level', '4.1',
      ...(plates || timings.direction ? ['-crf',plates ? '16' : '18'] : ['-b:v', `${targetVideoKbps}k`, '-maxrate', `${maxRateKbps}k`, '-bufsize', `${bufSizeKbps}k`]),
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
      const data = await page.evaluate(idx=>window.capture(idx),f);
      const buf = Buffer.from(data, 'base64');
      if (!ff.stdin.write(buf)) await new Promise((r) => ff.stdin.once('drain', r));
      if ((f + 1) % 240 === 0 || f === totalFrames - 1) {
        console.log(`  [Olven Studio] ${f + 1}/${totalFrames}f (${((Date.now() - t0) / 1000).toFixed(1)}s)...`);
      }
    }
    ff.stdin.end();
    await done;
  } finally {
    await browser?.close();
    server.close();
  }
}

function compactCopy(master,wav,out,timing) {
  const duration=timing.duration;
  const bitrate=Math.floor(4.26*8192/duration)-128;
  const args=['-y','-loglevel','error','-i',master,'-i',wav,
    '-map','0:v','-vf','fps=30,scale=out_range=tv,format=yuv420p','-color_range','tv','-pix_fmt','yuv420p','-c:v','libx264','-preset','fast','-profile:v','high','-level','4.1',
    '-b:v',bitrate+'k','-bf','0','-g','60','-keyint_min','60','-sc_threshold','0',
    '-t',duration.toFixed(6),'-passlogfile',out+'.stats'];
  execFileSync('ffmpeg',[...args,'-pass','1','-an','-f','null','/dev/null']);
  execFileSync('ffmpeg',[...args,'-pass','2','-map','1:a','-c:a','aac','-b:a','128k',
    '-af','asetpts=(N+1024)/SR/TB','-ar','48000','-ac','2','-video_track_timescale','15360',
    '-use_editlist','0','-movflags','+faststart',out]);
}

async function main() {
  const specPath = path.resolve(process.argv[2]);
  const waveDir = path.resolve(process.argv[3]);
  fs.mkdirSync(waveDir, { recursive: true });

  const spec = JSON.parse(fs.readFileSync(specPath, 'utf8'));
  const tmpDir = fs.mkdtempSync(path.join(waveDir, '.studio-'));
  const masterWav = path.join(tmpDir, 'master_audio.wav');
  const timingsPath = path.join(tmpDir, 'timings.json');

  try {
    // 1. Build 9-track rotating music + procedural cinema foley + broadcast-EQ voiceover + punctuated captions
    execFileSync('python3', [path.join(BASE_DIR, 'mix_reel_sfx.py'), specPath, masterWav, timingsPath], { stdio: 'inherit' });
    const timings = JSON.parse(fs.readFileSync(timingsPath, 'utf8'));
    const outMp4 = path.join(tmpDir, 'walkthrough-video.mp4');
    if(timings.direction) throw Error("Use cinema/render.cjs for photographic episodes");
    await renderStageToMp4(timings,masterWav,outMp4,Math.abs(Number(spec.seq_index)||0)%6);
    const gate = validateMetaReelsMp4(outMp4);
    const destination=path.join(waveDir,'walkthrough-video.mp4');
    fs.renameSync(outMp4,destination);
    console.log(
      `[Olven Studio Meta/Shorts Gate PASS] ${gate.dur.toFixed(2)}s | ${gate.mb.toFixed(2)} MiB | ` +
      `1080x1920 30fps CFR H.264 High@4.1 +faststart -> ${destination}`
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

module.exports={compactCopy,renderStageToMp4,startAssetServer,stageHtml,validateMetaReelsMp4};
if(require.main===module) main().catch((err) => { console.error(err); process.exit(1); });
