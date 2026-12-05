# contact

## Visão geral

Rota `/contact`. Mostra o título "Contato" e o formulário de contato dentro do `HorizontalLayout`. A página é um componente de servidor sem estado; toda a interação fica no formulário.

## Interface

- `ContactPage` (export default, sem props): renderiza `HorizontalLayout`, o título, um subtítulo e `ContactForm`. [page.tsx:ContactPage]
- A página não exporta `metadata`, então o título da aba vem do `app/layout.tsx` ("Buddy"). [page.tsx]
- `_components`: [README](./_components/README.md). Formulário de contato com validação Zod e envio ainda não implementado.

## Invariantes

- Nenhum.

## Efeitos colaterais

- Nenhum. O formulário também não chama API (ver [README](./_components/README.md)). [_components/contact-form.tsx:handleContact]

## Verificação

- Esta pasta não tem testes. Para conferir uma mudança: `pnpm lint` e `pnpm validate:architecture`.
- Quando houver testes: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/contact`.
