"""Builds the two still layers that sit on the new sky video.

Usage: python make-layers.py <old-cutout.png|webp> <out-prefix>

1. <prefix>-haze.png: atmosphere between sky and mountains. Near the horizon,
   real night photos show fewer stars and a faint glow, because you look
   through more air. Shaped to follow the ridge, so valleys get it lower down.
2. <prefix>-mtn.png: the old mountains, colour graded to sit under the new sky
   (a little darker, shifted from teal towards the sky's blue violet, with a
   touch of haze on the far peaks). Same alpha as the old cut-out.
"""
import sys

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

src = np.asarray(Image.open(sys.argv[1]).convert("RGBA")).astype(float) / 255
prefix = sys.argv[2]
h, w = src.shape[:2]
k = h / 1082                      # scale for the phone version
rgb, a = src[..., :3], src[..., 3]

# Ridge height per column (first mostly opaque row), then a very smooth version
ridge = np.argmax(a > 0.5, axis=0).astype(float)
soft = gaussian_filter(ridge, 60 * k, mode="nearest")
rows = np.arange(h)[:, None].astype(float)

# ---- haze ----
# Distance above the smoothed ridge, 0 at the ridge, 1 at 'reach' pixels above
reach = 300 * k
d = np.clip((soft[None, :] - rows) / reach, 0, 1)
strength = (1 - d) ** 2.2           # strong near the horizon, eased out above
strength[rows[:, 0] > soft.max() + 20 * k] = 1
glow = np.array([44, 47, 70]) / 255  # muted blue violet, between sky and peaks
haze_a = 0.48 * strength
haze = np.dstack([np.broadcast_to(glow, (h, w, 3)), haze_a])
Image.fromarray((haze * 255).round().astype(np.uint8), "RGBA").save(f"{prefix}-haze.png", optimize=True)

# ---- mountains ----
# The old clip had a little dusk light on a few peaks, which shows as yellow
# green under the new sky. Near the ridge, give those pixels the same blue
# as the rest of the snow (blue normally sits about 7 levels above green).
near = (rows - ridge[None, :]) < 70 * k
rgb = rgb.copy()
rgb[..., 2] = np.where(near, np.maximum(rgb[..., 2], rgb[..., 1] + 6 / 255), rgb[..., 2])
# and red sits about 14 levels below green; the dusk patches have too much red
rgb[..., 0] = np.where(near, np.minimum(rgb[..., 0], rgb[..., 1] - 12 / 255), rgb[..., 0])
rgb = np.clip(rgb, 0, 1)
# Gentle sharpening, so the rock is not softer than the stars around it
from scipy.ndimage import gaussian_filter as _gf
blur = np.stack([_gf(rgb[..., c], 1.6 * k) for c in range(3)], -1)
rgb = np.clip(rgb + 0.6 * (rgb - blur), 0, 1)
lum = rgb.mean(axis=2, keepdims=True)
g = lum + (rgb - lum) * 0.8                    # less saturated
g = g * np.array([1.00, 0.90, 0.98])           # teal towards blue violet
g = g * 0.80                                   # darker: no moon in the new sky
# Keep the snow detail: a little more contrast around the mountains' mid tone
mid = 0.20
g = mid + (g - mid) * 1.15
# Aerial perspective: just under the ridge the far peaks pick up the haze colour
below = np.clip((rows - ridge[None, :]) / (90 * k), 0, 1)
mix = 0.15 * (1 - below) ** 1.5
g = g * (1 - mix[..., None]) + glow * mix[..., None]
# Deeper towards the bottom, so it hands over to the page's fade
bottom = np.clip((rows - soft[None, :]) / (h - soft.min()), 0, 1)
g = g * (1 - 0.25 * bottom[..., None])
out = np.dstack([np.clip(g, 0, 1), a])
Image.fromarray((out * 255).round().astype(np.uint8), "RGBA").save(f"{prefix}-mtn.png", optimize=True)
print("ok", w, h)
