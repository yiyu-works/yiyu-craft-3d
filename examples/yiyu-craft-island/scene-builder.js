// 100% Pure-Code 4-Craft Adaptive Three.js Diorama: 《一鱼海岛工坊 · Yiyu Craft Island》
// Supports live seamless switching across: cardstock | papercut | clay | woodblock
import * as THREE from 'three';
import { getWoodGrainCanvas, getPaperGrainCanvas, getClaySpeckleCanvas } from './craft-artist.js';

function makeLabelTexture(text, bg, fg, borderCol) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, c.width, c.height);
  g.strokeStyle = borderCol;
  g.lineWidth = 10;
  g.strokeRect(8, 8, c.width - 16, c.height - 16);
  g.fillStyle = fg;
  g.font = '900 74px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(text, c.width / 2, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const PALETTES = {
  cardstock: {
    water: '#6ea8c9',
    shore: '#f0dfbe',
    grass1: '#86a96e',
    grass2: '#6f945a',
    wall: '#fbf6eb',
    roof: '#c64b36',
    roofAccent: '#f2c15a',
    wood: '#b57b45',
    stone: '#b8b1a3',
    beacon: '#fde047',
    sail: '#f59e0b',
    hull: '#fff8ec',
    cloud: '#fffcf5',
    roughness: 0.92,
    outline: '#f9f2e4',
    outlineOpacity: 0.72,
    windowEmissive: '#f59e0b',
    windowInt: 0.45,
  },
  papercut: {
    water: '#223d63',
    shore: '#34527a',
    grass1: '#2f566b',
    grass2: '#234254',
    wall: '#3d4a6e',
    roof: '#252d47',
    roofAccent: '#fbbf24',
    wood: '#4d3b59',
    stone: '#485270',
    beacon: '#ffd166',
    sail: '#fbbf24',
    hull: '#4f5d85',
    cloud: '#566992',
    roughness: 0.82,
    outline: '#fbbf24',
    outlineOpacity: 0.68,
    windowEmissive: '#ffab40',
    windowInt: 2.4,
  },
  clay: {
    water: '#7ec4cf',
    shore: '#f5d9a8',
    grass1: '#7bb57d',
    grass2: '#639b69',
    wall: '#fff4e1',
    roof: '#e47259',
    roofAccent: '#f6c453',
    wood: '#c48653',
    stone: '#b6a89c',
    beacon: '#fde68a',
    sail: '#f59e0b',
    hull: '#fff5e4',
    cloud: '#ffffff',
    roughness: 0.96,
    outline: null,
    outlineOpacity: 0,
    windowEmissive: '#f59e0b',
    windowInt: 0.55,
  },
  woodblock: {
    water: '#628a9c',
    shore: '#e2c496',
    grass1: '#a89f6b',
    grass2: '#8e8654',
    wall: '#dfc092',
    roof: '#6d4425',
    roofAccent: '#d98a2b',
    wood: '#9c6635',
    stone: '#9c8c79',
    beacon: '#ffd166',
    sail: '#e08e26',
    hull: '#efd6ad',
    cloud: '#f6ead4',
    roughness: 0.80,
    outline: '#3e210d',
    outlineOpacity: 0.65,
    windowEmissive: '#fbbf24',
    windowInt: 0.95,
  },
};

export async function buildDiorama({ craftStyle = 'woodblock' }) {
  const pal = PALETTES[craftStyle] || PALETTES.cardstock;
  const root = new THREE.Group();
  const actors = [];

  // Shared opaque craft grain CanvasTexture (real fibrous / woodgrain / opaque matte clay texture!)
  let grainCanvas;
  if (craftStyle === 'woodblock') {
    grainCanvas = getWoodGrainCanvas();
  } else if (craftStyle === 'clay') {
    const c = document.createElement('canvas');
    c.width = 192;
    c.height = 192;
    const g = c.getContext('2d');
    g.fillStyle = '#f5efe2';
    g.fillRect(0, 0, 192, 192);
    g.drawImage(getClaySpeckleCanvas(), 0, 0);
    grainCanvas = c;
  } else {
    grainCanvas = getPaperGrainCanvas();
  }
  const grainTex = new THREE.CanvasTexture(grainCanvas);
  grainTex.colorSpace = THREE.SRGBColorSpace;
  grainTex.wrapS = grainTex.wrapT = THREE.RepeatWrapping;
  grainTex.repeat.set(2, 2);

  function makeMat(color, opts = {}) {
    return new THREE.MeshStandardMaterial({
      color,
      map: opts.noGrain ? null : grainTex,
      roughness: opts.roughness ?? pal.roughness,
      metalness: opts.metalness ?? (craftStyle === 'woodblock' ? 0.05 : 0.02),
      emissive: opts.emissive ? new THREE.Color(opts.emissive) : new THREE.Color(0x000000),
      emissiveIntensity: opts.emissiveIntensity ?? 0,
      transparent: opts.transparent ?? false,
      opacity: opts.opacity ?? 1,
    });
  }

  function addCraftEdges(mesh) {
    if (!pal.outline || pal.outlineOpacity <= 0) return;
    const edges = new THREE.EdgesGeometry(mesh.geometry, 26);
    const line = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({
        color: pal.outline,
        transparent: true,
        opacity: pal.outlineOpacity,
      }),
    );
    mesh.add(line);
  }

  function boxMesh(w, h, d, color, opts = {}) {
    const geom = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(geom, makeMat(color, opts));
    m.castShadow = opts.castShadow ?? true;
    m.receiveShadow = opts.receiveShadow ?? true;
    if (!opts.noEdges) addCraftEdges(m);
    return m;
  }

  function cylMesh(rt, rb, h, segs, color, opts = {}) {
    const geom = new THREE.CylinderGeometry(rt, rb, h, craftStyle === 'clay' ? Math.max(segs, 18) : segs);
    const m = new THREE.Mesh(geom, makeMat(color, opts));
    m.castShadow = opts.castShadow ?? true;
    m.receiveShadow = opts.receiveShadow ?? true;
    if (!opts.noEdges && craftStyle === 'woodblock') addCraftEdges(m);
    return m;
  }

  function registerActor(group, hotspot, pokeFn) {
    const entry = { group, hotspot, poke: pokeFn };
    group.userData.actor = entry;
    actors.push(entry);
    return entry;
  }

  // =========================================================================
  // 1. Coastal Ocean Basin + Terraced Island Plateau
  // =========================================================================
  const ocean = boxMesh(21.4, 0.24, 14.6, pal.water, { roughness: 0.48, noEdges: true });
  ocean.position.set(0, 0.12, 0);
  root.add(ocean);

  const rippleRing = cylMesh(8.2, 8.4, 0.08, 36, pal.water, {
    roughness: 0.35,
    emissive: craftStyle === 'papercut' ? '#1e3a5f' : '#000000',
    emissiveIntensity: craftStyle === 'papercut' ? 0.5 : 0,
    noEdges: true,
  });
  rippleRing.position.set(0.3, 0.24, 0.2);
  root.add(rippleRing);

  const sandTerrace = cylMesh(5.8, 6.2, 0.42, craftStyle === 'woodblock' ? 12 : 28, pal.shore, { roughness: 0.9 });
  sandTerrace.position.set(-0.2, 0.38, -0.1);
  root.add(sandTerrace);

  const greenMain = cylMesh(5.0, 5.35, 0.44, craftStyle === 'woodblock' ? 10 : 26, pal.grass1);
  greenMain.position.set(-0.5, 0.72, -0.4);
  root.add(greenMain);

  const upperKnoll = cylMesh(2.5, 2.9, 0.52, craftStyle === 'woodblock' ? 8 : 22, pal.grass2);
  upperKnoll.position.set(3.8, 0.85, -1.7);
  root.add(upperKnoll);

  // =========================================================================
  // 2. 一鱼书屋工坊 · Yiyu Bookhouse & Studio (Interactive Landmark 01)
  // =========================================================================
  const studio = new THREE.Group();
  studio.position.set(-1.35, 0.94, -0.75);

  const deck = boxMesh(4.4, 0.24, 3.4, pal.wood);
  deck.position.y = 0.12;
  studio.add(deck);

  const mainWall = boxMesh(3.6, 2.0, 2.7, pal.wall);
  mainWall.position.set(0, 1.24, -0.1);
  studio.add(mainWall);

  // Dual pitched gable roof panels
  const roofL = boxMesh(2.35, 0.18, 3.25, pal.roof);
  roofL.position.set(-0.96, 2.55, -0.1);
  roofL.rotation.z = 0.48;
  studio.add(roofL);

  const roofR = boxMesh(2.35, 0.18, 3.25, pal.roof);
  roofR.position.set(0.96, 2.55, -0.1);
  roofR.rotation.z = -0.48;
  studio.add(roofR);

  // Warm illuminated glass studio windows + YIYU fascia signboard
  const frontWin = boxMesh(1.4, 0.78, 0.12, pal.windowEmissive, {
    noGrain: true,
    emissive: pal.windowEmissive,
    emissiveIntensity: pal.windowInt,
  });
  frontWin.position.set(-0.55, 1.18, 1.26);
  studio.add(frontWin);

  const door = boxMesh(0.76, 1.28, 0.12, pal.wood);
  door.position.set(0.75, 0.88, 1.26);
  studio.add(door);

  const plaqueTex = makeLabelTexture(
    'YIYU · 一鱼工坊',
    craftStyle === 'papercut' ? '#1e2236' : '#18181b',
    '#fde68a',
    pal.roofAccent,
  );
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.56, 0.12),
    new THREE.MeshStandardMaterial({ map: plaqueTex, roughness: 0.6 }),
  );
  signMesh.position.set(0, 2.15, 1.32);
  studio.add(signMesh);

  // Chimney + floating puffs
  const chimney = boxMesh(0.46, 0.9, 0.46, pal.stone);
  chimney.position.set(-1.05, 2.9, -0.65);
  studio.add(chimney);

  const puffs = [];
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.24 - i * 0.04, 12, 12),
      makeMat(pal.cloud, { noGrain: true, roughness: 0.95 }),
    );
    p.position.set(-1.05, 3.6 + i * 0.52, -0.65);
    p.castShadow = true;
    studio.add(p);
    puffs.push({ mesh: p, baseY: p.position.y, phase: i * 1.4 });
  }

  // Interior warm point light (dramatic in papercut & obsidian themes!)
  const studioGlow = new THREE.PointLight('#ffaa44', craftStyle === 'papercut' ? 5.2 : 1.4, 7);
  studioGlow.position.set(0, 1.4, 2.0);
  studio.add(studioGlow);

  root.add(studio);
  let studioBounce = 0;
  registerActor(
    studio,
    {
      badge: '核心地标 · 01',
      title: '一鱼书屋工坊 · Yiyu Studio',
      body: '在木屋正立面嵌入干净程序化招牌，杜绝 AI 生图文字乱码；切换右上角「水彩卡纸 / 镂空纸雕 / 黏土毛毡 / 榫卯木艺」，建筑立面与描边风格自动跟着重铸。',
    },
    (t) => {
      studioBounce = t + 0.65;
    },
  );

  // =========================================================================
  // 3. 琥珀海岛灯塔 · Amber Lighthouse (Interactive Landmark 02)
  // =========================================================================
  const lighthouse = new THREE.Group();
  lighthouse.position.set(4.0, 1.12, -1.8);

  const lhBase = cylMesh(0.88, 1.08, 1.5, 10, pal.wall);
  lhBase.position.y = 0.75;
  lighthouse.add(lhBase);

  const lhBand = cylMesh(0.75, 0.87, 0.72, 10, pal.roof);
  lhBand.position.y = 1.86;
  lighthouse.add(lhBand);

  const lhTop = cylMesh(0.66, 0.74, 0.85, 10, pal.wall);
  lhTop.position.y = 2.64;
  lighthouse.add(lhTop);

  const lanternRoom = cylMesh(0.56, 0.56, 0.62, 10, pal.beacon, {
    noGrain: true,
    emissive: pal.beacon,
    emissiveIntensity: craftStyle === 'papercut' ? 2.4 : 1.1,
  });
  lanternRoom.position.y = 3.36;
  lighthouse.add(lanternRoom);

  const lhCap = cylMesh(0.05, 0.78, 0.72, 10, pal.roof);
  lhCap.position.y = 4.02;
  lighthouse.add(lhCap);

  // Rotating beacon arm
  const beaconGroup = new THREE.Group();
  beaconGroup.position.y = 3.36;
  const beaconCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.15, 3.6, 16, 1, true),
    new THREE.MeshBasicMaterial({
      color: '#fde68a',
      transparent: true,
      opacity: craftStyle === 'papercut' ? 0.28 : 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  beaconCone.rotation.z = Math.PI / 2;
  beaconCone.position.x = 1.85;
  beaconGroup.add(beaconCone);

  const lhLight = new THREE.PointLight('#ffbe55', craftStyle === 'papercut' ? 6.5 : 1.8, 10);
  beaconGroup.add(lhLight);
  lighthouse.add(beaconGroup);

  root.add(lighthouse);
  let lhSpinBoost = 0;
  registerActor(
    lighthouse,
    {
      badge: '物理光影 · 02',
      title: '琥珀海岛灯塔',
      body: '灯塔顶层内置暖琥珀透光灯室与旋转光束；切到「镂空纸雕」或「黑曜石展柜」主题时，光影投影与透光层效果最显著。',
    },
    (t) => {
      lhSpinBoost = t + 1.1;
    },
  );

  // =========================================================================
  // 4. 榫卯木栈道与阅读亭 · Timber Pier & Pavilion
  // =========================================================================
  const pier = new THREE.Group();
  pier.position.set(2.1, 0.42, 3.6);
  const deckPlank = boxMesh(3.6, 0.18, 1.35, pal.wood);
  deckPlank.position.y = 0.24;
  pier.add(deckPlank);

  for (const px of [-1.4, -0.5, 0.4, 1.3]) {
    for (const pz of [-0.52, 0.52]) {
      const post = cylMesh(0.09, 0.1, 0.72, 8, pal.roof);
      post.position.set(px, 0.05, pz);
      pier.add(post);
    }
  }
  const lanternPost = boxMesh(0.14, 0.9, 0.14, pal.roof);
  lanternPost.position.set(1.55, 0.75, 0.45);
  pier.add(lanternPost);
  const dockGlow = boxMesh(0.32, 0.34, 0.32, pal.beacon, {
    noGrain: true,
    emissive: pal.beacon,
    emissiveIntensity: 1.4,
  });
  dockGlow.position.set(1.55, 1.18, 0.45);
  pier.add(dockGlow);
  root.add(pier);

  // =========================================================================
  // 5. 一鱼号帆船 · Animated Yiyu Fish Sailboat (Interactive Landmark 03)
  // =========================================================================
  const boat = new THREE.Group();
  const hull = boxMesh(1.65, 0.42, 0.78, pal.hull);
  hull.position.y = 0.22;
  boat.add(hull);

  const bow = cylMesh(0.05, 0.42, 0.72, 6, pal.hull);
  bow.rotation.z = -Math.PI / 2;
  bow.position.set(1.02, 0.22, 0);
  boat.add(bow);

  const mast = cylMesh(0.05, 0.06, 2.0, 8, pal.wood);
  mast.position.set(0.05, 1.25, 0);
  boat.add(mast);

  const mainSail = boxMesh(0.08, 1.48, 0.98, pal.sail);
  mainSail.rotation.y = Math.PI / 2;
  mainSail.position.set(0.22, 1.38, 0);
  boat.add(mainSail);

  const flagTip = boxMesh(0.45, 0.24, 0.06, pal.roof);
  flagTip.position.set(-0.2, 2.15, 0);
  boat.add(flagTip);

  root.add(boat);
  let boatSpeedBoost = 0;
  registerActor(
    boat,
    {
      badge: '动态巡游 · 03',
      title: '一鱼号琥珀帆船',
      body: '沿海岸航线平滑循环巡航并叠加海浪俯仰动效；视频模式调用 window.__VIDEO__.seek(t) 按绝对时间精确求值，保证零抖动导出。',
    },
    (t) => {
      boatSpeedBoost = t + 1.2;
    },
  );

  // =========================================================================
  // 6. Independent Pine Trees, Coastal Boulders & Clouds (Separate Parts!)
  // =========================================================================
  const treeCoords = [
    [-4.3, 0.94, -2.4, 1.05],
    [-4.9, 0.94, 0.2, 0.88],
    [-3.7, 0.94, 2.1, 0.96],
    [1.6, 0.94, -3.5, 1.12],
    [2.6, 0.94, -3.9, 0.84],
    [5.4, 0.94, 0.4, 0.92],
    [0.6, 0.94, 2.4, 0.80],
  ];
  const trees = [];
  treeCoords.forEach(([tx, ty, tz, sc], idx) => {
    const tg = new THREE.Group();
    tg.position.set(tx, ty, tz);
    const trunk = cylMesh(0.11 * sc, 0.16 * sc, 0.72 * sc, 8, pal.wood);
    trunk.position.y = 0.36 * sc;
    tg.add(trunk);

    const tiers = [
      [0.95, 1.05, 0.92],
      [0.74, 0.92, 1.48],
      [0.48, 0.78, 1.98],
    ];
    tiers.forEach(([rad, h, y], tIdx) => {
      const cone = cylMesh(0.04, rad * sc, h * sc, craftStyle === 'woodblock' ? 6 : 12, tIdx % 2 === 0 ? pal.grass2 : pal.grass1);
      cone.position.y = y * sc;
      tg.add(cone);
    });
    root.add(tg);
    trees.push({ group: tg, phase: idx * 0.9 });
  });

  const rocks = [
    [5.9, 0.45, -2.8, 0.55],
    [6.4, 0.4, -2.1, 0.36],
    [-5.8, 0.44, 1.4, 0.48],
    [1.9, 0.42, 4.9, 0.42],
  ];
  rocks.forEach(([rx, ry, rz, sc]) => {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(sc, craftStyle === 'clay' ? 1 : 0),
      makeMat(pal.stone),
    );
    rock.position.set(rx, ry, rz);
    rock.scale.set(1.2, 0.72, 1.0);
    rock.castShadow = true;
    rock.receiveShadow = true;
    if (craftStyle === 'woodblock' || craftStyle === 'cardstock') addCraftEdges(rock);
    root.add(rock);
  });

  const clouds = [];
  const cloudPos = [
    [-4.8, 6.2, -4.6, 1.0],
    [3.5, 6.8, -5.2, 0.85],
    [5.8, 5.8, 2.4, 0.78],
  ];
  cloudPos.forEach(([cx, cy, cz, sc], idx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, cy, cz);
    const spheres = [
      [0, 0, 0, 0.78],
      [-0.65, -0.08, 0.08, 0.55],
      [0.68, -0.05, -0.05, 0.58],
    ];
    spheres.forEach(([sx, sy, sz, sr]) => {
      const m = new THREE.Mesh(
        new THREE.SphereGeometry(sr * sc, craftStyle === 'woodblock' ? 8 : 14, 12),
        makeMat(pal.cloud, { noGrain: true, roughness: 0.96 }),
      );
      m.position.set(sx * sc, sy * sc, sz * sc);
      m.castShadow = true;
      cg.add(m);
    });
    root.add(cg);
    clouds.push({ group: cg, baseX: cx, baseY: cy, phase: idx * 2.1 });
  });

  function updateIdle(t = 0) {
    // 1. Coastal sailboat orbit + gentle wave bobbing
    const boost = t < boatSpeedBoost ? 1.8 : 1.0;
    const angle = t * 0.34 * boost + 0.55;
    const rx = 8.75;
    const rz = 6.15;
    const bx = Math.cos(angle) * rx;
    const bz = Math.sin(angle) * rz;
    const dx = -Math.sin(angle) * rx;
    const dz = Math.cos(angle) * rz;
    boat.position.set(bx, 0.25 + Math.sin(t * 2.4) * 0.045, bz);
    boat.rotation.y = Math.atan2(-dz, dx);
    boat.rotation.z = Math.sin(t * 2.1) * 0.04;

    // 2. Lighthouse rotating beacon
    const lhSpeed = t < lhSpinBoost ? 3.2 : 1.15;
    beaconGroup.rotation.y = t * lhSpeed;

    // 3. Chimney puffs gentle drift
    puffs.forEach((p) => {
      const cycle = ((t * 0.45 + p.phase) % 3) / 3;
      p.mesh.position.y = p.baseY + cycle * 1.1;
      const sc = 0.7 + Math.sin(cycle * Math.PI) * 0.55;
      p.mesh.scale.setScalar(sc);
    });

    // 4. Gentle tree wind sway & cloud drift
    trees.forEach((tr) => {
      tr.group.rotation.z = Math.sin(t * 1.4 + tr.phase) * 0.025;
      tr.group.rotation.x = Math.cos(t * 1.1 + tr.phase) * 0.018;
    });
    clouds.forEach((cl) => {
      cl.group.position.x = cl.baseX + Math.sin(t * 0.28 + cl.phase) * 0.75;
      cl.group.position.y = cl.baseY + Math.cos(t * 0.65 + cl.phase) * 0.12;
    });

    // 5. Poked studio squash-stretch bounce
    if (t < studioBounce) {
      const u = 1 - (studioBounce - t) / 0.65;
      const s = 1 + Math.sin(u * Math.PI * 2) * 0.06 * (1 - u);
      studio.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
    } else {
      studio.scale.set(1, 1, 1);
    }
  }

  function setProgress(p = 1) {
    const sc = Math.max(0.01, Math.min(1, p));
    studio.scale.setScalar(sc);
    lighthouse.scale.setScalar(sc);
  }

  return { root, actors, updateIdle, setProgress };
}
