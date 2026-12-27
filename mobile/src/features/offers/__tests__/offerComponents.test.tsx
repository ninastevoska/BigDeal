import { describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';

import type { BuyerCategory, BuyerOffer } from '@/data/repositories/publicCatalogRepository';

import { CategoryCard } from '../components/CategoryCard';
import { OfferCard } from '../components/OfferCard';
import { getCategoryTheme } from '@/theme/categoryTheme';

function createOffer(overrides: Partial<BuyerOffer> = {}): BuyerOffer {
  return {
    id: 'offer-1',
    type: 'RESERVABLE',
    title: 'Paket svežega peciva',
    businessName: 'Pekarna Zlato Zrno',
    originalPrice: 8,
    discountedPrice: 4,
    discountPercentage: 50,
    quantity: 12,
    imageUrl: null,
    ...overrides,
  };
}

const category: BuyerCategory = {
  id: 'c1',
  name: 'Hrana in pijača',
  slug: 'food-and-drinks',
  icon: 'utensils',
  iconIndex: 0,
};

describe('CategoryCard', () => {
  it('prikaže naziv kategorije in se odzove na pritisk', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();

    await render(
      <CategoryCard category={category} onPress={onPress} />
    );

    const card = screen.getByRole('button', {
      name: 'Hrana in pijača',
    });

    expect(card).toBeOnTheScreen();

    await user.press(card);
    expect(onPress).toHaveBeenCalledTimes(1);

    expect(getCategoryTheme(category.slug).icon).toBe('utensils');
  });

  it('za neznano kategorijo uporabi nadomestno ikono', () => {
    expect(getCategoryTheme('unknown-category').icon).toBe('tag');
  });
});

describe('OfferCard', () => {
  it('rezervacijska ponudba prikaže ceni, zalogo in gumb za rezervacijo', async () => {
    await render(
      <OfferCard offer={createOffer()} businessName="Pekarna Zlato Zrno" onPress={() => { }} />
    );

    expect(screen.getByText('Paket svežega peciva')).toBeOnTheScreen();
    expect(screen.getByText('Pekarna Zlato Zrno')).toBeOnTheScreen();
    expect(screen.queryByText('-50 %')).not.toBeOnTheScreen();
    expect(screen.getByText('Rezerviraj')).toBeOnTheScreen();
    expect(screen.getByText('4,00 €')).toBeOnTheScreen();
    expect(screen.getByText('8,00 €')).toBeOnTheScreen();
    expect(screen.getByText('Na zalogi: 12')).toBeOnTheScreen();
  });

  it('razprodana ponudba prikaže oznako Razprodano', async () => {
    await render(
      <OfferCard offer={createOffer({ quantity: 0 })} businessName="Pekarna" onPress={() => { }} />
    );

    expect(screen.getByText('Razprodano')).toBeOnTheScreen();
    expect(screen.getByText('Poglej ponudbo')).toBeOnTheScreen();
    expect(screen.queryByText('Rezerviraj')).not.toBeOnTheScreen();
  });

  it('ponudba brez cene prikaže ustrezno besedilo', async () => {
    await render(
      <OfferCard
        offer={createOffer({ discountedPrice: null, originalPrice: null })}
        businessName="Pekarna"
        onPress={() => { }}
      />
    );

    expect(screen.getByText('Cena ni določena')).toBeOnTheScreen();
  });

  it('promocijska ponudba nima cen in zaloge', async () => {
    await render(
      <OfferCard
        offer={createOffer({
          type: 'PROMOTION',
          originalPrice: null,
          discountedPrice: null,
          discountPercentage: 20,
          quantity: null,
        })}
        businessName="Moda Urban"
        onPress={() => { }}
      />
    );

    expect(screen.getByText('-20 %')).toBeOnTheScreen();
    expect(screen.getByText('Poglej akcijo')).toBeOnTheScreen();
    expect(screen.queryByText('Rezerviraj')).not.toBeOnTheScreen();
    expect(screen.queryByText(/Na zalogi/)).not.toBeOnTheScreen();
  });

  it('brez slike prikaže nadomestno ikono in se odzove na pritisk', async () => {
    const user = userEvent.setup();
    const onPress = jest.fn();
    await render(<OfferCard offer={createOffer()} businessName="Pekarna" onPress={onPress} />);

    expect(
      screen.getByTestId('offer-image-placeholder')
    ).toBeOnTheScreen();

    await user.press(screen.getByText('Paket svežega peciva'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });
});