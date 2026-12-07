import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MockAdapter from 'axios-mock-adapter';
import { Component, ReactNode } from 'react';
import { Pet } from '@/app/_entities/pet/model';

jest.mock('next/navigation', () => ({
  notFound: jest.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

jest.mock('../../../_lib/api/axios-instance', () => {
  const axios = jest.requireActual('axios');
  return {
    __esModule: true,
    default: axios.create(),
  };
});

import api from '../../../_lib/api/axios-instance';
import { petQueries } from '@/app/_entities/pet/queries';
import PetDetails from './pet-details';

const PET_ID = 'ea42dc3b-312c-42b7-84e9-f058c1d1ba41';

const pet = {
  id: PET_ID,
  name: 'Lupita',
  birthDate: '2020-06-15',
  specie: 'Cão',
  gender: 'Fêmea',
  weight: 30,
  description: 'Cadela de porte médio',
  location: 'Maceió, AL',
  avatar: 'https://res.cloudinary.com/demo/image/upload/lupita.jpg',
  images: [{ imageUrl: 'https://res.cloudinary.com/demo/image/upload/lupita-1.jpg' }],
  shelterResponseCompact: {
    nameShelter: 'NEAFA',
    avatar: 'https://res.cloudinary.com/demo/image/upload/neafa.jpg',
  },
} as unknown as Pet;

class CatchNotFound extends Component<{ children: ReactNode }, { message: string | null }> {
  state = { message: null };

  static getDerivedStateFromError(error: Error) {
    return { message: error.message };
  }

  render() {
    return this.state.message ? <p>caught: {this.state.message}</p> : this.props.children;
  }
}

describe('PetDetails', () => {
  let mock: MockAdapter;
  let queryClient: QueryClient;

  beforeEach(() => {
    localStorage.clear();
    mock = new MockAdapter(api);
    queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    window.scrollTo = jest.fn();
  });

  afterEach(() => {
    jest.restoreAllMocks();
    mock.restore();
    queryClient.clear();
    localStorage.clear();
  });

  function renderDetails() {
    return render(
      <QueryClientProvider client={queryClient}>
        <CatchNotFound>
          <PetDetails petId={PET_ID} />
        </CatchNotFound>
      </QueryClientProvider>
    );
  }

  it('shows the pet', async () => {
    mock.onGet('/pets').reply(200, { _embedded: { pets: [pet] } });
    renderDetails();

    expect(await screen.findByRole('heading', { name: 'Lupita' })).toBeInTheDocument();
  });

  it('links the adoption request with only the pet id', async () => {
    mock.onGet('/pets').reply(200, { _embedded: { pets: [pet] } });
    renderDetails();

    expect(await screen.findByRole('link', { name: 'Solicitar adoção' })).toHaveAttribute(
      'href',
      `/pet/adoption?id=${PET_ID}`
    );
  });

  it('disables the adoption request for a shelter-only account', async () => {
    const shelterOnly = {
      accountId: 'acc-1',
      email: 'abrigo@example.com',
      isVerified: true,
      profiles: [{ name: 'Abrigo', description: null, profileType: 'SHELTER' }],
    };
    localStorage.setItem('buddy_session', JSON.stringify(shelterOnly));
    mock.onGet('/auth/me').reply(200, shelterOnly);
    mock.onGet('/pets').reply(200, { _embedded: { pets: [pet] } });
    renderDetails();

    expect(await screen.findByRole('button', { name: 'Solicitar adoção' })).toHaveAttribute(
      'aria-disabled',
      'true'
    );
    expect(screen.queryByRole('link', { name: 'Solicitar adoção' })).not.toBeInTheDocument();
  });

  it('keeps the loaded pet on screen when a background refetch fails', async () => {
    mock.onGet('/pets').replyOnce(200, { _embedded: { pets: [pet] } });
    renderDetails();
    expect(await screen.findByRole('heading', { name: 'Lupita' })).toBeInTheDocument();

    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    mock.onGet('/pets').reply(500);
    await act(async () => {
      await queryClient.refetchQueries();
      await new Promise((resolve) => setTimeout(resolve, 0));
    });

    expect(queryClient.getQueryState(petQueries.detail(PET_ID).queryKey)?.status).toBe('error');
    expect(screen.getByRole('heading', { name: 'Lupita' })).toBeInTheDocument();
    consoleError.mockRestore();
  });

  it('shows an error message without logging to the console when the pet fails to load', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    mock.onGet('/pets').reply(500);
    renderDetails();

    expect(await screen.findByText('Algo não saiu como esperado.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Tentar novamente' })).toBeInTheDocument();
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('loads the pet again from the error message with the retry button', async () => {
    mock.onGet('/pets').replyOnce(500);
    renderDetails();

    const retry = await screen.findByRole('button', { name: 'Tentar novamente' });
    mock.onGet('/pets').reply(200, { _embedded: { pets: [pet] } });
    await userEvent.click(retry);

    expect(await screen.findByRole('heading', { name: 'Lupita' })).toBeInTheDocument();
    expect(screen.queryByText('Algo não saiu como esperado.')).not.toBeInTheDocument();
  });

  it('shows the not found page when the API has no pet with that id', async () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    mock.onGet('/pets').reply(200, { page: { size: 20, totalElements: 0, totalPages: 0, number: 0 } });
    renderDetails();

    expect(await screen.findByText('caught: NEXT_NOT_FOUND')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Lupita' })).not.toBeInTheDocument();
    consoleError.mockRestore();
  });
});
