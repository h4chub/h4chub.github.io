# Spotless

A mixed reality cleaning game for Meta Quest. Plain JavaScript and three.js, no build step.

- **The depot:** you start in the crew's garage. Type a room code on the computer with your finger (same code, same room, up to 6 of you), go public, or slap a poster on the job board and go.
- **Three sites:** a drained pool, Gary's garage and a night diner. Or your own room through passthrough, which is never sent to anyone.
- **Movement:** hands only, no legs. Push off anything. The hand code is a port of GorillaLocomotion (MIT).
- **Tools:** pressure washer, sponge, foam gun, squeegee, vacuum.
- **Dressing rooms:** down the hall from the depot. Touch something to wear it, touch it again to take it off. All free. Everyone in the room sees it.
- **You:** the YOU key on the depot computer sets your name and your color, three digits from 0 to 9 for red, green and blue.
- **Names:** the Quest app passes your Meta username to the game. Without it (browser, or Meta says no) you get a made-up one. A name you type on the computer beats both.
- **Voice:** your mic is off when you join. A turns it on, A again turns it off, and a struck-out mic sits on the left while you're muted. You hear people from where they are. Tap a name on the job sheet to mute someone.
- **Hands:** trigger, grip and thumb move the fingers.
- **Wash each other:** everyone starts filthy. Foam a teammate, hose them off, vacuum them dry. Shake your head to fling the water off.
- **No HUD:** nothing is on screen while you play, except the mic when you're muted in a room. X brings up a clipboard in your free hand.

## Controls

| | Quest | Computer |
|---|---|---|
| Use tool | Trigger | Left click |
| Tool wheel | Hold grip | Hold E, or 1 to 5 |
| Show missed dirt | B or Y | F |
| Mic on or off (starts muted) | A | V |
| Skip tutorial step, or last tool | Click a stick | T |
| Job sheet | X | X |
| Move | Push off things with your hands (left stick walking is in SETUP) | WASD, Space to jump |
| Turn | Right stick | Mouse |

Swap tool hand on the sheet and A and X swap too.

## Run it locally

`python3 -m http.server` in this folder, then open `localhost:8000`. VR needs HTTPS or localhost.

## Files

- `src/boot.js` runs first and starts VR when opened as an app, `src/start.js` puts `src/loader.js` (the dirty window) in front of you, then loads `src/main.js`. `log.html` shows what happened on the last launch
- `src/world.js` a map: one mesh, baked light, collision tree and the dirt. `src/texels.js` works out where every speck of dirt is in 3D, so tools paint in the world and wrap round corners
- `src/maps.js` levels and room scans, `src/clumps.js` the 3D dirt pieces, `src/noise.js` noise and shared shader values
- `src/body.js` movement, `src/ape.js` the monkey, `src/wash.js` mud, foam and water on it
- `src/lobby.js` the computer and job board, `src/net.js` rooms (free PeerJS matchmaking, `?peer=host:port` for your own; a Cloudflare relay for networks that won't connect directly, see `relay/worker.js`), `src/voice.js` voice chat and moving mouths, `src/wear.js` clothes, dressing rooms and mirrors, `src/mates.js` who you know
- `src/tools.js` tools, jets, particles, `src/sheet.js` clipboard and nametags, `src/ui.js` tool ring, `src/tutorial.js` first-day notes
- `art/world/` Blender scripts for the maps: `kit.py` modelling, `m_*.py` one per map, `tex.py` materials, `bake.py` light, `reach.mjs` which dirt can be reached. `art/` has the monkey, props and sounds

three.js, three-mesh-bvh, PeerJS and GorillaLocomotion are MIT licensed. Archivo, Fredoka, VT323 and Nanum Pen Script are under the SIL Open Font License.

## Updating
`python3 art/version.py .` writes `version.json`, a hash of every file. The game reads it fresh on every start, so an update shows up the next time it opens. Only `index.html` and `src/boot.js` can lag, by up to ten minutes.

## Sounds
Every sound is cut from public domain (CC0) field recordings on Freesound, listed in `assets/sfx/CREDITS.txt`. `art/sfx.py` does the cutting.

## Names, tips and playing against each other

- **Names** are unique. `names/worker.js` runs on Cloudflare (`spotless-names`, with a small D1 database) and keeps the list. Everyone starts with a made-up name and gets one change, on the YOU page of the depot computer. Capitals, dots, dashes and 0/O or 1/I don't make a different name.
- A player is a 12-character **backup code** kept on the headset (YOU, then BACKUP CODE). Only its hash is stored. Typing the code on another headset brings the name and tips back.
- **Tips** are paid when a job or a round ends, by the minute, with a ceiling per job and per day. They buy more name changes and tool colors on the SHOP page. Clothes stay free. The game reports its own time, so the server never pays for more minutes than have really passed.
- **GAME** page: just clean, cleaning race (3 minutes, most dirt wins) or mud fight (2.5 minutes, a point for covering someone's head and body). The clock is a watch on your free wrist. Needs two people in a room.
- Rooms are peer to peer, so a modified copy of the game could still show a false name to others.
- `?names=` in the address points at a different name list, or turns it off when empty.

