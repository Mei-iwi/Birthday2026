/* =========================================================================
   TƯƠNG TÁC BÁNH KEM QUA CAMERA (MEDIAPIPE HANDS QUA CDN - WEB TĨNH 100%)
   - Di chuyển bàn tay (xòe 5 ngón): Xoay bánh kem 3D
   - Trỏ 1 ngón: Chạm / tạo gợn sóng hạt trực tiếp trên bánh
   - Chụm / mở 2 ngón (cái + trỏ): Phóng to / Thu nhỏ bánh
   - Xòe 5 ngón rồi nắm tay lại: Thổi tắt 3 ngọn nến
   ========================================================================= */

export function initCameraHandControl({
  videoEl,
  onToggleChange,
  onStatusChange,
  onProgress,
  onRotate,
  onHover,
  onClearHover,
  onZoom,
  onBlowTrigger,
  onFistAction,
  onBookNext,
  onBookPrev
}) {
  let enabled = false;
  let isEnabling = false;
  let stream = null;
  let hands = null;
  let rafId = null;
  let isProcessing = false;
  let lastSendTime = 0;

  let sceneMode = "cake"; // "cake" | "book" | "tree"
  let prevPalm = null;
  let smoothPinchDist = null;
  let prevPinchDist = null;
  let smoothZoomY = null;
  let prevZoomY = null;
  let smoothNdc = null;
  let lastHoverNdc = null;
  let lastOpenPalmTime = 0;
  let fistCooldownUntil = 0;
  let bookSwipeCooldownUntil = 0;
  let lastStatusText = "";

  function getIdleStatus() {
    if (sceneMode === "book") return "1 ngón: Chỉ / Giữ chọn · Vẫy: Lật trang";
    if (sceneMode === "tree") return "1 ngón: Giữ mở ảnh · 5 ngón: Xoay · Nắm: Đóng";
    return "1 ngón: Chuột · 5 ngón: Xoay · Nắm: Thổi";
  }

  function setStatus(text) {
    if (text === lastStatusText) return;
    lastStatusText = text;
    if (onStatusChange) onStatusChange(text);
  }

  function isFingerExtended(lm, tipIdx, pipIdx) {
    const wrist = lm[0];
    const dTip = Math.hypot(lm[tipIdx].x - wrist.x, lm[tipIdx].y - wrist.y);
    const dPip = Math.hypot(lm[pipIdx].x - wrist.x, lm[pipIdx].y - wrist.y);
    return dTip > dPip * 1.07 && lm[tipIdx].y < lm[pipIdx].y + 0.02;
  }

  function isThumbExtended(lm) {
    // Khoảng cách từ đầu ngón cái (4) tới gốc ngón út (17) lớn hơn khớp ngón cái (2) tới gốc ngón út (17)
    const dTip = Math.hypot(lm[4].x - lm[17].x, lm[4].y - lm[17].y);
    const dBase = Math.hypot(lm[2].x - lm[17].x, lm[2].y - lm[17].y);
    return dTip > dBase * 1.15;
  }

  function handleResults(results) {
    isProcessing = false;
    if (!enabled) return;

    const multi = results.multiHandLandmarks;
    if (!multi || multi.length === 0) {
      prevPalm = null;
      smoothPinchDist = null;
      prevPinchDist = null;
      smoothZoomY = null;
      prevZoomY = null;
      smoothNdc = null;
      lastOpenPalmTime = 0;
      if (onClearHover) onClearHover();
      setStatus(getIdleStatus());
      return;
    }

    const lm = multi[0];
    const thumbUp = isThumbExtended(lm);
    const indexUp = isFingerExtended(lm, 8, 6);
    const middleUp = isFingerExtended(lm, 12, 10);
    const ringUp = isFingerExtended(lm, 16, 14);
    const pinkyUp = isFingerExtended(lm, 20, 18);

    const upCount =
      (thumbUp ? 1 : 0) +
      (indexUp ? 1 : 0) +
      (middleUp ? 1 : 0) +
      (ringUp ? 1 : 0) +
      (pinkyUp ? 1 : 0);

    const now = performance.now();

    // 1. Nắm tay lại sau khi vừa xòe tay (hoặc vừa chỉ ở cây) -> Hành động theo màn hiện tại
    if (upCount === 0 && now > fistCooldownUntil && now - lastOpenPalmTime < 1400) {
      prevPalm = null;
      smoothPinchDist = null;
      prevPinchDist = null;
      smoothZoomY = null;
      prevZoomY = null;
      lastOpenPalmTime = 0;
      fistCooldownUntil = now + (sceneMode === "cake" ? 3500 : 1200);
      if (sceneMode === "cake") {
        if (onClearHover) onClearHover();
        setStatus("Nắm tay: Đang thổi nến!");
        if (onFistAction) onFistAction("cake");
        else if (onBlowTrigger) onBlowTrigger();
      } else if (sceneMode === "book") {
        if (onClearHover) onClearHover();
        setStatus("Nắm tay: Chuyển cảnh!");
        if (onFistAction) onFistAction("book");
      } else if (sceneMode === "tree") {
        setStatus("Nắm tay: Mở / Đóng ảnh");
        if (onFistAction) onFistAction("tree", lastHoverNdc);
      }
      return;
    }

    // 2. Di chuyển con trỏ ảo bằng 1 ngón trỏ thay cho chuột (hoạt động trên mọi màn)
    if (!thumbUp && indexUp && !middleUp && !ringUp && !pinkyUp) {
      prevPalm = null;
      smoothPinchDist = null;
      prevPinchDist = null;
      smoothZoomY = null;
      prevZoomY = null;
      if (sceneMode === "tree") {
        lastOpenPalmTime = now;
      }
      const rawX = (1 - lm[8].x) * 2 - 1;
      const rawY = -(lm[8].y * 2 - 1);
      if (!smoothNdc) {
        smoothNdc = { x: rawX, y: rawY };
      } else {
        smoothNdc.x += (rawX - smoothNdc.x) * 0.42;
        smoothNdc.y += (rawY - smoothNdc.y) * 0.42;
      }
      lastHoverNdc = { x: smoothNdc.x, y: smoothNdc.y };
      if (onHover) onHover(smoothNdc.x, smoothNdc.y);
      if (sceneMode === "tree") {
        setStatus("1 ngón: Di chuyển / Giữ vào ảnh để mở");
      } else if (sceneMode === "book") {
        setStatus("1 ngón: Di chuyển / Giữ lên trang để bấm");
      } else {
        setStatus("1 ngón: Di chuyển chạm bánh");
      }
      return;
    }

    smoothNdc = null;
    if (onClearHover) onClearHover();

    // 3. Phóng to / Thu nhỏ mượt bằng 2 ngón:
    //    - Kiểu 1: Chụm/mở ngón cái + trỏ
    //    - Kiểu 2: Giơ 2 ngón trỏ + giữa (đưa lên phóng to, hạ xuống thu nhỏ)
    if (sceneMode !== "book" && thumbUp && indexUp && !middleUp && !ringUp && !pinkyUp) {
      prevPalm = null;
      smoothZoomY = null;
      prevZoomY = null;
      const rawPinch = Math.hypot(lm[4].x - lm[8].x, lm[4].y - lm[8].y);
      smoothPinchDist = smoothPinchDist === null ? rawPinch : smoothPinchDist + (rawPinch - smoothPinchDist) * 0.38;
      if (prevPinchDist !== null && onZoom) {
        const delta = prevPinchDist - smoothPinchDist;
        if (Math.abs(delta) > 0.0018) {
          onZoom(Math.max(-0.85, Math.min(0.85, delta * 26)));
        }
      }
      prevPinchDist = smoothPinchDist;
      setStatus("2 ngón: Đang phóng to / thu nhỏ");
      return;
    }
    smoothPinchDist = null;
    prevPinchDist = null;

    if (sceneMode !== "book" && indexUp && middleUp && !ringUp && !pinkyUp) {
      prevPalm = null;
      const rawY = (lm[8].y + lm[12].y) * 0.5;
      smoothZoomY = smoothZoomY === null ? rawY : smoothZoomY + (rawY - smoothZoomY) * 0.38;
      if (prevZoomY !== null && onZoom) {
        const dy = smoothZoomY - prevZoomY;
        if (Math.abs(dy) > 0.0018) {
          onZoom(Math.max(-0.85, Math.min(0.85, dy * 22)));
        }
      }
      prevZoomY = smoothZoomY;
      setStatus("2 ngón: Đưa lên phóng to / xuống thu nhỏ");
      return;
    }
    smoothZoomY = null;
    prevZoomY = null;

    // 4. Xòe 4-5 ngón ghi nhớ trạng thái sẵn sàng nắm tay
    if (upCount >= 4) {
      lastOpenPalmTime = now;
    }

    if (upCount >= 3) {
      const palmX = 1 - lm[9].x;
      const palmY = lm[9].y;

      if (sceneMode === "book") {
        if (now < bookSwipeCooldownUntil) {
          // Cập nhật vị trí nghỉ hiện tại trong thời gian chờ để tránh động tác đưa tay về gây lật ngược
          prevPalm = { x: palmX, y: palmY };
          setStatus("Đang lật trang...");
          return;
        }
        if (prevPalm) {
          const dx = palmX - prevPalm.x;
          if (dx < -0.052) {
            bookSwipeCooldownUntil = now + 1000;
            prevPalm = { x: palmX, y: palmY };
            setStatus("Vẫy trái: Lật trang sau");
            if (onBookNext) onBookNext();
            return;
          }
          if (dx > 0.052) {
            bookSwipeCooldownUntil = now + 1000;
            prevPalm = { x: palmX, y: palmY };
            setStatus("Vẫy phải: Lật trang trước");
            if (onBookPrev) onBookPrev();
            return;
          }
        }
        prevPalm = { x: palmX, y: palmY };
        setStatus(upCount >= 4 ? "Vẫy trái/phải lật trang · Nắm để đi tiếp" : "Vẫy tay trái/phải để lật trang");
        return;
      }

      if (prevPalm && onRotate) {
        const dx = palmX - prevPalm.x;
        const dy = palmY - prevPalm.y;
        if (Math.abs(dx) > 0.003 || Math.abs(dy) > 0.003) {
          onRotate(dx * 4.2, dy * 2.4);
        }
      }
      prevPalm = { x: palmX, y: palmY };
      if (sceneMode === "tree") {
        setStatus(upCount === 5 ? "5 ngón: Xoay cây (Nắm để đóng/mở)" : "Di chuyển tay: Xoay cây");
      } else {
        setStatus(upCount === 5 ? "5 ngón: Xoay (Nắm tay để thổi)" : "Di chuyển tay: Xoay bánh");
      }
      return;
    }

    prevPalm = null;
    setStatus(getIdleStatus());
  }

  function processFrame(now) {
    if (!enabled) return;
    rafId = requestAnimationFrame(processFrame);

    if (
      !document.hidden &&
      hands &&
      videoEl.readyState >= 2 &&
      !isProcessing &&
      now - lastSendTime >= 95
    ) {
      lastSendTime = now;
      isProcessing = true;
      hands.send({ image: videoEl }).catch(() => {
        isProcessing = false;
      });
    }
  }

  let mediaPipePromise = null;
  let mediaPipeBaseUrl = "https://cdn.jsdelivr.net/npm/@mediapipe/hands";
  let progressTimer = null;
  let hideProgressTimer = null;

  function reportProgress(percent, label) {
    if (onProgress) onProgress(percent, label);
    if (label) setStatus(label);
  }

  function clearProgressTimers() {
    if (progressTimer) {
      clearInterval(progressTimer);
      progressTimer = null;
    }
    if (hideProgressTimer) {
      clearTimeout(hideProgressTimer);
      hideProgressTimer = null;
    }
  }

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = src;
      script.crossOrigin = "anonymous";
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error(`Failed to load ${src}`));
      document.head.appendChild(script);
    });
  }

  function ensureMediaPipeLoaded() {
    if (typeof window.Hands !== "undefined") return Promise.resolve();
    if (mediaPipePromise) return mediaPipePromise;
    mediaPipePromise = loadScript("https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js")
      .then(() => {
        mediaPipeBaseUrl = "https://cdn.jsdelivr.net/npm/@mediapipe/hands";
      })
      .catch(() =>
        loadScript("https://unpkg.com/@mediapipe/hands/hands.js").then(() => {
          mediaPipeBaseUrl = "https://unpkg.com/@mediapipe/hands";
        })
      )
      .catch((err) => {
        mediaPipePromise = null;
        throw err;
      });
    return mediaPipePromise;
  }

  async function openCameraStream() {
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 320 },
          height: { ideal: 240 }
        },
        audio: false
      });
    } catch (err) {
      // Dự phòng nếu webcam laptop không khớp ràng buộc facingMode/kích thước
      return await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false
      });
    }
  }

  async function enable() {
    if (enabled || isEnabling) return;
    if (/Android/i.test(navigator.userAgent)) return;
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus("Trình duyệt không hỗ trợ Camera");
      return;
    }

    isEnabling = true;
    clearProgressTimers();
    try {
      // 1. Xin quyền và mở camera NGAY trong user-gesture click (không chờ tải script trước)
      if (onToggleChange) onToggleChange(true);
      reportProgress(15, "Đang mở camera... 15%");
      stream = await openCameraStream();
      videoEl.muted = true;
      videoEl.playsInline = true;
      videoEl.srcObject = stream;
      await videoEl.play();

      enabled = true;
      reportProgress(35, "Đã mở camera, đang tải AI... 35%");

      // 2. Tải thư viện nhận diện tay MediaPipe (nếu chưa có) sau khi camera đã lên hình
      if (typeof window.Hands === "undefined") {
        let simPct = 40;
        progressTimer = setInterval(() => {
          simPct = Math.min(68, simPct + 4);
          reportProgress(simPct, `Đang tải nhận diện tay... ${simPct}%`);
        }, 240);
        try {
          await ensureMediaPipeLoaded();
        } catch (mpErr) {
          clearProgressTimers();
          reportProgress(null, "Lỗi tải thư viện tay");
          return;
        } finally {
          if (progressTimer) {
            clearInterval(progressTimer);
            progressTimer = null;
          }
        }
      }

      if (!enabled) return;

      reportProgress(75, "Đang khởi tạo mô hình AI... 75%");
      if (!hands) {
        hands = new window.Hands({
          locateFile: (file) => `${mediaPipeBaseUrl}/${file}`
        });
        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 0,
          minDetectionConfidence: 0.6,
          minTrackingConfidence: 0.55
        });
        hands.onResults(handleResults);
        if (typeof hands.initialize === "function") {
          await hands.initialize();
        }
      }

      if (!enabled) return;

      prevPalm = null;
      smoothPinchDist = null;
      prevPinchDist = null;
      smoothZoomY = null;
      prevZoomY = null;
      lastOpenPalmTime = 0;
      reportProgress(100, "Camera sẵn sàng! (100%)");
      hideProgressTimer = setTimeout(() => {
        if (onProgress) onProgress(null);
        if (enabled) setStatus(getIdleStatus());
      }, 700);
      rafId = requestAnimationFrame(processFrame);
    } catch (err) {
      disable();
      if (err && err.name === "NotAllowedError") {
        setStatus("Chưa cấp quyền Camera");
      } else if (err && err.name === "NotFoundError") {
        setStatus("Không tìm thấy Camera");
      } else {
        setStatus("Không mở được Camera");
      }
    } finally {
      isEnabling = false;
    }
  }

  function disable() {
    enabled = false;
    isProcessing = false;
    clearProgressTimers();
    if (onProgress) onProgress(null);
    prevPalm = null;
    prevPinchDist = null;
    lastOpenPalmTime = 0;
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    if (stream) {
      stream.getTracks().forEach((tr) => tr.stop());
      stream = null;
    }
    if (videoEl) {
      videoEl.srcObject = null;
    }
    if (onClearHover) onClearHover();
    if (onToggleChange) onToggleChange(false);
  }

  function toggle() {
    if (enabled) disable();
    else enable();
  }

  function setSceneMode(nextMode) {
    sceneMode = nextMode || "cake";
    prevPalm = null;
    prevPinchDist = null;
    smoothNdc = null;
    lastHoverNdc = null;
    lastOpenPalmTime = 0;
    if (onClearHover) onClearHover();
    if (enabled) {
      setStatus(getIdleStatus());
    }
  }

  return {
    enable,
    disable,
    toggle,
    setSceneMode,
    isEnabled: () => enabled,
    destroy() {
      disable();
      if (hands && hands.close) {
        try {
          hands.close();
        } catch (_) {}
      }
      hands = null;
    }
  };
}
