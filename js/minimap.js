// Circular Tactical Radar Minimap (Stage 2)
// Displays red-earth road, jungle footpath, realistic blue Wewa, Beat Office,
// pulsing red Logging Zone + 3 fleeing Logger markers, Elephant/Deer markers,
// flashing Blue/Red Police Checkpost, parked 4x4 Jeep, rotating player arrow & active Waypoint.

export class TacticalMinimap {
  constructor(world) {
    this.world = world;
    this.canvas = document.getElementById('minimap-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.elShell = document.getElementById('minimap-shell');
    this.elChip = document.getElementById('minimap-chip');
    this.elDist = document.getElementById('minimap-dist');
    this.elChipDist = document.getElementById('minimap-chip-dist');

    this.minimized = false;
    this.radarRange = 122;
    this.pulseTime = 0;
    this.accum = 0;

    // Tappable minimizable radar (toggles between compact circle & tiny 🗺️ 120m chip)
    this.elShell?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setMinimized(true);
    });
    this.elChip?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.setMinimized(false);
    });
  }

  setMinimized(min) {
    this.minimized = Boolean(min);
    this.elShell?.classList.toggle('hidden', this.minimized);
    this.elChip?.classList.toggle('hidden', !this.minimized);
  }

  update(dt, { focusPos, headingRad, jeepPos, inJeep, waypointPos, waypointColor = 'gold', wildlife, loggers, poachers, step }) {
    this.pulseTime += dt;
    this.accum += dt;
    if (this.accum < 0.033) return;
    this.accum = 0;

    // Always keep live distance text fresh even while collapsed into chip!
    const distText = waypointPos
      ? `${Math.round(Math.hypot(waypointPos.x - focusPos.x, waypointPos.z - focusPos.z))}m`
      : 'OK';
    if (this.elDist) this.elDist.textContent = distText;
    if (this.elChipDist) this.elChipDist.textContent = distText;

    if (this.minimized) return;

    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = w * 0.48;
    const scale = r / this.radarRange;

    const toMap = (wx, wz) => ({
      x: cx + (wx - focusPos.x) * scale,
      y: cy + (wz - focusPos.z) * scale,
    });

    ctx.clearRect(0, 0, w, h);

    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // Dark emerald radar backdrop
    const bgGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    bgGrad.addColorStop(0, 'rgba(18, 52, 33, 0.88)');
    bgGrad.addColorStop(1, 'rgba(7, 22, 14, 0.95)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Range rings & crosshairs
    ctx.strokeStyle = 'rgba(120, 214, 152, 0.14)';
    ctx.lineWidth = 1;
    for (const frac of [0.33, 0.66]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r * frac, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    // 1. Kavantissa Wewa Polygon
    if (this.world.wewaContour?.length) {
      ctx.beginPath();
      this.world.wewaContour.forEach((pt, idx) => {
        const m = toMap(pt.x, pt.z);
        if (idx === 0) ctx.moveTo(m.x, m.y);
        else ctx.lineTo(m.x, m.y);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(38, 148, 186, 0.65)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(148, 226, 248, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // 2. Red-Earth Patrol Road
    if (this.world.trackSamples?.length > 1) {
      ctx.beginPath();
      this.world.trackSamples.forEach((pt, idx) => {
        const m = toMap(pt.x, pt.z);
        if (idx === 0) ctx.moveTo(m.x, m.y);
        else ctx.lineTo(m.x, m.y);
      });
      ctx.closePath();
      ctx.strokeStyle = 'rgba(216, 126, 74, 0.86)';
      ctx.lineWidth = 4.0;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    // 3. Deep Jungle Footpath
    if (this.world.footpathSamples?.length > 1) {
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      this.world.footpathSamples.forEach((pt, idx) => {
        const m = toMap(pt.x, pt.z);
        if (idx === 0) ctx.moveTo(m.x, m.y);
        else ctx.lineTo(m.x, m.y);
      });
      ctx.strokeStyle = 'rgba(242, 206, 126, 0.82)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Pulsing Red Illegal Logging Zone (Steps 3 & 4)
    if (step === 3 || step === 4) {
      const lc = toMap(this.world.missionPoints.loggingCamp.x, this.world.missionPoints.loggingCamp.z);
      const pulse = 0.5 + 0.5 * Math.sin(this.pulseTime * 4.5);
      ctx.beginPath();
      ctx.arc(lc.x, lc.y, 12 + pulse * 6, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(240, 68, 56, ${(0.18 + pulse * 0.14).toFixed(2)})`;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 92, 82, 0.72)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // 5. Beat Office & Flashing Blue/Red Police Checkpost Icons
    const bo = toMap(this.world.missionPoints.beatOffice.x, this.world.missionPoints.beatOffice.z);
    ctx.fillStyle = '#e8c474';
    ctx.fillRect(bo.x - 4, bo.y - 4, 8, 8);

    const pc = toMap(this.world.missionPoints.policeCheckpost.x, this.world.missionPoints.policeCheckpost.z);
    const blueFlash = Math.sin(this.pulseTime * 8.0) > 0;
    ctx.beginPath();
    ctx.arc(pc.x, pc.y, 5.2, 0, Math.PI * 2);
    ctx.fillStyle = blueFlash ? '#2b95ff' : '#ff3b30';
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // 6. Wildlife Indicators (Elephant orange dot, Snared Deer cyan dot)
    if (wildlife?.elephant?.group?.visible && wildlife.elephant.state !== 'deterred') {
      const ep = toMap(wildlife.elephant.group.position.x, wildlife.elephant.group.position.z);
      ctx.beginPath();
      ctx.arc(ep.x, ep.y, 4.2, 0, Math.PI * 2);
      ctx.fillStyle = '#f59e38';
      ctx.fill();
    }
    if (wildlife?.deer?.state === 'snared') {
      const dp = toMap(wildlife.deer.group.position.x, wildlife.deer.group.position.z);
      ctx.beginPath();
      ctx.arc(dp.x, dp.y, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = '#62e2ff';
      ctx.fill();
    }

    // 7. 3 Illegal Loggers + 2 Armed Poachers (pulsing red when fleeing, amber when surrendered!)
    if (loggers?.loggers) {
      for (const lg of loggers.loggers) {
        if (lg.state !== 'fleeing' && lg.state !== 'surrendered' && lg.state !== 'working') continue;
        if (lg.state === 'working' && step < 3) continue;
        const lp = toMap(lg.root.position.x, lg.root.position.z);
        ctx.beginPath();
        ctx.arc(lp.x, lp.y, 4.3, 0, Math.PI * 2);
        ctx.fillStyle = lg.state === 'surrendered' ? '#ffc940' : '#ff3830';
        ctx.fill();
        ctx.strokeStyle = '#180505';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
    }
    if (poachers?.active && poachers?.poachers) {
      for (const p of poachers.poachers) {
        if (p.state === 'arrested') continue;
        const pp = toMap(p.root.position.x, p.root.position.z);
        ctx.beginPath();
        ctx.arc(pp.x, pp.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = p.state === 'surrendered' ? '#ffc940' : '#ff5522';
        ctx.fill();
        ctx.strokeStyle = '#180505';
        ctx.lineWidth = 1.3;
        ctx.stroke();
      }
    }

    // 8. Parked 4x4 Jeep Marker (when on foot)
    if (jeepPos && !inJeep) {
      const jp = toMap(jeepPos.x, jeepPos.z);
      ctx.save();
      ctx.translate(jp.x, jp.y);
      ctx.fillStyle = '#5ee8a2';
      ctx.strokeStyle = '#092014';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-5, -3.5, 10, 7, 2);
      else ctx.rect(-5, -3.5, 10, 7);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 9. Active Pulsing Waypoint (Gold / Red / Flashing Police Blue-Red, clamped to radar rim!)
    if (waypointPos) {
      const dx = waypointPos.x - focusPos.x;
      const dz = waypointPos.z - focusPos.z;
      const distMeters = Math.round(Math.hypot(dx, dz));
      if (this.elDist) this.elDist.textContent = `${distMeters}m`;

      let wx = cx + dx * scale;
      let wy = cy + dz * scale;
      const mDist = Math.hypot(wx - cx, wy - cy);
      const maxPinR = r - 9;
      if (mDist > maxPinR) {
        const k = maxPinR / mDist;
        wx = cx + (wx - cx) * k;
        wy = cy + (wy - cy) * k;
      }

      const pulse = 0.5 + 0.5 * Math.sin(this.pulseTime * 5.2);
      const pinColor =
        waypointColor === 'red'
          ? '#ff453a'
          : waypointColor === 'police'
          ? blueFlash
            ? '#2b95ff'
            : '#ff3b30'
          : '#f5c44e';

      ctx.beginPath();
      ctx.arc(wx, wy, 5 + pulse * 5.5, 0, Math.PI * 2);
      ctx.strokeStyle = pinColor;
      ctx.globalAlpha = 0.85 - pulse * 0.5;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.globalAlpha = 1;

      ctx.beginPath();
      ctx.arc(wx, wy, 4.6, 0, Math.PI * 2);
      ctx.fillStyle = pinColor;
      ctx.fill();
      ctx.strokeStyle = '#121212';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (this.elDist) {
      this.elDist.textContent = 'OK';
    }

    // 10. Rotating Player Chevron & Viewing Cone
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(headingRad);

    const coneGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
    coneGrad.addColorStop(0, 'rgba(130, 245, 174, 0.34)');
    coneGrad.addColorStop(1, 'rgba(130, 245, 174, 0.0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 32, -Math.PI * 0.5 - 0.45, -Math.PI * 0.5 + 0.45);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -8.5);
    ctx.lineTo(6.2, 6.5);
    ctx.lineTo(0, 3.2);
    ctx.lineTo(-6.2, 6.5);
    ctx.closePath();
    ctx.fillStyle = inJeep ? '#5ee8a2' : '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#071a0e';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();

    ctx.restore();
  }
}
