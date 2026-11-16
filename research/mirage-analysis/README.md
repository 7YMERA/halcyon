# mirage-miii analysis

Playwright deep-scan of https://mirage-miii.vercel.app/ — the design reference for Halcyon.

## What's here

| File | Contents |
|---|---|
| `scan.js` | Full Playwright scan script — captures DOM, fonts, colours, PlayCanvas scene graph, screenshots, coverage |
| `analyze.js` | Analysis helper |
| `tour.js` / `tour2.js` | Scroll tour scripts |
| `scan/report.json` | Full report: PlayCanvas version, assets, scripts, entity count, perf, coverage |
| `scan/scene-graph.txt` | Complete PlayCanvas entity hierarchy (142 entities, all scripts named) |
| `scan/dom-tree.txt` | HTML DOM tree |
| `scan/resources.json` | All 120 network requests with sizes |
| `scan/screens/` | 14 scroll screenshots |
| `scan/tour/` | 18 tour screenshots |

## Key findings (see STUDY.md in repo root for full analysis)

- **Engine:** PlayCanvas 2.23.3 (not Three.js)
- **Scroll:** 24,000 px total, drives 14 camera keyframes
- **Assets:** 353 total — 12 GLBs, 17 audio files, 36 textures
- **Effects:** HaloSatellite, DataScan, Plexus, RingPulse, Spacecloud, ChromaticTransition, Bloom

## Re-running the scan

```bash
npm install
node scan.js       # full scan (~30s, saves to scan/)
node tour.js       # scroll tour screenshots
```

Requires Node 18+ and a display (or Xvfb on Linux).
