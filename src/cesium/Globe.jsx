import { useEffect, useRef } from "react";
import * as Cesium from "cesium";
import "cesium/Build/Cesium/Widgets/widgets.css";
import { scrollState } from "../scrollState.js";
import { SAT_DEFS, addSatellite } from "./satellites.js";
import { bridge } from "../ui/bridge.js";

/*
 * CesiumJS globe — the entire 3D scene for the main Halcyon experience.
 * Replaces the old Three.js canvas.
 *
 * Camera path: scroll progress 0..1 drives altitude from ~1 500 km (orbit view)
 * down to ~800 m (city level over Kuala Lumpur), with pitch easing from
 * overhead to a 40° approach angle.
 *
 * To use real Bing / Cesium satellite imagery, set your Cesium ion access token:
 *   VITE_CESIUM_ION_TOKEN=your_token_here   in a .env file
 * Without a token the globe falls back to Natural Earth II (built into Cesium).
 */

const KL = { lon: 101.687, lat: 3.139 }; // Kuala Lumpur

/** Camera pose for a given scroll progress 0..1 */
function cameraForProgress(p) {
  // Altitude: 1 500 km → 800 m with an aggressive ease-out so the final
  // city approach feels slow and deliberate.
  const alt = 1_500_000 * Math.pow(1 - p, 2.4) + 800;

  // Pitch: -80° (nearly overhead at orbit) → -35° (angled city approach)
  const pitch = Cesium.Math.lerp(
    Cesium.Math.toRadians(-80),
    Cesium.Math.toRadians(-35),
    Math.min(p * 1.4, 1)
  );

  // Heading: gentle drift so it feels like we're flying in
  const heading = p * 0.6;

  // Start view centre slightly north to frame the whole Peninsula, converge to KL
  const lat = Cesium.Math.lerp(8.0, KL.lat, Math.min(p * 1.6, 1));
  const lon = Cesium.Math.lerp(104.0, KL.lon, Math.min(p * 1.6, 1));

  return { lon, lat, alt, pitch, heading };
}

/** Format helpers for the HUD telemetry */
const fmtAlt = (m) => {
  const km = m / 1000;
  return km >= 10 ? `${Math.round(km)}` : km.toFixed(1);
};
const fmtLat = (d) => `${Math.abs(d).toFixed(3).padStart(6, "0")}° ${d >= 0 ? "N" : "S"}`;
const fmtLon = (d) => `${Math.abs(d).toFixed(3).padStart(7, "0")}° ${d >= 0 ? "E" : "W"}`;

export default function Globe() {
  const containerRef = useRef(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // --- Cesium ion token (optional — improves imagery dramatically) ---
    const token = import.meta.env.VITE_CESIUM_ION_TOKEN;
    if (token) Cesium.Ion.defaultAccessToken = token;

    // --- Imagery: Cesium ion if token present, else built-in Natural Earth II ---
    let baseLayer;
    if (token) {
      baseLayer = Cesium.ImageryLayer.fromWorldImagery({
        style: Cesium.IonWorldImageryStyle.AERIAL_WITH_LABELS,
      });
    } else {
      baseLayer = new Cesium.ImageryLayer(
        new Cesium.TileMapServiceImageryProvider({
          url: Cesium.buildModuleUrl("Assets/Textures/NaturalEarthII"),
        })
      );
    }

    // --- Create Viewer (all UI chrome disabled) ---
    const viewer = new Cesium.Viewer(container, {
      animation:            false,
      baseLayerPicker:      false,
      fullscreenButton:     false,
      geocoder:             false,
      homeButton:           false,
      infoBox:              false,
      sceneModePicker:      false,
      selectionIndicator:   false,
      timeline:             false,
      navigationHelpButton: false,
      projectionPicker:     false,
      creditContainer:      document.createElement("div"), // hide credits
      baseLayer,
    });

    // --- Scene settings ---
    const { scene } = viewer;
    scene.globe.enableLighting    = true;      // day/night terminator
    scene.globe.showGroundAtmosphere = true;
    scene.skyAtmosphere.show      = true;
    scene.skyBox.show             = true;      // Cesium's built-in star box
    scene.fog.enabled             = true;
    scene.fog.density             = 0.0002;
    scene.globe.depthTestAgainstTerrain = false;

    // Deep space background colour matching Halcyon palette
    scene.backgroundColor = Cesium.Color.fromCssColorString("#050716");

    // --- Initial camera ---
    const { lon, lat, alt, pitch, heading } = cameraForProgress(0);
    viewer.camera.setView({
      destination: Cesium.Cartesian3.fromDegrees(lon, lat, alt),
      orientation: { heading, pitch, roll: 0 },
    });

    // --- Disable mouse/touch interaction (scroll drives everything) ---
    scene.screenSpaceCameraController.enableRotate    = false;
    scene.screenSpaceCameraController.enableTranslate = false;
    scene.screenSpaceCameraController.enableZoom      = false;
    scene.screenSpaceCameraController.enableTilt      = false;
    scene.screenSpaceCameraController.enableLook      = false;

    // --- NASA satellites ---
    const startMs = Date.now();
    const getElapsed = () => (Date.now() - startMs) / 1000;

    // Satellites & beams are shown only while in orbit/approach phase
    const satEntities = SAT_DEFS.map((def) => addSatellite(viewer, def, getElapsed));

    // --- Per-frame: drive camera from scroll state + update HUD ---
    let lastAlt = "";
    const preRenderListener = scene.preRender.addEventListener(() => {
      const p = scrollState.progress;

      // Camera pose
      const cam = cameraForProgress(p);
      viewer.camera.setView({
        destination: Cesium.Cartesian3.fromDegrees(cam.lon, cam.lat, cam.alt),
        orientation: { heading: cam.heading, pitch: cam.pitch, roll: 0 },
      });

      // Show satellites only in the high-altitude phase (p < 0.6)
      const satVis = p < 0.5 ? 1 : Math.max(0, 1 - (p - 0.5) / 0.1);
      const showSats = satVis > 0.01;
      satEntities.forEach((e) => {
        if (e) e.show = showSats;
      });
      // Beams follow satellite visibility
      SAT_DEFS.forEach(({ key }) => {
        const beam = viewer.entities.getById(`${key}-beam`);
        if (beam) beam.show = showSats;
      });

      // HUD telemetry — direct DOM writes so React doesn't re-render at 60 fps
      const cart = Cesium.Cartographic.fromCartesian(viewer.camera.position);
      const altM = cart.height;
      const latD = Cesium.Math.toDegrees(cart.latitude);
      const lonD = Cesium.Math.toDegrees(cart.longitude);

      const altTxt = fmtAlt(altM);
      if (altTxt !== lastAlt) {
        lastAlt = altTxt;
        const el = document.getElementById("hud-alt");
        if (el) el.textContent = altTxt;
      }
      const latEl = document.getElementById("hud-lat");
      const lonEl = document.getElementById("hud-lon");
      if (latEl) latEl.textContent = fmtLat(latD);
      if (lonEl) lonEl.textContent = fmtLon(lonD);

      // Expose altitude to main.js via bridge for the audio filter
      bridge.actions.cesiumAlt = altM;
    });

    // --- Expose viewer so main.js can reference it via bridge ---
    bridge.cesiumViewer = viewer;

    return () => {
      preRenderListener();
      viewer.destroy();
      bridge.cesiumViewer = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 0,
        background: "#050716",
      }}
    />
  );
}
