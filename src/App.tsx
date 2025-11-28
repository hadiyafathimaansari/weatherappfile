import React, { useState, useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { SplashScreen } from './components/SplashScreen';
import { AuthForm } from './components/auth/AuthForm';
import { Dashboard } from './components/dashboard/Dashboard';
import { AnimatedBackground } from './components/AnimatedBackground';
import { onAuthChange } from './services/firebase';

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [weatherCondition, setWeatherCondition] = useState('clear');

  useEffect(() => {
    const unsubscribe = onAuthChange((authUser) => {
      setUser(authUser);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleSplashComplete = () => {
    setShowSplash(false);
  };

  const handleAuthSuccess = () => {
    // User state will be updated by onAuthChange
  };

  const handleLogout = () => {
    setUser(null);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-900 via-purple-900 to-indigo-900">
        <div className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      <AnimatedBackground weatherCondition={weatherCondition}>
        <AnimatePresence mode="wait">
          {showSplash ? (
            <SplashScreen key="splash" onComplete={handleSplashComplete} />
          ) : !user ? (
            <div key="auth" className="min-h-screen flex items-center justify-center p-4">
              <AuthForm onAuthSuccess={handleAuthSuccess} />
            </div>
          ) : (
            <Dashboard key="dashboard" user={user} onLogout={handleLogout} />
          )}
        </AnimatePresence>
      </AnimatedBackground>
    </div>
  );
}

export default App;