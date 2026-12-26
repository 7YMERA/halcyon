"""Music and effects into one track: python3 tools/trailer/mix.py score.wav effects.raw mix.wav   Needs numpy and scipy.
The world sits under the music and comes forward where the music drops away. Peaks are measured between samples, then held at -5 dB so the mp4 stays below zero."""
import sys, numpy as np
from scipy.io import wavfile
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import resample_poly
sr, m = wavfile.read(sys.argv[1]); m = m / 32768 * .86; f = np.fromfile(sys.argv[2], np.int16).reshape(-1, 2) / 32768; f = np.pad(f, ((0, max(0, len(m) - len(f))), (0, 0)))[:len(m)]
t = np.arange(len(m)) / sr; on = lambda a, b: ((t >= a) & (t <= b)).astype(float); x = m + f * (.62 + .35 * on(34, 38) + .5 * on(54, 58) + .2 * on(7.5, 14.5))[:, None]
up = np.abs(np.stack([resample_poly(x[:, c], 4, 1) for c in (0, 1)], 1)).max(1).reshape(-1, 4).max(1); lim = .56
g = uniform_filter1d(np.minimum(1, lim / np.maximum(maximum_filter1d(up, 441), 1e-9)), 441); wavfile.write(sys.argv[3], sr, (np.clip(x * g[:, None], -lim, lim) * 32767).astype(np.int16))
