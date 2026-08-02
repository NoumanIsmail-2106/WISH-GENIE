/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'maroon': '#8B2A5C',
        'maroon-light': '#A54C76',
        'gold': '#D4AF37',
        'gold-light': '#E8D48B',
        'dark-purple': '#2D1B3D',
        'soft-purple': '#5A4A6E',
      },
      fontFamily: {
        'berkshire': ['"Berkshire Swash"', 'cursive'],
        'josefin': ['"Josefin Sans"', 'sans-serif'],
      },
      borderRadius: {
        '40px': '40px',
        '28px': '28px',
      },
      animation: {
        'float': 'floatSoft 6s ease-in-out infinite',
        'float-card': 'floatCard 5s ease-in-out infinite',
        'pulse-glow': 'pulseGlow 2s infinite',
        'count-up': 'countUp 0.5s ease-out',
      },
      keyframes: {
        floatSoft: {
          '0%, 100%': { transform: 'translateY(0px) scale(1)', opacity: '0.3' },
          '50%': { transform: 'translateY(-20px) scale(1.05)', opacity: '0.5' },
        },
        floatCard: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-8px)' },
        },
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 0 0 rgba(139, 42, 92, 0.4)' },
          '50%': { boxShadow: '0 0 0 15px rgba(139, 42, 92, 0)' },
        },
      },
    },
  },
  plugins: [],
}