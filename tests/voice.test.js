import assert from 'node:assert/strict';
import test from 'node:test';
import { playVoice, prepareVoice, stopVoice } from '../public/js/tv/voice.js';

/** Replaces the browser's audio and records what it is asked to do. */
function recordAudio(t) {
  const events = [];
  globalThis.Audio = class {
    constructor(source) {
      this.source = source;
    }
    async play() {
      events.push(`play ${this.source}`);
    }
    pause() {
      events.push(`pause ${this.source}`);
    }
  };
  t.after(() => {
    stopVoice();
    delete globalThis.Audio;
  });
  return events;
}

test('a prepared number is said once', (t) => {
  const events = recordAudio(t);
  prepareVoice(7);
  assert.deepEqual(events, []);
  playVoice();
  playVoice();
  assert.deepEqual(events, ['play /audio/07.m4a']);
});

test('a stopped number is not said', (t) => {
  const events = recordAudio(t);
  prepareVoice(7);
  stopVoice();
  playVoice();
  assert.deepEqual(events, ['pause /audio/07.m4a']);
});

test('the next number interrupts the previous one', (t) => {
  const events = recordAudio(t);
  prepareVoice(7);
  playVoice();
  prepareVoice(24);
  playVoice();
  assert.deepEqual(events, ['play /audio/07.m4a', 'pause /audio/07.m4a', 'play /audio/24.m4a']);
});
