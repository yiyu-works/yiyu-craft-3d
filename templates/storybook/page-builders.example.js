// Mode B (Pop-Up Storybook) Page Builder Template
// Reuses the shared core choreography engine (./actor-choreo.js).
// Before authoring page layouts, read references/scene-craft-rules.md (5 Physics & Motion Sanity Rules).
import * as THREE from 'three';
import { makeCard, boxFold, prismFold, platform } from 'papercraft/lib/paperkit-3d.js';
import {
  makeScallopRoofPainter,
  makeThatchRoofPainter,
  makeChineseWallPainter,
  makeMountainPainter,
} from './paints-craft.js';
import {
  addSpritePop,
  addSmokePuffs,
  addCottonSmokePuffs,
  addLightboxGlow,
  addFloatingGlyphs,
  updateSceneAnims,
} from './actor-choreo.js';

export function buildPageScene(pageNum, { paper }) {
  const root = new THREE.Group();
  root.name = `page_${String(pageNum).padStart(2, '0')}`;
  const anims = [];
  const actors = [];

  // Replace with your story's folded buildings (boxFold/prismFold), mountains (makeCard),
  // animated characters (addSpritePop with motion & paraFocus), and craft-appropriate FX
  // (addSmokePuffs / addCottonSmokePuffs / addLightboxGlow / addFloatingGlyphs).
  void makeCard; void boxFold; void prismFold; void platform;
  void makeScallopRoofPainter; void makeThatchRoofPainter;
  void makeChineseWallPainter; void makeMountainPainter; void paper;
  void addSpritePop; void addSmokePuffs; void addCottonSmokePuffs;
  void addLightboxGlow; void addFloatingGlyphs;

  return {
    root,
    actors,
    setProgress(p) {
      for (const a of anims) a.setFold(p);
    },
    updateIdle(t, p, activePara = -1) {
      updateSceneAnims(anims, t, p, activePara);
    },
  };
}
