# 7YMERA site icons

One family of four, modelled and rendered in Blender. halcyon has its own script, `tools/blender/icon-bird.py`; the other three come from `tools/blender/icons.py`.

<picture><source media="(prefers-color-scheme: light)" srcset="halcyon-logo-dark.png" /><img src="halcyon-logo.png" width="520" alt="halcyon logo" /></picture>

`halcyon-logo.png` is for dark backgrounds, `halcyon-logo-dark.png` for light ones.

| Site | Icon | What it is |
| --- | :---: | --- |
| **halcyon** | <img src="halcyon-180.png" width="90" alt="halcyon icon" /> | The kingfisher in full flight across the h. Below 100 pixels the h goes and only she stays |
| **Mind the Train** | <img src="mindthetrain-180.png" width="90" alt="Mind the Train icon" /> | The lab's own Blender train, nose first. No operator's livery or logo |
| **KakiLima** | <img src="kakilima-180.png" width="90" alt="KakiLima icon" /> | A shophouse with its five-foot way, the covered walkway the name comes from |
| **7YMERA portfolio** | <img src="7ymera-180.png" width="90" alt="7YMERA icon" /> | The `\7` mark, solid and thick, over the planet |

Files for each: `-1024`, `-512`, `-180` (full square, for Apple touch icons and app icons, which round their own corners), and `-64`, `-32` (corners already rounded, for browser tabs).

To make halcyon again: `node tools/blender/bird-export.mjs`, then `python3 tools/blender/icon-bird.py <bird.json> <font.ttf> icon|small|logo <out.png> <size> <samples>` for each picture, then `python3 tools/blender/icon-halcyon.py icon.png small.png logo.png`.

To make another: `python3 tools/blender/icons.py kakilima out.png 1024 48`, then `python3 tools/blender/icon-sizes.py out.png kakilima`. Both need Blender's Python module, `bpy`, and Pillow.
