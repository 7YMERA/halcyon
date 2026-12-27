# Reference Study — Audio, Text-Trigger, Transition & Typography Rules

Exact reverse-engineered audio mixing, text-appearance SFX, transition SFX, and font/typography rules extracted from [`_study/scripts/006_audioManager.js`](_study/scripts/006_audioManager.js), [`_remake/net/b0c3f46edc3d.json`](_remake/net/b0c3f46edc3d.json), and the individual scene/UI scripts.

---

## 1. Audio Inventory & Global Engine Rules

All 15 audio files are **44.1 kHz, stereo (2 ch), ~112 kbps Ogg Vorbis (`.ogg`)**, collected for convenience in `_study/audio/` (and kept at their original runtime paths in `files/assets/<id>/1/`). *(The 2 `.mp4` assets stored with PlayCanvas `type: "audio"` — `Space-compressNOAUDIO-YTfullHD.mp4` and `Seedance2-0_r2v_00002YTHD_lowbitrate.mp4` — are silent video textures.)*

### Global Rules in [`AudioManager`](_study/scripts/006_audioManager.js)

1. **Gesture Gate:** Zero audio plays on page load. Playback starts only on the `window` event `experienceStart` (CTA click).
2. **Warm-up Suppression (`window.__sceneWarmup`):** During splash loading, [`SceneManager`](_study/scripts/003_sceneManager.js) sweeps 14 scroll positions with frustum culling off to pre-compile shaders. Every SFX play guard checks `if (!window.__sceneWarmup && !this._muted())` so warm-up stays completely silent.
3. **Mute / Resume (`audio:toggleMusic`):** Emitted by the top-right `AUDIO` button in [`052_overlayManager.js`](_study/scripts/052_overlayManager.js).
   - **Mute:** Tweens `_stemEnv.gain -> 0` over `1.0s` (`musicToggleFade`, `power1.out`), pauses all 3 stem slots on completion, and calls `_fadeStopSlot()` (`0.12s`) on all 12 SFX slots.
   - **Unmute:** Calls `.resume()` on all 3 stems immediately so they stay phase-locked, and tweens `_stemEnv.gain -> 1` over `1.0s` (`power1.in`).
4. **Restart (`experience:restart`):** Fired by Replay in [`097_endingCredits.js`](_study/scripts/097_endingCredits.js). Fades stems out over `1.0s`, stops them, and resets `_musicStarted = false`.
5. **Default Fade-Stop (`_fadeStopSlot`):** Kills active GSAP tweens on the slot, tweens `volume -> 0` over `0.12s` (`power1.out`, or the slot's custom fade-out duration), then calls `slot.stop()`.

---

## 2. Synchronized Music Stems & Scroll-Mix Rules (3 Loops)

All 3 stems are **exactly `61.20s`**, launched on the same frame on `experienceStart` (`loop: true`, `overlap: false`), and kept running together so they never drift out of phase:

| Slot | Asset ID | File | Duration | Size |
| :--- | :---: | :--- | ---: | ---: |
| `stem_melody` | `299302867` | [`299302867_melody_stem_AUDITION302.ogg`](_study/audio/299302867_melody_stem_AUDITION302.ogg) | 61.20s | 890 KB |
| `stem_bass` | `299229076` | [`299229076_bass_stemAUDITION30.ogg`](_study/audio/299229076_bass_stemAUDITION30.ogg) | 61.20s | 615 KB |
| `stem_instruments` | `299304748` | [`299304748_instruments_stemAUDITION305.ogg`](_study/audio/299304748_instruments_stemAUDITION305.ogg) | 61.20s | 618 KB |

### Per-Frame Stem Mix Formula (`AudioManager.update`)

- **Initial fade-in:** `_stemEnv.gain` tweens `0 -> 1` over **`2.0s`** (`stemFadeIn`, `power1.inOut`).
- **Wall-clock band cross-fade (scroll-speed independent):**
  ```js
  const alpha = 1 - Math.exp(-dt / Math.max(0.001, stemFadeDur)); // stemFadeDur = 1.2s
  stem.level += ((targets[stem.name] || 0) - stem.level) * alpha;
  stem.slot.volume = stem.level * stemVolume * masterVolume * stemEnv.gain;
  ```
- **Gap rule:** If scroll progress `p` falls in any gap between defined bands, `_targetsAt(p)` holds `_lastTargets`.

| Band | Progress `p` | Melody | Bass | Instruments |
| :--- | :---: | :---: | :---: | :---: |
| `satellite` | `0.00 – 0.01` | `0.0` | `0.6` | `1.0` |
| `Chip` | `0.01 – 0.14` | `0.8` | `0.6` | `1.0` |
| `Diamondmap` | `0.14 – 0.28` | `0.6` | `0.0` | `1.0` |
| `datacenter` | `0.28 – 0.54` | `0.8` | `0.0` | `0.2` |
| `Quantum` | `0.54 – 0.62` | `1.0` | `1.0` | `1.0` |
| `UIcards` | `0.62 – 0.71` | `0.5` | `0.8` | `1.0` |
| `Scenecar` | `0.71 – 0.85` | `0.2` | `0.0` | `0.4` |
| `Ending` | `0.85 – 0.97` | `0.2` | `0.0` | `0.2` |
| `vertexlogo` | `0.97 – 1.00` | `0.0` | `0.0` | `0.0` |

---

## 3. Rules for Text-Appearance Audios (6 SFX Files)

Four distinct trigger patterns tie SFX directly to text reveals:

| Audio File | Dur / Vol | Slot Mode | Trigger Script & Entity | Exact Start, Stop & Re-Arm Rules |
| :--- | :---: | :--- | :--- | :--- |
| [`299492189_Scrambletext.ogg`](_study/audio/299492189_Scrambletext.ogg) | `1.32s` / `0.8` | one-shot, `overlap: false` | [`062_textSatellite.js`](_study/scripts/062_textSatellite.js) (`text satellite`) | **Hero scramble:** Emits `audio:scramble` on `experienceStart` (`p = 0`) when the `1.5s` scramble begins. Emits `audio:scrambleStop` (`0.12s` fade) when `elapsed >= 1.5s`, on resize, or on `experience:restart`. |
| [`299492189_Scrambletext.ogg`](_study/audio/299492189_Scrambletext.ogg) | `1.32s` / `0.8` | one-shot, `overlap: false` | [`033_diamondLabel.js`](_study/scripts/033_diamondLabel.js) (`PRIMARY NODE`) & [`039_sceneText.js`](_study/scripts/039_sceneText.js) (`Urban Systems`) | **Windowed scramble:** Active inside `p in [0.11, 0.18]` (`diamondLabel`) or `p in [0.20, 0.23]` (`sceneText`). Entering the window emits `audio:scramble` and decodes glyphs (`scrambleSpeed: 0.6`); leaving in **either direction** clears text, re-arms, and emits `audio:scrambleStop` (`0.12s` fade). |
| [`299456165_computecore2.ogg`](_study/audio/299456165_computecore2.ogg) | `5.73s` / `0.2` | one-shot, `overlap: true` | [`053_textdatacenter.js`](_study/scripts/053_textdatacenter.js) (`// Compute_Core`, `20 chars/s`) | **Typewriter reveal:** Fires `audio:computeCore` when `p >= 0.275` (`triggerProgress - fadeIn`). Re-arms below `0.270` (`-0.005` hysteresis). Emits `audio:computeCoreStop` (`0.12s` fade) if `p > 0.38` or `p < 0.275`. |
| [`299456357_textrack.ogg`](_study/audio/299456357_textrack.ogg) | `2.46s` / `0.5` | one-shot, `overlap: true` | [`049_hudText.js`](_study/scripts/049_hudText.js) (`Racktxt`, `60 chars/s`) | **HUD typewriter:** Fires `audio:textRack` when `p >= 0.43` (`startProgress 0.44 - fade 0.01`). Re-arms below `0.425` (`-0.005` hysteresis). Emits `audio:textRackStop` (`0.12s` fade) if `p > 0.48` or `p < 0.43`. |
| [`299456592_textchip2.ogg`](_study/audio/299456592_textchip2.ogg) | `6.60s` / `0.5` | one-shot, `overlap: true` | [`049_hudText.js`](_study/scripts/049_hudText.js) (`Chiptxt`, `60 chars/s`, table mode) | **HUD typewriter:** Fires `audio:textChip` when `p >= 0.494` (`startProgress 0.50 - fade 0.006`). Re-arms below `0.489` (`-0.005` hysteresis). Emits `audio:textChipStop` (`0.12s` fade) if `p > 0.525` or `p < 0.494`. |
| [`299493082_intelligent.ogg`](_study/audio/299493082_intelligent.ogg) | `0.80s` / `0.5` | one-shot, `overlap: false` | [`091_intelligenceLayer.js`](_study/scripts/091_intelligenceLayer.js) (`INTELLIGENCE / LAYER`) | **Opacity-threshold rule (with `_sfxPrime`):** Primes `_sfxOn` on `enable` to prevent false triggers. Fires `audio:intelligentlayer` when shader opacity crosses **`>= 0.5`** (around `p = 0.61`, `fade = 0.015`). Emits `audio:intelligentlayerStop` when opacity drops **`<= 0.001`** or on `disable`. |
| [`299520427_AICHIP.ogg`](_study/audio/299520427_AICHIP.ogg) | `1.76s` / `0.1` | **loop**, `overlap: false` | [`034_satelliteLabel.js`](_study/scripts/034_satelliteLabel.js) (`AI CHIP` hotspot, `p ≈ 0.06`) | **Hover loop:** `mouseenter` emits `audio:satelliteAichip` (fades `0 -> 0.1` over `0.12s`). `mouseleave`, disable, or destroy emits `audio:satelliteAichipStop` (fades `-> 0` over **`0.5s`**, `satelliteAichipFadeOut`). |

---

## 4. Rules for Transition, Visual Event & Button Audios (6 SFX Files)

| Audio File | Dur / Vol | Slot Mode | Trigger Script & Entity | Exact Transition / Event Rules |
| :--- | :---: | :--- | :--- | :--- |
| [`299306216_BTNclick2.ogg`](_study/audio/299306216_BTNclick2.ogg) | `0.25s` / `1.0` | one-shot, `overlap: true` | [`006_audioManager.js`](_study/scripts/006_audioManager.js) & [`097_endingCredits.js`](_study/scripts/097_endingCredits.js) | Fires once on initial CTA click (`experienceStart`) and on Replay click (`audio:ctaSfx`). |
| [`299313827_diamond2.ogg`](_study/audio/299313827_diamond2.ogg) | `1.70s` / `0.4` | one-shot, `overlap: true` | [`060_ringPulse.js`](_study/scripts/060_ringPulse.js) (`diamondPulse`) | Fires `audio:ringPulse` when `p >= 0.14` (entering `sceneDiamondMap` as the `2.3s` radial wave launches). Re-arms below `0.135` (`-0.005` hysteresis). |
| [`299314557_map.ogg`](_study/audio/299314557_map.ogg) | `4.49s` / `1.0` | one-shot, `overlap: true` | [`020_diamondMover.js`](_study/scripts/020_diamondMover.js) (`DiamondV4`) | Diamond moves/shrinks over `p in [0.16, 0.20]`. Fires `audio:diamondEnd` on arrival (`p >= 0.20`). Re-arms below `0.195` (`-0.005` hysteresis). |
| [`299338751_rack.ogg`](_study/audio/299338751_rack.ogg) | `0.79s` / `0.4` | one-shot, `overlap: true` | [`022_scrollAppear.js`](_study/scripts/022_scrollAppear.js) (`ComputeTrayJOINED`) | Fires `audio:rackAppear` when `p >= 0.40` (start of rack fly-in `[0.40, 0.44]`). Re-arms below `0.395` (`-0.005` hysteresis). |
| [`299484005_quantum5.ogg`](_study/audio/299484005_quantum5.ogg) | `6.19s` / `1.0` | **loop + scroll-pitch**, `overlap: false` | [`102_cubesTransition.js`](_study/scripts/102_cubesTransition.js) (`TransitionQuantum`) | **Scroll-driven loop + pitch bend:** Wave runs `p in [0.54, 0.57]`, with `sfxEndProgress = 0.60` extending playback to `p = 0.60`. Uses `_sfxPrime` on state change. Fades in over `0.12s`, fades out over **`0.5s`**. Scroll velocity `abs(dp)/dt` bends playback pitch from `1.0x` up to **`4.0x`** (`quantumScrollPitch = 4`, full speed at `0.5 progress/s`, smoothed with `tau = 0.1s`). *(Other `cubesTransition` entities `TransitionSatellite` and `TransitionMap` leave `appearSfxEvent: ""`.)* |
| [`299500275_UIscreen.ogg`](_study/audio/299500275_UIscreen.ogg) | `0.93s` / `0.4` | one-shot, `overlap: false` | [`072_matrixGrid.js`](_study/scripts/072_matrixGrid.js) (`matrixscreengrid`) | **Bidirectional crossing trigger:** Fires `audio:matrixgrid` when scrolling **either forward or backward** across `p = 0.71` (`(prev < 0.71 && p >= 0.71) \|\| (prev > 0.71 && p <= 0.71)`), starting a `2.0s` shader veil burst (`fadeIn: 0.107`, `fadeOut: 0.72`). Emits `audio:matrixgridStop` when the `2.0s` animation ends, on disable, or on restart. |

### Shared Trigger Design Rules

- **Hysteresis (`-0.005`, ~160 px):** One-shot scroll triggers (`ringPulse`, `diamondMover`, `scrollAppear`, `hudText`, `textdatacenter`) require scrolling back `0.005` past the threshold before re-arming, preventing wheel-jitter double-fires.
- **Prime Guard (`_sfxPrime`):** Continuous state triggers (`cubesTransition`, `intelligenceLayer`) prime their initial boolean on the first frame after `enable`, so jumping/re-enabling never fires a spurious entrance SFX.
- **Bidirectional vs. One-Way:** Only `matrixGrid` fires on both forward and backward crossing; all other transition SFX fire on forward entry or while inside an active progress window.

---

## 5. Font Inventory & Typography Rules

Only **two font families** are used across the entire site (beyond PlayCanvas's `Helvetica, arial, sans-serif` fallback in [`styles.css`](styles.css)):

### A. Display & Brand Sans — `General Sans` (Fontshare)
- **Webfont CSS:** [`_ext/api.fontshare.com/v2/css__ca4fb458.css`](_ext/api.fontshare.com/v2/css__ca4fb458.css) (`200–700`) and [`css__d6764829.css`](_ext/api.fontshare.com/v2/css__d6764829.css) (`400–700`), backed by 18 `.woff2`/`.woff`/`.ttf` files under `_ext/cdn.fontshare.com/wf/`.
- **PlayCanvas MSDF Atlases (6 `.png` assets under `files/assets/`):** `GeneralSans-Extralight` (`297590900`), `Light` (`297590897`), `Regular` (`297590901`), `Medium` (`297590896`), `Semibold` (`297590898`), `Bold` (`297590899`).
- **Usage:**
  - Brand logo override ([`kdmirah-brand.css`](kdmirah-brand.css)): weight `500`, `letter-spacing: -0.06em`.
  - Hero satellite headline ([`062_textSatellite.js`](_study/scripts/062_textSatellite.js)): baked to `1.5x` supersampled Canvas2D WebGL texture, synced with `1.5s` scramble.
  - Section titles (`PRIMARY NODE`, `URBAN SYSTEMS`, `// COMPUTE_CORE`): weight **`700`**, uppercase, `48–64px` desktop (`26–38px` mobile), tight line-height `0.9–1.4`.
  - 3D UI cards & `INTELLIGENCE / LAYER` ([`070_CardDesign.js`](_study/scripts/070_CardDesign.js), [`091_intelligenceLayer.js`](_study/scripts/091_intelligenceLayer.js)): weight `700`, `1.5x` supersampled Canvas2D texture + Gaussian blur fade shader (`fadeBlur: 8`).
  - Car center fade & ending credits ([`073_textCenterFade.js`](_study/scripts/073_textCenterFade.js), [`097_endingCredits.js`](_study/scripts/097_endingCredits.js), [`101_textblur.js`](_study/scripts/101_textblur.js)).

### B. Technical / HUD / Telemetry Mono — `JetBrains Mono` (Google Fonts)
- **Webfont CSS:** 4 Google Fonts CSS subsets under `_ext/fonts.googleapis.com/` (`css2__667fca24.css` `500`; `css2__7173a11b.css` `400, 700`; `css2__826bf396.css` `400, 700, 800`; `css2__a2a59586.css` `300, 400, 800`), backed by 18 `.woff2` unicode-range files under `_ext/fonts.gstatic.com/s/jetbrainsmono/v24/`.
- **Usage:**
  - Loading screen counter & CTA button ([`__loading__.js`](__loading__.js)): weight `500`.
  - Cursor hints (`SCROLL TO BEGIN ↓`, `DRAG TO ROTATE` in [`007_cursorManager.js`](_study/scripts/007_cursorManager.js)): weights `300/400/800`.
  - Satellite hotspot (`AI CHIP` weight `800` `22px` / `AUTONOMOUS INFERENCE CORE` weight `400` `16px` in [`034_satelliteLabel.js`](_study/scripts/034_satelliteLabel.js)).
  - All body copy, bullet lists, and HUD spec tables ([`033_diamondLabel.js`](_study/scripts/033_diamondLabel.js), [`039_sceneText.js`](_study/scripts/039_sceneText.js), [`048_worldText.js`](_study/scripts/048_worldText.js), [`049_hudText.js`](_study/scripts/049_hudText.js), [`053_textdatacenter.js`](_study/scripts/053_textdatacenter.js)): consistently **`14px` desktop (`10–12px` mobile), weight `400`, `uppercase: true`, `line-height: 1.6–1.7`, `letter-spacing: 0.02em`**.
  - Ending email & Replay button ([`097_endingCredits.js`](_study/scripts/097_endingCredits.js)): weight `400`.
