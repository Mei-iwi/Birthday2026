/* =========================================================================
   CÂY KỶ NIỆM 3D LỚN DẦN:
   - Căn giữa màn hình cân đối, bãi cỏ xanh tròn trọn vẹn bên dưới
   - Tán lá to rộng, phủ lá/hoa hồng đậm dày dặn (không bị thưa)
   - 8 đốm hồng phát sáng rõ mắt đại diện cho 8 ảnh (bấm vào bung mở rộng ảnh)
   ========================================================================= */

function createCircularOrbPhotoTexture(imgEl) {
  const c = document.createElement("canvas");
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext("2d");

  // Quầng sáng hồng ngoài viền
  const outer = ctx.createRadialGradient(128, 128, 76, 128, 128, 126);
  outer.addColorStop(0, "rgba(255, 117, 143, 0.95)");
  outer.addColorStop(0.55, "rgba(230, 57, 86, 0.55)");
  outer.addColorStop(1, "rgba(230, 57, 86, 0)");
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(128, 128, 126, 0, Math.PI * 2);
  ctx.fill();

  // Viền tròn trắng hồng nổi bật
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.arc(128, 128, 92, 0, Math.PI * 2);
  ctx.fill();

  // Cắt ảnh tròn bên trong
  ctx.save();
  ctx.beginPath();
  ctx.arc(128, 128, 84, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = "#ffe5ec";
  ctx.fillRect(44, 44, 168, 168);
  if (imgEl && imgEl.complete && imgEl.naturalWidth > 0) {
    const iw = imgEl.naturalWidth;
    const ih = imgEl.naturalHeight;
    if (ih > iw) {
      const cropY = (ih - iw) * 0.52;
      ctx.drawImage(imgEl, 0, cropY, iw, iw, 44, 44, 168, 168);
    } else {
      const cropX = (iw - ih) * 0.5;
      ctx.drawImage(imgEl, cropX, 0, ih, ih, 44, 44, 168, 168);
    }
  }
  ctx.restore();

  // Ánh hồng nhẹ phủ lên viền trong
  ctx.strokeStyle = "rgba(230, 57, 86, 0.45)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(128, 128, 84, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createPetalTexture() {
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(255, 255, 255, 1)");
  g.addColorStop(0.55, "rgba(255, 175, 200, 0.88)");
  g.addColorStop(1, "rgba(255, 175, 200, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}

export function createMemoryTreeScene({
  container,
  photos = [],
  onPhotoClick
}) {
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  function getAdaptiveTreeCamZ() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    return aspect < 0.9 ? Math.min(20.5, 11.4 * (0.9 / Math.max(0.42, aspect))) : 11.4;
  }
  const initialTreeCamZ = getAdaptiveTreeCamZ();
  // Căn góc nhìn để toàn bộ bãi cỏ, cây nhỏ và tán cây lớn nằm cân đối giữa màn hình
  camera.position.set(0, 2.55, initialTreeCamZ);
  camera.lookAt(0, 1.35, 0);

  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || window.innerWidth < 768;
  const maxDpr = isMobile ? Math.min(window.devicePixelRatio, 1.25) : Math.min(window.devicePixelRatio, 1.5);

  const renderer = new THREE.WebGLRenderer({
    antialias: !isMobile,
    alpha: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(maxDpr);
  renderer.setSize(window.innerWidth, window.innerHeight);
  container.appendChild(renderer.domElement);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.9);
  scene.add(ambientLight);
  const dirLight = new THREE.DirectionalLight(0xffe6ef, 0.55);
  dirLight.position.set(4, 8, 6);
  scene.add(dirLight);

  const treeGroup = new THREE.Group();
  treeGroup.position.set(0, -1.05, 0);
  scene.add(treeGroup);

  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x704232,
    roughness: 0.86,
    metalness: 0.04
  });

  // 1. Bãi cỏ xanh tròn cân đối dưới gốc cây
  const grassGroup = new THREE.Group();
  const grassDiscGeo = new THREE.CylinderGeometry(3.45, 3.6, 0.14, 42);
  grassDiscGeo.translate(0, -0.07, 0);
  const grassDiscMat = new THREE.MeshStandardMaterial({
    color: 0x52a64b,
    roughness: 0.92
  });
  grassGroup.add(new THREE.Mesh(grassDiscGeo, grassDiscMat));

  const GRASS_COUNT = isMobile ? 1200 : 2400;
  const grassPos = new Float32Array(GRASS_COUNT * 3);
  const grassCol = new Float32Array(GRASS_COUNT * 3);
  const gColors = [
    new THREE.Color("#3b8f40"),
    new THREE.Color("#52b346"),
    new THREE.Color("#72c656"),
    new THREE.Color("#8cd96a")
  ];
  for (let i = 0; i < GRASS_COUNT; i++) {
    const r = Math.sqrt(Math.random()) * 3.48;
    const a = Math.random() * Math.PI * 2;
    grassPos[i * 3] = Math.cos(a) * r;
    grassPos[i * 3 + 1] = 0.02 + Math.random() * 0.14 * (1 - (r / 3.6) * 0.5);
    grassPos[i * 3 + 2] = Math.sin(a) * r;
    const gc = gColors[i % gColors.length];
    grassCol[i * 3] = gc.r;
    grassCol[i * 3 + 1] = gc.g;
    grassCol[i * 3 + 2] = gc.b;
  }
  const grassGeo = new THREE.BufferGeometry();
  grassGeo.setAttribute("position", new THREE.BufferAttribute(grassPos, 3));
  grassGeo.setAttribute("color", new THREE.BufferAttribute(grassCol, 3));
  const grassMat = new THREE.PointsMaterial({
    size: 0.085,
    vertexColors: true,
    transparent: true,
    opacity: 0.95
  });
  grassGroup.add(new THREE.Points(grassGeo, grassMat));
  treeGroup.add(grassGroup);

  // 2. Thân cây chính & hệ thống cành cấp 1 + cấp 2 đan xen tự nhiên
  const trunkGroup = new THREE.Group();
  const trunkGeo = new THREE.CylinderGeometry(0.22, 0.42, 2.4, 16);
  trunkGeo.translate(0, 1.2, 0);
  trunkGroup.add(new THREE.Mesh(trunkGeo, woodMat));
  treeGroup.add(trunkGroup);

  const branchConfigs = [
    { startY: 1.65, rotY: 0.2, tiltZ: 0.72, len: 2.05, rTop: 0.06, rBot: 0.15 },
    { startY: 1.78, rotY: 1.25, tiltZ: 0.66, len: 1.95, rTop: 0.06, rBot: 0.14 },
    { startY: 1.88, rotY: 2.3, tiltZ: 0.70, len: 2.10, rTop: 0.06, rBot: 0.14 },
    { startY: 1.96, rotY: 3.35, tiltZ: 0.64, len: 2.00, rTop: 0.06, rBot: 0.14 },
    { startY: 2.04, rotY: 4.4, tiltZ: 0.68, len: 1.95, rTop: 0.06, rBot: 0.13 },
    { startY: 2.12, rotY: 5.45, tiltZ: 0.62, len: 1.90, rTop: 0.05, rBot: 0.13 }
  ];

  const branchObjects = [];
  branchConfigs.forEach((cfg, idx) => {
    const pivot = new THREE.Group();
    pivot.position.set(0, cfg.startY, 0);
    pivot.rotation.y = cfg.rotY;

    const bGroup = new THREE.Group();
    bGroup.rotation.z = -cfg.tiltZ;

    const bGeo = new THREE.CylinderGeometry(cfg.rTop, cfg.rBot, cfg.len, 10);
    bGeo.translate(0, cfg.len / 2, 0);
    bGroup.add(new THREE.Mesh(bGeo, woodMat));

    // Thêm 3 nhánh phụ cấp 2 đan xen từ mỗi cành chính
    const subConfigs = [
      { yFrac: 0.45, rotY: 0.65, tiltZ: 0.52, len: cfg.len * 0.56 },
      { yFrac: 0.62, rotY: -0.75, tiltZ: 0.48, len: cfg.len * 0.48 },
      { yFrac: 0.78, rotY: 0.25, tiltZ: -0.38, len: cfg.len * 0.42 }
    ];
    subConfigs.forEach((sc) => {
      const subPivot = new THREE.Group();
      subPivot.position.set(0, cfg.len * sc.yFrac, 0);
      subPivot.rotation.y = sc.rotY;
      subPivot.rotation.z = sc.tiltZ;
      const sGeo = new THREE.CylinderGeometry(0.025, 0.055, sc.len, 8);
      sGeo.translate(0, sc.len / 2, 0);
      subPivot.add(new THREE.Mesh(sGeo, woodMat));
      bGroup.add(subPivot);
    });

    pivot.add(bGroup);
    treeGroup.add(pivot);

    bGroup.scale.set(1, 0.001, 1);
    branchObjects.push({ group: bGroup, delay: 0.2 + idx * 0.05 });
  });

  // 3. Tán lá cực dày và đậm sắc hồng đỏ (giảm số lượng hợp lý trên di động để giữ 60 FPS)
  const FOLIAGE_COUNT = isMobile ? 10500 : 20000;
  const folPos = new Float32Array(FOLIAGE_COUNT * 3);
  const folCol = new Float32Array(FOLIAGE_COUNT * 3);
  const folDelay = new Float32Array(FOLIAGE_COUNT);
  const folSize = new Float32Array(FOLIAGE_COUNT);

  const cCrimson = new THREE.Color("#b5174b");
  const cDeepRose = new THREE.Color("#d81b52");
  const cBerry = new THREE.Color("#e63956");
  const cPinkRich = new THREE.Color("#ff4d79");
  const cSoftPink = new THREE.Color("#ff758f");
  const cLeafGreen = new THREE.Color("#5eb866");

  const canopyCenterY = 3.25;
  const canopyRadiusX = 3.75;
  const canopyRadiusY = 2.15;

  for (let i = 0; i < FOLIAGE_COUNT; i++) {
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const radFactor = Math.pow(Math.random(), 0.40);

    const puff = 0.88 + 0.18 * Math.sin(theta * 5.0) * Math.sin(phi * 3.0);
    folPos[i * 3] = canopyRadiusX * radFactor * puff * Math.sin(phi) * Math.cos(theta);
    folPos[i * 3 + 1] = canopyCenterY + canopyRadiusY * radFactor * puff * Math.cos(phi);
    folPos[i * 3 + 2] = canopyRadiusX * radFactor * puff * Math.sin(phi) * Math.sin(theta);

    const pick = Math.random();
    const col =
      pick < 0.22
        ? cCrimson
        : pick < 0.48
          ? cDeepRose
          : pick < 0.72
            ? cBerry
            : pick < 0.88
              ? cPinkRich
              : pick < 0.96
                ? cSoftPink
                : cLeafGreen;
    folCol[i * 3] = col.r;
    folCol[i * 3 + 1] = col.g;
    folCol[i * 3 + 2] = col.b;
    folDelay[i] = 0.28 + Math.random() * 0.44;
    folSize[i] = 0.8 + Math.random() * 0.65;
  }

  const folGeo = new THREE.BufferGeometry();
  folGeo.setAttribute("position", new THREE.BufferAttribute(folPos, 3));
  folGeo.setAttribute("aColor", new THREE.BufferAttribute(folCol, 3));
  folGeo.setAttribute("aDelay", new THREE.BufferAttribute(folDelay, 1));
  folGeo.setAttribute("aSize", new THREE.BufferAttribute(folSize, 1));

  // Shader vẽ từng hạt dạng chiếc lá / cánh hoa mềm mại để tán cây trông rậm rạp thật hơn
  const folMat = new THREE.ShaderMaterial({
    uniforms: {
      uGrowth: { value: 0 },
      uTime: { value: 0 },
      uPointScale: { value: isMobile ? 82.0 : 64.0 },
      uPixelRatio: { value: maxDpr }
    },
    vertexShader: `
      attribute vec3 aColor;
      attribute float aDelay;
      attribute float aSize;
      uniform float uGrowth;
      uniform float uTime;
      uniform float uPointScale;
      uniform float uPixelRatio;
      varying vec3 vColor;
      varying float vAlpha;
      varying float vAngle;

      void main() {
        vColor = aColor;
        float p = clamp((uGrowth - aDelay) / 0.35, 0.0, 1.0);
        float ease = 1.0 - pow(1.0 - p, 3.0);

        vec3 pos = position;
        pos.x += sin(uTime * 1.4 + position.y * 2.0) * 0.03 * ease;
        pos.z += cos(uTime * 1.2 + position.x * 2.0) * 0.03 * ease;

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        gl_PointSize = (uPointScale * aSize * ease * uPixelRatio) / -mvPosition.z;
        vAlpha = ease * 0.96;
        vAngle = position.x * 2.3 + position.z * 1.7;
      }
    `,
    fragmentShader: `
      varying vec3 vColor;
      varying float vAlpha;
      varying float vAngle;
      void main() {
        vec2 uv = gl_PointCoord - vec2(0.5);
        float c = cos(vAngle);
        float s = sin(vAngle);
        vec2 ruv = vec2(uv.x * c - uv.y * s, uv.x * s + uv.y * c);
        // Tạo hình chiếc lá bầu dục thuôn nhẹ ở 2 đầu
        float leafDist = length(vec2(ruv.x * 1.0, ruv.y * 1.65));
        if (leafDist > 0.48) discard;
        float soft = smoothstep(0.48, 0.14, leafDist);
        gl_FragColor = vec4(vColor, soft * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false
  });
  treeGroup.add(new THREE.Points(folGeo, folMat));

  // 3b. Các cây nhỏ xung quanh bãi cỏ (nằm gọn trong bãi cỏ để không bị cắt mép)
  const miniTreeConfigs = [
    { angle: 0.35, dist: 2.55, scale: 0.42 },
    { angle: 1.40, dist: 2.70, scale: 0.36 },
    { angle: 2.45, dist: 2.50, scale: 0.46 },
    { angle: 3.50, dist: 2.65, scale: 0.38 },
    { angle: 4.55, dist: 2.75, scale: 0.44 },
    { angle: 5.55, dist: 2.55, scale: 0.36 }
  ];

  const miniTrunks = [];
  const MINI_FOL_PER_TREE = isMobile ? 550 : 1350;
  const MINI_FOL_TOTAL = miniTreeConfigs.length * MINI_FOL_PER_TREE;
  const miniFolPos = new Float32Array(MINI_FOL_TOTAL * 3);
  const miniFolCol = new Float32Array(MINI_FOL_TOTAL * 3);
  const miniFolDelay = new Float32Array(MINI_FOL_TOTAL);
  const miniFolSize = new Float32Array(MINI_FOL_TOTAL);

  miniTreeConfigs.forEach((mt, mIdx) => {
    const mx = Math.cos(mt.angle) * mt.dist;
    const mz = Math.sin(mt.angle) * mt.dist;

    const mtGroup = new THREE.Group();
    mtGroup.position.set(mx, 0, mz);
    const mtH = 1.35 * mt.scale;
    const mtGeo = new THREE.CylinderGeometry(0.08 * mt.scale, 0.16 * mt.scale, mtH, 10);
    mtGeo.translate(0, mtH / 2, 0);
    mtGroup.add(new THREE.Mesh(mtGeo, woodMat));
    mtGroup.scale.set(1, 0.001, 1);
    treeGroup.add(mtGroup);
    miniTrunks.push({ group: mtGroup, delay: 0.25 + mIdx * 0.05 });

    const crownY = mtH + 0.55 * mt.scale;
    const crownRX = 1.35 * mt.scale;
    const crownRY = 0.95 * mt.scale;

    for (let j = 0; j < MINI_FOL_PER_TREE; j++) {
      const i = mIdx * MINI_FOL_PER_TREE + j;
      const u = Math.random();
      const v = Math.random();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);
      const rf = Math.pow(Math.random(), 0.45);

      miniFolPos[i * 3] = mx + crownRX * rf * Math.sin(phi) * Math.cos(theta);
      miniFolPos[i * 3 + 1] = crownY + crownRY * rf * Math.cos(phi);
      miniFolPos[i * 3 + 2] = mz + crownRX * rf * Math.sin(phi) * Math.sin(theta);

      const pick = Math.random();
      const col = pick < 0.34 ? cBerry : pick < 0.68 ? cPinkRich : pick < 0.90 ? cSoftPink : cLeafGreen;
      miniFolCol[i * 3] = col.r;
      miniFolCol[i * 3 + 1] = col.g;
      miniFolCol[i * 3 + 2] = col.b;
      miniFolDelay[i] = 0.38 + mIdx * 0.04 + Math.random() * 0.25;
      miniFolSize[i] = 0.65 + Math.random() * 0.45;
    }
  });

  const miniFolGeo = new THREE.BufferGeometry();
  miniFolGeo.setAttribute("position", new THREE.BufferAttribute(miniFolPos, 3));
  miniFolGeo.setAttribute("aColor", new THREE.BufferAttribute(miniFolCol, 3));
  miniFolGeo.setAttribute("aDelay", new THREE.BufferAttribute(miniFolDelay, 1));
  miniFolGeo.setAttribute("aSize", new THREE.BufferAttribute(miniFolSize, 1));
  treeGroup.add(new THREE.Points(miniFolGeo, folMat));

  // 4. Các bóng tròn phát sáng có ảnh nhỏ bên trong phân bố đều khắp tán lá
  const photoOrbs = [];
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const orbCount = Math.min(12, Math.max(8, photos.length));

  for (let idx = 0; idx < orbCount; idx++) {
    const photoItem = photos[idx % photos.length] || { src: "", caption: "" };

    const tNorm = (idx + 0.5) / orbCount;
    const yNorm = 1 - tNorm * 1.55;
    const clampedY = Math.max(-0.62, Math.min(0.75, yNorm)) + (Math.random() - 0.5) * 0.14;
    const radialRing = Math.sqrt(Math.max(0.18, 1 - clampedY * clampedY));
    const angle = idx * goldenAngle + (Math.random() - 0.5) * 0.25;

    const px = Math.cos(angle) * radialRing * (canopyRadiusX * 0.90);
    const py = canopyCenterY + clampedY * (canopyRadiusY * 0.88);
    const pz = Math.sin(angle) * radialRing * (canopyRadiusX * 0.90);

    const orbPivot = new THREE.Group();
    orbPivot.position.set(px, py, pz);
    orbPivot.scale.set(0.001, 0.001, 0.001);

    const orbSpriteMat = new THREE.SpriteMaterial({
      map: createCircularOrbPhotoTexture(null),
      transparent: true,
      opacity: 0.98,
      depthWrite: false
    });
    const loadOrbImage = () => {
      const imgEl = new Image();
      imgEl.crossOrigin = "anonymous";
      imgEl.onload = () => {
        orbSpriteMat.map.dispose();
        orbSpriteMat.map = createCircularOrbPhotoTexture(imgEl);
      };
      imgEl.src = photoItem.src;
    };

    const orbSprite = new THREE.Sprite(orbSpriteMat);
    orbSprite.scale.set(0.86, 0.86, 1);
    orbSprite.userData = {
      type: "photo",
      src: photoItem.src,
      caption: photoItem.caption
    };
    orbPivot.add(orbSprite);

    // Hitbox trong suốt lớn hơn để bấm/chạm trên Mobile cực kỳ nhạy
    const hitSphere = new THREE.Mesh(
      new THREE.SphereGeometry(0.65, 12, 12),
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
    );
    hitSphere.userData = orbSprite.userData;
    orbPivot.add(hitSphere);

    treeGroup.add(orbPivot);

    photoOrbs.push({
      pivot: orbPivot,
      glow: orbSprite,
      hitMesh: hitSphere,
      delay: 0.50 + idx * 0.05,
      phase: Math.random() * Math.PI * 2,
      loadOrbImage
    });
  }

  // 5. Cánh hoa rơi nhẹ xung quanh cây
  const PETAL_COUNT = isMobile ? 55 : 120;
  const petalPos = new Float32Array(PETAL_COUNT * 3);
  const petalMeta = [];
  for (let i = 0; i < PETAL_COUNT; i++) {
    petalPos[i * 3] = (Math.random() - 0.5) * 8.0;
    petalPos[i * 3 + 1] = 0.3 + Math.random() * 5.2;
    petalPos[i * 3 + 2] = (Math.random() - 0.5) * 8.0;
    petalMeta.push({
      vy: 0.006 + Math.random() * 0.009,
      phase: Math.random() * Math.PI * 2
    });
  }
  const petalGeo = new THREE.BufferGeometry();
  petalGeo.setAttribute("position", new THREE.BufferAttribute(petalPos, 3));
  const petalTex = createPetalTexture();
  const petalMat = new THREE.PointsMaterial({
    size: 0.14,
    map: petalTex,
    color: 0xffb6c1,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  treeGroup.add(new THREE.Points(petalGeo, petalMat));

  // Điều khiển xoay & bấm vào 8 đốm hồng trên tán cây
  let isActive = false;
  let growStartTime = 0;
  let targetRotY = 0;
  let currentRotY = 0;
  let targetRotX = 0.04;
  let currentRotX = 0.04;
  let isDragging = false;
  let pointerDownPos = { x: 0, y: 0 };
  let lastPointerPos = { x: 0, y: 0 };
  let targetCamZ = initialTreeCamZ;

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  let orbImagesLoaded = false;

  function startGrow() {
    isActive = true;
    if (!orbImagesLoaded) {
      orbImagesLoaded = true;
      photoOrbs.forEach((o) => o.loadOrbImage && o.loadOrbImage());
    }
    growStartTime = performance.now();
    grassGroup.scale.set(0.001, 0.001, 0.001);
    trunkGroup.scale.set(1, 0.001, 1);
    branchObjects.forEach((b) => b.group.scale.set(1, 0.001, 1));
    miniTrunks.forEach((m) => m.group.scale.set(1, 0.001, 1));
    photoOrbs.forEach((o) => o.pivot.scale.set(0.001, 0.001, 0.001));
    folMat.uniforms.uGrowth.value = 0;
    petalMat.opacity = 0;
  }

  function stop() {
    isActive = false;
  }

  function handlePointerDown(e) {
    if (!isActive) return;
    isDragging = true;
    pointerDownPos = { x: e.clientX, y: e.clientY };
    lastPointerPos = { x: e.clientX, y: e.clientY };
  }

  function handlePointerMove(e) {
    if (!isActive || !isDragging) return;
    const dx = e.clientX - lastPointerPos.x;
    const dy = e.clientY - lastPointerPos.y;
    targetRotY += dx * 0.008;
    targetRotX = Math.max(-0.22, Math.min(0.32, targetRotX + dy * 0.005));
    lastPointerPos = { x: e.clientX, y: e.clientY };
  }

  let lastOrbTapTime = 0;
  const tmpProjVec = new THREE.Vector3();

  function pickPhotoOrbAt(clientX, clientY) {
    const now = performance.now();
    if (now - lastOrbTapTime < 260) return;

    const rect = renderer.domElement.getBoundingClientRect();
    // 1. Kiểm tra chiếu 2D trực tiếp từ tọa độ không gian 3D của 12 bóng ảnh (cực kỳ nhạy trên Android)
    const hitRadiusPx = isMobile ? 56 : 44;
    let bestOrb = null;
    let bestScore = Infinity;

    for (const o of photoOrbs) {
      o.pivot.getWorldPosition(tmpProjVec);
      tmpProjVec.project(camera);
      if (tmpProjVec.z > 1) continue;
      const sx = rect.left + (tmpProjVec.x * 0.5 + 0.5) * rect.width;
      const sy = rect.top + (-tmpProjVec.y * 0.5 + 0.5) * rect.height;
      const d = Math.hypot(sx - clientX, sy - clientY);
      if (d <= hitRadiusPx) {
        // Ưu tiên bóng gần màn hình & gần tâm chạm nhất
        const score = d + tmpProjVec.z * 12;
        if (score < bestScore) {
          bestScore = score;
          bestOrb = o;
        }
      }
    }

    if (bestOrb && onPhotoClick) {
      lastOrbTapTime = now;
      const { src, caption } = bestOrb.glow.userData;
      onPhotoClick(src, caption, clientX, clientY);
      return;
    }

    // 2. Dự phòng bằng Raycaster 3D
    pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNDC, camera);
    const targets = [];
    photoOrbs.forEach((o) => targets.push(o.hitMesh, o.glow));
    const hits = raycaster.intersectObjects(targets);
    if (hits.length > 0 && onPhotoClick) {
      lastOrbTapTime = now;
      const { src, caption } = hits[0].object.userData;
      onPhotoClick(src, caption, clientX, clientY);
    }
  }

  function handlePointerUp(e) {
    if (!isActive || !isDragging) return;
    isDragging = false;
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (dist < 32) {
      pickPhotoOrbAt(e.clientX, e.clientY);
    }
  }

  function handleClick(e) {
    if (!isActive) return;
    pickPhotoOrbAt(e.clientX, e.clientY);
  }

  function handlePointerCancel() {
    isDragging = false;
  }

  function handleWheel(e) {
    if (!isActive) return;
    e.preventDefault();
    targetCamZ = Math.max(7.2, Math.min(21.5, targetCamZ + e.deltaY * 0.004));
  }

  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    const dpr = isMobile ? Math.min(window.devicePixelRatio, 1.35) : Math.min(window.devicePixelRatio, 2);
    renderer.setPixelRatio(dpr);
    folMat.uniforms.uPixelRatio.value = dpr;
    targetCamZ = getAdaptiveTreeCamZ();
  }

  container.addEventListener("pointerdown", handlePointerDown);
  container.addEventListener("click", handleClick);
  container.addEventListener("wheel", handleWheel, { passive: false });
  window.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("pointerup", handlePointerUp);
  window.addEventListener("pointercancel", handlePointerCancel);
  window.addEventListener("resize", handleResize);

  let rafId = null;
  function animate(now) {
    rafId = requestAnimationFrame(animate);
    if (!isActive) return;

    const elapsedSec = now * 0.001;
    folMat.uniforms.uTime.value = elapsedSec;

    if (!isDragging) targetRotY += 0.0028;
    currentRotY += (targetRotY - currentRotY) * 0.08;
    currentRotX += (targetRotX - currentRotX) * 0.08;
    treeGroup.rotation.y = currentRotY;
    treeGroup.rotation.x = currentRotX;
    camera.position.z += (targetCamZ - camera.position.z) * 0.1;

    const g = Math.min(1, (now - growStartTime) / 3400);
    folMat.uniforms.uGrowth.value = g;

    const grassP = Math.min(1, g / 0.25);
    const grassEase = 1 - Math.pow(1 - grassP, 3);
    const gs = Math.max(0.001, grassEase);
    grassGroup.scale.set(gs, gs, gs);

    const trunkP = Math.min(1, g / 0.35);
    const trunkEase = 1 - Math.pow(1 - trunkP, 3);
    trunkGroup.scale.set(1, Math.max(0.001, trunkEase), 1);

    branchObjects.forEach((b) => {
      const bp = Math.max(0, Math.min(1, (g - b.delay) / 0.32));
      const bEase = 1 - Math.pow(1 - bp, 3);
      b.group.scale.set(1, Math.max(0.001, bEase), 1);
    });

    miniTrunks.forEach((m) => {
      const mp = Math.max(0, Math.min(1, (g - m.delay) / 0.32));
      const mEase = 1 - Math.pow(1 - mp, 3);
      m.group.scale.set(1, Math.max(0.001, mEase), 1);
    });

    photoOrbs.forEach((o) => {
      const op = Math.max(0, Math.min(1, (g - o.delay) / 0.35));
      const oEase = 1 - Math.pow(1 - op, 3);
      const pulse = 1 + 0.16 * Math.sin(elapsedSec * 3.0 + o.phase);
      const s = Math.max(0.001, oEase * pulse);
      o.pivot.scale.set(s, s, s);
      o.glow.material.opacity = (0.75 + 0.25 * Math.sin(elapsedSec * 3.0 + o.phase)) * oEase;
    });

    petalMat.opacity = Math.max(0, Math.min(0.85, (g - 0.55) * 2.2));
    if (petalMat.opacity > 0.01) {
      for (let i = 0; i < PETAL_COUNT; i++) {
        const m = petalMeta[i];
        petalPos[i * 3] += Math.sin(elapsedSec * 1.5 + m.phase) * 0.004;
        petalPos[i * 3 + 1] -= m.vy;
        if (petalPos[i * 3 + 1] < 0.05) {
          petalPos[i * 3 + 1] = 5.2;
          petalPos[i * 3] = (Math.random() - 0.5) * 8.0;
        }
      }
      petalGeo.attributes.position.needsUpdate = true;
    }

    renderer.render(scene, camera);
  }

  rafId = requestAnimationFrame(animate);

  return {
    startGrow,
    stop,
    rotateBy(dRotY, dRotX) {
      if (!isActive) return;
      targetRotY += dRotY;
      targetRotX = Math.max(-0.22, Math.min(0.32, targetRotX + dRotX));
    },
    zoomBy(deltaZ) {
      if (!isActive) return;
      targetCamZ = Math.max(7.2, Math.min(21.5, targetCamZ + deltaZ));
    },
    findOrbAtScreen(clientX, clientY) {
      if (!isActive) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      const hitRadiusPx = isMobile ? 56 : 48;
      let bestOrb = null;
      let bestScore = Infinity;

      for (const o of photoOrbs) {
        o.pivot.getWorldPosition(tmpProjVec);
        tmpProjVec.project(camera);
        if (tmpProjVec.z > 1) continue;
        const sx = rect.left + (tmpProjVec.x * 0.5 + 0.5) * rect.width;
        const sy = rect.top + (-tmpProjVec.y * 0.5 + 0.5) * rect.height;
        const d = Math.hypot(sx - clientX, sy - clientY);
        if (d <= hitRadiusPx) {
          const score = d + tmpProjVec.z * 12;
          if (score < bestScore) {
            bestScore = score;
            bestOrb = o;
          }
        }
      }
      return bestOrb ? bestOrb.glow.userData : null;
    },
    dispose() {
      if (rafId) cancelAnimationFrame(rafId);
      container.removeEventListener("pointerdown", handlePointerDown);
      container.removeEventListener("click", handleClick);
      container.removeEventListener("wheel", handleWheel);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerCancel);
      window.removeEventListener("resize", handleResize);
      grassDiscGeo.dispose();
      grassDiscMat.dispose();
      grassGeo.dispose();
      grassMat.dispose();
      trunkGeo.dispose();
      woodMat.dispose();
      folGeo.dispose();
      miniFolGeo.dispose();
      folMat.dispose();
      petalGeo.dispose();
      petalMat.dispose();
      petalTex.dispose();
      photoOrbs.forEach((o) => {
        if (o.glow.material.map) o.glow.material.map.dispose();
        o.glow.material.dispose();
      });
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    }
  };
}
