# pet

## Visão geral

Feature de pets. Agrupa as rotas `/pet/details` e `/pet/adoption`, o filtro e a lista que a home usa e a configuração dos filtros. As buscas usam as opções de `app/_entities/pet` direto. Na raiz fica só o error boundary do segmento `/pet`.

## Interface

- `PetError` (default, client component), props `{ error: Error & { digest?: string }, reset: () => void }`: tela "Erro ao carregar pets" com os botões "Tentar novamente" (chama `reset`) e "Voltar para home" (link para `/`) [error.tsx:PetError].
- `_components`: [README](./_components/README.md). Filtro e lista infinita de pets, importados pela home.
- `_config`: [README](./_config/README.md). Opções estáticas dos quatro filtros. A adoção tem o próprio `_config` (estados da página).
- `adoption`: [README](./adoption/README.md). Rota `/pet/adoption`, que exige login e mostra um aviso conforme a conta (sem formulário: a API ainda não tem rota de pedido).
- `details`: [README](./details/README.md). Rota `/pet/details` com galeria, dados do pet e abrigo.

## Invariantes

- `PetError` só captura erros das rotas dentro de `/pet`. A lista da home fica fora deste segmento e trata o próprio erro em `PetsList` [error.tsx:PetError].
- O código do erro (`error.digest`) só aparece na tela quando existe [error.tsx:PetError].

## Efeitos colaterais

- Chama `reportError(error, { source: 'PetError', digest })` uma vez por erro; em desenvolvimento isso escreve no console [error.tsx:PetError].

## Verificação

Testes em `error.test.tsx`, `_components/pet-list-filter.test.tsx`, `_components/pets-list.test.tsx`, `_components/pet-list-card.test.tsx`, `details/page.test.tsx`, `details/_components/pet-details.test.tsx`, `details/_components/adoption-button.test.tsx`, `details/_components/pet-details-image-gallery.test.tsx`, `details/_components/pet-details-shelter-card.test.tsx`, `adoption/page.test.tsx`, `adoption/_components/adoption-gate.test.tsx` e `adoption/_config/adoption-state.test.ts`.

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/pet`
