import { z } from 'zod';

const PROFILE_NAME_MIN = 3;
const PROFILE_NAME_MAX = 100;

export const chooseProfileSchema = z
  .object({
    types: z.array(z.enum(['USER', 'SHELTER'])),
    names: z.object({
      USER: z.string().trim().optional(),
      SHELTER: z.string().trim().optional(),
    }),
  })
  .superRefine((data, ctx) => {
    if (data.types.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['types'],
        message: 'Escolha uma das opções.',
      });
    }

    const nameIsValid = { USER: false, SHELTER: false };
    for (const type of data.types) {
      const name = data.names[type] ?? '';
      if (name.length < PROFILE_NAME_MIN) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['names', type],
          message: 'O nome precisa ter pelo menos 3 caracteres.',
        });
      } else if (name.length > PROFILE_NAME_MAX) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['names', type],
          message: 'O nome pode ter até 100 caracteres.',
        });
      } else {
        nameIsValid[type] = true;
      }
    }

    if (nameIsValid.USER && nameIsValid.SHELTER && data.names.USER === data.names.SHELTER) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['names', 'SHELTER'],
        message: 'Use um nome diferente para cada perfil.',
      });
    }
  });

export type ChooseProfileFormData = z.infer<typeof chooseProfileSchema>;
