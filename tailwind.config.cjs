const BLUE = { 50: '#EEF7FC', 100: '#CCE7F5', 200: '#B8DDF3', 300: '#7DBDF9', 400: '#3C98FA', 500: '#0076F9', 600: '#0076F9', 700: '#0059BA', 800: '#003A8D', 900: '#003A8D', 950: '#002D6E' };
const YEL = { 50: '#FEF9E7', 100: '#FDF3D2', 200: '#F9E4A0', 300: '#F4D468', 400: '#EFB918', 500: '#EFB918', 600: '#C99A10', 700: '#8C6A00', 800: '#6B5000', 900: '#4A3800', 950: '#332700' };
const RED = { 50: '#FCEFED', 100: '#FAE2DE', 200: '#F2BDB5', 300: '#E5897D', 400: '#D95848', 500: '#CA3625', 600: '#CA3625', 700: '#A82A1B', 800: '#832115', 900: '#5E180F', 950: '#40100A' };
const ORG = { 50: '#FEF3EA', 100: '#FDE4D2', 200: '#FBCBA8', 300: '#F8A872', 400: '#F68B45', 500: '#F47920', 600: '#F47920', 700: '#AF5512', 800: '#783A0C', 900: '#5A2C09', 950: '#3E1E06' };
const NEU = { 50: '#F7F7F8', 100: '#F0F1F2', 200: '#E6E7E8', 300: '#D3D5D7', 400: '#A5A8AB', 500: '#7C7F83', 600: '#5B5E62', 700: '#3E4043', 800: '#2A2B2D', 900: '#191919', 950: '#101010' };
module.exports = {
  content: ['./web/index.html', './web/js/*.js'],
  theme: {
    extend: {
      colors: {
        bkBlue: '#0076F9', bkBlueLight: '#0059BA', bkBlueDark: '#003A8D', bkBlueTint: '#CCE7F5',
        bkOrange: '#F47920', bkOrangeTint: '#FDE4D2', bkOrangeDark: '#AF5512',
        bkYellow: '#EFB918', bkYellowTint: '#FDF3D2', bkRed: '#CA3625', bkRedTint: '#FAE2DE',
        bkBlack: '#191919', bkGray: '#E6E7E8', bkBg: '#EEF6FB',
        // semua skala warna bawaan dipetakan ke palet brand supaya tidak ada warna di luar guideline
        blue: BLUE, sky: BLUE, cyan: BLUE, indigo: BLUE, violet: BLUE, purple: BLUE, emerald: BLUE, green: BLUE, teal: BLUE, lime: BLUE,
        amber: YEL, yellow: YEL, red: RED, rose: RED, pink: RED, orange: ORG,
        slate: NEU, gray: NEU, zinc: NEU, stone: NEU, neutral: NEU
      },
      fontFamily: {
        sans: ['DM Sans', 'system-ui', 'sans-serif'],
        serif: ['Lora', 'Georgia', 'serif']
      }
    }
  }
};
