/* =========================================================================
   HIỆU ỨNG MÁY BAY CÓ NGƯỜI LÁI KÉO ẢNH BAY TỪ DƯỚI LÊN (NÉ BÁNH KEM + VẼ KHÓI TRÁI TIM)
   Tách riêng thành module để dễ dàng tích hợp vào React useEffect sau này.
   ========================================================================= */

export function initAirplaneFlyby(
  canvas,
  {
    planeUrl = "./images/airplane-bunny.png",
    photos = ["./images/fly-1.jpg", "./images/fly-2.jpg", "./images/fly-3.jpg"],
    isEnabled = () => true
  } = {}
) {
  if (!canvas) return { triggerNow: () => {}, destroy: () => {} };
  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  let rafId = null;

  let planeImg = null;
  let loadedImgs = null;

  function ensureAssetsLoaded() {
    if (planeImg) return;
    planeImg = new Image();
    planeImg.src = planeUrl;
    loadedImgs = photos.map((url) => {
      const img = new Image();
      img.src = url;
      return img;
    });
  }

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resize);
  resize();

  let flight = null;
  let smokePuffs = [];
  let scheduleTimer = null;

  // Tính tọa độ đường bay:
  // - "diagonal": từ góc dưới -> lượn ziczac né bánh kem -> bay lên trên
  // - "horizontal": bay ngang giữa màn hình -> đến bánh kem bay cao lên né -> hạ xuống giữa bay qua bên kia
  function getFlightPoint(p, fromLeft, flightType = "diagonal") {
    if (flightType === "horizontal") {
      const startX = fromLeft ? -90 : width + 90;
      const endX = fromLeft ? width + 120 : -120;
      const midY = height * 0.54;
      const x = startX + (endX - startX) * p;

      // Khi vào vùng bánh kem (p từ 0.20 -> 0.80), vọt lên cao né bánh kem rồi hạ xuống lại mức giữa
      let yOffset = 0;
      if (p > 0.20 && p < 0.80) {
        const localT = (p - 0.20) / 0.60;
        const arch = Math.sin(localT * Math.PI);
        const climbHeight = Math.min(height * 0.34, 240);
        yOffset = -Math.pow(arch, 1.35) * climbHeight;
      }
      return { x, y: midY + yOffset };
    }

    const startX = fromLeft ? -90 : width + 90;
    const startY = height * 0.88;
    const endX = fromLeft ? width + 120 : -120;
    const endY = -100;

    // Đường chéo cơ bản từ góc dưới lên góc trên đối diện
    const baseX = startX + (endX - startX) * p;
    const baseY = startY + (endY - startY) * p;

    // Khi đến gần bánh kem (p khoảng 0.22 -> 0.78), máy bay lượn ziczac né bánh kem
    const cakeX = width * 0.5;
    const cakeY = height * 0.52;
    const zone = Math.max(0, Math.sin(((p - 0.18) / 0.64) * Math.PI));
    const envelope = p > 0.18 && p < 0.82 ? Math.pow(zone, 0.8) : 0;

    // Đẩy đường bay né hẳn sang bên/trên bánh kem + dao động ziczac mượt 3 nhịp
    const dodgeDir = fromLeft ? -1 : 1;
    const dodgeX = dodgeDir * Math.min(width * 0.26, 200) * envelope;
    const dodgeY = -Math.min(height * 0.10, 65) * envelope;

    const zigzagAmpX = Math.min(width * 0.11, 75) * envelope;
    const zigzagAmpY = Math.min(height * 0.06, 42) * envelope;
    const zigzagPhase = ((p - 0.18) / 0.64) * Math.PI * 3.5;

    let x = baseX + dodgeX + Math.sin(zigzagPhase) * zigzagAmpX;
    let y = baseY + dodgeY + Math.cos(zigzagPhase * 1.2) * zigzagAmpY;

    // Đảm bảo luôn giữ khoảng cách an toàn né vùng giữa bánh kem
    const dx = x - cakeX;
    const dy = y - cakeY;
    const minSafeR = Math.min(width, height) * 0.24;
    const d = Math.hypot(dx, dy);
    if (d < minSafeR && d > 0.01) {
      x = cakeX + (dx / d) * minSafeR;
      y = cakeY + (dy / d) * minSafeR;
    }

    return { x, y };
  }

  function startFlight() {
    ensureAssetsLoaded();
    if (!isEnabled()) return;
    const fromLeft = Math.random() > 0.5;
    const flightType = Math.random() > 0.5 ? "diagonal" : "horizontal";
    // Chọn ngẫu nhiên từ 3 đến 5 ảnh cho mỗi chuyến bay
    const photoCount = 3 + Math.floor(Math.random() * 3);
    const flightImgs = Array.from({ length: photoCount }, (_, idx) => {
      const randIdx = (idx + Math.floor(Math.random() * loadedImgs.length)) % loadedImgs.length;
      return loadedImgs[randIdx];
    });
    flight = {
      fromLeft,
      flightType,
      flightImgs,
      startTime: performance.now(),
      duration: 13500, // Bay chậm rãi 13.5 giây để đoàn ảnh đi hết qua màn hình
      lastSmokeTime: 0
    };
  }

  function scheduleNextFlight(delayMs) {
    clearTimeout(scheduleTimer);
    scheduleTimer = setTimeout(() => {
      if (isEnabled() && !flight) {
        startFlight();
      }
      scheduleNextFlight(9500 + Math.random() * 3500);
    }, delayMs);
  }

  function drawAirplaneAndPilot(x, y, angle, fromLeft) {
    ctx.save();
    ctx.translate(x, y);

    if (fromLeft) {
      // Ảnh gốc hướng sang trái -> lật ngang để hướng sang phải khi bay từ trái qua
      ctx.rotate(angle);
      ctx.scale(-1, 1);
    } else {
      // Giữ nguyên hướng trái khi bay từ phải qua
      ctx.rotate(angle + Math.PI);
    }

    const planeSize = Math.max(82, Math.min(126, width * 0.16));
    if (planeImg && planeImg.complete && planeImg.naturalWidth > 0) {
      ctx.drawImage(planeImg, -planeSize / 2, -planeSize / 2, planeSize, planeSize);
    }

    ctx.restore();
  }

  function drawTowedPhotos(p, fromLeft, flightType, flightImgs, planeX, planeY, angle, tNow) {
    const imgW = Math.max(46, Math.min(66, width * 0.11));
    const imgH = imgW * 1.15;
    const count = flightImgs.length; // Ngẫu nhiên 3 - 5 ảnh nối đuôi nhau

    // Điểm móc dây ở đuôi máy bay
    const tailX = planeX - Math.cos(angle) * 32;
    const tailY = planeY - Math.sin(angle) * 32;

    // Dây từ máy bay đến ảnh đầu tiên dài hơn, rồi nối tiếp 3 - 5 ảnh theo đường bay thực tế
    const firstGapP = 0.068;
    const itemGapP = 0.056;

    const nodes = [{ x: tailX, y: tailY }];
    for (let i = 0; i < count; i++) {
      const sampleP = p - (firstGapP + i * itemGapP);
      const pt = getFlightPoint(sampleP, fromLeft, flightType);
      const swayY = Math.sin(tNow * 0.005 + i * 1.1) * 5;
      nodes.push({ x: pt.x, y: pt.y + swayY, img: flightImgs[i], idx: i });
    }

    // Vẽ sợi dây nối dài từ đuôi máy bay qua từng tấm ảnh
    ctx.save();
    ctx.strokeStyle = "rgba(26, 166, 183, 0.78)";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(nodes[0].x, nodes[0].y);
    for (let i = 1; i < nodes.length; i++) {
      const prev = nodes[i - 1];
      const curr = nodes[i];
      ctx.quadraticCurveTo(
        (prev.x + curr.x) / 2,
        (prev.y + curr.y) / 2 + 7,
        curr.x,
        curr.y
      );
    }
    ctx.stroke();
    ctx.restore();

    // Vẽ 4 khung ảnh Polaroid nhỏ xinh nối đuôi nhau
    for (let i = 1; i < nodes.length; i++) {
      const n = nodes[i];
      const img = n.img;
      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.rotate(Math.sin(tNow * 0.0045 + n.idx * 0.9) * 0.09);
      ctx.fillStyle = "rgba(140, 82, 102, 0.2)";
      ctx.beginPath();
      ctx.roundRect(-imgW / 2 - 2, -imgH / 2 - 1, imgW + 8, imgH + 12, 5);
      ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.roundRect(-imgW / 2 - 4, -imgH / 2 - 4, imgW + 8, imgH + 12, 5);
      ctx.fill();

      if (img && img.complete && img.naturalWidth > 0) {
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;
        const side = Math.min(iw, ih);
        const sx = (iw - side) * 0.5;
        const sy = (ih - side) * 0.28;
        ctx.drawImage(img, sx, sy, side, side, -imgW / 2, -imgH / 2, imgW, imgH - 4);
      } else {
        ctx.fillStyle = "#ffe5ec";
        ctx.fillRect(-imgW / 2, -imgH / 2, imgW, imgH - 4);
      }
      ctx.restore();
    }
  }

  let wasDirty = false;

  function loop(now) {
    rafId = requestAnimationFrame(loop);
    if (document.hidden) return;

    if (!isEnabled()) {
      flight = null;
      smokePuffs = [];
      if (wasDirty) {
        ctx.clearRect(0, 0, width, height);
        wasDirty = false;
      }
      return;
    }

    if (!flight && smokePuffs.length === 0) {
      if (wasDirty) {
        ctx.clearRect(0, 0, width, height);
        wasDirty = false;
      }
      return;
    }

    ctx.clearRect(0, 0, width, height);
    wasDirty = true;

    // 1. Cập nhật máy bay & tạo khói
    if (flight) {
      const p = (now - flight.startTime) / flight.duration;
      const exitP = 1.12 + flight.flightImgs.length * 0.056;
      if (p >= exitP) {
        flight = null;
      } else {
        const pos = getFlightPoint(p, flight.fromLeft, flight.flightType);
        const nextPos = getFlightPoint(p + 0.01, flight.fromLeft, flight.flightType);
        const angle = Math.atan2(nextPos.y - pos.y, nextPos.x - pos.x);

        // Sinh vệt khói nhẹ phía sau máy bay (không vẽ hình trái tim)
        if (p <= 1.02 && now - flight.lastSmokeTime >= 55) {
          flight.lastSmokeTime = now;
          smokePuffs.push({
            x: pos.x - Math.cos(angle) * 20 + (Math.random() - 0.5) * 3,
            y: pos.y - Math.sin(angle) * 20 + (Math.random() - 0.5) * 3,
            r: 4.5 + Math.random() * 2.5,
            life: 1,
            decay: 0.015
          });
        }

        // Vẽ khói phía sau trước
        for (let i = smokePuffs.length - 1; i >= 0; i--) {
          const sp = smokePuffs[i];
          sp.life -= sp.decay;
          sp.r += 0.04;
          if (sp.life <= 0) {
            smokePuffs.splice(i, 1);
            continue;
          }
          ctx.fillStyle = `rgba(255, 255, 255, ${sp.life * 0.55})`;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
          ctx.fill();
        }

        drawTowedPhotos(p, flight.fromLeft, flight.flightType, flight.flightImgs, pos.x, pos.y, angle, now);
        drawAirplaneAndPilot(pos.x, pos.y, angle, flight.fromLeft);
      }
    } else if (smokePuffs.length > 0) {
      for (let i = smokePuffs.length - 1; i >= 0; i--) {
        const sp = smokePuffs[i];
        sp.life -= sp.decay;
        sp.r += 0.04;
        if (sp.life <= 0) {
          smokePuffs.splice(i, 1);
          continue;
        }
        ctx.fillStyle = `rgba(255, 255, 255, ${sp.life * 0.55})`;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, sp.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  // Chuyến đầu tiên xuất hiện sau 3.5 giây, sau đó lặp lại mỗi ~10 giây khi ở bánh kem
  scheduleNextFlight(3500);
  rafId = requestAnimationFrame(loop);

  return {
    triggerNow: startFlight,
    destroy() {
      if (rafId) cancelAnimationFrame(rafId);
      clearTimeout(scheduleTimer);
      window.removeEventListener("resize", resize);
    }
  };
}
