#!/usr/bin/env bash
set -euo pipefail
: "${EMSCRIPTEN:?Emscripten environment missing}"
mkdir -p /opt/splat-compiler
cat > /opt/splat-compiler/driver <<'SH'
#!/usr/bin/env bash
set -euo pipefail
case "${0##*/}" in
  cxx) real="$EMSCRIPTEN/em++"; ext=cpp ;;
  cc) real="$EMSCRIPTEN/emcc"; ext=c ;;
  *) exit 2 ;;
esac
args=("$@")
probe=0
for arg in "$@"; do [[ "$arg" != -dM ]] || probe=1; done
if [[ "$probe" == 1 ]]; then
  for i in "${!args[@]}"; do
    if [[ "${args[$i]}" == - ]]; then
      tmp=$(mktemp --suffix=.$ext)
      trap 'rm -f "$tmp"' EXIT
      cat > "$tmp"
      args[$i]="$tmp"
      "$real" "${args[@]}"
      exit
    fi
  done
fi
exec "$real" "$@"
SH
chmod +x /opt/splat-compiler/driver
ln -sf driver /opt/splat-compiler/cc
ln -sf driver /opt/splat-compiler/cxx
export CC=/opt/splat-compiler/cc CXX=/opt/splat-compiler/cxx
export AR="$EMSCRIPTEN/emar" RANLIB="$EMSCRIPTEN/emranlib"
unset EMMAKEN_JUST_CONFIGURE
emcc --version
em++ --version
printf '\n' | "$CXX" -dM -E - > /tmp/splat-cxx-macros.txt
grep '^#define __clang__ ' /tmp/splat-cxx-macros.txt
printf 'int splat_probe() { return 42; }\n' > /tmp/splat-probe.cpp
"$CXX" -c /tmp/splat-probe.cpp -o /tmp/splat-probe.o
"$AR" rcs /tmp/splat-probe.a /tmp/splat-probe.o
./waf configure --prefix="$EMSCRIPTEN/system/local/" --build-static --fft=KISS --emscripten --static-dependencies --check-cxx-compiler=clang++ --check-c-compiler=clang -v || {
  rc=$?
  echo '--- Waf configuration log ---'
  if [[ -f build/config.log ]]; then cat build/config.log; fi
  exit "$rc"
}
