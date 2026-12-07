import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RetryError from './retry-error';

describe('RetryError', () => {
  it('shows the title and the fixed text in an alert', () => {
    render(<RetryError title='Não conseguimos carregar' onRetry={jest.fn()} />);

    const alert = screen.getByRole('alert');
    expect(alert).toHaveTextContent('Não conseguimos carregar');
    expect(alert).toHaveTextContent(
      'Pode ser a conexão ou uma falha nossa. Tente de novo em instantes.'
    );
  });

  it('calls onRetry when the button is clicked', async () => {
    const onRetry = jest.fn();
    render(<RetryError title='Erro' onRetry={onRetry} />);

    await userEvent.click(screen.getByRole('button', { name: 'Tentar novamente' }));

    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
