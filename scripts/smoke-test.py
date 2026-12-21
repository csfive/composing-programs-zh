#!/usr/bin/env python3
"""Headless Chromium smoke test for the built VitePress site (.vitepress/dist)."""

from __future__ import annotations

import functools
import http.server
import os
import socketserver
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / ".vitepress" / "dist"
MAC_CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"


class CleanUrlHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format: str, *args: object) -> None:
        pass

    def translate_path(self, path: str) -> str:
        clean = path.split("?", 1)[0].split("#", 1)[0]
        full = Path(super().translate_path(clean))
        if full.is_file():
            return str(full)
        if full.is_dir() and (full / "index.html").is_file():
            return str(full / "index.html")
        html_alt = Path(str(full).rstrip("/") + ".html")
        if html_alt.is_file():
            return str(html_alt)
        return str(DIST / "404.html")


def start_server() -> tuple[socketserver.TCPServer, int]:
    handler = functools.partial(CleanUrlHandler, directory=str(DIST))
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, port


def resolve_browser_kwargs() -> dict[str, object]:
    executable = os.environ.get("CHROME_BIN")
    if not executable and Path(MAC_CHROME).is_file():
        executable = MAC_CHROME
    kwargs: dict[str, object] = {"headless": True}
    if executable:
        kwargs["executable_path"] = executable
    return kwargs


def assert_no_overflow(page, label: str) -> None:
    overflow = page.evaluate("() => document.documentElement.scrollWidth - window.innerWidth")
    assert overflow <= 0, f"{label}: horizontal overflow of {overflow}px"


def main() -> int:
    if not DIST.is_dir():
        print("Error: .vitepress/dist not found. Run `bun run build` first.", file=sys.stderr)
        return 1

    httpd, port = start_server()
    base = f"http://127.0.0.1:{port}"

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(**resolve_browser_kwargs())

            def block_external(route):
                if route.request.url.startswith(base):
                    route.continue_()
                else:
                    route.abort()

            # 1. Desktop checks (1440x900)
            ctx = browser.new_context(viewport={"width": 1440, "height": 900})
            ctx.route("**/*", block_external)
            page = ctx.new_page()

            page_errors: list[str] = []
            failed_local: list[tuple[int, str]] = []
            trace_fetches: list[str] = []

            page.on("pageerror", lambda err: page_errors.append(str(err)))

            def on_resp(resp):
                if not resp.url.startswith(base):
                    return
                if resp.status >= 400:
                    failed_local.append((resp.status, resp.url))
                if "pytutor-traces" in resp.url:
                    trace_fetches.append(resp.url)

            page.on("response", on_resp)

            # Home + contributors fallback when contrib.rocks is blocked
            page.goto(f"{base}/", wait_until="networkidle")
            page.wait_for_timeout(300)
            assert_no_overflow(page, "desktop /")
            assert page.get_by_text("在 GitHub 上查看贡献者列表").is_visible(), (
                "Home contributors fallback text did not appear on image error"
            )

            # SearchBox: open via Ctrl+K, search CJK query, verify highlighted snippet
            page.keyboard.press("Control+k")
            page.wait_for_timeout(200)
            page.locator(".cp-search-input").fill("高阶函数")
            page.wait_for_timeout(450)
            assert page.locator(".cp-search-item").count() > 0, "Search returned no items"
            assert page.locator(".cp-search-mark").count() > 0, "Search highlight marks missing"
            assert page.locator(".cp-search-item-snippet").count() > 0, "Search snippets missing"
            page.keyboard.press("Escape")
            page.wait_for_timeout(200)

            # Classic 1/3: singleton trace fetch + cross-edition counterpart link
            trace_fetches.clear()
            page.goto(f"{base}/1/3", wait_until="networkidle")
            page.wait_for_timeout(400)
            assert_no_overflow(page, "desktop /1/3")
            assert len(trace_fetches) == 1, f"Expected 1 trace fetch on /1/3, got {len(trace_fetches)}"
            assert page.locator(".cp-edition-switch").is_visible(), "Cross-edition link missing on /1/3"

            # Classic 2/4: PyTutor step diff highlights mutated cells
            page.goto(f"{base}/2/4", wait_until="networkidle")
            page.wait_for_timeout(350)
            pt = page.locator(".pytutor-block").first
            pt.scroll_into_view_if_needed()
            pt.locator('button[aria-label="最后一步"]').click()
            page.wait_for_timeout(250)
            assert pt.locator(".pytutor-seq-cell--changed").count() == 2, (
                "Expected 2 changed list cells on final step of 2/4 suits slice assignment"
            )

            # Classic 3/2: Scheme block runs and shows icon actions on focus
            page.goto(f"{base}/3/2", wait_until="networkidle")
            page.wait_for_timeout(600)
            assert_no_overflow(page, "desktop /3/2")
            sb = page.locator(".scheme-run-block").first
            assert sb.locator(".scheme-run-block__output").inner_text().strip() == "5", (
                "First Scheme block did not evaluate to 5"
            )
            sb.locator(".cm-content").click()
            page.wait_for_timeout(150)
            assert sb.locator('button[aria-label="运行代码"]').is_visible(), (
                "Scheme run icon button missing on focus"
            )

            # 3ed examples: titled code blocks with Python icon + hidden redundant lang badge
            page.goto(f"{base}/3ed/examples", wait_until="networkidle")
            page.wait_for_timeout(350)
            assert_no_overflow(page, "desktop /3ed/examples")
            assert page.locator(".cp-code-block__icon--python").count() == 2, (
                "Expected 2 Python-icon titled code blocks on /3ed/examples"
            )
            assert page.locator(".cp-code-block__title").all_inner_texts() == ["link.py", "tree.py"]
            assert not page.locator(".cp-code-block span.lang").first.is_visible(), (
                "Redundant language label inside titled code block should be hidden"
            )

            # Localized Chinese 404 page
            page.goto(f"{base}/does-not-exist", wait_until="networkidle")
            page.wait_for_timeout(200)
            assert page.get_by_text("页面未找到").is_visible(), "404 page is not localized to Chinese"

            # 2. Tablet checks (820x1024): no ghost extra menu, no duplicate edition switcher
            tctx = browser.new_context(viewport={"width": 820, "height": 1024})
            tctx.route("**/*", block_external)
            tpage = tctx.new_page()
            tpage.on("pageerror", lambda err: page_errors.append(str(err)))
            tpage.goto(f"{base}/1/3", wait_until="networkidle")
            tpage.wait_for_timeout(250)
            assert_no_overflow(tpage, "tablet /1/3")
            assert tpage.locator(".VPNavBarMenu").is_visible(), "Tablet nav menu should be visible"
            assert not tpage.locator(".cp-nav-edition").is_visible(), (
                "Mobile edition pill should be hidden at 820px tablet width"
            )
            assert not tpage.locator(".VPNavBar .extra").is_visible(), (
                "Empty VPNavBarExtra overflow button should be hidden"
            )
            tctx.close()

            # 3. Mobile checks (390x844): edition pill visible, redundant top hamburger hidden
            mctx = browser.new_context(
                viewport={"width": 390, "height": 844},
                has_touch=True,
                is_mobile=True,
            )
            mctx.route("**/*", block_external)
            mpage = mctx.new_page()
            mpage.on("pageerror", lambda err: page_errors.append(str(err)))
            mpage.on("response", on_resp)

            for path in ["/", "/1/3", "/3ed/examples", "/3/2"]:
                mpage.goto(f"{base}{path}", wait_until="networkidle")
                mpage.wait_for_timeout(300)
                assert_no_overflow(mpage, f"mobile {path}")
                assert mpage.locator(".cp-nav-edition").is_visible(), (
                    f"Mobile edition switcher missing on {path}"
                )
                assert not mpage.locator(".VPNavBar .hamburger").is_visible(), (
                    f"Redundant mobile top hamburger should be hidden on {path}"
                )

            browser.close()

        assert not page_errors, f"Uncaught page errors: {page_errors}"
        assert not failed_local, f"Failed local requests: {failed_local}"
        print("Smoke tests passed: desktop + mobile, 0 errors, 0 overflow, all interactive checks green.")
        return 0
    finally:
        httpd.shutdown()


if __name__ == "__main__":
    raise SystemExit(main())
