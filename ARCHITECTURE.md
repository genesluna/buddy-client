# Guia de Arquitetura do Buddy Client

Este documento serve como guia de arquitetura e convenções para desenvolvedores que contribuem com o projeto Buddy. Siga estas diretrizes para manter a consistência do código.

---

## 1. Visão Geral do Projeto

O **Buddy** é uma aplicação web de adoção de animais de estimação que conecta abrigos e adotantes no Brasil. O objetivo é facilitar o processo de adoção responsável e ajudar mais animais a encontrarem lares amorosos.

### Stack Tecnológica

| Categoria | Tecnologia |
|-----------|------------|
| Framework | Next.js 15 (App Router) com Turbopack |
| UI | React 19 |
| Estilização | Tailwind CSS 4 |
| Linguagem | TypeScript |
| Dados do servidor | TanStack Query (React Query) |
| Estado do cliente | Zustand (instalado, ainda sem store) |
| Componentes base | shadcn/ui (base Radix), em `app/_components/ui/` |
| Toasts | Sonner (o `Toaster` fica em `app/layout.tsx`) |
| Formulários | React Hook Form + Zod |
| Cliente HTTP | Axios |
| Ícones | Phosphor Icons no app; Lucide dentro dos componentes do shadcn |
| Testes | Jest + React Testing Library |

### Variáveis de Ambiente

```env
NEXT_PUBLIC_API_URL=https://buddy.propresto.app/api/v1
```

O navegador nunca chama a API direto. O `next.config.mjs` repassa `/backend/*` para essa URL em todos os ambientes e troca a variável por `/backend` no bundle, porque os cookies de login são `SameSite=Strict`. Por isso, a API só funciona a partir do navegador. Para desenvolver, copie o `.env.example` para `.env.local`. O `pnpm dev:local` usa a API local na porta 8080.

---

## 2. Arquitetura Híbrida FSD

O projeto utiliza uma arquitetura **Feature-Sliced Design (FSD)** adaptada para o Next.js App Router. Isso proporciona separação clara de camadas mantendo as convenções do App Router.

### Estrutura de Diretórios

```
app/
├── _entities/        # Camada 1: Modelos de domínio, operações de dados e estado
│   ├── account/
│   │   ├── index.ts
│   │   ├── model.ts        # AccountRequest, ConfirmEmailRequest, ResendVerificationRequest, ForgotPasswordRequest, ResetPasswordRequest
│   │   └── mutations.ts    # registerAccount, requestEmailVerification, confirmEmailVerification, requestPasswordReset, resetPassword
│   ├── auth/
│   │   ├── index.ts
│   │   ├── model.ts        # AuthRequest, AuthResponse, ProfileResponse, ProfileType, CurrentAccount
│   │   ├── mutations.ts    # login, logout
│   │   ├── queries.ts      # authQueries (me: GET /auth/me), reloadSession
│   │   ├── query-keys.ts   # AUTH_QUERY_KEYS, AUTH_MUTATION_KEYS
│   │   ├── session-copy.ts # cópia do /me no localStorage (buddy_session), nunca token
│   │   ├── use-session.ts  # useSession
│   │   ├── use-logout.ts
│   │   └── profiles.ts     # isShelterOnly, missingProfileTypes, choosesProfileAfterLogin, canChooseProfile
│   ├── pet/
│   │   ├── model.ts        # Pet, PetImage, PetPage, PetInfiniteResponse
│   │   ├── queries.ts      # petQueries (list, detail)
│   │   ├── mutations.ts    # vazio por enquanto
│   │   └── query-keys.ts   # PET_QUERY_KEYS
│   ├── profile/
│   │   ├── model.ts        # ProfileRequest
│   │   └── mutations.ts    # registerProfile (POST /profiles/register)
│   ├── shelter/
│   │   └── model.ts        # Shelter, ShelterFull
│   ├── terms/
│   │   ├── model.ts        # TermsVersion
│   │   ├── queries.ts      # termsQueries (active)
│   │   └── query-keys.ts   # TERMS_QUERY_KEYS
│   └── user/
│       └── model.ts        # User, UserCredentials, UserRegistration
│
├── _widgets/         # Camada 2: Blocos de UI compostos
│   ├── layouts/
│   │   ├── index.ts
│   │   ├── horizontal-layout.tsx   # Layout para páginas de auth
│   │   └── vertical-layout.tsx     # Layout principal (header, content, footer)
│   ├── page-header/
│   │   ├── index.ts
│   │   ├── page-header.tsx
│   │   ├── main-nav.tsx
│   │   ├── hamburger-nav.tsx
│   │   ├── account-menu.tsx
│   │   ├── header-account.ts
│   │   └── use-sign-out.ts
│   └── page-footer/
│       ├── index.ts
│       ├── page-footer.tsx
│       └── social-icons.tsx
│
├── _components/      # Camada 3: Componentes base compartilhados
│   ├── ui/
│   │   ├── button.tsx
│   │   ├── dialog.tsx
│   │   ├── input.tsx, input-group.tsx, textarea.tsx
│   │   ├── checkbox.tsx, select.tsx, field.tsx, label.tsx, separator.tsx
│   │   ├── popover.tsx
│   │   ├── dropdown-menu.tsx
│   │   ├── back-button.tsx
│   │   ├── image-skeleton.tsx
│   │   ├── screen-skeleton.tsx
│   │   ├── retry-error.tsx
│   │   ├── skeleton.tsx
│   │   ├── sonner.tsx
│   │   └── spinner.tsx
│
├── _hooks/           # Hooks customizados compartilhados
│   └── use-scroll-top.ts
│
├── _lib/             # Utilitários puros e providers (sem dependências de entities)
│   ├── api/
│   │   ├── api-errors.ts       # hasApiFieldError(): o erro da API aponta um campo
│   │   └── axios-instance.ts   # Axios configurado com interceptor 401
│   ├── providers/
│   │   └── react-query-provider.tsx
│   ├── error-reporting.ts
│   ├── image-hosts.json        # Hosts das fotos: lidos pelo next.config.mjs e pela isValidImageUrl()
│   ├── safe-redirect.ts        # safeRedirectPath(): destino seguro depois do login
│   │                           # withRedirect(): caminho com ?redirect=
│   └── utils.ts                # cn(), calculateAgeFromBirthDate(), birthDateToHumanReadableAge(),
│                               # buildSearchParamsPath(), isValidImageUrl(), pickPetFilters()
│
├── _types/           # Tipos TypeScript compartilhados
├── _assets/          # Assets estáticos (imagens, SVGs)
├── layout.tsx, page.tsx, not-found.tsx
├── error.tsx         # Erro geral (também há um em auth/ e em pet/)
│
└── [feature]/        # Camada 4: Rotas de features (UI, páginas, orquestração)
    ├── pet/
    │   ├── _components/    # Componentes específicos da feature
    │   ├── _config/        # Configurações da feature
    │   ├── details/        # Página de detalhes do pet
    │   └── adoption/       # Página de adoção (aviso conforme a conta; com _components/ e _config/)
    ├── auth/
    │   ├── login/
    │   │   ├── _components/
    │   │   └── _hooks/
    │   ├── choose-profile/
    │   │   ├── _components/
    │   │   ├── _hooks/
    │   │   └── _config/
    │   ├── register/
    │   │   ├── _components/
    │   │   ├── _hooks/
    │   │   └── _config/
    │   ├── verify-email/
    │   │   ├── _components/
    │   │   └── _hooks/
    │   ├── forgot-password/
    │   │   ├── _components/
    │   │   ├── _hooks/
    │   │   └── _config/
    │   ├── reset-password/
    │   │   ├── _components/
    │   │   ├── _hooks/
    │   │   └── _config/
    │   └── verification-pending/
    │       ├── _components/
    │       ├── _hooks/
    │       └── _config/
    ├── contact/
    │   └── _components/
    └── about/
```

> **Nota**: Pastas prefixadas com underscore (`_`) são privadas e não são tratadas como rotas pelo Next.js.

> **Nota**: A entidade `auth` e cada pasta de `_widgets/` têm um `index.ts`. Importe por ele: `@/app/_entities/auth`, `@/app/_widgets/layouts`. A entidade `account` também tem, mas o código ainda importa os arquivos dela direto.

### Regras de Importação Entre Camadas

As importações devem seguir uma hierarquia unidirecional. Camadas inferiores **não podem** importar de camadas superiores.

```
┌─────────────────────────────────────────────────────────────┐
│                    Feature Routes (Camada 4)                │
│              Pode importar de TODAS as camadas              │
└─────────────────────────────────────────────────────────────┘
                              ▲
┌─────────────────────────────────────────────────────────────┐
│                      _widgets/ (Camada 2)                   │
│  Pode importar: _entities, _components, _hooks, _lib,       │
│  _types, _assets                                            │
└─────────────────────────────────────────────────────────────┘
                              ▲
┌─────────────────────────────────────────────────────────────┐
│     _entities/ (Camada 1)    │    _hooks/ (compartilhados)  │
│     Pode importar: _lib,     │    Pode importar: _lib,      │
│     _types                   │    _types, _entities         │
└─────────────────────────────────────────────────────────────┘
                              ▲
┌─────────────────────────────────────────────────────────────┐
│   _components/    │    _lib/    │    _types/    │  _assets/ │
│   Pode importar:  │   Apenas    │   Apenas      │   Apenas  │
│   _lib, _types,   │   _types    │   (base)      │   (base)  │
│   _assets         │             │               │           │
└─────────────────────────────────────────────────────────────┘
```

> **Nota**: Embora `_hooks` e `_entities` estejam no mesmo nível visual, `_hooks` pode importar de `_entities`, colocando-o efetivamente em uma camada conceitual superior.

> **Nota**: As regras ficam em `scripts/validate-architecture.ts` (`pnpm validate:architecture`) e nas regras `boundaries` do `eslint.config.mjs`. Ao mudar uma regra, mude os dois, este guia e o `CLAUDE.md`.

#### Exemplos de Importações

```typescript
// =====================================================
// ✅ PERMITIDO
// =====================================================

// _entities/ importando de _lib/
// Arquivo: app/_entities/auth/mutations.ts
import api from '@/app/_lib/api/axios-instance';

// _widgets/ importando de _components/
// Arquivo: app/_widgets/layouts/horizontal-layout.tsx
import BackButton from '@/app/_components/ui/back-button';

// Feature routes importando de qualquer camada
// Arquivo: app/auth/login/_hooks/use-login.ts
import { login, AuthRequest, authQueries } from '@/app/_entities/auth';

// Arquivo: app/auth/login/_components/login-form.tsx
import { Button } from '@/app/_components/ui/button';

// Arquivo: app/auth/login/page.tsx
import { HorizontalLayout } from '@/app/_widgets/layouts';

// Feature usando hooks específicos da própria feature
// Arquivo: app/auth/login/_components/login-form.tsx
import { useLogin } from '../_hooks/use-login';


// =====================================================
// ❌ PROIBIDO
// =====================================================

// _lib/ NÃO pode importar de _entities/
// Arquivo: app/_lib/utils.ts
import { Pet } from '@/app/_entities/pet/model'; // ERRO!

// _entities/ NÃO pode importar de _widgets/
// Arquivo: app/_entities/auth/use-session.ts
import { PageHeader } from '@/app/_widgets/page-header'; // ERRO!

// _components/ NÃO pode importar de _entities/
// Arquivo: app/_components/ui/button.tsx
import { useSession } from '@/app/_entities/auth'; // ERRO!

// Uma feature NÃO pode importar de outra feature
// Arquivo: app/pet/_components/pet-list-card.tsx
import { useLogin } from '@/app/auth/login/_hooks/use-login'; // ERRO!
```

---

## 3. Convenções de Nomenclatura

### 3.1 Arquivos

| Tipo | Padrão | Extensão | Exemplo |
|------|--------|----------|---------|
| Componentes | kebab-case | `.tsx` | `login-form.tsx`, `pet-details-card.tsx` |
| Hooks | use-[nome] | `.ts` | `use-login.ts`, `use-session.ts` |
| Modelos | model | `.ts` | `model.ts` |
| Mutations | mutations | `.ts` | `mutations.ts` |
| Queries | queries | `.ts` | `queries.ts` |
| Query Keys | query-keys | `.ts` | `query-keys.ts` |
| Schemas | [nome]-schema | `.ts` | `register-schema.ts` |
| Config/Options | [nome]-options | `.ts` | `filter-options.ts` |
| Barril de exportação | index | `.ts` | `index.ts` |
| Testes | [arquivo].test | `.ts` ou `.tsx` | `login-form.test.tsx` |
| Páginas Next.js | page | `.tsx` | `page.tsx` |
| Layouts Next.js | layout | `.tsx` | `layout.tsx` |

### 3.2 Pastas

| Tipo | Padrão | Exemplo |
|------|--------|---------|
| Features (rotas) | kebab-case | `pet/`, `auth/`, `verify-email/` |
| Sub-features | kebab-case | `login/`, `register/`, `details/` |
| Camadas privadas | _[nome] | `_entities/`, `_components/`, `_widgets/` |
| Subpastas privadas em features | _[nome] | `_components/`, `_hooks/`, `_config/` |
| Entidades | singular, kebab-case | `pet/`, `auth/`, `shelter/` |

### 3.3 Tipos e Interfaces

```typescript
// =====================================================
// Interfaces de domínio: PascalCase
// =====================================================
export interface Pet {
  id: string;
  name: string;
  birthDate: string | null;
  specie: string;
  gender: string;
  // ...
  shelterResponseCompact: Shelter;
}

export interface Shelter {
  nameShelter: string;
  avatar: string | null;
}


// =====================================================
// Interfaces de Request/Response: sufixo Request/Response
// =====================================================
export interface AuthRequest {
  email: string;
  password: string;
}

// Tokens travel in httpOnly cookies; the body only carries the profiles.
export interface AuthResponse {
  profiles: ProfileResponse[];
}

export interface ProfileResponse {
  name: string;
  description: string | null;
  profileType: ProfileType;
}


// =====================================================
// Props de componentes: sufixo Props
// =====================================================
interface PetCardProps {
  pet: Pet;
}

interface PetDetailsCardProps {
  pet: Pet;
}


// =====================================================
// Types: PascalCase
// =====================================================
export type ProfileType = 'USER' | 'SHELTER';


// =====================================================
// Form Data (inferido de Zod): sufixo FormData ou Data
// =====================================================
export type RegisterFormData = z.infer<typeof registerSchema>;

type LoginData = z.infer<typeof loginSchema>; // local, no próprio formulário


// =====================================================
// Interfaces de paginação/resposta de lista
// =====================================================
export interface PetPage {
  size: number;
  totalElements: number;
  totalPages: number;
  number: number;
}

export interface PetInfiniteResponse {
  data: Pet[];
  currentPage: number;
  nextPage: number | null;
}
```

### 3.4 Funções e Constantes

```typescript
// =====================================================
// Componentes de feature: PascalCase, default export
// =====================================================
export default function LoginForm() { ... }
export default function PetDetailsCard({ pet }: PetDetailsCardProps) { ... }


// =====================================================
// Componentes do shadcn em _components/ui: export nomeado
// =====================================================
function Button({ className, variant, size, ...props }: ButtonProps) { ... }
export { Button, buttonVariants };


// =====================================================
// Hooks: camelCase com prefixo 'use', named export
// =====================================================
export function useSession(): Session { ... }
export function useLogin(options?: UseLoginOptions) { ... }


// =====================================================
// Funções de API: camelCase, verbo + substantivo
// =====================================================
export async function login(credentials: AuthRequest): Promise<AuthResponse> { ... }
export async function logout(): Promise<void> { ... }
export async function registerAccount(data: AccountRequest): Promise<void> { ... }


// =====================================================
// Query Keys: UPPER_SNAKE_CASE
// =====================================================
export const PET_QUERY_KEYS = {
  all: ['pets'] as const,
  lists: () => [...PET_QUERY_KEYS.all, 'list'] as const,
  list: (filters: SearchParams, pageLimit: number) =>
    [...PET_QUERY_KEYS.all, 'list', filters, pageLimit] as const,
  details: () => [...PET_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...PET_QUERY_KEYS.all, 'detail', id] as const,
} as const;


// =====================================================
// Opções de query: camelCase com sufixo 'Queries'
// =====================================================
export const petQueries = {
  list: (filters: SearchParams, pageLimit: number) => infiniteQueryOptions({ ... }),
  detail: (id: string) => queryOptions({ ... }),
};


// =====================================================
// Schemas Zod: camelCase com sufixo 'Schema'
// Schema simples fica no próprio formulário; o que tem teste
// próprio vai para _config/.
// =====================================================
export const registerSchema = z.object({ ... }); // _config/register-schema.ts
const loginSchema = z.object({ ... });           // login-form.tsx
const contactSchema = z.object({ ... });         // contact-form.tsx


// =====================================================
// Configurações/Options: camelCase
// =====================================================
export const filterOptions = [
  { label: 'Espécie', name: 'species', options: ['Cão', 'Gato', 'Pássaro', 'Réptil', 'Peixe'] },
  { label: 'Sexo', name: 'gender', options: ['Macho', 'Fêmea'] },
];
```

---

## 4. Padrões de Código

### 4.1 Componentes React

#### Componente Simples

```typescript
// app/pet/_components/pet-list-card.tsx
'use client';

import { CalendarBlank, MapPin } from '@phosphor-icons/react/dist/ssr';
import { birthDateToHumanReadableAge, isValidImageUrl } from '@/app/_lib/utils';
import noImg from '@/app/_assets/noimg.webp';
import { Pet } from '@/app/_entities/pet/model';
import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useState } from 'react';

interface PetCardProps {
  pet: Pet;
  priority?: boolean;
}

export default function PetListCard({ pet, priority = false }: PetCardProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const handleError = useCallback(() => setFailedSrc(pet.avatar), [pet.avatar]);
  const src =
    isValidImageUrl(pet.avatar) && pet.avatar !== failedSrc
      ? pet.avatar
      : noImg;

  return (
    <Link
      href={`/pet/details?id=${pet.id}#`}
      aria-label={pet.name}
      className='h-[310px] w-auto rounded-3xl bg-white p-3 transition duration-300 ease-in-out hover:-translate-y-2 hover:shadow-xl'
    >
      <div className='relative h-[200px] w-full'>
        <Image
          src={src}
          unoptimized={src === noImg}
          alt={`Foto de ${pet.name}`}
          sizes='(max-width: 768px) 90vw, (max-width: 1280px) 40vw, (max-width: 1536px) 26vw, 18vw'
          fill
          className='rounded-2xl object-cover grayscale-0 transition duration-700 ease-in-out hover:grayscale'
          priority={priority}
          onError={handleError}
        />
      </div>

      <div className='px-3 pt-2'>
        <h3 className='text-md font-semibold'>{pet.name}</h3>

        <div className='mt-1 flex items-center gap-1'>
          <CalendarBlank size={18} className='text-brand-600' />
          <span className='text-sm'>
            {birthDateToHumanReadableAge(pet.birthDate)}
          </span>
        </div>

        <div className='mt-1 flex items-center gap-1'>
          <MapPin size={18} className='text-brand-600' />
          <span className='text-sm'>{pet.location}</span>
        </div>
      </div>
    </Link>
  );
}
```

#### Campo de formulário (shadcn/ui)

Os campos usam os componentes do shadcn em `app/_components/ui/`. O erro fica no campo (`aria-invalid`), não no `Field`: o `Field` do shadcn com `data-invalid` pinta o rótulo e o texto de vermelho, e o app só pinta a borda e a mensagem.

```typescript
<Field className="w-full max-w-[467px]">
  <InputGroup>
    <InputGroupAddon>
      <Envelope size={28} className="text-content-200/75" />
    </InputGroupAddon>
    <InputGroupInput
      id="email"
      type="email"
      placeholder="Email"
      aria-invalid={!!errors.email?.message}
      {...register('email')}
    />
  </InputGroup>
  <FieldError>{errors.email?.message}</FieldError>
</Field>
```

#### Componente de Formulário com React Hook Form + Zod

```typescript
// app/auth/login/_components/login-form.tsx (resumido)
'use client';

import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AxiosError } from 'axios';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/app/_components/ui/button';
import { Field, FieldError } from '@/app/_components/ui/field';
import { Input } from '@/app/_components/ui/input';
import { choosesProfileAfterLogin } from '@/app/_entities/auth';
import { withRedirect } from '@/app/_lib/safe-redirect';
import { useLogin } from '../_hooks/use-login';

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('Insira um email válido'),
  password: z
    .string()
    .min(6, 'A senha deve ter pelo menos 6 caracteres')
    .max(16, 'A senha deve ter no máximo 16 caracteres'),
});

type LoginData = z.infer<typeof loginSchema>;

interface LoginFormProps {
  redirectTo?: string;
}

export default function LoginForm({ redirectTo = '/' }: LoginFormProps) {
  const router = useRouter();
  const [apiError, setApiError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginData>({
    mode: 'onBlur',
    resolver: zodResolver(loginSchema),
  });

  // Fixed Portuguese messages per HTTP status: never show the backend's text.
  const { mutate: loginMutate, isPending } = useLogin({
    onSuccess: (account) =>
      router.replace(
        choosesProfileAfterLogin(account)
          ? withRedirect('/auth/choose-profile', redirectTo)
          : redirectTo,
      ),
    onError: (error) => {
      if (error instanceof AxiosError && error.response?.status === 401) {
        setApiError('Email ou senha inválidos');
      } else if (error instanceof AxiosError && error.response?.status === 403) {
        setApiError('Esta conta não está ativa.');
      } else if (error instanceof AxiosError && error.response?.status === 429) {
        setApiError('Muitas tentativas. Aguarde antes de tentar novamente.');
      } else {
        setApiError('Erro ao fazer login. Tente novamente.');
      }
    },
  });

  function handleLogin(data: LoginData) {
    setApiError(null);
    loginMutate(data);
  }

  return (
    <form noValidate onSubmit={handleSubmit(handleLogin)} className="flex flex-col gap-4">
      <Field>
        <Input
          type="email"
          placeholder="Email"
          aria-invalid={!!errors.email?.message}
          {...register('email')}
        />
        <FieldError>{errors.email?.message}</FieldError>
      </Field>

      <Field>
        <Input
          type="password"
          placeholder="Senha"
          aria-invalid={!!errors.password?.message}
          {...register('password')}
        />
        <FieldError>{errors.password?.message}</FieldError>
      </Field>

      {apiError && (
        <p className="text-sm text-error" role="alert">
          {apiError}
        </p>
      )}

      <Button type="submit" isLoading={isPending}>
        Entrar
      </Button>
    </form>
  );
}
```

### 4.2 Hooks Customizados

#### Hook de Mutation com Callbacks

```typescript
// app/auth/login/_hooks/use-login.ts
'use client';

import { useRef, useEffect } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { login, AuthRequest, CurrentAccount, reloadSession } from '@/app/_entities/auth';

interface UseLoginOptions {
  onSuccess?: (account: CurrentAccount) => void;
  onError?: (error: Error) => void;
}

export function useLogin(options?: UseLoginOptions) {
  const queryClient = useQueryClient();

  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [options?.onSuccess, options?.onError]);

  return useMutation({
    mutationFn: async (credentials: AuthRequest) => {
      await login(credentials);
      let account;
      try {
        account = await reloadSession(queryClient);
      } catch {
        throw new SessionNotConfirmedError();
      }
      if (!account) throw new SessionNotConfirmedError();
      return account;
    },
    onSuccess: (account) => {
      optionsRef.current?.onSuccess?.(account);
    },
    onError: (error: Error) => {
      optionsRef.current?.onError?.(error);
    },
  });
}
```

#### Leitura com as opções da entidade

As features não criam hooks para ler dados: chamam `useQuery` ou `useInfiniteQuery` com as opções de `_entities/*/queries.ts` e acrescentam só o que é da tela (como `enabled`).

```typescript
// app/pet/_components/pets-list.tsx (resumido)
import { petQueries } from '@/app/_entities/pet/queries';
import { useInfiniteQuery } from '@tanstack/react-query';

const { data, isError, isPending, fetchNextPage } = useInfiniteQuery({
  ...petQueries.list(searchParams, pageLimit),
  enabled: pageLimit > 0,
});
```

### 4.3 Entity Layer

#### Model (Interfaces)

```typescript
// app/_entities/pet/model.ts
import { Shelter } from '../shelter/model';

export interface Pet {
  id: string;
  name: string;
  birthDate: string | null;
  specie: string;
  gender: string;
  weight: number;
  description: string;
  location: string;
  avatar: string | null;
  images: PetImage[];
  shelterResponseCompact: Shelter;
}

export interface PetImage {
  imageUrl: string | null;
}

export interface PetPage {
  size: number;
  totalElements: number;
  totalPages: number;
  number: number;
}

export interface PetInfiniteResponse {
  data: Pet[];
  currentPage: number;
  nextPage: number | null;
}
```

#### Query Keys

```typescript
// app/_entities/pet/query-keys.ts
import { SearchParams } from '@/app/_types/props';

export const PET_QUERY_KEYS = {
  all: ['pets'] as const,
  lists: () => [...PET_QUERY_KEYS.all, 'list'] as const,
  list: (filters: SearchParams, pageLimit: number) =>
    [...PET_QUERY_KEYS.all, 'list', filters, pageLimit] as const,
  details: () => [...PET_QUERY_KEYS.all, 'detail'] as const,
  detail: (id: string) => [...PET_QUERY_KEYS.all, 'detail', id] as const,
} as const;
```

#### Queries (Operações de Leitura)

A API devolve a lista no formato HAL: os pets ficam em `_embedded.pets` e a paginação em `page`. Cada entidade expõe as opções do TanStack Query (`queryOptions` e `infiniteQueryOptions`), com a chave e a função juntas, e lê pela instância `api`.

```typescript
// app/_entities/pet/queries.ts
import api from '@/app/_lib/api/axios-instance';
import { SearchParams } from '@/app/_types/props';
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { Pet, PetInfiniteResponse, PetPage } from './model';
import { PET_QUERY_KEYS } from './query-keys';

interface PetListResponse {
  _embedded?: { pets: Pet[] };
  page?: PetPage;
}

function withoutEmptyFilters(filters: SearchParams): SearchParams {
  return Object.fromEntries(
    Object.entries(filters).filter(([, value]) => value)
  ) as SearchParams;
}

async function fetchPetsPage(
  filters: SearchParams,
  pageParam: number,
  pageLimit: number
): Promise<PetInfiniteResponse> {
  const { data } = await api.get<PetListResponse>('/pets', {
    params: {
      ...filters,
      page: pageParam,
      size: pageLimit,
      sort: 'createDate,asc',
    },
  });

  const page = data.page;
  const nextPage =
    page && page.number + 1 < page.totalPages ? page.number + 1 : null;

  return {
    data: data._embedded?.pets ?? [],
    currentPage: page?.number ?? pageParam,
    nextPage,
  };
}

async function fetchPetById(id: string): Promise<Pet | null> {
  const { data } = await api.get<PetListResponse>('/pets', { params: { id } });

  return data._embedded?.pets[0] ?? null;
}

export const petQueries = {
  list: (filters: SearchParams, pageLimit: number) => {
    const activeFilters = withoutEmptyFilters(filters);

    return infiniteQueryOptions({
      queryKey: PET_QUERY_KEYS.list(activeFilters, pageLimit),
      queryFn: ({ pageParam }) =>
        fetchPetsPage(activeFilters, pageParam, pageLimit),
      initialPageParam: 0,
      getNextPageParam: (lastPage) => lastPage.nextPage,
    });
  },
  detail: (id: string) =>
    queryOptions({
      queryKey: PET_QUERY_KEYS.detail(id),
      queryFn: () => fetchPetById(id),
    }),
};
```

#### Mutations (Operações de Escrita)

```typescript
// app/_entities/auth/mutations.ts
import api from '@/app/_lib/api/axios-instance';
import { AuthRequest, AuthResponse } from './model';

export async function login(credentials: AuthRequest): Promise<AuthResponse> {
  const response = await api.post<AuthResponse>('/auth/login', credentials);
  return response.data;
}

export async function logout(): Promise<void> {
  await api.post('/auth/logout');
}
```

### 4.4 Validação com Zod

```typescript
// app/auth/register/_config/register-schema.ts
import { z } from 'zod';

export const registerSchema = z
  .object({
    email: z.string().email('Insira um email válido'),
    phoneNumber: z
      .string()
      .transform(onlyDigits)
      .pipe(z.string().regex(/^[1-9]\d{9,10}$/, 'Digite o telefone com DDD')),
    password: z
      .string()
      .min(6, 'A senha deve ter pelo menos 6 caracteres')
      .max(16, 'A senha deve ter no máximo 16 caracteres'),
    confirmPassword: z.string(),
    termsOfUserConsent: z
      .boolean()
      .refine((val) => val === true, {
        message: 'Você deve aceitar os termos de uso',
      }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'As senhas devem ser iguais',
    path: ['confirmPassword'],
  });

export type RegisterFormData = z.infer<typeof registerSchema>;
```

---

## 5. Padrões de Testes

### Estrutura e Convenções

- **Localização**: Testes são co-localizados com os arquivos fonte
- **Nomenclatura**: `[nome-arquivo].test.ts` ou `[nome-arquivo].test.tsx`
- **Extensão**: `.test.ts` para lógica pura, `.test.tsx` para componentes/hooks
- **Nomes**: `describe` e `it` em inglês (`'renders all form fields'`)
- **Variável de ambiente**: os testes precisam de `NEXT_PUBLIC_API_URL`, e o Jest não lê o `.env.local`. Rode sempre `NEXT_PUBLIC_API_URL=https://api.example.com pnpm test` (o mesmo valor do CI)

### Teste de Componente

```typescript
// app/auth/login/_components/login-form.test.tsx (resumido)
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import LoginForm from './login-form';

jest.mock('../_hooks/use-login', () => ({
  useLogin: jest.fn(() => ({
    mutate: jest.fn(),
    isPending: false,
  })),
}));

const mockPush = jest.fn();
jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush, replace: jest.fn() }),
}));

describe('LoginForm', () => {
  function createWrapper() {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    return function Wrapper({ children }: { children: React.ReactNode }) {
      return (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      );
    };
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders all form fields', () => {
    render(<LoginForm />, { wrapper: createWrapper() });

    expect(screen.getByPlaceholderText('Email')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Senha')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('shows validation error for invalid email', async () => {
    const user = userEvent.setup();
    render(<LoginForm />, { wrapper: createWrapper() });

    const emailInput = screen.getByPlaceholderText('Email');
    await user.type(emailInput, 'email-invalido');
    await user.tab();

    await waitFor(() => {
      expect(screen.getByText('Insira um email válido')).toBeInTheDocument();
    });
  });

  it('submits the form with valid data', async () => {
    const user = userEvent.setup();
    const { useLogin } = require('../_hooks/use-login');
    const mockMutate = jest.fn();
    useLogin.mockReturnValue({ mutate: mockMutate, isPending: false });

    render(<LoginForm />, { wrapper: createWrapper() });

    await user.type(screen.getByPlaceholderText('Email'), 'test@email.com');
    await user.type(screen.getByPlaceholderText('Senha'), 'senha12345');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => {
      expect(mockMutate).toHaveBeenCalledWith({
        email: 'test@email.com',
        password: 'senha12345',
      });
    });
  });
});
```

### Teste de Hook

```typescript
// app/auth/login/_hooks/use-login.test.tsx (resumido)
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';

import * as authMutations from '../../../_entities/auth/mutations';
import { useLogin } from './use-login';

const mockFetchMe = jest.fn();

// jest.mock does not resolve the @/ alias here: use the relative path.
jest.mock('../../../_entities/auth/mutations');
jest.mock('../../../_entities/auth/queries', () => ({
  authQueries: { me: () => ({ queryKey: ['auth', 'me'], queryFn: () => mockFetchMe() }) },
  reloadSession: () => mockFetchMe(),
}));

const mockAuthMutations = authMutations as jest.Mocked<typeof authMutations>;

describe('useLogin', () => {
  function createWrapper() {
    const queryClient = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });

    return function Wrapper({ children }: { children: ReactNode }) {
      return (
        <QueryClientProvider client={queryClient}>
          {children}
        </QueryClientProvider>
      );
    };
  }

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('fetches /me after the login and only then calls onSuccess', async () => {
    mockAuthMutations.login.mockResolvedValue({ profiles: [] });
    const account = { accountId: 'a1', email: 'test@test.com', isVerified: true, profiles: [] };
    mockFetchMe.mockResolvedValue(account);

    const onSuccess = jest.fn();
    const { result } = renderHook(() => useLogin({ onSuccess }), {
      wrapper: createWrapper(),
    });

    result.current.mutate({ email: 'test@test.com', password: 'password123' });

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockFetchMe).toHaveBeenCalledTimes(1);
    expect(onSuccess).toHaveBeenCalledWith(account);
  });

  it('calls onError callback on failure', async () => {
    const error = new Error('Credenciais inválidas');
    mockAuthMutations.login.mockRejectedValue(error);

    const onError = jest.fn();
    const { result } = renderHook(() => useLogin({ onError }), {
      wrapper: createWrapper(),
    });

    result.current.mutate({ email: 'test@test.com', password: 'wrong' });

    await waitFor(() => {
      expect(result.current.isError).toBe(true);
    });

    expect(onError).toHaveBeenCalledWith(error);
  });
});
```

### Teste de Mutation/API

```typescript
// app/_entities/auth/mutations.test.ts (resumido)
import MockAdapter from 'axios-mock-adapter';

// A plain axios instance replaces the real one, so its 401 refresh interceptor stays out of the test.
jest.mock('../../_lib/api/axios-instance', () => {
  const axios = jest.requireActual('axios');
  return {
    __esModule: true,
    default: axios.create(),
  };
});

import api from '../../_lib/api/axios-instance';
import { login, logout } from './mutations';

describe('auth mutations', () => {
  let mockApi: MockAdapter;

  beforeEach(() => {
    mockApi = new MockAdapter(api);
  });

  afterEach(() => {
    mockApi.restore();
  });

  describe('login', () => {
    it('calls correct endpoint with credentials', async () => {
      const authResponse = {
        profiles: [{ name: 'Test', description: 'desc', profileType: 'SHELTER' }],
      };
      mockApi.onPost('/auth/login').reply(200, authResponse);

      const result = await login({
        email: 'test@test.com',
        password: 'password123',
      });

      expect(result).toEqual(authResponse);
      expect(mockApi.history.post[0].url).toBe('/auth/login');
    });

    it('throws error on failed login', async () => {
      mockApi.onPost('/auth/login').reply(401, { message: 'Invalid credentials' });

      await expect(
        login({ email: 'test@test.com', password: 'wrong' })
      ).rejects.toMatchObject({
        response: { status: 401 },
      });
    });
  });

  describe('logout', () => {
    it('calls correct endpoint', async () => {
      mockApi.onPost('/auth/logout').reply(200);

      await logout();

      expect(mockApi.history.post[0].url).toBe('/auth/logout');
    });
  });
});
```

### Teste de Schema Zod

```typescript
// app/auth/register/_config/register-schema.test.ts (resumido)
import { registerSchema } from './register-schema';

describe('registerSchema', () => {
  const validData = {
    email: 'test@example.com',
    phoneNumber: '11999999999',
    password: 'password123',
    confirmPassword: 'password123',
    termsOfUserConsent: true,
  };

  function expectValidationError(
    data: Partial<typeof validData>,
    field: string,
    expectedMessage: string
  ) {
    const result = registerSchema.safeParse({ ...validData, ...data });
    expect(result.success).toBe(false);

    if (!result.success) {
      const fieldError = result.error.issues.find((issue) =>
        issue.path.includes(field)
      );
      expect(fieldError?.message).toBe(expectedMessage);
    }
  }

  it('validates correct data', () => {
    const result = registerSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it('rejects invalid email', () => {
    expectValidationError(
      { email: 'email-invalido' },
      'email',
      'Insira um email válido'
    );
  });

  it('rejects when passwords do not match', () => {
    expectValidationError(
      { confirmPassword: 'senha-diferente' },
      'confirmPassword',
      'As senhas devem ser iguais'
    );
  });

  it('rejects when terms are not accepted', () => {
    expectValidationError(
      { termsOfUserConsent: false },
      'termsOfUserConsent',
      'Você deve aceitar os termos de uso'
    );
  });
});
```

---

## 6. Boas Práticas

### Acessibilidade

```typescript
// ✅ BOM: Usar elementos semânticos e ARIA
<button type="submit" aria-label="Enviar formulário">
  Enviar
</button>

<input
  type="email"
  aria-describedby="email-error"
  aria-invalid={!!errors.email}
/>
{errors.email && (
  <span id="email-error" role="alert">
    {errors.email.message}
  </span>
)}

// ✅ BOM: Labels associados a inputs
<label htmlFor="email">Email</label>
<input id="email" type="email" />

// ❌ RUIM: Divs clicáveis sem role
<div onClick={handleClick}>Clique aqui</div>

// ✅ BOM: Usar button ou role="button"
<button onClick={handleClick}>Clique aqui</button>
```

### Performance

```typescript
// ✅ BOM: Usar Image do Next.js para otimização
import Image from 'next/image';

<Image
  src="/pet.jpg"
  alt="Foto do pet"
  width={200}
  height={200}
  priority={isAboveFold}
/>

// ✅ BOM: Lazy loading de componentes pesados
import dynamic from 'next/dynamic';

const HeavyComponent = dynamic(() => import('./heavy-component'), {
  loading: () => <Spinner />,
});

// ✅ BOM: Memoização quando necessário
import { memo, useMemo, useCallback } from 'react';

const ExpensiveList = memo(function ExpensiveList({ items }: Props) {
  const sortedItems = useMemo(
    () => items.sort((a, b) => a.name.localeCompare(b.name)),
    [items]
  );

  return <ul>{sortedItems.map(/* ... */)}</ul>;
});
```

### Tratamento de Erros

- **Erro de API num formulário:** traduza o status HTTP para uma mensagem fixa em português e mostre dentro do formulário, com `role='alert'` (exemplo no `LoginForm` da seção 4.1). Não mostre o texto que vem do back-end.
- **Confirmação de ação:** toast, com `toast.success('...')` de `sonner`. As regras de onde mostrar cada aviso estão no [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md).
- **Erro de renderização:** os `error.tsx` (em `app/`, `app/auth/` e `app/pet/`) mostram a tela de erro e mandam o erro para o `reportError`.

```typescript
// app/error.tsx (resumido)
'use client';

import { useEffect } from 'react';
import { reportError } from '@/app/_lib/error-reporting';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: ErrorProps) {
  useEffect(() => {
    reportError(error, { source: 'GlobalError', digest: error.digest });
  }, [error]);

  // ...tela com "Tentar novamente" (reset) e link para a home
}
```

### Organização de Imports

```typescript
// Sugestão de ordem (nenhum lint confere, e o código atual nem sempre segue):

// 1. Imports do React
import { useState, useEffect, useCallback } from 'react';

// 2. Imports de bibliotecas externas
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useRouter } from 'next/navigation';

// 3. Imports de entidades
import { useSession, AuthRequest } from '@/app/_entities/auth';

// 4. Imports de widgets
import { PageHeader } from '@/app/_widgets/page-header';

// 5. Imports de componentes compartilhados
import { Button } from '@/app/_components/ui/button';
import { Field, FieldError } from '@/app/_components/ui/field';
import { Input } from '@/app/_components/ui/input';

// 6. Imports de utilitários
import { cn } from '@/app/_lib/utils';

// 7. Imports relativos (da própria feature)
import { useLogin } from '../_hooks/use-login';
```

---

## 7. Comandos Úteis

```bash
# Desenvolvimento
pnpm dev              # Inicia servidor de desenvolvimento com Turbopack
pnpm dev:local        # Igual, mas usa a API local na porta 8080

# Build e Produção
pnpm build            # Build de produção
pnpm start            # Inicia servidor de produção

# Qualidade de Código
pnpm lint             # Executa ESLint
pnpm validate:architecture  # Valida as convenções de arquitetura

# Testes
pnpm test             # Executa todos os testes
pnpm test:watch       # Executa testes em modo watch
pnpm test:coverage    # Executa testes com relatório de cobertura
```

---

## 8. Referência Rápida

### Criando uma Nova Feature

1. Criar pasta em `app/[nome-feature]/`
2. Adicionar `page.tsx` para a rota
3. Criar subpastas privadas conforme necessário:
   - `_components/`: componentes específicos
   - `_hooks/`: hooks específicos
   - `_config/`: schemas e configurações

### Criando uma Nova Entidade

1. Criar pasta em `app/_entities/[nome-entidade]/`
2. Adicionar arquivos:
   - `model.ts`: interfaces e tipos
   - `queries.ts`: opções de leitura do TanStack Query, `queryOptions` e `infiniteQueryOptions` (se aplicável)
   - `mutations.ts`: operações de escrita (se aplicável)
   - `query-keys.ts`: chaves do React Query (se aplicável)
   - `index.ts`: exporta o que as outras camadas usam

### Criando um Novo Componente Compartilhado

1. Se o shadcn/ui tiver o componente, adicionar com `pnpm exec shadcn add <nome>` e seguir os cuidados do [DESIGN-SYSTEM.md](DESIGN-SYSTEM.md) (seção shadcn/ui).
2. Se não tiver, criar `app/_components/ui/[nome-componente].tsx` como função que recebe `React.ComponentProps<'elemento'>` (no React 19, o `ref` chega como prop, sem `forwardRef`) e junta classes com `cn()` de `@/app/_lib/utils`.
3. Criar o teste `[nome-componente].test.tsx` ao lado.

---

*Este documento deve ser atualizado no mesmo PR que muda a arquitetura.*
