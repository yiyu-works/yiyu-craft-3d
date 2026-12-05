// Hybrid Illustrated-Sprite + 4-Craft Adaptive Three.js Diorama: 《一鱼海岛工坊 · Yiyu Craft Island》
// Supports live seamless switching across: cardstock | papercut | clay | woodblock
import * as THREE from 'three';
import { getWoodGrainCanvas, getPaperGrainCanvas, getClaySpeckleCanvas } from './craft-artist.js';
import { makeSpriteCard } from './sprite-card.js';

function makeLabelTexture(title, subtitle, { isNight = false, borderCol = '#d2a65c' } = {}) {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 300;
  const g = c.getContext('2d');

  // Rich dark lacquer / espresso wood plaque background
  const bgGrad = g.createLinearGradient(0, 0, 0, c.height);
  if (isNight) {
    bgGrad.addColorStop(0, '#192036');
    bgGrad.addColorStop(1, '#101526');
  } else {
    bgGrad.addColorStop(0, '#201712');
    bgGrad.addColorStop(1, '#140f0c');
  }
  g.fillStyle = bgGrad;
  g.fillRect(0, 0, c.width, c.height);

  // Subtle horizontal woodgrain lines
  g.strokeStyle = 'rgba(255, 224, 178, 0.038)';
  g.lineWidth = 2;
  for (let y = 18; y < c.height; y += 14) {
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(c.width * 0.35, y + ((y % 28 === 0) ? 2 : -2), c.width * 0.7, y - 1, c.width, y);
    g.stroke();
  }

  // Outer brass hairline frame + inner inset delicate frame + corner rivets
  g.strokeStyle = borderCol;
  g.lineWidth = 4;
  g.strokeRect(14, 14, c.width - 28, c.height - 28);

  g.strokeStyle = 'rgba(246, 224, 179, 0.42)';
  g.lineWidth = 2;
  g.strokeRect(26, 26, c.width - 52, c.height - 52);

  g.fillStyle = borderCol;
  for (const [cx, cy] of [
    [42, 42],
    [c.width - 42, 42],
    [42, c.height - 42],
    [c.width - 42, c.height - 42],
  ]) {
    g.beginPath();
    g.arc(cx, cy, 5, 0, Math.PI * 2);
    g.fill();
  }

  // Primary Serif Chinese Title with generous tracking & max-width guard (>= 120px side margins)
  const maxSafeW = c.width - 240;
  let fontSize = 84;
  let charGap = 24;
  const chars = Array.from(title);
  const measureTracked = (size, gap) => {
    g.font = `700 ${size}px "Songti SC", "STSong", "Noto Serif SC", Georgia, serif`;
    const widths = chars.map((ch) => g.measureText(ch).width);
    const total = widths.reduce((a, b) => a + b, 0) + Math.max(0, chars.length - 1) * gap;
    return { widths, total };
  };
  let measured = measureTracked(fontSize, charGap);
  if (measured.total > maxSafeW) {
    const ratio = maxSafeW / measured.total;
    fontSize = Math.floor(fontSize * ratio);
    charGap = Math.max(8, Math.floor(charGap * ratio));
    measured = measureTracked(fontSize, charGap);
  }

  g.font = `700 ${fontSize}px "Songti SC", "STSong", "Noto Serif SC", Georgia, serif`;
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  let curX = (c.width - measured.total) / 2;
  const titleY = 114;
  chars.forEach((ch, idx) => {
    g.fillStyle = 'rgba(0, 0, 0, 0.65)';
    g.fillText(ch, curX + 2, titleY + 3);
    g.fillStyle = '#f6e0b3';
    g.fillText(ch, curX, titleY);
    curX += measured.widths[idx] + charGap;
  });

  // Hairline divider rule
  g.strokeStyle = 'rgba(210, 166, 92, 0.45)';
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(252, 178);
  g.lineTo(c.width - 252, 178);
  g.stroke();

  // Secondary tracked subtitle with auto scale-down guard
  let subSize = 24;
  g.font = `600 ${subSize}px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif`;
  while (g.measureText(subtitle).width > maxSafeW && subSize > 14) {
    subSize -= 1;
    g.font = `600 ${subSize}px -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif`;
  }
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#d2a65c';
  g.fillText(subtitle, c.width / 2, 218);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function makeSoftRippleTexture(colorHex) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const g = c.getContext('2d');
  const cx = 128;
  const grad = g.createRadialGradient(cx, cx, 0, cx, cx, 126);
  const col = new THREE.Color(colorHex);
  const rgb = `${Math.round(col.r * 255)}, ${Math.round(col.g * 255)}, ${Math.round(col.b * 255)}`;
  grad.addColorStop(0.0, `rgba(${rgb}, 0)`);
  grad.addColorStop(0.58, `rgba(${rgb}, 0)`);
  grad.addColorStop(0.74, `rgba(${rgb}, 0.25)`);
  grad.addColorStop(0.84, `rgba(${rgb}, 0.85)`);
  grad.addColorStop(0.92, `rgba(${rgb}, 0.28)`);
  grad.addColorStop(1.0, `rgba(${rgb}, 0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const PALETTES = {
  cardstock: {
    water: '#6ea8c9',
    foam: '#e9f6fc',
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
    jib: '#fef3c7',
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
    foam: '#8dbce0',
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
    jib: '#fde68a',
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
    foam: '#f1fbfc',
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
    jib: '#fffbeb',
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
    foam: '#e6eff2',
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
    jib: '#f8e6c2',
    hull: '#efd6ad',
    cloud: '#f6ead4',
    roughness: 0.80,
    outline: '#3e210d',
    outlineOpacity: 0.65,
    windowEmissive: '#fbbf24',
    windowInt: 0.95,
  },
};

export async function buildDiorama({ paper, craftStyle = 'woodblock' }) {
  const pal = PALETTES[craftStyle] || PALETTES.cardstock;
  const root = new THREE.Group();
  const actors = [];

  // Shared opaque craft grain CanvasTexture (fibrous paper / woodgrain / matte clay texture)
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
      side: opts.side ?? THREE.FrontSide,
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

  const spriteAnims = [];
  function placeSprite(key, {
    x = 0,
    y = 0,
    z = 0,
    height = 1.6,
    rotY = 0,
    flipX = false,
    hotspot = null,
    swayAmp = 0.028,
    swaySpeed = 1.6,
    phase = 0,
    bobAmp = 0,
    castShadow = true,
  } = {}) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = rotY;
    const thickness = craftStyle === 'clay' ? 0.095 : craftStyle === 'papercut' ? 0.032 : 0.05;
    const card = makeSpriteCard(key, {
      height,
      thickness,
      paperNormal: paper?.normal || null,
      flipX,
      castShadow,
      receiveShadow: false,
    });
    // Harmonize sprite card tone inside dark papercut lightbox mode
    if (craftStyle === 'papercut') {
      card.traverse((obj) => {
        if (obj.isMesh && obj.material) {
          obj.material.emissive = new THREE.Color('#2c2114');
          obj.material.emissiveIntensity = 0.24;
        }
      });
    }
    g.add(card);
    root.add(g);

    const animRec = {
      group: g,
      card,
      baseY: y,
      baseRotY: rotY,
      swayAmp,
      swaySpeed,
      phase,
      bobAmp,
      pokeUntil: 0,
    };
    spriteAnims.push(animRec);

    if (hotspot) {
      registerActor(g, hotspot, (t) => {
        animRec.pokeUntil = t + 0.72;
      });
    }
    return animRec;
  }

  // =========================================================================
  // 1. Coastal Ocean Basin + Breathing Foam Rings + Terraced Island Plateau
  // =========================================================================
  const ocean = boxMesh(21.4, 0.24, 14.6, pal.water, { roughness: 0.45, noEdges: true });
  ocean.position.set(0, 0.12, 0);
  root.add(ocean);

  const rippleRing = cylMesh(8.2, 8.4, 0.04, 48, pal.water, {
    roughness: 0.34,
    emissive: craftStyle === 'papercut' ? '#1e3a5f' : '#000000',
    emissiveIntensity: craftStyle === 'papercut' ? 0.5 : 0,
    noEdges: true,
  });
  rippleRing.position.set(0.3, 0.24, 0.2);
  root.add(rippleRing);

  const foamMatInner = new THREE.MeshBasicMaterial({
    color: pal.foam,
    transparent: true,
    opacity: craftStyle === 'papercut' ? 0.26 : 0.42,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const foamInner = new THREE.Mesh(new THREE.RingGeometry(6.35, 6.58, 64), foamMatInner);
  foamInner.rotation.x = -Math.PI / 2;
  foamInner.position.set(-0.2, 0.268, -0.1);
  root.add(foamInner);

  const foamMatOuter = new THREE.MeshBasicMaterial({
    color: pal.foam,
    transparent: true,
    opacity: craftStyle === 'papercut' ? 0.16 : 0.25,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const foamOuter = new THREE.Mesh(new THREE.RingGeometry(7.25, 7.43, 64), foamMatOuter);
  foamOuter.rotation.x = -Math.PI / 2;
  foamOuter.position.set(-0.2, 0.265, -0.1);
  root.add(foamOuter);

  const sandTerrace = cylMesh(5.8, 6.2, 0.42, craftStyle === 'woodblock' ? 12 : 28, pal.shore, { roughness: 0.9 });
  sandTerrace.position.set(-0.2, 0.38, -0.1);
  root.add(sandTerrace);

  const greenMain = cylMesh(5.0, 5.35, 0.44, craftStyle === 'woodblock' ? 10 : 26, pal.grass1);
  greenMain.position.set(-0.5, 0.72, -0.4);
  root.add(greenMain);

  const upperKnoll = cylMesh(2.5, 2.9, 0.52, craftStyle === 'woodblock' ? 8 : 22, pal.grass2);
  upperKnoll.position.set(3.8, 0.85, -1.7);
  root.add(upperKnoll);

  // Curved stepping stone footpath connecting Studio -> Pier & Lighthouse Knoll
  const stepCoords = [
    [-0.55, 0.955, 1.38, 0.48, 0.18],
    [-0.12, 0.955, 1.88, 0.44, -0.25],
    [0.26, 0.955, 2.42, 0.42, 0.3],
    [0.48, 0.77, 2.86, 0.40, 0.1],
    [0.52, 0.955, -0.58, 0.46, 0.14],
    [1.18, 0.955, -0.78, 0.44, -0.18],
    [1.82, 0.96, -1.04, 0.44, 0.22],
    [2.48, 1.125, -1.32, 0.48, -0.12],
  ];
  stepCoords.forEach(([sx, sy, sz, rad, rot]) => {
    const slab = cylMesh(rad, rad * 1.06, 0.05, 7, pal.stone, { noEdges: craftStyle === 'clay' });
    slab.position.set(sx, sy, sz);
    slab.rotation.y = rot;
    slab.scale.set(1.22, 1, 0.86);
    root.add(slab);
  });

  // =========================================================================
  // 2. 一鱼书屋工坊 · Yiyu Bookhouse & Studio (Upgraded Roof, Rafters, Mullions)
  // =========================================================================
  const studio = new THREE.Group();
  studio.position.set(-1.35, 0.94, -0.75);

  // Widened porch deck + wooden front steps + railing corner posts
  const deck = boxMesh(4.9, 0.24, 3.85, pal.wood);
  deck.position.y = 0.12;
  studio.add(deck);

  const porchStep = boxMesh(1.45, 0.14, 0.52, pal.roof);
  porchStep.position.set(0.75, 0.07, 2.12);
  studio.add(porchStep);

  for (const px of [-2.25, -0.15, 2.25]) {
    const pPost = cylMesh(0.07, 0.08, 0.62, 8, pal.roof);
    pPost.position.set(px, 0.52, 1.75);
    studio.add(pPost);
    const pCap = boxMesh(0.18, 0.08, 0.18, pal.roofAccent);
    pCap.position.set(px, 0.85, 1.75);
    studio.add(pCap);
  }

  const mainWall = boxMesh(3.65, 2.04, 2.75, pal.wall);
  mainWall.position.set(0, 1.26, -0.12);
  studio.add(mainWall);

  // Seal front & back gable triangles cleanly between mainWall and pitched roof
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.70, 2.20);
  gableShape.lineTo(1.70, 2.20);
  gableShape.lineTo(0, 3.08);
  gableShape.closePath();
  const gableGeom = new THREE.ExtrudeGeometry(gableShape, { depth: 2.73, bevelEnabled: false });
  gableGeom.translate(0, 0, -0.12 - 2.73 / 2);
  const gableWall = new THREE.Mesh(gableGeom, makeMat(pal.wall));
  gableWall.castShadow = true;
  gableWall.receiveShadow = true;
  if (craftStyle === 'woodblock') addCraftEdges(gableWall);
  studio.add(gableWall);

  // Timber ridge beam + pitched gable roof panels + exposed eave rafters
  const roofL = boxMesh(2.48, 0.16, 3.38, pal.roof);
  roofL.position.set(-1.02, 2.58, -0.12);
  roofL.rotation.z = 0.48;
  studio.add(roofL);

  const roofR = boxMesh(2.48, 0.16, 3.38, pal.roof);
  roofR.position.set(1.02, 2.58, -0.12);
  roofR.rotation.z = -0.48;
  studio.add(roofR);

  const ridgeBeam = boxMesh(0.24, 0.22, 3.48, pal.wood);
  ridgeBeam.position.set(0, 3.12, -0.12);
  studio.add(ridgeBeam);

  for (const rz of [-1.45, -0.78, -0.12, 0.54, 1.20]) {
    const rafterL = boxMesh(2.22, 0.09, 0.11, pal.wood);
    rafterL.position.set(-0.98, 2.45, rz);
    rafterL.rotation.z = 0.48;
    studio.add(rafterL);

    const rafterR = boxMesh(2.22, 0.09, 0.11, pal.wood);
    rafterR.position.set(0.98, 2.45, rz);
    rafterR.rotation.z = -0.48;
    studio.add(rafterR);
  }

  // Warm illuminated glass studio window + wooden frame & cross mullions
  const frontWin = boxMesh(1.42, 0.8, 0.12, pal.windowEmissive, {
    noGrain: true,
    emissive: pal.windowEmissive,
    emissiveIntensity: pal.windowInt,
  });
  frontWin.position.set(-0.55, 1.18, 1.26);
  studio.add(frontWin);

  const winFrameTop = boxMesh(1.56, 0.09, 0.18, pal.wood);
  winFrameTop.position.set(-0.55, 1.60, 1.29);
  studio.add(winFrameTop);
  const winFrameBot = boxMesh(1.62, 0.11, 0.24, pal.wood);
  winFrameBot.position.set(-0.55, 0.76, 1.31);
  studio.add(winFrameBot);
  const winBarV = boxMesh(0.08, 0.8, 0.16, pal.wood);
  winBarV.position.set(-0.55, 1.18, 1.30);
  studio.add(winBarV);
  const winBarH = boxMesh(1.42, 0.07, 0.16, pal.wood);
  winBarH.position.set(-0.55, 1.18, 1.30);
  studio.add(winBarH);

  // Door + small canopy + brass handle
  const door = boxMesh(0.76, 1.28, 0.12, pal.wood);
  door.position.set(0.75, 0.88, 1.26);
  studio.add(door);
  const doorAwning = boxMesh(1.06, 0.10, 0.56, pal.roof);
  doorAwning.position.set(0.75, 1.62, 1.48);
  doorAwning.rotation.x = 0.25;
  studio.add(doorAwning);
  const doorKnob = boxMesh(0.08, 0.12, 0.08, pal.roofAccent, { noGrain: true });
  doorKnob.position.set(0.50, 0.90, 1.35);
  studio.add(doorKnob);

  // Clean fascia signboard (1024x300 crisp serif lacquer plaque + 6-face solid walnut edges)
  const plaqueTex = makeLabelTexture('一鱼工坊', 'Y I Y U  ·  C R A F T  S T U D I O', {
    isNight: craftStyle === 'papercut',
    borderCol: pal.roofAccent || '#d2a65c',
  });
  const signFrontMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.48,
    metalness: 0.12,
  });
  const signSideMat = makeMat(pal.roof, { roughness: 0.72 });
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.12, 0.62, 0.11),
    [signSideMat, signSideMat, signSideMat, signSideMat, signFrontMat, signSideMat],
  );
  signMesh.castShadow = true;
  signMesh.position.set(0, 2.20, 1.34);
  studio.add(signMesh);

  // Chimney + floating puffs
  const chimney = boxMesh(0.46, 0.92, 0.46, pal.stone);
  chimney.position.set(-1.05, 2.94, -0.65);
  studio.add(chimney);

  const puffs = [];
  for (let i = 0; i < 3; i++) {
    const p = new THREE.Mesh(
      new THREE.SphereGeometry(0.24 - i * 0.04, 12, 12),
      makeMat(pal.cloud, { noGrain: true, roughness: 0.95 }),
    );
    p.position.set(-1.05, 3.65 + i * 0.52, -0.65);
    p.castShadow = true;
    studio.add(p);
    puffs.push({ mesh: p, baseY: p.position.y, phase: i * 1.4 });
  }

  // Interior warm point light (dramatic in papercut & obsidian themes)
  const studioGlow = new THREE.PointLight('#ffaa44', craftStyle === 'papercut' ? 5.4 : 1.5, 7.5);
  studioGlow.position.set(0, 1.4, 2.05);
  studio.add(studioGlow);

  root.add(studio);
  let studioBounce = 0;
  registerActor(
    studio,
    {
      badge: '核心地标 · 01',
      title: '一鱼书屋工坊 · Yiyu Studio',
      body: '正立面采用程序化高清招牌 + 榫卯木屋檐桁架 + 暖光十字格窗；右上角实时切换四套手工工艺，建筑肌理与展陈光影同步重铸。',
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

  // Gallery ring gallery deck under lantern
  const lhGallery = cylMesh(0.82, 0.74, 0.14, 12, pal.wood);
  lhGallery.position.y = 3.04;
  lighthouse.add(lhGallery);

  const lanternRoom = cylMesh(0.56, 0.56, 0.62, 10, pal.beacon, {
    noGrain: true,
    emissive: pal.beacon,
    emissiveIntensity: craftStyle === 'papercut' ? 2.4 : 1.1,
  });
  lanternRoom.position.y = 3.38;
  lighthouse.add(lanternRoom);

  const lhCap = cylMesh(0.05, 0.78, 0.72, 10, pal.roof);
  lhCap.position.y = 4.04;
  lighthouse.add(lhCap);

  // Rotating beacon arm
  const beaconGroup = new THREE.Group();
  beaconGroup.position.y = 3.38;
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
      body: '灯塔顶层内置暖琥珀透光灯室与旋转光束；切换至「镂空纸雕」或「黑曜石美术馆」主题时，暖金光柱与镂空剪影质感尤为突出。',
    },
    (t) => {
      lhSpinBoost = t + 1.1;
    },
  );

  // =========================================================================
  // 4. 榫卯木栈道 · Timber Pier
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
  // 5. 一鱼号双帆船 · Upgraded Sailboat + Dual Sails + Bowsprit + Wake Ring
  // =========================================================================
  const boat = new THREE.Group();
  const hull = boxMesh(1.72, 0.40, 0.80, pal.hull);
  hull.position.y = 0.22;
  boat.add(hull);

  const boatCabin = boxMesh(0.68, 0.22, 0.52, pal.wood);
  boatCabin.position.set(-0.24, 0.50, 0);
  boat.add(boatCabin);

  const bow = cylMesh(0.05, 0.44, 0.76, 6, pal.hull);
  bow.rotation.z = -Math.PI / 2;
  bow.position.set(1.06, 0.22, 0);
  boat.add(bow);

  const bowsprit = cylMesh(0.025, 0.035, 0.72, 6, pal.wood);
  bowsprit.rotation.z = -1.35;
  bowsprit.position.set(1.38, 0.46, 0);
  boat.add(bowsprit);

  const mast = cylMesh(0.05, 0.06, 2.08, 8, pal.wood);
  mast.position.set(0.12, 1.28, 0);
  boat.add(mast);

  const boom = cylMesh(0.03, 0.03, 1.12, 6, pal.wood);
  boom.rotation.z = Math.PI / 2;
  boom.position.set(-0.40, 0.74, 0);
  boat.add(boom);

  const mainSail = boxMesh(0.07, 1.44, 0.96, pal.sail);
  mainSail.rotation.y = Math.PI / 2;
  mainSail.position.set(-0.32, 1.48, 0);
  boat.add(mainSail);

  const jibSailGeom = new THREE.BufferGeometry();
  const jibVerts = new Float32Array([
    0.15, 2.08, 0.0,
    1.22, 0.52, 0.0,
    0.15, 0.62, 0.0,
  ]);
  jibSailGeom.setAttribute('position', new THREE.BufferAttribute(jibVerts, 3));
  jibSailGeom.computeVertexNormals();
  const jibSail = new THREE.Mesh(
    jibSailGeom,
    makeMat(pal.jib, { noGrain: true, roughness: 0.78, side: THREE.DoubleSide }),
  );
  jibSail.castShadow = true;
  boat.add(jibSail);

  const flagTip = boxMesh(0.42, 0.22, 0.05, pal.roof);
  flagTip.position.set(-0.12, 2.26, 0);
  boat.add(flagTip);

  root.add(boat);

  // Dual staggered feathered boat wakes mounted flat on world water plane (zero clipping on roll/bob)
  const wakeTex = makeSoftRippleTexture(pal.foam);
  const wakeGeo = new THREE.PlaneGeometry(3.2, 2.2);
  const makeWakeRing = () => {
    const mat = new THREE.MeshBasicMaterial({
      map: wakeTex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    const m = new THREE.Mesh(wakeGeo, mat);
    m.rotation.x = -Math.PI / 2;
    const g = new THREE.Group();
    g.position.y = 0.272;
    g.add(m);
    root.add(g);
    return { group: g, mat };
  };
  const wakeA = makeWakeRing();
  const wakeB = makeWakeRing();
  let boatSpeedBoost = 0;
  registerActor(
    boat,
    {
      badge: '动态巡游 · 03',
      title: '一鱼号双帆探索船',
      body: '升级前导斜桁与三角副帆造型，沿海岸航线循环巡航并伴随尾迹涟漪；视频导出通过 __VIDEO__.seek(t) 按时间轴精准求值。',
    },
    (t) => {
      boatSpeedBoost = t + 1.2;
    },
  );

  // =========================================================================
  // 6. Illustrated Cut-Paper Hybrid Sprites (Grounded Flush on Surfaces)
  // =========================================================================
  // 6a. Main Characters (with interactive story hotspots)
  placeSprite('yiyu_captain', {
    x: 1.65,
    y: 0.94,
    z: 3.15,
    height: 1.72,
    rotY: -0.22,
    swayAmp: 0.025,
    swaySpeed: 1.5,
    phase: 0.4,
    hotspot: {
      badge: '工坊主理人 · 04',
      title: '一鱼船长与金鱼手灯',
      body: '纯品红底 AI 精抠手绘立牌与 3D 榫卯木栈道同台共景，立牌底缘零误差贴合栈道表面并投出真实地面阴影。',
    },
  });

  placeSprite('reading_cat', {
    x: -2.85,
    y: 1.18,
    z: 0.68,
    height: 1.14,
    rotY: -0.26,
    swayAmp: 0.018,
    swaySpeed: 1.9,
    bobAmp: 0.015,
    phase: 1.3,
    hotspot: {
      badge: '书屋常驻 · 05',
      title: '戴眼镜的橘猫编辑',
      body: '守候在木屋前廊画稿旁的小橘猫，点击可触发轻弹回弹互动效果，支持桌面与手机端直接点选。',
    },
  });

  // 6b. Coastal Emblem, Wooden Mailbox, Stone Lanterns, Watercolors Pines & Hydrangea Bushes
  placeSprite('yiyu_fish_emblem', {
    x: 0.42,
    y: 0.59,
    z: 3.05,
    height: 1.52,
    rotY: -0.15,
    swayAmp: 0.032,
    swaySpeed: 1.3,
    phase: 0.8,
  });

  placeSprite('wooden_mailbox_books', {
    x: 0.78,
    y: 0.94,
    z: 1.15,
    height: 1.16,
    rotY: -0.18,
    swayAmp: 0.012,
    phase: 2.0,
  });

  placeSprite('stone_lantern', { x: 1.35, y: 0.94, z: -0.45, height: 1.24, rotY: -0.15, swayAmp: 0.01 });
  placeSprite('stone_lantern', { x: 2.75, y: 1.11, z: -1.15, height: 1.26, rotY: -0.32, swayAmp: 0.01 });

  placeSprite('pine_watercolor', { x: -3.95, y: 0.94, z: -2.95, height: 2.95, rotY: 0.22, swayAmp: 0.02, phase: 0.2 });
  placeSprite('pine_watercolor', { x: -0.15, y: 0.94, z: -4.45, height: 3.15, rotY: -0.1, flipX: true, swayAmp: 0.02, phase: 1.1 });
  placeSprite('pine_watercolor', { x: 2.35, y: 0.94, z: -4.15, height: 2.68, rotY: -0.24, swayAmp: 0.02, phase: 2.1 });
  placeSprite('pine_watercolor', { x: 5.05, y: 1.11, z: -2.55, height: 2.55, rotY: -0.45, flipX: true, swayAmp: 0.02, phase: 3.0 });

  placeSprite('flower_bush', { x: -3.25, y: 0.94, z: 1.35, height: 0.92, rotY: -0.2, swayAmp: 0.016, phase: 0.5 });
  placeSprite('flower_bush', { x: 1.35, y: 0.94, z: 0.72, height: 0.85, rotY: 0.15, flipX: true, swayAmp: 0.016, phase: 1.7 });
  placeSprite('flower_bush', { x: 4.85, y: 1.11, z: -0.65, height: 0.90, rotY: -0.35, swayAmp: 0.016, phase: 2.4 });
  placeSprite('flower_bush', { x: 2.75, y: 1.11, z: -2.35, height: 0.82, rotY: 0.28, flipX: true, swayAmp: 0.016, phase: 3.2 });

  // 6c. Soaring Coastal Seagulls (Elliptical sky orbit driven smoothly by t)
  const gull1 = placeSprite('seagull_glide', {
    x: 0.5,
    y: 5.35,
    z: -1.5,
    height: 1.05,
    swayAmp: 0.05,
    swaySpeed: 2.6,
    castShadow: false,
  });
  const gull2 = placeSprite('seagull_glide', {
    x: -1.2,
    y: 5.95,
    z: -3.2,
    height: 0.86,
    flipX: true,
    swayAmp: 0.05,
    swaySpeed: 2.4,
    phase: 2.2,
    castShadow: false,
  });

  // =========================================================================
  // 7. Sculptural Pines, Coastal Boulders, Drifting Clouds & Ambient Motes
  // =========================================================================
  const treeCoords = [
    [-4.3, 0.94, -2.0, 1.02],
    [-4.9, 0.94, 0.4, 0.86],
    [-3.85, 0.94, 2.25, 0.94],
    [1.6, 0.94, -3.35, 1.08],
    [5.35, 0.94, 0.55, 0.90],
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
      const cone = cylMesh(
        0.04,
        rad * sc,
        h * sc,
        craftStyle === 'woodblock' ? 6 : 12,
        tIdx % 2 === 0 ? pal.grass2 : pal.grass1,
      );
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

  // Floating warm amber firefly motes
  const motes = [];
  const moteMat = new THREE.MeshBasicMaterial({
    color: '#fde68a',
    transparent: true,
    opacity: craftStyle === 'papercut' ? 0.88 : 0.45,
  });
  const moteGeo = new THREE.SphereGeometry(0.055, 8, 8);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const rad = 2.6 + (i % 4) * 1.15;
    const bx = Math.cos(a) * rad + (i % 2 === 0 ? -0.4 : 1.2);
    let bz = Math.sin(a) * (rad * 0.72) - 0.5;
    // Keep firefly motes clear of the front studio plaque corridor
    if (bx > -3.1 && bx < 0.3 && bz > -0.3 && bz < 2.2) {
      bz = -2.4 - (i % 3) * 0.65;
    }
    const by = 1.65 + (i % 5) * 0.42;
    const mote = new THREE.Mesh(moteGeo, moteMat);
    mote.position.set(bx, by, bz);
    root.add(mote);
    motes.push({ mesh: mote, bx, by, bz, phase: i * 1.17 });
  }

  function updateIdle(t = 0) {
    // 1. Coastal sailboat orbit + wave bobbing + wake ring pulse
    const boost = t < boatSpeedBoost ? 1.8 : 1.0;
    const angle = t * 0.34 * boost + 0.55;
    const rx = 8.75;
    const rz = 6.15;
    const bx = Math.cos(angle) * rx;
    const bz = Math.sin(angle) * rz;
    const dx = -Math.sin(angle) * rx;
    const dz = Math.cos(angle) * rz;
    boat.position.set(bx, 0.275 + Math.sin(t * 2.4) * 0.025, bz);
    const boatYaw = Math.atan2(-dz, dx);
    boat.rotation.y = boatYaw;
    boat.rotation.z = Math.sin(t * 2.1) * 0.038;

    // Dual staggered smooth feathered wakes on flat water surface (0 -> peak -> 0 opacity)
    const wakePeakOpacity = craftStyle === 'papercut' ? 0.38 : 0.62;
    const updateWake = (wake, u) => {
      const sc = 0.80 + u * 0.58;
      wake.group.position.set(bx, 0.272, bz);
      wake.group.rotation.y = boatYaw;
      wake.group.scale.set(sc, 1, sc);
      wake.mat.opacity = Math.sin(u * Math.PI) * wakePeakOpacity;
    };
    updateWake(wakeA, (t * 0.42) % 1);
    updateWake(wakeB, (t * 0.42 + 0.5) % 1);

    // 2. Breathing shoreline foam rings
    const f1 = 1 + Math.sin(t * 1.4) * 0.022;
    foamInner.scale.set(f1, f1, 1);
    foamMatInner.opacity = (craftStyle === 'papercut' ? 0.22 : 0.36) + Math.sin(t * 1.4) * 0.08;
    const f2 = 1 + Math.sin(t * 1.4 - 1.1) * 0.028;
    foamOuter.scale.set(f2, f2, 1);
    foamMatOuter.opacity = (craftStyle === 'papercut' ? 0.14 : 0.22) + Math.sin(t * 1.4 - 1.1) * 0.06;

    // 3. Lighthouse rotating beacon
    const lhSpeed = t < lhSpinBoost ? 3.2 : 1.15;
    beaconGroup.rotation.y = t * lhSpeed;

    // 4. Chimney puffs gentle drift
    puffs.forEach((p) => {
      const cycle = ((t * 0.45 + p.phase) % 3) / 3;
      p.mesh.position.y = p.baseY + cycle * 1.1;
      const sc = 0.7 + Math.sin(cycle * Math.PI) * 0.55;
      p.mesh.scale.setScalar(sc);
    });

    // 5. Sprites gentle breeze sway, poke bounce & gliding seagulls
    spriteAnims.forEach((sp) => {
      if (sp === gull1 || sp === gull2) return;
      sp.group.rotation.z = Math.sin(t * sp.swaySpeed + sp.phase) * sp.swayAmp;
      let yOffset = sp.bobAmp ? Math.sin(t * 2.1 + sp.phase) * sp.bobAmp : 0;
      let sc = 1;
      if (t < sp.pokeUntil) {
        const u = 1 - (sp.pokeUntil - t) / 0.72;
        const pop = Math.sin(u * Math.PI * 2) * (1 - u);
        yOffset += Math.max(0, pop) * 0.24;
        sc = 1 + pop * 0.1;
      }
      sp.group.position.y = sp.baseY + yOffset;
      sp.group.scale.set(1 / Math.sqrt(sc), sc, 1 / Math.sqrt(sc));
    });

    const g1A = t * 0.48;
    gull1.group.position.set(Math.cos(g1A) * 4.4 + 0.6, 5.45 + Math.sin(t * 1.8) * 0.22, Math.sin(g1A) * 2.8 - 1.2);
    gull1.group.rotation.y = -g1A * 0.35 + Math.sin(t * 0.8) * 0.12;
    gull1.group.rotation.z = Math.sin(t * 2.4) * 0.08;

    const g2A = -t * 0.38 + 3.4;
    gull2.group.position.set(Math.cos(g2A) * 4.8 - 2.2, 6.15 + Math.cos(t * 1.5) * 0.2, Math.sin(g2A) * 2.8 - 2.6);
    gull2.group.rotation.y = Math.sin(t * 0.6) * 0.2;
    gull2.group.rotation.z = Math.cos(t * 2.2) * 0.07;

    // 6. Sculpted tree wind sway, clouds & firefly motes
    trees.forEach((tr) => {
      tr.group.rotation.z = Math.sin(t * 1.4 + tr.phase) * 0.025;
      tr.group.rotation.x = Math.cos(t * 1.1 + tr.phase) * 0.018;
    });
    clouds.forEach((cl) => {
      cl.group.position.x = cl.baseX + Math.sin(t * 0.28 + cl.phase) * 0.75;
      cl.group.position.y = cl.baseY + Math.cos(t * 0.65 + cl.phase) * 0.12;
    });
    motes.forEach((mt) => {
      mt.mesh.position.x = mt.bx + Math.sin(t * 0.9 + mt.phase) * 0.32;
      mt.mesh.position.y = mt.by + Math.sin(t * 1.3 + mt.phase) * 0.24;
      mt.mesh.position.z = mt.bz + Math.cos(t * 0.8 + mt.phase) * 0.28;
      const ms = 0.65 + Math.sin(t * 2.6 + mt.phase) * 0.4;
      mt.mesh.scale.setScalar(Math.max(0.2, ms));
    });

    // 7. Poked studio squash-stretch bounce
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
