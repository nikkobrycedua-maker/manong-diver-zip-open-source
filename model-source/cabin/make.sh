# makes the inside of the submarine and puts it in the game: make.sh desktop|phone SIZE SAMPLES SAMPLES_SMALL_THINGS
OUT=${OUT:-/home/user/next/src}; cd /home/user/cab5; if [ "$1" = phone ]; then D=.36; K=-lite; S=".5 .0015"; else D=.56; K=; S=; fi
nice /home/user/blend/v/bin/python -I out.py /home/user/cab5/cab$K $D $2 $3 $4 2>&1 | grep -v "Warning\|use_nodes\|^Fra\|^0\|Info\|INFO\|ERROR\|^$"
cd /home/user/blend/npm; node pack3.mjs /home/user/cab5/cab$K.glb $OUT/models/cabin$K.glb $S 2>&1 | grep -v "Skipping\|Removed"; /home/user/blend/v/bin/python -I /home/user/cab5/soft.py /home/user/cab5/cab$K.npz /home/user/cab5/cab$K.jpg; cp /home/user/cab5/cab$K.jpg $OUT/pictures/cab-light$K.jpg; ls -la $OUT/models/cabin$K.glb $OUT/pictures/cab-light$K.jpg
