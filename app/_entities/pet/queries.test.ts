import axios from 'axios';
import MockAdapter from 'axios-mock-adapter';
import { fetchPetById, fetchPets, fetchPetsInfinite } from './queries';
import { Pet } from './model';

const pet = {
  id: 'ea42dc3b-312c-42b7-84e9-f058c1d1ba41',
  name: 'Lupita',
  birthDate: '2020-06-15',
  specie: 'Cão',
  gender: 'Fêmea',
  weight: 30,
  description: 'Cadela de porte médio',
  location: 'Maceió, AL',
  avatar: 'https://example.com/lupita.jpg',
  images: [{ imageUrl: 'https://example.com/lupita-1.jpg' }],
  shelterResponseCompact: { nameShelter: 'NEAFA', avatar: 'https://example.com/neafa.jpg' },
} as unknown as Pet;

const page = (number: number, totalPages: number) => ({
  size: 4,
  totalElements: totalPages * 4,
  totalPages,
  number,
});

describe('pet queries', () => {
  let mock: MockAdapter;

  beforeEach(() => {
    mock = new MockAdapter(axios);
  });

  afterEach(() => {
    mock.restore();
  });

  it('reads the pet list from _embedded.pets', async () => {
    mock.onGet(/\/pets/).reply(200, { _embedded: { pets: [pet] }, page: page(0, 1) });

    await expect(fetchPets('?specie=Cão')).resolves.toEqual([pet]);
    await expect(fetchPetById(pet.id)).resolves.toEqual([pet]);
  });

  it('returns the page of pets and the next page number', async () => {
    mock.onGet(/\/pets/).reply(200, { _embedded: { pets: [pet] }, page: page(0, 2) });

    await expect(fetchPetsInfinite(0, '?', 4)).resolves.toEqual({
      data: [pet],
      currentPage: 0,
      nextPage: 1,
    });
  });

  it('returns no next page on the last page', async () => {
    mock.onGet(/\/pets/).reply(200, { _embedded: { pets: [pet] }, page: page(1, 2) });

    const result = await fetchPetsInfinite(1, '?', 4);

    expect(result.nextPage).toBeNull();
  });

  it('returns an empty list when the API sends no _embedded', async () => {
    mock.onGet(/\/pets/).reply(200, { page: page(0, 0) });

    const result = await fetchPetsInfinite(0, '?', 4);

    expect(result.data).toEqual([]);
  });
});
