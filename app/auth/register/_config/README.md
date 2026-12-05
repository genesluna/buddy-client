# _config

## Visão geral

Schema Zod do formulário de cadastro.

## Interface

- `registerSchema`: objeto Zod com `email`, `phoneNumber`, `password`, `confirmPassword` e `termsOfUserConsent`. `[register-schema.ts:registerSchema]`
- `RegisterFormData`: tipo inferido do schema. `[register-schema.ts:RegisterFormData]`

## Invariantes

- `email` precisa ser um email válido. `[register-schema.ts:registerSchema]`
- `phoneNumber` aceita só dígitos (`/^\d+$/`), de 4 a 20 caracteres. `[register-schema.ts:registerSchema]`
- `password` tem de 6 a 16 caracteres. `[register-schema.ts:registerSchema]`
- `confirmPassword` precisa ser igual a `password`. O erro aparece no campo `confirmPassword`. `[register-schema.ts:registerSchema]`
- `termsOfUserConsent` precisa ser `true`. `[register-schema.ts:registerSchema]`
- As mensagens de erro são os textos em português que a tela mostra. `[register-schema.ts:registerSchema]`

## Efeitos colaterais

- Nenhum.

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/register/_config` (testes em `register-schema.test.ts`).
