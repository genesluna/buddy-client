# public

## Visão geral

Arquivos servidos como estáticos na raiz do site pelo Next.js. Hoje a pasta só tem este `README.md` e a subpasta `scripts`, que é o único código. Não há imagens aqui: os ícones do site ficam em `app/favicon.ico` e `app/apple-icon.png`, e as imagens dos componentes em `app/_assets/`.

## Subpastas e fronteiras

- `scripts`: [README](./scripts/README.md). Guarda `tracker-collector.js`, carregado em todas as páginas em produção (`VERCEL_ENV=production`) pelo `app/layout.tsx`, que envia cada carregamento completo de página (não as navegações pelo `next/link`) para um serviço externo e pode cobrir a tela com um bloqueio "403".
