/**
 * UIManager - UI 管理器
 *
 * 功能：
 * - 按钮组件（带悬停/点击效果）
 * - 文本组件（多种样式）
 * - 九宫格/面板组件
 * - 简单布局（居中/间距）
 * - 统一样式管理
 *
 * 使用示例：
 * const ui = new UIManager(scene);
 * const btn = ui.createButton(400, 300, '开始游戏', () => { ... });
 * const panel = ui.createPanel(100, 100, 300, 400);
 * const text = ui.createText(200, 50, '分数: 0', 'title');
 */

export class UIManager {
  /**
   * @param {Phaser.Scene} scene - Phaser 场景实例
   * @param {Object} config - 配置选项
   */
  constructor(scene, config = {}) {
    this.scene = scene;

    // 默认样式配置
    this.styles = {
      // 文本样式
      text: {
        title: {
          fontSize: '48px',
          fontFamily: 'Arial',
          color: '#ffffff',
          fontStyle: 'bold',
          stroke: '#000000',
          strokeThickness: 4
        },
        subtitle: {
          fontSize: '32px',
          fontFamily: 'Arial',
          color: '#ffffff',
          fontStyle: 'bold'
        },
        normal: {
          fontSize: '24px',
          fontFamily: 'Arial',
          color: '#ffffff'
        },
        small: {
          fontSize: '18px',
          fontFamily: 'Arial',
          color: '#cccccc'
        },
        score: {
          fontSize: '28px',
          fontFamily: 'Arial',
          color: '#ffff00',
          fontStyle: 'bold',
          stroke: '#000000',
          strokeThickness: 3
        }
      },

      // 按钮样式
      button: {
        primary: {
          backgroundColor: '#4CAF50',
          hoverColor: '#45a049',
          activeColor: '#3d8b40',
          textColor: '#ffffff',
          fontSize: '28px',
          padding: { x: 32, y: 16 }
        },
        secondary: {
          backgroundColor: '#2196F3',
          hoverColor: '#0b7dda',
          activeColor: '#0a6bbf',
          textColor: '#ffffff',
          fontSize: '24px',
          padding: { x: 24, y: 12 }
        },
        danger: {
          backgroundColor: '#f44336',
          hoverColor: '#da190b',
          activeColor: '#c41709',
          textColor: '#ffffff',
          fontSize: '24px',
          padding: { x: 24, y: 12 }
        },
        disabled: {
          backgroundColor: '#666666',
          textColor: '#999999',
          fontSize: '24px',
          padding: { x: 24, y: 12 }
        }
      },

      // 面板样式
      panel: {
        backgroundColor: 0x000000,
        backgroundAlpha: 0.8,
        borderColor: 0xffffff,
        borderWidth: 2,
        borderAlpha: 1
      }
    };

    // 合并用户自定义样式
    if (config.styles) {
      this.mergeStyles(config.styles);
    }

    // 音效支持（可选）
    this.audioManager = config.audioManager || null;
    this.clickSound = config.clickSound || null;
    this.hoverSound = config.hoverSound || null;

    // UI 容器（用于批量管理）
    this.containers = new Map();
  }

  // ===== 样式管理 =====

  /**
   * 合并自定义样式
   */
  mergeStyles(customStyles) {
    if (customStyles.text) {
      this.styles.text = { ...this.styles.text, ...customStyles.text };
    }
    if (customStyles.button) {
      this.styles.button = { ...this.styles.button, ...customStyles.button };
    }
    if (customStyles.panel) {
      this.styles.panel = { ...this.styles.panel, ...customStyles.panel };
    }
  }

  /**
   * 获取文本样式
   */
  getTextStyle(styleName = 'normal') {
    return this.styles.text[styleName] || this.styles.text.normal;
  }

  /**
   * 获取按钮样式
   */
  getButtonStyle(styleName = 'primary') {
    return this.styles.button[styleName] || this.styles.button.primary;
  }

  // ===== 文本组件 =====

  /**
   * 创建文本
   * @param {number} x
   * @param {number} y
   * @param {string} text
   * @param {string|Object} style - 样式名称或自定义样式对象
   * @returns {Phaser.GameObjects.Text}
   */
  createText(x, y, text, style = 'normal') {
    const textStyle = typeof style === 'string' ? this.getTextStyle(style) : style;
    return this.scene.add.text(x, y, text, textStyle);
  }

  /**
   * 创建居中文本
   * @param {number} y
   * @param {string} text
   * @param {string|Object} style
   * @returns {Phaser.GameObjects.Text}
   */
  createCenteredText(y, text, style = 'normal') {
    const txt = this.createText(this.scene.scale.width / 2, y, text, style);
    txt.setOrigin(0.5);
    return txt;
  }

  /**
   * 创建打字机效果文本
   * @param {number} x
   * @param {number} y
   * @param {string} fullText
   * @param {string|Object} style
   * @param {number} speed - 字符间隔（毫秒）
   * @returns {Object} { text, timer }
   */
  createTypewriterText(x, y, fullText, style = 'normal', speed = 50) {
    const text = this.createText(x, y, '', style);
    let index = 0;

    const timer = this.scene.time.addEvent({
      delay: speed,
      callback: () => {
        text.text += fullText[index];
        index++;
        if (index >= fullText.length) {
          timer.remove();
        }
      },
      loop: true
    });

    return { text, timer };
  }

  // ===== 按钮组件 =====

  /**
   * 创建按钮
   * @param {number} x
   * @param {number} y
   * @param {string} text
   * @param {Function} onClick
   * @param {string} style - 按钮样式名称
   * @returns {Phaser.GameObjects.Text}
   */
  createButton(x, y, text, onClick, style = 'primary') {
    const btnStyle = this.getButtonStyle(style);

    const btn = this.scene.add.text(x, y, text, {
      fontSize: btnStyle.fontSize,
      color: btnStyle.textColor,
      backgroundColor: btnStyle.backgroundColor,
      padding: btnStyle.padding,
      fontFamily: 'Arial'
    })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });

    // 存储原始样式
    btn.setData('defaultBg', btnStyle.backgroundColor);
    btn.setData('hoverBg', btnStyle.hoverColor);
    btn.setData('activeBg', btnStyle.activeColor);
    btn.setData('isDisabled', false);

    // 悬停效果
    btn.on('pointerover', () => {
      if (!btn.getData('isDisabled')) {
        btn.setStyle({ backgroundColor: btnStyle.hoverColor });
        this.playSound('hover');
      }
    });

    btn.on('pointerout', () => {
      if (!btn.getData('isDisabled')) {
        btn.setStyle({ backgroundColor: btnStyle.backgroundColor });
      }
    });

    // 按下效果
    btn.on('pointerdown', () => {
      if (!btn.getData('isDisabled')) {
        btn.setScale(0.95);
        btn.setStyle({ backgroundColor: btnStyle.activeColor });
      }
    });

    // 点击效果
    btn.on('pointerup', () => {
      if (!btn.getData('isDisabled')) {
        btn.setScale(1);
        btn.setStyle({ backgroundColor: btnStyle.hoverColor });
        this.playSound('click');
        if (onClick) onClick();
      }
    });

    return btn;
  }

  /**
   * 禁用/启用按钮
   * @param {Phaser.GameObjects.Text} button
   * @param {boolean} disabled
   */
  setButtonEnabled(button, enabled) {
    button.setData('isDisabled', !enabled);
    const style = enabled ? this.getButtonStyle('primary') : this.getButtonStyle('disabled');
    button.setStyle({
      backgroundColor: style.backgroundColor,
      color: style.textColor
    });
    button.setInteractive(enabled);
  }

  /**
   * 创建按钮组（垂直排列）
   * @param {number} startX
   * @param {number} startY
   * @param {Array} buttons - [{ text, onClick, style? }, ...]
   * @param {number} spacing - 间距
   * @returns {Array<Phaser.GameObjects.Text>}
   */
  createButtonGroup(startX, startY, buttons, spacing = 80) {
    const btnObjects = [];

    buttons.forEach((btnConfig, index) => {
      const y = startY + index * spacing;
      const btn = this.createButton(
        startX,
        y,
        btnConfig.text,
        btnConfig.onClick,
        btnConfig.style
      );
      btnObjects.push(btn);
    });

    return btnObjects;
  }

  // ===== 面板组件 =====

  /**
   * 创建面板（矩形背景）
   * @param {number} x
   * @param {number} y
   * @param {number} width
   * @param {number} height
   * @param {Object} config - 配置选项
   * @returns {Phaser.GameObjects.Container}
   */
  createPanel(x, y, width, height, config = {}) {
    const style = { ...this.styles.panel, ...config };

    const container = this.scene.add.container(x, y);

    // 背景
    const bg = this.scene.add.rectangle(0, 0, width, height, style.backgroundColor);
    bg.setAlpha(style.backgroundAlpha);

    // 边框
    const border = this.scene.add.rectangle(0, 0, width, height);
    border.setStrokeStyle(style.borderWidth, style.borderColor, style.borderAlpha);

    container.add([bg, border]);

    return container;
  }

  /**
   * 创建对话框面板
   * @param {string} title
   * @param {string} message
   * @param {Array} buttons - [{ text, onClick }, ...]
   * @returns {Phaser.GameObjects.Container}
   */
  createDialog(title, message, buttons = []) {
    const { width, height } = this.scene.scale;
    const dialogWidth = Math.min(500, width * 0.8);
    const dialogHeight = Math.min(400, height * 0.6);

    // 半透明遮罩
    const overlay = this.scene.add.rectangle(width / 2, height / 2, width, height, 0x000000);
    overlay.setAlpha(0.6);
    overlay.setInteractive(); // 阻止点击穿透

    // 对话框容器
    const dialog = this.createPanel(width / 2, height / 2, dialogWidth, dialogHeight, {
      backgroundColor: 0x1a1a2e,
      backgroundAlpha: 1,
      borderColor: 0x4CAF50,
      borderWidth: 3
    });

    // 标题
    const titleText = this.createText(0, -dialogHeight / 2 + 40, title, 'subtitle');
    titleText.setOrigin(0.5);

    // 消息
    const messageText = this.createText(0, -50, message, 'normal');
    messageText.setOrigin(0.5);
    messageText.setWordWrapWidth(dialogWidth - 40);
    messageText.setAlign('center');

    dialog.add([titleText, messageText]);

    // 按钮
    if (buttons.length > 0) {
      const btnY = dialogHeight / 2 - 60;
      const btnSpacing = 200;
      const totalWidth = (buttons.length - 1) * btnSpacing;
      const startX = -totalWidth / 2;

      buttons.forEach((btnConfig, index) => {
        const btn = this.createButton(
          startX + index * btnSpacing,
          btnY,
          btnConfig.text,
          () => {
            if (btnConfig.onClick) btnConfig.onClick();
            // 关闭对话框
            overlay.destroy();
            dialog.destroy();
          },
          btnConfig.style || 'primary'
        );
        dialog.add(btn);
      });
    }

    // 容器包含遮罩和对话框
    const container = this.scene.add.container(0, 0);
    container.add([overlay, dialog]);

    return container;
  }

  // ===== 进度条组件 =====

  /**
   * 创建进度条
   * @param {number} x
   * @param {number} y
   * @param {number} width
   * @param {number} height
   * @param {Object} config
   * @returns {Object} { container, update(percent) }
   */
  createProgressBar(x, y, width, height = 20, config = {}) {
    const {
      backgroundColor = 0x333333,
      barColor = 0x4CAF50,
      borderColor = 0xffffff,
      borderWidth = 2
    } = config;

    const container = this.scene.add.container(x, y);

    // 背景
    const bg = this.scene.add.rectangle(0, 0, width, height, backgroundColor);
    bg.setOrigin(0, 0.5);

    // 进度条
    const bar = this.scene.add.rectangle(0, 0, width, height, barColor);
    bar.setOrigin(0, 0.5);

    // 边框
    const border = this.scene.add.rectangle(0, 0, width, height);
    border.setStrokeStyle(borderWidth, borderColor);
    border.setOrigin(0, 0.5);

    container.add([bg, bar, border]);

    return {
      container,
      update: (percent) => {
        const p = Math.max(0, Math.min(1, percent));
        bar.width = width * p;

        // 颜色渐变（可选）
        if (p > 0.5) {
          bar.setFillStyle(0x4CAF50); // 绿色
        } else if (p > 0.25) {
          bar.setFillStyle(0xffaa00); // 橙色
        } else {
          bar.setFillStyle(0xff0000); // 红色
        }
      }
    };
  }

  /**
   * 创建血条
   * @param {number} x
   * @param {number} y
   * @param {number} maxHealth
   * @param {number} width
   * @returns {Object}
   */
  createHealthBar(x, y, maxHealth, width = 200) {
    const progressBar = this.createProgressBar(x, y, width, 20, {
      backgroundColor: 0x333333,
      barColor: 0x00ff00,
      borderColor: 0xffffff
    });

    let currentHealth = maxHealth;

    return {
      ...progressBar,
      setHealth: (health) => {
        currentHealth = Math.max(0, Math.min(maxHealth, health));
        progressBar.update(currentHealth / maxHealth);
      },
      damage: (amount) => {
        currentHealth = Math.max(0, currentHealth - amount);
        progressBar.update(currentHealth / maxHealth);
        return currentHealth;
      },
      heal: (amount) => {
        currentHealth = Math.min(maxHealth, currentHealth + amount);
        progressBar.update(currentHealth / maxHealth);
        return currentHealth;
      },
      getCurrentHealth: () => currentHealth
    };
  }

  // ===== 布局工具 =====

  /**
   * 垂直居中一组对象
   * @param {Array} objects
   * @param {number} spacing
   * @param {number} centerY
   */
  layoutVertical(objects, spacing, centerY = null) {
    const cy = centerY ?? this.scene.scale.height / 2;
    const totalHeight = (objects.length - 1) * spacing;
    const startY = cy - totalHeight / 2;

    objects.forEach((obj, index) => {
      obj.y = startY + index * spacing;
    });
  }

  /**
   * 水平居中一组对象
   * @param {Array} objects
   * @param {number} spacing
   * @param {number} centerX
   */
  layoutHorizontal(objects, spacing, centerX = null) {
    const cx = centerX ?? this.scene.scale.width / 2;
    const totalWidth = (objects.length - 1) * spacing;
    const startX = cx - totalWidth / 2;

    objects.forEach((obj, index) => {
      obj.x = startX + index * spacing;
    });
  }

  /**
   * 网格布局
   * @param {Array} objects
   * @param {number} cols - 列数
   * @param {number} cellWidth
   * @param {number} cellHeight
   * @param {number} startX
   * @param {number} startY
   */
  layoutGrid(objects, cols, cellWidth, cellHeight, startX, startY) {
    objects.forEach((obj, index) => {
      const col = index % cols;
      const row = Math.floor(index / cols);
      obj.x = startX + col * cellWidth;
      obj.y = startY + row * cellHeight;
    });
  }

  // ===== 工具方法 =====

  /**
   * 播放音效（如果有 AudioManager）
   */
  playSound(type) {
    if (!this.audioManager) return;

    try {
      if (type === 'click' && this.clickSound) {
        this.audioManager.playSE(this.clickSound);
      } else if (type === 'hover' && this.hoverSound) {
        this.audioManager.playSE(this.hoverSound);
      }
    } catch (e) {
      // ignore
    }
  }

  /**
   * 创建容器并注册
   * @param {string} name
   * @returns {Phaser.GameObjects.Container}
   */
  createContainer(name) {
    const container = this.scene.add.container(0, 0);
    this.containers.set(name, container);
    return container;
  }

  /**
   * 获取容器
   */
  getContainer(name) {
    return this.containers.get(name);
  }

  /**
   * 销毁容器
   */
  destroyContainer(name) {
    const container = this.containers.get(name);
    if (container) {
      container.destroy();
      this.containers.delete(name);
    }
  }

  /**
   * 设置场景背景颜色
   * @param {string} color - 背景颜色（十六进制字符串，如 #1a1a2e）
   */
  setBackgroundColor(color) {
    this.scene.cameras.main.setBackgroundColor(color);
  }

  /**
   * 创建背景图片
   * @param {string} key - 纹理键
   * @param {number} x - X 坐标
   * @param {number} y - Y 坐标
   * @param {number} width - 宽度（默认为场景宽度）
   * @param {number} height - 高度（默认为场景高度）
   * @returns {Phaser.GameObjects.Image}
   */
  createBackgroundImage(key, x = 0, y = 0, width = null, height = null) {
    const bg = this.scene.add.image(x, y, key);
    bg.setOrigin(0, 0);

    // 设置尺寸
    bg.displayWidth = width || this.scene.scale.width;
    bg.displayHeight = height || this.scene.scale.height;

    return bg;
  }

  /**
   * 创建平铺背景（用于滚动背景）
   * @param {string} key - 纹理键
   * @param {number} x - X 坐标
   * @param {number} y - Y 坐标
   * @param {number} width - 宽度
   * @param {number} height - 高度
   * @returns {Phaser.GameObjects.TileSprite}
   */
  createTiledBackground(key, x = 0, y = 0, width = null, height = null) {
    const bgWidth = width || this.scene.scale.width;
    const bgHeight = height || this.scene.scale.height;

    const bg = this.scene.make.tileSprite({
      key: key,
      x: x,
      y: y,
      width: bgWidth,
      height: bgHeight,
      add: true
    });

    return bg;
  }

  /**
   * 销毁管理器
   */
  destroy() {
    this.containers.forEach(container => container.destroy());
    this.containers.clear();
    this.scene = null;
    this.audioManager = null;
  }
}

export default UIManager;
