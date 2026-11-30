import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PetListFilter } from './pet-list-filter';

const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: mockPush }),
}));

async function choose(user: ReturnType<typeof userEvent.setup>, label: string, option: string) {
  await user.click(screen.getByRole('combobox', { name: label }));
  await user.click(await screen.findByRole('option', { name: option }));
}

describe('PetListFilter', () => {
  beforeEach(() => {
    mockPush.mockClear();
  });

  it('labels each filter', () => {
    render(<PetListFilter />);

    for (const label of ['Espécie', 'Sexo', 'Idade', 'Peso']) {
      expect(screen.getByRole('combobox', { name: label })).toBeInTheDocument();
    }
  });

  it('pushes the chosen filters to the URL', async () => {
    const user = userEvent.setup();
    render(<PetListFilter />);

    await choose(user, 'Espécie', 'Cão');
    await choose(user, 'Sexo', 'Fêmea');
    await user.click(screen.getByRole('button', { name: /Pesquisar/ }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        `/?${new URLSearchParams({ species: 'Cão', gender: 'Fêmea' })}`
      );
    });
  });

  it('clears a filter when "Todos" is chosen', async () => {
    const user = userEvent.setup();
    render(<PetListFilter />);

    await choose(user, 'Espécie', 'Cão');
    await choose(user, 'Espécie', 'Todos');
    await user.click(screen.getByRole('button', { name: /Pesquisar/ }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalled();
    });
    expect(mockPush.mock.calls[0][0]).not.toContain('species');
    expect(mockPush.mock.calls[0][0]).not.toContain('__all__');
  });
});
