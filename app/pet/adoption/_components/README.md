# _components

## Visão geral

O conteúdo da página `/pet/adoption`: busca o pet e a sessão, decide o estado com `resolveAdoptionState` e mostra o esqueleto (`ScreenSkeleton`), um erro com "Tentar novamente" (`RetryError`), os dois de `app/_components/ui/`, ou o aviso do estado.

## Interface

- `AdoptionGate` (default, client component), props `{ petId: string }`. Usa `petQueries.detail(petId)` (a mesma chave do detalhe) e `useSession`, e mostra `ScreenSkeleton` e `RetryError` de `app/_components/ui/` [adoption-gate.tsx:AdoptionGate].
- `AdoptionNotice` (default, client component), props `{ state, pet, account, petId }`: título, texto e botão de `sign-in`, `verify-email`, `shelter` e `coming-soon` [adoption-notice.tsx:AdoptionNotice].

## Invariantes

- A página mostra exatamente um estado, decidido pela função pura de `_config`; enquanto o pet ou a sessão não respondem, só o esqueleto [adoption-gate.tsx:AdoptionGate].
- `not-found` chama `notFound()`. `pet-error` ("Não conseguimos carregar este pet") busca o pet de novo e `session-error` ("Não conseguimos confirmar a sua conta") busca o `/me` de novo, os dois pelo `RetryError` de `app/_components/ui/`. A nova busca volta a mostrar o esqueleto [adoption-gate.tsx:AdoptionGate].
- "Entrar" é um link com `replace` para `withRedirect('/auth/login', '/pet/adoption?id=<id>')`, com o alvo montado com `URLSearchParams` a partir do `petId`, nunca da URL atual. Com `replace`, o histórico fica [detalhe, login] e, depois do login, [detalhe, adoção] [adoption-notice.tsx:AdoptionNotice].
- "Criar perfil de adotante" (estado `shelter`) é um link com `replace` para `withRedirect('/auth/choose-profile', '/pet/adoption?id=<id>')`, com o alvo feito do `petId` como o de "Entrar". Com `replace`, o histórico fica [detalhe, adoção] depois que a escolha do perfil volta ao alvo [adoption-notice.tsx:AdoptionNotice].
- Textos e botão de cada aviso, como na tabela de textos do design: `sign-in` ("Entre para pedir a adoção do/da <pet>", só "Entrar"); `verify-email` ("Confirme seu email", texto com o email do `/me`, só "Enviar novo link"); `shelter` ("Perfis de abrigo não pedem adoção", texto "Para adotar, crie também um perfil de adotante nesta conta.", "Criar perfil de adotante" cheio e "Voltar para o/a <pet>" `outline`, um embaixo do outro em todas as larguras, cada um com `w-full lg:w-72`, porque os textos não cabem lado a lado); `coming-soon` ("Adoção do/da <pet>", "Voltar para o/a <pet>"). [adoption-notice.tsx:AdoptionNotice]
- "Voltar para o/a <pet>" aparece só em `shelter` e `coming-soon` e leva a `/pet/details?id=<id>` [adoption-notice.tsx:AdoptionNotice].
- "Enviar novo link" manda o link para o email do `/me`, fica desligado durante o envio e apaga o erro anterior a cada clique. Erro dentro da tela com `role='alert'`: 429 com "Muitas tentativas. Aguarde antes de tentar novamente."; outro erro com "Erro ao reenviar email. Tente novamente." [adoption-notice.tsx:ResendLinkButton].
- Alinhamento das telas de autenticação: no meio abaixo de 1024 px e à esquerda a partir de 1024 px, 467 px no máximo [adoption-notice.tsx:AdoptionNotice].

## Efeitos colaterais

- Rede: `GET /pets?id=` e, com cópia da sessão, `GET /auth/me`; `POST /accounts/verifications/request` no "Enviar novo link" [adoption-gate.tsx:AdoptionGate] [adoption-notice.tsx:ResendLinkButton].
- Toast "Enviamos um novo link para <email>." com `id` `'adoption-resend-verification'` no sucesso do reenvio [adoption-notice.tsx:ResendLinkButton].

## Verificação

- Testes em `adoption-gate.test.tsx`.
- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/pet/adoption/_components`
