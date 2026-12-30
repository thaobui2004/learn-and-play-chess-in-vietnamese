// Piece values and the Vietnamese names and symbols shown to players.
export const VALUE = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
export const NAME = { p: 'Tốt', n: 'Mã', b: 'Tượng', r: 'Xe', q: 'Hậu', k: 'Vua' };

const SYMBOL = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
// U+FE0E asks for the text form, so phones do not draw the piece as an emoji.
export const glyph = (type) => SYMBOL[type] + '\uFE0E';
