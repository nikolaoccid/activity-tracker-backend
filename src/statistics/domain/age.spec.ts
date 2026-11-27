import { ageGroupOf, ageOn } from './age';

describe('ageOn', () => {
  const today = new Date(2025, 5, 15);

  it('counts full years', () => {
    expect(ageOn(new Date(2015, 5, 15), today)).toBe(10);
  });

  it('has not had the birthday yet earlier in the year', () => {
    expect(ageOn(new Date(2015, 5, 16), today)).toBe(9);
    expect(ageOn(new Date(2015, 6, 1), today)).toBe(9);
  });

  it('has had the birthday earlier in the year', () => {
    expect(ageOn(new Date(2015, 0, 1), today)).toBe(10);
  });
});

describe('ageGroupOf', () => {
  it.each([
    [0, 'under6'],
    [5, 'under6'],
    [7, 'age7to12'],
    [12, 'age7to12'],
    [13, 'age13to18'],
    [18, 'age13to18'],
    [19, 'age19to24'],
    [24, 'age19to24'],
  ])('puts age %i in %s', (age, group) => {
    expect(ageGroupOf(age)).toBe(group);
  });

  it('leaves age 6 and ages from 25 out of every group, as the reports always did', () => {
    expect(ageGroupOf(6)).toBeUndefined();
    expect(ageGroupOf(25)).toBeUndefined();
  });
});
