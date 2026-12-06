# app

## Visão geral

Raiz do App Router do Next.js. Aqui ficam o layout de todas as páginas, a página inicial (lista de pets com filtro), a tela de erro das rotas, a tela 404 e os ícones do site. As camadas e as regras de importação entre elas estão no [ARCHITECTURE.md](../ARCHITECTURE.md).

## Interface

- `RootLayout`: `<html lang='pt-br'>`, fonte Poppins em `--font-sans`, `ReactQueryProvider` por fora do `AuthProvider`, `Toaster` do Sonner, `SpeedInsights` e, só com `VERCEL_ENV=production`, o script do rastreador. [layout.tsx:RootLayout]
- `metadata` (título "Buddy" e descrição "Aplicativo de adoção de animais de estimação.") e `viewport`. [layout.tsx:metadata] [layout.tsx:viewport]
- `HomePage` (rota `/`): lê os filtros da URL com `pickPetFilters` e mostra `PetListFilter` e `PetsList` dentro do `VerticalLayout`. [page.tsx:HomePage]
- `GlobalError`: tela de erro com "Tentar novamente" (`reset`), link para a home e "Código do erro: <digest>" quando o erro tem `digest`. Apesar do nome, é o `error.tsx` do segmento raiz, não um `global-error.tsx`: aparece dentro do `RootLayout` e não pega erros do próprio `layout.tsx` nem do `ReactQueryProvider` e do `AuthProvider`. O projeto não tem `app/global-error.tsx`. [error.tsx:GlobalError] [layout.tsx:RootLayout]
- `NotFound`: tela 404 com link para a home. [not-found.tsx:NotFound]
- `favicon.ico` e `apple-icon.png`: ícones da aba e do atalho da Apple, que o Next.js publica pela convenção de nomes de arquivo. [favicon.ico] [apple-icon.png]
- Subpastas:
  - `_components`: [README](./_components/README.md). Componentes base (shadcn/ui).
  - `_entities`: [README](./_entities/README.md). Modelos e chamadas à API por entidade.
  - `_hooks`: [README](./_hooks/README.md). Hooks compartilhados.
  - `_lib`: [README](./_lib/README.md). Utilitários, instância do axios e provider do React Query.
  - `_types`: [README](./_types/README.md). Tipos compartilhados.
  - `_widgets`: [README](./_widgets/README.md). Layouts, cabeçalho e rodapé.
  - `about`: [README](./about/README.md). Rota `/about`.
  - `auth`: [README](./auth/README.md). Rotas de login, cadastro e verificação de email.
  - `contact`: [README](./contact/README.md). Rota `/contact`.
  - `pet`: [README](./pet/README.md). Detalhes, adoção, filtro e lista de pets.
- `_assets` guarda só imagens e não tem README.

## Invariantes

- O `ReactQueryProvider` fica por fora do `AuthProvider`, porque o `AuthProvider` limpa o cache de queries no logout. [layout.tsx:RootLayout] [_entities/auth/auth-context.tsx:clearAuthState]
- A página inicial só repassa à lista e ao filtro os 4 filtros conhecidos. [page.tsx:HomePage] [_lib/utils.ts:pickPetFilters]
- `GlobalError` é `'use client'` e manda o erro para o `reportError` num `useEffect` que depende de `error`: uma vez por objeto de erro em produção, duas em desenvolvimento por causa do Strict Mode do React. [error.tsx:GlobalError]

## Efeitos colaterais

- Em produção (`VERCEL_ENV=production`), toda página carrega `/scripts/tracker-collector.js` com `strategy="afterInteractive"`. O script manda dados da visita para fora; ver [public/scripts/README.md](../public/scripts/README.md). Local e preview não carregam o script. As páginas estáticas leem o `VERCEL_ENV` no build, e as dinâmicas (como `/`) no servidor, a cada pedido; a Vercel define a variável nos dois momentos. [layout.tsx:RootLayout]
- `SpeedInsights` da Vercel manda métricas de desempenho em produção. [layout.tsx:SpeedInsights]
- `reportError(error, { source: 'GlobalError', digest })` quando a tela de erro aparece. [error.tsx:GlobalError]

## Verificação

- Run: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/error.test.tsx`
- Run: `pnpm lint` e `pnpm validate:architecture`
