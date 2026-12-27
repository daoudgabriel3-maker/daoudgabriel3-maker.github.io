/**
 * HERO 3D PERSPECTIVE CYBER-CITY + HOLO-CORE EMBLEM (hero-visual.js)
 * Zero-dependency 60fps interactive 3D projection engine with:
 * - Mouse camera banking
 * - Hold-Nitro Overdrive warp streaks (Button or Shift key)
 * - 3 Weather/Visual Biomes: Neon Night, Storm FX (with lightning!), Cyber Grid
 * - Interactive 3D Rotating Icosahedron AI Core in the Creator Telemetry Card
 */
(function () {
  const heroCanvas = document.getElementById("heroCanvas");
  const holoCanvas = document.getElementById("holoEmblemCanvas");
  if (!heroCanvas) return;

  const ctx = heroCanvas.getContext("2d");
  const speedEl = document.getElementById("heroSpeedVal");
  const nitroFillEl = document.getElementById("heroNitroFill");
  const nitroBtn = document.getElementById("nitroBtn");
  const biomeBtns = document.querySelectorAll(".biome-btn");

  let W = 0;
  let H = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  function resizeHero() {
    const rect = heroCanvas.parentElement.getBoundingClientRect();
    W = Math.max(320, rect.width);
    H = Math.max(460, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    heroCanvas.width = Math.floor(W * dpr);
    heroCanvas.height = Math.floor(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resizeHero);
  resizeHero();

  // State
  let biome = "neon"; // 'neon' | 'storm' | 'solar'
  let nitroActive = false;
  let nitroFuel = 100;
  let currentSpeed = 148; // km/h
  let worldZ = 0;
  let mouseX = 0;
  let mouseY = 0;
  let smoothCamX = 0;
  let smoothCamY = 0;
  let lightningFlash = 0;
  let lightningBolt = null;

  // Procedural 3D Buildings along left & right boulevard corridors
  const BUILDINGS_COUNT = 54;
  const MAX_Z = 2600;
  const buildings = [];

  function makeBuilding(zPos) {
    const side = Math.random() < 0.5 ? -1 : 1;
    const laneOffset = 210 + Math.random() * 680;
    return {
      x: side * laneOffset,
      w: 75 + Math.random() * 130,
      h: 110 + Math.random() * 380,
      d: 90 + Math.random() * 130,
      z: zPos,
      hueShift: Math.random(),
      hasAntenna: Math.random() > 0.6
    };
  }

  for (let i = 0; i < BUILDINGS_COUNT; i++) {
    buildings.push(makeBuilding((i / BUILDINGS_COUNT) * MAX_Z + 80));
  }

  // Traffic / AI data packets streaming along highway lanes
  const STREAMERS = Array.from({ length: 34 }, () => ({
    lane: (Math.floor(Math.random() * 6) - 2.5) * 58,
    z: Math.random() * MAX_Z,
    speedMul: 0.6 + Math.random() * 1.1,
    isOncoming: Math.random() > 0.5
  }));

  // Rain particles for Storm FX
  const RAIN = Array.from({ length: 90 }, () => ({
    x: Math.random(),
    y: Math.random(),
    len: 12 + Math.random() * 20,
    spd: 0.015 + Math.random() * 0.02
  }));

  // Controls
  function setNitro(state) {
    if (state && nitroFuel > 5) {
      if (!nitroActive && window.GabrielSFX) window.GabrielSFX.nitro();
      nitroActive = true;
      if (nitroBtn) nitroBtn.classList.add("active");
    } else {
      nitroActive = false;
      if (nitroBtn) nitroBtn.classList.remove("active");
    }
  }

  if (nitroBtn) {
    nitroBtn.addEventListener("mousedown", () => setNitro(true));
    nitroBtn.addEventListener("touchstart", (e) => {
      e.preventDefault();
      setNitro(true);
    });
  }
  window.addEventListener("mouseup", () => setNitro(false));
  window.addEventListener("touchend", () => setNitro(false));
  window.addEventListener("keydown", (e) => {
    if (e.key === "Shift" && document.activeElement.tagName !== "INPUT" && document.activeElement.tagName !== "TEXTAREA") {
      setNitro(true);
    }
  });
  window.addEventListener("keyup", (e) => {
    if (e.key === "Shift") setNitro(false);
  });

  biomeBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      biomeBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      biome = btn.dataset.biome || "neon";
      if (biome === "storm") triggerLightning();
      if (window.GabrielSFX) window.GabrielSFX.click();
    });
  });

  window.addEventListener("mousemove", (e) => {
    mouseX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    mouseY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  });

  function triggerLightning() {
    lightningFlash = 0.85;
    const startX = W * (0.3 + Math.random() * 0.5);
    const pts = [{ x: startX, y: 0 }];
    let cx = startX;
    let cy = 0;
    while (cy < H * 0.52) {
      cx += (Math.random() - 0.5) * 65;
      cy += 22 + Math.random() * 34;
      pts.push({ x: cx, y: cy });
    }
    lightningBolt = pts;
  }

  function project3D(x, y, z, horizonY, fov) {
    const safeZ = Math.max(15, z);
    const scale = fov / safeZ;
    return {
      sx: W * 0.58 + (x - smoothCamX) * scale,
      sy: horizonY - (y - smoothCamY) * scale,
      scale
    };
  }

  function getPalette() {
    if (biome === "storm") {
      return {
        skyTop: "#040712",
        skyHorizon: "#102347",
        grid: "rgba(56, 189, 248, 0.28)",
        bldgEdge: "#38bdf8",
        bldgAlt: "#818cf8",
        sunA: "rgba(56, 189, 248, 0.25)",
        sunB: "rgba(99, 102, 241, 0.0)"
      };
    }
    if (biome === "solar") {
      return {
        skyTop: "#090418",
        skyHorizon: "#2e1045",
        grid: "rgba(244, 63, 94, 0.34)",
        bldgEdge: "#ff2a5f",
        bldgAlt: "#ffb800",
        sunA: "rgba(255, 184, 0, 0.42)",
        sunB: "rgba(255, 42, 95, 0.0)"
      };
    }
    return {
      skyTop: "#040711",
      skyHorizon: "#0c1d3d",
      grid: "rgba(0, 240, 255, 0.28)",
      bldgEdge: "#00f0ff",
      bldgAlt: "#a855f7",
      sunA: "rgba(0, 240, 255, 0.32)",
      sunB: "rgba(168, 85, 247, 0.0)"
    };
  }

  let lastTime = performance.now();

  function renderHero(now) {
    const dt = Math.max(0.001, Math.min(0.05, (now - lastTime) / 1000));
    lastTime = now;

    // Nitro & Speed physics
    if (nitroActive && nitroFuel > 0) {
      nitroFuel = Math.max(0, nitroFuel - dt * 28);
      if (nitroFuel <= 0) setNitro(false);
    } else {
      nitroFuel = Math.min(100, nitroFuel + dt * 16);
    }

    const targetSpeed = nitroActive ? 342 : 148;
    currentSpeed += (targetSpeed - currentSpeed) * Math.min(1, dt * 5.5);
    const forwardStep = currentSpeed * dt * 4.4;
    worldZ = (worldZ + forwardStep) % 120;

    if (speedEl) speedEl.textContent = `${Math.round(currentSpeed)} KM/H`;
    if (nitroFillEl) nitroFillEl.style.width = `${nitroFuel.toFixed(0)}%`;

    smoothCamX += (mouseX * 110 - smoothCamX) * 0.06;
    smoothCamY += (-mouseY * 35 + 75 - smoothCamY) * 0.06;

    const pal = getPalette();
    const horizonY = H * 0.52;
    const fov = 360;

    // Sky Gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, horizonY);
    skyGrad.addColorStop(0, pal.skyTop);
    skyGrad.addColorStop(1, pal.skyHorizon);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, horizonY);

    // Horizon Energy Core / Synth Sun
    const sunX = W * 0.58 - smoothCamX * 0.15;
    const sunGrad = ctx.createRadialGradient(sunX, horizonY, 10, sunX, horizonY, 210);
    sunGrad.addColorStop(0, pal.sunA);
    sunGrad.addColorStop(1, pal.sunB);
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(sunX, horizonY, 210, 0, Math.PI * 2);
    ctx.fill();

    // Ground floor
    const floorGrad = ctx.createLinearGradient(0, horizonY, 0, H);
    floorGrad.addColorStop(0, "#070e20");
    floorGrad.addColorStop(1, "#04060d");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(0, horizonY, W, H - horizonY);

    // Perspective Highway & Telemetry Grid
    ctx.strokeStyle = pal.grid;
    ctx.lineWidth = 1;
    for (let lane = -900; lane <= 900; lane += 90) {
      const pNear = project3D(lane, 0, 35, horizonY, fov);
      const pFar = project3D(lane, 0, MAX_Z, horizonY, fov);
      ctx.beginPath();
      ctx.moveTo(pNear.sx, pNear.sy);
      ctx.lineTo(pFar.sx, pFar.sy);
      ctx.stroke();
    }

    for (let z = 120 - worldZ; z < MAX_Z; z += 120) {
      if (z < 25) continue;
      const pL = project3D(-1100, 0, z, horizonY, fov);
      const pR = project3D(1100, 0, z, horizonY, fov);
      ctx.globalAlpha = Math.max(0.06, 1 - z / MAX_Z);
      ctx.beginPath();
      ctx.moveTo(pL.sx, pL.sy);
      ctx.lineTo(pR.sx, pR.sy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Update & Sort 3D Wireframe Skyscrapers back-to-front
    for (let i = 0; i < buildings.length; i++) {
      buildings[i].z -= forwardStep;
      if (buildings[i].z < 40) {
        Object.assign(buildings[i], makeBuilding(MAX_Z));
      }
    }
    buildings.sort((a, b) => b.z - a.z);

    for (let i = 0; i < buildings.length; i++) {
      const b = buildings[i];
      const alpha = Math.min(0.9, Math.max(0.08, 1 - b.z / MAX_Z));
      const x1 = b.x - b.w * 0.5;
      const x2 = b.x + b.w * 0.5;

      const fBL = project3D(x1, 0, b.z, horizonY, fov);
      const fBR = project3D(x2, 0, b.z, horizonY, fov);
      const fTL = project3D(x1, b.h, b.z, horizonY, fov);
      const fTR = project3D(x2, b.h, b.z, horizonY, fov);

      const bTL = project3D(x1, b.h, b.z + b.d, horizonY, fov);
      const bTR = project3D(x2, b.h, b.z + b.d, horizonY, fov);

      ctx.fillStyle = `rgba(6, 11, 24, ${alpha * 0.92})`;
      ctx.beginPath();
      ctx.moveTo(fBL.sx, fBL.sy);
      ctx.lineTo(fBR.sx, fBR.sy);
      ctx.lineTo(fTR.sx, fTR.sy);
      ctx.lineTo(fTL.sx, fTL.sy);
      ctx.closePath();
      ctx.fill();

      const edgeColor = b.hueShift > 0.5 ? pal.bldgEdge : pal.bldgAlt;
      ctx.strokeStyle = edgeColor;
      ctx.globalAlpha = alpha * (nitroActive ? 0.95 : 0.62);
      ctx.lineWidth = nitroActive ? 1.5 : 1.1;
      ctx.stroke();

      // Roof wireframe lines
      ctx.beginPath();
      ctx.moveTo(fTL.sx, fTL.sy);
      ctx.lineTo(bTL.sx, bTL.sy);
      ctx.lineTo(bTR.sx, bTR.sy);
      ctx.lineTo(fTR.sx, fTR.sy);
      ctx.stroke();

      if (b.hasAntenna) {
        const antBase = project3D(b.x, b.h, b.z + b.d * 0.3, horizonY, fov);
        const antTip = project3D(b.x, b.h + 55, b.z + b.d * 0.3, horizonY, fov);
        ctx.beginPath();
        ctx.moveTo(antBase.sx, antBase.sy);
        ctx.lineTo(antTip.sx, antTip.sy);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    // Highway Light Trails (Nitro stretches trails into hyper-streaks!)
    const trailLen = nitroActive ? 220 : 75;
    for (let i = 0; i < STREAMERS.length; i++) {
      const s = STREAMERS[i];
      s.z -= forwardStep * s.speedMul;
      if (s.z < 30) s.z = MAX_Z;

      const p1 = project3D(s.lane, 6, s.z, horizonY, fov);
      const p2 = project3D(s.lane, 6, s.z + trailLen, horizonY, fov);
      ctx.strokeStyle = s.isOncoming ? "#00f0ff" : "#ff2a5f";
      ctx.lineWidth = Math.max(1.4, p1.scale * 5.5);
      ctx.globalAlpha = Math.min(0.95, 1 - s.z / MAX_Z);
      ctx.beginPath();
      ctx.moveTo(p1.sx, p1.sy);
      ctx.lineTo(p2.sx, p2.sy);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Storm Biome: Rain + Periodic Lightning Bolts!
    if (biome === "storm") {
      if (Math.random() < dt * 0.55) triggerLightning();

      ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
      ctx.lineWidth = 1.1;
      for (let i = 0; i < RAIN.length; i++) {
        const r = RAIN[i];
        r.y += r.spd * (nitroActive ? 2.1 : 1);
        r.x -= r.spd * 0.25;
        if (r.y > 1) {
          r.y = 0;
          r.x = Math.random();
        }
        if (r.x < 0) r.x = 1;
        const rx = r.x * W;
        const ry = r.y * H;
        ctx.beginPath();
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 6, ry + r.len);
        ctx.stroke();
      }
    }

    if (lightningFlash > 0) {
      ctx.fillStyle = `rgba(186, 230, 253, ${lightningFlash * 0.22})`;
      ctx.fillRect(0, 0, W, H);
      if (lightningBolt) {
        ctx.strokeStyle = `rgba(224, 242, 254, ${lightningFlash})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        lightningBolt.forEach((pt, idx) => {
          if (idx === 0) ctx.moveTo(pt.x, pt.y);
          else ctx.lineTo(pt.x, pt.y);
        });
        ctx.stroke();
      }
      lightningFlash = Math.max(0, lightningFlash - dt * 2.8);
    }

    // Nitro Edge Warp Vignette
    if (nitroActive) {
      const warp = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.2, W * 0.5, H * 0.5, W * 0.65);
      warp.addColorStop(0, "rgba(0, 240, 255, 0)");
      warp.addColorStop(1, "rgba(0, 240, 255, 0.16)");
      ctx.fillStyle = warp;
      ctx.fillRect(0, 0, W, H);
    }

    requestAnimationFrame(renderHero);
  }
  requestAnimationFrame(renderHero);

  // =========================================================================
  // 3D ROTATING HOLO-EMBLEM AI CORE (Creator Card — No Personal Photo Needed)
  // =========================================================================
  if (!holoCanvas) return;
  const hctx = holoCanvas.getContext("2d");
  const phi = (1 + Math.sqrt(5)) / 2;
  const rawVerts = [
    [-1, phi, 0], [1, phi, 0], [-1, -phi, 0], [1, -phi, 0],
    [0, -1, phi], [0, 1, phi], [0, -1, -phi], [0, 1, -phi],
    [phi, 0, -1], [phi, 0, 1], [-phi, 0, -1], [-phi, 0, 1]
  ].map(([x, y, z]) => {
    const len = Math.hypot(x, y, z);
    return [x / len, y / len, z / len];
  });

  const edges = [];
  for (let i = 0; i < rawVerts.length; i++) {
    for (let j = i + 1; j < rawVerts.length; j++) {
      const d = Math.hypot(
        rawVerts[i][0] - rawVerts[j][0],
        rawVerts[i][1] - rawVerts[j][1],
        rawVerts[i][2] - rawVerts[j][2]
      );
      if (d < 1.2) edges.push([i, j]);
    }
  }

  let rotX = 0.35;
  let rotY = 0.5;
  let dragging = false;
  let prevX = 0;
  let prevY = 0;

  holoCanvas.addEventListener("pointerdown", (e) => {
    dragging = true;
    prevX = e.clientX;
    prevY = e.clientY;
    holoCanvas.setPointerCapture(e.pointerId);
  });
  holoCanvas.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    rotY += (e.clientX - prevX) * 0.014;
    rotX += (e.clientY - prevY) * 0.014;
    prevX = e.clientX;
    prevY = e.clientY;
  });
  holoCanvas.addEventListener("pointerup", () => {
    dragging = false;
  });

  function renderHolo(now) {
    const t = now * 0.001;
    if (!dragging) {
      rotY += 0.012 + (nitroActive ? 0.035 : 0);
      rotX = 0.35 + Math.sin(t * 0.9) * 0.18;
    }

    const cw = holoCanvas.width;
    const ch = holoCanvas.height;
    hctx.clearRect(0, 0, cw, ch);

    const cx = cw / 2;
    const cy = ch / 2;
    const radius = 74 + Math.sin(t * 2.5) * 3;

    // Outer orbital telemetry ring
    hctx.save();
    hctx.translate(cx, cy);
    hctx.rotate(t * 0.45);
    hctx.strokeStyle = "rgba(0, 240, 255, 0.28)";
    hctx.setLineDash([8, 6]);
    hctx.lineWidth = 1.4;
    hctx.beginPath();
    hctx.arc(0, 0, 98, 0, Math.PI * 2);
    hctx.stroke();
    hctx.restore();

    // Inner glowing energy core
    const coreGlow = hctx.createRadialGradient(cx, cy, 4, cx, cy, 62);
    coreGlow.addColorStop(0, nitroActive ? "rgba(255, 42, 95, 0.7)" : "rgba(0, 240, 255, 0.6)");
    coreGlow.addColorStop(0.5, "rgba(168, 85, 247, 0.2)");
    coreGlow.addColorStop(1, "rgba(0, 240, 255, 0)");
    hctx.fillStyle = coreGlow;
    hctx.beginPath();
    hctx.arc(cx, cy, 62, 0, Math.PI * 2);
    hctx.fill();

    // Rotate 3D icosahedron vertices
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);

    const proj = rawVerts.map(([vx, vy, vz]) => {
      const x1 = vx * cosY - vz * sinY;
      const z1 = vx * sinY + vz * cosY;
      const y2 = vy * cosX - z1 * sinX;
      const z2 = vy * sinX + z1 * cosX;
      const p = 2.8 / (2.8 - z2 * 0.7);
      return {
        x: cx + x1 * radius * p * 0.68,
        y: cy + y2 * radius * p * 0.68,
        z: z2
      };
    });

    edges.forEach(([i, j]) => {
      const a = proj[i];
      const b = proj[j];
      const depthAlpha = 0.28 + ((a.z + b.z + 2) / 4) * 0.68;
      hctx.strokeStyle = nitroActive
        ? `rgba(255, 80, 140, ${depthAlpha})`
        : `rgba(0, 240, 255, ${depthAlpha})`;
      hctx.lineWidth = 1.6;
      hctx.beginPath();
      hctx.moveTo(a.x, a.y);
      hctx.lineTo(b.x, b.y);
      hctx.stroke();
    });

    proj.forEach((pt) => {
      const r = pt.z > 0 ? 3.2 : 2;
      hctx.fillStyle = pt.z > 0 ? "#00ff9d" : "rgba(168, 85, 247, 0.7)";
      hctx.beginPath();
      hctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      hctx.fill();
    });

    requestAnimationFrame(renderHolo);
  }
  requestAnimationFrame(renderHolo);
})();
