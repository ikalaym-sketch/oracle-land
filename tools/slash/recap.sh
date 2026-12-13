cd /home/claude/oracle-land
export VW=1500 VH=520 WPN=yari
G1=br:BRT,br:BRP,mv:long_pierce,mv:tip_probe,mv:intercept_thrust,mv:double_thrust
G2=mv:side_gap,mv:rising_point,mv:ground_sweep,mv:shaft_break,mv:focused_point,mv:pulling_retreat
G3=mv:fixed_line,mv:shaft_gate,sk:skill_ryusei,sk:skill_senso,sk:skill_shoryu,sk:skill_sorin
G4=hd:y_hyakusen,hd:y_shoryu,hd:y_ryusei
G5=hd:y_kaiten,hd:y_bakuryu,ul:x
timeout 590 node /tmp/fry.js fire $G1 5 36 2 > /tmp/rc1.log 2>&1
timeout 590 node /tmp/fry.js fire $G2 5 36 2 > /tmp/rc2.log 2>&1
timeout 590 node /tmp/fry.js fire $G3 5 45 2 > /tmp/rc3.log 2>&1
timeout 590 node /tmp/fry.js fire $G4 5 45 2 > /tmp/rc4.log 2>&1
timeout 590 node /tmp/fry.js fire $G5 5 45 2 > /tmp/rc5.log 2>&1
for g in 1 2 3 4 5; do :; done
KB=1 timeout 590 node /tmp/fry.js fire $G1 5 36 2 > /tmp/rcB1.log 2>&1
KB=1 timeout 590 node /tmp/fry.js fire $G2 5 36 2 > /tmp/rcB2.log 2>&1
KB=1 timeout 590 node /tmp/fry.js fire $G3 5 45 2 > /tmp/rcB3.log 2>&1
KB=1 timeout 590 node /tmp/fry.js fire $G4 5 45 2 > /tmp/rcB4.log 2>&1
KB=1 timeout 590 node /tmp/fry.js fire $G5 5 45 2 > /tmp/rcB5.log 2>&1
echo DONE > /tmp/rc_done
