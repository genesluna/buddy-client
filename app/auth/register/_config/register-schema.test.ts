import { formatPhoneNumber, registerSchema } from './register-schema';

describe('registerSchema', () => {
  const validData = {
    email: 'test@example.com',
    phoneNumber: '11999999999',
    password: 'password123',
    confirmPassword: 'password123',
    termsOfUserConsent: true,
  };

  function expectValidationError(
    data: Partial<typeof validData>,
    field: string,
    expectedMessage: string
  ) {
    const result = registerSchema.safeParse({ ...validData, ...data });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toContain(field);
      expect(result.error.issues[0].message).toBe(expectedMessage);
    }
  }

  function expectValidationSuccess(data: Partial<typeof validData>) {
    const result = registerSchema.safeParse({ ...validData, ...data });
    expect(result.success).toBe(true);
  }

  it('validates correct data', () => {
    const result = registerSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  describe('email validation', () => {
    it('rejects invalid email', () => {
      expectValidationError({ email: 'invalid-email' }, 'email', 'Insira um email válido');
    });

    it('rejects empty email', () => {
      const result = registerSchema.safeParse({ ...validData, email: '' });
      expect(result.success).toBe(false);
    });
  });

  describe('phoneNumber validation', () => {
    it.each([
      ['(81) 1234-5678', '8112345678'],
      ['(81) 91234-5678', '81912345678'],
    ])('accepts the masked phone %s and outputs only digits', (masked, digits) => {
      const result = registerSchema.safeParse({ ...validData, phoneNumber: masked });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.phoneNumber).toBe(digits);
      }
    });

    it.each(['(81) 1234-567', '(81) 91234-56789', '', '(08) 19123-4567'])(
      'rejects %p, which does not have 10 or 11 digits',
      (phoneNumber) => {
        expectValidationError({ phoneNumber }, 'phoneNumber', 'Digite o telefone com DDD');
      }
    );
  });

  describe('password validation', () => {
    it('accepts 6-character password', () => {
      expectValidationSuccess({ password: '123456', confirmPassword: '123456' });
    });

    it('accepts 16-character password', () => {
      expectValidationSuccess({ password: '1234567890123456', confirmPassword: '1234567890123456' });
    });

    it('rejects password with less than 6 characters', () => {
      expectValidationError(
        { password: '12345', confirmPassword: '12345' },
        'password',
        'A senha deve ter pelo menos 6 caracteres'
      );
    });

    it('rejects password with more than 16 characters', () => {
      expectValidationError(
        { password: '12345678901234567', confirmPassword: '12345678901234567' },
        'password',
        'A senha deve ter no máximo 16 caracteres'
      );
    });
  });

  describe('confirmPassword validation', () => {
    it('rejects when passwords do not match', () => {
      expectValidationError(
        { password: 'password123', confirmPassword: 'password456' },
        'confirmPassword',
        'As senhas devem ser iguais'
      );
    });
  });

  describe('termsOfUserConsent validation', () => {
    it('rejects when terms are not accepted', () => {
      expectValidationError(
        { termsOfUserConsent: false },
        'termsOfUserConsent',
        'Você deve aceitar os termos de uso'
      );
    });
  });
});

describe('formatPhoneNumber', () => {
  it.each([
    ['', ''],
    ['8', '(8'],
    ['81', '(81'],
    ['819', '(81) 9'],
    ['819123', '(81) 9123'],
    ['8191234', '(81) 9123-4'],
    ['8112345678', '(81) 1234-5678'],
    ['81912345678', '(81) 91234-5678'],
    ['819123456789', '(81) 91234-5678'],
    ['81a9b1234-5678', '(81) 91234-5678'],
  ])('formats %p as %p', (value, expected) => {
    expect(formatPhoneNumber(value)).toBe(expected);
  });

  it('never ends with a separator, so backspace can remove every digit', () => {
    expect(formatPhoneNumber('(81) ')).toBe('(81');
    expect(formatPhoneNumber('(81) 9123-')).toBe('(81) 9123');
  });

  it('drops the country code of an autofilled +55 number', () => {
    expect(formatPhoneNumber('+55 81 91234-5678')).toBe('(81) 91234-5678');
  });

  it('keeps area code 55 when there is no leading +', () => {
    expect(formatPhoneNumber('(55) 91234-56781')).toBe('(55) 91234-5678');
  });
});
