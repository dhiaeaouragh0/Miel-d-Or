#!/bin/bash
# run.sh items quality outdir [scene.py|extra.py] : one Blender on 4 low-priority threads.
# Work folder (raw pictures, labels, bee model) : ~/visuels/miel-3d, see LISEZMOI.md there.
# BLENDER = path of the Blender 4.5 program (free download on blender.org, no install needed).
D=${WORK:-$HOME/visuels/miel-3d/travail}; BL=${BLENDER:?set BLENDER to the Blender 4.5 program}
cd "$D" && nice -n 19 taskset -c 4-7 "$BL" -b --factory-startup -P "${4:-scene.py}" -- "$D" "$3" "$1" "$2" 4 2>&1 | grep -E "DONE|Error|Traceback|line " | tail -30
