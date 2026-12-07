import { fireEvent, render, screen } from '@testing-library/react';
import { Pet } from '@/app/_entities/pet/model';
import PetListCard from './pet-list-card';

const LUPITA_URL = 'https://res.cloudinary.com/demo/image/upload/lupita.jpg';
const NEW_URL = 'https://res.cloudinary.com/demo/image/upload/lupita-2.jpg';

const petWithAvatar = (avatar: string | null) =>
  ({
    id: 'ea42dc3b-312c-42b7-84e9-f058c1d1ba41',
    name: 'Lupita',
    birthDate: '2020-06-15',
    location: 'Maceió, AL',
    avatar,
    images: [],
  }) as unknown as Pet;

// next/jest replaces every .webp import with { src: '/img.jpg' }, so the fallback shows up as img.jpg.
const photo = () => screen.getByRole('img', { name: 'Foto de Lupita' });

describe('PetListCard', () => {
  it('links to the pet details with an absolute path', () => {
    render(<PetListCard pet={petWithAvatar(LUPITA_URL)} />);

    expect(screen.getByRole('link')).toHaveAttribute(
      'href',
      '/pet/details?id=ea42dc3b-312c-42b7-84e9-f058c1d1ba41#'
    );
  });

  it('shows the pet photo with a Portuguese alt text', () => {
    render(<PetListCard pet={petWithAvatar(LUPITA_URL)} />);

    expect(photo()).toHaveAttribute(
      'src',
      expect.stringContaining('lupita.jpg')
    );
  });

  it.each([null, '', 'https://example.com/lupita.jpg'])(
    'shows the default photo when the avatar is %p',
    (avatar) => {
      render(<PetListCard pet={petWithAvatar(avatar)} />);

      expect(photo()).toHaveAttribute(
        'src',
        expect.stringContaining('img.jpg')
      );
      expect(photo()).not.toHaveAttribute(
        'src',
        expect.stringContaining('example.com')
      );
      expect(photo()).not.toHaveAttribute(
        'src',
        expect.stringContaining('/_next/image')
      );
    }
  );

  it('shows the default photo when the avatar fails to load, and the new avatar when it changes', () => {
    const { rerender } = render(
      <PetListCard pet={petWithAvatar(LUPITA_URL)} />
    );

    fireEvent.error(photo());

    expect(photo()).toHaveAttribute('src', expect.stringContaining('img.jpg'));
    expect(photo()).not.toHaveAttribute(
      'src',
      expect.stringContaining('lupita.jpg')
    );

    rerender(<PetListCard pet={petWithAvatar(NEW_URL)} />);

    expect(photo()).toHaveAttribute(
      'src',
      expect.stringContaining('lupita-2.jpg')
    );
  });
});
