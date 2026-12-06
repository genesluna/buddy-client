import { render, screen } from '@testing-library/react';
import { Pet } from '@/app/_entities/pet/model';
import PetDetailsShelterCard from './pet-details-shelter-card';

const petWithShelterAvatar = (avatar: string | null) =>
  ({
    id: 'ea42dc3b-312c-42b7-84e9-f058c1d1ba41',
    name: 'Lupita',
    shelterResponseCompact: { nameShelter: 'NEAFA', avatar },
  }) as unknown as Pet;

describe('PetDetailsShelterCard', () => {
  it.each([null, ''])('shows a placeholder instead of an image when the avatar is %p', (avatar) => {
    const { container } = render(<PetDetailsShelterCard pet={petWithShelterAvatar(avatar)} />);

    expect(container.querySelector('img')).not.toBeInTheDocument();
    expect(screen.getByText('NEAFA')).toBeInTheDocument();
  });

  it('shows the shelter avatar when there is one', () => {
    render(
      <PetDetailsShelterCard
        pet={petWithShelterAvatar('https://res.cloudinary.com/demo/image/upload/neafa.jpg')}
      />
    );

    expect(screen.getByRole('img', { name: 'shelter avatar' })).toHaveAttribute(
      'src',
      expect.stringContaining('neafa.jpg')
    );
    expect(screen.getByText('NEAFA')).toBeInTheDocument();
  });
});
