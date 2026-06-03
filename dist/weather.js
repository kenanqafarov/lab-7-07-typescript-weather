"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.WeatherCache = void 0;
exports.getWeather = getWeather;
exports.getCurrentTemperature = getCurrentTemperature;
exports.getHourlyForecast = getHourlyForecast;
exports.getWeatherCondition = getWeatherCondition;
exports.getWeatherDescription = getWeatherDescription;
exports.getWeatherEmoji = getWeatherEmoji;
exports.convertTemperature = convertTemperature;
exports.formatTemperature = formatTemperature;
exports.searchCity = searchCity;
exports.getWeatherByCity = getWeatherByCity;
const api_1 = require("./api");
const WEATHER_API_URL = "https://api.open-meteo.com/v1/forecast";
const GEOCODING_API_URL = "https://geocoding-api.open-meteo.com/v1/search";
class WeatherCache {
    constructor(ttl = 5 * 60 * 1000) {
        this.ttl = ttl;
        this.cache = new Map();
    }
    get(key) {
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
    set(key, data) {
        this.cache.set(key, {
            data,
            expiry: Date.now() + this.ttl,
        });
    }
    clear() {
        this.cache.clear();
    }
}
exports.WeatherCache = WeatherCache;
const weatherCache = new WeatherCache();
function getCacheKey(coords) {
    return `${coords.lat.toFixed(4)},${coords.lon.toFixed(4)}`;
}
function buildWeatherUrl(coords) {
    const url = new URL(WEATHER_API_URL);
    url.searchParams.set("latitude", coords.lat.toString());
    url.searchParams.set("longitude", coords.lon.toString());
    url.searchParams.set("current_weather", "true");
    url.searchParams.set("hourly", "temperature_2m,relative_humidity_2m,wind_speed_10m");
    return url.toString();
}
async function getWeather(coords) {
    const cacheKey = getCacheKey(coords);
    const cachedWeather = weatherCache.get(cacheKey);
    if (cachedWeather) {
        return {
            success: true,
            data: cachedWeather,
        };
    }
    const result = await (0, api_1.fetchJson)(buildWeatherUrl(coords));
    if (result.success) {
        weatherCache.set(cacheKey, result.data);
    }
    return result;
}
async function getCurrentTemperature(coords) {
    const result = await getWeather(coords);
    if (!result.success) {
        return null;
    }
    return result.data.current_weather.temperature;
}
async function getHourlyForecast(coords, hours) {
    const result = await getWeather(coords);
    if (!result.success) {
        return [];
    }
    const hourly = result.data.hourly;
    const forecastLength = Math.min(hours, hourly.time.length, hourly.temperature_2m.length, hourly.relative_humidity_2m.length, hourly.wind_speed_10m.length);
    return Array.from({ length: forecastLength }, (_, index) => ({
        time: hourly.time[index],
        temperature: hourly.temperature_2m[index],
        humidity: hourly.relative_humidity_2m[index],
        windSpeed: hourly.wind_speed_10m[index],
    }));
}
function getWeatherCondition(code) {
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
function getWeatherDescription(code) {
    const descriptions = {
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
function getWeatherEmoji(code) {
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
function convertTemperature(temp, to) {
    if (to === "fahrenheit") {
        return (temp * 9) / 5 + 32;
    }
    return temp;
}
function formatTemperature(temp, unit) {
    const convertedTemp = convertTemperature(temp, unit);
    const suffix = unit === "fahrenheit" ? "F" : "C";
    return `${convertedTemp.toFixed(1)}°${suffix}`;
}
async function searchCity(name) {
    const url = new URL(GEOCODING_API_URL);
    url.searchParams.set("name", name);
    url.searchParams.set("count", "10");
    url.searchParams.set("language", "en");
    url.searchParams.set("format", "json");
    const result = await (0, api_1.fetchJson)(url.toString());
    if (!result.success) {
        return [];
    }
    return result.data.results ?? [];
}
async function getWeatherByCity(cityName) {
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
