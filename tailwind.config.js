import lowColor from './tailwind.low-color.cjs'

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx,vue,html}'],
  darkMode: ['class'],
  theme: {
    extend: {
      textColor: lowColor.textColors,
      maxWidth: {
        '8xl': '100rem',
      },
      colors: {
        ...lowColor.colors,
        background: {
          DEFAULT: 'hsl(var(--background))',
          dark: 'hsl(var(--background))',
          hover: 'hsl(var(--background))',
        },
        body: {
          DEFAULT: 'hsl(var(--body))',
          dark: 'hsl(var(--body))',
          hover: 'hsl(var(--background))',
        },
        sidebar: {
          DEFAULT: 'hsl(var(--sidebar))',
          dark: 'hsl(var(--sidebar))',
          hover: 'hsl(var(--background))',
          foreground: 'hsl(var(--sidebar-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          dark: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        border: 'hsl(var(--border))',
        text: {
          DEFAULT: '#111827',
          dark: 'hsl(var(--foreground))',
        },
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          dark: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          dark: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        success: {
          DEFAULT: 'hsl(var(--success))',
          dark: 'hsl(var(--success))',
        },
        warning: {
          DEFAULT: 'hsl(var(--warning))',
          dark: 'hsl(var(--warning))',
        },
        danger: {
          DEFAULT: 'hsl(var(--danger))',
          dark: 'hsl(var(--danger))',
        },
        info: {
          DEFAULT: 'hsl(var(--info))',
          dark: 'hsl(var(--info))',
        },
        foreground: 'hsl(var(--foreground))',
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        chart: {
          1: 'hsl(var(--chart-1))',
          2: 'hsl(var(--chart-2))',
          3: 'hsl(var(--chart-3))',
          4: 'hsl(var(--chart-4))',
          5: 'hsl(var(--chart-5))',
        },
      },
      borderRadius: {
        sm: 'calc(var(--radius) * 0.5)',
        md: 'calc(var(--radius) * 0.75)',
        lg: 'var(--radius)',
        xl: 'calc(var(--radius) * 1.5)',
        '2xl': 'calc(var(--radius) * 2)',
        '3xl': 'calc(var(--radius) * 3)',
      },
    },
  },
  plugins: [require('tailwindcss-animate'), lowColor.plugin],
}
