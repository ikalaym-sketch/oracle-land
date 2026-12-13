cd /home/claude/oracle-land
export VW=1500 VH=520 WPN=yari
timeout 400 node /tmp/fry.js fire ul:x 5 45 2 > /tmp/rcU.log 2>&1
for el in thunder water ice wind; do
 timeout 590 node /tmp/fry.js $el mv:long_pierce,mv:intercept_thrust,mv:rising_point 5 36 2 > /tmp/rcE_$el.log 2>&1
 KB=1 timeout 590 node /tmp/fry.js $el mv:long_pierce,mv:intercept_thrust,mv:rising_point 5 36 2 > /tmp/rcEB_$el.log 2>&1
done
echo DONE > /tmp/rcE_done
