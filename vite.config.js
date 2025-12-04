import { defineConfig } from 'vite';

export default defineConfig({
  // 基础路径配置（支持相对路径部署）
  base: './',

  // Vite 开发服务器配置
  server: {
    host: '0.0.0.0', // 监听所有地址，便于在局域网设备上调试
    port: 8000,      // 开发服务器端口 (可根据需要修改)
    open: false      // 启动时不自动打开浏览器
  },

  // 构建配置
  build: {
    target: 'es2015',        // 目标浏览器
    outDir: 'dist',          // 输出目录
    assetsDir: 'assets',     // 资源目录
    sourcemap: true,        // 生产环境不生成 sourcemap
    minify: 'esbuild',       // 使用 esbuild 压缩（更快）
    chunkSizeWarningLimit: 1000,  // chunk 大小警告阈值（KB）

    // Rollup 配置
    rollupOptions: {
      output: {
        // 手动分包配置
        manualChunks: {
          // 将 Phaser 单独打包
          'phaser': ['phaser'],

          // 将管理器分组打包
          'managers': [
            './src/managers/AudioManager.js',
            './src/managers/UIManager.js',
            './src/managers/DebugOverlay.js',
            './src/managers/SaveManager.js',
            './src/managers/PoolManager.js',
            './src/managers/SceneRouter.js'
          ],

          // 将场景分组打包
          'scenes': [
            './src/scenes/BootScene.js',
            './src/scenes/PreloadScene.js',
            './src/scenes/MenuScene.js',
            './src/scenes/GameScene.js'
          ],

          // 将游戏工具库分组打包
          'utils': [
            './src/utils/Grid.js',
            './src/utils/AStar.js',
            './src/utils/BulletManager.js',
            './src/utils/CardDeck.js',
            './src/utils/AnimationHelper.js'
          ]
        },

        // 自定义 chunk 文件名
        chunkFileNames: 'assets/js/[name]-[hash].js',
        entryFileNames: 'assets/js/[name]-[hash].js',
        assetFileNames: 'assets/[ext]/[name]-[hash].[ext]'
      }
    },

    // ESBuild 压缩配置
    esbuildOptions: {
      drop: ['debugger'],  // 移除 debugger
      pure: ['console.debug']  // 移除 console.debug
    }
  },

  // 优化配置
  optimizeDeps: {
    include: ['phaser']  // 预构建依赖
  },

  // 解析配置
  resolve: {
    alias: {
      // 可以在这里添加路径别名
      // '@': '/src',
      // '@managers': '/src/managers',
      // '@scenes': '/src/scenes'
    }
  }
});