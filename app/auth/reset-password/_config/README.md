# _config

## Visão geral

Schema Zod do formulário da nova senha.

## Interface

- `resetPasswordSchema`: objeto Zod com `newPassword` e `confirmPassword`. `[reset-password-schema.ts:resetPasswordSchema]`
- `ResetPasswordFormData`: tipo inferido do schema. `[reset-password-schema.ts:ResetPasswordFormData]`
- `STRONG_PASSWORD_REGEX` (não exportado): cópia da `PasswordPolicy.STRONG_PASSWORD_REGEX` do `buddy-api`, com a flag `u`. `[reset-password-schema.ts:STRONG_PASSWORD_REGEX]`

## Invariantes

- `newPassword` segue a `PasswordPolicy` do `buddy-api`: de 6 a 16 caracteres ("A senha deve ter de 6 a 16 caracteres"), com letra minúscula, letra maiúscula, número e qualquer caractere que não seja letra ASCII nem número ("Use letra maiúscula, letra minúscula, número e símbolo"). A regra da tela é só espelho: quem decide é a API. Os 6 a 16 caracteres do regex contam pontos de código (um emoji vale 1), como o `Pattern` do Java (única diferença: o `.` do Java recusa U+0085, que não dá para digitar; o do JS aceita), e o mínimo e o máximo do Zod contam unidades UTF-16 (um emoji vale 2), como o `@Size`. Se a API mudar a regra, este schema muda junto. `[reset-password-schema.ts:STRONG_PASSWORD_REGEX]`
- `confirmPassword` precisa ser igual a `newPassword`, com a mensagem "As senhas devem ser iguais" no campo `confirmPassword`. `[reset-password-schema.ts:resetPasswordSchema]`

## Efeitos colaterais

- Nenhum.

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/reset-password/_config` (testes em `reset-password-schema.test.ts`).
