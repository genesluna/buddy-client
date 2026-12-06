# shelter

## Visão geral

Só tipos do abrigo. `Shelter` é a forma resumida que vem dentro de cada `Pet`. Não há chamada de rede aqui.

## Interface

- `Shelter`: `nameShelter` e `avatar` (`string | null`; a API manda `null` para abrigo sem foto). Usado em `Pet.shelterResponseCompact`. [model.ts:Shelter] [../pet/model.ts:Pet]
- `ShelterFull`: estende `Shelter` com `id` e campos opcionais de contato e endereço. Nenhum arquivo do app importa este tipo hoje. [model.ts:ShelterFull]

## Invariantes

Nenhum.

## Efeitos colaterais

Nenhum.

## Verificação

- Não há testes nesta pasta.
- Rodar: `pnpm lint` e `pnpm validate:architecture`
