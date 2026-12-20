<h1 align="center">♛ Hold the Crown</h1>
<p align="center"><strong>Kingdoms at War · v1.5.1</strong></p>
<h2 align="center"><a href="https://tbsolli.github.io/hold-the-crown/">▶ Play Hold the Crown</a></h2>
<p align="center">Free to play in your browser · No account required</p>

Three roads lead to your gate. You start with one Archer, one soldier and 160 gold. Where will you hold the line?

Defend **10 maps** with **9 tower families**. Send soldiers to block a charge, fuse two towers on a single site, or save Meteor for the moment a boss starts casting.

### Your first siege

1. Tap a **+** near a bend in Kingswood. Try a **Cannon** where the roads meet. Your Archer can cover flying enemies.
2. Open **Wave intel** to scout the attack. Leave soldiers on **Auto** or choose a lane under **Deploy soldiers**.
3. Tap **Start Wave**. Between waves, pick a reward and tap a tower to upgrade it. At level 3, choose a specialty.
4. On wave 5, cast **Meteor** during the boss countdown. Clear the wave to unlock **Frostpass** and **Rowan**, or stay in Kingswood for Endless.

### New in 1.5.1

- **Break armor.** Land three arrows on a Knight or Ironclad. The next hit bypasses its armor. Archers also deal 25% extra damage to enemies held by soldiers.
- **Find the weak lane.** Open **Battle report → Defense** after a wave or defeat to see which enemies reached the gate and how your soldiers performed.
- **Plan beyond wave 5.** Enemy health ramps up after the first boss. Redistribute talents for free between waves in **Menu → War Council**.

### Playing on iPhone

Open the game in Safari. Progress stays in the browser you play in. Clearing site data erases it. Use **Menu → Update game** between runs to get the latest version. Installing an update ends the current run.

[Report a bug or suggest a change](https://github.com/tbsolli/hold-the-crown/issues/new) · [Roadmap](https://github.com/tbsolli/hold-the-crown/blob/tactics-v151/ROADMAP.md) · [Credits](https://github.com/tbsolli/hold-the-crown/blob/tactics-v151/dist/CREDITS.txt)

<details>
<summary><strong>Source code and local play</strong></summary>

The [1.5.1 source](https://github.com/tbsolli/hold-the-crown/tree/tactics-v151) includes the game, tests and art tools. GitHub Pages serves the [published build](https://github.com/tbsolli/hold-the-crown/tree/gh-pages). The game files on the default branch are an earlier prototype.

From a checkout of `tactics-v151`, start a local server in the repository root.

```sh
python3 -m http.server 8000
```

Open `http://localhost:8000/dist/` to play or `http://localhost:8000/tests/` to run the browser checks. The game uses HTML5 Canvas and JavaScript with no build step.

</details>
