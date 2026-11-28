// input.js — keyboard and mouse, kept in one place so the game
// loop never touches raw events. Keys are WASD or arrows to move,
// Space to dash, P to pause, M to mute, R to restart, Enter to
// start. The mouse steers too: hold the button and the turkey
// runs toward the pointer; buttons on the menus are clicked.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false };
    this._pressed = new Set();
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) {
        e.preventDefault();
      }
      if (!e.repeat) this._pressed.add(k);
      this.keys.add(k);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouse.down = false;
    });

    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.mouse.down = true;
      this.mouse.clicked = true;
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
  }

  // True only on the frame the key went down.
  pressed(key) {
    return this._pressed.has(key.toLowerCase());
  }

  // True while the key is held.
  held(key) {
    return this.keys.has(key.toLowerCase());
  }

  // Movement direction from keys, normalised. Zero when idle.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.held('a') || this.held('arrowleft')) x -= 1;
    if (this.held('d') || this.held('arrowright')) x += 1;
    if (this.held('w') || this.held('arrowup')) y -= 1;
    if (this.held('s') || this.held('arrowdown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.hypot(x, y);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  // True when the player is asking to dash right now.
  wantsDash() {
    return this.pressed(' ') || this.pressed('shift');
  }

  // Call once per frame after the game has read the input, so a
  // press is never seen twice.
  endFrame() {
    this._pressed.clear();
    this.mouse.clicked = false;
  }
}
