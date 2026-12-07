# _components

## Visão geral

O conteúdo da página `/auth/choose-profile`: lê a sessão, decide o estado com `resolveChooseProfileState` e mostra o esqueleto, o erro de tela, o formulário ou troca de página. O formulário cria os perfis pela mutation `useRegisterProfiles` e cuida do toast, da navegação e dos erros.

## Interface

- `ChooseProfileContent` (default, client component), props `{ redirectTo: string }`. Usa `useSession`. `[choose-profile-content.tsx:ChooseProfileContent]`
- `ChooseProfileForm` (default, client component), props `{ accountId: string; types: ProfileType[]; redirectTo: string }`. `[choose-profile-form.tsx:ChooseProfileForm]`

## Invariantes

### Conteúdo

- `skeleton`, `sign-in` e `leave` mostram o `ScreenSkeleton`; `session-error` mostra o `RetryError` com o título "Não conseguimos confirmar a sua conta", e "Tentar novamente" busca o `/me` de novo; `form` mostra o formulário. `[choose-profile-content.tsx:ChooseProfileContent]`
- `sign-in` troca a página por `withRedirect('/auth/login', <alvo>)` e `leave` troca por `<alvo>`, as duas com `router.replace` e sem toast. `[choose-profile-content.tsx:ChooseProfileContent]`
- Enquanto o estado é `skeleton` ou `session-error`, ele é calculado de novo a cada mudança da sessão: "Tentar novamente" leva ao formulário quando o `/me` volta. O primeiro `form`, `leave` ou `sign-in` fica guardado no estado `settled` (o `form` com a conta e os tipos), e a página não reage mais ao `/me`: o formulário continua com a conta lida ao abrir, mesmo depois que a sessão muda. Quem navega e mostra o toast depois de salvar é só o formulário: sem isso, o `/me` atualizado depois do 201 faria uma segunda troca de página. `[choose-profile-content.tsx:ChooseProfileContent]`

### Formulário

- Título "Como você vai usar o Buddy?". Subtítulo "Marque uma opção ou as duas, e dê um nome a cada perfil." com dois tipos oferecidos, e "Dê um nome ao seu perfil." com um tipo só. O subtítulo segue os tipos oferecidos de agora, e não a prop `types`: depois de uma falha com um tipo já criado, ele passa a ser o de um tipo só. `[choose-profile-form.tsx:ChooseProfileForm]`
- As caixas ficam num `FieldSet` com a legenda `sr-only` "Tipo de perfil", uma por tipo oferecido, cada uma com a linha que diz o que ela significa ligada por `aria-describedby`: "Quero adotar" com "Para quem procura um pet para adotar.", e "Sou um abrigo" com "Para abrigos, ONGs e protetores que colocam pets para adoção. Sozinho, este perfil não pede adoção.". Com dois tipos, nenhuma vem marcada; com um tipo só, ele vem marcado. `[choose-profile-form.tsx:ChooseProfileForm]`
- Cada tipo marcado mostra o campo de nome, com o rótulo do tipo ("Como quer ser chamado" para `USER`, "Nome do abrigo" para `SHELTER`), sem texto de ajuda: os limites do nome só aparecem como erro, quando acontecem. O campo tem `autoComplete` `nickname` para `USER` e `organization` para `SHELTER`. `[choose-profile-form.tsx:ChooseProfileForm]`
- Os tipos oferecidos ficam num estado local, que começa com `types` e perde os tipos de `created` e `existing` depois de uma falha: o formulário não depende do `/me` para esconder o tipo já criado. `[choose-profile-form.tsx:ChooseProfileForm]`
- Validação em `onTouched`, pelo Zod de `_config`. Desmarcar a última caixa mostra "Escolha uma das opções." embaixo das caixas na hora. Desmarcar uma caixa apaga o erro do nome daquele tipo (`clearErrors('names.<tipo>')`). "Criar perfil" só habilita com o formulário válido, sem envio e antes do sucesso (`disabled={!isValid || locked}`, com `locked = isPending || finished`), e mostra o carregando durante o envio (`isLoading={isPending}`). Mudar o nome de adotante, ou marcar e desmarcar "Quero adotar", confere de novo o nome do abrigo já tocado, menos quando o erro dele veio da API. `[choose-profile-form.tsx:ChooseProfileForm]`
- Enquanto salva e depois do sucesso, as caixas, os campos e os dois botões ficam desligados. Uma `ref` impede um segundo envio no mesmo quadro; ela é solta quando o salvar falha e fica presa depois do sucesso. `[choose-profile-form.tsx:handleSave]`
- Os perfis vão na ordem dos tipos oferecidos (`USER`, depois `SHELTER`), com os nomes sem espaços nas pontas. `[choose-profile-form.tsx:handleSave]`
- O resultado é tratado nas funções do `mutate(variáveis, { onSuccess, onError })`, e não nas opções do `useMutation`: o TanStack não as chama depois que a página sai da tela, então quem sai no meio do salvar não é puxado de volta. `[choose-profile-form.tsx:handleSave]`
- Erros: 400 com o campo `name` (`hasApiFieldError`) vai para embaixo do campo do tipo que falhou ("Este nome já está em uso. Escolha outro."), com `aria-invalid` e o texto ligado ao campo, e some quando a pessoa digita. 401, 403 e `session-ended` dão "Sua sessão terminou. Entre de novo." com o link "Entrar" para `withRedirect('/auth/login', <alvo>)`, com `replace`. 429 dá "Muitas tentativas. Aguarde antes de tentar novamente.". Qualquer outro erro, inclusive a rejeição da mutation, dá "Não conseguimos criar o perfil. Tente novamente.". Os erros que não são de campo ficam no parágrafo com `role='alert'`, `aria-live='polite'` e `text-center lg:text-left`, e somem quando a pessoa digita ou marca uma caixa. `[choose-profile-form.tsx:handleResult]`
- Depois de uma falha com um tipo já criado (de `created` ou de `existing`), um parágrafo `role='status'`, acima do parágrafo de erro, diz "O perfil de adotante já foi criado." ou "O perfil de abrigo já foi criado.". Os tipos se somam entre uma falha e outra; com os dois, as duas frases aparecem juntas, separadas por um espaço. `[choose-profile-form.tsx:handleResult]`
- Botões no padrão de dois botões do login: "Criar perfil" (cheio, `type='submit'`, `xl:w-40`) e "Agora não" (`outline`, `xl:w-72`), lado a lado a partir de 1024 px. "Agora não" troca a página pelo alvo com `router.replace`, sem pedido nenhum. `[choose-profile-form.tsx:ChooseProfileForm]`

## Efeitos colaterais

- Rede: `GET /auth/me` ao abrir, quando há cópia da sessão e o `/me` ainda não está no cache (`staleTime: Infinity`); os pedidos do salvar ficam em `_hooks`. `[choose-profile-content.tsx:ChooseProfileContent]`
- `done`: toast "Perfil criado." ou "Perfis criados." (pela soma de `created` e `existing` deste envio), com `id` `'choose-profile-success'`, e `router.replace(<alvo>)`. `[choose-profile-form.tsx:handleResult]`
- Só o erro genérico chama `reportError(error, { source: 'ChooseProfileForm', status })`. Hoje isso faz `console.error` em desenvolvimento e nada em produção. `[choose-profile-form.tsx:handleResult]`

## Verificação

- Testes em `choose-profile-content.test.tsx` e `choose-profile-form.test.tsx`.
- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/choose-profile/_components`
