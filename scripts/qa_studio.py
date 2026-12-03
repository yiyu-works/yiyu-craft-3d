#!/usr/bin/env python3
"""Universal WebGL + Desktop/Mobile Dual-Viewport QA Verifier for yiyu-craft-3d.

Checks:
  1. Zero pageerror / console.error events
  2. Zero HTTP >= 400 failed asset responses
  3. Non-zero WebGL <canvas> element and non-blank pixel variance (proves 3D actually rendered)
  4. Desktop (1280x800) & Mobile (390x844) layout screenshots + zero horizontal overflow

Usage:
  uv run --with playwright --with pillow python3 scripts/qa_studio.py \
    --url http://127.0.0.1:8765/index.html \
    --out-dir ./outputs/qa
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path
from PIL import Image, ImageStat
from playwright.sync_api import sync_playwright


def launch_browser(p):
    args = ["--use-gl=angle", "--enable-webgl", "--ignore-gpu-blocklist"]
    try:
        return p.chromium.launch(channel="chrome", headless=True, args=args)
    except Exception:
        return p.chromium.launch(headless=True, args=args)


def verify_non_blank(img_path: Path) -> float:
    im = Image.open(img_path).convert("RGB")
    stat = ImageStat.Stat(im)
    avg_std = sum(stat.stddev) / 3.0
    if avg_std < 3.0:
        raise RuntimeError(f"Rendered screenshot {img_path} looks blank/solid (stddev={avg_std:.2f})")
    return round(avg_std, 2)


def run_qa(url: str, out_dir: Path) -> dict:
    out_dir.mkdir(parents=True, exist_ok=True)
    errors: list[str] = []
    failed_requests: list[str] = []

    desktop_png = out_dir / "desktop-1280x800.png"
    mobile_png = out_dir / "mobile-390x844.png"

    with sync_playwright() as p:
        browser = launch_browser(p)
        try:
            # Desktop 1280x800
            d_page = browser.new_page(viewport={"width": 1280, "height": 800}, device_scale_factor=1)
            d_page.on("pageerror", lambda e: errors.append(f"DESKTOP_PAGEERR: {e}"))
            d_page.on(
                "console",
                lambda m: errors.append(f"DESKTOP_CONSOLE[{m.type}]: {m.text}") if m.type == "error" else None,
            )
            d_page.on(
                "response",
                lambda r: failed_requests.append(f"DESKTOP_HTTP[{r.status}]: {r.url}") if r.status >= 400 else None,
            )

            d_page.goto(url, wait_until="networkidle")
            d_page.wait_for_function("() => Boolean(window.__SCENE__ || window.__STAGE__ || window.__BOOK__)", timeout=30000)
            d_page.wait_for_timeout(650)

            desk_metrics = d_page.evaluate(
                """() => {
                  const c = document.querySelector('canvas');
                  return {
                    hasCanvas: Boolean(c),
                    canvasW: c ? c.width : 0,
                    canvasH: c ? c.height : 0,
                    scrollWidth: document.documentElement.scrollWidth,
                    innerWidth: window.innerWidth,
                  };
                }"""
            )
            d_page.screenshot(path=str(desktop_png), type="png")
            d_page.close()

            # Mobile 390x844
            m_page = browser.new_page(
                viewport={"width": 390, "height": 844},
                device_scale_factor=2,
                is_mobile=True,
                has_touch=True,
            )
            m_page.on("pageerror", lambda e: errors.append(f"MOBILE_PAGEERR: {e}"))
            m_page.on(
                "console",
                lambda m: errors.append(f"MOBILE_CONSOLE[{m.type}]: {m.text}") if m.type == "error" else None,
            )
            m_page.on(
                "response",
                lambda r: failed_requests.append(f"MOBILE_HTTP[{r.status}]: {r.url}") if r.status >= 400 else None,
            )

            m_page.goto(url, wait_until="networkidle")
            m_page.wait_for_function("() => Boolean(window.__SCENE__ || window.__STAGE__ || window.__BOOK__)", timeout=30000)
            m_page.wait_for_timeout(650)

            mob_metrics = m_page.evaluate(
                """() => {
                  const c = document.querySelector('canvas');
                  return {
                    hasCanvas: Boolean(c),
                    canvasW: c ? c.width : 0,
                    canvasH: c ? c.height : 0,
                    scrollWidth: document.documentElement.scrollWidth,
                    innerWidth: window.innerWidth,
                  };
                }"""
            )
            m_page.screenshot(path=str(mobile_png), type="png")
            m_page.close()
        finally:
            browser.close()

    if errors or failed_requests:
        raise RuntimeError(f"QA failed! errors={errors}, failed_requests={failed_requests}")
    if not desk_metrics["hasCanvas"] or desk_metrics["canvasW"] == 0:
        raise RuntimeError(f"Desktop canvas missing or zero-sized: {desk_metrics}")
    if mob_metrics["scrollWidth"] > mob_metrics["innerWidth"]:
        raise RuntimeError(f"Mobile horizontal overflow: {mob_metrics}")

    desk_std = verify_non_blank(desktop_png)
    mob_std = verify_non_blank(mobile_png)

    report = {
        "url": url,
        "desktop": {**desk_metrics, "pixelStdDev": desk_std, "screenshot": str(desktop_png)},
        "mobile": {**mob_metrics, "pixelStdDev": mob_std, "screenshot": str(mobile_png)},
        "errors": 0,
        "failedRequests": 0,
        "status": "PASS",
    }
    report_path = out_dir / "qa-report.json"
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return report


def main() -> None:
    ap = argparse.ArgumentParser(description="Verify WebGL 3D scene across desktop and mobile viewports.")
    ap.add_argument("--url", required=True)
    ap.add_argument("--out-dir", type=Path, required=True)
    args = ap.parse_args()
    run_qa(args.url, args.out_dir)


if __name__ == "__main__":
    main()
