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

## `app/_lib`

- `calculateAgeFromBirthDate` lê `new Date('AAAA-MM-DD')` como UTC e compara com o dia e o mês locais. No Brasil (UTC-3), a idade sobe um dia antes do aniversário: em 2026-12-05, `'2020-12-06'` dá 6 em vez de 5. `birthDateToHumanReadableAge` herda o erro. [utils.ts:calculateAgeFromBirthDate]
- `birthDateToHumanReadableAge` só usa plural com idade maior que 1: idade 0 vira `"0 ano de idade"`. [utils.ts:birthDateToHumanReadableAge]
- `reportError` só faz algo com `NODE_ENV === 'development'`. Fora disso não envia nem registra nada: ainda não há serviço de erros ligado. [error-reporting.ts:reportError]

## `app/_lib/api`

- O interceptor não separa as rotas de login: uma senha errada em `POST /auth/login` (401) dispara `POST /auth/refresh`, que falha sem cookie, dispara `auth:logout` e devolve o erro do refresh, não o do login. O formulário mostra a mensagem certa só porque o refresh também responde 401. O mesmo acontece em `POST /auth/logout` com a sessão vencida. [axios-instance.ts:api.interceptors.response]
- As requisições que esperam na fila durante um refresh são repetidas sem `_retry`. Se uma delas receber 401 de novo, começa outro refresh. [axios-instance.ts:api.interceptors.response]

## `app/_widgets/page-footer`

- Os quatro links de redes sociais (Facebook, Linkedin, Youtube, Instagram) apontam para `#` `[social-icons.tsx:SocialIcons]`.
- O texto de direitos é fixo: "© 2024. Todos os direitos reservados." `[page-footer.tsx:PageFooter]`.

## `app/_widgets/page-header`

- O menu do `HamburgerNav` abre e fecha só pelos dois botões; clicar num link não muda `isOpen` `[hamburger-nav.tsx:HamburgerNav]`. Ir para outra página do `VerticalLayout` remonta o cabeçalho e zera o estado. Tocar no link da rota atual (por exemplo `home` em `/`) deixa o menu aberto por cima da página. O menu deve fechar no clique do link.
- No menu aberto, os `<li>` são filhos diretos de uma `<div>`, sem `<ul>` `[hamburger-nav.tsx:HamburgerNav]`. A marcação de lista é inválida.
- O botão de fechar o menu não tem nome acessível: só um `svg` com `aria-hidden` e nenhum `aria-label` `[hamburger-nav.tsx:HamburgerNav]`.
- Cada link do menu tem ``aria-label={`Menu item ${name}`}`` `[hamburger-nav.tsx:HamburgerNav]`. O nome acessível em inglês substitui o texto visível em português.
- No `MainNav`, o item `login` nunca recebe o sublinhado de link ativo, porque esse ramo não confere o `pathname` `[main-nav.tsx:MainNav]`. O `HamburgerNav` sublinha. Hoje não aparece, porque `/auth/login` usa o `HorizontalLayout` e não tem cabeçalho.
- Só no `next dev`, e ao acaso: o console avisa `logo_round.svg was preloaded using link preload but not used within a few seconds`. Visto 3 vezes em cerca de 100 visitas (login em 375 e 1024 px, about em 375 px), sem um passo que o repita. Nunca apareceu no build de produção (3 varreduras, todas as telas, 4 larguras). O logo com `priority` está aqui e no `HorizontalLayout` `[page-header.tsx:PageHeader]` `[../layouts/horizontal-layout.tsx:HorizontalLayout]`. Achado na varredura final do PR 4c.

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

- Depois que a próxima página falha, uma recarga em segundo plano (ao voltar para a aba) limpa o estado de erro da próxima página no TanStack Query, mesmo quando a recarga também falha. O botão "Tentar novamente" some, e o sentinela, ainda na tela, pede a página que falhou mais uma vez sem clique. Se ela falhar de novo, o aviso e o botão voltam. Achado do Codex no PR 4 [pets-list.tsx:PetsList].
- O aviso de falha da próxima página (`<p role='status'>`) entra na tela já com o texto. A maioria dos leitores de tela só anuncia mudanças numa região `role='status'` que já existia, então quem usa leitor de tela pode não ouvir que a lista parou. O botão "Tentar novamente" continua acessível pelo teclado [pets-list.tsx:PetsList].
- A pré-carga das fotos (`priority` nos cards com índice menor que `pageLimit / 2`) usa o `pageLimit` lido uma vez ao montar. Se a janela muda de largura depois, a pré-carga continua a da largura antiga: ao ampliar de 1024 para 1440 px, a terceira foto da primeira linha fica `lazy`; ao reduzir, ela fica com `priority` na segunda linha. Achado do Codex no PR 4c [pets-list.tsx:PetsList].
- O link do card é relativo (`pet/details?id=<id>#`, sem `/` no início). Ele só resolve para `/pet/details` porque o card é renderizado na home [pet-list-card.tsx:PetListCard].
- Uma foto do card que falhou fica com a foto padrão até sair da tela e voltar, ou recarregar a página, mesmo que a falha tenha sido uma queda curta da internet. Na foto padrão, o `alt` continua "Foto de <nome>". Achados do `/code-review high` no PR 5 [pet-list-card.tsx:PetListCard].
- A idade vem de `birthDateToHumanReadableAge`, que mostra "0 ano de idade" para pets com menos de um ano: não conta meses, e o plural só vale para `age > 1` [app/_lib/utils.ts:birthDateToHumanReadableAge].

## `app/pet/_config`

- O back-end aceita cinco espécies (`Cão`, `Gato`, `Pássaro`, `Réptil`, `Peixe`, no enum `Species` do buddy-api), e o filtro oferece quatro. Não dá para filtrar `Pássaro` pela tela [filter-options.ts:filterOptions].

## `app/pet/adoption`

- A página não busca o pet: o nome do título vem da URL sem validação. Sem `name` na query, o título mostra o texto literal "Adote a undefined" [page.tsx:AdoptionPage].
- A página não exporta `metadata`, ao contrário de `/pet/details`. O título da aba fica o do layout raiz [page.tsx:AdoptionPage].

## `app/pet/adoption/_components`

- `handleAdoption` está vazio (TODO). Enviar o formulário válido não faz nada [pet-adoption-form.tsx:handleAdoption].
- O botão recebe `isLoading={formState.isLoading}`. No React Hook Form, `isLoading` só fica `true` enquanto `defaultValues` assíncronos carregam, não durante o envio (o sinal do envio é `isSubmitting`). O botão nunca mostra carregamento [pet-adoption-form.tsx:PetAdoptionForm].

## `app/pet/details/_components`

- A mensagem de erro do detalhe ("Algo não saiu como esperado.") entra no lugar do skeleton sem `role='alert'` nem `role='status'`, então quem usa leitor de tela não ouve que a página falhou. A lista da home tem o mesmo bloco. Achado do `/code-review high` no PR 4c [pet-details.tsx:PetDetails] [../../_components/pets-list.tsx:PetsList].
- O `alt` da foto do abrigo é o texto em inglês `'shelter avatar'`, numa interface em português [pet-details-shelter-card.tsx:PetDetailsShelterCard].
- Os nomes das miniaturas da galeria seguem a posição (avatar é a 1, fotos de 2 a 4), não só as que têm foto. Um pet sem avatar e com duas fotos tem "Mostrar foto 2" e "Mostrar foto 3", sem "foto 1". Hoje todos os pets da API têm avatar. Achado do `/code-review high` no PR 5 [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- Se a miniatura com o foco do teclado não carrega, ela deixa de ser botão e o foco cai para o `body`. Só acontece com quem navega pelo teclado e chega à miniatura antes de a foto falhar. Achado do Codex no PR 5 [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- Se o `avatar` e uma foto têm a mesma URL, as duas miniaturas aparecem como escolhidas (`aria-pressed` compara a URL, não a posição). Achado do `/code-review high` no PR 5 [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- Uma foto que falhou fica com a foto padrão até sair da tela e voltar, ou recarregar a página, mesmo que a falha tenha sido uma queda curta da internet: a falha é guardada pela URL, e a nova busca traz a mesma URL. Vale para o card do abrigo e a galeria. Achado do `/code-review high` no PR 5 [pet-details-image-gallery.tsx:PetDetailsImgageGallery] [pet-details-shelter-card.tsx:PetDetailsShelterCard].
- Na foto padrão, a foto grande continua com o `alt` "Foto de <nome>", e o leitor de tela anuncia uma foto que não existe [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- O link "Página do abrigo" aponta para `#` [pet-details-shelter-card.tsx:PetDetailsShelterCard].
- A idade vem de `birthDateToHumanReadableAge`, que mostra "0 ano de idade" para pets com menos de um ano [pet-details-card.tsx:PetDetailsCard].

## `public/scripts`

- As chamadas a `localStorage` e `sessionStorage` não estão protegidas pelos `try` certos. Com o armazenamento bloqueado, o script falha com erro de promessa não tratado no console. Se gravar o cache de IP falha, o script manda `"N/A"` e registra que todas as consultas de IP falharam. Se gravar o bloqueio depois de um 403 falha, a tela de bloqueio não aparece. [tracker-collector.js:CACHE_KEY] [tracker-collector.js:BANNED_KEY]
- Erros no console de visitantes comuns: `console.error` quando as duas APIs de IP falham e `console.warn` quando o `POST` falha. Bloqueadores de anúncio costumam barrar `ipinfo.io` e o host do rastreador, então quem usa um vê esses erros a cada carregamento. Os `console.log` com prefixo `[Tracker]` também vão para produção. [tracker-collector.js:console]
- As duas cópias do bloqueio divergem: a do carregamento com bloqueio ativo não põe `aria-modal="true"` nem `overflow: hidden` no `<html>`, e nenhuma das duas dá um nome acessível ao `role="dialog"`. [tracker-collector.js:blocker]
- O bloqueio existe só no navegador: apagar `is_ip_banned` do `localStorage` libera a tela no próximo carregamento, e nada é barrado na API. Se o bloqueio deve valer de fato, ele precisa estar no servidor; o dono do script decide se é intencional. [tracker-collector.js:BANNED_KEY]

## `scripts`

- As regras `boundaries` do `eslint.config.mjs` repetem a tabela de camadas, mas as duas verificações já discordam em dois pontos. Uma camada privada que importa uma rota (por exemplo `_lib` importando de `app/pet`) é erro no ESLint (`default: 'disallow'`) e passa neste script. E o ESLint desliga `boundaries/element-types` nos `*.test.ts(x)`, enquanto este script confere as importações dos testes também: um teste em `_lib` que importa de `_entities` reprova no `pnpm validate:architecture` e passa no `pnpm lint`. [eslint.config.mjs:boundaries/element-types] [validate-architecture.ts:validateImports]
