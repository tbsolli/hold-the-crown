"use strict";

// Relative gain and minimum real seconds between hits, independent of game speed.
const mix = {
  alchemist: [0.34, 0.25],
  necromancer: [0.4, 0.3],
  druid: [0.32, 0.22],
  shrine: [0.23, 0.32],
  arrow: [0.29, 0.105],
  ballista: [0.44, 0.15],
  storm: [0.34, 0.21],
  cannon: [0.54, 0.23],
  frost: [0.27, 0.28],
  coin: [0.22, 0.55],
  gate: [0.58, 0.24],
  meteor: [0.9, 0.5],
  boss: [0.82, 0.7],
  horn: [0.65, 1],
  hero: [0.77, 0.4],
  win: [0.8, 0.6],
  build: [0.67, 0.09],
  upgrade: [0.67, 0.14],
  evolve: [0.74, 0.25],
};
let sound = false,
  audio = null,
  bus,
  inputBus,
  bank,
  loadingBank,
  pendingCue;
const voices = new Set(),
  lastCue = new Map(),
  variant = new Map();
try {
  sound = localStorage.getItem("htc-sound") === "1";
} catch {}
function updateAudioButton() {
  $("sound").textContent = sound ? "Sound on" : "Sound off";
  $("sound").setAttribute("aria-pressed", sound);
  $("sound").style.borderColor = sound ? "#ffce73" : "";
}
function audioFailed() {
  loadingBank = null;
  pendingCue = null;
  sound = false;
  updateAudioButton();
  $("sound").textContent = "Retry sound";
}
function unlockAudio() {
  if (!sound) return;
  try {
    if (!audio) {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      const limiter = audio.createDynamicsCompressor();
      limiter.threshold.value = -13;
      limiter.knee.value = 8;
      limiter.ratio.value = 5;
      limiter.attack.value = 0.003;
      limiter.release.value = 0.17;
      bus = audio.createGain();
      limiter.connect(bus).connect(audio.destination);
      inputBus = limiter;
    }
    if (audio.state !== "running") audio.resume().catch(() => {});
    if (!loadingBank && !bank) {
      loadingBank = fetch("siege.mp3?v=1300")
        .then((r) => {
          if (!r.ok) throw Error(r.status);
          return r.arrayBuffer();
        })
        .then((data) => audio.decodeAudioData(data))
        .then((decoded) => {
          bank = decoded;
          if (pendingCue) cue(...pendingCue);
          pendingCue = null;
        })
        .catch(audioFailed);
    }
  } catch {
    audioFailed();
  }
}
document.addEventListener("click", unlockAudio, true);
function cue(name, x = 210) {
  if (!sound || !audio) return;
  if (!bank) {
    pendingCue = [name, x];
    return;
  }
  const [level, gap] = mix[name];
  const now = audio.currentTime;
  if (
    voices.size >= (level < 0.6 ? 10 : 15) ||
    now - (lastCue.get(name) ?? -Infinity) < gap
  )
    return;
  lastCue.set(name, now);
  const n = variant.get(name) ?? 0;
  variant.set(name, n + 1);
  const [offset, length] = samples[name][n % samples[name].length];
  const src = audio.createBufferSource(),
    gain = audio.createGain();
  src.buffer = bank;
  src.playbackRate.value = [1, 0.966, 1.035, 0.988, 1.018][n % 5];
  gain.gain.value = level;
  src.connect(gain);
  const pan = audio.createStereoPanner?.();
  if (pan) {
    pan.pan.value = clamp((x - 210) / 490, -0.42, 0.42);
    gain.connect(pan).connect(inputBus);
  } else gain.connect(inputBus);
  voices.add(src);
  src.onended = () => {
    voices.delete(src);
    src.disconnect();
    gain.disconnect();
    pan?.disconnect();
  };
  src.start(now, offset, length);
}
$("sound").onclick = () => {
  sound = !sound;
  if (sound) {
    unlockAudio();
    cue("build");
  } else {
    pendingCue = null;
    for (const src of voices) src.stop();
    lastCue.clear();
  }
  try {
    localStorage.setItem("htc-sound", sound ? "1" : "0");
  } catch {}
  updateAudioButton();
};
updateAudioButton();
