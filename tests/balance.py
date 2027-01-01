"""Run with Python Playwright and Chromium against a fresh local server."""

from playwright.sync_api import sync_playwright
from pathlib import Path
from statistics import mean
import sys, json, shutil

base = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8320/dist/"
script = Path(__file__).with_suffix(".js").read_text()
with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which("chromium"))
    p = b.new_page()
    p.goto(base)
    p.locator("#loading").wait_for(state="detached")
    for strategy, mode in [
        ("archers", 0),
        ("idle", 0),
        ("mixed", 0),
        ("roadcraft", 0),
        ("veteran", 0),
        ("reborn", 0),
        ("mixed", 1),
        ("mixed", 2),
        ("runes", 0),
        ("mystic", 0),
        ("legends", 0),
        ("talents", 0),
        ("trial", 0),
        ("adaptive", 2),
        *((name, 1) for name in ["Rowan", "Eira", "Kael", "Alden", "Nyx", "Vesper"]),
    ]:
        groups = []
        for i in range(p.evaluate("maps.length")):
            groups.append(
                [
                    p.evaluate(
                        script,
                        dict(
                            strategy=strategy,
                            mapIndex=i,
                            mode=mode,
                            seed=seed,
                            maxWave=10,
                        ),
                    )
                    for seed in [42, 713, 1977]
                ]
            )
        runs = sum(groups, [])

        def won(run, w):
            return len(run) >= w and run[w - 1][0] > 0

        print(
            strategy,
            mode,
            "wins 1/3/5/8/10",
            [sum(won(r, w) for r in runs) for w in [1, 3, 5, 8, 10]],
            "wave 5 by map",
            [sum(won(r, 5) for r in g) for g in groups],
            "mean HP5",
            round(mean(r[4][0] if won(r, 5) else 0 for r in runs)),
            flush=True,
        )
        if strategy == "trial":
            print("Crowns", sum(won(r,4) and r[3][3] == 12 for r in runs), "of",len(runs))
        if len(sys.argv) > 2:
            with open(sys.argv[2], "a") as f:
                print(json.dumps([strategy, mode, groups]), file=f)
