#!/usr/bin/env python3
"""Audit semua halaman CMS lewat browser sungguhan.

Login dulu ke API (per role), simpan token di localStorage cara yang sama
dengan aplikasi, lalu buka tiap route dan catat:
  - respons HTTP >= 400 (XHR/fetch/document)
  - teks "Akses ditolak" (guard role salah)
  - console error dari React/JS yang tidak tertangani

Pemakaian:
    python3 scripts/audit-cms-pages.py
    CMS_URL=http://localhost:3111 API_URL=http://localhost:3110 python3 scripts/audit-cms-pages.py

Butuh: `pip install playwright` + `playwright install chromium`.
Kredensial default = seed lokal (admin@safir.id / owner@padela.id /
staff@padela.id, password secret123). Override via env *_EMAIL / *_PASSWORD.
"""

from __future__ import annotations

import json
import os
import sys
import urllib.error
import urllib.request

try:
    from playwright.sync_api import sync_playwright
except ImportError:  # pragma: no cover
    print("playwright belum terpasang: pip install playwright && playwright install chromium")
    sys.exit(2)

CMS_URL = os.environ.get("CMS_URL", "http://localhost:3111").rstrip("/")
API_URL = os.environ.get("API_URL", "http://localhost:3110").rstrip("/")

ROLE_PAGES: dict[str, list[str]] = {
    "owner": [
        "/overview",
        "/onboarding",
        "/calendar",
        "/bookings",
        "/bookings/new",
        "/sites",
        "/sites/new",
        "/slots",
        "/resources",
        "/content",
        "/domains",
        "/promos",
        "/packages",
        "/payment",
        "/users",
        "/settings",
    ],
    "superadmin": [
        "/console/overview",
        "/console/tenants",
        "/console/bookings",
        "/console/domains",
        "/console/payouts",
        "/console/users",
        "/console/audit",
        "/console/settings",
    ],
    "staff": [
        "/staff/today",
        "/staff/calendar",
        "/staff/checkin",
    ],
}

DEFAULT_EMAILS = {
    "owner": ("OWNER_EMAIL", "owner@padela.id"),
    "superadmin": ("ADMIN_EMAIL", "admin@safir.id"),
    "staff": ("STAFF_EMAIL", "staff@padela.id"),
}


def login(email: str, password: str) -> dict:
    req = urllib.request.Request(
        f"{API_URL}/api/public/v1/auth/login",
        data=json.dumps({"email": email, "password": password}).encode(),
        headers={"Content-Type": "application/json", "User-Agent": "SafirAudit/1.0"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as res:
            body = json.loads(res.read())
    except urllib.error.HTTPError as e:
        raise SystemExit(f"login gagal untuk {email}: HTTP {e.code} {e.read()[:200]!r}")
    return body["data"]["tokens"]


def launch_browser(p):
    """Coba launch default; bila versi browser cache beda, cari executable di cache."""
    try:
        return p.chromium.launch()
    except Exception:
        pass
    roots = [
        os.environ.get("PLAYWRIGHT_BROWSERS_PATH", ""),
        os.path.expanduser("~/Library/Caches/ms-playwright"),
        os.path.expanduser("~/.cache/ms-playwright"),
    ]
    for root in roots:
        if not root or not os.path.isdir(root):
            continue
        for name in sorted(os.listdir(root), reverse=True):
            for rel in (
                "chrome-headless-shell-mac-arm64/chrome-headless-shell",
                "chrome-headless-shell-linux64/chrome-headless-shell",
                "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
            ):
                exe = os.path.join(root, name, rel)
                if os.path.isfile(exe):
                    return p.chromium.launch(executable_path=exe)
    raise SystemExit("Browser Playwright tidak ditemukan: jalankan `playwright install chromium`")


def audit_role(p, role: str, pages: list[str], password: str) -> list[str]:
    env_key, default_email = DEFAULT_EMAILS[role]
    email = os.environ.get(env_key, default_email)
    tokens = login(email, password)

    browser = launch_browser(p)
    context = browser.new_context(user_agent="SafirAudit/1.0")
    context.add_init_script(
        f"""
        try {{
          localStorage.setItem('booking.access_token', {json.dumps(tokens['access_token'])});
          localStorage.setItem('booking.refresh_token', {json.dumps(tokens.get('refresh_token', ''))});
        }} catch (e) {{}}
        """
    )
    failures: list[str] = []
    for path in pages:
        page = context.new_page()
        bad: list[str] = []
        page.on(
            "response",
            lambda r, bad=bad: bad.append(f"{r.status} {r.request.method} {r.url}")
            if r.status >= 400
            else None,
        )
        page.on("pageerror", lambda err, bad=bad: bad.append(f"pageerror: {err}"))
        try:
            page.goto(f"{CMS_URL}{path}", wait_until="networkidle", timeout=30_000)
            page.wait_for_timeout(300)
        except Exception as e:
            bad.append(f"navigasi gagal: {e}")
        else:
            text = page.inner_text("body")
            if "Akses ditolak" in text:
                bad.append("menampilkan 'Akses ditolak'")
            if "Terjadi kesalahan" in text or "Halaman tidak bisa ditampilkan" in text:
                bad.append("menampilkan error boundary")
        # abaikan request yang memang diharapkan gagal (mis. resolve domain pending)
        # tapi masih lebih aman menampilkan semuanya kecuali /favicon.ico
        bad = [b for b in bad if "favicon" not in b]
        if bad:
            failures.append(f"[{role}] {path}: " + "; ".join(bad))
            print(f"  FAIL {path}")
            for b in bad[:5]:
                print(f"       - {b}")
        else:
            print(f"  ok   {path}")
        page.close()
    browser.close()
    return failures


def main() -> int:
    password = os.environ.get("AUDIT_PASSWORD", "secret123")
    only = [a for a in sys.argv[1:] if not a.startswith("-")]
    failures: list[str] = []
    with sync_playwright() as p:
        for role, pages in ROLE_PAGES.items():
            if only and role not in only:
                continue
            print(f"== {role} ({len(pages)} halaman)")
            failures.extend(audit_role(p, role, pages, password))
    total = sum(len(v) for k, v in ROLE_PAGES.items() if not only or k in only)
    if failures:
        print(f"\nFAIL: {len(failures)}/{total} halaman bermasalah")
        return 1
    print(f"\nOK: {total} halaman, 0 respons >=400, 0 error boundary")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
