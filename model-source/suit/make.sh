# the whole suit, both sizes: bash make.sh [quick]
cd /home/user/suit2; P=/home/user/blend/v/bin/python; Q=${1:+--quick}
$P -I build.py out/suit0.glb $Q > /tmp/su_a.txt 2>&1 & $P -I build.py out/lite0.glb --lite $Q > /tmp/su_b.txt 2>&1 & wait; tail -1 /tmp/su_a.txt; tail -1 /tmp/su_b.txt
cd /home/user/blend/npm; node suit2pack.mjs /home/user/suit2/out/suit0.glb /home/user/suit2/out/suit.glb 1024 cloth=.42,.003 black=.75,.002 metal=.9,.0008 helmet=.62,.0015 2>&1 | grep -v Skip | tail -10 & node suit2pack.mjs /home/user/suit2/out/lite0.glb /home/user/suit2/out/suit-lite.glb 512 cloth=.40,.006 black=.55,.004 metal=.62,.003 helmet=.6,.004 2>&1 | grep all; wait; ls -la /home/user/suit2/out | awk '{print $5,$9}'
