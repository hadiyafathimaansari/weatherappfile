import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Thermometer, Wind, Palette, Bell, Check } from 'lucide-react';
import { database, auth } from '../../services/firebase';
import { ref, set, get } from 'firebase/database';

interface SettingsProps {
  isOpen: boolean;
  onClose: () => void;
  onSettingsChange: (settings: UserSettings) => void;
}

export interface UserSettings {
  temperatureUnit: 'celsius' | 'fahrenheit';
  windSpeedUnit: 'ms' | 'mph' | 'kmh';
  theme: 'light' | 'dark' | 'auto';
  pushNotifications: boolean;
}

export const Settings: React.FC<SettingsProps> = ({ isOpen, onClose, onSettingsChange }) => {
  const [settings, setSettings] = useState<UserSettings>({
    temperatureUnit: 'celsius',
    windSpeedUnit: 'kmh',
    theme: 'auto',
    pushNotifications: true
  });
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      loadSettings();
    }
  }, [isOpen]);

  const loadSettings = async () => {
    try {
      // Try to load from localStorage first (works for all users)
      const localSettings = localStorage.getItem('weatherAppSettings');
      if (localSettings) {
        try {
          const parsed = JSON.parse(localSettings);
          setSettings(parsed);
          onSettingsChange(parsed);
        } catch (e) {
          console.warn('Failed to parse localStorage settings:', e);
        }
      }

      // If user is logged in, try to load from Firebase (but don't fail if it doesn't work)
      if (auth.currentUser) {
        try {
          const userRef = ref(database, `users/${auth.currentUser.uid}/settings`);
          const snapshot = await get(userRef);
          if (snapshot.exists()) {
            const firebaseSettings = snapshot.val();
            setSettings(firebaseSettings);
            onSettingsChange(firebaseSettings);
            // Also save to localStorage as backup
            localStorage.setItem('weatherAppSettings', JSON.stringify(firebaseSettings));
          }
        } catch (firebaseError) {
          console.warn('Failed to load settings from Firebase (using localStorage):', firebaseError);
          // Continue with localStorage settings if Firebase fails
        }
      }
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const saveSettings = async () => {
    setLoading(true);
    setError('');
    
    try {
      // Always save to localStorage (works for all users)
      localStorage.setItem('weatherAppSettings', JSON.stringify(settings));
      
      // Try to save to Firebase if user is logged in (non-blocking)
      if (auth.currentUser) {
        try {
          const userRef = ref(database, `users/${auth.currentUser.uid}/settings`);
          await set(userRef, settings);
        } catch (firebaseError: any) {
          // Log but don't fail - localStorage already saved
          console.warn('Failed to save settings to Firebase (saved to localStorage):', firebaseError);
          const errorMessage = firebaseError?.message || 'Failed to sync with cloud';
          setError(`Settings saved locally. Cloud sync failed: ${errorMessage}`);
        }
      }
      
      onSettingsChange(settings);
      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        setError('');
      }, 3000);
    } catch (error: any) {
      console.error('Error saving settings:', error);
      setError(error?.message || 'Failed to save settings');
    } finally {
      setLoading(false);
    }
  };

  const updateSetting = (key: keyof UserSettings, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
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
          className="relative w-full max-w-md bg-white/10 backdrop-blur-xl rounded-3xl border border-white/30 shadow-2xl overflow-hidden"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-white/20">
            <h2 className="text-2xl font-bold text-white">Settings</h2>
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
          <div className="p-6 space-y-6 max-h-96 overflow-y-auto">
            {/* Temperature Unit */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.1 }}
            >
              <div className="flex items-center gap-3 mb-3">
                <Thermometer className="w-5 h-5 text-blue-400" />
                <h3 className="text-white font-semibold">Temperature Unit</h3>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { value: 'celsius', label: 'Celsius (°C)' },
                  { value: 'fahrenheit', label: 'Fahrenheit (°F)' }
                ].map((option) => (
                  <motion.button
                    key={option.value}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => updateSetting('temperatureUnit', option.value)}
                    className={`p-3 rounded-xl border transition-all ${
                      settings.temperatureUnit === option.value
                        ? 'bg-blue-500/30 border-blue-400 text-white'
                        : 'bg-white/5 border-white/20 text-white/70 hover:bg-white/10'
                    }`}
                  >
                    {option.label}
                  </motion.button>
                ))}
              </div>
            </motion.div>

            {/* Wind Speed Unit */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.2 }}
            >
              <div className="flex items-center gap-3 mb-3">
                <Wind className="w-5 h-5 text-green-400" />
                <h3 className="text-white font-semibold">Wind Speed Unit</h3>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'ms', label: 'm/s' },
                  { value: 'mph', label: 'mph' },
                  { value: 'kmh', label: 'km/h' }
                ].map((option) => (
                  <motion.button
                    key={option.value}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => updateSetting('windSpeedUnit', option.value)}
                    className={`p-3 rounded-xl border transition-all ${
                      settings.windSpeedUnit === option.value
                        ? 'bg-green-500/30 border-green-400 text-white'
                        : 'bg-white/5 border-white/20 text-white/70 hover:bg-white/10'
                    }`}
                  >
                    {option.label}
                  </motion.button>
                ))}
              </div>
            </motion.div>

            {/* Theme */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.3 }}
            >
              <div className="flex items-center gap-3 mb-3">
                <Palette className="w-5 h-5 text-purple-400" />
                <h3 className="text-white font-semibold">Theme</h3>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { value: 'light', label: 'Light' },
                  { value: 'dark', label: 'Dark' },
                  { value: 'auto', label: 'Auto' }
                ].map((option) => (
                  <motion.button
                    key={option.value}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => updateSetting('theme', option.value)}
                    className={`p-3 rounded-xl border transition-all ${
                      settings.theme === option.value
                        ? 'bg-purple-500/30 border-purple-400 text-white'
                        : 'bg-white/5 border-white/20 text-white/70 hover:bg-white/10'
                    }`}
                  >
                    {option.label}
                  </motion.button>
                ))}
              </div>
            </motion.div>

            {/* Push Notifications */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Bell className="w-5 h-5 text-yellow-400" />
                  <h3 className="text-white font-semibold">Push Notifications</h3>
                </div>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={() => updateSetting('pushNotifications', !settings.pushNotifications)}
                  className={`relative w-12 h-6 rounded-full transition-colors ${
                    settings.pushNotifications ? 'bg-green-500' : 'bg-white/20'
                  }`}
                >
                  <motion.div
                    animate={{
                      x: settings.pushNotifications ? 24 : 2
                    }}
                    transition={{ type: "spring", stiffness: 500, damping: 30 }}
                    className="absolute top-1 w-4 h-4 bg-white rounded-full shadow-lg"
                  />
                </motion.button>
              </div>
            </motion.div>

            {/* Error Message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-4 bg-yellow-500/20 border border-yellow-400/50 rounded-xl text-yellow-200"
              >
                <div className="text-sm">{error}</div>
              </motion.div>
            )}
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-white/20">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={saveSettings}
              disabled={loading}
              className="w-full py-3 bg-gradient-to-r from-blue-500 to-purple-500 text-white font-semibold rounded-xl hover:from-blue-600 hover:to-purple-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                  className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full"
                />
              ) : saved ? (
                <>
                  <Check className="w-5 h-5" />
                  Saved!
                </>
              ) : (
                'Save Settings'
              )}
            </motion.button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
};