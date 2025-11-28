import { WEATHER_ENDPOINTS } from '../config/firebase';

export interface CurrentWeather {
  temperature: number;
  windSpeed: number;
  humidity: number;
  condition: string;
  icon: string;
  location: string;
  timestamp: string;
}

export interface HourlyWeather {
  time: string;
  temperature: number;
  humidity: number;
  windSpeed: number;
  precipitation?: number;
}

export interface DailyWeather {
  date: string;
  maxTemp: number;
  minTemp: number;
  condition: string;
  icon: string;
  precipitation: number;
}

export class WeatherService {
  static async searchCityByName(name: string): Promise<Array<{ name: string; country?: string; lat: number; lon: number }>> {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5&language=en&format=json`;
    const response = await fetch(url);
    if (!response.ok) throw new Error('Location search failed');
    const data = await response.json();
    const results = (data.results || []).map((r: any) => ({
      name: r.name,
      country: r.country,
      lat: r.latitude,
      lon: r.longitude
    }));
    return results;
  }

  static async getCurrentWeather(lat: number, lon: number, placeName?: string): Promise<CurrentWeather> {
    try {
      const response = await fetch(
        `${WEATHER_ENDPOINTS.forecast}?latitude=${lat}&longitude=${lon}&current=temperature_2m,wind_speed_10m,relative_humidity_2m,weather_code&timezone=auto`
      );
      
      if (!response.ok) throw new Error('Weather data fetch failed');
      
      const data = await response.json();
      const current = data.current;
      
      return {
        temperature: current.temperature_2m,
        windSpeed: current.wind_speed_10m,
        humidity: current.relative_humidity_2m,
        condition: this.getWeatherCondition(current.weather_code),
        icon: this.getWeatherIcon(current.weather_code),
        location: placeName ? placeName : `${lat.toFixed(2)}, ${lon.toFixed(2)}`,
        timestamp: current.time
      };
    } catch (error) {
      console.error('Error fetching current weather:', error);
      throw error;
    }
  }

  static async getHourlyWeather(lat: number, lon: number, hours = 24): Promise<HourlyWeather[]> {
    try {
      const response = await fetch(
        `${WEATHER_ENDPOINTS.forecast}?latitude=${lat}&longitude=${lon}&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m&timezone=auto&forecast_days=2`
      );
      
      if (!response.ok) throw new Error('Hourly weather data fetch failed');
      
      const data = await response.json();
      const hourly = data.hourly;
      
      return hourly.time.slice(0, hours).map((time: string, index: number) => ({
        time,
        temperature: hourly.temperature_2m[index],
        humidity: hourly.relative_humidity_2m[index],
        windSpeed: hourly.wind_speed_10m[index]
      }));
    } catch (error) {
      console.error('Error fetching hourly weather:', error);
      throw error;
    }
  }

  static async getDailyWeather(lat: number, lon: number, days = 7): Promise<DailyWeather[]> {
    try {
      const response = await fetch(
        `${WEATHER_ENDPOINTS.forecast}?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_sum&timezone=auto&forecast_days=${days}`
      );
      
      if (!response.ok) throw new Error('Daily weather data fetch failed');
      
      const data = await response.json();
      const daily = data.daily;
      
      return daily.time.map((date: string, index: number) => ({
        date,
        maxTemp: daily.temperature_2m_max[index],
        minTemp: daily.temperature_2m_min[index],
        condition: this.getWeatherCondition(daily.weather_code[index]),
        icon: this.getWeatherIcon(daily.weather_code[index]),
        precipitation: daily.precipitation_sum[index]
      }));
    } catch (error) {
      console.error('Error fetching daily weather:', error);
      throw error;
    }
  }

  static async getHistoricalWeather(lat: number, lon: number, startDate: string, endDate: string): Promise<HourlyWeather[]> {
    try {
      const url = `${WEATHER_ENDPOINTS.archive}?latitude=${lat}&longitude=${lon}&start_date=${startDate}&end_date=${endDate}&hourly=temperature_2m,relative_humidity_2m,wind_speed_10m`;
      console.log('Fetching historical weather from:', url);
      
      const response = await fetch(url);
      
      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error Response:', errorText);
        throw new Error(`Historical weather API failed: ${response.status} ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log('API Response:', data);
      
      if (!data.hourly || !data.hourly.time || data.hourly.time.length === 0) {
        throw new Error('No historical weather data available for the selected date range');
      }
      
      const hourly = data.hourly;
      // Build rows and filter out entries with null/undefined numeric values
      const rows: HourlyWeather[] = hourly.time.map((time: string, index: number) => {
        const temperature = hourly.temperature_2m[index];
        const humidity = hourly.relative_humidity_2m[index];
        const windSpeed = hourly.wind_speed_10m[index];
        return { time, temperature, humidity, windSpeed } as HourlyWeather;
      }).filter((row: HourlyWeather) => row.temperature != null && row.humidity != null && row.windSpeed != null);

      if (rows.length === 0) {
        throw new Error('Historical weather data contains no valid measurements for the selected range');
      }

      return rows;
    } catch (error) {
      console.error('Error fetching historical weather:', error);
      throw error;
    }
  }

  private static getWeatherCondition(code: number): string {
    const conditions: { [key: number]: string } = {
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

  private static getWeatherIcon(code: number): string {
    const icons: { [key: number]: string } = {
      0: '☀️', 1: '🌤️', 2: '⛅', 3: '☁️',
      45: '🌫️', 48: '🌫️',
      51: '🌦️', 53: '🌦️', 55: '🌦️',
      61: '🌧️', 63: '🌧️', 65: '🌧️',
      71: '🌨️', 73: '🌨️', 75: '❄️',
      95: '⛈️', 96: '⛈️', 99: '⛈️'
    };
    return icons[code] || '🌤️';
  }
}