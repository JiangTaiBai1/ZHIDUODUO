import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    VitePWA({
      registerType: 'autoUpdate',
      // 开发环境不启用 SW，避免拦截本地路由/接口影响调试
      devOptions: { enabled: false },
      includeAssets: ['vite.svg'],
      manifest: {
        name: '植多多 · 植物科普平台',
        short_name: '植多多',
        start_url: '/',
        display: 'standalone',
        background_color: '#FFFFFF',
        theme_color: '#4A785E',
        description: '探索植物世界 · 守护绿色家园',
        icons: [
          // 使用占位图标，后续可替换为实际 PNG（192/512 尺寸）
          { src: '/vite.svg', sizes: '192x192', type: 'image/svg+xml' },
          { src: '/vite.svg', sizes: '512x512', type: 'image/svg+xml' }
        ]
      },
      workbox: {
        // 某些演示图片较大，提升预缓存体积上限到 4MiB，避免构建报错
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp}'],
        navigateFallbackDenylist: [/^\/api\//],
        // 确保前端路由在离线回退到 index.html（仅生产构建时生效）
        navigateFallback: '/index.html',
        runtimeCaching: [
          // 缓存搜索 API 的第一页（staleWhileRevalidate）
          {
            urlPattern: /\/api\/plants\/search\?q=.*(&.*)?(page=1|limit=\d+)?/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'search-first-page-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 // 1 天
              }
            }
          },
          // 缓存分类列表 /plants 请求（用于二级分类页面）
          {
            urlPattern: /\/api\/plants(\?.*)?$/,
            handler: 'StaleWhileRevalidate',
            options: {
              cacheName: 'plants-list-cache',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 }
            }
          },
          // 缓存 3D 模型文件（.glb），优先缓存响应（CacheFirst，存期较长）
          {
            urlPattern: /.*\.glb$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'glb-model-cache',
              expiration: { maxEntries: 50, maxAgeSeconds: 60 * 60 * 24 * 30 } // 30 天
            }
          },
          // 缓存图片资源
          {
            urlPattern: /.*\.(?:png|jpg|jpeg|svg|webp|gif)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'image-cache',
              expiration: { maxEntries: 200, maxAgeSeconds: 60 * 60 * 24 * 30 }
            }
          }
        ]
      }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src')
    }
  },
  server: {
    host: true,
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
        // 保留以 /api 开头的路径供后端路由识别
        // 如果后端不需要前缀，可改为 rewrite: (p) => p.replace(/^\/api/, '')
      }
    }
  }
})
