# Writes the score: five layers of one 16-bar loop, all made here with numpy (no samples, no soundfont).
# The page plays them in step and fades each one by scroll position (MIX in src/flight/sound.js).
# Run: python3 tools/score.py    Needs numpy and ffmpeg. Writes public/audio/score-*.mp3
import numpy as np, subprocess, sys, os, wave
SR = 44100; BPM = 84; BEAT = 60 / BPM; BAR = 4 * BEAT; BARS = 16; L = int(round(BARS * BAR * SR)); PRE = SR  # one second of run-in and run-out hides the mp3 seam
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'audio'); R = np.random.default_rng(5)
hz = lambda m: 440 * 2 ** ((np.asarray(m, float) - 69) / 12)
# two bars each: the home chord is always built on E, B, F#, the station notes
CH = [([52, 59, 64, 66, 71], 28), ([52, 59, 61, 64, 68], 37), ([52, 57, 61, 64, 71], 33), ([54, 59, 64, 66, 71], 35),
      ([52, 59, 64, 66, 68], 32), ([51, 56, 61, 64, 71], 37), ([52, 57, 61, 66, 68], 30), ([54, 59, 64, 66, 73], 35)]
new = lambda: np.zeros((L, 2))
def put(buf, t, x, g=1., pan=0.):  # wraps round the loop, so tails cross the seam
    i = int(t * SR) % L; x = np.asarray(x); x = np.column_stack([x, x]) if x.ndim == 1 else x; idx = (i + np.arange(len(x))) % L
    np.add.at(buf, idx, x * [g * np.sqrt((1 - pan) / 2) * 1.414, g * np.sqrt((1 + pan) / 2) * 1.414])
def filt(x, f):  # circular filter: f(freqs) -> gain
    F = np.fft.rfft(x, axis=0); fr = np.fft.rfftfreq(len(x), 1 / SR); g = f(np.maximum(fr, 1)); return np.fft.irfft(F * (g[:, None] if x.ndim == 2 else g), len(x), axis=0)
lp = lambda fc, n=2: (lambda f: 1 / np.sqrt(1 + (f / fc) ** (2 * n)))
hp = lambda fc, n=2: (lambda f: 1 / np.sqrt(1 + (fc / f) ** (2 * n)))
def verb(x, sec, mix, dark=3800, pre=.02):
    n = int(sec * 1.6 * SR); t = np.arange(n) / SR; ir = R.normal(0, 1, (n, 2)) * np.exp(-6.9 * t / sec)[:, None] * np.minimum(1, t / .012)[:, None]; full = np.zeros((L, 2)); s = int(pre * SR); m = min(L - s, n); full[s:s + m] = ir[:m]
    full = filt(filt(full, lp(dark, 1)), hp(140, 1)); full /= np.sqrt((full ** 2).sum(0).mean()); return x + mix * np.fft.irfft(np.fft.rfft(x, axis=0) * np.fft.rfft(full, axis=0), L, axis=0)
def echo(x, beats, fb, mix):  # ping-pong, in time
    y = np.zeros_like(x); d = int(beats * BEAT * SR); s = x
    for k in range(1, 7): s = np.roll(filt(s, lp(3000, 1)), d, axis=0) * fb; y += s[:, ::-1] if k % 2 else s
    return x + y * mix
T = np.arange(L) / SR
def saw(f, t, ph, top=5200):
    y = 0
    for k in range(1, max(2, int(min(26, top / f)))): y = y + np.sin(2 * np.pi * f * k * t + ph * k) / k
    return y

def pad():
    b = new(); d = 2 * BAR + 2.6; t = np.arange(int(d * SR)) / SR; env = np.minimum(1, t / 1.7) ** 1.5 * np.clip((d - t) / 2.6, 0, 1) ** 1.3
    for i, (v, r) in enumerate(CH):
        for j, m in enumerate([v[0] - 12] + v):
            for c, p in ((-7, -.75), (0, 0), (6, .75)):
                f = hz(m + c / 100) * (1 + .0012 * np.sin(2 * np.pi * (.17 + .03 * j) * t + j)); y = 0  # soft partials that open and close like a slow breath
                for k in range(1, 9): y = y + np.sin(2 * np.pi * np.cumsum(f) / SR * k + R.uniform(0, 6)) / k ** 1.5 * np.exp(-(k - 1) * (.62 - .34 * np.sin(np.pi * np.clip(t / d, 0, 1)) ** 2))
                put(b, i * 2 * BAR - .5, y * env, .05 * (1.1 if j < 2 else .8), p * (.4 + .1 * j))
        t2 = np.arange(int(d * SR)) / SR; air = R.normal(0, 1, len(t2)); air = filt(air, lambda f: sum(np.exp(-((f - hz(m + 24)) / (hz(m + 24) * .006)) ** 2) for m in v)); put(b, i * 2 * BAR - .5, air / air.std() * env, .022, .3 * (-1) ** i)  # a breathy halo on the same notes
    return verb(filt(b, hp(70)), 4.5, .55, 4200)

def bass():
    b = new()
    for i, (_, r) in enumerate(CH):
        for bar in range(2):
            t0 = (2 * i + bar) * BAR
            for s, ln, g in ((0, 1.4, 1), (1.5, .45, .7), (2.5, .9, .85), (3.5, .4, .6)):
                m = r + (12 if s == 3.5 and bar else 0); t = np.arange(int((ln * BEAT + .12) * SR)) / SR; f = hz(m); e = np.minimum(1, t / .008) * np.clip((t[-1] - t) / .12, 0, 1) * (.35 + .65 * np.exp(-t * 2.6))
                y = np.sin(2 * np.pi * f * t) * 1.0 + .42 * np.sin(4 * np.pi * f * t) + .3 * np.exp(-t * 7) * saw(f * 2, t, 0, 1500) ; put(b, t0 + s * BEAT, np.tanh(y * e * 1.4) * .62, g * .55)
    return filt(b, hp(30))

def pluck(m, d, bright=.5, seed=0):  # a struck string (Karplus-Strong), solved per harmonic so it stays in tune
    t = np.arange(int(d * SR)) / SR; f = float(hz(m)); y = np.zeros(len(t)); pos = .19
    for k in range(1, int(min(34, 9000 / f))): y += np.sin(np.pi * k * pos) / k ** (1.45 - .5 * bright) * np.exp(-t * (1.1 + .055 * k * k * (f / 220) ** .6)) * np.sin(2 * np.pi * f * k * np.sqrt(1 + .00012 * k * k) * t)
    return y * np.minimum(1, t / .0015) * np.clip((d - t) / .1, 0, 1)
def felt(m, d):  # a soft piano: slow hammer, little top
    t = np.arange(int(d * SR)) / SR; f = float(hz(m)); y = sum(a * np.exp(-t * (1.0 + .6 * k)) * np.sin(2 * np.pi * f * k * (1 + .00025 * k * k) * t + k) for k, a in ((1, 1), (2, .42), (3, .16), (4, .09), (5, .04)))
    n = R.normal(0, 1, len(t)) * np.exp(-t * 90) * .05; return (y + n) * np.minimum(1, t / .006) * np.clip((d - t) / .2, 0, 1)

def keys():
    b = new(); pat = [0, 2, 4, 3, 1, 4, 2, 3]
    for i, (v, r) in enumerate(CH):
        for s in range(16):
            if (s % 8 == 7) or (i % 2 and s in (5, 11)): continue
            m = v[pat[s % 8]] + (12 if s % 8 in (2, 5) else 0) + 12; put(b, (2 * i) * BAR + s * BEAT / 2 + R.uniform(0, .012), felt(m, 2.4), (.2 if s % 4 == 0 else .13) * R.uniform(.85, 1.1), .55 * np.sin(s * 1.9))
    return verb(echo(b, .75, .5, .5), 2.8, .35, 5000)

def pot(m, d=2.6):  # caklempong: struck brass (the portfolio chime's recipe)
    t = np.arange(int(d * SR)) / SR; f = float(hz(m)); return sum(a * np.exp(-t * k) * np.sin(2 * np.pi * f * q * t + p) for q, a, k, p in ((1, 1, 2.2, 0), (1.004, .45, 2.6, 1), (2.02, .45, 4.5, .4), (2.93, .2, 9, .9), (4.18, .12, 16, .2), (5.9, .05, 28, .7))) * np.minimum(1, t / .002)
LEAD = [(0, 1.5, 76), (1.5, .5, 78), (2, 2, 83), (4.5, .5, 80), (5, 1, 78), (6, 2, 76), (8, 1.5, 80), (9.5, .5, 78), (10, 1, 76), (11, 1, 73), (12, 3, 71),
        (16, 1.5, 76), (17.5, .5, 78), (18, 1, 83), (19, 1, 85), (20, 1.5, 83), (21.5, .5, 80), (22, 2, 78), (24, 1, 76), (25, 1, 78), (26, 2, 80), (28, 3.5, 78)]
def lead():  # sape-like string on the tune, brass pots answering
    b = new()
    for half in (0, 32):
        for s, d, m in LEAD:
            g = .34 * R.uniform(.9, 1.05); put(b, (half + s) * BEAT, pluck(m - 12, max(1.6, d * BEAT + .8), .55), g, -.18); put(b, (half + s) * BEAT + .004, pluck(m, max(1.2, d * BEAT + .5), .35), g * .3, .25)
            if d >= 1.5: put(b, (half + s) * BEAT - .07, pluck(m - (13 if m % 12 == 4 else 14), .1, .5), g * .5, -.18)  # the little run-up
        for s, m in ((3.25, 83), (3.5, 88), (7.25, 80), (7.5, 83), (15, 78), (15.5, 83), (23.25, 83), (23.5, 90), (31, 83), (31.5, 78)): put(b, (half + s) * BEAT, pot(m), .075, .5)
    return verb(echo(b, 1.5, .36, .4), 3.2, .3, 5200)

def hit(f, d, bend=.6, noise=.0, k=9, nf=1800):
    t = np.arange(int(d * SR)) / SR; y = np.sin(2 * np.pi * (f * t + f * bend * (1 - np.exp(-t * 42)) / 42)) * np.exp(-t * k); n = R.normal(0, 1, len(t)); n = filt(n, lambda q: np.exp(-(np.log(q / nf) ** 2) / .7)); return (y + noise * n / n.std() * np.exp(-t * (k * 3.4))) * np.minimum(1, t / .0015) * np.clip((d - t) / .03, 0, 1)
def drums():  # two frame drums that lock together, the way kompang players split a beat; low skin under them, shaker above
    b = new(); S = BEAT / 4
    for bar in range(BARS):
        t0 = bar * BAR; fill = bar % 8 == 7
        for s, g in ((0, 1), (6, .55), (10, .85)) + (((14, .6),) if fill else ()): put(b, t0 + s * S, hit(48, .7, 1.7, .05, 6.5, 400), g * .72)
        for s, g, o in ((0, .8, 1), (3, .5, 0), (4, .9, 0), (6, .6, 1), (8, .7, 1), (11, .5, 0), (12, 1, 0), (14, .6, 1)): put(b, t0 + s * S + R.uniform(0, .006), hit(150 if o else 265, .3, .25, .16 if o else .5, 15 if o else 24, 700 if o else 2300), g * .23, -.42)
        for s, g, o in ((1, .5, 1), (2, .8, 0), (5, .6, 1), (7, .7, 0), (9, .5, 1), (10, .85, 0), (13, .6, 1), (15, .75, 0)): put(b, t0 + s * S + R.uniform(0, .006), hit(176 if o else 310, .26, .25, .16 if o else .5, 17 if o else 26, 800 if o else 2700), g * .19, .42)
        for s in range(16):
            n = R.normal(0, 1, int(.07 * SR)); n = n * np.exp(-np.arange(len(n)) / SR * (70 if s % 4 else 45)); n = filt(n, hp(6500, 2)); put(b, t0 + s * S, n, (.05 if s % 2 else .035) * (1.5 if s % 4 == 2 else 1), .2)
        if bar % 4 == 0: put(b, t0, hit(36, 2.6, .5, .1, 1.7, 160), .5)
    return verb(b, 1.5, .16, 3400, .008)

for name, f, rate, g in (('pad', pad, 96, -23), ('bass', bass, 64, -22), ('keys', keys, 96, -24), ('lead', lead, 96, -23), ('drums', drums, 96, -21)):
    if len(sys.argv) > 1 and name not in sys.argv[1:]: continue
    x = f(); x = x * 10 ** (g / 20) / np.sqrt((x ** 2).mean()) ; pk = np.abs(x).max(); x = np.tanh(x * 1.0 / .9) * .9 if pk > .9 else x
    y = np.concatenate([x[-PRE:], x, x[:PRE]]); w = f'/tmp/score-{name}.wav'
    with wave.open(w, 'wb') as h: h.setnchannels(2); h.setsampwidth(2); h.setframerate(SR); h.writeframes((np.clip(y, -1, 1) * 32767).astype('<i2').tobytes())
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w, *(['-ac', '1'] if name == 'bass' else []), '-c:a', 'libmp3lame', '-b:a', f'{rate}k', '-map_metadata', '-1', f'{OUT}/score-{name}.mp3'], check=True); os.remove(w); print(name, 'peak %.2f' % pk, os.path.getsize(f'{OUT}/score-{name}.mp3') >> 10, 'KB', flush=True)
print('loop seconds', L / SR)
