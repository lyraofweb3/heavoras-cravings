// Real-time 3D cake preview (Three.js r160 via import map). Falls back to the 2D SVG preview if WebGL is unavailable.
const fail = reason => window.dispatchEvent(new CustomEvent("cake:3d-failed", { detail: reason }));
let THREE, OrbitControls, RoomEnvironment;
try {
  const c = document.createElement("canvas");
  if (/[?&]no3d\b/.test(location.search)) throw new Error("forced 2D");
  if (!(c.getContext("webgl2") || c.getContext("webgl"))) throw new Error("WebGL unavailable");
  THREE = await import("three");
  ({ OrbitControls } = await import("three/addons/controls/OrbitControls.js"));
  ({ RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js"));
  init();
} catch (e) { fail(e.message || String(e)); }

function init() {
  const canvas = document.getElementById("cake-canvas"), stage = document.getElementById("cake-stage");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = matchMedia("(max-width: 760px), (pointer: coarse)").matches;
  const segs = mobile ? 40 : 72;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.35 : 1.85));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.62;
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0.15, 2.85, 7.4);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableDamping: true, dampingFactor: 0.08, enablePan: false, minDistance: 4.4, maxDistance: 12, minPolarAngle: 0.32, maxPolarAngle: 1.42, autoRotate: !reduce, autoRotateSpeed: 1.15 });
  controls.target.set(0, 1.05, 0);
  let idle;
  controls.addEventListener("start", () => { controls.autoRotate = false; clearTimeout(idle); stage.classList.add("grabbing"); });
  controls.addEventListener("end", () => { stage.classList.remove("grabbing"); if (!reduce) idle = setTimeout(() => { controls.autoRotate = true; }, 3500); });

  scene.add(new THREE.HemisphereLight(0xfff4e4, 0x2a160d, 0.62));
  const key = new THREE.DirectionalLight(0xfff1dc, 2.45);
  key.position.set(3.6, 6.4, 4.2);
  key.castShadow = true;
  const shadowSize = mobile ? 512 : 1024;
  key.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(key.shadow.camera, { left: -3.4, right: 3.4, top: 3.4, bottom: -3.4, near: 1, far: 16 });
  key.shadow.bias = -0.0004;
  key.shadow.radius = mobile ? 2 : 4;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc98a, 1.05); rim.position.set(-4.2, 2.8, -3.6); scene.add(rim);
  const fillL = new THREE.PointLight(0xffe2c0, 5.2, 12); fillL.position.set(-2.6, 1.6, 3.2); scene.add(fillL);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.ShadowMaterial({ opacity: 0.38 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const stand = new THREE.Group();
  const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.92, 0.16, segs), new THREE.MeshPhysicalMaterial({ color: 0xf7f1e6, roughness: 0.28, clearcoat: 0.55 }));
  foot.position.y = 0.08; foot.castShadow = foot.receiveShadow = true; stand.add(foot);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.42, 24), new THREE.MeshPhysicalMaterial({ color: 0xf3eadc, roughness: 0.32, clearcoat: 0.4 }));
  stem.position.y = 0.36; stem.castShadow = true; stand.add(stem);
  const board = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.15, 0.07, segs), new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.55 }));
  board.position.y = 0.6; board.castShadow = board.receiveShadow = true; stand.add(board);
  const goldRim = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.028, 10, segs), new THREE.MeshStandardMaterial({ color: 0xd4a24c, metalness: 1, roughness: 0.22 }));
  goldRim.rotation.x = Math.PI / 2; goldRim.position.y = 0.635; stand.add(goldRim);
  scene.add(stand);
  const BOARD_Y = 0.635;

  let cake = null, last = null, anim = [], glowLights = [];
  const SPONGE = { Chocolate: 0x5b3420, Vanilla: 0xf0d9a8, "Red Velvet": 0x9b1f2c, Strawberry: 0xf2b7bf, Lemon: 0xf3e08a, Coconut: 0xf7f1e3, Marble: 0xb98e66 };
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647);
  const ease = t => 1 - Math.pow(1 - t, 3);
  const back = t => { const c = 1.55; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const texCache = new Map();

  function colourHex(d) { return d.colourHex || "#f6ead6"; }
  function msgHex(d) { return d.msgColourHex || "#3a1f12"; }

  function noiseTex() {
    if (texCache.has("noise")) return texCache.get("noise");
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const x = c.getContext("2d"), r = rnd(7);
    x.fillStyle = "#d8d0c4"; x.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2800; i++) { x.fillStyle = `rgba(255,255,255,${r() * 0.45})`; x.beginPath(); x.arc(r() * 256, r() * 256, r() * 2.4, 0, 7); x.fill(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 1.4);
    texCache.set("noise", t); return t;
  }
  function strokeTex(hex) {
    const key = "stroke-" + hex;
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const x = c.getContext("2d"), r = rnd(11);
    x.fillStyle = hex; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 18; i++) {
      x.strokeStyle = `rgba(255,255,255,${0.08 + r() * 0.1})`;
      x.lineWidth = 6 + r() * 10;
      x.beginPath(); x.moveTo(0, r() * 256);
      for (let px = 0; px <= 512; px += 24) x.lineTo(px, r() * 256);
      x.stroke();
    }
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(80,40,20,${r() * 0.06})`; x.fillRect(r() * 512, r() * 256, 2, 2); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2, 1);
    texCache.set(key, t); return t;
  }
  function nakedTex(d) {
    const key = "naked-" + d.flavour + colourHex(d);
    if (texCache.has(key)) return texCache.get(key);
    const c = document.createElement("canvas"); c.width = 512; c.height = 256;
    const x = c.getContext("2d"), sp = "#" + new THREE.Color(SPONGE[d.flavour] || 0xd9b07a).getHexString(), cream = colourHex(d), r = rnd(3);
    x.fillStyle = sp; x.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 1400; i++) { x.fillStyle = `rgba(0,0,0,${r() * 0.14})`; x.fillRect(r() * 512, r() * 256, 2, 2); }
    [0, 1, 2, 3].forEach(k => {
      const y = k * 256 / 3; x.fillStyle = cream; x.beginPath(); x.moveTo(0, y - 14);
      for (let px = 0; px <= 512; px += 16) x.lineTo(px, y - 14 + Math.sin(px * 0.05 + k) * 5);
      for (let px = 512; px >= 0; px -= 16) x.lineTo(px, y + 14 + Math.cos(px * 0.06 + k) * 6);
      x.fill();
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = 2;
    texCache.set(key, t); return t;
  }
  function frostMat(d) {
    const col = new THREE.Color(colourHex(d));
    switch (d.frosting) {
      case "Ganache": return new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.06 });
      case "Fondant": return new THREE.MeshPhysicalMaterial({ color: col, roughness: 0.38, clearcoat: 0.28, clearcoatRoughness: 0.35 });
      case "Whipped Cream": return new THREE.MeshStandardMaterial({ color: col, roughness: 0.92, bumpMap: noiseTex(), bumpScale: 1.4 });
      case "Naked": return new THREE.MeshStandardMaterial({ map: nakedTex(d), roughness: 0.9, bumpMap: noiseTex(), bumpScale: 1.3 });
      default: return new THREE.MeshStandardMaterial({ color: col, map: strokeTex(colourHex(d)), roughness: 0.72, bumpMap: noiseTex(), bumpScale: 0.55 });
    }
  }
  function fontSpec(d) {
    if (d.msgFont === "Script") return { family: "'Great Vibes'", weight: 400, scale: 0.62 };
    if (d.msgFont === "Serif") return { family: "'Playfair Display'", weight: 700, scale: 0.42 };
    if (d.msgFont === "Piped") return { family: "'Playfair Display'", weight: 700, scale: 0.4 };
    return { family: "Inter, sans-serif", weight: 700, scale: 0.4 };
  }
  function textTex(d, w, h) {
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d"), spec = fontSpec(d), piped = d.msgStyle !== "Printed";
    let fs = h * spec.scale * (d.msgScale || 1); x.font = `${spec.weight} ${fs}px ${spec.family}`;
    const maxW = w * 0.88; while (x.measureText(d.message).width > maxW && fs > 12) { fs -= 2; x.font = `${spec.weight} ${fs}px ${spec.family}`; }
    x.textAlign = "center"; x.textBaseline = "middle";
    const col = msgHex(d);
    if (piped) {
      x.lineJoin = "round"; x.lineCap = "round";
      x.strokeStyle = "rgba(255,255,255,.55)"; x.lineWidth = Math.max(6, fs * 0.18); x.strokeText(d.message, w / 2, h / 2 + 1);
      x.strokeStyle = col; x.lineWidth = Math.max(4, fs * 0.12); x.strokeText(d.message, w / 2, h / 2);
      x.fillStyle = col; x.fillText(d.message, w / 2, h / 2);
      x.fillStyle = "rgba(255,255,255,.35)"; x.fillText(d.message, w / 2 - 1, h / 2 - 1);
    } else {
      x.fillStyle = col; x.shadowColor = "rgba(0,0,0,.18)"; x.shadowBlur = 2; x.fillText(d.message, w / 2, h / 2);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = mobile ? 2 : 8; return t;
  }

  function heartShape(r) {
    const s = new THREE.Shape(), k = r * 0.95;
    s.moveTo(0, k * 0.35);
    s.bezierCurveTo(0, k * 0.9, -k * 1.15, k * 0.95, -k * 1.15, k * 0.25);
    s.bezierCurveTo(-k * 1.15, -k * 0.35, 0, -k * 0.7, 0, -k * 1.15);
    s.bezierCurveTo(0, -k * 0.7, k * 1.15, -k * 0.35, k * 1.15, k * 0.25);
    s.bezierCurveTo(k * 1.15, k * 0.95, 0, k * 0.9, 0, k * 0.35);
    return s;
  }
  function tierMesh(shape, r, h, mat) {
    if (shape === "square") {
      const g = new THREE.BoxGeometry(r * 1.7, h, r * 1.7, 1, 1, 1);
      return new THREE.Mesh(g, mat);
    }
    if (shape === "heart") {
      const geo = new THREE.ExtrudeGeometry(heartShape(r), { depth: h, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 2, curveSegments: mobile ? 12 : 20 });
      geo.rotateX(Math.PI / 2);
      geo.translate(0, h / 2, 0);
      return new THREE.Mesh(geo, mat);
    }
    return new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.01, h, segs, 1), mat);
  }
  function radiusOf(shape, r) { return shape === "square" ? r * 0.92 : r; }

  function pipedRing(r, y, mat, shape) {
    const g = new THREE.Group();
    const n = Math.max(16, Math.round(r * (mobile ? 18 : 26)));
    const geo = new THREE.SphereGeometry(0.045, 8, 6);
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      const m = new THREE.Mesh(geo, mat);
      const rr = shape === "square" ? r * 0.92 : r;
      m.position.set(Math.cos(a) * rr, y, Math.sin(a) * rr);
      m.scale.set(1.15, 0.85, 1.15);
      g.add(m);
    }
    return g;
  }

  function dripMesh(len, w, mat) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CapsuleGeometry(w, Math.max(0.04, len), 3, 8), mat);
    body.geometry.translate(0, -len / 2, 0);
    g.add(body);
    const tip = new THREE.Mesh(new THREE.SphereGeometry(w * 1.15, 8, 6), mat);
    tip.position.y = -len - w * 0.2; g.add(tip);
    return g;
  }

  function build(d, prev) {
    const g = new THREE.Group();
    const sizes = tierSizes(d);
    const R = sizes.map(s => 0.58 + (s / 12) * 1.12);
    const H = [0.82, 0.68, 0.58].map(v => v * (d.tiers === 3 ? 0.92 : 1));
    const structural = !prev || prev.size !== d.size || prev.tiers !== d.tiers || prev.shape !== d.shape;
    const newTops = prev ? d.toppings.filter(t => !prev.toppings.includes(t)) : d.toppings;
    const msgChanged = !prev || ["message", "msgPlace", "msgTier", "msgFont", "msgStyle", "msgColour", "msgColourHex"].some(k => prev[k] !== d[k]);
    const mat = frostMat(d), r = rnd(42);
    let y = BOARD_Y; const tiers = [];
    for (let i = 0; i < d.tiers; i++) {
      const tg = new THREE.Group(), rr = R[i], h = H[i];
      const body = tierMesh(d.shape, rr, h, mat); body.position.y = h / 2; body.castShadow = body.receiveShadow = true; tg.add(body);
      if (d.frosting !== "Naked") {
        tg.add(pipedRing(rr, 0.04, mat, d.shape));
        tg.add(pipedRing(rr * 0.995, h - 0.01, mat, d.shape));
      }
      const y0 = y; tg.position.y = y0; tg.userData = { y: y0, r: radiusOf(d.shape, rr), h };
      if (structural && !reduce) {
        const lift = 1.8 + i * 0.4; tg.position.y = y0 + lift;
        anim.push({ t0: performance.now() + i * 120, dur: 680, f: k => { tg.position.y = y0 + (1 - back(k)) * lift; } });
      }
      g.add(tg); tiers.push(tg); y += h;
    }
    const topT = tiers[tiers.length - 1], topY = y, topR = topT.userData.r;
    const popIn = (obj, delay = 0, force) => {
      if (reduce || !(force || structural)) return;
      obj.scale.setScalar(0.001); const s0 = obj.userData.s || 1;
      anim.push({ t0: performance.now() + 420 * (structural ? 1 : 0) + delay, dur: 480, f: k => obj.scale.setScalar(Math.max(0.001, back(k) * s0)) });
    };
    const has = id => d.toppings.includes(id), isNew = id => newTops.includes(id);

    if (has("drip")) {
      const choc = new THREE.MeshPhysicalMaterial({ color: 0x3a1d10, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04 });
      tiers.forEach((tg, i) => {
        const { r: rr, h } = tg.userData, dg = new THREE.Group(); dg.position.y = h;
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(rr + 0.014, rr + 0.014, 0.045, segs), choc); cap.position.y = -0.012; dg.add(cap);
        const n = Math.round(rr * (mobile ? 14 : 20));
        for (let k = 0; k < n; k++) {
          const a = k / n * Math.PI * 2 + i * 0.2, len = 0.12 + r() * h * 0.48, w = 0.028 + r() * 0.02;
          const drop = dripMesh(len, w, choc);
          const holder = new THREE.Group(); holder.position.set(Math.cos(a) * (rr + 0.004), 0, Math.sin(a) * (rr + 0.004)); holder.add(drop); dg.add(holder);
          drop.traverse(o => { o.castShadow = true; });
          if (!reduce && (structural || isNew("drip"))) { holder.scale.y = 0.001; anim.push({ t0: performance.now() + (structural ? 520 : 0) + i * 100 + r() * 280, dur: 780 + r() * 420, f: q => { holder.scale.y = Math.max(0.001, ease(q)); } }); }
        }
        tg.add(dg);
      });
    }
    if (has("sprinkles")) {
      const cols = [0xc8283c, 0xd4a24c, 0xffffff, 0x7fb7e6, 0xf2c4c8, 0x9fd8a8];
      const geo = new THREE.CapsuleGeometry(0.011, 0.042, 2, 5);
      const mats = cols.map(c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45 }));
      const sg = new THREE.Group();
      tiers.forEach(tg => {
        const { r: rr, h, y: ty } = tg.userData;
        const count = Math.round(rr * (mobile ? 70 : 110));
        for (let k = 0; k < count; k++) {
          const m = new THREE.Mesh(geo, mats[k % mats.length]); const a = r() * Math.PI * 2;
          if (k % 3 === 0 && tg === topT) { const rad = Math.sqrt(r()) * rr * 0.9; m.position.set(Math.cos(a) * rad, ty + h + 0.016, Math.sin(a) * rad); m.rotation.set(Math.PI / 2, 0, r() * 6); }
          else { m.position.set(Math.cos(a) * (rr + 0.012), ty + 0.08 + r() * (h - 0.16), Math.sin(a) * (rr + 0.012)); m.rotation.set(r() * 3, r() * 3, r() * 3); }
          sg.add(m);
        }
      });
      g.add(sg); popIn(sg, 0, isNew("sprinkles"));
    }
    if (has("gold")) {
      const gold = new THREE.MeshStandardMaterial({ color: 0xffd27a, metalness: 0.85, roughness: 0.22, emissive: 0x6a4810, emissiveIntensity: 0.35, side: THREE.DoubleSide });
      const fg = new THREE.Group();
      tiers.forEach(tg => {
        const { r: rr, h, y: ty } = tg.userData;
        for (let k = 0; k < (mobile ? 16 : 24); k++) {
          const s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(0.05 + r() * 0.05, 0.015); s.lineTo(0.03, 0.06 + r() * 0.04); s.lineTo(-0.02, 0.035);
          const m = new THREE.Mesh(new THREE.ShapeGeometry(s), gold);
          const a = r() * Math.PI * 2, top = r() < 0.35 && tg === topT;
          if (top) { const rad = r() * rr * 0.82; m.position.set(Math.cos(a) * rad, ty + h + 0.02, Math.sin(a) * rad); m.rotation.x = -Math.PI / 2; m.rotateZ(r() * 6); }
          else { m.position.set(Math.cos(a) * (rr + 0.012), ty + 0.1 + r() * (h - 0.2), Math.sin(a) * (rr + 0.012)); m.lookAt(m.position.x * 2, m.position.y, m.position.z * 2); m.rotateZ(r() * 6); }
          fg.add(m);
        }
      });
      g.add(fg); popIn(fg, 80, isNew("gold"));
    }
    if (has("strawberries")) {
      const red = new THREE.MeshPhysicalMaterial({ color: 0xc8182c, roughness: 0.28, clearcoat: 0.85 });
      const leaf = new THREE.MeshStandardMaterial({ color: 0x3e7a3a, roughness: 0.55 });
      const seed = new THREE.MeshStandardMaterial({ color: 0xf5d76e });
      const n = Math.max(5, Math.round(topR * 5.4));
      for (let k = 0; k < n; k++) {
        const s = new THREE.Group();
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.12, 16, 12), red); body.scale.set(1, 1.28, 1); body.position.y = 0.12; s.add(body);
        const tip = new THREE.Mesh(new THREE.ConeGeometry(0.105, 0.15, 14), red); tip.rotation.x = Math.PI; tip.position.y = 0.02; s.add(tip);
        for (let q = 0; q < 5; q++) { const l = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.12, 5), leaf); l.position.set(Math.cos(q * 1.26) * 0.055, 0.27, Math.sin(q * 1.26) * 0.055); l.rotation.set(Math.sin(q * 1.26) * 1.15, 0, -Math.cos(q * 1.26) * 1.15); s.add(l); }
        if (!mobile) for (let q = 0; q < 8; q++) { const sd = new THREE.Mesh(new THREE.SphereGeometry(0.009, 4, 4), seed); const a = r() * 6.28, yy = r() * 0.2; sd.position.set(Math.cos(a) * 0.11, 0.05 + yy, Math.sin(a) * 0.11); s.add(sd); }
        const a = k / n * Math.PI * 2; s.position.set(Math.cos(a) * topR * 0.76, topY + 0.03, Math.sin(a) * topR * 0.76); s.rotation.set(0.32 * Math.cos(a), r(), -0.32 * Math.sin(a));
        s.traverse(o => { o.castShadow = true; }); g.add(s); popIn(s, k * 50, isNew("strawberries"));
      }
    }
    if (has("blueberries")) {
      const berry = new THREE.MeshPhysicalMaterial({ color: 0x2c3f86, roughness: 0.35, clearcoat: 0.5 });
      const n = Math.max(8, Math.round(topR * 8));
      for (let k = 0; k < n; k++) {
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), berry);
        const a = k / n * Math.PI * 2 + 0.3, rad = topR * (0.42 + (k % 2) * 0.18);
        m.position.set(Math.cos(a) * rad, topY + 0.055, Math.sin(a) * rad); m.castShadow = true; g.add(m); popIn(m, 40 + k * 20, isNew("blueberries"));
      }
    }
    if (has("macarons")) {
      const cols = [0xcdbbe6, 0xf2c4c8, 0xbfe3cf, 0xf3d9a0], n = Math.max(3, Math.round(topR * 3.2));
      for (let k = 0; k < n; k++) {
        const m = new THREE.Group(), shell = new THREE.MeshStandardMaterial({ color: cols[k % cols.length], roughness: 0.5 }), cream = new THREE.MeshStandardMaterial({ color: 0xfbf5ec, roughness: 0.75 });
        const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.15, 18, 10, 0, 6.29, 0, Math.PI / 2), shell); s1.scale.y = 0.42; s1.position.y = 0.1; m.add(s1);
        const s2 = s1.clone(); s2.rotation.x = Math.PI; s2.position.y = 0.065; m.add(s2);
        const f = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.035, 18), cream); f.position.y = 0.082; m.add(f);
        const a = k / n * Math.PI * 2 + 0.4; m.position.set(Math.cos(a) * topR * 0.42, topY + 0.12, Math.sin(a) * topR * 0.42); m.rotation.set(0.15, a, 0.95);
        m.traverse(o => { o.castShadow = true; }); g.add(m); popIn(m, 160 + k * 60, isNew("macarons"));
      }
    }
    if (has("flowers")) {
      const petal = new THREE.MeshStandardMaterial({ color: 0xf7d9dc, roughness: 0.55, side: THREE.DoubleSide });
      const mid = new THREE.MeshStandardMaterial({ color: 0xd4a24c, metalness: 0.35, roughness: 0.4 });
      const flower = sc => {
        const f = new THREE.Group();
        for (let q = 0; q < 7; q++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), petal); p.scale.set(1, 0.22, 0.52); p.position.set(Math.cos(q * 0.9) * 0.09, 0, Math.sin(q * 0.9) * 0.09); p.rotation.y = -q * 0.9; f.add(p); }
        const c = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mid); c.position.y = 0.02; f.add(c);
        f.scale.setScalar(sc); f.userData.s = sc; f.traverse(o => { o.castShadow = true; }); return f;
      };
      tiers.forEach((tg, i) => {
        const { r: rr, h, y: ty } = tg.userData;
        [[-0.5, 0.35], [-0.78, 0.68], [-0.98, 0.48]].forEach(([a, yy], q) => {
          const f = flower(1.02 - q * 0.14);
          f.position.set(Math.cos(a + i * 0.3) * (rr + 0.04), ty + h * yy, Math.sin(a + i * 0.3) * (rr + 0.04));
          f.lookAt(f.position.x * 3, f.position.y, f.position.z * 3); f.rotateX(Math.PI / 2);
          g.add(f); popIn(f, 240 + (i * 3 + q) * 70, isNew("flowers"));
        });
      });
      const f = flower(1.25); f.position.set(-topR * 0.32, topY + 0.05, topR * 0.18); g.add(f); popIn(f, 400, isNew("flowers"));
    }
    glowLights = [];
    if (has("candles")) {
      const cols = [0xf2c4c8, 0xd4a24c, 0xbcd8ef];
      [-1, 0, 1].forEach((q, k) => {
        const c = new THREE.Group();
        const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.48, 12), new THREE.MeshStandardMaterial({ color: cols[k], roughness: 0.38 })); wax.position.y = 0.24; wax.castShadow = true; c.add(wax);
        const wick = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.045, 6), new THREE.MeshBasicMaterial({ color: 0x222222 })); wick.position.y = 0.5; c.add(wick);
        const flame = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffc04a })); flame.scale.set(0.75, 1.65, 0.75); flame.position.y = 0.57; c.add(flame);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), color: 0xffa83a, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); halo.scale.set(0.46, 0.46, 1); halo.position.y = 0.57; c.add(halo);
        const pl = new THREE.PointLight(0xffa040, 1.05, 2.1, 2); pl.position.y = 0.62; c.add(pl); glowLights.push({ pl, flame, halo, ph: k * 2.1 });
        c.position.set(q * topR * 0.3, topY, (k === 1 ? -0.08 : 0.1) * topR); g.add(c); popIn(c, 300 + k * 80, isNew("candles"));
      });
    }
    if (has("topper-star") || has("topper-heart")) {
      const gold = new THREE.MeshStandardMaterial({ color: 0xe0b45a, metalness: 0.9, roughness: 0.22 });
      const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.42, 8), gold); stick.position.y = topY + 0.22;
      g.add(stick);
      if (has("topper-star")) {
        const star = new THREE.Shape();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? 0.07 : 0.16; const x = Math.cos(a) * rad, y = Math.sin(a) * rad; if (i === 0) star.moveTo(x, y); else star.lineTo(x, y); }
        const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(star, { depth: 0.03, bevelEnabled: false }), gold);
        mesh.position.set(0, topY + 0.48, 0); mesh.castShadow = true; g.add(mesh); popIn(mesh, 200, isNew("topper-star"));
      } else {
        const mesh = new THREE.Mesh(new THREE.ExtrudeGeometry(heartShape(0.16), { depth: 0.03, bevelEnabled: false }), new THREE.MeshStandardMaterial({ color: 0xc8283c, metalness: 0.25, roughness: 0.35 }));
        mesh.rotation.x = Math.PI; mesh.position.set(0, topY + 0.58, 0); mesh.castShadow = true; g.add(mesh); popIn(mesh, 200, isNew("topper-heart"));
      }
    }
    if (d.message) {
      let m;
      if (d.msgPlace === "Top") {
        const w = topR * 1.5, tex = textTex(d, 1024, 320);
        m = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 320 / 1024), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -4 }));
        m.rotation.x = -Math.PI / 2; m.position.set(0, topY + 0.014, has("strawberries") ? topR * 0.1 : 0);
      } else {
        const ti = tiers[Math.min(d.msgTier, d.tiers) - 1].userData, tex = textTex(d, 1400, 280), hh = Math.min(ti.h * 0.55, 0.36);
        const w = Math.min(ti.r * 1.55, 2.1);
        m = new THREE.Mesh(new THREE.PlaneGeometry(w, hh), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -4, side: THREE.DoubleSide }));
        const front = d.shape === "square" ? ti.r * 0.95 : d.shape === "heart" ? ti.r * 0.72 : ti.r + 0.02;
        m.position.set(0, ti.y + ti.h * 0.52, front);
      }
      g.add(m); popIn(m, 160, msgChanged);
    }
    return g;
  }

  let glow;
  function glowTex() {
    if (glow) return glow;
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const x = c.getContext("2d"), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,200,120,.6)"); gr.addColorStop(1, "rgba(255,160,60,0)");
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); glow = new THREE.CanvasTexture(c); return glow;
  }

  function dispose(o) {
    o.traverse(n => {
      n.geometry && n.geometry.dispose();
      if (n.material) [].concat(n.material).forEach(m => {
        if (m.map && m.map !== glow && ![...texCache.values()].includes(m.map)) m.map.dispose();
        m.dispose();
      });
    });
  }
  function setDesign(d) {
    try {
      anim = [];
      if (cake) { scene.remove(cake); dispose(cake); }
      cake = build(d, last); scene.add(cake); last = structuredClone(d);
      const z = 6.5 + d.size * 0.08 + d.tiers * 0.42;
      camera.userData.targetZ = z; controls.target.y = 0.85 + d.tiers * 0.28;
      cake.rotation.y = 0;
    } catch (err) {
      console.error("Cake preview update failed", err);
    }
  }
  window.addEventListener("cake:change", e => setDesign(e.detail.design));
  if (window.cakeDesign) setDesign(structuredClone(window.cakeDesign));
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (window.cakeDesign) setDesign(structuredClone(window.cakeDesign)); });

  function resize() { const w = stage.clientWidth, h = stage.clientHeight; if (!w) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
  new ResizeObserver(resize).observe(stage); resize();
  let visible = true; new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(stage);
  function frame(t) {
    requestAnimationFrame(frame); if (!visible && !window.__forceRender) return;
    anim = anim.filter(a => { const k = Math.min(1, Math.max(0, (t - a.t0) / a.dur)); a.f(k); return k < 1; });
    const tz = camera.userData.targetZ;
    if (tz) { const dir = camera.position.clone().sub(controls.target); const len = dir.length(); dir.setLength(len + (tz - len) * 0.06); camera.position.copy(controls.target).add(dir); }
    if (!reduce) glowLights.forEach(gl => { const f = 1 + Math.sin(t * 0.012 + gl.ph) * 0.08 + Math.sin(t * 0.031 + gl.ph) * 0.05; gl.flame.scale.set(0.75 * f, 1.65 / f, 0.75 * f); gl.pl.intensity = 1.0 * f; gl.halo.material.opacity = 0.75 * f; });
    controls.update(); renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);
  window.Cake3D = {
    ready: true,
    snapshot: () => {
      renderer.render(scene, camera);
      const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height;
      const x = c.getContext("2d");
      const gr = x.createRadialGradient(c.width / 2, c.height * 0.4, 0, c.width / 2, c.height / 2, c.width * 0.7);
      gr.addColorStop(0, "#3a2216"); gr.addColorStop(1, "#1e110b");
      x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height); x.drawImage(canvas, 0, 0);
      x.fillStyle = "#f0c97a"; x.font = `${c.width * 0.045}px 'Great Vibes', cursive`; x.textAlign = "center";
      x.fillText("Heavora's Cravings", c.width / 2, c.height * 0.95);
      return c.toDataURL("image/png");
    },
  };
  document.getElementById("mode-badge").textContent = "3D · drag to rotate";
  window.dispatchEvent(new Event("cake:3d-ready"));
}
