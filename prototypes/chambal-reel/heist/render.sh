#!/bin/bash
# ./render.sh [workers]   every opening, 1080x1920 at 30 pictures a second, into out/<version>/. Safe to stop and start again.
cd "$(dirname "$0")"
one(){ for k in 1 2 3; do SKIP=1 node film.mjs $1 out/$1 1080x1920 5 $2-$(($2+128)) && break; done; }
export -f one
for v in dawn lantern dusk monsoon noir; do for a in 0 128 256 384 512 640; do echo $v $a; done; done | xargs -P ${1:-3} -L 1 bash -c 'one $0 $1'
