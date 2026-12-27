# 7YMERA site icons

One family of four, modelled and rendered in Blender by `tools/blender/icons.py`: one bold thing each, seen three quarters on, with the same warm light from the left.

| Site | Icon | What it is |
| --- | :---: | --- |
| **halcyon** | <img src="halcyon-180.png" width="90" alt="halcyon icon" /> | The kingfisher in front of the sunrise |
| **Mind the Train** | <img src="mindthetrain-180.png" width="90" alt="Mind the Train icon" /> | The lab's own Blender train, nose first. No operator's livery or logo |
| **KakiLima** | <img src="kakilima-180.png" width="90" alt="KakiLima icon" /> | A shophouse with its five-foot way, the covered walkway the name comes from |
| **7YMERA portfolio** | <img src="7ymera-180.png" width="90" alt="7YMERA icon" /> | The `\7` mark, solid and thick, over the planet |

Files for each: `-1024`, `-512`, `-180` (full square, for Apple touch icons and app icons, which round their own corners), and `-64`, `-32` (corners already rounded, for browser tabs).

To make one again: `python3 tools/blender/icons.py halcyon out.png 1024 48`, then `python3 tools/blender/icon-sizes.py out.png halcyon`. It needs Blender's Python module, `bpy`, and Pillow.
