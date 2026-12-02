import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@spend-guard': path.resolve(__dirname, 'packages/spend-guard/src'),
    },
  },
  test: {
    environment: 'node',
    globals: true,
  },
})
