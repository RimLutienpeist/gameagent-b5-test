import Phaser from 'phaser';
import { Assets } from '../assets.js';
import { GameManager } from '../managers/GameManager.js';

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload() {
    const { images = [], audio = [], spritesheets = [], atlases = [], tilemaps = [], bitmapFonts = [], particles = [] } = Assets || {};

    // 进度文本
    const w = this.scale.width;
    const h = this.scale.height;
    const progressText = this.add.text(w / 2, h / 2, 'Loading 0%', { color: '#fff' }).setOrigin(0.5);

    // 进度/错误回调（用变量保存以便移除）
    const onProgress = (p) => {
      progressText.setText(`Loading ${Math.round(p * 100)}%`);
      try { GameManager.postProgress({ phase: 'preload', progress: p }); } catch (e) {}
    };
    const onFileError = (file) => {
      console.warn('Asset load error:', file && file.key);
      try { GameManager.postProgress({ phase: 'preload', error: true, key: file && file.key }); } catch (e) {}
    };

    this.load.on('progress', onProgress);
    this.load.on('fileerror', onFileError);

    // 图片
    images.forEach(({ key, url }) => {
      if (key && url) this.load.image(key, url);
    });

    // 音频
    audio.forEach(({ key, url }) => {
      if (key && url) this.load.audio(key, url);
    });

    // 精灵表
    spritesheets.forEach(({ key, url, frameWidth, frameHeight, endFrame }) => {
      if (key && url && frameWidth && frameHeight) {
        this.load.spritesheet(key, url, { frameWidth, frameHeight, endFrame });
      }
    });

    // 图集
    atlases.forEach(({ key, textureURL, atlasURL }) => {
      if (key && textureURL && atlasURL) this.load.atlas(key, textureURL, atlasURL);
    });

    // Tilemaps（按照 type 分支调用正确的 Loader）
    tilemaps.forEach(({ key, url, type }) => {
      if (!key || !url) return;
      const t = (type || 'tiled').toString().toLowerCase();
      if (t === 'tiled' || t === 'json') {
        // Tiled 导出 JSON
        this.load.tilemapTiledJSON(key, url);
      } else if (t === 'csv') {
        this.load.tilemapCSV(key, url);
      } else {
        console.warn('Unknown tilemap type:', type, 'for', key);
      }
    });

    // 位图字库
    bitmapFonts.forEach(({ key, textureURL, xmlURL }) => {
      if (key && textureURL && xmlURL) this.load.bitmapFont(key, textureURL, xmlURL);
    });

    // 粒子/小图
    particles.forEach(({ key, url }) => {
      if (key && url) this.load.image(key, url);
    });

    // 加载完成后启动下一个场景，并移除监听器以避免泄漏
    this.load.once('complete', () => {
      this.load.off('progress', onProgress);
      this.load.off('fileerror', onFileError);
      try {
        progressText.setText('Loading 100%');
      } catch (e) {
        // ignore if text destroyed
      }
      try { GameManager.postProgress({ phase: 'preload', progress: 1 }); } catch (e) {}

      // 生成占位纹理：确保模板开箱即用
      try {
        if (!this.textures.exists('player')) {
          const g = this.make.graphics({ x: 0, y: 0, add: false });
          g.fillStyle(0xffffff, 1);
          g.fillRect(0, 0, 64, 64);
          g.lineStyle(4, 0x00aaff, 1);
          g.strokeRect(2, 2, 60, 60);
          g.generateTexture('player', 64, 64);
          g.destroy();
        }
        if (!this.textures.exists('bg')) {
          const g2 = this.make.graphics({ x: 0, y: 0, add: false });
          g2.fillStyle(0x101018, 1);
          g2.fillRect(0, 0, this.scale.width, this.scale.height);
          g2.generateTexture('bg', this.scale.width, this.scale.height);
          g2.destroy();
        }
      } catch (e) {
        // ignore if graphics unavailable in this environment
      }
      // 启动菜单场景
      this.scene.start('MenuScene');
    });

    // 在场景关闭时确保清理监听
    this.events.once('shutdown', () => {
      this.load.off('progress', onProgress);
      this.load.off('fileerror', onFileError);
    });
  }

  create() {
    // create 在 preload 完成后被调用；我们在 preload 的 'complete' 里已跳转场景，
    // 因此这里保持为空或作为后续初始化入口
  }
}