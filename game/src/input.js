// Keyboard and mouse input for Gobble Run.
// Space / ArrowUp / W: jump. ArrowDown / S: slide or hide in a haystack.
// Shift: dash. Enter: start / restart. M: mute. P: pause.
// A mouse click (or tap) jumps too, and clicks the on-screen buttons.
export class Input {
  constructor(canvas) {
    this.jumpPressed = false;
    this.slideHeld = false;
    this.dashPressed = false;
    this.startPressed = false;
    this.mutePressed = false;
    this.pausePressed = false;
    this.clicked = false;
    this.clickX = 0;
    this.clickY = 0;
    this.canvas = canvas;
    this.keys = new Set();
    window.addEventListener('keydown', (event) => this.onKeyDown(event));
    window.addEventListener('keyup', (event) => this.onKeyUp(event));
    canvas.addEventListener('pointerdown', (event) => this.onPointer(event));
  }

  onKeyDown(event) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(event.code)) {
      event.preventDefault();
    }
    if (event.repeat) return;
    this.keys.add(event.code);
    if (event.code === 'Space' || event.code === 'ArrowUp' || event.code === 'KeyW') this.jumpPressed = true;
    if (event.code === 'ArrowDown' || event.code === 'KeyS') this.slideHeld = true;
    if (event.code === 'ShiftLeft' || event.code === 'ShiftRight') this.dashPressed = true;
    if (event.code === 'Enter') this.startPressed = true;
    if (event.code === 'KeyM') this.mutePressed = true;
    if (event.code === 'KeyP') this.pausePressed = true;
  }

  onKeyUp(event) {
    this.keys.delete(event.code);
    if (event.code === 'ArrowDown' || event.code === 'KeyS') this.slideHeld = false;
  }

  onPointer(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.clickX = (event.clientX - rect.left) * (this.canvas.width / rect.width);
    this.clickY = (event.clientY - rect.top) * (this.canvas.height / rect.height);
    this.clicked = true;
    this.jumpPressed = true;
  }

  /** Edge-triggered flags are consumed after each fixed step. */
  consume() {
    const pressed = {
      jump: this.jumpPressed,
      dash: this.dashPressed,
      start: this.startPressed,
      mute: this.mutePressed,
      pause: this.pausePressed,
      click: this.clicked,
      clickX: this.clickX,
      clickY: this.clickY,
    };
    this.jumpPressed = false;
    this.dashPressed = false;
    this.startPressed = false;
    this.mutePressed = false;
    this.pausePressed = false;
    this.clicked = false;
    return pressed;
  }
}
