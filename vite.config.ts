import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 纯前端静态站,可一键部署 Vercel / GitHub Pages
export default defineConfig({
  plugins: [react()],
  base: './',
  server: {
    proxy: {
      // 本地开发代理:绕过方舟 coding plan 的 CORS 限制
      // 前端请求 /ark-proxy/... → 转发到方舟真实 host
      '/ark-proxy': {
        target: 'https://ark.cn-beijing.volces.com',
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/ark-proxy/, ''),
      },
    },
  },
})
