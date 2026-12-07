# _components

## Visão geral

Componentes da página de detalhes do pet (`/pet/details`). `PetDetails` busca o pet pelo id e monta a galeria, o card de dados e o card do abrigo. Cada bloco tem um skeleton com o mesmo layout, mostrado enquanto a busca carrega. O skeleton do card do abrigo reserva o espaço da foto (112 px); abrigo sem foto mostra no lugar um círculo menor.

## Interface

- `PetDetails` (default, client component), props `{ petId: string }`: busca o pet com `useQuery(petQueries.detail(petId))` e renderiza a página inteira. Enquanto busca (também com a busca pausada, sem internet), mostra o skeleton; se a API não tem pet com esse id, chama `notFound()`; se a busca falha antes de o pet carregar, mostra "Algo não saiu como esperado." e o botão "Tentar novamente", que busca de novo. Se uma recarga em segundo plano falha depois que o pet carregou, o pet fica na tela [pet-details.tsx:PetDetails].
- `PetDetailsImgageGallery` (default, client component), props `{ pet: Pet }`: imagem principal (`alt` "Foto de <nome>") mais quatro miniaturas (avatar e três primeiras fotos, com `alt=''`). Cada miniatura com foto é um botão "Mostrar foto N de <nome>" que troca a imagem principal pelo clique ou pelo teclado [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- `PetDetailsCard` (default), props `{ pet: Pet }`: nome, idade, local, peso, descrição e o botão "Solicitar adoção" [pet-details-card.tsx:PetDetailsCard].
- `PetDetailsShelterCard` (default, client component), props `{ pet: Pet }`: avatar e nome do abrigo a partir de `pet.shelterResponseCompact`. Sem avatar (`null` ou `''`), com link que não passa em `isValidImageUrl` ou com foto que não carrega, mostra um círculo com o ícone `HouseLine` no lugar da foto, sem `next/image`: 80 px abaixo de 1280 px, onde o card ocupa a largura toda, e 64 px a partir de 1280 px, onde ele fica ao lado da galeria. O link "Página do abrigo" tem 44 px de altura para o toque, com margens negativas que deixam o texto no mesmo lugar [pet-details-shelter-card.tsx:PetDetailsShelterCard].
- `PetDetailsPageSkeleton` (default): skeleton da página inteira [pet-details-page-skeleton.tsx:PetDetailsPageSkeleton].
- `PetDetailsImgageGallerySkleton` (default) [pet-details-image-galery-skeleton.tsx:PetDetailsImgageGallerySkleton], `PetDetailsCardSkeleton` (default) [pet-details-card-skeleton.tsx:PetDetailsCardSkeleton] e o default export de `pet-details-shelter-card-skeleton.tsx`, que se chama `PetDetailsShelterCard` como o card real [pet-details-shelter-card-skeleton.tsx:PetDetailsShelterCard].

## Invariantes

- Uma URL da galeria é boa quando passa em `isValidImageUrl` e ainda não deu erro ao carregar. Miniatura sem URL boa mostra `noimg.webp` (sem o otimizador, `unoptimized`, para aparecer mesmo quando `/_next/image` falha), sem botão (fica fora do Tab). A imagem principal é a miniatura escolhida, se ela ainda está entre as miniaturas e é boa; senão, a primeira boa; sem nenhuma, `noimg.webp`, também com `unoptimized`. Um erro marca a URL, então a mesma URL some de todos os lugares da galeria. A miniatura da imagem principal tem `aria-pressed='true'` [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- O link "Solicitar adoção" leva para `/pet/adoption` só com o `id` na query. A página de adoção busca o pet por ele [pet-details-card.tsx:PetDetailsCard].

## Efeitos colaterais

- Requisição `GET /pets?id=<id>` via `petQueries.detail` (TanStack Query, chave `PET_QUERY_KEYS.detail(petId)`) [pet-details.tsx:PetDetails].
- Id válido sem pet: a tela 404 aparece depois da busca no navegador, mas a resposta HTTP da página já saiu com `200` [pet-details.tsx:PetDetails].
- Rola a janela para o topo ao montar, via `useScrollTop` [pet-details.tsx:PetDetails].

## Verificação

Testes em `pet-details.test.tsx` (pet encontrado, link de adoção só com o `id`, recarga que falha, erro com "Tentar novamente" e id sem pet), `pet-details-image-gallery.test.tsx` (miniaturas como botões, troca pelo clique e pelo teclado, foto padrão e erros de carga) e `pet-details-shelter-card.test.tsx` (abrigo com e sem foto, link de outro host e erro de carga).

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/pet/details/_components`
