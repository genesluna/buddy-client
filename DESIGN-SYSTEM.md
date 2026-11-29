# Design System - Buddy Client

Tokens visuais e componentes base do Buddy. A fonte da verdade dos tokens é `styles/globals.css`, que usa a diretiva `@theme` do Tailwind CSS 4. Cada token vira uma classe do Tailwind: `--color-accent` vira `bg-accent`, `text-accent`, `border-accent` e assim por diante.

Ao mudar um token em `styles/globals.css`, atualize este arquivo no mesmo PR.

---

## Tipografia

- **Fonte:** Poppins, carregada com `next/font/google` em `app/layout.tsx`, nos pesos 400, 600 e 800.
- A fonte entra pela variável `--font-sans`, então a classe `font-sans` (já aplicada no `<body>`) usa a Poppins.
- O valor de `--font-sans` em `styles/globals.css` (`ui-sans-serif, system-ui, sans-serif`) é só o fallback.

## Cores

### Marca

| Token | Valor | Uso |
|---|---|---|
| `primary` | `#EEF7FF` | Azul claro, fundos |
| `secondary` | `#7AB2B2` | Verde-azulado, destaques e elementos interativos (hover de botões) |
| `terciary` | `#CDE8E5` | Verde-azulado claro, fundos suaves |
| `accent` | `#4D869C` | Verde-azulado escuro, ênfase e chamadas para ação |

O token se chama `terciary` (com "c"). É assim que está no CSS, então a classe é `bg-terciary`.

### Conteúdo

| Token | Valor | Uso |
|---|---|---|
| `content-100` | `#ffffff` | Branco |
| `content-150` | `#f9fafc` | Quase branco |
| `content-200` | `#575757` | Texto cinza médio |
| `content-300` | `#4f4f4f` | Texto cinza escuro |
| `content-400` | `#131616` | Texto quase preto |
| `content-500` | `#D2EAFF` | Destaque azul claro |
| `content-600` | `#F3F5F9` | Fundo cinza claro |

### Status

| Token | Valor | Uso |
|---|---|---|
| `info` | `#66c7ff` | Mensagens informativas |
| `success` | `#87cf3a` | Sucesso |
| `warning` | `#f7c250` | Avisos |
| `danger` | `#ff6347` | Ações destrutivas |
| `error` | `#ff6b6b` | Erros (por exemplo, mensagens de validação de formulário) |

`white`, `black` e `transparent` também estão definidos no `@theme`.

## Formas e efeitos

| Classe | Valor | Uso |
|---|---|---|
| `rounded-4xl` | `2.25rem` | Borda bem arredondada |
| `drop-shadow-glow` | Brilho branco em duas camadas | Elementos em destaque sobre fundo escuro |

## Fundo da página

O `<body>` tem um degradê vertical de `--background-start-rgb` (`#EEF7FF`) até `--background-end-rgb` (`#D2EAFF`). A barra de rolagem usa `terciary` no trilho e `secondary` no marcador.

## Ícones

Phosphor Icons (`@phosphor-icons/react`). Os componentes que aceitam ícone (`Button`, `Input`) recebem um elemento do Phosphor na prop `icon`.

## Componentes base

Ficam em `app/_components/ui/`. Use estes antes de criar um novo.

| Componente | Arquivo | Resumo |
|---|---|---|
| `Button` | `button.tsx` | Botão sólido (`accent`) ou com contorno (`outline`). Com `href`, vira um `Link` do Next.js. Tem `isLoading`, que mostra um spinner e desabilita o botão. |
| `Input` | `input.tsx` | Campo de texto com rótulo e ícone opcional. |
| `Combobox` | `combobox.tsx` | Lista de opções com rótulo e mensagem de erro. |
| `BackButton` | `back-button.tsx` | Botão de voltar. |
| `ImageSkeleton` | `image-skeleton.tsx` | Espaço reservado enquanto a imagem carrega. |
| `LoadingSpinner` | `app/_components/loading-spinner.tsx` | Spinner genérico. |

Para juntar classes, use `cn()` de `app/_lib/utils.ts`. Ele combina `clsx` e `tailwind-merge`, então a classe passada por último ganha quando duas classes conflitam.
