# ui

## Visão geral

Componentes base de tela, quase todos gerados pelo shadcn/ui (base Radix) e ajustados às medidas do app. Cores, tamanhos, quando usar cada componente e como adicionar um novo com `pnpm exec shadcn add` estão no [DESIGN-SYSTEM.md](../../../DESIGN-SYSTEM.md#componentes-base). Este README cobre só o contrato de código.

Os arquivos importam apenas `cn` de `@/app/_lib/utils` e outros arquivos desta pasta. Os componentes do shadcn usam ícones do `lucide-react`. `select.tsx` usa as duas bibliotecas: `CaretDown` do `@phosphor-icons/react` no gatilho `[select.tsx:SelectTrigger]`, e `CheckIcon`, `ChevronUpIcon` e `ChevronDownIcon` do `lucide-react` no item e nos botões de rolagem `[select.tsx:SelectItem]` `[select.tsx:SelectScrollUpButton]` `[select.tsx:SelectScrollDownButton]`. `back-button.tsx` importa de `@phosphor-icons/react/dist/ssr` `[back-button.tsx:BackButton]`.

## Interface

Exportações nomeadas, exceto onde indicado.

- `Button`, `buttonVariants` `[button.tsx:Button]` `[button.tsx:buttonVariants]`. Props: `variant` (`default`, `outline`, `ghost`, `link`), `size` (`default`, `sm`, `icon`, `icon-sm`), `asChild`, `isLoading`.
- `BackButton`, exportação padrão `[back-button.tsx:BackButton]`. Botão de voltar sem props: um `Button` `variant='ghost'` `size='icon'`, com `aria-label='voltar'`, as classes fixas `absolute left-8 top-12 text-white` e sem o fundo do hover do ghost. Só fica no lugar certo dentro de um ancestral posicionado: hoje é o `header` `relative` do `HorizontalLayout` `[horizontal-layout.tsx:HorizontalLayout]`.
- `Checkbox` `[checkbox.tsx:Checkbox]`. Recebe as props do `Checkbox.Root` do Radix.
- `Dialog`, `DialogClose`, `DialogContent`, `DialogDescription`, `DialogFooter`, `DialogHeader`, `DialogOverlay`, `DialogPortal`, `DialogTitle`, `DialogTrigger` `[dialog.tsx:Dialog]`. `DialogContent` aceita `showCloseButton` (padrão `true`, o X do canto); `DialogFooter` aceita `showCloseButton` (padrão `false`, um `Button` `outline` "Fechar").
- `Field`, `FieldLabel`, `FieldDescription`, `FieldError`, `FieldGroup`, `FieldLegend`, `FieldSeparator`, `FieldSet`, `FieldContent`, `FieldTitle` `[field.tsx:Field]`. `Field` aceita `orientation` (`vertical`, `horizontal`, `responsive`). `FieldError` aceita `errors?: Array<{ message?: string } | undefined>` `[field.tsx:FieldError]`. `FieldLegend` aceita `variant` (`legend`, `label`) `[field.tsx:FieldLegend]`.
- `ImageSkeleton`, exportação padrão `[image-skeleton.tsx:ImageSkeleton]`. Prop: `className`.
- `InputGroup`, `InputGroupAddon`, `InputGroupText`, `InputGroupInput`, `InputGroupTextarea` `[input-group.tsx:InputGroup]`. `InputGroupAddon` aceita `align` (`inline-start`, `inline-end`, `block-start`, `block-end`) `[input-group.tsx:inputGroupAddonVariants]`.
- `Input` `[input.tsx:Input]`, `Textarea` `[textarea.tsx:Textarea]`, `Label` `[label.tsx:Label]`, `Separator` `[separator.tsx:Separator]`, `Skeleton` `[skeleton.tsx:Skeleton]`.
- `Select`, `SelectContent`, `SelectGroup`, `SelectItem`, `SelectLabel`, `SelectScrollDownButton`, `SelectScrollUpButton`, `SelectSeparator`, `SelectTrigger`, `SelectValue` `[select.tsx:Select]`. `SelectTrigger` aceita `size` (`sm`, `default`) `[select.tsx:SelectTrigger]`.
- `DropdownMenu`, `DropdownMenuContent`, `DropdownMenuItem`, `DropdownMenuTrigger` `[dropdown-menu.tsx:DropdownMenu]`. `DropdownMenuContent` aceita as props do `DropdownMenu.Content` do Radix, com `align='end'` e `sideOffset={8}` por padrão `[dropdown-menu.tsx:DropdownMenuContent]`.
- `Popover`, `PopoverAnchor`, `PopoverContent`, `PopoverDescription`, `PopoverHeader`, `PopoverTitle`, `PopoverTrigger` `[popover.tsx:Popover]`. `PopoverContent` aceita as props do `Popover.Content` do Radix, com `align='center'` e `sideOffset={4}` por padrão `[popover.tsx:PopoverContent]`.
- `RetryError`, exportação padrão `[retry-error.tsx:RetryError]`. Props: `title`, `onRetry`. Erro de tela com `role='alert'`, o título, o texto "Pode ser a conexão ou uma falha nossa. Tente de novo em instantes." e o botão "Tentar novamente", que chama `onRetry`.
- `ScreenSkeleton`, exportação padrão `[screen-skeleton.tsx:ScreenSkeleton]`. Sem props. Título, duas linhas de texto e botão em `Skeleton`, com `role='status'`, `aria-busy` e o nome "Carregando".
- `Spinner` `[spinner.tsx:Spinner]`. Recebe as props de `svg`.
- `Toaster` `[sonner.tsx:Toaster]`. Recebe as `ToasterProps` do `sonner`.

## Invariantes

- `asChild` não aceita `isLoading` nem `disabled`: o tipo `ButtonProps` proíbe a combinação `[button.tsx:ButtonProps]`. Com `asChild`, o `Button` não renderiza o `Spinner` nem desabilita nada `[button.tsx:Button]`.
- `isLoading` desabilita o botão (`disabled || isLoading`), mostra o `Spinner` e esconde os outros `svg` filhos `[button.tsx:Button]`.
- A base do `buttonVariants` não tem `text-sm`, `font-medium` nem `shrink-0` do shadcn de propósito: com `shrink-0`, os botões `w-full` lado a lado do login estouravam em 1024 px `[button.tsx:buttonVariants]`. Não aceite a versão do shadcn por cima deste arquivo.
- `Spinner` sai por padrão com `data-slot='spinner'`, `role='status'` e `aria-label='Carregando'`; as props passadas vêm depois e podem trocar os três `[spinner.tsx:Spinner]`. O `Button` usa `data-slot=spinner` para não esconder o próprio spinner no carregamento `[button.tsx:Button]`. Trocar o `data-slot` de um `Spinner` dentro de um `Button` com `isLoading` esconde o spinner.
- `FieldError` não renderiza nada sem `children` e sem `errors` `[field.tsx:FieldError]`. Também não renderiza quando `errors` só tem entradas sem `message`, como `[undefined]` ou `[{}]`. `children` tem prioridade sobre `errors`. Mensagens repetidas em `errors` aparecem uma vez só. Quando renderiza, tem `role='alert'` por padrão; as props passadas vêm depois e podem trocá-lo.
- `Field` com `data-invalid=true` pinta todo o grupo de `text-destructive` `[field.tsx:fieldVariants]`. O erro de um campo vai em `aria-invalid` no próprio controle, que troca a borda para `border-error` `[input.tsx:Input]` `[textarea.tsx:Textarea]` `[select.tsx:SelectTrigger]` `[input-group.tsx:InputGroup]`.
- `FieldTitle` usa o mesmo `data-slot="field-label"` do `FieldLabel` `[field.tsx:FieldTitle]`, então os seletores de `field-label` pegam os dois.
- No `InputGroupAddon`, o `onClick` próprio vem antes de `{...props}` `[input-group.tsx:InputGroupAddon]`: passar `onClick` substitui o foco automático no `input`. Esse foco procura só `input`, não `textarea`, e ignora cliques dentro de um `button`.
- `DialogContent` abre num portal do Radix (fora do formulário e do rótulo no DOM), com o `DialogOverlay` por baixo `[dialog.tsx:DialogContent]`.
- `DialogContent` tem `max-w-[calc(100%-2rem)]` (margem no celular) e `sm:max-w-sm`. Para alargar, passe `sm:max-w-*`: um `max-w-*` sem `sm:` apaga a margem pelo `cn` e perde para o `sm:max-w-sm` a partir de 640 px `[dialog.tsx:DialogContent]`. Os dois controles de fechar têm o nome "Fechar": num modal com botão "Fechar" próprio, use `showCloseButton={false}` para não repetir o nome.
- `SelectContent` usa `position="popper"`, `align="center"` e `sideOffset={8}` por padrão `[select.tsx:SelectContent]`.
- `PopoverContent` abre num portal do Radix e usa `border border-border`, não o `ring` do shadcn: o token `ring` do app é o anel de foco `[popover.tsx:PopoverContent]`. `DropdownMenuContent` também `[dropdown-menu.tsx:DropdownMenuContent]`.
- O item do `DropdownMenu` usa `hover:` junto de `data-highlighted:`: no WSL, o mouse chega como ponteiro `pen`, e o Radix não marca o item sob ele `[dropdown-menu.tsx:DropdownMenuItem]`.
- `RetryError` e `ScreenSkeleton` seguem o alinhamento das telas com `HorizontalLayout`: no meio abaixo de 1024 px, à esquerda a partir de 1024 px, 467 px no máximo, e o botão `w-full lg:w-72` `[retry-error.tsx:RetryError]` `[screen-skeleton.tsx:ScreenSkeleton]`.
- `Toaster` fixa `theme='light'`, os ícones de cada tipo de aviso, a fonte herdada e as cores e o canto dos avisos (no `style`); as props passadas vêm depois e podem trocar esses valores `[sonner.tsx:Toaster]`.
- Têm `'use client'`: `back-button.tsx`, `checkbox.tsx`, `dialog.tsx`, `dropdown-menu.tsx`, `field.tsx`, `input-group.tsx`, `label.tsx`, `popover.tsx`, `select.tsx`, `separator.tsx` e `sonner.tsx`. Os outros podem ser renderizados no servidor.

## Efeitos colaterais

- `BackButton` chama `router.back()` do `next/navigation` no clique. Numa aba sem página anterior (`window.history.length` igual a 1, como um link de email aberto numa aba nova), vai para `/` com `router.push` `[back-button.tsx:BackButton]`.
- `InputGroupAddon` move o foco para o `input` do grupo no clique `[input-group.tsx:InputGroupAddon]`.
- `SelectContent` renderiza a lista num portal do Radix, fora da árvore DOM do campo `[select.tsx:SelectContent]`. `PopoverContent` também `[popover.tsx:PopoverContent]`.
- `DropdownMenuContent` abre num portal do Radix. Aberto, ele trava a rolagem e os cliques do `body` (`data-scroll-locked` e `pointer-events: none`); fechar ou desmontar desfaz as duas travas `[dropdown-menu.tsx:DropdownMenuContent]`.
- `Toaster` monta a área dos avisos do `sonner`; os avisos vêm das chamadas a `toast` de `sonner` em qualquer parte do app `[sonner.tsx:Toaster]`. Ele já fica montado em `app/layout.tsx`.
- Nenhum componente chama a API nem grava em `localStorage`.

## Verificação

- Testes: `back-button.test.tsx`, `button.test.tsx`, `retry-error.test.tsx` e `sonner.test.tsx`. O `Popover` é testado pelo uso, em `app/pet/details/_components/adoption-button.test.tsx`, e o `DropdownMenu` em `app/_widgets/page-header/account-menu.test.tsx`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_components/ui`
