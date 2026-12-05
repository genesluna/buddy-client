# providers

## Visão geral

O provider do TanStack Query. `app/layout.tsx` o monta por fora do `AuthProvider`, que depende dele.

## Interface

- `default` (`ReactQueryProvider`): componente cliente que cria um `QueryClient` e envolve `children` com `QueryClientProvider`. [react-query-provider.tsx:ReactQueryProvider]

## Invariantes

- O `QueryClient` é criado uma vez por montagem, dentro de `useState`, e não a cada render. [react-query-provider.tsx:ReactQueryProvider]
- `staleTime` padrão das queries: 60 segundos. [react-query-provider.tsx:ReactQueryProvider]

## Efeitos colaterais

- Cria o cache de queries em memória do app. [react-query-provider.tsx:ReactQueryProvider]

## Verificação

- Não há testes nesta pasta.
- Rodar: `pnpm lint` e `pnpm validate:architecture`
