# WeatherSphere

A responsive weather dashboard built with Next.js, TypeScript, and Open-Meteo. No API key or environment variables are required for the starter version.

## Features
- Current conditions, hourly outlook, and 7-day forecast
- Worldwide city search using Open-Meteo Geocoding
- Optional browser geolocation
- Celsius/Fahrenheit toggle
- Saved favorite locations in local browser storage
- Responsive dark interface
- Loading and error states
- Weather provider attribution

## Requirements
- Node.js 20.9 or newer
- npm
- Internet connection

## Run locally (Windows)
1. Extract the ZIP.
2. Open the extracted `weathersphere` folder in VS Code.
3. Open Terminal > New Terminal.
4. Run:

   ```bash
   npm install
   npm run dev
   ```

5. Open http://localhost:3000

## Deploy to Vercel
1. Create a GitHub repository and upload the project files.
2. Sign in to Vercel and import that repository.
3. Keep the framework preset as Next.js.
4. Click Deploy. No environment variables are required.

## Weather data and limitations
Weather data is provided by [Open-Meteo](https://open-meteo.com/). Forecast values are model-based estimates and may differ from nearby station observations. This project displays the provider's current model data; it does not guarantee ground-truth observations at every coordinate. Open-Meteo's free service has usage and licensing conditions; review its current terms before commercial use.

## Notes
- Geolocation requires permission and works on localhost or a secure HTTPS deployment.
- Favorites are saved only in the current browser.
- The initial location is Lucknow, India; visitors can search any supported location.
- The displayed “Last fetched” time is when this browser received the response, not the time the weather model was last updated.
