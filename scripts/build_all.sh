#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
python3 scripts/build_core.py
python3 scripts/make_wrappers.py
echo "Build complete: dist/"
