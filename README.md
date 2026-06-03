# TypeScript Weather App

Weather app for Lab 7.07 using TypeScript and the free Open-Meteo API.

## Features

- Typed Open-Meteo API response interfaces
- Generic `fetchJson<T>` helper with typed success/error results
- Weather service functions for current weather and hourly forecasts
- Weather code descriptions, conditions, and emoji
- In-memory weather cache with TTL
- Celsius/Fahrenheit formatting helpers
- Open-Meteo geocoding helpers

## Install

```bash
npm install
```

## Run

```bash
npm run build
npm start
```

For development:

```bash
npm run dev
```

## Sample Output

Actual values vary because the API returns live weather data.

```text
Weather in Berlin:
  Temperature: 15.3°C
  Condition: Partly cloudy ⛅
  Wind: 8.5 km/h

Hourly Forecast (next 6 hours):
  12:00 - 15.3°C, 65% humidity, 5.2 km/h wind
  13:00 - 16.1°C, 62% humidity, 4.8 km/h wind

Comparing Berlin and Paris:
  Berlin: 15.3°C (Partly cloudy)
  Paris: 18.7°C (Clear sky)
  Paris is 3.4°C warmer
```
