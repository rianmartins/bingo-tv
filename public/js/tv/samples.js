// Sample states from the Figma design. Ticket 3 replaces them with the real game.
const allNumbers = Array.from({ length: 99 }, (_, i) => i + 1);

export const samples = [
  { connected: false, drawn: [], boardVisible: true },
  { connected: true, drawn: [], boardVisible: true },
  { connected: true, drawn: [24], boardVisible: true },
  { connected: true, drawn: [24, 71, 94, 7, 52, 86], boardVisible: true },
  { connected: true, drawn: [24, 71, 94, 7, 52, 86], boardVisible: false },
  { connected: true, drawn: allNumbers, boardVisible: true },
];
