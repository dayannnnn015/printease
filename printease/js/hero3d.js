/* PrintEase interactive 3D hero (Three.js r128).
   A printer prints a new design every few seconds while finished products float around it.
   Move the cursor over the scene to look around. If Three.js or WebGL is unavailable,
   the SVG illustration stays visible instead. */
(function () {
  'use strict';
  const host = document.getElementById('hero3d');
  const fallback = document.getElementById('heroFallback');
  if (!host || !window.THREE) return;
  const T = window.THREE;

  let renderer;
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return; }
  if (!renderer.getContext()) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = window.matchMedia('(max-width: 600px)').matches;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2));
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);
  host.hidden = false;
  if (fallback) fallback.setAttribute('hidden', '');
  const hint = document.getElementById('heroHint');
  if (hint && window.matchMedia('(hover: hover)').matches) hint.hidden = false;
  host.closest('.hero-art')?.classList.add('is-3d');

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 3.4, 10.5);
  camera.lookAt(0, 0.5, 0);

  /* ---------- Lights */
  scene.add(new T.HemisphereLight(0xffffff, 0x0a3c4d, 0.6));
  scene.add(new T.AmbientLight(0xffffff, 0.15));
  const sun = new T.DirectionalLight(0xffffff, 1.05);
  sun.position.set(4, 9, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
  sun.shadow.radius = 4;
  scene.add(sun);
  const rim = new T.PointLight(0xff8440, 0.9, 18);
  rim.position.set(-5, 3, -3);
  scene.add(rim);
  const fill = new T.PointLight(0x7cc8dc, 0.5, 18);
  fill.position.set(5, 1, 4);
  scene.add(fill);

  /* ---------- Ground shadow */
  const ground = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: 0.28 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -1.05;
  ground.receiveShadow = true;
  scene.add(ground);

  /* ---------- Helpers */
  const lin = (hex) => new T.Color(hex).convertSRGBToLinear();
  const mat = (color, o = {}) => {
    if (o.emissive !== undefined) o.emissive = lin(o.emissive);
    return new T.MeshStandardMaterial(Object.assign({ roughness: 0.5, metalness: 0.05 }, o, { color: lin(color) }));
  };
  const ORANGE = 0xf26a1b, INK = 0x1c2428, PAPER = 0xffffff, TEAL = 0x0d4a5e, C = 0x00a3e0, M = 0xe6007e, Y = 0xffd200;

  function rbox(w, h, d, r, material) {
    const s = new T.Shape(), x = -w / 2 + r, y = -h / 2 + r, iw = w - 2 * r, ih = h - 2 * r, q = r * 0.6;
    s.moveTo(x, y - 0);
    s.lineTo(x + iw, y); s.quadraticCurveTo(x + iw + q, y, x + iw + q, y + q);
    s.lineTo(x + iw + q, y + ih - q); s.quadraticCurveTo(x + iw + q, y + ih, x + iw, y + ih);
    s.lineTo(x, y + ih); s.quadraticCurveTo(x - q, y + ih, x - q, y + ih - q);
    s.lineTo(x - q, y + q); s.quadraticCurveTo(x - q, y, x, y);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.01, d - r * 0.8), bevelEnabled: true, bevelThickness: r * 0.4, bevelSize: r * 0.4, bevelSegments: 4, curveSegments: 10 });
    g.center();
    const m = new T.Mesh(g, material);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  function box(w, h, d, material) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), material);
    m.castShadow = m.receiveShadow = true;
    return m;
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c);
    t.encoding = T.sRGBEncoding;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 1;
    return t;
  }
  const font = (wt, px) => `${wt} ${px}px Poppins, Inter, Arial, sans-serif`;
  function lines(g, x, y, w, n, gap, col) { g.fillStyle = col || '#c4cdd1'; for (let i = 0; i < n; i++) g.fillRect(x, y + i * gap, w * (i % 3 === 2 ? 0.7 : 1), gap * 0.42); }

  /* ---------- Printed designs (cycle on the sheet) */
  const designs = [
    canvasTex(512, 700, (g, w, h) => { // event flyer
      g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#F26A1B'; g.fillRect(30, 30, w - 60, 360);
      g.fillStyle = '#FFD200'; g.beginPath(); g.arc(370, 140, 64, 0, 7); g.fill();
      g.fillStyle = '#0D4A5E'; g.beginPath(); g.moveTo(30, 390); g.lineTo(170, 220); g.lineTo(270, 320); g.lineTo(340, 260); g.lineTo(w - 30, 390); g.fill();
      g.fillStyle = '#1C2428'; g.font = font(700, 54); g.fillText('GRAND', 40, 470); g.fillText('OPENING', 40, 530);
      lines(g, 40, 565, 420, 3, 26);
      g.fillStyle = '#E6007E'; g.beginPath(); g.roundRect ? g.roundRect(40, 630, 200, 44, 22) : g.rect(40, 630, 200, 44); g.fill();
      g.fillStyle = '#fff'; g.font = font(600, 24); g.fillText('Visit us', 82, 660);
    }),
    canvasTex(512, 700, (g, w, h) => { // sale poster
      g.fillStyle = '#0D4A5E'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#00A3E0'; g.beginPath(); g.arc(420, 120, 160, 0, 7); g.fill();
      g.fillStyle = '#FFD200'; g.font = font(700, 150); g.fillText('50%', 40, 330);
      g.fillStyle = '#fff'; g.font = font(700, 80); g.fillText('SALE', 44, 430);
      lines(g, 44, 480, 400, 4, 30, 'rgba(255,255,255,.55)');
      g.fillStyle = '#F26A1B'; g.fillRect(44, 620, 424, 40);
    }),
    canvasTex(512, 700, (g, w, h) => { // certificate
      g.fillStyle = '#FFF8E6'; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#D9A400'; g.lineWidth = 10; g.strokeRect(26, 26, w - 52, h - 52);
      g.lineWidth = 3; g.strokeRect(46, 46, w - 92, h - 92);
      g.fillStyle = '#1C2428'; g.font = font(700, 46); g.textAlign = 'center'; g.fillText('CERTIFICATE', w / 2, 170);
      g.font = font(500, 24); g.fillText('of recognition', w / 2, 210);
      g.fillStyle = '#0D4A5E'; g.font = font(600, 40); g.fillText('Juan dela Cruz', w / 2, 330);
      g.textAlign = 'left'; lines(g, 90, 380, 332, 3, 28);
      g.fillStyle = '#F26A1B'; g.beginPath(); g.arc(w / 2, 570, 56, 0, 7); g.fill();
      g.fillStyle = '#FFD200'; g.beginPath(); g.arc(w / 2, 570, 34, 0, 7); g.fill();
    })
  ];
  const cardTex = canvasTex(512, 300, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#F26A1B'; g.fillRect(0, 0, 22, h);
    g.fillStyle = '#1C2428'; g.font = font(700, 44); g.fillText('Print', 60, 110);
    g.fillStyle = '#F26A1B'; g.fillText('Ease', 166, 110);
    lines(g, 60, 150, 300, 3, 34);
    g.fillStyle = '#0D4A5E'; g.fillRect(410, 190, 70, 70);
  });
  const bookTex = canvasTex(400, 520, (g, w, h) => {
    g.fillStyle = '#0D4A5E'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#FFD200'; g.font = font(700, 40); g.fillText('THESIS', 40, 120);
    g.fillRect(40, 150, 240, 8); g.fillRect(40, 175, 180, 8);
    g.strokeStyle = '#FFD200'; g.lineWidth = 6; g.beginPath(); g.arc(w / 2, 380, 60, 0, 7); g.stroke();
  });

  /* ---------- Printer */
  const printer = new T.Group();
  const body = rbox(3.6, 1.35, 2.4, 0.28, mat(ORANGE, { roughness: 0.42 }));
  printer.add(body);
  const lid = rbox(3.1, 0.22, 2.0, 0.1, mat(INK, { roughness: 0.6 }));
  lid.position.set(0, 0.74, -0.05);
  printer.add(lid);
  // input paper stack tilted at the back
  const inTray = new T.Group();
  const trayBack = box(2.3, 0.06, 1.7, mat(0xdfe6e9));
  inTray.add(trayBack);
  for (let i = 0; i < 6; i++) { const s = box(2.0, 0.025, 1.5, mat(PAPER, { roughness: 0.9 })); s.position.y = 0.05 + i * 0.03; inTray.add(s); }
  inTray.position.set(0, 1.25, -0.95);
  inTray.rotation.x = -0.95;
  printer.add(inTray);
  // front slot and output tray
  const slot = box(2.7, 0.14, 0.2, mat(INK, { roughness: 0.8 }));
  slot.position.set(0, -0.12, 1.16);
  printer.add(slot);
  const outTray = box(2.5, 0.06, 1.6, mat(0xdfe6e9));
  outTray.position.set(0, -0.5, 1.75);
  outTray.rotation.x = 0.06;
  printer.add(outTray);
  // control panel
  const panel = rbox(0.95, 0.12, 0.55, 0.05, mat(INK));
  panel.position.set(1.15, 0.9, 0.55);
  panel.rotation.x = 0.35;
  printer.add(panel);
  const screen = box(0.42, 0.02, 0.26, mat(0x7cc8dc, { emissive: 0x2aa6c8, emissiveIntensity: 0.9 }));
  screen.position.set(1.0, 0.97, 0.56); screen.rotation.x = 0.35;
  printer.add(screen);
  [C, M, Y].forEach((col, i) => {
    const b = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.05, 16), mat(col, { emissive: col, emissiveIntensity: 0.35 }));
    b.position.set(1.33 + (i % 2) * 0.13, 0.98 - (i > 1 ? 0.06 : 0), 0.5 + (i > 1 ? 0.15 : 0));
    b.rotation.x = 0.35;
    printer.add(b);
  });
  // status light
  const led = new T.Mesh(new T.SphereGeometry(0.06, 16, 16), mat(0x5bd08f, { emissive: 0x5bd08f, emissiveIntensity: 1.2 }));
  led.position.set(-1.45, 0.42, 1.18);
  printer.add(led);
  // feet
  [[-1.5, -1.2], [1.5, -1.2], [-1.5, 1.0], [1.5, 1.0]].forEach(([x, z]) => { const f = box(0.3, 0.08, 0.3, mat(INK)); f.position.set(x, -0.72, z); printer.add(f); });
  // logo plate on the front
  const plate = new T.Mesh(new T.PlaneGeometry(1.2, 0.32), new T.MeshBasicMaterial({
    map: canvasTex(384, 100, (g, w, h) => { g.fillStyle = '#1C2428'; g.font = font(700, 58); g.fillText('Print', 18, 72); g.fillStyle = '#fff'; g.fillText('Ease', 168, 72); }),
    transparent: true
  }));
  plate.position.set(-0.75, 0.3, 1.215);
  printer.add(plate);

  // printed sheet
  const sheetMat = new T.MeshStandardMaterial({ map: designs[0], roughness: 0.85, side: T.DoubleSide, transparent: true });
  const sheet = new T.Mesh(new T.PlaneGeometry(1.75, 2.4), sheetMat);
  sheet.castShadow = true;
  sheet.rotation.x = -Math.PI / 2 + 0.06;
  printer.add(sheet);
  // already printed stack in the out tray
  const outStack = new T.Group();
  for (let i = 0; i < 3; i++) { const s = box(1.75, 0.02, 2.4, mat(PAPER, { roughness: 0.9 })); s.position.y = i * 0.025; outStack.add(s); }
  outStack.position.set(0, -0.45, 2.0);
  outStack.rotation.x = 0.06;
  outStack.scale.set(1, 1, 0.55);
  printer.add(outStack);

  const world = new T.Group();
  scene.add(world);
  world.add(printer);

  /* ---------- Floating products */
  const floaters = [];
  function float(obj, pos, opt = {}) {
    obj.position.copy(pos);
    obj.userData = Object.assign({ base: pos.clone(), amp: 0.18, speed: 1, spin: 0.25, phase: Math.random() * 6 }, opt);
    world.add(obj); floaters.push(obj);
    return obj;
  }
  // business cards
  const cardMats = [mat(PAPER), mat(PAPER), new T.MeshStandardMaterial({ map: cardTex, roughness: 0.6 }), mat(INK), mat(PAPER), mat(PAPER)];
  const cards = new T.Group();
  const c1 = box(1.3, 0.03, 0.76, cardMats); cards.add(c1);
  const c2 = box(1.3, 0.03, 0.76, [mat(ORANGE), mat(ORANGE), mat(ORANGE), mat(ORANGE), mat(ORANGE), mat(ORANGE)]);
  c2.position.set(0.12, -0.08, 0.1); c2.rotation.y = 0.25; cards.add(c2);
  cards.rotation.set(0.9, -0.4, 0.2);
  float(cards, new T.Vector3(2.75, 2.0, 0.4), { spin: 0.35 });
  // sticker
  const sticker = new T.Group();
  const sBase = new T.Mesh(new T.CylinderGeometry(0.55, 0.55, 0.04, 48), mat(PAPER)); sBase.castShadow = true; sticker.add(sBase);
  const sTop = new T.Mesh(new T.CylinderGeometry(0.45, 0.45, 0.05, 48), mat(M, { roughness: 0.35 })); sTop.position.y = 0.01; sticker.add(sTop);
  const tick = new T.Mesh(new T.TorusGeometry(0.18, 0.05, 8, 24, Math.PI), mat(PAPER)); tick.rotation.x = -Math.PI / 2; tick.position.y = 0.05; sticker.add(tick);
  sticker.rotation.set(1.25, 0, 0.3);
  float(sticker, new T.Vector3(-2.9, 2.2, 0.2), { spin: 0.6, amp: 0.22 });
  // tarpaulin roll
  const roll = new T.Group();
  const cyl = new T.Mesh(new T.CylinderGeometry(0.22, 0.22, 1.9, 32), mat(PAPER, { roughness: 0.7 })); cyl.castShadow = true; roll.add(cyl);
  const band = new T.Mesh(new T.CylinderGeometry(0.225, 0.225, 0.5, 32), mat(ORANGE)); roll.add(band);
  roll.rotation.set(0.2, 0, 1.25);
  float(roll, new T.Vector3(-2.7, 0.0, 1.5), { spin: 0.18, amp: 0.12 });
  // thesis book
  const book = box(1.0, 0.2, 1.3, [mat(0xf4f1ea), mat(0x0a3c4d), new T.MeshStandardMaterial({ map: bookTex, roughness: 0.55 }), mat(0x0a3c4d), mat(0xf4f1ea), mat(0xf4f1ea)]);
  book.rotation.set(0.75, 0.5, -0.15);
  float(book, new T.Vector3(2.6, -0.2, 1.8), { spin: 0.22, amp: 0.14 });
  // CMYK ink drops
  [[C, -1.9, 2.9, -1.2], [M, -0.6, 3.3, -1.6], [Y, 0.8, 3.1, -1.4], [INK, 2.0, 2.8, -1.1]].forEach(([col, x, y, z], i) => {
    const drop = new T.Group();
    const sph = new T.Mesh(new T.SphereGeometry(0.2, 24, 24), mat(col, { roughness: 0.15, metalness: 0.1 }));
    const cone = new T.Mesh(new T.ConeGeometry(0.17, 0.3, 24), mat(col, { roughness: 0.15, metalness: 0.1 }));
    cone.position.y = 0.22; sph.castShadow = cone.castShadow = true;
    drop.add(sph, cone);
    float(drop, new T.Vector3(x, y, z), { amp: 0.15, speed: 1.3, spin: 0.5, phase: i * 1.4 });
  });
  if (small) floaters.forEach(f => { f.userData.base.x *= 0.82; });

  /* ---------- Sizing */
  function resize() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.z = w / h < 1.1 ? 14 : 11.5;
    camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize);
  ro.observe(host);
  resize();

  /* ---------- Interaction: look around with the cursor (or drag on touch) */
  let tx = 0, ty = 0, cx = 0, cy = 0;
  host.addEventListener('pointermove', e => {
    const r = host.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
    ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  host.addEventListener('pointerleave', () => { tx = 0; ty = 0; });

  /* ---------- Animation */
  let visible = true, design = 0;
  const io = new IntersectionObserver(es => { visible = es[0].isIntersecting; });
  io.observe(host);
  const clock = new T.Clock();
  const CYCLE = 5.2;
  function sheetAt(p) {
    // p in [0,1): 0 to .5 feeds out, .5 to .7 rests, .7 to 1 lifts away and fades
    const inZ = 0.15, outZ = 1.95;
    if (p < 0.5) {
      const k = p / 0.5;
      sheet.position.set(0, -0.18 - k * 0.22, inZ + (outZ - inZ) * (1 - Math.pow(1 - k, 2)));
      sheet.rotation.set(-Math.PI / 2 + 0.06, 0, 0);
      sheetMat.opacity = 1;
    } else if (p < 0.7) {
      sheet.position.set(0, -0.4, outZ);
      sheetMat.opacity = 1;
    } else {
      const k = (p - 0.7) / 0.3, e = k * k * (3 - 2 * k);
      sheet.position.set(-e * 0.6, -0.4 + e * 2.7, outZ + e * 1.2);
      sheet.rotation.set(-Math.PI / 2 + 0.06 + e * 1.25, e * 0.5, e * 0.25);
      sheetMat.opacity = 1 - Math.max(0, (k - 0.6) / 0.4);
    }
  }
  function frame() {
    requestAnimationFrame(frame);
    if (!visible || document.hidden || host.offsetParent === null) return;
    const t = reduce ? 1.6 : clock.getElapsedTime();
    const p = (t % CYCLE) / CYCLE;
    const cyc = Math.floor(t / CYCLE) % designs.length;
    if (cyc !== design) { design = cyc; sheetMat.map = designs[design]; sheetMat.needsUpdate = true; }
    sheetAt(reduce ? 0.6 : p);
    // printer vibrates gently while feeding
    printer.position.y = !reduce && p < 0.5 ? Math.sin(t * 60) * 0.008 : 0;
    led.material.emissiveIntensity = p < 0.5 ? 0.6 + Math.abs(Math.sin(t * 8)) : 1.2;
    floaters.forEach(f => {
      const u = f.userData;
      f.position.y = u.base.y + Math.sin(t * u.speed + u.phase) * u.amp;
      f.rotation.y += reduce ? 0 : 0.004 * u.spin * 4;
    });
    cx += (tx - cx) * 0.06; cy += (ty - cy) * 0.06;
    const sway = reduce ? 0 : Math.sin(t * 0.35) * 0.18;
    world.rotation.y = -0.35 + sway + cx * 0.45;
    camera.position.y = 3.4 + cy * 0.9;
    camera.lookAt(0, 0.5, 0);
    renderer.render(scene, camera);
  }
  frame();
})();
