import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Pet } from '@/app/_entities/pet/model';
import PetDetailsImgageGallery from './pet-details-image-gallery';

const AVATAR = 'https://res.cloudinary.com/demo/image/upload/avatar.jpg';
const PHOTO_1 = 'https://res.cloudinary.com/demo/image/upload/photo-1.jpg';
const PHOTO_2 = 'https://res.cloudinary.com/demo/image/upload/photo-2.jpg';

const petWith = (avatar: string | null, imageUrls: (string | null)[]) =>
  ({
    id: 'ea42dc3b-312c-42b7-84e9-f058c1d1ba41',
    name: 'Lupita',
    avatar,
    images: imageUrls.map((imageUrl) => ({ imageUrl })),
  }) as unknown as Pet;

const mainPhoto = () => screen.getByRole('img', { name: 'Foto de Lupita' });
const thumbnail = (n: number) =>
  screen.getByRole('button', { name: `Mostrar foto ${n} de Lupita` });

// next/jest replaces every .webp import with { src: '/img.jpg' }, so the fallback shows up as img.jpg.
describe('PetDetailsImgageGallery', () => {
  it('renders one button per good photo and no button for empty slots', () => {
    render(<PetDetailsImgageGallery pet={petWith(AVATAR, [PHOTO_1, null])} />);

    expect(screen.getAllByRole('button')).toHaveLength(2);
    expect(thumbnail(1)).toBeInTheDocument();
    expect(thumbnail(2)).toBeInTheDocument();
    expect(mainPhoto()).toHaveAttribute(
      'src',
      expect.stringContaining('avatar.jpg')
    );
  });

  it('switches the main photo on click and with the keyboard', async () => {
    const user = userEvent.setup();
    render(
      <PetDetailsImgageGallery pet={petWith(AVATAR, [PHOTO_1, PHOTO_2])} />
    );

    expect(thumbnail(1)).toHaveAttribute('aria-pressed', 'true');

    await user.click(thumbnail(2));
    expect(mainPhoto()).toHaveAttribute(
      'src',
      expect.stringContaining('photo-1.jpg')
    );
    expect(thumbnail(1)).toHaveAttribute('aria-pressed', 'false');
    expect(thumbnail(2)).toHaveAttribute('aria-pressed', 'true');

    thumbnail(3).focus();
    await user.keyboard('{Enter}');
    expect(mainPhoto()).toHaveAttribute(
      'src',
      expect.stringContaining('photo-2.jpg')
    );

    thumbnail(1).focus();
    await user.keyboard(' ');
    expect(mainPhoto()).toHaveAttribute(
      'src',
      expect.stringContaining('avatar.jpg')
    );
  });

  it('shows the default main photo when the avatar is missing', () => {
    render(<PetDetailsImgageGallery pet={petWith(null, [])} />);

    expect(screen.queryAllByRole('button')).toHaveLength(0);
    expect(mainPhoto()).toHaveAttribute(
      'src',
      expect.stringContaining('img.jpg')
    );
  });

  it('starts on the first good photo when the avatar is missing', () => {
    render(<PetDetailsImgageGallery pet={petWith(null, [PHOTO_1])} />);

    expect(mainPhoto()).toHaveAttribute(
      'src',
      expect.stringContaining('photo-1.jpg')
    );
    expect(thumbnail(2)).toHaveAttribute('aria-pressed', 'true');
  });

  it('moves the main photo to the next good one when it fails to load', () => {
    render(<PetDetailsImgageGallery pet={petWith(AVATAR, [PHOTO_1])} />);

    fireEvent.error(mainPhoto());

    expect(mainPhoto()).toHaveAttribute(
      'src',
      expect.stringContaining('photo-1.jpg')
    );
  });

  it('skips photos from a host outside Cloudinary', () => {
    render(
      <PetDetailsImgageGallery
        pet={petWith('https://example.com/a.jpg', [
          'https://example.com/b.jpg',
          PHOTO_1,
        ])}
      />
    );

    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(thumbnail(3)).toBeInTheDocument();
    expect(mainPhoto()).toHaveAttribute(
      'src',
      expect.stringContaining('photo-1.jpg')
    );
  });

  it('drops the selected photo when the pet no longer has it', async () => {
    const user = userEvent.setup();
    const { rerender } = render(
      <PetDetailsImgageGallery pet={petWith(AVATAR, [PHOTO_1])} />
    );

    await user.click(thumbnail(2));
    rerender(<PetDetailsImgageGallery pet={petWith(AVATAR, [])} />);

    expect(mainPhoto()).toHaveAttribute(
      'src',
      expect.stringContaining('avatar.jpg')
    );
  });

  it('shows the default main photo when every photo fails to load', () => {
    render(<PetDetailsImgageGallery pet={petWith(AVATAR, [])} />);

    fireEvent.error(mainPhoto());

    expect(mainPhoto()).not.toHaveAttribute(
      'src',
      expect.stringContaining('/_next/image')
    );

    expect(mainPhoto()).toHaveAttribute(
      'src',
      expect.stringContaining('img.jpg')
    );
    expect(mainPhoto()).not.toHaveAttribute(
      'src',
      expect.stringContaining('avatar.jpg')
    );
  });

  it('removes the button of a thumbnail that fails to load', () => {
    render(<PetDetailsImgageGallery pet={petWith(AVATAR, [PHOTO_1])} />);

    fireEvent.error(thumbnail(2).querySelector('img')!);

    expect(
      screen.queryByRole('button', { name: 'Mostrar foto 2 de Lupita' })
    ).not.toBeInTheDocument();
    expect(thumbnail(1)).toBeInTheDocument();
  });

  it('removes every button that shares a url that failed', () => {
    render(
      <PetDetailsImgageGallery pet={petWith(AVATAR, [AVATAR, PHOTO_1])} />
    );

    fireEvent.error(thumbnail(2).querySelector('img')!);

    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(thumbnail(3)).toBeInTheDocument();
    expect(mainPhoto()).toHaveAttribute(
      'src',
      expect.stringContaining('photo-1.jpg')
    );
  });
});
