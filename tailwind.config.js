/** @type {import('tailwindcss').Config} */
const cnamPalette = {
  corporate: '#009DE0',
  blue: '#009DE0',
  'blue-hover': '#0084BD',
  'blue-dark': '#005F8C',
  'blue-light': '#33B5EB',
  'blue-soft': '#E6F6FD',
  dark: '#0F172A',
  ink: '#0F172A',
  secondary: '#475569',
  muted: '#64748B',
  subtle: '#94A3B8',
  bg: '#F7F9FB',
  surface: '#FFFFFF',
  'surface-subtle': '#F8FAFC',
  border: '#E5E9F0',
  'border-strong': '#CBD5E1',
  'border-light': '#EEF2F6',
  green: '#009A44',
  'green-dark': '#007A36',
  'green-soft': '#ECFDF3',
  orange: '#EF7F01',
  'orange-soft': '#FFF5E8',
  gold: '#EF7F01',
  sand: '#F7F9FB',
};

export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        cnam: cnamPalette,
        cnps: cnamPalette,
        operator: {
          wave: '#009FE3',
          'wave-bg': '#E6F6FD',
          mtn: '#FFCB05',
          orange: '#EF7F01',
          moov: '#005CA9',
        },
      },
      fontFamily: {
        display: ['Gobold', 'Barlow Condensed', 'Inter', 'sans-serif'],
        sans: ['Inter', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        'hairline': '0 0 0 1px rgba(15, 23, 42, 0.06)',
        'card': '0 1px 2px rgba(15, 23, 42, 0.04), 0 0 0 1px rgba(15, 23, 42, 0.05)',
        'card-hover': '0 4px 12px -2px rgba(0, 157, 224, 0.08), 0 0 0 1px rgba(0, 157, 224, 0.12)',
        'elevated': '0 12px 32px -8px rgba(15, 23, 42, 0.12), 0 2px 6px -1px rgba(15, 23, 42, 0.05)',
        'button': '0 1px 2px rgba(0, 132, 189, 0.16)',
        'focus-brand': '0 0 0 3px rgba(0, 157, 224, 0.18)',
      },
      borderRadius: {
        'xl': '0.75rem',
        '2xl': '1rem',
      },
    },
  },
  plugins: [],
};
