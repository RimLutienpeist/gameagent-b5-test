export class InputManager {
  constructor(scene) {
    this.scene = scene;
    this.cursors = scene.input.keyboard.createCursorKeys();
    this.keySpace = scene.input.keyboard.addKey('SPACE');

    // 触摸占位：记录最新触摸点，简单映射为水平轴
    this.touchX = null;
    scene.input.on('pointerdown', (p) => this.touchX = p.x);
    scene.input.on('pointermove', (p) => this.touchX = p.isDown ? p.x : this.touchX);
    scene.input.on('pointerup', () => this.touchX = null);

    this._prevFire = false;
  }

  sample() {
    let xAxis = 0;
    if (this.cursors.left.isDown) xAxis -= 1;
    if (this.cursors.right.isDown) xAxis += 1;

    if (this.touchX != null) {
      const center = this.scene.scale.width / 2;
      xAxis = Math.max(-1, Math.min(1, (this.touchX - center) / center));
    }

    const isFire = this.keySpace.isDown;
    const justPressed = isFire && !this._prevFire;
    this._prevFire = isFire;

    return {
      xAxis,
      actionFire: { pressed: isFire, justPressed },
    };
  }
}