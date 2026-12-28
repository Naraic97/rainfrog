#!/bin/sh
# Not needed any more: scripts/stamp.mjs puts the version on when the page is published. Bumping by hand only makes branches clash when they are merged.
# Bump the cache-busting version on every local import in docs/ (modules and things), and on world.js / ui.js in index.html.
# usage: sh scripts/bump.sh   (finds the current version itself and moves it forward by one letter)
set -e
cd "$(dirname "$0")/.."
cur=$(grep -o 'world.js?v=[0-9a-z]*' docs/index.html | head -1 | sed 's/.*v=//')
base=$(echo "$cur" | sed 's/[a-z]$//')
last=$(echo "$cur" | sed 's/.*\(.\)$/\1/')
step() { if [ "$1" = z ]; then echo za; else printf "$(printf '\\%03o' $(( $(printf '%d' "'$1") + 1 )))"; fi; } # after z comes za, zb, ...
new="$base$(step "$last")"
files=$(grep -rl "$cur" docs --include=*.js --include=*.html)
sed -i "s/$cur/$new/g" $files
echo "docs modules: $cur -> $new"
ui=$(grep -o 'ui.js?v=[0-9a-z]*' docs/index.html | head -1 | sed 's/.*v=//')
ubase=$(echo "$ui" | sed 's/[a-z]$//'); ulast=$(echo "$ui" | sed 's/.*\(.\)$/\1/')
unext=$(step "$ulast")
sed -i "s/ui.js?v=$ui/ui.js?v=$ubase$unext/" docs/index.html
echo "ui.js: $ui -> $ubase$unext"
