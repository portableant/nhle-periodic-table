/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'Outfit',
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'BlinkMacSystemFont',
          'Segoe UI',
          'sans-serif',
        ],
        display: [
          'Fraunces',
          'Georgia',
          'ui-serif',
          'serif',
        ],
        mono: [
          'Space Grotesk',
          'Outfit',
          'ui-sans-serif',
          'sans-serif',
        ],
      },
      boxShadow: {
        tile: '0 2px 6px -1px rgba(15, 23, 42, 0.08), 0 1px 2px rgba(15, 23, 42, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.72)',
        'tile-dark': '0 4px 12px -2px rgba(2, 6, 23, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.12)',
        'tile-hover': '0 14px 28px -8px rgba(15, 23, 42, 0.22), 0 4px 10px -2px rgba(15, 23, 42, 0.1), inset 0 1px 0 rgba(255, 255, 255, 0.85)',
        'risk-glow': '0 0 0 1.5px rgba(245, 158, 11, 0.78), 0 6px 20px -4px rgba(245, 158, 11, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.65)',
        'risk-glow-high': '0 0 0 1.5px rgba(239, 68, 68, 0.85), 0 6px 22px -4px rgba(239, 68, 68, 0.48), inset 0 1px 0 rgba(255, 255, 255, 0.6)',
        glass: '0 8px 32px -8px rgba(15, 23, 42, 0.12), inset 0 1px 0 rgba(255, 255, 255, 0.7)',
      },
    },
  },
  plugins: [],
};
