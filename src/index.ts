import type { Coordinates } from "./types";
import {
  formatTemperature,
  getHourlyForecast,
  getWeather,
  getWeatherDescription,
  getWeatherEmoji,
} from "./weather";

const cities: Record<string, Coordinates> = {
  berlin: { lat: 52.52, lon: 13.41 },
  paris: { lat: 48.85, lon: 2.35 },
  london: { lat: 51.51, lon: -0.13 },
  newyork: { lat: 40.71, lon: -74.01 },
};

function formatForecastTime(value: string): string {
  return new Intl.DateTimeFormat("en", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

export async function displayWeather(cityName: string, coords: Coordinates): Promise<void> {
  const weather = await getWeather(coords);

  if (!weather.success) {
    console.error(`Could not load weather for ${cityName}: ${weather.error}`);
    return;
  }

  const current = weather.data.current_weather;
  const description = getWeatherDescription(current.weathercode);
  const emoji = getWeatherEmoji(current.weathercode);
  const forecast = await getHourlyForecast(coords, 6);

  console.log(`Weather in ${cityName}:`);
  console.log(`  Temperature: ${formatTemperature(current.temperature, "celsius")}`);
  console.log(`  Condition: ${description} ${emoji}`);
  console.log(`  Wind: ${current.windspeed.toFixed(1)} km/h`);
  console.log("");
  console.log("Hourly Forecast (next 6 hours):");

  for (const hour of forecast) {
    console.log(
      `  ${formatForecastTime(hour.time)} - ${formatTemperature(hour.temperature, "celsius")}, ${hour.humidity}% humidity, ${hour.windSpeed.toFixed(1)} km/h wind`,
    );
  }

  console.log("");
}

export async function compareWeather(cityA: string, cityB: string): Promise<void> {
  const coordsA = cities[cityA.toLowerCase()];
  const coordsB = cities[cityB.toLowerCase()];

  if (!coordsA || !coordsB) {
    console.error("Both cities must be defined in the cities list.");
    return;
  }

  const [weatherA, weatherB] = await Promise.all([getWeather(coordsA), getWeather(coordsB)]);

  console.log(`Comparing ${cityA} and ${cityB}:`);

  if (!weatherA.success) {
    console.error(`  Could not load ${cityA}: ${weatherA.error}`);
    return;
  }

  if (!weatherB.success) {
    console.error(`  Could not load ${cityB}: ${weatherB.error}`);
    return;
  }

  const tempA = weatherA.data.current_weather.temperature;
  const tempB = weatherB.data.current_weather.temperature;
  const diff = Math.abs(tempA - tempB);
  const warmerCity = tempA > tempB ? cityA : cityB;

  console.log(
    `  ${cityA}: ${formatTemperature(tempA, "celsius")} (${getWeatherDescription(weatherA.data.current_weather.weathercode)})`,
  );
  console.log(
    `  ${cityB}: ${formatTemperature(tempB, "celsius")} (${getWeatherDescription(weatherB.data.current_weather.weathercode)})`,
  );
  console.log(`  ${warmerCity} is ${formatTemperature(diff, "celsius")} warmer`);
}

async function main(): Promise<void> {
  await displayWeather("Berlin", cities.berlin);
  await compareWeather("Berlin", "Paris");
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown application error";
  console.error(message);
});
