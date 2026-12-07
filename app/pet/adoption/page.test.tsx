import { render, screen } from '@testing-library/react';
import AdoptionPage, { metadata } from './page';

jest.mock('next/navigation', () => ({
  notFound: jest.fn(() => {
    throw new Error('NEXT_NOT_FOUND');
  }),
}));

jest.mock('../../_widgets/layouts', () => ({
  HorizontalLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

jest.mock('./_components/adoption-gate', () => ({
  __esModule: true,
  default: ({ petId }: { petId: string }) => <p>{`petId=${petId}`}</p>,
}));

const PET_ID = 'ea42dc3b-312c-42b7-84e9-f058c1d1ba41';

async function renderPage(params: { id?: string | string[]; name?: string }) {
  render(await AdoptionPage({ searchParams: Promise.resolve(params) }));
}

describe('AdoptionPage', () => {
  it('passes a valid id to the gate', async () => {
    await renderPage({ id: PET_ID });

    expect(screen.getByText(`petId=${PET_ID}`)).toBeInTheDocument();
  });

  it('ignores the old name and gender parameters', async () => {
    await renderPage({ id: PET_ID, name: 'Rex' });

    expect(screen.getByText(`petId=${PET_ID}`)).toBeInTheDocument();
  });

  it.each([{}, { id: '' }, { id: 'not-a-uuid' }, { id: [PET_ID, PET_ID] }])(
    'shows the not found page for %p',
    async (params) => {
      await expect(renderPage(params)).rejects.toThrow('NEXT_NOT_FOUND');
    }
  );

  it('has its own metadata', () => {
    expect(metadata).toEqual({ title: 'Buddy | Adoção', description: 'Pedido de adoção' });
  });
});
