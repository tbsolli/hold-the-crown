# AGENTS.md — Hold the Crown

## Goal
Build an original, satisfying, mobile-first tower-defense game for iPhone and iPad. Keep core gameplay fun before adding kingdom management or monetization. Do not copy proprietary game art, characters, interface or levels.

## Repository
- `dist/index.html`: playable v0.1 (HTML, CSS, Canvas 2D, JavaScript; no dependencies).
- `ROADMAP.md`: agreed milestones.
- `README.md`: local testing and playtest URL.

## Implementation
- Preserve the ability to run using a plain static HTTP server; use small modules if growing the codebase.
- Design for touch first, then desktop. Keep the wave start button and abilities reachable, readable and responsive. Respect reduced motion where practical.
- Prioritize consistent frame times, responsive feedback, readable enemies, visible hit effects, combos and satisfying sound with a mute option.
- Keep game simulation and rendering distinct when refactoring. Prefer data-driven tower/enemy stats and deterministic tests for core balance.
- Maintain an original visual identity and avoid third-party assets without documented rights.
- No external analytics, payment systems or real-money mechanics without explicit approval.

## Validation
- Check JavaScript syntax and exercise the game in a browser after changes.
- Test tower purchase/upgrade gold accounting, wave transitions, enemy damage, boss behavior when implemented, meteor cooldown, pause/resume, restart, speed and saved records.
- Test portrait phone and tablet layouts, plus reduced viewport heights.
- Keep a playable version on main. Document completed changes and known limitations.

## Delivery
Use small commits or PRs against main. Do not assume GitHub automatically deploys to Sites; the existing private Sites playtest must be republished with the corresponding source when ready.
