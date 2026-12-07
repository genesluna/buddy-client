# _config

## Visão geral

Schema Zod do formulário de cadastro.

## Interface

- `registerSchema`: objeto Zod com `email`, `phoneNumber`, `password`, `confirmPassword` e `termsOfUserConsent`. `[register-schema.ts:registerSchema]`
- `formatPhoneNumber(value)`: máscara do telefone, `(81) 1234-5678` com 10 dígitos e `(81) 91234-5678` com 11. Corta em 11 dígitos, nunca termina num separador, e tira o `55` só quando o valor começa com `+55`. `[register-schema.ts:formatPhoneNumber]`
- `RegisterFormData`: tipo inferido do schema. `[register-schema.ts:RegisterFormData]`

## Invariantes

- `email` precisa ser um email válido. `[register-schema.ts:registerSchema]`
- `phoneNumber` aceita o valor com máscara, tira o que não é dígito e exige 10 ou 11 dígitos, sem DDD começando com 0 ("Digite o telefone com DDD"). A saída do schema são só os dígitos, que é o que a API aceita. `[register-schema.ts:registerSchema]`
- `password` tem de 6 a 16 caracteres. `[register-schema.ts:registerSchema]`
- `confirmPassword` precisa ser igual a `password`. O erro aparece no campo `confirmPassword`. `[register-schema.ts:registerSchema]`
- `termsOfUserConsent` precisa ser `true`. `[register-schema.ts:registerSchema]`
- As mensagens de erro são os textos em português que a tela mostra. `[register-schema.ts:registerSchema]`

## Efeitos colaterais

- Nenhum.

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/register/_config` (testes em `register-schema.test.ts`).
