// Input — keyboard + mouse, dengan antrian event sekali-tekan (pressed).
// main.js mengonsumsi `pressed` tiap frame lalu mengosongkannya.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // tombol yang baru ditekan sejak frame lalu
    this.mouse = { x: 0, y: 0, down: false, clicked: false, clickX: 0, clickY: 0 };
    this._canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if ([' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
      this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    });
    canvas.addEventListener('mousedown', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.down = true;
      this.mouse.clicked = true;
      this.mouse.clickX = (e.clientX - r.left) * (canvas.width / r.width);
      this.mouse.clickY = (e.clientY - r.top) * (canvas.height / r.height);
    });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
    canvas.addEventListener('touchstart', (e) => {
      e.preventDefault();
      const t = e.touches[0];
      const r = canvas.getBoundingClientRect();
      this.mouse.down = true;
      this.mouse.clicked = true;
      this.mouse.clickX = (t.clientX - r.left) * (canvas.width / r.width);
      this.mouse.clickY = (t.clientY - r.top) * (canvas.height / r.height);
    }, { passive: false });
    window.addEventListener('touchend', () => { this.mouse.down = false; });
  }

  down(key) { return this.keys.has(key); }
  wasPressed(key) { return this.pressed.has(key); }

  // Panggil di akhir tiap frame.
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
