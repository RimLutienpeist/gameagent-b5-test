/**
 * SceneRouter - 场景路由器
 *
 * 功能：
 * - 场景切换管理
 * - 参数传递
 * - 过场动画（淡入淡出/滑动/缩放）
 * - 历史记录（返回上一场景）
 * - 场景缓存
 * - 加载屏幕
 *
 * 使用示例：
 * const router = new SceneRouter(scene);
 * router.goto('Game', { level: 2 }, { transition: 'fade', duration: 500 });
 * router.back();
 * const params = router.getParams();
 */

export class SceneRouter {
  /**
   * @param {Phaser.Scene} scene - 当前场景实例
   * @param {Object} config - 配置选项
   */
  constructor(scene, config = {}) {
    this.scene = scene;

    // 配置
    this.enableHistory = config.enableHistory ?? true;
    this.maxHistory = config.maxHistory || 10;
    this.defaultTransition = config.defaultTransition || 'fade';
    this.defaultDuration = config.defaultDuration || 500;

    // 历史记录栈
    this.history = [];

    // 当前场景参数
    this.currentParams = null;

    // 过渡中标志
    this.isTransitioning = false;

    // 加载屏幕配置
    this.loadingScreen = config.loadingScreen || null;

    // 初始化：如果场景有初始参数，保存它
    if (scene.sys.settings.data) {
      this.currentParams = scene.sys.settings.data;
    }
  }

  // ===== 核心方法 =====

  /**
   * 跳转到指定场景
   * @param {string} sceneKey - 场景 key
   * @param {Object} params - 传递的参数
   * @param {Object} options - 选项 { transition, duration, onComplete }
   */
  goto(sceneKey, params = {}, options = {}) {
    if (this.isTransitioning) {
      console.warn('SceneRouter: Transition already in progress');
      return;
    }

    this.isTransitioning = true;

    const {
      transition = this.defaultTransition,
      duration = this.defaultDuration,
      onComplete = null
    } = options;

    // 保存到历史
    if (this.enableHistory) {
      this.pushHistory(this.scene.scene.key, this.currentParams);
    }

    // 执行过渡动画
    this.executeTransition(transition, duration, () => {
      // 停止当前场景
      this.scene.scene.stop();

      // 启动新场景并传递参数
      this.scene.scene.start(sceneKey, params);

      this.isTransitioning = false;

      if (onComplete) onComplete();
    });
  }

  /**
   * 返回上一个场景
   * @param {Object} options - 选项
   */
  back(options = {}) {
    if (this.history.length === 0) {
      console.warn('SceneRouter: No history to go back');
      return;
    }

    if (this.isTransitioning) {
      console.warn('SceneRouter: Transition already in progress');
      return;
    }

    // 弹出历史记录
    const { sceneKey, params } = this.popHistory();

    // 跳转（不再添加到历史）
    this.isTransitioning = true;

    const {
      transition = this.defaultTransition,
      duration = this.defaultDuration,
      onComplete = null
    } = options;

    this.executeTransition(transition, duration, () => {
      this.scene.scene.stop();
      this.scene.scene.start(sceneKey, params);

      this.isTransitioning = false;

      if (onComplete) onComplete();
    });
  }

  /**
   * 重新加载当前场景
   * @param {Object} params - 新参数（可选）
   * @param {Object} options
   */
  reload(params = null, options = {}) {
    const sceneKey = this.scene.scene.key;
    const newParams = params || this.currentParams || {};

    // 不添加到历史
    const tempEnableHistory = this.enableHistory;
    this.enableHistory = false;

    this.goto(sceneKey, newParams, options);

    this.enableHistory = tempEnableHistory;
  }

  /**
   * 替换当前场景（不添加到历史）
   * @param {string} sceneKey
   * @param {Object} params
   * @param {Object} options
   */
  replace(sceneKey, params = {}, options = {}) {
    // 临时禁用历史
    const tempEnableHistory = this.enableHistory;
    this.enableHistory = false;

    this.goto(sceneKey, params, options);

    this.enableHistory = tempEnableHistory;
  }

  // ===== 参数管理 =====

  /**
   * 获取当前场景的参数
   * @returns {Object}
   */
  getParams() {
    return this.currentParams || {};
  }

  /**
   * 获取指定参数
   * @param {string} key
   * @param {any} defaultValue
   * @returns {any}
   */
  getParam(key, defaultValue = null) {
    return this.currentParams && this.currentParams[key] !== undefined
      ? this.currentParams[key]
      : defaultValue;
  }

  /**
   * 设置当前场景参数（用于场景内部更新参数）
   * @param {string} key
   * @param {any} value
   */
  setParam(key, value) {
    if (!this.currentParams) {
      this.currentParams = {};
    }
    this.currentParams[key] = value;
  }

  /**
   * 更新多个参数
   * @param {Object} params
   */
  updateParams(params) {
    this.currentParams = { ...this.currentParams, ...params };
  }

  // ===== 历史管理 =====

  /**
   * 添加到历史
   * @param {string} sceneKey
   * @param {Object} params
   */
  pushHistory(sceneKey, params) {
    this.history.push({ sceneKey, params });

    // 限制历史长度
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }
  }

  /**
   * 从历史中弹出
   * @returns {Object}
   */
  popHistory() {
    return this.history.pop();
  }

  /**
   * 获取历史记录
   * @returns {Array}
   */
  getHistory() {
    return [...this.history];
  }

  /**
   * 清空历史
   */
  clearHistory() {
    this.history = [];
  }

  /**
   * 检查是否可以返回
   * @returns {boolean}
   */
  canGoBack() {
    return this.history.length > 0;
  }

  // ===== 过渡动画 =====

  /**
   * 执行过渡动画
   * @param {string} type - fade/slideLeft/slideRight/slideUp/slideDown/zoom/none
   * @param {number} duration
   * @param {Function} onComplete
   */
  executeTransition(type, duration, onComplete) {
    switch (type) {
      case 'fade':
        this.transitionFade(duration, onComplete);
        break;
      case 'slideLeft':
        this.transitionSlide('left', duration, onComplete);
        break;
      case 'slideRight':
        this.transitionSlide('right', duration, onComplete);
        break;
      case 'slideUp':
        this.transitionSlide('up', duration, onComplete);
        break;
      case 'slideDown':
        this.transitionSlide('down', duration, onComplete);
        break;
      case 'zoom':
        this.transitionZoom(duration, onComplete);
        break;
      case 'none':
      default:
        if (onComplete) onComplete();
        break;
    }
  }

  /**
   * 淡出过渡
   */
  transitionFade(duration, onComplete) {
    const { width, height } = this.scene.scale;

    // 创建黑色遮罩
    const overlay = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000);
    overlay.setAlpha(0);
    overlay.setDepth(10000);
    overlay.setScrollFactor(0);

    // 淡出
    this.scene.tweens.add({
      targets: overlay,
      alpha: 1,
      duration: duration / 2,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        if (onComplete) onComplete();

        // 清理（在下一个场景启动后）
        this.scene.time.delayedCall(50, () => {
          if (overlay && overlay.scene) {
            overlay.destroy();
          }
        });
      }
    });
  }

  /**
   * 滑动过渡
   */
  transitionSlide(direction, duration, onComplete) {
    const { width, height } = this.scene.scale;
    const camera = this.scene.cameras.main;

    let targetX = 0, targetY = 0;

    switch (direction) {
      case 'left':
        targetX = -width;
        break;
      case 'right':
        targetX = width;
        break;
      case 'up':
        targetY = -height;
        break;
      case 'down':
        targetY = height;
        break;
    }

    this.scene.tweens.add({
      targets: camera,
      scrollX: camera.scrollX + targetX,
      scrollY: camera.scrollY + targetY,
      duration: duration,
      ease: 'Cubic.easeInOut',
      onComplete: () => {
        if (onComplete) onComplete();
      }
    });
  }

  /**
   * 缩放过渡
   */
  transitionZoom(duration, onComplete) {
    const camera = this.scene.cameras.main;

    this.scene.tweens.add({
      targets: camera,
      zoom: 0,
      duration: duration,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        if (onComplete) onComplete();
      }
    });
  }

  // ===== 加载屏幕 =====

  /**
   * 显示加载屏幕
   * @param {string} message
   */
  showLoading(message = 'Loading...') {
    if (this.loadingOverlay) return;

    const { width, height } = this.scene.scale;

    // 创建加载遮罩
    this.loadingOverlay = this.scene.add.container(0, 0);
    this.loadingOverlay.setDepth(10001);

    const bg = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000);
    bg.setAlpha(0.8);

    const text = this.scene.add.text(width / 2, height / 2, message, {
      fontSize: '32px',
      color: '#ffffff'
    }).setOrigin(0.5);

    // 简单的旋转动画
    const spinner = this.scene.add.circle(width / 2, height / 2 + 80, 20);
    spinner.setStrokeStyle(4, 0xffffff);

    this.scene.tweens.add({
      targets: spinner,
      angle: 360,
      duration: 1000,
      repeat: -1,
      ease: 'Linear'
    });

    this.loadingOverlay.add([bg, text, spinner]);
  }

  /**
   * 隐藏加载屏幕
   */
  hideLoading() {
    if (this.loadingOverlay) {
      this.loadingOverlay.destroy();
      this.loadingOverlay = null;
    }
  }

  // ===== 工具方法 =====

  /**
   * 预加载场景（不启动）
   * @param {string} sceneKey
   */
  preloadScene(sceneKey) {
    if (!this.scene.scene.get(sceneKey)) {
      console.warn(`SceneRouter: Scene "${sceneKey}" not found`);
      return;
    }

    // Phaser 会自动管理场景，这里只是检查
    console.log(`SceneRouter: Scene "${sceneKey}" ready`);
  }

  /**
   * 检查场景是否存在
   * @param {string} sceneKey
   * @returns {boolean}
   */
  sceneExists(sceneKey) {
    return this.scene.scene.get(sceneKey) !== null;
  }

  /**
   * 获取当前场景 key
   * @returns {string}
   */
  getCurrentScene() {
    return this.scene.scene.key;
  }

  /**
   * 销毁路由器
   */
  destroy() {
    this.clearHistory();
    this.hideLoading();
    this.scene = null;
  }
}

export default SceneRouter;
