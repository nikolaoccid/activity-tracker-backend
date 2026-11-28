import { normalizeCategoryName } from './category-name';

describe('normalizeCategoryName', () => {
  it.each([
    ['football', 'Football'],
    ['FOOTBALL', 'Football'],
    ['fOOTBALL', 'Football'],
    ['a', 'A'],
    ['šah', 'Šah'],
    ['homework help', 'Homework help'],
  ])('turns %j into %j', (input, expected) => {
    expect(normalizeCategoryName(input)).toBe(expected);
  });
});
