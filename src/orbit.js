const clamp = (value, lower, upper) => Math.max(lower, Math.min(upper, value));
const keys = {
  ArrowLeft: [-.13, 0], ArrowRight: [.13, 0],
  ArrowUp: [0, .11], ArrowDown: [0, -.11],
};

export function cameraControls(helpId) {
  return `<div class="stage-bottom">
    <span class="orbit-help" id="${helpId}">Drag to orbit <span aria-hidden="true">·</span> Scroll to zoom</span>
    <div class="camera-tools" aria-label="Camera controls">
      <button type="button" data-action="out" aria-label="Zoom out" title="Zoom out">−</button>
      <button type="button" data-action="in" aria-label="Zoom in" title="Zoom in">+</button>
      <button type="button" data-action="reset" aria-label="Reset view" title="Reset view">⤾</button>
    </div>
  </div>`;
}

export function bindOrbit(canvas, camera, change, reset, signal) {
  const options = { signal };
  let drag = null;

  function orbit(dx, dy) {
    camera.yaw += dx;
    camera.pitch = clamp(camera.pitch + dy, -1.47, 1.47);
    change();
  }

  function zoom(factor) {
    camera.zoom = clamp(camera.zoom * factor, .58, 2.7);
    change();
  }

  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    drag = [event.clientX, event.clientY];
    canvas.classList.add('dragging');
  }, options);
  canvas.addEventListener('pointermove', event => {
    if (!drag || !event.isPrimary) return;
    orbit((event.clientX - drag[0]) * .011, (event.clientY - drag[1]) * .011);
    drag = [event.clientX, event.clientY];
  }, options);
  canvas.addEventListener('lostpointercapture', () => {
    drag = null;
    canvas.classList.remove('dragging');
  }, options);
  canvas.addEventListener('wheel', event => {
    if (event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    zoom(Math.exp(-event.deltaY * .0013));
  }, { ...options, passive: false });
  canvas.addEventListener('keydown', event => {
    if (keys[event.key]) orbit(...keys[event.key]);
    else if (['+', '='].includes(event.key)) zoom(1.18);
    else if (event.key === '-') zoom(1 / 1.18);
    else if (event.key === 'Home') reset();
    else return;
    event.preventDefault();
  }, options);

  return { in: () => zoom(1.18), out: () => zoom(1 / 1.18), reset };
}
