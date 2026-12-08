# Designs

Um arquivo por mudança, escrito com o [Elephant-Goldfish Model](https://github.com/google/elephant-goldfish-model) antes do código e revisado na mesma pull request. As regras de quando escrever um design estão no [CONTRIBUTING.md](../../CONTRIBUTING.md#design-antes-do-código).

- Nome: a parte do app que o design descreve, em português, em kebab-case e com as palavras de quem usa o app (`recuperacao-de-senha.md`, `foto-padrao-dos-pets.md`). Sem número de PR, sem nome de branch e sem jargão técnico. O PR fica no índice abaixo.
- Cada design novo entra no índice, com o tipo (checklist do `/egm:egm-lite` ou design completo) e o PR na descrição.
- Quando o código deixa de bater com um design, atualize o design na mesma pull request. `/egm:egm-drift-report docs/designs/` mostra o que desviou.

## Índice

| Design | Data | Autor | Partes do código | Descrição |
| --- | --- | --- | --- | --- |
| [code-smells-antigos.md](./code-smells-antigos.md) | 2026-12-07 | genesluna | `app/_lib`, `app/auth/register/_components`, `app/auth/register/_config`, `app/pet/adoption/_components` | Checklist (#190): corrige os 5 code smells antigos que o quality gate apontava, sem mudar o comportamento; a base do `safeRedirectPath` passa a ser `https`. |
| [menu-da-conta.md](./menu-da-conta.md) | 2026-12-07 | genesluna | `app/_widgets/page-header`, `app/_entities/auth`, `app/_lib/api`, `app/auth/choose-profile/_config`, `app/_components/ui`, `DESIGN-SYSTEM.md` | Checklist (PR 10): menu da conta no cabeçalho, com "Escolher tipo de perfil" e "Sair"; o sair e o login esperam o refresh em andamento. |
| [escolha-do-tipo-de-perfil.md](./escolha-do-tipo-de-perfil.md) | 2026-12-06 | genesluna | `app/auth/choose-profile`, `app/auth/login`, `app/auth/register`, `app/auth/verify-email`, `app/_entities/auth`, `app/_entities/profile`, `app/_lib`, `app/pet/details`, `app/pet/adoption`, `app/_components/ui`, `DESIGN-SYSTEM.md` | Design completo (PR 9b): depois do login, a conta escolhe o perfil de adotante, de abrigo ou os dois; botão de adoção desligado com dica para a conta só de abrigo; seção "Padrões de tela" no `DESIGN-SYSTEM.md`. |
| [sessao-e-pedido-de-adocao.md](./sessao-e-pedido-de-adocao.md) | 2026-12-06 | genesluna | `app/_entities/auth`, `app/_lib/api`, `app/_lib/providers`, `app/auth/login`, `app/pet/adoption`, `app/pet/details` | Design completo (PR 9): sessão pelo `GET /v1/auth/me` com cópia no `localStorage`, e página de adoção com login no lugar do formulário. |
| [cadastro-e-termos-de-uso.md](./cadastro-e-termos-de-uso.md) | 2026-12-06 | genesluna | `app/auth/register`, `app/auth/verify-email`, `app/auth/verification-pending`, `app/_entities/terms` | Checklist (PR 8, #182): modal dos termos de uso, erros do cadastro, da verificação e do reenvio. |
| [recuperacao-de-senha.md](./recuperacao-de-senha.md) | 2026-12-06 | genesluna | `app/auth/forgot-password`, `app/auth/reset-password`, `app/auth/login`, `app/_entities/account` | Checklist (PR 7, #181): telas de "esqueci a senha" e de nova senha. |
| [ajustes-de-navegacao-e-formularios.md](./ajustes-de-navegacao-e-formularios.md) | 2026-12-06 | genesluna | `app/_widgets`, `app/auth`, `app/pet`, `app/_lib` | Checklist (PR 6, #180): menu do celular, cabeçalho, rodapé, telas de autenticação, telefone, idade e filtro. |
| [foto-padrao-dos-pets.md](./foto-padrao-dos-pets.md) | 2026-12-05 | genesluna | `app/_lib`, `app/pet/_components`, `app/pet/details` | Checklist (PR 5, #179): foto padrão quando a foto do pet ou do abrigo falta ou quebra. |
| [console-sem-erros.md](./console-sem-erros.md) | 2026-12-05 | genesluna | `app/layout.tsx`, `app/_widgets`, `app/pet` | Checklist (PR 4c, #178): console do navegador sem erros. |
| [leitura-dos-pets.md](./leitura-dos-pets.md) | 2026-12-05 | genesluna | `app/_entities/pet`, `app/pet`, `app/page.tsx` | Checklist (PR 4, #176): leituras de pet com `queryOptions`, na API v1. |
