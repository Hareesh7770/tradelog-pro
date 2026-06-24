/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./pages/**/*.{js,ts,jsx,tsx}','./components/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0a0c10', surface: '#10141c', surface2: '#161b26', surface3: '#1d2535',
        border: '#232b3e', border2: '#2d3a52',
        profit: '#00d4aa', loss: '#ff4566', warning: '#f59e0b',
        crypto: '#a78bfa', nsefo: '#34d399', intraday: '#38bdf8',
        swing: '#fb923c', forex: '#fbbf24', mcx: '#f472b6',
      },
      fontFamily: { mono: ['JetBrains Mono', 'monospace'], sans: ['Space Grotesk', 'sans-serif'] },
    }
  },
  plugins: []
}
