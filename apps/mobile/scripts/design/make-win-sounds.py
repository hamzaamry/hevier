"""Synthesise the sounds of a better set in Log Workout (assets/sounds/).

Our own sounds, from sine waves and noise, so there is nothing to license:
hit.wav (an extra rep landing; the app plays it at other speeds for other
notes), record.wav and heaviest.wav, which follow their show's timing
(WIN_MOTION in constants/motion.ts). Standard library only.

Usage, from apps/mobile: python3 scripts/design/make-win-sounds.py
"""
import math
import random
import struct
import wave

RATE = 44100
random.seed(1)


class Track:
    def __init__(self, seconds):
        self.samples = [0.0] * int(RATE * seconds)

    def tone(self, freq, at, length, gain, to=None, soft=False):
        """A note fading out, sliding to `to` if given; `soft` adds the odd harmonics of a triangle."""
        phase = 0.0
        for i in range(int(length * RATE)):
            n = int(at * RATE) + i
            if n >= len(self.samples):
                break
            t = i / RATE
            phase += 2 * math.pi * freq * ((to / freq) ** (t / length) if to else 1) / RATE
            v = math.sin(phase)
            if soft:
                v += -math.sin(3 * phase) / 9 + math.sin(5 * phase) / 25
            self.samples[n] += v * gain * min(1, t / 0.004) * math.exp(-6.5 * t / length)

    def thud(self, at, gain):
        self.tone(120, at, 0.28, gain, to=42)
        self.tone(800, at, 0.03, 0.1 * gain)

    def whoosh(self, at, length, gain, start, end):
        """Noise through a band that slides from one pitch to another."""
        low = band = 0.0
        for i in range(int(length * RATE)):
            n = int(at * RATE) + i
            if n >= len(self.samples):
                break
            q = i / (length * RATE)
            f = 2 * math.sin(math.pi * start * (end / start) ** q / RATE)
            high = random.uniform(-1, 1) - low - band
            band += f * high
            low += f * band
            self.samples[n] += band * gain * math.sin(math.pi * q)

    def chord(self, at, gain):
        for i, f in enumerate([523.3, 659.3, 784, 1046.5]):
            self.tone(f, at + i * 0.07, 0.75, gain, soft=True)

    def save(self, name, peak):
        fade = int(0.05 * RATE)
        for k in range(fade):
            self.samples[-fade + k] *= 1 - k / fade
        top = max(abs(s) for s in self.samples)
        with wave.open(f"assets/sounds/{name}.wav", "wb") as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(RATE)
            w.writeframes(b"".join(struct.pack("<h", int(s / top * peak * 32767)) for s in self.samples))
        print(name, f"{len(self.samples) / RATE:.2f}s")


hit = Track(0.6)
hit.thud(0, 0.55)
hit.tone(523.3, 0, 0.55, 0.3, soft=True)
hit.tone(785, 0.05, 0.45, 0.14, soft=True)
hit.save("hit", 0.5)

record = Track(1.7)
record.thud(0, 0.8)
record.whoosh(0, 0.5, 0.25, 500, 2600)
record.chord(0.22, 0.2)
record.tone(1568, 1.28, 0.35, 0.14, soft=True)
record.tone(150, 1.28, 0.12, 0.3, to=70)
record.save("record", 0.5)

heaviest = Track(3.3)
heaviest.tone(90, 0, 0.5, 0.45, to=48)
heaviest.whoosh(0, 0.4, 0.3, 200, 1500)
heaviest.tone(58, 0.35, 0.25, 0.5, to=44)
heaviest.tone(58, 0.57, 0.2, 0.35, to=44)
for i in range(16):  # the wheels ticking faster as it runs past the old best
    q = i / 15
    heaviest.tone(300 + 500 * q, 0.62 + 0.86 * (0.3 + 0.7 * q**0.7), 0.035, 0.1)
heaviest.thud(1.48, 1)
heaviest.chord(1.51, 0.2)
heaviest.whoosh(1.48, 0.6, 0.35, 150, 2200)
heaviest.thud(2.16, 0.9)
heaviest.tone(1568, 2.86, 0.35, 0.14, soft=True)
heaviest.tone(150, 2.86, 0.12, 0.3, to=70)
heaviest.save("heaviest", 0.6)
