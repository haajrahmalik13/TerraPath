# TerraPath

TerraPath is a local-first climate intelligence prototype for a fictional Alderwick district. It connects low-cost ESP32 measurements to transparent graph routing and a budget-constrained green-infrastructure planner. The goal is to show how heat exposure and modeled flood barriers can change access to homes, transit and school without overstating what a tabletop prototype can prove.

## Problem and solution

Heat and stormwater can make walking and cycling corridors less comfortable or unavailable. TerraPath senses temperature and target displacement, maps those readings to modeled streets, compares unrestricted and climate-adjusted Dijkstra routes, and evaluates Shade and Drain projects against a municipal budget. Regional Oakville weather is shown separately as context; it is never treated as a street measurement or flood prediction.

## Technology and architecture

- React, TypeScript and Vite, with no backend or API key.
- SVG City Explorer is the reliable default; Three.js/React Three Fiber is an optional 3D exploration view.
- Recharts and Lucide provide charts and controls.
- Web Serial parses newline-delimited JSON from the ESP32 at 115200 baud.
- `src/algorithms/sensing.ts` smooths channels, calibrates distance and enforces the three-second stale state.
- `src/algorithms/routing.ts` runs Dijkstra on the six-edge graph.
- `src/algorithms/optimizer.ts` enumerates affordable investment subsets without mutating live readings.
- `src/climate/weather.ts` uses Open-Meteo with timeout, cache and offline fallback; `heatwave.ts` derives humidex and a clearly non-official screening result.

## Hardware

ESP32-S3, BMP280/BME280-family environmental sensor, VL53L0X distance sensor, breadboard, 3.3 V wiring and a USB data cable. The exact sketch is [firmware/ClimaPath/ClimaPath.ino](firmware/ClimaPath/ClimaPath.ino) and connection notes are in [firmware/README.md](firmware/README.md).

## Install and run

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173/` in desktop Chrome for the Overview page. Use `#live-lab`, `#city-explorer`, `#investment-planner` or `#evidence` for the other workspaces. The generator and simulated controls work without hardware or internet. Weather falls back to cached/unavailable state when offline.

## Guided demonstration

1. From Overview, open City Explorer; SVG is the default. Use the 2D/3D toggle if desired.
2. In Guided demo, choose **Normal** to show all modeled streets open.
3. Choose **Extreme** to apply simulated 38 °C heat on A–B and 80 mm modeled rise on B–T.
4. Choose **Reroute** and point out the Dijkstra route and explanation.
5. Choose **Invest** to apply the optimizer's Shade project, then **Restore** for Shade + Drain.
6. Open Investment Planner and move the budget slider to see the exact subset recomputed against the shared scenario state.
7. Open Live Lab to use the test generator, connect USB, calibrate, record, replay or export JSON.
8. Use **Reset demo** to return to manual controls.

All scenario values are labeled SIMULATED or MODELED. LIVE and RECORDED labels only appear for actual accepted serial packets or saved logs.

## Scientific assumptions and limitations

The graph is fictional: A–B, B–T, A–C, C–T, B–S and C–S. Heat cost is `length × (1 + 0.15 × max(0, °C − 30))`; streets at or above 50 mm modeled rise are closed for demonstration. Shade and drainage effects are hypothetical model effects. Distance is target displacement, not hydrological forecasting. Weather is regional Oakville context. This prototype does not provide certified safe routes, official heat warnings, measured emissions savings, health outcomes or validated intervention benefits. Physical sensor verification is pending unless recorded separately.

## Verification

```bash
cd frontend
npm run build
npm run lint
npm test -- --run
```

Current verification: production build passed, ESLint passed, and 35 unit tests passed. Browser smoke checks cover the default SVG view, optional 3D canvas, camera/layer controls, 2D/3D fallback and page-error absence. Trackpad gestures and ESP32 hardware were not physically tested in this environment.

## Assets

Third-party model credits and licenses are documented in [frontend/public/models/LICENSES.md](frontend/public/models/LICENSES.md). Kenney City Kit Commercial GLBs are vendored locally; roads, nature and infrastructure remain procedural. No remote model URL is required at runtime.
