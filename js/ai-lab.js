/**
 * AI & GAME VISUALIZATION LAB (ai-lab.js)
 * ---------------------------------------
 * 3 Interactive 60-FPS Real-Time Simulations inspired by Gabriel's UE5 projects:
 *  1) 'f1'      - F1 AI Dynamic Racing Line & Aero Telemetry Sim
 *  2) 'chase'   - City Rush: Playable AI Police Pursuit & Air-One Spotlight Radar
 *  3) 'physics' - Mover 5.8: Interactive Shockwave Destruction, Velocity Vectors & Bodycam HUD
 */
(function () {
  const canvas = document.getElementById("labCanvas");
  const controlsPanel = document.getElementById("labControlsPanel");
  const telemetryStrip = document.getElementById("labTelemetryStrip");
  const hintPill = document.getElementById("labControlHint");
  const tabBtns = document.querySelectorAll(".lab-tab");
  if (!canvas || !controlsPanel) return;

  const ctx = canvas.getContext("2d");
  const W = 1100;
  const H = 540;

  let activeMode = "f1";
  let pointer = { x: W * 0.5, y: H * 0.5, down: false, inside: false };
  const keys = {};

  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * W,
      y: ((e.clientY - rect.top) / rect.height) * H
    };
  }

  canvas.addEventListener("pointermove", (e) => {
    const p = getCanvasCoords(e);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.inside = true;
  });
  canvas.addEventListener("pointerenter", () => {
    pointer.inside = true;
  });
  canvas.addEventListener("pointerleave", () => {
    pointer.inside = false;
  });
  canvas.addEventListener("pointerdown", (e) => {
    const p = getCanvasCoords(e);
    pointer.x = p.x;
    pointer.y = p.y;
    pointer.down = true;
    if (activeMode === "physics") triggerPhysicsBlast(p.x, p.y, 1.0);
    if (activeMode === "chase") triggerChaseNitro();
  });
  window.addEventListener("pointerup", () => {
    pointer.down = false;
  });

  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) {
      keys[k] = true;
    }
  });
  window.addEventListener("keyup", (e) => {
    keys[e.key.toLowerCase()] = false;
  });

  // =========================================================================
  // MODE 1: F1 AI DYNAMIC RACING LINE & AERO TELEMETRY SIMULATOR
  // =========================================================================
  const f1State = {
    downforce: 3.2, // Cl*A (matches Gabriel's F1Racing README!)
    grip: 1.15,     // Dry slicks = 1.15, Wet rain = 0.60
    aiSkill: 88,    // 0-100
    drsEnabled: true,
    showAeroVectors: true,
    trackPts: [],
    speeds: [],     // solved optimal m/s at each point
    zoneType: [],   // 0=green throttle, 1=yellow lift, 2=red brake
    cars: []
  };

  function buildF1Circuit() {
    // Grand Prix inspired technical circuit control points
    const anchors = [
      [180, 425], [520, 445], [855, 435], [975, 375], // Main DRS Straight -> Turn 1 Heavy Hairpin
      [965, 255], [820, 235], [725, 290],             // Turn 2-3 Chicane
      [580, 275], [500, 175], [600, 95],              // Sector 2 Sweeper
      [850, 88],  [945, 145], [775, 165],             // Fast Esses
      [430, 110], [215, 105], [115, 195],             // Back Straight -> Fast Parabolica
      [108, 345]
    ];

    // Catmull-Rom closed spline sampling (280 points)
    const pts = [];
    const N = anchors.length;
    const subSteps = 18;
    for (let i = 0; i < N; i++) {
      const p0 = anchors[(i - 1 + N) % N];
      const p1 = anchors[i];
      const p2 = anchors[(i + 1) % N];
      const p3 = anchors[(i + 2) % N];
      for (let s = 0; s < subSteps; s++) {
        const t = s / subSteps;
        const t2 = t * t;
        const t3 = t2 * t;
        const x =
          0.5 *
          (2 * p1[0] +
            (-p0[0] + p2[0]) * t +
            (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
            (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3);
        const y =
          0.5 *
          (2 * p1[1] +
            (-p0[1] + p2[1]) * t +
            (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
            (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3);
        pts.push({ x, y, kappa: 0, ds: 1 });
      }
    }

    const M = pts.length;
    for (let i = 0; i < M; i++) {
      const prev = pts[(i - 3 + M) % M];
      const curr = pts[i];
      const next = pts[(i + 3) % M];
      const next1 = pts[(i + 1) % M];
      curr.ds = Math.max(1, Math.hypot(next1.x - curr.x, next1.y - curr.y)) * 1.45; // meters scale

      const dx1 = curr.x - prev.x;
      const dy1 = curr.y - prev.y;
      const dx2 = next.x - curr.x;
      const dy2 = next.y - curr.y;
      const cross = Math.abs(dx1 * dy2 - dy1 * dx2);
      const d1 = Math.hypot(dx1, dy1);
      const d2 = Math.hypot(dx2, dy2);
      const d3 = Math.hypot(next.x - prev.x, next.y - prev.y);
      curr.kappa = (2 * cross) / Math.max(1, d1 * d2 * d3);
    }

    f1State.trackPts = pts;
    f1State.cars = [
      { name: "CAR 01 // GABRIEL", idx: 0, color: "#00f0ff", laneOffset: 0, speedKmh: 240, drs: false },
      { name: "AI RIVAL 02", idx: 48, color: "#ff2a5f", laneOffset: 5, speedKmh: 230, drs: false },
      { name: "AI RIVAL 03", idx: 125, color: "#a855f7", laneOffset: -5, speedKmh: 225, drs: false },
      { name: "AI RIVAL 04", idx: 210, color: "#ffb800", laneOffset: 4, speedKmh: 220, drs: false }
    ];
    solveF1RacingLine();
  }

  function solveF1RacingLine() {
    const pts = f1State.trackPts;
    const M = pts.length;
    if (!M) return;

    const topStraightSpeed = f1State.drsEnabled ? 95 : 88; // ~342 km/h w/ DRS
    const vMax = new Float32Array(M);

    // 1. Cornering speed limit from curvature + mechanical grip + aero downforce
    for (let i = 0; i < M; i++) {
      const k = pts[i].kappa;
      if (k < 0.0014) {
        vMax[i] = topStraightSpeed;
      } else {
        const latAccel = f1State.grip * (11.5 + f1State.downforce * 3.1);
        const cornerV = Math.sqrt(latAccel / (k * 0.55));
        vMax[i] = Math.min(topStraightSpeed, Math.max(24, cornerV));
      }
    }

    // 2. Forward acceleration pass
    const v = Float32Array.from(vMax);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < M; i++) {
        const next = (i + 1) % M;
        const accel = 13.5 * (0.75 + f1State.grip * 0.25);
        v[next] = Math.min(v[next], Math.sqrt(v[i] * v[i] + 2 * accel * pts[i].ds));
      }
    }

    // 3. Backward braking integration pass (computes exact red braking zones!)
    for (let pass = 0; pass < 2; pass++) {
      for (let i = M - 1; i >= 0; i--) {
        const prev = (i - 1 + M) % M;
        const brakeDecel = f1State.grip * (16.0 + f1State.downforce * 2.2);
        v[prev] = Math.min(v[prev], Math.sqrt(v[i] * v[i] + 2 * brakeDecel * pts[prev].ds));
      }
    }

    const zones = new Uint8Array(M);
    for (let i = 0; i < M; i++) {
      const next = (i + 3) % M;
      const dv = v[next] - v[i];
      if (dv < -2.4) zones[i] = 2;      // RED: Brake Now!
      else if (v[i] < topStraightSpeed * 0.78 && dv < 1.2) zones[i] = 1; // AMBER: Aero Corner / Lift
      else zones[i] = 0;                // GREEN: Full Throttle!
    }

    f1State.speeds = v;
    f1State.zoneType = zones;
  }

  function updateAndDrawF1(dt) {
    // Background Grid
    ctx.fillStyle = "#060a15";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(0, 240, 255, 0.05)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 44) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = 0; y < H; y += 44) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    const pts = f1State.trackPts;
    const M = pts.length;
    if (!M) return;

    // Wet rain visual streaks if grip < 0.85
    if (f1State.grip < 0.85) {
      ctx.fillStyle = "rgba(56, 189, 248, 0.05)";
      ctx.fillRect(0, 0, W, H);
    }

    // Draw Asphalt Track Base + Curbs
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
    ctx.lineWidth = 36;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.closePath();
    ctx.stroke();

    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 30;
    ctx.stroke();

    // Start/Finish Checkered Line at index 18
    const sf = pts[18];
    const sfNext = pts[19];
    const sfAng = Math.atan2(sfNext.y - sf.y, sfNext.x - sf.x) + Math.PI / 2;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(sf.x - Math.cos(sfAng) * 16, sf.y - Math.sin(sfAng) * 16);
    ctx.lineTo(sf.x + Math.cos(sfAng) * 16, sf.y + Math.sin(sfAng) * 16);
    ctx.stroke();

    // Draw Dynamic AI Racing Line Ribbon (Green / Amber / Red)
    for (let i = 0; i < M; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % M];
      const z = f1State.zoneType[i];
      ctx.strokeStyle = z === 2 ? "#ff2a5f" : z === 1 ? "#ffb800" : "#00ff9d";
      ctx.lineWidth = z === 2 ? 6.5 : 4.5;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    // Legend Overlay
    ctx.font = "600 12px 'JetBrains Mono', monospace";
    ctx.fillStyle = "#00ff9d";
    ctx.fillText("● FULL THROTTLE", 24, 30);
    ctx.fillStyle = "#ffb800";
    ctx.fillText("● AERO LIFT / APEX", 162, 30);
    ctx.fillStyle = "#ff2a5f";
    ctx.fillText("● AI BRAKING ZONE", 322, 30);

    // Update & Render Formula Cars
    const skillFactor = 0.72 + (f1State.aiSkill / 100) * 0.34;
    f1State.cars.forEach((car, cIdx) => {
      const i0 = ((Math.floor(car.idx) % M) + M) % M;
      const targetV = f1State.speeds[i0] * (cIdx === 0 ? 1.02 : skillFactor);
      const step = (targetV * dt) / Math.max(0.8, pts[i0].ds) * 1.15;
      car.idx = (((car.idx + step) % M) + M) % M;
      car.speedKmh = Math.round(targetV * 3.6);
      car.drs = f1State.drsEnabled && f1State.zoneType[i0] === 0 && car.speedKmh > 285;

      const idxA = ((Math.floor(car.idx) % M) + M) % M;
      const idxB = (idxA + 1) % M;
      const frac = car.idx - Math.floor(car.idx);
      const px = pts[idxA].x + (pts[idxB].x - pts[idxA].x) * frac;
      const py = pts[idxA].y + (pts[idxB].y - pts[idxA].y) * frac;
      const ang = Math.atan2(pts[idxB].y - pts[idxA].y, pts[idxB].x - pts[idxA].x);

      const nx = -Math.sin(ang) * car.laneOffset;
      const ny = Math.cos(ang) * car.laneOffset;
      const cx = px + nx;
      const cy = py + ny;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);

      // Aero slipstream / DRS wake
      if (f1State.showAeroVectors) {
        ctx.strokeStyle = car.drs ? "rgba(0, 240, 255, 0.55)" : "rgba(168, 85, 247, 0.28)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-10, -4); ctx.lineTo(-28, -7);
        ctx.moveTo(-10, 4);  ctx.lineTo(-28, 7);
        ctx.stroke();
      }

      // F1 Chassis shape
      ctx.fillStyle = car.color;
      ctx.shadowColor = car.color;
      ctx.shadowBlur = cIdx === 0 ? 14 : 6;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, -6);
      ctx.lineTo(-6, 0);
      ctx.lineTo(-8, 6);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;

      // Brake glow if in red braking zone
      if (f1State.zoneType[idxA] === 2) {
        ctx.fillStyle = "#ff2a5f";
        ctx.beginPath();
        ctx.arc(-8, 0, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      if (cIdx === 0) {
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "600 11px 'JetBrains Mono', monospace";
        ctx.fillText(`${car.speedKmh} KM/H ${car.drs ? "[DRS]" : ""}`, cx + 14, cy - 12);
      }
    });

    // Live Lead Car Telemetry Strip
    const lead = f1State.cars[0];
    const leadIdx = ((Math.floor(lead.idx) % M) + M) % M;
    const gear = Math.min(8, Math.max(2, Math.floor(lead.speedKmh / 41)));
    const rpm = Math.min(13000, Math.round(8800 + ((lead.speedKmh % 41) / 41) * 4150));
    const latG = (pts[leadIdx].kappa * (lead.speedKmh / 3.6) * (lead.speedKmh / 3.6) * 0.042).toFixed(1);
    const zoneLabel = f1State.zoneType[leadIdx] === 2 ? "BRAKE" : f1State.zoneType[leadIdx] === 1 ? "APEX LIFT" : "THROTTLE";
    const zoneCls = f1State.zoneType[leadIdx] === 2 ? "hot" : f1State.zoneType[leadIdx] === 1 ? "warn" : "good";

    telemetryStrip.innerHTML = `
      <div class="t-pill"><span class="k">SPEED</span><span class="v">${lead.speedKmh} KM/H</span></div>
      <div class="t-pill"><span class="k">GEAR</span><span class="v">G${gear}</span></div>
      <div class="t-pill"><span class="k">ENGINE</span><span class="v">${rpm} RPM</span></div>
      <div class="t-pill"><span class="k">AERO LOAD</span><span class="v">${latG} G</span></div>
      <div class="t-pill"><span class="k">AI LINE</span><span class="v ${zoneCls}">${zoneLabel}</span></div>
      <div class="t-pill"><span class="k">DRS</span><span class="v ${lead.drs ? "good" : ""}">${lead.drs ? "OPEN" : "CLOSED"}</span></div>
    `;
  }

  // =========================================================================
  // MODE 2: CITY RUSH — AI POLICE PURSUIT & AIR-ONE SPOTLIGHT RADAR
  // =========================================================================
  const chaseState = {
    heat: 3,
    autoDrive: true,
    showVectors: true,
    stealthTimer: 0,
    nitroTimer: 0,
    evadeScore: 0,
    carColors: ["#00f0ff", "#00ff9d", "#ffb800", "#c084fc"],
    colorIdx: 0,
    player: { x: 550, y: 270, vx: 160, vy: 0, ang: 0, speed: 180 },
    cops: [],
    skids: [],
    sparks: [],
    heli: { x: 260, y: 180, ang: 0 },
    paintShop: { x: 880, y: 135, r: 28 }
  };

  function syncChaseCops() {
    const roles = ["LEAD INTERCEPTOR", "LEFT FLANKER", "RIGHT FLANKER", "REAR PUSHER", "SWAT HEAVY"];
    const desired = Math.min(5, chaseState.heat + 1);
    while (chaseState.cops.length < desired) {
      const idx = chaseState.cops.length;
      chaseState.cops.push({
        x: 80 + Math.random() * 940,
        y: idx % 2 === 0 ? 45 : 495,
        ang: 0,
        speed: 155 + idx * 8,
        role: roles[idx % roles.length],
        isSwat: idx === 4,
        targetX: 550,
        targetY: 270
      });
    }
    while (chaseState.cops.length > desired) {
      chaseState.cops.pop();
    }
  }

  function triggerChaseNitro() {
    chaseState.nitroTimer = 1.6;
    if (window.GabrielSFX) window.GabrielSFX.nitro();
  }

  function triggerPaintShop() {
    chaseState.colorIdx = (chaseState.colorIdx + 1) % chaseState.carColors.length;
    chaseState.stealthTimer = 3.5;
    if (window.GabrielSFX) window.GabrielSFX.click();
  }

  // City blocks obstacle grid
  const CITY_BLOCKS = [];
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      CITY_BLOCKS.push({
        x: 115 + col * 240,
        y: 75 + row * 155,
        w: 150,
        h: 85
      });
    }
  }

  function updateAndDrawChase(dt, now) {
    ctx.fillStyle = "#050914";
    ctx.fillRect(0, 0, W, H);

    // Road lane markings
    ctx.strokeStyle = "rgba(0, 240, 255, 0.09)";
    ctx.setLineDash([12, 14]);
    ctx.lineWidth = 1.5;
    [38, 196, 352, 504].forEach((ry) => {
      ctx.beginPath(); ctx.moveTo(0, ry); ctx.lineTo(W, ry); ctx.stroke();
    });
    [68, 305, 545, 785, 1025].forEach((rx) => {
      ctx.beginPath(); ctx.moveTo(rx, 0); ctx.lineTo(rx, H); ctx.stroke();
    });
    ctx.setLineDash([]);

    // Draw City Blocks
    CITY_BLOCKS.forEach((b) => {
      ctx.fillStyle = "#0b1328";
      ctx.strokeStyle = "rgba(0, 240, 255, 0.24)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(b.x, b.y, b.w, b.h, 8);
      ctx.fill();
      ctx.stroke();

      // Inner rooftop detail
      ctx.strokeStyle = "rgba(168, 85, 247, 0.16)";
      ctx.strokeRect(b.x + 12, b.y + 12, b.w - 24, b.h - 24);
    });

    // Paint & Spray Stealth Zone
    const ps = chaseState.paintShop;
    const pulse = 1 + Math.sin(now * 0.005) * 0.12;
    ctx.strokeStyle = "#00ff9d";
    ctx.fillStyle = "rgba(0, 255, 157, 0.12)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(ps.x, ps.y, ps.r * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#00ff9d";
    ctx.font = "600 10px 'JetBrains Mono', monospace";
    ctx.fillText("PAINT & SPRAY", ps.x - 38, ps.y - 34);

    // Player Control: WASD, Pointer inside canvas, or Auto-Evade AI Pilot
    const p = chaseState.player;
    if (chaseState.nitroTimer > 0) chaseState.nitroTimer = Math.max(0, chaseState.nitroTimer - dt);
    if (chaseState.stealthTimer > 0) chaseState.stealthTimer = Math.max(0, chaseState.stealthTimer - dt);

    const manualKey =
      keys["w"] || keys["a"] || keys["s"] || keys["d"] ||
      keys["arrowup"] || keys["arrowleft"] || keys["arrowdown"] || keys["arrowright"];

    let desiredAng = p.ang;
    if (manualKey) {
      chaseState.autoDrive = false;
      if (keys["a"] || keys["arrowleft"]) p.ang -= 3.2 * dt;
      if (keys["d"] || keys["arrowright"]) p.ang += 3.2 * dt;
      desiredAng = p.ang;
    } else if (pointer.inside && !chaseState.autoDrive) {
      desiredAng = Math.atan2(pointer.y - p.y, pointer.x - p.x);
    } else {
      // Smart Auto-Evade Driver threads intersections & flees nearest cops!
      let awayX = Math.cos(now * 0.0007) * 220 + (W * 0.5 - p.x) * 0.35;
      let awayY = Math.sin(now * 0.0011) * 180 + (H * 0.5 - p.y) * 0.35;
      chaseState.cops.forEach((c) => {
        const dx = p.x - c.x;
        const dy = p.y - c.y;
        const d2 = Math.max(900, dx * dx + dy * dy);
        awayX += (dx / d2) * 34000;
        awayY += (dy / d2) * 34000;
      });
      desiredAng = Math.atan2(awayY, awayX);
    }

    if (!manualKey) {
      let diff = desiredAng - p.ang;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.ang += Math.max(-3.6 * dt, Math.min(3.6 * dt, diff * 4.2 * dt));
    }

    const baseSpd = chaseState.nitroTimer > 0 ? 310 : 195;
    p.speed = baseSpd;
    p.x += Math.cos(p.ang) * p.speed * dt;
    p.y += Math.sin(p.ang) * p.speed * dt;

    // Wrap / keep within arena bounds smoothly
    if (p.x < 24) { p.x = 24; p.ang = Math.PI - p.ang; }
    if (p.x > W - 24) { p.x = W - 24; p.ang = Math.PI - p.ang; }
    if (p.y < 24) { p.y = 24; p.ang = -p.ang; }
    if (p.y > H - 24) { p.y = H - 24; p.ang = -p.ang; }

    // Check Paint & Spray drive-thru trigger
    if (Math.hypot(p.x - ps.x, p.y - ps.y) < ps.r + 12 && chaseState.stealthTimer <= 0.2) {
      triggerPaintShop();
    }

    // Drift Tire Skid Marks
    chaseState.skids.push({ x: p.x, y: p.y, life: 1.0 });
    if (chaseState.skids.length > 90) chaseState.skids.shift();
    for (let i = 1; i < chaseState.skids.length; i++) {
      const s0 = chaseState.skids[i - 1];
      const s1 = chaseState.skids[i];
      s1.life -= dt * 0.45;
      if (s1.life > 0 && Math.hypot(s1.x - s0.x, s1.y - s0.y) < 35) {
        ctx.strokeStyle = `rgba(0, 240, 255, ${Math.max(0, s1.life * 0.25)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(s0.x, s0.y);
        ctx.lineTo(s1.x, s1.y);
        ctx.stroke();
      }
    }

    // Coordinated Police AI Box-In Roles!
    syncChaseCops();
    const fwdX = Math.cos(p.ang);
    const fwdY = Math.sin(p.ang);
    const sideX = -fwdY;
    const sideY = fwdX;

    chaseState.cops.forEach((cop, idx) => {
      if (chaseState.stealthTimer > 0) {
        // Patrol search pattern while player is freshly painted!
        cop.targetX = W * 0.5 + Math.cos(now * 0.001 + idx * 1.5) * 380;
        cop.targetY = H * 0.5 + Math.sin(now * 0.0013 + idx * 1.7) * 200;
      } else {
        // Box-In slot calculation (inspired by City Rush Suggestion #15!)
        if (idx === 0) { // Lead Interceptor predicts ahead
          cop.targetX = p.x + fwdX * 115;
          cop.targetY = p.y + fwdY * 115;
        } else if (idx === 1) { // Left Flanker
          cop.targetX = p.x + sideX * 75 - fwdX * 15;
          cop.targetY = p.y + sideY * 75 - fwdY * 15;
        } else if (idx === 2) { // Right Flanker
          cop.targetX = p.x - sideX * 75 - fwdX * 15;
          cop.targetY = p.y - sideY * 75 - fwdY * 15;
        } else { // Rear Pusher / SWAT Heavy
          cop.targetX = p.x - fwdX * 70;
          cop.targetY = p.y - fwdY * 70;
        }
      }

      const desired = Math.atan2(cop.targetY - cop.y, cop.targetX - cop.x);
      let dAng = desired - cop.ang;
      while (dAng > Math.PI) dAng -= Math.PI * 2;
      while (dAng < -Math.PI) dAng += Math.PI * 2;
      cop.ang += Math.max(-2.9 * dt, Math.min(2.9 * dt, dAng * 3.5 * dt));

      const copSpd = (cop.isSwat ? 168 : 172) + chaseState.heat * 8;
      cop.x += Math.cos(cop.ang) * copSpd * dt;
      cop.y += Math.sin(cop.ang) * copSpd * dt;

      // Soft separation between police units
      chaseState.cops.forEach((other, oIdx) => {
        if (oIdx === idx) return;
        const dx = cop.x - other.x;
        const dy = cop.y - other.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 28 && dist > 0.1) {
          cop.x += (dx / dist) * 40 * dt;
          cop.y += (dy / dist) * 40 * dt;
        }
      });

      // Visualize AI Brain Target Vectors & Sight Cones
      if (chaseState.showVectors) {
        ctx.save();
        ctx.fillStyle = chaseState.stealthTimer > 0 ? "rgba(148, 163, 184, 0.08)" : "rgba(255, 42, 95, 0.11)";
        ctx.beginPath();
        ctx.moveTo(cop.x, cop.y);
        ctx.arc(cop.x, cop.y, 95, cop.ang - 0.38, cop.ang + 0.38);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = "rgba(255, 42, 95, 0.32)";
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(cop.x, cop.y);
        ctx.lineTo(cop.targetX, cop.targetY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Draw Police Interceptor / SWAT Van
      ctx.save();
      ctx.translate(cop.x, cop.y);
      ctx.rotate(cop.ang);
      ctx.fillStyle = cop.isSwat ? "#1e293b" : "#0f172a";
      ctx.strokeStyle = "#e2e8f0";
      ctx.lineWidth = 1.4;
      const len = cop.isSwat ? 22 : 18;
      const wid = cop.isSwat ? 12 : 9.5;
      ctx.fillRect(-len / 2, -wid / 2, len, wid);
      ctx.strokeRect(-len / 2, -wid / 2, len, wid);

      // Flashing Red/Blue Lightbar
      const strobe = Math.floor(now / 110 + idx) % 2 === 0;
      ctx.fillStyle = strobe ? "#ff2a5f" : "#38bdf8";
      ctx.shadowColor = ctx.fillStyle;
      ctx.shadowBlur = 12;
      ctx.fillRect(-2, -wid / 2 + 1, 4, wid - 2);
      ctx.restore();

      if (chaseState.showVectors) {
        ctx.fillStyle = "rgba(248, 113, 113, 0.85)";
        ctx.font = "600 9px 'JetBrains Mono', monospace";
        ctx.fillText(cop.role, cop.x + 12, cop.y - 10);
      }
    });

    // Air-One Helicopter Spotlight Sweep (Heat 3+)
    if (chaseState.heat >= 3) {
      const h = chaseState.heli;
      const targetHX = chaseState.stealthTimer > 0 ? W * 0.5 : p.x;
      const targetHY = chaseState.stealthTimer > 0 ? H * 0.5 : p.y;
      h.x += (targetHX - h.x) * dt * 0.85;
      h.y += (targetHY - h.y) * dt * 0.85;
      h.ang += dt * 14;

      const spotGrad = ctx.createRadialGradient(h.x, h.y, 4, h.x, h.y, 72);
      spotGrad.addColorStop(0, "rgba(255, 255, 255, 0.22)");
      spotGrad.addColorStop(1, "rgba(56, 189, 248, 0)");
      ctx.fillStyle = spotGrad;
      ctx.beginPath();
      ctx.arc(h.x, h.y, 72, 0, Math.PI * 2);
      ctx.fill();

      // Helicopter Rotor Crosshair
      ctx.save();
      ctx.translate(h.x - 18, h.y - 22);
      ctx.strokeStyle = "rgba(226, 232, 240, 0.7)";
      ctx.lineWidth = 1.5;
      ctx.rotate(h.ang);
      ctx.beginPath();
      ctx.moveTo(-14, 0); ctx.lineTo(14, 0);
      ctx.moveTo(0, -14); ctx.lineTo(0, 14);
      ctx.stroke();
      ctx.restore();
    }

    // Draw Player Getaway Coupe
    const carColor = chaseState.carColors[chaseState.colorIdx];
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.ang);

    // Twin Blue Nitro Flames!
    if (chaseState.nitroTimer > 0) {
      ctx.fillStyle = "#00f0ff";
      ctx.shadowColor = "#00f0ff";
      ctx.shadowBlur = 16;
      const fLen = 14 + Math.random() * 10;
      ctx.beginPath();
      ctx.moveTo(-10, -3); ctx.lineTo(-10 - fLen, -1.5); ctx.lineTo(-10, 0);
      ctx.moveTo(-10, 3);  ctx.lineTo(-10 - fLen, 1.5);  ctx.lineTo(-10, 0);
      ctx.fill();
    }

    ctx.shadowColor = carColor;
    ctx.shadowBlur = 16;
    ctx.fillStyle = carColor;
    ctx.beginPath();
    ctx.roundRect(-10, -5.5, 20, 11, 3);
    ctx.fill();
    ctx.fillStyle = "#040814";
    ctx.fillRect(-3, -4, 7, 8);
    ctx.restore();

    chaseState.evadeScore += dt * chaseState.heat * 45;
    const statusTxt = chaseState.stealthTimer > 0 ? "STEALTH INCOGNITO" : `HEAT ${chaseState.heat} PURSUIT`;
    const statusCls = chaseState.stealthTimer > 0 ? "good" : chaseState.heat >= 4 ? "hot" : "warn";

    telemetryStrip.innerHTML = `
      <div class="t-pill"><span class="k">STATUS</span><span class="v ${statusCls}">${statusTxt}</span></div>
      <div class="t-pill"><span class="k">DRIVER</span><span class="v">${chaseState.autoDrive ? "AI AUTO-EVADE" : "PLAYER CONTROL"}</span></div>
      <div class="t-pill"><span class="k">ACTIVE UNITS</span><span class="v">${chaseState.cops.length} + ${chaseState.heat >= 3 ? "AIR-ONE" : "GROUND"}</span></div>
      <div class="t-pill"><span class="k">GETAWAY BOUNTY</span><span class="v good">$${Math.floor(chaseState.evadeScore).toLocaleString()}</span></div>
    `;
  }

  // =========================================================================
  // MODE 3: MOVER 5.8 — PHYSICS, SHOCKWAVES & BODYCAM OPTICS LAB
  // =========================================================================
  const physState = {
    bulletTime: false,
    bodycamHud: true,
    showVectors: true,
    gravity: 1.0,
    shake: 0,
    blocks: [],
    sparks: [],
    waves: [],
    ragdoll: { nodes: [], sticks: [] }
  };

  function rebuildPhysicsScene() {
    physState.blocks = [];
    physState.sparks = [];
    physState.waves = [];

    // 3 Neon Destructible Towers
    const towerXs = [260, 550, 830];
    const colors = ["#00f0ff", "#a855f7", "#00ff9d"];
    towerXs.forEach((tx, tIdx) => {
      for (let row = 0; row < 6; row++) {
        for (let col = -1; col <= 1; col++) {
          physState.blocks.push({
            x: tx + col * 36,
            y: H - 48 - row * 34,
            vx: 0,
            vy: 0,
            w: 32,
            h: 30,
            ang: 0,
            vang: 0,
            color: colors[(tIdx + row) % colors.length]
          });
        }
      }
    });

    // Articulated Mover 5.8 Kinematic Ragdoll Test Rig in center-top platform
    const rx = 550;
    const ry = 175;
    const nodes = [
      { x: rx, y: ry - 34, oldX: rx, oldY: ry - 34, r: 9 },      // 0: Head
      { x: rx, y: ry - 14, oldX: rx, oldY: ry - 14, r: 6 },      // 1: Shoulders
      { x: rx, y: ry + 16, oldX: rx, oldY: ry + 16, r: 7 },      // 2: Pelvis
      { x: rx - 22, y: ry + 4, oldX: rx - 22, oldY: ry + 4, r: 5 }, // 3: L Hand
      { x: rx + 22, y: ry + 4, oldX: rx + 22, oldY: ry + 4, r: 5 }, // 4: R Hand
      { x: rx - 14, y: ry + 50, oldX: rx - 14, oldY: ry + 50, r: 5 }, // 5: L Foot
      { x: rx + 14, y: ry + 50, oldX: rx + 14, oldY: ry + 50, r: 5 }  // 6: R Foot
    ];
    const pairs = [[0, 1], [1, 2], [1, 3], [1, 4], [2, 5], [2, 6], [0, 2]];
    const sticks = pairs.map(([a, b]) => ({
      a,
      b,
      len: Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y)
    }));
    physState.ragdoll = { nodes, sticks };
  }

  function triggerPhysicsBlast(bx, by, power) {
    physState.waves.push({ x: bx, y: by, r: 10, maxR: 230 * power, alpha: 1 });
    physState.shake = Math.min(14, 9 * power);
    if (window.GabrielSFX) window.GabrielSFX.blast();

    physState.blocks.forEach((b) => {
      const dx = b.x - bx;
      const dy = b.y - by;
      const dist = Math.max(24, Math.hypot(dx, dy));
      if (dist < 260) {
        const force = ((260 - dist) / 260) * 680 * power;
        b.vx += (dx / dist) * force;
        b.vy += (dy / dist) * force - 160;
        b.vang += (Math.random() - 0.5) * 14;
      }
    });

    physState.ragdoll.nodes.forEach((n) => {
      const dx = n.x - bx;
      const dy = n.y - by;
      const dist = Math.max(20, Math.hypot(dx, dy));
      if (dist < 280) {
        const impulse = ((280 - dist) / 280) * 26 * power;
        n.oldX -= (dx / dist) * impulse;
        n.oldY -= (dy / dist) * impulse - 6;
      }
    });

    for (let i = 0; i < 28; i++) {
      const a = Math.random() * Math.PI * 2;
      const s = 90 + Math.random() * 380;
      physState.sparks.push({
        x: bx,
        y: by,
        vx: Math.cos(a) * s,
        vy: Math.sin(a) * s,
        life: 0.7 + Math.random() * 0.6
      });
    }
  }

  function updateAndDrawPhysics(rawDt, now) {
    const timeScale = physState.bulletTime ? 0.22 : 1.0;
    const dt = rawDt * timeScale;
    const floorY = H - 32;

    ctx.save();
    if (physState.shake > 0.2) {
      ctx.translate((Math.random() - 0.5) * physState.shake, (Math.random() - 0.5) * physState.shake);
      physState.shake *= 0.88;
    }

    ctx.fillStyle = "#050811";
    ctx.fillRect(0, 0, W, H);

    // Arena background grid
    ctx.strokeStyle = "rgba(0, 240, 255, 0.06)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 50) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, floorY); ctx.stroke();
    }
    for (let y = 0; y < floorY; y += 50) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Floor Beam
    ctx.fillStyle = "#0c162d";
    ctx.fillRect(0, floorY, W, H - floorY);
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(W, floorY);
    ctx.stroke();

    // Update Rigid Blocks
    const grav = 680 * physState.gravity;
    for (let i = 0; i < physState.blocks.length; i++) {
      const b = physState.blocks[i];
      b.vy += grav * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.ang += b.vang * dt;
      b.vx *= 0.992;
      b.vang *= 0.98;

      if (b.y + b.h * 0.5 > floorY) {
        b.y = floorY - b.h * 0.5;
        b.vy = -b.vy * 0.42;
        b.vx *= 0.84;
        b.vang *= 0.78;
        if (Math.abs(b.vy) < 14) b.vy = 0;
      }
      if (b.x < 20) { b.x = 20; b.vx = Math.abs(b.vx) * 0.6; }
      if (b.x > W - 20) { b.x = W - 20; b.vx = -Math.abs(b.vx) * 0.6; }

      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.ang);
      ctx.fillStyle = "rgba(12, 22, 44, 0.88)";
      ctx.strokeStyle = b.color;
      ctx.lineWidth = 1.6;
      ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h);
      ctx.restore();

      // Velocity Vector Arrows!
      const spd = Math.hypot(b.vx, b.vy);
      if (physState.showVectors && spd > 32) {
        ctx.strokeStyle = "#ffb800";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + b.vx * 0.11, b.y + b.vy * 0.11);
        ctx.stroke();
      }
    }

    // Simple block-to-block relaxation so rubble piles up dynamically
    for (let i = 0; i < physState.blocks.length; i++) {
      for (let j = i + 1; j < physState.blocks.length; j++) {
        const a = physState.blocks[i];
        const b = physState.blocks[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = 30;
        const dist = Math.hypot(dx, dy);
        if (dist < minDist && dist > 0.01) {
          const overlap = (minDist - dist) * 0.5;
          const nx = dx / dist;
          const ny = dy / dist;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;
          const rvx = b.vx - a.vx;
          const rvy = b.vy - a.vy;
          const sepVel = rvx * nx + rvy * ny;
          if (sepVel < 0) {
            const imp = sepVel * 0.45;
            a.vx += nx * imp;
            a.vy += ny * imp;
            b.vx -= nx * imp;
            b.vy -= ny * imp;
          }
        }
      }
    }

    // Update Mover 5.8 Ragdoll Rig (Verlet Integration)
    const rd = physState.ragdoll;
    rd.nodes.forEach((n) => {
      const vx = (n.x - n.oldX) * 0.985;
      const vy = (n.y - n.oldY) * 0.985;
      n.oldX = n.x;
      n.oldY = n.y;
      n.x += vx * timeScale;
      n.y += vy * timeScale + 0.36 * physState.gravity * timeScale;
      if (n.y + n.r > floorY) {
        n.y = floorY - n.r;
        n.oldX = n.x - vx * 0.7;
      }
      if (n.x < 20) n.x = 20;
      if (n.x > W - 20) n.x = W - 20;
    });

    for (let iter = 0; iter < 4; iter++) {
      rd.sticks.forEach((s) => {
        const na = rd.nodes[s.a];
        const nb = rd.nodes[s.b];
        const dx = nb.x - na.x;
        const dy = nb.y - na.y;
        const d = Math.max(0.1, Math.hypot(dx, dy));
        const diff = (s.len - d) / d * 0.5;
        na.x -= dx * diff;
        na.y -= dy * diff;
        nb.x += dx * diff;
        nb.y += dy * diff;
      });
    }

    // Draw Ragdoll Rig
    ctx.strokeStyle = "#00ff9d";
    ctx.lineWidth = 3;
    rd.sticks.forEach((s, idx) => {
      if (idx === 6) return; // structural brace
      const na = rd.nodes[s.a];
      const nb = rd.nodes[s.b];
      ctx.beginPath();
      ctx.moveTo(na.x, na.y);
      ctx.lineTo(nb.x, nb.y);
      ctx.stroke();
    });
    ctx.fillStyle = "#00f0ff";
    ctx.beginPath();
    ctx.arc(rd.nodes[0].x, rd.nodes[0].y, rd.nodes[0].r, 0, Math.PI * 2);
    ctx.fill();

    // Shockwave Rings
    for (let i = physState.waves.length - 1; i >= 0; i--) {
      const w = physState.waves[i];
      w.r += 520 * dt;
      w.alpha = Math.max(0, 1 - w.r / w.maxR);
      ctx.strokeStyle = `rgba(0, 240, 255, ${w.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
      if (w.r >= w.maxR) physState.waves.splice(i, 1);
    }

    // Sparks
    for (let i = physState.sparks.length - 1; i >= 0; i--) {
      const sp = physState.sparks[i];
      sp.vy += grav * 0.6 * dt;
      sp.x += sp.vx * dt;
      sp.y += sp.vy * dt;
      sp.life -= dt;
      if (sp.y > floorY) {
        sp.y = floorY;
        sp.vy = -sp.vy * 0.5;
      }
      if (sp.life <= 0) {
        physState.sparks.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(255, 184, 0, ${Math.min(1, sp.life)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(sp.x, sp.y);
      ctx.lineTo(sp.x - sp.vx * 0.025, sp.y - sp.vy * 0.025);
      ctx.stroke();
    }

    // Bodycam Tactical Lens Overlay (Inspired by Gabriel's Bodycam + Mover 5.8 sandbox!)
    if (physState.bodycamHud) {
      const vig = ctx.createRadialGradient(W / 2, H / 2, W * 0.28, W / 2, H / 2, W * 0.56);
      vig.addColorStop(0, "rgba(0,0,0,0)");
      vig.addColorStop(1, "rgba(0,0,0,0.52)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);

      // Corner viewfinder brackets
      ctx.strokeStyle = "rgba(226, 232, 240, 0.55)";
      ctx.lineWidth = 2;
      const m = 22;
      const L = 26;
      ctx.beginPath();
      ctx.moveTo(m, m + L); ctx.lineTo(m, m); ctx.lineTo(m + L, m);
      ctx.moveTo(W - m - L, m); ctx.lineTo(W - m, m); ctx.lineTo(W - m, m + L);
      ctx.moveTo(m, H - m - L); ctx.lineTo(m, H - m); ctx.lineTo(m + L, H - m);
      ctx.moveTo(W - m - L, H - m); ctx.lineTo(W - m, H - m); ctx.lineTo(W - m, H - m - L);
      ctx.stroke();

      // Blinking REC & Timestamp
      if (Math.floor(now / 500) % 2 === 0) {
        ctx.fillStyle = "#ff2a5f";
        ctx.beginPath();
        ctx.arc(44, 44, 5.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#f1f5f9";
      ctx.font = "600 12px 'JetBrains Mono', monospace";
      ctx.fillText("REC // AXON-SIM MOVER 5.8 • FOV 118°", 58, 48);
      const clock = new Date().toTimeString().slice(0, 8);
      ctx.fillStyle = "rgba(203, 213, 225, 0.8)";
      ctx.fillText(`CAM-01  ${clock}  BAT 98%`, W - 235, 48);
    }

    ctx.restore();

    const activeKinetic = physState.blocks.filter((b) => Math.hypot(b.vx, b.vy) > 25).length;
    telemetryStrip.innerHTML = `
      <div class="t-pill"><span class="k">TIME DILATION</span><span class="v ${physState.bulletTime ? "warn" : "good"}">${physState.bulletTime ? "0.22x BULLET-TIME" : "1.00x REALTIME"}</span></div>
      <div class="t-pill"><span class="k">RIGID BODIES</span><span class="v">${physState.blocks.length} + MOVER RIG</span></div>
      <div class="t-pill"><span class="k">ACTIVE VECTORS</span><span class="v">${activeKinetic} IN MOTION</span></div>
      <div class="t-pill"><span class="k">OPTICS</span><span class="v">${physState.bodycamHud ? "BODYCAM 118°" : "CLEAN VIEW"}</span></div>
    `;
  }

  // =========================================================================
  // CONTROLS UI RENDERER PER MODE
  // =========================================================================
  function renderControlsForMode(mode) {
    if (mode === "f1") {
      hintPill.textContent = "Drag Aero Downforce or Wet Grip to see the AI recompute braking zones live!";
      controlsPanel.innerHTML = `
        <div class="ctrl-group">
          <label>AERO DOWNFORCE (Cl·A) <span class="val" id="valDownforce">${f1State.downforce.toFixed(1)}</span></label>
          <input type="range" id="rngDownforce" min="1.0" max="5.0" step="0.2" value="${f1State.downforce}" />
        </div>
        <div class="ctrl-group">
          <label>TRACK GRIP (WET → SLICK) <span class="val" id="valGrip">${f1State.grip.toFixed(2)}</span></label>
          <input type="range" id="rngGrip" min="0.55" max="1.40" step="0.05" value="${f1State.grip}" />
        </div>
        <div class="ctrl-group">
          <label>AI RIVAL SKILL <span class="val" id="valSkill">${f1State.aiSkill}%</span></label>
          <input type="range" id="rngSkill" min="20" max="100" step="5" value="${f1State.aiSkill}" />
        </div>
        <button type="button" class="lab-btn ${f1State.drsEnabled ? "active" : ""}" id="btnDrs">DRS ZONES: ${f1State.drsEnabled ? "ON" : "OFF"}</button>
        <button type="button" class="lab-btn" id="btnRainPreset">🌧️ MONSOON TEST</button>
      `;

      document.getElementById("rngDownforce").addEventListener("input", (e) => {
        f1State.downforce = parseFloat(e.target.value);
        document.getElementById("valDownforce").textContent = f1State.downforce.toFixed(1);
        solveF1RacingLine();
      });
      document.getElementById("rngGrip").addEventListener("input", (e) => {
        f1State.grip = parseFloat(e.target.value);
        document.getElementById("valGrip").textContent = f1State.grip.toFixed(2);
        solveF1RacingLine();
      });
      document.getElementById("rngSkill").addEventListener("input", (e) => {
        f1State.aiSkill = parseInt(e.target.value, 10);
        document.getElementById("valSkill").textContent = `${f1State.aiSkill}%`;
      });
      document.getElementById("btnDrs").addEventListener("click", (e) => {
        f1State.drsEnabled = !f1State.drsEnabled;
        e.currentTarget.classList.toggle("active", f1State.drsEnabled);
        e.currentTarget.textContent = `DRS ZONES: ${f1State.drsEnabled ? "ON" : "OFF"}`;
        solveF1RacingLine();
        if (window.GabrielSFX) window.GabrielSFX.click();
      });
      document.getElementById("btnRainPreset").addEventListener("click", () => {
        f1State.grip = f1State.grip > 0.75 ? 0.60 : 1.25;
        renderControlsForMode("f1");
        solveF1RacingLine();
        if (window.GabrielSFX) window.GabrielSFX.click();
      });
    } else if (mode === "chase") {
      hintPill.textContent = "Click arena for Nitro • Toggle Player Steering (Mouse / WASD) or watch AI Auto-Evade!";
      controlsPanel.innerHTML = `
        <div class="ctrl-group">
          <label>POLICE HEAT LEVEL <span class="val" id="valHeat">HEAT ${chaseState.heat}</span></label>
          <input type="range" id="rngHeat" min="1" max="5" step="1" value="${chaseState.heat}" />
        </div>
        <button type="button" class="lab-btn ${!chaseState.autoDrive ? "active" : ""}" id="btnDriverMode">
          ${chaseState.autoDrive ? "🎮 TAKE WHEEL (MOUSE/WASD)" : "🤖 ENABLE AI AUTO-EVADE"}
        </button>
        <button type="button" class="lab-btn" id="btnChaseNitro">⚡ NITRO BURST</button>
        <button type="button" class="lab-btn" id="btnChasePaint">🎨 PAINT &amp; SPRAY STEALTH</button>
        <button type="button" class="lab-btn ${chaseState.showVectors ? "active" : ""}" id="btnChaseVec">
          AI SIGHT CONES: ${chaseState.showVectors ? "ON" : "OFF"}
        </button>
      `;

      document.getElementById("rngHeat").addEventListener("input", (e) => {
        chaseState.heat = parseInt(e.target.value, 10);
        document.getElementById("valHeat").textContent = `HEAT ${chaseState.heat}`;
      });
      document.getElementById("btnDriverMode").addEventListener("click", () => {
        chaseState.autoDrive = !chaseState.autoDrive;
        renderControlsForMode("chase");
        if (window.GabrielSFX) window.GabrielSFX.click();
      });
      document.getElementById("btnChaseNitro").addEventListener("click", triggerChaseNitro);
      document.getElementById("btnChasePaint").addEventListener("click", triggerPaintShop);
      document.getElementById("btnChaseVec").addEventListener("click", (e) => {
        chaseState.showVectors = !chaseState.showVectors;
        e.currentTarget.classList.toggle("active", chaseState.showVectors);
        e.currentTarget.textContent = `AI SIGHT CONES: ${chaseState.showVectors ? "ON" : "OFF"}`;
      });
    } else if (mode === "physics") {
      hintPill.textContent = "Click anywhere inside the arena to fire a kinetic shockwave through the towers & Mover rig!";
      controlsPanel.innerHTML = `
        <div class="ctrl-group">
          <label>GRAVITY <span class="val" id="valGrav">${physState.gravity.toFixed(1)}G</span></label>
          <input type="range" id="rngGrav" min="0.0" max="2.0" step="0.1" value="${physState.gravity}" />
        </div>
        <button type="button" class="lab-btn ${physState.bulletTime ? "active" : ""}" id="btnBulletTime">
          ⏱️ BULLET-TIME (0.2x): ${physState.bulletTime ? "ON" : "OFF"}
        </button>
        <button type="button" class="lab-btn ${physState.bodycamHud ? "active" : ""}" id="btnBodycam">
          📹 BODYCAM HUD: ${physState.bodycamHud ? "ON" : "OFF"}
        </button>
        <button type="button" class="lab-btn danger" id="btnMegaBlast">💥 CENTER MEGA-PULSE</button>
        <button type="button" class="lab-btn" id="btnRebuild">🔄 REBUILD TOWERS</button>
      `;

      document.getElementById("rngGrav").addEventListener("input", (e) => {
        physState.gravity = parseFloat(e.target.value);
        document.getElementById("valGrav").textContent = `${physState.gravity.toFixed(1)}G`;
      });
      document.getElementById("btnBulletTime").addEventListener("click", (e) => {
        physState.bulletTime = !physState.bulletTime;
        e.currentTarget.classList.toggle("active", physState.bulletTime);
        e.currentTarget.textContent = `⏱️ BULLET-TIME (0.2x): ${physState.bulletTime ? "ON" : "OFF"}`;
        if (window.GabrielSFX) window.GabrielSFX.click();
      });
      document.getElementById("btnBodycam").addEventListener("click", (e) => {
        physState.bodycamHud = !physState.bodycamHud;
        e.currentTarget.classList.toggle("active", physState.bodycamHud);
        e.currentTarget.textContent = `📹 BODYCAM HUD: ${physState.bodycamHud ? "ON" : "OFF"}`;
      });
      document.getElementById("btnMegaBlast").addEventListener("click", () => {
        triggerPhysicsBlast(550, 360, 1.45);
      });
      document.getElementById("btnRebuild").addEventListener("click", () => {
        rebuildPhysicsScene();
        if (window.GabrielSFX) window.GabrielSFX.click();
      });
    }
  }

  function switchLabMode(mode) {
    activeMode = mode;
    tabBtns.forEach((btn) => {
      const isMatch = btn.dataset.mode === mode;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", isMatch ? "true" : "false");
    });
    renderControlsForMode(mode);
  }

  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      switchLabMode(btn.dataset.mode);
      if (window.GabrielSFX) window.GabrielSFX.click();
    });
  });

  // Expose switcher so Concept Cards can jump straight into the matching simulation!
  window.switchGabrielLabMode = function (mode) {
    switchLabMode(mode);
    const labSection = document.getElementById("ai-lab");
    if (labSection) labSection.scrollIntoView({ behavior: "smooth" });
  };

  // Initialize all 3 simulations
  buildF1Circuit();
  syncChaseCops();
  rebuildPhysicsScene();
  renderControlsForMode("f1");

  let lastFrame = performance.now();
  function loopLab(now) {
    const dt = Math.max(0.001, Math.min(0.05, (now - lastFrame) / 1000));
    lastFrame = now;

    if (activeMode === "f1") updateAndDrawF1(dt, now);
    else if (activeMode === "chase") updateAndDrawChase(dt, now);
    else if (activeMode === "physics") updateAndDrawPhysics(dt, now);

    requestAnimationFrame(loopLab);
  }
  requestAnimationFrame(loopLab);
})();
