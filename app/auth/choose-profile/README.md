# choose-profile

## Visão geral

Rota `/auth/choose-profile?redirect=<alvo>`. A conta com email confirmado escolhe o tipo de perfil que falta (`USER`, `SHELTER` ou os dois), dá um nome a cada um e volta ao alvo. O login traz para cá a conta confirmada e sem perfil; o aviso de abrigo da adoção e a dica do detalhe do pet trazem a conta só de abrigo. Quem não deve ver o formulário é levado ao login ou ao alvo.

## Interface

- `ChooseProfilePage` (export default): página de servidor. Lê `?redirect=` e entrega `redirectTo = safeRedirectPath(redirect)` ao `ChooseProfileContent`, dentro do `HorizontalLayout`. `[page.tsx:ChooseProfilePage]`
- `metadata`: título da aba "Buddy | Tipo de perfil". `[page.tsx:metadata]`
- `_components`: [README](./_components/README.md). O conteúdo da página (sessão, esqueleto, erro de tela, troca de página) e o formulário.
- `_config`: [README](./_config/README.md). O estado da página e o schema do formulário.
- `_hooks`: [README](./_hooks/README.md). A mutation `useRegisterProfiles`, que lê o `/me`, cria os perfis e lê o `/me` de novo.

## Invariantes

- `page.tsx` não tem `'use client'`. A parte interativa fica em `_components`. `[page.tsx:ChooseProfilePage]`
- O alvo passa sempre por `safeRedirectPath`: só caminho do próprio site e nunca uma rota `/auth/`; o resto, e um `redirect` repetido na URL, vira `/`. Por isso a página nunca recebe a si mesma como alvo, e não há laço de redirecionamento. `[page.tsx:ChooseProfilePage]`
- A página só oferece os tipos que a conta ainda não tem, e o salvar nunca cria um segundo perfil do mesmo tipo (ver `_hooks`).

## Efeitos colaterais

- Nenhum no servidor. Rede, toast e navegação ficam em `_components` e `_hooks`.

## Verificação

Testes em `page.test.tsx` e nas subpastas.

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/choose-profile`
- `pnpm lint`
- `pnpm validate:architecture`
