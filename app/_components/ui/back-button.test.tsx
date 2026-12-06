import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BackButton from './back-button';

const mockBack = jest.fn();
const mockPush = jest.fn();

jest.mock('next/navigation', () => ({
  useRouter: () => ({ back: mockBack, push: mockPush }),
}));

function setHistoryLength(length: number) {
  jest.spyOn(window.history, 'length', 'get').mockReturnValue(length);
}

describe('BackButton', () => {
  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('goes back when the tab has a previous page', async () => {
    setHistoryLength(2);
    render(<BackButton />);

    await userEvent.click(screen.getByRole('button', { name: 'voltar' }));

    expect(mockBack).toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();
  });

  it('goes home when the page opened in a new tab', async () => {
    setHistoryLength(1);
    render(<BackButton />);

    await userEvent.click(screen.getByRole('button', { name: 'voltar' }));

    expect(mockPush).toHaveBeenCalledWith('/');
    expect(mockBack).not.toHaveBeenCalled();
  });
});
