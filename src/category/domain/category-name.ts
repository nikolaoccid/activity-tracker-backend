/** Category names are stored in sentence case: "fOOTBALL" becomes "Football". */
export function normalizeCategoryName(name: string) {
  const [first = '', ...rest] = [...name.toLowerCase()];
  return first.toUpperCase() + rest.join('');
}
