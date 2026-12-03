"""Generic frame-accurate 3D Handcraft Video Renderer + synced SFX / BGM / optional Narration mixer.

Supports landscape 16:9 (1920x1080), portrait 9:16 (1080x1920), Xiaohongshu 3:4 (1242x1656),
and square 1:1 (1080x1080). Compatible with both Mode A (stage-scene.js) and Mode B (popup-book.js).

Expects the stage HTML to expose:
  window.__VIDEO__ = { seek(sec), duration }   (or legacy window.__PROMO__)

Outputs:
  - <out-prefix>.mp4          (full video with Pixabay BGM + optional narration + tactile SFX)
  - <out-prefix>-sfx-only.mp4 (video with clean tactile SFX only, ready for custom music swaps)
  - <out-prefix>_qa_grid.jpg  (multi-frame contact sheet for mandatory Read visual QA)

Example:
  uv run --with playwright --with numpy python render_video.py \
    --stage-url "http://127.0.0.1:8765/my-project/video/stage.html?aspect=9:16" \
    --aspect 9:16 --duration 20 --fps 30 \
    --bgm ./video/music/moonlit-blossoms-348548.mp3 --bgm-start 5.0 \
    --sfx-cues ./video/sfx_cues.json \
    --out-prefix ./outputs/my-project-9x16-20s
"""
from __future__ import annotations

import argparse
import json
import math
import shutil
import subprocess
import wave
from pathlib import Path
import numpy as np
from playwright.sync_api import sync_playwright

SR = 44100

ASPECT_PRESETS: dict[str, tuple[int, int]] = {
    "16:9": (1920, 1080),
    "9:16": (1080, 1920),
    "3:4":  (1242, 1656),
    "1:1":  (1080, 1080),
}


def _noise_whoosh(dur: float, fc_lo: float, fc_hi: float, vol: float = 0.34, seed: int = 7) -> np.ndarray:
    rng = np.random.default_rng(seed)
    n = int(SR * dur)
    raw = rng.standard_normal(n)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    spec = np.fft.rfft(raw)
    band = np.exp(-0.5 * ((freqs - (fc_lo + fc_hi) * 0.5) / ((fc_hi - fc_lo) * 0.42)) ** 2)
    shaped = np.fft.irfft(spec * band, n=n)
    shaped /= max(1e-6, np.max(np.abs(shaped)))
    env = np.sin(np.linspace(0, 1, n) * np.pi) ** 1.45
    return shaped * env * vol


def _wood_tap(pitch: float = 860.0, dur: float = 0.085, vol: float = 0.22) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * pitch * t) + 0.4 * np.sin(2 * np.pi * pitch * 1.46 * t)) * np.exp(-t * 42.0) * vol


def _soft_drum(f0: float = 115.0, f1: float = 45.0, dur: float = 0.85, vol: float = 0.60) -> np.ndarray:
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 12.0)
    phase = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(phase) * np.minimum(1.0, t / 0.008) * np.exp(-t * 5.2) * vol


def _clay_pop(f0: float = 240.0, f1: float = 690.0, dur: float = 0.13, vol: float = 0.42) -> np.ndarray:
    """Cute squishy polymer-clay 'bloop / pop' bubble sound for stop-motion pop-on entrances."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = f0 + (f1 - f0) * (1.0 - np.exp(-t * 28.0))
    phase = 2 * np.pi * np.cumsum(f) / SR
    env = np.minimum(1.0, t / 0.007) * np.exp(-t * 26.0)
    return (np.sin(phase) + 0.25 * np.sin(2.0 * phase)) * env * vol


def _soft_thud(f0: float = 165.0, f1: float = 68.0, dur: float = 0.16, vol: float = 0.44) -> np.ndarray:
    """Soft felt/clay miniature landing thump."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = f1 + (f0 - f1) * np.exp(-t * 24.0)
    phase = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(phase) * np.minimum(1.0, t / 0.004) * np.exp(-t * 22.0) * vol


def _shutter_tick(dur: float = 0.055, vol: float = 0.28, seed: int = 31) -> np.ndarray:
    """Crisp tactile macro stop-motion shutter / wooden clack for jump cuts."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    rng = np.random.default_rng(seed)
    click = rng.standard_normal(n) * np.exp(-t * 95.0) * 0.45
    tone = np.sin(2 * np.pi * 1240.0 * t) * np.exp(-t * 72.0) * 0.65
    return (click + tone) * vol


def _marimba_chime(pitch: float = 659.25, dur: float = 0.42, vol: float = 0.30) -> np.ndarray:
    """Warm wooden marimba/kalimba note for stop-motion title lockup or cute beats."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    sig = np.sin(2 * np.pi * pitch * t) + 0.18 * np.sin(2 * np.pi * pitch * 4.0 * t) * np.exp(-t * 24.0)
    return sig * np.minimum(1.0, t / 0.004) * np.exp(-t * 8.5) * vol


def _paw_step(pitch: float = 1.0, dur: float = 0.11, vol: float = 0.46, seed: int = 19) -> np.ndarray:
    """Tactile soft felt/wooden tabletop footstep: warm low thump + crisp short felt brush contact."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = (76.0 + 135.0 * np.exp(-t * 48.0)) * pitch
    phase = 2 * np.pi * np.cumsum(f) / SR
    thump = np.sin(phase) * np.minimum(1.0, t / 0.003) * np.exp(-t * 34.0) * 0.78
    # Short tactile surface scuff
    brush = _noise_whoosh(dur, 320 * pitch, 1450 * pitch, 0.36, seed) * np.exp(-t * 28.0)
    return (thump + brush) * vol


def _jump_up(pitch: float = 1.0, dur: float = 0.14, vol: float = 0.34) -> np.ndarray:
    """Playful upward miniature hop take-off."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = (220.0 + 360.0 * (1.0 - np.exp(-t * 18.0))) * pitch
    phase = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(phase) * np.minimum(1.0, t / 0.006) * np.exp(-t * 20.0) * vol


def _lick_brush(pitch: float = 1.0, dur: float = 0.22, vol: float = 0.38, seed: int = 41) -> np.ndarray:
    """Delicate fur-grooming / licking 'shhh-t' textured brush foley."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    swish = _noise_whoosh(dur, 1350 * pitch, 4200 * pitch, 0.72, seed)
    # Subtle soft organic body resonance at onset
    pop = np.sin(2 * np.pi * (380 * pitch) * t) * np.exp(-t * 46.0) * 0.22
    env = np.sin(np.linspace(0, 1, n) * np.pi) ** 1.15
    return (swish * env + pop) * vol


def _head_tilt(pitch: float = 1.0, dur: float = 0.12, vol: float = 0.32) -> np.ndarray:
    """Cute inquisitive head-tilt rising wooden pip."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    f = (440.0 + 210.0 * (1.0 - np.exp(-t * 24.0))) * pitch
    phase = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(phase) + 0.22 * np.sin(2 * phase)) * np.minimum(1.0, t / 0.005) * np.exp(-t * 24.0) * vol


def _purr_hum(dur: float = 1.05, vol: float = 0.34, seed: int = 73) -> np.ndarray:
    """Warm cozy cat purring sound (27Hz amplitude-modulated low warm harmonic + gentle breath)."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    mod = 0.52 + 0.48 * np.sin(2 * np.pi * 26.5 * t)
    carrier = (
        0.65 * np.sin(2 * np.pi * 92.0 * t)
        + 0.30 * np.sin(2 * np.pi * 138.0 * t)
        + 0.14 * np.sin(2 * np.pi * 184.0 * t)
    )
    breath = _noise_whoosh(dur, 180, 720, 0.24, seed)
    fade = np.minimum(1.0, t / 0.14) * np.minimum(1.0, (dur - t) / 0.22)
    return (carrier * mod + breath * mod) * fade * vol


def _soft_meow(pitch: float = 1.0, dur: float = 0.36, vol: float = 0.32) -> np.ndarray:
    """Gentle, restrained kitten 'mew' accent (rising-then-falling soft formant glide)."""
    n = int(SR * dur)
    t = np.arange(n) / SR
    u = t / max(1e-4, dur)
    # Natural arched kitten meow pitch contour
    f = (660.0 + 220.0 * np.sin(u * np.pi * 0.85) - 140.0 * (u ** 1.7)) * pitch
    phase = 2 * np.pi * np.cumsum(f) / SR
    sig = 0.72 * np.sin(phase) + 0.24 * np.sin(2 * phase) * (1.0 - 0.5 * u) + 0.08 * np.sin(3 * phase)
    env = np.minimum(1.0, t / 0.035) * np.minimum(1.0, (dur - t) / 0.09) * (0.85 + 0.15 * np.sin(u * np.pi))
    return sig * env * vol


def _add_stereo(buf: np.ndarray, mono: np.ndarray, start_sec: float, pan: float = 0.0, gain: float = 1.0) -> None:
    i0 = int(round(start_sec * SR))
    if i0 >= buf.shape[0] or i0 + len(mono) <= 0:
        return
    src_s = max(0, -i0)
    dst_s = max(0, i0)
    cnt = min(len(mono) - src_s, buf.shape[0] - dst_s)
    seg = mono[src_s : src_s + cnt] * gain
    buf[dst_s : dst_s + cnt, 0] += seg * math.cos((pan + 1) * math.pi * 0.25)
    buf[dst_s : dst_s + cnt, 1] += seg * math.sin((pan + 1) * math.pi * 0.25)


def build_sfx_track(duration: float, cues: list[dict], out_wav: Path) -> None:
    """Synthesize tactile paper/window/whoosh/drum SFX from cue descriptors.

    Supported cue types:
      [Papercraft / Lightbox]
      - curtain      : opening giant cut-paper curtain slide
      - page_turn    : 3D flexible page flip rustle + crisp pop-up tap
      - wipe         : foreground foliage/prop silhouette sweep whoosh
      - window_close : sliding doors latching shut
      - window_open  : sliding doors swinging wide open
      - seal_drum    : warm ceremonial drum for finale emblem lockup
      - pop          : soft wooden tactile pop tap
      [Clay & Felt Stop-Motion]
      - clay_pop     : squishy clay 'bloop/pop' bubble sound for pop-on beats
      - felt_brush   : soft low-mid wool/felt brush rustle (iris / cozy transition)
      - soft_thud    : miniature clay landing thump
      - shutter_tick : crisp macro stop-motion shutter/clack for jump cuts
      - sparkle_chime: warm wooden marimba/kalimba chord for title card & highlights
    """
    n = int(SR * duration)
    sfx = np.zeros((n, 2), dtype=np.float64)

    for idx, cue in enumerate(cues):
        ctype = cue.get("type", "wipe")
        t0 = float(cue.get("time", 0.0))
        gain = float(cue.get("gain", 0.90))
        seed = 100 + idx * 17

        if ctype == "curtain":
            _add_stereo(sfx, _noise_whoosh(1.05, 280, 1300, 0.34, seed), t0, 0.0, gain)
        elif ctype == "page_turn":
            d = float(cue.get("dur", 1.15))
            _add_stereo(sfx, _noise_whoosh(d * 0.85, 720, 3200, 0.42, seed), t0, -0.14, gain)
            _add_stereo(sfx, _wood_tap(930.0, 0.085, 0.22), t0 + d * 0.86, 0.14, gain * 0.85)
        elif ctype == "wipe":
            _add_stereo(sfx, _noise_whoosh(0.80, 420, 2000, 0.38, seed), t0, 0.12, gain)
        elif ctype == "window_close":
            _add_stereo(sfx, _noise_whoosh(0.48, 260, 1050, 0.30, seed), t0, 0.0, gain * 0.90)
            _add_stereo(sfx, _soft_drum(172.0, 68.0, 0.24, 0.48), t0 + 0.50, 0.0, gain * 0.85)
        elif ctype == "window_open":
            _add_stereo(sfx, _noise_whoosh(0.75, 420, 1850, 0.36, seed), t0, 0.0, gain)
        elif ctype == "seal_drum":
            _add_stereo(sfx, _soft_drum(115.0, 44.0, 0.95, 0.62), t0, 0.0, gain)
        elif ctype == "pop":
            _add_stereo(sfx, _wood_tap(760.0, 0.09, 0.26), t0, 0.0, gain)
        elif ctype == "clay_pop":
            pitch = float(cue.get("pitch", 1.0))
            _add_stereo(sfx, _clay_pop(235.0 * pitch, 680.0 * pitch, 0.13, 0.42), t0, float(cue.get("pan", 0.0)), gain)
        elif ctype == "felt_brush":
            d = float(cue.get("dur", 0.52))
            _add_stereo(sfx, _noise_whoosh(d, 190, 920, 0.26, seed), t0, 0.0, gain)
        elif ctype == "soft_thud":
            _add_stereo(sfx, _soft_thud(168.0, 66.0, 0.16, 0.44), t0, float(cue.get("pan", 0.0)), gain)
        elif ctype == "shutter_tick":
            _add_stereo(sfx, _shutter_tick(0.055, 0.30, seed), t0, 0.0, gain)
        elif ctype == "sparkle_chime":
            # Gentle two-note warm wooden marimba arpeggio (C5 -> G5)
            _add_stereo(sfx, _marimba_chime(523.25, 0.38, 0.26), t0, -0.15, gain)
            _add_stereo(sfx, _marimba_chime(783.99, 0.48, 0.28), t0 + 0.09, 0.15, gain)
        elif ctype in ("paw_step", "footstep"):
            pitch = float(cue.get("pitch", 1.0))
            pan = float(cue.get("pan", 0.0))
            _add_stereo(sfx, _paw_step(pitch, 0.11, 0.50, seed), t0, pan, gain)
        elif ctype == "jump_up":
            pitch = float(cue.get("pitch", 1.0))
            _add_stereo(sfx, _jump_up(pitch, 0.14, 0.36), t0, float(cue.get("pan", 0.0)), gain)
        elif ctype == "land_thud":
            pitch = float(cue.get("pitch", 1.0))
            _add_stereo(sfx, _soft_thud(172.0 * pitch, 64.0 * pitch, 0.16, 0.48), t0, float(cue.get("pan", 0.0)), gain)
        elif ctype == "lick_brush":
            pitch = float(cue.get("pitch", 1.0))
            _add_stereo(sfx, _lick_brush(pitch, float(cue.get("dur", 0.22)), 0.42, seed), t0, float(cue.get("pan", 0.0)), gain)
        elif ctype == "head_tilt":
            pitch = float(cue.get("pitch", 1.0))
            _add_stereo(sfx, _head_tilt(pitch, 0.12, 0.34), t0, float(cue.get("pan", 0.0)), gain)
        elif ctype == "stretch_creak":
            d = float(cue.get("dur", 0.65))
            _add_stereo(sfx, _noise_whoosh(d, 220, 980, 0.28, seed), t0, float(cue.get("pan", 0.0)), gain)
        elif ctype == "purr_hum":
            d = float(cue.get("dur", 1.05))
            _add_stereo(sfx, _purr_hum(d, 0.40, seed), t0, float(cue.get("pan", 0.0)), gain)
        elif ctype == "soft_meow":
            pitch = float(cue.get("pitch", 1.0))
            _add_stereo(sfx, _soft_meow(pitch, 0.36, 0.36), t0, float(cue.get("pan", 0.0)), gain)

    # Light wooden studio ambience tail
    out = sfx.copy()
    for d_ms, dec in [(43, 0.14), (79, 0.08)]:
        d = int(SR * d_ms / 1000.0)
        if d < n:
            out[d:, 0] += sfx[:-d, 1] * dec
            out[d:, 1] += sfx[:-d, 0] * dec

    peak = max(1e-6, float(np.max(np.abs(out))))
    norm = np.clip(out / max(1.0, peak * 1.06), -0.98, 0.98)
    pcm = (norm * 32767.0).astype(np.int16)
    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())


def render_frames(
    stage_url: str, width: int, height: int, fps: int, duration: float, frames_dir: Path,
    stop_motion_fps: float = 0.0,
) -> list[dict]:
    if frames_dir.exists():
        shutil.rmtree(frames_dir)
    frames_dir.mkdir(parents=True, exist_ok=True)
    total = int(round(fps * duration))
    sm_note = f", stop-motion stepped @ {stop_motion_fps:g}fps" if stop_motion_fps > 0 else ""
    print(f"Rendering {total} frames ({width}x{height} @ {fps}fps{sm_note}, {duration:.1f}s) from {stage_url}...")

    errors: list[str] = []
    auto_cues: list[dict] = []
    with sync_playwright() as p:
        launch_args = ["--use-gl=angle", "--enable-webgl", "--ignore-gpu-blocklist"]
        try:
            browser = p.chromium.launch(channel="chrome", headless=True, args=launch_args)
        except Exception:
            browser = p.chromium.launch(headless=True, args=launch_args)
        page = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1)
        page.on("pageerror", lambda e: errors.append(f"PAGEERR: {e}"))
        page.on("console", lambda m: errors.append(f"CONSOLE[{m.type}]: {m.text}") if m.type == "error" else None)

        page.goto(stage_url, wait_until="networkidle")
        try:
            page.wait_for_function("() => Boolean(window.__VIDEO__ || window.__PROMO__)", timeout=45000)
        except Exception as exc:
            raise RuntimeError(f"Video stage did not expose window.__VIDEO__. Errors: {errors}") from exc
        page.wait_for_timeout(450)

        # Auto-collect frame-accurate actor Foley cues exported by timeline engine (if provided)
        collected = page.evaluate("() => { const api = window.__VIDEO__ || window.__PROMO__; return typeof api?.getSfxCues === 'function' ? api.getSfxCues() : []; }")
        if isinstance(collected, list) and collected:
            auto_cues = collected
            print(f"  collected {len(auto_cues)} auto-synced actor Foley cues from stage timeline")

        last_q_sec: float | None = None
        last_frame_path: Path | None = None
        for i in range(total):
            sec = i / fps
            eval_sec = math.floor(sec * stop_motion_fps) / stop_motion_fps if stop_motion_fps > 0 else sec
            out_jpg = frames_dir / f"f_{i:04d}.jpg"
            if stop_motion_fps > 0 and last_q_sec is not None and abs(eval_sec - last_q_sec) < 1e-6 and last_frame_path:
                # Duplicate identical stop-motion hold frame instantaneously (2.5x faster render!)
                shutil.copyfile(last_frame_path, out_jpg)
            else:
                page.evaluate(f"() => (window.__VIDEO__ || window.__PROMO__).seek({eval_sec:.6f})")
                page.screenshot(path=str(out_jpg), type="jpeg", quality=95)
                last_q_sec = eval_sec
                last_frame_path = out_jpg
            if (i + 1) % 120 == 0 or i == total - 1:
                print(f"  rendered {i + 1}/{total} frames ({sec:.2f}s)")
        browser.close()

    if errors:
        raise RuntimeError(f"Browser errors during video render: {errors}")
    return auto_cues


def resolve_ffmpeg() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    for c in (
        Path.home() / ".local" / "bin" / "ffmpeg",
        Path("/opt/homebrew/bin/ffmpeg"),
        Path("/usr/local/bin/ffmpeg"),
    ):
        if c.is_file():
            return str(c)
    raise RuntimeError("ffmpeg not found in PATH or ~/.local/bin")


def main() -> None:
    ffmpeg_bin = resolve_ffmpeg()
    ap = argparse.ArgumentParser(description="Render 3D handcraft promo/short video (16:9, 9:16, 3:4, 1:1).")
    ap.add_argument("--stage-url", required=True)
    ap.add_argument("--duration", type=float, required=True)
    ap.add_argument("--fps", type=int, default=30)
    ap.add_argument(
        "--stop-motion-fps", type=float, default=0.0,
        help="Optional full-frame stop-motion stepping cadence (e.g. 12 for clay); 0 = smooth camera",
    )
    ap.add_argument("--aspect", choices=list(ASPECT_PRESETS.keys()), default="16:9", help="Aspect preset")
    ap.add_argument("--width", type=int, help="Override width in px")
    ap.add_argument("--height", type=int, help="Override height in px")
    ap.add_argument("--bgm", help="Selected Pixabay MP3/WAV path (if omitted, exports SFX/narration only)")
    ap.add_argument("--bgm-start", type=float, default=5.0)
    ap.add_argument("--narration", help="Optional voiceover MP3/WAV track (auto-ducks BGM when present)")
    ap.add_argument("--sfx-cues", help="JSON file containing tactile SFX cues list")
    ap.add_argument("--sfx-volume", type=float, default=0.58)
    ap.add_argument("--out-prefix", required=True, help="Output file path prefix without .mp4")
    ap.add_argument("--keep-frames", action="store_true")
    args = ap.parse_args()

    preset_w, preset_h = ASPECT_PRESETS[args.aspect]
    width = args.width or preset_w
    height = args.height or preset_h

    out_prefix = Path(args.out_prefix)
    out_prefix.parent.mkdir(parents=True, exist_ok=True)
    work_dir = out_prefix.parent / f"_work_{out_prefix.name}"
    frames_dir = work_dir / "frames"
    work_dir.mkdir(parents=True, exist_ok=True)

    auto_cues = render_frames(
        args.stage_url, width, height, args.fps, args.duration, frames_dir,
        stop_motion_fps=args.stop_motion_fps,
    )
    manual_cues = json.loads(Path(args.sfx_cues).read_text(encoding="utf-8")) if args.sfx_cues else []
    cues = sorted([*manual_cues, *auto_cues], key=lambda c: float(c.get("time", 0.0)))
    (work_dir / "merged_sfx_cues.json").write_text(json.dumps(cues, ensure_ascii=False, indent=2), encoding="utf-8")

    sfx_wav = work_dir / "sfx.wav"
    sfx_norm = work_dir / "sfx_norm.wav"
    build_sfx_track(args.duration, cues, sfx_wav)
    subprocess.run(
        [ffmpeg_bin, "-y", "-v", "error", "-i", str(sfx_wav), "-af", "loudnorm=I=-18:TP=-2:LRA=11", str(sfx_norm)],
        check=True,
    )

    out_sfx_mp4 = Path(f"{out_prefix}-sfx-only.mp4")
    subprocess.run(
        [
            ffmpeg_bin, "-y", "-v", "error",
            "-framerate", str(args.fps), "-i", str(frames_dir / "f_%04d.jpg"),
            "-i", str(sfx_norm),
            "-c:v", "libx264", "-preset", "medium", "-crf", "17", "-pix_fmt", "yuv420p",
            "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart",
            str(out_sfx_mp4),
        ],
        check=True,
    )
    print("Exported SFX-only:", out_sfx_mp4)

    qa_target = out_sfx_mp4
    if args.bgm or args.narration:
        out_full_mp4 = Path(f"{out_prefix}.mp4")
        fade_out = min(2.0, args.duration * 0.12)
        inputs = ["-i", str(out_sfx_mp4), "-i", str(sfx_wav)]
        mix_labels: list[str] = []
        fc_parts: list[str] = [f"[1:a]volume={args.sfx_volume}[sfx]"]
        mix_labels.append("[sfx]")

        next_idx = 2
        if args.bgm:
            bgm_lufs = -21.0 if args.narration else -15.5
            inputs += ["-i", str(args.bgm)]
            fc_parts.append(
                f"[{next_idx}:a]atrim=start={args.bgm_start}:duration={args.duration},asetpts=PTS-STARTPTS,"
                f"afade=t=in:st=0:d=0.75,afade=t=out:st={args.duration - fade_out}:d={fade_out},"
                f"loudnorm=I={bgm_lufs}:TP=-2:LRA=9[bgm]"
            )
            mix_labels.append("[bgm]")
            next_idx += 1

        if args.narration:
            inputs += ["-i", str(args.narration)]
            fc_parts.append(
                f"[{next_idx}:a]atrim=start=0:duration={args.duration},asetpts=PTS-STARTPTS,"
                f"loudnorm=I=-15:TP=-1.5:LRA=9[vo]"
            )
            mix_labels.append("[vo]")
            next_idx += 1

        fc_parts.append(
            f"{''.join(mix_labels)}amix=inputs={len(mix_labels)}:duration=first:dropout_transition=0:normalize=0,"
            f"alimiter=limit=0.95[aout]"
        )
        subprocess.run(
            [
                ffmpeg_bin, "-y", "-v", "error",
                *inputs,
                "-filter_complex", ";".join(fc_parts),
                "-map", "0:v:0", "-map", "[aout]",
                "-c:v", "copy", "-c:a", "aac", "-b:a", "192k",
                "-shortest", "-movflags", "+faststart",
                str(out_full_mp4),
            ],
            check=True,
        )
        print("Exported Full Video:", out_full_mp4)
        qa_target = out_full_mp4

    grid_cells = 12 if args.duration <= 15 else 16
    tile = "4x3" if grid_cells == 12 else "4x4"
    scale_w = 420 if height > width else 640
    qa_grid = Path(f"{out_prefix}_qa_grid.jpg")
    subprocess.run(
        [
            ffmpeg_bin, "-y", "-v", "error",
            "-i", str(qa_target),
            "-vf", f"fps={grid_cells}/{args.duration:.4f},scale={scale_w}:-1,tile={tile}",
            "-frames:v", "1",
            str(qa_grid),
        ],
        check=True,
    )
    print("Saved QA contact sheet:", qa_grid)

    if not args.keep_frames:
        shutil.rmtree(frames_dir, ignore_errors=True)


if __name__ == "__main__":
    main()
