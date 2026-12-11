import { CAKE_STATE } from "./config.js";

/* =========================================================================
   HỆ THỐNG BÁNH KEM HẠT 3D (THREE.JS) - SẴN SÀNG TÍCH HỢP REACT useEffect
   ========================================================================= */

function createGlowTexture() {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext("2d");
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, "rgba(255, 235, 140, 1)");
  g.addColorStop(0.35, "rgba(255, 160, 40, 0.55)");
  g.addColorStop(0.7, "rgba(255, 100, 0, 0.15)");
  g.addColorStop(1, "rgba(255, 100, 0, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

export function createBirthdayCakeScene({
  container,
  poeticLines = [],
  autoStart = true,
  onCakeClick,
  onAssembleStart,
  onBlowOut,
  onBeforeFountain,
  onFountainStart,
  onVerseChange,
  onFountainEnded
}) {
  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    100
  );
  function getAdaptiveCakeCamZ() {
    const aspect = window.innerWidth / Math.max(1, window.innerHeight);
    return aspect < 0.85 ? Math.min(16.0, 8.6 * (0.85 / Math.max(0.42, aspect))) : 8.6;
  }
  const initialCamZ = getAdaptiveCakeCamZ();
  camera.position.set(0, 3.2, initialCamZ);
  camera.lookAt(0, 0.7, 0);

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

  const cakeGroup = new THREE.Group();
  scene.add(cakeGroup);

  // Bảng màu hạt bánh
  const C_WHITE = new THREE.Color("#ffffff");
  const C_PINK = new THREE.Color("#ffb6c1");
  const C_CHOC = new THREE.Color("#7b4b3a");
  const C_CHERRY = new THREE.Color("#e63956");
  const C_CANDLE_BLUE = new THREE.Color("#7a99ac");
  const C_PLATE = new THREE.Color("#ffffff");

  const targets = [];
  const starts = [];
  const colors = [];
  const sizes = [];
  const randoms = [];

  function pushParticle(x, y, z, color, size = 1.0) {
    targets.push(x, y, z);

    const theta = Math.random() * Math.PI * 2;
    const phi = Math.acos(2 * Math.random() - 1);
    const rad = 5.5 + Math.random() * 8.5;
    starts.push(
      rad * Math.sin(phi) * Math.cos(theta),
      rad * Math.cos(phi) + 1.5,
      rad * Math.sin(phi) * Math.sin(theta)
    );

    colors.push(color.r, color.g, color.b);
    sizes.push(size);
    randoms.push(Math.random());
  }

  // Đĩa tròn 3D đồng tâm
  const plateY = -1.35;
  const plateRadii = [0.6, 1.0, 1.4, 1.8, 2.2, 2.55, 2.85, 3.08, 3.22];
  plateRadii.forEach((r, idx) => {
    const count = Math.floor(r * 130);
    const yOffset = idx > 6 ? (idx - 6) * 0.045 : 0;
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + Math.random() * 0.03;
      const rr = r + (Math.random() - 0.5) * 0.035;
      pushParticle(Math.cos(a) * rr, plateY + yOffset, Math.sin(a) * rr, C_PLATE, 0.85);
    }
  });

  function buildCakeTier(radius, height, yBottom, bodyColor, topColor, countBody, countTop, countRim) {
    for (let i = 0; i < countBody; i++) {
      const a = Math.random() * Math.PI * 2;
      const h = Math.random() * height;
      const r = radius - Math.random() * 0.07;
      pushParticle(Math.cos(a) * r, yBottom + h, Math.sin(a) * r, bodyColor, 1.05);
    }
    for (let i = 0; i < countTop; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * (radius - 0.02);
      pushParticle(Math.cos(a) * r, yBottom + height + (Math.random() - 0.5) * 0.03, Math.sin(a) * r, topColor, 0.98);
    }
    for (let i = 0; i < countRim; i++) {
      const a = Math.random() * Math.PI * 2;
      const isTop = i % 2 === 0;
      const yRim = isTop ? yBottom + height - 0.03 : yBottom + 0.04;
      const drip = isTop ? Math.sin(a * 12) * 0.045 : 0;
      const r = radius + 0.02 + (Math.random() - 0.5) * 0.05;
      pushParticle(Math.cos(a) * r, yRim + drip, Math.sin(a) * r, C_CHOC, 1.15);
    }
  }

  buildCakeTier(2.35, 1.12, -1.28, C_PINK, C_WHITE, 7800, 3200, 1600);
  buildCakeTier(1.72, 1.00, -0.16, C_WHITE, C_PINK, 5600, 2300, 1250);
  buildCakeTier(1.12, 0.88, 0.84, C_PINK, C_WHITE, 3600, 1500, 950);

  function buildCherries(ringRadius, yCenter, numCherries, particlesPerCherry) {
    for (let c = 0; c < numCherries; c++) {
      const angle = (c / numCherries) * Math.PI * 2;
      const cx = Math.cos(angle) * ringRadius;
      const cz = Math.sin(angle) * ringRadius;
      const cherryR = 0.135;

      for (let i = 0; i < particlesPerCherry; i++) {
        const theta = Math.random() * 2 * Math.PI;
        const phi = Math.acos(2 * Math.random() - 1);
        const rr = cherryR * Math.cbrt(Math.random());
        pushParticle(
          cx + rr * Math.sin(phi) * Math.cos(theta),
          yCenter + rr * Math.cos(phi),
          cz + rr * Math.sin(phi) * Math.sin(theta),
          C_CHERRY,
          1.15
        );
      }
    }
  }

  buildCherries(2.05, -0.04, 12, 110);
  buildCherries(1.42, 0.95, 9, 100);

  // 3 cây nến thẳng đứng
  const candlePositions = [
    { x: 0, z: -0.38 },
    { x: -0.36, z: 0.24 },
    { x: 0.36, z: 0.24 }
  ];
  const candleBaseY = 1.72;
  const candleHeight = 0.72;
  const candleRadius = 0.065;

  candlePositions.forEach((pos) => {
    for (let i = 0; i < 420; i++) {
      const a = Math.random() * Math.PI * 2;
      const h = Math.random() * candleHeight;
      const r = candleRadius * (0.75 + Math.random() * 0.25);
      const stripe = Math.sin(h * 22 + a * 2) > 0;
      pushParticle(
        pos.x + Math.cos(a) * r,
        candleBaseY + h,
        pos.z + Math.sin(a) * r,
        stripe ? C_WHITE : C_CANDLE_BLUE,
        1.0
      );
    }
  });

  const totalParticles = targets.length / 3;
  const textTargets = new Float32Array(totalParticles * 3);
  const textColors = new Float32Array(totalParticles * 3);
  const wordOrders = new Float32Array(totalParticles);

  // Hàm vẽ bông hoa, lá và chim nhỏ trang trí quanh dòng "Happy Birthday" cuối cùng
  function drawFlower(ctx, cx, cy, r, petalCol, centerCol) {
    ctx.fillStyle = petalCol;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72, r * 0.55, r * 0.36, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = centerCol;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawLeaf(ctx, x, y, angle, len, col) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.ellipse(len * 0.5, 0, len * 0.55, len * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBird(ctx, cx, cy, scale, facingRight = true) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(facingRight ? scale : -scale, scale);
    // Thân chim
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 15, -0.15, 0, Math.PI * 2);
    ctx.fill();
    // Đầu chim
    ctx.beginPath();
    ctx.arc(19, -11, 11, 0, Math.PI * 2);
    ctx.fill();
    // Cánh chim xanh ngọc pastel
    ctx.fillStyle = "#64dfdf";
    ctx.beginPath();
    ctx.ellipse(-6, -12, 18, 9, -0.55, 0, Math.PI * 2);
    ctx.fill();
    // Đuôi chim
    ctx.fillStyle = "#ff8fab";
    ctx.beginPath();
    ctx.moveTo(-20, 0);
    ctx.lineTo(-40, -10);
    ctx.lineTo(-34, 6);
    ctx.closePath();
    ctx.fill();
    // Mỏ chim vàng cam
    ctx.fillStyle = "#ffaa33";
    ctx.beginPath();
    ctx.moveTo(29, -12);
    ctx.lineTo(39, -9);
    ctx.lineTo(29, -6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Hàm lấy mẫu pixel của chuỗi chữ theo từng chữ cái
  const textCanvas = document.createElement("canvas");
  const textCtx = textCanvas.getContext("2d", { willReadFrequently: true });

  function updateTextTargets(text) {
    const isFinalHB = String(text).trim().toLowerCase() === "happy birthday";
    const cw = isFinalHB ? 1500 : 1400;
    const ch = isFinalHB ? 560 : 460;
    textCanvas.width = cw;
    textCanvas.height = ch;

    const lines = String(text).split("\n");
    let fontSize = isFinalHB ? 148 : lines.length > 1 ? 74 : 96;
    const fontFamily = isFinalHB
      ? "'Dancing Script', 'Quicksand', cursive"
      : "'Quicksand', 'Nunito', sans-serif";

    textCtx.font = `700 ${fontSize}px ${fontFamily}`;

    let maxLineW = 0;
    lines.forEach((rawLine) => {
      const w = textCtx.measureText(rawLine.trim()).width;
      if (w > maxLineW) maxLineW = w;
    });
    const maxAllowedW = isFinalHB ? cw * 0.72 : cw * 0.88;
    if (maxLineW > maxAllowedW) {
      fontSize = Math.floor(fontSize * (maxAllowedW / maxLineW));
    }

    const fontStr = `700 ${fontSize}px ${fontFamily}`;
    textCtx.font = fontStr;
    textCtx.textAlign = "left";
    textCtx.textBaseline = "middle";

    const lineHeight = fontSize * 1.45;
    const startY = ch / 2 - ((lines.length - 1) * lineHeight) / 2;

    const charList = [];
    lines.forEach((rawLine, lineIdx) => {
      const lineStr = rawLine.trim();
      const chars = Array.from(lineStr);
      const fullWidth = textCtx.measureText(lineStr).width;
      const startX = cw / 2 - fullWidth / 2;
      const lineY = startY + lineIdx * lineHeight;

      chars.forEach((ch, cIdx) => {
        if (ch.trim() === "") return;
        const prefixWidth = textCtx.measureText(chars.slice(0, cIdx).join("")).width;
        charList.push({ ch, x: startX + prefixWidth, y: lineY });
      });
    });

    const totalChars = Math.max(1, charList.length);
    const charPixels = []; // [x, y, orderVal, r, g, b]

    charList.forEach((item, cIdx) => {
      textCtx.clearRect(0, 0, cw, ch);
      textCtx.fillStyle = isFinalHB ? "#c9184a" : "#c81343";
      textCtx.font = fontStr;
      textCtx.textAlign = "left";
      textCtx.textBaseline = "middle";
      textCtx.fillText(item.ch, item.x, item.y);

      const imgData = textCtx.getImageData(0, 0, cw, ch).data;
      const orderVal = totalChars > 1 ? cIdx / (totalChars - 1) : 0;

      for (let y = 0; y < ch; y += 2) {
        for (let x = 0; x < cw; x += 2) {
          const p = (y * cw + x) * 4;
          if (imgData[p + 3] > 95) {
            charPixels.push(x, y, orderVal, imgData[p] / 255, imgData[p + 1] / 255, imgData[p + 2] / 255);
          }
        }
      }
    });

    // Nếu là câu cuối "Happy Birthday" -> vẽ thêm hoa, lá xanh và 2 chú chim nhỏ xung quanh
    if (isFinalHB) {
      textCtx.clearRect(0, 0, cw, ch);
      // Lá xanh trang trí 2 bên & phía dưới
      drawLeaf(textCtx, cw * 0.14, ch * 0.56, -0.6, 56, "#43a047");
      drawLeaf(textCtx, cw * 0.17, ch * 0.65, 0.3, 48, "#66bb6a");
      drawLeaf(textCtx, cw * 0.86, ch * 0.56, -2.5, 56, "#43a047");
      drawLeaf(textCtx, cw * 0.83, ch * 0.65, 2.8, 48, "#66bb6a");
      drawLeaf(textCtx, cw * 0.36, ch * 0.80, -0.35, 50, "#5eb866");
      drawLeaf(textCtx, cw * 0.64, ch * 0.80, -2.75, 50, "#5eb866");

      // Hoa hồng phấn & nhụy vàng rực rỡ
      drawFlower(textCtx, cw * 0.13, ch * 0.50, 34, "#ff758f", "#ffcc33");
      drawFlower(textCtx, cw * 0.19, ch * 0.72, 26, "#ff9ebb", "#ffd166");
      drawFlower(textCtx, cw * 0.87, ch * 0.50, 34, "#ff758f", "#ffcc33");
      drawFlower(textCtx, cw * 0.81, ch * 0.72, 26, "#ff9ebb", "#ffd166");
      drawFlower(textCtx, cw * 0.50, ch * 0.83, 28, "#ff6b8b", "#ffcc33");
      drawFlower(textCtx, cw * 0.30, ch * 0.22, 22, "#ffb6c1", "#ffcc33");
      drawFlower(textCtx, cw * 0.70, ch * 0.22, 22, "#ffb6c1", "#ffcc33");

      // 2 chú chim nhỏ bay đối diện ở hai góc trên
      drawBird(textCtx, cw * 0.18, ch * 0.22, 1.15, true);
      drawBird(textCtx, cw * 0.82, ch * 0.22, 1.15, false);

      const decoData = textCtx.getImageData(0, 0, cw, ch).data;
      for (let y = 0; y < ch; y += 2) {
        for (let x = 0; x < cw; x += 2) {
          const p = (y * cw + x) * 4;
          if (decoData[p + 3] > 95) {
            charPixels.push(x, y, 0.82 + Math.random() * 0.18, decoData[p] / 255, decoData[p + 1] / 255, decoData[p + 2] / 255);
          }
        }
      }
    }

    const visibleWidth =
      2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
    const worldW = isFinalHB
      ? Math.min(12.2, visibleWidth * 0.96)
      : Math.min(11.0, visibleWidth * 0.94);
    const worldH = worldW * (ch / cw);
    const centerY = isFinalHB ? 1.2 : 1.1;

    const pixCount = charPixels.length / 6;
    const stride = pixCount > 0 ? Math.max(1, Math.floor(pixCount / totalParticles)) : 1;
    for (let i = 0; i < totalParticles; i++) {
      if (pixCount > 0) {
        const pIdx = ((i * stride + Math.floor((i * 7) % stride)) % pixCount) * 6;
        const px = charPixels[pIdx];
        const py = charPixels[pIdx + 1];
        const cOrder = charPixels[pIdx + 2];

        textTargets[i * 3] = (px / cw - 0.5) * worldW + (Math.random() - 0.5) * 0.012;
        textTargets[i * 3 + 1] = centerY + (0.5 - py / ch) * worldH + (Math.random() - 0.5) * 0.012;
        textTargets[i * 3 + 2] = (Math.random() - 0.5) * 0.04;
        wordOrders[i] = cOrder;
        textColors[i * 3] = charPixels[pIdx + 3];
        textColors[i * 3 + 1] = charPixels[pIdx + 4];
        textColors[i * 3 + 2] = charPixels[pIdx + 5];
      }
    }
    if (cakeGeo.attributes.aTextColor) {
      cakeGeo.attributes.aTextColor.needsUpdate = true;
    }
    if (cakeGeo.attributes.aTextTarget) {
      cakeGeo.attributes.aTextTarget.needsUpdate = true;
    }
    if (cakeGeo.attributes.aWordOrder) {
      cakeGeo.attributes.aWordOrder.needsUpdate = true;
    }
  }

  const cakeGeo = new THREE.BufferGeometry();
  cakeGeo.setAttribute("position", new THREE.Float32BufferAttribute(targets, 3));
  cakeGeo.setAttribute("aStart", new THREE.Float32BufferAttribute(starts, 3));
  cakeGeo.setAttribute("aTextTarget", new THREE.BufferAttribute(textTargets, 3));
  cakeGeo.setAttribute("aTextColor", new THREE.BufferAttribute(textColors, 3));
  cakeGeo.setAttribute("aWordOrder", new THREE.BufferAttribute(wordOrders, 1));
  cakeGeo.setAttribute("aColor", new THREE.Float32BufferAttribute(colors, 3));
  cakeGeo.setAttribute("aSize", new THREE.Float32BufferAttribute(sizes, 1));
  cakeGeo.setAttribute("aRandom", new THREE.Float32BufferAttribute(randoms, 1));

  const cakeMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uAssemble: { value: 0.0 },
      uConverge: { value: 0.0 },
      uFountainActive: { value: 0.0 },
      uFountainTime: { value: 0.0 },
      uTextMorph: { value: 0.0 },
      uOpacity: { value: 1.0 },
      uTime: { value: 0.0 },
      uHoverPos: { value: new THREE.Vector3(0, 0, 0) },
      uHoverStrength: { value: 0.0 },
      uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) }
    },
    vertexShader: `
      attribute vec3 aStart;
      attribute vec3 aTextTarget;
      attribute vec3 aTextColor;
      attribute float aWordOrder;
      attribute vec3 aColor;
      attribute float aSize;
      attribute float aRandom;

      uniform float uAssemble;
      uniform float uConverge;
      uniform float uFountainActive;
      uniform float uFountainTime;
      uniform float uTextMorph;
      uniform float uTime;
      uniform vec3 uHoverPos;
      uniform float uHoverStrength;
      uniform float uPixelRatio;

      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        vColor = aColor;
        float t = clamp(uAssemble, 0.0, 1.0);
        float ease = 1.0 - pow(1.0 - t, 3.0);
        vec3 pos = mix(aStart, position, ease);

        float swirlAngle = (1.0 - ease) * (3.2 + aRandom * 2.5);
        float s = sin(swirlAngle);
        float c = cos(swirlAngle);
        pos.xz = mat2(c, -s, s, c) * pos.xz;

        // Hiệu ứng gợn sóng đồng tâm dịu mắt & ánh nhũ ngọc trai khi di chuyển tay/chuột chạm bánh
        float hoverBoost = 0.0;
        if (uHoverStrength > 0.01 && uConverge < 0.05 && uFountainActive < 0.5) {
          float d = distance(pos, uHoverPos);
          if (d < 1.55) {
            float falloff = (1.0 - d / 1.55) * uHoverStrength;
            float wave = sin(d * 9.5 - uTime * 10.0);
            vec3 radial = normalize(pos - uHoverPos + vec3(0.0001, 0.05, 0.0001));
            // Gợn sóng nhẹ nhàng theo vòng đồng tâm chứ không làm vỡ khối bánh
            pos += radial * (wave * 0.065 + 0.06) * falloff;
            pos.y += max(0.0, wave) * 0.09 * falloff;
            hoverBoost = falloff * (0.55 + 0.45 * max(0.0, wave));

            vec3 pearlCol = mix(vec3(1.0, 0.86, 0.92), vec3(1.0, 1.0, 1.0), max(0.0, wave));
            vColor = mix(vColor, pearlCol, hoverBoost * 0.72);
          }
        }

        float alpha = 1.0;

        // Hồi quy toàn bộ hạt bánh về một điểm tròn hạ thấp ở dưới đáy (0, -2.15, 0)
        if (uConverge > 0.0) {
          float cEase = uConverge * uConverge * (3.0 - 2.0 * uConverge);
          float orbAngle = aRandom * 6.28318 + uTime * 3.0;
          float orbRadius = 0.08 + fract(aRandom * 17.3) * 0.22;
          vec3 bottomPoint = vec3(
            cos(orbAngle) * orbRadius,
            -2.15 + (fract(aRandom * 31.7) - 0.5) * 0.14,
            sin(orbAngle) * orbRadius * 0.4
          );
          pos = mix(pos, bottomPoint, cEase);

          float convSwirl = cEase * (1.0 - cEase) * 5.0;
          float cs = sin(convSwirl);
          float cc = cos(convSwirl);
          pos.xz = mat2(cc, -cs, cs, cc) * pos.xz;
        }

        // Phun lên từ điểm tròn hạ thấp ở dưới như vòi nước và vẽ thành các dòng chữ 3D
        if (uFountainActive > 0.0) {
          float speed = 0.42 + aRandom * 0.34;
          float life = fract(uFountainTime * speed + aRandom * 5.31);

          // Vị trí hạt đang phun từ vòi nước dưới đáy (-2.15)
          float jetAngle = aRandom * 62.8318 + uFountainTime * 0.25;
          float vY = 7.8 + fract(aRandom * 13.7) * 2.8;
          float gravity = 6.2;
          float jetY = -2.15 + vY * life - 0.5 * gravity * life * life;
          float spread = (0.12 + fract(aRandom * 29.1) * 2.3) * pow(life, 0.72);
          vec3 jetPos = vec3(cos(jetAngle) * spread, jetY, sin(jetAngle) * spread);

          // ~78% hạt bay lên vẽ từng chữ cái với mật độ dày, sắc nét
          if (aRandom < 0.78) {
            float localMorph = clamp((uTextMorph - aWordOrder * 0.88) / 0.12, 0.0, 1.0);
            float mEase = 1.0 - pow(1.0 - localMorph, 3.0);

            float orbAng = aRandom * 52.0 + uTime * 3.5;
            float orbRad = 0.08 + fract(aRandom * 73.0) * 0.22;
            vec3 origin = vec3(
              cos(orbAng) * orbRad,
              -2.15 + sin(uTime * 5.0 + aRandom * 15.0) * 0.06,
              sin(orbAng) * orbRad * 0.4
            );

            vec3 arcPos = mix(origin, aTextTarget, mEase);
            arcPos.y += sin(mEase * 3.14159) * (0.55 + fract(aRandom * 19.0) * 0.5);
            arcPos.z += sin(mEase * 3.14159) * 0.35;

            pos = arcPos;

            vec3 textCol = aTextColor;
            if (fract(aRandom * 37.0) > 0.96) {
              textCol = mix(textCol, vec3(1.0, 0.95, 0.97), 0.7);
            }
            vColor = mix(vColor, textCol, mEase);
            alpha = 1.0;
          } else if (aRandom < 0.84) {
            // Hạt gốc tụ tròn ở dưới đáy (-2.15)
            float baseAng = aRandom * 52.0 + uTime * 4.5;
            float baseRad = 0.08 + fract(aRandom * 91.0) * 0.20;
            pos = vec3(
              cos(baseAng) * baseRad,
              -2.15 + sin(uTime * 6.0 + aRandom * 20.0) * 0.04,
              sin(baseAng) * baseRad * 0.4
            );
            alpha = 0.95;
          } else {
            // Hạt tia nước phun liên tục bên dưới chữ
            pos = jetPos;
            alpha = sin(life * 3.14159) * 0.85;
          }
        }

        vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * mvPosition;

        float twinkle = 0.88 + 0.14 * sin(uTime * 3.5 + aRandom * 20.0);
        float sizeBoost = (uFountainActive > 0.0 && aRandom < 0.78) ? mix(1.0, 1.15, uTextMorph) : (1.0 + hoverBoost * 0.65);
        gl_PointSize = (26.0 * aSize * sizeBoost * twinkle * uPixelRatio) / -mvPosition.z;
        vAlpha = alpha;
      }
    `,
    fragmentShader: `
      uniform float uOpacity;
      varying vec3 vColor;
      varying float vAlpha;

      void main() {
        float dist = length(gl_PointCoord - vec2(0.5));
        if (dist > 0.5) discard;
        float soft = smoothstep(0.5, 0.12, dist);
        gl_FragColor = vec4(vColor, soft * uOpacity * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false
  });

  cakeGroup.add(new THREE.Points(cakeGeo, cakeMaterial));

  // Ngọn lửa + quầng sáng
  const glowTex = createGlowTexture();
  const flameSprites = [];
  const flameY = candleBaseY + candleHeight + 0.14;

  candlePositions.forEach((pos) => {
    const mat = new THREE.SpriteMaterial({
      map: glowTex,
      color: 0xffbb33,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(pos.x, flameY, pos.z);
    sprite.scale.set(0.65, 0.78, 1);
    cakeGroup.add(sprite);
    flameSprites.push(sprite);
  });

  const FLAME_PARTICLES = 240;
  const flamePos = new Float32Array(FLAME_PARTICLES * 3);
  const flameCol = new Float32Array(FLAME_PARTICLES * 3);
  const flameMeta = [];

  for (let i = 0; i < FLAME_PARTICLES; i++) {
    const base = candlePositions[i % 3];
    const col = Math.random() > 0.45 ? new THREE.Color("#ffcc33") : new THREE.Color("#ff6600");
    flameCol[i * 3] = col.r;
    flameCol[i * 3 + 1] = col.g;
    flameCol[i * 3 + 2] = col.b;
    flameMeta.push({
      baseX: base.x,
      baseZ: base.z,
      phase: Math.random() * Math.PI * 2,
      speed: 2.2 + Math.random() * 2.5,
      radius: 0.045 * Math.random()
    });
  }

  const flameGeo = new THREE.BufferGeometry();
  flameGeo.setAttribute("position", new THREE.BufferAttribute(flamePos, 3));
  flameGeo.setAttribute("color", new THREE.BufferAttribute(flameCol, 3));
  const flameMat = new THREE.PointsMaterial({
    size: 0.075,
    map: glowTex,
    vertexColors: true,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  cakeGroup.add(new THREE.Points(flameGeo, flameMat));

  // Hạt khói khi tắt nến
  const SMOKE_COUNT = 36;
  const smokePos = new Float32Array(SMOKE_COUNT * 3);
  const smokeMeta = Array.from({ length: SMOKE_COUNT }, () => ({
    vx: (Math.random() - 0.5) * 0.008,
    vy: 0.012 + Math.random() * 0.014,
    vz: (Math.random() - 0.5) * 0.008
  }));
  const smokeGeo = new THREE.BufferGeometry();
  smokeGeo.setAttribute("position", new THREE.BufferAttribute(smokePos, 3));
  const smokeMat = new THREE.PointsMaterial({
    size: 0.14,
    map: glowTex,
    color: 0xd8cfd2,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  cakeGroup.add(new THREE.Points(smokeGeo, smokeMat));

  // Hitbox trong suốt nhận click/tap nhạy trên cả PC và Mobile
  const hitMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(3.1, 3.1, 3.8, 16),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false })
  );
  hitMesh.position.set(0, 0.4, 0);
  cakeGroup.add(hitMesh);

  // =========================================================================
  // GƯƠNG MẶT NÉT VẼ ĐƠN SẮC DẠNG HẠT 3D TỪ ẢNH CUNG CẤP (NGHIÊNG 30 ĐỘ BÊN PHẢI)
  // =========================================================================
  const faceGeo = new THREE.BufferGeometry();
  faceGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3));

  const faceMat = new THREE.PointsMaterial({
    size: 0.042,
    color: 0x1e1e1e,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });
  const facePoints = new THREE.Points(faceGeo, faceMat);
  scene.add(facePoints);

  const faceImg = new Image();
  faceImg.crossOrigin = "anonymous";
  faceImg.onload = () => {
    const fc = document.createElement("canvas");
    const cw = 300;
    const ch = 260;
    fc.width = cw;
    fc.height = ch;
    const fctx = fc.getContext("2d", { willReadFrequently: true });

    // Lật ngang ảnh để mũi & môi hướng sang trái về phía bánh kem từ bên phải
    fctx.save();
    fctx.translate(cw, 0);
    fctx.scale(-1, 1);
    fctx.drawImage(faceImg, 0, 0, cw, ch);
    fctx.restore();

    const data = fctx.getImageData(0, 0, cw, ch).data;
    const fPos = [];

    for (let y = 0; y < ch; y += 2) {
      for (let x = 0; x < cw; x += 2) {
        const idx = (y * cw + x) * 4;
        const r = data[idx];
        const g = data[idx + 1];
        const b = data[idx + 2];
        const a = data[idx + 3];
        // Chỉ lấy đúng các nét vẽ đen (loại bỏ nền caro/watermark, không thêm màu khác)
        if (a > 120 && r < 95 && g < 95 && b < 95) {
          const wx = ((x - cw * 0.42) / cw) * 2.5;
          const wy = ((ch * 0.5 - y) / ch) * 2.2;
          const wz = (Math.random() - 0.5) * 0.06;
          fPos.push(wx, wy, wz);
        }
      }
    }

    if (fPos.length > 0) {
      faceGeo.setAttribute("position", new THREE.Float32BufferAttribute(fPos, 3));
      faceGeo.attributes.position.needsUpdate = true;
    }
  };
  faceImg.src = "./images/face-line.png";

  // Luồng gió hạt thổi từ môi về phía 3 ngọn nến
  const WIND_COUNT = 120;
  const windPos = new Float32Array(WIND_COUNT * 3);
  const windMeta = Array.from({ length: WIND_COUNT }, () => ({
    phase: Math.random(),
    speed: 0.9 + Math.random() * 0.7,
    spreadY: (Math.random() - 0.5) * 0.35,
    spreadZ: (Math.random() - 0.5) * 0.35
  }));
  const windGeo = new THREE.BufferGeometry();
  windGeo.setAttribute("position", new THREE.BufferAttribute(windPos, 3));
  const windMat = new THREE.PointsMaterial({
    size: 0.07,
    map: glowTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const windPoints = new THREE.Points(windGeo, windMat);
  scene.add(windPoints);

  // Hạt bụi sao nhỏ lấp lánh bay nhẹ lên tại điểm chạm trên bánh kem
  const TOUCH_SPARKLE_COUNT = 48;
  const touchSparklePos = new Float32Array(TOUCH_SPARKLE_COUNT * 3);
  const touchSparkleMeta = Array.from({ length: TOUCH_SPARKLE_COUNT }, () => ({
    life: 0,
    vx: 0,
    vy: 0,
    vz: 0
  }));
  const touchSparkleGeo = new THREE.BufferGeometry();
  touchSparkleGeo.setAttribute("position", new THREE.BufferAttribute(touchSparklePos, 3));
  const touchSparkleMat = new THREE.PointsMaterial({
    size: 0.09,
    map: glowTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false
  });
  const touchSparkles = new THREE.Points(touchSparkleGeo, touchSparkleMat);
  cakeGroup.add(touchSparkles);
  let lastTouchSparkleSpawn = 0;

  let currentState = CAKE_STATE.ASSEMBLING;
  let stateStartTime = performance.now();
  let flamesVisible = true;
  let smokeActive = false;
  let smokeStartTime = 0;

  // Quản lý trình tự các câu chữ vẽ bằng hạt
  let verseIdx = 0;
  let versePhase = "rise"; // "rise" -> "hold" -> "drop"
  let versePhaseStart = 0;

  let targetRotY = 0;
  let currentRotY = 0;
  let targetRotX = 0.08;
  let currentRotX = 0.08;
  let baseCamZ = initialCamZ;
  let targetCamZ = initialCamZ;
  let hoverTargetStrength = 0;
  let isDragging = false;
  let pointerDownPos = { x: 0, y: 0 };
  let lastPointerPos = { x: 0, y: 0 };
  let lastPinchDist = null;

  const raycaster = new THREE.Raycaster();
  const pointerNDC = new THREE.Vector2();

  function startAssemble() {
    currentState = CAKE_STATE.ASSEMBLING;
    stateStartTime = performance.now();
    flamesVisible = true;
    smokeActive = false;
    smokeMat.opacity = 0;

    cakeMaterial.uniforms.uAssemble.value = 0;
    cakeMaterial.uniforms.uConverge.value = 0;
    cakeMaterial.uniforms.uFountainActive.value = 0;
    cakeMaterial.uniforms.uFountainTime.value = 0;
    cakeMaterial.uniforms.uTextMorph.value = 0;
    cakeMaterial.uniforms.uOpacity.value = 1;
    faceMat.opacity = 0;
    windMat.opacity = 0;

    if (onAssembleStart) onAssembleStart();
  }

  function startBlowApproach() {
    if (currentState !== CAKE_STATE.IDLE && currentState !== CAKE_STATE.ASSEMBLING) return;
    if (currentState === CAKE_STATE.ASSEMBLING && performance.now() - stateStartTime < 1800) return;

    currentState = CAKE_STATE.BLOWING_APPROACH;
    stateStartTime = performance.now();
  }

  let isWaitingForCalendar = false;

  function startFountainPhase() {
    isWaitingForCalendar = false;
    currentState = CAKE_STATE.FOUNTAIN;
    stateStartTime = performance.now();
    cakeMaterial.uniforms.uFountainActive.value = 1.0;

    verseIdx = 0;
    versePhase = "rise";
    versePhaseStart = performance.now();
    if (poeticLines.length > 0) {
      updateTextTargets(poeticLines[0]);
      if (onVerseChange) onVerseChange(0);
    }
    if (onFountainStart) onFountainStart();
  }

  function resumeFountain() {
    if (!isWaitingForCalendar) return;
    startFountainPhase();
  }
  function finishFountain() {
    if (currentState !== CAKE_STATE.FOUNTAIN) return;
    currentState = CAKE_STATE.FADING;
    stateStartTime = performance.now();
  }

  function triggerSmoke() {
    smokeActive = true;
    smokeStartTime = performance.now();
    smokeMat.opacity = 0.55;
    for (let i = 0; i < SMOKE_COUNT; i++) {
      const cPos = candlePositions[i % 3];
      smokePos[i * 3] = cPos.x + (Math.random() - 0.5) * 0.05;
      smokePos[i * 3 + 1] = flameY + Math.random() * 0.08;
      smokePos[i * 3 + 2] = cPos.z + (Math.random() - 0.5) * 0.05;
    }
    smokeGeo.attributes.position.needsUpdate = true;
  }

  function blowOut() {
    if (
      currentState !== CAKE_STATE.IDLE &&
      currentState !== CAKE_STATE.ASSEMBLING &&
      currentState !== CAKE_STATE.BLOWING_APPROACH
    ) {
      return;
    }

    currentState = CAKE_STATE.BLOWN;
    stateStartTime = performance.now();
    flamesVisible = false;
    triggerSmoke();
    if (onBlowOut) onBlowOut();
  }

  function handlePointerDown(e) {
    isDragging = true;
    pointerDownPos = { x: e.clientX, y: e.clientY };
    lastPointerPos = { x: e.clientX, y: e.clientY };
  }

  function handlePointerMove(e) {
    // Cập nhật vị trí rê chuột/chạm để tạo gợn sóng hạt trên bánh kem
    if (currentState === CAKE_STATE.IDLE || currentState === CAKE_STATE.ASSEMBLING) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObject(hitMesh);
      if (hits.length > 0) {
        const localPt = cakeGroup.worldToLocal(hits[0].point.clone());
        cakeMaterial.uniforms.uHoverPos.value.copy(localPt);
        hoverTargetStrength = 1.0;
      } else {
        hoverTargetStrength = 0.0;
      }
    } else {
      hoverTargetStrength = 0.0;
    }

    if (!isDragging) return;
    const dx = e.clientX - lastPointerPos.x;
    const dy = e.clientY - lastPointerPos.y;
    targetRotY += dx * 0.008;
    targetRotX = Math.max(-0.35, Math.min(0.45, targetRotX + dy * 0.005));
    lastPointerPos = { x: e.clientX, y: e.clientY };
  }

  function handleWheel(e) {
    if (currentState !== CAKE_STATE.IDLE && currentState !== CAKE_STATE.ASSEMBLING) return;
    e.preventDefault();
    targetCamZ = Math.max(5.8, Math.min(17.5, targetCamZ + e.deltaY * 0.004));
  }

  function handleTouchMovePinch(e) {
    if (e.touches.length === 2 && (currentState === CAKE_STATE.IDLE || currentState === CAKE_STATE.ASSEMBLING)) {
      const dist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      if (lastPinchDist !== null) {
        const delta = lastPinchDist - dist;
        targetCamZ = Math.max(5.8, Math.min(17.5, targetCamZ + delta * 0.02));
      }
      lastPinchDist = dist;
    }
  }

  function handleTouchEndPinch() {
    lastPinchDist = null;
  }

  function handlePointerUp(e) {
    if (!isDragging) return;
    isDragging = false;
    const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
    if (dist < 26 && (currentState === CAKE_STATE.IDLE || currentState === CAKE_STATE.ASSEMBLING)) {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNDC, camera);
      if (raycaster.intersectObject(hitMesh).length > 0) {
        if (onCakeClick) {
          if (currentState === CAKE_STATE.ASSEMBLING && performance.now() - stateStartTime < 1800) return;
          onCakeClick();
        } else {
          startBlowApproach();
        }
      }
    }
  }

  function handlePointerCancel() {
    isDragging = false;
  }

  function handleResize() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
    cakeMaterial.uniforms.uPixelRatio.value = Math.min(window.devicePixelRatio, 2);
    baseCamZ = getAdaptiveCakeCamZ();
    targetCamZ = baseCamZ;
  }

  container.addEventListener("pointerdown", handlePointerDown);
  container.addEventListener("wheel", handleWheel, { passive: false });
  container.addEventListener("touchmove", handleTouchMovePinch, { passive: true });
  container.addEventListener("touchend", handleTouchEndPinch, { passive: true });
  window.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("pointerup", handlePointerUp);
  window.addEventListener("pointercancel", handlePointerCancel);
  window.addEventListener("resize", handleResize);

  let rafId = null;
  function animate(now) {
    rafId = requestAnimationFrame(animate);
    // Không render khi bánh đang ẩn để nhường toàn bộ GPU cho sách & cây 3D trên di động
    if (currentState === CAKE_STATE.MODAL || currentState === CAKE_STATE.GALLERY) return;

    const elapsedSec = now * 0.001;
    cakeMaterial.uniforms.uTime.value = elapsedSec;

    cakeMaterial.uniforms.uHoverStrength.value +=
      (hoverTargetStrength - cakeMaterial.uniforms.uHoverStrength.value) * 0.16;

    // Sinh hạt bụi sao bay nhẹ lên tại vị trí đang chạm trên bánh
    if (
      cakeMaterial.uniforms.uHoverStrength.value > 0.25 &&
      (currentState === CAKE_STATE.IDLE || currentState === CAKE_STATE.ASSEMBLING) &&
      now - lastTouchSparkleSpawn > 55
    ) {
      lastTouchSparkleSpawn = now;
      const slot = touchSparkleMeta.find((m) => m.life <= 0);
      if (slot) {
        const idx = touchSparkleMeta.indexOf(slot);
        const hp = cakeMaterial.uniforms.uHoverPos.value;
        touchSparklePos[idx * 3] = hp.x + (Math.random() - 0.5) * 0.35;
        touchSparklePos[idx * 3 + 1] = hp.y + (Math.random() - 0.5) * 0.15;
        touchSparklePos[idx * 3 + 2] = hp.z + (Math.random() - 0.5) * 0.35;
        slot.vx = (Math.random() - 0.5) * 0.012;
        slot.vy = 0.016 + Math.random() * 0.018;
        slot.vz = (Math.random() - 0.5) * 0.012;
        slot.life = 1.0;
      }
    }

    let hasSparkles = false;
    for (let i = 0; i < TOUCH_SPARKLE_COUNT; i++) {
      const m = touchSparkleMeta[i];
      if (m.life > 0) {
        hasSparkles = true;
        touchSparklePos[i * 3] += m.vx;
        touchSparklePos[i * 3 + 1] += m.vy;
        touchSparklePos[i * 3 + 2] += m.vz;
        m.life -= 0.035;
        if (m.life <= 0) {
          touchSparklePos[i * 3 + 1] = -999;
        }
      } else {
        touchSparklePos[i * 3 + 1] = -999;
      }
    }
    if (hasSparkles) {
      touchSparkleGeo.attributes.position.needsUpdate = true;
    }

    camera.position.z +=
      ((currentState === CAKE_STATE.IDLE || currentState === CAKE_STATE.ASSEMBLING ? targetCamZ : baseCamZ) -
        camera.position.z) *
      0.1;

    if (!isDragging && (currentState === CAKE_STATE.IDLE || currentState === CAKE_STATE.ASSEMBLING)) {
      targetRotY += 0.0032;
      currentRotY += (targetRotY - currentRotY) * 0.08;
      currentRotX += (targetRotX - currentRotX) * 0.08;
    } else if (
      currentState === CAKE_STATE.BLOWING_APPROACH ||
      currentState === CAKE_STATE.BLOWN ||
      currentState === CAKE_STATE.CONVERGING ||
      currentState === CAKE_STATE.FOUNTAIN ||
      currentState === CAKE_STATE.FADING
    ) {
      // Giữ mặt chữ luôn hướng thẳng về phía người xem, không xoay ra phía sau
      currentRotY = ((currentRotY + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI;
      targetRotY = 0;
      targetRotX = 0;
      currentRotY += (0 - currentRotY) * 0.18;
      currentRotX += (0 - currentRotX) * 0.18;
    } else {
      currentRotY += (targetRotY - currentRotY) * 0.08;
      currentRotX += (targetRotX - currentRotX) * 0.08;
    }
    cakeGroup.rotation.y = currentRotY;
    cakeGroup.rotation.x = currentRotX;

    if (currentState === CAKE_STATE.ASSEMBLING) {
      const p = Math.min(1, (now - stateStartTime) / 2500);
      cakeMaterial.uniforms.uAssemble.value = p;
      if (p >= 1) currentState = CAKE_STATE.IDLE;
    } else if (currentState === CAKE_STATE.BLOWING_APPROACH) {
      // Gương mặt hạt xuất hiện bên trong màn hình & từ từ tiến môi lại gần 3 ngọn nến (~1.75s)
      const p = Math.min(1, (now - stateStartTime) / 1750);
      const ease = 1 - Math.pow(1 - p, 2.6);

      const visW =
        2 * camera.position.z * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect;
      const startX = Math.min(2.35, visW * 0.36);
      const endX = Math.min(1.05, visW * 0.22);

      facePoints.position.set(
        startX + (endX - startX) * ease,
        2.65 + (2.38 - 2.65) * ease,
        0.45 + (0.22 - 0.45) * ease
      );
      // Nghiêng 30 độ bên phải hướng vào nến
      facePoints.rotation.z = THREE.MathUtils.degToRad(30);
      faceMat.opacity = Math.min(0.95, p * 2.2);

      // Khi môi tiến gần nến (p > 0.72), luồng gió hạt bắt đầu thổi về phía nến
      if (p > 0.72) {
        const wp = (p - 0.72) / 0.28;
        windMat.opacity = wp * 0.85;
        const mouthX = facePoints.position.x - 0.05;
        const mouthY = facePoints.position.y - 0.02;
        for (let i = 0; i < WIND_COUNT; i++) {
          const m = windMeta[i];
          const life = (wp * m.speed + m.phase) % 1;
          windPos[i * 3] = mouthX + (0 - mouthX) * life;
          windPos[i * 3 + 1] = mouthY + (2.42 - mouthY) * life + m.spreadY * life;
          windPos[i * 3 + 2] = 0.2 + m.spreadZ * life;
        }
        windGeo.attributes.position.needsUpdate = true;
      }

      if (p >= 1) {
        blowOut();
      }
    } else if (currentState === CAKE_STATE.BLOWN) {
      const elapsed = now - stateStartTime;
      const fade = Math.max(0, 1 - elapsed / 750);
      faceMat.opacity = 0.95 * fade;
      windMat.opacity = 0.85 * fade;

      if (elapsed >= 750) {
        faceMat.opacity = 0;
        windMat.opacity = 0;
        currentState = CAKE_STATE.CONVERGING;
        stateStartTime = now;
      }
    } else if (currentState === CAKE_STATE.CONVERGING) {
      const p = Math.min(1, (now - stateStartTime) / 950);
      cakeMaterial.uniforms.uConverge.value = p;
      if (p >= 1) {
        if (onBeforeFountain && !isWaitingForCalendar) {
          isWaitingForCalendar = true;
          onBeforeFountain();
        } else if (!onBeforeFountain) {
          startFountainPhase();
        }
      }
    } else if (currentState === CAKE_STATE.FOUNTAIN) {
      cakeMaterial.uniforms.uFountainTime.value = (now - stateStartTime) * 0.001;

      if (poeticLines.length === 0) {
        finishFountain();
      } else {
        const phaseElapsed = now - versePhaseStart;
        const currentText = poeticLines[verseIdx] || "";
        const charCount = Array.from(currentText.replace(/\s+/g, "")).length;
        const riseDuration = Math.max(3600, charCount * 95);

        if (versePhase === "rise") {
          const m = Math.min(1, phaseElapsed / riseDuration);
          cakeMaterial.uniforms.uTextMorph.value = m;
          if (m >= 1) {
            versePhase = "hold";
            versePhaseStart = now;
          }
        } else if (versePhase === "hold") {
          cakeMaterial.uniforms.uTextMorph.value = 1.0;
          if (phaseElapsed >= 2600) {
            versePhase = "drop";
            versePhaseStart = now;
          }
        } else if (versePhase === "drop") {
          const m = Math.max(0, 1 - phaseElapsed / 700);
          cakeMaterial.uniforms.uTextMorph.value = m;
          if (m <= 0) {
            verseIdx++;
            if (verseIdx < poeticLines.length) {
              updateTextTargets(poeticLines[verseIdx]);
              versePhase = "rise";
              versePhaseStart = now;
              if (onVerseChange) onVerseChange(verseIdx);
            } else {
              finishFountain();
            }
          }
        }
      }
    } else if (currentState === CAKE_STATE.FADING) {
      cakeMaterial.uniforms.uFountainTime.value += 0.016;
      const p = Math.min(1, (now - stateStartTime) / 750);
      cakeMaterial.uniforms.uOpacity.value = Math.max(0, 1 - p);
      if (p >= 1) {
        currentState = CAKE_STATE.MODAL;
        cakeMaterial.uniforms.uFountainActive.value = 0.0;
        if (onFountainEnded) onFountainEnded();
      }
    }

    const targetFlameOpacity =
      flamesVisible && cakeMaterial.uniforms.uAssemble.value > 0.85
        ? (cakeMaterial.uniforms.uAssemble.value - 0.85) / 0.15
        : 0;
    flameMat.opacity += (targetFlameOpacity - flameMat.opacity) * 0.18;

    flameSprites.forEach((sp, idx) => {
      const flicker = 0.85 + 0.2 * Math.sin(elapsedSec * 14 + idx * 2.1);
      sp.material.opacity = flameMat.opacity * 0.72 * flicker;
      sp.scale.set(0.62 * flicker, 0.78 * flicker, 1);
    });

    if (flameMat.opacity > 0.01) {
      for (let i = 0; i < FLAME_PARTICLES; i++) {
        const m = flameMeta[i];
        const life = (elapsedSec * m.speed + m.phase) % 1;
        const sway = Math.sin(elapsedSec * 9 + m.phase) * 0.018 * life;
        const taper = (1 - life) * m.radius;
        flamePos[i * 3] = m.baseX + Math.cos(m.phase + elapsedSec * 4) * taper + sway;
        flamePos[i * 3 + 1] = flameY - 0.06 + life * 0.26;
        flamePos[i * 3 + 2] = m.baseZ + Math.sin(m.phase + elapsedSec * 4) * taper;
      }
      flameGeo.attributes.position.needsUpdate = true;
    }

    if (smokeActive) {
      const smokeElapsed = (now - smokeStartTime) / 1000;
      for (let i = 0; i < SMOKE_COUNT; i++) {
        const m = smokeMeta[i];
        smokePos[i * 3] += m.vx + Math.sin(elapsedSec * 4 + i) * 0.002;
        smokePos[i * 3 + 1] += m.vy;
        smokePos[i * 3 + 2] += m.vz;
      }
      smokeGeo.attributes.position.needsUpdate = true;
      smokeMat.opacity = Math.max(0, 0.55 - smokeElapsed * 0.35);
      if (smokeMat.opacity <= 0) smokeActive = false;
    }

    renderer.render(scene, camera);
  }

  if (autoStart) {
    startAssemble();
  } else {
    currentState = CAKE_STATE.MODAL; // Chờ mở khóa PIN mới tụ hạt bánh
    cakeMaterial.uniforms.uOpacity.value = 0;
  }
  rafId = requestAnimationFrame(animate);

  return {
    startAssemble,
    blowOut,
    resumeFountain,
    finishFountain,
    rotateBy(dRotY, dRotX) {
      if (currentState !== CAKE_STATE.IDLE && currentState !== CAKE_STATE.ASSEMBLING) return;
      targetRotY += dRotY;
      targetRotX = Math.max(-0.35, Math.min(0.45, targetRotX + dRotX));
    },
    hoverAtNDC(ndcX, ndcY) {
      if (currentState !== CAKE_STATE.IDLE && currentState !== CAKE_STATE.ASSEMBLING) return;
      pointerNDC.set(ndcX, ndcY);
      raycaster.setFromCamera(pointerNDC, camera);
      const hits = raycaster.intersectObject(hitMesh);
      if (hits.length > 0) {
        const localPt = cakeGroup.worldToLocal(hits[0].point.clone());
        cakeMaterial.uniforms.uHoverPos.value.copy(localPt);
        hoverTargetStrength = 1.0;
      } else {
        hoverTargetStrength = 0.0;
      }
    },
    clearHover() {
      hoverTargetStrength = 0.0;
    },
    zoomBy(deltaZ) {
      if (currentState !== CAKE_STATE.IDLE && currentState !== CAKE_STATE.ASSEMBLING) return;
      targetCamZ = Math.max(5.8, Math.min(17.5, targetCamZ + deltaZ));
    },
    triggerBlow() {
      if (currentState === CAKE_STATE.ASSEMBLING && performance.now() - stateStartTime < 1800) return;
      startBlowApproach();
    },
    dispose() {
      if (rafId) cancelAnimationFrame(rafId);
      container.removeEventListener("pointerdown", handlePointerDown);
      container.removeEventListener("wheel", handleWheel);
      container.removeEventListener("touchmove", handleTouchMovePinch);
      container.removeEventListener("touchend", handleTouchEndPinch);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerCancel);
      window.removeEventListener("resize", handleResize);
      cakeGeo.dispose();
      cakeMaterial.dispose();
      flameGeo.dispose();
      flameMat.dispose();
      smokeGeo.dispose();
      smokeMat.dispose();
      touchSparkleGeo.dispose();
      touchSparkleMat.dispose();
      faceGeo.dispose();
      faceMat.dispose();
      windGeo.dispose();
      windMat.dispose();
      glowTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    }
  };
}
