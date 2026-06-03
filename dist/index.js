"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.displayWeather = displayWeather;
exports.compareWeather = compareWeather;
const weather_1 = require("./weather");
const cities = {
    berlin: { lat: 52.52, lon: 13.41 },
    paris: { lat: 48.85, lon: 2.35 },
    london: { lat: 51.51, lon: -0.13 },
    newyork: { lat: 40.71, lon: -74.01 },
};
function formatForecastTime(value) {
    return new Intl.DateTimeFormat("en", {
        hour: "2-digit",
        minute: "2-digit",
        hour12: false,
    }).format(new Date(value));
}
async function displayWeather(cityName, coords) {
    const weather = await (0, weather_1.getWeather)(coords);
    if (!weather.success) {
        console.error(`Could not load weather for ${cityName}: ${weather.error}`);
        return;
    }
    const current = weather.data.current_weather;
    const description = (0, weather_1.getWeatherDescription)(current.weathercode);
    const emoji = (0, weather_1.getWeatherEmoji)(current.weathercode);
    const forecast = await (0, weather_1.getHourlyForecast)(coords, 6);
    console.log(`Weather in ${cityName}:`);
    console.log(`  Temperature: ${(0, weather_1.formatTemperature)(current.temperature, "celsius")}`);
    console.log(`  Condition: ${description} ${emoji}`);
    console.log(`  Wind: ${current.windspeed.toFixed(1)} km/h`);
    console.log("");
    console.log("Hourly Forecast (next 6 hours):");
    for (const hour of forecast) {
        console.log(`  ${formatForecastTime(hour.time)} - ${(0, weather_1.formatTemperature)(hour.temperature, "celsius")}, ${hour.humidity}% humidity, ${hour.windSpeed.toFixed(1)} km/h wind`);
    }
    console.log("");
}
async function compareWeather(cityA, cityB) {
    const coordsA = cities[cityA.toLowerCase()];
    const coordsB = cities[cityB.toLowerCase()];
    if (!coordsA || !coordsB) {
        console.error("Both cities must be defined in the cities list.");
        return;
    }
    const [weatherA, weatherB] = await Promise.all([(0, weather_1.getWeather)(coordsA), (0, weather_1.getWeather)(coordsB)]);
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
    console.log(`  ${cityA}: ${(0, weather_1.formatTemperature)(tempA, "celsius")} (${(0, weather_1.getWeatherDescription)(weatherA.data.current_weather.weathercode)})`);
    console.log(`  ${cityB}: ${(0, weather_1.formatTemperature)(tempB, "celsius")} (${(0, weather_1.getWeatherDescription)(weatherB.data.current_weather.weathercode)})`);
    console.log(`  ${warmerCity} is ${(0, weather_1.formatTemperature)(diff, "celsius")} warmer`);
}
async function main() {
    await displayWeather("Berlin", cities.berlin);
    await compareWeather("Berlin", "Paris");
}
main().catch((error) => {
    const message = error instanceof Error ? error.message : "Unknown application error";
    console.error(message);
});
