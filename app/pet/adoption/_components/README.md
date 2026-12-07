# _components

## Visão geral

O conteúdo da página `/pet/adoption`: busca o pet e a sessão, decide o estado com `resolveAdoptionState` e mostra o esqueleto, um erro com "Tentar novamente" ou o aviso do estado.

## Interface

- `AdoptionGate` (default, client component), props `{ petId: string }`. Usa `petQueries.detail(petId)` (a mesma chave do detalhe) e `useSession` [adoption-gate.tsx:AdoptionGate].
- `AdoptionNotice` (default, client component), props `{ state, pet, account, petId }`: título, texto e botão de `sign-in`, `verify-email`, `shelter` e `coming-soon` [adoption-notice.tsx:AdoptionNotice].
- `AdoptionSkeleton` (default): título, duas linhas de texto e botão em `Skeleton`, com `role='status'`, `aria-busy` e o nome "Carregando" [adoption-skeleton.tsx:AdoptionSkeleton].

## Invariantes

- A página mostra exatamente um estado, decidido pela função pura de `_config`; enquanto o pet ou a sessão não respondem, só o esqueleto [adoption-gate.tsx:AdoptionGate].
- `not-found` chama `notFound()`. `pet-error` ("Não conseguimos carregar este pet") busca o pet de novo e `session-error` ("Não conseguimos confirmar a sua conta") busca o `/me` de novo, os dois com o texto "Pode ser a conexão ou uma falha nossa. Tente de novo em instantes." e o botão "Tentar novamente", no padrão das telas de autenticação (sem imagem acima do título). A nova busca volta a mostrar o esqueleto [adoption-gate.tsx:RetryError].
- "Entrar" é um link com `replace` para `/auth/login?redirect=` + `/pet/adoption?id=<id>`, montado com `URLSearchParams` a partir do `petId`, nunca da URL atual. Com `replace`, o histórico fica [detalhe, login] e, depois do login, [detalhe, adoção] [adoption-notice.tsx:signInHref].
- Textos e botão de cada aviso, como na tabela de textos do design: `sign-in` ("Entre para pedir a adoção do/da <pet>", só "Entrar"); `verify-email` ("Confirme seu email", texto com o email do `/me`, só "Enviar novo link"); `shelter` ("Perfis de abrigo não pedem adoção", "Voltar para o/a <pet>"); `coming-soon` ("Adoção do/da <pet>", "Voltar para o/a <pet>"). [adoption-notice.tsx:AdoptionNotice]
- "Voltar para o/a <pet>" aparece só em `shelter` e `coming-soon` e leva a `/pet/details?id=<id>` [adoption-notice.tsx:AdoptionNotice].
- "Enviar novo link" manda o link para o email do `/me`, fica desligado durante o envio e apaga o erro anterior a cada clique. Erro dentro da tela com `role='alert'`: 429 com "Muitas tentativas. Aguarde antes de tentar novamente."; outro erro com "Erro ao reenviar email. Tente novamente." [adoption-notice.tsx:ResendLinkButton].
- Alinhamento das telas de autenticação: no meio abaixo de 1024 px e à esquerda a partir de 1024 px, 467 px no máximo [adoption-notice.tsx:AdoptionNotice].

## Efeitos colaterais

- Rede: `GET /pets?id=` e, com cópia da sessão, `GET /auth/me`; `POST /accounts/verifications/request` no "Enviar novo link" [adoption-gate.tsx:AdoptionGate] [adoption-notice.tsx:ResendLinkButton].
- Toast "Enviamos um novo link para <email>." com `id` `'adoption-resend-verification'` no sucesso do reenvio [adoption-notice.tsx:ResendLinkButton].

## Verificação

- Testes em `adoption-gate.test.tsx`.
- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/pet/adoption/_components`
