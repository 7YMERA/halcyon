# How halcyon works

The long version. The [README](../README.md) is the short one, and [HANDOFF.md](../HANDOFF.md) is for whoever builds on it next.

**The name** is always lowercase: halcyon. (The bird's Latin name, *Halcyon smyrnensis*, keeps its capital: that is the rule for species.)

**Changing the name:** edit `NAME` in `src/brand.js`. The page, the tab title and the opening all follow. (The old pages, this README and the repository keep their own copies.)

## The flight in detail

**The opening.** Loading is a climb. An odometer counts real heights, from street level past the Petronas Twin Towers, the clouds and the edge of space to orbit, while the name grows letter by letter. NASA's GPM satellite glides in at the top, and your pointer melts a window in its hull: the kingfisher is asleep inside. Press Enter and the camera goes in after her until everything is black. Blurred peeks of the flight blink past, each with its own click. Then, out of the same dark, the satellite's light streams across space and builds her piece by piece while the camera circles her, from her bill to her wingtips. (Click to hurry it along.) Then you scroll, and she dives.

**One unbroken shot.** There are no cuts after that. Time slows round a raindrop, then she tucks her wings and punches through a floor of cloud into Kuala Lumpur. At the edge of the city the camera lets her go, swings round the viaduct and waits by the train until she flies back into view. Twelve models rise from the sea one at a time, then all 196 join in. She draws one long straight line with a wingtip in the water, then the camera backs away and she circles wide behind the gongs. Stop scrolling and the flight carries on slowly by itself; touch anything and it is yours again.

**The power station** stands on its own wooded headland, across the water from the railway. From the train it is far off; she leaves the track and flies over to it. She passes over the two reactor domes, between the cooling towers and once round the nearer one. How much steam they give off follows how far you pulled the rods out.

**Beside the core** she turns back into the starlight she was made of in orbit, so there is nothing in her to harm. Sparks from the core glance off a shield you only see where it is struck. Her feathers come back as she breaks the surface.

**The pointer** is the ordinary system one, so it never lags. Two earlier custom cursors are kept in `docs/archive/cursor`.

**At the end** she lands, looks at your pointer, and calls when you touch her. Fly again runs time backwards to orbit.

**Holding still.** Press anywhere on the storm, or hold Space, and the rain stops in the air. A small hint rides beside the pointer until it has been used once, then the picture is left alone.

| | | |
| --- | --- | --- |
| ![196 models in one draw call](models.jpg) | ![By the core she is light again](shield.jpg) | ![The gongs](gongs.jpg) |

## How the flight is made

Plain JavaScript and [Three.js](https://threejs.org/), in `src/flight/`. Everything on screen is a function of one number, the scroll position, so it can be scrubbed both ways.

- `stage.js` the director: flight path, camera, light, what is visible when
- `bird.js` *Halcyon smyrnensis*, the white-throated kingfisher, built feather by feather; the vertex shader is the skeleton
- `map.js` the ground of Kuala Lumpur: the map from 7ymera.github.io, with its streets, river, parks, trees, traffic and three rail lines
- `space.js`, `city.js`, `weather.js`, `stops.js`, `skills.js` the places. `skills.js` holds the flock and the gongs
- `plant.js` the power station, all from code. `shield.js` the sparks and the shield. `air.js` the air off her wings when she glides.
- `ride.js` how scroll becomes flight: which stretches get more scroll, the idle cruise, and the two seconds through the cloud that play by themselves
- `lens.js` water on the camera: the slow raindrop, and the split picture at the waterline
- `post.js` bloom, zoom blur, grain, one tone curve
- `sound.js` the sound engine, see below
- `xray.js` the glass shells and what is inside them. `fish.js` the shoal and the catch
- `main.js`, `style.css` the opening, the words and the controls

Baked files, and what bakes them: `public/city/kl.bin` (`tools/bake-city.mjs`), `public/lab/train.glb` (`tools/blender/train.py`, then `gltfpack -cc -kn -km`), `public/lab/street.bin` (`tools/bake-street.mjs`, reads the KakiLima repository's models), `public/city/kl.bin` and `map.json` (`tools/bake-city.mjs`, reads the portfolio's city and master plan), `public/city/map.webp` (the portfolio's `plan-3.png`, losslessly), `public/lab/flock.bin` (`tools/bake-flock.mjs`, reads all three repositories: 15.1 million triangles down to 357 thousand, 1.3 MB), `public/audio/score-*.mp3` (`tools/score.py`).

`story.html` (`src/story/`) is the history page: every earlier version, rebuilt from git and photographed.

**The trailer** is filmed from the site itself, a frame at a time, so a slow computer makes the same film as a fast one. `tools/trailer/` holds the cut list (`shots.mjs`), the camera (`film.mjs`), the music (`score.py`, no samples), the effects (`effects.mjs`, the site's own sound engine) and the thumbnail (`thumb.mjs`). `mix.py` balances the sound. `cut.mjs` puts them together and adds the name.

It lowers its own resolution when frames run slow, uses lighter scenes on phones, snaps between stops for `prefers-reduced-motion`, and becomes a plain page of links without WebGL.

## Things that answer the pointer

- **See inside.** A switch at the train, the power station and the reactor core. It starts off. Turn it on (or press X) and a line of light runs over the thing: the shell becomes glass, and the passengers, the steam loop or the hot fuel glow inside (`xray.js`).
- The clouds part where the pointer moves (`uBr` in `createDeck`), and still water ripples under it (`touch()` in `stage.js`).
- The twelve parade models build themselves out of blocks in their own colours (`createParade`).
- A ring of light runs over the sea from a struck gong, from the water exit, and when the storm is let go (`sea.pulse`).
- Focus follows her, or the newest model, and the low sun flares in the lens (`post.js`).
- At the end, dragging walks the camera round her. Let go and it drifts back (`input.spin`).

## The sound

The structure was learned from Mirage's: music split into layers that fade by scroll position, and a separate sound for each event. The score and the world sounds are made here; the lab recordings are files the owner supplied.

- **The score.** Five layers of one 16-bar loop at 84 BPM: strings, bass, piano, sape and drums, all computed in Python by `tools/score.py` with no samples. The first chord is built on E, B and F#, the station chime. The `MIX` table in `sound.js` sets each layer's level at each stop.
- **The world.** Rain, wind, thunder, wingbeats, bubbles, the reactor's hum and passing trains are made live with Web Audio and follow the scene. The train's wheels click on the beat. Each thing that appears on the street knocks as it lands. The street's traffic and birds are KakiLima's own sound files.
- **The lab recordings.** `public/audio/lab/`, converted from `research/reference-study/_study/audio` (supplied by the owner). Twelve effects cover clicks, captions, models building, gong rings, the rush through cloud and flock, and hover. `STEMS`, `STEM_RATE` and `FX` in `sound.js` hold the levels. `edge()` stops a jittery wheel from firing a sound twice.
- **The hands.** Hover, press, release, slider notches, menu and hold each have their own sound.
