# 框架概览与架构说明

本文档介绍 Phaser 3 游戏框架的整体架构、目录结构和核心能力。

---

## 技术栈

| 技术 | 版本 | 说明 |
|------|------|------|
| **Phaser 3** | 3.60.0 | HTML5 游戏引擎 |
| **Vite** | 4.0.0 | 现代化构建工具 |
| **JavaScript** | ES6+ | 使用模块化开发 |

---

## 目录结构

```
phaser-frame/
├── index.html              # 游戏入口页面
├── package.json            # 项目配置与依赖
├── vite.config.js          # Vite 构建配置
│
├── public/                 # 静态资源目录
│   └── assets/             # 游戏素材（图片、音频等）
│
├── src/                    # 源代码目录
│   ├── main.js             # Phaser 游戏配置与启动
│   ├── assets.js           # 资源加载清单
│   │
│   ├── managers/           # 通用框架管理器
│   │   ├── GameManager.js       # 游戏状态事件总线
│   │   ├── InputManager.js      # 输入管理
│   │   ├── UIManager.js         # UI 组件库
│   │   ├── AudioManager.js      # 音频管理
│   │   ├── PoolManager.js       # 对象池管理
│   │   ├── SceneRouter.js       # 场景路由
│   │   ├── SaveManager.js       # 存档管理
│   │   ├── DebugOverlay.js      # 调试工具
│   │   └── Bridge.js            # 宿主通信桥接
│   │
│   │
│   └── scenes/             # 游戏场景
│       ├── BootScene.js         # 启动场景
│       ├── PreloadScene.js      # 资源加载场景
│       ├── MenuScene.js         # 主菜单场景
│       └── ExampleGameScene.js  # 示例游戏场景
│
└── doc/                    # 文档目录
    ├── assets.md                # 素材清单
    ├── frame.md                 # 框架说明（本文档）
    └── game.md                  # 游戏设计文档
```

---

## 框架能力概览

### 核心管理器（9个）

| 管理器 | 文件路径 | 核心功能 |
|--------|---------|---------|
| **游戏管理器** | `managers/GameManager.js` | 游戏生命周期事件总线（START/PAUSE/RESUME/GAME_OVER） |
| **输入管理器** | `managers/InputManager.js` | 统一键鼠触摸输入接口（xAxis/actionFire） |
| **通信桥接** | `managers/Bridge.js` | iframe/webview 双向消息通信 |
| **音频管理器** | `managers/AudioManager.js` | BGM/音效管理、音量控制、淡入淡出。若无音频要求可以忽略此文件 |
| **UI管理器** | `managers/UIManager.js` | 按钮、对话框、进度条、布局工具 |
| **存档管理器** | `managers/SaveManager.js` | 多槽存档、自动保存、版本迁移 |
| **对象池管理** | `managers/PoolManager.js` | 对象池优化、减少GC压力 |
| **场景路由** | `managers/SceneRouter.js` | 场景切换、6种过渡效果、历史记录 |
| **调试工具** | `managers/DebugOverlay.js` | FPS显示、对象计数、内存监控 |

### 其它模块

| 模块         | 文件路径                | 核心能力                                      |
| ------------ | ----------------------- | --------------------------------------------- |
| 游戏入口     | `src/main.js`           | Phaser 配置、场景注册、屏幕适配、URL 参数支持 |
| 场景管理     | `src/scenes/*.js`       | Boot→Preload→Menu→Game                        |
| 玩家预制体   | `src/prefabs/Player.js` | 可配置物理参数、射击冷却、移动封装            |
| 资源加载清单 | `src/assets.js`         | 提供项目所有可用素材的信息                    |

