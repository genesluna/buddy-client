import React from 'react';
import Link from 'next/link';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Button } from './button';

describe('Button', () => {
  describe('as button element', () => {
    it('renders its children as the accessible name', () => {
      render(<Button>Click me</Button>);
      expect(screen.getByRole('button', { name: 'Click me' })).toBeInTheDocument();
    });

    it('renders an icon next to the text', () => {
      render(
        <Button>
          <svg data-testid='icon' />
          Submit
        </Button>
      );
      expect(screen.getByRole('button', { name: /Submit/ })).toBeInTheDocument();
      expect(screen.getByTestId('icon')).toBeInTheDocument();
    });

    it('handles click events', async () => {
      const user = userEvent.setup();
      const handleClick = jest.fn();
      render(<Button onClick={handleClick}>Click</Button>);

      await user.click(screen.getByRole('button'));
      expect(handleClick).toHaveBeenCalledTimes(1);
    });

    it('can be disabled', async () => {
      const user = userEvent.setup();
      const handleClick = jest.fn();
      render(
        <Button disabled onClick={handleClick}>
          Disabled
        </Button>
      );

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      await user.click(button);
      expect(handleClick).not.toHaveBeenCalled();
    });

    it('uses the solid style by default', () => {
      render(<Button>Solid</Button>);
      expect(screen.getByRole('button')).toHaveClass('bg-primary');
    });

    it('uses the outline style with variant outline', () => {
      render(<Button variant='outline'>Outline</Button>);
      const button = screen.getByRole('button');
      expect(button).toHaveClass('border-primary');
      expect(button).toHaveClass('bg-transparent');
    });

    it('lets className override the width', () => {
      render(<Button className='w-full'>Custom</Button>);
      expect(screen.getByRole('button')).toHaveClass('w-full');
    });

    it('supports different button types', () => {
      render(<Button type='submit'>Submit</Button>);
      expect(screen.getByRole('button')).toHaveAttribute('type', 'submit');
    });
  });

  describe('loading state', () => {
    it('shows a spinner and disables the button', () => {
      render(<Button isLoading>Entrar</Button>);
      expect(screen.getByRole('status', { name: 'Carregando' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /Entrar/ })).toBeDisabled();
    });

    it('hides the other icons while loading', () => {
      render(
        <Button isLoading>
          <svg data-testid='icon' />
          Entrar
        </Button>
      );
      expect(screen.getByRole('button')).toHaveClass(
        '[&>svg:not([data-slot=spinner])]:hidden'
      );
    });

    it('shows no spinner when not loading', () => {
      render(<Button>Entrar</Button>);
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
  });

  describe('as link element', () => {
    it('renders the child link with button styling', () => {
      render(
        <Button asChild variant='outline' className='w-auto'>
          <Link href='/'>Voltar para home</Link>
        </Button>
      );
      const link = screen.getByRole('link', { name: 'Voltar para home' });
      expect(link).toHaveAttribute('href', '/');
      expect(link).toHaveClass('border-primary');
      expect(link).toHaveClass('w-auto');
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });
  });
});
