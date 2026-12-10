#!/usr/bin/env bash
# Cuts every hero file from the 4K master at high quality (crispness first, 9 Dec 2026).
# setsar=1 on every file: square pixels, so browsers draw each exactly its own width.
set -euo pipefail
cd "$(dirname "$0")/.."
M=masters/4k-loop.mp4; O=out4k; mkdir -p $O
X264="-an -c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -movflags +faststart"
VP9="-an -c:v libvpx-vp9 -b:v 0 -deadline good -row-mt 1 -tile-columns 2 -pix_fmt yuv420p"
S1920="scale=1920:1082:flags=lanczos,setsar=1"
PHONE="crop=2266:2164:998:0,scale=1356:1296:flags=lanczos,setsar=1"
S4K="setsar=1"
ffmpeg -v error -y -i $M -vf $S1920 $VP9 -cpu-used 2 -crf 28 $O/hero-1920.webm; echo "1920 webm $(date +%T)"
ffmpeg -v error -y -i $M -vf $PHONE $VP9 -cpu-used 2 -crf 28 $O/hero-phone.webm; echo "phone webm $(date +%T)"
ffmpeg -v error -y -i $M -vf $S1920 $X264 -crf 22 $O/hero-1920.mp4; echo "1920 mp4 $(date +%T)"
ffmpeg -v error -y -i $M -vf $PHONE $X264 -crf 22 $O/hero-phone.mp4; echo "phone mp4 $(date +%T)"
ffmpeg -v error -y -i $M -vf $S4K $X264 -crf 25 $O/hero-2160.mp4; echo "2160 mp4 $(date +%T)"
ffmpeg -v error -y -i $M -vf $S4K $VP9 -cpu-used 3 -crf 30 $O/hero-2160.webm; echo "2160 webm $(date +%T)"
echo ENCODE_DONE
