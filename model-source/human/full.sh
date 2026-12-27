# full.sh [--lite] [--fast] [--keep]
cd /home/user/diver2; cat p1_base.py p2_tools.py p3_paint.py p3_skin.py p4_kit.py p5_gear.py p6_boots.py p7_hair.py p8_out.py > make.py; time timeout 280 /home/user/blend/v/bin/python make.py out "$@" 2>&1 | grep -v "toein\|Runtime"
