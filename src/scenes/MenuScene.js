/**
 * 主菜单场景
 *
 * 这是游戏的主菜单场景，你可以根据自己的游戏需求修改菜单内容。
 * 提供了多种背景设置选项，便于后续开发。
 */

import Phaser from 'phaser';
import { GameManager } from '../managers/GameManager.js';
import { UIManager } from '../managers/UIManager.js';
import { AudioManager } from '../managers/AudioManager.js';
import { SceneRouter } from '../managers/SceneRouter.js';
import { BackgroundManager } from '../managers/BackgroundManager.js';

export class MenuScene extends Phaser.Scene {
  constructor() {
    super('MenuScene');
  }

  create() {
    const { width: w, height: h } = this.scale;

    // 初始化管理器
    this.uiManager = new UIManager(this);
    this.audioManager = new AudioManager(this);
    this.router = new SceneRouter(this);
    this.backgroundManager = new BackgroundManager(this); // 新增背景管理器

    // 背景设置 - 可以根据需要选择以下任一方式：

    // 方式1: 纯色背景（当前默认）
    this.setBackgroundAsColor('#1a1a2e');

    // 方式2: 图片背景（取消注释以使用）
    // this.setBackgroundAsImage('background'); // 需要预先加载图片资源

    // 方式3: 平铺背景（取消注释以使用）
    // this.setBackgroundAsTiled('background-tile'); // 需要预先加载图片资源

    // 标题
    this.uiManager.createCenteredText(h * 0.25, 'Phaser 3 游戏框架', 'title');

    // 副标题
    this.uiManager.createCenteredText(h * 0.35, '通用游戏开发框架', 'subtitle');

    // 框架说明
    const features = [
      '✓ 完整的管理器系统',
      '✓ 场景路由与过渡效果',
      '✓ UI 组件库',
      '✓ 音频与输入管理',
      '✓ 对象池与存档系统'
    ];

    features.forEach((text, index) => {
      this.uiManager.createCenteredText(h * 0.48 + index * 30, text, 'small');
    });

    // 按钮 - 开始示例游戏
    this.uiManager.createButton(
      w / 2,
      h * 0.75,
      '查看示例场景',
      () => {
        GameManager.emit(GameManager.EVT.START);
        this.router.goto('ExampleGameScene', {}, {
          transition: 'fade',
          duration: 500
        });
      },
      {
        fontSize: '24px',
        backgroundColor: '#4CAF50',
        padding: { x: 40, y: 20 }
      }
    );

    // 底部提示
    this.uiManager.createCenteredText(
      h - 30,
      'v1.0.0 - 基于 Phaser 3.60.0',
      'small'
    );

    // 监听宿主事件
    this._onHostStart = () => {
      this.router.goto('ExampleGameScene');
    };
    GameManager.on(GameManager.EVT.HOST_START, this._onHostStart);

    // 场景销毁时清理
    this.events.once('shutdown', () => {
      GameManager.off(GameManager.EVT.HOST_START, this._onHostStart);
      if (this.uiManager) this.uiManager.destroy();
      if (this.audioManager) this.audioManager.destroy();
      if (this.backgroundManager) this.backgroundManager.destroy(); // 销毁背景管理器
    });
  }

  /**
   * 设置纯色背景
   * @param {string} color - 颜色值
   */
  setBackgroundAsColor(color) {
    this.uiManager.setBackgroundColor(color);
  }

  /**
   * 设置图片背景
   * @param {string} key - 图片资源键
   * @param {string} name - 背景名称（用于后续操作）
   */
  setBackgroundAsImage(key, name = 'default') {
    // 使用背景管理器设置图片背景
    this.backgroundManager.setImageBackground(key, 0, 0, name);
  }

  /**
   * 设置平铺背景（可用于滚动效果）
   * @param {string} key - 图片资源键
   * @param {string} name - 背景名称
   * @param {number} speedX - X方向滚动速度
   * @param {number} speedY - Y方向滚动速度
   */
  setBackgroundAsTiled(key, name = 'tiled', speedX = 0, speedY = 0) {
    // 使用背景管理器设置平铺背景
    this.backgroundManager.setTiledBackground(key, 0, 0, speedX, speedY, name);
  }

  /**
   * 更新背景（例如实现滚动效果）
   * @param {number} time - 当前时间
   * @param {number} delta - 时间差
   */
  update(time, delta) {
    // 更新背景效果（如滚动背景）
    if (this.backgroundManager) {
      this.backgroundManager.update(time, delta);
    }
  }
}