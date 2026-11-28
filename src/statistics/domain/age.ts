export function ageOn(birthDate: Date, today: Date): number {
  const years = today.getFullYear() - birthDate.getFullYear();
  const months = today.getMonth() - birthDate.getMonth();
  const days = today.getDate() - birthDate.getDate();
  return months < 0 || (months === 0 && days < 0) ? years - 1 : years;
}

export type AgeGroup = 'under6' | 'age7to12' | 'age13to18' | 'age19to24';

/**
 * Reporting buckets. Ages 6 and 25+ belong to no bucket; the reports have
 * always been built this way, so the gaps are part of the contract.
 */
export function ageGroupOf(age: number): AgeGroup | undefined {
  if (age < 6) return 'under6';
  if (age >= 7 && age <= 12) return 'age7to12';
  if (age >= 13 && age <= 18) return 'age13to18';
  if (age >= 19 && age <= 24) return 'age19to24';
  return undefined;
}
