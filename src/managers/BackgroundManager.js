/**
 * BackgroundManager - 背景管理器
 *
 * 功能：
 * - 简单纯色背景设置
 * - 图片背景设置
 * - 多层背景管理
 * - 背景动画效果
 * - 视差滚动效果
 */

export class BackgroundManager {
  /**
   * @param {Phaser.Scene} scene - Phaser 场景实例
   */
  constructor(scene) {
    this.scene = scene;
    this.backgrounds = new Map(); // 存储背景对象
    this.effects = new Map(); // 存储背景效果
  }

  /**
   * 设置纯色背景
   * @param {string} color - 背景颜色（十六进制字符串，如 #1a1a2e）
   */
  setColorBackground(color) {
    this.scene.cameras.main.setBackgroundColor(color);
  }

  /**
   * 设置图片背景
   * @param {string} key - 纹理键
   * @param {number} x - X 坐标
   * @param {number} y - Y 坐标
   * @param {string} name - 背景名称（用于后续操作）
   */
  setImageBackground(key, x = 0, y = 0, name = 'default') {
    // 移除旧背景（如果存在）
    this.removeBackground(name);

    // 创建新背景
    const bg = this.scene.add.image(x, y, key);
    bg.setOrigin(0, 0);
    bg.displayWidth = this.scene.scale.width;
    bg.displayHeight = this.scene.scale.height;

    // 存储背景引用
    this.backgrounds.set(name, bg);

    return bg;
  }

  /**
   * 设置平铺背景（用于视差滚动）
   * @param {string} key - 纹理键
   * @param {number} x - X 坐标
   * @param {number} y - Y 坐标
   * @param {number} speedX - X 方向滚动速度
   * @param {number} speedY - Y 方向滚动速度
   * @param {string} name - 背景名称
   */
  setTiledBackground(key, x = 0, y = 0, speedX = 0, speedY = 0, name = 'tiled') {
    // 移除旧背景（如果存在）
    this.removeBackground(name);

    // 创建平铺精灵
    const bg = this.scene.make.tileSprite({
      key: key,
      x: x,
      y: y,
      width: this.scene.scale.width,
      height: this.scene.scale.height
    });

    // 设置滚动速度
    const effect = {
      sprite: bg,
      speedX,
      speedY
    };

    // 存储背景引用和特效信息
    this.backgrounds.set(name, bg);
    this.effects.set(name, effect);

    return bg;
  }

  /**
   * 添加分层背景（适用于视差滚动）
   * @param {Array} layers - 背景层配置数组
   * [
   *   { key: 'bg1', speedX: 0.1, speedY: 0, repeatX: false, repeatY: false },
   *   { key: 'bg2', speedX: 0.2, speedY: 0.1, repeatX: true, repeatY: false },
   * ]
   */
  addParallaxBackground(layers) {
    const parallaxGroup = this.scene.add.group();
    
    layers.forEach((layer, index) => {
      const bg = this.scene.add.image(0, 0, layer.key);
      bg.setOrigin(0, 0);
      bg.displayWidth = this.scene.scale.width;
      bg.displayHeight = this.scene.scale.height;
      
      // 存储视差信息
      bg.setData('parallaxSpeed', { x: layer.speedX, y: layer.speedY });
      bg.setData('layerIndex', index);
      
      parallaxGroup.add(bg);
    });
    
    return parallaxGroup;
  }

  /**
   * 更新视差滚动
   * @param {number} offsetX - X 方向偏移
   * @param {number} offsetY - Y 方向偏移
   */
  updateParallax(offsetX = 0, offsetY = 0) {
    this.backgrounds.forEach((bg, name) => {
      if (bg.setData && bg.getData('parallaxSpeed')) {
        const speed = bg.getData('parallaxSpeed');
        bg.x -= offsetX * speed.x;
        bg.y -= offsetY * speed.y;
        
        // 处理重复贴图的边缘情况
        if (bg.getData('repeatX') && bg.x < -bg.displayWidth) {
          bg.x += bg.displayWidth;
        }
        if (bg.getData('repeatY') && bg.y < -bg.displayHeight) {
          bg.y += bg.displayHeight;
        }
      }
    });
  }

  /**
   * 获取背景对象
   * @param {string} name - 背景名称
   */
  getBackground(name = 'default') {
    return this.backgrounds.get(name);
  }

  /**
   * 移除背景
   * @param {string} name - 背景名称
   */
  removeBackground(name) {
    const bg = this.backgrounds.get(name);
    if (bg && bg.destroy) {
      bg.destroy();
      this.backgrounds.delete(name);
      this.effects.delete(name);
    }
  }

  /**
   * 更新背景（用于滚动效果等）
   * @param {number} time - 当前时间
   * @param {number} delta - 时间差
   */
  update(time, delta) {
    // 更新平铺背景的滚动效果
    this.effects.forEach((effect, name) => {
      if (effect.sprite && effect.sprite.tilePositionX !== undefined) {
        effect.sprite.tilePositionX += effect.speedX * delta * 0.1;
        effect.sprite.tilePositionY += effect.speedY * delta * 0.1;
      }
    });
  }

  /**
   * 销毁背景管理器
   */
  destroy() {
    this.backgrounds.forEach(bg => {
      if (bg.destroy) {
        bg.destroy();
      }
    });
    
    this.backgrounds.clear();
    this.effects.clear();
    this.scene = null;
  }
}