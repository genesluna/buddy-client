# Problemas conhecidos

Comportamentos do código que estão errados hoje e ainda não foram corrigidos. Os `README.md` das pastas descrevem o que o código garante; o que está errado fica aqui, para ninguém tratar como regra.

- Antes de mexer numa pasta, leia a seção dela.
- Corrigiu um item? Apague a linha no mesmo PR.
- Achou um problema novo (por exemplo, pelo `/egm:egm-drift-report`)? Inclua na seção da pasta, com o arquivo e o símbolo de origem.
- Falha de segurança não entra aqui: o repositório é público. Use um aviso privado de segurança do GitHub.

## `app/_components/ui`

- O `Checkbox` não tem variante `aria-invalid:` nas classes `[checkbox.tsx:Checkbox]`. O cadastro passa `aria-invalid` no checkbox dos termos, mas a caixa sem marcar não ganha borda vermelha `[register-form.tsx:RegisterForm]`.

## `app/_entities/auth`

- O tipo `ProfileType` é `'SHELTER' | 'ADOPTER' | 'ADMIN'`, mas a API usa `USER`, `SHELTER` e `ADMIN` (`ProfileTypeEnum` do buddy-api). Um perfil `USER` reprova no `isProfileResponse` ao recarregar a página: o dado salvo é apagado e a pessoa perde o login. [model.ts:ProfileType] [user-storage.ts:isProfileResponse]
- A API manda `description: null` no perfil, e `isProfileResponse` exige texto: ao recarregar a página, o dado salvo é apagado e a pessoa perde o login. A correção prevista é ler a sessão do servidor (rota `GET /v1/auth/me`, ainda não existe no back-end). [user-storage.ts:isProfileResponse]
- Se o navegador bloqueia o `localStorage` (`SecurityError`), o `catch` de `getStoredUser` chama `localStorage.removeItem` de novo, sem proteção. Esse segundo erro escapa, e o efeito do `AuthProvider` só tem `try/finally`, então o erro cai na tela de erro padrão do Next (o `AuthProvider` fica acima do `app/error.tsx`, e não há `app/global-error.tsx`). [user-storage.ts:getStoredUser] [auth-context.tsx:AuthProvider]

## `app/_entities/pet`

- As leituras usam o `axios` padrão, não a instância `api` de `app/_lib/api`: sem o refresh no 401 e sem o timeout de 30 s. A URL é montada com `process.env.NEXT_PUBLIC_API_URL`, que no bundle do navegador vira `/backend` (ver `next.config.mjs`). [queries.ts:fetchPets]
- `fetchPets` sem argumento monta `/petsundefined`. [queries.ts:fetchPets]
- O tipo de retorno de `fetchPets` diz `{ pets: Pet[] }`, mas o valor é o array `_embedded.pets`. [queries.ts:fetchPets]
- `fetchPets` e `fetchPetById` quebram se a resposta vier sem `_embedded`. `fetchPetsInfinite` cai para `[]` sem `_embedded`, mas lê `page.number` e `page.totalPages` sem checar, então quebra se vier sem `page`. [queries.ts:fetchPetById] [queries.ts:fetchPetsInfinite]

## `app/_lib`

- `calculateAgeFromBirthDate` lê `new Date('AAAA-MM-DD')` como UTC e compara com o dia e o mês locais. No Brasil (UTC-3), a idade sobe um dia antes do aniversário: em 2026-12-05, `'2020-12-06'` dá 6 em vez de 5. `birthDateToHumanReadableAge` herda o erro. [utils.ts:calculateAgeFromBirthDate]
- `buildSearchParamsPath` descarta valores falsos, então `page: 0` ou `size: 0` não entram na URL. Hoje ninguém passa `page` nem `size` (o `fetchPetsInfinite` põe os dele), mas passar duplicaria os parâmetros. [utils.ts:buildSearchParamsPath]
- `birthDateToHumanReadableAge` só usa plural com idade maior que 1: idade 0 vira `"0 ano de idade"`. [utils.ts:birthDateToHumanReadableAge]
- `reportError` só faz algo com `NODE_ENV === 'development'`. Fora disso não envia nem registra nada: ainda não há serviço de erros ligado. [error-reporting.ts:reportError]

## `app/_lib/api`

- O interceptor não separa as rotas de login: uma senha errada em `POST /auth/login` (401) dispara `POST /auth/refresh`, que falha sem cookie, dispara `auth:logout` e devolve o erro do refresh, não o do login. O formulário mostra a mensagem certa só porque o refresh também responde 401. O mesmo acontece em `POST /auth/logout` com a sessão vencida. [axios-instance.ts:api.interceptors.response]
- As requisições que esperam na fila durante um refresh são repetidas sem `_retry`. Se uma delas receber 401 de novo, começa outro refresh. [axios-instance.ts:api.interceptors.response]

## `app/_widgets/page-footer`

- Os quatro links de redes sociais (Facebook, Linkedin, Youtube, Instagram) apontam para `#` `[social-icons.tsx:SocialIcons]`.
- O texto de direitos é fixo: "© 2024. Todos os direitos reservados." `[page-footer.tsx:PageFooter]`.
- O `Image` do logo do rodapé tem `priority` `[page-footer.tsx:PageFooter]`. Toda página do `VerticalLayout` pré-carrega uma imagem que fica abaixo da dobra. Só o logo do cabeçalho precisa disso `[page-header.tsx:PageHeader]`.

## `app/_widgets/page-header`

- O menu do `HamburgerNav` abre e fecha só pelos dois botões; clicar num link não muda `isOpen` `[hamburger-nav.tsx:HamburgerNav]`. Ir para outra página do `VerticalLayout` remonta o cabeçalho e zera o estado. Tocar no link da rota atual (por exemplo `home` em `/`) deixa o menu aberto por cima da página. O menu deve fechar no clique do link.
- No menu aberto, os `<li>` são filhos diretos de uma `<div>`, sem `<ul>` `[hamburger-nav.tsx:HamburgerNav]`. A marcação de lista é inválida.
- O botão de fechar o menu não tem nome acessível: só um `svg` com `aria-hidden` e nenhum `aria-label` `[hamburger-nav.tsx:HamburgerNav]`.
- Cada link do menu tem ``aria-label={`Menu item ${name}`}`` `[hamburger-nav.tsx:HamburgerNav]`. O nome acessível em inglês substitui o texto visível em português.
- No `MainNav`, o item `login` nunca recebe o sublinhado de link ativo, porque esse ramo não confere o `pathname` `[main-nav.tsx:MainNav]`. O `HamburgerNav` sublinha. Hoje não aparece, porque `/auth/login` usa o `HorizontalLayout` e não tem cabeçalho.

## `app/auth/login/_components`

- A senha mínima aqui (8) é diferente da do cadastro (6 a 16, em `register/_config/register-schema.ts`) e da API, cujo `AuthRequest` aceita de 6 a 16 caracteres. Uma conta com senha de 6 ou 7 caracteres não passa por este formulário. O `loginSchema` também não tem máximo. `[login-form.tsx:loginSchema]`
- O `<form>` não tem `noValidate` (o cadastro e a verificação pendente têm). Então a checagem nativa do navegador para `type='email'` pode rodar antes do Zod. `[login-form.tsx:LoginForm]`

## `app/auth/register/_components`

- A tela espera 409 para email já cadastrado, mas a API responde 400 (`EmailAlreadyRegisteredException` usa `HttpStatus.BAD_REQUEST`). Então um email repetido mostra "Dados inválidos. Verifique os campos.", e o ramo do 409 ("Este email já está cadastrado") nunca dispara com a API atual. A correção pode ser dos dois lados: a API passa a responder 409, ou a tela deixa de depender dele. `[register-form.tsx:RegisterForm]`

## `app/auth/verification-pending/_components`

- Um 404 da API mostra "Email não encontrado. Verifique se digitou corretamente.", o que desfaz a mensagem de sucesso que não revela se o email tem cadastro. Com a API atual esse ramo nunca dispara: `requestEmail` engole o `NotFoundException` e o endpoint sempre responde 202. `[verification-pending-content.tsx:VerificationPendingContent]`
- Digitar no campo não apaga a mensagem de erro da API, ao contrário do login e do cadastro. Ela só some no próximo envio. `[verification-pending-content.tsx:handleResend]`

## `app/auth/verify-email/_components`

- A tela traduz 400 como "Token inválido ou expirado." e 404 como "Verificação não encontrada.", mas a API responde 404 para token inválido ou expirado (`TokenManager.consumeToken` lança `NotFoundException`). Então um link expirado mostra "Verificação não encontrada.". A API também responde 400 para token que não é UUID (`@Pattern` em `ConfirmEmailRequest`), e o `TOKEN_PATTERN` da tela deixa esses tokens passarem: um link malformado mostra "Token inválido ou expirado.". `[verify-email-content.tsx:VerifyEmailContent]`
- O endpoint tem limite de tentativas (`@RateLimited`), e o 429 cai na mensagem genérica "Erro ao verificar email. Tente novamente.". `[verify-email-content.tsx:VerifyEmailContent]`
- A tela não oferece nova tentativa, embora a mensagem genérica diga "Tente novamente.". O único botão vai para `/auth/login`, e só recarregar a página chama a API de novo. `[verify-email-content.tsx:VerifyEmailContent]`

## `app/contact/_components`

- O envio não faz nada: `handleContact` tem o corpo vazio. A página `/contact` está no ar e no menu do cabeçalho, então quem preenche o formulário e clica em "Enviar mensagem" não recebe resposta nenhuma, e a mensagem se perde sem aviso. [contact-form.tsx:handleContact] [app/_widgets/page-header/page-header.tsx:links]
- O botão recebe `isLoading` do `formState`. No react-hook-form esse valor acompanha o carregamento de `defaultValues` assíncronos, não o envio (`isSubmitting` é que acompanha o envio). Hoje ele fica sempre `false`. [contact-form.tsx:isLoading]

## `app/pet/_components`

- O link do card é relativo (`pet/details?id=<id>#`, sem `/` no início). Ele só resolve para `/pet/details` porque o card é renderizado na home [pet-list-card.tsx:PetListCard].
- Se `fetchNextPage` falha, `error` fica preenchido e `data` mantém as páginas já carregadas. Como o `if (error)` vem antes da lista, a mensagem "Algo não saiu como esperado." substitui a lista inteira, não só o fim dela [pets-list.tsx:PetsList].
- Toda imagem de `PetListCard` tem `priority`, então todos os cards da lista infinita são pré-carregados, não só os do topo da tela [pet-list-card.tsx:PetListCard].
- O `alt` da foto do card é o texto em inglês `'pet photo'`, numa interface em português [pet-list-card.tsx:PetListCard].
- A idade vem de `birthDateToHumanReadableAge`, que mostra "0 ano de idade" para pets com menos de um ano: não conta meses, e o plural só vale para `age > 1` [app/_lib/utils.ts:birthDateToHumanReadableAge].

## `app/pet/_config`

- O back-end aceita cinco espécies (`Cão`, `Gato`, `Pássaro`, `Réptil`, `Peixe`, no enum `Species` do buddy-api), e o filtro oferece quatro. Não dá para filtrar `Pássaro` pela tela [filter-options.ts:filterOptions].

## `app/pet/_hooks`

- A chave da lista é `PET_QUERY_KEYS.list(searchParamsPath)` e não inclui `pageLimit`, embora `pageLimit` mude o `size` de cada página. Duas montagens com larguras de janela diferentes dividem a mesma entrada de cache, e um refetch das páginas guardadas pede os mesmos índices com o novo tamanho, o que repete ou pula pets [use-pet-data.ts:useFetchPetsListInfinite].
- `fetchPetById` lê `response.data._embedded.pets` sem `?.`. Para um id sem pet, a API não manda `_embedded` (só `_links` e `page`), então a busca lança TypeError e a query vai para `error`. Um id que não é UUID recebe HTTP 400 [app/_entities/pet/queries.ts:fetchPetById].

## `app/pet/adoption`

- A página não busca o pet: o nome do título vem da URL sem validação. Sem `name` na query, o título mostra o texto literal "Adote a undefined" [page.tsx:AdoptionPage].
- A página não exporta `metadata`, ao contrário de `/pet/details`. O título da aba fica o do layout raiz [page.tsx:AdoptionPage].

## `app/pet/adoption/_components`

- `handleAdoption` está vazio (TODO). Enviar o formulário válido não faz nada [pet-adoption-form.tsx:handleAdoption].
- O botão recebe `isLoading={formState.isLoading}`. No React Hook Form, `isLoading` só fica `true` enquanto `defaultValues` assíncronos carregam, não durante o envio (o sinal do envio é `isSubmitting`). O botão nunca mostra carregamento [pet-adoption-form.tsx:PetAdoptionForm].

## `app/pet/details`

- A página não valida o id. Sem `id`, `useFetchPetById` fica desabilitado (`enabled: !!petId`), e o TanStack Query devolve `isLoading: false`, `error: null` e `data: undefined`. `PetDetails` chega em `data![0]` e quebra no render, então `/pet/details` sem `?id=` termina na tela "Erro ao carregar pets" do `PetError` [app/pet/details/_components/pet-details.tsx:PetDetails].

## `app/pet/details/_components`

- Em erro da busca, escreve `console.error('Pet data Error:', error)` a cada render e devolve `null` (há um `// TODO: Handle error. Toast?`). O usuário vê uma página vazia, sem mensagem [pet-details.tsx:PetDetails].
- O link "Página do abrigo" aponta para `#` [pet-details-shelter-card.tsx:PetDetailsShelterCard].
- `pet-details-image-gallery.tsx` usa `useState` sem `'use client'`. Só funciona porque é importado por `PetDetails`, que é client component [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- As miniaturas são `<Image>` com `onClick`, sem papel de botão, `tabIndex` nem tratamento de teclado. A troca de imagem só funciona com mouse ou toque [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- A idade vem de `birthDateToHumanReadableAge`, que mostra "0 ano de idade" para pets com menos de um ano [pet-details-card.tsx:PetDetailsCard].

## `public/scripts`

- As chamadas a `localStorage` e `sessionStorage` não estão protegidas pelos `try` certos. Com o armazenamento bloqueado, o script falha com erro de promessa não tratado no console. Se gravar o cache de IP falha, o script manda `"N/A"` e registra que todas as consultas de IP falharam. Se gravar o bloqueio depois de um 403 falha, a tela de bloqueio não aparece. [tracker-collector.js:CACHE_KEY] [tracker-collector.js:BANNED_KEY]
- Erros no console de visitantes comuns: `console.error` quando as duas APIs de IP falham e `console.warn` quando o `POST` falha. Bloqueadores de anúncio costumam barrar `ipinfo.io` e o host do rastreador, então quem usa um vê esses erros a cada carregamento. Os `console.log` com prefixo `[Tracker]` também vão para produção. [tracker-collector.js:console]
- As duas cópias do bloqueio divergem: a do carregamento com bloqueio ativo não põe `aria-modal="true"` nem `overflow: hidden` no `<html>`, e nenhuma das duas dá um nome acessível ao `role="dialog"`. [tracker-collector.js:blocker]
- O bloqueio existe só no navegador: apagar `is_ip_banned` do `localStorage` libera a tela no próximo carregamento, e nada é barrado na API. Se o bloqueio deve valer de fato, ele precisa estar no servidor; o dono do script decide se é intencional. [tracker-collector.js:BANNED_KEY]

## `scripts`

- As regras `boundaries` do `eslint.config.mjs` repetem a tabela de camadas, mas as duas verificações já discordam em dois pontos. Uma camada privada que importa uma rota (por exemplo `_lib` importando de `app/pet`) é erro no ESLint (`default: 'disallow'`) e passa neste script. E o ESLint desliga `boundaries/element-types` nos `*.test.ts(x)`, enquanto este script confere as importações dos testes também: um teste em `_lib` que importa de `_entities` reprova no `pnpm validate:architecture` e passa no `pnpm lint`. [eslint.config.mjs:boundaries/element-types] [validate-architecture.ts:validateImports]
