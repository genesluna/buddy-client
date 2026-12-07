# account

## Visão geral

Cadastro de conta, verificação de e-mail e senha esquecida. Cinco chamadas `POST` à API, sem estado local e sem cache. Os hooks de `app/auth/register`, `app/auth/verify-email`, `app/auth/verification-pending`, `app/auth/forgot-password` e `app/auth/reset-password` chamam estas funções.

## Interface

- `AccountRequest`: corpo do cadastro, com `email`, `phoneNumber`, `password` e `termsOfUserConsent`. [model.ts:AccountRequest]
- `ConfirmEmailRequest`: corpo da confirmação, com `token`. [model.ts:ConfirmEmailRequest]
- `ResendVerificationRequest`: corpo do reenvio, com `email`. [model.ts:ResendVerificationRequest]
- `ForgotPasswordRequest`: corpo do pedido do link de nova senha, com `email`. [model.ts:ForgotPasswordRequest]
- `ResetPasswordRequest`: corpo da nova senha, com `token` e `newPassword`. [model.ts:ResetPasswordRequest]
- `registerAccount(data)`: `POST /accounts/register`. Resolve `void`. [mutations.ts:registerAccount]
- `requestEmailVerification(data)`: `POST /accounts/verifications/request`. Resolve `void`. [mutations.ts:requestEmailVerification]
- `confirmEmailVerification(data)`: `POST /accounts/verifications/confirm`. Resolve `void`. [mutations.ts:confirmEmailVerification]
- `requestPasswordReset(data)`: `POST /accounts/password/forgot`. Resolve `void`. [mutations.ts:requestPasswordReset]
- `resetPassword(data)`: `POST /accounts/password/reset`. Resolve `void`. [mutations.ts:resetPassword]
- `index.ts` reexporta os cinco tipos e as cinco funções. [index.ts]

## Invariantes

- Toda chamada passa pela instância `api` de `app/_lib/api`, então herda `baseURL`, cookies (`withCredentials`), timeout de 30 s e o refresh no 401. [mutations.ts:registerAccount]
- As funções descartam o corpo da resposta e não tratam erro: o `AxiosError` sobe para quem chamou. [mutations.ts:registerAccount]

## Efeitos colaterais

- Rede: um `POST` à API por chamada, nos caminhos acima. [mutations.ts:registerAccount] [mutations.ts:requestEmailVerification] [mutations.ts:confirmEmailVerification] [mutations.ts:requestPasswordReset] [mutations.ts:resetPassword]
- Importar `mutations.ts` carrega `app/_lib/api/axios-instance.ts`, que lança erro se `NEXT_PUBLIC_API_URL` estiver vazia. [mutations.ts]

## Verificação

- Testes em `mutations.test.ts`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_entities/account`
