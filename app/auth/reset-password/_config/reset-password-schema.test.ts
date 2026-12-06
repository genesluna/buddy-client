import { resetPasswordSchema } from './reset-password-schema';

function parse(newPassword: string, confirmPassword = newPassword) {
  return resetPasswordSchema.safeParse({ newPassword, confirmPassword });
}

function firstMessage(newPassword: string, confirmPassword = newPassword) {
  const result = parse(newPassword, confirmPassword);
  return result.success ? null : result.error.issues[0].message;
}

describe('resetPasswordSchema', () => {
  it.each(['Abc1#x', 'Abc1-x', 'Abc1 x', 'Senha@Forte12345'])(
    'accepts %p, as the API password policy does',
    (password) => {
      expect(parse(password).success).toBe(true);
    }
  );

  it.each(['abc1#x', 'ABC1#X', 'Abcd#x', 'Abc12x'])(
    'rejects %p without one of the required character kinds',
    (password) => {
      expect(firstMessage(password)).toBe(
        'Use letra maiúscula, letra minúscula, número e símbolo'
      );
    }
  );

  it.each(['Ab1#x', 'Abc1#xxxxxxxxxxxx'])('rejects %p outside 6 to 16 characters', (password) => {
    expect(firstMessage(password)).toBe('A senha deve ter de 6 a 16 caracteres');
  });

  it('rejects a password the API rejects because an emoji counts as one character there', () => {
    expect(firstMessage('Aa1\u{1F600}x')).toBe(
      'Use letra maiúscula, letra minúscula, número e símbolo'
    );
  });

  it('accepts a password with an emoji when the API also does', () => {
    expect(parse('Aa1\u{1F600}xy').success).toBe(true);
  });

  it('rejects a confirmation that differs from the new password', () => {
    const result = parse('Abc1#x', 'Abc1#y');
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(['confirmPassword']);
      expect(result.error.issues[0].message).toBe('As senhas devem ser iguais');
    }
  });
});
