/**
 * Modular keyboard input manager with jump buffering and edge-triggered actions.
 */
export class InputManager {
  constructor(target = window) {
    this.target = target;
    this.held = new Set();
    this.justPressed = new Set();
    this.jumpBufferTimer = 0;

    this._onKeyDown = this._onKeyDown.bind(this);
    this._onKeyUp = this._onKeyUp.bind(this);
    this._onBlur = this._onBlur.bind(this);

    this.target.addEventListener('keydown', this._onKeyDown);
    this.target.addEventListener('keyup', this._onKeyUp);
    this.target.addEventListener('blur', this._onBlur);
  }

  _onKeyDown(event) {
    const code = event.code;
    if (
      code === 'Space' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight'
    ) {
      event.preventDefault();
    }

    if (!this.held.has(code)) {
      this.justPressed.add(code);
      if (this._isJumpCode(code)) {
        this.jumpBufferTimer = 0.12;
      }
    }
    this.held.add(code);
  }

  _onKeyUp(event) {
    this.held.delete(event.code);
  }

  _onBlur() {
    this.held.clear();
    this.justPressed.clear();
    this.jumpBufferTimer = 0;
  }

  _isJumpCode(code) {
    return code === 'Space' || code === 'KeyW' || code === 'ArrowUp';
  }

  update(dt) {
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }
  }

  getMoveAxis() {
    const left = this.held.has('KeyA') || this.held.has('ArrowLeft');
    const right = this.held.has('KeyD') || this.held.has('ArrowRight');
    return (right ? 1 : 0) - (left ? 1 : 0);
  }

  isJumpHeld() {
    return this.held.has('Space') || this.held.has('KeyW') || this.held.has('ArrowUp');
  }

  hasJumpBuffer() {
    return this.jumpBufferTimer > 0;
  }

  consumeJumpBuffer() {
    this.jumpBufferTimer = 0;
  }

  wasPressed(code) {
    return this.justPressed.has(code);
  }

  isHeld(code) {
    return this.held.has(code);
  }

  clearFrame() {
    this.justPressed.clear();
  }

  destroy() {
    this.target.removeEventListener('keydown', this._onKeyDown);
    this.target.removeEventListener('keyup', this._onKeyUp);
    this.target.removeEventListener('blur', this._onBlur);
  }
}
