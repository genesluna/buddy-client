# _components

## Visão geral

Conteúdo da tela de confirmação de email. Lê o token da URL, confirma na API uma vez e mostra carregando, sucesso ou erro.

## Interface

- `VerifyEmailContent` (export default): componente cliente sem props, usado por `verify-email/page.tsx`. `[verify-email-content.tsx:VerifyEmailContent]`
- `isValidTokenFormat` (não exportado): token não vazio, com até `MAX_TOKEN_LENGTH` (512) caracteres e casando com `TOKEN_PATTERN` (`/^[a-zA-Z0-9_.-]+$/`). `[verify-email-content.tsx:isValidTokenFormat]`

## Invariantes

- O token vem do parâmetro `token` da URL. Sem token, a tela mostra "Token de verificação não encontrado." e não chama a API. `[verify-email-content.tsx:VerifyEmailContent]`
- Token fora do formato mostra "Formato de token inválido." e não chama a API. `[verify-email-content.tsx:isValidTokenFormat]`
- A confirmação roda no máximo uma vez por montagem: `hasAttemptedRef` vira `true` antes do `confirmEmail`, e o efeito sai cedo se já tentou. `[verify-email-content.tsx:VerifyEmailContent]`
- O estado é um de `'loading' | 'success' | 'error'` e começa em `'loading'`. Títulos: "Verificando seu email..." (com um `role='status'`), "Email verificado!" e "Erro na verificação" (com a mensagem embaixo). `[verify-email-content.tsx:VerificationStatus]`
- Erro da API: 400 vira "Token inválido ou expirado.", 404 vira "Verificação não encontrada.", qualquer outro vira "Erro ao verificar email. Tente novamente.". `[verify-email-content.tsx:VerifyEmailContent]`
- Usa `useSearchParams`, então precisa ficar dentro de um `Suspense` (a página faz isso). `[verify-email-content.tsx:VerifyEmailContent]`

## Efeitos colaterais

- Ao montar com token válido, envia `{ token }` pela mutation de `useConfirmEmail`, que faz `POST /accounts/verifications/confirm`. `[verify-email-content.tsx:VerifyEmailContent]`
- Nos estados de sucesso e de erro, o botão "Ir para login" navega para `/auth/login`. `[verify-email-content.tsx:VerifyEmailContent]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/verify-email/_components` (testes em `verify-email-content.test.tsx`).
