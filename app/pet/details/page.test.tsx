jest.mock('next/navigation', () => ({
  notFound: jest.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

import { notFound } from 'next/navigation';
import PetDetailsPage from './page';

describe('PetDetailsPage', () => {
  beforeEach(() => {
    jest.mocked(notFound).mockClear();
  });

  it('shows the not found page when the id is missing', async () => {
    await expect(PetDetailsPage({ searchParams: Promise.resolve({}) })).rejects.toThrow(
      'NEXT_NOT_FOUND'
    );
  });

  it('shows the not found page when the id is not a UUID', async () => {
    await expect(PetDetailsPage({ searchParams: Promise.resolve({ id: 'abc' }) })).rejects.toThrow(
      'NEXT_NOT_FOUND'
    );
  });

  it('renders the page for a valid id', async () => {
    const page = await PetDetailsPage({
      searchParams: Promise.resolve({ id: 'ea42dc3b-312c-42b7-84e9-f058c1d1ba41' }),
    });

    expect(page).toBeTruthy();
    expect(notFound).not.toHaveBeenCalled();
  });
});
