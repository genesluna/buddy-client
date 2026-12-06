# _components

## Visão geral

Conteúdo da tela "Crie uma nova senha". Lê o token da URL e envia a nova senha. Sem token, mostra "Link inválido".

## Interface

- `ResetPasswordContent` (export default): componente cliente sem props, usado por `reset-password/page.tsx`. `[reset-password-content.tsx:ResetPasswordContent]`
- `ResetPasswordForm` (não exportado): formulário que recebe o `token` já conferido. Mostra a regra da senha embaixo do título ("A senha precisa ter de 6 a 16 caracteres, com letra maiúscula, letra minúscula, número e símbolo."), que a mensagem do `400` cita. `[reset-password-content.tsx:ResetPasswordForm]`
- `toApiError`, `API_ERROR_MESSAGES` e o tipo `ApiError` (`'expired' | 'rejected' | 'tooMany' | 'generic'`), não exportados: traduzem o erro da API na mensagem do formulário. `[reset-password-content.tsx:toApiError]`

## Invariantes

- O token vem só do parâmetro `token` da URL, sem espaços nas pontas, e é enviado assim, já sem os espaços. Sem token, ou com token vazio ou só de espaços, a tela mostra "Link inválido" e um link para `/auth/forgot-password`, sem formulário: a API recusaria o token em branco com `400`. `[reset-password-content.tsx:ResetPasswordContent]`
- O corpo enviado é `{ token, newPassword }`; a confirmação da senha fica só na tela. `[reset-password-content.tsx:handleSave]`
- O botão "Salvar nova senha" só habilita com o formulário válido e sem envio em andamento. A validação roda em `onBlur`, só pelo Zod (o `form` tem `noValidate`). Durante o envio, os campos ficam desligados: o primeiro envio gasta o token, e um segundo voltaria `404`. Depois do sucesso, eles continuam desligados até a troca de página, que no App Router não é imediata. Sair de "Nova senha" confere de novo a confirmação, se ela já foi tocada, para o aviso "As senhas devem ser iguais" não ficar velho. `[reset-password-content.tsx:ResetPasswordForm]`
- Erro da API por status, no formulário: 404 vira "Este link venceu ou já foi usado." com o link "Pedir novo link" para `/auth/forgot-password`; 400 vira "A API recusou a senha. Confira as regras acima."; 429 vira "Muitas tentativas. Aguarde antes de tentar novamente."; qualquer outro erro vira "Não foi possível salvar a nova senha. Tente novamente.". Digitar em qualquer campo apaga a mensagem. `[reset-password-content.tsx:toApiError]`

## Efeitos colaterais

- Envia `{ token, newPassword }` pela mutation de `useResetPassword`, que faz `POST /accounts/password/reset`. `[reset-password-content.tsx:handleSave]`
- No sucesso, mostra o toast "Senha alterada. Entre com a nova senha." (id fixo `reset-password`) e troca a página por `/auth/login` com `router.replace`, para o Voltar do navegador não abrir de novo o link já gasto. `[reset-password-content.tsx:ResetPasswordForm]`
- O formulário não tem botão próprio de voltar: a seta do `HorizontalLayout` faz isso (decisão do dono). `[reset-password-content.tsx:ResetPasswordForm]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/reset-password/_components` (testes em `reset-password-content.test.tsx`).
