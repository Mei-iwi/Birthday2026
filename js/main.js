import { USER_CONFIG } from "./config.js";
import { createCutePastelArtwork } from "./artwork.js";
import { BlinkSoundEngine } from "./soundEngine.js";
import { initBokeh } from "./bokeh.js";
import { initAirplaneFlyby } from "./airplane.js";

/* =========================================================================
   ĐIỂM KHỞI CHẠY CHÍNH - KẾT NỐI UI, ÂM THANH, BÁNH 3D, MODAL & POLAROID
   ========================================================================= */

const bokehCanvas = document.getElementById("bokeh-canvas");
const planeCanvas = document.getElementById("plane-canvas");
const galaxyBgEl = document.getElementById("galaxy-bg");
const pinScreenEl = document.getElementById("pin-screen");
const pinCardEl = document.getElementById("pin-card");
const pinCoverImgEl = document.getElementById("pin-cover-img");
const pinInputs = Array.from(document.querySelectorAll(".pin-box"));
const pinKeypadEl = document.getElementById("pin-keypad");
const pinErrorEl = document.getElementById("pin-error");

const threeContainer = document.getElementById("three-container");
const mainTitleEl = document.getElementById("main-title");
const hintEl = document.getElementById("hint-text");

const cameraToggleBtn = document.getElementById("camera-toggle");
const iconCamOn = document.getElementById("icon-cam-on");
const iconCamOff = document.getElementById("icon-cam-off");
const cameraPreviewEl = document.getElementById("camera-preview");
const cameraVideoEl = document.getElementById("camera-video");
const cameraStatusEl = document.getElementById("camera-status");
const cameraProgressEl = document.getElementById("camera-progress");
const cameraProgressBarEl = document.getElementById("camera-progress-bar");
const handCursorEl = document.getElementById("hand-cursor");

const gallerySection = document.getElementById("gallery-section");
const burstStageEl = document.getElementById("burst-stage");
const flipbookStageEl = document.getElementById("flipbook-stage");
const book3dEl = document.getElementById("book-3d");
const memoryTreeContainerEl = document.getElementById("memory-tree-container");
const galleryFooterEl = document.querySelector(".gallery-footer");
const btnBackCake = document.getElementById("btn-back-cake");

const lightboxOverlay = document.getElementById("lightbox-overlay");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCaption = document.getElementById("lightbox-caption");
const lyricSubtitleEl = document.getElementById("lyric-subtitle");

// 1. Khởi tạo nền dãy ngân hà / mây trôi & Bokeh + lời chúc đám mây (chỉ hiện khi ở bánh kem)
let isOnCake = false;

function clearCloudWishes() {
  document.querySelectorAll(".cloud-wish-bubble").forEach((el) => el.remove());
}

function showCloudWish(x, y, withSound = true) {
  if (!isOnCake) return;
  const names = USER_CONFIG.cloudNames || ["Lan Anh"];
  const templates = USER_CONFIG.cloudWishTemplates || ["Chúc mừng sinh nhật {name}!"];
  const randomName = names[Math.floor(Math.random() * names.length)];
  const randomTpl = templates[Math.floor(Math.random() * templates.length)];
  const text = randomTpl.replace("{name}", randomName);

  const bubble = document.createElement("div");
  bubble.className = "cloud-wish-bubble";
  bubble.textContent = text;

  const padX = Math.min(window.innerWidth * 0.44, 210);
  const safeX = Math.max(padX, Math.min(window.innerWidth - padX, x));
  const safeY = Math.max(70, Math.min(window.innerHeight - 90, y));
  bubble.style.left = `${safeX}px`;
  bubble.style.top = `${safeY}px`;

  document.body.appendChild(bubble);
  if (withSound) soundEngine.playClickBlink();
  setTimeout(() => bubble.remove(), 2650);
}

let pinRevealed = false;

const bokehController = initBokeh(bokehCanvas, {
  initialMode: "galaxy",
  onStarClick: (sx, sy) => {
    if (pinRevealed || pinUnlocked) return;
    pinRevealed = true;
    audioUnlocked = true;
    soundEngine.enable();
    soundEngine.playFountainSFX();

    // Đặt vị trí xuất phát 3D của bảng PIN trùng với vì sao vừa bấm
    const dx = sx - window.innerWidth / 2;
    const dy = sy - window.innerHeight / 2;
    pinCardEl.style.setProperty("--star-dx", `${dx}px`);
    pinCardEl.style.setProperty("--star-dy", `${dy}px`);

    // Tải trước Bánh kem 3D trong lúc người dùng đang nhập mã PIN để vào mượt tức thì
    ensureCakeScene().catch(() => {});

    // Đợi vì sao phóng to & bay vào giữa ~360ms rồi bung bảng PIN ra mượt mà
    setTimeout(() => {
      pinScreenEl.classList.remove("hidden");
    }, 360);
  },
  onCloudClick: (x, y) => {
    showCloudWish(x, y, true);
  },
  onAutoCloudWish: (x, y) => {
    showCloudWish(x, y, false);
  }
});

// 2. Khởi tạo bộ tổng hợp âm thanh Blink Blink + phụ đề lời bài hát (tự động phát, không cần nút loa)
const soundEngine = new BlinkSoundEngine(
  (enabled) => {
    if (!enabled) {
      lyricSubtitleEl.classList.remove("visible");
    }
  },
  (line) => {
    if (line) {
      lyricSubtitleEl.textContent = line;
      lyricSubtitleEl.classList.add("visible");
    } else {
      lyricSubtitleEl.classList.remove("visible");
    }
  }
);

let audioUnlocked = false;
function unlockAudioOnFirstGesture() {
  if (!audioUnlocked) {
    audioUnlocked = true;
    soundEngine.enable();
  } else {
    soundEngine.unlockMedia();
    if (soundEngine.ctx && soundEngine.ctx.state === "suspended") {
      soundEngine.ctx.resume();
    }
  }
}
window.addEventListener("pointerdown", unlockAudioOnFirstGesture, { passive: true });
window.addEventListener("click", unlockAudioOnFirstGesture, { passive: true });
window.addEventListener("keydown", unlockAudioOnFirstGesture, { passive: true });

// 3. Quyển sách 3D hiệu ứng lật trang, cây kỷ niệm 3D & hiệu ứng bung ảnh
let galleryBurstTimer = null;
let galleryConvergeTimer = null;
let treeTransitionTimer = null;
let currentBookPage = 0;
let totalBookSheets = 0;

const resolvedPhotos = (USER_CONFIG.polaroidPhotos || []).map((p, idx) => ({
  src: p.url || createCutePastelArtwork(p.theme || idx),
  caption: p.caption || ""
}));

initAirplaneFlyby(planeCanvas, {
  planeUrl: "./images/airplane-bunny.png",
  photos: resolvedPhotos.map((p) => p.src),
  isEnabled: () => isOnCake
});

function returnToCakeFromGallery() {
  clearTimeout(galleryBurstTimer);
  clearTimeout(galleryConvergeTimer);
  clearTimeout(treeTransitionTimer);
  isTransitioningToTree = false;
  burstStageEl.innerHTML = "";
  flipbookStageEl.classList.remove("visible", "transition-out");
  memoryTreeContainerEl.classList.remove("visible");
  galleryFooterEl.classList.remove("corner");
  memoryTreeSceneInstance?.stop();
  soundEngine.playClickBlink();
  gallerySection.classList.remove("active");
  setCameraScene("cake");
  ensureCakeScene().then((scene) => scene.startAssemble());
}

const lightboxCardEl = document.getElementById("lightbox-card");

function openTreePhotoLightbox(src, caption, clientX, clientY) {
  soundEngine.playClickBlink();
  const dx = (clientX ?? window.innerWidth / 2) - window.innerWidth / 2;
  const dy = (clientY ?? window.innerHeight / 2) - window.innerHeight / 2;
  lightboxCardEl.style.setProperty("--spot-dx", `${dx}px`);
  lightboxCardEl.style.setProperty("--spot-dy", `${dy}px`);

  lightboxImg.src = src;
  lightboxCaption.textContent = caption;
  lightboxOverlay.classList.remove("active");
  void lightboxOverlay.offsetWidth;
  lightboxOverlay.classList.add("active");
}

let memoryTreeSceneInstance = null;
let memoryTreePromise = null;

function ensureMemoryTreeScene() {
  if (memoryTreeSceneInstance) return Promise.resolve(memoryTreeSceneInstance);
  if (memoryTreePromise) return memoryTreePromise;
  memoryTreePromise = import("./tree3d.js")
    .then(({ createMemoryTreeScene }) => {
      memoryTreeSceneInstance = createMemoryTreeScene({
        container: memoryTreeContainerEl,
        photos: resolvedPhotos,
        onPhotoClick: (src, caption, clientX, clientY) => {
          openTreePhotoLightbox(src, caption, clientX, clientY);
        }
      });
      return memoryTreeSceneInstance;
    })
    .catch((err) => {
      memoryTreePromise = null;
      throw err;
    });
  return memoryTreePromise;
}

function buildFlipBook() {
  book3dEl.innerHTML = "";
  const photos = USER_CONFIG.polaroidPhotos || [];
  // Trang 0: Bìa sách + 15 trang ảnh + 1 trang chuyển tiếp cuối = 16 trang nội dung (/16)
  const totalContentPages = photos.length + 1;
  const sheets = [
    { type: "cover" },
    ...photos.map((p, idx) => ({
      type: "photo",
      src: p.url || createCutePastelArtwork(p.theme || idx),
      caption: p.caption || "",
      pageNum: idx + 1,
      totalPages: totalContentPages
    })),
    {
      type: "transition",
      pageNum: totalContentPages,
      totalPages: totalContentPages
    }
  ];

  totalBookSheets = sheets.length;
  currentBookPage = 0;

  sheets.forEach((data, idx) => {
    const sheet = document.createElement("div");
    sheet.className = "book-sheet";
    sheet.style.zIndex = String(sheets.length - idx);

    const front = document.createElement("div");
    if (data.type === "cover") {
      front.className = "sheet-face book-cover-face";
      front.innerHTML = `
        <div class="book-cover-frame">
          <div class="book-cover-title">Happy Birthday<br />Bé Bi</div>
          <div class="book-cover-sub">22 / 12 / 2026 — 21 tuổi</div>
          <div class="book-cover-hint">Chạm để lật trang ›</div>
        </div>
      `;
    } else if (data.type === "transition") {
      front.className = "sheet-face book-transition-face";
      front.innerHTML = `
        <div class="book-transition-title">Khu vườn kỷ niệm</div>
        <div class="book-transition-sub">Vẫn còn một điều bất ngờ nhỏ đang chờ Bé Bi ở phía sau...</div>
        <button type="button" class="pill-btn book-next-tree-btn">Đi tiếp →</button>
        <div class="book-page-num">${data.pageNum} / ${data.totalPages}</div>
      `;
      const nextBtn = front.querySelector(".book-next-tree-btn");
      const triggerNext = (e) => {
        e.stopPropagation();
        e.preventDefault();
        transitionBookToTree();
      };
      nextBtn.addEventListener("pointerup", triggerNext);
      nextBtn.addEventListener("click", triggerNext);
    } else {
      front.className = "sheet-face";
      front.innerHTML = `
        <div class="book-photo-wrap">
          <img src="${data.src}" alt="${data.caption}" loading="lazy" decoding="async" />
        </div>
        <div class="book-photo-caption">${data.caption}</div>
        <div class="book-page-num">${data.pageNum} / ${data.totalPages}</div>
      `;
    }

    const back = document.createElement("div");
    back.className = "sheet-face sheet-back";
    back.innerHTML = `
      <div class="sheet-back-pattern">
        ${data.type === "cover" ? "Kỷ niệm ngọt ngào ✨" : `Trang ${idx} ♥`}
      </div>
    `;

    sheet.appendChild(front);
    sheet.appendChild(back);

    // Nếu bấm vào trang đã lật (bên trái) -> lật ngược lại; bấm trang chưa lật (bên phải) -> lật tới
    // Riêng trang chuyển tiếp cuối cùng bấm vào đâu trên trang cũng chuyển cảnh sang cây 3D
    sheet.addEventListener("click", () => {
      if (bookJustSwiped) return;
      if (sheet.classList.contains("flipped")) {
        goToBookPage(currentBookPage - 1);
      } else if (data.type === "transition") {
        transitionBookToTree();
      } else if (currentBookPage < totalBookSheets - 1) {
        goToBookPage(currentBookPage + 1);
      }
    });

    book3dEl.appendChild(sheet);
  });

  updateBookUI();
}

let isTransitioningToTree = false;

function transitionBookToTree() {
  if (isTransitioningToTree) return;
  isTransitioningToTree = true;
  clearTimeout(treeTransitionTimer);

  soundEngine.playFountainSFX();
  try {
    bokehController.triggerSwirlVortex?.();
  } catch (_) {}

  flipbookStageEl.classList.add("transition-out");
  flipbookStageEl.classList.remove("visible");

  // Tải trước Cây 3D trong lúc hiệu ứng xoáy tròn đang chạy
  const treeReadyPromise = ensureMemoryTreeScene();

  treeTransitionTimer = setTimeout(async () => {
    flipbookStageEl.classList.remove("transition-out");
    galleryFooterEl.classList.add("corner");
    memoryTreeContainerEl.classList.add("visible");
    const treeScene = await treeReadyPromise;
    treeScene.startGrow();
    setCameraScene("tree");
    if (userPreferredCamera && !cameraHand.isEnabled()) {
      cameraHand.enable();
    }
  }, 960);
}

function goToBookPage(targetPage) {
  const clamped = Math.max(0, Math.min(totalBookSheets - 1, targetPage));
  if (clamped === currentBookPage) return;
  currentBookPage = clamped;
  soundEngine.playClickBlink();
  updateBookUI();
}

function updateBookUI() {
  if (currentBookPage > 0) {
    book3dEl.classList.add("is-open");
  } else {
    book3dEl.classList.remove("is-open");
  }

  const sheets = book3dEl.querySelectorAll(".book-sheet");
  sheets.forEach((sheet, idx) => {
    sheet.classList.remove("is-current");
    if (idx < currentBookPage) {
      sheet.classList.add("flipped");
      sheet.style.zIndex = String(idx + 1);
    } else if (idx === currentBookPage) {
      sheet.classList.remove("flipped");
      sheet.classList.add("is-current");
      sheet.style.zIndex = String(sheets.length + 20);
    } else {
      sheet.classList.remove("flipped");
      sheet.style.zIndex = String(sheets.length - idx);
    }
  });
}

// Hỗ trợ lướt ngang bằng cả chuột (PC) lẫn cảm ứng (Mobile) để lật phải / lật ngược
let bookSwipeStartX = null;
let bookJustSwiped = false;

book3dEl.addEventListener("pointerdown", (e) => {
  bookSwipeStartX = e.clientX;
  bookJustSwiped = false;
});

window.addEventListener("pointerup", (e) => {
  if (bookSwipeStartX === null) return;
  const dx = e.clientX - bookSwipeStartX;
  bookSwipeStartX = null;

  if (Math.abs(dx) > 32) {
    bookJustSwiped = true;
    setTimeout(() => {
      bookJustSwiped = false;
    }, 60);

    if (dx < 0) {
      // Lướt sang trái -> lật sang trang sau
      goToBookPage(currentBookPage + 1);
    } else {
      // Lướt sang phải -> lật ngược lại trang trước
      goToBookPage(currentBookPage - 1);
    }
  }
});

function openGallery() {
  clearTimeout(galleryBurstTimer);
  clearTimeout(galleryConvergeTimer);
  clearTimeout(treeTransitionTimer);

  threeContainer.classList.add("hidden");
  mainTitleEl.classList.remove("dimmed");
  isTransitioningToTree = false;
  flipbookStageEl.classList.remove("visible", "transition-out");
  memoryTreeContainerEl.classList.remove("visible");
  galleryFooterEl.classList.remove("corner");
  memoryTreeSceneInstance?.stop();
  gallerySection.classList.add("active");
  // Chuẩn bị sẵn Cây 3D trong lúc người dùng đang xem sách lật
  ensureMemoryTreeScene().catch(() => {});

  currentBookPage = 0;
  updateBookUI();

  // Giai đoạn 1: Chọn ngẫu nhiên tối đa 8 ảnh bung tỏa ra từ lõi dưới đáy rồi hội tụ vào sách
  burstStageEl.innerHTML = "";
  const allPhotos = USER_CONFIG.polaroidPhotos || [];
  const photos = allPhotos.slice(0, 8);
  const coreOffsetY = window.innerHeight * 0.36; // Tương ứng vị trí lõi dưới đáy (~84% màn hình)
  const cards = [];

  photos.forEach((item, idx) => {
    const imgSrc = item.url || createCutePastelArtwork(item.theme || idx);
    const card = document.createElement("div");
    card.className = "burst-card";
    card.innerHTML = `
      <img src="${imgSrc}" alt="${item.caption || "Kỷ niệm"}" />
      <div class="burst-card-caption">${item.caption || ""}</div>
    `;
    card.style.opacity = "0";
    card.style.transform = `translate(-50%, -50%) translate(0px, ${coreOffsetY}px) scale(0.08)`;
    burstStageEl.appendChild(card);
    cards.push(card);
  });

  void burstStageEl.offsetWidth;
  soundEngine.playFountainSFX();

  // Bung tỏa hình quạt quanh tâm màn hình
  const radiusX = Math.min(window.innerWidth * 0.34, 290);
  const radiusY = Math.min(window.innerHeight * 0.22, 160);

  requestAnimationFrame(() => {
    cards.forEach((card, idx) => {
      const ang = (idx / cards.length) * Math.PI * 2 - Math.PI / 2;
      const tx = Math.cos(ang) * radiusX;
      const ty = Math.sin(ang) * radiusY - 20;
      const rot = (idx % 2 === 0 ? 1 : -1) * (6 + (idx % 3) * 4);
      const delay = idx * 45;

      card.style.transition = `transform 0.85s cubic-bezier(0.22, 1.15, 0.36, 1) ${delay}ms, opacity 0.45s ease ${delay}ms`;
      card.style.opacity = "1";
      card.style.transform = `translate(-50%, -50%) translate(${tx}px, ${ty}px) scale(1) rotate(${rot}deg)`;
    });
  });

  // Giai đoạn 2: Sau khi bung ra (~1.15s), các ảnh xoay và hội tụ lại thành các trang vào quyển sách 3D
  galleryBurstTimer = setTimeout(() => {
    soundEngine.playClickBlink();
    cards.forEach((card, idx) => {
      const delay = idx * 35;
      card.style.transition = `transform 0.75s cubic-bezier(0.65, 0, 0.35, 1) ${delay}ms, opacity 0.55s ease ${delay + 200}ms`;
      card.style.transform = `translate(-50%, -50%) translate(0px, -20px) scale(1.1) rotateY(-25deg)`;
      card.style.opacity = "0";
    });

    galleryConvergeTimer = setTimeout(() => {
      burstStageEl.innerHTML = "";
      flipbookStageEl.classList.add("visible");
      setCameraScene("book");
      if (userPreferredCamera && !cameraHand.isEnabled()) {
        cameraHand.enable();
      }
    }, 550);
  }, 1150);
}

lightboxOverlay.addEventListener("click", () => {
  soundEngine.playClickBlink();
  lightboxOverlay.classList.remove("active");
});

let flipBookBuilt = false;
function ensureFlipBookBuilt() {
  if (flipBookBuilt) return;
  flipBookBuilt = true;
  buildFlipBook();
}

// 4. Khởi tạo lười Bánh kem 3D (chỉ tải và tạo hạt khi chạm vì sao / mở khóa PIN)
let cakeSceneInstance = null;
let cakeScenePromise = null;

function ensureCakeScene() {
  if (cakeSceneInstance) return Promise.resolve(cakeSceneInstance);
  if (cakeScenePromise) return cakeScenePromise;
  cakeScenePromise = import("./cake3d.js")
    .then(({ createBirthdayCakeScene }) => {
      cakeSceneInstance = createBirthdayCakeScene({
        container: threeContainer,
        poeticLines: USER_CONFIG.poeticLines,
        autoStart: false,
        onAssembleStart: () => {
          isOnCake = true;
          soundEngine.setMode("cake");
          threeContainer.classList.remove("hidden");
          mainTitleEl.classList.remove("dimmed", "hidden");
          hintEl.classList.remove("hidden");
          hintEl.classList.add("visible");
          soundEngine.playAssembleSFX();
          setCameraScene("cake");
          if (userPreferredCamera && !cameraHand.isEnabled()) {
            cameraHand.enable();
          }
        },
        onBlowOut: () => {
          isOnCake = false;
          clearCloudWishes();
          cameraHand.disable();
          mainTitleEl.classList.add("hidden");
          hintEl.classList.remove("visible");
          hintEl.classList.add("hidden");
          soundEngine.playBlowSFX();
          soundEngine.setMode("climax");
        },
        onFountainStart: () => {
          soundEngine.playFountainSFX();
        },
        onVerseChange: (idx) => {
          if (idx > 0) soundEngine.playFountainSFX();
        },
        onFountainEnded: () => {
          openGallery();
        }
      });
      return cakeSceneInstance;
    })
    .catch((err) => {
      cakeScenePromise = null;
      throw err;
    });
  return cakeScenePromise;
}

btnBackCake.addEventListener("click", returnToCakeFromGallery);

// 5. Khởi tạo tương tác Camera (MediaPipe Hands) thay cho nút loa ở góc trên bên phải
//    (Trên Android ẩn hoàn toàn chức năng Camera)
const isAndroidDevice = /Android/i.test(navigator.userAgent);
let activeCameraScene = "cake";
let userPreferredCamera = false;
const cameraLegendEl = cameraPreviewEl?.querySelector(".camera-legend");

function updateCameraLegend(mode) {
  if (!cameraLegendEl) return;
  if (mode === "book") {
    cameraLegendEl.innerHTML = `
      <div class="legend-item"><span>Vẫy trái/phải</span><b>Lật trang</b></div>
      <div class="legend-item"><span>Nắm (cuối)</span><b>Đi tiếp</b></div>
    `;
  } else if (mode === "tree") {
    cameraLegendEl.innerHTML = `
      <div class="legend-item"><span>5 ngón</span><b>Xoay cây</b></div>
      <div class="legend-item"><span>2 ngón</span><b>Phóng to/nhỏ</b></div>
      <div class="legend-item"><span>1 ngón</span><b>Chỉ ảnh</b></div>
      <div class="legend-item"><span>Nắm tay</span><b>Mở / Đóng</b></div>
    `;
  } else {
    cameraLegendEl.innerHTML = `
      <div class="legend-item"><span>5 ngón</span><b>Xoay bánh</b></div>
      <div class="legend-item"><span>2 ngón</span><b>Phóng to/nhỏ</b></div>
      <div class="legend-item"><span>1 ngón</span><b>Chạm bánh</b></div>
      <div class="legend-item"><span>Nắm tay</span><b>Thổi nến</b></div>
    `;
  }
}

let cameraHandInstance = null;
let cameraHandPromise = null;

function updateCameraProgressUI(percent, label) {
  if (label) cameraStatusEl.textContent = label;
  if (!cameraProgressEl || !cameraProgressBarEl) return;
  if (percent === null || percent === undefined) {
    cameraProgressEl.hidden = true;
    cameraProgressBarEl.style.width = "0%";
  } else {
    cameraProgressEl.hidden = false;
    cameraProgressBarEl.style.width = `${Math.max(0, Math.min(100, percent))}%`;
  }
}

function setCameraUIVisible(active) {
  if (active) {
    cameraToggleBtn.classList.add("active");
    cameraPreviewEl.classList.add("active");
    iconCamOn.style.display = "block";
    iconCamOff.style.display = "none";
  } else {
    cameraToggleBtn.classList.remove("active");
    cameraPreviewEl.classList.remove("active");
    iconCamOn.style.display = "none";
    iconCamOff.style.display = "block";
    updateCameraProgressUI(null);
  }
}

async function ensureCameraHandInstance() {
  if (cameraHandInstance) return cameraHandInstance;
  if (cameraHandPromise) return cameraHandPromise;

  cameraHandPromise = import("./cameraHand.js")
    .then(({ initCameraHandControl }) => {
      cameraHandInstance = initCameraHandControl({
        videoEl: cameraVideoEl,
        onToggleChange: setCameraUIVisible,
        onStatusChange: (text) => {
          cameraStatusEl.textContent = text;
        },
        onProgress: updateCameraProgressUI,
        onRotate: (dRotY, dRotX) => {
          if (activeCameraScene === "cake") {
            cakeSceneInstance?.rotateBy(dRotY, dRotX);
          } else if (activeCameraScene === "tree") {
            memoryTreeSceneInstance?.rotateBy(dRotY, dRotX);
          }
        },
        onHover: (ndcX, ndcY) => {
          const sx = (ndcX * 0.5 + 0.5) * window.innerWidth;
          const sy = (-ndcY * 0.5 + 0.5) * window.innerHeight;
          handCursorEl.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -50%) scale(1)`;
          handCursorEl.classList.add("active");
          if (activeCameraScene === "cake") {
            cakeSceneInstance?.hoverAtNDC(ndcX, ndcY);
          } else if (activeCameraScene === "tree") {
            const hit = memoryTreeSceneInstance?.findOrbAtScreen(sx, sy);
            handCursorEl.classList.toggle("hover-hit", Boolean(hit));
          }
        },
        onClearHover: () => {
          handCursorEl.classList.remove("active", "hover-hit");
          cakeSceneInstance?.clearHover();
        },
        onZoom: (deltaZ) => {
          if (activeCameraScene === "cake") {
            cakeSceneInstance?.zoomBy(deltaZ);
          } else if (activeCameraScene === "tree") {
            memoryTreeSceneInstance?.zoomBy(deltaZ);
          }
        },
        onBookNext: () => {
          if (activeCameraScene === "book") {
            goToBookPage(currentBookPage + 1);
          }
        },
        onBookPrev: () => {
          if (activeCameraScene === "book") {
            goToBookPage(currentBookPage - 1);
          }
        },
        onFistAction: (mode, hoverNdc) => {
          if (mode === "cake") {
            cakeSceneInstance?.triggerBlow();
          } else if (mode === "book") {
            if (currentBookPage >= totalBookSheets - 1) {
              transitionBookToTree();
            } else {
              goToBookPage(currentBookPage + 1);
            }
          } else if (mode === "tree") {
            if (lightboxOverlay.classList.contains("active")) {
              soundEngine.playClickBlink();
              lightboxOverlay.classList.remove("active");
              return;
            }
            if (hoverNdc && memoryTreeSceneInstance) {
              const sx = (hoverNdc.x * 0.5 + 0.5) * window.innerWidth;
              const sy = (-hoverNdc.y * 0.5 + 0.5) * window.innerHeight;
              const hit = memoryTreeSceneInstance.findOrbAtScreen(sx, sy);
              if (hit && hit.src) {
                openTreePhotoLightbox(hit.src, hit.caption || "", sx, sy);
              }
            }
          }
        }
      });
      cameraHandInstance.setSceneMode(activeCameraScene);
      return cameraHandInstance;
    })
    .catch((err) => {
      cameraHandPromise = null;
      throw err;
    });

  return cameraHandPromise;
}

const cameraHand = {
  async enable() {
    if (isAndroidDevice) return;
    setCameraUIVisible(true);
    updateCameraProgressUI(5, "Đang tải mô-đun camera... 5%");
    try {
      const inst = await ensureCameraHandInstance();
      await inst.enable();
    } catch (_) {
      setCameraUIVisible(false);
    }
  },
  disable() {
    if (cameraHandInstance) cameraHandInstance.disable();
    else setCameraUIVisible(false);
  },
  async toggle() {
    if (isAndroidDevice) return;
    if (cameraHandInstance && cameraHandInstance.isEnabled()) {
      cameraHandInstance.disable();
    } else {
      await this.enable();
    }
  },
  setSceneMode(mode) {
    if (cameraHandInstance) cameraHandInstance.setSceneMode(mode);
  },
  isEnabled: () => (cameraHandInstance ? cameraHandInstance.isEnabled() : false),
  destroy() {
    if (cameraHandInstance) cameraHandInstance.destroy();
  }
};

if (isAndroidDevice) {
  if (cameraToggleBtn) cameraToggleBtn.style.display = "none";
  if (cameraPreviewEl) cameraPreviewEl.style.display = "none";
  if (handCursorEl) handCursorEl.style.display = "none";
} else {
  cameraToggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    soundEngine.playClickBlink();
    userPreferredCamera = !cameraHand.isEnabled();
    cameraHand.toggle();
  });
}

function setCameraScene(mode) {
  activeCameraScene = mode;
  updateCameraLegend(mode);
  cameraHand.setSceneMode(mode);
}

// 5. Logic nhập mã PIN 6 ô (2 2 1 2 0 5) bằng bàn phím số trên màn hình + bàn phím cứng
pinCoverImgEl.src = USER_CONFIG.pinImageUrl || createCutePastelArtwork(0);
let pinDigits = [];
let pinUnlocked = false;

function syncPinBoxes() {
  pinInputs.forEach((box, idx) => {
    const val = pinDigits[idx] ?? "";
    box.value = val !== "" ? "♥" : "";
    if (val !== "") box.classList.add("filled");
    else box.classList.remove("filled");
  });
}

function unlockApp() {
  if (pinUnlocked) return;
  pinUnlocked = true;
  audioUnlocked = true;
  soundEngine.enable();
  soundEngine.playClickBlink();

  pinScreenEl.classList.add("hidden");
  galaxyBgEl.classList.add("hidden");
  document.body.classList.remove("is-locked");
  bokehController.setMode("sky");
  ensureFlipBookBuilt();

  setTimeout(async () => {
    pinScreenEl.style.display = "none";
    const scene = await ensureCakeScene();
    scene.startAssemble();
  }, 450);
}

function checkPinCode() {
  if (pinDigits.length < pinInputs.length) return;
  const entered = pinDigits.join("");

  if (entered === USER_CONFIG.pinCode) {
    pinErrorEl.textContent = "";
    unlockApp();
  } else {
    pinErrorEl.textContent = "Mã PIN chưa đúng, thử lại nhé!";
    pinCardEl.classList.remove("shake");
    void pinCardEl.offsetWidth;
    pinCardEl.classList.add("shake");
    setTimeout(() => {
      pinDigits = [];
      syncPinBoxes();
    }, 380);
  }
}

function handlePinKey(key) {
  if (pinUnlocked) return;
  pinErrorEl.textContent = "";

  if (key === "clear") {
    pinDigits = [];
    syncPinBoxes();
    return;
  }
  if (key === "back") {
    pinDigits.pop();
    syncPinBoxes();
    return;
  }
  if (/^\d$/.test(key) && pinDigits.length < pinInputs.length) {
    pinDigits.push(key);
    syncPinBoxes();
    if (pinDigits.length === pinInputs.length) {
      checkPinCode();
    }
  }
}

pinKeypadEl.addEventListener("click", (e) => {
  const btn = e.target.closest(".pin-key");
  if (!btn) return;
  handlePinKey(btn.dataset.key);
});

window.addEventListener("keydown", (e) => {
  if (!pinRevealed || pinUnlocked) return;
  if (/^\d$/.test(e.key)) {
    handlePinKey(e.key);
  } else if (e.key === "Backspace") {
    handlePinKey("back");
  } else if (e.key === "Escape") {
    handlePinKey("clear");
  }
});
