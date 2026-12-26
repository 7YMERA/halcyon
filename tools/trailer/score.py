"""The trailer's music, made from nothing: python3 tools/trailer/score.py out.wav   Needs numpy and scipy.
120 beats a minute, E minor. Hits sit on the cuts in shots.mjs. The shape: it lifts off as she dives (9 s), peaks from 12 to 45,
takes one breath under water, then drops to half time and lands soft on the nest. The station chime (E, B, F sharp) is only heard at the start and the end."""
import sys, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile
SR, D = 44100, 62; N = SR * D; rng = np.random.default_rng(7)
dry = np.zeros((2, N)); wet = np.zeros((2, N)); pads = np.zeros((2, N)); duck = np.ones(N)
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def filt(x, f, kind="low", o=2): return sosfilt(butter(o, np.clip(np.array(f) / (SR / 2), 1e-4, .99), kind, output="sos"), x)
def put(bus, x, t, g=1, pan=0):
    i = int(t * SR); n = min(len(x), N - i)
    if n <= 0: return
    bus[0, i:i + n] += x[:n] * g * np.cos((pan + 1) * np.pi / 4) * 1.41; bus[1, i:i + n] += x[:n] * g * np.sin((pan + 1) * np.pi / 4) * 1.41
def T(d): return np.arange(int(d * SR)) / SR
def saw(f, t, voices=5, det=.006):
    s = 0
    for v in range(voices): s = s + (2 * ((f * (1 + det * (v - (voices - 1) / 2) / voices * 2) * t + rng.random()) % 1) - 1)
    return s / voices ** .7
def env(n, a, r):
    e = np.ones(n); A, R = min(n, int(a * SR)), min(n, int(r * SR)); e[:A] *= np.linspace(0, 1, A) ** 1.5 if A else 1; e[n - R:] *= np.linspace(1, 0, R) ** 1.6 if R else 1; return e
def bell(m, t, g=.3, d=5, pan=0):
    x, f = T(d), hz(m); s = sum(a * np.sin(2 * np.pi * f * r * x + p) * np.exp(-x * k) for r, a, k, p in [(1, 1, .9, 0), (2, .55, 1.5, 1), (2.76, .4, 2.6, 2), (4.07, .22, 4, 3), (5.4, .16, 6, 1), (8.9, .08, 11, 0), (.5, .3, .8, 0)])
    s *= np.minimum(1, x * 900); put(dry, s, t, g * .5, pan); put(wet, s, t, g, pan)
def drum(t, g=1, f=52, d=.9, pan=0):
    x = T(d); s = np.sin(2 * np.pi * (f * x + 5.2 * (1 - np.exp(-x * 26)))) * np.exp(-x * 5.2) + filt(rng.standard_normal(len(x)), 900) * np.exp(-x * 42) * .9 + filt(rng.standard_normal(len(x)), [180, 420], "band") * np.exp(-x * 13) * .6
    s = np.tanh(s * 1.8); put(dry, s, t, g * .55, pan); put(wet, s, t, g * .30, pan)
    i = int(t * SR); n = min(int(.3 * SR), N - i); duck[i:i + n] = np.minimum(duck[i:i + n], 1 - .5 * min(1, g) * np.exp(-np.arange(n) / SR * 11))
def boom(t, g=1, d=4.5):
    x = T(d); s = np.sin(2 * np.pi * (32.7 * x + 7 * (1 - np.exp(-x * 9)))) * np.exp(-x * 1.15); s += filt(rng.standard_normal(len(x)), 240) * np.exp(-x * 2.4) * 1.1; put(dry, np.tanh(s * 1.5), t, g * .62); put(wet, s, t, g * .32); drum(t, g * .9, 44)
def braam(m, t, d=1.9, g=1):
    x = T(d); s = saw(hz(m), x, 7, .012) + .9 * saw(hz(m + 12), x, 7, .01) + .55 * saw(hz(m + 19), x, 5, .01); s = np.tanh(s * 1.4)
    lo, hi = filt(s, 260), filt(s, 1900); e = np.exp(-x * 1.7) * np.minimum(1, x * 22); s = np.tanh((lo * .8 + hi * e * 1.0) * env(len(x), .02, .9) * 1.3); put(dry, s, t, g * .30, -.15); put(dry, np.roll(s, 400), t, g * .24, .3); put(wet, s, t, g * .24)
def chord(ms, t, d, g=.1, cut=1200, a=.5, r=.7, bus=pads):
    for i, m in enumerate(ms):
        x = T(d + r); s = filt(saw(hz(m), x, 7, .008), cut * (1 + .15 * i)) * env(len(x), a, r); p = (i / max(1, len(ms) - 1) - .5) * 1.3; put(bus, s, t, g, p); put(wet, s, t, g * .5, -p)
def stab(m, t, g, cut, d=.17, pan=0):
    x = T(d); s = filt(saw(hz(m), x, 5, .009), cut) * np.exp(-x * 11) * np.minimum(1, x * 260); put(pads, s, t, g, pan); put(wet, s, t, g * .38, -pan)
def bass(m, t, d, g=.3, cut=420):
    x = T(d); s = np.tanh(saw(hz(m), x, 3, .005) * 1.8 + np.sin(2 * np.pi * hz(m) * x) * 1.2); s = filt(s, cut) * env(len(x), .005, .05); put(dry, s, t, g)
def tick(t, g=.1, f=7000, d=.05, pan=0): x = T(d); s = filt(rng.standard_normal(len(x)), f, "high") * np.exp(-x * 75); put(dry, s, t, g, pan); put(wet, s, t, g * .3, pan)
def snare(t, g=1, pan=0, d=.42):
    x = T(d); s = (np.sin(2 * np.pi * (188 * x + 1.6 * (1 - np.exp(-x * 60)))) * np.exp(-x * 24) * .9 + filt(rng.standard_normal(len(x)), [1100, 9000], "band") * np.exp(-x * 13) * 1.1 + filt(rng.standard_normal(len(x)), [300, 900], "band") * np.exp(-x * 20) * .7)
    s = np.tanh(s * 1.7) * np.minimum(1, x * 1500); put(dry, s, t, g * .34, pan); put(wet, s, t, g * .17, pan)
def roll(t0, d, a=.12, b=.8, step=.125):  # a snare roll that doubles for its last half
    t = 0
    while t < d - 1e-6: k = t / d; snare(t0 + t, a + (b - a) * k ** 1.5, .15 * (-1) ** int(t / step), .2); t += step if k < .5 else step / 2
def crash(t, g=.3, d=3.2): x = T(d); s = filt(rng.standard_normal(len(x)), 3200, "high") * (np.exp(-x * 1.7) + .8 * np.exp(-x * 14)); put(dry, s, t, g * .32, .2); put(wet, s, t, g * .35, -.2)
def rim(t, g=.3, pan=.2): x = T(.09); s = (np.sin(2 * np.pi * 820 * x) + .6 * np.sin(2 * np.pi * 1290 * x)) * np.exp(-x * 70); put(dry, s, t, g * .3, pan); put(wet, s, t, g * .35, pan)
def keys(m, t, d=2.6, g=.2, pan=0):  # a soft electric piano
    x, f = T(d), hz(m); s = np.sin(2 * np.pi * f * x + .9 * np.exp(-x * 3.2) * np.sin(2 * np.pi * f * x)) + .22 * np.sin(4 * np.pi * f * x) * np.exp(-x * 5); s *= np.exp(-x * 1.5) * np.minimum(1, x * 140) * env(len(x), .001, .3) * (1 + .12 * np.sin(2 * np.pi * 4.2 * x)); put(dry, s, t, g, pan); put(wet, s, t, g * .55, -pan)
def horn(m, t, d, g=.16):  # low brass and high strings on one line
    x = T(d + .25); v = x + .0011 * np.sin(2 * np.pi * 5.2 * x) * np.minimum(1, x * 1.5); e = env(len(x), .05, .25)
    b = np.tanh(filt(saw(hz(m - 12), v, 5, .006), 1500) * 1.5) * e; h = filt(saw(hz(m), v, 7, .009) + .5 * saw(hz(m + 12), v, 7, .009), 5200) * e
    put(pads, b, t, g, -.2); put(pads, h, t, g * .62, .25); put(wet, b + h * .7, t, g * .5)
def riser(t, d, g=.3, lo=300, hi=7000):
    n = int(d * SR); s = rng.standard_normal(n); out = np.zeros(n); k = 24
    for i in range(k):
        f = lo * (hi / lo) ** (i / k); a, b = int(n * max(0, i - 1) / k), int(n * min(k, i + 1) / k); seg = filt(s[a:b], [f * .7, min(f * 1.5, 20000)], "band"); out[a:b] += seg * np.hanning(b - a)
    out *= np.linspace(0, 1, n) ** 2.2; put(dry, out, t, g, 0); put(wet, out, t, g * .4, 0)
def swell(m, t, d, g=.2):  # a note played backwards into the cut
    x = T(d); s = filt(saw(hz(m), x, 7, .01) + saw(hz(m + 7), x, 7, .01), 1500) * (x / d) ** 3; put(dry, s, t, g); put(wet, s, t, g * .4)

E, B, F = 76, 83, 90  # the chime
# 0 to 3.5: the satellite. One bell, a long way up
x = T(7.2); put(dry, filt(saw(hz(28), x, 5, .004), 130) * env(len(x), 2, 1), 0, .42); put(dry, np.sin(2 * np.pi * hz(28) * x) * env(len(x), 1.5, .9), 0, .22)
bell(E, .5, .34); bell(B, 1.5, .28, pan=.35); bell(F, 2.5, .24, pan=-.35); swell(40, 2.0, 1.5, .10)
# 3.5 to 6.5: eight peeks, eight shutters
for i in range(8):
    t = 3.5 + i * .375; drum(t, .55 + i * .06, 58 - i, .5, (-1) ** i * .25); tick(t, .28 + i * .02, 3200, .06, (-1) ** i * .4); snare(t, .22 + i * .08, (-1) ** i * .3, .2); stab([64, 64, 67, 64, 71, 67, 71, 78][i], t, .20 + i * .018, 1600 + i * 330, .3)
boom(6.5, .55, 1.6)
# 7.5 to 12: she opens her wings, tips over, and the drums come in with the dive
OST = [64, 71, 67, 71, 66, 71, 67, 78]
chord([40, 52, 59, 66], 7.5, 4.3, .085, 900, .8, .3); keys(E, 7.5, 2, .2); keys(B, 8, 2, .18, .3); keys(F, 8.5, 2, .16, -.3)
for i in range(36): t = 7.5 + i * .125; stab(OST[i % 8], t, .05 + i * .003, 900 + i * 70, .14, (-1) ** i * .5)
for i in range(5): drum(9 + i * .5, .5 + i * .1, 50, .8)
for i in range(24): bass(28, 9 + i * .125, .11, .10 + i * .006, 260 + i * 16)
snare(10.5, .45); roll(11, 1, .2, .95); riser(9.4, 2.6, .30)
# 12 to 34: the drop, the clouds, the city, the train, the towers. This is the peak, and it stays up
def drive(t0, root, tri, lvl, bars=1, fill=False):
    for b in range(bars):
        t = t0 + b * 2
        for q, g in [(0, 1), (.75, .6), (1.25, .5), (1.75, .45)]: drum(t + q, g * lvl, 50, .8, .1 if q % 1 else -.1)
        for q, g in [(.5, 1), (1.5, 1), (1.375, .22), (.875, .18)]: snare(t + q, g * lvl, .08)
        if fill and b == bars - 1:
            for i in range(6): snare(t + 1.625 + i * .0625, (.3 + i * .11) * lvl, (-1) ** i * .3, .18)
        for i in range(16): tick(t + i * .125, (.09 if i % 4 else .16) * lvl, 7500, .04, (-1) ** i * .55); bass(root + (12 if i in (6, 14) else 0), t + i * .125, .11, .25 * lvl, 340 + 260 * (i % 4 == 0) + 120 * lvl)
        for i in range(16): m = tri[i % len(tri)]; stab(m, t + i * .125, .10 * lvl, 2300, .15, (-1) ** i * .55); stab(m + 12, t + i * .125, .04 * lvl, 4200, .12, -(-1) ** i * .6)
Em, C_, G_, D_ = (28, OST, [52, 59, 64, 67]), (24, [64, 67, 72, 67, 66, 67, 72, 79], [48, 55, 64, 67]), (31, [62, 71, 67, 71, 69, 71, 74, 78], [50, 55, 62, 71]), (26, [62, 69, 66, 69, 67, 69, 74, 78], [50, 57, 62, 66])
for i, (r, tri, c) in enumerate([Em, Em, C_, Em, D_, C_, Em, G_, D_, C_, D_]):
    t0 = 12 + i * 2; big = t0 in (12, 18, 22, 26, 30); lv = .9 + .01 * i; drive(t0, r, tri, lv, 1, t0 in (16, 20, 24, 28, 32)); chord(c, t0, 1.92, .085, 2000, .03, .25)
    if big: boom(t0, 1, 2.6); crash(t0, .5); braam(r, t0, 2.2, .85)
    else: braam(r, t0, 1.5, .4)
roll(17, 1, .2, .8); riser(15.2, 2.75, .26, 250, 9000)
for t, m, d in [(12, 71, 1.5), (13.5, 74, .5), (14, 78, 1.5), (15.5, 76, .5), (16, 79, 1), (17, 78, 1), (18, 83, 2), (20, 81, 1), (21, 78, 1), (22, 79, 1.5), (23.5, 78, .5), (24, 76, 1), (25, 71, 1), (26, 83, 1.5), (27.5, 86, .5), (28, 85, 1), (29, 81, 1), (30, 79, 1), (31, 83, 1), (32, 86, 1), (33, 90, 1)]: horn(m, t, d * .95)
riser(31.6, 2.35, .24)
# 34 to 38: under water. One breath: the beat goes muffled and half as fast, the core pulses
boom(34, 1, 4); chord([36, 48, 55, 59, 66], 34, 3.7, .11, 520, .1, .4)
for i in range(30): stab([76, 83, 79, 90][i % 4], 34 + i * .125, .05 + i * .0012, 900 + 60 * i, .3, np.sin(i) * .8)
for i in range(8): x = T(.5); put(dry, np.sin(2 * np.pi * hz(24) * x) * np.exp(-x * 6), 34 + i * .5, .6)
for t in (35, 36): snare(t, .3)
roll(37, 1, .2, 1); riser(35.4, 2.5, .36, 200, 9500); swell(47, 36.5, 1.45, .34)
# 38 to 45: out of the water, major light, the second peak
CC, DD, EE, GG = (24, [64, 67, 72, 79], [48, 55, 60, 64, 67]), (26, [66, 69, 74, 78], [50, 57, 62, 66, 69]), (28, [67, 71, 76, 79], [52, 59, 64, 67, 71]), (31, [67, 71, 74, 78], [55, 59, 62, 67, 71])
for i, (r, tri, c) in enumerate([CC, DD, EE]): t0 = 38 + i * 2; drive(t0, r, tri, 1, 1, i == 1); chord(c, t0, 1.95, .098, 2600, .03, .25); braam(r, t0, 1.8, .5)
boom(38, 1.1, 4); crash(38, .6); boom(42, .8, 2.5); crash(42, .4)
for t, m, d in [(38, 76, 1), (39, 83, 1), (40, 90, 1.5), (41.5, 88, .5), (42, 91, 1.5), (43.5, 90, .5)]: horn(m, t, d * .95)
# 44 to 54: the beat changes. Half time, warm keys, and one thing leaves every few bars
def ease(t0, root, c, lvl, kick=1, back=1, hats=1):
    if kick: drum(t0, .6 * lvl, 48, .8); drum(t0 + 1.25, .35 * lvl, 48, .7)
    if back == 2: snare(t0 + 1, .5 * lvl)
    elif back: rim(t0 + 1, .6 * lvl)
    if hats:
        for i in range(8): tick(t0 + i * .25 + (.03 if i % 2 else 0), (.045 if i % 2 else .08) * lvl, 8000, .04, (-1) ** i * .4)
    bass(root, t0, .9, .26 * lvl, 300); bass(root, t0 + 1.25, .6, .20 * lvl, 300); chord(c[:4], t0, 1.95, .075 * lvl, 1100, .08, .5)
    for i, m in enumerate(c[1:]): keys(m + 12, t0 + i * .25, 2.2, .13 * lvl, (-1) ** i * .35)
for t0, (r, _, c), lv, bk in [(44, GG, 1, 2), (46, CC, .95, 2), (48, DD, .9, 2), (50, GG, .8, 1), (52, CC, .7, 1)]: ease(t0, r, c, lv, 1, bk, t0 < 52)
crash(44, .25); 
for t, m, d in [(44, 86, 1.5), (45.5, 83, .5), (46, 84, 1.5), (47.5, 83, .5), (48, 81, 1.8)]: horn(m, t, d * .95, .085)
for t, m in [(50, 83), (50.75, 86), (51.5, 83), (52, 79), (52.75, 76), (53.25, 78)]: keys(m, t, 2.4, .2, .15)
# 54 to 62: she rests. Keys, a warm pad, and the chime once
for t0, c in [(54, [40, 52, 59, 67, 71]), (56, [36, 48, 55, 64, 71]), (58, [43, 50, 59, 66, 71])]:
    chord(c, t0, 1.95 if t0 < 58 else 2.6, .06, 700, .25, .8 if t0 < 58 else 1.2)
    for i, m in enumerate(c[1:]): keys(m + 12, t0 + i * .22, 3, .15, (-1) ** i * .3)
    x = T(1.9); put(dry, np.sin(2 * np.pi * hz(c[0]) * x) * env(len(x), .03, .8), t0, .2)
rim(55, .3); rim(57, .25); boom(58, .28, 3)
for t, m in [(58.9, E), (59.3, B), (59.7, F)]: keys(m, t, 2.6, .2, .2); bell(m, t, .07, 2.2)

n = int(3.2 * SR); ir = rng.standard_normal((2, n)) * np.exp(-np.arange(n) / SR * 2.1) * np.minimum(1, np.arange(n) / (.012 * SR)); ir = np.stack([filt(filt(c, 5200), 160, "high") for c in ir]); ir /= np.sqrt((ir ** 2).sum(1, keepdims=True))
rev = np.stack([fftconvolve(wet[c], ir[c])[:N] for c in (0, 1)]); mix = dry + pads * duck + rev * (.55 + .45 * duck) * .62
gate = np.ones(N); a, b = int(6.95 * SR), int(7.48 * SR); gate[a:b] = np.linspace(1, .06, b - a) ** 1.4; gate[b:b + 1500] = np.linspace(.06, 1, 1500); mix *= gate
arc = np.interp(np.arange(N) / SR, [0, 3.45, 3.5, 6.5, 7.48, 7.5, 9, 11.95, 12, 33.9, 34, 36, 37.95, 38, 43.9, 44, 49.9, 53.9, 54.1, 62], [.36, .44, .74, .92, .92, .5, .62, .9, 1.05, 1.1, .66, .62, .9, 1.14, 1.14, 1.42, 1.22, .98, .84, .84]); mix *= arc  # quiet has to be quiet, or the drop has nothing to drop from
mix = np.stack([c - .42 * filt(c, 110) + 1.5 * filt(c, 1500, "high") + .9 * filt(c, 5000, "high") for c in mix])
mix = np.stack([filt(c, 30, "high") for c in mix]); lv = np.percentile(np.abs(mix[:, 12 * SR:44 * SR]), 99.3); mix = np.tanh(mix / lv * .82); mix[:, -int(1.2 * SR):] *= np.linspace(1, 0, int(1.2 * SR)) ** 1.5
mix *= .89 / np.abs(mix).max(); wavfile.write(sys.argv[1], SR, (mix.T * 32767).astype(np.int16))
for a, b in [(0, 3.5), (3.5, 6.5), (7.0, 7.5), (7.5, 9), (9, 12), (12, 18), (18, 26), (26, 34), (34, 38), (38, 44), (44, 50), (50, 54), (54, 58), (58, 62)]: s = mix[:, int(a * SR):int(b * SR)]; print(f"{a:5}-{b:<5} rms {20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9):6.1f} dB  peak {np.abs(s).max():.2f}")
