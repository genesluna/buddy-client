import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MockAdapter from 'axios-mock-adapter';
import { ReactNode } from 'react';
import { AUTH_QUERY_KEYS, type CurrentAccount, type ProfileType } from '@/app/_entities/auth';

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
import AdoptionButton from './adoption-button';

const PET_ID = 'ea42dc3b-312c-42b7-84e9-f058c1d1ba41';
const REASON = 'Perfis de abrigo não pedem adoção.';

function makeAccount(types: ProfileType[]): CurrentAccount {
  return {
    accountId: 'acc-1',
    email: 'fulano@example.com',
    isVerified: true,
    profiles: types.map((profileType) => ({
      name: `Perfil ${profileType}`,
      description: null,
      profileType,
    })),
  };
}

describe('AdoptionButton', () => {
  let mock: MockAdapter;
  let queryClient: QueryClient;

  beforeEach(() => {
    localStorage.clear();
    mock = new MockAdapter(api);
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  afterEach(() => {
    mock.restore();
    queryClient.clear();
    localStorage.clear();
  });

  function loggedIn(account: CurrentAccount) {
    localStorage.setItem('buddy_session', JSON.stringify(account));
    mock.onGet('/auth/me').reply(200, account);
  }

  function renderButton() {
    return render(
      <QueryClientProvider client={queryClient}>
        <AdoptionButton petId={PET_ID} />
      </QueryClientProvider>
    );
  }

  function meRequests() {
    return mock.history.get.filter((request) => request.url === '/auth/me');
  }

  function expectAdoptionLink() {
    expect(screen.getByRole('link', { name: 'Solicitar adoção' })).toHaveAttribute(
      'href',
      `/pet/adoption?id=${PET_ID}`
    );
    expect(screen.queryByRole('button', { name: 'Solicitar adoção' })).not.toBeInTheDocument();
  }

  describe('shelter-only account', () => {
    async function renderShelterOnly() {
      loggedIn(makeAccount(['SHELTER']));
      renderButton();
      return screen.findByRole('button', { name: 'Solicitar adoção' });
    }

    it('shows an aria-disabled button described by the reason, with no link', async () => {
      const button = await renderShelterOnly();

      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).toHaveAccessibleDescription(REASON);
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('does not navigate on click and opens the tip without moving the focus', async () => {
      const user = userEvent.setup();
      const button = await renderShelterOnly();

      await user.click(button);

      const tip = await screen.findByRole('dialog');
      expect(within(tip).getByText(REASON)).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'Solicitar adoção' })).not.toBeInTheDocument();
      expect(within(tip).getByRole('link', { name: 'Criar perfil de adotante' })).not.toHaveFocus();
    });

    function pointerOver(element: HTMLElement, pointerType: string) {
      const event = new MouseEvent('pointerover', { bubbles: true });
      Object.defineProperty(event, 'pointerType', { value: pointerType });
      act(() => {
        element.dispatchEvent(event);
      });
    }

    it.each(['mouse', 'pen'])('opens the tip when a %s pointer moves over the button', async (pointerType) => {
      const button = await renderShelterOnly();

      pointerOver(button, pointerType);

      expect(await screen.findByRole('dialog')).toHaveTextContent(REASON);
    });

    it('does not open the tip when a touch pointer moves over the button', async () => {
      const button = await renderShelterOnly();

      pointerOver(button, 'touch');

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it.each([
      ['Enter', '{Enter}'],
      ['Space', ' '],
    ])(
      'opens the tip with %s, focuses the link and returns the focus to the button on Escape',
      async (_name, key) => {
        const user = userEvent.setup();
        const button = await renderShelterOnly();

        await user.tab();
        expect(button).toHaveFocus();
        await user.keyboard(key);

        const tip = await screen.findByRole('dialog');
        const link = within(tip).getByRole('link', { name: 'Criar perfil de adotante' });
        expect(link).toHaveAttribute(
          'href',
          `/auth/choose-profile?redirect=%2Fpet%2Fdetails%3Fid%3D${PET_ID}`
        );
        expect(link).toHaveAttribute('data-replace', 'true');
        await waitFor(() => expect(link).toHaveFocus());

        await user.keyboard('{Escape}');

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(button).toHaveFocus();
        expect(button).toHaveAccessibleDescription(REASON);
      }
    );
  });

  it('shows the link for an account with USER and SHELTER', async () => {
    loggedIn(makeAccount(['USER', 'SHELTER']));
    renderButton();

    await waitFor(() => expect(meRequests()).toHaveLength(1));
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expectAdoptionLink();
  });

  it('shows the link for an account with no profile', async () => {
    loggedIn(makeAccount([]));
    renderButton();

    await waitFor(() => expect(meRequests()).toHaveLength(1));
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expectAdoptionLink();
  });

  it('shows the link while /auth/me is pending, even for a shelter-only copy', async () => {
    localStorage.setItem('buddy_session', JSON.stringify(makeAccount(['SHELTER'])));
    mock.onGet('/auth/me').reply(() => new Promise(() => {}));
    renderButton();

    await waitFor(() => expect(meRequests()).toHaveLength(1));
    expectAdoptionLink();
  });

  it('shows the link without a session copy and does not request /auth/me', async () => {
    renderButton();

    expectAdoptionLink();
    await waitFor(() => expect(queryClient.isFetching()).toBe(0));
    expect(meRequests()).toHaveLength(0);
  });

  it('shows the link when /auth/me fails', async () => {
    localStorage.setItem('buddy_session', JSON.stringify(makeAccount(['SHELTER'])));
    mock.onGet('/auth/me').reply(500);
    renderButton();

    await waitFor(() =>
      expect(queryClient.getQueryState(AUTH_QUERY_KEYS.me())?.status).toBe('error')
    );
    expectAdoptionLink();
  });
});
