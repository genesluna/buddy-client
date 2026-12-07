import { chooseProfileSchema, ChooseProfileFormData } from './choose-profile-schema';

function issues(input: unknown) {
  const result = chooseProfileSchema.safeParse(input);
  return result.success
    ? []
    : result.error.issues.map((issue) => ({ path: issue.path.join('.'), message: issue.message }));
}

function parse(input: unknown): ChooseProfileFormData {
  return chooseProfileSchema.parse(input);
}

describe('chooseProfileSchema', () => {
  it('fails on types when no type is chosen', () => {
    expect(issues({ types: [], names: {} })).toEqual([
      { path: 'types', message: 'Escolha uma das opções.' },
    ]);
  });

  it('trims the names', () => {
    expect(parse({ types: ['USER'], names: { USER: '  abc  ' } }).names.USER).toBe('abc');
  });

  it.each(['USER', 'SHELTER'] as const)('fails a 2 character %s name after trim', (type) => {
    expect(issues({ types: [type], names: { [type]: '  ab  ' } })).toEqual([
      { path: `names.${type}`, message: 'O nome precisa ter pelo menos 3 caracteres.' },
    ]);
  });

  it('fails a missing name of a chosen type', () => {
    expect(issues({ types: ['SHELTER'], names: {} })).toEqual([
      { path: 'names.SHELTER', message: 'O nome precisa ter pelo menos 3 caracteres.' },
    ]);
  });

  it.each([3, 100])('accepts a %i character name', (length) => {
    expect(issues({ types: ['USER'], names: { USER: 'a'.repeat(length) } })).toEqual([]);
  });

  it('fails a 101 character name', () => {
    expect(issues({ types: ['USER'], names: { USER: 'a'.repeat(101) } })).toEqual([
      { path: 'names.USER', message: 'O nome pode ter até 100 caracteres.' },
    ]);
  });

  it('ignores the name of a type that is not chosen', () => {
    expect(issues({ types: ['USER'], names: { USER: 'Fulano', SHELTER: 'a' } })).toEqual([]);
  });

  it('fails on names.SHELTER when both names are equal after trim', () => {
    expect(
      issues({ types: ['USER', 'SHELTER'], names: { USER: 'Patinhas', SHELTER: ' Patinhas ' } })
    ).toEqual([{ path: 'names.SHELTER', message: 'Use um nome diferente para cada perfil.' }]);
  });

  it('treats names that differ only in case as different', () => {
    expect(
      issues({ types: ['USER', 'SHELTER'], names: { USER: 'patinhas', SHELTER: 'Patinhas' } })
    ).toEqual([]);
  });

  it('accepts two different names', () => {
    expect(
      parse({ types: ['USER', 'SHELTER'], names: { USER: 'Fulano', SHELTER: 'Patinhas' } })
    ).toEqual({ types: ['USER', 'SHELTER'], names: { USER: 'Fulano', SHELTER: 'Patinhas' } });
  });
});
