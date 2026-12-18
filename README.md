# Hold the Crown

Original mobile-first medieval tower-defense game. Build a fortress, survive enemy hordes, and create powerful tower combinations. The priority is satisfying combat, not timers or pay-to-win.

## Private playtest (v0.1)
[Open the private Sites playtest](https://hold-the-crown-siege.dancingtune32.chatgpt.site) (ChatGPT sign-in may be required).

## Play v0.7
[Public GitHub Pages playtest](https://tbsolli.github.io/hold-the-crown/)

Tap a built tower to pause the action and inspect its current and next models, damage per hit, shots per second and range. Upgrades cost 60, 95, 150 and 235 gold. At levels 3 and 5 archers gain a second arrow, cannons expand their blast, frost chills an area, ballistas increase their air multiplier and storms chain to more targets. Tap Sell twice to recover 75% of the actual build and upgrade spend, rounded down. The starting archer is free.

Open **Top DMG** on the reward screen or **DMG** on the battlefield to see the latest wave. Site numbers match the labels between waves. Sold towers and their in-flight shots retain their own rows. Values are rounded after summing actual health lost, excluding overkill, Meteor and heroes. Restarting clears the report.

Tap **Maps** before a wave to preview Kingswood (three lanes), Frostpass (an early merge) or Cinder Rift (crossing paths). Changing battlefields starts a fresh run. Clear wave 5 in a single run on each battlefield to unlock the next. Frostpass grants enemies 15% extra health and Cinder Rift grants 30%. You can continue your current run after unlocking a map.

| Clear wave 5 on | Unlock | Hero ability |
| --- | --- | --- |
| Kingswood | Frostpass and Rowan | Rally doubles tower firing speed for 5 seconds |
| Frostpass | Cinder Rift and Eira | Blizzard chills all current enemies for 6 seconds |
| Cinder Rift | Kael | Wildfire burns 30% of each current enemy’s remaining HP, rounded up |

New heroes equip automatically. Choose another under Maps → Heroes. Tap the ability beside the tower hint once per wave during combat.

Map records start fresh in v0.6 because older saves only identify the overall best. The selected map, per-map best waves and hero are stored locally. An old selection that is still locked falls back to Kingswood. Best wave and banner unlocks are shared across maps.

The reward screen and pre-wave **Air incoming** warning show the next wave’s exact flying enemy counts. Build air defenses before starting it.

Use **Update game** in the header to check the latest release. Accepting a new version restarts the run. The best wave and equipped banner stay in browser storage. Checking the current version, declining or failing to connect leaves the run intact. This requires HTTP or HTTPS.

For each Pages release, increment the numeric data-build in index.html and match every script's v query to that number. Update the visible version and publish only the contents of dist/ together.

Bats fly straight toward the keep from wave 3, followed by tougher wyverns from wave 7. Cannons only hit ground enemies. Ballistas prioritize flyers and deal double damage to them. Storm lightning jumps up to twice within 82 units per jump, losing 20% damage each time. Archers, Frost and Meteor can hit both groups.

## Play locally
Serve the entire `dist/` directory. Keep index.html and all its sibling JavaScript files together for deployment after review. No dependencies or build step.

```sh
python3 -m http.server 8000 --directory dist
```

Open `http://localhost:8000` to play locally.

## Current features
- Three enemy lanes and endless waves
- Archer, cannon, frost, ballista and storm towers; five upgrade levels
- Automatic targeting, splash damage, slow effects, meteor ability
- Gold rewards, combos, particles, optional audio, speed and pause
- Touch-friendly controls and local best-wave record

## Fortress banners in v0.3
Tap the flag beside your best wave between battles. Pick one banner at a time. Your selection and unlocks follow your local best wave, including v0.2 records. If storage is blocked, progress lasts for the current page session.

| Banner | Clear wave | Effect |
| --- | --- | --- |
| Crown | Available immediately | Repair 5 additional HP after each wave |
| Falcon | 2 | Archers fire 20% faster |
| Glacier | 5 | Frost chills surrounding enemies within 38 units |
| Ember | 8 | Cannon blast radius increases from 47 to 60 |

From wave six, shield guards halve arrow and cannon damage until chilled. Watch for the blue shield moving aside. Meteor ignores shields. Enemy health scales faster after the first boss.

## Combat
Waves start at 34 enemies and grow to 150. Every fifth consecutive kill within the combo window awards five extra gold. After each wave, pick one of three distinct cards. Bonuses stack for the run. Try Shatter with frost and a cannon to amplify splash damage against chilled enemies.

Every fifth wave the Storm King stops to prepare a strike worth 20 fortress health. Save Meteor for the four-second countdown to interrupt and stun him for three seconds. Otherwise Meteor targets the densest group. Its cooldown is 20 game seconds.

## Checks
Run from the repository root on a fresh local origin to isolate the test record.

```sh
node --check dist/art.js && node --check dist/workshop.js && node --check dist/campaign.js && node --check dist/maps.js && node --check dist/combat.js && node --check dist/update.js && node --check dist/banners.js && node --check dist/render.js && node --check tests/gameplay.js
python3 -m http.server 8001
```

Open http://localhost:8001/tests/ and expect PASS. The seeded browser test exercises buying, upgrades, pause, speed, wave rewards, card selection, boss timing, Meteor, synergy, defeat, records and restart.

Chromium portrait checks covered 320×568, 375×667, 390×844, 430×810 and 768×1024. The terrain is cached and particle counts are capped. Frame pacing, audio and touch on physical iOS devices still need playtesting. Late-wave balance remains provisional.

## Development workflow
GitHub is the source of truth for development. Use Codex to create changes and open pull requests. Test gameplay locally before merging. The Sites playtest is the separate deployment target; after changes have been accepted, publish the matching version to the existing Sites project. GitHub commits do not automatically deploy to Sites yet.

## Next milestone
See [ROADMAP.md](ROADMAP.md). See [AGENTS.md](AGENTS.md) for coding guidance.

### Dusk visual playtest (style C)

This branch uses original Blender models for the three campaign maps, five tower families at five levels each and eight enemy types. Canvas draws fixed-angle WebP sprites with baked lighting. Moving units use eight frames. The camera cannot rotate. No Blender installation is needed to play.

To rebuild the artwork from the repository root with Blender 4.3 and ImageMagick, run

```sh
for scene in 0 1 2 towers units; do
  blender -b -t 2 -P tools/dusk.py -- "$scene"
done
for name in map0 map1 map2 towers units; do
  convert "dist/dusk/$name.png" -quality 88 "dist/dusk/$name.webp"
done
```

Only the WebP files are needed in the static build. Serve the repository root to open /dist/ and /tests/.

### Full-screen controls (build 702)

The game fills the available viewport and respects device safe areas. In landscape the controls move beside the map. The menu pauses the wave and contains audio, full screen (when supported), update checks and the previous tower report. Choose maps, heroes and banners between waves. The start button gives way to Meteor and any unlocked hero ability during combat.

Browser chrome may remain visible on devices without the Fullscreen API. Tested in Chromium with simulated touch and portrait and landscape viewports. Physical iOS testing is still pending.
