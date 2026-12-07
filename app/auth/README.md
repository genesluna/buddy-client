# auth

## Visão geral

Segmento `/auth` do App Router: login, cadastro, verificação pendente, confirmação de email, escolha do tipo de perfil, "esqueci a senha" e nova senha. O fluxo de conta nova é `/auth/register`, depois `/auth/verification-pending?email=`, depois `/auth/verify-email?token=` (pelo link do email), `/auth/login` e por fim `/auth/choose-profile?redirect=<alvo>`. Depois do login, a conta com email confirmado e sem perfil (`choosesProfileAfterLogin` da entidade `auth`) vai para `/auth/choose-profile?redirect=<alvo>`, com o alvo do login; toda outra conta vai direto ao alvo. A conta só de abrigo chega à escolha do perfil pelo aviso de abrigo da adoção e pela dica do detalhe do pet. O fluxo de senha esquecida é `/auth/login`, depois `/auth/forgot-password`, depois `/auth/reset-password?token=` (pelo link do email) e de volta a `/auth/login`. Nesta pasta fica só o error boundary do segmento; não há `layout.tsx`.

## Interface

- `AuthError` (export default): error boundary do Next.js para o segmento `/auth`, com props `error` (`Error & { digest?: string }`) e `reset`. `[error.tsx:AuthError]`
- `login`: [README](./login/README.md). Rota `/auth/login` com o formulário de login e a mutation `useLogin`.
- `register`: [README](./register/README.md). Rota `/auth/register` com o formulário de cadastro, o schema e a mutation `useRegister`.
- `verification-pending`: [README](./verification-pending/README.md). Rota `/auth/verification-pending` com o aviso e o reenvio do email de verificação.
- `verify-email`: [README](./verify-email/README.md). Rota `/auth/verify-email` que confirma o email pelo token da URL.
- `forgot-password`: [README](./forgot-password/README.md). Rota `/auth/forgot-password` que pede o link para criar uma nova senha.
- `reset-password`: [README](./reset-password/README.md). Rota `/auth/reset-password` que grava a nova senha pelo token da URL.
- `choose-profile`: [README](./choose-profile/README.md). Rota `/auth/choose-profile` que cria os perfis que faltam à conta (`USER`, `SHELTER` ou os dois) e volta ao alvo.

## Invariantes

- `error.tsx` é componente cliente (`'use client'`), exigência do Next.js para error boundary. `[error.tsx:AuthError]`
- O código do erro (`error.digest`) só aparece na tela quando existe. `[error.tsx:AuthError]`

## Efeitos colaterais

- Ao receber um erro, chama `reportError(error, { source: 'AuthError', digest })`. Hoje isso faz `console.error` em desenvolvimento e nada em produção. `[error.tsx:AuthError]`
- "Tentar novamente" chama `reset`, e "Voltar para home" é um `Link` para `/`. `[error.tsx:AuthError]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth` (inclui `error.test.tsx` e os testes das subpastas).
