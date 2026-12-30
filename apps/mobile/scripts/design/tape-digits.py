#!/usr/bin/env python3
# Writes lib/body/digits.ts: Figtree's digits as outlines, for the numbers printed on the Body page's tapes.
# Usage (needs fonttools): python3 scripts/design/tape-digits.py Figtree_600SemiBold.ttf > lib/body/digits.ts
import sys
from fontTools.pens.basePen import BasePen
from fontTools.ttLib import TTFont

SIZE = 15  # dp
font = TTFont(sys.argv[1])
scale = SIZE / font['head'].unitsPerEm
glyphs, cmap = font.getGlyphSet(), font.getBestCmap()


class Relative(BasePen):
    def __init__(self, glyph_set):
        super().__init__(glyph_set)
        self.out, self.at = [], (0, 0)

    # Steps between rounded places, so rounding never adds up.
    def step(self, *points):
        start, text = self.at, []
        for x, y in points:
            p = (round(x * scale, 2), round(-y * scale, 2))
            text += [f'{p[0] - start[0]:.2f}'.rstrip('0').rstrip('.'), f'{p[1] - start[1]:.2f}'.rstrip('0').rstrip('.')]
            self.at = p
        return ' '.join('0' if t in ('-0', '') else t for t in text)

    def _moveTo(self, p):
        self.out.append('m' + self.step(p)); self.start = self.at

    def _lineTo(self, p):
        self.out.append('l' + self.step(p))

    def _qCurveToOne(self, a, b):
        self.out.append('q' + self.step(a, b))

    def _curveToOne(self, a, b, c):
        self.out.append('c' + self.step(a, b, c))

    def _closePath(self):
        self.out.append('z'); self.at = self.start


print('// Made by scripts/design/tape-digits.py: Figtree SemiBold at 15 dp, from the baseline. Width, then outline.')
print('export const DIGITS: readonly (readonly [number, string])[] = [')
for d in '0123456789':
    pen = Relative(glyphs)
    glyphs[cmap[ord(d)]].draw(pen)
    print(f"  [{round(glyphs[cmap[ord(d)]].width * scale, 2)}, '{''.join(pen.out)}'],")
print('];')
