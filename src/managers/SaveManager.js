/**
 * SaveManager - 存档管理器
 *
 * 功能：
 * - localStorage/sessionStorage 持久化
 * - 多存档槽支持
 * - 数据压缩（可选）
 * - 版本迁移
 * - 自动保存
 * - 数据加密（简单混淆）
 * - 云存档接口（预留）
 *
 * 使用示例：
 * const saveManager = new SaveManager('myGame', { version: '1.0.0' });
 * saveManager.save('slot1', { score: 100, level: 5 });
 * const data = saveManager.load('slot1');
 * saveManager.setAutoSave(true, 30000);
 */

export class SaveManager {
  /**
   * @param {string} gameId - 游戏标识符（用于命名空间）
   * @param {Object} config - 配置选项
   */
  constructor(gameId, config = {}) {
    this.gameId = gameId;
    this.storagePrefix = `${gameId}_save_`;
    this.metaPrefix = `${gameId}_meta_`;

    // 配置
    this.version = config.version || '1.0.0';
    this.useSession = config.useSession || false;  // 是否使用 sessionStorage
    this.compress = config.compress || false;       // 是否压缩（暂不实现）
    this.encrypt = config.encrypt || false;         // 是否加密（简单混淆）
    this.maxSlots = config.maxSlots || 10;          // 最大存档槽数

    // 存储接口
    this.storage = this.useSession ? sessionStorage : localStorage;

    // 自动保存
    this.autoSaveEnabled = false;
    this.autoSaveInterval = null;
    this.autoSaveData = null;
    this.autoSaveSlot = 'auto';

    // 迁移函数映射 (版本 -> 迁移函数)
    this.migrations = new Map();

    // 检查存储可用性
    this.checkStorageAvailable();
  }

  // ===== 核心功能 =====

  /**
   * 保存数据
   * @param {string} slotId - 存档槽 ID
   * @param {Object} data - 要保存的数据
   * @returns {boolean} 是否成功
   */
  save(slotId, data) {
    if (!this.storageAvailable) {
      console.warn('SaveManager: Storage not available');
      return false;
    }

    try {
      // 构建存档对象
      const saveData = {
        version: this.version,
        timestamp: Date.now(),
        data: data
      };

      // 加密/混淆
      let serialized = JSON.stringify(saveData);
      if (this.encrypt) {
        serialized = this.obfuscate(serialized);
      }

      // 保存到存储
      const key = this.storagePrefix + slotId;
      this.storage.setItem(key, serialized);

      // 更新元数据
      this.updateMetadata(slotId, saveData);

      console.log(`SaveManager: Saved to slot "${slotId}"`);
      return true;
    } catch (e) {
      console.error('SaveManager: Save failed', e);
      return false;
    }
  }

  /**
   * 加载数据
   * @param {string} slotId - 存档槽 ID
   * @returns {Object|null} 存档数据，失败返回 null
   */
  load(slotId) {
    if (!this.storageAvailable) {
      console.warn('SaveManager: Storage not available');
      return null;
    }

    try {
      const key = this.storagePrefix + slotId;
      let serialized = this.storage.getItem(key);

      if (!serialized) {
        console.log(`SaveManager: No save found in slot "${slotId}"`);
        return null;
      }

      // 解密/反混淆
      if (this.encrypt) {
        serialized = this.deobfuscate(serialized);
      }

      let saveData = JSON.parse(serialized);

      // 版本迁移
      if (saveData.version !== this.version) {
        saveData = this.migrate(saveData);
      }

      console.log(`SaveManager: Loaded from slot "${slotId}"`);
      return saveData.data;
    } catch (e) {
      console.error('SaveManager: Load failed', e);
      return null;
    }
  }

  /**
   * 删除存档
   * @param {string} slotId - 存档槽 ID
   * @returns {boolean}
   */
  delete(slotId) {
    if (!this.storageAvailable) return false;

    try {
      const key = this.storagePrefix + slotId;
      this.storage.removeItem(key);

      // 删除元数据
      const metaKey = this.metaPrefix + slotId;
      this.storage.removeItem(metaKey);

      console.log(`SaveManager: Deleted slot "${slotId}"`);
      return true;
    } catch (e) {
      console.error('SaveManager: Delete failed', e);
      return false;
    }
  }

  /**
   * 检查存档是否存在
   * @param {string} slotId
   * @returns {boolean}
   */
  exists(slotId) {
    if (!this.storageAvailable) return false;

    const key = this.storagePrefix + slotId;
    return this.storage.getItem(key) !== null;
  }

  /**
   * 获取所有存档槽信息
   * @returns {Array} [{ slotId, timestamp, version, preview? }, ...]
   */
  getAllSlots() {
    if (!this.storageAvailable) return [];

    const slots = [];

    for (let i = 0; i < this.storage.length; i++) {
      const key = this.storage.key(i);

      if (key && key.startsWith(this.metaPrefix)) {
        try {
          const slotId = key.substring(this.metaPrefix.length);
          const metaData = JSON.parse(this.storage.getItem(key));
          slots.push({
            slotId,
            ...metaData
          });
        } catch (e) {
          // ignore invalid metadata
        }
      }
    }

    // 按时间戳排序（最新的在前）
    slots.sort((a, b) => b.timestamp - a.timestamp);

    return slots;
  }

  /**
   * 清空所有存档
   * @returns {number} 删除的存档数量
   */
  clearAll() {
    if (!this.storageAvailable) return 0;

    let count = 0;
    const keysToRemove = [];

    for (let i = 0; i < this.storage.length; i++) {
      const key = this.storage.key(i);
      if (key && (key.startsWith(this.storagePrefix) || key.startsWith(this.metaPrefix))) {
        keysToRemove.push(key);
      }
    }

    keysToRemove.forEach(key => {
      this.storage.removeItem(key);
      count++;
    });

    console.log(`SaveManager: Cleared ${count} items`);
    return count;
  }

  // ===== 自动保存 =====

  /**
   * 启用/禁用自动保存
   * @param {boolean} enabled
   * @param {number} interval - 间隔时间（毫秒）
   * @param {string} slotId - 保存槽 ID
   */
  setAutoSave(enabled, interval = 30000, slotId = 'auto') {
    this.autoSaveEnabled = enabled;
    this.autoSaveSlot = slotId;

    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = null;
    }

    if (enabled) {
      this.autoSaveInterval = setInterval(() => {
        if (this.autoSaveData) {
          this.save(this.autoSaveSlot, this.autoSaveData);
          console.log('SaveManager: Auto-saved');
        }
      }, interval);

      console.log(`SaveManager: Auto-save enabled (every ${interval}ms)`);
    } else {
      console.log('SaveManager: Auto-save disabled');
    }
  }

  /**
   * 更新自动保存的数据
   * @param {Object} data
   */
  updateAutoSaveData(data) {
    this.autoSaveData = data;
  }

  /**
   * 立即执行自动保存
   */
  flushAutoSave() {
    if (this.autoSaveEnabled && this.autoSaveData) {
      this.save(this.autoSaveSlot, this.autoSaveData);
      console.log('SaveManager: Auto-save flushed');
    }
  }

  // ===== 版本迁移 =====

  /**
   * 注册版本迁移函数
   * @param {string} fromVersion - 源版本
   * @param {string} toVersion - 目标版本
   * @param {Function} migrationFn - 迁移函数 (data) => newData
   */
  registerMigration(fromVersion, toVersion, migrationFn) {
    const key = `${fromVersion}->${toVersion}`;
    this.migrations.set(key, migrationFn);
    console.log(`SaveManager: Registered migration ${key}`);
  }

  /**
   * 执行版本迁移
   * @param {Object} saveData
   * @returns {Object}
   */
  migrate(saveData) {
    const fromVersion = saveData.version;
    const toVersion = this.version;

    console.log(`SaveManager: Migrating from ${fromVersion} to ${toVersion}`);

    const key = `${fromVersion}->${toVersion}`;
    const migrationFn = this.migrations.get(key);

    if (migrationFn) {
      try {
        const migratedData = migrationFn(saveData.data);
        return {
          version: toVersion,
          timestamp: saveData.timestamp,
          data: migratedData
        };
      } catch (e) {
        console.error('SaveManager: Migration failed', e);
        return saveData;  // 回退到原始数据
      }
    } else {
      console.warn(`SaveManager: No migration found for ${key}`);
      // 直接更新版本号（假设数据兼容）
      return {
        ...saveData,
        version: toVersion
      };
    }
  }

  // ===== 元数据管理 =====

  /**
   * 更新存档元数据（用于显示存档列表）
   * @param {string} slotId
   * @param {Object} saveData
   */
  updateMetadata(slotId, saveData) {
    try {
      const metaKey = this.metaPrefix + slotId;
      const metadata = {
        timestamp: saveData.timestamp,
        version: saveData.version,
        preview: this.generatePreview(saveData.data)
      };

      this.storage.setItem(metaKey, JSON.stringify(metadata));
    } catch (e) {
      console.warn('SaveManager: Failed to update metadata', e);
    }
  }

  /**
   * 生成存档预览信息
   * @param {Object} data
   * @returns {Object}
   */
  generatePreview(data) {
    // 提取常用字段作为预览
    const preview = {};

    // 常见字段
    const commonFields = ['score', 'level', 'playerName', 'playtime', 'coins', 'lives'];

    commonFields.forEach(field => {
      if (data && data[field] !== undefined) {
        preview[field] = data[field];
      }
    });

    return preview;
  }

  /**
   * 获取存档元数据
   * @param {string} slotId
   * @returns {Object|null}
   */
  getMetadata(slotId) {
    if (!this.storageAvailable) return null;

    try {
      const metaKey = this.metaPrefix + slotId;
      const metadata = this.storage.getItem(metaKey);
      return metadata ? JSON.parse(metadata) : null;
    } catch (e) {
      console.error('SaveManager: Failed to get metadata', e);
      return null;
    }
  }

  // ===== 加密/混淆 =====

  /**
   * 简单混淆（Base64 + 反转）
   * @param {string} data
   * @returns {string}
   */
  obfuscate(data) {
    try {
      // Base64 编码
      const base64 = btoa(encodeURIComponent(data));
      // 反转字符串
      return base64.split('').reverse().join('');
    } catch (e) {
      console.error('SaveManager: Obfuscation failed', e);
      return data;
    }
  }

  /**
   * 反混淆
   * @param {string} data
   * @returns {string}
   */
  deobfuscate(data) {
    try {
      // 反转字符串
      const reversed = data.split('').reverse().join('');
      // Base64 解码
      return decodeURIComponent(atob(reversed));
    } catch (e) {
      console.error('SaveManager: Deobfuscation failed', e);
      return data;
    }
  }

  // ===== 导入/导出 =====

  /**
   * 导出存档为 JSON 字符串
   * @param {string} slotId
   * @returns {string|null}
   */
  export(slotId) {
    const data = this.load(slotId);
    if (!data) return null;

    try {
      return JSON.stringify({
        gameId: this.gameId,
        version: this.version,
        slotId: slotId,
        timestamp: Date.now(),
        data: data
      }, null, 2);
    } catch (e) {
      console.error('SaveManager: Export failed', e);
      return null;
    }
  }

  /**
   * 从 JSON 字符串导入存档
   * @param {string} jsonString
   * @param {string} targetSlotId - 目标存档槽
   * @returns {boolean}
   */
  import(jsonString, targetSlotId) {
    try {
      const imported = JSON.parse(jsonString);

      // 验证
      if (imported.gameId !== this.gameId) {
        console.error('SaveManager: Game ID mismatch');
        return false;
      }

      // 保存到目标槽
      return this.save(targetSlotId, imported.data);
    } catch (e) {
      console.error('SaveManager: Import failed', e);
      return false;
    }
  }

  // ===== 工具方法 =====

  /**
   * 检查 Storage 是否可用
   */
  checkStorageAvailable() {
    try {
      const testKey = '__storage_test__';
      this.storage.setItem(testKey, 'test');
      this.storage.removeItem(testKey);
      this.storageAvailable = true;
    } catch (e) {
      console.error('SaveManager: Storage not available', e);
      this.storageAvailable = false;
    }
  }

  /**
   * 获取存储使用情况
   * @returns {Object} { used, total, available }
   */
  getStorageUsage() {
    if (!this.storageAvailable) return null;

    try {
      let used = 0;
      for (let i = 0; i < this.storage.length; i++) {
        const key = this.storage.key(i);
        if (key) {
          const value = this.storage.getItem(key);
          used += key.length + (value ? value.length : 0);
        }
      }

      // localStorage 通常限制为 5-10 MB
      const total = 5 * 1024 * 1024;  // 假设 5 MB

      return {
        used: used,
        total: total,
        available: total - used,
        percentage: ((used / total) * 100).toFixed(2)
      };
    } catch (e) {
      console.error('SaveManager: Failed to get storage usage', e);
      return null;
    }
  }

  /**
   * 格式化时间戳
   * @param {number} timestamp
   * @returns {string}
   */
  formatTimestamp(timestamp) {
    const date = new Date(timestamp);
    return date.toLocaleString();
  }

  /**
   * 销毁管理器
   */
  destroy() {
    if (this.autoSaveInterval) {
      clearInterval(this.autoSaveInterval);
      this.autoSaveInterval = null;
    }

    this.autoSaveData = null;
    this.storage = null;
  }
}

export default SaveManager;
