import { render, screen } from '@testing-library/react';
import AdoptionPage, { metadata } from './page';

jest.mock('../../_widgets/layouts', () => ({
  HorizontalLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

jest.mock('./_components/pet-adoption-form', () => ({
  __esModule: true,
  default: ({ petId }: { petId: string }) => <p>{`petId=${petId}`}</p>,
}));

type Params = Record<string, string | string[]>;

async function renderPage(params: Params) {
  render(await AdoptionPage({ searchParams: Promise.resolve(params) }));
}

describe('AdoptionPage', () => {
  it.each<Params>([{}, { name: '' }, { name: '   ' }])(
    'shows a generic title when the name is missing (%p)',
    async (params) => {
      await renderPage(params);

      expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Adote um pet');
      expect(screen.getByText('petId=')).toBeInTheDocument();
    }
  );

  it.each([
    ['Macho', 'Rex', 'Adote o Rex'],
    ['Fêmea', 'Mel', 'Adote a Mel'],
  ])('uses the article for %s', async (gender, name, title) => {
    await renderPage({ id: '1', name, gender });

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(title);
  });

  it('uses the first value of a repeated query key', async () => {
    await renderPage({ id: ['1', '2'], name: ['Rex', 'Mel'], gender: 'Macho' });

    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Adote o Rex');
    expect(screen.getByText('petId=1')).toBeInTheDocument();
  });

  it('sets the tab title', () => {
    expect(metadata.title).toBe('Buddy | Adoção');
  });
});
