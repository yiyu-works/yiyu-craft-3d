// Illustrated Cut-Paper 3D Sprite Card System (38 preloaded sprites)
import * as THREE from 'three';

const _texCache = new Map();
const _manifestUrl = new URL('./assets/sprites/manifest.json', import.meta.url).href;
const _manifestPromise = fetch(_manifestUrl).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));

export async function preloadAllSprites() {
  const manifest = await _manifestPromise;
  await Promise.all(
    Object.entries(manifest).map(([key, info]) =>
      loadSpriteTexture(key, new URL(info.file, import.meta.url).href)
    )
  );
  return manifest;
}

function loadSpriteTexture(key, url) {
  if (_texCache.has(key)) return Promise.resolve(_texCache.get(key));
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 8;
      tex.needsUpdate = true;
      const rec = { tex, width: img.naturalWidth, height: img.naturalHeight, aspect: img.naturalWidth / img.naturalHeight };
      _texCache.set(key, rec);
      resolve(rec);
    };
    img.onerror = reject;
    img.src = url;
  });
}

/**
 * Create a thick 3D handmade paper cutout from a preloaded sprite.
 * Grounded flush at y = 0 with visible cardstock backing & accurate alpha silhouette shadow.
 */
export function makeSpriteCard(key, {
  height = 2.2,
  thickness = 0.06,
  paperNormal = null,
  flipX = false,
  castShadow = true,
  receiveShadow = true,
  tab = false,
} = {}) {
  const rec = _texCache.get(key);
  if (!rec) throw new Error(`Sprite not preloaded: ${key}`);

  const h = height;
  const w = height * rec.aspect;
  const group = new THREE.Group();
  group.name = `sprite_${key}`;

  const frontMat = new THREE.MeshStandardMaterial({
    map: rec.tex,
    normalMap: paperNormal || null,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughness: 0.88,
    metalness: 0.0,
    alphaTest: 0.42,
    side: THREE.FrontSide,
  });

  const backMat = new THREE.MeshStandardMaterial({
    map: rec.tex,
    color: new THREE.Color('#efe4cf'),
    normalMap: paperNormal || null,
    normalScale: new THREE.Vector2(0.22, 0.22),
    roughness: 0.92,
    metalness: 0.0,
    alphaTest: 0.42,
    side: THREE.BackSide,
  });

  const coreMat = new THREE.MeshStandardMaterial({
    map: rec.tex,
    color: new THREE.Color('#f4e8d0'),
    roughness: 0.95,
    metalness: 0.0,
    alphaTest: 0.32,
    side: THREE.DoubleSide,
  });

  const geo = new THREE.PlaneGeometry(w, h);
  geo.translate(0, h * 0.5, 0);
  if (flipX) {
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
    uv.needsUpdate = true;
  }

  const front = new THREE.Mesh(geo, frontMat);
  front.position.z = thickness * 0.5;
  front.castShadow = castShadow;
  front.receiveShadow = receiveShadow;
  group.add(front);

  const mid = new THREE.Mesh(geo, coreMat);
  group.add(mid);

  const back = new THREE.Mesh(geo, backMat);
  back.position.z = -thickness * 0.5;
  back.castShadow = castShadow;
  back.receiveShadow = receiveShadow;
  group.add(back);

  if (tab) {
    const tabW = Math.min(w * 0.42, 0.85);
    const tabD = Math.min(0.24, h * 0.09);
    const tabGeo = new THREE.PlaneGeometry(tabW, tabD);
    tabGeo.rotateX(-Math.PI / 2);
    const tabMat = new THREE.MeshStandardMaterial({
      color: '#e8dbc2',
      roughness: 0.95,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });
    const tabMesh = new THREE.Mesh(tabGeo, tabMat);
    tabMesh.position.set(0, 0.015, -tabD * 0.42);
    tabMesh.receiveShadow = true;
    group.add(tabMesh);
  }

  group.userData.cardSize = { w, h };
  return group;
}
