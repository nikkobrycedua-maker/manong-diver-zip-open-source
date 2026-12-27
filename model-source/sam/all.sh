# Makes the body of Sam the cat, js/catbody.js: his shape (shape.py, mesh.py), his bones (rig.py), his fur and colours (pack.py)
# bash model-source/sam/all.sh, with a Python that has numpy, scipy, scikit-image and bpy (Blender) as PY
D="$(cd "$(dirname "$0")" && pwd)"; PY=${PY:-python3}; mkdir -p /tmp/sam; export OMP_NUM_THREADS=1 OPENBLAS_NUM_THREADS=1
$PY "$D/mesh.py" | tail -1 && $PY "$D/rig.py" 21000 2>&1 | grep points && $PY "$D/pack.py" "$D/../../js/catbody.js"
