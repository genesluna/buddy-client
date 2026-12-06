import { onlineManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MockAdapter from 'axios-mock-adapter';
import { mockAllIsIntersecting } from 'react-intersection-observer/test-utils';
import { Pet } from '@/app/_entities/pet/model';

jest.mock('../../_lib/api/axios-instance', () => {
  const axios = jest.requireActual('axios');
  return {
    __esModule: true,
    default: axios.create(),
  };
});

import api from '../../_lib/api/axios-instance';
import { petQueries } from '@/app/_entities/pet/queries';
import PetsList from './pets-list';

const pet = (id: string, name: string) =>
  ({
    id,
    name,
    birthDate: '2020-06-15',
    specie: 'Cão',
    gender: 'Fêmea',
    weight: 30,
    description: 'Cadela de porte médio',
    location: 'Maceió, AL',
    avatar: 'https://res.cloudinary.com/demo/image/upload/lupita.jpg',
    images: [],
    shelterResponseCompact: { nameShelter: 'NEAFA', avatar: '' },
  }) as unknown as Pet;

const firstPage = {
  _embedded: { pets: [pet('ea42dc3b-312c-42b7-84e9-f058c1d1ba41', 'Lupita')] },
  page: { size: 4, totalElements: 5, totalPages: 2, number: 0 },
};

const NEXT_PAGE_ERROR = 'Não foi possível carregar mais animais.';
const LIST_ERROR = 'Algo não saiu como esperado.';

describe('PetsList', () => {
  let mock: MockAdapter;
  let queryClient: QueryClient;

  beforeEach(() => {
    mock = new MockAdapter(api);
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  });

  afterEach(() => {
    mock.restore();
    queryClient.clear();
  });

  function renderList() {
    return render(
      <QueryClientProvider client={queryClient}>
        <PetsList searchParams={{}} />
      </QueryClientProvider>
    );
  }

  it('keeps the loaded pets and shows a message at the end when the next page fails', async () => {
    mock.onGet('/pets').reply((config) => (config.params.page === 0 ? [200, firstPage] : [500]));
    renderList();

    expect(await screen.findByText('Lupita')).toBeInTheDocument();
    act(() => mockAllIsIntersecting(true));

    expect(await screen.findByRole('status')).toHaveTextContent(NEXT_PAGE_ERROR);
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
    expect(screen.getByText('Lupita')).toBeInTheDocument();
    expect(screen.queryByText(LIST_ERROR)).not.toBeInTheDocument();
  });

  it('shows only the skeleton while the retry for the failed page runs', async () => {
    let page1Calls = 0;
    mock.onGet('/pets').reply((config) => {
      if (config.params.page === 0) return [200, firstPage];
      page1Calls += 1;
      return page1Calls === 1 ? [500] : new Promise(() => {});
    });
    const user = userEvent.setup();
    const { container } = renderList();

    expect(await screen.findByText('Lupita')).toBeInTheDocument();
    act(() => mockAllIsIntersecting(true));
    expect(await screen.findByText(NEXT_PAGE_ERROR)).toBeInTheDocument();

    act(() => mockAllIsIntersecting(false));
    act(() => mockAllIsIntersecting(true));
    expect(page1Calls).toBe(1);

    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    await waitFor(() => expect(page1Calls).toBe(2));
    expect(screen.queryByText(NEXT_PAGE_ERROR)).not.toBeInTheDocument();
    expect(container.querySelector('[data-slot="skeleton"]')).toBeInTheDocument();
    expect(screen.getByText('Lupita')).toBeInTheDocument();
  });

  it('resumes loading on its own once the next page error clears', async () => {
    let page1Calls = 0;
    mock.onGet('/pets').reply((config) => {
      if (config.params.page === 0) return [200, firstPage];
      page1Calls += 1;
      return page1Calls === 1 ? [500] : [200, { _embedded: { pets: [pet('b1c2d3e4-0000-4000-8000-000000000002', 'Thor')] }, page: { size: 4, totalElements: 5, totalPages: 2, number: 1 } }];
    });
    renderList();

    expect(await screen.findByText('Lupita')).toBeInTheDocument();
    act(() => mockAllIsIntersecting(true));
    expect(await screen.findByText(NEXT_PAGE_ERROR)).toBeInTheDocument();

    await act(() => queryClient.refetchQueries());

    expect(await screen.findByText('Thor')).toBeInTheDocument();
    expect(screen.queryByText(NEXT_PAGE_ERROR)).not.toBeInTheDocument();
  });

  it('preloads only the photos of the first row of the first page', async () => {
    const firstRowPage = {
      _embedded: {
        pets: [
          pet('ea42dc3b-312c-42b7-84e9-f058c1d1ba41', 'Lupita'),
          pet('b1c2d3e4-0000-4000-8000-000000000003', 'Nina'),
          pet('b1c2d3e4-0000-4000-8000-000000000004', 'Bento'),
        ],
      },
      page: { size: 4, totalElements: 5, totalPages: 2, number: 0 },
    };
    mock.onGet('/pets').reply((config) =>
      config.params.page === 0
        ? [200, firstRowPage]
        : [200, { _embedded: { pets: [pet('b1c2d3e4-0000-4000-8000-000000000002', 'Thor')] }, page: { size: 4, totalElements: 5, totalPages: 2, number: 1 } }]
    );
    renderList();

    expect(await screen.findByText('Lupita')).toBeInTheDocument();
    act(() => mockAllIsIntersecting(true));
    expect(await screen.findByText('Thor')).toBeInTheDocument();

    const photo = (name: string) => screen.getByRole('link', { name }).querySelector('img');
    expect(window.innerWidth).toBe(1024);
    expect(photo('Lupita')).not.toHaveAttribute('loading', 'lazy');
    expect(photo('Nina')).not.toHaveAttribute('loading', 'lazy');
    expect(photo('Bento')).toHaveAttribute('loading', 'lazy');
    expect(photo('Thor')).toHaveAttribute('loading', 'lazy');
  });

  it('shows the skeleton while the first page is paused offline', () => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, networkMode: 'online' } },
    });
    onlineManager.setOnline(false);
    try {
      const { container } = renderList();

      expect(container.querySelector('[data-slot="skeleton"]')).toBeInTheDocument();
      expect(screen.queryByText(LIST_ERROR)).not.toBeInTheDocument();
    } finally {
      onlineManager.setOnline(true);
    }
  });

  it('shows the full-page error when the first page fails', async () => {
    mock.onGet('/pets').reply(500);
    renderList();

    expect(await screen.findByText(LIST_ERROR)).toBeInTheDocument();
    expect(screen.queryByText(NEXT_PAGE_ERROR)).not.toBeInTheDocument();
  });

  it('loads the list again from the full-page error with the retry button', async () => {
    const user = userEvent.setup();
    mock.onGet('/pets').replyOnce(500);
    const { container } = renderList();
    expect(await screen.findByText(LIST_ERROR)).toBeInTheDocument();

    let release: (value: [number, unknown]) => void = () => {};
    mock.onGet('/pets').replyOnce(() => new Promise((resolve) => (release = resolve)));
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    await waitFor(() => expect(screen.queryByText(LIST_ERROR)).not.toBeInTheDocument());
    expect(container.querySelector('[data-slot="skeleton"]')).toBeInTheDocument();

    await act(async () => release([200, firstPage]));
    expect(await screen.findByText('Lupita')).toBeInTheDocument();
  });

  it('keeps the loaded pets without an error message when a background refetch fails', async () => {
    mock.onGet('/pets').replyOnce(200, firstPage);
    renderList();
    expect(await screen.findByText('Lupita')).toBeInTheDocument();

    mock.onGet('/pets').reply(500);
    await act(async () => {
      await queryClient.refetchQueries();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(queryClient.getQueryState(petQueries.list({}, 4).queryKey)?.status).toBe('error');

    expect(screen.getByText('Lupita')).toBeInTheDocument();
    expect(screen.queryByText(LIST_ERROR)).not.toBeInTheDocument();
    expect(screen.queryByText(NEXT_PAGE_ERROR)).not.toBeInTheDocument();
  });
});
