#!/bin/sh
# Rebuilds every model. Needs Python 3.11 with bpy 4.5, and node with @gltf-transform/{core,extensions,functions}.
cd "$(dirname "$0")"; A=../assets
python grimp.py $A; python props.py $A/props.glb; for m in pool garage diner; do python maps.py $m $A/$m.glb; done
node ${PACK:-pack.mjs} $A/*.glb
