import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import MockAdapter from 'axios-mock-adapter';
import TermsDialog from './terms-dialog';

jest.mock('../../../_lib/api/axios-instance', () => {
  const axios = jest.requireActual('axios');
  return {
    __esModule: true,
    default: axios.create(),
  };
});

import api from '../../../_lib/api/axios-instance';

const terms = {
  termsVersionId: 'b3d561cd-5aa3-4f23-a249-27da927d8e61',
  versionTag: 'v1',
  content: 'Termos de Uso do Buddy.\n\n1. Primeira regra.',
  isActive: true,
  publicationDate: '2026-12-01',
};

function renderDialog() {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <TermsDialog />
    </QueryClientProvider>
  );
}

describe('TermsDialog', () => {
  let mock: MockAdapter;

  beforeEach(() => {
    mock = new MockAdapter(api);
  });

  afterEach(() => {
    mock.restore();
  });

  it('does not fetch the terms while closed', () => {
    renderDialog();

    expect(screen.getByRole('button', { name: 'Termos de Uso' })).toBeInTheDocument();
    expect(mock.history.get).toHaveLength(0);
  });

  it('fetches once on open and shows the version and the text with its line breaks', async () => {
    mock.onGet('/terms/active').reply(200, terms);
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByRole('button', { name: 'Termos de Uso' }));

    expect(screen.getByRole('dialog', { name: 'Termos de Uso' })).toBeInTheDocument();
    expect(await screen.findByText('Versão v1')).toBeInTheDocument();
    const text = screen.getByRole('region', { name: 'Texto dos termos de uso' });
    expect(text.textContent).toBe(terms.content);
    expect(text).toHaveAttribute('tabindex', '0');
    expect(mock.history.get).toHaveLength(1);
  });

  it('shows the spinner while loading', async () => {
    mock.onGet('/terms/active').reply(() => new Promise(() => {}));
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByRole('button', { name: 'Termos de Uso' }));

    expect(screen.getByRole('status', { name: 'Carregando' })).toBeInTheDocument();
  });

  it('shows the spinner while the fetch is paused offline', async () => {
    onlineManager.setOnline(false);
    const user = userEvent.setup();
    try {
      renderDialog();

      await user.click(screen.getByRole('button', { name: 'Termos de Uso' }));

      expect(screen.getByRole('status', { name: 'Carregando' })).toBeInTheDocument();
      expect(mock.history.get).toHaveLength(0);
    } finally {
      onlineManager.setOnline(true);
    }
  });

  it('shows the error without retrying, then shows the spinner and the text on "Tentar novamente"', async () => {
    mock.onGet('/terms/active').replyOnce(404);
    let release: () => void = () => {};
    mock.onGet('/terms/active').replyOnce(
      () => new Promise((resolve) => (release = () => resolve([200, terms])))
    );
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByRole('button', { name: 'Termos de Uso' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os termos de uso.'
    );
    expect(mock.history.get).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(await screen.findByRole('status', { name: 'Carregando' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();

    release();

    expect(await screen.findByRole('region', { name: 'Texto dos termos de uso' })).toBeInTheDocument();
    expect(mock.history.get).toHaveLength(2);
  });

  it('shows the error instead of the old terms when a later fetch fails', async () => {
    mock.onGet('/terms/active').replyOnce(200, terms);
    mock.onGet('/terms/active').replyOnce(404);
    const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 0 } } });
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={queryClient}>
        <TermsDialog />
      </QueryClientProvider>
    );
    const trigger = screen.getByRole('button', { name: 'Termos de Uso' });

    await user.click(trigger);
    await screen.findByText('Versão v1');
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await user.click(trigger);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os termos de uso.'
    );
    expect(screen.queryByText('Versão v1')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Texto dos termos de uso' })).not.toBeInTheDocument();
    expect(mock.history.get).toHaveLength(2);
  });

  it.each([
    ['online', true],
    ['offline', false],
  ])(
    'shows the spinner on "Tentar novamente" %s when old terms are cached',
    async (_, online) => {
      mock.onGet('/terms/active').replyOnce(200, terms);
      mock.onGet('/terms/active').replyOnce(404);
      mock.onGet('/terms/active').replyOnce(() => new Promise(() => {}));
      const queryClient = new QueryClient({ defaultOptions: { queries: { staleTime: 0 } } });
      const user = userEvent.setup();
      render(
        <QueryClientProvider client={queryClient}>
          <TermsDialog />
        </QueryClientProvider>
      );
      const trigger = screen.getByRole('button', { name: 'Termos de Uso' });

      await user.click(trigger);
      await screen.findByText('Versão v1');
      await user.keyboard('{Escape}');
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      await user.click(trigger);
      await screen.findByRole('alert');

      onlineManager.setOnline(online);
      try {
        await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

        expect(await screen.findByRole('status', { name: 'Carregando' })).toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      } finally {
        onlineManager.setOnline(true);
      }
    }
  );

  it('has a single close control', async () => {
    mock.onGet('/terms/active').reply(200, terms);
    const user = userEvent.setup();
    renderDialog();

    await user.click(screen.getByRole('button', { name: 'Termos de Uso' }));

    expect(screen.getAllByRole('button', { name: 'Fechar' })).toHaveLength(1);
  });

  it.each([
    ['the close button', async (user: ReturnType<typeof userEvent.setup>) =>
      user.click(screen.getByRole('button', { name: 'Fechar' }))],
    ['Escape', async (user: ReturnType<typeof userEvent.setup>) => user.keyboard('{Escape}')],
  ])('closes with %s and gives the focus back to the trigger', async (_, close) => {
    mock.onGet('/terms/active').reply(200, terms);
    const user = userEvent.setup();
    renderDialog();
    const trigger = screen.getByRole('button', { name: 'Termos de Uso' });

    await user.click(trigger);
    await screen.findByText('Versão v1');
    await close(user);

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(trigger).toHaveFocus();
  });
});
