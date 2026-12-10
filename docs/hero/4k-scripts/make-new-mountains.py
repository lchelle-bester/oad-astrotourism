"""Mountain layers from L'chelle's own mountain drawing ("Mountains new cutout.png", 1670 x 942, with transparency).

Usage: python make-new-mountains.py <cutout.png> <out-prefix> [target-brightness-0-255]

1. <prefix>-mtn.png : the drawing scaled to 3840 x 2164 (Lanczos, then a light sharpen because it is
   enlarged about 2.3 times) and darkened with one multiplier on all three colours (colours and the
   contrast between rock and snow stay) so the rock's average brightness reaches the target
   (default 94 of 255; the drawing as supplied is 110, the earlier live mountains were 96).
2. <prefix>-haze.png : the horizon haze, shaped to follow the new ridge (same method as make-layers.py).
"""
import sys
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter

src, prefix = sys.argv[1], sys.argv[2]
target = (float(sys.argv[3]) if len(sys.argv) > 3 else 94.0) / 255
im = Image.open(src).convert("RGBA").resize((3840, 2164), Image.LANCZOS)
arr = np.asarray(im).astype(float) / 255
rgb, a = arr[..., :3], arr[..., 3]
h, w = a.shape
k = h / 1082

# light sharpen (the drawing is enlarged 2.3 times)
blur = np.stack([gaussian_filter(rgb[..., c], 1.6 * k) for c in range(3)], -1)
rgb = np.clip(rgb + 0.5 * (rgb - blur), 0, 1)

# one multiplier so the rock averages the target brightness
solid = a > 0.98
lum = 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]
f = target / lum[solid].mean()
rgb = np.clip(rgb * f, 0, 1)
print("multiplier", round(float(f), 3), "mean rock brightness",
      round(float((0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2])[solid].mean() * 255), 1))
out = np.dstack([rgb, a])
Image.fromarray((out * 255).round().astype(np.uint8), "RGBA").save(f"{prefix}-mtn.png", optimize=True)

# haze, as in make-layers.py
ridge = np.argmax(a > 0.5, axis=0).astype(float)
soft = gaussian_filter(ridge, 60 * k, mode="nearest")
rows = np.arange(h)[:, None].astype(float)
reach = 300 * k
d = np.clip((soft[None, :] - rows) / reach, 0, 1)
strength = (1 - d) ** 2.2
strength[rows[:, 0] > soft.max() + 20 * k] = 1
glow = np.array([44, 47, 70]) / 255
haze = np.dstack([np.broadcast_to(glow, (h, w, 3)), 0.48 * strength])
Image.fromarray((haze * 255).round().astype(np.uint8), "RGBA").save(f"{prefix}-haze.png", optimize=True)
print("ok", w, h)
