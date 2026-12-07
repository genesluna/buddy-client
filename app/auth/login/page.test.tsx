import { render, screen } from '@testing-library/react';
import LoginPage from './page';

jest.mock('../../_widgets/layouts', () => ({
  HorizontalLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

jest.mock('./_components/login-form', () => ({
  __esModule: true,
  default: ({ redirectTo }: { redirectTo: string }) => <p>{`redirectTo=${redirectTo}`}</p>,
}));

async function renderPage(params: { redirect?: string | string[] }) {
  render(await LoginPage({ searchParams: Promise.resolve(params) }));
}

describe('LoginPage', () => {
  it('passes a same-site destination to the form', async () => {
    await renderPage({ redirect: '/pet/adoption?id=abc' });

    expect(screen.getByText('redirectTo=/pet/adoption?id=abc')).toBeInTheDocument();
  });

  it.each([{ redirect: '//evil.com' }, { redirect: ['/a', '/b'] }, {}])(
    'passes / to the form for %p',
    async (params) => {
      await renderPage(params);

      expect(screen.getByText('redirectTo=/')).toBeInTheDocument();
    }
  );
});
