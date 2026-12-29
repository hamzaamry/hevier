// Figtree Bold on Home: how wide each character is, in thousandths of the size (measured
// from the font file), to know a sentence's lines before it is on screen.
export const HOME_FONT = {
  unknown: 600, // any other character
  bold: {
    ' ': 238, '!': 312, '"': 412, '#': 631, '$': 554, '%': 813, '&': 647, "'": 245, '(': 382, ')': 382, '*': 488, '+': 632, ',': 257, '-': 408, '.': 248, '/': 432, '0': 648, '1': 422, '2': 579, '3': 556, '4': 633, '5': 581, '6': 580,
    '7': 556, '8': 612, '9': 580, ':': 301, ';': 305, '?': 513, A: 714, B: 612, C: 725, D: 700, E: 589, F: 554, G: 743,
    H: 750, I: 289, J: 552, K: 666, L: 537, M: 857, N: 773, O: 787, P: 603, Q: 789, R: 645, S: 607, T: 584, U: 704, V: 722, W: 985, X: 679, Y: 647, Z: 632, a: 533, b: 596, c: 546, d: 595, e: 554, f: 393, g: 601, h: 570, i: 262, j: 291,
    k: 538, l: 246, m: 872, n: 568, o: 581, p: 601, q: 592, r: 379, s: 466, t: 402, u: 568, v: 556, w: 835, x: 536, y: 576, z: 477, '’': 219, '×': 632,
  } as Record<string, number>,
};
