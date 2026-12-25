#!/bin/bash
# t.sh <id> "<url params>" "<js; W is the game's window>" [pic]
# Opens the game in a hidden browser, runs the js, prints "id: [answer, errors]". With pic: a 1280x720 picture in .test/<id>.png.
# Works in Git Bash, macOS and Linux with Chrome, Edge, Brave or Chromium. BROWSER_EXE=... picks one, PORT=... the port.
# SIZE=1920,1080 sets the window, LONG=400 lets the js run that many seconds (70 otherwise).
# At most three run at once (the others wait): more than that and the timings mean nothing.
R=$(cd "$(dirname "$0")/../.." && pwd); D=$R/.test; PORT=${PORT:-8123}; mkdir -p "$D/locks"; id=$1; win(){ command -v cygpath >/dev/null && cygpath -m "$1" || echo "$1"; }
X=$BROWSER_EXE; [ -z "$X" ] && for b in "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" "/c/Program Files/Google/Chrome/Application/chrome.exe" "/c/Program Files/BraveSoftware/Brave-Browser/Application/brave.exe" "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge" "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" "$(command -v google-chrome)" "$(command -v chromium)" "$(command -v chromium-browser)" "$(command -v microsoft-edge)"; do [ -n "$b" ] && [ -x "$b" ] && X=$b && break; done
[ -z "$X" ] && echo "no browser found: set BROWSER_EXE" && exit 1
up(){ local g=ping$$ r=1; [ "$(curl -s -o /dev/null -w "%{http_code}" --max-time 5 "http://localhost:$PORT/go?$g&1")" = 204 ] && [ -s "$D/$g.go" ] && r=0; rm -f "$D/$g.go"; return $r; }   # (ours, and serving this folder)
if ! up; then if mkdir "$D/locks/serve" 2>/dev/null; then nohup perl "$R/tools/test/serve.pl" "$(win "$R")" $PORT >/dev/null 2>"$D/serve.log" & sleep 1.5; rmdir "$D/locks/serve"; else sleep 3; fi; up || { sleep 1; up; } || { echo "no server on port $PORT (used by something else? try PORT=8199): $(cat "$D/serve.log" 2>/dev/null)"; exit 1; }; fi
slot=; for i in $(seq 1 600); do for n in 1 2 3; do d=$D/locks/$n; mkdir "$d" 2>/dev/null && slot=$n && break 2; [ -n "$(find "$d" -maxdepth 0 -mmin +3 2>/dev/null)" ] && rmdir "$d" 2>/dev/null; done; sleep 1; done
[ -z "$slot" ] && echo "no free slot" && exit 1; trap 'rmdir "$D/locks/$slot" 2>/dev/null' EXIT
rm -f "$D/$id.go" "$D/$id.png"; enc(){ perl -e '$_=shift; s/([^\w])/sprintf "%%%02X",ord $1/ge; print' -- "$1"; }
U="http://localhost:$PORT/tools/test/page.html?id=$id&g=$(enc "${2:-q=low}")&j=$(enc "$3")${LONG:+&max=$LONG}"; [ -z "$4" ] && U="$U&nopic=1"
A=(--headless=new --force_high_performance_gpu --no-first-run --mute-audio --hide-scrollbars "--user-data-dir=$(win "$D/profile$slot")" "--window-size=${SIZE:-$([ -n "$4" ] && echo 1280,720 || echo 640,400)}")
if [ -n "$4" ]; then A+=("--screenshot=$(win "$D/$id.png")"); else A+=(--remote-debugging-port=0); fi
"$X" "${A[@]}" "$U" >/dev/null 2>&1 & p=$!
for i in $(seq 1 $((220 + ${LONG:-0} * 2))); do [ -s "$D/$id.go" ] && break; sleep 0.5; done; [ -n "$4" ] && for i in $(seq 1 40); do [ -s "$D/$id.png" ] && break; sleep 0.5; done; [ -n "$4" ] && sleep 0.5
w=$(cat /proc/$p/winpid 2>/dev/null); if [ -n "$w" ] && command -v taskkill >/dev/null; then taskkill //F //T //PID $w >/dev/null 2>&1; else kill $p 2>/dev/null; fi
echo "$id: $(cat "$D/$id.go" 2>/dev/null || echo 'NO ANSWER (the page hung or never loaded)')"
