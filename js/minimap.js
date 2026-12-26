// Circular Tactical Radar Minimap rendered onto HTML5 Canvas
// Displays winding red-earth patrol road, Kavantissa Wewa water, Beat Office outpost,
// parked 4x4 Patrol Jeep, rotating player directional arrow, and pulsing golden Mission Waypoint.

export class TacticalMinimap {
  constructor(world) {
    this.world = world;
    this.canvas = document.getElementById('minimap-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.elDist = document.getElementById('minimap-dist');

    // Radar radius in world meters visible from center to rim
    this.radarRange = 118;
    this.pulseTime = 0;
    this.accum = 0;
  }

  update(dt, { focusPos, headingRad, jeepPos, inJeep, waypointPos }) {
    this.pulseTime += dt;
    this.accum += dt;
    // Smooth ~30 FPS minimap redraw saves mobile CPU/battery
    if (this.accum < 0.033) return;
    this.accum = 0;

    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const r = w * 0.48;
    const scale = r / this.radarRange;

    // World (x, z) -> Radar canvas (px, py) [North = -Z = Up, East = +X = Right]
    const toMap = (wx, wz) => ({
      x: cx + (wx - focusPos.x) * scale,
      y: cy + (wz - focusPos.z) * scale,
    });

    ctx.clearRect(0, 0, w, h);

    ctx.save();
    // Circular radar mask
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.clip();

    // Translucent dark-emerald tactical background
    const bgGrad = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
    bgGrad.addColorStop(0, 'rgba(18, 52, 33, 0.88)');
    bgGrad.addColorStop(1, 'rgba(7, 22, 14, 0.94)');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, w, h);

    // Subtle concentric range rings & crosshairs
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

    // 1. Kavantissa Wewa (Blue Reservoir Polygon)
    if (this.world.wewaContour && this.world.wewaContour.length > 0) {
      ctx.beginPath();
      this.world.wewaContour.forEach((pt, idx) => {
        const m = toMap(pt.x, pt.z);
        if (idx === 0) ctx.moveTo(m.x, m.y);
        else ctx.lineTo(m.x, m.y);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(42, 148, 186, 0.62)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(145, 222, 245, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // 2. Winding Red-Earth Patrol Road
    if (this.world.trackSamples && this.world.trackSamples.length > 1) {
      ctx.beginPath();
      this.world.trackSamples.forEach((pt, idx) => {
        const m = toMap(pt.x, pt.z);
        if (idx === 0) ctx.moveTo(m.x, m.y);
        else ctx.lineTo(m.x, m.y);
      });
      ctx.closePath();
      ctx.strokeStyle = 'rgba(216, 126, 74, 0.85)';
      ctx.lineWidth = 4.2;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    // 3. Narrow Jungle Footpath to Wewa Overlook (dashed light-amber trail)
    if (this.world.footpathSamples && this.world.footpathSamples.length > 1) {
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      this.world.footpathSamples.forEach((pt, idx) => {
        const m = toMap(pt.x, pt.z);
        if (idx === 0) ctx.moveTo(m.x, m.y);
        else ctx.lineTo(m.x, m.y);
      });
      ctx.strokeStyle = 'rgba(242, 206, 126, 0.78)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      ctx.restore();
    }

    // 4. Forest Beat Office Outpost Marker
    const bo = toMap(this.world.missionPoints.beatOffice.x, this.world.missionPoints.beatOffice.z);
    ctx.fillStyle = '#e8c474';
    ctx.fillRect(bo.x - 4.5, bo.y - 4.5, 9, 9);
    ctx.strokeStyle = '#112618';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(bo.x - 4.5, bo.y - 4.5, 9, 9);

    // 5. Parked 4x4 Patrol Jeep Icon (when on foot)
    if (jeepPos && !inJeep) {
      const jp = toMap(jeepPos.x, jeepPos.z);
      ctx.save();
      ctx.translate(jp.x, jp.y);
      ctx.fillStyle = '#5ee8a2';
      ctx.strokeStyle = '#092014';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(-5, -3.5, 10, 7, 2);
      else ctx.rect(-5, -3.5, 10, 7);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 6. Active Pulsing Golden Mission Waypoint (clamped to rim if out of range!)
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
      ctx.beginPath();
      ctx.arc(wx, wy, 5 + pulse * 5.5, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(245, 200, 82, ${(0.85 - pulse * 0.55).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(wx, wy, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#f5c44e';
      ctx.fill();
      ctx.strokeStyle = '#1b1404';
      ctx.lineWidth = 1.4;
      ctx.stroke();
    } else if (this.elDist) {
      this.elDist.textContent = 'FREE';
    }

    // 7. Player Viewing Cone + Rotating Directional Arrow at Center
    // headingRad: 0 = North (-Z = up on canvas), +PI/2 = East (+X = right on canvas)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(headingRad);

    // Soft FOV vision cone
    const coneGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
    coneGrad.addColorStop(0, 'rgba(130, 245, 174, 0.34)');
    coneGrad.addColorStop(1, 'rgba(130, 245, 174, 0.0)');
    ctx.fillStyle = coneGrad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 32, -Math.PI * 0.5 - 0.45, -Math.PI * 0.5 + 0.45);
    ctx.closePath();
    ctx.fill();

    // Crisp directional chevron arrow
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
