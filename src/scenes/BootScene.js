import Phaser from 'phaser';
import { GameManager } from '../managers/GameManager.js';

export class BootScene extends Phaser.Scene {
  constructor() {
    super('Boot');
  }

  preload() {
    // 可放置极少量首屏 Logo 资源
  }

  create() {
    // 尝试以兼容方式设置缩放模式（不同 Phaser 小版本对 Scale API 名称可能存在差异）
    try {
      if (this.scale) {
        // 优先使用方法接口
        if (typeof this.scale.setMode === 'function') {
          this.scale.setMode(Phaser.Scale.FIT);
        } else if (this.scale.scaleMode !== undefined) {
          this.scale.scaleMode = Phaser.Scale.FIT;
        }

        if (typeof this.scale.setAutoCenter === 'function') {
          this.scale.setAutoCenter(Phaser.Scale.CENTER_BOTH);
        } else if (this.scale.autoCenter !== undefined) {
          this.scale.autoCenter = Phaser.Scale.CENTER_BOTH;
        }

        // 有些实现提供 refresh/apply 方法
        if (typeof this.scale.refresh === 'function') this.scale.refresh();
      }
    } catch (e) {
      console.warn('Failed to configure scale manager:', e);
    }

    // 方向锁（在支持环境下）——按全局配置进行 portrait/landscape 锁定
    try {
      if (screen && screen.orientation && typeof screen.orientation.lock === 'function') {
        const o = (GameManager && GameManager.orientation) || 'vertical';
        const lockTo = o === 'horizontal' ? 'landscape' : 'portrait';
        screen.orientation.lock(lockTo).catch(() => {});
      }
    } catch (e) {
      // 在某些环境下可能不支持 lock，静默处理
    }

    // 进入预加载场景（场景 Key 与项目中其它引用保持一致）
    this.scene.start('Preload');
  }
}