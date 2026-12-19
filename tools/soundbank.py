"""Build dist/siege.mp3 and cue offsets from Kenney Impact Sounds 1.0.
Run from the repository root with the path to the unpacked Audio directory.
Requires Python, numpy, scipy, ffmpeg and a local copy of the CC0 pack.
"""

from pathlib import Path
from functools import lru_cache
import json, sys, subprocess
import numpy as np
from scipy import signal

folder = Path(sys.argv[1])
rng = np.random.default_rng(1200)
rate = 32000


@lru_cache(None)
def sample(name, index):
    path = folder / f"impact{name}_00{index}.ogg"
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-loglevel",
            "error",
            "-i",
            str(path),
            "-ar",
            str(rate),
            "-ac",
            "1",
            "-f",
            "f32le",
            "-",
        ]
    )
    data = np.frombuffer(raw, np.float32)
    data = data[np.argmax(abs(data) > 0.015) :]
    return data / max(abs(data))


def band(x, lo, hi):
    return signal.sosfilt(
        signal.butter(2, [lo, hi], btype="bandpass", fs=rate, output="sos"), x
    )


def mix(name, length, variant):
    t = np.arange(round(rate * length)) / rate
    out = np.zeros_like(t)

    def layer(material, volume, speed=1, offset=0, idx=0):
        a = sample(material, (variant + idx) % 5)
        out[:] += volume * np.interp(
            (t - offset) * rate * speed, np.arange(len(a)), a, left=0, right=0
        )

    def air(lo, hi, amp, decay, delay=0, attack=0.001):
        x = band(rng.standard_normal(len(t)), lo, hi)
        u = np.maximum(0, t - delay)
        out[:] += amp * x / np.std(x) * np.exp(-u / decay) * (1 - np.exp(-u / attack))

    def drum(base, amp, decay, delay=0):
        u = np.maximum(0, t - delay)
        phase = 2 * np.pi * (base * u + 3.2 * (1 - np.exp(-u * 63)))
        out[:] += (
            amp * (np.sin(phase) + 0.37 * np.sin(phase * 1.96)) * np.exp(-u / decay)
        )

    if name in ("arrow", "ballista"):
        heavy = name == "ballista"
        layer("Wood_medium" if heavy else "Wood_light", 0.8, 0.8 if heavy else 1.16)
        layer("Punch_medium", 0.44, 0.92, 0.018, 1)
        air(900, 4700, 0.13, 0.045, attack=0.007)
        if heavy:
            layer("Metal_light", 0.22, 0.66, 0.035)
            drum(103, 0.35, 0.095)
    elif name in ("cannon", "meteor", "gate"):
        big = name == "meteor"
        drum(48 if big else 76, 0.95, 0.29 if big else 0.16)
        layer("Punch_heavy", 0.82, 0.60)
        layer("Plank_medium", 0.55, 0.54, 0.045)
        air(90, 550, 0.35, 0.34 if big else 0.15)
        air(700, 5600, 0.19, 0.072)
        if big:
            layer("Glass_heavy", 0.45, 0.5, 0.09)
            air(40, 180, 0.27, 0.46, 0.12)
            drum(67, 0.45, 0.28, 0.22)
        elif name == "gate":
            layer("Wood_heavy", 1.25, 0.8, 0.035)
            layer("Metal_medium", 0.5, 0.72, 0.1)
        else:
            layer("Soft_heavy", 0.4, 0.7, 0.09)
    elif name == "frost":
        layer("Glass_medium", 0.68, 1.25)
        layer("Glass_light", 0.42, 1.6, 0.046, 2)
        layer("Bell_heavy", 0.11, 1.55, 0.08)
        air(1000, 7100, 0.066, 0.18, attack=0.02)
    elif name == "storm":
        for j in range(5):
            air(800, 6700, 0.24, 0.024, j * 0.024)
        layer("Glass_heavy", 0.54, 0.6)
        air(70, 510, 0.23, 0.21, 0.037)
        drum(89, 0.54, 0.15, 0.03)
    elif name in ("horn", "boss", "win", "hero"):
        layer("Bell_heavy", 0.45, 0.45)
        drum(75, 0.48, 0.21)
        air(170, 950, 0.034, 0.44)
        notes = {
            "horn": [146.83, 220],
            "boss": [110, 82.41],
            "win": [196, 246.94, 293.66, 392],
            "hero": [164.81, 246.94, 329.63],
        }[name]
        for i, f in enumerate(notes):
            u = np.maximum(0, t - i * 0.165)
            phase = (
                2
                * np.pi
                * f
                * (u + 0.0013 * np.exp(-u * 25) - 0.0013 + 0.00025 * np.sin(27 * u))
            )
            env = (1 - np.exp(-u * 33)) * np.exp(-u * 3.9)
            for k in range(1, 8):
                out += env * 0.33 * np.sin(phase * k) / k**1.35
    elif name == "alchemist":
        layer("Glass_light", .38, .8)
        air(650, 3800, .16, .2, .018, .035)
        for i in range(4):
            drum(260+i*71, .26, .028, .03+i*.045)
    elif name == "necromancer":
        air(140, 740, .21, .25, 0, .065)
        layer("Soft_heavy", .5, .55, .08)
        drum(109, .36, .23, .06)
        out += .16*np.sin(2*np.pi*(235*t-96*t*t))*np.exp(-t*6)
    elif name == "druid":
        layer("Plank_medium", .56, .85)
        layer("Wood_light", .64, .69, .074, 1)
        air(500, 5500, .09, .14)
    elif name == "shrine":
        layer("Bell_heavy", .52, 1.12)
        air(1600, 4700, .04, .13)
        for freq in (440, 660, 880):
            out += .13*np.sin(2*np.pi*freq*t)*np.exp(-t*6)
    elif name == "coin":
        layer("Metal_light", 0.52, 1.6)
        layer("Plate_light", 0.36, 1.28, 0.046, 2)
    elif name == "build":
        layer("Wood_heavy", 0.93, 0.85)
        layer("Wood_medium", 0.45, 1.15, 0.12, 1)
        layer("Metal_light", 0.28, 1.32, 0.13)
    elif name in ("upgrade", "evolve"):
        layer("Mining", 0.64, 0.85)
        layer("Metal_medium", 0.56, 1.2, 0.115, 1)
        layer("Bell_heavy", 0.64, 1.4, 0.20, 2)
        if name == "evolve":
            layer("Bell_heavy", 0.86, 1.05, 0.34, 2)
            drum(96, 0.56, 0.18)
            air(850, 4900, 0.09, 0.35, 0.1, 0.09)
    # Early courtyard reflections and a short diffuse tail, baked once.
    impulse = band(rng.standard_normal(round(0.38 * rate)), 160, 4900)
    impulse *= np.exp(-np.arange(len(impulse)) / (rate * 0.092))
    impulse *= 0.22 / np.linalg.norm(impulse)
    for delay, gain in ((0.024, 0.18), (0.057, 0.12), (0.091, 0.074)):
        impulse[int(delay * rate)] += gain
    out = band(out, 48, 12700)
    out += signal.fftconvolve(out, impulse)[: len(t)]
    out = np.tanh(1.6 * out / max(abs(out)))
    out *= np.minimum(1, t / 0.001) * np.minimum(1, (length - t) / 0.055)
    return out * 0.91


bank = []
markers = {}
cursor = 0
for name, length, variants in [
    ("arrow", 0.34, 4),
    ("ballista", 0.49, 3),
    ("frost", 0.59, 3),
    ("storm", 0.66, 3),
    ("cannon", 0.88, 4),
    ("meteor", 1.65, 2),
    ("coin", 0.35, 3),
    ("build", 0.62, 2),
    ("upgrade", 0.93, 2),
    ("evolve", 1.36, 2),
    ("horn", 1.18, 1),
    ("boss", 1.48, 1),
    ("win", 1.72, 1),
    ("hero", 1.25, 1),
    ("gate", 0.85, 3),
    ("alchemist", .61, 3),
    ("necromancer", .78, 3),
    ("druid", .42, 3),
    ("shrine", .74, 3),
]:
    markers[name] = []
    for i in range(variants):
        clip = mix(name, length, i)
        bank.extend([np.zeros(1920), clip])
        cursor += 1920
        markers[name].append([round(cursor / rate - 0.005, 4), length + 0.04])
        cursor += len(clip)
bank.append(np.zeros(1920))
subprocess.run(
    [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-f",
        "f32le",
        "-ar",
        str(rate),
        "-ac",
        "1",
        "-i",
        "-",
        "-b:a",
        "112k",
        "dist/siege.mp3",
    ],
    input=np.concatenate(bank).astype("f").tobytes(),
    check=True,
)
Path("dist/samples.js").write_text(
    "// Generated by tools/soundbank.py\nconst samples = "
    + json.dumps(markers, indent=2)
    + ";\n"
)
