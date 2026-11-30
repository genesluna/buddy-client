import { act, render, screen } from '@testing-library/react';
import { toast } from 'sonner';
import { Toaster } from './sonner';

describe('Toaster', () => {
  it('shows a toast message', async () => {
    render(<Toaster />);

    act(() => {
      toast.success('Cadastro enviado');
    });

    expect(await screen.findByText('Cadastro enviado')).toBeInTheDocument();
  });
});
