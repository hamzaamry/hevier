import { describe, expect, it } from 'vitest';

import { weightComparison } from './weightComparison';

describe('weight comparison', () => {
  it('picks the heaviest thing the volume reaches', () => {
    expect(weightComparison(7530)).toEqual({ count: 1, name: 'T-rex' });
    expect(weightComparison(6999)).toEqual({ count: 1, name: 'elephant' });
  });

  it('counts them', () => {
    expect(weightComparison(412058)).toEqual({ count: 2, name: 'blue whales' });
    expect(weightComparison(25000)).toEqual({ count: 2, name: 'buses' });
  });

  it('nothing to compare under the lightest', () => {
    expect(weightComparison(0)).toBeNull();
    expect(weightComparison(2)).toBeNull();
  });
});
