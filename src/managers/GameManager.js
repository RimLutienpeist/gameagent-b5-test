import Phaser from 'phaser';
import { Bridge } from './Bridge.js';
import { CONFIG } from '../config.js';

export const EVT = Object.freeze({
  START: 'start',
  PAUSE: 'pause',
  RESUME: 'resume',
  GAME_OVER: 'gameover',
  HOST_START: 'host:start',
  PROGRESS: 'progress',
});

class GM extends Phaser.Events.EventEmitter {
  constructor(bridge = Bridge) {
    super();
    this.bridge = bridge;
    // default orientation can be overridden by host/bridge later
    this.orientation = CONFIG.DEFAULT_ORIENTATION;
    // expose EVT on instance for backward compatibility
    this.EVT = EVT;

    // bind handler so we can off() later (important for tests / hot-reload)
    this._onBridgeHostStart = () => this.emit(EVT.HOST_START);
    if (this.bridge && typeof this.bridge.on === 'function') {
      this.bridge.on('HOST_START', this._onBridgeHostStart);
    }
  }

  postProgress(payload) {
    try {
      this.emit(EVT.PROGRESS, payload);
    } catch (e) {
      // Emit should not throw, but guard anyway
      console.warn('GameManager.emit error', e);
    }

    try {
      if (this.bridge && typeof this.bridge.post === 'function') {
        this.bridge.post('PROGRESS', payload);
      }
    } catch (e) {
      console.warn('Bridge.post failed', e);
    }
  }

  dispose() {
    // remove bridge listener to avoid leaks in tests/hot-reload
    if (this.bridge && this._onBridgeHostStart && typeof this.bridge.off === 'function') {
      this.bridge.off('HOST_START', this._onBridgeHostStart);
    }
    this.removeAllListeners();
  }
}

export const GameManager = new GM();
export default GameManager;