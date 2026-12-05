// Mode A: Generic Interactive 3D Miniature Diorama Stage Engine
// Decoupled from book/page/narration concepts — suitable for product showcases,
// brand stories, educational diagrams, festival cards, and architectural dioramas.
// Exposes window.__SCENE__ (also aliased to window.__STAGE__) for video/poster automation.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { paperTextures } from 'papercraft/lib/paperkit-3d.js';
import { SCENE_META, CAMERA_VIEWS } from './scene-data.js';
import { buildDiorama } from './scene-builder.js';
import { getThemeById } from './themes.js';
import { preloadAllSprites } from './sprite-card.js';

const CRAFT_STYLE_ALIASES = {
  cardstock: 'cardstock',
  papercut: 'papercut',
  clay: 'clay',
  woodblock: 'woodblock',
  'watercolor-cardstock': 'cardstock',
  'papercut-lightbox': 'papercut',
  'clay-felt-diorama': 'clay',
  'woodblock-model': 'woodblock',
};

const CRAFT_PRESETS = {
  cardstock: {
    bg: '#efe3cb', fog: '#efe3cb', fogDensity: 0.011,
    plinthColor: '#d9c5a2', plinthRim: '#b89b72',
    keyColor: '#fff5e0', keyIntensity: 2.35, keyPos: [13, 21, 14],
    fillColor: '#c9dcf0', fillIntensity: 0.72,
    hemiSky: '#fff6e4', hemiGround: '#7a593d', hemiIntensity: 0.86,
  },
  papercut: {
    bg: '#161b2e', fog: '#161b2e', fogDensity: 0.016,
    plinthColor: '#252130', plinthRim: '#c89b52',
    keyColor: '#ffd99e', keyIntensity: 1.85, keyPos: [8, 18, 15],
    fillColor: '#6d8fd8', fillIntensity: 0.65,
    hemiSky: '#7d92c4', hemiGround: '#3d2515', hemiIntensity: 0.58,
  },
  clay: {
    bg: '#e9decb', fog: '#e9decb', fogDensity: 0.009,
    plinthColor: '#c8b496', plinthRim: '#9c7c58',
    keyColor: '#fff0d6', keyIntensity: 2.55, keyPos: [14, 19, 13],
    fillColor: '#d8e4f2', fillIntensity: 0.85,
    hemiSky: '#fff4df', hemiGround: '#88684c', hemiIntensity: 0.92,
  },
  woodblock: {
    bg: '#f2ece0', fog: '#f2ece0', fogDensity: 0.009,
    plinthColor: '#c9a678', plinthRim: '#6d4423',
    keyColor: '#fff4de', keyIntensity: 2.45, keyPos: [15, 22, 12],
    fillColor: '#cfe0ef', fillIntensity: 0.74,
    hemiSky: '#fff8ea', hemiGround: '#704b2a', hemiIntensity: 0.88,
  },
};

export async function createMiniatureStage({ container, craftOverride, onHotspotSelect, onViewChange, onAutoOrbitChange } = {}) {
  const qs = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
  const requestedCraft = craftOverride || qs?.get('craft') || SCENE_META.craftStyle;
  let craftStyle = CRAFT_STYLE_ALIASES[requestedCraft] || 'cardstock';
  const preset = CRAFT_PRESETS[craftStyle] || CRAFT_PRESETS.cardstock;

  const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(preset.bg);
  scene.fog = new THREE.FogExp2(preset.fog, preset.fogDensity);

  const initView = CAMERA_VIEWS[0] || { pos: [0, 14.5, 21.5], target: [0, 1.4, 0], fov: 35 };
  const camera = new THREE.PerspectiveCamera(
    initView.fov || 35,
    (container.clientWidth || 1280) / Math.max(1, container.clientHeight || 720),
    0.2, 220,
  );
  camera.position.set(...initView.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.065;
  controls.minDistance = 7;
  controls.maxDistance = 42;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.minPolarAngle = 0.14;
  controls.target.set(...initView.target);
  controls.autoRotate = false;
  controls.autoRotateSpeed = 0.72;
  controls.addEventListener('start', () => {
    if (controls.autoRotate) {
      controls.autoRotate = false;
      onAutoOrbitChange?.(false);
    }
  });
  controls.update();

  const hemiLight = new THREE.HemisphereLight(preset.hemiSky, preset.hemiGround, preset.hemiIntensity);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(preset.keyColor, preset.keyIntensity);
  keyLight.position.set(...preset.keyPos);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 65;
  keyLight.shadow.camera.left = -16;
  keyLight.shadow.camera.right = 16;
  keyLight.shadow.camera.top = 16;
  keyLight.shadow.camera.bottom = -16;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(preset.fillColor, preset.fillIntensity);
  fillLight.position.set(-14, 11, -10);
  scene.add(fillLight);

  let paper = paperTextures(renderer, { color: preset.plinthColor, size: 512, mottle: 0.05 });

  // Handcrafted Miniature Plinth / Diorama Baseboard
  const plinthGroup = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({ map: paper.map, roughness: 0.92, metalness: 0.02 });
  const topBoard = new THREE.Mesh(
    new THREE.BoxGeometry(22.4, 0.72, 15.6),
    topMat,
  );
  topBoard.position.y = -0.36;
  topBoard.receiveShadow = true;
  plinthGroup.add(topBoard);

  const rimMat = new THREE.MeshStandardMaterial({ color: preset.plinthRim, roughness: 0.84, metalness: 0.04 });
  const rimBoard = new THREE.Mesh(
    new THREE.BoxGeometry(23.1, 0.44, 16.3),
    rimMat,
  );
  rimBoard.position.y = -0.78;
  rimBoard.receiveShadow = true;
  plinthGroup.add(rimBoard);
  scene.add(plinthGroup);

  // Preload illustrated sprite cutouts cleanly before building diorama
  await preloadAllSprites();

  // Build user diorama content
  let diorama = await buildDiorama({ paper, craftStyle, scene, renderer });
  scene.add(diorama.root);
  if (typeof diorama.setProgress === 'function') diorama.setProgress(1);

  async function setCraftStyle(nextStyleId) {
    const resolved = CRAFT_STYLE_ALIASES[nextStyleId] || 'cardstock';
    if (resolved === craftStyle && diorama) return resolved;
    craftStyle = resolved;
    const p = CRAFT_PRESETS[craftStyle] || CRAFT_PRESETS.cardstock;
    applyThemeOverride({
      bg: p.bg,
      fog: p.fog,
      keyColor: p.keyColor,
      keyIntensity: p.keyIntensity,
      fillColor: p.fillColor,
      fillIntensity: p.fillIntensity,
      hemiSky: p.hemiSky,
      hemiGround: p.hemiGround,
      hemiIntensity: p.hemiIntensity,
    });
    paper = paperTextures(renderer, { color: p.plinthColor, size: 512, mottle: 0.05 });
    topMat.map = paper.map;
    topMat.needsUpdate = true;
    rimMat.color.set(p.plinthRim);
    if (diorama?.root) scene.remove(diorama.root);
    diorama = await buildDiorama({ paper, craftStyle, scene, renderer });
    scene.add(diorama.root);
    if (typeof diorama.setProgress === 'function') diorama.setProgress(1);
    if (typeof diorama.updateIdle === 'function') diorama.updateIdle(simTime, 1, -1);
    api.craftStyle = craftStyle;
    api.actors = diorama.actors || [];
    renderFrame();
    return craftStyle;
  }

  // Smooth camera bookmark tweening
  let camAnim = null;
  function flyToView(viewIdOrCfg, duration = 0.85) {
    const cfg = typeof viewIdOrCfg === 'string'
      ? CAMERA_VIEWS.find((v) => v.id === viewIdOrCfg)
      : viewIdOrCfg;
    if (!cfg) return;
    camAnim = {
      t0: performance.now() / 1000,
      dur: duration,
      fromPos: camera.position.clone(),
      toPos: new THREE.Vector3(...cfg.pos),
      fromTarget: controls.target.clone(),
      toTarget: new THREE.Vector3(...cfg.target),
      fromFov: camera.fov,
      toFov: cfg.fov || camera.fov,
    };
    if (cfg.id) onViewChange?.(cfg.id);
  }

  // Click / Tap Raycaster for actor pokes & hotspot cards
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let pointerDown = null;
  renderer.domElement.addEventListener('pointerdown', (e) => { pointerDown = { x: e.clientX, y: e.clientY }; });
  renderer.domElement.addEventListener('pointerup', (e) => {
    if (!pointerDown) return;
    const dist = Math.hypot(e.clientX - pointerDown.x, e.clientY - pointerDown.y);
    pointerDown = null;
    if (dist > 6) return;
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(diorama.root.children, true);
    for (const h of hits) {
      let cur = h.object;
      while (cur && !cur.userData?.actor) cur = cur.parent;
      if (cur?.userData?.actor) {
        const actor = cur.userData.actor;
        actor.poke?.(simTime);
        if (actor.hotspot) onHotspotSelect?.(actor.hotspot, actor);
        break;
      }
    }
  });

  function applyThemeOverride(lighting) {
    if (!lighting) return;
    if (lighting.bg) scene.background.set(lighting.bg);
    if (lighting.fog && scene.fog) scene.fog.color.set(lighting.fog);
    if (lighting.keyColor) keyLight.color.set(lighting.keyColor);
    if (lighting.keyIntensity != null) keyLight.intensity = lighting.keyIntensity;
    if (lighting.fillColor) fillLight.color.set(lighting.fillColor);
    if (lighting.fillIntensity != null) fillLight.intensity = lighting.fillIntensity;
    if (lighting.hemiSky) hemiLight.color.set(lighting.hemiSky);
    if (lighting.hemiGround) hemiLight.groundColor.set(lighting.hemiGround);
    if (lighting.hemiIntensity != null) hemiLight.intensity = lighting.hemiIntensity;
  }

  function applyThemeById(themeId) {
    const th = getThemeById(themeId);
    if (th?.lighting) applyThemeOverride(th.lighting);
    return th;
  }

  // Deterministic render & animation loop
  let simTime = 0;
  let manualRender = false;
  let lastWall = performance.now() / 1000;

  function renderFrame() {
    renderer.render(scene, camera);
  }

  function tick() {
    requestAnimationFrame(tick);
    if (manualRender) return;
    const now = performance.now() / 1000;
    const dt = Math.min(0.05, Math.max(0.001, now - lastWall));
    lastWall = now;
    simTime += dt;

    if (camAnim) {
      const u = Math.min(1, (now - camAnim.t0) / Math.max(0.01, camAnim.dur));
      const e = u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2;
      camera.position.lerpVectors(camAnim.fromPos, camAnim.toPos, e);
      controls.target.lerpVectors(camAnim.fromTarget, camAnim.toTarget, e);
      camera.fov = THREE.MathUtils.lerp(camAnim.fromFov, camAnim.toFov, e);
      camera.updateProjectionMatrix();
      if (u >= 1) camAnim = null;
    }

    controls.update();
    if (typeof diorama.updateIdle === 'function') diorama.updateIdle(simTime, 1, -1);
    renderFrame();
  }
  tick();

  window.addEventListener('resize', () => {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    renderFrame();
  });

  const api = {
    mode: 'scene',
    craftStyle,
    views: CAMERA_VIEWS,
    actors: diorama.actors || [],
    flyToView,
    setCamera(pos, target) {
      camAnim = null;
      camera.position.set(pos[0], pos[1], pos[2]);
      if (target) controls.target.set(target[0], target[1], target[2]);
      controls.update();
      renderFrame();
    },
    setCameraFov(fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
      renderFrame();
    },
    setProgress(p) {
      if (typeof diorama.setProgress === 'function') diorama.setProgress(p);
      renderFrame();
    },
    renderAtTime(sec, activeFocus = -1) {
      manualRender = true;
      controls.autoRotate = false;
      simTime = sec;
      if (typeof diorama.updateIdle === 'function') diorama.updateIdle(sec, 1, activeFocus);
      renderFrame();
    },
    setAutoOrbit(enabled) {
      controls.autoRotate = Boolean(enabled) && !manualRender;
      onAutoOrbitChange?.(controls.autoRotate);
      return controls.autoRotate;
    },
    applyThemeOverride,
    applyThemeById,
    setCraftStyle,
    getSfxCues: (opts) => (typeof diorama.getSfxCues === 'function' ? diorama.getSfxCues(opts) : []),
    getRenderer: () => renderer,
    getScene: () => scene,
    getCamera: () => camera,
  };

  window.__SCENE__ = api;
  window.__STAGE__ = api;
  return api;
}
