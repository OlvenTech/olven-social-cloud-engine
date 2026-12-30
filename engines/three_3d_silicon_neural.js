// Olven Tech 18.0 — Engine #2: TRUE Three.js WebGL 3D Exploded Silicon GPU & Neural Synaptic Sphere Cinema
// Inspired by @BranchEducation (12M Microchips / 8.1M GPU) and @zackdfilms (18.4M How ChatGPT Learns).
// Features a real 3D pulsing neural constellation, a 64-core exploded metallic PBR silicon GPU wafer with
// flying laser buses, HBM memory skyscrapers, thermal overload stress wave, clinical sky-blue Zack-D cutaway
// reset, and an optical verification shield core.

export function createThreeSiliconEngine({ THREE, glCanvas, W, H, C3, PAL, helpers }) {
  const { clamp, lerp, easeOutCubic, easeOutExpo, springOut, rrect, fitMono, drawPillTag, drawPunchHeadline, drawCinemaVignette } = helpers;

  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setSize(glCanvas.width, glCanvas.height, false);
  renderer.setClearColor(0x060612, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x060612);
  const cam = new THREE.PerspectiveCamera(40, W / H, 0.1, 160);
  cam.position.set(0, 2.8, 9.2);
  cam.lookAt(0, 0, 0);

  // Iridescent Silicon Studio Lighting
  scene.add(new THREE.AmbientLight(0x8899ff, 0.9));
  const key = new THREE.DirectionalLight(0xffffff, 2.6);
  key.position.set(5, 9, 6);
  scene.add(key);
  const violetLight = new THREE.PointLight(0xa855f7, 16, 22);
  violetLight.position.set(-4.5, 3.0, 2.5);
  scene.add(violetLight);
  const cyanLight = new THREE.PointLight(0x06b6d4, 16, 22);
  cyanLight.position.set(4.5, -1.5, 4.0);
  scene.add(cyanLight);

  // Ambient floating math/token motes
  const dustGeo = new THREE.BufferGeometry();
  const dustN = 320;
  const dustPos = new Float32Array(dustN * 3);
  for (let i = 0; i < dustN; i++) {
    dustPos[i * 3] = (((i * 97) % 200) / 100 - 1) * 9;
    dustPos[i * 3 + 1] = (((i * 53) % 200) / 100 - 1) * 11;
    dustPos[i * 3 + 2] = -3 - ((i * 29) % 14);
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xc4b5fd, size: 0.09, transparent: true, opacity: 0.65 })));

  // ==================== WORLD A: 3D NEURAL SYNAPTIC CONSTELLATION SPHERE ====================
  const neuralGroup = new THREE.Group();
  const nodeGeo = new THREE.IcosahedronGeometry(0.11, 2);
  const nodes = [];
  const nodeCount = 46;
  for (let i = 0; i < nodeCount; i++) {
    const rad = 1.15 + (i % 3) * 0.48;
    const th = (i * 2.39996) % (Math.PI * 2);
    const ph = Math.acos(1 - 2 * ((i + 0.5) / nodeCount));
    const pos = new THREE.Vector3(
      rad * Math.sin(ph) * Math.cos(th),
      rad * Math.cos(ph),
      rad * Math.sin(ph) * Math.sin(th)
    );
    const col = i % 3 === 0 ? 0x22d3ee : (i % 3 === 1 ? 0xc084fc : 0xfbbf24);
    const mat = new THREE.MeshStandardMaterial({
      color: col,
      emissive: col,
      emissiveIntensity: 1.5,
      metalness: 0.5,
      roughness: 0.18,
    });
    const m = new THREE.Mesh(nodeGeo, mat);
    m.position.copy(pos);
    neuralGroup.add(m);
    nodes.push({ mesh: m, mat, pos, baseCol: col, idx: i });
  }

  // Synaptic glowing line segments connecting close 3D nodes
  const linePts = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (nodes[i].pos.distanceTo(nodes[j].pos) < 1.38) {
        linePts.push(nodes[i].pos, nodes[j].pos);
      }
    }
  }
  const synMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.52 });
  neuralGroup.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(linePts), synMat));

  // Inner crystalline core octahedron + orbital verification rings (for Act 5)
  const coreCrystalMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x059669,
    emissiveIntensity: 1.2,
    metalness: 0.85,
    roughness: 0.12,
    wireframe: false,
  });
  const coreCrystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.68, 1), coreCrystalMat);
  neuralGroup.add(coreCrystal);

  const shieldRings = [];
  for (let i = 0; i < 3; i++) {
    const rm = new THREE.MeshStandardMaterial({
      color: i === 1 ? 0xfbbf24 : 0x10b981,
      emissive: i === 1 ? 0xd97706 : 0x059669,
      emissiveIntensity: 1.2,
      metalness: 0.7,
      roughness: 0.2,
    });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.05 + i * 0.28, 0.032, 12, 54), rm);
    ring.rotation.x = Math.PI / 2 + (i - 1) * 0.45;
    ring.visible = false;
    neuralGroup.add(ring);
    shieldRings.push(ring);
  }
  scene.add(neuralGroup);

  // ==================== WORLD B: 3D EXPLODED SILICON GPU DIE + 64 TENSOR CORES + HBM TOWERS ====================
  const gpuGroup = new THREE.Group();
  gpuGroup.visible = false;

  // PCB Substrate + Metallic Gold Contact Pins
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.22, 4.4),
    new THREE.MeshStandardMaterial({ color: 0x0b1628, metalness: 0.45, roughness: 0.4 })
  );
  pcb.position.y = -0.5;
  gpuGroup.add(pcb);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0x92400e, emissiveIntensity: 0.35, metalness: 0.92, roughness: 0.18 });
  for (let i = 0; i < 12; i++) {
    const off = -1.9 + i * 0.345;
    const pinF = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.28), goldMat);
    pinF.position.set(off, -0.36, 2.12); gpuGroup.add(pinF);
    const pinR = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.08, 0.12), goldMat);
    pinR.position.set(2.12, -0.36, off); gpuGroup.add(pinR);
  }

  // Silicon Interposer Plate
  const interposer = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.16, 3.4),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.82, roughness: 0.2 })
  );
  interposer.position.y = -0.18;
  gpuGroup.add(interposer);

  // 8x8 = 64 Glowing 3D Tensor Core Skyscrapers
  const tensorCores = [];
  const coreBoxGeo = new THREE.BoxGeometry(0.24, 0.45, 0.24);
  for (let gx = 0; gx < 8; gx++) {
    for (let gz = 0; gz < 8; gz++) {
      const mat = new THREE.MeshStandardMaterial({
        color: 0x22d3ee,
        emissive: 0x0ea5e9,
        emissiveIntensity: 1.0,
        metalness: 0.65,
        roughness: 0.2,
      });
      const cube = new THREE.Mesh(coreBoxGeo, mat);
      cube.position.set(-1.12 + gx * 0.32, 0.18, -1.12 + gz * 0.32);
      gpuGroup.add(cube);
      tensorCores.push({ mesh: cube, mat, gx, gz, idx: gx * 8 + gz });
    }
  }

  // Stacked High-Bandwidth Memory (HBM) Translucent Towers flanking the die
  const hbmTowers = [];
  for (let side = -1; side <= 1; side += 2) {
    for (let k = 0; k < 3; k++) {
      const stackG = new THREE.Group();
      for (let layer = 0; layer < 4; layer++) {
        const lm = new THREE.MeshStandardMaterial({
          color: 0xa855f7,
          emissive: 0x7e22ce,
          emissiveIntensity: 0.75,
          metalness: 0.75,
          roughness: 0.22,
        });
        const slab = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.82), lm);
        slab.position.y = layer * 0.18;
        stackG.add(slab);
      }
      stackG.position.set(side * 1.92, -0.05, -0.95 + k * 0.95);
      gpuGroup.add(stackG);
      hbmTowers.push({ group: stackG, side, k });
    }
  }

  // Floating translucent laser heat-spreader canopy (lifts up in exploded view!)
  const canopy = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.08, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.5, transparent: true, opacity: 0.26, metalness: 0.9, roughness: 0.1 })
  );
  canopy.position.y = 1.25;
  gpuGroup.add(canopy);
  scene.add(gpuGroup);

  function drawGlassCard(c, x, y, w, h, topLbl, valLbl, borderCol) {
    c.save();
    c.fillStyle = 'rgba(9, 10, 22, 0.82)';
    c.strokeStyle = borderCol; c.lineWidth = 2.4;
    rrect(c, x, y, w, h, 20); c.fill(); c.stroke();
    c.fillStyle = '#A5B4FC'; fitMono(c, topLbl, 20, w - 36, 14);
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(topLbl, x + 22, y + 30);
    c.fillStyle = '#FFFFFF'; fitMono(c, valLbl, 34, w - 36, 20);
    c.fillText(valLbl, x + 22, y + h - 34);
    c.restore();
  }

  const glCache = document.createElement('canvas');
  glCache.width = glCanvas.width; glCache.height = glCanvas.height;
  const glCacheCtx = glCache.getContext('2d');
  let lastGlAct = -1, lastGlStep = -1;

  function blit3D(c, actIdx, globalT, forceUpdate) {
    const step = Math.floor(globalT * 15 + 0.001);
    if (forceUpdate || actIdx !== lastGlAct || step !== lastGlStep) {
      renderer.render(scene, cam);
      glCacheCtx.drawImage(glCanvas, 0, 0);
      lastGlAct = actIdx;
      lastGlStep = step;
    }
    c.drawImage(glCache, 0, 0, W, H);
  }

  // A continuous visual experiment. Both readings share the same token.
  function bankExperiment(c, act, lt, dur, t) {
    const p = clamp(lt / dur);
    const mint = '#63ffcd', gold = '#ffcd66', ink = '#081429';
    const river = act === 2 ? easeOutCubic(clamp((p - .14) * 3)) : act > 2 ? 1 : 0;
    const light = act === 3;
    const fg = light ? ink : '#fff7e6';
    const accent = light ? '#096854' : mint;
    c.save();
    const bg = c.createRadialGradient(530,840,60,540,860,1090);
    bg.addColorStop(0,light ? '#fffbed' : '#163d57');
    bg.addColorStop(1,light ? '#b3f4dc' : '#05091c');
    c.fillStyle=bg; c.fillRect(0,0,W,H);
    function word(str,x,y,size,color,font='Anton') {
      c.fillStyle=color; c.font=size+'px "'+font+'"';
      c.textAlign='center'; c.textBaseline='middle'; c.fillText(str,x,y,895);
    }
    function circle(x,y,r,color) {
      c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill();
    }
    function polygon(color,points) {
      c.fillStyle=color; c.beginPath();
      for(const [x,y] of points) c.lineTo(x,y);
      c.closePath(); c.fill();
    }
    for(let i=0;i<85;i++) circle((i*337)%W,(i*143+t*19)%H,2+i%3,light?'#16766224':'#afffff28');
    const chapter=['PICTURE A','READ THIS','CHANGE THE VERB','SAME LETTERS','INSIDE THE MODEL','YOUR TURN'][act];
    word(chapter,540,233,42,accent,'IBM Plex Mono');
    const title=['BANK','I WALKED','I PADDLED','BANK','ATTENTION','I SAW A BAT'][act];
    word(title,540,410,(act===0||light?210:136)*(1+.12*Math.exp(-7*lt)),fg);
    if(act===1 || act===2) word('TO THE BANK',540,569,76,accent);

    if(act<3) {
      c.save();
      c.translate(293-560*river,922+13*Math.cos(t*2));
      // Vault with a rotating combination dial and a stack of coins.
      for(const [r,col] of [[202,'#142038'],[194,'#ccd2de'],[176,'#60708b'],[150,ink],[145,'#344663']]) circle(0,0,r,col);
      c.save(); c.rotate(t*.64);
      for(let i=0;i<36;i++){
        c.rotate(Math.PI/18); c.fillStyle=i%3? '#8ca4b9':gold;
        c.fillRect(-4,100,8,i%3?16:31);
      }
      for(let i=0;i<3;i++){c.rotate(Math.PI*2/3);c.fillStyle='#e6edf3';c.fillRect(-11,-100,22,120);}
      c.restore(); circle(0,0,47,ink); circle(0,0,36,gold);
      for(let j=0;j<6;j++){
        const y=176-j*20-50*Math.exp(-((t*2+j)%6)*3);
        for(const dy of [10,0]){
          c.fillStyle=dy?'#a46a23':gold;c.beginPath();c.ellipse(96,y+dy,87,23,0,0,Math.PI*2);c.fill();
        }
      }
      word('CASH',0,296,57,gold); c.restore();
      c.save();c.translate(770-230*river,922+12*Math.sin(t*2)); c.scale(1+.27*river,1+.27*river);
      circle(0,0,207,'#48d6da'); c.clip();
      circle(60,-86,67,'#fff19b');
      polygon('#16746d',[[-240,10],[-110,-130],[40,-20],[170,-98],[230,0],[230,230],[-240,230]]);
      polygon('#5dea99',[[-240,23],[50,-18],[240,24],[240,230],[-240,230]]);
      c.fillStyle='#146bba';c.beginPath();c.moveTo(30,-14);c.bezierCurveTo(-280,55,220,48,-205,215);
      c.lineTo(178,219);c.bezierCurveTo(301,75,-170,55,50,-14);c.fill();
      for(let i=0;i<18;i++){
        const u=(i/18+t*.27)%1;
        c.fillStyle='#84eafd';c.fillRect(35-75*Math.sin(u*7)+24*Math.sin(i*37),8+u*185,10+u*24,5);
      }
      c.translate(0,92+7*Math.sin(t*4));c.rotate(.1*Math.cos(t*3));
      polygon('#ff603d',[[-94,-20],[95,-20],[56,13],[-53,13]]);
      c.rotate(.7*Math.sin(t*3));c.fillStyle='#ffdc78';c.fillRect(-6,-65,12,133);c.fillRect(-15,32,30,48);
      c.restore();
      word('RIVER',770-230*river,1218+river*50,57,mint);
      if(act===2 && river===1) word('ONE CLUE CHANGES THE SCENE',540,1360,34,fg,'IBM Plex Mono');
    } else if(light) {
      for(let i=0;i<4;i++){
        const x=210+i*220;
        c.fillStyle=ink; c.beginPath();c.roundRect(x-96,715,192,255,26);c.fill();
        word('BANK'[i],x,848+12*Math.sin(t*4-i),150,mint);
      }
      word(p<.5?'WHAT CHANGED?':'THE CONTEXT',540,1180,102,ink);
    } else if(act===4) {
      // Schematic only. No fabricated model weights or confidence scores.
      const u=(lt*.65)%1;
      for(let i=0;i<4;i++){
        const x=192+i*232;
        word(['I','paddled','to','the'][i],x,656,49,i===1?mint:fg,'Plus Jakarta Sans');
        c.strokeStyle=i===1?mint:'#6995af'; c.lineWidth=i===1?8:3;
        c.beginPath();c.moveTo(x,710);c.bezierCurveTo(x,907,540,808,540,1002);c.stroke();
        circle(x+(540-x)*u*u*(3-2*u),710+591*u-888*u*u+589*u*u*u,12,i===1?mint:gold);
      }
      word('BANK',540,1080,112,mint);
      for(let i=0;i<38;i++){
        const h=24+Math.sin(t*3+i*.9)**2*92;
        c.fillStyle=i%3?mint:gold;c.fillRect(130+i*22,1270-h/2,14,h);
      }
    } else {
      c.save(); c.translate(540,877+35*Math.sin(3*t));
      circle(0,0,301,gold);
      for(const side of [-1,1]){
        c.save();c.scale(side,1);c.rotate(.28*Math.sin(t*7));
        c.fillStyle=ink;c.beginPath();c.moveTo(0,-10);c.quadraticCurveTo(90,-200,267,-106);
        c.quadraticCurveTo(180,-90,180,28);c.quadraticCurveTo(106,-3,89,89);c.lineTo(0,48);c.fill();c.restore();
      }
      polygon(ink,[[-47,-89],[0,-46],[47,-89],[39,24],[0,136],[-39,24]]);
      c.restore();word('ADD ONE WORD',540,1300,80,mint);
    }
    c.restore();
    return light;
  }

  function renderAct(actIdx, c, lt, dur, globalT) {
    if (C3.topic_slug === 'ai-bank-context-test') return bankExperiment(c, actIdx, lt, dur, globalT);
    let isLight = false;
    c.clearRect(0, 0, W, H);

    if (actIdx === 0) {
      // ACT 1: FULL 3D PULSING NEURAL SYNAPTIC SPHERE
      neuralGroup.visible = true; gpuGroup.visible = false;
      shieldRings.forEach((r) => { r.visible = false; });
      const p = clamp(lt / Math.max(1, dur));
      neuralGroup.position.set(0, 0.02, 0);
      neuralGroup.rotation.y = lt * 0.36;
      neuralGroup.rotation.x = Math.sin(lt * 0.5) * 0.24;
      coreCrystal.rotation.y = -lt * 0.9;
      coreCrystalMat.color.setHex(0x38bdf8); coreCrystalMat.emissive.setHex(0x0284c7);
      synMat.color.setHex(0x38bdf8);
      nodes.forEach((n) => {
        const pulse = 0.5 + 0.5 * Math.sin(lt * 6.5 + n.idx * 0.8);
        n.mesh.scale.setScalar(0.85 + pulse * 0.52);
        n.mat.color.setHex(n.baseCol); n.mat.emissive.setHex(n.baseCol);
        n.mat.emissiveIntensity = 1.0 + pulse * 1.4;
      });
      cam.position.set(0, lerp(1.0, 0.4, p), lerp(9.4, 8.2, easeOutCubic(p)));
      cam.lookAt(0, 0.0, 0);
      blit3D(c, actIdx, globalT, false);

      const A = C3.act1;
      drawPillTag(c, A.tag, '#A855F7', '#FFFFFF', 132, -1.2);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', '#22D3EE', 238, 336, 102, false);
      const count = Math.floor(lerp(A.counter_start, A.counter_end, easeOutExpo(clamp(lt / (dur * 0.72)))));
      drawGlassCard(c, 64, 1218, 456, 118, A.tower_label, count.toLocaleString() + ' ' + A.counter_prefix, 'rgba(168, 85, 247, 0.78)');
      drawGlassCard(c, 560, 1218, 456, 118, A.victim_badge, A.victim_fail, 'rgba(34, 211, 238, 0.78)');
      drawCinemaVignette(c, 0.36);
    } else if (actIdx === 1) {
      // ACT 2: FULL 3D EXPLODED SILICON GPU DIE + 64 PULSING TENSOR SKYSCRAPERS
      neuralGroup.visible = false; gpuGroup.visible = true;
      canopy.visible = true;
      const p = clamp(lt / Math.max(1, dur));
      const ex = easeOutExpo(clamp(lt / 1.35));
      canopy.position.y = lerp(0.75, 2.05, ex);
      pcb.position.y = lerp(-0.5, -1.05, ex);
      hbmTowers.forEach((ht) => { ht.group.position.x = ht.side * lerp(1.92, 2.28, ex); });
      tensorCores.forEach((tc) => {
        const wave = 0.5 + 0.5 * Math.sin(lt * 7.2 - (tc.gx + tc.gz) * 0.45);
        tc.mesh.scale.y = 0.5 + wave * 1.9;
        tc.mesh.position.y = 0.12 + tc.mesh.scale.y * 0.22;
        const isHi = wave > 0.72;
        tc.mat.color.setHex(isHi ? 0xfbbf24 : (tc.idx % 2 === 0 ? 0x22d3ee : 0xa855f7));
        tc.mat.emissive.setHex(isHi ? 0xd97706 : (tc.idx % 2 === 0 ? 0x0891b2 : 0x7e22ce));
        tc.mat.emissiveIntensity = 0.7 + wave * 1.4;
      });
      gpuGroup.position.set(0, -0.35, 0);
      gpuGroup.rotation.y = -0.68 + lt * 0.24;
      gpuGroup.rotation.x = 0.16;
      cam.position.set(0, lerp(4.2, 3.0, easeOutCubic(p)), lerp(10.6, 9.0, easeOutCubic(p)));
      cam.lookAt(0, -0.1, 0);
      blit3D(c, actIdx, globalT, false);

      const A = C3.act2;
      drawPillTag(c, A.tag, '#22D3EE', '#050B14', 132, 1.1);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', '#FBBF24', 238, 336, 100, false);
      drawGlassCard(c, 64, 412, 456, 98, A.left_label, A.left_val, 'rgba(56, 189, 248, 0.72)');
      drawGlassCard(c, 560, 412, 456, 98, A.right_label, A.right_val, 'rgba(251, 191, 36, 0.72)');
      drawGlassCard(c, 74, 1228, W - 148, 120, A.math_top, A.math_bottom, 'rgba(168, 85, 247, 0.80)');
      drawCinemaVignette(c, 0.36);
    } else if (actIdx === 2) {
      // ACT 3: RAZOR-SHARP CRIMSON/AMBER THERMAL SURGE OVER 3D GPU DIE (Canopy lifted clear!)
      neuralGroup.visible = false; gpuGroup.visible = true;
      canopy.visible = false;
      const p = clamp(lt / Math.max(1, dur));
      pcb.position.y = -0.75;
      tensorCores.forEach((tc) => {
        const spike = 0.5 + 0.5 * Math.sin(lt * 11 + tc.idx * 0.5);
        tc.mesh.scale.y = 1.0 + spike * 2.2;
        tc.mesh.position.y = 0.12 + tc.mesh.scale.y * 0.22;
        tc.mat.color.setHex(spike > 0.4 ? 0xff2e54 : 0xf97316);
        tc.mat.emissive.setHex(spike > 0.4 ? 0xe11d48 : 0xea580c);
        tc.mat.emissiveIntensity = 1.35 + spike * 1.1;
      });
      gpuGroup.position.set(0, -0.35, 0);
      gpuGroup.rotation.y = 0.5 + lt * 0.30;
      cam.position.set(Math.sin(lt * 28) * 0.035, 3.2, lerp(9.8, 8.4, p));
      cam.lookAt(0, 0.0, 0);
      blit3D(c, actIdx, globalT, false);

      const A = C3.act3;
      drawPillTag(c, A.tag, PAL.threat, '#FFFFFF', 132, -1.4);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', PAL.threat, 238, 336, 102, false);
      const qCount = Math.floor(lerp(A.queue_start, A.queue_end, easeOutExpo(clamp(lt / (dur * 0.65)))));
      drawGlassCard(c, 74, 1210, W - 148, 134, A.queue_label + ' · ' + qCount.toLocaleString() + ' ' + A.queue_unit, A.bottom_punch, 'rgba(255, 46, 84, 0.85)');
      drawCinemaVignette(c, 0.42);
    } else if (actIdx === 3) {
      // ACT 4: CLINICAL SKY-BLUE STUDIO CUTAWAY RESET (Opaque #c above #gl — ZERO opacity toggle!)
      isLight = true;
      const A = C3.act4;
      const bg = c.createRadialGradient(W / 2, H * 0.45, 80, W / 2, H * 0.45, 1150);
      bg.addColorStop(0, '#E0F2FE');
      bg.addColorStop(0.6, '#BAE6FD');
      bg.addColorStop(1, '#7DD3FC');
      c.fillStyle = bg; c.fillRect(0, 0, W, H);

      drawPillTag(c, A.tag, '#0F172A', '#E0F2FE', 132, 1.2);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#0F172A', '#DC2626', 238, 336, 102, true);

      const enterP = springOut(clamp(lt / 0.55));
      c.save();
      c.translate(W / 2, 855);
      c.scale(lerp(0.92, 1.0, enterP), lerp(0.92, 1.0, enterP));
      c.shadowColor = 'rgba(15, 23, 42, 0.18)'; c.shadowBlur = 42; c.shadowOffsetY = 20;
      c.fillStyle = '#FFFFFF'; c.strokeStyle = '#0F172A'; c.lineWidth = 3.5;
      rrect(c, -455, -355, 910, 710, 28); c.fill(); c.stroke();
      c.shadowBlur = 0; c.shadowOffsetY = 0;

      c.fillStyle = '#0F172A'; fitMono(c, A.invoice_header, 24, 820, 16);
      c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(A.invoice_header, -412, -304);
      c.fillStyle = '#0F172A'; fitMono(c, A.naive_quote, 26, 820, 17);
      c.fillText(A.naive_quote, -412, -254);

      const barP = easeOutExpo(clamp((lt - 0.25) / 1.1));
      const vals = [0.28, 0.44, 0.36, 0.94, 0.52, 0.32, 0.88, 0.41, 0.62, 0.25];
      for (let i = 0; i < vals.length; i++) {
        const bx = -402 + i * 82;
        const bh = vals[i] * 310 * barP;
        const isPeak = vals[i] > 0.8;
        c.fillStyle = isPeak ? '#DC2626' : '#0284C7';
        rrect(c, bx, 128 - bh, 62, Math.max(12, bh), 12); c.fill();
      }
      c.strokeStyle = '#94A3B8'; c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(-412, 132); c.lineTo(412, 132); c.stroke();

      const stampP = springOut(clamp((lt - dur * 0.42) / 0.36));
      if (stampP > 0.02) {
        c.save(); c.translate(0, 242); c.rotate(-0.05);
        c.scale(lerp(1.75, 1.0, stampP), lerp(1.75, 1.0, stampP));
        c.fillStyle = '#DC2626';
        rrect(c, -360, -44, 720, 88, 16); c.fill();
        c.fillStyle = '#FFFFFF'; fitMono(c, A.stamp_a, 34, 670, 22);
        c.textAlign = 'center'; c.fillText(A.stamp_a, 0, 2);
        c.restore();
      }
      c.restore();
    } else if (actIdx === 4) {
      // ACT 5: 3D VERIFIED SHIELDED NEURAL CORE WITH CONCENTRIC GOLD/EMERALD ORBITS
      neuralGroup.visible = true; gpuGroup.visible = false;
      const p = clamp(lt / Math.max(1, dur));
      coreCrystalMat.color.setHex(0x10b981); coreCrystalMat.emissive.setHex(0x059669);
      synMat.color.setHex(0x34d399);
      nodes.forEach((n) => {
        n.mat.color.setHex(n.idx % 3 === 0 ? 0x10b981 : 0x38bdf8);
        n.mat.emissive.setHex(n.idx % 3 === 0 ? 0x059669 : 0x0284c7);
        n.mesh.scale.setScalar(1.0);
      });
      shieldRings.forEach((r, i) => {
        r.visible = true;
        r.rotation.z = globalT * (0.9 + i * 0.45) * (i % 2 === 0 ? 1 : -1);
        r.rotation.y = globalT * 0.5 * (i + 1);
      });
      neuralGroup.position.set(0, 0.12, 0);
      neuralGroup.rotation.y = lt * 0.35;
      cam.position.set(0, 0.9, lerp(9.6, 8.8, easeOutCubic(p)));
      cam.lookAt(0, -0.1, 0);
      blit3D(c, actIdx, globalT, false);

      const A = C3.act5;
      drawPillTag(c, A.tag, PAL.fix, '#04121C', 132, -1.1);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', PAL.fix, 238, 336, 98, false);

      const stepW = 224, gap = 16, sx0 = (W - (stepW * 4 + gap * 3)) / 2;
      A.steps.forEach((st, i) => {
        const sp = springOut(clamp((lt - 0.2 - i * 0.2) / 0.4));
        const bx = sx0 + i * (stepW + gap);
        c.save(); c.globalAlpha = clamp(sp);
        c.fillStyle = 'rgba(7, 18, 28, 0.88)';
        c.strokeStyle = 'rgba(52, 211, 153, 0.82)'; c.lineWidth = 2.2;
        rrect(c, bx, 1138, stepW, 102, 16); c.fill(); c.stroke();
        c.fillStyle = '#34D399'; fitMono(c, st.lbl, 19, stepW - 22, 13);
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(st.lbl, bx + stepW / 2, 1170);
        c.fillStyle = '#FFFFFF'; fitMono(c, st.val, 26, stepW - 22, 16);
        c.fillText(st.val, bx + stepW / 2, 1208);
        c.restore();
      });
      drawGlassCard(c, 74, 1262, W - 148, 108, A.result_sub, A.result_big, 'rgba(16, 185, 129, 0.85)');
      drawCinemaVignette(c, 0.34);
    } else {
      // ACT 6: HERO 3D GPU SILICON SCULPTURE CLOSER
      neuralGroup.visible = false; gpuGroup.visible = true;
      canopy.visible = false; pcb.position.y = -0.6;
      tensorCores.forEach((tc) => {
        const w = 0.5 + 0.5 * Math.sin(globalT * 4 + tc.idx * 0.3);
        tc.mesh.scale.y = 0.7 + w * 1.4;
        tc.mesh.position.y = 0.12 + tc.mesh.scale.y * 0.22;
        tc.mat.color.setHex(tc.idx % 2 === 0 ? 0x22d3ee : 0xa855f7);
        tc.mat.emissive.setHex(tc.idx % 2 === 0 ? 0x0891b2 : 0x7e22ce);
      });
      gpuGroup.position.set(0, -2.2, -0.5);
      gpuGroup.rotation.y = lt * 0.25;
      cam.position.set(0, 2.4, 8.8);
      cam.lookAt(0, -0.8, 0);
      blit3D(c, actIdx, globalT, false);

      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(8, 7, 20, 0.90)');
      g.addColorStop(0.55, 'rgba(8, 7, 20, 0.54)');
      g.addColorStop(1, 'rgba(8, 7, 20, 0.22)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);

      const A = C3.act6;
      drawPunchHeadline(c, A.line1, A.line2, '#FFFFFF', '#22D3EE', 460, 568, 112, false);
      drawPunchHeadline(c, A.line3, '', '#FDE68A', '#FDE68A', 678, 760, 108, false);
      c.save();
      c.fillStyle = 'rgba(168, 85, 247, 0.22)';
      c.strokeStyle = '#C084FC'; c.lineWidth = 3;
      rrect(c, 74, 818, W - 148, 96, 48); c.fill(); c.stroke();
      c.fillStyle = '#FFFFFF'; fitMono(c, A.question_pill, 28, W - 210, 16);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(A.question_pill, W / 2, 866);
      c.restore();
    }

    return isLight;
  }

  return { renderAct };
}
