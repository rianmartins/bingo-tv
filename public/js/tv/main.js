import { render } from './render.js';
import { samples } from './samples.js';

let index = 0;

function showSample(next) {
  index = (next + samples.length) % samples.length;
  render(samples[index]);
}

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen();
}

// Keys are lowercase so shortcuts also work with Shift or Caps Lock.
const shortcuts = {
  arrowright: () => showSample(index + 1),
  arrowleft: () => showSample(index - 1),
  f: toggleFullscreen,
};

document.addEventListener('keydown', (event) => {
  if (event.metaKey || event.ctrlKey || event.altKey) return;
  shortcuts[event.key.toLowerCase()]?.();
});

showSample(0);
