// Olven Tech 18.0 — Engine #4: Kurzgesagt (20M) x Veritasium (64M) Vibrant Scale, Cosmos & Physics Simulator
// Electric deep-indigo cosmic world with luminous geometric spheres, logarithmic scale zoom,
// interactive 64-particle physics collision chamber, bright electric sky-cyan Kurzgesagt contrast cut,
// and radiant solar-gold orbital harmony.

export function createKurzgesagtCosmosEngine({ W, H, C3, PAL, helpers }) {
  const { clamp, lerp, easeOutCubic, easeOutExpo, springOut, rrect, fitMono, drawPillTag, drawPunchHeadline, drawCinemaVignette } = helpers;

  const stars = [];
  for (let i = 0; i < 120; i++) {
    stars.push({
      x: (i * 193 + 47) % W,
      y: (i * 317 + 83) % H,
      r: 1.5 + (i % 4) * 1.1,
      ph: i * 0.7,
      col: i % 5 === 0 ? '#67E8F9' : (i % 7 === 0 ? '#FDE047' : '#FFFFFF'),
    });
  }

  const particles = [];
  for (let i = 0; i < 56; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const spd = 160 + (i % 7) * 48;
    particles.push({
      x0: 140 + ((i * 137) % 800),
      y0: 520 + ((i * 97) % 520),
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      r: 11 + (i % 4) * 5,
      col: ['#22D3EE', '#F43F5E', '#FBBF24', '#A855F7', '#34D399'][i % 5],
    });
  }

  function drawCosmosBg(c, globalT, glowCol) {
    const bg = c.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#0D0A2E');
    bg.addColorStop(0.55, '#130D3E');
    bg.addColorStop(1, '#08102B');
    c.fillStyle = bg; c.fillRect(0, 0, W, H);

    const aura = c.createRadialGradient(W / 2, 840, 40, W / 2, 840, 620);
    aura.addColorStop(0, glowCol);
    aura.addColorStop(1, 'rgba(13, 10, 46, 0)');
    c.fillStyle = aura; c.fillRect(0, 0, W, H);

    stars.forEach((s) => {
      const a = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(globalT * 2.8 + s.ph));
      c.save(); c.globalAlpha = a; c.fillStyle = s.col;
      c.beginPath(); c.arc(s.x, s.y, s.r, 0, Math.PI * 2); c.fill();
      c.restore();
    });
  }

  function drawShadedOrb(c, x, y, r, colInner, colMid, colOuter, rimCol) {
    c.save();
    c.shadowColor = rimCol; c.shadowBlur = 38;
    const g = c.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.08, x, y, r);
    g.addColorStop(0, colInner); g.addColorStop(0.55, colMid); g.addColorStop(1, colOuter);
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.shadowBlur = 0;
    // Crisp Kurzgesagt specular arc highlight
    c.strokeStyle = 'rgba(255, 255, 255, 0.42)'; c.lineWidth = Math.max(3, r * 0.045); c.lineCap = 'round';
    c.beginPath(); c.arc(x, y, r * 0.84, -Math.PI * 0.82, -Math.PI * 0.48); c.stroke();
    c.restore();
  }

  function drawPopPill(c, x, y, w, h, topText, botText, borderCol) {
    c.save();
    c.fillStyle = 'rgba(13, 12, 42, 0.84)';
    c.strokeStyle = borderCol; c.lineWidth = 3;
    rrect(c, x, y, w, h, 24); c.fill(); c.stroke();
    c.fillStyle = borderCol; fitMono(c, topText, 21, w - 40, 14);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(topText, x + w / 2, y + 34);
    c.fillStyle = '#FFFFFF'; fitMono(c, botText, 34, w - 40, 20);
    c.fillText(botText, x + w / 2, y + h - 36);
    c.restore();
  }

  function renderAct(actIdx, c, lt, dur, globalT) {
    let isLight = false;
    c.clearRect(0, 0, W, H);

    if (actIdx === 0) {
      // ACT 1: VIBRANT COSMIC PARADOX HERO ORBS + ORBITING SATELLITE RINGS
      drawCosmosBg(c, globalT, 'rgba(251, 191, 36, 0.30)');
      const A = C3.act1;
      drawPillTag(c, A.tag, '#FBBF24', '#0D0A2E', 132, -1.2);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', '#22D3EE', 238, 336, 102, false);

      const cx = W / 2, cy = 835;
      // Glowing concentric orbital tracks
      [255, 345, 430].forEach((rad, i) => {
        c.save();
        c.strokeStyle = i === 1 ? 'rgba(34, 211, 238, 0.36)' : 'rgba(251, 191, 36, 0.24)';
        c.lineWidth = 3; c.setLineDash([12, 12]);
        c.beginPath(); c.ellipse(cx, cy, rad, rad * 0.42, (i - 1) * 0.35 + lt * 0.08, 0, Math.PI * 2); c.stroke();
        c.restore();
      });

      // Central Luminous Hero Orb pulsing gently
      const rMain = 185 + Math.sin(lt * 3.5) * 8;
      drawShadedOrb(c, cx, cy, rMain, '#FEF08A', '#F97316', '#9A3412', '#FBBF24');

      // 8 Vibrant Orbiting Quantum / Chaos Nodes
      for (let i = 0; i < 8; i++) {
        const ang = lt * (0.9 + (i % 3) * 0.3) + (i / 8) * Math.PI * 2;
        const rx = 310 + (i % 2) * 88;
        const ox = cx + Math.cos(ang) * rx;
        const oy = cy + Math.sin(ang) * rx * 0.46;
        const cols = i % 2 === 0 ? ['#A5F3FC', '#06B6D4', '#0E7490', '#22D3EE'] : ['#FBCFE8', '#F43F5E', '#881337', '#FB7185'];
        drawShadedOrb(c, ox, oy, 26 + (i % 3) * 7, cols[0], cols[1], cols[2], cols[3]);
      }

      const count = Math.floor(lerp(A.counter_start, A.counter_end, easeOutExpo(clamp(lt / (dur * 0.72)))));
      drawPopPill(c, 74, 1214, 446, 120, A.tower_label, count.toLocaleString() + ' ' + A.counter_prefix, '#FBBF24');
      drawPopPill(c, 560, 1214, 446, 120, A.victim_badge, A.victim_fail, '#22D3EE');
      drawCinemaVignette(c, 0.28);
    } else if (actIdx === 1) {
      // ACT 2: LOGARITHMIC SCALE COMPARISON (KURZGESAGT "SIZE" STYLE!)
      drawCosmosBg(c, globalT, 'rgba(34, 211, 238, 0.28)');
      const A = C3.act2;
      drawPillTag(c, A.tag, '#22D3EE', '#0D0A2E', 132, 1.1);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', '#FDE047', 238, 336, 100, false);

      const zp = easeOutExpo(clamp(lt / (dur * 0.78)));
      // Left small baseline orb vs Right giant expanding exponential orb
      const leftR = lerp(74, 42, zp);
      const rightR = lerp(82, 275, zp);
      drawShadedOrb(c, 240, 825, leftR, '#CFFAFE', '#06B6D4', '#155E75', '#22D3EE');
      drawShadedOrb(c, 705, 825, rightR, '#FECDD3', '#F43F5E', '#881337', '#FB7185');

      // Animated Light-Beam Scale Ruler linking both orbs
      c.save();
      c.strokeStyle = '#FDE047'; c.lineWidth = 4; c.setLineDash([10, 8]);
      c.beginPath(); c.moveTo(240 + leftR + 18, 825); c.lineTo(705 - rightR - 18, 825); c.stroke();
      c.setLineDash([]);
      c.fillStyle = '#FFFFFF'; fitMono(c, A.left_label, 21, 300, 15);
      c.textAlign = 'center'; c.fillText(A.left_label, 240, 960);
      c.fillStyle = '#67E8F9'; fitMono(c, A.left_val, 30, 300, 19);
      c.fillText(A.left_val, 240, 1002);

      c.fillStyle = '#FFFFFF'; fitMono(c, A.right_label, 22, 420, 15);
      c.fillText(A.right_label, 705, 1138);
      c.fillStyle = '#FDA4AF'; fitMono(c, A.right_val, 32, 420, 20);
      c.fillText(A.right_val, 705, 1178);
      c.restore();

      drawPopPill(c, 74, 1228, W - 148, 120, A.math_top, A.math_bottom, '#FDE047');
      drawCinemaVignette(c, 0.28);
    } else if (actIdx === 2) {
      // ACT 3: INTERACTIVE 56-PARTICLE PHYSICS COLLISION CHAMBER
      drawCosmosBg(c, globalT, 'rgba(244, 63, 94, 0.28)');
      const A = C3.act3;
      drawPillTag(c, A.tag, '#F43F5E', '#FFFFFF', 132, -1.4);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', '#FB7185', 238, 336, 102, false);

      // Rounded Neon Lab Chamber
      const bx = 86, by = 458, bw = W - 172, bh = 665;
      c.save();
      c.fillStyle = 'rgba(10, 8, 34, 0.78)';
      c.strokeStyle = '#F43F5E'; c.lineWidth = 4;
      rrect(c, bx, by, bw, bh, 34); c.fill(); c.stroke();

      // Bounce all 56 glowing particles inside chamber boundaries deterministically
      particles.forEach((pt, i) => {
        const spanX = bw - pt.r * 2 - 20;
        const spanY = bh - pt.r * 2 - 20;
        const rawX = Math.abs((pt.x0 - bx + pt.vx * lt) % (spanX * 2));
        const rawY = Math.abs((pt.y0 - by + pt.vy * lt) % (spanY * 2));
        const px = bx + 10 + pt.r + (rawX > spanX ? spanX * 2 - rawX : rawX);
        const py = by + 10 + pt.r + (rawY > spanY ? spanY * 2 - rawY : rawY);
        c.fillStyle = pt.col;
        c.shadowColor = pt.col; c.shadowBlur = 16;
        c.beginPath(); c.arc(px, py, pt.r, 0, Math.PI * 2); c.fill();
        if (i % 6 === 0) {
          c.shadowBlur = 0;
          c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 2;
          c.beginPath(); c.arc(px, py, pt.r + 7, 0, Math.PI * 2); c.stroke();
        }
      });
      c.shadowBlur = 0;
      c.restore();

      const qCount = Math.floor(lerp(A.queue_start, A.queue_end, easeOutExpo(clamp(lt / (dur * 0.72)))));
      drawPopPill(c, 74, 1185, W - 148, 152, A.queue_label + ' · ' + qCount.toLocaleString() + ' ' + A.queue_unit, A.bottom_punch, '#FB7185');
      drawCinemaVignette(c, 0.30);
    } else if (actIdx === 3) {
      // ACT 4: BRIGHT ELECTRIC KURZGESAGT SKY-CYAN SCIENCE STUDIO CUT
      isLight = true;
      const A = C3.act4;
      const bg = c.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, '#67E8F9');
      bg.addColorStop(0.55, '#A5F3FC');
      bg.addColorStop(1, '#ECFEFF');
      c.fillStyle = bg; c.fillRect(0, 0, W, H);

      drawPillTag(c, A.tag, '#0F172A', '#67E8F9', 132, 1.3);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#0F172A', '#E11D48', 238, 336, 102, true);

      // Bold Geometric Exponential Curve Card
      const enterP = springOut(clamp(lt / 0.52));
      c.save();
      c.translate(W / 2, 860);
      c.scale(lerp(0.92, 1.0, enterP), lerp(0.92, 1.0, enterP));
      c.fillStyle = '#FFFFFF'; c.strokeStyle = '#0F172A'; c.lineWidth = 4;
      rrect(c, -448, -360, 896, 720, 32); c.fill(); c.stroke();

      c.fillStyle = '#0F172A'; fitMono(c, A.naive_quote, 27, 810, 18);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(A.naive_quote, 0, -288);

      // Glowing Coral Exponential Explosion Curve
      const prog = easeOutCubic(clamp((lt - 0.2) / 1.35));
      c.fillStyle = '#F0F9FF'; rrect(c, -395, -225, 790, 360, 20); c.fill();
      c.strokeStyle = '#E11D48'; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        if (u > prog) break;
        const px = lerp(-365, 365, u);
        const py = lerp(105, -185, Math.pow(u, 3.1));
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.stroke();

      // Big Geometric Impact Pill
      const sp = springOut(clamp((lt - dur * 0.42) / 0.36));
      if (sp > 0.02) {
        c.save(); c.translate(0, 238); c.rotate(-0.04);
        c.scale(lerp(1.7, 1.0, sp), lerp(1.7, 1.0, sp));
        c.fillStyle = '#E11D48';
        rrect(c, -370, -48, 740, 96, 22); c.fill();
        c.fillStyle = '#FFFFFF'; fitMono(c, A.stamp_a, 34, 680, 22);
        c.fillText(A.stamp_a, 0, 2);
        c.restore();
      }
      c.restore();
    } else if (actIdx === 4) {
      // ACT 5: RADIANT SOLAR-GOLD & EMERALD HARMONIC LATTICE
      drawCosmosBg(c, globalT, 'rgba(52, 211, 153, 0.32)');
      const A = C3.act5;
      drawPillTag(c, A.tag, '#34D399', '#0D0A2E', 132, -1.1);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', '#34D399', 238, 336, 98, false);

      const cx = W / 2, cy = 775;
      drawShadedOrb(c, cx, cy, 128, '#D1FAE5', '#10B981', '#065F46', '#34D399');
      const lockP = easeOutExpo(clamp(lt / 1.25));
      for (let ring = 1; ring <= 3; ring++) {
        const rr = ring * 104;
        c.strokeStyle = ring === 2 ? 'rgba(253, 224, 71, 0.55)' : 'rgba(52, 211, 153, 0.45)';
        c.lineWidth = 3.5;
        c.beginPath(); c.arc(cx, cy, rr, 0, Math.PI * 2); c.stroke();
        const cnt = ring * 6;
        for (let k = 0; k < cnt; k++) {
          const a = (k / cnt) * Math.PI * 2 + globalT * (0.45 / ring) * (ring % 2 === 0 ? -1 : 1);
          const ox = cx + Math.cos(a) * rr * lockP;
          const oy = cy + Math.sin(a) * rr * lockP;
          c.fillStyle = ring === 2 ? '#FDE047' : '#34D399';
          c.beginPath(); c.arc(ox, oy, 11, 0, Math.PI * 2); c.fill();
        }
      }

      const stepW = 224, gap = 16, sx0 = (W - (stepW * 4 + gap * 3)) / 2;
      A.steps.forEach((st, i) => {
        const sp = springOut(clamp((lt - 0.25 - i * 0.2) / 0.4));
        const bx = sx0 + i * (stepW + gap);
        c.save(); c.globalAlpha = clamp(sp);
        c.fillStyle = 'rgba(13, 12, 42, 0.88)';
        c.strokeStyle = '#34D399'; c.lineWidth = 2.6;
        rrect(c, bx, 1132, stepW, 102, 18); c.fill(); c.stroke();
        c.fillStyle = '#34D399'; fitMono(c, st.lbl, 19, stepW - 22, 14);
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(st.lbl, bx + stepW / 2, 1164);
        c.fillStyle = '#FFFFFF'; fitMono(c, st.val, 26, stepW - 22, 16);
        c.fillText(st.val, bx + stepW / 2, 1202);
        c.restore();
      });
      drawPopPill(c, 74, 1256, W - 148, 112, A.result_sub, A.result_big, '#34D399');
      drawCinemaVignette(c, 0.28);
    } else {
      // ACT 6: PLANETARY HORIZON + KURZGESAGT POP VERDICT
      drawCosmosBg(c, globalT, 'rgba(34, 211, 238, 0.34)');
      drawShadedOrb(c, W / 2, H + 340, 740, '#67E8F9', '#0284C7', '#0F172A', '#38BDF8');

      const A = C3.act6;
      drawPunchHeadline(c, A.line1, A.line2, '#FFFFFF', '#FDE047', 470, 578, 112, false);
      drawPunchHeadline(c, A.line3, '', '#67E8F9', '#67E8F9', 688, 770, 108, false);
      c.save();
      c.fillStyle = 'rgba(34, 211, 238, 0.22)'; c.strokeStyle = '#67E8F9'; c.lineWidth = 3.2;
      rrect(c, 92, 825, W - 184, 96, 48); c.fill(); c.stroke();
      c.fillStyle = '#FFFFFF'; fitMono(c, A.question_pill, 30, W - 240, 18);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(A.question_pill, W / 2, 873);
      c.restore();
    }
    return isLight;
  }

  return { renderAct };
}
