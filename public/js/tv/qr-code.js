import { byId } from '../shared/dom.js';
import qrcode from '../vendor/qrcode-generator.js';

const AUTO_SIZE = 0;
const ERROR_CORRECTION = 'M';
/** Empty border that scanners need, in QR modules. */
const QUIET_ZONE = 4;

/** Address that connects a phone. The part after # is never sent in page requests. */
function phoneUrl(gameId) {
  return `${location.origin}/controle#${gameId}`;
}

/** Shows the QR code a phone scans to control the game. */
export function renderQrCode(gameId) {
  const code = qrcode(AUTO_SIZE, ERROR_CORRECTION);
  code.addData(phoneUrl(gameId));
  code.make();

  const count = code.getModuleCount();
  const modules = Array.from({ length: count ** 2 }, (_, i) => [Math.floor(i / count), i % count]);
  const path = modules
    .filter(([row, column]) => code.isDark(row, column))
    .map(([row, column]) => `M${column + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`)
    .join('');
  const size = count + QUIET_ZONE * 2;

  byId('qr-code').innerHTML = `
    <svg viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">
      <path fill="#fff" d="M0 0h${size}v${size}H0z"/>
      <path fill="currentColor" d="${path}"/>
    </svg>`;
}
