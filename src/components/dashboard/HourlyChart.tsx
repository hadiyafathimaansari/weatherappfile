import React from 'react';
import { motion } from 'framer-motion';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip, Area, AreaChart } from 'recharts';
import { HourlyWeather } from '../../services/weather';

interface HourlyChartProps {
  data: HourlyWeather[];
  units: 'metric' | 'imperial';
}

export const HourlyChart: React.FC<HourlyChartProps> = ({ data, units }) => {
  const convertTemp = (temp: number) => {
    if (units === 'imperial') {
      return Math.round((temp * 9/5) + 32);
    }
    return Math.round(temp);
  };

  const convertWindSpeed = (speed: number) => {
    if (units === 'imperial') {
      return Math.round(speed * 2.237);
    }
    return Math.round(speed);
  };

  const chartData = data.map(item => ({
    time: new Date(item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    temperature: convertTemp(item.temperature),
    humidity: item.humidity,
    windSpeed: convertWindSpeed(item.windSpeed)
  }));

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-black/90 backdrop-blur-xl p-4 rounded-xl border border-white/30 shadow-2xl"
        >
          <p className="text-white text-sm font-bold mb-2">{label}</p>
          <div className="space-y-1">
            <p className="text-blue-400 flex items-center gap-2">
              <span className="w-3 h-3 bg-blue-400 rounded-full"></span>
              Temperature: {payload[0]?.value}{units === 'imperial' ? '°F' : '°C'}
            </p>
            <p className="text-green-400 flex items-center gap-2">
              <span className="w-3 h-3 bg-green-400 rounded-full"></span>
              Humidity: {payload[1]?.value}%
            </p>
            <p className="text-purple-400 flex items-center gap-2">
              <span className="w-3 h-3 bg-purple-400 rounded-full"></span>
              Wind: {payload[2]?.value} {units === 'imperial' ? 'mph' : 'km/h'}
            </p>
          </div>
        </motion.div>
      );
    }
    return null;
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.6, delay: 0.2 }}
      className="relative overflow-hidden bg-gradient-to-br from-white/20 via-white/10 to-white/5 backdrop-blur-xl rounded-3xl p-8 border border-white/30 shadow-2xl"
    >
      {/* Animated background */}
      <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 via-purple-500/5 to-pink-500/5" />
      
      <div className="relative z-10">
        <motion.h3 
          className="text-white text-2xl font-bold mb-6 bg-gradient-to-r from-blue-300 to-purple-300 bg-clip-text text-transparent"
          whileHover={{ scale: 1.02 }}
        >
          24-Hour Forecast
        </motion.h3>
        
        <div className="h-80 mb-6">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="tempGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#60A5FA" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#60A5FA" stopOpacity={0}/>
                </linearGradient>
                <linearGradient id="humidityGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#34D399" stopOpacity={0.2}/>
                  <stop offset="95%" stopColor="#34D399" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <XAxis 
                dataKey="time" 
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'rgba(255,255,255,0.8)', fontSize: 12 }}
                interval="preserveStartEnd"
              />
              <YAxis 
                axisLine={false}
                tickLine={false}
                tick={{ fill: 'rgba(255,255,255,0.8)', fontSize: 12 }}
              />
              <Tooltip content={<CustomTooltip />} />
              <Area
                type="monotone"
                dataKey="temperature"
                stroke="#60A5FA"
                strokeWidth={3}
                fill="url(#tempGradient)"
                dot={{ fill: '#60A5FA', strokeWidth: 2, r: 5 }}
                activeDot={{ r: 8, stroke: '#60A5FA', strokeWidth: 3, fill: '#1E40AF' }}
              />
              <Line 
                type="monotone" 
                dataKey="humidity" 
                stroke="#34D399" 
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ fill: '#34D399', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: '#34D399', strokeWidth: 2 }}
              />
              <Line 
                type="monotone" 
                dataKey="windSpeed" 
                stroke="#A78BFA" 
                strokeWidth={2}
                strokeDasharray="3 3"
                dot={{ fill: '#A78BFA', strokeWidth: 2, r: 4 }}
                activeDot={{ r: 6, stroke: '#A78BFA', strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <motion.div 
          className="flex justify-center gap-8 flex-wrap"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <motion.div 
            className="flex items-center gap-2"
            whileHover={{ scale: 1.05 }}
          >
            <div className="w-4 h-2 bg-blue-400 rounded-full shadow-lg"></div>
            <span className="text-white/90 text-sm font-medium">Temperature ({units === 'imperial' ? '°F' : '°C'})</span>
          </motion.div>
          <motion.div 
            className="flex items-center gap-2"
            whileHover={{ scale: 1.05 }}
          >
            <div className="w-4 h-0.5 bg-green-400 rounded" style={{ borderTop: '2px dashed #34D399' }}></div>
            <span className="text-white/90 text-sm font-medium">Humidity (%)</span>
          </motion.div>
          <motion.div 
            className="flex items-center gap-2"
            whileHover={{ scale: 1.05 }}
          >
            <div className="w-4 h-0.5 bg-purple-400 rounded" style={{ borderTop: '2px dashed #A78BFA' }}></div>
            <span className="text-white/90 text-sm font-medium">Wind ({units === 'imperial' ? 'mph' : 'km/h'})</span>
          </motion.div>
        </motion.div>
      </div>
    </motion.div>
  );
};