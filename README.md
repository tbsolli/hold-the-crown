# Hold the Crown · Development notes

**[Play the current game](https://tbsolli.github.io/hold-the-crown/)** · [Player guide](.github/README.md)

Original mobile-first medieval tower-defense game. Build a fortress, survive enemy hordes, and create powerful tower combinations. The priority is satisfying combat, not timers or pay-to-win.

## Play v0.1
[Open the private Sites playtest](https://hold-the-crown-siege.dancingtune32.chatgpt.site) (ChatGPT sign-in may be required).

The current prototype is a standalone HTML5 Canvas game in `dist/index.html`. No dependencies or build step.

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

## Development workflow
GitHub is the source of truth for development. Use Codex to create changes and open pull requests. Test gameplay locally before merging. The Sites playtest is the separate deployment target; after changes have been accepted, publish the matching version to the existing Sites project. GitHub commits do not automatically deploy to Sites yet.

## Next milestone
See [ROADMAP.md](ROADMAP.md). See [AGENTS.md](AGENTS.md) for coding guidance.
