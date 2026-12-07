# _config

## Visão geral

Regras puras da escolha do tipo de perfil: qual estado a página mostra e o schema do formulário. Sem React, sem rede.

## Interface

- `ChooseProfileState`: `{ kind: 'skeleton' }`, `{ kind: 'session-error' }`, `{ kind: 'sign-in' }`, `{ kind: 'leave' }` ou `{ kind: 'form'; accountId; types }`, com os tipos que faltam na ordem `USER`, `SHELTER`. `[choose-profile-state.ts:ChooseProfileState]`
- `resolveChooseProfileState(session)`: devolve o estado a partir de `status` e `account` do `useSession`. `[choose-profile-state.ts:resolveChooseProfileState]`
- `isSettledState(state)`: `true` para `form`, `leave` e `sign-in`, os estados que a página guarda. `[choose-profile-state.ts:isSettledState]`
- `chooseProfileSchema`: objeto Zod `{ types: ProfileType[]; names: { USER?: string; SHELTER?: string } }`. `[choose-profile-schema.ts:chooseProfileSchema]`
- `ChooseProfileFormData`: tipo inferido do schema. `[choose-profile-schema.ts:ChooseProfileFormData]`

## Invariantes

- A primeira regra que vale decide, nesta ordem: sessão `unknown` dá `skeleton`; `error` dá `session-error`; `anonymous`, ou sem conta, dá `sign-in`; conta que não pode escolher perfil (`canChooseProfile` falso: email não confirmado ou nenhum tipo faltando) dá `leave`; o resto dá `form`. `[choose-profile-state.ts:resolveChooseProfileState]`
- O email não confirmado vem antes dos tipos: a conta sem email confirmado nunca vê o formulário, tenha ou não um perfil.
- O `accountId` do estado `form` é o da conta da sessão recebida. Quem guarda o primeiro `form`, para o formulário manter a conta depois que a sessão muda, é a página (ver `_components`). `[choose-profile-state.ts:resolveChooseProfileState]` `[../_components/choose-profile-content.tsx:ChooseProfileContent]`
- O schema exige pelo menos um tipo ("Escolha uma das opções.", em `types`). `[choose-profile-schema.ts:chooseProfileSchema]`
- Para cada tipo marcado, o nome, sem espaços nas pontas, tem de 3 a 100 caracteres ("O nome precisa ter pelo menos 3 caracteres." e "O nome pode ter até 100 caracteres.", em `names.<tipo>`). O nome de um tipo não marcado é ignorado. O nome sai do schema já sem os espaços. A regra só espelha a da API, que é quem decide. `[choose-profile-schema.ts:chooseProfileSchema]`
- Com os dois tipos marcados e os dois nomes válidos, os nomes precisam ser diferentes, com maiúsculas contando ("Use um nome diferente para cada perfil.", em `names.SHELTER`). O front não confere se o nome já existe no site: só a API sabe. `[choose-profile-schema.ts:chooseProfileSchema]`

## Efeitos colaterais

- Nenhum.

## Verificação

- Testes em `choose-profile-state.test.ts` e `choose-profile-schema.test.ts`.
- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/choose-profile/_config`
