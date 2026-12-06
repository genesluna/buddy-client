# _components

## Visão geral

Componentes da página de detalhes do pet (`/pet/details`). `PetDetails` busca o pet pelo id e monta a galeria, o card de dados e o card do abrigo. Cada bloco tem um skeleton com o mesmo layout, mostrado enquanto a busca carrega. O skeleton do card do abrigo reserva o espaço da foto (112 px); abrigo sem foto mostra no lugar um círculo menor.

## Interface

- `PetDetails` (default, client component), props `{ petId: string }`: busca o pet com `useQuery(petQueries.detail(petId))` e renderiza a página inteira. Enquanto busca (também com a busca pausada, sem internet), mostra o skeleton; se a API não tem pet com esse id, chama `notFound()`; se a busca falha antes de o pet carregar, mostra "Algo não saiu como esperado." e o botão "Tentar novamente", que busca de novo. Se uma recarga em segundo plano falha depois que o pet carregou, o pet fica na tela [pet-details.tsx:PetDetails].
- `PetDetailsImgageGallery` (default), props `{ pet: Pet }`: imagem principal mais quatro miniaturas (avatar e três fotos) que trocam a imagem principal ao clicar [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- `PetDetailsCard` (default), props `{ pet: Pet }`: nome, idade, local, peso, descrição e o botão "Solicitar adoção" [pet-details-card.tsx:PetDetailsCard].
- `PetDetailsShelterCard` (default), props `{ pet: Pet }`: avatar e nome do abrigo a partir de `pet.shelterResponseCompact`. Sem avatar (`null` ou `''`), mostra um círculo com o ícone `HouseLine` no lugar da foto, sem `next/image`: 80 px abaixo de 1280 px, onde o card ocupa a largura toda, e 64 px a partir de 1280 px, onde ele fica ao lado da galeria. O link "Página do abrigo" tem 44 px de altura para o toque, com margens negativas que deixam o texto no mesmo lugar [pet-details-shelter-card.tsx:PetDetailsShelterCard].
- `PetDetailsPageSkeleton` (default): skeleton da página inteira [pet-details-page-skeleton.tsx:PetDetailsPageSkeleton].
- `PetDetailsImgageGallerySkleton` (default) [pet-details-image-galery-skeleton.tsx:PetDetailsImgageGallerySkleton], `PetDetailsCardSkeleton` (default) [pet-details-card-skeleton.tsx:PetDetailsCardSkeleton] e o default export de `pet-details-shelter-card-skeleton.tsx`, que se chama `PetDetailsShelterCard` como o card real [pet-details-shelter-card-skeleton.tsx:PetDetailsShelterCard].

## Invariantes

- A galeria descobre qual miniatura foi clicada pelo `alt` (`'pet avatar'` ou `'pet photo N'`), não pelo `src`. Mudar esses textos quebra a troca de imagem [pet-details-image-gallery.tsx:handleImgChange].
- Miniatura sem foto mostra `noimg.webp` e o clique nela não troca a imagem principal [pet-details-image-gallery.tsx:handleImgChange].
- O botão "Solicitar adoção" leva para `/pet/adoption` com `id`, `name` e `gender` na query. A página de adoção depende desses três parâmetros [pet-details-card.tsx:PetDetailsCard].

## Efeitos colaterais

- Requisição `GET /pets?id=<id>` via `petQueries.detail` (TanStack Query, chave `PET_QUERY_KEYS.detail(petId)`) [pet-details.tsx:PetDetails].
- Id válido sem pet: a tela 404 aparece depois da busca no navegador, mas a resposta HTTP da página já saiu com `200` [pet-details.tsx:PetDetails].
- Rola a janela para o topo ao montar, via `useScrollTop` [pet-details.tsx:PetDetails].

## Verificação

Testes em `pet-details.test.tsx` (pet encontrado, recarga que falha, erro com "Tentar novamente" e id sem pet) e `pet-details-shelter-card.test.tsx` (abrigo com e sem foto).

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/pet/details/_components`
