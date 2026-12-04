// Starlight Voyage — keyboard and mouse input.
// Tracks held keys, the mouse position over the canvas, and click targets in
// world coordinates. The game loop reads this, never the DOM directly.

export function createInput(canvas) {
  const input = {
    keys: { up: false, down: false, left: false, right: false, harvest: false },
    mouse: { x: 0, y: 0, worldX: 0, worldY: 0 },
    // Set once per click; the loop consumes it and clears it.
    click: null,
    // One-shot actions the loop consumes: restart, mute, pause, start.
    pressed: { restart: false, mute: false, pause: false, start: false },
  };

  const keyMap = {
    KeyW: 'up', ArrowUp: 'up',
    KeyS: 'down', ArrowDown: 'down',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    KeyE: 'harvest',
  };

  function onKeyDown(event) {
    const mapped = keyMap[event.code];
    if (mapped) {
      input.keys[mapped] = true;
      event.preventDefault();
      return;
    }
    if (event.code === 'KeyR') input.pressed.restart = true;
    if (event.code === 'KeyM') input.pressed.mute = true;
    if (event.code === 'KeyP') input.pressed.pause = true;
    if (event.code === 'Enter' || event.code === 'Space') input.pressed.start = true;
    if (event.code === 'Space') event.preventDefault();
  }

  function onKeyUp(event) {
    const mapped = keyMap[event.code];
    if (mapped) input.keys[mapped] = false;
  }

  function onMouseMove(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
  }

  function onClick(event) {
    const rect = canvas.getBoundingClientRect();
    input.mouse.x = event.clientX - rect.left;
    input.mouse.y = event.clientY - rect.top;
    input.click = { x: input.mouse.x, y: input.mouse.y };
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('click', onClick);

  return input;
}

// Clear the one-shot flags after the loop has read them.
export function consumePressed(input) {
  const pressed = { ...input.pressed };
  input.pressed.restart = false;
  input.pressed.mute = false;
  input.pressed.pause = false;
  input.pressed.start = false;
  return pressed;
}
