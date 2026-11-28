/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        brand: {
          DEFAULT: '#8B5CF6', // Light/Vibrant Purple
          light: '#A78BFA',
          soft: '#DDD6FE',
          subtle: '#F5F3FF',
          hover: '#7C3AED',
          deep: '#5B21B6',
          accent: '#A78BFA',
          accentHover: '#8B5CF6',
          accentSubtle: '#F5F3FF',
          gold: '#C4B5FD',
        },
        availability: {
          live: '#10B981',
          confirmed: '#8B5CF6',
          required: '#F59E0B',
          oos: '#EF4444',
          unknown: '#6B7280',
        },
        surface: {
          light: '#FFFFFF',
          subtleLight: '#F7F5FF',
          card: '#FFFFFF',
          dark: '#07060B', // Pure Black with subtle purple depth
          cardDark: '#120F1D', // Dark surface with light purple tint
          borderDark: '#27203D',
        },
      },
      fontFamily: {
        sans: ['Inter', '"Noto Sans Gujarati"', '"Noto Sans Devanagari"', 'system-ui', 'sans-serif'],
        hindi: ['"Noto Sans Devanagari"', 'sans-serif'],
        gujarati: ['"Noto Sans Gujarati"', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'radar': 'radar 2.5s cubic-bezier(0, 0.2, 0.8, 1) infinite',
        'shake': 'shake 0.4s ease-in-out',
        'float': 'float 4s ease-in-out infinite',
      },
      keyframes: {
        radar: {
          '0%': { transform: 'scale(0.8)', opacity: '1' },
          '100%': { transform: 'scale(2.4)', opacity: '0' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '20%, 60%': { transform: 'translateX(-8px)' },
          '40%, 80%': { transform: 'translateX(8px)' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
    },
  },
  plugins: [],
};
