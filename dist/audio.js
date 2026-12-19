"use strict";

// No downloaded samples. Limit overlapping sounds even at double speed.
let sound = false,
  audio = null,
  bus,
  noise;
const voices = new Set(),
  lastCue = new Map();
try {
  sound = localStorage.getItem("htc-sound") === "1";
} catch {}
function unlockAudio() {
  if (!sound) return;
  try {
    if (!audio) {
      audio = new (window.AudioContext || window.webkitAudioContext)();
      bus = audio.createGain();
      bus.connect(audio.destination);
      noise = audio.createBuffer(
        1,
        Math.ceil(audio.sampleRate * 0.6),
        audio.sampleRate,
      );
      const samples = noise.getChannelData(0);
      let n = 981;
      for (let i = 0; i < samples.length; i++) {
        n = (n * 16807) % 2147483647;
        samples[i] = n / 1073741824 - 1;
      }
    }
    if (audio.state !== "running") audio.resume().catch(() => {});
  } catch {
    sound = false;
    updateAudioButton();
  }
}
document.addEventListener("click", unlockAudio, true);
function updateAudioButton() {
  $("sound").textContent = sound ? "Sound on" : "Sound off";
  $("sound").setAttribute("aria-pressed", sound);
  $("sound").style.borderColor = sound ? "#ffce73" : "";
}
function playVoice(freq, duration, volume, shape, end, delay = 0) {
  if (!sound || !audio || voices.size >= 18) return;
  const start = audio.currentTime + delay;
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  gain.connect(bus);
  let src;
  if (shape === "noise") {
    src = audio.createBufferSource();
    src.buffer = noise;
    const filter = audio.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(freq, start);
    filter.frequency.exponentialRampToValueAtTime(end, start + duration);
    src.connect(filter).connect(gain);
  } else {
    src = audio.createOscillator();
    src.type = shape;
    src.frequency.setValueAtTime(freq, start);
    src.frequency.exponentialRampToValueAtTime(end, start + duration);
    src.connect(gain);
  }
  voices.add(src);
  src.onended = () => {
    voices.delete(src);
    src.disconnect();
    gain.disconnect();
  };
  src.start(start);
  src.stop(start + duration);
}
function tone(freq, dur = 0.09, vol = 0.035, shape = "triangle") {
  playVoice(freq, dur, vol, shape, Math.max(40, freq * 0.5));
}
const sounds = {
  arrow: [
    [1600, 0.07, 0.055, "noise", 500],
    [530, 0.065, 0.018, "triangle", 190],
  ],
  ballista: [
    [2200, 0.14, 0.08, "noise", 350],
    [245, 0.16, 0.04, "triangle", 82],
  ],
  cannon: [
    [150, 0.26, 0.12, "sine", 39],
    [3100, 0.25, 0.16, "noise", 110],
  ],
  meteor: [
    [220, 0.56, 0.17, "sine", 34],
    [4800, 0.55, 0.25, "noise", 100],
    [88, 0.34, 0.08, "triangle", 43, 0.09],
  ],
  frost: [
    [1180, 0.25, 0.025, "sine", 1140],
    [1760, 0.17, 0.018, "sine", 1790, 0.04],
  ],
  storm: [
    [5200, 0.14, 0.09, "noise", 680],
    [295, 0.13, 0.032, "sawtooth", 85],
  ],
  coin: [[1190, 0.075, 0.016, "sine", 1300]],
  upgrade: [
    [523, 0.32, 0.05, "triangle", 523],
    [659, 0.33, 0.045, "triangle", 659, 0.085],
    [784, 0.42, 0.04, "triangle", 784, 0.17],
  ],
  evolve: [
    [392, 0.36, 0.05, "triangle", 392],
    [523, 0.34, 0.045, "triangle", 523, 0.075],
    [659, 0.4, 0.04, "triangle", 659, 0.15],
    [1046, 0.54, 0.035, "sine", 1046, 0.24],
  ],
};
function cue(name) {
  if (!sound || !audio) return;
  const gap = name === "coin" ? 0.11 : 0.06;
  if (audio.currentTime - (lastCue.get(name) ?? -1) < gap) return;
  lastCue.set(name, audio.currentTime);
  for (const layer of sounds[name]) playVoice(...layer);
}
$("sound").onclick = () => {
  sound = !sound;
  if (sound) {
    unlockAudio();
    tone(550, 0.1);
  } else if (audio) {
    for (const src of voices) src.stop();
    lastCue.clear();
  }
  try {
    localStorage.setItem("htc-sound", sound ? "1" : "0");
  } catch {}
  updateAudioButton();
};
updateAudioButton();
