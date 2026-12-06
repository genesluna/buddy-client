# _entities

## Visão geral

Os modelos do domínio e as chamadas à API de cada um. `auth` também guarda o estado de quem está logado. Só `account` e `auth` têm `index.ts`; nas outras pastas, importe direto do arquivo.

## Subpastas e fronteiras

- `account`: [README](./account/README.md). Cadastro de conta, verificação de e-mail, senha esquecida e nova senha, por `POST` na instância `api`.
- `auth`: [README](./auth/README.md). Login, logout, `AuthProvider` e os perfis do usuário no `localStorage`; escuta o evento `auth:logout` do interceptor de `app/_lib/api`.
- `pet`: [README](./pet/README.md). Tipos do pet, leituras da lista e do detalhe pela instância `api` e as chaves de cache que o logout preserva.
- `shelter`: [README](./shelter/README.md). Tipos do abrigo; `Shelter` vem dentro de cada `Pet`.
- `terms`: [README](./terms/README.md). Tipo dos termos de uso e a leitura da versão ativa (`GET /terms/active`) pela instância `api`.
- `user`: [README](./user/README.md). Tipos de usuário que nenhum arquivo do app importa hoje.
