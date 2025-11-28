import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';

interface AnimatedBackgroundProps {
  weatherCondition?: string;
  intensity?: number;
  children?: React.ReactNode;
}

export const AnimatedBackground: React.FC<AnimatedBackgroundProps> = ({
  weatherCondition = 'clear',
  intensity = 0.5,
  children
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationIdRef = useRef<number>();
  const particlesRef = useRef<Particle[]>([]);

  interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    opacity: number;
    type: 'neural' | 'weather';
    hue: number;
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Initialize particles
    const initParticles = () => {
      particlesRef.current = [];
      const particleCount = Math.min(150, Math.floor(canvas.width * canvas.height / 8000));
      
      for (let i = 0; i < particleCount; i++) {
        particlesRef.current.push({
          x: Math.random() * canvas.width,
          y: Math.random() * canvas.height,
          vx: (Math.random() - 0.5) * 0.5,
          vy: (Math.random() - 0.5) * 0.5,
          size: Math.random() * 3 + 1,
          opacity: Math.random() * 0.8 + 0.2,
          type: Math.random() > 0.7 ? 'weather' : 'neural',
          hue: getWeatherHue(weatherCondition)
        });
      }
    };

    const getWeatherHue = (condition: string): number => {
      const hues: { [key: string]: number } = {
        'clear': 200,
        'cloudy': 220,
        'rain': 240,
        'snow': 200,
        'thunderstorm': 280,
        'fog': 180
      };
      return hues[condition] || 200;
    };

    const getWeatherGradient = (condition: string): [string, string] => {
      const gradients: { [key: string]: [string, string] } = {
        'clear': ['#1e3a8a', '#3b82f6'],
        'cloudy': ['#374151', '#6b7280'],
        'rain': ['#1e40af', '#3730a3'],
        'snow': ['#1e293b', '#475569'],
        'thunderstorm': ['#111827', '#374151'],
        'fog': ['#374151', '#4b5563']
      };
      return gradients[condition] || gradients['clear'];
    };

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Draw gradient background
      const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
      const [color1, color2] = getWeatherGradient(weatherCondition);
      gradient.addColorStop(0, color1);
      gradient.addColorStop(1, color2);
      ctx.fillStyle = gradient;
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Update and draw particles
      particlesRef.current.forEach((particle, index) => {
        // Update position
        particle.x += particle.vx;
        particle.y += particle.vy;

        // Weather-specific particle behavior
        if (weatherCondition === 'rain') {
          particle.vy += 0.1;
          particle.vx += (Math.random() - 0.5) * 0.02;
        } else if (weatherCondition === 'snow') {
          particle.vy += 0.02;
          particle.vx += Math.sin(Date.now() * 0.001 + index) * 0.01;
        }

        // Wrap around screen
        if (particle.x < 0) particle.x = canvas.width;
        if (particle.x > canvas.width) particle.x = 0;
        if (particle.y < 0) particle.y = canvas.height;
        if (particle.y > canvas.height) particle.y = 0;

        // Draw particle
        ctx.save();
        ctx.globalAlpha = particle.opacity;
        
        if (particle.type === 'neural') {
          // Neural network node
          ctx.fillStyle = `hsl(${particle.hue}, 60%, 70%)`;
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
          ctx.fill();
          
          // Pulsing effect
          const pulse = Math.sin(Date.now() * 0.003 + index) * 0.5 + 0.5;
          ctx.strokeStyle = `hsl(${particle.hue}, 80%, ${60 + pulse * 20}%)`;
          ctx.lineWidth = 1;
          ctx.stroke();
        } else {
          // Weather particle
          ctx.fillStyle = `hsl(${particle.hue + 30}, 40%, 80%)`;
          ctx.beginPath();
          ctx.arc(particle.x, particle.y, particle.size * 0.8, 0, Math.PI * 2);
          ctx.fill();
        }
        
        ctx.restore();

        // Draw connections between nearby neural particles
        if (particle.type === 'neural') {
          particlesRef.current.forEach((otherParticle, otherIndex) => {
            if (otherIndex <= index || otherParticle.type !== 'neural') return;
            
            const dx = particle.x - otherParticle.x;
            const dy = particle.y - otherParticle.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 120) {
              ctx.save();
              ctx.globalAlpha = (1 - distance / 120) * 0.2;
              ctx.strokeStyle = `hsl(${particle.hue}, 50%, 60%)`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(particle.x, particle.y);
              ctx.lineTo(otherParticle.x, otherParticle.y);
              ctx.stroke();
              ctx.restore();
            }
          });
        }
      });

      animationIdRef.current = requestAnimationFrame(animate);
    };

    initParticles();
    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      if (animationIdRef.current) {
        cancelAnimationFrame(animationIdRef.current);
      }
    };
  }, [weatherCondition, intensity]);

  return (
    <div className="fixed inset-0 overflow-hidden">
      <canvas
        ref={canvasRef}
        className="absolute inset-0"
        style={{ background: 'transparent' }}
      />
      {children}
    </div>
  );
};