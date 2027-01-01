"""Check fast drags followed immediately by taps in a disposable Chromium page."""

import shutil
import sys

from playwright.sync_api import sync_playwright


def swipe(session, start, end):
    for i in range(7):
        x, y = [a + (b - a) * i / 6 for a, b in zip(start, end)]
        session.send("Input.dispatchTouchEvent", {
            "type": "touchMove" if i else "touchStart",
            "touchPoints": [{"x": x, "y": y}],
        })
    session.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
    page = browser.new_page(has_touch=True, is_mobile=True)
    session = page.context.new_cdp_session(page)
    page.goto(sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8001/dist/")
    page.locator("#loading").wait_for(state="detached")
    for width, height in [(390, 844), (844, 390), (320, 568), (768, 1024)]:
        page.set_viewport_size({"width": width, "height": height})
        page.evaluate("reset()")
        card = page.locator('#hand [data-pick="arrow"]').bounding_box()
        site = page.evaluate("""() => {
          const s = slots[1], r = C.getBoundingClientRect();
          return [r.left + s.x*r.width/W, r.top + s.y*r.height/H];
        }""")
        swipe(session, (card["x"] + card["width"]/2, card["y"] + 10), site)
        assert page.evaluate('slots[1].type === "arrow" && gold === 110')
        page.locator("#start").tap()
        assert page.evaluate("active")
        page.evaluate("spawned=total; enemies=[]; step(0.01)")
        page.locator("#options button").first.tap()
        board = page.locator("#blueprint").bounding_box()
        y = board["y"] + 240 / 470 * board["height"]
        x = board["x"] + 195 / 420 * board["width"]
        swipe(session, (x, y), (x - 40 / 420 * board["width"], y))
        page.locator("#applyBend").tap()
        assert page.evaluate("Math.abs(field.lanes[0][3] - 155) < 5 && roadWards.length === 1")
        print(width, height, "PASS")
    browser.close()
