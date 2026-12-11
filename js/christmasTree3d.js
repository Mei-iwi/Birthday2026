/* =========================================================================
   CÂY THÔNG NOEL HẠT NHŨ SAO 3D, ĐÀN BƯỚM & ÔNG GIÁ NOEL CƯỠI TUẦN LỘC
   - Hạt nhũ siêu mịn (pinpoint stardust) giống ảnh mẫu: tán thông rủ, hộp quà, sao vàng
   - 4 chú bướm viền nhũ mỏng manh vỗ cánh & bay lượn quanh cây
   - Ông già Noel ngồi xe trượt tuyết cùng đàn tuần lộc bay ngang bầu trời đêm
   ========================================================================= */

function createPinpointSprite(hexColor) {
  const c = document.createElement("canvas");
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.22, hexColor);
  g.addColorStop(0.55, `${hexColor}66`);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 16, 16);
  return c;
}

export function createChristmasTreeScene({
  container,
  onAssembleStart,
  onTreeClick,
  onSantaFly,
  onSantaTrip
}) {
  const canvas = document.createElement("canvas");
  canvas.style.display = "block";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  container.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 768;
  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);

  let width = 0;
  let height = 0;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
  }
  resize();

  const PALETTE = [
    "#0c6b53", // 0: thông xanh đậm
    "#19a974", // 1: thông xanh ngọc
    "#5ce1e6", // 2: ánh băng xanh
    "#ffffff", // 3: nhũ trắng tuyết
    "#ff3b6b", // 4: châu đỏ hồng
    "#ffd166", // 5: vàng ngôi sao / bướm vàng
    "#4cc9f0", // 6: châu xanh dương
    "#ff85a1", // 7: châu hồng phấn
    "#c77dff", // 8: bướm tím
    "#9ef0d8", // 9: bướm đỉnh cây
    "#7f4f24", // 10: thân gỗ đậm
    "#a47148"  // 11: thân gỗ sáng
  ];
  const sprites = PALETTE.map(createPinpointSprite);

  const particles = [];

  function pushParticle(x, y, z, spriteIdx, size = 1.0, phase = Math.random() * Math.PI * 2) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const dist = 4.5 + Math.random() * 6.5;
    particles.push({
      tx: x,
      ty: y,
      tz: z,
      sx: dist * Math.sin(phi) * Math.cos(theta),
      sy: 1.8 + dist * Math.cos(phi) * 0.7,
      sz: dist * Math.sin(phi) * Math.sin(theta),
      spriteIdx,
      size,
      delay: Math.random() * 0.34,
      phase
    });
  }

  // 0. Thân cây gỗ nhỏ gọn cắm xuống mặt tuyết
  const TRUNK_COUNT = isMobile ? 180 : 280;
  for (let i = 0; i < TRUNK_COUNT; i++) {
    const h = Math.random();
    const y = -1.38 + h * 0.9;
    const r = (0.24 - h * 0.05) * Math.sqrt(Math.random());
    const ang = Math.random() * Math.PI * 2;
    pushParticle(Math.cos(ang) * r, y, Math.sin(ang) * r, i % 3 === 0 ? 11 : 10, 0.95);
  }

  // 1. Tán cây thông nhũ sao mịn nhiều tầng rủ (giống ảnh mẫu)
  const PINE_COUNT = isMobile ? 4200 : 7200;
  for (let i = 0; i < PINE_COUNT; i++) {
    const hNorm = Math.pow(Math.random(), 0.88); // 0 đáy -> 1 đỉnh
    const y = -0.78 + hNorm * 4.55;
    // Tán xòe rộng ở chân và nhọn dần lên đỉnh với các tầng nhánh rủ tự nhiên
    const tierWave = 0.80 + 0.28 * Math.pow(Math.abs(Math.sin(hNorm * Math.PI * 6.5)), 0.65);
    const maxR = (1 - hNorm * 0.96) * 2.42 * tierWave;
    const radialBias = 0.38 + 0.62 * Math.pow(Math.random(), 0.35);
    const r = maxR * radialBias;
    const ang = Math.random() * Math.PI * 2;

    const mix = Math.random();
    let sIdx = 1;
    if (mix < 0.32) sIdx = 0;
    else if (mix > 0.87) sIdx = 3; // Phủ bụi tuyết trắng lấp lánh trên mép lá
    else if (mix > 0.64) sIdx = 2;

    pushParticle(Math.cos(ang) * r, y, Math.sin(ang) * r, sIdx, 0.72 + Math.random() * 0.55);
  }

  // 2. Cụm quả châu & dải đèn rực rỡ điểm trên tán cây
  const CLUSTER_COUNT = isMobile ? 28 : 42;
  const ornamentSprites = [4, 5, 6, 7, 3];
  for (let c = 0; c < CLUSTER_COUNT; c++) {
    const hNorm = 0.08 + (c / CLUSTER_COUNT) * 0.82;
    const y = -0.65 + hNorm * 4.3;
    const tierWave = 0.85 + 0.22 * Math.pow(Math.abs(Math.sin(hNorm * Math.PI * 6.5)), 0.65);
    const r = (1 - hNorm * 0.94) * 2.34 * tierWave * (0.86 + Math.random() * 0.14);
    const ang = c * 2.39996; // Phân bố xoắn vàng tự nhiên
    const cx = Math.cos(ang) * r;
    const cz = Math.sin(ang) * r;
    const sIdx = ornamentSprites[c % ornamentSprites.length];
    const clusterPts = isMobile ? 12 : 18;
    for (let k = 0; k < clusterPts; k++) {
      const rr = Math.random() * 0.11;
      const a1 = Math.random() * Math.PI * 2;
      const a2 = Math.random() * Math.PI - Math.PI / 2;
      pushParticle(
        cx + Math.cos(a1) * Math.cos(a2) * rr,
        y + Math.sin(a2) * rr,
        cz + Math.sin(a1) * Math.cos(a2) * rr,
        k < 4 ? 3 : sIdx,
        1.15 + Math.random() * 0.55
      );
    }
  }

  // 3. Ngôi sao vàng lấp lánh trên đỉnh cây thông
  const STAR_Y = 4.02;
  for (let arm = 0; arm < 5; arm++) {
    const a1 = (arm / 5) * Math.PI * 2 - Math.PI / 2;
    const a2 = ((arm + 0.5) / 5) * Math.PI * 2 - Math.PI / 2;
    const aPrev = ((arm - 0.5) / 5) * Math.PI * 2 - Math.PI / 2;
    const outerR = 0.42;
    const innerR = 0.17;
    for (let s = 0; s < 32; s++) {
      const f = s / 32;
      pushParticle(
        Math.cos(a1) * outerR * (1 - f) + Math.cos(a2) * innerR * f,
        STAR_Y + Math.sin(a1) * outerR * (1 - f) + Math.sin(a2) * innerR * f,
        (Math.random() - 0.5) * 0.05,
        f > 0.5 ? 3 : 5,
        1.15
      );
      pushParticle(
        Math.cos(a1) * outerR * (1 - f) + Math.cos(aPrev) * innerR * f,
        STAR_Y + Math.sin(a1) * outerR * (1 - f) + Math.sin(aPrev) * innerR * f,
        (Math.random() - 0.5) * 0.05,
        f > 0.5 ? 3 : 5,
        1.15
      );
    }
  }
  for (let i = 0; i < 80; i++) {
    const rr = Math.random() * 0.16;
    const ang = Math.random() * Math.PI * 2;
    pushParticle(Math.cos(ang) * rr, STAR_Y + Math.sin(ang) * rr, 0, 3, 1.3);
  }

  // 4. 3 Hộp quà hạt lấp lánh dưới chân cây sát đồi tuyết
  const giftBoxes = [
    { cx: -1.05, cz: 0.85, w: 0.58, h: 0.48, body: 4, rib: 5 },
    { cx: 0.06, cz: 1.12, w: 0.72, h: 0.56, body: 5, rib: 4 },
    { cx: 1.15, cz: 0.78, w: 0.58, h: 0.46, body: 6, rib: 3 }
  ];
  for (const box of giftBoxes) {
    for (let i = 0; i < 220; i++) {
      const lx = (Math.random() - 0.5) * box.w;
      const ly = -0.92 + Math.random() * box.h;
      const lz = (Math.random() - 0.5) * box.w;
      const isRibbon = Math.abs(lx) < 0.055 || Math.abs(lz) < 0.055 || ly > -0.92 + box.h - 0.05;
      pushParticle(box.cx + lx, ly, box.cz + lz, isRibbon ? box.rib : box.body, 0.92);
    }
  }

  // 5. Đàn bướm viền nhũ siêu mảnh bay lượn & vỗ cánh (đúng vị trí như ảnh mẫu)
  const butterflyConfigs = [
    { cx: -2.45, cy: 2.85, cz: 0.55, scale: 0.54, spriteIdx: 8, speed: 1.0, flapSpeed: 7.2, phase: 0.2, orbitRx: 0.24, orbitRy: 0.18 },
    { cx: 2.25, cy: 2.02, cz: 0.65, scale: 0.50, spriteIdx: 5, speed: 0.9, flapSpeed: 6.5, phase: 1.7, orbitRx: 0.26, orbitRy: 0.18 },
    { cx: -1.52, cy: 1.18, cz: 1.05, scale: 0.34, spriteIdx: 6, speed: 1.2, flapSpeed: 8.2, phase: 3.1, orbitRx: 0.20, orbitRy: 0.14 },
    { cx: 0.0, cy: 3.38, cz: 0.65, scale: 0.38, spriteIdx: 9, speed: 0.85, flapSpeed: 6.0, phase: 4.5, orbitRx: 0.14, orbitRy: 0.10 }
  ];

  const butterflyParticles = [];
  butterflyConfigs.forEach((bf, bfIdx) => {
    const ptsPerWing = 140;
    for (let i = 0; i < ptsPerWing; i++) {
      const t = (i / ptsPerWing) * Math.PI * 2;
      const rCurve = Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) - Math.pow(Math.sin(t / 12), 5);
      const isInnerVein = i % 5 === 0;
      const scaleInner = isInnerVein ? 0.55 + Math.random() * 0.3 : 1.0;
      const lx = Math.sin(t) * rCurve * 0.27 * bf.scale * scaleInner;
      const ly = Math.cos(t) * rCurve * 0.27 * bf.scale * scaleInner;
      butterflyParticles.push({
        bfIdx,
        lx,
        ly,
        spriteIdx: i % 4 === 0 ? 3 : bf.spriteIdx,
        size: isInnerVein ? 0.52 : 0.72,
        phase: Math.random() * Math.PI * 2,
        delay: Math.random() * 0.32,
        sx: (Math.random() - 0.5) * 10,
        sy: Math.random() * 5,
        sz: (Math.random() - 0.5) * 8
      });
    }
  });

  // 6. Ông già Noel với 2 trạng thái:
  //    - "fly_sky": Bay trên trời cùng 2 chú tuần lộc & xe trượt tuyết
  //    - "walk_snow": Đi bộ dưới đồi tuyết, có khả năng vấp té + hiện bong bóng suy nghĩ
  const SANTA_FLY_THOUGHTS = [
    "Ho ho ho! Đi phát quà cho Bé Bi thôi! 🎁",
    "Tuần lộc bay nhanh kẻo trễ Giáng Sinh! 🦌",
    "Chúc Bé Bi một mùa Noel thật ấm áp! ✨",
    "Trời đêm nhiều sao đẹp quá đi mất! 🌟",
    "Đoàn xe tuần lộc chuẩn bị hạ cánh nè! 🛷",
    "Quà ngập tràn cho công chúa nhỏ đây! 🎄"
  ];
  const SANTA_WALK_THOUGHTS = [
    "Ui da! Vấp cục tuyết rồi... ❄️",
    "Quà cho Bé Bi nặng quá đi mất! 🎁",
    "Ái chà, may mà không rớt hộp quà!",
    "Phải đứng dậy phát quà tiếp thôi! 🎅",
    "Tuyết xốp quá trượt chân luôn rồi~ ⛄",
    "Ủng trượt nhẹ một cái thôi mà! ✨",
    "Đi chậm kẻo va phải cây thông nè! 🎄"
  ];

  const santaActors = [];
  let nextFlySpawnTime = performance.now() + 900;
  let nextWalkSpawnTime = performance.now() + 1800;
  const sleighTrail = [];
  const snowPuffs = [];
  const snowballs = [];

  // 7. Người tuyết mũi cà rốt đứng trên sân tuyết & tương tác ném tuyết
  const SNOWMAN_LINES = [
    "Hihi mát quá đi! ⛄",
    "Đừng ném trúng mũi cà rốt nha! 🥕",
    "Ném tuyết vui quá chừng! ❄️",
    "Bé Bi ném chuẩn thật đấy! 🎯"
  ];
  let snowmanWobble = 0;
  let snowmanLine = "";
  let snowmanLineUntil = 0;

  function getSnowmanPos() {
    return {
      x: width * (isMobile ? 0.16 : 0.21),
      y: height * 0.888,
      scale: isMobile ? 0.85 : 1.08
    };
  }

  function spawnSnowSplash(x, y, count = 12) {
    for (let k = 0; k < count; k++) {
      snowPuffs.push({
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 3.8,
        vy: -1.8 - Math.random() * 2.8,
        r: 2.6 + Math.random() * 3.8,
        life: 1.0
      });
    }
  }

  function throwSnowball(tx, ty) {
    snowballs.push({
      sx: width * 0.5 + (Math.random() - 0.5) * 80,
      sy: height + 12,
      tx,
      ty,
      startTime: performance.now(),
      duration: 420
    });
  }

  function updateAndDrawSnowballs(now) {
    if (snowballs.length === 0) return;
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const sm = getSnowmanPos();
    for (let i = snowballs.length - 1; i >= 0; i--) {
      const sb = snowballs[i];
      const p = Math.min(1, (now - sb.startTime) / sb.duration);
      const bx = sb.sx + (sb.tx - sb.sx) * p;
      const arc = Math.sin(p * Math.PI) * 95;
      const by = sb.sy + (sb.ty - sb.sy) * p - arc;
      const r = (1 - p * 0.58) * (isMobile ? 16 : 20);

      // Bóng mờ dưới mặt tuyết
      ctx.fillStyle = "rgba(130, 165, 205, 0.28)";
      ctx.beginPath();
      ctx.ellipse(bx, sb.sy + (sb.ty - sb.sy) * p, r * 0.85, r * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();

      // Quả cầu tuyết trắng tròn
      const grad = ctx.createRadialGradient(bx - r * 0.3, by - r * 0.3, r * 0.1, bx, by, r);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(1, "#cce7ff");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(bx, by, r, 0, Math.PI * 2);
      ctx.fill();

      if (p >= 1) {
        snowballs.splice(i, 1);
        spawnSnowSplash(sb.tx, sb.ty, 14);

        // Kiểm tra trúng người tuyết
        if (Math.hypot(sb.tx - sm.x, sb.ty - (sm.y - 36 * sm.scale)) < 48 * sm.scale) {
          snowmanWobble = 1.0;
          snowmanLine = SNOWMAN_LINES[Math.floor(Math.random() * SNOWMAN_LINES.length)];
          snowmanLineUntil = now + 2400;
          if (onSantaTrip) onSantaTrip();
        } else {
          // Kiểm tra trúng ông già Noel đang đi bộ trên tuyết
          for (const actor of santaActors) {
            if (actor.mode === "walk_snow" && Math.hypot(sb.tx - actor.x, sb.ty - (height * 0.86)) < 42) {
              actor.thought = "Á! Ai ném tuyết trúng tui vậy nè! ❄️";
              if (actor.state === "walk") {
                actor.state = "fall";
                actor.stateTime = now;
                if (onSantaTrip) onSantaTrip();
              }
              break;
            }
          }
        }
      }
    }
    ctx.restore();
  }

  function drawSnowman(now, elapsedSec) {
    const sm = getSnowmanPos();
    snowmanWobble *= 0.9;
    const tilt = Math.sin(elapsedSec * 16) * snowmanWobble * 0.24 + Math.sin(elapsedSec * 1.8) * 0.03;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.translate(sm.x, sm.y);
    ctx.scale(sm.scale, sm.scale);
    ctx.rotate(tilt);

    // Bóng dưới chân người tuyết
    ctx.fillStyle = "rgba(120, 155, 195, 0.3)";
    ctx.beginPath();
    ctx.ellipse(0, 3, 28, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tay cành cây hai bên
    ctx.strokeStyle = "#6f3e19";
    ctx.lineWidth = 2.6;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-16, -34);
    ctx.lineTo(-33, -46);
    ctx.moveTo(-26, -41);
    ctx.lineTo(-31, -50);
    ctx.moveTo(16, -34);
    ctx.lineTo(33, -45);
    ctx.moveTo(26, -40);
    ctx.lineTo(32, -49);
    ctx.stroke();

    // Quả cầu thân dưới & thân giữa
    const bodyGrad1 = ctx.createRadialGradient(-6, -24, 4, 0, -18, 24);
    bodyGrad1.addColorStop(0, "#ffffff");
    bodyGrad1.addColorStop(1, "#d9ecff");
    ctx.fillStyle = bodyGrad1;
    ctx.beginPath();
    ctx.arc(0, -18, 22, 0, Math.PI * 2);
    ctx.fill();

    const bodyGrad2 = ctx.createRadialGradient(-5, -48, 3, 0, -42, 18);
    bodyGrad2.addColorStop(0, "#ffffff");
    bodyGrad2.addColorStop(1, "#d9ecff");
    ctx.fillStyle = bodyGrad2;
    ctx.beginPath();
    ctx.arc(0, -42, 16, 0, Math.PI * 2);
    ctx.fill();

    // Cúc áo than đen
    ctx.fillStyle = "#2b2d42";
    ctx.beginPath();
    ctx.arc(0, -39, 2, 0, Math.PI * 2);
    ctx.arc(0, -28, 2.2, 0, Math.PI * 2);
    ctx.arc(0, -18, 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Khăn quàng cổ đỏ ấm áp
    ctx.fillStyle = "#e63956";
    ctx.beginPath();
    ctx.roundRect(-13, -55, 26, 6.5, 3);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(5, -52, 6, 15, 3);
    ctx.fill();

    // Đầu người tuyết
    const headGrad = ctx.createRadialGradient(-4, -69, 2, 0, -64, 14);
    headGrad.addColorStop(0, "#ffffff");
    headGrad.addColorStop(1, "#dceeff");
    ctx.fillStyle = headGrad;
    ctx.beginPath();
    ctx.arc(0, -64, 12.5, 0, Math.PI * 2);
    ctx.fill();

    // Mắt & miệng cười
    ctx.fillStyle = "#1d2433";
    ctx.beginPath();
    ctx.arc(-4.2, -67, 1.5, 0, Math.PI * 2);
    ctx.arc(4.2, -67, 1.5, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.arc(-4, -59.5, 1, 0, Math.PI * 2);
    ctx.arc(0, -58.5, 1, 0, Math.PI * 2);
    ctx.arc(4, -59.5, 1, 0, Math.PI * 2);
    ctx.fill();

    // Mũi cà rốt cam nhọn nổi bật
    ctx.fillStyle = "#ff7b00";
    ctx.beginPath();
    ctx.moveTo(0, -64.5);
    ctx.lineTo(13, -62);
    ctx.lineTo(0, -60.5);
    ctx.closePath();
    ctx.fill();

    // Mũ phớt đen viền đỏ
    ctx.fillStyle = "#1d2433";
    ctx.beginPath();
    ctx.roundRect(-14, -76, 28, 3.6, 1.8);
    ctx.fill();
    ctx.beginPath();
    ctx.roundRect(-9, -90, 18, 15, 3);
    ctx.fill();
    ctx.fillStyle = "#e63956";
    ctx.fillRect(-9, -79, 18, 3);

    ctx.restore();

    if (now < snowmanLineUntil && snowmanLine) {
      drawSantaSpeechBubble(sm.x + 8, sm.y - 96 * sm.scale, snowmanLine, true);
    }
  }

  function pickUniqueThought(pool) {
    const activeLines = new Set(santaActors.map((a) => a.thought));
    const available = pool.filter((t) => !activeLines.has(t));
    const choices = available.length > 0 ? available : pool;
    return choices[Math.floor(Math.random() * choices.length)];
  }

  function spawnSantaByMode(mode, now) {
    const dir = Math.random() < 0.5 ? 1 : -1;
    if (mode === "fly_sky") {
      santaActors.push({
        mode: "fly_sky",
        dir,
        x: dir === 1 ? -220 : width + 220,
        baseY: height * (0.14 + Math.random() * 0.16),
        speed: (isMobile ? 84 : 114) * (0.9 + Math.random() * 0.28),
        phase: Math.random() * Math.PI * 2,
        thought: pickUniqueThought(SANTA_FLY_THOUGHTS),
        voicePlayed: false,
        lastTick: now
      });
    } else {
      santaActors.push({
        mode: "walk_snow",
        dir,
        x: dir === 1 ? -85 : width + 85,
        speed: (isMobile ? 54 : 74) * (0.88 + Math.random() * 0.28),
        state: "walk",
        stateTime: now,
        lastTick: now,
        tripX: width * (0.20 + Math.random() * 0.60),
        willTrip: Math.random() < 0.78,
        hasTripped: false,
        thought: pickUniqueThought(SANTA_WALK_THOUGHTS),
        fallAngle: 0
      });
    }
  }

  function drawSantaSpeechBubble(cx, cy, text, isThought = false) {
    ctx.save();
    ctx.font = "600 13px Quicksand, sans-serif";
    const padX = 14;
    const tw = Math.min(width * 0.72, ctx.measureText(text).width + padX * 2);
    const bh = 34;
    const bx = Math.max(12, Math.min(width - tw - 12, cx - tw * 0.5));
    const by = cy - bh - 22;

    ctx.fillStyle = "rgba(255, 255, 255, 0.96)";
    ctx.strokeStyle = isThought ? "rgba(255, 143, 171, 0.85)" : "rgba(255, 209, 102, 0.9)";
    ctx.lineWidth = 1.6;

    if (isThought) {
      ctx.beginPath();
      ctx.arc(cx + 4, cy - 6, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(cx + 9, cy - 15, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.roundRect(bx, by, tw, bh, 17);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isThought ? "#c9184a" : "#163052";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, bx + tw * 0.5, by + bh * 0.5 + 0.5, tw - 14);
    ctx.restore();
  }

  function drawReindeer(rx, ry, gallopPhase, isRudolph) {
    ctx.save();
    ctx.translate(rx, ry);
    ctx.rotate(Math.sin(gallopPhase) * 0.16);

    const fLeg = Math.sin(gallopPhase) * 8;
    const bLeg = Math.sin(gallopPhase + Math.PI) * 8;
    ctx.strokeStyle = "#8d5b34";
    ctx.lineWidth = 2.8;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(6, 3);
    ctx.lineTo(11 + fLeg, 12);
    ctx.moveTo(-6, 3);
    ctx.lineTo(-11 + bLeg, 12);
    ctx.stroke();

    ctx.fillStyle = "#a46b3e";
    ctx.beginPath();
    ctx.ellipse(0, 0, 11.5, 5.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(6, -2);
    ctx.lineTo(14, -11);
    ctx.lineTo(18, -8);
    ctx.lineTo(11, 2);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(16, -10, 5.5, 3.8, 0.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = "#e6ccb2";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(14, -13);
    ctx.lineTo(12, -21);
    ctx.moveTo(12, -18);
    ctx.lineTo(17, -20);
    ctx.stroke();

    if (isRudolph) {
      ctx.fillStyle = "#ff2a55";
      ctx.beginPath();
      ctx.arc(21.5, -10, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function updateAndDrawSantaActor(now, elapsedSec) {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Vẽ bụi sao vàng phía sau xe trượt
    for (let i = sleighTrail.length - 1; i >= 0; i--) {
      const tr = sleighTrail[i];
      tr.life -= 0.024;
      tr.y += 0.35;
      if (tr.life <= 0) {
        sleighTrail.splice(i, 1);
        continue;
      }
      ctx.fillStyle = `rgba(255, 224, 102, ${tr.life * 0.85})`;
      ctx.beginPath();
      ctx.arc(tr.x, tr.y, tr.r * tr.life, 0, Math.PI * 2);
      ctx.fill();
    }

    // Vẽ bụi tuyết bung lên khi ông già Noel vấp té
    for (let i = snowPuffs.length - 1; i >= 0; i--) {
      const sp = snowPuffs[i];
      sp.x += sp.vx;
      sp.y += sp.vy;
      sp.vy += 0.12;
      sp.life -= 0.03;
      if (sp.life <= 0) {
        snowPuffs.splice(i, 1);
        continue;
      }
      ctx.fillStyle = `rgba(255, 255, 255, ${sp.life * 0.9})`;
      ctx.beginPath();
      ctx.arc(sp.x, sp.y, sp.r * sp.life, 0, Math.PI * 2);
      ctx.fill();
    }

    if (now >= nextFlySpawnTime) {
      const flyCount = santaActors.filter((a) => a.mode === "fly_sky").length;
      if (flyCount < 2) spawnSantaByMode("fly_sky", now);
      nextFlySpawnTime = now + 3400 + Math.random() * 3800;
    }
    if (now >= nextWalkSpawnTime) {
      const walkCount = santaActors.filter((a) => a.mode === "walk_snow").length;
      if (walkCount < 2) spawnSantaByMode("walk_snow", now);
      nextWalkSpawnTime = now + 2800 + Math.random() * 3400;
    }

    for (let idx = santaActors.length - 1; idx >= 0; idx--) {
      const actor = santaActors[idx];
      const dt = Math.min(0.05, Math.max(0.001, (now - actor.lastTick) * 0.001));
      actor.lastTick = now;

      if (actor.mode === "fly_sky") {
        actor.x += actor.dir * actor.speed * dt;
        const progress = actor.dir === 1
          ? (actor.x + 220) / (width + 440)
          : (width + 220 - actor.x) / (width + 440);

        if (progress > 1.06) {
          santaActors.splice(idx, 1);
          continue;
        }

        if (!actor.voicePlayed && progress >= 0.25) {
          actor.voicePlayed = true;
          if (onSantaFly) onSantaFly();
        }

        const sy = actor.baseY + Math.sin(elapsedSec * 2.4 + actor.phase) * 20;
        if (Math.random() < 0.6) {
          sleighTrail.push({
            x: actor.x - actor.dir * 38,
            y: sy + 6 + (Math.random() - 0.5) * 12,
            r: 1.8 + Math.random() * 2.4,
            life: 1.0
          });
        }

        const sScale = isMobile ? 1.0 : 1.32;
        const waveAngle = -0.35 + Math.sin(elapsedSec * 7.5 + actor.phase) * 0.45;

        ctx.save();
        ctx.translate(actor.x, sy);
        ctx.scale(actor.dir * sScale, sScale);

      // Dây cương nối xe trượt với 2 chú tuần lộc
      ctx.strokeStyle = "rgba(255, 215, 130, 0.85)";
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(14, -5);
      ctx.lineTo(96, -7);
      ctx.stroke();

      drawReindeer(56, -4, elapsedSec * 10.5, false);
      drawReindeer(96, -8, elapsedSec * 10.5 + 1.1, true);

      // Xe trượt tuyết đỏ viền vàng
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(-36, 11);
      ctx.lineTo(15, 11);
      ctx.quadraticCurveTo(24, 11, 26, 3);
      ctx.stroke();

      ctx.fillStyle = "#d90429";
      ctx.beginPath();
      ctx.moveTo(-32, 8);
      ctx.lineTo(13, 8);
      ctx.lineTo(17, -6);
      ctx.lineTo(-15, -6);
      ctx.quadraticCurveTo(-30, -15, -34, -4);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#ffd166";
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Túi quà trong xe
      ctx.fillStyle = "#ffbe0b";
      ctx.beginPath();
      ctx.arc(-19, -9, 8.5, 0, Math.PI * 2);
      ctx.fill();

      // Ông già Noel vẫy tay trên xe trượt
      ctx.save();
      ctx.translate(2, -16);
      ctx.rotate(waveAngle);
      ctx.strokeStyle = "#e63956";
      ctx.lineWidth = 4.2;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(7, -11);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(8, -12, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      ctx.fillStyle = "#e63956";
      ctx.beginPath();
      ctx.roundRect(-9, -20, 16, 15, 5);
      ctx.fill();
      ctx.fillStyle = "#ffd6ba";
      ctx.beginPath();
      ctx.arc(0, -24, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(2, -21, 5, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = "#e63956";
      ctx.beginPath();
      ctx.moveTo(-7, -27);
      ctx.lineTo(7, -27);
      ctx.lineTo(-3, -38);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(-3.5, -38, 2.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      if (progress >= 0.20 && progress <= 0.75) {
        drawSantaSpeechBubble(actor.x, sy - 42 * sScale, actor.thought, false);
      }
    } else {
      // Trạng thái 2: Đi bộ dưới đồi tuyết, có khả năng vấp té + suy nghĩ + âm thanh
      if (actor.state === "walk") {
        actor.x += actor.dir * actor.speed * dt;
        if (actor.willTrip && !actor.hasTripped) {
          if (
            (actor.dir === 1 && actor.x >= actor.tripX) ||
            (actor.dir === -1 && actor.x <= actor.tripX)
          ) {
            actor.hasTripped = true;
            actor.state = "fall";
            actor.stateTime = now;
            if (onSantaTrip) onSantaTrip();
            for (let k = 0; k < 10; k++) {
              snowPuffs.push({
                x: actor.x + (Math.random() - 0.5) * 20,
                y: height * 0.88,
                vx: (Math.random() - 0.5) * 2.5,
                vy: -1.5 - Math.random() * 2.2,
                r: 3 + Math.random() * 3.5,
                life: 1.0
              });
            }
          }
        }
        if ((actor.dir === 1 && actor.x > width + 100) || (actor.dir === -1 && actor.x < -100)) {
          santaActors.splice(idx, 1);
          continue;
        }
      } else if (actor.state === "fall") {
        const p = Math.min(1, (now - actor.stateTime) / 340);
        actor.fallAngle = p * 1.25;
        actor.x += actor.dir * 32 * dt;
        if (p >= 1) {
          actor.state = "down";
          actor.stateTime = now;
        }
      } else if (actor.state === "down") {
        actor.fallAngle = 1.25;
        if (now - actor.stateTime >= 2700) {
          actor.state = "getup";
          actor.stateTime = now;
        }
      } else if (actor.state === "getup") {
        const p = Math.min(1, (now - actor.stateTime) / 480);
        actor.fallAngle = (1 - p) * 1.25;
        if (p >= 1) {
          actor.fallAngle = 0;
          actor.state = "walk";
          actor.stateTime = now;
        }
      }

      const groundY = height * 0.885;
      const walkBounce = actor.state === "walk" ? Math.abs(Math.sin(elapsedSec * 8.0)) * 5 : 0;
      const legSwing = actor.state === "walk" ? Math.sin(elapsedSec * 8.0) * 8 : 0;
      const armSwing = actor.state === "walk" ? Math.sin(elapsedSec * 8.0 + Math.PI) * 8 : 0;
      const sScale = isMobile ? 0.96 : 1.26;

      ctx.save();
      ctx.translate(actor.x, groundY - walkBounce + (actor.state === "down" ? 12 : 0));
      ctx.scale(actor.dir * sScale, sScale);
      ctx.rotate(actor.fallAngle);

      ctx.fillStyle = "rgba(120, 150, 190, 0.3)";
      ctx.beginPath();
      ctx.ellipse(0, 2, 20, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Túi quà đỏ lớn sau lưng
      ctx.fillStyle = "#b5173c";
      ctx.beginPath();
      ctx.ellipse(-12, -26, 12, 14, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(-14, -37, 4.5, 4.5);

      // Chân & ủng đen bước đi sinh động
      ctx.strokeStyle = "#1d2433";
      ctx.lineWidth = 5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(-4, -13);
      ctx.lineTo(-4 - legSwing, 0);
      ctx.moveTo(4, -13);
      ctx.lineTo(4 + legSwing, 0);
      ctx.stroke();

      // Thân áo đỏ & thắt lưng vàng
      ctx.fillStyle = "#e63956";
      ctx.beginPath();
      ctx.roundRect(-12, -35, 24, 24, 8);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(-12, -15, 24, 4.5);
      ctx.fillStyle = "#1d2433";
      ctx.fillRect(-12, -22, 24, 3.5);
      ctx.fillStyle = "#ffd166";
      ctx.fillRect(-2.5, -22.5, 5.5, 4.5);

      // Tay vung khi bước đi
      ctx.strokeStyle = "#e63956";
      ctx.lineWidth = 4.6;
      ctx.beginPath();
      ctx.moveTo(2, -28);
      ctx.lineTo(6 + armSwing, -16);
      ctx.stroke();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(6 + armSwing, -15, 3, 0, Math.PI * 2);
      ctx.fill();

      // Đầu, râu trắng & mũ Noel
      ctx.fillStyle = "#ffd6ba";
      ctx.beginPath();
      ctx.arc(1, -42, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(3, -37, 7, 0, Math.PI);
      ctx.fill();
      ctx.fillStyle = "#1d2433";
      ctx.beginPath();
      ctx.arc(5, -43, 1.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#e63956";
      ctx.beginPath();
      ctx.moveTo(-9, -46);
      ctx.lineTo(11, -46);
      ctx.lineTo(-4, -60);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(-10, -48, 22, 4.8, 2.4);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-5, -60, 3.6, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      if (actor.state === "down" || actor.state === "getup") {
        drawSantaSpeechBubble(actor.x + actor.dir * 16, groundY - 40 * sScale, actor.thought, true);
      }
      }
    }

    ctx.restore();
  }

  let isActive = false;
  let assembleStart = 0;
  let pulseStrength = 0;
  let targetCamZ = isMobile ? 12.2 : 10.6;
  let currentCamZ = targetCamZ;
  let targetRotY = 0;
  let currentRotY = 0;
  let targetRotX = 0.05;
  let currentRotX = 0.05;

  let isDragging = false;
  let dragMoved = false;
  let pointerDownPos = { x: 0, y: 0 };
  let lastPointerPos = { x: 0, y: 0 };

  function startAssemble() {
    isActive = true;
    assembleStart = performance.now();
    if (onAssembleStart) onAssembleStart();
  }

  function triggerPulse() {
    pulseStrength = 1.0;
  }

  function handlePointerDown(e) {
    if (!isActive) return;
    isDragging = true;
    dragMoved = false;
    pointerDownPos = { x: e.clientX, y: e.clientY };
    lastPointerPos = { x: e.clientX, y: e.clientY };
  }

  function handlePointerMove(e) {
    if (!isActive || !isDragging) return;
    const dx = e.clientX - lastPointerPos.x;
    const dy = e.clientY - lastPointerPos.y;
    if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 8) {
      dragMoved = true;
    }
    targetRotY += dx * 0.008;
    targetRotX = Math.max(-0.25, Math.min(0.38, targetRotX + dy * 0.005));
    lastPointerPos = { x: e.clientX, y: e.clientY };
  }

  function handlePointerUp(e) {
    if (!isActive || !isDragging) return;
    isDragging = false;
    if (!dragMoved) {
      const sm = getSnowmanPos();
      const hitSnowman = Math.hypot(e.clientX - sm.x, e.clientY - (sm.y - 45 * sm.scale)) < 54 * sm.scale;
      const onSnowField = e.clientY >= height * 0.72;
      if (hitSnowman || onSnowField) {
        throwSnowball(e.clientX, e.clientY);
        return;
      }
      triggerPulse();
      if (onTreeClick) onTreeClick(e.clientX, e.clientY);
    }
  }

  function handleWheel(e) {
    if (!isActive) return;
    const minZ = isMobile ? 9.4 : 7.8;
    targetCamZ = Math.max(minZ, Math.min(14.8, targetCamZ + e.deltaY * 0.008));
  }

  container.addEventListener("pointerdown", handlePointerDown);
  container.addEventListener("wheel", handleWheel, { passive: true });
  window.addEventListener("pointermove", handlePointerMove, { passive: true });
  window.addEventListener("pointerup", handlePointerUp);
  window.addEventListener("resize", resize);

  let rafId = null;
  function animate(now) {
    rafId = requestAnimationFrame(animate);
    if (!isActive || document.hidden) return;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const elapsedSec = now * 0.001;
    const globalP = Math.min(1, Math.max(0, (now - assembleStart) / 2400));

    pulseStrength *= 0.92;
    if (!isDragging) {
      targetRotY += 0.0034;
    }
    currentRotY += (targetRotY - currentRotY) * 0.09;
    currentRotX += (targetRotX - currentRotX) * 0.09;
    currentCamZ += (targetCamZ - currentCamZ) * 0.09;

    const cosY = Math.cos(currentRotY);
    const sinY = Math.sin(currentRotY);
    const cosX = Math.cos(currentRotX);
    const sinX = Math.sin(currentRotX);

    const focal = Math.min(width, height) * 1.12;
    const centerX = width * 0.5;
    // Neo cố định gốc thân cây (y2 = -1.38) luôn cắm đúng mặt đồi tuyết (89.2% chiều cao) ở mọi mức zoom
    const centerY = height * 0.892 - 1.38 * (focal / currentCamZ);

    // Dùng chế độ "lighter" với hạt nhũ nhỏ mịn để tạo độ lấp lánh giống ảnh mẫu
    ctx.globalCompositeOperation = "lighter";

    // 1. Vẽ cây thông, ngôi sao & hộp quà
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const t = Math.min(1, Math.max(0, (globalP - p.delay) / (1 - p.delay)));
      const inv = 1 - t;
      const ease = 1 - inv * inv * inv;

      let px = p.tx;
      let py = p.ty;
      let pz = p.tz;

      if (ease < 1) {
        const spin = (1 - ease) * 3.6;
        const cs = Math.cos(spin);
        const sn = Math.sin(spin);
        const rsx = p.sx * cs - p.sz * sn;
        const rsz = p.sx * sn + p.sz * cs;
        px = rsx + (p.tx - rsx) * ease;
        py = p.sy + (p.ty - p.sy) * ease;
        pz = rsz + (p.tz - rsz) * ease;
      }

      py += Math.sin(elapsedSec * 2.2 + p.phase) * 0.015 * ease;

      if (pulseStrength > 0.02) {
        const push = pulseStrength * 0.14;
        px *= 1 + push;
        pz *= 1 + push;
      }

      const dy = py - 1.45;
      const x1 = px * cosY - pz * sinY;
      const z1 = px * sinY + pz * cosY;
      const y2 = dy * cosX - z1 * sinX + 1.45;
      const z2 = dy * sinX + z1 * cosX;

      const camDist = currentCamZ - z2;
      if (camDist <= 0.5) continue;

      const scale = focal / camDist;
      const sx = centerX + x1 * scale;
      const sy = centerY - y2 * scale;
      if (sx < -30 || sx > width + 30 || sy < -30 || sy > height + 30) continue;

      const twinkle = 0.68 + 0.32 * Math.sin(elapsedSec * 4.5 + p.phase);
      const alpha = (0.35 + 0.65 * ease) * twinkle;
      const drawSize = (p.size * 0.058 + pulseStrength * 0.03) * scale;

      ctx.globalAlpha = alpha;
      ctx.drawImage(sprites[p.spriteIdx], sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
    }

    // 2. Vẽ đàn bướm viền nhũ mỏng manh vỗ cánh & bay lượn quanh cây thông
    const bfState = butterflyConfigs.map((bf) => {
      const flap = 0.45 + 0.55 * Math.abs(Math.cos(elapsedSec * bf.flapSpeed + bf.phase));
      return {
        ox: bf.cx + Math.sin(elapsedSec * bf.speed + bf.phase) * bf.orbitRx,
        oy: bf.cy + Math.cos(elapsedSec * bf.speed * 1.3 + bf.phase) * bf.orbitRy,
        oz: bf.cz + Math.sin(elapsedSec * bf.speed * 0.8 + bf.phase) * 0.22,
        flap,
        tilt: Math.sin(elapsedSec * bf.speed + bf.phase) * 0.22
      };
    });

    for (let i = 0; i < butterflyParticles.length; i++) {
      const bp = butterflyParticles[i];
      const st = bfState[bp.bfIdx];
      const t = Math.min(1, Math.max(0, (globalP - bp.delay) / (1 - bp.delay)));
      const inv = 1 - t;
      const ease = 1 - inv * inv * inv;

      const wingFoldX = bp.lx * st.flap;
      const wingFoldZ = Math.abs(bp.lx) * (1 - st.flap) * 1.1;

      const tx = st.ox + wingFoldX * Math.cos(st.tilt) - bp.ly * Math.sin(st.tilt);
      const ty = st.oy + wingFoldX * Math.sin(st.tilt) + bp.ly * Math.cos(st.tilt);
      const tz = st.oz + wingFoldZ;

      const px = bp.sx + (tx - bp.sx) * ease;
      const py = bp.sy + (ty - bp.sy) * ease;
      const pz = bp.sz + (tz - bp.sz) * ease;

      const dy = py - 1.45;
      const x1 = px * cosY - pz * sinY;
      const z1 = px * sinY + pz * cosY;
      const y2 = dy * cosX - z1 * sinX + 1.45;
      const z2 = dy * sinX + z1 * cosX;

      const camDist = currentCamZ - z2;
      if (camDist <= 0.5) continue;

      const scale = focal / camDist;
      const sx = centerX + x1 * scale;
      const sy = centerY - y2 * scale;
      const drawSize = bp.size * 0.056 * scale;

      ctx.globalAlpha = (0.45 + 0.55 * ease) * (0.78 + 0.22 * Math.sin(elapsedSec * 5 + bp.phase));
      ctx.drawImage(sprites[bp.spriteIdx], sx - drawSize * 0.5, sy - drawSize * 0.5, drawSize, drawSize);
    }

    // 3. Hào quang ngôi sao vàng đỉnh cây
    const starScale = focal / currentCamZ;
    const starSy = centerY - ((STAR_Y - 1.45) * cosX + 1.45) * starScale;
    const haloSize = (1.05 + 0.2 * Math.sin(elapsedSec * 3.5) + pulseStrength * 0.55) * starScale;
    ctx.globalAlpha = 0.85;
    ctx.drawImage(sprites[5], centerX - haloSize * 0.5, starSy - haloSize * 0.5, haloSize, haloSize);

    ctx.restore();

    // 4. Dòng chữ chúc mừng dạng hạt nhũ nổi lên khi chạm vào cây thông
    updateAndDrawWishParticles(now, elapsedSec);

    // 5. Người tuyết mũi cà rốt, ông già Noel & ném tuyết trên sân tuyết
    drawSnowman(now, elapsedSec);
    updateAndDrawSantaActor(now, elapsedSec);
    updateAndDrawSnowballs(now);
  }

  let activeWish = null;

  function showWishParticles(text) {
    if (!text) return;
    const oc = document.createElement("canvas");
    oc.width = 960;
    oc.height = 190;
    const octx = oc.getContext("2d");
    octx.clearRect(0, 0, oc.width, oc.height);
    octx.fillStyle = "#ffffff";
    octx.textAlign = "center";
    octx.textBaseline = "middle";

    // Tự chia dòng nếu câu chúc dài, dùng nét chữ dày rõ ràng phân dải rộng như bánh sinh nhật
    const words = text.split(/\s+/);
    let lines = [text];
    if (words.length >= 6 && text.length > 30) {
      const mid = Math.ceil(words.length / 2);
      lines = [words.slice(0, mid).join(" "), words.slice(mid).join(" ")];
    }
    const fontSize = lines.length > 1 ? 50 : 58;
    octx.font = `700 ${fontSize}px "Quicksand", "Segoe UI", sans-serif`;
    if (lines.length === 1) {
      octx.fillText(lines[0], oc.width * 0.5, oc.height * 0.5, oc.width - 36);
    } else {
      octx.fillText(lines[0], oc.width * 0.5, oc.height * 0.33, oc.width - 36);
      octx.fillText(lines[1], oc.width * 0.5, oc.height * 0.70, oc.width - 36);
    }

    const imgData = octx.getImageData(0, 0, oc.width, oc.height).data;
    const targetW = Math.min(width * 0.92, 860);
    const scaleFactor = targetW / oc.width;
    const offsetX = width * 0.5 - (oc.width * scaleFactor) * 0.5;
    const offsetY = height * 0.05;
    const originX = width * 0.5;
    const originY = height * 0.44;

    const pts = [];
    const step = isMobile ? 3 : 2;
    for (let y = 0; y < oc.height; y += step) {
      for (let x = 0; x < oc.width; x += step) {
        const a = imgData[(y * oc.width + x) * 4 + 3];
        if (a > 100) {
          pts.push({
            tx: offsetX + x * scaleFactor,
            ty: offsetY + y * scaleFactor,
            sx: originX + (Math.random() - 0.5) * 120,
            sy: originY + (Math.random() - 0.5) * 80,
            spriteIdx: Math.random() < 0.5 ? 5 : Math.random() < 0.75 ? 3 : 7,
            phase: Math.random() * Math.PI * 2,
            delay: Math.random() * 0.22,
            size: (isMobile ? 5.6 : 6.8) * (0.88 + Math.random() * 0.32)
          });
        }
      }
    }

    const maxPts = isMobile ? 1600 : 2800;
    if (pts.length > maxPts) {
      const stride = pts.length / maxPts;
      const sampled = [];
      for (let i = 0; i < maxPts; i++) {
        sampled.push(pts[Math.floor(i * stride)]);
      }
      activeWish = { startTime: performance.now(), pts: sampled };
    } else {
      activeWish = { startTime: performance.now(), pts };
    }
  }

  function updateAndDrawWishParticles(now, elapsedSec) {
    if (!activeWish) return;
    const elapsed = now - activeWish.startTime;
    const totalDur = 4300;
    if (elapsed >= totalDur) {
      activeWish = null;
      return;
    }

    const gatherP = Math.min(1, elapsed / 950);
    const fadeOut = elapsed > 3300 ? Math.max(0, 1 - (elapsed - 3300) / 1000) : 1;

    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = "lighter";

    for (let i = 0; i < activeWish.pts.length; i++) {
      const p = activeWish.pts[i];
      const t = Math.min(1, Math.max(0, (gatherP - p.delay) / (1 - p.delay)));
      const inv = 1 - t;
      const ease = 1 - inv * inv * inv;

      const driftY = elapsed > 3300 ? -((elapsed - 3300) * 0.025) : 0;
      const px = p.sx + (p.tx - p.sx) * ease;
      const py = p.sy + (p.ty - p.sy) * ease + Math.sin(elapsedSec * 2.8 + p.phase) * 1.4 + driftY;
      const tw = 0.75 + 0.25 * Math.sin(elapsedSec * 5 + p.phase);

      ctx.globalAlpha = ease * fadeOut * tw;
      ctx.drawImage(sprites[p.spriteIdx], px - p.size * 0.5, py - p.size * 0.5, p.size, p.size);
    }

    ctx.restore();
  }

  rafId = requestAnimationFrame(animate);

  return {
    startAssemble,
    triggerPulse,
    showWishParticles,
    rotateBy(dRotY, dRotX) {
      if (!isActive) return;
      targetRotY += dRotY;
      targetRotX = Math.max(-0.25, Math.min(0.38, targetRotX + dRotX));
    },
    zoomBy(deltaZ) {
      if (!isActive) return;
      const minZ = isMobile ? 9.4 : 7.8;
      targetCamZ = Math.max(minZ, Math.min(14.8, targetCamZ + deltaZ));
    },
    hoverAtNDC() {
      if (!isActive) return;
      pulseStrength = Math.max(pulseStrength, 0.25);
    },
    clearHover() { },
    dispose() {
      if (rafId) cancelAnimationFrame(rafId);
      container.removeEventListener("pointerdown", handlePointerDown);
      container.removeEventListener("wheel", handleWheel);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("resize", resize);
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    }
  };
}
