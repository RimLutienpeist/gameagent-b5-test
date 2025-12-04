/**
 * DebugOverlay - 调试覆盖层
 *
 * 功能：
 * - FPS 显示
 * - 对象计数
 * - 内存使用（如果浏览器支持）
 * - 碰撞边界显示
 * - 自定义调试信息
 * - 按键切换显示/隐藏（默认 F1）
 *
 * 使用示例：
 * const debug = new DebugOverlay(scene);
 * debug.addCustomInfo('score', () => this.score);
 * debug.toggle(); // 切换显示
 */

export class DebugOverlay {
  /**
   * @param {Phaser.Scene} scene - Phaser 场景实例
   * @param {Object} config - 配置选项
   */
  constructor(scene, config = {}) {
    this.scene = scene;

    // 配置
    this.toggleKey = config.toggleKey || 'F1';
    this.position = config.position || { x: 10, y: 10 };
    this.fontSize = config.fontSize || '14px';
    this.fontFamily = config.fontFamily || 'monospace';
    this.backgroundColor = config.backgroundColor || 'rgba(0, 0, 0, 0.7)';
    this.textColor = config.textColor || '#00ff00';
    this.updateInterval = config.updateInterval || 500; // 更新间隔（毫秒）

    // 状态
    this.visible = config.startVisible ?? false;
    this.showColliders = false;

    // 自定义调试信息回调
    this.customInfo = new Map();

    // UI 元素
    this.container = null;
    this.textObject = null;
    this.background = null;

    // 性能监控
    this.frameCount = 0;
    this.lastFrameTime = 0;
    this.fps = 0;

    // 初始化
    this.create();
    this.setupInput();
    this.startUpdateTimer();
  }

  /**
   * 创建 UI 元素
   */
  create() {
    // 创建容器
    this.container = this.scene.add.container(this.position.x, this.position.y);
    this.container.setDepth(10000); // 确保在最上层
    this.container.setScrollFactor(0); // 不随摄像机滚动

    // 背景
    this.background = this.scene.add.rectangle(0, 0, 300, 200, 0x000000);
    this.background.setOrigin(0, 0);
    this.background.setAlpha(0.7);

    // 文本
    this.textObject = this.scene.add.text(10, 10, '', {
      fontSize: this.fontSize,
      fontFamily: this.fontFamily,
      color: this.textColor,
      lineSpacing: 4
    });
    this.textObject.setOrigin(0, 0);

    this.container.add([this.background, this.textObject]);

    // 初始状态
    this.container.setVisible(this.visible);
  }

  /**
   * 设置输入监听
   */
  setupInput() {
    try {
      // 监听切换键
      const key = this.scene.input.keyboard.addKey(this.toggleKey);
      key.on('down', () => {
        this.toggle();
      });

      // 监听 F2 切换碰撞边界
      const f2 = this.scene.input.keyboard.addKey('F2');
      f2.on('down', () => {
        this.toggleColliders();
      });
    } catch (e) {
      console.warn('DebugOverlay: Failed to setup keyboard input', e);
    }
  }

  /**
   * 启动更新定时器
   */
  startUpdateTimer() {
    this.updateTimer = this.scene.time.addEvent({
      delay: this.updateInterval,
      callback: () => {
        if (this.visible) {
          this.updateDisplay();
        }
      },
      loop: true
    });
  }

  /**
   * 切换显示/隐藏
   */
  toggle() {
    this.visible = !this.visible;
    this.container.setVisible(this.visible);

    if (this.visible) {
      this.updateDisplay(); // 立即更新
    }

    return this.visible;
  }

  /**
   * 显示
   */
  show() {
    this.visible = true;
    this.container.setVisible(true);
    this.updateDisplay();
  }

  /**
   * 隐藏
   */
  hide() {
    this.visible = false;
    this.container.setVisible(false);
  }

  /**
   * 切换碰撞边界显示
   */
  toggleColliders() {
    this.showColliders = !this.showColliders;

    try {
      if (this.scene.physics && this.scene.physics.world) {
        this.scene.physics.world.drawDebug = this.showColliders;

        // 如果有调试图形对象，切换可见性
        if (this.scene.physics.world.debugGraphic) {
          this.scene.physics.world.debugGraphic.setVisible(this.showColliders);
        } else if (this.showColliders) {
          // 创建调试图形
          this.scene.physics.world.createDebugGraphic();
        }
      }
    } catch (e) {
      console.warn('DebugOverlay: Failed to toggle colliders', e);
    }

    return this.showColliders;
  }

  /**
   * 更新显示内容
   */
  updateDisplay() {
    const lines = [];

    // === 基础信息 ===
    lines.push('=== DEBUG INFO ===');
    lines.push('');

    // FPS
    const fps = Math.round(this.scene.game.loop.actualFps);
    const fpsColor = fps >= 55 ? '✓' : fps >= 30 ? '⚠' : '✗';
    lines.push(`${fpsColor} FPS: ${fps}`);

    // 场景信息
    lines.push(`Scene: ${this.scene.scene.key}`);

    // 时间
    const time = Math.floor(this.scene.time.now / 1000);
    lines.push(`Time: ${time}s`);

    lines.push('');

    // === 游戏对象统计 ===
    lines.push('--- Objects ---');

    try {
      const displayList = this.scene.children.list;
      lines.push(`Display: ${displayList.length}`);

      // 物理对象
      if (this.scene.physics && this.scene.physics.world) {
        const bodies = this.scene.physics.world.bodies.size;
        lines.push(`Physics: ${bodies}`);
      }

      // 更新列表
      if (this.scene.sys && this.scene.sys.updateList) {
        const updating = this.scene.sys.updateList.length;
        lines.push(`Updating: ${updating}`);
      }
    } catch (e) {
      lines.push('Objects: N/A');
    }

    lines.push('');

    // === 内存信息 ===
    lines.push('--- Memory ---');

    try {
      if (performance && performance.memory) {
        const used = Math.round(performance.memory.usedJSHeapSize / 1048576);
        const total = Math.round(performance.memory.totalJSHeapSize / 1048576);
        const limit = Math.round(performance.memory.jsHeapSizeLimit / 1048576);
        lines.push(`Used: ${used}MB / ${total}MB`);
        lines.push(`Limit: ${limit}MB`);
      } else {
        lines.push('Memory: N/A');
      }
    } catch (e) {
      lines.push('Memory: N/A');
    }

    lines.push('');

    // === 纹理缓存 ===
    try {
      const textures = this.scene.textures.list;
      const textureCount = Object.keys(textures).length;
      lines.push(`Textures: ${textureCount}`);
    } catch (e) {
      // ignore
    }

    // === 音频 ===
    try {
      if (this.scene.sound && this.scene.sound.sounds) {
        const sounds = this.scene.sound.sounds.length;
        lines.push(`Sounds: ${sounds}`);
      }
    } catch (e) {
      // ignore
    }

    // === 自定义信息 ===
    if (this.customInfo.size > 0) {
      lines.push('');
      lines.push('--- Custom ---');

      this.customInfo.forEach((callback, name) => {
        try {
          const value = callback();
          lines.push(`${name}: ${value}`);
        } catch (e) {
          lines.push(`${name}: ERROR`);
        }
      });
    }

    lines.push('');

    // === 快捷键提示 ===
    lines.push('--- Controls ---');
    lines.push(`${this.toggleKey}: Toggle Debug`);
    lines.push(`F2: Toggle Colliders ${this.showColliders ? '[ON]' : '[OFF]'}`);

    // 更新文本
    this.textObject.setText(lines);

    // 调整背景大小
    const bounds = this.textObject.getBounds();
    this.background.setSize(bounds.width + 20, bounds.height + 20);
  }

  /**
   * 添加自定义调试信息
   * @param {string} name - 信息名称
   * @param {Function} callback - 返回信息值的回调函数
   */
  addCustomInfo(name, callback) {
    if (typeof callback !== 'function') {
      console.warn('DebugOverlay: callback must be a function');
      return;
    }
    this.customInfo.set(name, callback);
  }

  /**
   * 移除自定义调试信息
   * @param {string} name
   */
  removeCustomInfo(name) {
    this.customInfo.delete(name);
  }

  /**
   * 清空自定义调试信息
   */
  clearCustomInfo() {
    this.customInfo.clear();
  }

  /**
   * 设置位置
   */
  setPosition(x, y) {
    this.position.x = x;
    this.position.y = y;
    this.container.setPosition(x, y);
  }

  /**
   * 记录消息到控制台（带时间戳）
   */
  log(message, type = 'info') {
    const timestamp = new Date().toISOString().substr(11, 8);
    const prefix = `[${timestamp}] [${this.scene.scene.key}]`;

    switch (type) {
      case 'error':
        console.error(prefix, message);
        break;
      case 'warn':
        console.warn(prefix, message);
        break;
      default:
        console.log(prefix, message);
    }
  }

  /**
   * 断言（调试用）
   */
  assert(condition, message) {
    if (!condition) {
      this.log(`ASSERTION FAILED: ${message}`, 'error');
      debugger; // 触发断点
    }
  }

  /**
   * 性能标记
   */
  mark(label) {
    if (performance && performance.mark) {
      performance.mark(label);
    }
  }

  /**
   * 性能测量
   */
  measure(name, startMark, endMark) {
    if (performance && performance.measure) {
      try {
        performance.measure(name, startMark, endMark);
        const measure = performance.getEntriesByName(name)[0];
        this.log(`${name}: ${measure.duration.toFixed(2)}ms`);
      } catch (e) {
        this.log(`Failed to measure ${name}`, 'warn');
      }
    }
  }

  /**
   * 绘制调试图形（临时）
   */
  drawDebugRect(x, y, width, height, color = 0xff0000, alpha = 0.3, duration = 1000) {
    try {
      const rect = this.scene.add.rectangle(x, y, width, height, color);
      rect.setAlpha(alpha);
      rect.setDepth(9999);

      if (duration > 0) {
        this.scene.time.delayedCall(duration, () => {
          rect.destroy();
        });
      }

      return rect;
    } catch (e) {
      console.warn('DebugOverlay: Failed to draw debug rect', e);
      return null;
    }
  }

  /**
   * 绘制调试圆形
   */
  drawDebugCircle(x, y, radius, color = 0xff0000, alpha = 0.3, duration = 1000) {
    try {
      const circle = this.scene.add.circle(x, y, radius, color);
      circle.setAlpha(alpha);
      circle.setDepth(9999);

      if (duration > 0) {
        this.scene.time.delayedCall(duration, () => {
          circle.destroy();
        });
      }

      return circle;
    } catch (e) {
      console.warn('DebugOverlay: Failed to draw debug circle', e);
      return null;
    }
  }

  /**
   * 绘制调试线
   */
  drawDebugLine(x1, y1, x2, y2, color = 0xff0000, lineWidth = 2, duration = 1000) {
    try {
      const line = this.scene.add.line(0, 0, x1, y1, x2, y2, color);
      line.setLineWidth(lineWidth);
      line.setOrigin(0, 0);
      line.setDepth(9999);

      if (duration > 0) {
        this.scene.time.delayedCall(duration, () => {
          line.destroy();
        });
      }

      return line;
    } catch (e) {
      console.warn('DebugOverlay: Failed to draw debug line', e);
      return null;
    }
  }

  /**
   * 销毁
   */
  destroy() {
    if (this.updateTimer) {
      this.updateTimer.remove();
      this.updateTimer = null;
    }

    if (this.container) {
      this.container.destroy();
      this.container = null;
    }

    this.customInfo.clear();
    this.scene = null;
  }
}

export default DebugOverlay;
