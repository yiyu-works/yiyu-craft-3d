# Third-Party Notices & Attribution

**`yiyu-craft-3d`** builds upon and extends open-source MIT-licensed work:

1. **`lampooo/handcraft-3d-studio`** (MIT License)
   - Repository: https://github.com/lampooo/handcraft-3d-studio
   - Core Three.js craft rendering architecture (`paperkit-3d.js`, `paperkit-2d.js`, `paper-motion.js`, `paper-sound.js`, `craft-artist.js`, `paints-craft.js`, `actor-choreo.js`, `stage-scene.js`, `popup-book.js`), craft rules, narration & poster/video scripts.
2. **`xikhar/papercraft`** (MIT License)
   - Upstream Three.js pop-up papercraft foundation.

Original `yiyu-craft-3d` additions & improvements by **一鱼 · YIYU®**:
- 4th architectural laser-cut craft style (`woodblock` — 榫卯木艺) across `craft-artist.js`, `stage-scene.js`, `paints-craft.js`, and `extract_sprites.py`.
- 2 modern exhibition gallery themes (`yiyu-paper`, `obsidian-museum`) in `themes.js`.
- Offline 48kHz procedural craft music synthesizer (`scripts/synth_bgm.py`).
- One-command project scaffolder (`scripts/scaffold.py`), universal WebGL + dual-viewport QA (`scripts/qa_studio.py`), and ephemeral-server all-in-one orchestrator (`scripts/studio_build.py`).
- Original 3D miniature showcase & 4-craft benchmark suite (`examples/yiyu-craft-island/`).
