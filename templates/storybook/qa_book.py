#!/usr/bin/env python3
"""Universal Desktop + Mobile Portrait Playwright QA runner for 3D Pop-Up Storybooks."""
import argparse
import os
from pathlib import Path
from playwright.sync_api import sync_playwright


def main() -> int:
    parser = argparse.ArgumentParser(description="Capture Desktop & Mobile Portrait QA screenshots of a 3D Pop-Up Storybook.")
    parser.add_argument("--url", required=True, help="Local preview URL, e.g. http://127.0.0.1:8765/my-book/index.html")
    parser.add_argument("--out-dir", type=Path, required=True, help="Output folder for QA PNG screenshots.")
    parser.add_argument("--pages", type=str, default="1,4,8,12,13", help="Comma-separated 1-based page numbers for desktop QA.")
    parser.add_argument("--motion-pages", type=str, default="", help="Comma-separated 1-based pages to capture 2 sequential motion frames (for bridge/cart physics check).")
    parser.add_argument("--mobile-pages", type=str, default="1,8,13", help="Comma-separated 1-based page numbers for mobile QA.")
    args = parser.parse_args()

    args.out_dir.mkdir(parents=True, exist_ok=True)
    desktop_pages = [int(x.strip()) for x in args.pages.split(",") if x.strip()]
    motion_pages = [int(x.strip()) for x in args.motion_pages.split(",") if x.strip()]
    mobile_pages = [int(x.strip()) for x in args.mobile_pages.split(",") if x.strip()]
    errors: list[str] = []

    with sync_playwright() as p:
        browser = p.chromium.launch(
            channel="chrome",
            headless=True,
            args=["--use-gl=angle", "--enable-webgl", "--ignore-gpu-blocklist", "--autoplay-policy=no-user-gesture-required"],
        )

        # Desktop 1440x900
        ctx = browser.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
        page = ctx.new_page()
        page.on("pageerror", lambda e: errors.append(f"PAGEERROR: {e}"))
        page.on("console", lambda m: errors.append(f"CONSOLE[{m.type}]: {m.text}") if m.type == "error" else None)
        page.on("response", lambda r: errors.append(f"HTTP {r.status}: {r.url}") if r.status >= 400 else None)

        page.goto(args.url, wait_until="networkidle")
        page.wait_for_function("() => window.__BOOK__ && window.__UI__", timeout=25000)
        page.wait_for_timeout(700)

        total = page.evaluate("() => window.__BOOK__.pageCount")
        print(f"Loaded book with {total} pages.")

        for pnum in desktop_pages:
            if pnum > total:
                continue
            page.evaluate(f"() => {{ window.__UI__.setPage({pnum - 1}); window.__BOOK__.renderOnce(); }}")
            page.wait_for_timeout(420)
            out = args.out_dir / f"desktop_p{pnum:02d}.png"
            page.screenshot(path=str(out))
            print("Saved", out)

        for pnum in motion_pages:
            if pnum > total:
                continue
            page.evaluate(f"() => {{ window.__UI__.setPage({pnum - 1}); }}")
            for step in range(2):
                page.wait_for_timeout(1400)
                out_m = args.out_dir / f"desktop_p{pnum:02d}_motion{step}.png"
                page.screenshot(path=str(out_m))
                print("Saved", out_m)

        if total >= 2:
            page.evaluate("() => { window.__BOOK__.setTurnPhase(0, 1, 1, 0.42); }")
            page.wait_for_timeout(200)
            out_turn = args.out_dir / "desktop_turn_mid.png"
            page.screenshot(path=str(out_turn))
            print("Saved", out_turn)
        ctx.close()

        # Mobile Portrait 390x844
        mctx = browser.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mpage = mctx.new_page()
        mpage.on("pageerror", lambda e: errors.append(f"MOBILE PAGEERROR: {e}"))
        mpage.goto(args.url, wait_until="networkidle")
        mpage.wait_for_function("() => window.__BOOK__ && window.__UI__", timeout=25000)
        mpage.wait_for_timeout(700)

        for pnum in mobile_pages:
            if pnum > total:
                continue
            mpage.evaluate(f"() => {{ window.__UI__.setPage({pnum - 1}); window.__BOOK__.renderOnce(); }}")
            mpage.wait_for_timeout(420)
            out = args.out_dir / f"mobile_p{pnum:02d}.png"
            mpage.screenshot(path=str(out))
            print("Saved", out)
        mctx.close()
        browser.close()

    if errors:
        print("ERRORS FOUND:")
        for e in errors:
            print("  -", e)
        return 1
    print("ZERO ERRORS! All pages & assets loaded cleanly.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
