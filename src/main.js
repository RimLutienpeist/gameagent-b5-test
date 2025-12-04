import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene.js';
import { PreloadScene } from './scenes/PreloadScene.js';
import { MenuScene } from './scenes/MenuScene.js';
import { ExampleGameScene } from './scenes/ExampleGameScene.js';
import { GameManager } from './managers/GameManager.js';
import { CONFIG } from './config.js';

const orientation = (GameManager && GameManager.orientation) ? GameManager.orientation : CONFIG.DEFAULT_ORIENTATION;
const baseWidth = orientation === 'vertical' ? 720 : 1280;
const baseHeight = orientation === 'vertical' ? 1280 : 720;

// 场景列表 - 你可以在这里添加自己的游戏场景
const sceneList = [
  BootScene,
  PreloadScene,
  MenuScene,
  ExampleGameScene
];

// Phaser 游戏配置
const config = {
  type: Phaser.AUTO,
  parent: 'game-root',
  width: baseWidth,
  height: baseHeight,
  backgroundColor: '#000000',
  physics: {
    default: 'arcade',
    arcade: {
      debug: false,
      gravity: { y: 0 }
    }
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH
  },
  scene: sceneList
};

// 创建游戏实例
if (!window.__PHASER_GAME__) {
  window.__PHASER_GAME__ = new Phaser.Game(config);
  console.log('Phaser3 Game Framework initialized');
}