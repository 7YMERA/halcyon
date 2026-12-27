# Halcyon — handoff for the next agent

Read this first; it assumes none of the earlier conversation. README is the public face, `docs/HOW-IT-WORKS.md` explains the files.

## 0. Read this first: the main page was rebuilt (December 2026)

`index.html` is now "7YMERA's lab", a Three.js flight in `src/flight/`. `docs/HOW-IT-WORKS.md` explains the files. Sections 2 to 4 below describe the older PlayCanvas page, now `classic.html`, except where the owner's taste is concerned: that still holds.

- **Name.** Stays halcyon, always lowercase on the page, as the owner asked (the species name keeps its capital). The owner looked at alternatives in December 2026 and kept it. On the new page it lives only in `src/brand.js`.
- **Owner's wishes for this version.** A lab of their skills, drawn from their three other sites; Mirage's kind of opening and end card; high-definition trains; sound; "very very me".
- **Skills, not projects.** The owner asked for this: every stop is a skill, and a project appears only as a small "used in" link. Don't bring back project cards.
- **Sound.** Mix levels are the `MIX` table in `sound.js`. Change the tune in `tools/score.py`, then run it. The mp3s carry one spare second at each end so the loop has no gap: keep `PRE` and `LOOP` in step with the script.
- **Lab recordings.** The owner says the audio in `research/reference-study` is theirs and asked for it to be used, so it plays in `public/audio/lab/`. That folder is a mirror of a site whose manifest is named EDOLUS: confirm the rights with the owner before this repository or its audio is offered to anyone else. No code, models or textures came from it. Do not change the score's `MIX` table: the owner prefers the original. Effects only: the owner found a change of music at the reactor sudden, so the score runs through the whole flight.
- **Nothing pops.** The station and railway are switched on at 0.372, while they are still hidden in a solid bank of sea fog off the coast (`veil` in `haze.js`, density `G.uVeil`, set in `stage.js`) that thins as she flies out. Any new thing out at sea needs `haze()` or `airy()`.
- **The parade's pace.** Scroll starts each model, the clock limits its speed (`update` in `createParade`).
- **The map.** Kuala Lumpur's ground is the portfolio's master plan (`plan-3`), at the portfolio's scale and origin. Streets are planned around the buildings, not surveyed, so don't call them the real streets of KL. If the bird's path near the city changes, check it against `kl.bin` for clearance.
- **No transitions.** The owner tried portal-style transitions between scenes and turned them down: they cut the flight and the music. Keep one unbroken shot, and keep the kingfisher in the picture. After moving any path, check where she lands on screen at every step of `p`, on a wide and a tall screen.
- **The back view.** In orbit the camera stays behind her. The owner doesn't want to see her face there; that is for the ending.
- **The cloud.** `createDeck` in `weather.js` marches a volume at half size into its own picture, which is laid 30 m from the camera, so she is always in front of it. Slow motion there is `auto` in `stage.js`; it shares the hold's uniform.
- **The waterline.** When the camera is within 0.85 m of the sea near the reactor, `frame()` draws the water and the air separately and `lens.js` joins them. `BREACH` is the moment she breaks out.
- **Scroll is not p.** `ride.js` maps one to the other, so a stretch can be made longer without moving any keys. Tests must scroll to `__px(p)`, not `p * height`.
- **The cruise.** After 0.9 s without input the scroll drifts on (`CRUISE`, in p a second). It rests at 0 in orbit, at the reactor, the street and the gongs, and stays off after someone plays a gong or drags a slider, until they scroll. Off with reduced motion.
- **Her path.** `path()` in `stage.js`, not `birdAt()`: from 0.9 to 0.936 she is on a circle, and `off` is how far the clock has carried her. She leaves on a curve that starts wherever she is, so she never snaps. The owner noticed the old snap; check turn per frame after changing it.
- **X-ray is a switch, off by default.** The first version (a lens with a small button) was removed at the owner's request. They later asked for it back on the train and the reactor, but as something you turn on. See "The x-ray" below. The hold has no button either, only a hint (`hint()` in `main.js`).
- **The opening.** Climb (loading), gate (`#go`), into the satellite's dark, blurred peeks, then she is made and scrolling unlocks. One click only; the owner turned down a second button, words over the peeks and a literal camera shutter. "Shutter" means a quick cut to black (`inp.black`) between scenes. The list is `peeks` in `main.js`; keep cuts under three a second, for people sensitive to flashing. Sound starts at `#go`, and a click skips the peeks.
- **After Enter:** see the section "After Enter" below. The see-through hull idea comes from `research/reference-study/INTRO_PHASE_BLUEPRINT.md`; the code is our own. The shutter peeks are the owner's favourite part: leave them alone.
- **The ending and the rewind.** The kingfisher's head, bill and blink are `uHead`, `uBeak` and `uBlink` in `bird.js`, driven by `head()` in `stage.js`. The owner wanted the ending to be about her: no black screen. Fly again scrolls back over 8 seconds with `input.rewind` on, which turns the clocks round; reduced motion jumps instead.
- **She never turns round beside the train.** The owner saw her face backwards there. `track(keys, true)` keeps her path from swinging past its keys, her heading is pinned to the track from .46 to .556, and `qs` limits how fast she can turn. She glides there with still wings and vortices (`air.js`). After moving a key, check heading and turn per frame, forwards and backwards.
- **Out of the water** she rises on her back and rolls level between .7095 and .7245. That half roll replaced a 180-degree snap.
- **By the core** she is starlight (`lightK`), because the owner asked how a bird survives there. Keep the shield invisible except where a spark hits: a whole bubble looked cheap.
- **The power station** (`plant.js`) stands `AWAY` from the railway on a generated headland (`ground()`), because next to the track it looked out of place. The flight is keyed near the track and carried over by `over(p)` in `stage.js`: it eases across at p 0.5545 to 0.5655 and steps back at `STEP` (0.679), under water, where there is only blue. The reactor core moves with it.
- **The gong pass.** One straight line with a wingtip in the water, then the camera pans out before she circles wide behind the raft. The owner does not want her turning on the spot near the lens.
- **The icons.** halcyon's icon and logo come from `tools/blender/icon-bird.py` (her real feathers, from `bird-export.mjs`) and `icon-halcyon.py` puts them in place. The other three sites' come from `icons.py`. See `docs/icons`. The README banner is `docs/thumb.png`, 3200 by 1680, from `tools/trailer/thumb.mjs` at p 0.8992.
- **The cursor** is the normal system one. The owner found the custom dot laggy. The old code is kept in `docs/archive/cursor`.
- **The trailer** has no words except a small halcyon and the end card, as the owner asked. They wanted music from ElevenLabs; its free generator was busy, so `score.py` stands in. A new track should keep 120 BPM and hits at 12, 14.5, 18, 34, 38, 54 and 58 seconds.
- **Checking pictures without a graphics card.** Open `/?shot&q=1` and call `__shot(p, frames, {hold, rods, year})` in the console: it draws single frames at scroll position `p` (0 to 1). For words on the page as well, take a screenshot of the same page.
- **Traps.** `pow()` with a negative base is undefined in GLSL: use `sq()`. The sea and raindrops read a mirror picture that is flipped left to right. Moving a stop means moving the bird, camera and look keys in `stage.js` together.
- **Not tested:** a real graphics card, a real phone, how the sound mix feels by ear.

## 1. What the owner wants (outranks any choice of mine)

- **Showcase first.** Cool, immersive, epic, not informative. Few words; never add paragraphs or labels.
- **Name stays Halcyon**. Cyber + cosmic. Malaysia is the destination, the project is global.
- **No loading numbers.** The curtain's seam fills silently; a bracketed "Begin descent" button appears when ready.
- **Sound on by default** (starts on the Begin click). HUD button mutes.
- **English only** unless told otherwise.
- **Reference:** mirage-miii.vercel.app (PlayCanvas). Motion study: strdst7/aimirah.me (**GPL-3.0, never paste code**; see STUDY.md).
- Live: https://halcyon-xy.vercel.app/ (deploys from `main`).

## 2. Current state (verified by rendering it, not just building it)

Main page = **PlayCanvas 2.24** scene + **React 19** overlay + Lenis/GSAP scroll. Scroll 0→1 flies a Catmull-Rom path from orbit
to ~180 km above Kuala Lumpur.

| Part | File | Notes |
|---|---|---|
| Scene factory, camera pose, city hover, asset loading | `src/playcanvas/PCScene.js` | One `pose()` drives the camera *and* `viewPoint()` so satellites sit in frame. Final 28% of the path locks the gaze onto KL. |
| Planet, clouds, atmosphere | `PCEarth.js` | Masks are **`pc.Texture`s built from canvases** (`geo.js: buildMaskCanvases`). |
| Stars, nebula | `PCSky.js` | |
| Arcs, orbital rings | `PCNetwork.js` | |
| NASA satellites + beams | `PCSatellites.js` | Normalised by measured bounds *relative to the GLB's own root scale*. Phones (`small`) skip GPM; AIM is the hero. |
| Kuala Lumpur signal (gold rings) | `PCBeacon.js` | Stands in for the skyline. |
| Engine-neutral data | `src/geo.js`, `src/palette.js` | Cities, noise GLSL, mask canvases, colours. No Three/PlayCanvas imports. |
| UI | `src/ui/*.jsx`, `bridge.js` | Curtain, HUD, Probe (city tooltip, now fed by `state.hover`), Cursor, Aurora. |
| Text/audio/scroll | `src/main.js` | Scramble text, magnet button, drone + decrypt tones. |

`lab.html` / `src/lab.js` is the separate Three.js particle lab. It uses `city.js`, `earth.js`, `theme.js`, `post.js`, `geo.js`.

## 3. Traps

- **A bug that cost a whole session:** the PlayCanvas migration passed `THREE.CanvasTexture` masks into PlayCanvas uniforms, so **no planet rendered**
  while the build was green. Always screenshot after touching scene code (see §5).
- GLBs carry their own root scale: scale relative to it (`PCSatellites.js`), never overwrite it.
- A PlayCanvas directional light shines along its entity's **-Y**; aim that axis, not just the position.
- Don't make Three.js a dependency of the main bundle again (import from `geo.js`/`palette.js`, not `earth.js`/`theme.js`).
- Per-frame HUD numbers are direct DOM writes (`main.js`), not React state. `bridge.actions.X?.()` entries are nullable.
- Don't re-add paragraphs/labels to the UI.

## 4. Known open work

1. **KL skyline is not on the main page.** Models are in `public/models/` (used by the lab). Porting needs a JSON→mesh loader for PlayCanvas; ask the owner first. Anatomy (exploded view) went with it.
2. Mirage effects not built: satellite lens-flare halo, plexus lines, cursor DataScan, bloom/grain post.
3. Reduced motion is read once at load (`main.js`), not reactive.
4. `main` bundle is ~2.4 MB because PlayCanvas is not tree-shaken well; consider a dynamic import after the curtain.

## 5. Run and verify

```bash
npm install
npm run dev        # http://localhost:5173
npm run build && npm run preview   # http://localhost:4173
```

`?debug` exposes `window.__stage` (and `window.__lab` on the lab). In headless Chromium use SwiftShader
(`--use-angle=swiftshader --enable-unsafe-swiftshader`), a small viewport (~640×400), hide `.curtain`, set `__stage.state.intro = 1`,
and scroll to 0 / 0.3 / 0.6 / 1; any GL warning in the console is a real bug.

## 6. Process (owner's standing benchmark)

Sonnet builds and edits; Haiku does mechanical audits (dead code, leaks, a11y); Opus reviews for judgment calls. Log tokens per model.
Check output against an oracle where one exists (here: a rendered frame, and a clean console).

## Phones

- **Height.** On an iPhone `100vh` includes what is behind Safari's toolbars. Anything lined up with the picture uses `--H`, the height you can really see, set in `main.js`.
- **Sharpness.** `src/flight/pace.js` picks the pixel ratio. If drawing less does not help, the phone is holding the pace itself (Low Power Mode), so it goes back to full sharpness.
- **Cloud grain.** The cloud's starting pattern evens out over 3 by 3 pixels, and the blur averages exactly those nine. Change one and you must change the other.

## The fish

She leaves the core, catches a fish in open water (p 0.681 to 0.692) and carries it through every later stop to the nest, where she lays it down (p 0.9735 to 0.9835). It is all in `src/flight/fish.js`.

- **The hidden step.** Under water, with only blue in view, the whole stage moves at p = `STEP` (0.681). `split()` in `stage.js` builds each track twice, once for each side, so nothing jumps. Keep the core and the school out of view at that moment.
- **Her bill.** The fish sits on her bill with the same turn of the neck as her shader. Change the neck in `bird.js` and change it in `fish.js` too.
- **Pace.** The scroll says when, the clock says how fast: a hard flick still shows the snap, the school breaking up and the fish being laid down.
- **The ending.** The fish must not stay in her bill at p = 1. It covers her face.

## After Enter

`opening()` in `main.js`. One click, and a click during it hurries it along.

1. **Into the dark** (`zoom` 0 to 1): the camera goes into the satellite, its hull turning to light, until all is black.
2. **The shutter:** the blurred peeks, starting from that black. It ends on black and holds for a breath. There is no curtain any more.
3. **She is made** (`birth` 0 to 1, 8 s): the camera backs out of the satellite while its light streams across and builds her, bill first (`signal()` in `bird.js`). It circles her as she forms: face, right wing, then up over her shoulder. The owner does not want a shot from straight behind her here, and the first frame of the scroll is a three-quarter view for the same reason.
4. **The hand-over:** scrolling unlocks. At `birth` 1 everything the opening adds must have faded to nothing, because no black hides the switch to the normal flight. If you add something to the opening, fade it out by then.

## The x-ray

`src/flight/xray.js`. A big switch (`#xray`) shows only at the train, the power station and the core (`S0.xray` says which), always starts off, and stays as you left it until the flight goes back to the top. Click it or press X.
Turning it on runs a line of light over the thing (1.7 s, `seen` in `stage.js`). Behind the line the solid parts are discarded in their own shaders and drawn again as thin blue light (`trace()`); passengers and hot fuel stay and glow amber. The camera leans in a little.
The train's insides were always in `train.glb`. The station's (vessels, steam generators, steam lines, turbine shaft) are in `plantInside()`: schematic, no real plant. Materials that pass through `airy()` must do so before `cut()`.
Reduced motion: it switches at once, without the sweep.
To photograph it: `__shot(p, 6, { xray: true, xsnap: true })`.

## The trailers

`public/media/trailer.mp4` is always the newest. When it is replaced, move the old one to `public/media/trailers/<n>.mp4` with a poster and add it to the list at the end of `story.html`: the owner wants to see how far it has come.

## Phones: sideways first

- Sideways is the best view, and upright still works. We ask, we never block: iPhones don't let a page rotate itself, and someone with rotation lock on would be stuck.
- The ask shows while loading, on the first page and under the first caption (`.turn`, `.turn-line`), only on an upright touch phone.
- Sideways phones have their own layout at the end of `src/flight/style.css` (`max-height: 520px` and landscape). Upright rules also need `orientation: portrait`, so small phones on their side don't get them.
- Use `--pl`, `--pr` and `--pb` for edges. They include the notch and the home bar.
- Turning mid-flight changes the page length, so `fit()` in `main.js` holds the place in the flight for 0.7 s (`pin`).

## Scroll speed

- `follow()` in `main.js` turns the scroll into her place in the flight: a spring with a top speed, like the portfolio's drone. The numbers are in `src/flight/ride.js`: `TOP` (general, screens a second), `DIVE` (out of orbit) and `LEASH` (how long she carries on after a flick).
- `WEIGHT` gives each scene its scroll length. Its steps are blurred into ramps, so a scene's edge never jolts.
- The page may run ahead of her on a phone. `off` holds the dropped part, and `sync()` moves the page back to her once it is still.
- The menu, Fly again, the cloud dive, the scrollbar and Home/End skip the speed limit.
