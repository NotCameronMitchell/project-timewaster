#!/usr/bin/env bash
# Builds style.css from tools/base.css plus the embedded fonts. Edit base.css, never style.css, then run: bash tools/mkcss.sh
set -euo pipefail
cd "$(dirname "$0")"
{ cat base.css; for x in "Grenze:grenze:800" "Grenze:grenze:900" "Alegreya Sans:alegreya-sans:500" "Alegreya Sans:alegreya-sans:700" "Alegreya Sans:alegreya-sans:800"; do IFS=: read -r n f w <<<"$x"; echo "@font-face{font-family:\"$n\";font-weight:$w;font-display:block;src:url(data:font/woff2;base64,$(base64 -w0 "fonts/$f-latin-$w-normal.woff2")) format(\"woff2\")}"; done; } > ../style.css
