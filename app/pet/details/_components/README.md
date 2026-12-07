# _components

## Visão geral

Componentes da página de detalhes do pet (`/pet/details`). `PetDetails` busca o pet pelo id e monta a galeria, o card de dados (com o botão de adoção) e o card do abrigo. Cada bloco tem um skeleton com o mesmo layout, mostrado enquanto a busca carrega. O skeleton do card do abrigo reserva o espaço da foto (112 px); abrigo sem foto mostra no lugar um círculo menor.

## Interface

- `PetDetails` (default, client component), props `{ petId: string }`: busca o pet com `useQuery(petQueries.detail(petId))` e renderiza a página inteira. Enquanto busca (também com a busca pausada, sem internet), mostra o skeleton; se a API não tem pet com esse id, chama `notFound()`; se a busca falha antes de o pet carregar, mostra "Algo não saiu como esperado." e o botão "Tentar novamente", que busca de novo. Se uma recarga em segundo plano falha depois que o pet carregou, o pet fica na tela [pet-details.tsx:PetDetails].
- `PetDetailsImgageGallery` (default, client component), props `{ pet: Pet }`: imagem principal (`alt` "Foto de <nome>") mais quatro miniaturas (avatar e três primeiras fotos, com `alt=''`). Cada miniatura com foto é um botão "Mostrar foto N de <nome>" que troca a imagem principal pelo clique ou pelo teclado [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- `PetDetailsCard` (default), props `{ pet: Pet }`: nome, idade, local, peso, descrição e o `AdoptionButton` [pet-details-card.tsx:PetDetailsCard].
- `AdoptionButton` (default, client component), props `{ petId: string }`: lê a sessão com `useSession()`. Com sessão `authenticated` e `isShelterOnly(account)`, mostra "Solicitar adoção" como um `<button aria-disabled='true'>`, que não navega, com uma dica (`Popover`): "Perfis de abrigo não pedem adoção." e o link "Criar perfil de adotante" para `withRedirect('/auth/choose-profile', '/pet/details?id=<id>')`, com `replace`. Em qualquer outro estado (`unknown`, `anonymous`, `error`, ou conta que pode adotar), é o link "Solicitar adoção" para `/pet/adoption?id=<id>` [adoption-button.tsx:AdoptionButton].
- A dica abre ao passar o mouse no botão (qualquer `pointerType` menos `touch`: em alguns notebooks com Windows, o mouse chega como `pen`) e fecha 150 ms depois que o mouse sai do botão e da dica; voltar a um dos dois cancela o fechamento. Toque, Enter e espaço abrem pelo `onClick`, que chama `preventDefault()` para o `PopoverTrigger` não alternar. Esc e toque fora fecham. Aberta pelo teclado (clique com `detail === 0`), o foco vai para o link, e o Esc o devolve ao botão; aberta pelo mouse ou pelo toque, o foco não sai do lugar nem ao abrir nem ao fechar [adoption-button.tsx:ShelterAdoptionButton].
- `PetDetailsShelterCard` (default, client component), props `{ pet: Pet }`: avatar e nome do abrigo a partir de `pet.shelterResponseCompact`. Sem avatar (`null` ou `''`), com link que não passa em `isValidImageUrl` ou com foto que não carrega, mostra um círculo com o ícone `HouseLine` no lugar da foto, sem `next/image`: 80 px abaixo de 1280 px, onde o card ocupa a largura toda, e 64 px a partir de 1280 px, onde ele fica ao lado da galeria. O link "Página do abrigo" tem 44 px de altura para o toque, com margens negativas que deixam o texto no mesmo lugar [pet-details-shelter-card.tsx:PetDetailsShelterCard].
- `PetDetailsPageSkeleton` (default): skeleton da página inteira [pet-details-page-skeleton.tsx:PetDetailsPageSkeleton].
- `PetDetailsImgageGallerySkleton` (default) [pet-details-image-galery-skeleton.tsx:PetDetailsImgageGallerySkleton], `PetDetailsCardSkeleton` (default) [pet-details-card-skeleton.tsx:PetDetailsCardSkeleton] e o default export de `pet-details-shelter-card-skeleton.tsx`, que se chama `PetDetailsShelterCard` como o card real [pet-details-shelter-card-skeleton.tsx:PetDetailsShelterCard].

## Invariantes

- Uma URL da galeria é boa quando passa em `isValidImageUrl` e ainda não deu erro ao carregar. Miniatura sem URL boa mostra `noimg.webp` (sem o otimizador, `unoptimized`, para aparecer mesmo quando `/_next/image` falha), sem botão (fica fora do Tab). A imagem principal é a miniatura escolhida, se ela ainda está entre as miniaturas e é boa; senão, a primeira boa; sem nenhuma, `noimg.webp`, também com `unoptimized`. Um erro marca a URL, então a mesma URL some de todos os lugares da galeria. A miniatura da imagem principal tem `aria-pressed='true'` [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- Quando é um link, "Solicitar adoção" leva para `/pet/adoption` só com o `id` na query. A página de adoção busca o pet por ele [adoption-button.tsx:AdoptionButton].
- "Solicitar adoção" só deixa de ser link com a sessão confirmada pelo `/me` e uma conta só de abrigo. Até o `/me` responder, é o link: um toque nesse meio tempo leva à página de adoção, que mostra o aviso de abrigo [adoption-button.tsx:AdoptionButton].
- O botão desligado tem `aria-describedby` para um `<span className='sr-only'>` com o motivo, que fica sempre na página; o conteúdo da dica sai da página quando ela fecha [adoption-button.tsx:ShelterAdoptionButton].

## Efeitos colaterais

- Requisição `GET /pets?id=<id>` via `petQueries.detail` (TanStack Query, chave `PET_QUERY_KEYS.detail(petId)`) [pet-details.tsx:PetDetails].
- Id válido sem pet: a tela 404 aparece depois da busca no navegador, mas a resposta HTTP da página já saiu com `200` [pet-details.tsx:PetDetails].
- Rola a janela para o topo ao montar, via `useScrollTop` [pet-details.tsx:PetDetails].
- Para quem tem a cópia `buddy_session`, `useSession` busca o `GET /auth/me` (uma vez por carga do site, chave `AUTH_QUERY_KEYS.me()`; para a conta sem email confirmado, de novo a cada volta à aba, pelo `refetchOnWindowFocus`), e essa busca regrava ou apaga a cópia [adoption-button.tsx:AdoptionButton].

## Verificação

Testes em `pet-details.test.tsx` (pet encontrado, link de adoção só com o `id`, botão desligado para a conta só de abrigo, recarga que falha, erro com "Tentar novamente" e id sem pet), `adoption-button.test.tsx` (conta só de abrigo: botão `aria-disabled` com o motivo, clique sem navegar, Enter e espaço abrem a dica com o foco no link, Esc devolve o foco ao botão; ponteiro `mouse` e `pen` abrem a dica, `touch` não; link para conta com os dois perfis, sem perfil, `/me` pendente, sem cópia e `/me` com erro; o caminho do mouse até o link e o toque ficam para o Playwright), `pet-details-image-gallery.test.tsx` (miniaturas como botões, troca pelo clique e pelo teclado, foto padrão e erros de carga) e `pet-details-shelter-card.test.tsx` (abrigo com e sem foto, link de outro host e erro de carga).

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/pet/details/_components`
