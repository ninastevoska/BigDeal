import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';
import { fireEvent, render, screen, userEvent } from '@testing-library/react-native';
import type { ComponentType } from 'react';
import { Platform, Share } from 'react-native';

import {
  publicCatalogRepository,
  type BuyerOffer,
  type OfferDetails,
} from '@/data/repositories/publicCatalogRepository';
import { supabase } from '@/data/supabase/client';
import { createQueryBuilder, type SupabaseMock } from '@/test-utils/supabaseMock';

import OfferListScreen from '../screens/OfferList/OfferListScreen';
import PromotionDetailsScreen from '../screens/PromotionDetails/PromotionDetailsScreen';
import ReservableDetailsScreen from '../screens/ReservableDetails/ReservableDetailsScreen';

// Dopolnilni testi za oba zaslona s podrobnostmi: shranjevanje, sledenje,
// deljenje, slika in napake pri prijavljenem uporabniku.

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
  getOffers: jest.Mock<(slug: string, search?: string, type?: string) => Promise<BuyerOffer[]>>;
  getById: jest.Mock<(id: string) => Promise<OfferDetails | null>>;
};

function createDetails(overrides: Partial<OfferDetails> = {}): OfferDetails {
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
      { id: 's1', startsAt: '2026-12-20T09:00:00Z', endsAt: '2026-12-20T11:00:00Z' },
    ],
    ...overrides,
  };
}

type DetailsScreen = ComponentType<{ offerId: string; onBack: () => void }>;

type ScreenCase = {
  name: string;
  Screen: DetailsScreen;
  details: OfferDetails;
  followedMessage: string;
  unfollowedMessage: string;
  followError: string;
  followGuest: string;
};

const cases: ScreenCase[] = [
  {
    name: 'ReservableDetailsScreen',
    Screen: ReservableDetailsScreen,
    details: createDetails(),
    followedMessage: 'Zdaj slediš ponudniku.',
    unfollowedMessage: 'Ponudniku ne slediš več.',
    followError: 'Sledenja ni bilo mogoče spremeniti.',
    followGuest: 'Za sledenje ponudniku se prijavi.',
  },
  {
    name: 'PromotionDetailsScreen',
    Screen: PromotionDetailsScreen,
    details: createDetails({
      type: 'PROMOTION',
      originalPrice: null,
      discountedPrice: null,
      availableQuantity: null,
      pickupSlots: [],
    }),
    followedMessage: 'Zdaj slediš trgovini.',
    unfollowedMessage: 'Trgovini ne slediš več.',
    followError: 'Sledenja trgovini ni bilo mogoče spremeniti.',
    followGuest: 'Za sledenje trgovini se prijavi.',
  },
];

function signedIn() {
  mockSupabase.auth.getUser.mockResolvedValue({
    data: { user: { id: 'user-1' } },
    error: null,
  });
}

function signedOut() {
  mockSupabase.auth.getUser.mockResolvedValue({
    data: { user: null },
    error: null,
  });
}

// Tabeli saved_offers in favorite_businesses dobita vsaka svoj lažni builder.
function mockTables(saved: unknown, favorite: unknown, writeError: unknown = null) {
  const savedOffers = createQueryBuilder({
    data: null,
    error: writeError,
  });

  const favorites = createQueryBuilder({
    data: null,
    error: writeError,
  });

  savedOffers.maybeSingle.mockResolvedValue({
    data: saved,
    error: null,
  });

  favorites.maybeSingle.mockResolvedValue({
    data: favorite,
    error: null,
  });

  mockSupabase.from.mockImplementation((table: unknown) =>
    table === 'saved_offers' ? savedOffers : favorites
  );

  return { savedOffers, favorites };
}

beforeEach(() => {
  jest.clearAllMocks();
  signedOut();
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe.each(cases)('$name – dejanja prijavljenega uporabnika', (testCase) => {
  const { Screen, details } = testCase;

  async function renderLoaded() {
    mockRepository.getById.mockResolvedValue(details);

    await render(
      <Screen offerId={details.id} onBack={() => {}} />
    );

    await screen.findByText(details.title);
  }

  it('ob odprtju prikaže, da je ponudba že shranjena in trgovini že slediš', async () => {
    signedIn();

    const { savedOffers, favorites } = mockTables(
      { offer_id: 'r1' },
      { business_id: 'b1' }
    );

    await renderLoaded();

    expect(
      await screen.findByText('Slediš')
    ).toBeOnTheScreen();

    expect(
      screen.getAllByLabelText('Shrani ponudbo')[0]
    ).toBeSelected();

    expect(savedOffers.eq).toHaveBeenCalledWith('offer_id', 'r1');

    expect(favorites.eq).toHaveBeenCalledWith('business_id', 'b1');
  });

  it('odstrani shranjeno ponudbo in preneha slediti', async () => {
    const user = userEvent.setup();

    signedIn();

    const { savedOffers, favorites } = mockTables(
      { offer_id: 'r1' },
      { business_id: 'b1' }
    );

    await renderLoaded();

    await screen.findByText('Slediš');

    await user.press(
      screen.getAllByLabelText('Shrani ponudbo')[0]
    );

    expect(
      await screen.findByText('Ponudba je odstranjena iz shranjenih.')
    ).toBeOnTheScreen();

    expect(savedOffers.delete).toHaveBeenCalled();

    expect(savedOffers.eq).toHaveBeenCalledWith('user_id', 'user-1');

    await user.press(screen.getByText('Slediš'));

    expect(
      await screen.findByText(testCase.unfollowedMessage)
    ).toBeOnTheScreen();

    expect(favorites.delete).toHaveBeenCalled();

    expect(screen.getByText('Sledi')).toBeOnTheScreen();
  });

  it('shrani ponudbo in začne slediti', async () => {
    const user = userEvent.setup();

    signedIn();

    const { savedOffers, favorites } = mockTables(null, null);

    await renderLoaded();

    await user.press(
      screen.getAllByLabelText('Shrani ponudbo')[0]
    );

    expect(
      await screen.findByText('Ponudba je shranjena.')
    ).toBeOnTheScreen();

    expect(savedOffers.insert).toHaveBeenCalledWith({
      user_id: 'user-1',
      offer_id: 'r1',
    });

    await user.press(screen.getByText('Sledi'));

    expect(
      await screen.findByText(testCase.followedMessage)
    ).toBeOnTheScreen();

    expect(favorites.insert).toHaveBeenCalledWith({
      user_id: 'user-1',
      business_id: 'b1',
    });
  });

  it('napaka baze pri shranjevanju in sledenju prikaže sporočilo', async () => {
    const user = userEvent.setup();

    signedIn();

    mockTables(null, null, { message: 'permission denied' });

    await renderLoaded();

    await user.press(
      screen.getAllByLabelText('Shrani ponudbo')[0]
    );

    expect(
      await screen.findByText('Ponudbe ni bilo mogoče shraniti.')
    ).toBeOnTheScreen();

    await user.press(screen.getByText('Sledi'));

    expect(
      await screen.findByText(testCase.followError)
    ).toBeOnTheScreen();
  });

  it('gost mora biti za sledenje prijavljen', async () => {
    const user = userEvent.setup();

    await renderLoaded();

    await user.press(screen.getByText('Sledi'));

    expect(
      await screen.findByText(testCase.followGuest)
    ).toBeOnTheScreen();

    expect(mockSupabase.from).not.toHaveBeenCalled();
  });

  it('napaka pri preverjanju prijave ne skrije javne ponudbe', async () => {
    mockSupabase.auth.getUser.mockRejectedValue(
      new Error('offline')
    );

    mockRepository.getById.mockResolvedValue(details);

    await render(
      <Screen offerId={details.id} onBack={() => {}} />
    );

    expect(
      await screen.findByText(details.title)
    ).toBeOnTheScreen();

    expect(
      screen.getByText('Sledi')
    ).toBeOnTheScreen();
  });

  it('napaka pri nalaganju ponudbe prikaže obvestilo, nazaj pa deluje', async () => {
    const user = userEvent.setup();
    const onBack = jest.fn();

    mockRepository.getById.mockRejectedValue(
      new Error('network')
    );

    await render(
      <Screen offerId={details.id} onBack={onBack} />
    );

    expect(
      await screen.findByText('Ponudba ni na voljo')
    ).toBeOnTheScreen();

    await user.press(
      screen.getByText('‹ Nazaj na ponudbe')
    );

    expect(onBack).toHaveBeenCalled();
  });

  it('deli ponudbo z naslovom in trgovino', async () => {
    const user = userEvent.setup();

    const share = jest
      .spyOn(Share, 'share')
      .mockResolvedValue({
        action: 'sharedAction',
        activityType: undefined,
      });

    await renderLoaded();

    await user.press(
      screen.getByLabelText('Deli ponudbo')
    );

    expect(share).toHaveBeenCalledWith({
      message: 'Paket svežega peciva – Pekarna Zlato Zrno | BigDeal',
    });
  });

  it('če deljenje ne uspe, prikaže sporočilo', async () => {
    const user = userEvent.setup();

    jest
      .spyOn(Share, 'share')
      .mockRejectedValue(new Error('cancelled'));

    await renderLoaded();

    await user.press(
      screen.getByLabelText('Deli ponudbo')
    );

    expect(
      await screen.findByText('Deljenje trenutno ni na voljo.')
    ).toBeOnTheScreen();
  });

  it('na spletu kopira podatke o ponudbi', async () => {
  const user = userEvent.setup();

  // Simuliramo spletni brskalnik.
  jest.replaceProperty(Platform, 'OS', 'web');

  const writeText = jest.fn(async (_text: string) => {});
  const originalNavigator =
    Object.getOwnPropertyDescriptor(globalThis, 'navigator');

  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      clipboard: { writeText },
    },
  });

  try {
    await renderLoaded();

    await user.press(
      screen.getByLabelText('Deli ponudbo')
    );

    expect(writeText).toHaveBeenCalledWith(
      'Paket svežega peciva – Pekarna Zlato Zrno | BigDeal'
    );

    expect(
      await screen.findByText('Podatki o ponudbi so kopirani.')
    ).toBeOnTheScreen();

  } finally {
    // Po testu obnovimo navigator.
    if (originalNavigator) {
      Object.defineProperty(
        globalThis,
        'navigator',
        originalNavigator
      );
    } else {
      Reflect.deleteProperty(globalThis, 'navigator');
    }
  }
});

  it('prikaže sliko ponudbe, ob napaki slike pa nadomestno ikono', async () => {
    mockRepository.getById.mockResolvedValue({
      ...details,
      imageUrl: 'https://example.test/a.jpg',
    });

    await render(
      <Screen offerId={details.id} onBack={() => {}} />
    );

    await screen.findByText(details.title);

    // Sliko poiščemo po izvoru.
    const [image] = screen.container.queryAll(
      (node) =>
        (node.props.source as { uri?: string } | undefined)?.uri ===
        'https://example.test/a.jpg'
    );

    expect(image).toBeDefined();

    await fireEvent(image, 'error');

    expect(
      await screen.findByTestId('offer-details-placeholder')
    ).toBeOnTheScreen();
  });
});

describe('PromotionDetailsScreen – navigacija', () => {
  it('če prikaza poti ni mogoče odpreti, prikaže sporočilo', async () => {
    const user = userEvent.setup();

    mockRouter.push.mockImplementationOnce(() => {
      throw new Error('Navigation failed');
    });

    mockRepository.getById.mockResolvedValue(
      createDetails({
        type: 'PROMOTION',
        pickupSlots: [],
      })
    );

    await render(
      <PromotionDetailsScreen offerId="r1" onBack={() => {}} />
    );

    await screen.findByText('Paket svežega peciva');

    await user.press(
      screen.getByText(/Kako do tja/)
    );

    expect(
      await screen.findByText(
        'Prikaza poti ni bilo mogoče odpreti.'
      )
    ).toBeOnTheScreen();
  });
});

describe('ReservableDetailsScreen – rezervacija brez povezanega zaslona', () => {
  it('brez onReserve prikaže obvestilo, da je ponudba izbrana', async () => {
    const user = userEvent.setup();

    const log = jest
      .spyOn(console, 'log')
      .mockImplementation(() => {});

    mockRepository.getById.mockResolvedValue(createDetails());

    await render(
      <ReservableDetailsScreen offerId="r1" onBack={() => {}} />
    );

    await screen.findByText('Paket svežega peciva');

    await user.press(
      screen.getByLabelText('Rezerviraj ponudbo')
    );

    expect(
      await screen.findByText(
        'Ponudba je izbrana. Postopek rezervacije bo dodan pri integraciji.'
      )
    ).toBeOnTheScreen();

    expect(log).toHaveBeenCalledWith(
      'Rezervacija – izbrani offerId:',
      'r1'
    );
  });
});

describe('OfferListScreen – rezervacijska ponudba', () => {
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
  ];

  it('odpre podrobnosti, preda rezervacijo in se vrne na seznam', async () => {
    const user = userEvent.setup();
    const onStartReservation = jest.fn();

    mockRepository.getOffers.mockResolvedValue(offers);
    mockRepository.getById.mockResolvedValue(createDetails());

    await render(
      <OfferListScreen
        category={{
          id: 'c1',
          name: 'Hrana in pijača',
          slug: 'food-and-drinks',
          icon: null,
          iconIndex: 0,
        }}
        onBack={() => {}}
        onStartReservation={onStartReservation}
      />
    );

    await screen.findByText('Najdenih ponudb: 1');

    await user.press(
      screen.getByText('Paket svežega peciva')
    );

    await user.press(
      await screen.findByLabelText('Rezerviraj ponudbo')
    );

    expect(onStartReservation).toHaveBeenCalledWith('r1');

    await user.press(
      screen.getByLabelText('Nazaj')
    );

    expect(
      await screen.findByText('Najdenih ponudb: 1')
    ).toBeOnTheScreen();
  });
});