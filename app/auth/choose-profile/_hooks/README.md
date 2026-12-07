# _hooks

## Visão geral

Mutation que cria os perfis escolhidos. Lê o `/me` antes, para renovar uma sessão vencida e pular o tipo que a conta já tem, cria os perfis um por vez e lê o `/me` de novo depois de algum 201.

## Interface

- `useRegisterProfiles()`: devolve o `useMutation` do TanStack Query. Não recebe callbacks: o chamador passa `onSuccess` e `onError` no `mutate(variáveis, { onSuccess, onError })`. `[use-register-profiles.ts:useRegisterProfiles]`
- `RegisterProfilesVariables`: `{ accountId: string; profiles: { profileType: ProfileType; name: string }[] }`. O hook usa os nomes e a ordem como chegam: quem tira os espaços das pontas (pelo Zod) e põe a ordem `USER`, `SHELTER` é o formulário. `[use-register-profiles.ts:RegisterProfilesVariables]` `[../_components/choose-profile-form.tsx:handleSave]`
- `RegisterProfilesResult`: `{ kind: 'done'; created; existing }`, `{ kind: 'failed'; created; existing; failed; error }` ou `{ kind: 'session-ended' }`. `created` são os tipos que responderam 201 neste envio; `existing`, os que a conta já tinha; `failed`, o tipo do pedido que falhou, com o `error` (um `Error` qualquer, nem sempre do axios). `[use-register-profiles.ts:RegisterProfilesResult]`

## Invariantes

- Todo o trabalho com a API fica no `mutationFn`, para terminar mesmo se a página sair da tela no meio do salvar. `[use-register-profiles.ts:useRegisterProfiles]`
- O salvar lê o `/me` antes dos pedidos, com `reloadSession` (cancela o `/me` em andamento e busca de novo). Com `null` (a renovação da sessão falhou), ou com uma conta de `accountId` diferente do das variáveis (outra aba entrou com outra conta), devolve `session-ended` sem pedido de perfil. Com qualquer erro (5xx, sem rede, ou leitura cancelada sem nada na cache), devolve `failed` com o primeiro tipo e o erro, sem pedido de perfil. Uma leitura cancelada com a conta na cache devolve essa conta (o TanStack cancela com `revert`), e o salvar segue com ela. Com a conta, o tipo que ela já tem vai para `existing` e não é pedido de novo: assim a tela não cria um segundo perfil do mesmo tipo depois de um 201 perdido na rede, nem quando outra aba já gravou o tipo. Duas abas que salvam quase ao mesmo tempo ainda podem criar o repetido (ver `KNOWN-ISSUES.md`). `[use-register-profiles.ts:useRegisterProfiles]`
- O `accountId` dos pedidos é sempre o das variáveis. `[use-register-profiles.ts:useRegisterProfiles]`
- Os pedidos saem um depois do outro, na ordem das variáveis, e o primeiro erro, de qualquer tipo, para a fila sem perder os tipos já criados. O `scope: { id: 'register-profiles' }` faz dois salvar da mesma aba rodarem um depois do outro, e o `networkMode: 'always'` impede o TanStack de pausar o salvar sem internet. `[use-register-profiles.ts:useRegisterProfiles]`
- Com algum 201, o salvar lê o `/me` de novo com `reloadSession`, que regrava a cópia `buddy_session`. Se essa leitura falha, ou devolve uma conta sem os tipos criados (uma leitura cancelada porque a página saiu devolve a conta antiga da cache), marca o `/me` como velho com `invalidateQueries({ queryKey: AUTH_QUERY_KEYS.me(), refetchType: 'none' })`, sem nova busca na hora, e o resultado continua `done` ou `failed`. Sem nenhum 201, o `/me` não é lido de novo. `[use-register-profiles.ts:useRegisterProfiles]`
- Com pelo menos um perfil nas variáveis, a mutation não rejeita: todo erro vira resultado. Com a lista vazia e a primeira leitura com erro, ela rejeita (não há `profiles[0]`); o formulário nunca manda a lista vazia. `[use-register-profiles.ts:useRegisterProfiles]`

## Efeitos colaterais

- Rede: `GET /auth/me`, um `POST /profiles/register` por tipo que falta (pela entidade `profile`) e, depois de algum 201, `GET /auth/me` de novo. `[use-register-profiles.ts:useRegisterProfiles]`
- Cache e cópia da sessão: cada leitura do `/me`, pelo `reloadSession`, cancela antes o `/me` em andamento (`cancelQueries`), põe a conta no cache `['auth', 'me']` e regrava a cópia `buddy_session`; um 401 ou 403 nela apaga a cópia e põe `null` no cache. Depois de algum 201, quando a nova leitura falha ou não traz os tipos criados, `invalidateQueries` marca o `/me` como velho, sem buscar. `[use-register-profiles.ts:useRegisterProfiles]`

## Verificação

- Testes em `use-register-profiles.test.tsx`.
- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/choose-profile/_hooks`
