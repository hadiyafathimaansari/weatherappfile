import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import axios from 'axios';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Weather API endpoints
const WEATHER_ENDPOINTS = {
  forecast: 'https://api.open-meteo.com/v1/forecast',
  archive: 'https://archive-api.open-meteo.com/v1/era5',
  geocoding: 'https://geocoding-api.open-meteo.com/v1/search'
};

// Get current weather
app.get('/api/weather/current', async (req, res) => {
  try {
    const { lat, lon, placeName } = req.query;
    
    if (!lat || !lon) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }

    const response = await axios.get(
      `${WEATHER_ENDPOINTS.forecast}?latitude=${lat}&longitude=${lon}&current=temperature_2m,wind_speed_10m,relative_humidity_2m,weather_code&timezone=auto`
    );

    const current = response.data.current;
    
    res.json({
      temperature: current.temperature_2m,
      windSpeed: current.wind_speed_10m,
      humidity: current.relative_humidity_2m,
      condition: getWeatherCondition(current.weather_code),
      icon: getWeatherIcon(current.weather_code),
      location: placeName || `${lat}, ${lon}`,
      timestamp: current.time
    });
  } catch (error) {
    console.error('Error fetching current weather:', error);
    res.status(500).json({ error: 'Failed to fetch weather data' });
  }
});

// Get hourly weather
app.get('/api/weather/hourly', async (req, res) => {
  try {
    const { lat, lon, hours = 24 } = req.query;
    
    if (!lat || !lon) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }

    const response = await axios.get(
      `${WEATHER_ENDPOINTS.forecast}?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=auto&forecast_days=2`
    );

    const hourly = response.data.hourly;
    const data = hourly.time.slice(0, parseInt(hours)).map((time, index) => ({
      time,
      temperature: hourly.temperature_2m[index],
      humidity: hourly.relative_humidity_2m[index],
      windSpeed: hourly.wind_speed_10m[index]
    }));

    res.json(data);
  } catch (error) {
    console.error('Error fetching hourly weather:', error);
    res.status(500).json({ error: 'Failed to fetch hourly weather data' });
  }
});

// Get daily weather
app.get('/api/weather/daily', async (req, res) => {
  try {
    const { lat, lon, days = 7 } = req.query;
    
    if (!lat || !lon) {
      return res.status(400).json({ error: 'Latitude and longitude are required' });
    }

    const response = await axios.get(
      `${WEATHER_ENDPOINTS.forecast}?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum&timezone=auto&forecast_days=${days}`
    );

    const daily = response.data.daily;
    const data = daily.time.map((date, index) => ({
      date,
      maxTemp: daily.temperature_2m_max[index],
      minTemp: daily.temperature_2m_min[index],
      condition: getWeatherCondition(daily.weather_code[index]),
      icon: getWeatherIcon(daily.weather_code[index]),
      precipitation: daily.precipitation_sum[index]
    }));

    res.json(data);
  } catch (error) {
    console.error('Error fetching daily weather:', error);
    res.status(500).json({ error: 'Failed to fetch daily weather data' });
  }
});

// Search city
app.get('/api/weather/search', async (req, res) => {
  try {
    const { name } = req.query;
    
    if (!name) {
      return res.status(400).json({ error: 'City name is required' });
    }

    const response = await axios.get(
      `${WEATHER_ENDPOINTS.geocoding}?name=${encodeURIComponent(name)}&count=5&language=en&format=json`
    );

    const results = (response.data.results || []).map((r) => ({
      name: r.name,
      country: r.country,
      lat: r.latitude,
      lon: r.longitude
    }));

    res.json(results);
  } catch (error) {
    console.error('Error searching city:', error);
    res.status(500).json({ error: 'Failed to search city' });
  }
});

// Get historical weather
app.get('/api/weather/historical', async (req, res) => {
  try {
    const { lat, lon, startDate, endDate } = req.query;
    
    if (!lat || !lon || !startDate || !endDate) {
      return res.status(400).json({ error: 'Latitude, longitude, startDate, and endDate are required' });
    }

    const response = await axios.get(
      `${WEATHER_ENDPOINTS.archive}?latitude=${lat}&longitude=${lon}&start_date=${startDate}&end_date=${endDate}&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m`
    );

    if (!response.data.hourly || !response.data.hourly.time || response.data.hourly.time.length === 0) {
      return res.status(404).json({ error: 'No historical weather data available for the selected date range' });
    }

    const hourly = response.data.hourly;
    const data = hourly.time.map((time, index) => ({
      time,
      temperature: hourly.temperature_2m[index],
      humidity: hourly.relative_humidity_2m[index],
      windSpeed: hourly.wind_speed_10m[index]
    })).filter(row => row.temperature != null && row.humidity != null && row.windSpeed != null);

    res.json(data);
  } catch (error) {
    console.error('Error fetching historical weather:', error);
    res.status(500).json({ error: 'Failed to fetch historical weather data' });
  }
});

// Helper functions
function getWeatherCondition(code) {
  const conditions = {
    0: 'Clear sky',
    1: 'Mainly clear',
    2: 'Partly cloudy',
    3: 'Overcast',
    45: 'Fog',
    48: 'Depositing rime fog',
    51: 'Light drizzle',
    53: 'Moderate drizzle',
    55: 'Dense drizzle',
    61: 'Slight rain',
    63: 'Moderate rain',
    65: 'Heavy rain',
    71: 'Slight snow',
    73: 'Moderate snow',
    75: 'Heavy snow',
    95: 'Thunderstorm',
    96: 'Thunderstorm with hail',
    99: 'Thunderstorm with heavy hail'
  };
  return conditions[code] || 'Unknown';
}

function getWeatherIcon(code) {
  const icons = {
    0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️',
    45: '🌫️', 48: '🌫️',
    51: '🌦️', 53: '🌦️', 55: '🌦️',
    61: '🌧️', 63: '🌧️', 65: '🌧️',
    71: '🌨️', 73: '🌨️', 75: '❄️',
    95: '⛈️', 96: '⛈️', 99: '⛈️'
  };
  return icons[code] || '🌤️';
}

app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});

