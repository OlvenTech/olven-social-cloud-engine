// Olven Tech 18.0 — Engine #1: TRUE Three.js WebGL 3D Planetary, Orbital & Exploded Subsea Cutaway Cinema
// Inspired by @BranchEducation (12M), @zackdfilms (256M), and @MrDecode (23M).
// Renders real PBR 3D Earth with procedural continents, glowing submarine fiber arcs, orbiting satellites,
// an exploded 3D cylindrical cutaway assembly, fracture shockwaves, tactile alabaster catch reset,
// and an emerald multi-path resilient orbital mesh — composited cleanly beneath razor-sharp 1080x1920 HUD typography.

export function createThreeGlobeEngine({ THREE, glCanvas, W, H, C3, PAL, helpers }) {
  const { clamp, lerp, easeOutCubic, easeOutExpo, easeInOutCubic, springOut, rrect, fitMono, drawPillTag, drawPunchHeadline, drawCinemaVignette } = helpers;

  const renderer = new THREE.WebGLRenderer({
    canvas: glCanvas,
    antialias: false,
    alpha: false,
    powerPreference: 'high-performance',
  });
  renderer.setSize(glCanvas.width, glCanvas.height, false);
  renderer.setClearColor(0x050811, 1);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.28;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x050811);
  const cam = new THREE.PerspectiveCamera(38, W / H, 0.1, 160);
  cam.position.set(0, 1.4, 9.6);
  cam.lookAt(0, -0.15, 0);

  // Studio Three-Point PBR Lighting
  scene.add(new THREE.AmbientLight(0x6da4ff, 0.85));
  const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.8);
  keyLight.position.set(6, 7, 8);
  scene.add(keyLight);
  const rimCyan = new THREE.PointLight(0x00f5d4, 14, 24);
  rimCyan.position.set(-5.5, 2.5, -2.5);
  scene.add(rimCyan);
  const alertLight = new THREE.PointLight(0xff3355, 0, 18);
  alertLight.position.set(2.2, 1.2, 4.2);
  scene.add(alertLight);

  // Deep starfield particles
  const starGeo = new THREE.BufferGeometry();
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const r = 18 + ((i * 73) % 35);
    const th = (i * 2.39996) % (Math.PI * 2);
    const ph = Math.acos(1 - 2 * ((i + 0.5) / starCount));
    starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    starPos[i * 3 + 1] = r * Math.cos(ph);
    starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th) - 10;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starPts = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xbfe4ff, size: 0.11, transparent: true, opacity: 0.72 }));
  scene.add(starPts);

  // Procedural high-contrast Earth texture (deep navy oceans + illuminated emerald/teal continents + glowing city hubs)
  function buildEarthTexture() {
    const tc = document.createElement('canvas');
    tc.width = 1024; tc.height = 512;
    const g = tc.getContext('2d');
    const bg = g.createLinearGradient(0, 0, 0, 512);
    bg.addColorStop(0, '#092344'); bg.addColorStop(0.5, '#071B36'); bg.addColorStop(1, '#08203D');
    g.fillStyle = bg; g.fillRect(0, 0, 1024, 512);

    // Subtle lat/lon bathymetry grid
    g.strokeStyle = 'rgba(56, 189, 248, 0.14)'; g.lineWidth = 1;
    for (let x = 0; x < 1024; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 512); g.stroke(); }
    for (let y = 0; y < 512; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(1024, y); g.stroke(); }

    // Stylized sculpted continents
    const blobs = [
      // North America
      [[155, 115, 72, 46], [215, 155, 62, 44], [248, 200, 38, 30], [185, 160, 48, 32]],
      // South America
      [[288, 275, 42, 48], [312, 330, 38, 54], [302, 392, 24, 34]],
      // Europe
      [[495, 118, 55, 30], [548, 134, 48, 26], [472, 148, 32, 22]],
      // Africa
      [[515, 212, 62, 48], [552, 270, 50, 58], [542, 338, 32, 42]],
      // Asia
      [[645, 132, 115, 52], [755, 165, 92, 52], [695, 210, 62, 38], [820, 215, 44, 32]],
      // Australia
      [[828, 345, 58, 38], [860, 362, 34, 24]],
    ];
    g.fillStyle = '#144B6E';
    g.strokeStyle = 'rgba(56, 224, 248, 0.55)';
    g.lineWidth = 2.5;
    blobs.forEach((cont) => {
      cont.forEach(([x, y, rx, ry]) => {
        g.beginPath(); g.ellipse(x, y, rx, ry, 0.12, 0, Math.PI * 2); g.fill(); g.stroke();
      });
    });

    // Warm golden city-cluster lights
    const hubs = [
      [230, 165], [168, 172], [295, 290], [492, 142], [538, 152],
      [568, 212], [685, 205], [758, 185], [818, 175], [848, 355],
    ];
    hubs.forEach(([hx, hy]) => {
      const rg = g.createRadialGradient(hx, hy, 1, hx, hy, 16);
      rg.addColorStop(0, 'rgba(255, 232, 140, 0.95)');
      rg.addColorStop(0.45, 'rgba(251, 191, 36, 0.42)');
      rg.addColorStop(1, 'rgba(251, 191, 36, 0)');
      g.fillStyle = rg; g.beginPath(); g.arc(hx, hy, 16, 0, Math.PI * 2); g.fill();
    });
    const tex = new THREE.CanvasTexture(tc);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // ==================== WORLD A: 3D PLANET + SUBSEA FIBER ARCS + SATELLITES ====================
  const globeGroup = new THREE.Group();
  const R = 1.95;
  const earthMat = new THREE.MeshStandardMaterial({
    map: buildEarthTexture(),
    metalness: 0.22,
    roughness: 0.48,
    emissive: new THREE.Color(0x06203c),
    emissiveIntensity: 0.65,
  });
  const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(R, 44, 32), earthMat);
  globeGroup.add(earthMesh);

  // Subtle holographic latitude/longitude outer cage
  const wireMesh = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.018, 24, 18),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, wireframe: true, transparent: true, opacity: 0.10 })
  );
  globeGroup.add(wireMesh);

  // Translucent atmospheric halo shell
  const atmoMesh = new THREE.Mesh(
    new THREE.SphereGeometry(R * 1.11, 32, 24),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.14, side: THREE.BackSide })
  );
  globeGroup.add(atmoMesh);

  function latLonToVec3(lat, lon, rad) {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);
    return new THREE.Vector3(
      -rad * Math.sin(phi) * Math.cos(theta),
      rad * Math.cos(phi),
      rad * Math.sin(phi) * Math.sin(theta)
    );
  }

  // 14 Glowing 3D Submarine / Orbital Data Arcs + Travelling Photons
  const cityCoords = [
    [40.7, -74.0], [51.5, -0.1], [35.7, 139.7], [1.3, 103.8], [37.7, -122.4],
    [25.2, 55.3], [-33.8, 151.2], [-23.5, -46.6], [50.1, 8.6], [19.0, 72.8],
  ];
  const arcPairs = [
    [0, 1], [1, 5], [5, 9], [9, 3], [3, 2], [2, 4], [4, 0],
    [0, 7], [7, 1], [1, 8], [8, 5], [3, 6], [6, 2], [4, 6],
  ];
  const arcMeshes = [];
  const arcCurves = [];
  const arcPackets = [];
  const pktGeo = new THREE.SphereGeometry(0.055, 10, 10);

  arcPairs.forEach(([aIdx, bIdx], idx) => {
    const pA = latLonToVec3(cityCoords[aIdx][0], cityCoords[aIdx][1], R * 1.01);
    const pB = latLonToVec3(cityCoords[bIdx][0], cityCoords[bIdx][1], R * 1.01);
    const mid = pA.clone().add(pB).multiplyScalar(0.5);
    const dist = pA.distanceTo(pB);
    mid.normalize().multiplyScalar(R + 0.18 + dist * 0.20);
    const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
    arcCurves.push(curve);

    const mat = new THREE.MeshStandardMaterial({
      color: idx % 3 === 0 ? 0x38bdf8 : 0x22d3ee,
      emissive: idx % 3 === 0 ? 0x0ea5e9 : 0x06b6d4,
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.3,
    });
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 26, 0.022, 6, false), mat);
    globeGroup.add(tube);
    arcMeshes.push({ tube, mat, idx });

    for (let k = 0; k < 2; k++) {
      const pm = new THREE.MeshBasicMaterial({ color: 0xfff5b8 });
      const pkt = new THREE.Mesh(pktGeo, pm);
      globeGroup.add(pkt);
      arcPackets.push({ mesh: pkt, mat: pm, curve, offset: (idx * 0.19 + k * 0.5) % 1, speed: 0.42 + (idx % 4) * 0.11, idx });
    }
  });

  // 6 Orbiting 3D Metallic Satellites with Gold Solar Wings
  const satRing = new THREE.Group();
  const satBodyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.82, roughness: 0.22 });
  const satPanelMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, emissive: 0x1e40af, emissiveIntensity: 0.65, metalness: 0.5, roughness: 0.3 });
  const satellites = [];
  for (let i = 0; i < 6; i++) {
    const sg = new THREE.Group();
    sg.add(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.14), satBodyMat));
    const leftWing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.02, 0.16), satPanelMat);
    leftWing.position.x = -0.32; sg.add(leftWing);
    const rightWing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.02, 0.16), satPanelMat);
    rightWing.position.x = 0.32; sg.add(rightWing);
    satRing.add(sg);
    satellites.push({ g: sg, orbitR: R + 0.72 + (i % 2) * 0.26, phase: (i / 6) * Math.PI * 2, tilt: (i % 3 - 1) * 0.48 });
  }
  globeGroup.add(satRing);

  // Fracture Shockwave Ring (for Act 3)
  const shockMat = new THREE.MeshBasicMaterial({ color: 0xff2e54, transparent: true, opacity: 0, side: THREE.DoubleSide });
  const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.32, 32), shockMat);
  shockRing.position.set(0, 0.2, R + 0.12);
  globeGroup.add(shockRing);

  // Vertical Outage / Resilience Spire Pillars (for Act 3 & Act 5)
  const spires = [];
  cityCoords.forEach(([lat, lon], idx) => {
    const pos = latLonToVec3(lat, lon, R * 1.01);
    const smat = new THREE.MeshStandardMaterial({ color: 0xff3355, emissive: 0xff1e42, emissiveIntensity: 1.5, metalness: 0.4, roughness: 0.2 });
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.055, 0.85, 8), smat);
    spire.position.copy(pos);
    spire.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), pos.clone().normalize());
    spire.scale.y = 0.01;
    globeGroup.add(spire);
    spires.push({ mesh: spire, mat: smat, basePos: pos, idx });
  });

  scene.add(globeGroup);

  // ==================== WORLD B: 3D EXPLODED SUBSEA CABLE / MECHANISM CUTAWAY (ACT 2) ====================
  const cutawayGroup = new THREE.Group();
  cutawayGroup.visible = false;

  // Layer 1: Outer armored black polyethylene jacket
  const layerOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(1.18, 1.18, 2.4, 32, 1, false, 0, Math.PI * 1.52),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.35, roughness: 0.55, side: THREE.DoubleSide })
  );
  layerOuter.rotation.z = Math.PI / 2;
  cutawayGroup.add(layerOuter);

  // Layer 2: 14 Armored high-tensile steel wire strands
  const steelGroup = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.88, roughness: 0.22 });
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 2.6, 10), steelMat);
    rod.rotation.z = Math.PI / 2;
    rod.position.set(0, Math.cos(a) * 0.94, Math.sin(a) * 0.94);
    steelGroup.add(rod);
  }
  cutawayGroup.add(steelGroup);

  // Layer 3: Glowing high-voltage copper power conductor tube
  const copperMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.68, 0.68, 2.9, 28, 1, false, 0, Math.PI * 1.65),
    new THREE.MeshStandardMaterial({ color: 0xd97706, emissive: 0x92400e, emissiveIntensity: 0.45, metalness: 0.85, roughness: 0.25, side: THREE.DoubleSide })
  );
  copperMesh.rotation.z = Math.PI / 2;
  cutawayGroup.add(copperMesh);

  // Layer 4: Translucent optical insulator core
  const polyMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.42, 0.42, 3.2, 24),
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.4, transparent: true, opacity: 0.42, roughness: 0.15, metalness: 0.1 })
  );
  polyMesh.rotation.z = Math.PI / 2;
  cutawayGroup.add(polyMesh);

  // Layer 5: Hair-thin laser-lit glass fiber core bundle + travelling photons
  const fiberGroup = new THREE.Group();
  const fiberPhotons = [];
  const fiberColors = [0x00f5d4, 0x38bdf8, 0xfbbf24, 0xa855f7, 0x34d399, 0xf43f5e];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const rad = i === 0 ? 0 : 0.17;
    const col = fiberColors[i];
    const strand = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.032, 3.8, 10),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 2.2, roughness: 0.1 })
    );
    strand.rotation.z = Math.PI / 2;
    strand.position.set(0, Math.cos(a) * rad, Math.sin(a) * rad);
    fiberGroup.add(strand);

    const ph = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    fiberGroup.add(ph);
    fiberPhotons.push({ mesh: ph, y: Math.cos(a) * rad, z: Math.sin(a) * rad, phase: i / 6 });
  }
  cutawayGroup.add(fiberGroup);
  scene.add(cutawayGroup);

  function updateSatellites(t) {
    satellites.forEach((s) => {
      const a = s.phase + t * 0.55;
      s.g.position.set(
        Math.cos(a) * s.orbitR,
        Math.sin(a) * s.orbitR * Math.sin(s.tilt),
        Math.sin(a) * s.orbitR * Math.cos(s.tilt)
      );
      s.g.lookAt(0, 0, 0);
    });
  }

  function updatePackets(t, alertMode) {
    arcPackets.forEach((p) => {
      const u = (p.offset + t * p.speed) % 1;
      p.mesh.position.copy(p.curve.getPoint(u));
      if (alertMode && p.idx % 2 === 0) {
        p.mat.color.setHex(0xff3b5c);
        p.mesh.scale.setScalar(u < 0.45 ? 1.1 : 0.01);
      } else {
        p.mat.color.setHex(alertMode ? 0xfbbf24 : 0xfff7c2);
        p.mesh.scale.setScalar(1.0);
      }
    });
  }

  function drawGlassHudCard(c, x, y, w, h, title, bigVal, accent) {
    c.save();
    c.fillStyle = 'rgba(7, 13, 24, 0.78)';
    c.strokeStyle = accent;
    c.lineWidth = 2.4;
    rrect(c, x, y, w, h, 20); c.fill(); c.stroke();
    c.fillStyle = '#94A3B8';
    fitMono(c, title, 20, w - 36, 14);
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(title, x + 22, y + 30);
    c.fillStyle = '#FFFFFF';
    fitMono(c, bigVal, 34, w - 36, 20);
    c.fillText(bigVal, x + 22, y + h - 34);
    c.restore();
  }

  function drawCallout(c, sx, sy, boxX, boxY, label, sub, accent) {
    c.save();
    const bw = 340, bh = 84;
    const anchorX = boxX + bw / 2;
    const anchorY = boxY + bh;
    c.strokeStyle = accent; c.lineWidth = 2.8;
    c.beginPath(); c.moveTo(sx, sy); c.lineTo(anchorX, anchorY); c.stroke();
    c.fillStyle = accent; c.beginPath(); c.arc(sx, sy, 7, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(7, 12, 22, 0.90)';
    c.strokeStyle = accent; c.lineWidth = 2.4;
    rrect(c, boxX, boxY, bw, bh, 16); c.fill(); c.stroke();
    c.fillStyle = accent; fitMono(c, label, 20, bw - 28, 14);
    c.textAlign = 'left'; c.textBaseline = 'middle';
    c.fillText(label, boxX + 18, boxY + 28);
    c.fillStyle = '#F8FAFC'; fitMono(c, sub, 24, bw - 28, 16);
    c.fillText(sub, boxX + 18, boxY + 58);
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

  function renderAct(actIdx, c, lt, dur, globalT) {
    let isLight = false;
    c.clearRect(0, 0, W, H);

    if (actIdx === 0) {
      // ACT 1: FULL ORBITING 3D EARTH + SUBSEA FIBER ARCS + SATELLITES
      globeGroup.visible = true; cutawayGroup.visible = false;
      alertLight.intensity = 0; shockMat.opacity = 0;
      spires.forEach((s) => { s.mesh.scale.y = 0.01; });
      arcMeshes.forEach(({ mat, idx }) => {
        mat.color.setHex(idx % 3 === 0 ? 0x38bdf8 : 0x22d3ee);
        mat.emissive.setHex(idx % 3 === 0 ? 0x0ea5e9 : 0x06b6d4);
        mat.emissiveIntensity = 1.45;
      });
      const p = clamp(lt / Math.max(1, dur));
      globeGroup.position.set(0, 0.05, 0);
      globeGroup.rotation.y = -0.6 + lt * 0.26;
      globeGroup.rotation.x = 0.24 + Math.sin(lt * 0.4) * 0.06;
      cam.position.set(0, lerp(1.5, 0.9, easeOutCubic(p)), lerp(10.8, 9.4, easeOutCubic(p)));
      cam.lookAt(0, 0.0, 0);
      updateSatellites(globalT);
      updatePackets(globalT, false);
      blit3D(c, actIdx, globalT, false);

      const A = C3.act1;
      drawPillTag(c, A.tag, PAL.fix, '#04121C', 132, -1.2);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', '#38BDF8', 238, 336, 102, false);
      const count = Math.floor(lerp(A.counter_start, A.counter_end, easeOutExpo(clamp(lt / (dur * 0.72)))));
      drawGlassHudCard(c, 64, 1218, 456, 118, A.tower_label, count.toLocaleString() + ' ' + A.counter_prefix, 'rgba(56, 189, 248, 0.78)');
      drawGlassHudCard(c, 560, 1218, 456, 118, A.victim_badge, A.victim_fail, 'rgba(34, 211, 238, 0.78)');
      drawCinemaVignette(c, 0.34);
    } else if (actIdx === 1) {
      // ACT 2: FULL 3D EXPLODED HARDWARE / SUBSEA CABLE CUTAWAY
      globeGroup.visible = false; cutawayGroup.visible = true;
      alertLight.intensity = 0;
      const p = clamp(lt / Math.max(1, dur));
      const ex = easeOutExpo(clamp(lt / 1.4));
      layerOuter.position.x = lerp(0, -1.55, ex);
      steelGroup.position.x = lerp(0, -0.72, ex);
      copperMesh.position.x = lerp(0, 0.14, ex);
      polyMesh.position.x = lerp(0, 0.88, ex);
      fiberGroup.position.x = lerp(0, 1.56, ex);
      fiberPhotons.forEach((fp) => {
        const u = (fp.phase + globalT * 1.15) % 1;
        fp.mesh.position.set(lerp(-1.85, 1.85, u), fp.y, fp.z);
      });
      cutawayGroup.scale.setScalar(0.76);
      cutawayGroup.position.set(0, -0.05, 0);
      cutawayGroup.rotation.y = -0.52 + Math.sin(lt * 0.55) * 0.22;
      cutawayGroup.rotation.x = 0.32 + Math.cos(lt * 0.4) * 0.08;
      cutawayGroup.rotation.z = -0.14;
      cam.position.set(lerp(0.5, -0.25, p), lerp(1.4, 0.85, p), lerp(9.8, 8.6, easeOutCubic(p)));
      cam.lookAt(0, -0.05, 0);
      blit3D(c, actIdx, globalT, false);

      const A = C3.act2;
      drawPillTag(c, A.tag, '#0EA5E9', '#FFFFFF', 132, 1.1);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', '#FFD166', 238, 336, 100, false);

      if (ex > 0.35) {
        c.save(); c.globalAlpha = clamp((ex - 0.35) / 0.4);
        drawCallout(c, 360, 885, 68, 468, A.left_label, A.left_val, '#38BDF8');
        drawCallout(c, 705, 920, W - 408, 468, A.right_label, A.right_val, '#FFD166');
        c.restore();
      }
      drawGlassHudCard(c, 74, 1228, W - 148, 122, A.math_top, A.math_bottom, 'rgba(251, 191, 36, 0.78)');
      drawCinemaVignette(c, 0.36);
    } else if (actIdx === 2) {
      // ACT 3: 3D GLOBAL FRACTURE SHOCKWAVE & SPIRE OUTAGE CASCADE
      globeGroup.visible = true; cutawayGroup.visible = false;
      const p = clamp(lt / Math.max(1, dur));
      alertLight.intensity = 16 + Math.sin(lt * 10) * 6;
      const wave = (lt * 0.9) % 1;
      shockRing.scale.setScalar(1 + wave * 5.2);
      shockMat.opacity = (1 - wave) * 0.85;

      arcMeshes.forEach(({ mat, idx }) => {
        const broken = idx % 2 === 0;
        mat.color.setHex(broken ? 0xff2e54 : 0xf59e0b);
        mat.emissive.setHex(broken ? 0xff1144 : 0xd97706);
        mat.emissiveIntensity = broken ? (1.2 + Math.sin(lt * 14 + idx) * 0.6) : 0.9;
      });
      spires.forEach((s) => {
        const h = lerp(0.05, 1.35, easeOutExpo(clamp((lt - s.idx * 0.14) / 0.8)));
        s.mesh.scale.y = h;
        s.mat.color.setHex(0xff3355);
        s.mat.emissive.setHex(0xff1e42);
      });

      globeGroup.position.set(0, 0.02, 0);
      globeGroup.rotation.y = 0.25 + lt * 0.20;
      globeGroup.rotation.x = 0.26;
      const shake = Math.sin(lt * 34) * 0.028 * (1 - p * 0.5);
      cam.position.set(shake, 1.15 + shake, lerp(9.4, 8.2, easeOutCubic(p)));
      cam.lookAt(0, 0.0, 0);
      updateSatellites(globalT);
      updatePackets(globalT, true);
      blit3D(c, actIdx, globalT, false);

      const A = C3.act3;
      drawPillTag(c, A.tag, PAL.threat, '#FFFFFF', 132, -1.4);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', PAL.threat, 238, 336, 102, false);
      const qCount = Math.floor(lerp(A.queue_start, A.queue_end, easeOutExpo(clamp(lt / (dur * 0.68)))));
      drawGlassHudCard(c, 74, 1210, W - 148, 134, A.queue_label + ' · ' + qCount.toLocaleString() + ' ' + A.queue_unit, A.bottom_punch, 'rgba(255, 46, 84, 0.85)');
      drawCinemaVignette(c, 0.42);
    } else if (actIdx === 3) {
      // ACT 4: TACTILE WARM ALABASTER FORENSIC CATCH RESET (Opaque #c sits above #gl — ZERO opacity toggle!)
      isLight = true;
      const A = C3.act4;
      const bg = c.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#F7F1E5'); bg.addColorStop(1, '#EBE1CE');
      c.fillStyle = bg; c.fillRect(0, 0, W, H);

      c.strokeStyle = 'rgba(17, 24, 39, 0.055)'; c.lineWidth = 1.5;
      for (let x = 60; x < W; x += 60) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
      for (let y = 60; y < H; y += 60) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }

      drawPillTag(c, A.tag, '#111827', '#F7F1E5', 132, 1.3);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#111827', PAL.paperStamp, 238, 336, 102, true);

      const enterP = springOut(clamp(lt / 0.55));
      c.save();
      c.translate(W / 2, 845);
      c.scale(lerp(0.92, 1.0, enterP), lerp(0.92, 1.0, enterP));
      c.shadowColor = 'rgba(15, 23, 42, 0.16)'; c.shadowBlur = 38; c.shadowOffsetY = 18;
      c.fillStyle = '#FFFFFF'; c.strokeStyle = '#1E293B'; c.lineWidth = 3;
      rrect(c, -455, -355, 910, 710, 26); c.fill(); c.stroke();
      c.shadowBlur = 0; c.shadowOffsetY = 0;

      c.fillStyle = '#111827';
      rrect(c, -455, -355, 910, 82, 24); c.fill();
      c.fillStyle = '#FDE68A'; fitMono(c, A.invoice_header, 24, 820, 16);
      c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(A.invoice_header, -418, -314);

      const barP = easeOutExpo(clamp((lt - 0.35) / 1.4));
      c.fillStyle = '#0F172A'; fitMono(c, A.naive_quote, 27, 820, 18);
      c.fillText(A.naive_quote, -418, -212);

      // Bar 1 (Baseline — crisp dark text on light track right beside fill so 100% legible!)
      const b1w = Math.max(84, 836 * 0.24 * barP);
      c.fillStyle = '#E2E8F0'; rrect(c, -418, -152, 836, 76, 14); c.fill();
      c.fillStyle = '#0F172A'; rrect(c, -418, -152, b1w, 76, 14); c.fill();
      c.fillStyle = '#0F172A'; fitMono(c, A.row1_k + ': ' + A.row1_v, 24, 540, 16);
      c.fillText(A.row1_k + ': ' + A.row1_v, -418 + b1w + 22, -114);

      // Bar 2 (Failure Impact)
      c.fillStyle = '#FEE2E2'; rrect(c, -418, -42, 836, 92, 14); c.fill();
      c.fillStyle = PAL.paperStamp; rrect(c, -418, -42, Math.max(120, 836 * 0.96 * barP), 92, 14); c.fill();
      c.fillStyle = '#FFFFFF'; fitMono(c, A.bill_label + ': ' + Math.floor(lerp(A.bill_start, A.bill_end, barP)).toLocaleString() + A.bill_unit, 28, 780, 18);
      c.fillText(A.bill_label + ': ' + Math.floor(lerp(A.bill_start, A.bill_end, barP)).toLocaleString() + A.bill_unit, -396, 4);

      const boxes = [
        [A.row3_k, A.row3_v],
        [A.row4_k, A.row4_v],
      ];
      boxes.forEach(([k, v], i) => {
        const bx = -418 + i * 432;
        c.fillStyle = '#F8FAFC'; c.strokeStyle = '#CBD5E1'; c.lineWidth = 2;
        rrect(c, bx, 88, 404, 108, 16); c.fill(); c.stroke();
        c.fillStyle = '#64748B'; fitMono(c, k.toUpperCase(), 19, 360, 14);
        c.fillText(k.toUpperCase(), bx + 22, 122);
        c.fillStyle = '#0F172A'; fitMono(c, v, 32, 360, 20);
        c.fillText(v, bx + 22, 164);
      });

      const stampP = springOut(clamp((lt - dur * 0.42) / 0.35));
      if (stampP > 0.02) {
        c.save();
        c.translate(0, 258);
        c.rotate(-0.07);
        c.scale(lerp(1.9, 1.0, stampP), lerp(1.9, 1.0, stampP));
        c.globalAlpha = clamp(stampP * 1.4);
        c.strokeStyle = PAL.paperStamp; c.lineWidth = 7;
        c.fillStyle = 'rgba(220, 38, 38, 0.10)';
        rrect(c, -350, -44, 700, 88, 14); c.fill(); c.stroke();
        c.fillStyle = PAL.paperStamp; fitMono(c, A.stamp_a, 34, 650, 22);
        c.textAlign = 'center';
        c.fillText(A.stamp_a, 0, 2);
        c.restore();
      }
      c.restore();
    } else if (actIdx === 4) {
      // ACT 5: 3D EMERALD RESILIENT MULTI-PATH CONSTELLATION
      globeGroup.visible = true; cutawayGroup.visible = false;
      alertLight.intensity = 0; shockMat.opacity = 0;
      const p = clamp(lt / Math.max(1, dur));
      arcMeshes.forEach(({ mat, idx }) => {
        mat.color.setHex(idx % 2 === 0 ? 0x10b981 : 0x22d3ee);
        mat.emissive.setHex(idx % 2 === 0 ? 0x059669 : 0x0891b2);
        mat.emissiveIntensity = 1.65;
      });
      spires.forEach((s) => {
        s.mesh.scale.y = lerp(0.15, 0.72, easeOutExpo(clamp(lt / 1.1)));
        s.mat.color.setHex(0x10b981);
        s.mat.emissive.setHex(0x059669);
      });
      globeGroup.position.set(0, 0.15, 0);
      globeGroup.rotation.y = 1.2 + lt * 0.28;
      globeGroup.rotation.x = 0.18;
      cam.position.set(0, lerp(1.0, 1.45, p), lerp(9.2, 10.2, easeOutCubic(p)));
      cam.lookAt(0, -0.1, 0);
      updateSatellites(globalT);
      updatePackets(globalT, false);
      blit3D(c, actIdx, globalT, false);

      const A = C3.act5;
      drawPillTag(c, A.tag, PAL.fix, '#04121C', 132, -1.1);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', PAL.fix, 238, 336, 98, false);

      const stepW = 224, gap = 16, sx0 = (W - (stepW * 4 + gap * 3)) / 2;
      A.steps.forEach((st, i) => {
        const sp = springOut(clamp((lt - 0.25 - i * 0.22) / 0.4));
        const bx = sx0 + i * (stepW + gap);
        c.save(); c.globalAlpha = clamp(sp);
        c.fillStyle = 'rgba(5, 22, 30, 0.88)';
        c.strokeStyle = 'rgba(16, 185, 129, 0.82)'; c.lineWidth = 2.2;
        rrect(c, bx, 1138, stepW, 102, 16); c.fill(); c.stroke();
        c.fillStyle = '#34D399'; fitMono(c, st.lbl, 19, stepW - 22, 13);
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(st.lbl, bx + stepW / 2, 1170);
        c.fillStyle = '#FFFFFF'; fitMono(c, st.val, 26, stepW - 22, 16);
        c.fillText(st.val, bx + stepW / 2, 1208);
        c.restore();
      });
      drawGlassHudCard(c, 74, 1262, W - 148, 108, A.result_sub, A.result_big, 'rgba(16, 185, 129, 0.85)');
      drawCinemaVignette(c, 0.34);
    } else {
      // ACT 6: CINEMATIC ORBITING 3D CLOSER + DEBATE PILL
      globeGroup.visible = true; cutawayGroup.visible = false;
      alertLight.intensity = 0; shockMat.opacity = 0;
      globeGroup.position.set(0, -1.95, -0.5);
      globeGroup.rotation.y = 2.1 + lt * 0.22;
      cam.position.set(0, 0.8, 9.2);
      cam.lookAt(0, -0.65, 0);
      updateSatellites(globalT);
      updatePackets(globalT, false);
      blit3D(c, actIdx, globalT, false);

      const g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, 'rgba(5, 9, 18, 0.88)');
      g.addColorStop(0.55, 'rgba(5, 9, 18, 0.52)');
      g.addColorStop(1, 'rgba(5, 9, 18, 0.22)');
      c.fillStyle = g; c.fillRect(0, 0, W, H);

      const A = C3.act6;
      const p = springOut(clamp(lt / 0.55));
      c.save(); c.globalAlpha = clamp(p);
      drawPunchHeadline(c, A.line1, A.line2, '#FFFFFF', '#38BDF8', 460, 568, 112, false);
      drawPunchHeadline(c, A.line3, '', '#FDE68A', '#FDE68A', 678, 760, 108, false);

      c.fillStyle = 'rgba(16, 185, 129, 0.20)';
      c.strokeStyle = '#34D399'; c.lineWidth = 3;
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
