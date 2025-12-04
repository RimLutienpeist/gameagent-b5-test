/**
 * PoolManager - 对象池管理器
 *
 * 功能：
 * - 通用对象池（避免频繁创建/销毁）
 * - 多种对象类型支持
 * - 自动扩容
 * - 统计和监控
 * - 预热（预创建对象）
 *
 * 使用示例：
 * const poolManager = new PoolManager(scene);
 * const bulletPool = poolManager.createPool('bullet', BulletClass, 50);
 * const bullet = bulletPool.spawn(x, y);
 * bulletPool.despawn(bullet);
 */

export class PoolManager {
  /**
   * @param {Phaser.Scene} scene - Phaser 场景实例
   * @param {Object} config - 配置选项
   */
  constructor(scene, config = {}) {
    this.scene = scene;
    this.pools = new Map();

    // 配置
    this.autoExpand = config.autoExpand ?? true;  // 自动扩容
    this.maxExpansion = config.maxExpansion ?? 1000;  // 最大扩容数量
    this.enableStats = config.enableStats ?? true;  // 启用统计

    // 统计信息
    this.stats = {
      totalSpawns: 0,
      totalDespawns: 0,
      currentActive: 0
    };
  }

  // ===== 池管理 =====

  /**
   * 创建对象池
   * @param {string} poolId - 池 ID
   * @param {Function|string} classOrKey - 类构造函数或纹理 key
   * @param {number} size - 初始大小
   * @param {Object} poolConfig - 池配置
   * @returns {Pool}
   */
  createPool(poolId, classOrKey, size = 10, poolConfig = {}) {
    if (this.pools.has(poolId)) {
      console.warn(`PoolManager: Pool "${poolId}" already exists`);
      return this.pools.get(poolId);
    }

    const pool = new Pool(this.scene, poolId, classOrKey, size, {
      autoExpand: this.autoExpand,
      maxExpansion: this.maxExpansion,
      ...poolConfig
    });

    this.pools.set(poolId, pool);
    console.log(`PoolManager: Created pool "${poolId}" with size ${size}`);

    return pool;
  }

  /**
   * 获取对象池
   * @param {string} poolId
   * @returns {Pool|null}
   */
  getPool(poolId) {
    return this.pools.get(poolId) || null;
  }

  /**
   * 删除对象池
   * @param {string} poolId
   * @returns {boolean}
   */
  deletePool(poolId) {
    const pool = this.pools.get(poolId);
    if (pool) {
      pool.destroy();
      this.pools.delete(poolId);
      console.log(`PoolManager: Deleted pool "${poolId}"`);
      return true;
    }
    return false;
  }

  /**
   * 清空所有对象池
   */
  clearAll() {
    this.pools.forEach(pool => pool.clear());
    console.log('PoolManager: Cleared all pools');
  }

  /**
   * 销毁所有对象池
   */
  destroyAll() {
    this.pools.forEach(pool => pool.destroy());
    this.pools.clear();
    console.log('PoolManager: Destroyed all pools');
  }

  // ===== 快捷方法 =====

  /**
   * 从池中生成对象
   * @param {string} poolId
   * @param {...any} args - 传递给对象的参数
   * @returns {any}
   */
  spawn(poolId, ...args) {
    const pool = this.getPool(poolId);
    if (!pool) {
      console.warn(`PoolManager: Pool "${poolId}" not found`);
      return null;
    }

    const obj = pool.spawn(...args);

    if (this.enableStats && obj) {
      this.stats.totalSpawns++;
      this.stats.currentActive++;
    }

    return obj;
  }

  /**
   * 将对象归还到池
   * @param {string} poolId
   * @param {any} obj
   */
  despawn(poolId, obj) {
    const pool = this.getPool(poolId);
    if (!pool) {
      console.warn(`PoolManager: Pool "${poolId}" not found`);
      return;
    }

    pool.despawn(obj);

    if (this.enableStats) {
      this.stats.totalDespawns++;
      this.stats.currentActive--;
    }
  }

  // ===== 统计信息 =====

  /**
   * 获取所有池的统计信息
   * @returns {Object}
   */
  getStats() {
    const poolStats = {};

    this.pools.forEach((pool, poolId) => {
      poolStats[poolId] = pool.getStats();
    });

    return {
      global: this.stats,
      pools: poolStats
    };
  }

  /**
   * 打印统计信息
   */
  printStats() {
    console.log('=== Pool Manager Stats ===');
    console.log('Global:', this.stats);

    this.pools.forEach((pool, poolId) => {
      console.log(`Pool "${poolId}":`, pool.getStats());
    });
  }

  // ===== 工具方法 =====

  /**
   * 预热所有对象池
   */
  warmup() {
    this.pools.forEach((pool, poolId) => {
      pool.warmup();
      console.log(`PoolManager: Warmed up pool "${poolId}"`);
    });
  }

  /**
   * 销毁管理器
   */
  destroy() {
    this.destroyAll();
    this.scene = null;
  }
}

// ===== 对象池类 =====

class Pool {
  /**
   * @param {Phaser.Scene} scene
   * @param {string} poolId
   * @param {Function|string} classOrKey
   * @param {number} initialSize
   * @param {Object} config
   */
  constructor(scene, poolId, classOrKey, initialSize, config = {}) {
    this.scene = scene;
    this.poolId = poolId;
    this.classOrKey = classOrKey;

    // 配置
    this.autoExpand = config.autoExpand ?? true;
    this.maxSize = config.maxSize || config.maxExpansion || 1000;
    this.expandStep = config.expandStep || 10;

    // 判断是类还是纹理 key
    this.isClass = typeof classOrKey === 'function';

    // 对象数组
    this.available = [];  // 可用对象
    this.inUse = new Set();  // 使用中的对象

    // 统计
    this.stats = {
      created: 0,
      spawned: 0,
      despawned: 0,
      currentActive: 0,
      currentAvailable: 0,
      expansions: 0
    };

    // 初始化
    this.expand(initialSize);
  }

  // ===== 核心方法 =====

  /**
   * 生成对象
   * @param {...any} args
   * @returns {any}
   */
  spawn(...args) {
    let obj = null;

    // 从可用池中取对象
    if (this.available.length > 0) {
      obj = this.available.pop();
    } else if (this.autoExpand && this.getTotalSize() < this.maxSize) {
      // 自动扩容
      this.expand(Math.min(this.expandStep, this.maxSize - this.getTotalSize()));
      obj = this.available.pop();
    }

    if (!obj) {
      console.warn(`Pool "${this.poolId}": No available objects and cannot expand`);
      return null;
    }

    // 激活对象
    this.activateObject(obj, ...args);

    // 标记为使用中
    this.inUse.add(obj);

    // 更新统计
    this.stats.spawned++;
    this.stats.currentActive = this.inUse.size;
    this.stats.currentAvailable = this.available.length;

    return obj;
  }

  /**
   * 归还对象
   * @param {any} obj
   */
  despawn(obj) {
    if (!this.inUse.has(obj)) {
      console.warn(`Pool "${this.poolId}": Object not in use`);
      return;
    }

    // 停用对象
    this.deactivateObject(obj);

    // 移除使用标记
    this.inUse.delete(obj);

    // 归还到可用池
    this.available.push(obj);

    // 更新统计
    this.stats.despawned++;
    this.stats.currentActive = this.inUse.size;
    this.stats.currentAvailable = this.available.length;
  }

  /**
   * 扩容
   * @param {number} count
   */
  expand(count) {
    for (let i = 0; i < count; i++) {
      const obj = this.createObject();
      if (obj) {
        this.available.push(obj);
        this.stats.created++;
      }
    }

    this.stats.expansions++;
    this.stats.currentAvailable = this.available.length;
  }

  /**
   * 预热（预激活所有对象）
   */
  warmup() {
    // 生成并立即归还所有对象，确保它们被初始化
    const temp = [];
    while (this.available.length > 0) {
      const obj = this.spawn();
      if (obj) temp.push(obj);
      else break;
    }

    temp.forEach(obj => this.despawn(obj));
  }

  /**
   * 清空使用中的对象（全部归还）
   */
  clear() {
    const inUseArray = Array.from(this.inUse);
    inUseArray.forEach(obj => this.despawn(obj));
    console.log(`Pool "${this.poolId}": Cleared ${inUseArray.length} objects`);
  }

  /**
   * 销毁池
   */
  destroy() {
    // 销毁所有对象
    this.available.forEach(obj => this.destroyObject(obj));
    this.inUse.forEach(obj => this.destroyObject(obj));

    this.available = [];
    this.inUse.clear();

    console.log(`Pool "${this.poolId}": Destroyed`);
  }

  // ===== 对象生命周期 =====

  /**
   * 创建对象
   * @returns {any}
   */
  createObject() {
    try {
      if (this.isClass) {
        // 使用类构造函数创建
        const obj = new this.classOrKey(this.scene, 0, 0);

        // 如果是 Phaser 对象，添加到场景
        if (obj.scene) {
          if (!obj.scene.sys) {
            this.scene.add.existing(obj);
          }
        }

        return obj;
      } else {
        // 使用纹理 key 创建精灵
        const sprite = this.scene.add.sprite(0, 0, this.classOrKey);
        sprite.setActive(false).setVisible(false);
        return sprite;
      }
    } catch (e) {
      console.error(`Pool "${this.poolId}": Failed to create object`, e);
      return null;
    }
  }

  /**
   * 激活对象
   * @param {any} obj
   * @param {...any} args
   */
  activateObject(obj, ...args) {
    // 标准 Phaser 对象激活
    if (obj.setActive) obj.setActive(true);
    if (obj.setVisible) obj.setVisible(true);

    // 调用自定义激活方法
    if (typeof obj.activate === 'function') {
      obj.activate(...args);
    } else if (typeof obj.reset === 'function') {
      obj.reset(...args);
    }

    // 如果传递了位置参数
    if (args.length >= 2 && typeof args[0] === 'number' && typeof args[1] === 'number') {
      if (obj.setPosition) {
        obj.setPosition(args[0], args[1]);
      }
    }
  }

  /**
   * 停用对象
   * @param {any} obj
   */
  deactivateObject(obj) {
    // 标准 Phaser 对象停用
    if (obj.setActive) obj.setActive(false);
    if (obj.setVisible) obj.setVisible(false);

    // 调用自定义停用方法
    if (typeof obj.deactivate === 'function') {
      obj.deactivate();
    }

    // 重置物理（如果有）
    if (obj.body) {
      obj.body.setVelocity(0, 0);
      obj.body.setAcceleration(0, 0);
    }
  }

  /**
   * 销毁对象
   * @param {any} obj
   */
  destroyObject(obj) {
    try {
      if (obj && typeof obj.destroy === 'function') {
        obj.destroy();
      }
    } catch (e) {
      console.error(`Pool "${this.poolId}": Failed to destroy object`, e);
    }
  }

  // ===== 工具方法 =====

  /**
   * 获取总大小
   * @returns {number}
   */
  getTotalSize() {
    return this.available.length + this.inUse.size;
  }

  /**
   * 获取统计信息
   * @returns {Object}
   */
  getStats() {
    return {
      ...this.stats,
      totalSize: this.getTotalSize()
    };
  }
}

export default PoolManager;
