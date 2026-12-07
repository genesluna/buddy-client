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
- Erro da API: 400 e 404 viram "Link inválido ou expirado."; 429 vira "Muitas tentativas. Aguarde antes de tentar novamente."; qualquer outro vira "Não foi possível verificar o email.". O botão "Tentar novamente" só aparece no erro genérico sem resposta da API (rede, tempo esgotado ou um erro que não é do axios): a API gasta o token antes de qualquer outra etapa, então uma nova tentativa depois de uma resposta (5xx, 403) receberia 404. `[verify-email-content.tsx:VerifyEmailContent]`
- "Tentar novamente" volta para `'loading'` e confirma de novo com o mesmo token. Com ele na tela, "Ir para login" vira `outline`. `[verify-email-content.tsx:handleRetry]`
- Usa `useSearchParams`, então precisa ficar dentro de um `Suspense` (a página faz isso). `[verify-email-content.tsx:VerifyEmailContent]`

## Efeitos colaterais

- Ao montar com token válido, e a cada "Tentar novamente", envia `{ token }` pela mutation de `useConfirmEmail`, que faz `POST /accounts/verifications/confirm`. `[verify-email-content.tsx:VerifyEmailContent]`
- Nos estados de sucesso e de erro, o botão "Ir para login" troca a página por `/auth/login` com `router.replace`: a verificação sai do histórico, e a seta de voltar da página seguinte não reabre o link já usado. `[verify-email-content.tsx:VerifyEmailContent]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/verify-email/_components` (testes em `verify-email-content.test.tsx`).
