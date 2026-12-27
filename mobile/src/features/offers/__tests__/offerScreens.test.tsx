import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, userEvent, waitFor } from '@testing-library/react-native';

import {
  publicCatalogRepository,
  type BuyerCategory,
  type BuyerOffer,
  type OfferDetails,
} from '@/data/repositories/publicCatalogRepository';

import HomeScreen from '@/app/(tabs)/index';
import { supabase } from '@/data/supabase/client';
import { createQueryBuilder, type SupabaseMock } from '@/test-utils/supabaseMock';

import CategoriesScreen from '../screens/Categories/CategoriesScreen';
import OfferListScreen from '../screens/OfferList/OfferListScreen';
import PromotionDetailsScreen from '../screens/PromotionDetails/PromotionDetailsScreen';
import ReservableDetailsScreen from '../screens/ReservableDetails/ReservableDetailsScreen';

jest.mock('@/data/supabase/client', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  supabase: require('@/test-utils/supabaseMock').createSupabaseMock(),
}));

jest.mock('@/data/repositories/publicCatalogRepository', () => ({
  publicCatalogRepository: {
    getCategories: jest.fn(),
    getOffers: jest.fn(),
    getById: jest.fn(),
  },
}));

const mockRouter = {
  push: jest.fn(),
};

jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
}));

const mockSupabase = supabase as unknown as SupabaseMock;

const mockRepository = publicCatalogRepository as unknown as {
  getCategories: jest.Mock<() => Promise<BuyerCategory[]>>;
  getOffers: jest.Mock<
    (slug: string, search?: string, type?: string) => Promise<BuyerOffer[]>
  >;
  getById: jest.Mock<(id: string) => Promise<OfferDetails | null>>;
};

const categories: BuyerCategory[] = [
  {
    id: 'c1',
    name: 'Hrana in pijača',
    slug: 'food-and-drinks',
    icon: null,
    iconIndex: 0,
  },
  {
    id: 'c2',
    name: 'Moda in obutev',
    slug: 'fashion',
    icon: null,
    iconIndex: 1,
  },
];

const offers: BuyerOffer[] = [
  {
    id: 'r1',
    type: 'RESERVABLE',
    title: 'Paket svežega peciva',
    businessName: 'Pekarna Zlato Zrno',
    originalPrice: 8,
    discountedPrice: 4,
    discountPercentage: 50,
    quantity: 12,
    imageUrl: null,
  },
  {
    id: 'p1',
    type: 'PROMOTION',
    title: 'Druga kava za polovično ceno',
    businessName: 'Kavarna Aroma',
    originalPrice: null,
    discountedPrice: null,
    discountPercentage: 50,
    quantity: null,
    imageUrl: null,
  },
];

function createDetails(
  overrides: Partial<OfferDetails> = {}
): OfferDetails {
  return {
    id: 'r1',
    type: 'RESERVABLE',
    title: 'Paket svežega peciva',
    description: 'Mešano pecivo dneva.',
    terms: 'Prevzem samo v izbranem terminu.',
    discountPercentage: 50,
    originalPrice: 8,
    discountedPrice: 4,
    currency: 'EUR',
    validUntil: '2026-12-31T18:00:00Z',
    imageUrl: null,
    businessId: 'b1',
    businessName: 'Pekarna Zlato Zrno',
    locationName: 'Pekarna Center',
    streetAddress: 'Glavni trg 5',
    city: 'Maribor',
    postalCode: '2000',
    countryCode: 'SI',
    availableQuantity: 12,
    maxQuantityPerUser: null,
    pickupSlots: [
      {
        id: 's1',
        startsAt: '2026-12-20T09:00:00Z',
        endsAt: '2026-12-20T11:00:00Z',
      },
    ],
    ...overrides,
  };
}

function signedOut() {
  mockSupabase.auth.getUser.mockResolvedValue({
    data: { user: null },
    error: null,
  });
}

function signedIn() {
  mockSupabase.auth.getUser.mockResolvedValue({
    data: { user: { id: 'user-1' } },
    error: null,
  });
}

beforeEach(() => {
  jest.clearAllMocks();
  signedOut();
});

describe('CategoriesScreen', () => {
  it('naloži kategorije in ob izbiri pokliče onSelectCategory', async () => {
    const user = userEvent.setup();
    const onSelectCategory = jest.fn();

    mockRepository.getCategories.mockResolvedValue(categories);

    await render(
      <CategoriesScreen onSelectCategory={onSelectCategory} />
    );

    expect(
      await screen.findByText('Hrana in pijača')
    ).toBeOnTheScreen();

    await user.press(screen.getByText('Moda in obutev'));

    expect(onSelectCategory).toHaveBeenCalledWith(categories[1]);
  });

  it('filtrira kategorije po iskalnem nizu', async () => {
    mockRepository.getCategories.mockResolvedValue(categories);

    await render(
      <CategoriesScreen onSelectCategory={() => {}} />
    );

    await screen.findByText('Hrana in pijača');

    await fireEvent.changeText(
      screen.getByLabelText('Iskanje ponudb'),
      'moda'
    );

    expect(
      screen.queryByText('Hrana in pijača')
    ).not.toBeOnTheScreen();

    expect(
      screen.getByText('Moda in obutev')
    ).toBeOnTheScreen();
  });

  it('pri iskanju brez zadetkov prikaže prazno stanje', async () => {
    mockRepository.getCategories.mockResolvedValue(categories);

    await render(
      <CategoriesScreen onSelectCategory={() => {}} />
    );

    await screen.findByText('Hrana in pijača');

    await fireEvent.changeText(
      screen.getByLabelText('Iskanje ponudb'),
      'xyz'
    );

    expect(
      screen.getByText('Nobena kategorija ne ustreza iskanju.')
    ).toBeOnTheScreen();
  });

  it('ob napaki prikaže sporočilo o napaki', async () => {
    mockRepository.getCategories.mockRejectedValue(
      new Error('network')
    );

    await render(
      <CategoriesScreen onSelectCategory={() => {}} />
    );

    expect(
      await screen.findByText('Kategorij ni bilo mogoče naložiti.')
    ).toBeOnTheScreen();
  });
});

describe('OfferListScreen', () => {
  it('prikaže rezervacijske in promocijske ponudbe izbrane kategorije', async () => {
    mockRepository.getOffers.mockResolvedValue(offers);

    await render(
      <OfferListScreen category={categories[0]} onBack={() => {}} />
    );

    expect(
      await screen.findByText('Najdenih ponudb: 2')
    ).toBeOnTheScreen();

    expect(
      screen.getByText('Rezervacijske ponudbe (1)')
    ).toBeOnTheScreen();

    expect(
      screen.getByText('Akcije (1)')
    ).toBeOnTheScreen();

    expect(
      screen.getByTestId('reservable-carousel')
    ).toBeOnTheScreen();

    expect(
      screen.queryByTestId('filtered-offer-grid')
    ).not.toBeOnTheScreen();

    expect(mockRepository.getOffers).toHaveBeenCalledWith(
      'food-and-drinks',
      '',
      undefined
    );
  });

  it('filter vrste ponovno naloži ponudbe', async () => {
    const user = userEvent.setup();

    mockRepository.getOffers.mockResolvedValue(offers);

    await render(
      <OfferListScreen category={categories[0]} onBack={() => {}} />
    );

    await screen.findByText('Najdenih ponudb: 2');

    mockRepository.getOffers.mockResolvedValue([offers[1]]);

    await user.press(
      screen.getByRole('button', { name: 'Akcije' })
    );

    await waitFor(() =>
      expect(mockRepository.getOffers).toHaveBeenLastCalledWith(
        'food-and-drinks',
        '',
        'PROMOTION'
      )
    );

    expect(
      await screen.findByText('Najdenih ponudb: 1')
    ).toBeOnTheScreen();

    expect(
      screen.queryByText(/Rezervacijske ponudbe/)
    ).not.toBeOnTheScreen();

    expect(
      screen.getByTestId('filtered-offer-grid')
    ).toBeOnTheScreen();

    expect(
      screen.queryByTestId('reservable-carousel')
    ).not.toBeOnTheScreen();
  });

  it('iskanje pošlje iskalni niz po kratkem zamiku', async () => {
    mockRepository.getOffers.mockResolvedValue(offers);

    await render(
      <OfferListScreen category={categories[0]} onBack={() => {}} />
    );

    await screen.findByText('Najdenih ponudb: 2');

    await fireEvent.changeText(
      screen.getByLabelText('Iskanje ponudb'),
      'kava'
    );

    await waitFor(() =>
      expect(mockRepository.getOffers).toHaveBeenLastCalledWith(
        'food-and-drinks',
        'kava',
        undefined
      )
    );
  });

  it('brez zadetkov prikaže prazno stanje, ob napaki pa sporočilo o napaki', async () => {
    mockRepository.getOffers.mockResolvedValue([]);

    const { unmount } = await render(
      <OfferListScreen category={categories[0]} onBack={() => {}} />
    );

    expect(
      await screen.findByText('Ni rezultatov')
    ).toBeOnTheScreen();

    await unmount();

    mockRepository.getOffers.mockRejectedValue(
      new Error('network')
    );

    await render(
      <OfferListScreen category={categories[0]} onBack={() => {}} />
    );

    expect(
      await screen.findByText('Napaka pri iskanju')
    ).toBeOnTheScreen();
  });

  it('gumb nazaj pokliče onBack', async () => {
    const user = userEvent.setup();
    const onBack = jest.fn();

    mockRepository.getOffers.mockResolvedValue(offers);

    await render(
      <OfferListScreen category={categories[0]} onBack={onBack} />
    );

    await screen.findByText('Najdenih ponudb: 2');

    await user.press(
      screen.getByText('‹ Nazaj na kategorije')
    );

    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('izbira promocijske ponudbe odpre njene podrobnosti', async () => {
    const user = userEvent.setup();

    mockRepository.getOffers.mockResolvedValue(offers);

    mockRepository.getById.mockResolvedValue(
      createDetails({
        id: 'p1',
        type: 'PROMOTION',
        title: 'Druga kava za polovično ceno',
      })
    );

    await render(
      <OfferListScreen category={categories[0]} onBack={() => {}} />
    );

    await screen.findByText('Najdenih ponudb: 2');

    await user.press(
      screen.getByText('Druga kava za polovično ceno')
    );

    expect(
      await screen.findByText('Brez rezervacije')
    ).toBeOnTheScreen();

    expect(mockRepository.getById).toHaveBeenCalledWith('p1');
  });

  it('filter rezervacijskih ponudb prikaže ponudbe v mreži', async () => {
    const user = userEvent.setup();

    mockRepository.getOffers.mockResolvedValue(offers);

    await render(
      <OfferListScreen category={categories[0]} onBack={() => {}} />
    );

    await screen.findByText('Najdenih ponudb: 2');

    mockRepository.getOffers.mockResolvedValue([offers[0]]);

    await user.press(
      screen.getByRole('button', { name: 'Rezervacijske' })
    );

    expect(
      await screen.findByText('Najdenih ponudb: 1')
    ).toBeOnTheScreen();

    expect(mockRepository.getOffers).toHaveBeenLastCalledWith(
      'food-and-drinks',
      '',
      'RESERVABLE'
    );

    expect(
      screen.getByTestId('filtered-offer-grid')
    ).toBeOnTheScreen();

    expect(
      screen.queryByTestId('reservable-carousel')
    ).not.toBeOnTheScreen();
  });
});

describe('PromotionDetailsScreen', () => {
  const promotion = createDetails({
    id: 'p1',
    type: 'PROMOTION',
    title: 'Druga kava za polovično ceno',
    originalPrice: null,
    discountedPrice: null,
    availableQuantity: null,
    pickupSlots: [],
  });

  it('prikaže podrobnosti, razširljive pogoje in naslov', async () => {
    const user = userEvent.setup();

    mockRepository.getById.mockResolvedValue(promotion);

    await render(
      <PromotionDetailsScreen offerId="p1" onBack={() => {}} />
    );

    expect(
      await screen.findByText('Druga kava za polovično ceno')
    ).toBeOnTheScreen();

    expect(
      screen.getByText('Pekarna Zlato Zrno')
    ).toBeOnTheScreen();

    expect(
      screen.getByText('Glavni trg 5, 2000, Maribor, SI')
    ).toBeOnTheScreen();

    expect(
      screen.queryByText('Prevzem samo v izbranem terminu.')
    ).not.toBeOnTheScreen();

    await user.press(screen.getByText('Pogoji akcije'));

    expect(
      screen.getByText('Prevzem samo v izbranem terminu.')
    ).toBeOnTheScreen();

    await user.press(screen.getByText('Pogoji akcije'));

    expect(
      screen.queryByText('Prevzem samo v izbranem terminu.')
    ).not.toBeOnTheScreen();
  });

  it('za neobstoječo ponudbo prikaže obvestilo o nerazpoložljivosti', async () => {
    mockRepository.getById.mockResolvedValue(null);

    await render(
      <PromotionDetailsScreen offerId="x" onBack={() => {}} />
    );

    expect(
      await screen.findByText('Ponudba ni na voljo')
    ).toBeOnTheScreen();
  });

  it('gost mora za shranjevanje ponudbe biti prijavljen', async () => {
    const user = userEvent.setup();

    mockRepository.getById.mockResolvedValue(promotion);

    await render(
      <PromotionDetailsScreen offerId="p1" onBack={() => {}} />
    );

    await screen.findByText('Druga kava za polovično ceno');

    await user.press(
      screen.getByLabelText('Shrani ponudbo')
    );

    expect(
      await screen.findByText('Za shranjevanje ponudbe se prijavi.')
    ).toBeOnTheScreen();

    expect(mockSupabase.from).not.toHaveBeenCalled();
  });

  it('prijavljen uporabnik shrani ponudbo in sledi trgovini', async () => {
    const user = userEvent.setup();

    signedIn();

    mockRepository.getById.mockResolvedValue(promotion);

    const savedOffers = createQueryBuilder({
      data: null,
      error: null,
    });

    const favorites = createQueryBuilder({
      data: null,
      error: null,
    });

    mockSupabase.from.mockImplementation((table: unknown) =>
      table === 'saved_offers' ? savedOffers : favorites
    );

    await render(
      <PromotionDetailsScreen offerId="p1" onBack={() => {}} />
    );

    await screen.findByText('Druga kava za polovično ceno');

    await user.press(
      screen.getByLabelText('Shrani ponudbo')
    );

    expect(
      await screen.findByText('Ponudba je shranjena.')
    ).toBeOnTheScreen();

    expect(savedOffers.insert).toHaveBeenCalledWith({
      user_id: 'user-1',
      offer_id: 'p1',
    });

    await user.press(screen.getByText('Sledi'));

    expect(
      await screen.findByText('Zdaj slediš trgovini.')
    ).toBeOnTheScreen();

    expect(favorites.insert).toHaveBeenCalledWith({
      user_id: 'user-1',
      business_id: 'b1',
    });
  });

  it('»Kako do tja?« odpre prikaz poti do akcije', async () => {
    const user = userEvent.setup();

    mockRepository.getById.mockResolvedValue(promotion);

    await render(
      <PromotionDetailsScreen offerId="p1" onBack={() => {}} />
    );

    await screen.findByText('Druga kava za polovično ceno');

    await user.press(
      screen.getByText('Kako do tja?')
    );

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/route',
      params: {
        offerId: promotion.id,
        businessName: promotion.businessName,
        address: 'Glavni trg 5, 2000, Maribor, SI',
        offerKind: 'PROMOTION',
      },
    });
  });

  it('gumb nazaj pokliče onBack', async () => {
    const user = userEvent.setup();
    const onBack = jest.fn();

    mockRepository.getById.mockResolvedValue(promotion);

    await render(
      <PromotionDetailsScreen offerId="p1" onBack={onBack} />
    );

    await screen.findByText('Druga kava za polovično ceno');

    await user.press(screen.getByLabelText('Nazaj'));

    expect(onBack).toHaveBeenCalledTimes(1);
  });
});

describe('ReservableDetailsScreen', () => {
  it('prikaže ceno, prihranek, zalogo in najbližji termin', async () => {
    mockRepository.getById.mockResolvedValue(createDetails());

    await render(
      <ReservableDetailsScreen offerId="r1" onBack={() => {}} />
    );

    expect(
      await screen.findByText('Paket svežega peciva')
    ).toBeOnTheScreen();

    expect(
      screen.getByText('Prihraniš 4,00 €')
    ).toBeOnTheScreen();

    expect(
      screen.getByText('Še 12 kosov')
    ).toBeOnTheScreen();

    expect(
      screen.getByText('Najbližji termin prevzema')
    ).toBeOnTheScreen();

    expect(
      screen.getByLabelText('Rezerviraj ponudbo')
    ).toBeEnabled();
  });

  it('gumb Rezerviraj preda ID ponudbe', async () => {
    const user = userEvent.setup();
    const onReserve = jest.fn();

    mockRepository.getById.mockResolvedValue(createDetails());

    await render(
      <ReservableDetailsScreen
        offerId="r1"
        onBack={() => {}}
        onReserve={onReserve}
      />
    );

    await screen.findByText('Paket svežega peciva');

    await user.press(
      screen.getByLabelText('Rezerviraj ponudbo')
    );

    expect(onReserve).toHaveBeenCalledWith('r1');
  });

  it('razprodane ponudbe ni mogoče rezervirati', async () => {
    mockRepository.getById.mockResolvedValue(
      createDetails({ availableQuantity: 0 })
    );

    await render(
      <ReservableDetailsScreen offerId="r1" onBack={() => {}} />
    );

    const button = await screen.findByLabelText(
      'Rezerviraj ponudbo'
    );

    expect(button).toBeDisabled();

    expect(
      screen.getAllByText('Razprodano').length
    ).toBeGreaterThan(0);
  });

  it('ponudbe brez terminov ni mogoče rezervirati', async () => {
    mockRepository.getById.mockResolvedValue(
      createDetails({ pickupSlots: [] })
    );

    await render(
      <ReservableDetailsScreen offerId="r1" onBack={() => {}} />
    );

    expect(
      await screen.findByText('Trenutno ni terminov')
    ).toBeOnTheScreen();

    expect(
      screen.getByLabelText('Rezerviraj ponudbo')
    ).toBeDisabled();

    expect(
      screen.getByText('Ni na voljo')
    ).toBeOnTheScreen();
  });

  it('promocijske ponudbe ne prikaže kot rezervacijske', async () => {
    mockRepository.getById.mockResolvedValue(
      createDetails({ type: 'PROMOTION' })
    );

    await render(
      <ReservableDetailsScreen offerId="r1" onBack={() => {}} />
    );

    expect(
      await screen.findByText('Ponudba ni na voljo')
    ).toBeOnTheScreen();
  });

  it('omogoča prikaz poti do lokacije prevzema', async () => {
    const user = userEvent.setup();

    const details = createDetails();

    mockRepository.getById.mockResolvedValue(details);

    await render(
      <ReservableDetailsScreen offerId="r1" onBack={() => {}} />
    );

    await screen.findByText('Paket svežega peciva');

    await user.press(
      screen.getByText('Kako do tja?')
    );

    expect(mockRouter.push).toHaveBeenCalledWith({
      pathname: '/route',
      params: {
        offerId: details.id,
        businessName: details.businessName,
        address: 'Glavni trg 5, 2000, Maribor, SI',
        offerKind: 'RESERVABLE',
      },
    });
  });
});

describe('Domači zaslon (app/index)', () => {
  it('izbira kategorije odpre seznam ponudb, gumb nazaj vrne na kategorije', async () => {
    const user = userEvent.setup();

    mockRepository.getCategories.mockResolvedValue(categories);
    mockRepository.getOffers.mockResolvedValue(offers);

    await render(<HomeScreen />);

    await user.press(
      await screen.findByText('Hrana in pijača')
    );

    expect(
      await screen.findByText('Najdenih ponudb: 2')
    ).toBeOnTheScreen();

    await user.press(
      screen.getByText('‹ Nazaj na kategorije')
    );

    expect(
      await screen.findByText('Kaj iščeš danes?')
    ).toBeOnTheScreen();
  });
});