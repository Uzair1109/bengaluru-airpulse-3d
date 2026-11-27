# Bengaluru AirPulse 3D

Interactive 3D air quality map of Bengaluru. Matte white 3D buildings sit above flat, colour-coded air quality zones for 50 neighbourhoods. PM2.5 and US AQI are predicted from weather with a Multiple Linear Regression (OLS) model that is fitted live in the browser.

Built with React (Vite), Tailwind CSS, MapLibre GL JS and deck.gl (`@deck.gl/maplibre`). No API keys are needed.

## Run locally

```bash
npm install
npm run dev
```

Open the URL Vite prints (normally `http://localhost:5173/bengaluru-airpulse-3d/`).

Production build and local preview:

```bash
npm run build
npm run preview
```

## Deploy to GitHub Pages

1. Create a GitHub repository named `bengaluru-airpulse-3d` and push this project to its `main` branch.
2. In the repository go to **Settings → Pages** and set **Source** to **GitHub Actions**.
3. Every push to `main` runs `.github/workflows/deploy.yml`, which builds the app and publishes it to
   `https://<your-username>.github.io/bengaluru-airpulse-3d/`.

Manual alternative, using the `gh-pages` branch:

```bash
npm run deploy
```

If you rename the repository, update `base` in `vite.config.js` to match.

## How it works

- **Map**: OpenFreeMap Positron style, locked to Bengaluru with `maxBounds`. A `fill-extrusion` layer on the vector `building` source (min zoom 12.5) draws white 3D blocks.
- **Zones**: deck.gl `ScatterplotLayer` circles with `billboard: false`, drawn under the buildings. Green is AQI 0–50, amber 51–100, red 101+.
- **Data**: Open-Meteo air quality and weather APIs, fetched in batches of 17 coordinates with `past_days=3` and `forecast_days=5`. Responses are cached in `localStorage` (refreshed after 30 minutes). If the network is unavailable, a built-in synthetic Bengaluru dataset loads instead and the header shows "Offline sample data".
- **Model** (`src/utils/regression.js`): for each area, `PM2.5 = β0 + β1·Temperature + β2·Humidity + β3·WindSpeed + β4·Pressure`, fitted on the last 72 hours. Predictors are standardised, the normal equations are solved with Gauss-Jordan elimination, and the coefficients are mapped back to physical units. R², adjusted R², MAE, RMSE, standard errors, t-statistics and residuals are shown in the OLS Model Inspector.
- **AQI from PM2.5**: the model's PM2.5 is converted with the US EPA PM2.5 breakpoint table (pre-2024 revision). "Open-Meteo forecast" mode shows the API's own `us_aqi` instead.
- **Timeline and simulator**: scrub 0 to +72 h. The simulator overrides temperature, humidity and wind speed city-wide and re-runs every area's fitted equation. Values outside the fitted 72 h range are flagged as extrapolated, and predicted PM2.5 is floored at 3 µg/m³.

## Project layout

```
src/
  App.jsx
  components/   MapView, Header, SummaryDrawer, AreaDetail, BottomBar, OlsInspector, Charts
  data/         neighborhoods.js, fallback.js
  hooks/        useAirData.js
  utils/        regression.js, aqi.js, api.js, cache.js, dataset.js, frame.js, time.js
```

Note: MapLibre GL JS v6 needs its worker URL set explicitly under Vite. This is done in `src/components/MapView.jsx`.
