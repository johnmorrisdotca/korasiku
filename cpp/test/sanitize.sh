#!/bin/sh
# Run from the repository root with sh cpp/test/sanitize.sh <build folder>.
set -eu
here=$(cd "$(dirname "$0")/.." && pwd)
flags="-fsanitize=address,undefined -fno-sanitize-recover=all -fno-omit-frame-pointer -g"
cmake -S "$here" -B "$1" -DCMAKE_BUILD_TYPE=Debug "-DCMAKE_CXX_FLAGS=$flags"
cmake --build "$1" --parallel 8
ctest --test-dir "$1" --output-on-failure
