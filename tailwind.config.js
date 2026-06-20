/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'indigo-deep': '#1e3a5f',
        'gold-warm': '#d4a853',
        'cream': '#f5f0e6',
        'green-ink': '#2d5a3d',
        'green-light': '#7fb896',
        'red-ink': '#7a2e2e',
        'red-light': '#d49494',
        'purple-ink': '#4a2e6b',
        'purple-light': '#b094d4',
      },
      fontFamily: {
        song: ['"Source Han Serif SC"', '"Noto Serif SC"', '"SimSun"', 'serif'],
        hei: ['"Source Han Sans SC"', '"Noto Sans SC"', '"Microsoft YaHei"', 'sans-serif'],
      },
      animation: {
        'slide-down': 'slideDown 0.3s ease-out',
        'scale-in': 'scaleIn 0.15s ease-out',
        'draw-line': 'drawLine 0.2s ease-out forwards',
        'bounce-in': 'bounceIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      keyframes: {
        slideDown: {
          '0%': { transform: 'translateY(-100%)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        scaleIn: {
          '0%': { transform: 'scale(0)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        drawLine: {
          '0%': { strokeDashoffset: '1000' },
          '100%': { strokeDashoffset: '0' },
        },
        bounceIn: {
          '0%': { transform: 'translateY(-50px) scale(0.9)', opacity: '0' },
          '60%': { transform: 'translateY(8px) scale(1.02)', opacity: '1' },
          '100%': { transform: 'translateY(0) scale(1)', opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
