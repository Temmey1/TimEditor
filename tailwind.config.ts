import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        editor: {
          bg: '#080810',
          panel: '#0c0c18',
          bg2: '#0f0f1a',
          bg3: '#161624',
          bg4: '#1e1e30',
        },
      },
    },
  },
};

export default config;
