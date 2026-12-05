# user

## Visão geral

Só tipos de usuário. Nenhum arquivo do app importa esta pasta hoje: o cadastro usa `AccountRequest` de `account`, e o login usa `AuthRequest` de `auth`.

## Interface

- `User`: `id`, `name`, `email` e `avatar` opcional. [model.ts:User]
- `UserCredentials`: `email` e `password`. [model.ts:UserCredentials]
- `UserRegistration`: estende `UserCredentials` com `name` e `confirmPassword`. [model.ts:UserRegistration]

## Invariantes

Nenhum.

## Efeitos colaterais

Nenhum.

## Verificação

- Não há testes nesta pasta.
- Rodar: `pnpm lint` e `pnpm validate:architecture`
