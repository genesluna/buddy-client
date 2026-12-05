# _config

## Visão geral

Schema Zod do formulário de reenvio do email de verificação.

## Interface

- `resendSchema`: objeto Zod com o campo `email`. `[resend-schema.ts:resendSchema]`
- `ResendFormData`: tipo inferido do schema. `[resend-schema.ts:ResendFormData]`

## Invariantes

- `email` precisa ser um email válido, com a mensagem "Insira um email válido". `[resend-schema.ts:resendSchema]`

## Efeitos colaterais

- Nenhum.

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/verification-pending/_config` (testes em `resend-schema.test.ts`).
