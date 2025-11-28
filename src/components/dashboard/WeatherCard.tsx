import React from 'react';
import { motion } from 'framer-motion';
import { MapPin, Thermometer, Wind, Droplets, Clock, Eye } from 'lucide-react';
import { CurrentWeather } from '../../services/weather';

interface WeatherCardProps {
  weather: CurrentWeather;
  units: 'metric' | 'imperial';
}

export const WeatherCard: React.FC<WeatherCardProps> = ({ weather, units }) => {
  const convertTemp = (temp: number) => {
    if (units === 'imperial') {
      return Math.round((temp * 9/5) + 32);
    }
    return Math.round(temp);
  };

  const convertWindSpeed = (speed: number) => {
    if (units === 'imperial') {
      return Math.round(speed * 2.237); // m/s to mph
    }
    return Math.round(speed);
  };

  const getWindUnit = () => {
    return units === 'imperial' ? 'mph' : 'km/h';
  };

  const getTempUnit = () => {
    return units === 'imperial' ? '°F' : '°C';
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="relative overflow-hidden bg-gradient-to-br from-white/20 via-white/10 to-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/30 shadow-2xl"
    >
      {/* Animated background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-blue-500/10 via-purple-500/10 to-pink-500/10 animate-pulse" />
      
      <div className="relative z-10">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <motion.div
              whileHover={{ scale: 1.1, rotate: 5 }}
              className="p-2 bg-blue-500/20 rounded-full"
            >
              <MapPin className="text-blue-300 w-5 h-5" />
            </motion.div>
            <span className="text-white/90 text-lg font-medium">{weather.location}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="text-white/60 w-4 h-4" />
            <span className="text-white/60 text-sm">
              {new Date(weather.timestamp).toLocaleTimeString()}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-6">
            <motion.div
              animate={{ 
                scale: [1, 1.1, 1],
                rotate: [0, 5, -5, 0]
              }}
              transition={{ 
                duration: 4, 
                repeat: Infinity,
                ease: "easeInOut"
              }}
              className="text-7xl filter drop-shadow-lg"
            >
              {weather.icon}
            </motion.div>
            <div>
              <motion.div
                className="text-7xl font-bold text-white mb-2 bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent"
                initial={{ scale: 0.8 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.5, delay: 0.2 }}
                whileHover={{ scale: 1.05 }}
              >
                {convertTemp(weather.temperature)}{getTempUnit()}
              </motion.div>
              <div className="text-white/90 text-xl font-medium">{weather.condition}</div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <motion.div
            whileHover={{ 
              scale: 1.05,
              backgroundColor: 'rgba(59, 130, 246, 0.2)',
              boxShadow: '0 0 30px rgba(59, 130, 246, 0.3)'
            }}
            className="group text-center p-6 bg-white/10 rounded-2xl border border-white/20 backdrop-blur-sm transition-all duration-300 cursor-pointer"
          >
            <motion.div
              whileHover={{ rotate: 360 }}
              transition={{ duration: 0.6 }}
            >
              <Wind className="text-blue-400 w-8 h-8 mx-auto mb-3 group-hover:text-blue-300 transition-colors" />
            </motion.div>
            <motion.div 
              className="text-white font-bold text-xl mb-1"
              whileHover={{ scale: 1.1 }}
            >
              {convertWindSpeed(weather.windSpeed)}
            </motion.div>
            <div className="text-white/70 text-sm font-medium">{getWindUnit()}</div>
          </motion.div>

          <motion.div
            whileHover={{ 
              scale: 1.05,
              backgroundColor: 'rgba(34, 197, 94, 0.2)',
              boxShadow: '0 0 30px rgba(34, 197, 94, 0.3)'
            }}
            className="group text-center p-6 bg-white/10 rounded-2xl border border-white/20 backdrop-blur-sm transition-all duration-300 cursor-pointer"
          >
            <motion.div
              animate={{ y: [0, -3, 0] }}
              transition={{ duration: 2, repeat: Infinity }}
            >
              <Droplets className="text-green-400 w-8 h-8 mx-auto mb-3 group-hover:text-green-300 transition-colors" />
            </motion.div>
            <motion.div 
              className="text-white font-bold text-xl mb-1"
              whileHover={{ scale: 1.1 }}
            >
              {weather.humidity}%
            </motion.div>
            <div className="text-white/70 text-sm font-medium">Humidity</div>
          </motion.div>

          <motion.div
            whileHover={{ 
              scale: 1.05,
              backgroundColor: 'rgba(239, 68, 68, 0.2)',
              boxShadow: '0 0 30px rgba(239, 68, 68, 0.3)'
            }}
            className="group text-center p-6 bg-white/10 rounded-2xl border border-white/20 backdrop-blur-sm transition-all duration-300 cursor-pointer"
          >
            <motion.div
              animate={{ scale: [1, 1.1, 1] }}
              transition={{ duration: 1.5, repeat: Infinity }}
            >
              <Thermometer className="text-red-400 w-8 h-8 mx-auto mb-3 group-hover:text-red-300 transition-colors" />
            </motion.div>
            <motion.div 
              className="text-white font-bold text-xl mb-1"
              whileHover={{ scale: 1.1 }}
            >
              {convertTemp(weather.temperature)}{getTempUnit()}
            </motion.div>
            <div className="text-white/70 text-sm font-medium">Feels like</div>
          </motion.div>
        </div>

        {/* Additional weather info */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-6 p-4 bg-white/5 rounded-xl border border-white/10"
        >
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-white/60" />
              <span className="text-white/80">Visibility: Good</span>
            </div>
            <div className="text-white/60">
              UV Index: Moderate
            </div>
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
};