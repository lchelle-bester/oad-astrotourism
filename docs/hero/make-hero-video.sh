#!/bin/bash
# Makes the six hero video files and the poster from the supplied clip (docs/hero/hero-1920.mp4).
# Run from a scratch folder (Git Bash, ffmpeg on the PATH): bash make-hero-video.sh <repo-folder>
# Result files go to ./out/ ; copy them into site/assets/video/ yourself.
set -e
REPO="${1:?give the repo folder}"
SRC="$REPO/docs/hero/hero-1920.mp4"
CUT="$REPO/site/assets/video/hero-cutout.webp"   # only its outline (alpha) is used
mkdir -p out

# The mountain mask: a smoothstep from y 850 to y 990 up to 50%.
ffmpeg -v error -y -f lavfi -i "color=c=black:s=1920x1082,format=gray,geq=lum='st(0,clip((Y-850)/140,0,1));128*ld(0)*ld(0)*(3-2*ld(0))'" -frames:v 1 mask.png
# The mountain outline, used to lift only the rock.
ffmpeg -v error -y -i "$CUT" -vf alphaextract,format=gray alpha.png

# The look: (1) half-strength mountain brightening, (2) a lift of dark and middle tones,
# (3) an extra brightness-only lift of the rock, under the feathered outline.
cat > chain.txt <<'EOF'
[0:v]format=gbrp,split[a][b];
[b]lutrgb=r='clip(1.12*pow(val/maxval\,0.62)*maxval\,0\,maxval)':g='clip(1.12*pow(val/maxval\,0.62)*maxval\,0\,maxval)':b='clip(1.12*pow(val/maxval\,0.62)*maxval\,0\,maxval)'[bl];
[1:v]loop=-1:1,format=gbrp[m];
[a][bl][m]maskedmerge[s1];
[s1]curves=all='0/0 0.12/0.15 0.3/0.36 0.6/0.65 1/1',format=yuv420p,setsar=1,split[c][d];
[d]lutyuv=y='clip(pow(val/maxval\,0.78)*maxval\,0\,maxval)'[dl];
[2:v]loop=-1:1,gblur=sigma=2.5,format=yuv420p[m2];
[c][dl][m2]maskedmerge=planes=1[out]
EOF

# Near-lossless master, exactly 925 frames (a 926th would be a duplicate at the loop seam).
ffmpeg -v error -y -i "$SRC" -i mask.png -i alpha.png -/filter_complex chain.txt -map "[out]" -frames:v 925 -an -c:v libx264 -crf 8 -preset fast -pix_fmt yuv420p master.mp4
# Poster: the first frame, JPEG.
ffmpeg -v error -y -i "$SRC" -i mask.png -i alpha.png -/filter_complex chain.txt -map "[out]" -frames:v 1 -q:v 2 -pix_fmt yuvj420p -huffman optimal out/hero-poster.jpg

F1920="setsar=1"; F1280="scale=1280:722:flags=lanczos,setsar=1"; FPH="crop=1132:1082:500:0,setsar=1"
vp9()  { ffmpeg -v error -y -i master.mp4 -vf "$2" -an -c:v libvpx-vp9 -crf "$3" -b:v 0 -row-mt 1 -cpu-used 2 -pix_fmt yuv420p -frames:v 925 "out/$1.webm"; }
h264() { ffmpeg -v error -y -i master.mp4 -vf "$2" -an -c:v libx264 -crf "$3" -preset slow -pix_fmt yuv420p -movflags +faststart -frames:v 925 "out/$1.mp4"; }

# CRF values chosen 9 Dec 2026 (lower CRF = sharper and bigger). WebM is what most browsers play.
vp9  hero-1920  "$F1920" 31
vp9  hero-1280  "$F1280" 33
vp9  hero-phone "$FPH"   35
h264 hero-1920  "$F1920" 26
h264 hero-1280  "$F1280" 28
h264 hero-phone "$FPH"   27
ls -l out
