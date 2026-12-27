// Barlow Condensed on the after-workout posters: how wide each character is, in
// thousandths of the size (measured from the font files), to fit words to the screen.
export const POSTER_FONT = {
  capTop: 0.3, // from the top of the line to the top of the capitals
  capHeight: 0.7,
  lineHeight: 1.2,
  spacing: -0.02,
  unknown: 600, // any other character
  black: {
    A: 515, B: 469, C: 462, D: 469, E: 431, F: 419, G: 464, H: 471, I: 233, J: 456, K: 501, L: 433, M: 549, N: 512, O: 469, P: 467,
    Q: 459, R: 475, S: 449, T: 484, U: 467, V: 505, W: 698, X: 488, Y: 493, Z: 411, '0': 445, '1': 294, '2': 449, '3': 440, '4': 514,
    '5': 445, '6': 446, '7': 422, '8': 438, '9': 442, ' ': 194, '+': 423, ',': 226, '.': 239, ':': 308, '-': 333, "'": 198, '&': 624, '/': 456,
  } as Record<string, number>,
  light: {
    A: 379, B: 430, C: 428, D: 449, E: 414, F: 387, G: 433, H: 456, I: 204, J: 406, K: 429, L: 377, M: 499, N: 473, O: 438, P: 423,
    Q: 426, R: 423, S: 397, T: 399, U: 461, V: 414, W: 588, X: 411, Y: 399, Z: 379, '0': 429, '1': 241, '2': 380, '3': 389, '4': 386,
    '5': 389, '6': 390, '7': 345, '8': 405, '9': 383, ' ': 194, '+': 429, ',': 164, '.': 176, ':': 189, '-': 300, "'": 102, '&': 511, '/': 304,
  } as Record<string, number>,
};
