import { act, render, screen, waitFor } from '@testing-library/react';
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

  afterEach(() => {
    window.history.replaceState(null, '', '/');
  });

  function goBackTo(url: string) {
    window.history.replaceState(null, '', url);
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate'));
    });
  }

  it('labels each filter', () => {
    render(<PetListFilter searchParams={{}} />);

    for (const label of ['Espécie', 'Sexo', 'Idade', 'Peso']) {
      expect(screen.getByRole('combobox', { name: label })).toBeInTheDocument();
    }
  });

  it('offers every species the API accepts', async () => {
    const user = userEvent.setup();
    render(<PetListFilter searchParams={{}} />);

    await user.click(screen.getByRole('combobox', { name: 'Espécie' }));

    for (const species of ['Cão', 'Gato', 'Pássaro', 'Réptil', 'Peixe']) {
      expect(await screen.findByRole('option', { name: species })).toBeInTheDocument();
    }
  });

  it('pushes the chosen filters to the URL', async () => {
    const user = userEvent.setup();
    render(<PetListFilter searchParams={{}} />);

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
    render(<PetListFilter searchParams={{}} />);

    await choose(user, 'Espécie', 'Cão');
    await choose(user, 'Espécie', 'Todos');
    await user.click(screen.getByRole('button', { name: /Pesquisar/ }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalled();
    });
    expect(mockPush.mock.calls[0][0]).not.toContain('species');
    expect(mockPush.mock.calls[0][0]).not.toContain('__all__');
  });

  it('shows "Todos" on every filter when the URL has no filters', () => {
    render(<PetListFilter searchParams={{}} />);

    for (const label of ['Espécie', 'Sexo', 'Idade', 'Peso']) {
      expect(screen.getByRole('combobox', { name: label })).toHaveTextContent('Todos');
    }
  });

  it('starts from the filters in the URL and keeps them on the next search', async () => {
    const user = userEvent.setup();
    render(<PetListFilter searchParams={{ species: 'Gato', gender: 'Fêmea' }} />);

    expect(screen.getByRole('combobox', { name: 'Espécie' })).toHaveTextContent('Gato');
    expect(screen.getByRole('combobox', { name: 'Sexo' })).toHaveTextContent('Fêmea');

    await choose(user, 'Peso', '0-5 kg');
    await user.click(screen.getByRole('button', { name: /Pesquisar/ }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        `/?${new URLSearchParams({ species: 'Gato', gender: 'Fêmea', weightRange: '0-5 kg' })}`
      );
    });
  });

  it('resyncs with the URL when the search params change', () => {
    const { rerender } = render(<PetListFilter searchParams={{ species: 'Gato' }} />);

    rerender(<PetListFilter searchParams={{ species: 'Cão' }} />);

    expect(screen.getByRole('combobox', { name: 'Espécie' })).toHaveTextContent('Cão');
  });

  it('opens and closes the filter panel from the mobile button', async () => {
    const user = userEvent.setup();
    render(<PetListFilter searchParams={{}} />);

    const toggle = screen.getByRole('button', { name: 'Filtros' });
    const panel = document.getElementById(toggle.getAttribute('aria-controls')!)!;
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(panel).toHaveClass('hidden');
    expect(panel).toContainElement(screen.getByRole('combobox', { name: 'Espécie' }));

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(panel).not.toHaveClass('hidden');

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(panel).toHaveClass('hidden');
  });

  it('counts the filters applied in the URL on the mobile button', () => {
    render(<PetListFilter searchParams={{ species: 'Gato', weightRange: '0-5 kg' }} />);

    expect(screen.getByRole('button', { name: 'Filtros (2)' })).toBeInTheDocument();
  });

  it('closes the mobile panel and returns focus to its button after searching', async () => {
    const user = userEvent.setup();
    render(<PetListFilter searchParams={{}} />);

    const toggle = screen.getByRole('button', { name: 'Filtros' });
    await user.click(toggle);
    await user.click(screen.getByRole('button', { name: /Pesquisar/ }));

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalled();
    });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveFocus();
  });

  it('keeps edits made while a submitted search is still loading', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<PetListFilter searchParams={{}} />);

    await choose(user, 'Espécie', 'Cão');
    await user.click(screen.getByRole('button', { name: /Pesquisar/ }));
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalled();
    });
    await choose(user, 'Sexo', 'Fêmea');

    rerender(<PetListFilter searchParams={{ species: 'Cão' }} />);

    expect(screen.getByRole('combobox', { name: 'Espécie' })).toHaveTextContent('Cão');
    expect(screen.getByRole('combobox', { name: 'Sexo' })).toHaveTextContent('Fêmea');
  });

  it('drops unsubmitted edits on Back even when the filters in the URL stay the same', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<PetListFilter searchParams={{ species: 'Gato' }} />);

    await user.click(screen.getByRole('button', { name: /Pesquisar/ }));
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(`/?${new URLSearchParams({ species: 'Gato' })}`);
    });
    await choose(user, 'Sexo', 'Fêmea');

    goBackTo('/?species=Gato&utm_source=x');
    rerender(<PetListFilter searchParams={{ species: 'Gato' }} />);

    expect(screen.getByRole('combobox', { name: 'Espécie' })).toHaveTextContent('Gato');
    expect(screen.getByRole('combobox', { name: 'Sexo' })).toHaveTextContent('Todos');
  });

  it('keeps unsubmitted edits when only the hash changes', async () => {
    const user = userEvent.setup();
    render(<PetListFilter searchParams={{}} />);

    await choose(user, 'Sexo', 'Fêmea');
    goBackTo('/#');

    expect(screen.getByRole('combobox', { name: 'Sexo' })).toHaveTextContent('Fêmea');
  });

  it('resyncs when Back lands on the values of a search that is still loading', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<PetListFilter searchParams={{}} />);

    await choose(user, 'Espécie', 'Cão');
    await user.click(screen.getByRole('button', { name: /Pesquisar/ }));
    await waitFor(() => {
      expect(mockPush).toHaveBeenCalled();
    });
    await choose(user, 'Sexo', 'Fêmea');

    goBackTo('/?species=C%C3%A3o');
    rerender(<PetListFilter searchParams={{ species: 'Cão' }} />);

    expect(screen.getByRole('combobox', { name: 'Sexo' })).toHaveTextContent('Todos');
  });
});
