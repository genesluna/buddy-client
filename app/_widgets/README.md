# _widgets

## Visão geral

Blocos de tela maiores: os esqueletos de página e as partes fixas (cabeçalho e rodapé). Só o `HorizontalLayout` usa um componente de `app/_components/ui`, o `BackButton` `[horizontal-layout.tsx:HorizontalLayout]`. Cabeçalho, navegações e rodapé usam elementos HTML diretos, e os botões do menu hambúrguer são `<button>` comuns `[hamburger-nav.tsx:HamburgerNav]`. As páginas importam só os layouts; cabeçalho e rodapé entram por dentro do `VerticalLayout`.

## Subpastas e fronteiras

- `layouts`: [README](./layouts/README.md). `VerticalLayout` (cabeçalho, conteúdo, rodapé) e `HorizontalLayout` (logo e botão de voltar ao lado do conteúdo).
- `page-header`: [README](./page-header/README.md). Cabeçalho com logo e navegação fixa, que vira menu hambúrguer abaixo de `lg`.
- `page-footer`: [README](./page-footer/README.md). Rodapé com logo, ícones de redes sociais e aviso de direitos.
