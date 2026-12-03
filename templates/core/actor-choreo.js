// Shared Mechanical Puppet & Miniature Diorama Choreography Engine
// Used across ALL delivery modes: Interactive 3D Scene, Pop-Up Storybook, Video & Poster Stages.
// Craft-Aware Motion + Scripted Stop-Motion Acting Timeline + Pose Replacement + Auto-Foley Export:
//   - cardstock : smooth 60fps mechanical puppet motion + 90-deg hinged fold-up + cut-paper smoke
//   - papercut  : smooth depth-layer reveal + warm amber internal backlight glow
//   - clay      : authentic STOP-MOTION animation (12fps stepped quantization, deterministic
//                 hand-sculpted micro-jitter, clay squash-and-stretch pop-on entrance,
//                 multi-pose replacement frames, non-looping timeline acting & auto-synced Foley cues)
// Zero ground halos, zero white base tabs — clean physical shadows only.
import * as THREE from 'three';
import { makeSpriteCard } from './sprite-card.js';

/** Normalize craftStyle short IDs & legacy aliases -> 'cardstock' | 'papercut' | 'clay' */
export function normalizeCraftStyle(style) {
  if (style === 'clay' || style === 'clay-felt-diorama') return 'clay';
  if (style === 'papercut' || style === 'papercut-lightbox') return 'papercut';
  return 'cardstock';
}

/** Deterministic pseudo-random [-1, 1] from integer stop-motion frame index & channel seed */
function stopJitter(frameIdx, seed) {
  const x = Math.sin(frameIdx * 127.1 + seed * 311.7) * 43758.5453123;
  return (x - Math.floor(x)) * 2 - 1;
}

/**
 * Evaluate a non-looping scripted acting timeline at quantized time `t`.
 * Supports finite dramatic beats: walk_to, hop_to, pause_look, act_burst, stretch, nuzzle, rest_purr, hold.
 * Never snaps back or loops endlessly — holds the ending pose & position cleanly between/after beats.
 */
function evalTimeline(timeline, t, baseX, baseZ, baseRotY) {
  let px = baseX;
  let py = 0.015;
  let pz = baseZ;
  let pyaw = baseRotY;
  let lx = 0, ly = 0, lz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1;
  let pose = 'default';
  let flipSign = 1;

  for (let i = 0; i < timeline.length; i++) {
    const b = timeline[i];
    const t0 = b.t0 ?? 0;
    const t1 = b.t1 ?? (t0 + 1);
    const dur = Math.max(0.05, t1 - t0);

    // Before this beat starts, stop accumulating (prior beats already set resting state)
    if (t < t0) break;

    const fromPos = b.from ?? [px, pz];
    const toPos = b.to ?? fromPos;
    if (b.flipX === true) flipSign = -1;
    else if (b.flipX === false) flipSign = 1;

    // Beat already completed -> settle cleanly into its final resting position & endPose
    if (t >= t1) {
      px = toPos[0];
      pz = toPos[1];
      if (b.endPose) pose = b.endPose;
      else if (b.pose) pose = b.pose;
      else if (Array.isArray(b.poses) && b.poses.length) pose = b.poses[0];
      lx = ly = lz = rx = ry = rz = 0;
      sx = sy = 1;
      continue;
    }

    // Active beat at normalized progress u in [0, 1)
    const u = THREE.MathUtils.clamp((t - t0) / dur, 0, 1);
    lx = ly = lz = rx = ry = rz = 0;
    sx = sy = 1;

    switch (b.action) {
      case 'walk_to': {
        const steps = Math.max(1, b.steps ?? 5);
        const easedU = u < 0.08 ? u * 0.75 : u > 0.92 ? 0.94 + (u - 0.92) * 0.75 : u;
        px = THREE.MathUtils.lerp(fromPos[0], toPos[0], easedU);
        pz = THREE.MathUtils.lerp(fromPos[1], toPos[1], easedU);

        const stepFloat = u * steps;
        const stepIdx = Math.min(steps - 1, Math.floor(stepFloat));
        const su = stepFloat - stepIdx; // [0..1) inside current footstep
        const arc = Math.sin(su * Math.PI);

        // Alternate left/right walk pose frames on every single step
        if (Array.isArray(b.poses) && b.poses.length > 0) {
          pose = b.poses[stepIdx % b.poses.length];
        } else if (b.pose) {
          pose = b.pose;
        }

        const hopAmp = b.hop ?? 0.18;
        ly += arc * hopAmp;
        // Landing footstep clay squash on the last 20% of each step, stretch mid-step
        if (su > 0.78 || su < 0.14) {
          sy = 0.91;
          sx = 1.08;
        } else {
          sy = 1.0 + arc * 0.10;
          sx = 1.0 - arc * 0.06;
        }
        // Subtle playful body waddle alternating left/right per step
        rz += (stepIdx % 2 === 0 ? 1 : -1) * arc * (b.wobble ?? 0.075);
        break;
      }

      case 'hop_to': {
        const hops = Math.max(1, b.hops ?? 2);
        const hopFloat = u * hops;
        const hopIdx = Math.min(hops - 1, Math.floor(hopFloat));
        const hu = hopFloat - hopIdx;

        // Anticipation crouch (0..0.18) -> airborne arc (0.18..0.82) -> landing squash (0.82..1.0)
        let travelFrac = hopIdx / hops;
        if (hu < 0.18) {
          const c = hu / 0.18;
          sy = 1 - c * 0.18;
          sx = 1 + c * 0.14;
        } else if (hu < 0.82) {
          const au = (hu - 0.18) / 0.64;
          travelFrac = (hopIdx + au) / hops;
          const arc = Math.sin(au * Math.PI);
          ly += arc * (b.amp ?? 0.36);
          sy = 1 + arc * 0.14;
          sx = 1 - arc * 0.09;
          rz += (0.5 - au) * 0.16 * (toPos[0] >= fromPos[0] ? -1 : 1);
        } else {
          travelFrac = (hopIdx + 1) / hops;
          const lu = (hu - 0.82) / 0.18;
          const sq = Math.sin(lu * Math.PI);
          sy = 1 - sq * 0.16;
          sx = 1 + sq * 0.14;
        }
        px = THREE.MathUtils.lerp(fromPos[0], toPos[0], travelFrac);
        pz = THREE.MathUtils.lerp(fromPos[1], toPos[1], travelFrac);
        if (Array.isArray(b.poses) && b.poses.length) pose = b.poses[hopIdx % b.poses.length];
        else if (b.pose) pose = b.pose;
        break;
      }

      case 'pause_look': {
        if (b.pose) pose = b.pose;
        // Crisp stop-motion curious head tilt: snap in -> hold -> optional slight bounce settle
        const tilt = b.tilt ?? 0.13;
        if (u < 0.22) {
          const k = u / 0.22;
          rz += k * tilt;
          sy = 1 + k * 0.05;
          sx = 1 - k * 0.04;
          ly += k * 0.05;
        } else if (u < 0.78) {
          rz += tilt + Math.sin((u - 0.22) * Math.PI * 2) * 0.018;
          sy = 1.03;
          sx = 0.98;
        } else if (b.returnNeutral !== false) {
          const k = 1 - (u - 0.78) / 0.22;
          rz += k * tilt;
        } else {
          rz += tilt;
        }
        break;
      }

      case 'act_burst': {
        // Finite count of grooming/licking/nodding bursts with natural human-like pauses (NO endless loop)
        if (b.pose) pose = b.pose;
        const count = Math.max(1, b.count ?? 2);
        const pauseFrac = b.pauseFrac ?? 0.26;
        const activeFrac = 1 - pauseFrac;
        if (u < activeFrac) {
          const bu = (u / activeFrac) * count;
          const localU = bu - Math.floor(bu);
          const stroke = Math.sin(localU * Math.PI);
          ly += stroke * (b.hop ?? 0.09);
          rz += Math.sin(localU * Math.PI * 2) * (b.tilt ?? 0.09);
          sy = 1 + (stroke - 0.3) * 0.09;
          sx = 1 - (stroke - 0.3) * 0.07;
        } else {
          // Calm beat pause after finishing the burst
          const pu = (u - activeFrac) / Math.max(0.01, pauseFrac);
          if (b.pausePose) pose = b.pausePose;
          sy = 1 + Math.sin(pu * Math.PI) * 0.025;
          sx = 1 - Math.sin(pu * Math.PI) * 0.02;
        }
        break;
      }

      case 'stretch': {
        if (b.pose) pose = b.pose;
        const amp = b.amp ?? 0.15;
        // Slow inhale stretch up -> peak hold -> cozy exhale settle
        const curve = u < 0.55
          ? Math.sin((u / 0.55) * Math.PI * 0.5)
          : Math.cos(((u - 0.55) / 0.45) * Math.PI * 0.5);
        sy = 1 + curve * amp;
        sx = 1 - curve * amp * 0.65;
        ly += curve * 0.06;
        rz += curve * (b.tilt ?? -0.05);
        break;
      }

      case 'nuzzle': {
        if (b.pose) pose = b.pose;
        const count = Math.max(1, b.count ?? 2);
        const dirX = b.dirX ?? 0.18;
        const nu = (u * count) % 1;
        const rub = Math.sin(nu * Math.PI);
        lx += rub * dirX;
        rz += rub * (dirX >= 0 ? -0.10 : 0.10);
        sy = 1 - rub * 0.05;
        sx = 1 + rub * 0.05;
        break;
      }

      case 'rest_purr': {
        if (b.pose) pose = b.pose;
        const breath = Math.sin(u * Math.PI * 2 * (b.cycles ?? 1.5));
        const amp = b.amp ?? 0.045;
        sy = 1 + breath * amp;
        sx = 1 - breath * amp * 0.72;
        rz += Math.sin(u * Math.PI) * (b.tilt ?? 0.03);
        break;
      }

      case 'hold':
      default: {
        if (b.pose) pose = b.pose;
        px = toPos[0];
        pz = toPos[1];
        const bth = Math.sin(u * Math.PI * 2) * 0.018;
        sy = 1 + bth;
        sx = 1 - bth * 0.7;
        break;
      }
    }
    break;
  }

  return { px, py, pz, pyaw, lx, ly, lz, rx, ry, rz, sx, sy, pose, flipSign };
}

/**
 * Automatically derive frame-accurate Procedural Foley SFX cues from every actor's scripted timeline.
 * Returns sorted array of { type, time, pan, pitch, gain, dur? } ready for render_video.py.
 */
export function collectTimelineSfxCues(anims, { timeOffset = 0 } = {}) {
  const cues = [];
  for (const a of anims) {
    if (a.type !== 'sprite' || !Array.isArray(a.timeline)) continue;
    let curX = a.actor.baseX;
    for (const b of a.timeline) {
      if (b.mute === true) continue;
      const t0 = (b.t0 ?? 0) + timeOffset;
      const t1 = (b.t1 ?? (b.t0 + 1)) + timeOffset;
      const dur = Math.max(0.05, t1 - t0);
      const fromX = b.from ? b.from[0] : curX;
      const toX = b.to ? b.to[0] : fromX;
      const panAt = (u) => Number(THREE.MathUtils.clamp(THREE.MathUtils.lerp(fromX, toX, u) / 9.5, -0.6, 0.6).toFixed(2));
      const baseGain = b.sfxGain ?? 0.85;

      switch (b.action) {
        case 'walk_to': {
          const steps = Math.max(1, b.steps ?? 5);
          const sfxType = b.sfx ?? 'paw_step';
          for (let s = 0; s < steps; s++) {
            // Sound hits exactly on foot contact (78% into each step arc)
            const u = (s + 0.76) / steps;
            cues.push({
              type: sfxType,
              time: Number((t0 + u * dur).toFixed(3)),
              pan: panAt(u),
              pitch: s % 2 === 0 ? 0.96 : 1.07,
              gain: Number((baseGain * (0.86 + (s % 2) * 0.14)).toFixed(2)),
            });
          }
          break;
        }
        case 'hop_to': {
          const hops = Math.max(1, b.hops ?? 2);
          for (let h = 0; h < hops; h++) {
            const uJump = (h + 0.18) / hops;
            const uLand = (h + 0.82) / hops;
            cues.push({
              type: b.sfxJump ?? 'jump_up',
              time: Number((t0 + uJump * dur).toFixed(3)),
              pan: panAt(uJump),
              pitch: 0.98 + h * 0.06,
              gain: Number((baseGain * 0.82).toFixed(2)),
            });
            cues.push({
              type: b.sfxLand ?? 'land_thud',
              time: Number((t0 + uLand * dur).toFixed(3)),
              pan: panAt(uLand),
              pitch: 1.0 - h * 0.04,
              gain: Number((baseGain * 0.92).toFixed(2)),
            });
          }
          break;
        }
        case 'pause_look': {
          if (b.sfx !== null) {
            cues.push({
              type: b.sfx ?? 'head_tilt',
              time: Number((t0 + 0.05).toFixed(3)),
              pan: panAt(0.5),
              pitch: b.sfxPitch ?? 1.05,
              gain: Number((baseGain * 0.78).toFixed(2)),
            });
          }
          break;
        }
        case 'act_burst': {
          const count = Math.max(1, b.count ?? 2);
          const activeFrac = 1 - (b.pauseFrac ?? 0.26);
          const sfxType = b.sfx ?? 'lick_brush';
          for (let k = 0; k < count; k++) {
            const u = ((k + 0.35) / count) * activeFrac;
            cues.push({
              type: sfxType,
              time: Number((t0 + u * dur).toFixed(3)),
              pan: panAt(0.5),
              pitch: 0.95 + (k % 3) * 0.08,
              gain: Number((baseGain * 0.88).toFixed(2)),
            });
          }
          break;
        }
        case 'stretch': {
          cues.push({
            type: b.sfx ?? 'stretch_creak',
            time: Number((t0 + 0.08).toFixed(3)),
            dur: Number(Math.min(0.9, dur * 0.72).toFixed(2)),
            pan: panAt(0.5),
            gain: Number((baseGain * 0.76).toFixed(2)),
          });
          break;
        }
        case 'nuzzle': {
          const count = Math.max(1, b.count ?? 2);
          for (let k = 0; k < count; k++) {
            const u = (k + 0.35) / count;
            cues.push({
              type: b.sfx ?? 'felt_brush',
              time: Number((t0 + u * dur).toFixed(3)),
              dur: 0.28,
              pan: panAt(0.5),
              gain: Number((baseGain * 0.74).toFixed(2)),
            });
          }
          if (b.meowAt != null) {
            cues.push({
              type: 'soft_meow',
              time: Number((t0 + b.meowAt * dur).toFixed(3)),
              pan: panAt(0.5),
              pitch: b.meowPitch ?? 1.04,
              gain: Number((baseGain * 0.84).toFixed(2)),
            });
          }
          break;
        }
        case 'rest_purr': {
          cues.push({
            type: b.sfx ?? 'purr_hum',
            time: Number((t0 + 0.12).toFixed(3)),
            dur: Number(Math.max(0.55, dur * 0.82).toFixed(2)),
            pan: panAt(0.5),
            gain: Number((baseGain * 0.78).toFixed(2)),
          });
          break;
        }
        default:
          break;
      }
      curX = toX;
    }
  }
  cues.sort((x, y) => x.time - y.time);
  return cues;
}

export function addSpritePop(parent, anims, actors, key, {
  x = 0, z = 0, height = 2.2, rotY = 0, flipX = false,
  delay = 0.25, swayAmp = 0.015, swayPhase = 0, paperNormal = null, thickness = null,
  craftStyle = 'cardstock', // 'cardstock' | 'papercut' | 'clay' (legacy aliases auto-normalized)
  stopMotionFps = 12,       // Used when craftStyle === 'clay'
  poses = null,                        // Optional { default: 'key0', walkL: 'key1', walkR: 'key2', ... }
  timeline = null,                     // Optional scripted non-looping acting beats array
  motion = null,
  paraFocus = null,
  interactive = false,
  hotspot = null, // Optional { title, body, badge } popup card when clicked in Interactive Scene mode
} = {}) {
  const isStopMotion = normalizeCraftStyle(craftStyle) === 'clay';
  const resolvedThickness = thickness ?? (isStopMotion ? 0.11 : 0.06);

  const pivot = new THREE.Group();
  pivot.position.set(x, 0.015, z);
  pivot.rotation.y = rotY;

  const stageNode = new THREE.Group();
  const poseMap = new Map();
  let primaryCard = null;

  if (poses && typeof poses === 'object') {
    const entries = Object.entries(poses);
    for (const [poseName, spriteKey] of entries) {
      const c = makeSpriteCard(spriteKey, { height, thickness: resolvedThickness, paperNormal, flipX });
      c.visible = poseName === 'default' || (!poses.default && !primaryCard);
      stageNode.add(c);
      poseMap.set(poseName, c);
      if (c.visible && !primaryCard) primaryCard = c;
    }
    if (!poseMap.has('default')) {
      const c = makeSpriteCard(key, { height, thickness: resolvedThickness, paperNormal, flipX });
      c.visible = !primaryCard;
      stageNode.add(c);
      poseMap.set('default', c);
      if (!primaryCard) primaryCard = c;
    }
  } else {
    primaryCard = makeSpriteCard(key, { height, thickness: resolvedThickness, paperNormal, flipX });
    stageNode.add(primaryCard);
    poseMap.set('default', primaryCard);
  }
  pivot.add(stageNode);

  let activePose = 'default';
  function setPose(name) {
    const resolved = poseMap.has(name) ? name : 'default';
    if (resolved === activePose) return;
    for (const [k, meshGrp] of poseMap.entries()) {
      meshGrp.visible = k === resolved;
    }
    activePose = resolved;
  }

  let burst = null;
  const pokeState = { time: -10, lastParaBoost: -1 };
  const actorSeed = Math.abs((x * 13.7 + z * 29.3 + swayPhase * 7.1) % 97) + 1.3;
  const actor = {
    key, pivot, stageNode, card: primaryCard, poseMap, setPose,
    baseX: x, baseZ: z, baseRotY: rotY, height,
    craftStyle, motion, timeline, paraFocus, hotspot,
    interactive: interactive || Boolean(paraFocus) || Boolean(hotspot) || key.startsWith('char_') || key.startsWith('cat_'),
    poke(nowSec) {
      pokeState.time = nowSec;
      if (!burst) {
        burst = new THREE.Group();
        const starGeo = isStopMotion
          ? new THREE.IcosahedronGeometry(0.15, 1)
          : new THREE.OctahedronGeometry(0.16, 0);
        const starMat = new THREE.MeshBasicMaterial({
          color: isStopMotion ? '#ffbe6b' : '#ffd966',
          transparent: true, opacity: 0.95,
        });
        for (let i = 0; i < 6; i++) {
          const s = new THREE.Mesh(starGeo, starMat.clone());
          s.userData.ang = (i / 6) * Math.PI * 2 + 0.3;
          s.userData.rad = 0.45 + (i % 2) * 0.25;
          burst.add(s);
        }
        pivot.add(burst);
      }
      burst.visible = true;
    },
  };

  if (actor.interactive) {
    stageNode.traverse((o) => { if (o.isMesh) o.userData.actor = actor; });
    actors.push(actor);
  }
  parent.add(pivot);

  anims.push({
    type: 'sprite',
    craftStyle,
    timeline,
    actor, node: pivot, stageNode, delay, swayAmp, swayPhase, pokeState,
    setFold(p) {
      const lp = THREE.MathUtils.clamp((p - delay) / Math.max(0.08, 1 - delay), 0, 1);
      if (isStopMotion) {
        pivot.rotation.x = 0;
        pivot.visible = lp > 0.05;
        if (lp <= 0.05) return;
        const step = Math.min(4, Math.floor(lp * 5));
        const sxTable = [0.42, 0.84, 1.14, 0.96, 1.0];
        const syTable = [0.30, 1.18, 0.88, 1.04, 1.0];
        const lyTable = [0.0,  0.22, 0.0,  0.04, 0.0];
        pivot.position.set(x, 0.015, z);
        pivot.rotation.y = rotY;
        stageNode.position.set(0, lyTable[step], 0);
        stageNode.rotation.set(0, 0, step === 1 ? 0.05 : step === 2 ? -0.04 : 0);
        stageNode.scale.set(sxTable[step], syTable[step], sxTable[step]);
      } else {
        const eased = 1 - Math.pow(1 - lp, 3);
        pivot.rotation.x = -(1 - eased) * (Math.PI * 0.495);
        pivot.visible = lp > 0.008;
        if (lp < 0.9) {
          pivot.position.set(x, 0.015, z);
          pivot.rotation.y = rotY;
          stageNode.position.set(0, 0, 0);
          stageNode.rotation.set(0, 0, 0);
          stageNode.scale.set(1, 1, 1);
        }
      }
    },
    updateMotion(tRaw, s, activePara = -1) {
      const fps = Math.max(6, stopMotionFps);
      const frameIdx = isStopMotion ? Math.floor(tRaw * fps) : 0;
      const t = isStopMotion ? frameIdx / fps : tRaw;

      const isFocused = Array.isArray(paraFocus) && paraFocus.includes(activePara);
      if (isFocused && pokeState.lastParaBoost !== activePara) {
        pokeState.lastParaBoost = activePara;
        if (activePara >= 0) pokeState.time = tRaw - 0.02;
      } else if (!isFocused) {
        pokeState.lastParaBoost = -1;
      }
      const boost = isFocused ? 1.42 : 1.0;

      let px = x, py = 0.015, pz = z, pyaw = rotY;
      let lx = 0, ly = 0, lz = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, flipSign = 1;

      if (Array.isArray(timeline) && timeline.length > 0) {
        // Non-looping scripted acting timeline takes precedence
        const st = evalTimeline(timeline, t, x, z, rotY);
        px = st.px; py = st.py; pz = st.pz; pyaw = st.pyaw;
        lx = st.lx; ly = st.ly; lz = st.lz;
        rx = st.rx; ry = st.ry; rz = st.rz;
        sx = st.sx; sy = st.sy; flipSign = st.flipSign;
        setPose(st.pose);
      } else {
        const m = motion;
        if (m) {
          const ph = m.phase ?? swayPhase;
          const spd = m.speed ?? 1.0;
          switch (m.type) {
            case 'walk':
            case 'cart': {
              const [fx, fz] = m.from;
              const [tx, tz] = m.to;
              let u = (t * spd * 0.14 + ph) % 1;
              let facingSign = 1;
              if (m.loop === 'pingpong') {
                const tri = (t * spd * 0.14 + ph) % 2;
                if (tri <= 1) { u = tri; facingSign = 1; } else { u = 2 - tri; facingSign = -1; }
                u = 0.5 - 0.5 * Math.cos(u * Math.PI);
              }
              px = THREE.MathUtils.lerp(fx, tx, u);
              pz = THREE.MathUtils.lerp(fz, tz, u);
              if (m.bridge) {
                const bd = Math.abs(px - m.bridge.xCenter);
                if (bd < m.bridge.halfSpan) {
                  const bu = bd / m.bridge.halfSpan;
                  const arch = Math.pow(Math.cos(bu * Math.PI * 0.5), 1.35);
                  py += arch * m.bridge.height;
                  rz += (px < m.bridge.xCenter ? 1 : -1) * Math.sin(bu * Math.PI) * 0.09;
                  if (m.bridge.frontZ !== undefined) pz = THREE.MathUtils.lerp(pz, m.bridge.frontZ, arch);
                }
              }
              const stepFreq = m.type === 'cart' ? 7.5 : 5.8 * spd;
              const step = Math.abs(Math.sin(t * stepFreq + ph * 6));
              ly += step * (m.hop ?? (m.type === 'cart' ? 0.06 : 0.14)) * boost;
              rz += Math.sin(t * stepFreq + ph * 6) * (m.wobble ?? (m.type === 'cart' ? 0.04 : 0.085)) * boost;
              if (isStopMotion) {
                sy = 0.94 + step * 0.14;
                sx = 1.06 - step * 0.10;
              }
              if (m.loop === 'pingpong' && facingSign < 0) ry += -0.22;
              if (m.loop !== 'pingpong') {
                const edge = Math.min(u / 0.08, (1 - u) / 0.08, 1);
                sx *= 0.72 + 0.28 * edge; sy *= 0.72 + 0.28 * edge;
              }
              break;
            }
            case 'stop_hop': {
              const [fx, fz] = m.from || [x, z];
              const [tx, tz] = m.to || [x, z];
              const hops = m.hops ?? 4;
              const rawU = (t * spd * 0.22 + ph) % 1;
              const u = m.loop === 'pingpong'
                ? (rawU < 0.5 ? rawU * 2 : (1 - rawU) * 2)
                : rawU;
              px = THREE.MathUtils.lerp(fx, tx, u);
              pz = THREE.MathUtils.lerp(fz, tz, u);
              const hopPhase = (u * hops) % 1;
              const arc = Math.sin(hopPhase * Math.PI);
              ly += arc * (m.amp ?? 0.32) * boost;
              sy = hopPhase < 0.18 || hopPhase > 0.82 ? 0.86 : 1 + arc * 0.14;
              sx = hopPhase < 0.18 || hopPhase > 0.82 ? 1.12 : 1 - arc * 0.09;
              rz += (hopPhase - 0.5) * 0.14 * boost;
              break;
            }
            case 'clay_breathe': {
              const b = Math.sin(t * 2.2 * spd + ph);
              const amp = (m.amp ?? 0.055) * boost;
              sy = 1 + b * amp;
              sx = 1 - b * amp * 0.75;
              rz += Math.sin(t * 1.1 * spd + ph) * (m.tilt ?? 0.045) * boost;
              break;
            }
            case 'wiggle_step': {
              const beat = Math.sin(t * 4.8 * spd + ph);
              const absB = Math.abs(beat);
              ly += absB * (m.hop ?? 0.11) * boost;
              rz += beat * (m.tilt ?? 0.09) * boost;
              sy = 1 + (absB - 0.35) * 0.10 * boost;
              sx = 1 - (absB - 0.35) * 0.08 * boost;
              break;
            }
            case 'weave': {
              const cyc = Math.sin(t * 3.8 * spd + ph);
              lx += cyc * (m.ampX ?? 0.14) * boost; rz += cyc * (m.ampRot ?? 0.06) * boost; ly += Math.abs(cyc) * 0.04 * boost;
              break;
            }
            case 'bow': {
              const bowEase = Math.pow(Math.max(0, Math.sin(t * 1.85 * spd + ph)), 1.8);
              rx += bowEase * (m.depth ?? 0.34) * boost; ly -= bowEase * 0.05; sy = 1 - bowEase * 0.06; sx = 1 + bowEase * 0.04;
              break;
            }
            case 'hawk': {
              const b = Math.abs(Math.sin(t * 4.4 * spd + ph));
              ly += b * (m.hop ?? 0.20) * boost; rz += Math.sin(t * 4.4 * spd + ph) * (m.tilt ?? 0.11) * boost;
              ry += Math.sin(t * 1.9 * spd + ph) * (m.turn ?? 0.28) * boost; sy = 1 + b * 0.055; sx = 1 - b * 0.035;
              break;
            }
            case 'write': {
              lx += Math.sin(t * 5.2 * spd + ph) * 0.11 * boost; lz += Math.cos(t * 2.6 * spd + ph) * 0.06 * boost;
              rx += 0.10 + Math.sin(t * 3.5 * spd + ph) * 0.06 * boost; rz += Math.sin(t * 5.2 * spd + ph) * 0.07 * boost;
              break;
            }
            case 'read': {
              rz += Math.sin(t * 2.4 * spd + ph) * 0.095 * boost; rx += Math.sin(t * 4.8 * spd + ph) * 0.055 * boost;
              ly += Math.abs(Math.sin(t * 2.4 * spd + ph)) * 0.04 * boost;
              if (isStopMotion) {
                const sq = Math.sin(t * 4.8 * spd + ph) * 0.045;
                sy = 1 + sq; sx = 1 - sq * 0.7;
              }
              break;
            }
            case 'worry': {
              ry += Math.sin(t * 2.1 * spd + ph) * 0.20 * boost; rz += Math.sin(t * 1.2 * spd + ph) * 0.045 * boost;
              sy = 1 + Math.sin(t * 1.4 + ph) * 0.025;
              break;
            }
            case 'lecture': {
              rx += Math.max(0, Math.sin(t * 1.7 * spd + ph)) * 0.09 * boost; ry += Math.sin(t * 1.1 * spd + ph) * 0.18 * boost;
              ly += Math.sin(t * 1.7 * spd + ph) * 0.035 * boost;
              break;
            }
            case 'curious': {
              px += Math.sin(t * 1.05 * spd + ph) * (m.rangeX ?? 0.65);
              ly += Math.abs(Math.sin(t * 4.6 * spd + ph)) * 0.15 * boost;
              rz += Math.sin(t * 4.6 * spd + ph) * 0.08 * boost; ry += Math.sin(t * 1.8 * spd + ph) * 0.24;
              if (isStopMotion) {
                const sq = Math.abs(Math.sin(t * 4.6 * spd + ph));
                sy = 0.94 + sq * 0.12; sx = 1.05 - sq * 0.09;
              }
              break;
            }
            case 'hop': {
              const h = Math.abs(Math.sin(t * 4.0 * spd + ph));
              ly += h * (m.amp ?? 0.18) * boost;
              rz += Math.sin(t * 4.0 * spd + ph) * 0.085 * boost;
              if (isStopMotion) { sy = 0.92 + h * 0.16; sx = 1.08 - h * 0.12; }
              break;
            }
            case 'grow': {
              sy = 1 + Math.sin(t * 1.8 * spd + ph) * 0.045 * boost; sx = 1 + Math.cos(t * 1.5 * spd + ph) * 0.025 * boost;
              rz += Math.sin(t * 1.3 + ph) * 0.035;
              break;
            }
            case 'peck': {
              const pk = Math.pow(Math.max(0, Math.sin(t * 5.2 + ph)), 3);
              rx += pk * 0.28; ly += pk * 0.04;
              break;
            }
            default:
              rz += Math.sin(t * (m.speed ?? 1.5) + ph) * (m.amp ?? swayAmp);
          }
        } else if (isStopMotion) {
          const b = Math.sin(t * 1.6 + swayPhase);
          sy = 1 + b * 0.018;
          sx = 1 - b * 0.014;
        } else if (swayAmp > 0) {
          rz += Math.sin(t * 1.55 + swayPhase) * swayAmp;
        }
      }

      // Deterministic subtle hand-sculpted stop-motion micro-jitter
      if (isStopMotion) {
        const jScale = motion?.jitter ?? 0.72;
        lx += stopJitter(frameIdx, actorSeed + 1.1) * 0.009 * jScale;
        ly += Math.max(0, stopJitter(frameIdx, actorSeed + 2.3)) * 0.006 * jScale;
        rz += stopJitter(frameIdx, actorSeed + 3.7) * 0.010 * jScale;
        const jSq = stopJitter(frameIdx, actorSeed + 5.1) * 0.010 * jScale;
        sy += jSq;
        sx -= jSq * 0.75;
      }

      const dtPoke = (isStopMotion ? Math.floor((tRaw - pokeState.time) * fps) / fps : (tRaw - pokeState.time));
      if (dtPoke >= 0 && dtPoke < 0.85) {
        const u = dtPoke / 0.85;
        ly += Math.sin(u * Math.PI) * Math.exp(-u * 1.4) * (isStopMotion ? 0.56 : 0.72);
        rz += Math.sin(u * Math.PI * 4) * (1 - u) * 0.16;
        const squash = Math.sin(u * Math.PI * 2) * (1 - u) * (isStopMotion ? 0.16 : 0.12);
        sy += squash; sx -= squash * 0.72;
        if (burst) {
          burst.visible = true;
          burst.children.forEach((star, idx) => {
            const r = star.userData.rad * (0.4 + u * 1.5);
            const a = star.userData.ang + u * 1.8;
            star.position.set(Math.cos(a) * r, height * 0.78 + u * 1.35 + (idx % 2) * 0.2, Math.sin(a) * r * 0.45);
            star.rotation.set(u * 5, u * 4, idx);
            star.scale.setScalar(Math.max(0.01, Math.sin(u * Math.PI) * 1.15));
            star.material.opacity = 1 - u;
          });
        }
      } else if (burst) {
        burst.visible = false;
      }

      pivot.position.set(THREE.MathUtils.lerp(x, px, s), THREE.MathUtils.lerp(0.015, py, s), THREE.MathUtils.lerp(z, pz, s));
      pivot.rotation.y = pyaw;
      stageNode.position.set(lx * s, ly * s, lz * s);
      stageNode.rotation.set(rx * s, ry * s, rz * s);
      stageNode.scale.set((1 + (sx - 1) * s) * flipSign, 1 + (sy - 1) * s, 1);
    },
  });
  return pivot;
}

/** Flat cut-paper chimney smoke puffs (for cardstock & papercut) */
export function addSmokePuffs(parent, anims, { x, y, z, count = 5, color = '#faf4e6' } = {}) {
  const grp = new THREE.Group();
  const puffs = [];
  const geo = new THREE.CircleGeometry(0.28, 10);
  const matBase = new THREE.MeshStandardMaterial({ color, roughness: 0.95, transparent: true, opacity: 0.85, side: THREE.DoubleSide });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, matBase.clone());
    grp.add(m);
    puffs.push({ mesh: m, offset: i / count });
  }
  parent.add(grp);
  anims.push({
    type: 'smoke', node: grp, puffs,
    setFold(p) { const lp = THREE.MathUtils.clamp((p - 0.55) / 0.45, 0, 1); grp.visible = lp > 0.05; grp.scale.setScalar(Math.max(0.01, lp)); },
    updateMotion(t) {
      for (const pf of puffs) {
        const u = (t * 0.28 + pf.offset) % 1;
        pf.mesh.position.set(x + Math.sin(u * Math.PI * 2 + pf.offset * 6) * 0.26 + u * 0.45, y + u * 2.15, z - u * 0.25);
        const sc = 0.42 + u * 1.15;
        pf.mesh.scale.set(sc * 1.15, sc * 0.88, 1);
        pf.mesh.material.opacity = Math.sin(u * Math.PI) * 0.78;
      }
    },
  });
}

/** Fluffy 3D cotton-wool smoke puffs with authentic 12fps stop-motion stepping (clay) */
export function addCottonSmokePuffs(parent, anims, { x, y, z, count = 5, stopMotionFps = 12 } = {}) {
  const grp = new THREE.Group();
  const puffs = [];
  const geo = new THREE.IcosahedronGeometry(0.24, 1);
  const matBase = new THREE.MeshStandardMaterial({ color: '#f7f4ee', roughness: 0.98, metalness: 0, transparent: true, opacity: 0.9 });
  for (let i = 0; i < count; i++) {
    const m = new THREE.Mesh(geo, matBase.clone());
    grp.add(m);
    puffs.push({ mesh: m, offset: i / count });
  }
  parent.add(grp);
  anims.push({
    type: 'smoke', node: grp, puffs,
    setFold(p) { const lp = THREE.MathUtils.clamp((p - 0.55) / 0.45, 0, 1); grp.visible = lp > 0.05; grp.scale.setScalar(Math.max(0.01, lp)); },
    updateMotion(tRaw) {
      const frameIdx = Math.floor(tRaw * stopMotionFps);
      const t = frameIdx / stopMotionFps;
      for (let i = 0; i < puffs.length; i++) {
        const pf = puffs[i];
        const u = (t * 0.26 + pf.offset) % 1;
        const jx = stopJitter(frameIdx, i * 3.1 + 0.7) * 0.04;
        const jy = stopJitter(frameIdx, i * 4.3 + 1.9) * 0.03;
        pf.mesh.position.set(x + Math.sin(u * Math.PI * 2 + pf.offset * 6) * 0.22 + u * 0.35 + jx, y + u * 2.05 + jy, z - u * 0.18);
        pf.mesh.rotation.set(u * 1.6, u * 2.1, frameIdx * 0.08);
        const sc = 0.48 + u * 1.05;
        pf.mesh.scale.set(sc * 1.06, sc * 0.94, sc);
        pf.mesh.material.opacity = Math.sin(u * Math.PI) * 0.88;
      }
    },
  });
}

/** Warm amber internal lightbox backlight (signature accent for papercut craft style) */
export function addLightboxGlow(parent, anims, { x = 0, y = 2.2, z = -3.8, color = '#ffbd59', intensity = 2.4, distance = 14 } = {}) {
  const light = new THREE.PointLight(color, intensity, distance, 1.4);
  light.position.set(x, y, z);
  parent.add(light);
  anims.push({
    type: 'glow', node: light,
    setFold(p) { light.intensity = intensity * THREE.MathUtils.clamp((p - 0.35) / 0.65, 0, 1); },
    updateMotion(t) { light.intensity = intensity * (0.92 + 0.08 * Math.sin(t * 2.1 + x)); },
  });
  return light;
}

/** Floating circular badges rising above rooflines (supports 12fps stop-motion stepping for clay) */
export function addFloatingGlyphs(parent, anims, {
  x, y, z, chars = ['仁', '礼', '书', '学'], color = '#4c3220',
  craftStyle = 'cardstock', stopMotionFps = 12,
} = {}) {
  const isStopMotion = normalizeCraftStyle(craftStyle) === 'clay';
  const grp = new THREE.Group();
  const items = [];
  for (let i = 0; i < chars.length; i++) {
    const c = document.createElement('canvas'); c.width = 96; c.height = 96;
    const g = c.getContext('2d');
    g.fillStyle = isStopMotion ? 'rgba(255, 250, 238, 0.96)' : 'rgba(251, 243, 224, 0.92)';
    g.beginPath(); g.arc(48, 48, 38, 0, Math.PI * 2); g.fill();
    g.strokeStyle = isStopMotion ? 'rgba(222, 114, 70, 0.72)' : 'rgba(182, 59, 42, 0.55)';
    g.lineWidth = isStopMotion ? 5 : 4; g.stroke();
    g.fillStyle = color;
    g.font = isStopMotion ? '800 40px "PingFang SC", "Hiragino Sans GB", sans-serif' : 'bold 42px "Songti SC", "STSong", serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(chars[i], 48, 50);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.62), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
    grp.add(mesh);
    items.push({ mesh, offset: i / chars.length, driftX: (i - (chars.length - 1) * 0.5) * 0.55 });
  }
  parent.add(grp);
  anims.push({
    type: 'glyphs', node: grp, items,
    setFold(p) { grp.visible = THREE.MathUtils.clamp((p - 0.55) / 0.45, 0, 1) > 0.05; },
    updateMotion(tRaw) {
      const t = isStopMotion ? Math.floor(tRaw * stopMotionFps) / stopMotionFps : tRaw;
      for (const it of items) {
        const u = (t * 0.22 + it.offset) % 1;
        it.mesh.position.set(x + it.driftX + Math.sin(t * 1.4 + it.offset * 6) * 0.22, y + u * 2.35, z + Math.cos(t * 1.1 + it.offset * 4) * 0.15);
        it.mesh.scale.setScalar(0.65 + Math.sin(u * Math.PI) * 0.42);
        it.mesh.material.opacity = Math.sin(u * Math.PI) * 0.88;
      }
    },
  });
}

export function updateSceneAnims(anims, t, p = 1, activePara = -1) {
  if (p < 0.85) return;
  const s = THREE.MathUtils.clamp((p - 0.85) / 0.15, 0, 1);
  for (const a of anims) {
    if (a.type === 'sprite') a.updateMotion(t, s, activePara);
    else if (a.type === 'smoke' || a.type === 'glyphs' || a.type === 'glow') a.updateMotion(t);
  }
}
