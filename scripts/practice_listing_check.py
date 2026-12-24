"""Opt-in live test: publishes one fictional listing and closes it after search."""
import secrets
from playwright.sync_api import sync_playwright, expect
from practice_check import URL


def register(browser, role):
    page = browser.new_page(viewport={"width": 1440, "height": 950})
    page.goto(URL, timeout=180000)
    page.get_by_text("Create a practice account", exact=True).click()
    page.get_by_role("button", name=role, exact=True).click()
    page.locator("#login-email").fill("qa_" + secrets.token_hex(6))
    password = secrets.token_urlsafe(16) + "A7!"
    for field in ("#login-password", "#repeat-password"):
        page.locator(field).fill(password)
    page.locator("form button[type=submit]").click()
    expect(page.locator("#na-sidebar .na-role-pill")).to_have_text(role, timeout=20000)
    return page


def verify(browser):
    provider = register(browser, "Provider")
    candidate = register(browser, "Candidate")
    title = "Fictional QA internship " + secrets.token_hex(4)
    provider.get_by_role("link", name="My opportunities").click()
    provider.get_by_role("button", name="New opportunity").click()
    provider.get_by_placeholder("e.g. Data Analytics Intern").fill(title)
    provider.locator("select").first.select_option(index=1)
    provider.locator("select").last.select_option(index=1)
    provider.get_by_placeholder("e.g. Python, SQL").fill("Python, SQL")
    provider.locator("textarea").first.fill("Temporary fictional listing for a practice portal test. No real applications.")
    with provider.expect_response(lambda r: r.request.method == "POST" and r.url.endswith("/providers/me/opportunities")) as saved:
        provider.get_by_role("button", name="Publish", exact=True).click()
    assert saved.value.ok, saved.value.status
    print("Published", title, flush=True)
    try:
        candidate.get_by_role("link", name="Explore opportunities").click()
        candidate.get_by_label("Search opportunities").fill(title)
        candidate.get_by_role("button", name="Search", exact=True).click()
        expect(candidate.get_by_text(title, exact=True).first).to_be_visible(timeout=15000)
        print("Candidate found the correct listing")
    finally:
        with provider.expect_response(lambda r: r.request.method == "PATCH" and r.url.endswith("/status")) as closed:
            provider.get_by_role("button", name="Close " + title, exact=True).click()
        assert closed.value.ok, closed.value.status
        print("Listing closed")


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="chrome")
        verify(browser)
        browser.close()
