#!/usr/bin/env python3
"""Offline 48kHz stereo procedural BGM synthesizer for yiyu-craft-3d.

Generates zero-network, loop-free ambient music tailored to each of the 4 craft styles:
  - cardstock: serene pentatonic guzheng / bell arpeggio (default)
  - papercut:  mysterious lantern-lit ambient pad + bell overtones
  - clay:      playful warm marimba & wooden pulse bounce
  - woodblock: architectural electric-piano chords + subtle woodblock tick

Usage:
  uv run --with numpy python3 scripts/synth_bgm.py --craft woodblock --duration 18 --out ./bgm.wav
"""
from __future__ import annotations

import argparse
import shutil
import subprocess
import wave
from pathlib import Path
import numpy as np

SR = 48000

CRAFT_PROGRESSIONS: dict[str, dict] = {
    "cardstock": {
        "chords": [
            [261.63, 329.63, 392.00, 440.00, 523.25],  # C pentatonic
            [220.00, 261.63, 329.63, 392.00, 523.25],
            [174.61, 220.00, 261.63, 392.00, 440.00],
            [196.00, 261.63, 293.66, 392.00, 523.25],
        ],
        "barSec": 2.4,
        "decay": 2.1,
        "pulseGain": 0.038,
    },
    "papercut": {
        "chords": [
            [146.83, 220.00, 261.63, 329.63, 440.00],  # Dm9 warm lantern
            [164.81, 246.94, 293.66, 392.00, 493.88],
            [130.81, 196.00, 261.63, 329.63, 392.00],
            [196.00, 246.94, 293.66, 392.00, 440.00],
        ],
        "barSec": 2.6,
        "decay": 1.65,
        "pulseGain": 0.028,
    },
    "clay": {
        "chords": [
            [293.66, 369.99, 440.00, 554.37, 659.25],  # Dmaj9 bright bounce
            [246.94, 293.66, 369.99, 440.00, 587.33],
            [196.00, 246.94, 293.66, 369.99, 440.00],
            [220.00, 277.18, 329.63, 440.00, 554.37],
        ],
        "barSec": 2.0,
        "decay": 2.8,
        "pulseGain": 0.055,
    },
    "woodblock": {
        "chords": [
            [220.00, 261.63, 329.63, 392.00, 493.88],  # Am9 architectural crisp
            [174.61, 220.00, 261.63, 329.63, 440.00],
            [130.81, 196.00, 246.94, 329.63, 392.00],
            [196.00, 246.94, 293.66, 392.00, 440.00],
        ],
        "barSec": 2.2,
        "decay": 2.35,
        "pulseGain": 0.052,
    },
}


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
    raise RuntimeError("ffmpeg not found")


def mix_tone(buf: np.ndarray, start_sec: float, freq: float, dur_sec: float, amp: float, decay: float, pan: float) -> None:
    s0 = int(round(start_sec * SR))
    n = int(round(dur_sec * SR))
    if s0 >= len(buf) or n <= 0:
        return
    n_fit = min(n, len(buf) - s0)
    t = np.arange(n_fit, dtype=np.float64) / SR
    env = np.minimum(1.0, t / 0.022) * np.exp(-t * decay)
    sig = (
        np.sin(2.0 * np.pi * freq * t) * 0.72
        + np.sin(2.0 * np.pi * freq * 2.0 * t) * 0.19 * np.exp(-t * 4.5)
        + np.sin(2.0 * np.pi * freq * 3.0 * t) * 0.09 * np.exp(-t * 7.5)
    ) * env
    g_l = np.cos(((pan + 1.0) * np.pi) / 4.0) * amp
    g_r = np.sin(((pan + 1.0) * np.pi) / 4.0) * amp
    buf[s0 : s0 + n_fit, 0] += sig * g_l
    buf[s0 : s0 + n_fit, 1] += sig * g_r


def mix_wood_pulse(buf: np.ndarray, start_sec: float, amp: float, high: bool = False) -> None:
    s0 = int(round(start_sec * SR))
    dur = 0.075
    n = min(int(round(dur * SR)), len(buf) - s0)
    if s0 < 0 or n <= 0:
        return
    t = np.arange(n, dtype=np.float64) / SR
    pitch = 720.0 if high else 96.0
    sig = np.sin(2.0 * np.pi * pitch * t) * np.exp(-t * (68.0 if high else 52.0)) * amp
    buf[s0 : s0 + n, 0] += sig
    buf[s0 : s0 + n, 1] += sig


def synthesize_bgm(craft: str, duration_sec: float, out_path: Path) -> Path:
    cfg = CRAFT_PROGRESSIONS.get(craft, CRAFT_PROGRESSIONS["cardstock"])
    chords = cfg["chords"]
    bar_sec = cfg["barSec"]
    decay = cfg["decay"]
    pulse_gain = cfg["pulseGain"]

    total_samples = max(SR, int(round(duration_sec * SR)))
    buf = np.zeros((total_samples, 2), dtype=np.float64)

    bar_idx = 0
    t_bar = 0.0
    while t_bar < duration_sec - 0.25:
        chord = chords[bar_idx % len(chords)]
        bar_idx += 1

        for idx, freq in enumerate(chord):
            pan = -0.36 + (idx / max(1, len(chord) - 1)) * 0.72
            mix_tone(buf, t_bar + idx * 0.10, freq, bar_sec + 0.6, 0.11 if idx == 0 else 0.058, decay, pan)

        # Mid-bar warm motif
        if t_bar + bar_sec * 0.5 < duration_sec - 0.35:
            mix_tone(buf, t_bar + bar_sec * 0.5, chord[-1], bar_sec * 0.75, 0.048, decay * 1.1, 0.22)
        if t_bar + bar_sec * 0.75 < duration_sec - 0.35:
            mix_tone(buf, t_bar + bar_sec * 0.75, chord[2] * 2.0, bar_sec * 0.55, 0.036, decay * 1.25, -0.24)

        for b in range(4):
            bt = t_bar + b * (bar_sec / 4.0)
            if bt < duration_sec - 0.25:
                mix_wood_pulse(buf, bt, pulse_gain if b == 0 else pulse_gain * 0.6, high=(craft == "woodblock" and b == 2))

        t_bar += bar_sec

    t_axis = np.arange(total_samples, dtype=np.float64) / SR
    fade_in = np.minimum(1.0, t_axis / 0.40)
    fade_out = np.minimum(1.0, np.maximum(0.0, (duration_sec - t_axis) / 1.15))
    env = (fade_in * fade_out)[:, None]
    mixed = np.tanh(buf * env * 1.25)
    pcm = (np.clip(mixed, -1.0, 1.0) * 32767.0).astype(np.int16)

    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_wav = out_path if out_path.suffix.lower() == ".wav" else out_path.with_suffix(".tmp.wav")
    with wave.open(str(tmp_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    if out_path.suffix.lower() != ".wav":
        ffmpeg = resolve_ffmpeg()
        subprocess.run(
            [ffmpeg, "-y", "-v", "error", "-i", str(tmp_wav), "-c:a", "libmp3lame", "-b:a", "192k", str(out_path)],
            check=True,
        )
        tmp_wav.unlink(missing_ok=True)

    return out_path


def main() -> None:
    ap = argparse.ArgumentParser(description="Synthesize offline 48kHz stereo BGM tailored to craft style.")
    ap.add_argument("--craft", default="cardstock", choices=list(CRAFT_PROGRESSIONS.keys()))
    ap.add_argument("--duration", type=float, default=18.0)
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()
    out = synthesize_bgm(args.craft, args.duration, args.out)
    print(f"Synthesized {args.craft} BGM ({args.duration:.1f}s) -> {out}")


if __name__ == "__main__":
    main()
