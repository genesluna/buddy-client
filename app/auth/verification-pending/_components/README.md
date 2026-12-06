# _components

## Visão geral

Conteúdo da tela "Confirme seu email". Explica que o link foi enviado e oferece um formulário para reenviar o email de verificação.

## Interface

- `VerificationPendingContent` (export default): componente cliente sem props, usado por `verification-pending/page.tsx`. `[verification-pending-content.tsx:VerificationPendingContent]`

## Invariantes

- O campo de email começa com o parâmetro `email` da URL, ou vazio se ele não vier. `[verification-pending-content.tsx:VerificationPendingContent]`
- Usa `useSearchParams`, então precisa ficar dentro de um `Suspense` (a página faz isso). `[verification-pending-content.tsx:VerificationPendingContent]`
- O botão "Enviar novo link" só habilita com o formulário válido e sem envio em andamento. A validação roda em `onBlur`, só pelo Zod (o `form` tem `noValidate`). Durante o envio, o campo fica desligado. A mensagem de erro da API só some no próximo envio. `[verification-pending-content.tsx:VerificationPendingContent]`
- A mensagem de sucesso não diz se o email tem cadastro ("Se este email tiver cadastro, enviamos um novo link de verificação."). `[verification-pending-content.tsx:VerificationPendingContent]`
- Erro da API por status: 404 vira "Email não encontrado. Verifique se digitou corretamente.", 429 vira "Muitas tentativas. Aguarde antes de tentar novamente.", qualquer outro erro vira "Erro ao reenviar email. Tente novamente.". `[verification-pending-content.tsx:VerificationPendingContent]`
- O toast de sucesso usa o id fixo `resend-verification`, então cliques repetidos trocam o mesmo toast em vez de empilhar. `[verification-pending-content.tsx:VerificationPendingContent]`

## Efeitos colaterais

- Envia `{ email }` pela mutation de `useResendVerification`, que faz `POST /accounts/verifications/request`. `[verification-pending-content.tsx:handleResend]`
- No sucesso, mostra um toast com `toast.success` do `sonner`. `[verification-pending-content.tsx:VerificationPendingContent]`
- "Ir para o login" navega para `/auth/login`. `[verification-pending-content.tsx:VerificationPendingContent]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/verification-pending/_components` (testes em `verification-pending-content.test.tsx`).
