"""Optional: pip install playwright; python -m playwright install chromium
Start npm run dev first, then python tests/browser_smoke.py.
"""
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda err: errors.append(str(err)))
    page.on("dialog", lambda dialog: dialog.accept())
    page.goto("http://localhost:8787")
    expect(page.locator("#product-name")).to_have_text("NovaBook N14")
    page.get_by_role("button", name="Who made you?").click()
    expect(page.locator("#messages")).to_contain_text("NovaWorks")
    page.get_by_role("button", name="Find a repair").click()
    expect(page.locator("#plan")).to_contain_text("₹2,400")
    expect(page.locator("#plan")).to_contain_text("Exact part or revision does not match")
    page.locator("#recovery .dismiss").click()
    page.locator("#settings-open").click()
    page.locator("#avatar-choice").select_option("halo")
    expect(page.locator("#avatar")).to_have_attribute("data-style", "halo")
    page.locator("#settings .dismiss").click()
    page.locator("#records-open").click()
    page.locator("#qr-open").click()
    expect(page.locator("#qr-dialog")).to_be_visible()
    page.locator("#qr-close").click()
    page.locator("#records .dismiss").click()
    page.locator("#product").select_option("AF-F01-018")
    expect(page.locator("#product-name")).to_have_text("Form One")
    page.get_by_role("button", name="Find a repair").click()
    expect(page.locator("#plan")).to_contain_text("₹800")
    assert not errors, errors
    browser.close()
