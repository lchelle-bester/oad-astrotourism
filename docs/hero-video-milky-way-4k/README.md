# Hero video, 4K version (Milky Way over the existing mountains)

This replaces the first version in `hero-video-milky-way`. Everything is now cut from one
4K master, built from the 4K sky clip and OAD's original 4K mountain clip, so all sizes
match each other exactly.

## Files

| File | Size | Frame |
|---|---|---|
| hero-2160.webm / .mp4 | 6.8 MB / 16.8 MB | 3840 x 2164 (new) |
| hero-1920.webm / .mp4 | 2.4 MB / 8.6 MB | 1920 x 1082 |
| hero-1280.webm / .mp4 | 1.2 MB / 2.8 MB | 1280 x 722 |
| hero-phone.webm / .mp4 | 2.1 MB / 6.7 MB | 1356 x 1296 |
| hero-poster.jpg / hero-poster-3840.jpg | 156 KB / 407 KB | first frame of the loop |
| hero-cutout.webp / hero-cutout-3840.webp | 30 KB / 63 KB | the mountains, sky transparent |

Loop: 38.5 s at 24 fps. 3840 x 2164 is exactly twice 1920 x 1082, so the CSS
(`object-fit`, `--s`, the 186 picture pixel baseline) works unchanged for both.

The files with the same names as before are drop-in replacements. The 4K files only get used
if you add them to `index.html` (options below).

## What changed from the first version

- Mountains now come from OAD's 4K original, not the 1920 file. Lined up with the old frames
  (it needed a shift of 3 px left and 2 px up at 4K), and the ridge was traced again at 4K, kept
  within 8 px of the old ridge so the peaks stay where the CSS expects them. On average it sits
  within about 1 px (at 1920 scale) of the old outline, a little tighter to the rock.
- Gentle sharpening on the mountains, so the rock is not softer than the stars. OAD's 4K clip
  is heavily compressed, so the rock is only a little sharper than before. The sky is where 4K shows.
- The leftover dusk colour on a few peaks (yellow, then pink) is now fully neutral.
- Higher quality settings for the existing sizes (MP4 CRF 25, was 28; WebM CRF 34, was 37 to 38).
  The 4K files use MP4 CRF 27 and WebM CRF 33, picked by comparing close-ups at full size.

## Options for using the 4K files (your choice)

A `<source>` with a `media` attribute is only used when its media query matches, and the browser
takes the first `<source>` that matches and that it can play, so order matters.
`min-resolution: 1.5dppx` means the screen has at least 1.5 device pixels per CSS pixel
(for example a MacBook or most 4K monitors).

**A. 4K only for big, sharp screens.** Least extra data. Put these two lines just before the
`hero-1920.webm` and `hero-1920.mp4` lines:

```html
<source src="/assets/video/hero-2160.webm" type="video/webm" media="(min-width: 64.01em) and (min-resolution: 1.5dppx), (min-width: 150em)">
<source src="/assets/video/hero-2160.mp4" type="video/mp4" media="(min-width: 64.01em) and (min-resolution: 1.5dppx), (min-width: 150em)">
```

**B. 4K for every screen wider than 1280px.** Sharper on ordinary 1080p monitors too, but
those can't show the extra detail, so they download about 3 times more for little gain.

**C. Don't use 4K yet.** Use only the improved 1920, 1280 and phone files.

With A or B, the poster and cut-out can also switch to 4K on the same screens using `srcset`
(the browser chooses by screen width and pixel density):

```html
<img class="hero__poster" src="/assets/video/hero-poster.jpg"
     srcset="/assets/video/hero-poster.jpg 1920w, /assets/video/hero-poster-3840.jpg 3840w"
     sizes="100vw" alt="" width="1920" height="1082">
```

and in the cut-out `<picture>`:

```html
<source media="(min-width: 45em) and (min-height: 32em)" type="image/webp"
        srcset="/assets/video/hero-cutout.webp 1920w, /assets/video/hero-cutout-3840.webp 3840w" sizes="100vw">
```

The CSS mask on `.hero__cutout::after` can keep using `hero-cutout.webp`: it only gives the
shape for the bottom fade, and 1920 is plenty for that.

## Draft for credits.md

| File | Used for | Source | Licence |
|---|---|---|---|
| `site/assets/video/hero-*.webm`, `hero-*.mp4` | Hero background | Sky: time-lapse clip `12103118_3840_2160_24fps.mp4` (SOURCE?). Mountains: OAD's original hero clip (Astronomy for Livelihood Creation / IAU OAD) | Sky: LICENCE? Mountains: as before |

How the files were made (scripts in `scripts/`):

1. Sky clip scaled to 3840 x 2164.
2. Slowed to half speed; in-between frames are blends of their neighbours (the stars move less than a pixel per frame).
3. Sky darkened to 85% with a 15% wash of brand navy `#1e3551`.
4. A still haze layer over the sky: towards the horizon the stars fade into a dark blue violet glow, following the shape of the ridge.
5. Mountains from the first frame of OAD's 4K original (0.8 s in), brightened as before (mask from y 1700 to 1980 at 4K, each channel `min(1, 1.12 * value^0.62)`), lined up with the old frames, ridge traced at 4K. Regraded to suit the new sky: less saturated, shifted from teal towards blue violet, darker with a little more contrast, light haze on far peaks, gentle sharpening, dusk colour neutralised.
6. Loop: the last 3 seconds dissolve into the first 3 seconds.
7. All sizes cut from that one master: 1920 and 1280 scaled down; phone cropped from 26% to 85% across and scaled to 1356 x 1296.
8. Encoded as WebM (VP9) and MP4 (H.264), no sound track.
