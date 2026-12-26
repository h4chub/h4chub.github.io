# Spotless

A mixed reality cleaning game for Meta Quest. Plain JavaScript and three.js, no build step.

- **Solo:** your own room through passthrough, or one of three maps (pool, garage, diner).
- **Co-op:** up to 4 players with a 4-digit code, maps only. Your room is never sent to anyone.
- **Movement:** you're a legless ape. Push off floors and walls with your hands, or switch to sticks in the menu.
- **Tools:** pressure washer, sponge, foam gun, squeegee, vacuum.
- **Wash each other:** everyone starts filthy. Foam a teammate, hose them off, vacuum them dry. Shake your head to fling the water off. In VR you can also wash your own free hand.

- **No HUD:** nothing is on screen while you play. X brings up a clipboard in your free hand with the job list, tools, crew and settings.

## Controls

| | Quest | Computer |
|---|---|---|
| Use tool | Trigger | Left click |
| Tool wheel | Hold grip | Hold E, or 1 to 5 |
| Show missed dirt | B or Y | F |
| Skip tutorial step, or last tool | A | T |
| Job sheet | X | X |
| Move | Push off things with your hands, or left stick | WASD, Space to jump |
| Turn | Right stick | Mouse |

Swap tool hand on the sheet and A and X swap too.

## Run it locally

`python3 -m http.server` in this folder, then open `localhost:8000`. VR needs HTTPS or localhost.

## Files

- `src/grime.js` dirt masks and the shader
- `src/tools.js` tool stats, models, particles
- `src/maps.js` levels, `src/clumps.js` the 3D dirt pieces
- `src/ape.js` the player, `src/body.js` arm movement (sculpted and painted by `art/grimp.py`)
- `art/` Blender scripts that build every model and bake the lighting (`sh art/build.sh`)
- `src/wash.js` mud, foam and water on the monkeys.
- `src/sheet.js` the clipboard: paper, pen strokes, page turns. `src/ui.js` the tool ring.
- `src/net.js` co-op. Uses the free PeerJS server to match players; `?peer=host:port` points at your own.
- `src/main.js` input, menus, game loop

three.js and PeerJS are MIT licensed. Archivo and Nanum Pen Script are under the SIL Open Font License.

## Sounds
All sound is synthesised for now. `art/sounds.json` lists the Soundza recordings picked to replace it (the washer and sponge ones are AI-generated). Put the files in a folder and run `python art/sfx.py <folder> assets/sfx`; the game picks them up by itself.
