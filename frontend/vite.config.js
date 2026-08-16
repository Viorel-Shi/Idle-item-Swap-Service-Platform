import { defineConfig } from 'vite'
import uni from '@dcloudio/vite-plugin-uni'
import rpxToPx from './rpx-to-px'

const isH5 = process.env.UNI_PLATFORM === 'h5'

export default defineConfig({
  plugins: [uni()],
  css: {
    postcss: {
      plugins: isH5 ? [rpxToPx()] : []
    }
  },
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:3000', changeOrigin: true },
      '/uploads': { target: 'http://localhost:3000', changeOrigin: true },
      '/placeholders': { target: 'http://localhost:3000', changeOrigin: true },
      '/ws': { target: 'ws://localhost:3000', ws: true, changeOrigin: true }
    }
  }
})
