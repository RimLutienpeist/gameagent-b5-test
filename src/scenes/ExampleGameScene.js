/**
 * 示例游戏场景
 *
 * 这是一个游戏场景的示例模板，展示了如何使用框架提供的各种管理器。
 * 你可以参考这个模板来创建自己的游戏场景。
 */

import { GameManager } from '../managers/GameManager.js';
import { InputManager } from '../managers/InputManager.js';
import { UIManager } from '../managers/UIManager.js';
import { AudioManager } from '../managers/AudioManager.js';
import { PoolManager } from '../managers/PoolManager.js';
import { SaveManager } from '../managers/SaveManager.js';
import { SceneRouter } from '../managers/SceneRouter.js';
import { DebugOverlay } from '../managers/DebugOverlay.js';

export class ExampleGameScene extends Phaser.Scene {
  constructor() {
    super({ key: 'ExampleGameScene' });
  }

  create() {
    console.log('ExampleGameScene created');

    // 获取从路由传递的参数
    const params = this.scene.settings.data || {};
    console.log('Scene params:', params);

    // 初始化暂停状态
    this.isPaused = false;

    // 初始化管理器
    this.initManagers();

    // 创建游戏内容
    this.createGameContent();

    // 创建 UI
    this.createUI();

    // 创建暂停菜单 UI（初始隐藏）
    this.createPauseUI();

    // 设置输入处理
    this.setupInput();

    // 监听游戏事件
    this.setupGameEvents();
  }

  /**
   * 初始化所有管理器
   */
  initManagers() {
    // 输入管理器
    this.inputMgr = new InputManager(this);

    // UI 管理器
    this.uiManager = new UIManager(this);

    // 音频管理器
    this.audioManager = new AudioManager(this);

    // 对象池管理器
    this.poolManager = new PoolManager(this);

    // 场景路由器
    this.router = new SceneRouter(this);

    // 存档管理器
    this.saveManager = new SaveManager({
      storageType: 'local', // 'local' 或 'session'
      useEncryption: false,  // 是否使用加密
      namespace: 'myGame',   // 命名空间
      currentVersion: '1.0.0'
    });

    // 调试工具
    this.debugOverlay = new DebugOverlay(this, {
      visible: true,
      x: 10,
      y: 10
    });
  }

  /**
   * 创建游戏内容
   */
  createGameContent() {
    const { width, height } = this.scale;

    // 添加背景色
    this.cameras.main.setBackgroundColor('#2d2d2d');

    // 添加示例文本
    this.add.text(width / 2, height / 2, '这是一个示例游戏场景\n\n你可以在这里实现你的游戏逻辑', {
      fontSize: '24px',
      color: '#ffffff',
      align: 'center'
    }).setOrigin(0.5);

    // 示例：创建对象池
    // this.poolManager.createPool('bullets', 'bullet_sprite', 50, {
    //   defaultProps: { velocity: 300 },
    //   onActivate: (obj) => obj.setVisible(true),
    //   onDeactivate: (obj) => obj.setVisible(false)
    // });

    // 示例：加载存档
    // const savedData = this.saveManager.load('slot1');
    // if (savedData) {
    //   console.log('Loaded saved data:', savedData);
    // }
  }

  /**
   * 创建 UI
   */
  createUI() {
    const { width, height } = this.scale;

    // 创建暂停按钮
    this.pauseButton = this.uiManager.createButton(
      width - 60,
      30,
      '暂停',
      () => this.togglePause(),
      {
        fontSize: '18px',
        backgroundColor: '#FF9800',
        padding: { x: 20, y: 10 }
      }
    );

    // 创建返回按钮
    this.backButton = this.uiManager.createButton(
      width / 2,
      height - 60,
      '返回菜单',
      () => this.onBackToMenu(),
      {
        fontSize: '20px',
        backgroundColor: '#4CAF50',
        padding: { x: 30, y: 15 }
      }
    );

    // 示例：创建其他 UI 组件
    // const scoreText = this.uiManager.createText(10, 10, 'Score: 0', {
    //   fontSize: '24px',
    //   color: '#ffffff'
    // });

    // const progressBar = this.uiManager.createProgressBar(
    //   width / 2,
    //   height - 120,
    //   200,
    //   20,
    //   {
    //     backgroundColor: 0x555555,
    //     fillColor: 0x00ff00,
    //     borderColor: 0xffffff,
    //     borderWidth: 2
    //   }
    // );
  }

  /**
   * 创建暂停菜单 UI
   */
  createPauseUI() {
    const { width, height } = this.scale;

    // 创建暂停菜单容器
    this.pauseMenuContainer = this.add.container(0, 0);
    this.pauseMenuContainer.setDepth(1000);

    // 半透明背景遮罩
    const overlay = this.add.rectangle(0, 0, width, height, 0x000000, 0.7);
    overlay.setOrigin(0, 0);
    this.pauseMenuContainer.add(overlay);

    // 暂停标题
    const pauseTitle = this.add.text(
      width / 2,
      height * 0.3,
      '游戏已暂停',
      {
        fontSize: '48px',
        color: '#ffffff',
        fontStyle: 'bold'
      }
    ).setOrigin(0.5);
    this.pauseMenuContainer.add(pauseTitle);

    // 继续按钮
    const resumeButton = this.uiManager.createButton(
      width / 2,
      height * 0.5,
      '继续游戏',
      () => this.togglePause(),
      {
        fontSize: '24px',
        backgroundColor: '#4CAF50',
        padding: { x: 40, y: 20 }
      }
    );
    this.pauseMenuContainer.add(resumeButton.container);

    // 返回菜单按钮
    const menuButton = this.uiManager.createButton(
      width / 2,
      height * 0.65,
      '返回主菜单',
      () => {
        this.isPaused = false;
        this.onBackToMenu();
      },
      {
        fontSize: '24px',
        backgroundColor: '#f44336',
        padding: { x: 40, y: 20 }
      }
    );
    this.pauseMenuContainer.add(menuButton.container);

    // 初始隐藏暂停菜单
    this.pauseMenuContainer.setVisible(false);
  }

  /**
   * 设置输入处理
   */
  setupInput() {
    // 可以在这里设置自定义键位绑定
    // this.inputMgr.addKeyBinding('jump', 'SPACE');

    // 添加 ESC 键暂停功能
    this.input.keyboard.on('keydown-ESC', () => {
      this.togglePause();
    });
  }

  /**
   * 设置游戏事件监听
   */
  setupGameEvents() {
    // 监听宿主暂停事件
    GameManager.on(GameManager.EVT.PAUSE, this.onHostPause, this);

    // 监听宿主恢复事件
    GameManager.on(GameManager.EVT.RESUME, this.onHostResume, this);
  }

  /**
   * 宿主暂停回调
   */
  onHostPause() {
    console.log('Game paused by host');
    this.scene.pause();
    this.audioManager.pauseBGM();
  }

  /**
   * 宿主恢复回调
   */
  onHostResume() {
    console.log('Game resumed by host');
    this.scene.resume();
    this.audioManager.resumeBGM();
  }

  /**
   * 切换暂停状态
   */
  togglePause() {
    this.isPaused = !this.isPaused;

    if (this.isPaused) {
      // 暂停游戏
      this.physics.pause();
      this.pauseMenuContainer.setVisible(true);
      this.audioManager.pauseBGM();

      // 更新暂停按钮文本
      if (this.pauseButton && this.pauseButton.textObj) {
        this.pauseButton.textObj.setText('继续');
      }
    } else {
      // 恢复游戏
      this.physics.resume();
      this.pauseMenuContainer.setVisible(false);
      this.audioManager.resumeBGM();

      // 更新暂停按钮文本
      if (this.pauseButton && this.pauseButton.textObj) {
        this.pauseButton.textObj.setText('暂停');
      }
    }

    console.log('Game paused:', this.isPaused);
  }

  /**
   * 返回菜单
   */
  onBackToMenu() {
    // 使用路由器切换场景，可以添加过渡效果
    this.router.goto('MenuScene', {}, {
      transition: 'fade',
      duration: 500
    });
  }

  /**
   * 更新循环
   */
  update(time, delta) {
    // 采样输入
    const input = this.inputMgr.sample();

    // 根据输入更新游戏逻辑
    // if (input.actionFire.justPressed) {
    //   console.log('Fire button pressed!');
    // }

    // if (input.xAxis !== 0 || input.yAxis !== 0) {
    //   console.log('Movement:', input.xAxis, input.yAxis);
    // }

    // 更新调试信息
    // this.debugOverlay.addCustomInfo('Time', Math.floor(time / 1000));
  }

  /**
   * 场景关闭时清理
   */
  shutdown() {
    // 移除事件监听
    GameManager.off(GameManager.EVT.PAUSE, this.onHostPause, this);
    GameManager.off(GameManager.EVT.RESUME, this.onHostResume, this);

    // 清理管理器
    if (this.poolManager) {
      this.poolManager.destroyAll();
    }

    if (this.debugOverlay) {
      this.debugOverlay.destroy();
    }
  }
}
