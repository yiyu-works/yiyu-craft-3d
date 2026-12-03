// 13-Page 3D Pop-Up Storybook Engine for《孟母三迁》
// - Opens directly to spread interior (no closed cover)
// - Lazy-builds & caches each of the 13 pages on demand for instant startup on mobile & desktop
// - Real 3D flexible curved double-sided turning sheet + fold-flat / spring-pop diorama choreography
// - Smooth day -> warm -> morning -> twilight lighting transitions across chapters
// - Full responsive camera & touch gesture support (desktop, mobile portrait, mobile landscape)
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { paperTextures } from 'papercraft/lib/paperkit-3d.js';
import { PaperSound } from 'papercraft/lib/paper-sound.js';
import {
  createSpread1GroundCanvas,
  createSpread2GroundCanvas,
  createSpread3GroundCanvas,
  createSpread4GroundCanvas,
  createDeskWoodCanvas,
} from './paints-craft.js';
import { preloadAllSprites } from './sprite-card.js';
import { buildPageScene } from './page-builders.js';
import { BOOK_PAGES } from './story-data.js';

const BOOK_W = 22.8;
const BOOK_D = 14.8;
const HALF_W = BOOK_W * 0.5;
const PAGE_STACK_H = 0.68;

const LIGHTING_PRESETS = {
  day: {
    bg: '#4b3322', fog: '#4b3322',
    hemiSky: '#fff7e6', hemiGround: '#7a593a', hemiInt: 0.88,
    sunColor: '#fff0d2', sunInt: 1.95,
    fillColor: '#dbeaff', fillInt: 0.56,
    rimColor: '#ffda9e', rimInt: 0.62,
    lanternInt: 0.0,
  },
  warm: {
    bg: '#523421', fog: '#523421',
    hemiSky: '#fff1d4', hemiGround: '#825838', hemiInt: 0.90,
    sunColor: '#ffe4b5', sunInt: 2.02,
    fillColor: '#ffe6cc', fillInt: 0.52,
    rimColor: '#ffcb82', rimInt: 0.68,
    lanternInt: 0.0,
  },
  morning: {
    bg: '#44352a', fog: '#44352a',
    hemiSky: '#fff7f0', hemiGround: '#766048', hemiInt: 0.92,
    sunColor: '#fff5e0', sunInt: 1.98,
    fillColor: '#e2ecff', fillInt: 0.62,
    rimColor: '#ffd9b8', rimInt: 0.62,
    lanternInt: 0.0,
  },
  twilight: {
    bg: '#23202a', fog: '#23202a',
    hemiSky: '#8fa4cc', hemiGround: '#4a382c', hemiInt: 0.72,
    sunColor: '#ffd596', sunInt: 1.48,
    fillColor: '#9ab6e0', fillInt: 0.58,
    rimColor: '#ffbf66', rimInt: 0.85,
    lanternInt: 1.85,
  },
};

function makeHalfTexture(fullCanvas, side) {
  const half = document.createElement('canvas');
  half.width = fullCanvas.width / 2;
  half.height = fullCanvas.height;
  const ctx = half.getContext('2d');
  const sx = side === 'left' ? 0 : fullCanvas.width / 2;
  ctx.drawImage(fullCanvas, sx, 0, half.width, half.height, 0, 0, half.width, half.height);
  const tex = new THREE.CanvasTexture(half);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeFlexPageGeo() {
  const geo = new THREE.PlaneGeometry(HALF_W, BOOK_D, 28, 8);
  geo.rotateX(-Math.PI / 2);
  geo.translate(HALF_W * 0.5, 0, 0);
  geo.userData.basePos = Float32Array.from(geo.attributes.position.array);
  return geo;
}

function deformFlexPage(geo, turnT, dir = 1) {
  const pos = geo.attributes.position;
  const base = geo.userData.basePos;
  const archAmp = Math.sin(turnT * Math.PI) * 1.45;
  const angle = dir === 1 ? turnT * Math.PI : (1 - turnT) * Math.PI;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);

  for (let i = 0; i < pos.count; i++) {
    const bx = base[i * 3];
    const bz = base[i * 3 + 2];
    const u = bx / HALF_W;
    const localY = Math.sin(u * Math.PI) * archAmp + u * u * Math.sin(turnT * Math.PI) * 0.38;
    const rx = bx * cosA - localY * sinA;
    const ry = bx * sinA + localY * cosA;
    pos.setXYZ(i, rx, ry + 0.045, bz);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
}

export async function createPopUpBook({ container, onPageChange, onTurnState }) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.07;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(LIGHTING_PRESETS.day.bg);
  scene.fog = new THREE.FogExp2(LIGHTING_PRESETS.day.fog, 0.0082);

  const camera = new THREE.PerspectiveCamera(34, container.clientWidth / container.clientHeight, 0.2, 160);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.minPolarAngle = 0.34;
  controls.maxPolarAngle = Math.PI * 0.455;
  controls.minAzimuthAngle = -Math.PI * 0.38;
  controls.maxAzimuthAngle = Math.PI * 0.38;
  controls.enablePan = false;
  controls.rotateSpeed = 0.72;

  function getLayoutPose() {
    const w = container.clientWidth;
    const h = container.clientHeight;
    const aspect = w / Math.max(1, h);
    if (aspect < 0.85) {
      const dist = THREE.MathUtils.clamp(38.5 / Math.max(0.45, aspect), 44, 68);
      return { fov: 44, pos: [0, dist * 0.62, dist * 0.78], target: [0, -3.4, 3.6], minDist: 24, maxDist: 78 };
    }
    if (aspect < 1.25) {
      return { fov: 39, pos: [0, 21.5, 29.0], target: [0, -0.4, 1.4], minDist: 20, maxDist: 56 };
    }
    if (h < 500) {
      return { fov: 36, pos: [0, 17.5, 24.5], target: [0, 0.4, 0.5], minDist: 16, maxDist: 44 };
    }
    return { fov: 34, pos: [0, 18.8, 25.5], target: [0, 0.6, 0.8], minDist: 17, maxDist: 44 };
  }

  function applyResponsiveCamera() {
    const pose = getLayoutPose();
    camera.fov = pose.fov;
    camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
    camera.updateProjectionMatrix();
    camera.position.set(...pose.pos);
    controls.target.set(...pose.target);
    controls.minDistance = pose.minDist;
    controls.maxDistance = pose.maxDist;
    controls.update();
  }
  applyResponsiveCamera();

  // Dynamic chapter-aware studio lighting
  const hemi = new THREE.HemisphereLight('#fff7e6', '#7a593a', 0.88);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#fff0d2', 1.95);
  sun.position.set(16, 28, 17);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -16; sun.shadow.camera.right = 16;
  sun.shadow.camera.top = 14; sun.shadow.camera.bottom = -14;
  sun.shadow.camera.near = 6; sun.shadow.camera.far = 64;
  sun.shadow.bias = -0.00045;
  sun.shadow.normalBias = 0.025;
  scene.add(sun);

  const fill = new THREE.DirectionalLight('#dbeaff', 0.56);
  fill.position.set(-16, 14, -10);
  scene.add(fill);

  const rim = new THREE.DirectionalLight('#ffda9e', 0.62);
  rim.position.set(-4, 10, -20);
  scene.add(rim);

  // Warm academy lantern point light (smoothly fades in on twilight Pages 12-13)
  const lanternL = new THREE.PointLight('#ffbc5a', 0, 16, 1.5);
  lanternL.position.set(-4.2, 3.2, -0.4);
  scene.add(lanternL);
  const lanternR = new THREE.PointLight('#ffd67a', 0, 14, 1.6);
  lanternR.position.set(5.1, 3.4, 0.8);
  scene.add(lanternR);

  // Preload 38 sprites + generate 4 chapter ground canvases
  const paper = paperTextures(renderer, { seed: 73 });
  await preloadAllSprites();

  const deskTex = new THREE.CanvasTexture(createDeskWoodCanvas(1024, 1024));
  deskTex.colorSpace = THREE.SRGBColorSpace;
  deskTex.wrapS = deskTex.wrapT = THREE.RepeatWrapping;
  deskTex.repeat.set(2.4, 2.4);
  const desk = new THREE.Mesh(
    new THREE.PlaneGeometry(110, 86),
    new THREE.MeshStandardMaterial({ map: deskTex, roughness: 0.78, metalness: 0.04 })
  );
  desk.rotation.x = -Math.PI / 2;
  desk.position.y = -PAGE_STACK_H - 0.16;
  desk.receiveShadow = true;
  scene.add(desk);

  const bookRoot = new THREE.Group();
  scene.add(bookRoot);

  // Open-book linen cover slab underneath the paper block (no closed cover state)
  const coverMat = new THREE.MeshStandardMaterial({ color: '#422719', roughness: 0.88, normalMap: paper.normalMap, normalScale: new THREE.Vector2(0.3, 0.3) });
  const coverSlab = new THREE.Mesh(new THREE.BoxGeometry(BOOK_W + 0.9, 0.18, BOOK_D + 0.85), coverMat);
  coverSlab.position.y = -PAGE_STACK_H - 0.07;
  coverSlab.castShadow = true; coverSlab.receiveShadow = true;
  bookRoot.add(coverSlab);

  const trimMat = new THREE.MeshStandardMaterial({ color: '#c49b52', roughness: 0.55, metalness: 0.25 });
  const spineBar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.20, BOOK_D + 0.86), trimMat);
  spineBar.position.y = -PAGE_STACK_H - 0.07;
  bookRoot.add(spineBar);

  // Thick layered ivory paper block with horizontal page-stack edge lines
  const edgeCanvas = document.createElement('canvas');
  edgeCanvas.width = 64; edgeCanvas.height = 128;
  const eg = edgeCanvas.getContext('2d');
  eg.fillStyle = '#ede2ca'; eg.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 128; y += 5) {
    eg.fillStyle = y % 10 === 0 ? 'rgba(90,62,36,0.28)' : 'rgba(255,250,238,0.45)';
    eg.fillRect(0, y, 64, 2);
  }
  const edgeTex = new THREE.CanvasTexture(edgeCanvas);
  edgeTex.colorSpace = THREE.SRGBColorSpace;
  edgeTex.wrapS = edgeTex.wrapT = THREE.RepeatWrapping;
  edgeTex.repeat.set(8, 1);
  const stackEdgeMat = new THREE.MeshStandardMaterial({ map: edgeTex, roughness: 0.92 });
  const stackTopMat = new THREE.MeshStandardMaterial({ color: '#efe5ce', roughness: 0.94 });
  const pageBlock = new THREE.Mesh(
    new THREE.BoxGeometry(BOOK_W, PAGE_STACK_H, BOOK_D),
    [stackEdgeMat, stackEdgeMat, stackTopMat, stackEdgeMat, stackEdgeMat, stackEdgeMat]
  );
  pageBlock.position.y = -PAGE_STACK_H * 0.5;
  pageBlock.castShadow = true; pageBlock.receiveShadow = true;
  bookRoot.add(pageBlock);

  // Build 4 chapter ground texture pairs (left & right halves)
  const groundCanvases = [
    createSpread1GroundCanvas(2048, 1360),
    createSpread2GroundCanvas(2048, 1360),
    createSpread3GroundCanvas(2048, 1360),
    createSpread4GroundCanvas(2048, 1360),
  ];
  const groundHalves = groundCanvases.map((c) => ({
    left: makeHalfTexture(c, 'left'),
    right: makeHalfTexture(c, 'right'),
  }));

  const leftMat = new THREE.MeshStandardMaterial({ map: groundHalves[0].left, normalMap: paper.normalMap, normalScale: new THREE.Vector2(0.18, 0.18), roughness: 0.90 });
  const rightMat = new THREE.MeshStandardMaterial({ map: groundHalves[0].right, normalMap: paper.normalMap, normalScale: new THREE.Vector2(0.18, 0.18), roughness: 0.90 });

  const leftPageGeo = new THREE.PlaneGeometry(HALF_W, BOOK_D);
  leftPageGeo.rotateX(-Math.PI / 2);
  const leftPageMesh = new THREE.Mesh(leftPageGeo, leftMat);
  leftPageMesh.position.set(-HALF_W * 0.5, 0.008, 0);
  leftPageMesh.receiveShadow = true;
  bookRoot.add(leftPageMesh);

  const rightPageGeo = new THREE.PlaneGeometry(HALF_W, BOOK_D);
  rightPageGeo.rotateX(-Math.PI / 2);
  const rightPageMesh = new THREE.Mesh(rightPageGeo, rightMat);
  rightPageMesh.position.set(HALF_W * 0.5, 0.008, 0);
  rightPageMesh.receiveShadow = true;
  bookRoot.add(rightPageMesh);

  // Double-sided flexible 3D turning leaf
  const flexGeo = makeFlexPageGeo();
  const flexFrontMat = new THREE.MeshStandardMaterial({ map: groundHalves[0].right, normalMap: paper.normalMap, normalScale: new THREE.Vector2(0.22, 0.22), roughness: 0.90, side: THREE.FrontSide });
  const flexBackMat = new THREE.MeshStandardMaterial({ map: groundHalves[0].left, normalMap: paper.normalMap, normalScale: new THREE.Vector2(0.22, 0.22), roughness: 0.90, side: THREE.BackSide });
  const flexLeafGroup = new THREE.Group();
  const flexFront = new THREE.Mesh(flexGeo, flexFrontMat);
  const flexBack = new THREE.Mesh(flexGeo, flexBackMat);
  flexFront.castShadow = true; flexFront.receiveShadow = true;
  flexBack.castShadow = true; flexBack.receiveShadow = true;
  flexLeafGroup.add(flexFront, flexBack);
  flexLeafGroup.visible = false;
  bookRoot.add(flexLeafGroup);

  // Lazy-build & cache 13 page scenes on demand
  const pageCache = new Map();
  function ensurePageBuilt(idx) {
    if (pageCache.has(idx)) return pageCache.get(idx);
    const built = buildPageScene(idx + 1, { paper });
    built.root.visible = false;
    built.setProgress(0);
    bookRoot.add(built.root);
    pageCache.set(idx, built);
    return built;
  }

  // Build Page 1 immediately; warm-cache Page 2 in idle background
  let currentIdx = 0;
  let currentLightingKey = BOOK_PAGES[0].lighting;
  let targetLightingKey = currentLightingKey;
  let lightBlend = 1;

  const firstPage = ensurePageBuilt(0);
  firstPage.root.visible = true;
  firstPage.setProgress(1);
  setTimeout(() => ensurePageBuilt(1), 600);

  let sound = null;
  function playRustle() {
    try {
      if (!sound) sound = new PaperSound();
      if (typeof sound.rustle === 'function') sound.rustle(0.55);
      else if (typeof sound.fold === 'function') sound.fold(0.5);
    } catch (_) {}
  }

  // Smooth lighting interpolation helper (respects active custom color theme override)
  let activeThemeOverride = null;
  const tmpColorA = new THREE.Color();
  const tmpColorB = new THREE.Color();
  function lerpLighting(fromKey, toKey, t) {
    if (activeThemeOverride) return;
    const a = LIGHTING_PRESETS[fromKey] || LIGHTING_PRESETS.day;
    const b = LIGHTING_PRESETS[toKey] || LIGHTING_PRESETS.day;
    scene.background.copy(tmpColorA.set(a.bg)).lerp(tmpColorB.set(b.bg), t);
    scene.fog.color.copy(scene.background);
    hemi.color.copy(tmpColorA.set(a.hemiSky)).lerp(tmpColorB.set(b.hemiSky), t);
    hemi.groundColor.copy(tmpColorA.set(a.hemiGround)).lerp(tmpColorB.set(b.hemiGround), t);
    hemi.intensity = THREE.MathUtils.lerp(a.hemiInt, b.hemiInt, t);
    sun.color.copy(tmpColorA.set(a.sunColor)).lerp(tmpColorB.set(b.sunColor), t);
    sun.intensity = THREE.MathUtils.lerp(a.sunInt, b.sunInt, t);
    fill.color.copy(tmpColorA.set(a.fillColor)).lerp(tmpColorB.set(b.fillColor), t);
    fill.intensity = THREE.MathUtils.lerp(a.fillInt, b.fillInt, t);
    rim.color.copy(tmpColorA.set(a.rimColor)).lerp(tmpColorB.set(b.rimColor), t);
    rim.intensity = THREE.MathUtils.lerp(a.rimInt, b.rimInt, t);
    const lInt = THREE.MathUtils.lerp(a.lanternInt, b.lanternInt, t);
    lanternL.intensity = lInt;
    lanternR.intensity = lInt * 0.9;
  }

  let turnAnim = null;
  let activePara = -1;
  const clock = new THREE.Clock();
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();

  function playPokeSound() {
    try {
      if (!sound) sound = new PaperSound();
      if (typeof sound.pop === 'function') sound.pop(0.65);
      else if (typeof sound.fold === 'function') sound.fold(0.35);
      else if (typeof sound.rustle === 'function') sound.rustle(0.35);
    } catch (_) {}
  }

  function setActiveParagraph(idx) {
    activePara = typeof idx === 'number' ? idx : -1;
  }

  // Click / tap any character or featured prop on the open pop-up stage to make it jump & sparkle!
  let ptrDown = null;
  const stageDom = renderer.domElement;
  stageDom.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    ptrDown = { x: e.clientX, y: e.clientY, time: performance.now() };
  });
  stageDom.addEventListener('pointerup', (e) => {
    if (!ptrDown || turnAnim) { ptrDown = null; return; }
    const dx = e.clientX - ptrDown.x;
    const dy = e.clientY - ptrDown.y;
    const dt = performance.now() - ptrDown.time;
    ptrDown = null;
    if (dt > 320 || Math.hypot(dx, dy) > 9) return;

    const active = pageCache.get(currentIdx);
    if (!active || !active.actors?.length) return;
    const rect = stageDom.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const meshes = [];
    for (const a of active.actors) {
      a.card.traverse((o) => { if (o.isMesh) meshes.push(o); });
    }
    const hits = raycaster.intersectObjects(meshes, false);
    if (hits.length > 0 && hits[0].object.userData.actor) {
      hits[0].object.userData.actor.poke(clock.elapsedTime);
      playPokeSound();
    }
  });

  // Hover cursor feedback on desktop when pointing at interactive characters
  stageDom.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || turnAnim) return;
    const active = pageCache.get(currentIdx);
    if (!active || !active.actors?.length) return;
    const rect = stageDom.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);
    const meshes = [];
    for (const a of active.actors) {
      a.card.traverse((o) => { if (o.isMesh) meshes.push(o); });
    }
    const hits = raycaster.intersectObjects(meshes, false);
    stageDom.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
  });

  function setPageImmediate(idx) {
    const clamped = Math.max(0, Math.min(BOOK_PAGES.length - 1, idx));
    turnAnim = null;
    flexLeafGroup.visible = false;
    for (const [k, sc] of pageCache.entries()) {
      sc.root.visible = k === clamped;
      sc.setProgress(k === clamped ? 1 : 0);
    }
    const sc = ensurePageBuilt(clamped);
    sc.root.visible = true;
    sc.setProgress(1);
    const gId = BOOK_PAGES[clamped].groundId;
    leftMat.map = groundHalves[gId].left;
    rightMat.map = groundHalves[gId].right;
    leftMat.needsUpdate = rightMat.needsUpdate = true;

    currentIdx = clamped;
    currentLightingKey = targetLightingKey = BOOK_PAGES[clamped].lighting;
    lightBlend = 1;
    lerpLighting(currentLightingKey, targetLightingKey, 1);

    if (clamped + 1 < BOOK_PAGES.length) setTimeout(() => ensurePageBuilt(clamped + 1), 350);
    onPageChange?.(currentIdx);
    onTurnState?.(false);
  }

  function applyTurnPhase(fromIdx, toIdx, dir, rawT) {
    const t = THREE.MathUtils.clamp(rawT, 0, 1);
    const fromPage = ensurePageBuilt(fromIdx);
    const toPage = ensurePageBuilt(toIdx);
    const fromG = BOOK_PAGES[fromIdx].groundId;
    const toG = BOOK_PAGES[toIdx].groundId;

    const foldDown = 1 - THREE.MathUtils.clamp(t / 0.30, 0, 1);
    const pageTurn = THREE.MathUtils.clamp((t - 0.16) / 0.50, 0, 1);
    const popUp = THREE.MathUtils.clamp((t - 0.56) / 0.44, 0, 1);

    const smoothTurn = pageTurn < 0.5
      ? 2 * pageTurn * pageTurn
      : 1 - Math.pow(-2 * pageTurn + 2, 2) / 2;

    fromPage.root.visible = foldDown > 0.01;
    fromPage.setProgress(foldDown);
    toPage.root.visible = popUp > 0.01;
    toPage.setProgress(popUp);
    for (const [k, sc] of pageCache.entries()) {
      if (k !== fromIdx && k !== toIdx) sc.root.visible = false;
    }

    if (pageTurn > 0.001 && pageTurn < 0.999) {
      flexLeafGroup.visible = true;
      if (dir === 1) {
        leftMat.map = groundHalves[fromG].left;
        rightMat.map = groundHalves[toG].right;
        flexFrontMat.map = groundHalves[fromG].right;
        flexBackMat.map = groundHalves[toG].left;
      } else {
        leftMat.map = groundHalves[toG].left;
        rightMat.map = groundHalves[fromG].right;
        flexFrontMat.map = groundHalves[toG].right;
        flexBackMat.map = groundHalves[fromG].left;
      }
      deformFlexPage(flexGeo, smoothTurn, dir);
    } else {
      flexLeafGroup.visible = false;
      if (pageTurn >= 0.999) {
        leftMat.map = groundHalves[toG].left;
        rightMat.map = groundHalves[toG].right;
      } else {
        leftMat.map = groundHalves[fromG].left;
        rightMat.map = groundHalves[fromG].right;
      }
    }
    leftMat.needsUpdate = rightMat.needsUpdate = flexFrontMat.needsUpdate = flexBackMat.needsUpdate = true;
    lerpLighting(BOOK_PAGES[fromIdx].lighting, BOOK_PAGES[toIdx].lighting, t);
  }

  function turnTo(targetIdx) {
    const clamped = Math.max(0, Math.min(BOOK_PAGES.length - 1, targetIdx));
    if (clamped === currentIdx || turnAnim) return false;
    ensurePageBuilt(clamped);
    const dir = clamped > currentIdx ? 1 : -1;
    playRustle();
    turnAnim = {
      fromIdx: currentIdx,
      toIdx: clamped,
      dir,
      elapsed: 0,
      duration: 1.55,
    };
    onTurnState?.(true);
    return true;
  }

  function resetCamera() {
    applyResponsiveCamera();
  }

  // Mobile touch swipe-to-turn (distinguishes crisp horizontal swipe from slow orbit / pinch)
  let touchStart = null;
  let touchMulti = false;
  const domEl = renderer.domElement;
  domEl.addEventListener('touchstart', (e) => {
    if (e.touches.length > 1) { touchMulti = true; touchStart = null; return; }
    touchMulti = false;
    const t = e.touches[0];
    touchStart = { x: t.clientX, y: t.clientY, time: performance.now() };
  }, { passive: true });
  domEl.addEventListener('touchend', (e) => {
    if (!touchStart || touchMulti || e.changedTouches.length !== 1) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.x;
    const dy = t.clientY - touchStart.y;
    const dt = performance.now() - touchStart.time;
    touchStart = null;
    if (dt < 420 && Math.abs(dx) > 62 && Math.abs(dx) > Math.abs(dy) * 1.7) {
      if (dx < 0 && currentIdx < BOOK_PAGES.length - 1) turnTo(currentIdx + 1);
      else if (dx > 0 && currentIdx > 0) turnTo(currentIdx - 1);
    }
  }, { passive: true });

  // Resize listener
  let lastAspectBucket = container.clientWidth < container.clientHeight ? 'p' : 'l';
  window.addEventListener('resize', () => {
    const w = container.clientWidth, h = container.clientHeight;
    if (w <= 0 || h <= 0) return;
    renderer.setSize(w, h);
    const bucket = w < h ? 'p' : 'l';
    if (bucket !== lastAspectBucket) {
      lastAspectBucket = bucket;
      applyResponsiveCamera();
    } else {
      const pose = getLayoutPose();
      camera.fov = pose.fov;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    }
  });

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);
    const elapsed = clock.elapsedTime;

    if (turnAnim) {
      turnAnim.elapsed += dt;
      const t = turnAnim.elapsed / turnAnim.duration;
      applyTurnPhase(turnAnim.fromIdx, turnAnim.toIdx, turnAnim.dir, t);
      if (t >= 1) {
        const dest = turnAnim.toIdx;
        turnAnim = null;
        setPageImmediate(dest);
      }
    } else {
      const active = pageCache.get(currentIdx);
      if (active) active.updateIdle(elapsed, 1, activePara);
    }

    controls.update();
    renderer.render(scene, camera);
  }
  animate();

  // Automation / inspection hook
  window.__BOOK__ = {
    get pageCount() { return BOOK_PAGES.length; },
    get currentIdx() { return currentIdx; },
    setPageImmediate,
    turnTo,
    resetCamera,
    setActiveParagraph,
    pokeActor(idx = 0) {
      const active = pageCache.get(currentIdx);
      if (active?.actors?.[idx]) active.actors[idx].poke(clock.elapsedTime);
    },
    setTurnPhase(fromIdx, toIdx, dir, t) {
      turnAnim = null;
      applyTurnPhase(fromIdx, toIdx, dir, t);
      renderer.render(scene, camera);
    },
    setCamera(pos, target) {
      camera.position.set(...pos);
      controls.target.set(...target);
      controls.update();
      renderer.render(scene, camera);
    },
    renderOnce() {
      controls.update();
      renderer.render(scene, camera);
    },
    renderAtTime(sec, para = -1) {
      activePara = para;
      const active = pageCache.get(currentIdx);
      if (active) active.updateIdle(sec, 1, activePara);
      controls.update();
      renderer.render(scene, camera);
    },
    setCameraFov(fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    },
    applyThemeOverride(cfg) {
      activeThemeOverride = cfg || null;
      if (!cfg) {
        desk.material.color.set('#ffffff');
        renderer.toneMappingExposure = 1.02;
        lerpLighting(BOOK_PAGES[currentIdx].lighting, BOOK_PAGES[currentIdx].lighting, 1);
        renderer.render(scene, camera);
        return;
      }
      if (cfg.bg) {
        scene.background.set(cfg.bg);
        if (scene.fog) scene.fog.color.set(cfg.bg);
      }
      if (cfg.deskTint) desk.material.color.set(cfg.deskTint);
      if (cfg.hemiSky) hemi.color.set(cfg.hemiSky);
      if (cfg.hemiGround) hemi.groundColor.set(cfg.hemiGround);
      if (cfg.hemiInt != null) hemi.intensity = cfg.hemiInt;
      if (cfg.sunColor) sun.color.set(cfg.sunColor);
      if (cfg.sunInt != null) sun.intensity = cfg.sunInt;
      if (cfg.fillColor) fill.color.set(cfg.fillColor);
      if (cfg.fillInt != null) fill.intensity = cfg.fillInt;
      if (cfg.rimColor) rim.color.set(cfg.rimColor);
      if (cfg.rimInt != null) rim.intensity = cfg.rimInt;
      if (cfg.lanternInt != null) {
        lanternL.intensity = cfg.lanternInt;
        lanternR.intensity = cfg.lanternInt * 0.9;
      }
      if (cfg.lanternColor) {
        lanternL.color.set(cfg.lanternColor);
        lanternR.color.set(cfg.lanternColor);
      }
      if (cfg.exposure != null) renderer.toneMappingExposure = cfg.exposure;
      renderer.render(scene, camera);
    },
  };

  return {
    get currentIdx() { return currentIdx; },
    get pageCount() { return BOOK_PAGES.length; },
    turnTo,
    setPageImmediate,
    setActiveParagraph,
    resetCamera,
  };
}
