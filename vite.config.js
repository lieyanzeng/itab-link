import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // 相对路径引用资源，保证产物在 chrome-extension:// 协议下正常加载
  base: './',
  plugins: [react()],
  server: { host: '0.0.0.0', open: false },
})
