# _components

## Visão geral

Formulário da tela de login. Valida email e senha no cliente, envia pela mutation `useLogin` e traduz o erro da API em mensagem para o usuário.

## Interface

- `LoginForm` (export default): formulário usado por `login/page.tsx`, com a prop `redirectTo` (padrão `/`). `[login-form.tsx:LoginForm]`
- `loginSchema` (não exportado): `email` sem espaços nas pontas, em minúsculas e válido, e `password` de 6 a 16 caracteres, como o cadastro e o `AuthRequest` da API. `[login-form.tsx:loginSchema]`

## Invariantes

- O botão "Entrar" só habilita com o formulário válido e sem envio em andamento (`disabled={!isValid || isPending}`). `[login-form.tsx:LoginForm]`
- Durante o envio (`isPending`), os dois campos e os botões "Esqueci a senha" e "Criar conta" também ficam desabilitados. `[login-form.tsx:LoginForm]`
- A validação roda em `onBlur`, com `criteriaMode: 'all'`, só pelo Zod (o `form` tem `noValidate`). `[login-form.tsx:LoginForm]`
- O campo de email tem `autoCapitalize='none'`, `autoCorrect='off'` e `spellCheck={false}`: o celular não põe maiúscula no começo. `[login-form.tsx:LoginForm]`
- Erro da API por status: 401 vira "Email ou senha inválidos", 403 vira "Esta conta não está ativa.", 429 vira "Muitas tentativas. Aguarde antes de tentar novamente.", qualquer outro erro, inclusive o `/me` que falha ou volta `null` depois do login, vira "Erro ao fazer login. Tente novamente.", sem navegar. `[login-form.tsx:LoginForm]`
- Digitar em qualquer campo apaga a mensagem de erro da API. `[login-form.tsx:clearApiError]`

## Efeitos colaterais

- Envia as credenciais pela mutation de `useLogin`, que faz `POST /auth/login`. `[login-form.tsx:handleLogin]`
- No sucesso (login e `/me` com dados), troca a página com `router.replace`, e o login sai do histórico. A conta com email confirmado e sem perfil (`choosesProfileAfterLogin`) vai para `withRedirect('/auth/choose-profile', redirectTo)`, que leva o alvo codificado em `?redirect=`; qualquer outra conta vai para `redirectTo`. `[login-form.tsx:LoginForm]`
- "Esqueci a senha" navega para `/auth/forgot-password` e "Criar conta" para `/auth/register`. `[login-form.tsx:LoginForm]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/login/_components` (testes em `login-form.test.tsx`).
