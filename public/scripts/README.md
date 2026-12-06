# scripts

## Visão geral

Scripts servidos como arquivos estáticos em `/scripts/...`, sem passar pelo bundler. Hoje só há `tracker-collector.js`, escrito pelo desenvolvedor do back-end. **O script está desligado desde o PR 8: nenhuma página carrega o arquivo.** Ele foi desligado por preocupações com a LGPD (ele manda o IP e a localização de quem visita para `ipinfo.io`, `ipwho.is` e `tracker.propresto.app`, e o site não tem página de privacidade) e porque precisamos entender melhor o que o serviço faz e se ele é necessário. O arquivo fica no repositório até essa conversa com o desenvolvedor do back-end. O resto deste README descreve o que o script faz quando é carregado.

O script registra cada carregamento completo de página num serviço externo. As navegações feitas pelo `next/link` não recarregam o layout raiz, então não são registradas, e o `uri` enviado é só o da página de entrada. Ele também pode cobrir a tela inteira com um aviso "403 Acesso Negado". Ele roda no navegador do visitante e fala direto com terceiros, fora do proxy `/backend`.

## Interface

- `tracker-collector.js` não exporta nada. É uma função `async` autoexecutável que roda uma vez a cada carregamento completo de página. [tracker-collector.js:(async function ())]
- Nenhum código carrega o arquivo hoje. Até o PR 8, o `app/layout.tsx` carregava com `<Script id="tracker-collector" src="/scripts/tracker-collector.js" strategy="afterInteractive" />` em produção.

## Invariantes

- A checagem de bloqueio vem antes de qualquer chamada de rede. Se `localStorage["is_ip_banned"]` existe e `expiry` ainda não passou, o script mostra o bloqueio e para, sem consultar IP nem enviar log. [tracker-collector.js:BANNED_KEY]
- O bloqueio dura `BAN_TTL_MS` (30 minutos) a partir do 403. Depois disso a chave é apagada no próximo carregamento e o script tenta de novo. Um valor que não é JSON válido também é apagado. [tracker-collector.js:BAN_TTL_MS]
- O resultado da consulta de IP fica em cache por `CACHE_TTL_MS` (5 minutos) no `sessionStorage`. Com cache válido, as APIs de IP não são chamadas. [tracker-collector.js:CACHE_TTL_MS]
- As duas APIs de IP rodam em paralelo com `Promise.any`; vale a primeira que responde `ok` com um `ip`. Se as duas falham, `ip`, `city`, `region`, `country` e `isp` viram `"N/A"`, `src` vira `"Falha em todas as fontes"` e o log é enviado mesmo assim. [tracker-collector.js:fetchIP]
- Só a resposta 403 do `POST` muda o comportamento. Qualquer outro status é ignorado. Nenhum `fetch` tem timeout, nova tentativa ou opção `credentials`. [tracker-collector.js:response.status]
- O cache só é gravado depois de uma consulta bem-sucedida; o resultado `"N/A"` nunca vai para o cache. [tracker-collector.js:CACHE_KEY]
- O campo `uri` leva só `window.location.pathname`, sem query string. [tracker-collector.js:browserData]
- `public/scripts/**` está fora do ESLint e o `pnpm validate:architecture` só varre `app/`, então nenhuma verificação automática olha este arquivo. [eslint.config.mjs:ignores] [scripts/validate-architecture.ts:APP_DIR]

## Efeitos colaterais

- `GET https://ipinfo.io/json` e `GET https://ipwho.is/`, com `Accept: application/json`, quando não há cache válido. [tracker-collector.js:apiEndpoints]
- `POST https://tracker.propresto.app/log-visit` com JSON contendo `ip`, `city`, `region`, `country`, `isp`, `src`, `uri`, `host`, `hostname`, `agent` (user agent), `lang`, `res` (resolução da tela), `ts` (data ISO) e `tz` (fuso). Roda em todo carregamento completo de página sem bloqueio ativo. [tracker-collector.js:finalReport]
- `sessionStorage["session_location_cache"]`: grava `{ data, expiry }` após uma consulta de IP bem-sucedida e apaga quando expira ou não é JSON válido. [tracker-collector.js:CACHE_KEY]
- `localStorage["is_ip_banned"]`: grava `{ status: true, expiry }` quando o `POST` responde 403, e apaga quando expira ou não é JSON válido. [tracker-collector.js:BANNED_KEY]
- Bloqueio de tela inteira: acrescenta ao `document.body` uma `div` com `role="dialog"`, `position:fixed;inset:0`, `z-index:2147483647` e o texto "403 / Acesso Negado / O seu acesso a este recurso foi temporariamente bloqueado.". Acontece em dois casos: ao carregar com bloqueio ativo, e logo após um 403 do `POST`. No segundo caso também põe `aria-modal="true"` na `div` e `overflow: hidden` no `<html>`. Não há como fechar o aviso. [tracker-collector.js:blocker]
- Console: `console.log` com prefixo `[Tracker]` no uso do cache, no cache expirado, na consulta às APIs e no bloqueio expirado. Um carregamento com bloqueio ativo não escreve nada, e um valor de cache ou de bloqueio que não é JSON válido é apagado em silêncio. Há `console.error` quando as duas APIs de IP falham e `console.warn` no 403 e em erro de rede do `POST`. [tracker-collector.js:console]

## Verificação

- Este arquivo não tem testes e está fora do ESLint e do `pnpm validate:architecture`. Como nenhuma página carrega o script, nenhum ambiente do app o executa hoje. Para conferir que ele continua desligado: o HTML das páginas não tem `tracker-collector`.
- Comandos do projeto, que não cobrem este arquivo: `pnpm lint`, `pnpm validate:architecture` e `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test`.
