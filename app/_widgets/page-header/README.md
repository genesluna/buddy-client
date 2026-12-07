# page-header

## Visão geral

Cabeçalho das páginas do `VerticalLayout`: logo redondo com link para `/`, a navegação e a conta. Em telas a partir de `lg` aparece o `MainNav`; abaixo disso, o `HamburgerNav`. Sem login, a conta é o link "Login". Com login, no desktop, é o menu "Minha conta", com "Escolher tipo de perfil" (quando cabe) e "Sair"; no `HamburgerNav`, esses dois itens entram direto na lista, no lugar do "Login".

## Interface

- `PageHeader`, exportado por nome no `index.ts` `[index.ts:PageHeader]`. Sem props `[page-header.tsx:PageHeader]`.
- `MainNav({ navLinks, ...props })` `[main-nav.tsx:MainNav]` e `HamburgerNav({ menuLinks, ...props })` `[hamburger-nav.tsx:HamburgerNav]` são internos. Os dois recebem os links das páginas (`{ name: string; href: string }[]`), mostram a conta depois deles e repassam o resto das props ao elemento raiz (`nav` e `div`).
- `AccountMenu({ canChooseProfile })`: o menu da conta do desktop, um `DropdownMenu` `[account-menu.tsx:AccountMenu]`. Interno.
- `useSignOut()`: devolve `{ signOut, isSigningOut }`. Junta o `useLogout({ redirectTo: '/' })`, a trava contra um segundo sair e o aviso de falha. Usado pelo `AccountMenu` e pelo `HamburgerNav` `[use-sign-out.ts:useSignOut]`. `SIGN_OUT_FAILED`: o texto do toast, exportado para os testes `[use-sign-out.ts:SIGN_OUT_FAILED]`. Internos.
- `resolveHeaderAccount(session)`: devolve um `HeaderAccount` `[header-account.ts:HeaderAccount]`: `{ kind: 'pending' }`, `{ kind: 'anonymous' }` ou `{ kind: 'account', canChooseProfile }` `[header-account.ts:resolveHeaderAccount]`. `currentPath()`: caminho e `?...` da página atual, lidos de `window.location` `[header-account.ts:currentPath]`. Internos.

## Invariantes

- Os links das páginas ficam fixos no `PageHeader`: `home` (`/`), `sobre` (`/about`) e `contato` (`/contact`) `[page-header.tsx:PageHeader]`. O mesmo array vai para as duas navegações. O "Login" (`/auth/login`) não está no array: as navegações o mostram no lugar da conta.
- A conta vem do `useSession`: a do `/me` e, enquanto ela não chega ou quando o `/me` falha por rede ou servidor, a da cópia (`provisionalAccount`). Sessão `anonymous` mostra "Login", mesmo com cópia `[header-account.ts:resolveHeaderAccount]`.
- Sessão `unknown` sem conta e sem cópia (`pending`: o HTML do servidor e a hidratação) mostra, no `MainNav`, o "Login" com `invisible` e `aria-hidden`: o espaço fica reservado, e o primeiro render do navegador é igual ao HTML `[main-nav.tsx:MainNav]`. No `HamburgerNav`, `pending` mostra "Login".
- "Escolher tipo de perfil" aparece só com `canChooseProfile(account)` da entidade `auth`, a mesma regra da página `/auth/choose-profile`. Ele vai para `/auth/choose-profile?redirect=<caminho e ?... atuais>`, lido no clique `[account-menu.tsx:AccountMenu]` `[hamburger-nav.tsx:HamburgerNav]`.
- O botão do menu mostra o texto fixo "Minha conta" para toda conta, sem nome de perfil. Ele e o "Login" têm a mesma largura fixa (`w-48`): o HTML do servidor reserva o lugar do "Login", e a troca pelo "Minha conta" depois da hidratação não mexe nos links. Mudar a largura de um sem a do outro faz os links pularem a cada carga `[account-menu.tsx:AccountMenu]` `[main-nav.tsx:MainNav]`.
- Os textos da conta ("Login", "Minha conta", "Escolher tipo de perfil", "Sair") não usam `capitalize`; os links das páginas usam.
- Enquanto um sair está em andamento em qualquer lugar do app (`useIsMutating` com `AUTH_MUTATION_KEYS.logout`), o botão do menu fica com `aria-disabled` (continua focável, para o foco não cair no `body` quando o Radix o devolve ao botão) e não abre, e o "Sair" do celular fica `disabled`; os dois mostram o `Spinner`. O botão do `HamburgerNav` também troca o ícone pelo `Spinner`, porque o menu fecha ao tocar em "Sair", e o "Escolher tipo de perfil" do celular some até o sair terminar. Vale também depois de montar o cabeçalho de novo numa troca de página `[account-menu.tsx:AccountMenu]` `[hamburger-nav.tsx:HamburgerNav]`.
- Quando o logout falha sem que a API diga que a sessão já tinha acabado (qualquer erro menos 401: sem resposta, 5xx, 429, 403 do CORS e os outros; só o 401 diz que a sessão já tinha acabado), a sessão local acaba do mesmo jeito e aparece o toast de erro "Não foi possível encerrar a sessão no servidor. Entre e saia de novo mais tarde.", com `id` fixo: os cookies podem continuar válidos no navegador `[use-sign-out.ts:useSignOut]`.
- Um sair só começa se nenhum outro está em andamento (`queryClient.isMutating` com a chave do logout, lido na hora do clique). O item "Sair" do desktop continua na tela durante a animação de fechar do Radix, e um segundo clique não manda outro logout `[use-sign-out.ts:useSignOut]`.
- O link ativo é sublinhado só quando `usePathname()` é igual ao `href` `[main-nav.tsx:MainNav]` `[hamburger-nav.tsx:HamburgerNav]`. Subrotas não contam: em `/about/equipe`, o link `sobre` não fica sublinhado. No botão branco do "Login", o sublinhado fica no texto e usa a cor dele (`border-current`); o link é a pílula inteira, então todo o botão é clicável.
- Tocar em qualquer link ou item do `HamburgerNav`, inclusive o da página atual, fecha o menu `[hamburger-nav.tsx:HamburgerNav]`.
- `MainNav`, `HamburgerNav` e `AccountMenu` têm `'use client'` e precisam do `QueryClientProvider` (o `app/layout.tsx` já o põe). `PageHeader` não tem `'use client'` `[page-header.tsx:PageHeader]`.

## Efeitos colaterais

- Estado local: `HamburgerNav` guarda `isOpen` com `useState` `[hamburger-nav.tsx:HamburgerNav]`; `AccountMenu` guarda `open` e não abre com um sair em andamento (`open && !isLoggingOut`) `[account-menu.tsx:AccountMenu]`.
- Rede: com a cópia da sessão, toda carga de página com cabeçalho faz o `GET /auth/me` pelo `useSession` (e um `POST /auth/refresh`, se o cookie de acesso venceu). Para a conta sem email confirmado, o `/me` roda de novo ao voltar à janela. "Sair" faz o `POST /auth/logout` pelo `useLogout`, dentro do `useSignOut` `[use-sign-out.ts:useSignOut]` `[account-menu.tsx:AccountMenu]` `[hamburger-nav.tsx:HamburgerNav]`. O `useSession` roda no `MainNav` e no `HamburgerNav` `[main-nav.tsx:MainNav]`.
- Toast de erro quando o logout falha sem resposta da API sobre a sessão `[use-sign-out.ts:useSignOut]`.
- Navegação: "Sair" leva para `/` no fim do logout, com sucesso ou erro `[use-sign-out.ts:useSignOut]`; "Escolher tipo de perfil" faz `router.push` `[account-menu.tsx:AccountMenu]` `[hamburger-nav.tsx:HamburgerNav]`.

## Verificação

- Testes em `main-nav.test.tsx`, `hamburger-nav.test.tsx`, `account-menu.test.tsx` (inclui o `useSignOut`) e `header-account.test.ts`. O teste do `VerticalLayout` simula o `PageHeader`.
- Rodar: `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test app/_widgets/page-header`
- Rodar: `pnpm lint`
- Rodar: `pnpm validate:architecture`
