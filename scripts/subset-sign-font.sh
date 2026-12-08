#!/bin/sh
# Rebuild the Ma Shan Zheng subset used by the 3D stall signage.
# Usage: scripts/subset-sign-font.sh "章鱼烧作品今日菜单简历我的故事联系我"
# Needs: pip install fonttools brotli (pyftsubset on PATH).
set -eu
chars="${1:?pass every Chinese character drawn on the stall signs}"
tmp="$(mktemp -d)"
curl -sfL -o "$tmp/MaShanZheng-Regular.ttf" \
  https://raw.githubusercontent.com/google/fonts/main/ofl/mashanzheng/MaShanZheng-Regular.ttf
pyftsubset "$tmp/MaShanZheng-Regular.ttf" --text="$chars" --unicodes="U+20-7E" \
  --flavor=woff2 --layout-features='*' \
  --output-file="$(dirname "$0")/../src/components/stall3d/fonts/ma-shan-zheng-sign.woff2"
rm -rf "$tmp"
