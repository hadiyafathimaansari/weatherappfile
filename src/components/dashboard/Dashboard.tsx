import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { User, Settings as SettingsIcon, Download, Bell, MapPin, LocateFixed, Search } from 'lucide-react';
import { WeatherCard } from './WeatherCard';
import { HourlyChart } from './HourlyChart';
import { DailyForecast } from './DailyForecast';
import { Settings, UserSettings } from './Settings';
import { ExportModal } from './ExportModal';
import { WeatherService, CurrentWeather, HourlyWeather, DailyWeather } from '../../services/weather';
import { GeminiService, AISuggestion } from '../../services/gemini';
import { logout } from '../../services/firebase';

interface DashboardProps {
  user: any;
  onLogout: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ user, onLogout }) => {
  const [currentWeather, setCurrentWeather] = useState<CurrentWeather | null>(null);
  const [hourlyWeather, setHourlyWeather] = useState<HourlyWeather[]>([]);
  const [dailyWeather, setDailyWeather] = useState<DailyWeather[]>([]);
  const [location, setLocation] = useState({ lat: 0, lon: 0 });
  const [placeName, setPlaceName] = useState<string>('');
  const [searchText, setSearchText] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ name: string; country?: string; lat: number; lon: number }>>([]);
  const [searching, setSearching] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<AISuggestion[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [settings, setSettings] = useState<UserSettings>({
    temperatureUnit: 'celsius',
    windSpeedUnit: 'kmh',
    theme: 'auto',
    pushNotifications: true
  });

  // Load settings from localStorage on mount
  useEffect(() => {
    const loadSettings = () => {
      try {
        const savedSettings = localStorage.getItem('weatherAppSettings');
        if (savedSettings) {
          const parsed = JSON.parse(savedSettings);
          setSettings(parsed);
        }
      } catch (error) {
        console.warn('Failed to load settings from localStorage:', error);
      }
    };
    loadSettings();
  }, []);

  useEffect(() => {
    const getCurrentLocation = () => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            const { latitude, longitude } = position.coords;
            setLocation({ lat: latitude, lon: longitude });
            setPlaceName('My location');
            fetchWeatherData(latitude, longitude, 'My location');
          },
          (error) => {
            console.error('Location error:', error);
            // Default to London coordinates
            setLocation({ lat: 51.5074, lon: -0.1278 });
            setPlaceName('London');
            fetchWeatherData(51.5074, -0.1278, 'London');
          },
          { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }
        );
      } else {
        setLocation({ lat: 51.5074, lon: -0.1278 });
        setPlaceName('London');
        fetchWeatherData(51.5074, -0.1278, 'London');
      }
    };

    getCurrentLocation();
  }, []);

  const fetchWeatherData = async (lat: number, lon: number, nameOverride?: string) => {
    try {
      setLoading(true);
      const [current, hourly, daily] = await Promise.all([
        WeatherService.getCurrentWeather(lat, lon, nameOverride || placeName),
        WeatherService.getHourlyWeather(lat, lon, 24),
        WeatherService.getDailyWeather(lat, lon, 7)
      ]);

      setCurrentWeather(current);
      setHourlyWeather(hourly);
      setDailyWeather(daily);
      
      // Generate AI suggestions after weather data is loaded
      if (current && daily.length > 0) {
        generateAISuggestions(current, daily);
      }
    } catch (error) {
      console.error('Error fetching weather data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchText.trim()) return;
    try {
      setSearching(true);
      const results = await WeatherService.searchCityByName(searchText.trim());
      setSearchResults(results);
    } catch (err) {
      console.error(err);
    } finally {
      setSearching(false);
    }
  };

  const selectSearchResult = (r: { name: string; country?: string; lat: number; lon: number }) => {
    setLocation({ lat: r.lat, lon: r.lon });
    const name = r.country ? `${r.name}, ${r.country}` : r.name;
    setPlaceName(name);
    setSearchResults([]);
    setSearchText(name);
    fetchWeatherData(r.lat, r.lon, name);
  };

  const retryMyLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        setLocation({ lat: latitude, lon: longitude });
        setPlaceName('My location');
        setSearchText('My location');
        fetchWeatherData(latitude, longitude, 'My location');
      },
      (error) => {
        console.error('Location retry error:', error);
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
    );
  };

  const handleLogout = async () => {
    try {
      await logout();
      onLogout();
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const handleSettingsChange = (newSettings: UserSettings) => {
    setSettings(newSettings);
  };

  const getUnits = () => {
    return settings.temperatureUnit === 'fahrenheit' ? 'imperial' : 'metric';
  };

  const convertTemp = (temp: number) => {
    if (settings.temperatureUnit === 'fahrenheit') {
      return Math.round((temp * 9/5) + 32);
    }
    return Math.round(temp);
  };

  const getTempUnit = () => {
    return settings.temperatureUnit === 'fahrenheit' ? '°F' : '°C';
  };

  const generateAISuggestions = async (current: CurrentWeather, daily: DailyWeather[]) => {
    if (!current || daily.length === 0) {
      return;
    }

    setLoadingSuggestions(true);
    
    try {
      const today = daily[0];
      const tomorrow = daily[1] || today;
      const tempC = convertTemp(current.temperature);
      const tempUnit = getTempUnit();
      
      // Try Gemini API first
      const geminiSuggestions = await GeminiService.generateWeatherSuggestions({
        temperature: tempC,
        condition: current.condition,
        windSpeed: current.windSpeed,
        humidity: current.humidity,
        location: current.location,
        maxTemp: convertTemp(today.maxTemp),
        minTemp: convertTemp(today.minTemp),
        tomorrowCondition: tomorrow.condition,
        tomorrowMaxTemp: convertTemp(tomorrow.maxTemp),
        tempUnit: tempUnit
      });

      if (geminiSuggestions && geminiSuggestions.length > 0) {
        setAiSuggestions(geminiSuggestions);
        setLoadingSuggestions(false);
        return;
      }
    } catch (error) {
      console.warn('Gemini API failed, using fallback suggestions:', error);
    }

    // Fallback to rule-based suggestions
    const suggestions: AISuggestion[] = [];
    const temp = current.temperature;
    const condition = current.condition.toLowerCase();
    const windSpeed = current.windSpeed;
    const humidity = current.humidity;
    const today = daily[0];
    const tomorrow = daily[1] || today;
    
    const tempC = convertTemp(temp);
    const tempUnit = getTempUnit();
    const maxTempC = convertTemp(today.maxTemp);
    const minTempC = convertTemp(today.minTemp);

    // Clothing suggestion based on temperature
    if (temp < 0) {
      suggestions.push({
        icon: '🧥',
        title: `Heavy winter coat essential`,
        description: `Current temperature is ${tempC}${tempUnit} - Bundle up with warm layers, gloves, and a hat`
      });
    } else if (temp < 10) {
      suggestions.push({
        icon: '🧥',
        title: `Warm jacket recommended`,
        description: `Temperature is ${tempC}${tempUnit} - Wear a thick jacket, scarf, and warm accessories`
      });
    } else if (temp < 15) {
      suggestions.push({
        icon: '👕',
        title: `Light jacket or sweater`,
        description: `Current temp ${tempC}${tempUnit}, feels cool - A light jacket or sweater will keep you comfortable`
      });
    } else if (temp < 22) {
      suggestions.push({
        icon: '👔',
        title: `Light layers recommended`,
        description: `Temperature is ${tempC}${tempUnit} - A light sweater or long sleeves would be ideal`
      });
    } else if (temp < 28) {
      suggestions.push({
        icon: '👕',
        title: `Light clothing perfect`,
        description: `Pleasant ${tempC}${tempUnit} - T-shirt and light pants are comfortable for today`
      });
    } else {
      suggestions.push({
        icon: '🩳',
        title: `Light, breathable clothing`,
        description: `Warm ${tempC}${tempUnit} - Wear light, loose-fitting clothes and stay hydrated`
      });
    }

    // Weather condition-based suggestions
    if (condition.includes('rain') || condition.includes('drizzle')) {
      suggestions.push({
        icon: '☔',
        title: `Umbrella essential`,
        description: `${condition} expected - Bring an umbrella and waterproof jacket. Rain likely throughout the day`
      });
    } else if (condition.includes('snow')) {
      suggestions.push({
        icon: '❄️',
        title: `Winter gear required`,
        description: `Snow conditions - Wear waterproof boots, warm gloves, and be cautious on icy surfaces`
      });
    } else if (condition.includes('thunderstorm')) {
      suggestions.push({
        icon: '⛈️',
        title: `Stay indoors if possible`,
        description: `Thunderstorm warning - Avoid outdoor activities. If outside, seek shelter immediately`
      });
    } else if (condition.includes('fog')) {
      suggestions.push({
        icon: '🌫️',
        title: `Drive carefully`,
        description: `Foggy conditions - Reduced visibility. Use low beams and drive slowly if traveling`
      });
    } else if (condition.includes('clear') || condition.includes('sunny')) {
      if (temp > 25) {
        suggestions.push({
          icon: '🧴',
          title: `Sun protection needed`,
          description: `Clear skies and ${tempC}${tempUnit} - Apply sunscreen, wear a hat, and stay hydrated`
        });
      }
    }

    // Wind-based suggestions
    if (windSpeed > 20) {
      suggestions.push({
        icon: '💨',
        title: `Strong winds expected`,
        description: `Wind speed ${Math.round(windSpeed)} km/h - Secure loose items and be cautious outdoors`
      });
    } else if (windSpeed > 15) {
      suggestions.push({
        icon: '🌬️',
        title: `Moderate winds`,
        description: `Windy conditions at ${Math.round(windSpeed)} km/h - May feel cooler than ${tempC}${tempUnit}`
      });
    }

    // Temperature range suggestion
    if (today.maxTemp - today.minTemp > 10) {
      suggestions.push({
        icon: '🌡️',
        title: `Large temperature swing`,
        description: `High: ${maxTempC}${tempUnit}, Low: ${minTempC}${tempUnit} - Dress in layers for changing conditions`
      });
    }

    // Humidity-based suggestions
    if (humidity > 80) {
      suggestions.push({
        icon: '💧',
        title: `High humidity`,
        description: `Humidity at ${Math.round(humidity)}% - Feels warmer than ${tempC}${tempUnit}. Stay hydrated and wear breathable fabrics`
      });
    } else if (humidity < 30) {
      suggestions.push({
        icon: '🏜️',
        title: `Low humidity`,
        description: `Dry air at ${Math.round(humidity)}% - Stay hydrated and use moisturizer if needed`
      });
    }

    // Tomorrow's forecast preview
    if (tomorrow && tomorrow !== today) {
      const tomorrowMax = convertTemp(tomorrow.maxTemp);
      const tomorrowCondition = tomorrow.condition.toLowerCase();
      
      if (tomorrowCondition.includes('rain') || tomorrowCondition.includes('snow')) {
        suggestions.push({
          icon: '📅',
          title: `Tomorrow: ${tomorrowCondition}`,
          description: `Prepare for ${tomorrowCondition} tomorrow. High: ${tomorrowMax}${tempUnit} - Plan accordingly`
        });
      } else if (Math.abs(tomorrow.maxTemp - today.maxTemp) > 5) {
        suggestions.push({
          icon: '📅',
          title: `Temperature change tomorrow`,
          description: `Tomorrow's high: ${tomorrowMax}${tempUnit} (${tomorrowMax > maxTempC ? 'warmer' : 'cooler'} than today)`
        });
      }
    }

    // Set fallback suggestions
    setAiSuggestions(suggestions.slice(0, 4));
    setLoadingSuggestions(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Top Navigation */}
      <motion.nav
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative z-20 flex items-center justify-between p-6"
      >
        <div className="flex items-center gap-4">
          <motion.h1
            className="text-3xl font-bold text-white bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent"
            whileHover={{ scale: 1.05 }}
          >
            SkyPulse AI
          </motion.h1>
          <span className="text-white/60">|</span>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-white/60" />
            <span className="text-white/80">{currentWeather?.location}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <motion.button
            whileHover={{ scale: 1.1, y: -2 }}
            whileTap={{ scale: 0.9 }}
            className="p-3 bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-white hover:bg-white/20 transition-all duration-200 shadow-lg"
          >
            <Bell className="w-5 h-5" />
          </motion.button>
          
          <form onSubmit={handleSearch} className="hidden md:flex items-center gap-2 bg-white/10 border border-white/20 rounded-full px-3 py-2">
            <Search className="w-4 h-4 text-white/70" />
            <input
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search city..."
              className="bg-transparent text-white placeholder-white/60 outline-none w-56"
            />
            <button type="submit" className="text-white/80 text-sm">
              {searching ? 'Searching...' : 'Search'}
            </button>
          </form>

          <motion.button
            whileHover={{ scale: 1.1, y: -2 }}
            whileTap={{ scale: 0.9 }}
            onClick={retryMyLocation}
            className="p-3 bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-white hover:bg-white/20 transition-all duration-200 shadow-lg"
          >
            <LocateFixed className="w-5 h-5" />
          </motion.button>

          <motion.button
            whileHover={{ scale: 1.1, y: -2 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowExport(true)}
            className="p-3 bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-white hover:bg-white/20 transition-all duration-200 shadow-lg"
          >
            <Download className="w-5 h-5" />
          </motion.button>
          
          <motion.button
            whileHover={{ scale: 1.1, y: -2 }}
            whileTap={{ scale: 0.9 }}
            onClick={() => setShowSettings(true)}
            className="p-3 bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-white hover:bg-white/20 transition-all duration-200 shadow-lg"
          >
            <SettingsIcon className="w-5 h-5" />
          </motion.button>

          <motion.button
            onClick={handleLogout}
            whileHover={{ scale: 1.05, y: -2 }}
            whileTap={{ scale: 0.95 }}
            className="flex items-center gap-3 p-3 bg-white/10 backdrop-blur-md rounded-full border border-white/20 text-white hover:bg-white/20 transition-all duration-200 shadow-lg"
          >
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                className="w-8 h-8 rounded-full border-2 border-white/30"
              />
            ) : (
              <User className="w-5 h-5" />
            )}
            <span className="font-medium hidden sm:block">{user?.displayName || 'User'}</span>
          </motion.button>
        </div>
      </motion.nav>

      {searchResults.length > 0 && (
        <div className="absolute z-30 left-1/2 -translate-x-1/2 mt-2 bg-white/10 border border-white/20 rounded-xl backdrop-blur-xl w-[380px] max-w-[90vw] p-2">
          {searchResults.map((r, idx) => (
            <button
              key={`${r.name}-${r.lat}-${idx}`}
              onClick={() => selectSearchResult(r)}
              className="w-full text-left px-3 py-2 rounded-lg hover:bg-white/15 text-white/90"
            >
              {r.name}{r.country ? `, ${r.country}` : ''}
            </button>
          ))}
        </div>
      )}

      {/* Main Content */}
      <div className="relative z-10 px-6 pb-6">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left Column - Current Weather */}
            <div className="lg:col-span-1 space-y-8">
              {currentWeather && <WeatherCard weather={currentWeather} units={getUnits()} />}
              
              {/* AI Suggestions Card */}
              {currentWeather && dailyWeather.length > 0 && (
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.6 }}
                  className="bg-gradient-to-br from-white/20 via-white/10 to-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/30 shadow-2xl"
                >
                  <h3 className="text-white text-2xl font-bold mb-6 bg-gradient-to-r from-green-300 to-blue-300 bg-clip-text text-transparent">
                    AI Suggestions
                  </h3>
                  {loadingSuggestions ? (
                    <div className="flex items-center justify-center py-8">
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        className="w-8 h-8 border-2 border-white/30 border-t-white rounded-full"
                      />
                      <span className="ml-3 text-white/70 text-sm">Generating AI suggestions...</span>
                    </div>
                  ) : aiSuggestions.length > 0 ? (
                    <div className="space-y-4">
                      {aiSuggestions.map((suggestion, index) => (
                        <motion.div 
                          key={index}
                          className="flex items-start gap-4 p-4 bg-white/10 rounded-xl hover:bg-white/15 transition-all cursor-pointer"
                          whileHover={{ scale: 1.02, x: 5 }}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ delay: 0.7 + index * 0.1 }}
                        >
                          <span className="text-3xl flex-shrink-0">{suggestion.icon}</span>
                          <div className="flex-1 min-w-0">
                            <div className="text-white/90 font-medium mb-1">{suggestion.title}</div>
                            <div className="text-white/60 text-sm leading-relaxed">{suggestion.description}</div>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  ) : (
                    <div className="text-white/60 text-sm text-center py-4">
                      No suggestions available
                    </div>
                  )}
                </motion.div>
              )}
            </div>

            {/* Middle Column - Charts */}
            <div className="lg:col-span-1 space-y-8">
              <HourlyChart data={hourlyWeather} units={getUnits()} />
            </div>

            {/* Right Column - Daily Forecast */}
            <div className="lg:col-span-1">
              <DailyForecast data={dailyWeather} />
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      <Settings
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        onSettingsChange={handleSettingsChange}
      />
      
      <ExportModal
        isOpen={showExport}
        onClose={() => setShowExport(false)}
        currentLocation={location}
      />
    </div>
  );
};