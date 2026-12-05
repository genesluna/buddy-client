# _components

## Visão geral

Componentes da página de detalhes do pet (`/pet/details`). `PetDetails` busca o pet pelo id e monta a galeria, o card de dados e o card do abrigo. Cada bloco tem um skeleton com o mesmo layout, mostrado enquanto a busca carrega.

## Interface

- `PetDetails` (default, client component), props `{ petId: string }`: busca o pet com `useFetchPetById` e renderiza a página inteira [pet-details.tsx:PetDetails].
- `PetDetailsImgageGallery` (default), props `{ pet: Pet }`: imagem principal mais quatro miniaturas (avatar e três fotos) que trocam a imagem principal ao clicar [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- `PetDetailsCard` (default), props `{ pet: Pet }`: nome, idade, local, peso, descrição e o botão "Solicitar adoção" [pet-details-card.tsx:PetDetailsCard].
- `PetDetailsShelterCard` (default), props `{ pet: Pet }`: avatar e nome do abrigo a partir de `pet.shelterResponseCompact` [pet-details-shelter-card.tsx:PetDetailsShelterCard].
- `PetDetailsPageSkeleton` (default): skeleton da página inteira [pet-details-page-skeleton.tsx:PetDetailsPageSkeleton].
- `PetDetailsImgageGallerySkleton` (default) [pet-details-image-galery-skeleton.tsx:PetDetailsImgageGallerySkleton], `PetDetailsCardSkeleton` (default) [pet-details-card-skeleton.tsx:PetDetailsCardSkeleton] e o default export de `pet-details-shelter-card-skeleton.tsx`, que se chama `PetDetailsShelterCard` como o card real [pet-details-shelter-card-skeleton.tsx:PetDetailsShelterCard].

## Invariantes

- A galeria descobre qual miniatura foi clicada pelo `alt` (`'pet avatar'` ou `'pet photo N'`), não pelo `src`. Mudar esses textos quebra a troca de imagem [pet-details-image-gallery.tsx:handleImgChange].
- Miniatura sem foto mostra `noimg.webp` e o clique nela não troca a imagem principal [pet-details-image-gallery.tsx:handleImgChange].
- O botão "Solicitar adoção" leva para `/pet/adoption` com `id`, `name` e `gender` na query. A página de adoção depende desses três parâmetros [pet-details-card.tsx:PetDetailsCard].

## Efeitos colaterais

- Requisição `GET /pets?id=<id>` via `useFetchPetById` (TanStack Query, chave `PET_QUERY_KEYS.detail(petId)`) [pet-details.tsx:PetDetails].
- Rola a janela para o topo ao montar, via `useScrollTop` [pet-details.tsx:PetDetails].

## Verificação

Esta pasta não tem testes Jest (`pnpm test app/pet/details/_components` sai com "No tests found").

- `pnpm lint`
- `pnpm validate:architecture`
