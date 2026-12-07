# _entities

## Visão geral

Os modelos do domínio e as chamadas à API de cada um. `auth` também diz quem está logado, pelo `GET /auth/me`. Só `account` e `auth` têm `index.ts`; nas outras pastas, importe direto do arquivo.

## Subpastas e fronteiras

- `account`: [README](./account/README.md). Cadastro de conta, verificação de e-mail, senha esquecida e nova senha, por `POST` na instância `api`.
- `auth`: [README](./auth/README.md). Login, logout e a sessão pelo `GET /auth/me` (`useSession`), com uma cópia do `/me` no `localStorage` que só decide se o `/me` é chamado.
- `pet`: [README](./pet/README.md). Tipos do pet, leituras da lista e do detalhe pela instância `api` e as chaves de cache.
- `profile`: [README](./profile/README.md). Criação de perfil (`POST /profiles/register`) pela instância `api`. Depende de `auth`: `profile/model.ts` importa `ProfileType` de `../auth/model`.
- `shelter`: [README](./shelter/README.md). Tipos do abrigo; `Shelter` vem dentro de cada `Pet`.
- `terms`: [README](./terms/README.md). Tipo dos termos de uso e a leitura da versão ativa (`GET /terms/active`) pela instância `api`.
- `user`: [README](./user/README.md). Tipos de usuário que nenhum arquivo do app importa hoje.
