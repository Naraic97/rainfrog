#!/bin/sh
# Bump the cache-busting version on every local import in docs/ (modules and things), and on world.js / ui.js in index.html.
# usage: sh scripts/bump.sh   (finds the current version itself and moves it forward by one letter)
set -e
cd "$(dirname "$0")/.."
cur=$(grep -o 'world.js?v=[0-9a-z]*' docs/index.html | head -1 | sed 's/.*v=//')
base=$(echo "$cur" | sed 's/[a-z]$//')
last=$(echo "$cur" | sed 's/.*\(.\)$/\1/')
next=$(printf "$(printf '\\%03o' $(( $(printf '%d' "'$last") + 1 )))")
new="$base$next"
files=$(grep -rl "$cur" docs --include=*.js --include=*.html)
sed -i "s/$cur/$new/g" $files
echo "docs modules: $cur -> $new"
ui=$(grep -o 'ui.js?v=[0-9a-z]*' docs/index.html | head -1 | sed 's/.*v=//')
ubase=$(echo "$ui" | sed 's/[a-z]$//'); ulast=$(echo "$ui" | sed 's/.*\(.\)$/\1/')
unext=$(printf "$(printf '\\%03o' $(( $(printf '%d' "'$ulast") + 1 )))")
sed -i "s/ui.js?v=$ui/ui.js?v=$ubase$unext/" docs/index.html
echo "ui.js: $ui -> $ubase$unext"
