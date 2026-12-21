#!/bin/sh
# Run from the project root. Blender 4.3 and ImageMagick 6.
set -eu
for name in "$@"; do
    case "$name" in
        map[0-9]|map1[0-9]) scene=land${name#map} ;;
        towers|orders|legends|units|rulers) scene=royal-"$name" ;;
        *) echo "Unknown scene $name" >&2; exit 1 ;;
    esac
    blender -b -t 2 --python-exit-code 1 -P tools/radiance.py -- "$scene"
    convert "dist/dusk/$name.png" -quality 86 "dist/dusk/$name.webp"
    identify "dist/dusk/$name.webp"
done
