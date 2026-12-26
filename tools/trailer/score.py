"""The trailer's music, made from nothing: python3 tools/trailer/score.py out.wav   Needs numpy and scipy.
120 beats a minute, E minor. The motif is E, B, F sharp: the station chime from the site. Hits sit on the cuts in shots.mjs."""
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
def metal(t, g=.2, pan=0): x = T(1.2); s = sum(np.sin(2 * np.pi * f * x + f) * np.exp(-x * k) for f, k in [(311, 5), (523, 6), (787, 8), (1213, 9), (1931, 12), (2689, 15)]); put(dry, s, t, g * .13, pan); put(wet, s, t, g * .22, pan)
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
    t = 3.5 + i * .375; drum(t, .55 + i * .06, 58 - i, .5, (-1) ** i * .25); tick(t, .28 + i * .02, 3200, .06, (-1) ** i * .4); metal(t, .3 + i * .05, (-1) ** i * .4); stab([64, 64, 67, 64, 71, 67, 71, 78][i], t, .20 + i * .018, 1600 + i * 330, .3)
boom(6.5, .55, 1.6)
# 7.5 to 18: she opens her wings and falls
chord([40, 52, 59, 66], 7.5, 4.3, .085, 700, 1.6, .5); bell(E, 7.5, .30); bell(B, 8.5, .22, pan=.3); bell(F, 9.5, .20, pan=-.3)
OST = [64, 71, 67, 71, 66, 71, 67, 78]
for i in range(36): t = 7.5 + i * .125 + .0; stab(OST[i % 8], t, .035 + i * .0022, 700 + i * 40, .14, (-1) ** i * .5)
riser(9.4, 2.6, .20)
chord([36, 48, 55, 64], 12, 2.4, .10, 520, .1, .4); boom(12, .45, 2.2); bell(88, 12.05, .16); bell(83, 12.8, .14, pan=.4); bell(79, 13.55, .13, pan=-.4); swell(38, 13.1, 1.4, .24)
boom(14.5, .7, 2.5); chord([38, 50, 57, 66], 14.5, 1.6, .11, 1100, .05, .2); chord([35, 47, 54, 63], 16.1, 1.6, .13, 1700, .05, .15)
for i in range(26): t = 14.5 + i * .125; stab(OST[i % 8] - 1 * (i > 13 and OST[i % 8] == 67), t, .07 + i * .0035, 1100 + i * 90, .15, (-1) ** i * .5)
for i in range(16): t = 16 + i * .11 if i < 15 else 17.65; drum(t, .22 + i * .035, 70, .3, (-1) ** i * .4)
riser(14.7, 3.05, .30, 250, 9000); swell(40, 16.3, 1.45, .30)
# 18 to 34: the storm, the train, the towers
def drive(t0, root, tri, lvl, bars=2):
    for b in range(bars):
        t = t0 + b * 2
        for q, g in [(0, 1), (.75, .55), (1, .75), (1.5, .6), (1.75, .45)]: drum(t + q, g * lvl, 50, .8, .1 if q % 1 else -.1)
        for q in (.5, 1.5): metal(t + q, .55 * lvl, .3); tick(t + q, .26 * lvl, 2200, .14)
        for i in range(16): tick(t + i * .125, (.09 if i % 4 else .15) * lvl, 7500, .04, (-1) ** i * .55); bass(root + (12 if i in (6, 14) else 0), t + i * .125, .11, .25 * lvl, 340 + 260 * (i % 4 == 0) + 120 * lvl)
        for i in range(16): m = tri[i % len(tri)]; stab(m, t + i * .125, .115 * lvl, 2300, .15, (-1) ** i * .55); stab(m + 12, t + i * .125, .045 * lvl, 4200, .12, -(-1) ** i * .6)
for t0, r, tri, c in [(18, 28, [64, 71, 67, 71, 66, 71, 67, 78], [52, 59, 64, 67]), (22, 24, [64, 67, 72, 67, 66, 67, 72, 79], [48, 55, 64, 67]), (26, 31, [62, 71, 67, 71, 69, 71, 74, 78], [50, 55, 62, 71]), (30, 26, [62, 69, 66, 69, 67, 69, 74, 78], [50, 57, 62, 66])]:
    lv = .82 + (t0 - 18) * .012; boom(t0, .95, 3); braam(r, t0, 2.4, .95); braam(r + (0 if t0 < 30 else -3), t0 + 2, 1.6, .55); drive(t0, r, tri, lv); chord(c, t0, 3.8, .085, 1700, .04, .25)
bell(E, 18, .22); bell(B, 18.5, .2, pan=.3); bell(F, 19, .2, pan=-.3)
for t, m in [(26, 71), (27, 74), (28, 78), (29, 79), (30, 78), (31.5, 74), (32.5, 73), (33, 75)]: chord([m, m + 12], t, .9, .06, 3000, .06, .4)
riser(31.4, 2.55, .28); 
# 34 to 38: under water. Everything goes soft but the core
boom(34, 1, 4); chord([36, 48, 55, 59, 66], 34, 3.7, .10, 480, .3, .4)
for i in range(30): stab([76, 83, 79, 90][i % 4], 34 + i * .125, .05 + i * .001, 900 + 60 * i, .3, np.sin(i) * .8)
for i in range(7): x = T(.5); put(dry, np.sin(2 * np.pi * hz(24) * x) * np.exp(-x * 7), 34.5 + i * .5, .5)
riser(35.4, 2.5, .36, 200, 9500); swell(47, 36.5, 1.45, .34)
for i in range(12): drum(36.5 + i * .125, .15 + i * .055, 72, .25, (-1) ** i * .4)
# 38 to 54: out of the water. Major light at last
LEAD = [(38, 76, 1), (39, 83, 1), (40, 90, 1.5), (41.5, 88, .5), (42, 91, 1.5), (43.5, 90, .5), (44, 86, 1), (45, 83, 1), (46, 84, 1), (47, 83, 1), (48, 90, 1.5), (49.5, 91, .5), (50, 95, 2), (52, 90, 1), (53, 87, 1)]
for t0, r, tri, c in [(38, 24, [64, 67, 72, 79], [48, 55, 60, 64, 67]), (40, 26, [66, 69, 74, 78], [50, 57, 62, 66, 69]), (42, 28, [67, 71, 76, 79], [52, 59, 64, 67, 71]), (44, 31, [67, 71, 74, 78], [55, 59, 62, 67, 71]), (46, 24, [64, 67, 72, 79], [48, 55, 60, 64, 67]), (48, 26, [66, 69, 74, 78], [50, 57, 62, 66, 69]), (50, 31, [67, 71, 74, 83], [55, 62, 67, 71, 74]), (52, 23, [66, 71, 75, 78], [47, 54, 59, 63, 66])]:
    drive(t0, r, tri, .98, 1); chord(c, t0, 1.95, .098, 2600, .03, .25); braam(r, t0, 1.8, .55)
    if t0 % 4 == 2 or t0 in (45, 48, 50): boom(t0, .85, 2.5)
boom(38, 1.15, 4); boom(45, .5, 1.5); boom(48, .7, 2)
for t, m, d in LEAD: chord([m - 12, m], t, d * .96, .085, 4200, .03, .3); bell(m, t, .11, 2.5)
riser(51.8, 2.2, .22)
# 54 to 62: she lands. The chime, then the name
chord([40, 52, 59, 66, 71], 54, 3.7, .075, 800, .15, .9); boom(54, .6, 3); bell(E, 54.5, .26); bell(B, 55.5, .24, pan=.3); bell(F, 56.5, .22, pan=-.3); swell(40, 56.6, 1.38, .20)
boom(58, 1.25, 4); braam(28, 58, 3.4, .75); chord([40, 52, 59, 64, 68], 58, 1.6, .075, 1100, .03, 2.1); bell(E, 58, .3, 4); bell(B, 58, .22, 4, .3); bell(F, 58, .16, 4, -.3)

n = int(3.2 * SR); ir = rng.standard_normal((2, n)) * np.exp(-np.arange(n) / SR * 2.1) * np.minimum(1, np.arange(n) / (.012 * SR)); ir = np.stack([filt(filt(c, 5200), 160, "high") for c in ir]); ir /= np.sqrt((ir ** 2).sum(1, keepdims=True))
rev = np.stack([fftconvolve(wet[c], ir[c])[:N] for c in (0, 1)]); mix = dry + pads * duck + rev * (.55 + .45 * duck) * .62
gate = np.ones(N); a, b = int(6.95 * SR), int(7.48 * SR); gate[a:b] = np.linspace(1, .06, b - a) ** 1.4; gate[b:b + 1500] = np.linspace(.06, 1, 1500); mix *= gate
arc = np.interp(np.arange(N) / SR, [0, 3.45, 3.5, 6.5, 7.48, 7.5, 14.4, 14.5, 17.9, 18, 33.9, 34, 36, 37.95, 38, 53.9, 54.4, 57.95, 58, 62], [.34, .42, .72, .9, .9, .42, .5, .5, .8, 1, 1.04, .5, .5, .8, 1.16, 1.16, .5, .44, .95, .9]); mix *= arc  # quiet has to be quiet, or the drop has nothing to drop from
mix = np.stack([c - .42 * filt(c, 110) + 1.5 * filt(c, 1500, "high") + .9 * filt(c, 5000, "high") for c in mix])
mix = np.stack([filt(c, 30, "high") for c in mix]); lv = np.percentile(np.abs(mix[:, 38 * SR:54 * SR]), 99.3); mix = np.tanh(mix / lv * .82); mix[:, -int(1.2 * SR):] *= np.linspace(1, 0, int(1.2 * SR)) ** 1.5
mix *= .89 / np.abs(mix).max(); wavfile.write(sys.argv[1], SR, (mix.T * 32767).astype(np.int16))
for a, b in [(0, 3.5), (3.5, 6.5), (7.0, 7.5), (7.5, 12), (14.5, 18), (18, 26), (26, 34), (34, 38), (38, 54), (54, 58), (58, 62)]: s = mix[:, int(a * SR):int(b * SR)]; print(f"{a:5}-{b:<5} rms {20 * np.log10(np.sqrt((s ** 2).mean()) + 1e-9):6.1f} dB  peak {np.abs(s).max():.2f}")
