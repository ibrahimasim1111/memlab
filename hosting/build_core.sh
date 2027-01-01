#!/bin/sh
# Compiles the unchanged C core (src/) to WebAssembly, so it runs inside the browser on Firebase Hosting.
# Needs Emscripten (emcc). Run it again after any change in src/. MEMORY64=2 keeps "long" at 64 bits, as on Linux.
set -e
cd "$(dirname "$0")/.."
emcc -std=gnu11 -O2 -Wall -Wextra src/main.c src/util.c src/contig.c src/paging.c src/replace.c -o hosting/core-wasm.mjs \
  -sMEMORY64=2 -sSINGLE_FILE=1 -sMODULARIZE=1 -sEXPORT_ES6=1 -sENVIRONMENT=web,node -sEXIT_RUNTIME=1 \
  -sINVOKE_RUN=0 -sEXPORTED_RUNTIME_METHODS=callMain,FS -sFORCE_FILESYSTEM=1 -sALLOW_MEMORY_GROWTH=1 -sSTACK_SIZE=1MB
