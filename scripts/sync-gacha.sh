#!/bin/sh
# Copy the takoyaki stall's easter-egg game (the Douyin gacha EDC prototype) into
# public/play/. The prototype stays the source; re-run this after it changes.
# The prototype is Chinese only; gacha-i18n.js (kept in this repo) switches the page
# to English when the site is in English.
# Usage: scripts/sync-gacha.sh [path/to/原型]
set -eu
SRC="${1:-$HOME/3.研二上/7.活动/3.抖音AI创变者挑战赛/卡片/05-扭蛋EDC/原型}"
DST="$(cd "$(dirname "$0")/.." && pwd)/public/play"
HTML="$SRC/card-v3.html"
[ -f "$HTML" ] || { echo "missing $HTML" >&2; exit 1; }

# public/play/vendor/three holds three@0.160.1 (build + the four addons the game
# imports). If the prototype moves to another three version, vendor that one first.
grep -q 'three@0.160.1/build/three.module.js' "$HTML" || { echo "prototype no longer uses three@0.160.1; update public/play/vendor/three" >&2; exit 1; }

mkdir -p "$DST/sounds" "$DST/models-ai" "$DST/models-gacha"
# Only the files the page references (the sounds folder also keeps unused candidates).
grep -oE "(sounds|models-ai|models-gacha)/[A-Za-z0-9_.-]+\.(mp3|glb)" "$HTML" | sort -u | while read -r f; do
  cp "$SRC/$f" "$DST/$f"
done

BACK='<a id="back-to-stall" href="../" style="position:fixed;left:12px;top:max(12px,env(safe-area-inset-top));z-index:9999;padding:6px 12px;border-radius:999px;background:rgba(20,16,24,.72);color:#fff4e0;font:14px/1.4 -apple-system,PingFang SC,sans-serif;text-decoration:none;backdrop-filter:blur(6px)">← <span>回到小摊</span></a><script src="./gacha-i18n.js"></script>'

sed -e 's#https://unpkg.com/three@0.160.1/build/three.module.js#./vendor/three/build/three.module.min.js#' \
    -e 's#https://unpkg.com/three@0.160.1/examples/jsm/#./vendor/three/examples/jsm/#' \
    -e "s|</body>|$BACK</body>|" \
    -e "s|gm.scale.setScalar(MS);gm.rotation.y=MYAW;setSign('p1');|&window.gachaMachineLoaded\&\&window.gachaMachineLoaded(GM);|" \
    "$HTML" > "$DST/gacha.html"

if grep -q 'unpkg.com' "$DST/gacha.html"; then echo "gacha.html still loads from unpkg" >&2; exit 1; fi
# gacha-i18n.js swaps in the English machine texture through this hook.
grep -q 'window.gachaMachineLoaded(GM)' "$DST/gacha.html" || { echo "machine-loaded hook not injected; the prototype's model loader changed" >&2; exit 1; }
echo "synced $(grep -oE "(sounds|models-ai|models-gacha)/[A-Za-z0-9_.-]+\.(mp3|glb)" "$HTML" | sort -u | wc -l | tr -d ' ') assets into $DST"
