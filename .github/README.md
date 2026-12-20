<h1 align="center">♛ Hold the Crown</h1>
<p align="center"><strong>Heroes &amp; Champions · v1.7</strong></p>
<h2 align="center"><a href="https://tbsolli.github.io/hold-the-crown/">▶ Play Hold the Crown</a></h2>
<p align="center">Free to play in your browser · No account required</p>

Three roads lead to your gate. You start with one Archer, one soldier and 160 gold. Where will you hold the line?

Defend **10 maps** with **9 tower families**. Send soldiers to block a charge, fuse two towers on a single site, or save Meteor for the moment a boss starts casting.

### Your first siege

1. Tap a **+** near a bend in Kingswood. Try a **Cannon** where the roads meet. Your Archer can cover flying enemies.
2. Open **Wave intel** to scout the attack. Leave soldiers on **Auto** or choose a lane under **Deploy soldiers**.
3. Tap **Start Wave**. Between waves, pick a reward and tap a tower to upgrade it. At level 3, choose a specialty.
4. On wave 5, cast **Meteor** during the boss countdown. Clear the wave to unlock **Frostpass** and **Rowan**, or stay in Kingswood for Endless.

### New in 1.7

- **Move your champion.** Tap open ground to reposition. Your hero attacks automatically on arrival. Tap a tower to manage it as usual.
- **Unlock six heroes.** Clear wave 5 on the first six maps to recruit Rowan, Eira, Kael, Alden, Nyx and Vesper in order. Earlier clears count.
- **Train your team.** Choose a skill talent at 3 XP and a personal attack talent at 8 XP under **Menu → Heroes**. Check **Battle report → Defense** to see how your champion performed.

### Crown Trials and tower tactics

- **Take a Crown Trial.** Before wave 4, tap **♛ Crown Trial** and choose **Accept trial**. Each map has its own assault. Defeat all 12 gold-marked enemies and survive the wave for 60 extra gold.
- **Collect 30 crowns.** Earn one per map and difficulty. Each new crown awards 12 stone and 4 iron. Check your collection under **Menu → Maps**.
- **Choose your target.** Tap any tower and change **Target**. Try aiming an Archer at healers while a Cannon covers enemies closest to the gate. Both weapons on a fused tower follow your order.

### Playing on iPhone

Open the game in Safari. Progress stays in the browser you play in. Clearing site data erases it. Use **Menu → Update game** between runs to get the latest version. Installing an update ends the current run.

[Report a bug or suggest a change](https://github.com/tbsolli/hold-the-crown/issues/new) · [Roadmap](https://github.com/tbsolli/hold-the-crown/blob/champions-v17/ROADMAP.md) · [Credits](https://github.com/tbsolli/hold-the-crown/blob/champions-v17/dist/CREDITS.txt)

<details>
<summary><strong>Source code and local play</strong></summary>

The [1.7 source](https://github.com/tbsolli/hold-the-crown/tree/champions-v17) includes the game, tests and art tools. GitHub Pages serves the [published build](https://github.com/tbsolli/hold-the-crown/tree/gh-pages). The game files on the default branch are an earlier prototype.

From a checkout of `champions-v17`, start a local server in the repository root.

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/dist/` to play or `http://localhost:8000/tests/` to run the browser checks. The game uses HTML5 Canvas and JavaScript with no build step.

</details>
