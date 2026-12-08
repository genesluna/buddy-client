import { z } from 'zod';

function onlyDigits(value: string): string {
  return value.replace(/\D/g, '');
}

// Only a leading "+" marks the country code: 55 is also an area code (RS).
export function formatPhoneNumber(value: string): string {
  let digits = onlyDigits(value);
  if (value.trim().startsWith('+55')) {
    digits = digits.slice(2);
  }
  digits = digits.slice(0, 11);

  const areaCode = digits.slice(0, 2);
  const number = digits.slice(2);
  if (number.length === 0) {
    return digits.length === 0 ? '' : `(${areaCode}`;
  }

  const splitAt = number.length === 9 ? 5 : 4;
  const firstPart = number.slice(0, splitAt);
  const lastPart = number.slice(splitAt);
  const suffix = lastPart ? `-${lastPart}` : '';
  return `(${areaCode}) ${firstPart}${suffix}`;
}

export const registerSchema = z
  .object({
    email: z.string().email('Insira um email válido'),
    phoneNumber: z
      .string()
      .transform(onlyDigits)
      .pipe(z.string().regex(/^[1-9]\d{9,10}$/, 'Digite o telefone com DDD')),
    password: z
      .string()
      .min(6, 'A senha deve ter pelo menos 6 caracteres')
      .max(16, 'A senha deve ter no máximo 16 caracteres'),
    confirmPassword: z.string(),
    termsOfUserConsent: z
      .boolean()
      .refine((val) => val === true, {
        message: 'Você deve aceitar os termos de uso',
      }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas devem ser iguais',
    path: ['confirmPassword'],
  });

export type RegisterFormData = z.infer<typeof registerSchema>;
