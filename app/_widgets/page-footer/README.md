# page-footer

## Visão geral

Rodapé das páginas do `VerticalLayout`: logo horizontal com link para `/`, ícones de redes sociais e o aviso de direitos.

## Interface

- `PageFooter`, exportado por nome no `index.ts` `[index.ts:PageFooter]`. Sem props `[page-footer.tsx:PageFooter]`.
- `SocialIcons` é interno: só o `page-footer.tsx` o usa, e o `index.ts` não o exporta `[social-icons.tsx:SocialIcons]`.

## Invariantes

Nenhum.

## Efeitos colaterais

- Nenhum.

## Verificação

Teste em `page-footer.test.tsx` (o logo carrega sem pré-carga, com `loading="lazy"`, e o ano atual no aviso de direitos).

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_widgets/page-footer`
- Rodar: `pnpm lint`
- Rodar: `pnpm validate:architecture`
