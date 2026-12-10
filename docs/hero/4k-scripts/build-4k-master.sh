#!/usr/bin/env bash
# One 4K loop master (3840 x 2164, exactly twice 1920 x 1082). All other sizes are cut from it.
set -euo pipefail
cd "$(dirname "$0")/.."
SRC=in/new.mp4
mkdir -p masters
FADE=3
SKYLIFT="curves=all='0/0 0.12/0.15 0.3/0.36 0.6/0.65 1/1'"
TINT="lutrgb=r='val*0.7225+4.5':g='val*0.7225+7.95':b='val*0.7225+12.15'"
SLOW="setpts=2*PTS,minterpolate=fps=24:mi_mode=blend"

[ -f masters/4k-slow.mp4 ] || ffmpeg -v error -y -i "$SRC" -loop 1 -i layers4k/4k-haze.png -loop 1 -i layers4k/4k-mtn.png -filter_complex \
  "[0:v]scale=3840:2164:flags=lanczos,${SLOW},format=rgb24,${TINT},${SKYLIFT}[sky];[1:v]format=rgba[h];[2:v]format=rgba[m];[sky][h]overlay=shortest=1[s2];[s2][m]overlay=shortest=1,format=yuv420p" \
  -an -c:v libx264 -preset veryfast -crf 8 masters/4k-slow.mp4

dur=$(ffprobe -v error -show_entries format=duration -of csv=p=0 masters/4k-slow.mp4)
cut=$(awk "BEGIN{print $dur-$FADE}")
ffmpeg -v error -y -ss "$cut" -i masters/4k-slow.mp4 -t "$FADE" -i masters/4k-slow.mp4 \
  -ss "$FADE" -to "$cut" -i masters/4k-slow.mp4 -filter_complex \
  "[0:v]setpts=PTS-STARTPTS[tail];[1:v]setpts=PTS-STARTPTS[head];[2:v]setpts=PTS-STARTPTS[body];
   [tail][head]xfade=transition=fade:duration=${FADE}:offset=0,trim=0:${FADE},setpts=PTS-STARTPTS[j];
   [j][body]concat=n=2:v=1,format=yuv420p" \
  -an -c:v libx264 -preset veryfast -crf 8 masters/4k-loop.mp4
rm masters/4k-slow.mp4
echo MASTER_DONE
