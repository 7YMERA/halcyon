import * as Cesium from "cesium";

/*
 * Three NASA Earth-observing satellites, simplified to circular orbits.
 * Real parameters (altitude, inclination, period) so they look authentic,
 * but simplified to ECI-like frame — good enough for a visual showcase.
 *
 * GPM  — Global Precipitation Measurement  — 407 km, 65° inclination
 * TRMM — Tropical Rainfall Measuring Mission — 402 km, 35° inclination
 * AIM  — Aeronomy of Ice in the Mesosphere — 550 km, 97° inclination
 */

const EARTH_R = 6371000; // metres

export const SAT_DEFS = [
  {
    key:        "gpm",
    url:        "models/gpm.glb",
    altKm:      407,
    inclDeg:    65,
    raanDeg:    20,       // right ascension of ascending node — spreads the planes
    periodSec:  92 * 60,
    phase:      0,        // initial true anomaly offset (radians)
    scale:      800000,   // model scale — large so it's visible from orbit
    city:       [101.687, 3.139],   // signal beam target: Kuala Lumpur
    gold:       true,
  },
  {
    key:        "trmm",
    url:        "models/trmm.glb",
    altKm:      402,
    inclDeg:    35,
    raanDeg:    120,
    periodSec:  92 * 60,
    phase:      1.0,
    scale:      700000,
    city:       [116.407, 5.98],    // Kota Kinabalu
    gold:       true,
  },
  {
    key:        "aim",
    url:        "models/aim.glb",
    altKm:      550,
    inclDeg:    97,
    raanDeg:    240,
    periodSec:  96 * 60,
    phase:      2.1,
    scale:      600000,
    city:       [-0.128, 51.507],   // London
    gold:       false,
  },
];

/**
 * Compute the Cartesian3 position of a satellite at elapsed seconds t.
 * Uses a simplified circular orbit in an ECI-like frame (ignores Earth rotation
 * — good enough for a visual with no CZML/SGP4 requirement).
 */
export function orbitalPosition(def, t) {
  const r = EARTH_R + def.altKm * 1000;
  const incl = Cesium.Math.toRadians(def.inclDeg);
  const raan = Cesium.Math.toRadians(def.raanDeg);
  const n    = (2 * Math.PI) / def.periodSec; // mean motion rad/s
  const nu   = def.phase + n * t;             // true anomaly

  // Position in orbital plane (perifocal frame)
  const xPeri = r * Math.cos(nu);
  const yPeri = r * Math.sin(nu);

  // Rotate by RAAN around Z, then by inclination around X
  const cosR = Math.cos(raan), sinR = Math.sin(raan);
  const cosI = Math.cos(incl), sinI = Math.sin(incl);

  return new Cesium.Cartesian3(
    xPeri * cosR - yPeri * cosI * sinR,
    xPeri * sinR + yPeri * cosI * cosR,
    yPeri * sinI
  );
}

/**
 * Load a satellite GLB into the Cesium viewer as an entity with a CallbackProperty
 * for orbital animation. Returns the entity so the caller can track it.
 */
export function addSatellite(viewer, def, getElapsed) {
  const colorCyan = Cesium.Color.fromCssColorString("#59f0ff");
  const colorGold = Cesium.Color.fromCssColorString("#ffc933");
  const color = def.gold ? colorGold : colorCyan;

  const entity = viewer.entities.add({
    id:   def.key,
    name: def.key.toUpperCase(),
    position: new Cesium.CallbackProperty((_, result) => {
      return orbitalPosition(def, getElapsed());
    }, false),
    model: {
      uri:              `${import.meta.env.BASE_URL}${def.url}`,
      minimumPixelSize: 48,
      maximumScale:     def.scale,
      color,
      colorBlendMode:   Cesium.ColorBlendMode.MIX,
      colorBlendAmount: 0.4,
      silhouetteColor:  color,
      silhouetteSize:   2.0,
    },
  });

  // Signal beam: a glowing polyline from satellite down to its target city
  const groundPos = Cesium.Cartesian3.fromDegrees(def.city[0], def.city[1], 0);
  viewer.entities.add({
    id: `${def.key}-beam`,
    polyline: {
      positions: new Cesium.CallbackProperty((_, result) => [
        orbitalPosition(def, getElapsed()),
        groundPos,
      ], false),
      width: 1.5,
      material: new Cesium.PolylineGlowMaterialProperty({
        glowPower: 0.15,
        taperPower: 0.9,
        color: def.gold ? colorGold.withAlpha(0.5) : colorCyan.withAlpha(0.5),
      }),
      arcType: Cesium.ArcType.NONE,
    },
  });

  return entity;
}
