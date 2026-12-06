# _components

## Visão geral

Conteúdo da tela "Esqueceu a senha?". Pede o email da conta e, depois do envio, troca o formulário por uma confirmação.

## Interface

- `ForgotPasswordContent` (export default): componente cliente sem props, usado por `forgot-password/page.tsx`. `[forgot-password-content.tsx:ForgotPasswordContent]`

## Invariantes

- A confirmação ("Confira seu email") não diz se o email tem cadastro, porque a API responde `202` para qualquer email. `[forgot-password-content.tsx:ForgotPasswordContent]`
- O botão "Enviar link" só habilita com o formulário válido e sem envio em andamento. A validação roda em `onBlur`, só pelo Zod (o `form` tem `noValidate`). Durante o envio, o campo fica desligado, então um segundo envio não gasta outra tentativa do limite da API. `[forgot-password-content.tsx:ForgotPasswordContent]`
- Erro da API por status: 429 vira "Muitas tentativas. Aguarde antes de tentar novamente.", qualquer outro erro vira "Não foi possível enviar o link. Tente novamente.". O erro aparece no formulário, e digitar no campo apaga a mensagem. `[forgot-password-content.tsx:ForgotPasswordContent]`

## Efeitos colaterais

- Envia `{ email }` pela mutation de `useForgotPassword`, que faz `POST /accounts/password/forgot`. `[forgot-password-content.tsx:handleRequest]`
- Na confirmação, "Ir para o login" é um link para `/auth/login`. O formulário não tem botão próprio de voltar: a seta do `HorizontalLayout` faz isso (decisão do dono). `[forgot-password-content.tsx:ForgotPasswordContent]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/forgot-password/_components` (testes em `forgot-password-content.test.tsx`).
