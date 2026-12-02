/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ghost: {
          bg: '#F2EFE9',
          surface: '#FFFcf8',
          raised: '#F6F3EC',
          border: '#DCD6CA',
          line: '#E4DFD5',
          accent: '#D92D20',
          danger: '#D92D20',
          amber: '#B45309',
          green: '#157F54',
          ink: '#141619',
          muted: '#5C6470',
          dim: '#6B7280',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'Segoe UI', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      boxShadow: {
        desk: '0 1px 1px rgba(20,22,25,0.04), 0 8px 24px rgba(20,22,25,0.06)',
        slip: '0 1px 2px rgba(20,22,25,0.06), 0 12px 28px rgba(20,22,25,0.08)',
      },
    },
  },
  plugins: [],
}
