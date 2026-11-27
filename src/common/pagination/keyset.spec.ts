import { isKeyset, keysetFind, MAX_KEYSET_LIMIT, toKeysetPage } from './keyset';

describe('isKeyset', () => {
  it('is off unless a limit or a cursor is given', () => {
    expect(isKeyset({})).toBe(false);
    expect(isKeyset({ limit: 5 })).toBe(true);
    expect(isKeyset({ cursor: 0 })).toBe(true);
  });
});

describe('keysetFind', () => {
  it('asks for one row more than the page to see whether another page follows', () => {
    expect(keysetFind({ limit: 20, cursor: 7 }).take).toBe(21);
  });

  it('falls back to the maximum page size', () => {
    expect(keysetFind({ cursor: 7 }).take).toBe(MAX_KEYSET_LIMIT + 1);
  });
});

describe('toKeysetPage', () => {
  const rows = [{ id: 1 }, { id: 2 }, { id: 3 }];

  it('hands out the cursor of the last row when more rows follow', () => {
    expect(toKeysetPage(rows, { limit: 2 })).toEqual({
      items: [{ id: 1 }, { id: 2 }],
      nextCursor: 2,
    });
  });

  it('has no cursor on the last page', () => {
    expect(toKeysetPage(rows, { limit: 3 })).toEqual({ items: rows, nextCursor: undefined });
  });
});
