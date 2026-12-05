# verify-email

## Visão geral

Rota `/auth/verify-email`. Recebe `?token=` na URL e confirma o email da conta assim que abre.

## Interface

- `VerifyEmailPage` (export default): página do App Router que envolve `VerifyEmailContent` em `Suspense` dentro do `HorizontalLayout`. `[page.tsx:VerifyEmailPage]`
- `LoadingFallback` (não exportado): fallback do `Suspense` com um spinner e "Carregando...". `[page.tsx:LoadingFallback]`
- `_components`: [README](./_components/README.md). Tela que valida o token, confirma uma vez e mostra o resultado.
- `_hooks`: [README](./_hooks/README.md). Mutation `useConfirmEmail` sobre `POST /accounts/verifications/confirm`.

## Invariantes

- O `Suspense` em volta de `VerifyEmailContent` precisa ficar, porque o componente usa `useSearchParams`. `[page.tsx:VerifyEmailPage]`

## Efeitos colaterais

- Nenhum. Rede e navegação ficam em `_components` e `_hooks`.

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/verify-email` (roda os testes das subpastas; `page.tsx` não tem teste próprio).
- `pnpm lint`
- `pnpm validate:architecture`
