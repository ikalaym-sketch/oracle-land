cd /home/claude/oracle-land
export VW=1500 VH=520 WPN=naginata
for el in thunder water ice wind; do
 KB= timeout 590 node /tmp/fry.js $el mv:wide_leaf,mv:around_diagonal,mv:reverse_leaf 5 36 2 > /tmp/rnE_$el.log 2>&1
 KB=1 timeout 590 node /tmp/fry.js $el mv:wide_leaf,mv:around_diagonal,mv:reverse_leaf 5 36 2 > /tmp/rnEB_$el.log 2>&1
done
echo DONE > /tmp/rnE_done
