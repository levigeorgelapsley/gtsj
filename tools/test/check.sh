#!/bin/bash
# check.sh: everything that must pass before main is pushed (main is the live game). About three minutes. Prints ok or FAIL for each.
# (a job gets three goes: the robot that plays them is sometimes caught by the guards, or wedges the car. An error is never excused.)
T="$(dirname "$0")/t.sh"; D="$(cd "$(dirname "$0")/../.." && pwd)/.test"; mkdir -p "$D"; bad=0
try(){ local n=$1 q=$2 js=$3 want=$4 o; o=$(bash "$T" "c_$n" "$q" "$js"); if echo "$o" | grep -qE "$want"; then echo "ok    $n"; else echo "FAIL  $n  ${o:0:900}"; echo x >> "$D/failed"; fi; }
rm -f "$D/failed"
try starts q=low "return 'fine'" '^c_starts: \["fine",\[\]\]$'
try jobs q=low "const o=[]; for (const j of W.DZ.ROAM.story.JOBS.map(j=>j.id)) { let r; for (let k=0;k<3;k++) { r=await W.GT.job(W,j); if (r.done) break; } if (!r.done) o.push([j,r]); } return o" '^c_jobs: \[\[\],\[\]\]$' &
try day q=low "const r=await W.ALL.soak(W,30,13); return [Object.keys(r.bad), r.out.filter(s=>s.includes('NAN'))]" '^c_day: \[\[\[\],\[\]\],\[\]\]$' &
try night q=low "const r=await W.ALL.soak(W,30,23); return [Object.keys(r.bad), r.out.filter(s=>s.includes('NAN'))]" '^c_night: \[\[\[\],\[\]\],\[\]\]$' & wait
try lifted q=low "const r=await W.GT.lifted(W); return r.k" '^c_lifted: \["LIFTED!",\[\]\]$' &
try lose q=low "const r=await W.GT.lose(W); return r.stars" '^c_lose: \[0,\[\]\]$' &
try cars q=high "const r=await W.STEAL(W,Math.floor(Math.random()*20),40,13); return [r.err, r.nan, Object.keys(r.kinds).length>3]" '^c_cars: \[\[\{\},"",true\],\[\]\]$' & 
try pad q=low "return await W.PADTEST(W)" '^c_pad: \[\[\],\[\]\]$' & wait
if [ -s "$D/failed" ]; then echo "$(wc -l < "$D/failed" | tr -d ' ') failed"; exit 1; fi; echo "all passed"
