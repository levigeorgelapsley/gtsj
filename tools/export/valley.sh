#!/bin/bash
# bash tools/export/valley.sh [strips]: runs the game hidden, two pages at once, and writes down the whole valley for the Godot version in .test/out (base.gz, and sq-*.gz: a strip is three columns of squares, 0 to 17). About 1.3 GB.
# Then, in godot-gtsj:  "$GODOT" --path . --headless -- "--pack=THIS FOLDER/.test/out"   which squeezes it into data/valley, data/mats.gz and data/base.gz
R=$(cd "$(dirname "$0")/../.." && pwd); mkdir -p "$R/.test/out"
go(){ LONG=${LONG:-600} bash "$R/tools/test/t.sh" "v_$1" q=high "for(const f of ['pack','valley'])W.eval(await(await fetch('/tools/export/'+f+'.js')).text()); return await W.$2"; }
[ $# -eq 0 ] && go base "VBASE(W)" && set -- 0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17
while [ $# -gt 0 ]; do go "$1" "VSQ(W, [$1])" & if [ -n "$2" ]; then go "$2" "VSQ(W, [$2])" & fi; wait; shift; shift; done; ls "$R/.test/out" | wc -l
