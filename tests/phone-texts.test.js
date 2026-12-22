import assert from 'node:assert/strict';
import test from 'node:test';
import { drawButtonText, hintText, restartText } from '../public/js/phone/texts.js';

test('the hint counts the remaining numbers', () => {
  assert.equal(hintText(0, false), 'Aguardando o primeiro sorteio');
  assert.equal(hintText(1, false), 'Faltam 98 números');
  assert.equal(hintText(98, false), 'Falta 1 número');
  assert.equal(hintText(99, false), 'Sorteio completo');
});

test('the draw button follows the game', () => {
  assert.equal(drawButtonText(0, false), 'Sortear número');
  assert.equal(drawButtonText(1, false), 'Sortear próximo número');
  assert.equal(drawButtonText(99, false), 'Todos os números foram sorteados');
});

test('the phone waits for the TV to reveal the number', () => {
  assert.equal(hintText(5, true), 'Acompanhe na TV');
  assert.equal(drawButtonText(5, true), 'Sorteando…');
});

test('the new game warning uses the singular for one number', () => {
  assert.match(restartText(1), /^O número já sorteado será apagado/);
  assert.match(restartText(2), /^Os 2 números já sorteados serão apagados/);
});
