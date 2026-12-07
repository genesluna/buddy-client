import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MockAdapter from 'axios-mock-adapter';
import { Component, ReactNode } from 'react';
import { toast } from 'sonner';
import type { CurrentAccount } from '@/app/_entities/auth';
import { Pet } from '@/app/_entities/pet/model';

jest.mock('next/navigation', () => ({
  notFound: jest.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({
    href,
    replace,
    children,
    ...rest
  }: {
    href: string;
    replace?: boolean;
    children: ReactNode;
  }) => (
    <a href={href} data-replace={replace ? 'true' : 'false'} {...rest}>
      {children}
    </a>
  ),
}));

jest.mock('../../../_lib/api/axios-instance', () => {
  const axios = jest.requireActual('axios');
  return {
    __esModule: true,
    default: axios.create(),
  };
});

import api from '../../../_lib/api/axios-instance';
import AdoptionGate from './adoption-gate';

const PET_ID = 'ea42dc3b-312c-42b7-84e9-f058c1d1ba41';

function makePet(overrides: Partial<Pet> = {}): Pet {
  return {
    id: PET_ID,
    name: 'Thor',
    birthDate: null,
    specie: 'Cão',
    gender: 'Macho',
    weight: 10,
    description: '',
    location: '',
    avatar: null,
    images: [],
    shelterResponseCompact: {} as Pet['shelterResponseCompact'],
    ...overrides,
  };
}

function makeAccount(overrides: Partial<CurrentAccount> = {}): CurrentAccount {
  return {
    accountId: 'acc-1',
    email: 'fulano@example.com',
    isVerified: true,
    profiles: [{ name: 'Fulano', description: null, profileType: 'USER' }],
    ...overrides,
  };
}

class CatchNotFound extends Component<{ children: ReactNode }, { message: string | null }> {
  state = { message: null };

  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }

  render() {
    return this.state.message ? <p>caught: {this.state.message}</p> : this.props.children;
  }
}

describe('AdoptionGate', () => {
  let mock: MockAdapter;
  let queryClient: QueryClient;

  beforeEach(() => {
    localStorage.clear();
    mock = new MockAdapter(api);
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    mock.restore();
    queryClient.clear();
    localStorage.clear();
  });

  function storeCopy(account: CurrentAccount) {
    localStorage.setItem('buddy_session', JSON.stringify(account));
  }

  function replyPet(pet: Pet | null) {
    mock.onGet('/pets').reply(200, pet ? { _embedded: { pets: [pet] } } : {});
  }

  function loggedIn(account: CurrentAccount) {
    storeCopy(account);
    mock.onGet('/auth/me').reply(200, account);
  }

  function renderGate() {
    return render(
      <QueryClientProvider client={queryClient}>
        <CatchNotFound>
          <AdoptionGate petId={PET_ID} />
        </CatchNotFound>
      </QueryClientProvider>
    );
  }

  function meRequests() {
    return mock.history.get.filter((request) => request.url === '/auth/me');
  }

  describe('sign-in', () => {
    it.each([
      [makePet(), 'Entre para pedir a adoção do Thor'],
      [makePet({ name: 'Mel', gender: 'Fêmea' }), 'Entre para pedir a adoção da Mel'],
      [makePet({ name: '' }), 'Entre para pedir a adoção deste pet'],
    ])('shows the sign-in title for %#', async (pet, title) => {
      replyPet(pet);
      renderGate();

      expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
      expect(
        screen.getByText(
          'Para pedir uma adoção, você precisa entrar na sua conta. Assim o abrigo sabe quem está pedindo e consegue falar com você.'
        )
      ).toBeInTheDocument();
    });

    it('does not request /auth/me without a session copy', async () => {
      replyPet(makePet());
      renderGate();

      await screen.findByRole('heading', { name: 'Entre para pedir a adoção do Thor' });
      expect(meRequests()).toHaveLength(0);
    });

    it('links "Entrar" to the login with the encoded destination and replace', async () => {
      replyPet(makePet());
      renderGate();

      const link = await screen.findByRole('link', { name: 'Entrar' });
      expect(link).toHaveAttribute(
        'href',
        `/auth/login?redirect=%2Fpet%2Fadoption%3Fid%3D${PET_ID}`
      );
      expect(link).toHaveAttribute('data-replace', 'true');
    });

    it('shows sign-in when /auth/me answers 401', async () => {
      storeCopy(makeAccount());
      mock.onGet('/auth/me').reply(401);
      replyPet(makePet());
      renderGate();

      expect(
        await screen.findByRole('heading', { name: 'Entre para pedir a adoção do Thor' })
      ).toBeInTheDocument();
      expect(localStorage.getItem('buddy_session')).toBeNull();
    });
  });

  it('shows the skeleton while the pet loads', () => {
    mock.onGet('/pets').reply(() => new Promise(() => {}));
    renderGate();

    expect(screen.getByLabelText('Carregando')).toBeInTheDocument();
  });

  it('shows the skeleton while /auth/me loads', async () => {
    storeCopy(makeAccount());
    mock.onGet('/auth/me').reply(() => new Promise(() => {}));
    replyPet(makePet());
    renderGate();

    await waitFor(() => expect(meRequests()).toHaveLength(1));
    expect(screen.getByLabelText('Carregando')).toBeInTheDocument();
  });

  describe('verify-email', () => {
    const unverified = makeAccount({ isVerified: false, profiles: [] });

    it.each([
      [makePet(), 'do Thor'],
      [makePet({ name: 'Mel', gender: 'Fêmea' }), 'da Mel'],
      [makePet({ name: '   ' }), 'deste pet'],
    ])('shows the verify-email text for %#', async (pet, ofPet) => {
      loggedIn(unverified);
      replyPet(pet);
      renderGate();

      expect(await screen.findByRole('heading', { name: 'Confirme seu email' })).toBeInTheDocument();
      expect(
        screen.getByText(
          `Enviamos um link para fulano@example.com. Abra o link e volte aqui para pedir a adoção ${ofPet}.`
        )
      ).toBeInTheDocument();
    });

    it('disables "Enviar novo link" while sending and shows a toast on success', async () => {
      const toastSuccess = jest.spyOn(toast, 'success');
      let resolvePost: (value: [number]) => void;
      mock.onPost('/accounts/verifications/request').reply(
        () =>
          new Promise((resolve) => {
            resolvePost = resolve;
          })
      );
      loggedIn(unverified);
      replyPet(makePet());
      const user = userEvent.setup();
      renderGate();

      await user.click(await screen.findByRole('button', { name: 'Enviar novo link' }));

      await waitFor(() =>
        expect(screen.getByRole('button', { name: 'Enviar novo link' })).toBeDisabled()
      );
      expect(JSON.parse(mock.history.post[0].data)).toEqual({ email: 'fulano@example.com' });

      resolvePost!([202]);

      await waitFor(() =>
        expect(toastSuccess).toHaveBeenCalledWith('Enviamos um novo link para fulano@example.com.', {
          id: 'adoption-resend-verification',
        })
      );
      expect(screen.getByRole('button', { name: 'Enviar novo link' })).toBeEnabled();
    });

    it.each([
      [429, 'Muitas tentativas. Aguarde antes de tentar novamente.'],
      [500, 'Erro ao reenviar email. Tente novamente.'],
    ])('shows the %i error inside the screen and clears it on the next click', async (status, message) => {
      mock
        .onPost('/accounts/verifications/request')
        .replyOnce(status)
        .onPost('/accounts/verifications/request')
        .reply(() => new Promise(() => {}));
      loggedIn(unverified);
      replyPet(makePet());
      const user = userEvent.setup();
      renderGate();

      await user.click(await screen.findByRole('button', { name: 'Enviar novo link' }));
      expect(await screen.findByRole('alert')).toHaveTextContent(message);

      await user.click(screen.getByRole('button', { name: 'Enviar novo link' }));
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('shelter', () => {
    const shelterOnly = makeAccount({
      profiles: [{ name: 'Abrigo', description: null, profileType: 'SHELTER' }],
    });

    it.each([
      [makePet(), 'Voltar para o Thor'],
      [makePet({ name: 'Mel', gender: 'Fêmea' }), 'Voltar para a Mel'],
      [makePet({ name: '' }), 'Voltar para o pet'],
    ])('shows the shelter message for %#', async (pet, back) => {
      loggedIn(shelterOnly);
      replyPet(pet);
      renderGate();

      expect(
        await screen.findByRole('heading', { name: 'Perfis de abrigo não pedem adoção' })
      ).toBeInTheDocument();
      expect(
        screen.getByText('Para adotar, crie também um perfil de adotante nesta conta.')
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: back })).toHaveAttribute(
        'href',
        `/pet/details?id=${PET_ID}`
      );
    });

    it('links "Criar perfil de adotante" to the profile choice with the encoded adoption page and replace', async () => {
      loggedIn(shelterOnly);
      replyPet(makePet());
      renderGate();

      const link = await screen.findByRole('link', { name: 'Criar perfil de adotante' });
      expect(link).toHaveAttribute(
        'href',
        `/auth/choose-profile?redirect=%2Fpet%2Fadoption%3Fid%3D${PET_ID}`
      );
      expect(link).toHaveAttribute('data-replace', 'true');
    });
  });

  describe('coming-soon', () => {
    it.each([
      [makePet(), 'Adoção do Thor'],
      [makePet({ name: 'Mel', gender: 'Fêmea' }), 'Adoção da Mel'],
      [makePet({ name: '' }), 'Adoção deste pet'],
    ])('shows the coming-soon title for %#', async (pet, title) => {
      loggedIn(makeAccount());
      replyPet(pet);
      renderGate();

      expect(await screen.findByRole('heading', { name: title })).toBeInTheDocument();
      expect(
        screen.getByText(
          'O pedido de adoção pelo site ainda não está disponível. Quando estiver, ele vai ficar nesta página.'
        )
      ).toBeInTheDocument();
    });

    it('links "Voltar para o Thor" to the pet details', async () => {
      loggedIn(makeAccount());
      replyPet(makePet());
      renderGate();

      expect(await screen.findByRole('link', { name: 'Voltar para o Thor' })).toHaveAttribute(
        'href',
        `/pet/details?id=${PET_ID}`
      );
    });

    it('treats an account with no profile as a person who can adopt', async () => {
      loggedIn(makeAccount({ profiles: [] }));
      replyPet(makePet());
      renderGate();

      expect(await screen.findByRole('heading', { name: 'Adoção do Thor' })).toBeInTheDocument();
    });
  });

  it('retries the pet from the pet-error state', async () => {
    mock
      .onGet('/pets')
      .replyOnce(500)
      .onGet('/pets')
      .reply(200, { _embedded: { pets: [makePet()] } });
    const user = userEvent.setup();
    renderGate();

    expect(await screen.findByRole('alert')).toHaveTextContent('Não conseguimos carregar este pet');
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(
      await screen.findByRole('heading', { name: 'Entre para pedir a adoção do Thor' })
    ).toBeInTheDocument();
  });

  it('retries /auth/me from the session-error state', async () => {
    const account = makeAccount();
    storeCopy(account);
    mock.onGet('/auth/me').replyOnce(500).onGet('/auth/me').reply(200, account);
    replyPet(makePet());
    const user = userEvent.setup();
    renderGate();

    expect(await screen.findByRole('alert')).toHaveTextContent('Não conseguimos confirmar a sua conta');
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByRole('heading', { name: 'Adoção do Thor' })).toBeInTheDocument();
    expect(meRequests()).toHaveLength(2);
  });

  it('shows the skeleton while /auth/me is loaded again after an error', async () => {
    const account = makeAccount();
    storeCopy(account);
    let releaseMe: () => void;
    const meHeld = new Promise<void>((resolve) => {
      releaseMe = resolve;
    });
    mock
      .onGet('/auth/me')
      .replyOnce(500)
      .onGet('/auth/me')
      .reply(async () => {
        await meHeld;
        return [200, account];
      });
    replyPet(makePet());
    const user = userEvent.setup();
    renderGate();

    await user.click(await screen.findByRole('button', { name: 'Tentar novamente' }));

    expect(screen.getByLabelText('Carregando')).toBeInTheDocument();
    releaseMe!();
    expect(await screen.findByRole('heading', { name: 'Adoção do Thor' })).toBeInTheDocument();
  });

  it('shows the skeleton while the pet is loaded again after an error', async () => {
    let releasePet: () => void;
    const petHeld = new Promise<void>((resolve) => {
      releasePet = resolve;
    });
    mock
      .onGet('/pets')
      .replyOnce(500)
      .onGet('/pets')
      .reply(async () => {
        await petHeld;
        return [200, { _embedded: { pets: [makePet()] } }];
      });
    const user = userEvent.setup();
    renderGate();

    await user.click(await screen.findByRole('button', { name: 'Tentar novamente' }));

    expect(screen.getByLabelText('Carregando')).toBeInTheDocument();
    releasePet!();
    expect(
      await screen.findByRole('heading', { name: 'Entre para pedir a adoção do Thor' })
    ).toBeInTheDocument();
  });

  it('calls notFound when the API has no pet with that id', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    replyPet(null);
    renderGate();

    expect(await screen.findByText('caught: NEXT_NOT_FOUND')).toBeInTheDocument();
  });
});
