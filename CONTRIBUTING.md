## Guia Completo para Contribuidores

O projeto ainda está em construção, e há várias coisas a definir. Caso queira contribuir, use as issues para ver o que está em aberto e conversar com a gente.

Contribuições são bem-vindas! Siga os passos abaixo para contribuir:

#### Realizando PRs para o repositório raiz

1. **Faça um fork desse repositório no GitHub:**

   - Clique no botão "Fork" no canto superior direito. Isso criará uma cópia do repositório em sua conta do GitHub.

2. **Clone o fork para o seu computador:**

   - Abra o terminal e navegue até o diretório onde deseja clonar o repositório.
   - Execute o seguinte comando:
     ```bash
     git clone https://github.com/<SEU_USUARIO>/buddy-client.git
     ```
     _Substitua `<SEU_USUARIO>` pelo seu nome de usuário no GitHub._

3. **Tipos de branches:**

   - **main:** _Branch principal do projeto, onde o código estável é armazenado._
   - **develop:** _Branch de desenvolvimento, onde as novas features são criadas e testadas._
   - **feature:** _Branches criadas a partir da develop para implementação de novas features._
   - **fix:** _Branches criadas a partir da develop para correção de bugs._
   - **hotfix:** _Branches criadas a partir da main para correções urgentes de bugs._

4. **Crie uma branch para sua contribuição:**

   - Crie uma branch para cada feature ou correção que você for implementar. Por exemplo:
     ```bash
     git checkout -b feature/minha-feature
     ```
     _Substitua `minha-feature` pelo nome da sua branch. Lembre-se de usar o prefixo correto, como `feature/nome-relacionado`._

5. **Implemente sua contribuição:**

   - Faça as alterações no código de acordo com sua feature ou correção.
   - Adicione e commite as suas mudanças:
     ```bash
     git add <arquivos_modificados>
     git commit -m "Mensagem do seu commit"
     ```

6. **Envie sua branch para o GitHub:**

   - Envie sua branch para o seu fork remoto:
     ```bash
     git push origin feature/minha-feature
     ```

7. **Crie uma pull request:**
   - No GitHub, acesse seu fork do repositório.
   - Clique na aba "Pull requests".
   - Clique no botão "New pull request".
   - Selecione sua branch como branch de origem e a branch `develop` como branch de destino.
   - Adicione um título no padrão da seção [Título da pull request](#título-da-pull-request) e uma descrição detalhada da sua contribuição.
   - Clique no botão "Create pull request".

#### Design antes do código

O projeto usa o [Elephant-Goldfish Model](https://github.com/google/elephant-goldfish-model) (EGM), um plugin para assistentes de IA (Claude Code, Codex e outros). Antes de mudar código, escreva o design da mudança em `docs/designs/<parte-do-app>.md` (regra de nome e índice em [`docs/designs/README.md`](docs/designs/README.md)) e coloque esse arquivo na mesma pull request do código. O design é revisado junto com o código.

- Funcionalidade grande (rota ou fluxo novo, ou mudança em mais de uma pasta de feature): `/egm:egm-brainstorm`, `/egm:egm-draft` e `/egm:egm-review`. A revisão completa roda 10 ou mais agentes, por isso fica só para esses casos.
- Qualquer outra mudança de código (funcionalidade pequena, correção, refatoração): `/egm:egm-lite`.
- Só documentação, dependências, CI ou configuração: não precisa de design.

No fim da pull request, depois de todas as revisões e antes do push, rode `/egm:egm-drift-report` sobre o design e os `README.md` das pastas que a mudança tocou. Ele vem por último porque uma revisão pode mudar o código, e aí o drift fica velho. Se o documento estiver errado, corrija o documento. Se o código estiver errado, corrija o código ou registre no `KNOWN-ISSUES.md`.

Os problemas que o código tem hoje ficam no [KNOWN-ISSUES.md](KNOWN-ISSUES.md), por pasta. Se a sua mudança corrige um, apague a linha dele; se achou um novo, inclua. Falha de segurança não entra lá: use um aviso privado de segurança do GitHub.

Cada pasta com código tem um `README.md` com a interface, as regras que não podem quebrar e os efeitos colaterais dela. Se a sua mudança altera uma dessas coisas, atualize o README da pasta.

#### Título da pull request

O título segue o padrão [Conventional Commits](https://www.conventionalcommits.org/pt-br/v1.0.0/): `tipo: descrição` ou `tipo(escopo): descrição`. Exemplos:

```text
feat: adiciona o filtro por cidade
fix(auth): corrige o redirecionamento depois do login
docs: atualiza o guia de contribuição
```

O check "Conventional PR title" barra a pull request para a `develop` com título fora desse padrão. Isso importa porque o título vira a mensagem do commit na `develop`, e é ele que decide a próxima versão do app:

| Tipo no título | Nova versão |
| --- | --- |
| `fix:`, `perf:` ou `revert:` | patch (0.2.0 → 0.2.1) |
| `feat:` | minor (0.2.0 → 0.3.0) |
| `!` depois do tipo (`feat!:`) ou `BREAKING CHANGE` na descrição | minor enquanto o app estiver na versão 0.x, major a partir da 1.0.0 |
| `refactor:`, `docs:`, `style:`, `test:`, `build:`, `ci:` ou `chore:` | nenhuma (o deploy acontece mesmo assim) |

Quando há vários PRs desde a última versão, vale o maior: um único `feat:` no meio de vários `fix:` gera uma minor.

#### Quality gate

Todo PR passa pelo quality gate, que olha só o que a sua branch mudou em relação à `develop`. Ele reprova quando um teste falha, quando um arquivo que você mexeu tem um code smell ou complexidade alta (o arquivo inteiro conta, então um smell antigo nele também reprova), quando copia um trecho que já existe ou quando tem uma falha de segurança. A cobertura das linhas novas abaixo de 60% só gera aviso. O resultado aparece num comentário no PR, e o check `gate / quality-gate` é obrigatório: o PR para a `develop` ou para a `main` só entra com ele verde.

**Antes de abrir qualquer PR, rode o quality gate na sua máquina:**

1. Atualize a base: `git fetch origin`.
2. Commite tudo. O gate mede só o que está commitado e recusa uma árvore com mudanças.
3. Rode `pnpm qg`, com o Docker ligado (a lane de segurança precisa dele).
4. Abra o PR só quando o gate passar. O aviso de cobertura abaixo de 60% não impede.

**Quando o gate falha sem culpa do código.** A cada execução, o gate baixa da internet as regras do Semgrep, a imagem do Docker, o jscpd e o linter. Se um desses serviços cair, ou se as regras do Semgrep mudarem, o gate pode reprovar todos os PRs, inclusive o deploy. Nesse caso, um admin do repositório cria a variável `QUALITY_GATE_ENFORCE` com o valor `false` (Settings, Secrets and variables, Actions, Variables). O gate continua comentando no PR, mas para de bloquear, sem commit. Quando o problema passar, apague a variável.

Se o gate reprovar por causa do código, corrija, faça `git commit --amend --no-edit` e rode de novo só a lane que falhou (`pnpm qg:smells`, por exemplo). O CI roda o mesmo gate no PR, então um gate que falha na sua máquina também falha lá. Detalhes em [.github/quality-gate/README.md](.github/quality-gate/README.md).

#### Revise e finalize o merge

- Aguarde a revisão da sua pull request por outros colaboradores.
- Responda a comentários e faça as alterações solicitadas.
- Quando sua pull request for aprovada, alguém com acesso ao repositório faz o merge na branch `develop`.

### Opções de merge

As regras do GitHub só aceitam um método de merge em cada branch:

- **`develop`: só squash and merge.** Todas as alterações da branch viram um único commit, com o título e a descrição da pull request. Por isso as mensagens dos commits da sua branch podem ser livres: o que conta é o título da pull request.
- **`main`: só merge commit.** A pull request "Deploy: Dev to Main" (da `develop` para a `main`) entra como merge commit, nunca como squash. O squash esconderia todos os títulos atrás de "Deploy: Dev to Main", e a versão automática não veria nenhuma mudança.
- **Hotfix para a `main`:** também entra como merge commit, então cada mensagem de commit da branch `hotfix/*` precisa seguir o padrão do título (`fix: ...`). Nenhum check confere essas mensagens: revise antes do merge.

### Versões e releases

A cada push na `main`, o GitHub Actions cria sozinho a tag `vX.Y.Z` e uma release no GitHub, com as notas em português, quando algum título desde a última versão gera versão (ver a tabela acima). A versão sai dos títulos das pull requests que entraram na `develop` desde a última versão. Ninguém precisa criar tag nem mudar a versão à mão.

## Boas Práticas de Contribuição

- Faça commits claros e descritivos.
- Teste seu código antes de enviar uma pull request.
- Respeite o código de conduta do projeto.
- Participe das discussões e revisões de código.
- O GitHub apaga sozinho a branch feature ou fix depois do merge (opção "Automatically delete head branches"). Para recuperar uma, use o botão "Restore branch" na pull request.
- A develop e a main não somem no merge: os rulesets delas proíbem apagar a branch.

## Recursos Adicionais

- [Documentação do Git](https://git-scm.com/doc)
- [Guia de contribuição do GitHub](https://docs.github.com/en/pull-requests/collaborating-with-pull-requests/proposing-changes-to-your-work-with-pull-requests/creating-a-pull-request)

Agradecemos sua contribuição para o Buddy!
