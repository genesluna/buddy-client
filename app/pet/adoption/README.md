# adoption

## Visão geral

Rota `/pet/adoption?id=<id>`. A página exige login e mostra um aviso conforme a conta: entrar, confirmar o email, conta só de abrigo ou "ainda não disponível". Não há formulário: a API ainda não tem rota de pedido de adoção.

## Interface

- `AdoptionPage` (default, server component async): recebe `searchParams: Promise<{ id? }>`, confere o `id` com `z.string().uuid()` e renderiza `<AdoptionGate petId={id} />` no `HorizontalLayout` [page.tsx:AdoptionPage].
- `metadata`: título da aba "Buddy | Adoção" e descrição "Pedido de adoção" [page.tsx:metadata].
- `_components`: [README](./_components/README.md). O portão (pet e sessão), os avisos e o esqueleto.
- `_config`: [README](./_config/README.md). Qual estado a página mostra e as frases com o nome do pet.

## Invariantes

- `id` ausente, inválido ou repetido (`?id=a&id=b`) dá 404 no servidor [page.tsx:AdoptionPage].
- A página lê só o `id`. Links antigos com `name` e `gender` continuam a funcionar: esses parâmetros são ignorados, e o nome e o gênero vêm do pet buscado pelo `id` [page.tsx:AdoptionPage].

## Efeitos colaterais

- Nenhum no servidor. Rede e navegação ficam em `_components` [page.tsx:AdoptionPage].

## Verificação

Testes em `page.test.tsx`, `_components/adoption-gate.test.tsx` e `_config/adoption-state.test.ts`.

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/pet/adoption`
- `pnpm lint`
- `pnpm validate:architecture`
