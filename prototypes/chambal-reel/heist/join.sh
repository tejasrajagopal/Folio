#!/bin/bash
# ./join.sh version poster-film.mp4 out.mp4   opening + poster film (picture only) + opening sound + the untouched score
cd "$(dirname "$0")"; v=$1
[ "$(ls out/$v/*.jpg | wc -l)" = 384 ] || { echo "frames missing"; exit 1; }
node -e "import('./versions.js').then(m=>require('fs').writeFileSync('shots.json',JSON.stringify(Object.fromEntries(Object.entries(m.V).map(([k,v])=>[k,v.shots.map(([a,n,o])=>[a,n,o.t0??0,o.speed??1])])))))"
python3 heist_audio.py ../tools/audio.py $v.wav . shots.json $v
ffmpeg -y -framerate 30 -pattern_type glob -i "out/$v/*.jpg" -i "$2" -i $v.wav -i ../public/score.wav -filter_complex "[0:v]scale=in_range=pc:in_color_matrix=bt601:out_range=tv:out_color_matrix=bt709,fps=60,trim=end_frame=768,setsar=1,format=yuv420p,setpts=N/60/TB[p];[1:v]setsar=1,format=yuv420p,setpts=N/60/TB[q];[p][q]concat=n=2:v=1[v];[3:a]adelay=12800:all=1[s];[2:a][s]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=.97:level=0[a]" -map "[v]" -map "[a]" -c:v libx264 -preset slow -crf 18 -pix_fmt yuv420p -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 256k -movflags +faststart "$3"
