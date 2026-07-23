import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 纯前端静态站,可一键部署 Vercel / GitHub Pages
export default defineConfig({
  plugins: [react()],
  base: './',
})
