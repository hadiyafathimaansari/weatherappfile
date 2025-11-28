import React from 'react';
import { motion } from 'framer-motion';
import { DailyWeather } from '../../services/weather';

interface DailyForecastProps {
  data: DailyWeather[];
}

export const DailyForecast: React.FC<DailyForecastProps> = ({ data }) => {
  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6, delay: 0.4 }}
      className="bg-white/10 backdrop-blur-md rounded-3xl p-8 border border-white/20 shadow-2xl"
    >
      <h3 className="text-white text-2xl font-bold mb-6">7-Day Forecast</h3>
      
      <div className="space-y-4">
        {data.map((day, index) => (
          <motion.div
            key={day.date}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
            whileHover={{ scale: 1.02, backgroundColor: 'rgba(255,255,255,0.15)' }}
            className="flex items-center justify-between p-4 rounded-2xl hover:bg-white/10 transition-all duration-200"
          >
            <div className="flex items-center gap-4 flex-1">
              <div className="text-2xl">{day.icon}</div>
              <div>
                <div className="text-white font-semibold">
                  {new Date(day.date).toLocaleDateString('en-US', { weekday: 'short' })}
                </div>
                <div className="text-white/70 text-sm">{day.condition}</div>
              </div>
            </div>
            
            <div className="flex items-center gap-4">
              {day.precipitation > 0 && (
                <div className="flex items-center gap-1 text-blue-400">
                  <span className="text-sm">💧</span>
                  <span className="text-sm">{day.precipitation}mm</span>
                </div>
              )}
              <div className="text-right">
                <div className="text-white font-semibold">
                  {Math.round(day.maxTemp)}°
                </div>
                <div className="text-white/60 text-sm">
                  {Math.round(day.minTemp)}°
                </div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
};