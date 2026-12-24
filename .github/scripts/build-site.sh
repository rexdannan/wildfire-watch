#!/usr/bin/env bash
# Assemble the published site: main at the root, beta under /beta/.
# Usage: build-site.sh <main-checkout> <beta-checkout> <output-dir>
set -euo pipefail
main_dir=$1 beta_dir=$2 out=$3

copy_app() {
  mkdir -p "$2"
  cp "$1"/*.html "$1"/*.js "$1"/*.json "$2"/
}

copy_app "$main_dir" "$out"
if [ -f "$beta_dir/wildfire-watch.html" ]; then
  copy_app "$beta_dir" "$out/beta"
  # Give an installed beta app its own name, without editing the beta branch
  sed -i -E 's/("name": *")[^"]*/\1Wildfire Watch BETA/; s/("short_name": *")[^"]*/\1WW BETA/' "$out/beta/manifest.json"
fi
