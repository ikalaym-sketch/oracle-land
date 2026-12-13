cd /home/claude/oracle-land
export VW=1500 VH=520 WPN=naginata
G0=atk:normal_1,atk:normal_2,atk:normal_3,atk:combo_finisher_2,br:BRT,br:BRP
G1=mv:gliding_wing,mv:side_wave,mv:retreat_swallow,mv:wide_leaf,mv:fan_sweep,mv:around_diagonal
G2=mv:reverse_leaf,mv:low_leaf,mv:reverse_whirl,mv:sinking_leaf,mv:upright_deny,mv:wing_brace
G3=sk:skill_arashi,sk:skill_chidori,sk:skill_enbu,sk:skill_senpu
G4=hd:g_kuen,hd:g_ranyou,hd:g_fuujin
G5=hd:g_sougetsu,hd:g_narukami
for K in "" 1; do
 export KB=$K; P=${K:+B}; P=${P:-A}
 timeout 590 node /tmp/fry.js fire $G0 5 30 2 > /tmp/rn${P}0.log 2>&1
 timeout 590 node /tmp/fry.js fire $G1 5 36 2 > /tmp/rn${P}1.log 2>&1
 timeout 590 node /tmp/fry.js fire $G2 5 36 2 > /tmp/rn${P}2.log 2>&1
 timeout 590 node /tmp/fry.js fire $G3 5 45 2 > /tmp/rn${P}3.log 2>&1
 timeout 590 node /tmp/fry.js fire $G4 5 45 2 > /tmp/rn${P}4.log 2>&1
 timeout 590 node /tmp/fry.js fire $G5 5 45 2 > /tmp/rn${P}5.log 2>&1
done
echo DONE > /tmp/rn_done
