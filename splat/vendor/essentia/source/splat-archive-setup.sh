#!/usr/bin/env bash
set -euo pipefail
libdir="$EMSCRIPTEN/system/local/lib"
expected="$libdir/essentia.a"
mkdir -p "$libdir"
echo '--- Installed and built Essentia static archives ---'
find "$libdir" /essentia/essentia/build -type f \( -name essentia.a -o -name libessentia.a \) -print
if [[ ! -s "$expected" ]]; then
  candidate=''
  for path in "$libdir/libessentia.a" /essentia/essentia/build/src/libessentia.a /essentia/essentia/build/src/essentia.a; do
    if [[ -s "$path" ]]; then candidate="$path"; break; fi
  done
  if [[ -z "$candidate" ]]; then
    candidate=$(find /essentia/essentia/build -type f \( -name libessentia.a -o -name essentia.a \) -print -quit)
  fi
  if [[ -z "$candidate" || ! -s "$candidate" ]]; then
    echo 'No freshly built Essentia static archive found' >&2
    exit 1
  fi
  echo "Installing $candidate as $expected"
  cp "$candidate" "$expected"
fi
"$EMSCRIPTEN/emar" t "$expected" > /tmp/splat-archive-members.txt
test -s /tmp/splat-archive-members.txt
echo "Static archive contains $(wc -l < /tmp/splat-archive-members.txt) members"
sha256sum "$expected"
