import { TOTAL_NUMBERS } from '../shared/numbers.js';

export const MESSAGES = {
  connecting: { title: 'Conectando…', text: 'Aguarde um instante.' },
  offline: { title: 'Sem conexão', text: 'Tentando reconectar…' },
  noCode: {
    title: 'Escaneie o código da TV',
    text: 'Abra a câmera do celular e aponte para o código QR que aparece na TV.',
  },
  missing: {
    title: 'Este bingo não existe mais',
    text: 'Escaneie o código QR que aparece na TV para conectar de novo.',
  },
  busy: {
    title: 'Outro celular já controla este bingo',
    text: 'Para usar este aparelho, libere o controle no computador e escaneie o código de novo.',
    canRetry: true,
  },
  released: {
    title: 'Este celular não está mais no controle',
    text: 'Para voltar a usar este aparelho, escaneie o código QR que aparece na TV.',
    canRetry: true,
  },
};

export function hintText(drawnCount, isRevealing) {
  if (isRevealing) return 'Acompanhe na TV';
  const remaining = TOTAL_NUMBERS - drawnCount;
  if (drawnCount === 0) return 'Aguardando o primeiro sorteio';
  if (remaining === 0) return 'Sorteio completo';
  return remaining === 1 ? 'Falta 1 número' : `Faltam ${remaining} números`;
}

export function drawButtonText(drawnCount, isRevealing) {
  if (isRevealing) return 'Sorteando…';
  if (drawnCount === 0) return 'Sortear número';
  if (drawnCount === TOTAL_NUMBERS) return 'Todos os números foram sorteados';
  return 'Sortear próximo número';
}

export function boardText(isVisible) {
  return isVisible ? 'A tabela está visível na TV' : 'A tabela está oculta na TV';
}

export function voiceText(isOn) {
  return isOn ? 'A TV fala cada número' : 'A TV está sem voz';
}

export function restartText(drawnCount) {
  return drawnCount === 1
    ? 'O número já sorteado será apagado do telão.'
    : `Os ${drawnCount} números já sorteados serão apagados do telão.`;
}
