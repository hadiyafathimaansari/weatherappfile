import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Download, Calendar, FileText, FileSpreadsheet, File, Check } from 'lucide-react';
import { WeatherService } from '../../services/weather';
import { auth, database } from '../../services/firebase';
import { ref, push } from 'firebase/database';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentLocation: { lat: number; lon: number };
}

export const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose, currentLocation }) => {
  const [startDate, setStartDate] = useState(() => {
    const date = new Date();
    date.setDate(date.getDate() - 7);
    return date.toISOString().split('T')[0];
  });
  const [endDate, setEndDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });
  const [format, setFormat] = useState<'csv' | 'excel' | 'pdf'>('csv');
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [downloadUrl, setDownloadUrl] = useState('');
  const [exported, setExported] = useState(false);
  const [error, setError] = useState('');

  const formatOptions = [
    { value: 'csv', label: 'CSV', icon: FileText, description: 'Comma-separated values' },
    { value: 'excel', label: 'Excel', icon: FileSpreadsheet, description: 'Microsoft Excel format' },
    { value: 'pdf', label: 'PDF', icon: File, description: 'Portable document format' }
  ];

  const handleExport = async () => {
    // Allow export without requiring auth; just skip metadata save if no user

    setLoading(true);
    setProgress(0);
    setExported(false);
    setError('');

    try {
      // Simulate progress
      const progressInterval = setInterval(() => {
        setProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      // Calculate date range
      const start = new Date(startDate);
      let end = new Date(endDate);
      const today = new Date();
      const yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);

      // Clamp end date to yesterday and validate order
      if (end > yesterday) end = yesterday;
      if (start > end) {
        alert('Start date must be before or equal to end date.');
        setLoading(false);
        clearInterval(progressInterval);
        return;
      }
      const daysDiff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));

      if (daysDiff > 31) {
        alert('Export range cannot exceed 31 days. Please select a shorter range.');
        setLoading(false);
        clearInterval(progressInterval);
        return;
      }

      // Fetch historical weather data
      console.log('Fetching weather data for:', {
        lat: currentLocation.lat,
        lon: currentLocation.lon,
        startDate: start.toISOString().split('T')[0],
        endDate: end.toISOString().split('T')[0]
      });
      
      const weatherData = await WeatherService.getHistoricalWeather(
        currentLocation.lat,
        currentLocation.lon,
        start.toISOString().split('T')[0],
        end.toISOString().split('T')[0]
      );
      
      console.log('Weather data received:', weatherData);

      clearInterval(progressInterval);
      setProgress(100);

      // Generate export file
      let content = '';
      let filename = '';
      let mimeType = '';

      if (format === 'csv') {
        content = generateCSV(weatherData);
        filename = `weather-export-${startDate}-to-${endDate}.csv`;
        mimeType = 'text/csv';
      } else if (format === 'excel') {
        // For demo purposes, we'll generate CSV format
        // In production, you'd use a library like xlsx
        content = generateCSV(weatherData);
        filename = `weather-export-${startDate}-to-${endDate}.csv`;
        mimeType = 'text/csv';
      } else if (format === 'pdf') {
        content = generatePDFContent(weatherData);
        filename = `weather-report-${startDate}-to-${endDate}.txt`;
        mimeType = 'text/plain';
      }

      // Create download link
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      setDownloadUrl(url);

      // Save export metadata to Firebase if logged in (non-blocking)
      if (auth.currentUser) {
        try {
          const exportRef = ref(database, `users/${auth.currentUser.uid}/exports`);
          await push(exportRef, {
            startDate,
            endDate,
            format,
            filename,
            createdAt: new Date().toISOString(),
            status: 'completed'
          });
        } catch (firebaseError) {
          // Log but don't fail the export if Firebase write fails
          console.warn('Failed to save export metadata to Firebase:', firebaseError);
        }
      }

      setExported(true);

      // Auto-download after generation
      setTimeout(() => {
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }, 200);
    } catch (error) {
      console.error('Export error:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      setError(`Export failed: ${errorMessage}`);
      alert(`Export failed: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  const safeNumber = (n: any) => {
    const num = typeof n === 'number' ? n : Number(n);
    return Number.isFinite(num) ? num.toFixed(1) : '';
  };

  const generateCSV = (data: any[]) => {
    const headers = ['Time', 'Temperature (°C)', 'Humidity (%)', 'Wind Speed (km/h)'];
    const rows = data
      .filter(item => item && item.time && item.temperature != null && item.humidity != null && item.windSpeed != null)
      .map(item => [
        item.time,
        safeNumber(item.temperature),
        safeNumber(item.humidity),
        safeNumber(item.windSpeed)
      ]);
    
    return [headers, ...rows].map(row => row.join(',')).join('\n');
  };

  const generatePDFContent = (data: any[]) => {
    const valid = data.filter(item => item && item.temperature != null && item.humidity != null && item.windSpeed != null);
    const avg = (arr: number[]) => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length) : 0;
    const avgTemp = avg(valid.map((d: any) => Number(d.temperature))).toFixed(1);
    const avgHum = avg(valid.map((d: any) => Number(d.humidity))).toFixed(1);
    const avgWind = avg(valid.map((d: any) => Number(d.windSpeed))).toFixed(1);

    const summary = `Weather Report
Location: ${currentLocation.lat.toFixed(2)}, ${currentLocation.lon.toFixed(2)}
Period: ${startDate} to ${endDate}
Generated: ${new Date().toLocaleString()}

Summary Statistics:
- Average Temperature: ${avgTemp}°C
- Average Humidity: ${avgHum}%
- Average Wind Speed: ${avgWind} km/h

Detailed Data:
${valid.map((item: any) => `${item.time}: ${safeNumber(item.temperature)}°C, ${safeNumber(item.humidity)}%, ${safeNumber(item.windSpeed)} km/h`).join('\n')}
`;
    return summary;
  };

  const downloadFile = () => {
    if (downloadUrl) {
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `weather-export-${startDate}-to-${endDate}.${format === 'excel' ? 'csv' : format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
      >
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={onClose}
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.9, y: 20 }}
          className="relative w-full max-w-lg bg-white/10 backdrop-blur-xl rounded-3xl border border-white/30 shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-white/20">
            <div className="flex items-center gap-3">
              <Download className="w-6 h-6 text-blue-400" />
              <h2 className="text-2xl font-bold text-white">Export Weather Data</h2>
            </div>
            <motion.button
              whileHover={{ scale: 1.1, rotate: 90 }}
              whileTap={{ scale: 0.9 }}
              onClick={onClose}
              className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors"
            >
              <X className="w-5 h-5 text-white" />
            </motion.button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* Date Range */}
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-3">
                <Calendar className="w-5 h-5 text-green-400" />
                <h3 className="text-white font-semibold">Date Range (Max 31 days)</h3>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-white/70 text-sm mb-2">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full p-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50"
                  />
                </div>
                <div>
                  <label className="block text-white/70 text-sm mb-2">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full p-3 bg-white/10 border border-white/20 rounded-xl text-white focus:outline-none focus:ring-2 focus:ring-blue-400/50"
                  />
                </div>
              </div>
            </div>

            {/* Format Selection */}
            <div>
              <h3 className="text-white font-semibold mb-3">Export Format</h3>
              <div className="grid grid-cols-3 gap-3">
                {formatOptions.map((option) => {
                  const Icon = option.icon;
                  return (
                    <motion.button
                      key={option.value}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => setFormat(option.value as any)}
                      className={`p-4 rounded-xl border transition-all text-center ${
                        format === option.value
                          ? 'bg-blue-500/30 border-blue-400 text-white'
                          : 'bg-white/5 border-white/20 text-white/70 hover:bg-white/10'
                      }`}
                    >
                      <Icon className="w-6 h-6 mx-auto mb-2" />
                      <div className="font-medium">{option.label}</div>
                      <div className="text-xs opacity-70">{option.description}</div>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            {/* Progress */}
            {loading && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="space-y-3"
              >
                <div className="flex items-center justify-between text-white">
                  <span>Generating export...</span>
                  <span>{progress}%</span>
                </div>
                <div className="w-full bg-white/20 rounded-full h-2">
                  <motion.div
                    className="bg-gradient-to-r from-blue-500 to-purple-500 h-2 rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${progress}%` }}
                    transition={{ duration: 0.3 }}
                  />
                </div>
              </motion.div>
            )}

            {/* Error Message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-red-500/20 border border-red-400/50 rounded-xl text-red-200"
              >
                <div className="font-medium mb-2">Export Error</div>
                <div className="text-sm">{error}</div>
              </motion.div>
            )}

            {/* Download Button */}
            {exported && downloadUrl && (
              <motion.button
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={downloadFile}
                className="w-full py-3 bg-gradient-to-r from-green-500 to-blue-500 text-white font-semibold rounded-xl hover:from-green-600 hover:to-blue-600 transition-all flex items-center justify-center gap-2"
              >
                <Check className="w-5 h-5" />
                Download File
              </motion.button>
            )}
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-white/20">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={handleExport}
              disabled={loading || exported}
              className="w-full py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold rounded-xl hover:from-blue-600 hover:to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                />
              ) : (
                <>
                  <Download className="w-5 h-5" />
                  {exported ? 'Export Complete' : 'Generate Export'}
                </>
              )}
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};