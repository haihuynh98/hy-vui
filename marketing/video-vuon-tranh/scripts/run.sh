set -e
cd "$(dirname "$0")"
O=final
SHOTS=1 node record.mjs $O
/Volumes/HARISSD/TigerProjects/wedding-online/node_modules/.bin/tsx render-final.mts $O/draft.json $O/final.html
node record-final.mjs $O/final.html $O
# Ghép: clip điện thoại đặt giữa khung 1920x1200 nền màu mẫu, rồi nối sau wizard (chuyển cảnh mờ dần).
ffmpeg -loglevel error -y -i $O/final-mobile.mp4 -f lavfi -i color=c=0xF4F1E6:s=1920x1200:r=30 -filter_complex \
 "[0:v]scale=-2:1120,pad=iw+16:ih+16:8:8:color=0x2F3326[ph];[1:v][ph]overlay=(W-w)/2:(H-h)/2:shortest=1,format=yuv420p" \
 -c:v libx264 -preset slow -crf 18 $O/final-landscape.mp4
D=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $O/wizard.mp4)
ffmpeg -loglevel error -y -i $O/wizard.mp4 -i $O/final-landscape.mp4 -filter_complex \
 "[0:v][1:v]xfade=transition=fade:duration=0.8:offset=$(echo "$D - 0.8" | bc)[v]" -map "[v]" \
 -c:v libx264 -preset slow -crf 18 -movflags +faststart $O/demo.mp4
ls -la $O/*.mp4
