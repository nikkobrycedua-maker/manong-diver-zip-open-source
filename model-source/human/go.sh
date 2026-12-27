cd /home/user/diver2; cat p1_base.py p2_tools.py p3_paint.py p3_skin.py p4_kit.py p5_gear.py p6_boots.py p7_hair.py prev.py > try3.py
(time timeout 170 /home/user/blend/v/bin/python try3.py out "$@") 2>&1 | grep -v "^Fra\|Saved\|Time:\|toein\|Runtime" | tail -15
