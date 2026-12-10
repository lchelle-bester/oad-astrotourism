#!/usr/bin/env bash
# Cuts every hero file from the one 4K master.
set -euo pipefail
cd "$(dirname "$0")/.."
M=masters/4k-loop.mp4
O=out4k
mkdir -p $O
X264="-an -c:v libx264 -preset slow -profile:v high -pix_fmt yuv420p -movflags +faststart"
VP9="-an -c:v libvpx-vp9 -b:v 0 -deadline good -row-mt 1 -tile-columns 2 -pix_fmt yuv420p"
S1920="scale=1920:1082:flags=lanczos"
S1280="scale=1280:722:flags=lanczos"
PHONE="crop=2266:2164:998:0,scale=1356:1296:flags=lanczos"

ffmpeg -v error -y -i $M $X264 -crf 27 $O/hero-2160.mp4
ffmpeg -v error -y -i $M -vf $S1920 $X264 -crf 25 $O/hero-1920.mp4
ffmpeg -v error -y -i $M -vf $S1280 $X264 -crf 25 $O/hero-1280.mp4
ffmpeg -v error -y -i $M -vf $PHONE $X264 -crf 25 $O/hero-phone.mp4
echo MP4_DONE
ffmpeg -v error -y -i $M -vf $S1920 $VP9 -cpu-used 3 -crf 34 $O/hero-1920.webm
ffmpeg -v error -y -i $M -vf $S1280 $VP9 -cpu-used 3 -crf 34 $O/hero-1280.webm
ffmpeg -v error -y -i $M -vf $PHONE $VP9 -cpu-used 3 -crf 34 $O/hero-phone.webm
ffmpeg -v error -y -i $M $VP9 -cpu-used 4 -crf 33 $O/hero-2160.webm
echo WEBM_DONE
