import { forgotPasswordSchema } from './forgot-password-schema';

describe('forgotPasswordSchema', () => {
  it('accepts a valid email', () => {
    expect(forgotPasswordSchema.safeParse({ email: 'test@example.com' }).success).toBe(true);
  });

  it.each(['', 'invalid-email'])('rejects %p with the email message', (email) => {
    const result = forgotPasswordSchema.safeParse({ email });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues[0].path).toEqual(['email']);
      expect(result.error.issues[0].message).toBe('Insira um email válido');
    }
  });
});
