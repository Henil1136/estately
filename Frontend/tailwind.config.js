export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
    colors: {
      forest: { 50: '#EAF0EC', 100: '#DCE8E1', 200: '#BED3C6', 300: '#91B09D', 400: '#5F896F', 500: '#3D6A53', 600: '#24483E', 700: '#1D3B33', 800: '#18322C', 900: '#122721' },
      brass: { 50: '#FBF5E9', 100: '#F5E8C9', 200: '#E8D39C', 300: '#D7B96C', 400: '#C99A54', 500: '#B88746', 600: '#9B7139', 700: '#7E5E32', 800: '#654B2C', 900: '#4D3C26' },
      stone: { 50: '#F8F7F4', 100: '#F1EEE7', 200: '#EAE6DF', 300: '#D8D1C7', 400: '#A69B8B', 500: '#756B60', 600: '#615B53', 700: '#47433D', 800: '#34312D', 900: '#24221F' },
    },
    outlineColor: ({ theme }) => theme('colors'),
    fontFamily: { display: ['Manrope', 'sans-serif'], sans: ['Inter', 'system-ui', 'sans-serif'] },
  } },
  plugins: []
}
