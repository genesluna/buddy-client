# _config

## Visão geral

Schema Zod do formulário "Esqueceu a senha?".

## Interface

- `forgotPasswordSchema`: objeto Zod com o campo `email`. `[forgot-password-schema.ts:forgotPasswordSchema]`
- `ForgotPasswordFormData`: tipo inferido do schema. `[forgot-password-schema.ts:ForgotPasswordFormData]`

## Invariantes

- `email` precisa ser um email válido, com a mensagem "Insira um email válido". `[forgot-password-schema.ts:forgotPasswordSchema]`

## Efeitos colaterais

- Nenhum.

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/forgot-password/_config` (testes em `forgot-password-schema.test.ts`).
