/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        terracotta: {
          DEFAULT: '#C85A32',
          50: '#FDF4F0',
          100: '#FAE4DA',
          200: '#F4C5B1',
          300: '#EB9F80',
          400: '#DE7750',
          500: '#C85A32',
          600: '#B04824',
          700: '#8F391C',
          800: '#6F2D18',
          900: '#532314',
        },
        indigoHeritage: {
          DEFAULT: '#1E2A4A',
          50: '#EEF1F7',
          100: '#D6DDEA',
          200: '#AEBBD4',
          300: '#8297BC',
          400: '#5570A0',
          500: '#354C78',
          600: '#1E2A4A',
          700: '#17203A',
          800: '#11172B',
          900: '#0B0F1C',
        },
        ivory: {
          DEFAULT: '#FAF6F0',
          50: '#FFFDF9',
          100: '#FAF6F0',
          200: '#F2EAE0',
          300: '#E5D8C6',
          400: '#D3BFA4',
        },
        mustard: {
          DEFAULT: '#D99B26',
          50: '#FDF8EB',
          100: '#FAF0D1',
          200: '#F4DF9F',
          300: '#ECC968',
          400: '#E3B23E',
          500: '#D99B26',
          600: '#BA7E18',
          700: '#946014',
        },
        charcoal: {
          DEFAULT: '#222222',
          light: '#4A4640',
          muted: '#6E685F',
        },
      },
      fontFamily: {
        serif: ['"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        heritage: '0 10px 30px -10px rgba(30, 42, 74, 0.12)',
        warm: '0 12px 32px -12px rgba(200, 90, 50, 0.18)',
      },
    },
  },
  plugins: [],
};
