// Olven Tech 18.0 — Engine #3: Fern x Lemmino Investigative Forensic Documentary Cinema
// Moody matte slate/charcoal evidence studio with overhead volumetric amber spotlight cone,
// subtle film grain, live forensic timeline scrubber, classified redacted dossier with sweeping
// highlighter marker, perspective 3D wireframe collapse, split-evidence autopsy, and CAD blueprint lock.

export function createFernForensicEngine({ W, H, C3, PAL, helpers }) {
  const { clamp, lerp, easeOutCubic, easeOutExpo, springOut, rrect, fitMono, drawPillTag, drawPunchHeadline, drawCinemaVignette } = helpers;

  // Deterministic film grain dots cached once for zero frame overhead
  const grainPts = [];
  for (let i = 0; i < 180; i++) {
    grainPts.push({
      x: ((i * 397) % W),
      y: ((i * 613) % H),
      a: 0.03 + (i % 5) * 0.014,
      r: 1 + (i % 2),
    });
  }

  function drawForensicBg(c, spotCol, globalT, timelineP) {
    c.fillStyle = '#090B0E';
    c.fillRect(0, 0, W, H);

    // Overhead Volumetric Spotlight Cone
    const g = c.createRadialGradient(W / 2, 120, 40, W / 2, 860, 1220);
    g.addColorStop(0, spotCol);
    g.addColorStop(0.55, 'rgba(18, 22, 29, 0.35)');
    g.addColorStop(1, 'rgba(6, 7, 10, 0.96)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);

    // Subtle dark tactical millimeter blueprint lines
    c.strokeStyle = 'rgba(255, 255, 255, 0.035)'; c.lineWidth = 1;
    for (let x = 90; x < W; x += 90) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (let y = 90; y < H; y += 90) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }

    // Animated Film Grain Flicker
    const offX = Math.floor(globalT * 24 * 73) % 120;
    const offY = Math.floor(globalT * 24 * 41) % 120;
    c.fillStyle = 'rgba(255, 245, 220, 0.06)';
    for (let i = 0; i < grainPts.length; i++) {
      const gp = grainPts[i];
      c.fillRect((gp.x + offX) % W, (gp.y + offY) % H, gp.r, gp.r);
    }

    // Live Forensic Timeline Scrubber (Pinned below header)
    const ty = 408;
    c.save();
    c.strokeStyle = 'rgba(251, 191, 36, 0.25)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(74, ty); c.lineTo(W - 74, ty); c.stroke();
    c.strokeStyle = '#F59E0B'; c.lineWidth = 4;
    const curX = lerp(74, W - 74, clamp(timelineP));
    c.beginPath(); c.moveTo(74, ty); c.lineTo(curX, ty); c.stroke();
    for (let k = 0; k <= 10; k++) {
      const tx = lerp(74, W - 74, k / 10);
      c.strokeStyle = tx <= curX ? '#FBBF24' : 'rgba(255,255,255,0.22)';
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(tx, ty - 9); c.lineTo(tx, ty + 9); c.stroke();
    }
    c.fillStyle = '#FBBF24'; c.beginPath(); c.arc(curX, ty, 7.5, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#94A3B8'; fitMono(c, 'CASE LOG · T+' + String(Math.floor(timelineP * 45)).padStart(2, '0') + ':00', 18, 280, 14);
    c.textAlign = 'right'; c.fillText('CASE LOG · T+' + String(Math.floor(timelineP * 45)).padStart(2, '0') + ':00', W - 74, ty - 20);
    c.restore();
  }

  function renderAct(actIdx, c, lt, dur, globalT) {
    let isLight = false;
    c.clearRect(0, 0, W, H);
    const overallP = clamp((actIdx + clamp(lt / Math.max(1, dur))) / 6);

    if (actIdx === 0) {
      // ACT 1: CLASSIFIED EVIDENCE BOARD + LIVE CRASH LOSS TICKER
      drawForensicBg(c, 'rgba(245, 158, 11, 0.20)', globalT, overallP);
      const A = C3.act1;
      drawPillTag(c, A.tag, '#F59E0B', '#090B0E', 132, -1.0);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#F8FAFC', '#F59E0B', 238, 334, 100, false);

      // Evidence Pinboard Card
      const enterP = springOut(clamp(lt / 0.55));
      c.save();
      c.translate(W / 2, 845);
      c.rotate(-0.025);
      c.scale(lerp(0.92, 1.0, enterP), lerp(0.92, 1.0, enterP));
      c.fillStyle = '#141820'; c.strokeStyle = 'rgba(245, 158, 11, 0.55)'; c.lineWidth = 2.8;
      rrect(c, -445, -340, 890, 680, 22); c.fill(); c.stroke();

      // Top Evidence Tape Strip
      c.fillStyle = '#F59E0B';
      c.fillRect(-130, -356, 260, 32);
      c.fillStyle = '#090B0E'; fitMono(c, 'INCIDENT FILE #' + String(C3.topic_id || 3).padStart(3, '0'), 18, 240, 14);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText('INCIDENT FILE #' + String(C3.topic_id || 3).padStart(3, '0'), 0, -340);

      // Live Escalating Crash Ticker
      const tick = Math.floor(lerp(A.counter_start, A.counter_end, easeOutExpo(clamp(lt / (dur * 0.72)))));
      c.fillStyle = '#94A3B8'; fitMono(c, A.tower_label + ' · LIVE TELEMETRY', 22, 800, 16);
      c.fillText(A.tower_label + ' · LIVE TELEMETRY', 0, -228);

      c.fillStyle = '#FF3355';
      c.shadowColor = 'rgba(255, 51, 85, 0.55)'; c.shadowBlur = 28;
      fitMono(c, tick.toLocaleString() + ' ' + A.counter_prefix, 82, 810, 44);
      c.fillText(tick.toLocaleString() + ' ' + A.counter_prefix, 0, -135);
      c.shadowBlur = 0;

      // Animated Red Crash Telemetry Line Graph
      const gx0 = -390, gx1 = 390, gy0 = -10, gy1 = 200;
      c.fillStyle = '#0B0E14'; c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 2;
      rrect(c, gx0, gy0, gx1 - gx0, gy1 - gy0, 14); c.fill(); c.stroke();
      const prog = easeOutCubic(clamp(lt / (dur * 0.85)));
      c.strokeStyle = '#FF3355'; c.lineWidth = 5;
      c.beginPath();
      const steps = 42;
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        if (u > prog) break;
        const px = lerp(gx0 + 24, gx1 - 24, u);
        const drop = u < 0.32 ? Math.sin(u * 30) * 6 : Math.pow((u - 0.32) / 0.68, 1.8) * 140;
        const py = gy0 + 36 + drop;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.stroke();

      // Bottom Critical Tag
      c.fillStyle = 'rgba(255, 51, 85, 0.16)'; c.strokeStyle = '#FF3355'; c.lineWidth = 2.4;
      rrect(c, -390, 224, 780, 78, 14); c.fill(); c.stroke();
      c.fillStyle = '#FFFFFF'; fitMono(c, A.victim_badge + ': ' + A.victim_fail, 26, 730, 18);
      c.fillText(A.victim_badge + ': ' + A.victim_fail, 0, 263);
      c.restore();
      drawCinemaVignette(c, 0.42);
    } else if (actIdx === 1) {
      // ACT 2: REDACTED CLASSIFIED DOSSIER WITH SWEEPING AMBER HIGHLIGHTER
      drawForensicBg(c, 'rgba(245, 158, 11, 0.16)', globalT, overallP);
      const A = C3.act2;
      drawPillTag(c, A.tag, '#F59E0B', '#090B0E', 132, 1.1);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', '#FBBF24', 238, 334, 98, false);

      // Tactile Aged Manila/Cream Classified Document
      const enterP = springOut(clamp(lt / 0.5));
      c.save();
      c.translate(W / 2, 868);
      c.scale(lerp(0.94, 1.0, enterP), lerp(0.94, 1.0, enterP));
      c.fillStyle = '#EDE4D3'; c.strokeStyle = '#27272A'; c.lineWidth = 3;
      rrect(c, -440, -370, 880, 740, 18); c.fill(); c.stroke();

      // Typewriter Header
      c.fillStyle = '#18181B'; fitMono(c, 'POST-MORTEM EXHIBIT A // ROOT CAUSE', 22, 790, 16);
      c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText('POST-MORTEM EXHIBIT A // ROOT CAUSE', -390, -315);
      c.strokeStyle = '#71717A'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-390, -284); c.lineTo(390, -284); c.stroke();

      // Redacted black bars + Highlighted key facts
      const hl1 = easeOutCubic(clamp((lt - 0.3) / 0.8));
      const hl2 = easeOutCubic(clamp((lt - 1.2) / 0.9));
      const rows = [
        { y: -222, lbl: A.left_label, val: A.left_val, hl: hl1, col: '#FDE047' },
        { y: -88, lbl: A.right_label, val: A.right_val, hl: hl2, col: '#FCA5A5' },
      ];
      rows.forEach((rw) => {
        c.fillStyle = '#52525B'; fitMono(c, rw.lbl, 21, 760, 15);
        c.fillText(rw.lbl, -390, rw.y - 34);
        // Animated highlighter stroke underneath text
        c.fillStyle = rw.col;
        c.fillRect(-396, rw.y - 12, 780 * rw.hl, 54);
        c.fillStyle = '#111827'; fitMono(c, rw.val, 36, 760, 22);
        c.fillText(rw.val, -386, rw.y + 15);
      });

      // Redacted lines for authentic Lemmino/Fern dossier mood
      [34, 84, 134].forEach((ry, i) => {
        c.fillStyle = '#27272A';
        c.fillRect(-390, ry, 240 + (i % 2) * 140, 26);
        c.fillRect(-100 + i * 50, ry, 420 - i * 60, 26);
      });

      // Bottom Equation Callout Strip
      c.fillStyle = '#111827';
      rrect(c, -396, 196, 792, 134, 14); c.fill();
      c.fillStyle = '#CBD5E1'; fitMono(c, A.math_top, 23, 740, 16);
      c.textAlign = 'center';
      c.fillText(A.math_top, 0, 238);
      c.fillStyle = '#FBBF24'; fitMono(c, A.math_bottom, 32, 740, 20);
      c.fillText(A.math_bottom, 0, 290);
      c.restore();
      drawCinemaVignette(c, 0.42);
    } else if (actIdx === 2) {
      // ACT 3: 3D PERSPECTIVE WIREFRAME SYSTEM COLLAPSE + LIVE CASCADE LOG
      drawForensicBg(c, 'rgba(239, 68, 68, 0.24)', globalT, overallP);
      const A = C3.act3;
      drawPillTag(c, A.tag, PAL.threat, '#FFFFFF', 132, -1.3);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', PAL.threat, 238, 334, 100, false);

      // 3D Perspective Wireframe Server / Subsystem Towers rotating smoothly
      const cx = W / 2, cy = 775;
      const rot = lt * 0.42;
      function proj(x, y, z) {
        const rx = x * Math.cos(rot) - z * Math.sin(rot);
        const rz = x * Math.sin(rot) + z * Math.cos(rot) + 5.1;
        const sc = 880 / Math.max(2, rz);
        return [cx + rx * sc, cy - y * sc];
      }

      // Perspective tactical floor grid
      c.save();
      c.strokeStyle = 'rgba(245, 158, 11, 0.18)'; c.lineWidth = 1.5;
      for (let g = -2.4; g <= 2.41; g += 0.8) {
        const p1 = proj(g, -0.82, -2.0), p2 = proj(g, -0.82, 2.0);
        c.beginPath(); c.moveTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.stroke();
        const p3 = proj(-2.4, -0.82, g * 0.8), p4 = proj(2.4, -0.82, g * 0.8);
        c.beginPath(); c.moveTo(p3[0], p3[1]); c.lineTo(p4[0], p4[1]); c.stroke();
      }

      // Draw 8 glowing wireframe towers + pulsing internal load bars + fault beams
      const gridPos = [[-1.65, -0.95], [-0.55, -0.95], [0.55, -0.95], [1.65, -0.95], [-1.65, 0.95], [-0.55, 0.95], [0.55, 0.95], [1.65, 0.95]];
      const topCenters = [];
      gridPos.forEach(([gx, gz], idx) => {
        const infected = lt > idx * 0.28 || idx === 7;
        const h = infected ? (1.65 + Math.sin(lt * 10 + idx) * 0.18) : 1.05;
        const col = infected ? '#FF3355' : '#38BDF8';
        c.strokeStyle = col; c.lineWidth = infected ? 3.5 : 2.2;
        const w = 0.38;
        const pts = [
          proj(gx - w, -0.82, gz - w), proj(gx + w, -0.82, gz - w), proj(gx + w, -0.82, gz + w), proj(gx - w, -0.82, gz + w),
          proj(gx - w, -0.82 + h, gz - w), proj(gx + w, -0.82 + h, gz - w), proj(gx + w, -0.82 + h, gz + w), proj(gx - w, -0.82 + h, gz + w),
        ];
        c.fillStyle = infected ? 'rgba(255, 51, 85, 0.14)' : 'rgba(56, 189, 248, 0.10)';
        c.beginPath(); c.moveTo(pts[4][0], pts[4][1]); c.lineTo(pts[5][0], pts[5][1]); c.lineTo(pts[6][0], pts[6][1]); c.lineTo(pts[7][0], pts[7][1]); c.closePath(); c.fill();
        c.beginPath();
        for (let k = 0; k < 4; k++) {
          const nk = (k + 1) % 4;
          c.moveTo(pts[k][0], pts[k][1]); c.lineTo(pts[nk][0], pts[nk][1]);
          c.moveTo(pts[k + 4][0], pts[k + 4][1]); c.lineTo(pts[nk + 4][0], pts[nk + 4][1]);
          c.moveTo(pts[k][0], pts[k][1]); c.lineTo(pts[k + 4][0], pts[k + 4][1]);
        }
        c.stroke();
        topCenters.push(proj(gx, -0.82 + h, gz));
      });
      // Crimson cascade fault beams radiating from rogue server #8
      c.strokeStyle = 'rgba(255, 51, 85, 0.65)'; c.lineWidth = 2.4; c.setLineDash([8, 6]);
      for (let i = 0; i < 7; i++) {
        c.beginPath(); c.moveTo(topCenters[7][0], topCenters[7][1]); c.lineTo(topCenters[i][0], topCenters[i][1]); c.stroke();
      }
      c.setLineDash([]);
      c.restore();

      // Cascading Telemetry Strip
      const qVal = Math.floor(lerp(A.queue_start, A.queue_end, easeOutExpo(clamp(lt / (dur * 0.72)))));
      c.save();
      c.fillStyle = 'rgba(20, 10, 14, 0.88)'; c.strokeStyle = '#FF3355'; c.lineWidth = 2.6;
      rrect(c, 72, 1062, W - 144, 272, 20); c.fill(); c.stroke();
      c.fillStyle = '#FF6B81'; fitMono(c, A.queue_label + ' · ' + qVal.toLocaleString() + ' ' + A.queue_unit, 25, W - 200, 17);
      c.textAlign = 'left'; c.textBaseline = 'middle';
      c.fillText(A.queue_label + ' · ' + qVal.toLocaleString() + ' ' + A.queue_unit, 108, 1114);

      A.core_labels.forEach((lbl, i) => {
        const bx = 108 + i * 224;
        c.fillStyle = 'rgba(255, 51, 85, 0.18)'; c.strokeStyle = 'rgba(255, 51, 85, 0.65)'; c.lineWidth = 1.8;
        rrect(c, bx, 1152, 206, 66, 12); c.fill(); c.stroke();
        c.fillStyle = '#FFFFFF'; fitMono(c, lbl, 20, 184, 14);
        c.textAlign = 'center'; c.fillText(lbl, bx + 103, 1185);
      });

      c.fillStyle = '#F8FAFC'; fitMono(c, A.bottom_punch, 26, W - 200, 17);
      c.textAlign = 'left'; c.fillText(A.bottom_punch, 108, 1280);
      c.restore();
      drawCinemaVignette(c, 0.44);
    } else if (actIdx === 3) {
      // ACT 4: BRIGHT ALABASTER AUTOPSY SPLIT ("THE CATCH")
      isLight = true;
      const A = C3.act4;
      c.fillStyle = '#F4EFE4'; c.fillRect(0, 0, W, H);
      drawPillTag(c, A.tag, '#111827', '#F4EFE4', 132, 1.2);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#111827', '#DC2626', 238, 334, 100, true);

      // Two Bold Autopsy Cards with Red X Strike-through
      const p1 = springOut(clamp(lt / 0.55));
      const p2 = springOut(clamp((lt - dur * 0.34) / 0.55));
      const cards = [
        { y: 500, head: 'ASSUMPTION #1 · ' + A.toggle_label, body: A.naive_quote, stamp: A.stamp_a, p: p1 },
        { y: 895, head: 'REALITY · ' + A.invoice_header, body: A.bill_label + ': ' + Math.floor(lerp(A.bill_start, A.bill_end, clamp(lt / (dur * 0.6)))).toLocaleString() + A.bill_unit, stamp: A.stamp_b, p: p2 },
      ];
      cards.forEach((cd) => {
        c.save();
        c.globalAlpha = clamp(cd.p);
        c.translate(W / 2, cd.y + 165);
        c.scale(lerp(0.92, 1.0, cd.p), lerp(0.92, 1.0, cd.p));
        c.fillStyle = '#FFFFFF'; c.strokeStyle = '#111827'; c.lineWidth = 3.2;
        rrect(c, -445, -165, 890, 330, 22); c.fill(); c.stroke();
        c.fillStyle = '#64748B'; fitMono(c, cd.head, 21, 800, 15);
        c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText(cd.head, -402, -110);
        c.fillStyle = '#0F172A'; fitMono(c, cd.body, 32, 800, 20);
        c.fillText(cd.body, -402, -25);
        c.fillStyle = '#DC2626';
        rrect(c, -402, 52, 804, 74, 14); c.fill();
        c.fillStyle = '#FFFFFF'; fitMono(c, '✕  ' + cd.stamp, 28, 760, 19);
        c.textAlign = 'center'; c.fillText('✕  ' + cd.stamp, 0, 89);
        c.restore();
      });
    } else if (actIdx === 4) {
      // ACT 5: CAD BLUEPRINT FAILSAFE ARCHITECTURE
      drawForensicBg(c, 'rgba(16, 185, 129, 0.20)', globalT, overallP);
      const A = C3.act5;
      drawPillTag(c, A.tag, '#10B981', '#04121C', 132, -1.1);
      drawPunchHeadline(c, A.title_l1, A.title_l2, '#FFFFFF', '#34D399', 238, 334, 98, false);

      // 3 Architectural Circuit-Breaker Gates snapping locked sequentially
      const gates = [
        { title: A.z1_title, badge: A.z1_badge, sub: A.vessel_label + ' -> ' + A.shield_headline },
        { title: A.z2_title, badge: A.steps.map((s) => s.lbl).join(' · '), sub: A.steps.map((s) => s.val).join(' -> ') },
        { title: A.z3_title, badge: A.lane_a + ' // ' + A.lane_b, sub: A.result_big + ' · ' + A.result_sub },
      ];
      gates.forEach((gt, i) => {
        const gp = springOut(clamp((lt - i * 0.55) / 0.5));
        const gy = 490 + i * 282;
        c.save(); c.globalAlpha = clamp(gp);
        c.fillStyle = 'rgba(7, 22, 30, 0.88)';
        c.strokeStyle = '#10B981'; c.lineWidth = 2.8;
        rrect(c, 74, gy, W - 148, 244, 22); c.fill(); c.stroke();
        // Green locked check indicator
        c.fillStyle = '#10B981'; c.beginPath(); c.arc(136, gy + 64, 26, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#04121C'; c.lineWidth = 5; c.beginPath();
        c.moveTo(123, gy + 64); c.lineTo(133, gy + 74); c.lineTo(151, gy + 54); c.stroke();
        c.fillStyle = '#34D399'; fitMono(c, gt.title, 26, W - 300, 17);
        c.textAlign = 'left'; c.textBaseline = 'middle';
        c.fillText(gt.title, 182, gy + 64);
        c.fillStyle = '#FFFFFF'; fitMono(c, gt.badge, 30, W - 220, 19);
        c.fillText(gt.badge, 112, gy + 138);
        c.fillStyle = '#94A3B8'; fitMono(c, gt.sub, 23, W - 220, 16);
        c.fillText(gt.sub, 112, gy + 194);
        c.restore();
      });
      drawCinemaVignette(c, 0.36);
    } else {
      // ACT 6: FERN SPOTLIGHT CLOSER
      drawForensicBg(c, 'rgba(245, 158, 11, 0.24)', globalT, 1.0);
      const A = C3.act6;
      drawPunchHeadline(c, A.line1, A.line2, '#FFFFFF', '#FBBF24', 520, 628, 112, false);
      drawPunchHeadline(c, A.line3, '', '#34D399', '#34D399', 738, 820, 108, false);
      c.save();
      c.fillStyle = 'rgba(245, 158, 11, 0.16)'; c.strokeStyle = '#FBBF24'; c.lineWidth = 3;
      rrect(c, 92, 875, W - 184, 96, 48); c.fill(); c.stroke();
      c.fillStyle = '#FFFFFF'; fitMono(c, A.question_pill, 30, W - 240, 18);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(A.question_pill, W / 2, 923);
      c.restore();
    }
    return isLight;
  }

  return { renderAct };
}
