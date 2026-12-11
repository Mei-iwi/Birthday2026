/* =========================================================================
   HIỆU ỨNG MÂY TRÔI MỀM MẠI TƯƠNG TÁC & BOKEH LƠ LỬNG TRÊN NỀN HỒNG PASTEL
   (TRẢ VỀ HÀM CLEANUP CHO REACT useEffect)
   ========================================================================= */

export function initBokeh(canvas, { initialMode = "galaxy", onStarClick, onCloudClick, onAutoCloudWish } = {}) {
  if (!canvas) return { setMode: () => {}, destroy: () => {} };
  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let rafId = null;
  let mode = initialMode; // "galaxy" | "sky"

  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 768;
  const orbs = [];
  const ORB_COUNT = isMobile ? 16 : 28;

  // Tạo sẵn 3 sprite gradient offscreen 1 lần duy nhất để không phải gọi createRadialGradient mỗi khung hình (tối ưu FPS di động)
  function makeRadialSprite(stops) {
    const sc = document.createElement("canvas");
    sc.width = 128;
    sc.height = 128;
    const sctx = sc.getContext("2d");
    const g = sctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    stops.forEach(([pos, col]) => g.addColorStop(pos, col));
    sctx.fillStyle = g;
    sctx.fillRect(0, 0, 128, 128);
    return sc;
  }

  const cloudShadowSprite = makeRadialSprite([
    [0, "rgba(235, 148, 178, 0.55)"],
    [0.68, "rgba(235, 148, 178, 0.32)"],
    [1, "rgba(235, 148, 178, 0)"]
  ]);
  const cloudWhiteSprite = makeRadialSprite([
    [0, "rgba(255, 255, 255, 1)"],
    [0.66, "rgba(255, 250, 252, 0.92)"],
    [0.86, "rgba(255, 245, 249, 0.45)"],
    [1, "rgba(255, 255, 255, 0)"]
  ]);
  const bokehOrbSprite = makeRadialSprite([
    [0, "rgba(255, 255, 255, 1)"],
    [0.6, "rgba(255, 224, 235, 0.45)"],
    [1, "rgba(255, 255, 255, 0)"]
  ]);

  const clouds = [];
  const CLOUD_COUNT = 8;

  const stars = [];
  const STAR_COUNT = 125;

  // Tải & chuyển nét vẽ dê biển Ma Kết từ ảnh mẫu sang sắc hồng phấn (giữ nền ngân hà hiện tại)
  let capricornArtCanvas = null;
  const capricornSrcImg = new Image();
  capricornSrcImg.crossOrigin = "anonymous";
  capricornSrcImg.onload = () => {
    const oc = document.createElement("canvas");
    oc.width = capricornSrcImg.naturalWidth || 1024;
    oc.height = capricornSrcImg.naturalHeight || 576;
    const octx = oc.getContext("2d", { willReadFrequently: true });
    octx.drawImage(capricornSrcImg, 0, 0, oc.width, oc.height);

    const imgData = octx.getImageData(0, 0, oc.width, oc.height);
    const d = imgData.data;
    const w = oc.width;
    const h = oc.height;

    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const idx = (y * w + x) * 4;
        const r = d[idx];
        const g = d[idx + 1];
        const b = d[idx + 2];
        const brightness = 0.299 * r + 0.587 * g + 0.114 * b;

        // Chỉ giữ vùng giữa chứa hình vẽ dê biển Ma Kết & chữ Capricorn + ký hiệu bên dưới
        const nx = x / w;
        const ny = y / h;
        const inCenterArt = nx > 0.27 && nx < 0.73 && ny > 0.03 && ny < 0.96;

        if (!inCenterArt || brightness < 42) {
          d[idx + 3] = 0;
        } else {
          // Đổi sang sắc hồng phấn trắng hài hòa với nền ngân hà đen-hồng
          const norm = Math.min(1, (brightness - 42) / 160);
          d[idx] = 255;
          d[idx + 1] = Math.round(182 + norm * 48);
          d[idx + 2] = Math.round(206 + norm * 36);
          d[idx + 3] = Math.round(norm * 235);
        }
      }
    }
    octx.putImageData(imgData, 0, 0);
    capricornArtCanvas = oc;
  };
  capricornSrcImg.src = "./images/capricorn-art.jpg";

  function getArtBox() {
    const aspect = 1024 / 576;
    const maxW = width * 0.96;
    const maxH = height * 0.86;
    let artW = Math.min(maxW, maxH * aspect);
    // Trên màn hình dọc điện thoại, phóng to nhẹ vùng giữa để hình Ma Kết rõ nét
    if (width < height) {
      artW = Math.min(width * 1.48, maxH * aspect);
    }
    const artH = artW / aspect;
    return {
      x: width * 0.5 - artW * 0.5,
      y: height * 0.5 - artH * 0.5,
      w: artW,
      h: artH
    };
  }

  const milkyWayDust = [];
  const DUST_COUNT = 18;

  const shootingStars = [];
  const sparkles = [];
  const shockwaves = [];
  let activeStarPortal = null;
  let activeSwirlVortex = null;

  const pointer = { x: -9999, y: -9999, active: false };
  let parallaxX = 0;
  let parallaxY = 0;

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  // Khởi tạo đám mây phân bố đều khắp bầu trời (theo cột ngang & tầng cao xen kẽ)
  const yLanes = [0.14, 0.32, 0.20, 0.44, 0.16, 0.38, 0.26, 0.48];

  function createCloud(slotIdx) {
    const scale = 0.78 + (slotIdx % 3) * 0.22;
    const baseW = 210 * scale;
    const puffs = [
      { ox: -0.34 * baseW, oy: 0.06 * baseW, r: 0.24 * baseW, phase: Math.random() * 6.28 },
      { ox: -0.13 * baseW, oy: -0.10 * baseW, r: 0.32 * baseW, phase: Math.random() * 6.28 },
      { ox: 0.14 * baseW, oy: -0.07 * baseW, r: 0.30 * baseW, phase: Math.random() * 6.28 },
      { ox: 0.36 * baseW, oy: 0.07 * baseW, r: 0.22 * baseW, phase: Math.random() * 6.28 },
      { ox: 0.02 * baseW, oy: 0.09 * baseW, r: 0.28 * baseW, phase: Math.random() * 6.28 }
    ];
    const span = width + baseW * 1.4;
    const slotW = span / CLOUD_COUNT;
    const x = -baseW * 0.7 + slotIdx * slotW + slotW * (0.25 + Math.random() * 0.5);
    const laneY = yLanes[slotIdx % yLanes.length];

    return {
      slotIdx,
      x,
      y: height * (laneY + (Math.random() - 0.5) * 0.05),
      offsetX: 0,
      offsetY: 0,
      vx: 0,
      vy: 0,
      scaleBoost: 1,
      speed: 0.24 + (slotIdx % 4) * 0.07,
      alpha: 0.90 + Math.random() * 0.08,
      baseW,
      puffs,
      bobPhase: Math.random() * Math.PI * 2
    };
  }

  for (let i = 0; i < CLOUD_COUNT; i++) {
    clouds.push(createCloud(i));
  }

  // Khởi tạo các đốm sáng bokeh
  for (let i = 0; i < ORB_COUNT; i++) {
    orbs.push({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 8 + Math.random() * 30,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -0.15 - Math.random() * 0.32,
      alpha: 0.14 + Math.random() * 0.26,
      phase: Math.random() * Math.PI * 2
    });
  }

  // Chòm sao Ma Kết khớp đúng vị trí 8 ngôi sao sáng trên hình ảnh cung cấp
  const capricornCoords = [
    { ax: 0.358, ay: 0.578, r: 4.5, pinkTint: false }, // 0: Góc trái dưới (chân trước)
    { ax: 0.391, ay: 0.515, r: 4.1, pinkTint: true },  // 1: Ngực trái
    { ax: 0.505, ay: 0.435, r: 4.4, pinkTint: false }, // 2: Giữa thân
    { ax: 0.635, ay: 0.245, r: 4.1, pinkTint: true },  // 3: Cổ đuôi trên
    { ax: 0.644, ay: 0.162, r: 4.8, pinkTint: false }, // 4: Đỉnh đuôi trên
    { ax: 0.600, ay: 0.585, r: 3.7, pinkTint: true },  // 5: Đuôi phải dưới
    { ax: 0.589, ay: 0.625, r: 4.2, pinkTint: false }, // 6: Đỉnh dưới phải
    { ax: 0.468, ay: 0.630, r: 4.0, pinkTint: true }   // 7: Đáy dưới giữa
  ];
  const capricornEdges = [
    [0, 1], [1, 2], [2, 3], [3, 4],
    [4, 5], [5, 6], [6, 7], [7, 0]
  ];

  // Khởi tạo các vì sao 3D: 8 sao đầu thuộc chòm sao Ma Kết, còn lại là sao nền
  for (let i = 0; i < STAR_COUNT; i++) {
    if (i < capricornCoords.length) {
      const c = capricornCoords[i];
      stars.push({
        ax: c.ax,
        ay: c.ay,
        z: 0.85,
        r: c.r,
        isHero: true,
        alpha: 0.98,
        speed: 0.0018 + (i % 3) * 0.0005,
        phase: i * 0.7,
        pinkTint: c.pinkTint
      });
    } else {
      stars.push({
        rx: 0.04 + Math.random() * 0.92,
        ry: 0.04 + Math.random() * 0.92,
        z: 0.2 + Math.random() * 0.55,
        r: 0.9 + Math.random() * 1.4,
        isHero: false,
        alpha: 0.32 + Math.random() * 0.48,
        speed: 0.0012 + Math.random() * 0.003,
        phase: Math.random() * Math.PI * 2,
        pinkTint: Math.random() > 0.55
      });
    }
  }

  for (let i = 0; i < DUST_COUNT; i++) {
    const tPos = i / (DUST_COUNT - 1);
    milkyWayDust.push({
      tPos,
      offset: (Math.random() - 0.5) * 0.14,
      r: 70 + Math.random() * 110,
      alpha: 0.06 + Math.random() * 0.09,
      phase: Math.random() * Math.PI * 2
    });
  }

  function spawnSparkles(x, y, count = 6, color = "255, 255, 255") {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.6 + Math.random() * 2.0;
      sparkles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 0.4,
        r: 2 + Math.random() * 3.5,
        life: 1,
        color
      });
    }
  }

  let lastTrailTime = 0;
  function onPointerMove(e) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;

    const now = performance.now();
    if (now - lastTrailTime > 45) {
      lastTrailTime = now;
      spawnSparkles(pointer.x, pointer.y, 1, "255, 182, 193");
    }
  }

  let autoWishTimer = null;
  function scheduleAutoWish() {
    clearTimeout(autoWishTimer);
    autoWishTimer = setTimeout(() => {
      if (mode === "sky" && onAutoCloudWish) {
        const visibleClouds = clouds.filter((c) => {
          const cx = c.x + c.offsetX;
          return cx > 90 && cx < width - 90;
        });
        if (visibleClouds.length > 0) {
          const picked = visibleClouds[Math.floor(Math.random() * visibleClouds.length)];
          const cx = picked.x + picked.offsetX;
          const cy = picked.y + picked.offsetY;
          picked.scaleBoost = 1.08;
          spawnSparkles(cx, cy, 4, "255, 255, 255");
          onAutoCloudWish(cx, cy);
        }
      }
      scheduleAutoWish();
    }, 3200 + Math.random() * 2000);
  }
  scheduleAutoWish();

  function onPointerDown(e) {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.active = true;

    if (mode === "galaxy") {
      // Phải ấn trúng vào một vì sao (không phải nền trống) mới mở bảng PIN
      const box = getArtBox();
      let hitStar = null;
      let minDist = Infinity;
      for (const s of stars) {
        const sx = s.isHero
          ? box.x + s.ax * box.w + parallaxX * s.z
          : s.rx * width + parallaxX * s.z;
        const sy = s.isHero
          ? box.y + s.ay * box.h + parallaxY * s.z
          : s.ry * height + parallaxY * s.z;
        const d = Math.hypot(sx - pointer.x, sy - pointer.y);
        const hitRadius = s.isHero ? 34 : 18;
        if (d <= hitRadius && d < minDist) {
          minDist = d;
          hitStar = { x: sx, y: sy };
        }
      }

      if (hitStar) {
        spawnSparkles(hitStar.x, hitStar.y, 22, "255, 224, 236");
        shockwaves.push({ x: hitStar.x, y: hitStar.y, r: 4, alpha: 0.95 });
        activeStarPortal = {
          sx: hitStar.x,
          sy: hitStar.y,
          startTime: performance.now()
        };
        if (onStarClick) onStarClick(hitStar.x, hitStar.y);
      } else {
        // Ấn vào khoảng trống chỉ lóe vài hạt bụi sao nhỏ
        spawnSparkles(pointer.x, pointer.y, 4, "255, 182, 193");
      }
      return;
    }

    if (mode !== "sky") return;

    // Kiểm tra nếu chạm/click trúng đám mây -> làm mây nảy nhẹ, bung kim tuyến & hiện lời chúc
    for (const c of clouds) {
      const cx = c.x + c.offsetX;
      const cy = c.y + c.offsetY;
      const dx = cx - pointer.x;
      const dy = cy - pointer.y;
      const dist = Math.hypot(dx, dy);
      if (dist < c.baseW * 0.55) {
        const push = (1 - dist / (c.baseW * 0.55)) * 6.5;
        const ang = Math.atan2(dy, dx);
        c.vx += Math.cos(ang) * push;
        c.vy += Math.sin(ang) * push - 2.0;
        c.scaleBoost = 1.14;
        spawnSparkles(pointer.x, pointer.y, 8, "255, 255, 255");
        if (onCloudClick) onCloudClick(pointer.x, pointer.y);
        scheduleAutoWish();
        break;
      }
    }
  }

  function onPointerLeave() {
    pointer.active = false;
  }

  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onPointerDown, { passive: true });
  window.addEventListener("pointerleave", onPointerLeave, { passive: true });

  function drawCloud(c, t) {
    const cx = c.x + c.offsetX;
    const cy = c.y + c.offsetY + Math.sin(t * 0.0009 + c.bobPhase) * 6;

    ctx.save();
    ctx.globalAlpha = c.alpha;
    for (const p of c.puffs) {
      const morphX = Math.sin(t * 0.0011 + p.phase) * 5;
      const morphY = Math.cos(t * 0.0013 + p.phase) * 4;
      const px = cx + p.ox * c.scaleBoost + morphX;
      const py = cy + (p.oy + 0.065 * c.baseW) * c.scaleBoost + morphY;
      const r = p.r * c.scaleBoost;
      ctx.drawImage(cloudShadowSprite, px - r, py - r, r * 2, r * 2);
    }

    for (const p of c.puffs) {
      const morphX = Math.sin(t * 0.0011 + p.phase) * 5;
      const morphY = Math.cos(t * 0.0013 + p.phase) * 4;
      const px = cx + p.ox * c.scaleBoost + morphX;
      const py = cy + p.oy * c.scaleBoost + morphY;
      const r = p.r * c.scaleBoost * (0.97 + 0.03 * Math.sin(t * 0.0015 + p.phase));
      ctx.drawImage(cloudWhiteSprite, px - r, py - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  function drawGalaxy(t) {
    // Parallax 3D nhẹ khi di chuyển chuột trên bầu trời sao
    const targetPX = pointer.active ? ((pointer.x / width) - 0.5) * -28 : 0;
    const targetPY = pointer.active ? ((pointer.y / height) - 0.5) * -22 : 0;
    parallaxX += (targetPX - parallaxX) * 0.06;
    parallaxY += (targetPY - parallaxY) * 0.06;

    // Dải ngân hà chéo mềm mại sắc hồng
    for (const d of milkyWayDust) {
      const gx = width * (0.05 + d.tPos * 0.9) + parallaxX * 0.35;
      const gy = height * (0.82 - d.tPos * 0.68 + d.offset) + Math.sin(t * 0.0005 + d.phase) * 8 + parallaxY * 0.35;
      const grad = ctx.createRadialGradient(gx, gy, 0, gx, gy, d.r);
      grad.addColorStop(0, `rgba(255, 168, 198, ${d.alpha})`);
      grad.addColorStop(0.5, `rgba(230, 57, 86, ${d.alpha * 0.45})`);
      grad.addColorStop(1, "rgba(230, 57, 86, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(gx, gy, d.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sao băng thỉnh thoảng lướt ngang bầu trời
    if (Math.random() < 0.012 && shootingStars.length < 2) {
      shootingStars.push({
        x: Math.random() * width * 0.8,
        y: Math.random() * height * 0.45,
        vx: 7 + Math.random() * 5,
        vy: 3 + Math.random() * 3,
        life: 1
      });
    }
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const st = shootingStars[i];
      st.x += st.vx;
      st.y += st.vy;
      st.life -= 0.025;
      if (st.life <= 0) {
        shootingStars.splice(i, 1);
        continue;
      }
      const grad = ctx.createLinearGradient(st.x, st.y, st.x - st.vx * 8, st.y - st.vy * 8);
      grad.addColorStop(0, `rgba(255, 255, 255, ${st.life})`);
      grad.addColorStop(1, "rgba(255, 182, 193, 0)");
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(st.x, st.y);
      ctx.lineTo(st.x - st.vx * 8, st.y - st.vy * 8);
      ctx.stroke();
    }

    const box = getArtBox();

    // Vẽ hình minh họa dê biển Ma Kết + chữ Capricorn & ký hiệu theo ảnh mẫu (giữ sắc hồng nền ngân hà)
    if (capricornArtCanvas) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.drawImage(
        capricornArtCanvas,
        box.x + parallaxX * 0.85,
        box.y + parallaxY * 0.85,
        box.w,
        box.h
      );
      ctx.restore();
    }

    // Các vì sao lấp lánh 3D (8 ngôi sao chính của Ma Kết có quầng sáng + tia 4 cánh rõ nét)
    for (const s of stars) {
      const sx = s.isHero
        ? box.x + s.ax * box.w + parallaxX * s.z
        : s.rx * width + parallaxX * s.z;
      const sy = s.isHero
        ? box.y + s.ay * box.h + parallaxY * s.z
        : s.ry * height + parallaxY * s.z;
      const twinkle = 0.55 + 0.45 * Math.sin(t * s.speed + s.phase);
      let hoverBoost = 1;
      if (pointer.active && s.isHero) {
        const d = Math.hypot(sx - pointer.x, sy - pointer.y);
        if (d < 42) hoverBoost = 1 + (1 - d / 42) * 0.65;
      }

      const alpha = Math.min(1, s.alpha * twinkle * hoverBoost);
      const colRgb = s.pinkTint ? "255, 194, 214" : "255, 255, 255";

      if (s.isHero) {
        const haloR = s.r * 5.2 * hoverBoost;
        const halo = ctx.createRadialGradient(sx, sy, 0, sx, sy, haloR);
        halo.addColorStop(0, `rgba(${colRgb}, ${alpha * 0.85})`);
        halo.addColorStop(0.35, `rgba(255, 140, 175, ${alpha * 0.35})`);
        halo.addColorStop(1, "rgba(255, 140, 175, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(sx, sy, haloR, 0, Math.PI * 2);
        ctx.fill();

        // Vẽ tia sao 4 cánh lấp lánh
        const arm = s.r * (2.6 + 1.2 * twinkle) * hoverBoost;
        ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(sx, sy - arm);
        ctx.quadraticCurveTo(sx, sy, sx + arm, sy);
        ctx.quadraticCurveTo(sx, sy, sx, sy + arm);
        ctx.quadraticCurveTo(sx, sy, sx - arm, sy);
        ctx.quadraticCurveTo(sx, sy, sx, sy - arm);
        ctx.fill();
      } else {
        ctx.fillStyle = `rgba(${colRgb}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Vòng sóng ánh sáng khi ấn trúng vì sao
    for (let i = shockwaves.length - 1; i >= 0; i--) {
      const w = shockwaves[i];
      w.r += 4.5;
      w.alpha -= 0.03;
      if (w.alpha <= 0) {
        shockwaves.splice(i, 1);
        continue;
      }
      ctx.strokeStyle = `rgba(255, 194, 214, ${w.alpha})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Vì sao được chọn to dần, xoay sáng và trượt về giữa màn hình để mở bảng PIN
    if (activeStarPortal) {
      const elapsed = performance.now() - activeStarPortal.startTime;
      const p = Math.min(1, elapsed / 850);
      const ease = 1 - Math.pow(1 - p, 3);
      const cx = activeStarPortal.sx + (width * 0.5 - activeStarPortal.sx) * ease;
      const cy = activeStarPortal.sy + (height * 0.5 - activeStarPortal.sy) * ease;
      const fade = p < 0.65 ? 1 : Math.max(0, 1 - (p - 0.65) / 0.35);

      const haloR = (22 + ease * 170);
      const halo = ctx.createRadialGradient(cx, cy, 0, cx, cy, haloR);
      halo.addColorStop(0, `rgba(255, 255, 255, ${0.95 * fade})`);
      halo.addColorStop(0.35, `rgba(255, 182, 193, ${0.65 * fade})`);
      halo.addColorStop(0.7, `rgba(230, 57, 86, ${0.22 * fade})`);
      halo.addColorStop(1, "rgba(230, 57, 86, 0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
      ctx.fill();

      // Tia sao 4 cánh phóng to và xoay mượt
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ease * 0.95);
      const arm = 18 + ease * 135;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.95 * fade})`;
      ctx.beginPath();
      ctx.moveTo(0, -arm);
      ctx.quadraticCurveTo(0, 0, arm, 0);
      ctx.quadraticCurveTo(0, 0, 0, arm);
      ctx.quadraticCurveTo(0, 0, -arm, 0);
      ctx.quadraticCurveTo(0, 0, 0, -arm);
      ctx.fill();
      ctx.restore();

      if (p >= 1) activeStarPortal = null;
    }
  }

  const christmasStars = Array.from({ length: 185 }, (_, idx) => ({
    rx: Math.random(),
    ry: Math.random() * 0.87,
    r: 0.7 + Math.random() * 1.9,
    phase: Math.random() * Math.PI * 2,
    speed: 0.0014 + Math.random() * 0.0028,
    tint: idx % 5 === 0 ? "255, 224, 130" : idx % 7 === 0 ? "168, 238, 255" : "255, 255, 255",
    isBright: idx % 14 === 0
  }));

  function drawSnow(t) {
    // 1. Bầu trời đêm đầy sao lấp lánh (thay cho tuyết rơi)
    for (const st of christmasStars) {
      const sx = st.rx * width;
      const sy = st.ry * height;
      const tw = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * st.speed + st.phase));

      ctx.fillStyle = `rgba(${st.tint}, ${tw * 0.9})`;
      ctx.beginPath();
      ctx.arc(sx, sy, st.r, 0, Math.PI * 2);
      ctx.fill();

      if (st.isBright) {
        const arm = st.r * (2.6 + tw * 1.6);
        ctx.strokeStyle = `rgba(${st.tint}, ${tw * 0.65})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(sx - arm, sy);
        ctx.lineTo(sx + arm, sy);
        ctx.moveTo(sx, sy - arm);
        ctx.lineTo(sx, sy + arm);
        ctx.stroke();
      }
    }

    // 2. Đồi tuyết trắng mềm mại ở chân màn hình (giống ảnh mẫu)
    const baseY = height * 0.88;
    ctx.save();
    const snowGrad = ctx.createLinearGradient(0, baseY - 24, 0, height);
    snowGrad.addColorStop(0, "rgba(255, 255, 255, 0.98)");
    snowGrad.addColorStop(1, "rgba(232, 244, 255, 1)");
    ctx.fillStyle = snowGrad;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    ctx.bezierCurveTo(width * 0.28, baseY - 34, width * 0.62, baseY + 26, width, baseY - 14);
    ctx.lineTo(width, height);
    ctx.lineTo(0, height);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  let lastFrameTime = 0;

  function loop(t) {
    rafId = requestAnimationFrame(loop);
    if (document.hidden) return;
    const needsFullFps = Boolean(activeSwirlVortex || activeStarPortal || sparkles.length > 0);
    if (!needsFullFps && t - lastFrameTime < 32) return;
    lastFrameTime = t;

    ctx.clearRect(0, 0, width, height);

    if (mode === "galaxy") {
      drawGalaxy(t);
    } else if (mode === "snow") {
      drawSnow(t);
    } else {
      // 1. Cập nhật & vẽ mây trôi tương tác
      for (const c of clouds) {
        c.x += c.speed;
        if (c.x - c.baseW * 0.8 > width) {
          c.x = -c.baseW * 0.8;
          const laneY = yLanes[c.slotIdx % yLanes.length];
          c.y = height * (laneY + (Math.random() - 0.5) * 0.04);
          c.offsetX = 0;
          c.offsetY = 0;
        }

        if (pointer.active) {
          const cx = c.x + c.offsetX;
          const cy = c.y + c.offsetY;
          const dx = cx - pointer.x;
          const dy = cy - pointer.y;
          const dist = Math.hypot(dx, dy);
          const radius = c.baseW * 0.65;
          if (dist < radius && dist > 1) {
            const force = (1 - dist / radius) * 0.9;
            c.vx += (dx / dist) * force;
            c.vy += (dy / dist) * force;
            c.scaleBoost += (1.08 - c.scaleBoost) * 0.1;
          }
        }

        c.vx += -c.offsetX * 0.025;
        c.vy += -c.offsetY * 0.025;
        c.vx *= 0.88;
        c.vy *= 0.88;
        c.offsetX += c.vx;
        c.offsetY += c.vy;
        c.scaleBoost += (1 - c.scaleBoost) * 0.08;

        drawCloud(c, t);
      }

      // 2. Vẽ các đốm sáng bokeh lấp lánh
      for (const o of orbs) {
        o.x += o.vx;
        o.y += o.vy;
        if (o.y < -o.r * 2) {
          o.y = height + o.r * 2;
          o.x = Math.random() * width;
        }
        if (o.x < -o.r * 2) o.x = width + o.r;
        if (o.x > width + o.r * 2) o.x = -o.r;

        const pulse = 0.75 + 0.25 * Math.sin(t * 0.0015 + o.phase);
        ctx.globalAlpha = o.alpha * pulse;
        ctx.drawImage(bokehOrbSprite, o.x - o.r, o.y - o.r, o.r * 2, o.r * 2);
        ctx.globalAlpha = 1;
      }
    }

    // 3. Vẽ hạt kim tuyến nhỏ theo con trỏ & khi chạm mây
    for (let i = sparkles.length - 1; i >= 0; i--) {
      const s = sparkles[i];
      s.x += s.vx;
      s.y += s.vy;
      s.life -= 0.03;
      if (s.life <= 0) {
        sparkles.splice(i, 1);
        continue;
      }
      ctx.fillStyle = `rgba(${s.color}, ${s.life * 0.85})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r * s.life, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Vòng xoáy tròn lấp lánh khi chuyển cảnh từ sách sang cây 3D
    if (activeSwirlVortex) {
      const elapsed = performance.now() - activeSwirlVortex.startTime;
      const p = Math.min(1, elapsed / 1050);
      const cx = width * 0.5;
      const cy = height * 0.5;
      const fade = p < 0.7 ? 1 : Math.max(0, 1 - (p - 0.7) / 0.3);

      for (const vp of activeSwirlVortex.particles) {
        const ang = vp.baseAngle + p * vp.rotSpeed;
        const rad = vp.startRadius * (1 - p * 0.88);
        const vx = cx + Math.cos(ang) * rad;
        const vy = cy + Math.sin(ang) * rad;
        ctx.fillStyle = vp.pink
          ? `rgba(255, 140, 175, ${fade * 0.9})`
          : `rgba(255, 255, 255, ${fade * 0.95})`;
        ctx.beginPath();
        ctx.arc(vx, vy, vp.size * (0.6 + 0.6 * (1 - p)), 0, Math.PI * 2);
        ctx.fill();
      }
    if (p >= 1) activeSwirlVortex = null;
    }
  }

  rafId = requestAnimationFrame(loop);

  return {
    setMode(nextMode) {
      mode = nextMode;
    },
    triggerSwirlVortex() {
      const maxR = Math.min(width, height) * 0.42;
      const particles = Array.from({ length: 90 }, (_, idx) => ({
        baseAngle: (idx / 90) * Math.PI * 2 + Math.random() * 0.4,
        startRadius: maxR * (0.25 + Math.random() * 0.75),
        rotSpeed: 7 + Math.random() * 6,
        size: 2.5 + Math.random() * 3.5,
        pink: idx % 2 === 0
      }));
      activeSwirlVortex = { startTime: performance.now(), particles };
    },
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      clearTimeout(autoWishTimer);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerleave", onPointerLeave);
    }
  };
}
