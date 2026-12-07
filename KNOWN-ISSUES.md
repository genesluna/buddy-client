# Problemas conhecidos

Comportamentos do código que estão errados hoje e ainda não foram corrigidos. Os `README.md` das pastas descrevem o que o código garante; o que está errado fica aqui, para ninguém tratar como regra.

- Antes de mexer numa pasta, leia a seção dela.
- Corrigiu um item? Apague a linha no mesmo PR.
- Achou um problema novo? Inclua na seção da pasta, com o arquivo e o símbolo de origem.
- Falha de segurança não entra aqui: o repositório é público. Use um aviso privado de segurança do GitHub.

## `app/_components/ui`

- Na lista do `Select`, com o mouse parado numa opção e as setas do teclado levando o destaque para outra, as duas ficam azuis: o `hover:` segue o mouse e o `data-highlighted:` segue o teclado `[select.tsx:SelectItem]`.
- Depois de "Tentar novamente" no `RetryError`, o botão sai da tela (a página de adoção e a escolha do perfil põem o esqueleto no lugar) e o foco do teclado cai no `body`. Quando o erro volta, o Tab recomeça pela seta de voltar. [retry-error.tsx:RetryError]

## `app/_lib`

- `reportError` só faz algo com `NODE_ENV === 'development'`. Fora disso não envia nem registra nada: ainda não há serviço de erros ligado. [error-reporting.ts:reportError]

## `app/_lib/api`

- Duas abas com o cookie de acesso vencido podem renovar a sessão ao mesmo tempo. A API troca o refresh token a cada uso, então uma aba recebe 401 no refresh. Se a resposta da outra aba (com os cookies novos) ainda não chegou ao navegador, a repetição do pedido sai com os cookies velhos e também recebe 401. Quando esse pedido é o `/me`, a cópia `buddy_session` é apagada com a sessão ainda válida, e a próxima carga mostra a pessoa deslogada até um novo login. A janela é de milissegundos. Com o menu da conta no cabeçalho, o `/me` roda em toda página com cabeçalho quando há cópia da sessão, então isso pode acontecer em qualquer uma delas. [axios-instance.ts:api.interceptors.response] [../../_entities/auth/queries.ts:fetchMe] [../../_widgets/page-header/main-nav.tsx:MainNav] [../../_widgets/page-header/hamburger-nav.tsx:HamburgerNav]


## `app/_entities/auth`

- Um `/me` que começa depois do clique em "Sair" e antes da resposta do logout (por exemplo, a volta à aba de uma conta sem email confirmado, com o cookie de acesso vencido) recebe 401 sem refresh, porque o login e o logout travam o refresh de outros pedidos. Ele apaga a cópia da sessão, e o cabeçalho mostra "Login" no meio do sair, até o logout terminar e levar para `/`. [use-logout.ts:useLogout] [queries.ts:fetchMe] [../../_lib/api/axios-instance.ts:runSessionTransition]

## `app/_widgets/page-footer`

- Os quatro links de redes sociais (Facebook, Linkedin, Youtube, Instagram) apontam para `#` `[social-icons.tsx:SocialIcons]`.

## `app/_widgets/page-header`

- O menu do `HamburgerNav` não fecha com a tecla Esc nem com um toque fora dele: só pelo botão de fechar, pelos links e pelos itens da conta `[hamburger-nav.tsx:HamburgerNav]`.
- Só no `next dev`, e ao acaso: o console avisa `logo_round.svg was preloaded using link preload but not used within a few seconds`. Visto 3 vezes em cerca de 100 visitas (login em 375 e 1024 px, about em 375 px), sem um passo que o repita. Nunca apareceu no build de produção (3 varreduras, todas as telas, 4 larguras). O logo com `priority` está aqui e no `HorizontalLayout` `[page-header.tsx:PageHeader]` `[../layouts/horizontal-layout.tsx:HorizontalLayout]`. Achado na varredura final do PR 4c.

## `app/auth/register/_config`

- `formatPhoneNumber` tira o código do país só quando o valor chega de uma vez começando com `+55` (colar ou preenchimento automático). Um `+` digitado à mão some na hora, então quem digita `+5581912345678` tecla por tecla fica com `(55) 81912-3456`, que o schema aceita. [register-schema.ts:formatPhoneNumber].
- Colar um telefone com ramal (`+55 (11) 3234-5678 ramal 123`) junta o ramal aos dígitos e corta em 11: o campo mostra outro número válido (`(11) 32345-6781`) e o schema aceita. Um número com 13 dígitos colado sem o `+` (`5581912345678`) tem o mesmo efeito: vira `(55) 81912-3456`. [register-schema.ts:formatPhoneNumber].

## `app/auth/register/_components`

- "Email já em uso." também aparece para um email que a API recusa por estar mal formado, e não só para um email que já tem conta. A API responde 400 com `field: "email"` nos dois casos (`@Email` em `AccountRequest` e `EmailAlreadyRegisteredException`), e o Zod da tela aceita emails que o `@Email` recusa (por exemplo, com mais de 64 caracteres antes do `@`). `[register-form.tsx:RegisterForm]`
- Depois de preencher tudo, "Criar conta" continua desligado até o foco sair da caixa dos termos. O formulário valida no `onBlur`, e marcar a caixa sem sair dela não atualiza o `isValid`. Quem marca a caixa por último e vai direto ao botão com o mouse vê o botão desligado até clicar em outro lugar. `[register-form.tsx:RegisterForm]`

## `app/auth/forgot-password/_components`

- Um email que o Zod aceita, mas que passa dos limites do `@Email` do back-end (parte antes do `@` com mais de 64 caracteres, ou um pedaço do domínio com mais de 63), recebe `400` e cai em "Não foi possível enviar o link. Tente novamente.", que nunca vai dar certo. `[forgot-password-content.tsx:ForgotPasswordContent]`

## `app/auth/reset-password/_components`

- Quando a resposta não chega (tempo esgotado de 30 s no `axios`, queda da conexão ou erro do proxy), a tela mostra "Não foi possível salvar a nova senha. Tente novamente.", mas a API pode ter gravado a senha e gastado o token. Se a pessoa tentar de novo, recebe "Este link venceu ou já foi usado." sem saber que a senha nova já vale. `[reset-password-content.tsx:toApiError]`
- O `onSuccess` e o `onError` ficam nas opções do `useMutation`, então rodam mesmo depois que a tela sai. Se a pessoa toca na seta ou no logo enquanto o envio não volta, o toast "Senha alterada" aparece e o `router.replace('/auth/login')` tira a pessoa da página nova. Sem internet, o envio fica parado na fila (`networkMode` padrão `online`) e segue se a conexão voltar em até 5 minutos (`gcTime`), com o mesmo efeito. `[../_hooks/use-reset-password.ts:useResetPassword]`

## `app/auth/verify-email/_components`

- Um 502 ou 504 do proxy `/backend` (API fora do ar) mostra "Não foi possível verificar o email." sem "Tentar novamente", porque chegou uma resposta. Recarregar a página tenta de novo. `[verify-email-content.tsx:VerifyEmailContent]`
- Se a confirmação passa dos 30 s do `axios` mas a API termina e verifica a conta, a tela mostra "Tentar novamente", e a nova tentativa recebe 404 ("Link inválido ou expirado.") para uma conta já verificada. O botão "Ir para login" continua na tela, e o login funciona. `[verify-email-content.tsx:VerifyEmailContent]`

## `app/auth/choose-profile/_components`

- Sem internet, a escolha do perfil mostra o esqueleto para sempre, sem mensagem e sem "Tentar novamente": a consulta do `/me` fica pausada em `pending`, e a sessão continua `unknown`. [choose-profile-content.tsx:ChooseProfileContent] [../_config/choose-profile-state.ts:resolveChooseProfileState]
- No erro da sessão, "Tentar novamente" mostra o esqueleto só durante uma ida e volta do `/me` (o `/me` não repete sozinho, `retry: false`). Se o `/me` falha rápido, o mesmo erro volta em menos de meio segundo, e parece que o botão não fez nada. [choose-profile-content.tsx:ChooseProfileContent] [../../../_entities/auth/queries.ts:authQueries]
- Qualquer 400 com `errors[].field === "name"` vira "Este nome já está em uso. Escolha outro.". A API também responde assim às próprias regras do nome (vazio, menos de 3 ou mais de 100 caracteres). Hoje o formulário barra esses casos antes, então só acontece se as regras do front e da API ficarem diferentes. [choose-profile-form.tsx:ChooseProfileForm]

## `app/auth/choose-profile/_hooks`

- Duas abas que salvam o mesmo tipo quase ao mesmo tempo podem criar dois perfis desse tipo: as duas leem o `/me` antes de qualquer uma gravar. A API aceita o repetido (hywenklis/buddy-api#440). [use-register-profiles.ts:useRegisterProfiles]
- O salvar continua depois que a pessoa sai da página. Se ele termina enquanto um login novo confirma outra conta, a leitura do `/me` do salvar cancela a do login, e o login pode decidir o destino com a conta antiga. Só acontece com um login logo depois de sair no meio do salvar. [use-register-profiles.ts:useRegisterProfiles] [../../../_entities/auth/queries.ts:reloadSession]

## `app/contact/_components`

- O envio não faz nada: `handleContact` tem o corpo vazio. A página `/contact` está no ar e no menu do cabeçalho, então quem preenche o formulário e clica em "Enviar mensagem" não recebe resposta nenhuma, e a mensagem se perde sem aviso. [contact-form.tsx:handleContact] [app/_widgets/page-header/page-header.tsx:links]
- O botão recebe `isLoading` do `formState`. No react-hook-form esse valor acompanha o carregamento de `defaultValues` assíncronos, não o envio (`isSubmitting` é que acompanha o envio). Hoje ele fica sempre `false`. [contact-form.tsx:isLoading]

## `app/pet/_components`

- Um pet com `birthDate` nulo ou inválido (o banco aceita) mostra o ícone de calendário sozinho no card, porque `birthDateToHumanReadableAge` devolve `''` e a linha da idade aparece sempre. Hoje todos os pets da API têm data. [pet-list-card.tsx:PetListCard].
- Depois que a próxima página falha, uma recarga em segundo plano (ao voltar para a aba) limpa o estado de erro da próxima página no TanStack Query, mesmo quando a recarga também falha. O botão "Tentar novamente" some, e o sentinela, ainda na tela, pede a página que falhou mais uma vez sem clique. Se ela falhar de novo, o aviso e o botão voltam. [pets-list.tsx:PetsList].
- O aviso de falha da próxima página (`<p role='status'>`) entra na tela já com o texto. A maioria dos leitores de tela só anuncia mudanças numa região `role='status'` que já existia, então quem usa leitor de tela pode não ouvir que a lista parou. O botão "Tentar novamente" continua acessível pelo teclado [pets-list.tsx:PetsList].
- A pré-carga das fotos (`priority` nos cards com índice menor que `pageLimit / 2`) usa o `pageLimit` lido uma vez ao montar. Se a janela muda de largura depois, a pré-carga continua a da largura antiga: ao ampliar de 1024 para 1440 px, a terceira foto da primeira linha fica `lazy`; ao reduzir, ela fica com `priority` na segunda linha. [pets-list.tsx:PetsList].
- Quem sai da página inicial poucos segundos depois de ela carregar (por exemplo, clica num pet ou entra logo depois do login) vê no console um aviso por foto com `priority`: `was preloaded using link preload but not used within a few seconds`. A pré-carga das fotos da primeira linha não chega a ser usada. [pets-list.tsx:PetsList] [pet-list-card.tsx:PetListCard].
- Uma foto do card que falhou fica com a foto padrão até sair da tela e voltar, ou recarregar a página, mesmo que a falha tenha sido uma queda curta da internet. Na foto padrão, o `alt` continua "Foto de <nome>". [pet-list-card.tsx:PetListCard].

## `app/pet/adoption/_components`

- Uma conta só de abrigo com email não confirmado vê "Criar perfil de adotante", mas a escolha do perfil devolve a conta sem email confirmado ao alvo, e o aviso volta igual, sem explicação. O mesmo vale para o link da dica no detalhe do pet. Pelo site essa conta não existe (a API só cria perfil para conta com email confirmado); ela só nasce direto no banco. [adoption-notice.tsx:AdoptionNotice] [../../details/_components/adoption-button.tsx:AdoptionButton]
- Sem internet, a página de adoção mostra o esqueleto para sempre, sem mensagem e sem "Tentar novamente": as consultas do pet e do `/me` ficam pausadas em `pending`, e a sessão continua `unknown`. [adoption-gate.tsx:AdoptionGate] [../_config/adoption-state.ts:resolveAdoptionState]
- No erro da sessão, "Tentar novamente" mostra o esqueleto só durante uma ida e volta do `/me` (o `/me` não repete sozinho, `retry: false`). Se o `/me` falha rápido, o mesmo erro volta em menos de meio segundo, e parece que o botão não fez nada. [adoption-gate.tsx:AdoptionGate] [../../../_entities/auth/queries.ts:authQueries]

## `app/pet/details/_components`

- Um pet com `birthDate` nulo ou inválido mostra o ícone de calendário sozinho, como no card da lista. [pet-details-card.tsx:PetDetailsCard].
- A mensagem de erro do detalhe ("Algo não saiu como esperado.") entra no lugar do skeleton sem `role='alert'` nem `role='status'`, então quem usa leitor de tela não ouve que a página falhou. A lista da home tem o mesmo bloco. [pet-details.tsx:PetDetails] [../../_components/pets-list.tsx:PetsList].
- O `alt` da foto do abrigo é o texto em inglês `'shelter avatar'`, numa interface em português [pet-details-shelter-card.tsx:PetDetailsShelterCard].
- Os nomes das miniaturas da galeria seguem a posição (avatar é a 1, fotos de 2 a 4), não só as que têm foto. Um pet sem avatar e com duas fotos tem "Mostrar foto 2" e "Mostrar foto 3", sem "foto 1". Hoje todos os pets da API têm avatar. [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- Se a miniatura com o foco do teclado não carrega, ela deixa de ser botão e o foco cai para o `body`. Só acontece com quem navega pelo teclado e chega à miniatura antes de a foto falhar. [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- Se o `avatar` e uma foto têm a mesma URL, as duas miniaturas aparecem como escolhidas (`aria-pressed` compara a URL, não a posição). [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- Uma foto que falhou fica com a foto padrão até sair da tela e voltar, ou recarregar a página, mesmo que a falha tenha sido uma queda curta da internet: a falha é guardada pela URL, e a nova busca traz a mesma URL. Vale para o card do abrigo e a galeria. [pet-details-image-gallery.tsx:PetDetailsImgageGallery] [pet-details-shelter-card.tsx:PetDetailsShelterCard].
- Na foto padrão, a foto grande continua com o `alt` "Foto de <nome>", e o leitor de tela anuncia uma foto que não existe [pet-details-image-gallery.tsx:PetDetailsImgageGallery].
- O link "Página do abrigo" aponta para `#` [pet-details-shelter-card.tsx:PetDetailsShelterCard].

## `public/scripts`

O script está desligado desde o PR 8 (nenhuma página carrega o arquivo). Os problemas abaixo valem se ele voltar a ser carregado.

- As chamadas a `localStorage` e `sessionStorage` não estão protegidas pelos `try` certos. Com o armazenamento bloqueado, o script falha com erro de promessa não tratado no console. Se gravar o cache de IP falha, o script manda `"N/A"` e registra que todas as consultas de IP falharam. Se gravar o bloqueio depois de um 403 falha, a tela de bloqueio não aparece. [tracker-collector.js:CACHE_KEY] [tracker-collector.js:BANNED_KEY]
- Erros no console de visitantes comuns: `console.error` quando as duas APIs de IP falham e `console.warn` quando o `POST` falha. Bloqueadores de anúncio costumam barrar `ipinfo.io` e o host do rastreador, então quem usa um vê esses erros a cada carregamento. Os `console.log` com prefixo `[Tracker]` também vão para produção. [tracker-collector.js:console]
- As duas cópias do bloqueio divergem: a do carregamento com bloqueio ativo não põe `aria-modal="true"` nem `overflow: hidden` no `<html>`, e nenhuma das duas dá um nome acessível ao `role="dialog"`. [tracker-collector.js:blocker]
- O bloqueio existe só no navegador: apagar `is_ip_banned` do `localStorage` libera a tela no próximo carregamento, e nada é barrado na API. Se o bloqueio deve valer de fato, ele precisa estar no servidor; o dono do script decide se é intencional. [tracker-collector.js:BANNED_KEY]

## `scripts`

- O ESLint não classifica os arquivos de rota como `features`: o padrão `app/[!_]*/**` de `boundaries/elements` não casa com `app/about/page.tsx`, então `boundaries/element-types` não aponta uma camada privada que importa uma rota (medido no PR 6 com `@/app/about/page` e `../about/page` em `app/_lib`). Só o `pnpm validate:architecture` reprova esse caso. [../eslint.config.mjs:boundaries/elements].
- O validador resolve o caminho relativo a partir de `app/` e não classifica um destino que sai de `app/` e volta (`../../app/about/page` em `app/_lib`): essa grafia passa. [validate-architecture.ts:resolveImportPath].
- Uma camada privada que importa um arquivo da raiz de `app/` (por exemplo `@/app/layout`) reprova certo, mas a mensagem fala de uma rota: `Layer "_widgets" cannot import from feature "layout"`. `getLayerFromImport` trata todo primeiro segmento sem `_` como rota. Pelo mesmo motivo, uma rota que importa um arquivo da raiz (`@/app/layout` em `app/pet/...`) reprova com `cross-feature-import`. [validate-architecture.ts:getLayerFromImport].
