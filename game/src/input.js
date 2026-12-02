// input.js — keyboard and mouse state for Neon Voidstrike.
// Tracks held keys, one-shot presses, and pointer position so the game
// loop can answer controls in the same frame they happen.

export class InputState {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseX = null;
    this.mouseY = null;
    this.mouseDown = false;
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!this.keys.has(e.code)) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.mouseDown = false; });

    canvas.addEventListener('pointermove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
    });
    canvas.addEventListener('pointerdown', (e) => {
      this.mouseDown = true;
      const rect = canvas.getBoundingClientRect();
      this.mouseX = (e.clientX - rect.left) * (canvas.width / rect.width);
      this.mouseY = (e.clientY - rect.top) * (canvas.height / rect.height);
      this.pressed.add('PointerDown');
    });
    window.addEventListener('pointerup', () => { this.mouseDown = false; });
  }

  isDown(code) { return this.keys.has(code); }

  moveAxisX() {
    let axis = 0;
    if (this.isDown('ArrowLeft') || this.isDown('KeyA')) axis -= 1;
    if (this.isDown('ArrowRight') || this.isDown('KeyD')) axis += 1;
    return axis;
  }

  moveAxisY() {
    let axis = 0;
    if (this.isDown('ArrowUp') || this.isDown('KeyW')) axis -= 1;
    if (this.isDown('ArrowDown') || this.isDown('KeyS')) axis += 1;
    return axis;
  }

  wantsFire() {
    return this.isDown('Space') || this.isDown('KeyZ') || this.mouseDown;
  }

  consumePress(code) {
    if (this.pressed.has(code)) { this.pressed.delete(code); return true; }
    return false;
  }

  anyStartPress() {
    return this.consumePress('Space') || this.consumePress('Enter')
      || this.consumePress('KeyR') || this.consumePress('PointerDown');
  }

  endFrame() { this.pressed.clear(); }
}
