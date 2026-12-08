![Next JS](https://img.shields.io/badge/Next.js_15-black?style=for-the-badge&logo=next.js&logoColor=white) ![React](https://img.shields.io/badge/React_19-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB) ![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white) ![TailwindCSS](https://img.shields.io/badge/Tailwind_CSS_4-%2338B2AC.svg?style=for-the-badge&logo=tailwind-css&logoColor=white)

# 🐾 Buddy Client

> Cliente para aplicação de adoção de animais de estimação. Vamos ajudar animais a encontrar um lar?

## Links

- 🚀 **Swagger:** [clique aqui](https://buddy.propresto.app/api/swagger-ui/index.html#/)
- 🌐 **Página WEB:** [clique aqui](https://buddyclient.vercel.app/)
- 🔙 **Repositório da API:** [clique aqui](https://github.com/hywenklis/buddy-api)

## 💡 Motivo

A Buddy foi criada para facilitar e tornar mais seguro o processo de adoção de animais de estimação, conectando abrigos e adotantes de maneira eficiente. Nosso objetivo é promover a adoção responsável e garantir que mais animais encontrem lares amorosos. Ao implementar soluções tecnológicas inovadoras, buscamos enfrentar os maiores desafios que os animais resgatados enfrentam no Brasil, ajudando a salvar milhares de vidas e transformando o panorama da adoção de pets no país.

## 🛠️ Tecnologias

- **Framework:** Next.js 15 (App Router) com Turbopack
- **UI:** React 19 + Tailwind CSS 4
- **Linguagem:** TypeScript
- **Componentes:** shadcn/ui (base Radix)
- **Dados do servidor:** TanStack Query (React Query)
- **Estado do cliente:** Zustand (instalado; ainda não há store)
- **Formulários:** React Hook Form + Zod
- **Avisos (toasts):** Sonner
- **Ícones:** Phosphor Icons no app; `lucide-react` dentro dos componentes do shadcn/ui
- **HTTP Client:** Axios

## 🚀 Começando

### Pré-requisitos

- Node.js 22
- pnpm 9 (a versão exata fica em `packageManager`, no `package.json`)
- Docker, para a lane de segurança do quality gate (`pnpm qg`), que roda antes de todo PR

### Instalação

```bash
# Clone o repositório
git clone https://github.com/genesluna/buddy-client.git

# Entre no diretório
cd buddy-client

# Instale as dependências
pnpm install

# Configure as variáveis de ambiente
cp .env.example .env.local
```

### Variáveis de Ambiente

```env
NEXT_PUBLIC_API_URL=https://buddy.propresto.app/api/v1
```

O endereço termina em `/api/v1`. O navegador não chama a API direto: o Next repassa as chamadas de `/backend/*`, no endereço do próprio front, para esse endereço. Assim, os cookies de login (`SameSite=Strict`) funcionam. Por isso, a origem do front precisa estar na lista de CORS da API.

Os testes também precisam dessa variável, e o Jest não lê o `.env.local`. Rode sempre `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test`.

### Comandos

```bash
pnpm dev                    # Inicia o servidor de desenvolvimento com Turbopack
pnpm dev:local              # Igual, mas usa a API rodando localmente na porta 8080
pnpm build                  # Build de produção
pnpm start                  # Serve o build de produção
pnpm lint                   # Executa o ESLint
pnpm typecheck              # Confere os tipos de todo o código, testes incluídos (o build pula os *.test.*)
pnpm test                   # Executa os testes Jest
pnpm test:watch             # Executa os testes em modo watch
pnpm test:coverage          # Executa os testes com relatório de cobertura
pnpm validate:architecture  # Valida convenções de arquitetura
pnpm qg                     # Quality gate: testes, cobertura do patch, smells, duplicação e segurança
pnpm qg:coverage            # Só a lane de testes e cobertura do patch (também qg:smells, qg:duplication, qg:security)
pnpm test:qg                # Executa os testes do próprio quality gate
```

## 📁 Estrutura do Projeto

O projeto utiliza uma arquitetura híbrida **Feature-Sliced Design (FSD)** adaptada para o Next.js App Router:

```
app/
├── _entities/        # Camada 1: Modelos de domínio, operações e estado de domínio
│   ├── account/      # Models e mutations de registro, verificação de email e senha esquecida
│   ├── auth/         # Login, logout e a sessão pelo GET /auth/me (useSession)
│   ├── pet/          # Models, queries, mutations e query-keys de pets
│   ├── shelter/      # Models de abrigos
│   ├── terms/        # Model, queries e query-keys dos termos de uso
│   └── user/         # Models de usuários
│
├── _widgets/         # Camada 2: Blocos de UI compostos
│   ├── layouts/      # Componentes de layout (horizontal, vertical)
│   ├── page-header/  # Header com navegação
│   └── page-footer/  # Footer com links sociais
│
├── _components/      # Camada 3: Componentes base compartilhados
│   └── ui/           # Componentes do shadcn/ui (Button, Field, Input, Select, etc.)
│
├── _hooks/           # Hooks customizados compartilhados
├── _lib/             # Utilitários puros e providers (sem dependências de entidades)
│   ├── api/          # Configuração do Axios
│   └── providers/    # React Query provider
├── _types/           # Tipos TypeScript compartilhados
├── _assets/          # Assets estáticos (imagens, SVGs)
│
└── [feature]/        # Camada 4: Rotas de features (UI e páginas)
    ├── pet/          # UI: listagem, detalhes e adoção de pets
    ├── auth/         # UI: páginas de login, registro, verificação, esqueci a senha e nova senha (fluxos)
    ├── contact/      # UI: formulário de contato
    └── about/        # UI: página sobre
```

> Pastas prefixadas com underscore (`_`) são privadas e não são tratadas como rotas pelo Next.js.

## 📄 Documentação

- **[Guia de Arquitetura](ARCHITECTURE.md):** convenções de nomenclatura, padrões de código e regras de importação entre camadas
- **[Design System](DESIGN-SYSTEM.md):** cores, tipografia, ícones e componentes base
- **[Guia para Contribuidores](CONTRIBUTING.md):** branches, título da pull request, quality gate antes do PR, merge e versões
- **[Problemas conhecidos](KNOWN-ISSUES.md):** o que o código faz de errado hoje, por pasta

## 🗺️ Mapa do código

Cada pasta com código tem um `README.md` com o que ela oferece (interface), o que o código garante e outro código usa (invariantes), o que ela mexe fora de si (efeitos colaterais) e como conferir. Comece por aqui:

- `app`: [README](./app/README.md). Layout raiz, página inicial, telas de erro e 404, e todas as camadas e rotas.
- `public`: [README](./public/README.md). Arquivos estáticos; o único código é o script do rastreador, hoje desligado.
- `scripts`: [README](./scripts/README.md). Validação das convenções de arquitetura (`pnpm validate:architecture`) e o script do quality gate (`pnpm qg`).
- `.github/quality-gate`: [README](./.github/quality-gate/README.md). Lanes, configuração e relatórios do quality gate, que roda na máquina e em todo PR.

### Regras que valem para o projeto inteiro

- O navegador nunca chama a API direto: quando `NEXT_PUBLIC_API_URL` começa com `http://` ou `https://`, o `next.config.mjs` repassa `/backend/*` para ela e troca a variável por `/backend` no bundle. Por isso, as chamadas à API só funcionam no navegador. Com qualquer outro valor (vazio ou relativo) não há proxy e a variável fica como está.
- Os tokens de login ficam só em cookies httpOnly `SameSite=Strict` do back-end. O app guarda no `localStorage` uma cópia do `GET /auth/me` (chave `buddy_session`: conta, email, confirmação e perfis), nunca token. A cópia sai no logout e quando o `/me` responde 401 ou 403. A chave antiga `buddy_user` (perfis, de versões anteriores) é apagada. O rastreador de `public/scripts` está desligado e não grava nada.
- As importações seguem as camadas do [Guia de Arquitetura](ARCHITECTURE.md); o `pnpm validate:architecture` barra as erradas (o ESLint pega só parte delas; ver `KNOWN-ISSUES.md`). Os dois deixam os arquivos de teste de fora dessa regra.
- O Jest roda no fuso `America/Sao_Paulo` (`jest.global-setup.ts`), para testar datas como no Brasil.

### Efeitos colaterais que valem para o projeto inteiro

- Rede: a API do Buddy, pelo proxy `/backend` (ver `app/_lib/api` e `app/_entities`).
- O rastreador `public/scripts/tracker-collector.js` está desligado desde o PR 8: nenhuma página carrega o script. Ele foi desligado por preocupações com a LGPD (ele manda o IP e a localização de quem visita para `ipinfo.io`, `ipwho.is` e `tracker.propresto.app`, e o site não tem página de privacidade) e porque precisamos entender melhor o que o serviço faz e se ele é necessário. O arquivo continua no repositório (detalhes em [public/scripts/README.md](./public/scripts/README.md)).
- A Vercel Speed Insights manda métricas de desempenho em produção.
- O `next.config.mjs` libera o `next/image` para os hosts de `app/_lib/image-hosts.json` (hoje só `res.cloudinary.com`, uma configuração de desenvolvimento), e as fotos dos pets e do abrigo usam `next/image`. Assim, o otimizador de imagens do servidor Next busca essas fotos nesses hosts. A foto padrão (`noimg.webp`) não passa pelo otimizador. Para trocar o lugar das fotos, mude só esse arquivo, seguindo as regras de [app/_lib/README.md](./app/_lib/README.md): o `next.config.mjs` e a `isValidImageUrl` leem a mesma lista.

### Como conferir

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test`
- `pnpm lint`, `pnpm typecheck` e `pnpm validate:architecture`
- `pnpm qg`, com as mudanças commitadas. Ele já roda a suíte inteira do Jest.

## 💬 Como contribuir

> **Leia nosso** [Guia Completo para Contribuidores](CONTRIBUTING.md)

Qualquer contribuição é bem-vinda! Seja backend, frontend, ou qualquer outra área. Não importa se você é um iniciante querendo aprender e compartilhar experiências ou um profissional experiente: todas as contribuições são valiosas!

O projeto foi iniciado como um projeto integrador da faculdade e gostamos muito da causa, o que nos deu a ideia de abrir o repositório e convidar mais pessoas a se juntar.

## 📜 Termos de Uso

> **Leia nosso** [Código de Conduta](CODE_OF_CONDUCT.md)

Ao contribuir para este projeto, você concorda em seguir os termos e condições definidos no nosso código de conduta.

## Autor da página WEB

| [<img src="https://github.com/genesluna.png?size=115" width=115><br><sub>@genesluna</sub>](https://github.com/genesluna) |
| :----------------------------------------------------------------------------------------------------------------------: |

## Autor da API

| [<img src="https://github.com/hywenklis.png?size=115" width=115><br><sub>@hywenklis</sub>](https://github.com/hywenklis) |
| :----------------------------------------------------------------------------------------------------------------------: |

## Pessoas que já contribuíram

<a href="https://github.com/genesluna/buddy-client/graphs/contributors">
  <img src="https://contrib.rocks/image?repo=genesluna/buddy-client" />
</a>

Made with [contrib.rocks](https://contrib.rocks).
