# public

## Visão geral

Arquivos servidos como estáticos na raiz do site pelo Next.js. Hoje a pasta só tem este `README.md` e a subpasta `scripts`, que é o único código. Não há imagens aqui: os ícones do site ficam em `app/favicon.ico` e `app/apple-icon.png`, e as imagens dos componentes em `app/_assets/`.

## Subpastas e fronteiras

- `scripts`: [README](./scripts/README.md). Guarda `tracker-collector.js`, hoje desligado: desde o PR 8, nenhuma página carrega o arquivo. Ele foi desligado por preocupações com a LGPD e porque precisamos entender melhor o que o serviço faz e se ele é necessário. Ele manda o IP e a localização de quem visita para `ipinfo.io`, `ipwho.is` e `tracker.propresto.app`, e o site não tem página de privacidade. Quando carregado, ele envia cada carregamento completo de página (não as navegações pelo `next/link`) para um serviço externo e pode cobrir a tela com um bloqueio "403".
