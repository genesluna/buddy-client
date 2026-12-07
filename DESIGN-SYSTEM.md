# Design System do Buddy Client

Tokens visuais e componentes base do Buddy. A fonte da verdade dos tokens é `styles/globals.css`, que usa a diretiva `@theme` do Tailwind CSS 4. Cada token vira uma classe do Tailwind: `--color-brand-600` vira `bg-brand-600`, `text-brand-600`, `border-brand-600` e assim por diante.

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
| `brand-50` | `#EEF7FF` | Azul claro, fundos |
| `brand-200` | `#CDE8E5` | Verde-azulado claro, fundos suaves |
| `brand-400` | `#7AB2B2` | Verde-azulado, destaques e elementos interativos (hover de botões) |
| `brand-600` | `#4D869C` | Verde-azulado escuro, ênfase e chamadas para ação |

O número diz o tom: quanto maior, mais escura a cor. Os nomes `primary`, `secondary` e `accent` ficam livres para o shadcn/ui, que usa esses nomes com outro sentido.

### Cores do shadcn/ui

Os componentes do shadcn/ui usam nomes de cor próprios. Em `styles/globals.css`, cada nome aponta para uma cor do app:

| Nome do shadcn | Cor do app | Uso no shadcn |
|---|---|---|
| `background`, `card`, `popover` | `content-100` | Fundo de páginas, cartões e caixas flutuantes |
| `foreground` e os `*-foreground` de fundo claro | `content-400` | Texto |
| `primary` | `brand-600` | Ação principal |
| `primary-foreground` | `white` | Texto sobre `primary` |
| `secondary` | `brand-200` | Ação secundária |
| `accent` | `brand-50` | Fundo de item com foco ou passagem do mouse em menus |
| `muted` / `muted-foreground` | `content-600` / `content-200` | Fundos e textos discretos |
| `destructive` | `error` | Ação perigosa |
| `border`, `input` | `brand-200` | Bordas e contorno de campos |
| `ring` | `brand-400` | Anel de foco |

Use `brand-*` no código do app. Os nomes do shadcn servem para os componentes do shadcn.

O `globals.css` não tem a camada base que o `shadcn init` cria (cor de borda e de contorno em todo elemento, fundo do `body`) nem a escala de cantos dele, porque elas mudam a tela que já existe. Por isso, uma classe `border` sem cor usa a cor do texto: em componente do shadcn, ponha `border-border` quando ele precisar da cor de borda.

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

O `<body>` tem um degradê vertical de `--background-start-rgb` (`#EEF7FF`) até `--background-end-rgb` (`#D2EAFF`). A barra de rolagem usa as cores de `brand-200` no trilho e de `brand-400` no marcador, mas escritas direto no CSS (`#CDE8E5` e `#7AB2B2`): ao mudar esses tokens, mude também as regras `::-webkit-scrollbar` em `styles/globals.css`.

## Ícones

Phosphor Icons (`@phosphor-icons/react`). No `Button`, o ícone vai como filho, antes do texto. Nos campos, o ícone vai dentro de um `InputGroupAddon`, com `size={28}` e `text-content-200/75`.

Ícone grande acima do título não é usado nas telas com `HorizontalLayout`: a regra está em [Padrões de tela](#padrões-de-tela). A rodinha de carregamento de "Verificando seu email..." fica, porque mostra que a tela está trabalhando.

## Componentes base

Ficam em `app/_components/ui/`. Use estes antes de criar um novo.

| Componente | Arquivo | Resumo |
|---|---|---|
| `Button` | `button.tsx` | Do shadcn. `variant`: `default` (sólido, `brand-600`), `outline`, `ghost`, `link`. `size`: `default` (50 px de altura), `sm`, `icon`, `icon-sm`. Texto e ícone vão como filhos: `<Button><SignIn size={28} /> Entrar</Button>`. Para link, use `asChild`: `<Button asChild><Link href='/'>Início</Link></Button>`. Tem `isLoading`, que troca os ícones pelo `Spinner` e desabilita o botão (não funciona com `asChild`). |
| `Field`, `FieldLabel`, `FieldError` | `field.tsx` | Do shadcn. Junta rótulo, campo e erro. Marque o erro no campo (`aria-invalid`), não no `Field`: o `data-invalid` do `Field` pinta tudo de vermelho. O `FieldError` só aparece quando tem texto, já tem `role='alert'` e fica sempre alinhado à esquerda. Em formulário com `lg:gap-8`, ponha `lg:[&>*:has([data-slot=field-error])]:-mb-4` no `form`; com `gap-8` em todas as larguras, ponha `[&>*:has([data-slot=field-error])]:-mb-4`, sem o `lg:`. Assim o campo com erro fica a 16 px do próximo, e não a 32. |
| `Input` | `input.tsx` | Do shadcn, com as medidas do app (56 px de altura, fundo `content-600`, borda `brand-600` no hover e no foco, vermelha com `aria-invalid`). |
| `InputGroup`, `InputGroupAddon`, `InputGroupInput` | `input-group.tsx` | Do shadcn. Campo com ícone à esquerda. O ícone fica a 16 px da borda e o texto a 57 px, como no campo antigo. |
| `Textarea` | `textarea.tsx` | Do shadcn, com as mesmas cores e bordas do `Input`. |
| `Checkbox` | `checkbox.tsx` | Do shadcn (Radix). Marcado, fica `brand-600` com o visto branco. Funciona com espaço e com clique no rótulo. Ligue no react-hook-form com `Controller`. |
| `Label`, `Separator` | `label.tsx`, `separator.tsx` | Do shadcn. Usados por dentro do `Field`; as telas não usam direto. |
| `Popover`, `PopoverTrigger`, `PopoverContent`, `PopoverAnchor` | `popover.tsx` | Do shadcn (Radix). Caixa flutuante presa a um elemento, com fundo branco e borda `border-border` (no lugar do `ring` do shadcn, porque no app o `ring` é o anel de foco). Fecha com Esc e com um toque fora. É a dica do botão de adoção desligado no detalhe do pet. O conteúdo sai da página quando a caixa fecha: um texto que o leitor de tela precisa ouvir sempre fica fora dela (por exemplo, num `sr-only` ligado por `aria-describedby`). |
| `Dialog` | `dialog.tsx` | Do shadcn (Radix). Modal com fundo branco, borda `border-border`, canto de 20 px e título `brand-600`. Prende o foco, fecha com Esc e devolve o foco a quem abriu. Fica com margem de 16 px dos lados no celular; para alargar no computador, use `sm:max-w-*` (por exemplo, `sm:max-w-2xl`). Sem a camada base do shadcn, uma `border` sem cor sai escura: ponha sempre `border-border`. O X do canto (`showCloseButton`) e o botão do rodapé dizem "Fechar"; use só um dos dois. |
| `DropdownMenu`, `DropdownMenuTrigger`, `DropdownMenuContent`, `DropdownMenuItem` | `dropdown-menu.tsx` | Do shadcn (Radix). Menu que abre de um botão, com fundo branco, borda `border-border` e canto de 12 px, alinhado à direita do botão. O item sob o mouse ou o teclado fica com fundo `brand-600` e texto branco, como no `Select`. Abre e anda pelo teclado (setas, Enter, Esc) e devolve o foco ao botão. Enquanto aberto, trava a rolagem e os cliques fora dele. É o menu da conta no cabeçalho. Só tem as partes que o app usa: para separador, rótulo ou submenu, traga a parte do shadcn e ajuste do mesmo jeito. |
| `Select` | `select.tsx` | Do shadcn (Radix). Lista que abre embaixo do campo, com borda `brand-600`. A opção sob o mouse ou o teclado fica com fundo `brand-600` e texto e ✓ brancos; a opção escolhida mostra o ✓. Funciona pelo teclado. O Radix não aceita item com valor vazio: para "Todos", use um valor próprio, troque por `''` no `onValueChange` e de volta no `value` (`field.value || ALL_OPTION`). Passe o texto como filho do `SelectValue` (`{field.value || 'Todos'}`): sem isso, o campo sai vazio no HTML do servidor até o JavaScript carregar. O `SelectValue` não repassa `className`: ponha o tamanho do texto no `SelectTrigger`. |
| `BackButton` | `back-button.tsx` | Botão de voltar das telas de autenticação. É um `Button` `ghost` `icon`, então funciona pelo teclado. |
| `Skeleton` | `skeleton.tsx` | Do shadcn. Bloco cinza que pulsa enquanto o conteúdo carrega. |
| `ImageSkeleton` | `image-skeleton.tsx` | `Skeleton` com o desenho de uma imagem, para fotos que ainda carregam. |
| `ScreenSkeleton` | `screen-skeleton.tsx` | Esqueleto de uma tela inteira (título, duas linhas de texto e um botão), com `role='status'` e o nome acessível "Carregando". Usado enquanto a tela espera os dados, como na página de adoção e na escolha do perfil. |
| `RetryError` | `retry-error.tsx` | Erro de tela, com `role='alert'`. Mostra o título (`title`), um texto fixo sobre a conexão e o botão "Tentar novamente", que chama `onRetry`. |
| `Spinner` | `spinner.tsx` | Do shadcn. Ícone que gira enquanto algo carrega, com o nome acessível "Carregando". |

### shadcn/ui

A configuração fica em `components.json` (base Radix). Para adicionar um componente: `pnpm exec shadcn add <nome>`. Use a versão do projeto, não `shadcn@latest`: o `globals.css` importa `shadcn/tailwind.css` dessa mesma versão, e um componente mais novo pode usar classes que ela não tem (a classe fica sem estilo, sem erro). O componente vai para `app/_components/ui/`.

Depois de cada `add`, confira antes do commit:

- O componente gerado importa `cn` do pacote `cn`. Troque por `import { cn } from '@/app/_lib/utils'` e não deixe o pacote `cn` no `package.json`. Assim, todos os componentes juntam classes do mesmo jeito.
- Alguns componentes puxam o `Button` ou o `Input` do shadcn (por exemplo, `dialog`, `sheet`, `alert-dialog`). Não aceite a sobrescrita de nenhum arquivo que já existe em `app/_components/ui/` (`button`, `input`, `input-group`, `textarea`, `label`, `field`, `checkbox`, `select` e os outros): eles já são os do shadcn, ajustados às medidas do app. Se o `add` sobrescrever, devolva a versão do git.
- Tire dependências que o app não usa (por exemplo, o `next-themes` que vem com o Sonner).
- Troque as variantes `data-open:` e `data-closed:` por `data-[state=open]:` e `data-[state=closed]:`. O Radix marca o elemento com `data-state`, e o `data-open:` do Tailwind procura um atributo `data-open` que o Radix nunca põe. Sem a troca, o componente abre e fecha sem animação.

Os componentes do shadcn usam ícones do Lucide (`lucide-react`). O resto do app usa o Phosphor.

| Componente | Arquivo | Resumo |
|---|---|---|
| `Toaster` | `sonner.tsx` | Avisos rápidos (toasts). Já fica no `app/layout.tsx`. Para mostrar um aviso: `toast.success('...')`, com `import { toast } from 'sonner'`. Use `toast.error` só para erro que não é de um formulário. Passe um `id` fixo quando a mesma ação puder disparar o aviso duas vezes (por exemplo, dois cliques rápidos): o toast novo troca o anterior. |

### Onde mostrar cada aviso

Quando usar um toast e onde mostrar cada erro está em [Padrões de tela](#padrões-de-tela).

Para juntar classes, use `cn()` de `app/_lib/utils.ts`. Ele combina `clsx` e `tailwind-merge`, então a classe passada por último ganha quando duas classes conflitam.

## Padrões de tela

Regras de UX que valem para toda tela nova ou alterada.

- **Telas com `HorizontalLayout`:** sem card. Título em `brand-600`. Sem ícone grande acima do título: o design original não usa. Texto no meio abaixo de 1024 px e à esquerda a partir de 1024 px. Com um botão, ele é cheio, com `w-full lg:w-72`. Com dois botões, eles ficam lado a lado a partir de 1024 px, como no login (`xl:w-40` e `xl:w-72`), quando os textos cabem numa linha. Senão, ficam um embaixo do outro, cada um com `w-full lg:w-72`, como no aviso de abrigo da adoção. Sem botão "Voltar" próprio quando a seta do layout já volta.
- **Onde mostrar cada aviso:**
  - Confirmação de uma ação que deu certo (email reenviado, dados salvos) vira toast, com `toast.success('...')`. Não mostre um toast de sucesso para uma ação que ainda não chega à API.
  - Erro de formulário fica no formulário. Assim, ele fica visível enquanto a pessoa corrige, e o leitor de tela anuncia o erro junto do formulário. Um toast sumiria depois de alguns segundos.
  - Erro da API ligado a um campo (por exemplo, "Email já em uso.") fica embaixo do campo, num `FieldError`, com `aria-invalid` no campo.
  - O resto (senha errada, muitas tentativas, falha da API) fica num parágrafo embaixo dos campos e acima do botão, com `role='alert'`, na cor `text-error` e com `text-center lg:text-left`.
- **Carregando e erro de tela:** `ScreenSkeleton` (com `role='status'`) enquanto a tela espera os dados, e `RetryError` (com "Tentar novamente") quando a busca falha. Os dois ficam em `app/_components/ui/`.
- **Botão desligado com explicação:** só o botão, com uma dica (`Popover`) que abre com mouse, toque e teclado. Nunca uma caixa de texto embaixo do botão.
- **Responsividade:** confira cada tela em 375, 768 e 1024 px e na largura da janela, com menus, modais e dicas abertos.
