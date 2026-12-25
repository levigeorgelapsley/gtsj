#!/bin/bash
# bash tools/export/export.sh [folder]: runs the game hidden, and saves the street round Carrigans post office for the Godot version (../godot-gtsj/data by default). About two minutes.
R=$(cd "$(dirname "$0")/../.." && pwd); TO=${1:-$R/../godot-gtsj/data}; mkdir -p "$TO"; rm -rf "$R/.test/out"
go(){ bash "$R/tools/test/t.sh" "x_$1" q=high "for(const f of ['pack','$1'])W.eval(await(await fetch('/tools/export/'+f+'.js')).text()); return await W.$2(W)"; }
[ -n "$ONLY" ] && set -- $ONLY || set -- scene grass people cars map roads air
for s in "$@"; do go $s ${s^^} & done; wait; cp "$R"/.test/out/*.gz "$TO"/ && ls -la "$TO"
