import { render, screen } from '@testing-library/react';
import ChooseProfilePage, { metadata } from './page';

jest.mock('../../_widgets/layouts', () => ({
  HorizontalLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

jest.mock('./_components/choose-profile-content', () => ({
  __esModule: true,
  default: ({ redirectTo }: { redirectTo: string }) => <p>{`redirectTo=${redirectTo}`}</p>,
}));

async function renderPage(params: { redirect?: string | string[] }) {
  render(await ChooseProfilePage({ searchParams: Promise.resolve(params) }));
}

describe('ChooseProfilePage', () => {
  it('sets the tab title', () => {
    expect(metadata.title).toBe('Buddy | Tipo de perfil');
  });

  it('passes a same-site destination to the content', async () => {
    await renderPage({ redirect: '/pet/details?id=7' });

    expect(screen.getByText('redirectTo=/pet/details?id=7')).toBeInTheDocument();
  });

  it.each([
    { redirect: 'https://evil.com' },
    { redirect: '//evil.com' },
    { redirect: '/auth/choose-profile' },
    { redirect: '/auth/login?redirect=/pet' },
    { redirect: ['/a', '/b'] },
    {},
  ])('passes / to the content for %p', async (params) => {
    await renderPage(params);

    expect(screen.getByText('redirectTo=/')).toBeInTheDocument();
  });
});
