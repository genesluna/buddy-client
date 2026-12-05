# account

## Visão geral

Cadastro de conta e verificação de e-mail. Três chamadas `POST` à API, sem estado local e sem cache. Os hooks de `app/auth/register`, `app/auth/verify-email` e `app/auth/verification-pending` chamam estas funções.

## Interface

- `AccountRequest`: corpo do cadastro, com `email`, `phoneNumber`, `password` e `termsOfUserConsent`. [model.ts:AccountRequest]
- `ConfirmEmailRequest`: corpo da confirmação, com `token`. [model.ts:ConfirmEmailRequest]
- `ResendVerificationRequest`: corpo do reenvio, com `email`. [model.ts:ResendVerificationRequest]
- `registerAccount(data)`: `POST /accounts/register`. Resolve `void`. [mutations.ts:registerAccount]
- `requestEmailVerification(data)`: `POST /accounts/verifications/request`. Resolve `void`. [mutations.ts:requestEmailVerification]
- `confirmEmailVerification(data)`: `POST /accounts/verifications/confirm`. Resolve `void`. [mutations.ts:confirmEmailVerification]
- `index.ts` reexporta os três tipos e as três funções. [index.ts]

## Invariantes

- Toda chamada passa pela instância `api` de `app/_lib/api`, então herda `baseURL`, cookies (`withCredentials`), timeout de 30 s e o refresh no 401. [mutations.ts:registerAccount]
- As funções descartam o corpo da resposta e não tratam erro: o `AxiosError` sobe para quem chamou. [mutations.ts:registerAccount]

## Efeitos colaterais

- Rede: um `POST` à API por chamada, nos caminhos acima. [mutations.ts:registerAccount] [mutations.ts:requestEmailVerification] [mutations.ts:confirmEmailVerification]
- Importar `mutations.ts` carrega `app/_lib/api/axios-instance.ts`, que lança erro se `NEXT_PUBLIC_API_URL` estiver vazia. [mutations.ts]

## Verificação

- Testes em `mutations.test.ts`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_entities/account`
