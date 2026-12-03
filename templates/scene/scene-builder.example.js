// Mode A: Miniature Diorama Builder Template (copy to scene-builder.js in your project)
// Combines shared 3D geometry primitives (paperkit-3d.js) with sprite puppets & hotspots (actor-choreo.js).
import * as THREE from 'three';
import { makeCard, boxFold, prismFold, platform } from 'papercraft/lib/paperkit-3d.js';
import {
  addSpritePop,
  addSmokePuffs,
  addCottonSmokePuffs,
  addLightboxGlow,
  addFloatingGlyphs,
  collectTimelineSfxCues,
  updateSceneAnims,
} from './actor-choreo.js';

export async function buildDiorama({ paper, craftStyle = 'cardstock' }) {
  const root = new THREE.Group();
  root.name = 'miniature_diorama';
  const anims = [];
  const actors = [];

  // Craft-specific atmospheric accents
  if (craftStyle === 'papercut') {
    addLightboxGlow(root, anims, { x: 0, y: 2.6, z: -4.2, color: '#ffbd59', intensity: 2.6 });
  }

  // Example: pass craftStyle to addSpritePop so clay automatically uses
  // authentic 12fps stop-motion stepping, micro hand-sculpt jitter & clay pop-on (NO paper folding!):
  // addSpritePop(root, anims, actors, 'hero_subject', {
  //   x: 0, z: 0.8, height: 3.4, craftStyle,
  //   motion: craftStyle === 'clay'
  //     ? { type: 'wiggle_step', speed: 1.0 } // or non-looping `timeline: [...]`
  //     : { type: 'read', speed: 1.0 },
  //   hotspot: { badge: '核心亮点', title: '主题名称', body: '这里放点击后展示的介绍文案。' },
  // });
  void makeCard; void boxFold; void prismFold; void platform; void paper;
  void addSpritePop; void addSmokePuffs; void addCottonSmokePuffs; void addFloatingGlyphs;

  return {
    root,
    actors,
    setProgress(p) { for (const a of anims) a.setFold(p); },
    updateIdle(t, p = 1, activeFocus = -1) { updateSceneAnims(anims, t, p, activeFocus); },
    getSfxCues(opts) { return collectTimelineSfxCues(anims, opts); },
  };
}
