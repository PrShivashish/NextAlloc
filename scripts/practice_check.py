"""Opt-in browser smoke test. Creates two synthetic accounts on the practice portal."""
import secrets
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

URL = "https://nextalloc-practice.onrender.com"


def exercise(browser, role, width):
    ctx = browser.new_context(viewport={"width": width, "height": 850})
    page = ctx.new_page()
    if "--preview" in sys.argv:
        root = Path(__file__).resolve().parents[1] / "app/frontend/dist"
        def preview(route):
            path = route.request.url.split("?", 1)[0][len(URL):]
            if route.request.resource_type == "document":
                return route.fulfill(path=root / "index.html")
            if path.startswith("/assets/"):
                file = (root / path[1:]).resolve()
                if file.is_relative_to(root) and file.is_file():
                    return route.fulfill(path=file)
            route.continue_()
        page.route(URL + "/**", preview)
    errors = []
    page.on("pageerror", lambda _: errors.append("script error"))
    page.on("response", lambda r: errors.append(r.status) if r.status >= 500 else None)
    response = page.goto(URL, timeout=180000)
    print(role, response.status, page.title(), flush=True)
    expect(page).to_have_url(re.compile(re.escape(URL) + "/.*"))
    user = "demo_" + secrets.token_hex(5)
    password = secrets.token_urlsafe(16) + "A9!"
    page.get_by_text("Create a practice account", exact=True).click(timeout=15000)
    page.get_by_role("button", name=role, exact=True).click()
    for phase in ("signup", "login"):
        page.locator("#login-email").fill(user)
        page.locator("#login-password").fill(password)
        if phase == "signup":
            repeat = page.locator("#repeat-password")
            repeat.fill("deliberately different")
            page.locator("form button[type=submit]").click()
            expect(page.get_by_role("alert")).to_contain_text("Passwords do not match")
            repeat.fill(password)
        page.locator("form button[type=submit]").click()
        expect(page).to_have_url(re.compile("/" + role.lower() + r"(/|$)"), timeout=20000)
        page.reload()
        if width < 600:
            page.get_by_role("button", name="Open navigation menu").click()
        logout = page.get_by_role("button", name="Sign out")
        expect(logout).to_be_visible(timeout=15000)
        expect(page.locator("#na-sidebar .na-role-pill")).to_have_text(role)
        print(role, phase, "role verified after reload", flush=True)
        logout.click()
        expect(page.locator("#login-email")).to_be_visible()
    assert not errors, errors
    ctx.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        chrome = pw.chromium.launch(channel="chrome")
        for name, width in [("Candidate", 1280), ("Provider", 390)]:
            exercise(chrome, name, width)
        chrome.close()
