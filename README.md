# Hold the Crown

Original mobile-first medieval tower-defense game. Build a fortress, survive enemy hordes, and create powerful tower combinations. The priority is satisfying combat, not timers or pay-to-win.

## Private playtest (v0.1)
[Open the private Sites playtest](https://hold-the-crown-siege.dancingtune32.chatgpt.site) (ChatGPT sign-in may be required).

## Play v0.2 locally
Serve the entire `dist/` directory. Keep index.html, combat.js and render.js together for deployment after review. No dependencies or build step.

```sh
python3 -m http.server 8000 --directory dist
```

Open `http://localhost:8000` to play locally.

## Current features
- Three enemy lanes and endless waves
- Archer, cannon and frost towers; five upgrade levels
- Automatic targeting, splash damage, slow effects, meteor ability
- Gold rewards, combos, particles, optional audio, speed and pause
- Touch-friendly controls and local best-wave record

## Combat in v0.2
Waves start at 34 enemies and grow to 150. Every fifth consecutive kill within the combo window awards five extra gold. After each wave, pick one of three distinct cards. Bonuses stack for the run. Try Knusende treff with frost and a cannon to amplify splash damage against chilled enemies.

Every fifth wave the Storm King stops to prepare a strike worth 20 fortress health. Save Meteor for the four-second countdown to interrupt and stun him for three seconds. Otherwise Meteor targets the densest group. Its cooldown is 20 game seconds.

## Checks
Run from the repository root on a fresh local origin to isolate the test record.

```sh
node --check dist/combat.js && node --check dist/render.js && node --check tests/gameplay.js
python3 -m http.server 8001
```

Open http://localhost:8001/tests/ and expect PASS. The seeded browser test exercises buying, upgrades, pause, speed, wave rewards, card selection, boss timing, Meteor, synergy, defeat, records and restart.

Chromium portrait checks covered 320×568, 375×667, 390×844, 430×810 and 768×1024. The terrain is cached and particle counts are capped. Frame pacing, audio and touch on physical iOS devices still need playtesting. Late-wave balance remains provisional.

## Development workflow
GitHub is the source of truth for development. Use Codex to create changes and open pull requests. Test gameplay locally before merging. The Sites playtest is the separate deployment target; after changes have been accepted, publish the matching version to the existing Sites project. GitHub commits do not automatically deploy to Sites yet.

## Next milestone
See [ROADMAP.md](ROADMAP.md). See [AGENTS.md](AGENTS.md) for coding guidance.
