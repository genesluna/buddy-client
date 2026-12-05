# _components

## Visão geral

Formulário da página de contato. É um componente de cliente com três campos (nome, email, mensagem) validados por Zod. O envio ainda não está ligado a nada: nenhuma chamada de API sai daqui.

## Interface

- `ContactForm` (export default, sem props): renderiza o `<form>` com os campos `name`, `email` e `message` e o botão "Enviar mensagem". [contact-form.tsx:ContactForm]
- O formulário usa `useForm` com `mode: 'all'`, `criteriaMode: 'all'` e `zodResolver(contactSchema)`. [contact-form.tsx:useForm]
- O envio chama `handleSubmit(handleContact)`. `handleContact` tem o corpo vazio, só com um `TODO`. [contact-form.tsx:handleContact]
- `contactSchema` e o tipo `ContactData` não são exportados. [contact-form.tsx:contactSchema]
- Usa `Button`, `Field`, `FieldError`, `InputGroup`, `InputGroupAddon`, `InputGroupInput` e `Textarea` de `app/_components/ui`. [contact-form.tsx:import]

## Invariantes

- `name` tem no mínimo 4 caracteres, `email` precisa ser um email válido, `message` tem no mínimo 10 caracteres. Os três são obrigatórios e não passam por `.trim()`, então espaços contam no tamanho. [contact-form.tsx:contactSchema]
- O botão fica desabilitado enquanto o formulário não é válido (`disabled={!isValid}`). Com `mode: 'all'`, a validação roda a cada mudança e ao sair do campo. [contact-form.tsx:Button]
- Cada campo marca `aria-invalid` quando tem erro, e `FieldError` mostra a mensagem do Zod. [contact-form.tsx:aria-invalid]

## Efeitos colaterais

- Nenhum. `handleContact` não faz chamada de rede, não grava estado e não mostra toast. [contact-form.tsx:handleContact]

## Verificação

- Esta pasta não tem testes. Para conferir uma mudança: `pnpm lint` e `pnpm validate:architecture`.
- Quando houver testes: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/contact/_components`.
