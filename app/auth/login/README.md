# login

## Visão geral

Rota `/auth/login`. Página de servidor que mostra o título "Bem-vindo", o subtítulo "Acesse a sua conta" e o `LoginForm` dentro do `HorizontalLayout`. Lê o destino de depois do login em `?redirect=`.

## Interface

- `LoginPage` (export default): página do App Router. Passa ao formulário `redirectTo = safeRedirectPath(redirect)`. `[page.tsx:LoginPage]`
- `_components`: [README](./_components/README.md). Formulário de login com validação, mensagens de erro da API e o destino depois do login (o alvo, ou a escolha do perfil para a conta confirmada sem perfil).
- `_hooks`: [README](./_hooks/README.md). Mutation `useLogin`: login e, em seguida, o `/me`, cuja conta vai para o `onSuccess`.

## Invariantes

- `page.tsx` não tem `'use client'`. A parte interativa fica em `LoginForm`. `[page.tsx:LoginPage]`
- O destino passa sempre por `safeRedirectPath` de `app/_lib`: só caminho do próprio site e fora de `/auth/`; o resto vira `/`. `[page.tsx:LoginPage]`

## Efeitos colaterais

- Nenhum. Rede e navegação ficam em `_components` e `_hooks`.

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/login` (testes em `page.test.tsx` e nas subpastas).
- `pnpm lint`
- `pnpm validate:architecture`
