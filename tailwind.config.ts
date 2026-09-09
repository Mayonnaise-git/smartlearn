import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        forest: {
          50: '#f0fdf4',
          100: '#dcfce7',
          200: '#bbf7d0',
          300: '#86efac',
          400: '#4ade80',
          500: '#22c55e',
          600: '#16a34a',
          700: '#15803d',
          800: '#166534',
          900: '#14532d',
          950: '#052e16',
        },
        moss: {
          light: '#e2f4e9',
          base: '#2d6a4f',
          dark: '#081c15',
          card: '#0f241a',
        },
        fairy: {
          glow: '#70e000',
          amber: '#f4a261',
          gold: '#ffb703',
          mana: '#38bdf8',
          violet: '#a855f7',
          sparkle: '#9ef01a',
        },
        darkbg: {
          900: '#07130e',
          800: '#0c1d16',
          700: '#132a20',
          card: '#0e231b',
          border: '#1b3b2d',
        }
      },
      backgroundImage: {
        'fairy-gradient': 'linear-gradient(135deg, rgba(34,197,94,0.15) 0%, rgba(56,189,248,0.1) 100%)',
        'forest-radial': 'radial-gradient(circle at 50% 0%, rgba(74,222,128,0.18), transparent 70%)',
        'quest-card': 'linear-gradient(180deg, rgba(19,42,32,0.85) 0%, rgba(12,29,22,0.95) 100%)',
        'rpg-card': 'linear-gradient(145deg, #0e231b 0%, #081a13 100%)',
      },
      boxShadow: {
        'fairy-glow': '0 0 20px -3px rgba(112, 224, 0, 0.4)',
        'mana-glow': '0 0 20px -3px rgba(56, 189, 248, 0.4)',
        'gold-glow': '0 0 20px -3px rgba(255, 183, 3, 0.4)',
        'card-glow': '0 8px 32px 0 rgba(4, 24, 15, 0.37)',
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 3s ease-in-out infinite',
        'glow-pulse': 'glowPulse 2s ease-in-out infinite alternate',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-6px)' },
        },
        glowPulse: {
          '0%': { opacity: '0.6', filter: 'drop-shadow(0 0 8px rgba(74, 222, 128, 0.4))' },
          '100%': { opacity: '1', filter: 'drop-shadow(0 0 16px rgba(112, 224, 0, 0.8))' },
        }
      }
    },
  },
  plugins: [],
};

export default config;
