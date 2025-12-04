class BridgeImpl {
  constructor() {
    this.listeners = new Map();
    window.addEventListener('message', (e) => {
      const { type, payload } = e.data || {};
      if (!type) return;
      this._emit(type, payload);
    });
    // 游戏就绪通知
    this.post('GAME_READY', {});
  }

  on(type, cb) {
    if (!this.listeners.has(type)) this.listeners.set(type, new Set());
    this.listeners.get(type).add(cb);
  }

  off(type, cb) {
    this.listeners.get(type)?.delete(cb);
  }

  _emit(type, payload) {
    this.listeners.get(type)?.forEach((cb) => cb(payload));
  }

  post(type, payload) {
    if (window.parent) {
      window.parent.postMessage({ type, payload }, '*');
    }
  }
}

export const Bridge = new BridgeImpl();