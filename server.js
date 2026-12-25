
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;// Allow frontend to access backend
app.use((req, res, next) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    next();
});
app.use(express.static(__dirname));

// Homepage
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "nsp1.html"));
});

// CITY SEARCH API
app.get("/api/city", async (req, res) => {
    try {
        const city = req.query.name;

        if (!city || !city.trim()) {
            return res.status(400).json({
                error: "Please enter a city name."
            });
        }

        const url = new URL(
            "https://geocoding-api.open-meteo.com/v1/search"
        );

        url.search = new URLSearchParams({
            name: city.trim(),
            count: "1",
            language: "en",
            format: "json"
        }).toString();

        const response = await fetch(url);
        const data = await response.json();

        if (!data.results || data.results.length === 0) {
            return res.status(404).json({
                error: "City not found."
            });
        }

        res.json({
            success: true,
            city: data.results[0]
        });

    } catch (error) {
        res.status(500).json({
            error: "Unable to search for city."
        });
    }
});

// Real-time weather API
app.get("/api/weather", async (req, res) => {
    try {
        const { latitude, longitude } = req.query;

        if (
            latitude === undefined ||
            longitude === undefined ||
            !Number.isFinite(Number(latitude)) ||
            !Number.isFinite(Number(longitude)) ||
            Number(latitude) < -90 ||
            Number(latitude) > 90 ||
            Number(longitude) < -180 ||
            Number(longitude) > 180
        ) {
            return res.status(400).json({
                error: "Valid latitude and longitude are required."
            });
        }

        const url = new URL(
            "https://api.open-meteo.com/v1/forecast"
        );

        url.search = new URLSearchParams({
            latitude,
            longitude,
            current: [
                "temperature_2m",
                "relative_humidity_2m",
                "apparent_temperature",
                "precipitation",
                "weather_code",
                "wind_speed_10m",
                "uv_index"
            ].join(","),
            daily: [
                "temperature_2m_max",
                "temperature_2m_min",
                "precipitation_probability_max"
            ].join(","),
            timezone: "auto"
        }).toString();

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Weather service unavailable");
        }

        const weatherData = await response.json();

        res.json({
            success: true,
            source: "Open-Meteo",
            data: weatherData
        });

    } catch (error) {
        console.error("Weather API Error:", error.message);

        res.status(500).json({
            success: false,
            error: "Unable to fetch weather data."
        });
    }
});

app.listen(PORT, () => {
    console.log(`Mausam running at http://localhost:${PORT}`);
});
