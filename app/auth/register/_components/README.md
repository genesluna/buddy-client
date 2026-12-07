# _components

## Visão geral

Formulário de cadastro de conta e o modal dos termos de uso. O formulário valida com `registerSchema`, envia pela mutation `useRegister` e, no sucesso, leva para a tela de verificação pendente.

## Interface

- `RegisterForm` (export default): formulário sem props, usado por `register/page.tsx`. `[register-form.tsx:RegisterForm]`
- `TermsDialog` (export default): o botão "Termos de Uso" e o modal que ele abre, sem props. Usado no texto ao lado da caixa dos termos. `[terms-dialog.tsx:TermsDialog]`

## Invariantes

- O botão "Criar conta" só habilita com o formulário válido e sem envio em andamento (`disabled={!isValid || isPending}`). Durante o envio, os campos, a caixa dos termos e "Já tenho uma conta" também ficam desligados; o botão "Termos de Uso" e o link "Política de Privacidade" continuam ativos. `[register-form.tsx:RegisterForm]`
- A validação roda em `onBlur`, com `criteriaMode: 'all'`, e o `<form>` tem `noValidate` para o Zod ser a única validação na tela. `[register-form.tsx:RegisterForm]`
- `termsOfUserConsent` começa `false`. `[register-form.tsx:RegisterForm]`
- `confirmPassword` não vai para a API: `handleRegister` envia só `email`, `phoneNumber`, `password` e `termsOfUserConsent`. `[register-form.tsx:handleRegister]`
- O campo de telefone mostra a máscara de `formatPhoneNumber` enquanto a pessoa digita, e `phoneNumber` vai para a API só com os dígitos. `[register-form.tsx:RegisterForm]`
- Erro da API: 400 com algum item de `errors` com `field: "email"` (`hasApiFieldError` de `app/_lib/api`) mostra "Email já em uso." embaixo do campo de email, pelo `setError` do formulário (`FieldError` e `aria-invalid` no campo). Os outros erros vão para o parágrafo acima dos botões: outro 400 (inclusive sem corpo ou com corpo em outro formato) vira "Dados inválidos. Verifique os campos."; 429 vira "Muitas tentativas. Aguarde antes de tentar novamente."; qualquer outro erro vira "Erro ao criar conta. Tente novamente.". `[register-form.tsx:RegisterForm]`
- O modal dos termos só busca o texto quando abre (`enabled: open`) e não repete a busca sozinho quando ela falha (`retry: false`): mostra "Não foi possível carregar os termos de uso." com "Tentar novamente". Quando a última busca falhou, mostra o erro mesmo que o cache tenha termos de uma busca anterior, para nunca mostrar como atual uma versão que a API não devolve mais. Sem texto e sem erro (inclusive com a busca parada por falta de internet), ou durante a nova busca depois do erro, mostra o `Spinner`. O erro encolhe e rola dentro do modal, para o "Fechar" nunca cobrir o "Tentar novamente" em telas baixas. O carregando só encolhe, sem rolagem. No topo, o modal mostra "Versão <versionTag>" quando há termos na tela, senão "Leia os termos antes de criar a conta.". O texto aparece como texto puro, com as quebras de linha (`whitespace-pre-wrap`), numa área com rolagem que recebe foco pelo teclado. `[terms-dialog.tsx:TermsDialog]`
- O botão "Termos de Uso" fica fora do `<label>` da caixa dos termos (um `<label>` não pode conter outro controle) e é `type='button'`: clicar nele abre o modal sem marcar a caixa e sem enviar o formulário. Só "Li e aceito os" marca a caixa ao clicar. Apertar o mouse em qualquer parte do parágrafo ("Li e aceito os", "Termos de Uso" ou "Política de Privacidade") não tira o foco da caixa (`preventDefault` no `mousedown` do parágrafo): a perda de foco mostraria o erro dos termos, o formulário centralizado subiria e o clique cairia fora do texto. A caixa tira o nome do parágrafo inteiro (`aria-labelledby='terms-text'`): "Li e aceito os Termos de Uso e a Política de Privacidade". O modal tem um só botão "Fechar"; Esc também fecha, e o foco volta para o botão. `[terms-dialog.tsx:TermsDialog]`
- Mexer em qualquer campo ou na caixa dos termos apaga a mensagem de erro da API do parágrafo, e um novo envio também. Digitar no campo de email apaga o "Email já em uso." embaixo dele. `[register-form.tsx:clearApiError]`

## Efeitos colaterais

- Envia o cadastro pela mutation de `useRegister`, que faz `POST /accounts/register`. `[register-form.tsx:handleRegister]`
- No sucesso, navega para `/auth/verification-pending?email=<email>`, com o email passado por `encodeURIComponent`. `[register-form.tsx:RegisterForm]`
- "Já tenho uma conta" navega para `/auth/login`. `[register-form.tsx:RegisterForm]`
- Abrir o modal dos termos faz `GET /terms/active` por `termsQueries.active()` (chave `['terms', 'active']`), a não ser que uma busca boa tenha menos de 60 s (o `staleTime` padrão do app): aí usa o cache. `[terms-dialog.tsx:TermsDialog]`
- O link "Política de Privacidade" (`/privacy-policy`) abre em nova aba, com `prefetch={false}`. A rota não existe em `app/` hoje. `[register-form.tsx:RegisterForm]`

## Verificação

- `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/auth/register/_components` (testes em `register-form.test.tsx` e `terms-dialog.test.tsx`).
