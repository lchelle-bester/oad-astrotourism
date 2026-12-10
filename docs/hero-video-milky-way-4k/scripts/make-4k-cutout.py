"""4K mountain cut-out that follows the same ridge as the 1920 one.

Usage: python make-4k-cutout.py <bright-4k-frame.png> <old-1920-cutout.webp> <out.png>

The 4K frame (3840 x 2164, exactly twice 1920 x 1082) is searched for the
sky-to-mountain edge only within a few pixels of the old ridge scaled up, so
the peaks stay where the CSS expects them, but the edge is as sharp as 4K allows.
"""
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, median_filter, shift

frame = np.asarray(Image.open(sys.argv[1]).convert("RGB")).astype(float)
# Line the 4K frame up with the old 1920 frames (measured: 3px left, 2px up)
frame = np.stack([shift(frame[..., c], (-2, -3), order=1, mode="nearest") for c in range(3)], -1)
h, w = frame.shape[:2]

old_a = np.asarray(Image.open(sys.argv[2]).convert("RGBA"))[..., 3].astype(float) / 255
# Old ridge per column, to sub-pixel: the row where alpha passes 0.5
ow = old_a.shape[1]
ridge_old = np.empty(ow)
for x in range(ow):
    col = old_a[:, x]
    i = int(np.argmax(col >= 0.5))
    a0, a1 = col[i - 1], col[i]
    ridge_old[x] = i - 1 + (0.5 - a0) / max(a1 - a0, 1e-6)
guide = 2 * np.interp((np.arange(w) + 0.5) / 2 - 0.5, np.arange(ow), ridge_old) + 0.5

BAND = 8          # how far (4K pixels) the new edge may move from the old one
MAX_STEP = 4
STEP_PENALTY = 0.12

grey = frame.mean(axis=2)
grey = gaussian_filter(median_filter(grey, 9), 1.5)   # remove stars, smooth
top = int(guide.min()) - BAND - 2
bot = int(guide.max()) + BAND + 2
edge = np.clip(np.diff(grey, axis=0)[top:bot], 0, None)
rows = np.arange(top, bot)[:, None]
edge[np.abs(rows - guide[None, :]) > BAND] = -1e3     # outside the band: not allowed

R, W = edge.shape
cost = np.full((R, W), 1e9)
back = np.zeros((R, W), int)
cost[:, 0] = -edge[:, 0]
for x in range(1, W):
    best = np.full(R, 1e9)
    arg = np.zeros(R, int)
    for d in range(-MAX_STEP, MAX_STEP + 1):
        s = np.roll(cost[:, x - 1], d)
        if d > 0:
            s[:d] = 1e9
        if d < 0:
            s[d:] = 1e9
        c = s + STEP_PENALTY * abs(d)
        better = c < best
        best[better] = c[better]
        arg[better] = (np.arange(R) - d)[better]
    cost[:, x] = best - edge[:, x]
    back[:, x] = arg
ridge = np.zeros(W, int)
ridge[-1] = np.argmin(cost[:, -1])
for x in range(W - 1, 0, -1):
    ridge[x - 1] = back[ridge[x], x]
ridge = gaussian_filter(ridge.astype(float) + top, 1.5)

print("mean distance from old ridge (4K px):", round(float(np.abs(ridge - guide).mean()), 2))
y = np.arange(h)[:, None]
alpha = np.clip((y - (ridge[None, :] + 1.5)) * 255 / 4, 0, 255).astype(np.uint8)
out = Image.fromarray(np.clip(frame, 0, 255).round().astype(np.uint8))
out.putalpha(Image.fromarray(alpha))
out.save(sys.argv[3], optimize=True)
