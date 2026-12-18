// input.js — mouse and keyboard for BRIDGE OF CARDS.
// Click a card to select it, click it again (or LAY SPAN / Enter) to lay it.
// Keys 1–9 select, D discards and draws, F forces a mismatch, Esc is menu,
// M mutes. The canvas is scaled by CSS; clicks are mapped back to 1280x800.

export function canvasPoint(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * 1280,
    y: ((event.clientY - rect.top) / rect.height) * 800,
  };
}

export function hit(rect, point) {
  return point.x >= rect.x && point.x <= rect.x + rect.w
    && point.y >= rect.y && point.y <= rect.y + rect.h;
}

export function attachInput(canvas, handlers) {
  canvas.addEventListener('pointerdown', (event) => {
    handlers.onPointer(canvasPoint(canvas, event));
  });
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Tab') event.preventDefault();
    handlers.onKey(event.key);
  });
}
