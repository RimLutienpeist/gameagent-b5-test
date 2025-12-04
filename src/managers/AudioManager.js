/**
 * AudioManager - 音频管理器
 * 若无音频要求可以忽略此文件
 *
 * 功能：
 * - BGM/音效分组管理
 * - 音量控制（全局/BGM/音效）
 * - 静音/取消静音
 * - 淡入淡出
 * - 并发限流
 *
 * 使用示例：
 * const audio = new AudioManager(scene);
 * audio.playBGM('bgm', { volume: 0.6 });
 * audio.playSE('shoot', { volume: 0.8 });
 * audio.fadeOutBGM(2000);
 * audio.toggleMute();
 */

export class AudioManager {
  /**
   * @param {Phaser.Scene} scene - Phaser 场景实例
   * @param {Object} config - 配置选项
   */
  constructor(scene, config = {}) {
    this.scene = scene;

    // 音量配置
    this.volume = {
      master: config.masterVolume ?? 1.0,    // 主音量 (0-1)
      bgm: config.bgmVolume ?? 0.6,          // BGM 音量 (0-1)
      se: config.seVolume ?? 0.8             // 音效音量 (0-1)
    };

    // 状态
    this.muted = false;                      // 全局静音
    this.bgmMuted = false;                   // BGM 静音
    this.seMuted = false;                    // 音效静音

    // BGM 管理
    this.currentBGM = null;                  // 当前播放的 BGM
    this.bgmKey = null;                      // 当前 BGM 的 key

    // 音效管理
    this.activeSounds = [];                  // 活跃的音效列表
    this.maxConcurrentSounds = config.maxConcurrentSounds ?? 8;  // 最大并发音效数

    // 淡入淡出 Tween
    this.fadeTween = null;
  }

  // ===== BGM 管理 =====

  /**
   * 播放背景音乐
   * @param {string} key - 音频资源 key
   * @param {Object} config - 配置选项
   * @returns {Phaser.Sound.BaseSound|null}
   */
  playBGM(key, config = {}) {
    try {
      // 如果正在播放相同的 BGM，不重复播放
      if (this.currentBGM && this.bgmKey === key && this.currentBGM.isPlaying) {
        return this.currentBGM;
      }

      // 停止当前 BGM
      this.stopBGM();

      // 检查音频资源是否存在
      if (!this.scene.cache.audio.exists(key)) {
        console.warn(`AudioManager: BGM "${key}" not found in cache`);
        return null;
      }

      // 创建音频对象
      this.currentBGM = this.scene.sound.add(key, {
        loop: config.loop ?? true,
        volume: this.getEffectiveVolume('bgm', config.volume),
        ...config
      });

      this.bgmKey = key;

      // 播放
      if (!this.muted && !this.bgmMuted) {
        this.currentBGM.play();
      }

      return this.currentBGM;
    } catch (e) {
      console.error('AudioManager: Error playing BGM', e);
      return null;
    }
  }

  /**
   * 停止 BGM
   */
  stopBGM() {
    if (this.currentBGM) {
      try {
        if (this.fadeTween) {
          this.fadeTween.stop();
          this.fadeTween = null;
        }
        this.currentBGM.stop();
        this.currentBGM.destroy();
      } catch (e) {
        console.error('AudioManager: Error stopping BGM', e);
      }
      this.currentBGM = null;
      this.bgmKey = null;
    }
  }

  /**
   * 暂停 BGM
   */
  pauseBGM() {
    if (this.currentBGM && this.currentBGM.isPlaying) {
      this.currentBGM.pause();
    }
  }

  /**
   * 恢复 BGM
   */
  resumeBGM() {
    if (this.currentBGM && this.currentBGM.isPaused) {
      this.currentBGM.resume();
    }
  }

  /**
   * BGM 淡出
   * @param {number} duration - 淡出时长（毫秒）
   * @param {Function} onComplete - 完成回调
   */
  fadeOutBGM(duration = 1000, onComplete = null) {
    if (!this.currentBGM) return;

    if (this.fadeTween) {
      this.fadeTween.stop();
    }

    this.fadeTween = this.scene.tweens.add({
      targets: this.currentBGM,
      volume: 0,
      duration: duration,
      ease: 'Linear',
      onComplete: () => {
        this.stopBGM();
        this.fadeTween = null;
        if (onComplete) onComplete();
      }
    });
  }

  /**
   * BGM 淡入
   * @param {number} duration - 淡入时长（毫秒）
   * @param {number} targetVolume - 目标音量 (0-1)
   */
  fadeInBGM(duration = 1000, targetVolume = null) {
    if (!this.currentBGM) return;

    const target = targetVolume ?? this.getEffectiveVolume('bgm');

    // 从 0 开始
    this.currentBGM.setVolume(0);

    if (!this.currentBGM.isPlaying) {
      this.currentBGM.play();
    }

    if (this.fadeTween) {
      this.fadeTween.stop();
    }

    this.fadeTween = this.scene.tweens.add({
      targets: this.currentBGM,
      volume: target,
      duration: duration,
      ease: 'Linear',
      onComplete: () => {
        this.fadeTween = null;
      }
    });
  }

  /**
   * 交叉淡入淡出切换 BGM
   * @param {string} newKey - 新的 BGM key
   * @param {number} duration - 过渡时长（毫秒）
   * @param {Object} config - 新 BGM 的配置
   */
  crossfadeBGM(newKey, duration = 2000, config = {}) {
    const oldBGM = this.currentBGM;

    // 淡出旧的
    if (oldBGM) {
      this.fadeOutBGM(duration);
    }

    // 延迟后播放新的并淡入
    this.scene.time.delayedCall(duration / 2, () => {
      this.playBGM(newKey, { ...config, volume: 0 });
      this.fadeInBGM(duration / 2, config.volume);
    });
  }

  // ===== 音效管理 =====

  /**
   * 播放音效
   * @param {string} key - 音频资源 key
   * @param {Object} config - 配置选项
   * @returns {Phaser.Sound.BaseSound|null}
   */
  playSE(key, config = {}) {
    try {
      // 检查资源是否存在
      if (!this.scene.cache.audio.exists(key)) {
        console.warn(`AudioManager: SE "${key}" not found in cache`);
        return null;
      }

      // 检查并发限制
      this.cleanupActiveSounds();
      if (this.activeSounds.length >= this.maxConcurrentSounds) {
        // 移除最旧的音效
        const oldest = this.activeSounds.shift();
        if (oldest && oldest.isPlaying) {
          oldest.stop();
        }
      }

      // 静音状态下不播放
      if (this.muted || this.seMuted) {
        return null;
      }

      // 播放音效
      const sound = this.scene.sound.add(key, {
        volume: this.getEffectiveVolume('se', config.volume),
        ...config
      });

      sound.once('complete', () => {
        this.removeActiveSound(sound);
        sound.destroy();
      });

      this.activeSounds.push(sound);
      sound.play();

      return sound;
    } catch (e) {
      console.error('AudioManager: Error playing SE', e);
      return null;
    }
  }

  /**
   * 停止所有音效
   */
  stopAllSE() {
    this.activeSounds.forEach(sound => {
      try {
        if (sound && sound.isPlaying) {
          sound.stop();
        }
      } catch (e) {
        // ignore
      }
    });
    this.activeSounds = [];
  }

  // ===== 音量控制 =====

  /**
   * 设置主音量
   * @param {number} volume - 音量 (0-1)
   */
  setMasterVolume(volume) {
    this.volume.master = Math.max(0, Math.min(1, volume));
    this.updateAllVolumes();
  }

  /**
   * 设置 BGM 音量
   * @param {number} volume - 音量 (0-1)
   */
  setBGMVolume(volume) {
    this.volume.bgm = Math.max(0, Math.min(1, volume));
    if (this.currentBGM) {
      this.currentBGM.setVolume(this.getEffectiveVolume('bgm'));
    }
  }

  /**
   * 设置音效音量
   * @param {number} volume - 音量 (0-1)
   */
  setSEVolume(volume) {
    this.volume.se = Math.max(0, Math.min(1, volume));
    // 音效是一次性的，不需要更新现有音效
  }

  /**
   * 获取有效音量（考虑主音量）
   * @param {string} type - 'bgm' 或 'se'
   * @param {number} customVolume - 自定义音量（可选）
   * @returns {number}
   */
  getEffectiveVolume(type, customVolume = null) {
    const base = customVolume ?? this.volume[type];
    return base * this.volume.master;
  }

  /**
   * 更新所有音频的音量
   */
  updateAllVolumes() {
    if (this.currentBGM) {
      this.currentBGM.setVolume(this.getEffectiveVolume('bgm'));
    }
    // 音效会在下次播放时使用新音量
  }

  // ===== 静音控制 =====

  /**
   * 切换全局静音
   * @returns {boolean} 当前静音状态
   */
  toggleMute() {
    this.muted = !this.muted;
    this.applyMuteState();
    return this.muted;
  }

  /**
   * 设置全局静音
   * @param {boolean} muted - 是否静音
   */
  setMute(muted) {
    this.muted = muted;
    this.applyMuteState();
  }

  /**
   * 切换 BGM 静音
   * @returns {boolean}
   */
  toggleBGMMute() {
    this.bgmMuted = !this.bgmMuted;
    this.applyMuteState();
    return this.bgmMuted;
  }

  /**
   * 切换音效静音
   * @returns {boolean}
   */
  toggleSEMute() {
    this.seMuted = !this.seMuted;
    if (this.seMuted) {
      this.stopAllSE();
    }
    return this.seMuted;
  }

  /**
   * 应用静音状态
   */
  applyMuteState() {
    const shouldMuteBGM = this.muted || this.bgmMuted;
    const shouldMuteSE = this.muted || this.seMuted;

    if (this.currentBGM) {
      if (shouldMuteBGM) {
        this.currentBGM.pause();
      } else {
        this.currentBGM.resume();
      }
    }

    if (shouldMuteSE) {
      this.stopAllSE();
    }
  }

  // ===== 工具方法 =====

  /**
   * 清理已完成的音效
   */
  cleanupActiveSounds() {
    this.activeSounds = this.activeSounds.filter(sound => {
      try {
        return sound && (sound.isPlaying || sound.isPaused);
      } catch (e) {
        return false;
      }
    });
  }

  /**
   * 从活跃列表中移除音效
   */
  removeActiveSound(sound) {
    const index = this.activeSounds.indexOf(sound);
    if (index !== -1) {
      this.activeSounds.splice(index, 1);
    }
  }

  /**
   * 获取当前状态
   * @returns {Object}
   */
  getState() {
    return {
      muted: this.muted,
      bgmMuted: this.bgmMuted,
      seMuted: this.seMuted,
      volume: { ...this.volume },
      currentBGM: this.bgmKey,
      activeSounds: this.activeSounds.length
    };
  }

  /**
   * 销毁管理器
   */
  destroy() {
    this.stopBGM();
    this.stopAllSE();
    if (this.fadeTween) {
      this.fadeTween.stop();
      this.fadeTween = null;
    }
    this.scene = null;
  }
}

export default AudioManager;
