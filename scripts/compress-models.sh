#!/bin/sh
# Meshopt-compress GLBs exported from Blender before committing them
# (about 4x smaller; drei's useGLTF decodes meshopt with no extra setup).
# Usage: scripts/compress-models.sh public/models/octopus-chef.glb [...]
set -eu
for f in "$@"; do
  npx -y @gltf-transform/cli@4 meshopt "$f" "$f"
done
