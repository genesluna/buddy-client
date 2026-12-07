import { z } from 'zod';

// Mirrors PasswordPolicy.STRONG_PASSWORD_REGEX in buddy-api: any character that is not an ASCII letter or digit counts as a symbol.
// The u flag makes `.{6,16}` count code points, as Java does; min/max count UTF-16 units, as @Size does.
const STRONG_PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{6,16}$/u;

export const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(6, 'A senha deve ter de 6 a 16 caracteres')
      .max(16, 'A senha deve ter de 6 a 16 caracteres')
      .regex(STRONG_PASSWORD_REGEX, 'Use letra maiúscula, letra minúscula, número e símbolo'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'As senhas devem ser iguais',
    path: ['confirmPassword'],
  });

export type ResetPasswordFormData = z.infer<typeof resetPasswordSchema>;
