# _config

## Visão geral

Regras puras da página de adoção: qual estado a página mostra e as frases com o nome e o gênero do pet. Sem React, sem rede.

## Interface

- `AdoptionState`: `'skeleton' | 'pet-error' | 'not-found' | 'session-error' | 'sign-in' | 'shelter' | 'verify-email' | 'coming-soon'`. [adoption-state.ts:AdoptionState]
- `resolveAdoptionState({ pet, petStatus, session })`: devolve um estado. `pet` é o dado da consulta do detalhe (`undefined` sem dado, `null` quando a API não achou o pet); `petStatus` é o `status` dessa consulta; `session` traz `status` e `account` do `useSession`. [adoption-state.ts:resolveAdoptionState]
- `petPhrases(pet)`: `{ ofPet, toPet }`, por exemplo `"do Thor"` e `"o Thor"`, `"da Mel"` e `"a Mel"`. Nome vazio, só com espaços ou pet sem dado: `"deste pet"` e `"o pet"`. [adoption-state.ts:petPhrases]

## Invariantes

- A primeira regra que vale decide, nesta ordem: esqueleto (pet sem dado e carregando, ou sessão `unknown`), erro do pet, 404, erro da sessão, sem login, conta só de abrigo, email não confirmado, "ainda não disponível". [adoption-state.ts:resolveAdoptionState]
- O pet vem antes da sessão: um pet que não existe dá 404 para qualquer pessoa, logada ou não.
- O erro da sessão vem antes do "sem login": uma falha do `/me` não pode mandar uma pessoa logada para a tela de entrar.
- A conta só de abrigo vem antes do email não confirmado: confirmar o email não muda a resposta para essa conta.
- A decisão olha o dado do cache, não o `isError`: uma nova busca do pet que falha com o pet no cache mantém o estado.
- Quem fica de fora da adoção é decidido pelo `isShelterOnly` da entidade `auth` (a invariante está no `README.md` de `app/_entities/auth`). Conta sem perfil pede adoção.
- O gênero `Fêmea` usa a forma feminina; `Macho` e qualquer outro valor usam a masculina. O nome é usado sem espaços nas pontas. [adoption-state.ts:petPhrases]

## Efeitos colaterais

- Nenhum.

## Verificação

- Testes em `adoption-state.test.ts`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/pet/adoption/_config`
