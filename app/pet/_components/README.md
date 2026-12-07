# _components

## Visão geral

Filtro e lista infinita de pets. Não são usados dentro de `app/pet`: a home (`app/page.tsx`) importa `PetListFilter` e `PetsList` e passa a eles os filtros da URL.

## Interface

- `PetListFilter` (export nomeado, client component), props `{ searchParams: SearchParams }`: formulário com os quatro selects de `filterOptions` e o botão "Pesquisar"; no mobile, abre e fecha por um botão que mostra "Filtros" sem filtro ativo e "Filtros (n)" quando `activeCount > 0`. `activeCount` conta os filtros da URL, não as edições ainda não enviadas [pet-list-filter.tsx:PetListFilter].
- `PetsList` (default, client component), props `{ searchParams: SearchParams }`: lista paginada com scroll infinito, skeleton, estado vazio e estado de erro [pets-list.tsx:PetsList].
- `PetListCard` (default, client component), props `{ pet: Pet; priority?: boolean }`: card com foto (`alt` "Foto de <nome>"), nome, idade e local, que leva aos detalhes (`/pet/details?id=<id>#`, com `aria-label` igual ao nome do pet). `priority` (padrão `false`) pré-carrega a foto [pet-list-card.tsx:PetListCard].
- `PetListSkeleton` (default), props `{ numberOfItems: number }`: grade de `PetCardSkeleton` [pet-list-skeleton.tsx:PetListSkeleton].
- `PetCardSkeleton` (default) [pet-list-card-skeleton.tsx:PetCardSkeleton].

## Invariantes

- Filtro vazio significa "Todos". O select usa o valor interno `__all__` e o converte para `''` antes de gravar no formulário [pet-list-filter.tsx:ALL_OPTION].
- A URL é a fonte dos filtros. O formulário volta aos valores da URL sempre que ela muda, exceto logo depois da própria submissão (`submittedRef`), para não apagar edições feitas enquanto a busca carrega. Um `popstate` (voltar/avançar) zera essa marca. Se a parte `?...` da URL mudou, ele também volta o formulário aos filtros da URL, mesmo quando só mudam parâmetros que não são filtro (como `utm_source`). Um `popstate` que só muda o `#` (link de âncora) não mexe no formulário [pet-list-filter.tsx:PetListFilter].
- `PetsList` começa com `pageLimit` 0 e só define o tamanho da página depois de montar, pela largura da janela: 8 a partir de 1536 px, 6 a partir de 1280 px, 4 abaixo. Com 0, a busca fica desabilitada e o primeiro render mostra o skeleton com zero cards [pets-list.tsx:usePageLimit].
- Ordem dos estados: carregando (`isPending`, também com a busca pausada sem internet) mostra skeleton; primeira página vazia mostra "Sem resultados."; erro sem nenhuma página carregada mostra "Algo não saiu como esperado." e o botão "Tentar novamente", que busca a lista de novo (com o skeleton enquanto busca) [pets-list.tsx:PetsList].
- Com páginas carregadas, um erro nunca tira a lista da tela. Se a próxima página falha, aparece "Não foi possível carregar mais animais." (`role='status'`) e o botão "Tentar novamente" no fim da lista, escondidos enquanto a nova tentativa carrega. Se a recarga em segundo plano falha, a lista fica sem mensagem [pets-list.tsx:PetsList].
- Só a primeira linha da primeira página recebe `priority`: os cards com índice menor que `pageLimit / 2` (2, 3 ou 4, o número de colunas a partir de 768 px; no celular, 2 cards para 1 coluna). Os outros carregam as fotos com `loading="lazy"`. Sem `priority` no topo, o `next dev` avisa no console que a foto do card é o LCP [pets-list.tsx:PetsList].
- A próxima página só é pedida sozinha quando o sentinela está na tela, há próxima página, nada está carregando e a última tentativa não falhou. Depois de uma falha, só o botão pede de novo, até o erro sumir (por exemplo, numa recarga que dá certo); aí a lista volta a carregar sozinha [pets-list.tsx:useInfiniteScroll].
- A foto do card é a `noimg.webp` (sem o otimizador, `unoptimized`, para aparecer mesmo quando `/_next/image` falha) quando `avatar` é vazio, quando não passa em `isValidImageUrl` ou quando dá erro ao carregar. Se uma nova busca trouxer outro `avatar` para o mesmo pet, a foto nova aparece [pet-list-card.tsx:PetListCard].

## Efeitos colaterais

- `router.push('/?<filtros>')` ao pesquisar, com os filtros vazios fora da URL [pet-list-filter.tsx:handleFilter].
- Ao pesquisar, fecha o painel do mobile (`setIsOpen(false)`) e devolve o foco ao botão "Filtros" (`toggleRef.current?.focus()`) [pet-list-filter.tsx:handleFilter].
- Listener de `popstate` em `window`, removido ao desmontar [pet-list-filter.tsx:PetListFilter].
- Lê `window.innerWidth` uma vez ao montar [pets-list.tsx:usePageLimit].
- Busca páginas de `GET /pets` com `useInfiniteQuery(petQueries.list(searchParams, pageLimit))` e pede a próxima quando o sentinela do fim da lista está na tela (`useInView`) [pets-list.tsx:useInfiniteScroll].

## Verificação

Testes em `pet-list-filter.test.tsx`, `pets-list.test.tsx` (carregamento, erros da lista, retomada e pré-carga só da primeira linha) e `pet-list-card.test.tsx` (foto padrão, `alt` e link). Os skeletons não têm teste.

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/pet/_components`
