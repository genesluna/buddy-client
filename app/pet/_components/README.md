# _components

## Visão geral

Filtro e lista infinita de pets. Não são usados dentro de `app/pet`: a home (`app/page.tsx`) importa `PetListFilter` e `PetsList` e passa a eles os filtros da URL.

## Interface

- `PetListFilter` (export nomeado, client component), props `{ searchParams: SearchParams }`: formulário com os quatro selects de `filterOptions` e o botão "Pesquisar"; no mobile, abre e fecha por um botão que mostra "Filtros" sem filtro ativo e "Filtros (n)" quando `activeCount > 0`. `activeCount` conta os filtros da URL, não as edições ainda não enviadas [pet-list-filter.tsx:PetListFilter].
- `PetsList` (default, client component), props `{ searchParams: SearchParams }`: lista paginada com scroll infinito, skeleton, estado vazio e estado de erro [pets-list.tsx:PetsList].
- `PetListCard` (default), props `{ pet: Pet }`: card com foto, nome, idade e local, que leva aos detalhes [pet-list-card.tsx:PetListCard].
- `PetListSkeleton` (default), props `{ numberOfItems: number }`: grade de `PetCardSkeleton` [pet-list-skeleton.tsx:PetListSkeleton].
- `PetCardSkeleton` (default) [pet-list-card-skeleton.tsx:PetCardSkeleton].

## Invariantes

- Filtro vazio significa "Todos". O select usa o valor interno `__all__` e o converte para `''` antes de gravar no formulário [pet-list-filter.tsx:ALL_OPTION].
- A URL é a fonte dos filtros. O formulário volta aos valores da URL sempre que ela muda, exceto logo depois da própria submissão (`submittedRef`), para não apagar edições feitas enquanto a busca carrega. Um `popstate` (voltar/avançar) zera essa marca [pet-list-filter.tsx:PetListFilter].
- `PetsList` começa com `pageLimit` 0 e só define o tamanho da página depois de montar, pela largura da janela: 8 a partir de 1536 px, 6 a partir de 1280 px, 4 abaixo. Com 0, a busca fica desabilitada e `isLoading` é `false`, então o primeiro render mostra uma `<section>` vazia com o sentinela do fim da lista, não o skeleton [pets-list.tsx:usePageLimit].
- Ordem dos estados: carregando mostra skeleton; primeira página vazia mostra "Sem resultados."; erro mostra "Algo não saiu como esperado." [pets-list.tsx:PetsList].

## Efeitos colaterais

- `router.push('/?<filtros>')` ao pesquisar, com os filtros vazios fora da URL [pet-list-filter.tsx:handleFilter].
- Ao pesquisar, fecha o painel do mobile (`setIsOpen(false)`) e devolve o foco ao botão "Filtros" (`toggleRef.current?.focus()`) [pet-list-filter.tsx:handleFilter].
- Listener de `popstate` em `window`, removido ao desmontar [pet-list-filter.tsx:PetListFilter].
- Lê `window.innerWidth` uma vez ao montar [pets-list.tsx:usePageLimit].
- Busca páginas de `GET /pets` via `useFetchPetsListInfinite` e pede a próxima quando o sentinela do fim da lista entra na tela (`useInView`) [pets-list.tsx:useInfiniteScroll].

## Verificação

Testes em `pet-list-filter.test.tsx` (só `PetListFilter`; os outros componentes não têm teste).

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/pet/_components`
