/**
 * KAVACH — Weather & ML Proxy API Routes
 * Live weather data + NLP classification + disruption forecast
 */

const express = require("express");
const router = express.Router();
const axios = require("axios");
const { getLiveWeather, getLiveAQI, ZONE_COORDS, findNearestZone } = require("../services/weatherService");
const { getLastPollResults, pollAllZones } = require("../services/triggerPoller");

const ML_SERVICE = process.env.ML_SERVICE_URL || "http://localhost:8000";

// GET /api/weather/by-coords — Detect real location from GPS using OpenStreetMap Nominatim
// IMPORTANT: This route MUST be before /weather/:zoneId or Express will match "by-coords" as a zoneId
router.get("/weather/by-coords", async (req, res) => {
  const { lat, lon } = req.query;
  if (!lat || !lon) return res.status(400).json({ error: "lat and lon are required" });

  try {
    // Step 1: Reverse geocode using OpenStreetMap Nominatim (free, no API key)
    let city = "Unknown";
    let area = "Unknown";
    let state = "";
    try {
      const geoRes = await axios.get("https://nominatim.openstreetmap.org/reverse", {
        params: { lat, lon, format: "json", addressdetails: 1, "accept-language": "en" },
        headers: { "User-Agent": "KAVACH-Insurance/1.0" },
        timeout: 5000,
      });
      const addr = geoRes.data?.address || {};
      city = addr.city || addr.town || addr.county || addr.state_district || addr.state || "Unknown";
      area = addr.suburb || addr.neighbourhood || addr.village || addr.town || addr.city_district || city;
      state = addr.state || "";
    } catch (geoErr) {
      console.log("⚠️ Nominatim reverse geocoding failed, using OWM city fallback");
    }

    // Step 2: Fetch real-time weather from OpenWeatherMap for exact coordinates
    const apiKey = process.env.OPENWEATHERMAP_API_KEY;
    let weatherData = null;
    if (apiKey) {
      try {
        const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${apiKey}&units=metric`;
        const resp = await axios.get(url, { timeout: 5000 });
        weatherData = resp.data;
      } catch (owmErr) {
        console.log("⚠️ OpenWeatherMap API failed, using fallback");
      }
    }

    // Build weather result
    const d = weatherData || {};
    const rain_mm_hr = d.rain?.["1h"] || 0;
    const feels_like = d.main?.feels_like || 30;
    const temp = d.main?.temp || 30;

    // If Nominatim failed, use OWM's city
    if (city === "Unknown" && d.name) city = d.name;

    // Generate zone_id from city name (e.g., "Vadodara" -> "VAD", "Mumbai" -> "MUM")
    const cityCode = city.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, "X");
    const areaCode = area.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, "X");
    const zone_id = `${cityCode}-${areaCode}`;

    // Check if this location is near a predefined high-risk zone
    const nearestZone = findNearestZone(parseFloat(lat), parseFloat(lon));
    const isNearPredefined = nearestZone && nearestZone.distance_km < 50;

    const result = {
      city,
      area,
      state,
      country: d.sys?.country || "IN",
      lat: parseFloat(lat),
      lon: parseFloat(lon),
      zone_id,
      zone_city: city,
      nearest_predefined_zone: nearestZone,
      is_near_predefined: isNearPredefined,
      temperature_c: Math.round(temp * 10) / 10,
      feels_like_c: Math.round(feels_like * 10) / 10,
      rain_mm_hr: Math.round(rain_mm_hr * 100) / 100,
      humidity: d.main?.humidity || 0,
      wind_speed_kmh: Math.round((d.wind?.speed || 0) * 3.6 * 10) / 10,
      visibility_km: Math.round((d.visibility || 10000) / 100) / 10,
      description: d.weather?.[0]?.description || "",
      icon: d.weather?.[0]?.icon || "",
      triggers: {
        heavy_rain: rain_mm_hr >= 15,
        extreme_heat: feels_like >= 45,
        low_visibility: (d.visibility || 10000) <= 500,
      },
      source: weatherData ? "openweathermap_coords" : "fallback",
    };

    res.json(result);
  } catch (err) {
    res.status(500).json({ error: `Weather lookup failed: ${err.message}` });
  }
});

// GET /api/weather/:zoneId — Live weather for a zone
router.get("/weather/:zoneId", async (req, res) => {
  try {
    const weather = await getLiveWeather(req.params.zoneId);
    const aqi = await getLiveAQI(req.params.zoneId);
    if (!weather) return res.status(404).json({ error: "Unknown zone" });
    res.json({ weather, aqi, zone_id: req.params.zoneId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/weather — Live weather for ALL zones
router.get("/weather", async (req, res) => {
  try {
    const results = {};
    for (const zoneId of Object.keys(ZONE_COORDS)) {
      const weather = await getLiveWeather(zoneId);
      const aqi = await getLiveAQI(zoneId);
      results[zoneId] = { weather, aqi };
    }
    res.json({ zones: results, count: Object.keys(results).length });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/nlp/classify — NLP headline classification (proxied to ML service)
router.post("/nlp/classify", async (req, res) => {
  const { headline } = req.body;
  if (!headline) return res.status(400).json({ error: "headline required" });
  try {
    const mlRes = await axios.post(`${ML_SERVICE}/predict/news-classify`, { headline });
    res.json(mlRes.data);
  } catch (err) {
    res.status(500).json({ error: `NLP service error: ${err.message}` });
  }
});

// POST /api/nlp/classify-batch — Batch headline classification
router.post("/nlp/classify-batch", async (req, res) => {
  const { headlines } = req.body;
  if (!headlines || !Array.isArray(headlines)) return res.status(400).json({ error: "headlines array required" });
  try {
    const mlRes = await axios.post(`${ML_SERVICE}/predict/news-classify/batch`, { headlines });
    res.json(mlRes.data);
  } catch (err) {
    res.status(500).json({ error: `NLP service error: ${err.message}` });
  }
});

// POST /api/disruption/forecast — Zone disruption forecast
router.post("/disruption/forecast", async (req, res) => {
  const { zone_id } = req.body;
  if (!zone_id) return res.status(400).json({ error: "zone_id required" });
  
  try {
    // Get current weather to build forecast input
    const weather = await getLiveWeather(zone_id);
    const aqi = await getLiveAQI(zone_id);
    
    // Build 7-day weather array (current + slight variations)
    const month = new Date().getMonth() + 1;
    const weatherData = Array.from({ length: 7 }, (_, i) => ({
      rain_mm_hr: (weather?.rain_mm_hr || 5) * (0.8 + Math.random() * 0.4),
      temperature_c: (weather?.temperature_c || 30) + (Math.random() * 4 - 2),
      aqi: (aqi?.aqi || 100) * (0.9 + Math.random() * 0.2),
      visibility_km: (weather?.visibility_km || 5) * (0.8 + Math.random() * 0.4),
      month: month,
    }));
    
    const mlRes = await axios.post(`${ML_SERVICE}/predict/disruption`, {
      zone_id, weather_data: weatherData,
    });
    
    res.json({
      ...mlRes.data,
      current_weather: weather,
      current_aqi: aqi,
    });
  } catch (err) {
    res.status(500).json({ error: `Disruption forecast error: ${err.message}` });
  }
});

// GET /api/poller/status — Check async poller status
router.get("/poller/status", async (req, res) => {
  res.json({ poller: "active", last_poll: await getLastPollResults() });
});

// POST /api/poller/trigger — Manually trigger a poll cycle
router.post("/poller/trigger", async (req, res) => {
  await pollAllZones();
  res.json({ message: "Poll cycle completed", results: getLastPollResults() });
});

// GET /api/news/live — Fetch live news for a city/zone
router.get("/news/live", async (req, res) => {
  const { city, zone_id } = req.query;
  try {
    const { fetchLiveNews } = require("../services/newsService");
    const articles = await fetchLiveNews(city || null);

    // Classify headlines through NLP if ML service is available
    const headlines = articles.map((a) => a.title || a.description || "");
    let classified = [];
    try {
      const mlRes = await axios.post(`${ML_SERVICE}/predict/news-classify/batch`, { headlines });
      classified = mlRes.data.results || [];
    } catch {
      // If ML service is down, return raw articles with basic classification
      classified = headlines.map((h) => ({
        original_text: h,
        category: h.toLowerCase().includes("strike") || h.toLowerCase().includes("protest")
          ? "labor_disruption"
          : h.toLowerCase().includes("rain") || h.toLowerCase().includes("flood") || h.toLowerCase().includes("heat")
          ? "weather_disruption"
          : h.toLowerCase().includes("aqi") || h.toLowerCase().includes("pollution")
          ? "pollution"
          : "general",
        confidence: 0.75,
        disruption_detected: true,
      }));
    }

    // Merge article metadata with NLP results
    const results = classified.map((c, i) => ({
      ...c,
      source: articles[i]?.source || "News",
      publishedAt: articles[i]?.publishedAt || new Date().toISOString(),
      url: articles[i]?.url || null,
    }));

    res.json({ count: results.length, results });
  } catch (err) {
    res.status(500).json({ error: `News fetch error: ${err.message}` });
  }
});

module.exports = router;
