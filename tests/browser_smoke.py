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
    page.locator("#recovery .dismiss").click()
    page.locator("#connections-open").click()
    expect(page.locator("#network a[data-result=verified]")).to_have_count(3)
    expect(page.locator("#evidence")).to_contain_text("DEMO-INS-004")
    page.locator("#records .dismiss").click()
    for name in ("Velo Seven", "Luma", "Kora", "Trek 18"):
        page.locator(".next").click()
        expect(page.locator("#product-name")).to_have_text(name)
        expect(page.locator("#avatar")).to_have_attribute("data-style", "object")
    page.goto("http://localhost:8787/launch.html")
    page.locator("#step").click()
    expect(page.locator("section:visible")).to_contain_text("Ask me first")
    for port, count in [(8788, 6), (8789, 8), (8790, 6)]:
        page.goto(f"http://localhost:{port}")
        expect(page.locator(".inventory article")).to_have_count(count)
    assert not errors, errors
    browser.close()
