import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';

import { savedOffersRepository, type SavedOffer } from '@/data/repositories/savedOffersRepository';
import { supabase } from '@/data/supabase/client';
import { useAuthSession } from '@/shared/hooks/useAuthSession';
import type { SupabaseMock } from '@/test-utils/supabaseMock';

import { SavedOffersSection } from '../components/SavedOffersSection';
import ProfileTabScreen from '../screens/ProfileTab/ProfileTabScreen';

jest.mock('@/data/supabase/client', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  supabase: require('@/test-utils/supabaseMock').createSupabaseMock(),
}));

// Fokus zavihka posnemamo z navadnim učinkom ob prvem izrisu.
jest.mock('expo-router', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');

  return {
    useFocusEffect: (effect: () => void | (() => void)) => React.useEffect(effect, [effect]),
    useRouter: () => ({ push: jest.fn() }),
  };
});

jest.mock('@/shared/hooks/useAuthSession', () => ({ useAuthSession: jest.fn() }));

// Zasloni drugih delov aplikacije imajo svoje teste, tu preverimo samo,
// da jih zavihek Profil pravilno odpre in zapre.
jest.mock('@/features/profile/screens/Profile/ProfileScreen', () => ({
  __esModule: true,
  default: ({ onOpenOffer }: { onOpenOffer: (offer: { id: string; type: string }) => void }) => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Pressable: P, Text: T, View: V } = require('react-native');
    return (
      <V>
        <T>Moj profil</T>
        <P accessibilityRole="button" onPress={() => onOpenOffer({ id: 'r1', type: 'RESERVABLE' })}>
          <T>Odpri rezervacijsko</T>
        </P>
        <P accessibilityRole="button" onPress={() => onOpenOffer({ id: 'p1', type: 'PROMOTION' })}>
          <T>Odpri promocijsko</T>
        </P>
      </V>
    );
  },
}));

function mockScreen(label: string, actions: Record<string, string>) {
  return {
    __esModule: true,
    default: (props: Record<string, unknown>) => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { Pressable: P, Text: T, View: V } = require('react-native');
      return (
        <V>
          <T>{`${label}:${String(props.offerId ?? '')}`}</T>
          {Object.entries(actions).map(([prop, text]) => (
            <P
              key={prop}
              accessibilityRole="button"
              onPress={() =>
                (props[prop] as (...args: unknown[]) => void)(
                  prop === 'onReserve' ? props.offerId : { id: 'res1' },
                  { id: 'r1', title: 'Paket' }
                )
              }
            >
              <T>{text}</T>
            </P>
          ))}
        </V>
      );
    },
  };
}

jest.mock('@/features/offers/screens/ReservableDetails/ReservableDetailsScreen', () =>
  mockScreen('Rezervacijska', { onBack: 'Nazaj', onReserve: 'Rezerviraj' })
);
jest.mock('@/features/offers/screens/PromotionDetails/PromotionDetailsScreen', () =>
  mockScreen('Promocijska', { onBack: 'Nazaj' })
);
jest.mock('@/features/reservations/screens/Reservation/ReservationScreen', () =>
  mockScreen('Rezervacija', { onBack: 'Prekliči rezervacijo', onSuccess: 'Potrdi rezervacijo' })
);
jest.mock('@/features/reservations/screens/ReservationConfirmation/ReservationConfirmationScreen', () =>
  mockScreen('Potrditev', { onBackToOffers: 'Nazaj na ponudbe' })
);

const mockSupabase = supabase as unknown as SupabaseMock;
const sessionHook = useAuthSession as unknown as jest.Mock<() => unknown>;

function savedOffer(overrides: Partial<SavedOffer> = {}): SavedOffer {
  return {
    id: 'r1',
    type: 'RESERVABLE',
    title: 'Paket svežega peciva',
    businessName: 'Pekarna Zlato Zrno',
    originalPrice: 8,
    discountedPrice: 4,
    discountPercentage: 50,
    quantity: null,
    imageUrl: null,
    city: 'Maribor',
    validUntil: '2026-12-31T18:00:00Z',
    isAvailable: true,
    savedAt: '2026-12-20T10:00:00Z',
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

describe('savedOffersRepository.getSavedOffers', () => {
  const row = {
    offer_id: 'r1',
    type: 'RESERVABLE',
    title: 'Paket svežega peciva',
    image_path: 'b1/paket.jpg',
    original_price: 8,
    discounted_price: 4,
    discount_percentage: 50,
    valid_until: '2026-12-31T18:00:00Z',
    business_id: 'b1',
    business_name: 'Pekarna Zlato Zrno',
    location_id: 'l1',
    city: 'Maribor',
    is_available: true,
    saved_at: '2026-12-20T10:00:00Z',
  };

  function mockSignedUrls(result: unknown) {
    const createSignedUrls = jest.fn<(paths: string[], expiresIn: number) => Promise<unknown>>();
    createSignedUrls.mockResolvedValue(result);
    mockSupabase.storage.from.mockReturnValue({ createSignedUrls } as never);
    return createSignedUrls;
  }

  it('pretvori vrstice iz get_saved_offers in doda podpisane povezave do slik', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: [row, { ...row, offer_id: 'p1', type: 'PROMOTION', image_path: null, is_available: false }],
      error: null,
    });
    const createSignedUrls = mockSignedUrls({
      data: [{ signedUrl: 'https://storage.test/paket.jpg' }],
      error: null,
    });

    const offers = await savedOffersRepository.getSavedOffers();

    expect(mockSupabase.rpc).toHaveBeenCalledWith('get_saved_offers');
    expect(mockSupabase.storage.from).toHaveBeenCalledWith('offer-images');
    expect(createSignedUrls).toHaveBeenCalledWith(['b1/paket.jpg'], 3600);
    expect(offers).toEqual([
      savedOffer({ imageUrl: 'https://storage.test/paket.jpg' }),
      savedOffer({ id: 'p1', type: 'PROMOTION', isAvailable: false }),
    ]);
  });

  it('brez slik ne kliče Storage, napaka slik pa ne skrije ponudb', async () => {
    mockSupabase.rpc.mockResolvedValueOnce({ data: [{ ...row, image_path: null }], error: null });
    await savedOffersRepository.getSavedOffers();
    expect(mockSupabase.storage.from).not.toHaveBeenCalled();

    mockSupabase.rpc.mockResolvedValueOnce({ data: [row], error: null });
    mockSignedUrls({ data: null, error: { message: 'not found' } });
    const [offer] = await savedOffersRepository.getSavedOffers();
    expect(offer.imageUrl).toBeNull();
  });

  it('prazen odgovor in napaka baze', async () => {
    mockSupabase.rpc.mockResolvedValueOnce({ data: null, error: null });
    await expect(savedOffersRepository.getSavedOffers()).resolves.toEqual([]);

    const error = { code: 'P0001', message: 'NOT_AUTHENTICATED' };
    mockSupabase.rpc.mockResolvedValueOnce({ data: null, error });
    await expect(savedOffersRepository.getSavedOffers()).rejects.toBe(error);
  });
});

describe('SavedOffersSection', () => {
  function mockOffers(offers: SavedOffer[] | Error) {
    const spy = jest.spyOn(savedOffersRepository, 'getSavedOffers');
    if (offers instanceof Error) spy.mockRejectedValue(offers);
    else spy.mockResolvedValue(offers);
    return spy;
  }

  it('brez shranjenih ponudb prikaže namig', async () => {
    mockOffers([]);
    await render(<SavedOffersSection onOpenOffer={() => {}} />);

    expect(await screen.findByText(/Še nimaš shranjenih ponudb/)).toBeOnTheScreen();
    expect(screen.getByText('Shranjene ponudbe')).toBeOnTheScreen();
  });

  it('prikaže aktualne in potekle ponudbe ter odpre aktualno', async () => {
    const user = userEvent.setup();
    const onOpenOffer = jest.fn();
    mockOffers([
      savedOffer(),
      savedOffer({ id: 'old', title: 'Stara akcija', type: 'PROMOTION', isAvailable: false }),
    ]);
    await render(<SavedOffersSection onOpenOffer={onOpenOffer} />);

    await user.press(await screen.findByLabelText('Paket svežega peciva'));
    expect(onOpenOffer).toHaveBeenCalledWith({ id: 'r1', type: 'RESERVABLE' });

    expect(screen.getByText('Ni več na voljo')).toBeOnTheScreen();
    expect(screen.getByText('Stara akcija')).toBeOnTheScreen();
    expect(screen.getByText('Pekarna Zlato Zrno, Maribor')).toBeOnTheScreen();
  });

  it('odstrani aktualno ponudbo s srčkom in potekla z gumbom', async () => {
    const user = userEvent.setup();
    mockOffers([
      savedOffer(),
      savedOffer({ id: 'old', title: 'Stara akcija', isAvailable: false, city: '' }),
    ]);
    const toggle = jest.spyOn(savedOffersRepository, 'toggle').mockResolvedValue('removed');
    await render(<SavedOffersSection onOpenOffer={() => {}} />);

    await user.press(
      await screen.findByRole('button', { name: 'Odstrani Paket svežega peciva iz priljubljenih' })
    );
    expect(toggle).toHaveBeenCalledWith('r1', true);
    expect(screen.queryByLabelText('Paket svežega peciva')).toBeNull();

    expect(screen.getByText('Pekarna Zlato Zrno')).toBeOnTheScreen();
    await user.press(screen.getByRole('button', { name: 'Odstrani Stara akcija iz shranjenih' }));
    expect(toggle).toHaveBeenCalledWith('old', true);
    expect(await screen.findByText(/Še nimaš shranjenih ponudb/)).toBeOnTheScreen();
  });

  it('napaka pri odstranitvi ponudbo ohrani', async () => {
    const user = userEvent.setup();
    mockOffers([savedOffer()]);
    jest.spyOn(savedOffersRepository, 'toggle').mockRejectedValue(new Error('offline'));
    await render(<SavedOffersSection onOpenOffer={() => {}} />);

    await user.press(
      await screen.findByRole('button', { name: 'Odstrani Paket svežega peciva iz priljubljenih' })
    );

    expect(await screen.findByText('Ponudbe ni bilo mogoče odstraniti. Poskusi znova.')).toBeOnTheScreen();
    expect(screen.getByLabelText('Paket svežega peciva')).toBeOnTheScreen();
  });

  it('napaka pri nalaganju prikaže sporočilo', async () => {
    mockOffers(new Error('offline'));
    await render(<SavedOffersSection onOpenOffer={() => {}} />);

    expect(await screen.findByText('Shranjenih ponudb ni bilo mogoče naložiti.')).toBeOnTheScreen();
    expect(screen.queryByText(/Še nimaš shranjenih ponudb/)).toBeNull();
  });
});

describe('Zavihek Profil – odpiranje shranjene ponudbe', () => {
  beforeEach(() => {
    sessionHook.mockReturnValue({ user: { id: 'u1' }, loading: false });
  });

  it('odpre rezervacijsko ponudbo, rezervacijo in potrditev ter se vrne na profil', async () => {
    const user = userEvent.setup();
    await render(<ProfileTabScreen />);

    await user.press(screen.getByRole('button', { name: 'Odpri rezervacijsko' }));
    expect(screen.getByText('Rezervacijska:r1')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Rezerviraj' }));
    expect(screen.getByText('Rezervacija:r1')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Prekliči rezervacijo' }));
    expect(screen.getByText('Rezervacijska:r1')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Rezerviraj' }));
    await user.press(screen.getByRole('button', { name: 'Potrdi rezervacijo' }));
    expect(screen.getByText('Potrditev:')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Nazaj na ponudbe' }));
    expect(screen.getByText('Moj profil')).toBeOnTheScreen();
  });

  it('odpre promocijsko ponudbo in se vrne na profil', async () => {
    const user = userEvent.setup();
    await render(<ProfileTabScreen />);

    await user.press(screen.getByRole('button', { name: 'Odpri promocijsko' }));
    expect(screen.getByText('Promocijska:p1')).toBeOnTheScreen();

    await user.press(screen.getByRole('button', { name: 'Nazaj' }));
    expect(screen.getByText('Moj profil')).toBeOnTheScreen();
  });
});
