# _components

## Visão geral

Formulário de cadastro de conta. Valida com `registerSchema`, envia pela mutation `useRegister` e, no sucesso, leva para a tela de verificação pendente.

## Interface

- `RegisterForm` (export default): formulário sem props, usado por `register/page.tsx`. `[register-form.tsx:RegisterForm]`

## Invariantes

- O botão "Criar conta" só habilita com o formulário válido e sem envio em andamento (`disabled={!isValid || isPending}`). Durante o envio, os campos, a caixa dos termos e "Já tenho uma conta" também ficam desligados. `[register-form.tsx:RegisterForm]`
- A validação roda em `onBlur`, com `criteriaMode: 'all'`, e o `<form>` tem `noValidate` para o Zod ser a única validação na tela. `[register-form.tsx:RegisterForm]`
- `termsOfUserConsent` começa `false`. `[register-form.tsx:RegisterForm]`
- `confirmPassword` não vai para a API: `handleRegister` envia só `email`, `phoneNumber`, `password` e `termsOfUserConsent`. `[register-form.tsx:handleRegister]`
- O campo de telefone mostra a máscara de `formatPhoneNumber` enquanto a pessoa digita, e `phoneNumber` vai para a API só com os dígitos. `[register-form.tsx:RegisterForm]`
- Erro da API por status: 409 vira "Este email já está cadastrado", 400 vira "Dados inválidos. Verifique os campos.", 429 vira "Muitas tentativas. Aguarde antes de tentar novamente.", qualquer erro fora de 409, 400 e 429 vira "Erro ao criar conta. Tente novamente.". `[register-form.tsx:RegisterForm]`
- Mexer em qualquer campo ou na caixa dos termos apaga a mensagem de erro da API, e um novo envio também. `[register-form.tsx:clearApiError]`

## Efeitos colaterais

- Envia o cadastro pela mutation de `useRegister`, que faz `POST /accounts/register`. `[register-form.tsx:handleRegister]`
- No sucesso, navega para `/auth/verification-pending?email=<email>`, com o email passado por `encodeURIComponent`. `[register-form.tsx:RegisterForm]`
- "Já tenho uma conta" navega para `/auth/login`. `[register-form.tsx:RegisterForm]`
- Os links "Termos de Uso" (`/terms-of-service`) e "Política de Privacidade" (`/privacy-policy`) abrem em nova aba, com `prefetch={false}`. Nenhuma das duas rotas existe em `app/` hoje. `[register-form.tsx:RegisterForm]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/register/_components` (testes em `register-form.test.tsx`).
