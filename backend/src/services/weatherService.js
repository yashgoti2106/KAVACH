/**
 * KAVACH — Live Weather & Trigger APIs Service (with Redis caching)
 * Integrates OpenWeatherMap, CPCB (mock), and IMD (mock) for real-time trigger monitoring.
 * Caches weather results in Redis (Upstash) for 5 minutes to reduce API calls.
 */

const axios = require("axios");
const { cacheGet, cacheSet } = require("../config/redis");

const OWM_KEY = process.env.OPENWEATHERMAP_API_KEY;
const OWM_BASE = "https://api.openweathermap.org/data/2.5";

const ZONE_COORDS = {
  "BLR-KRM": { lat: 12.9352, lon: 77.6245, city: "Bengaluru" },
  "BLR-INR": { lat: 12.9716, lon: 77.5946, city: "Bengaluru" },
  "BLR-WHT": { lat: 12.9698, lon: 77.7500, city: "Bengaluru" },
  "MUM-DRV": { lat: 19.0419, lon: 72.8518, city: "Mumbai" },
  "MUM-AND": { lat: 19.1136, lon: 72.8697, city: "Mumbai" },
  "MUM-BDR": { lat: 19.2183, lon: 72.8567, city: "Mumbai" },
  "DEL-NOI": { lat: 28.5355, lon: 77.3910, city: "Delhi NCR" },
  "DEL-CP":  { lat: 28.6315, lon: 77.2167, city: "Delhi" },
  "DEL-GGN": { lat: 28.4595, lon: 77.0266, city: "Gurgaon" },
  "HYD-HIB": { lat: 17.4486, lon: 78.3908, city: "Hyderabad" },
  "CHN-T-NAG": { lat: 13.0418, lon: 80.2341, city: "Chennai" },
  "PUN-KTH": { lat: 18.5074, lon: 73.8077, city: "Pune" },
};

async function getLiveWeather(zoneId) {
  const coords = ZONE_COORDS[zoneId];
  if (!coords) return null;

  // Check Redis cache first (5 min TTL)
  const cached = await cacheGet(`weather:${zoneId}`);
  if (cached) return cached;

  if (!OWM_KEY) {
    const mock = getMockWeather(zoneId);
    await cacheSet(`weather:${zoneId}`, mock, 300);
    return mock;
  }

  try {
    const res = await axios.get(`${OWM_BASE}/weather`, {
      params: { lat: coords.lat, lon: coords.lon, appid: OWM_KEY, units: "metric" },
      timeout: 5000,
    });

    const data = res.data;
    const rain1h = data.rain ? data.rain["1h"] || 0 : 0;
    const feelsLike = data.main.feels_like;
    const visibility = (data.visibility || 10000) / 1000;

    const result = {
      zone_id: zoneId,
      city: coords.city,
      source: "openweathermap_live",
      temperature_c: data.main.temp,
      feels_like_c: feelsLike,
      humidity: data.main.humidity,
      rain_mm_hr: rain1h,
      wind_speed: data.wind.speed,
      visibility_km: visibility,
      weather_condition: data.weather[0].main,
      weather_description: data.weather[0].description,
      timestamp: new Date().toISOString(),
      triggers: {
        heavy_rain: rain1h >= 15,
        extreme_heat: feelsLike >= 45,
        dense_fog: visibility < 0.05,
      },
    };

    await cacheSet(`weather:${zoneId}`, result, 300);
    return result;
  } catch (err) {
    console.error(`Weather API error for ${zoneId}:`, err.message);
    return getMockWeather(zoneId);
  }
}

async function getLiveAQI(zoneId) {
  const coords = ZONE_COORDS[zoneId];
  if (!coords) return null;

  // Check Redis cache first
  const cached = await cacheGet(`aqi:${zoneId}`);
  if (cached) return cached;

  if (OWM_KEY) {
    try {
      const res = await axios.get(`${OWM_BASE}/air_pollution`, {
        params: { lat: coords.lat, lon: coords.lon, appid: OWM_KEY },
        timeout: 5000,
      });
      const aqi_index = res.data.list[0].main.aqi;
      const aqi_map = { 1: 50, 2: 100, 3: 200, 4: 350, 5: 450 };
      const pm25 = res.data.list[0].components.pm2_5;

      const result = {
        zone_id: zoneId,
        source: "openweathermap_air_pollution",
        aqi: aqi_map[aqi_index] || 100,
        pm25: pm25,
        category: aqi_index >= 4 ? "Severe" : aqi_index >= 3 ? "Poor" : "Moderate",
        triggers: { severe_aqi: aqi_index >= 4 },
      };

      await cacheSet(`aqi:${zoneId}`, result, 300);
      return result;
    } catch (err) {
      console.error(`AQI API error:`, err.message);
    }
  }

  const baseAQI = zoneId.startsWith("DEL") ? 280 : 80;
  const aqi = baseAQI + Math.floor(Math.random() * 60);
  return {
    zone_id: zoneId,
    source: "cpcb_mock",
    aqi: aqi,
    category: aqi > 400 ? "Severe" : aqi > 300 ? "Very Poor" : aqi > 200 ? "Poor" : "Moderate",
    triggers: { severe_aqi: aqi > 400 },
  };
}

function getMockWeather(zoneId) {
  const now = new Date();
  const month = now.getMonth() + 1;
  const isMonsoon = month >= 6 && month <= 9;
  const isSummer = month >= 4 && month <= 5;

  const baseRain = zoneId.startsWith("MUM") ? 12 : zoneId.startsWith("CHN") ? 8 : 3;
  const rain = isMonsoon ? baseRain * 2 + Math.random() * 10 : Math.random() * 5;
  const temp = (isSummer ? 40 : 30) + (Math.random() * 6 - 3);
  const visibility = zoneId.startsWith("DEL") && month <= 2 ? 0.5 + Math.random() : 5 + Math.random() * 5;

  return {
    zone_id: zoneId,
    source: "mock_data",
    temperature_c: Math.round(temp * 10) / 10,
    feels_like_c: Math.round((temp + 2) * 10) / 10,
    rain_mm_hr: Math.round(rain * 10) / 10,
    visibility_km: Math.round(visibility * 100) / 100,
    weather_condition: rain > 15 ? "Rain" : temp > 40 ? "Clear" : "Clouds",
    timestamp: now.toISOString(),
    triggers: {
      heavy_rain: rain >= 15,
      extreme_heat: temp >= 45,
      dense_fog: visibility < 0.05,
    },
  };
}

async function getAllZoneWeather() {
  const results = {};
  for (const zoneId of Object.keys(ZONE_COORDS)) {
    const [weather, aqi] = await Promise.all([getLiveWeather(zoneId), getLiveAQI(zoneId)]);
    results[zoneId] = { ...weather, aqi_data: aqi };
  }
  return results;
}

// Haversine distance in km between two lat/lon points
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Find the nearest predefined zone to given GPS coordinates
function findNearestZone(lat, lon) {
  let bestZone = null;
  let bestDist = Infinity;

  for (const [zoneId, coords] of Object.entries(ZONE_COORDS)) {
    const dist = haversineDistance(lat, lon, coords.lat, coords.lon);
    if (dist < bestDist) {
      bestDist = dist;
      bestZone = { zone_id: zoneId, city: coords.city, distance_km: Math.round(dist * 10) / 10 };
    }
  }
  return bestZone;
}

module.exports = { getLiveWeather, getLiveAQI, getAllZoneWeather, ZONE_COORDS, findNearestZone };

