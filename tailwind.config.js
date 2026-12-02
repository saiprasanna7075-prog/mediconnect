/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // Deep Patient theme (Sapphire & Midnight Indigo)
        patient: {
          50: '#eef2ff',
          100: '#e0e7ff',
          400: '#818cf8',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#312e81',
          900: '#1e1b4b',
          950: '#0b0f19',
          card: '#111827',
          cardHover: '#161f33',
          border: '#1f2a44',
          accent: '#38bdf8'
        },
        // Deep Doctor theme (Cyan & Cyber Emerald / Teal)
        doctor: {
          50: '#ecfeff',
          100: '#cffafe',
          400: '#22d3ee',
          500: '#06b6d4',
          600: '#0891b2',
          700: '#0e7490',
          800: '#155e75',
          900: '#164e63',
          950: '#051217',
          card: '#0a1d24',
          cardHover: '#0f2730',
          border: '#163b47',
          accent: '#10b981'
        },
        // Deep Hospital Admin theme (Royal Slate & Obsidian)
        hospital: {
          50: '#f5f3ff',
          100: '#ede9fe',
          400: '#a78bfa',
          500: '#8b5cf6',
          600: '#7c3aed',
          700: '#6d28d9',
          800: '#5b21b6',
          900: '#4c1d95',
          950: '#090814',
          card: '#121124',
          cardHover: '#191833',
          border: '#262447',
          accent: '#f43f5e'
        }
      },
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        'glow-patient': '0 0 25px -5px rgba(99, 102, 241, 0.45)',
        'glow-doctor': '0 0 25px -5px rgba(6, 182, 212, 0.45)',
        'glow-hospital': '0 0 25px -5px rgba(139, 92, 246, 0.45)',
        'glow-emerald': '0 0 25px -5px rgba(16, 185, 129, 0.45)',
      },
      animation: {
        'pulse-subtle': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        }
      }
    },
  },
  plugins: [],
}
