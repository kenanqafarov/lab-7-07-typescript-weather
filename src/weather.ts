import { fetchJson } from "./api";
import type {
  ApiResult,
  CacheEntry,
  Coordinates,
  GeocodingResponse,
  GeocodingResult,
  HourlyForecast,
  TemperatureUnit,
  WeatherCondition,
  WeatherResponse,
} from "./types";

const WEATHER_API_URL = "https://api.open-meteo.com/v1/forecast";
const GEOCODING_API_URL = "https://geocoding-api.open-meteo.com/v1/search";

export class WeatherCache {
  private cache: Map<string, CacheEntry<WeatherResponse>> = new Map();

  public constructor(private ttl: number = 5 * 60 * 1000) {}

  public get(key: string): WeatherResponse | null {
    const entry = this.cache.get(key);

    if (!entry) {
      return null;
    }

    if (Date.now() > entry.expiry) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  public set(key: string, data: WeatherResponse): void {
    this.cache.set(key, {
      data,
      expiry: Date.now() + this.ttl,
    });
  }

  public clear(): void {
    this.cache.clear();
  }
}

const weatherCache = new WeatherCache();

function getCacheKey(coords: Coordinates): string {
  return `${coords.lat.toFixed(4)},${coords.lon.toFixed(4)}`;
}

function buildWeatherUrl(coords: Coordinates): string {
  const url = new URL(WEATHER_API_URL);
  url.searchParams.set("latitude", coords.lat.toString());
  url.searchParams.set("longitude", coords.lon.toString());
  url.searchParams.set("current_weather", "true");
  url.searchParams.set("hourly", "temperature_2m,relative_humidity_2m,wind_speed_10m");

  return url.toString();
}

export async function getWeather(coords: Coordinates): Promise<ApiResult<WeatherResponse>> {
  const cacheKey = getCacheKey(coords);
  const cachedWeather = weatherCache.get(cacheKey);

  if (cachedWeather) {
    return {
      success: true,
      data: cachedWeather,
    };
  }

  const result = await fetchJson<WeatherResponse>(buildWeatherUrl(coords));

  if (result.success) {
    weatherCache.set(cacheKey, result.data);
  }

  return result;
}

export async function getCurrentTemperature(coords: Coordinates): Promise<number | null> {
  const result = await getWeather(coords);

  if (!result.success) {
    return null;
  }

  return result.data.current_weather.temperature;
}

export async function getHourlyForecast(coords: Coordinates, hours: number): Promise<HourlyForecast[]> {
  const result = await getWeather(coords);

  if (!result.success) {
    return [];
  }

  const hourly = result.data.hourly;
  const forecastLength = Math.min(
    hours,
    hourly.time.length,
    hourly.temperature_2m.length,
    hourly.relative_humidity_2m.length,
    hourly.wind_speed_10m.length,
  );

  return Array.from({ length: forecastLength }, (_, index) => ({
    time: hourly.time[index],
    temperature: hourly.temperature_2m[index],
    humidity: hourly.relative_humidity_2m[index],
    windSpeed: hourly.wind_speed_10m[index],
  }));
}

export function getWeatherCondition(code: number): WeatherCondition {
  if (code === 0) {
    return "clear";
  }

  if ([1, 2, 3].includes(code)) {
    return "cloudy";
  }

  if ([45, 48].includes(code)) {
    return "fog";
  }

  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) {
    return "rain";
  }

  if ([71, 73, 75].includes(code)) {
    return "snow";
  }

  if (code === 95) {
    return "storm";
  }

  return "cloudy";
}

export function getWeatherDescription(code: number): string {
  const descriptions: Record<number, string> = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    95: "Thunderstorm",
  };

  return descriptions[code] ?? "Unknown weather";
}

export function getWeatherEmoji(code: number): string {
  const condition = getWeatherCondition(code);

  switch (condition) {
    case "clear":
      return "☀️";
    case "cloudy":
      return "⛅";
    case "fog":
      return "🌫️";
    case "rain":
      return "🌧️";
    case "snow":
      return "❄️";
    case "storm":
      return "⛈️";
  }
}

export function convertTemperature(temp: number, to: TemperatureUnit): number {
  if (to === "fahrenheit") {
    return (temp * 9) / 5 + 32;
  }

  return temp;
}

export function formatTemperature(temp: number, unit: TemperatureUnit): string {
  const convertedTemp = convertTemperature(temp, unit);
  const suffix = unit === "fahrenheit" ? "F" : "C";

  return `${convertedTemp.toFixed(1)}°${suffix}`;
}

export async function searchCity(name: string): Promise<GeocodingResult[]> {
  const url = new URL(GEOCODING_API_URL);
  url.searchParams.set("name", name);
  url.searchParams.set("count", "10");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");

  const result = await fetchJson<GeocodingResponse>(url.toString());

  if (!result.success) {
    return [];
  }

  return result.data.results ?? [];
}

export async function getWeatherByCity(cityName: string): Promise<ApiResult<WeatherResponse>> {
  const cities = await searchCity(cityName);
  const firstMatch = cities[0];

  if (!firstMatch) {
    return {
      success: false,
      error: `No city found for "${cityName}"`,
    };
  }

  return getWeather({
    lat: firstMatch.latitude,
    lon: firstMatch.longitude,
  });
}
