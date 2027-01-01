import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { render, screen, userEvent } from '@testing-library/react-native';
import type { User } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { authRepository, wantsBusinessSetup } from '@/data/repositories/authRepository';
import { businessRegistrationRepository } from '@/data/repositories/businessRegistrationRepository';
import { selectedBusinessStorage } from '@/data/storage/selectedBusinessStorage';
import { supabase } from '@/data/supabase/client';
import { useAuthSession } from '@/shared/hooks/useAuthSession';
import type { SupabaseMock } from '@/test-utils/supabaseMock';

import ProfileTabScreen from '@/features/profile/screens/ProfileTab/ProfileTabScreen';

jest.mock('@react-native-async-storage/async-storage', () =>
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('@/data/supabase/client', () => ({
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  supabase: require('@/test-utils/supabaseMock').createSupabaseMock(),
}));

const mockRouter = { navigate: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter }));

jest.mock('@/shared/hooks/useAuthSession', () => ({ useAuthSession: jest.fn() }));

jest.mock('@/shared/hooks/useUserLocation', () => ({
  useUserLocation: () => ({
    loading: false,
    requestLocation: () => Promise.resolve({ latitude: 46.05, longitude: 14.5 }),
  }),
}));

// Profil ima svoje teste; tu preverimo samo, kdaj se prikaže.
jest.mock('@/features/profile/screens/Profile/ProfileScreen', () => ({
  __esModule: true,
  default: () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { Text } = require('react-native');
    return <Text>Moj profil</Text>;
  },
}));

const mockSupabase = supabase as unknown as SupabaseMock;
const sessionHook = useAuthSession as unknown as jest.Mock<() => unknown>;

function makeUser(metadata: Record<string, unknown>): User {
  return {
    id: 'u1',
    email: 'nova@primer.si',
    app_metadata: { providers: ['email'] },
    user_metadata: metadata,
  } as unknown as User;
}

async function fillBusinessForm(user: ReturnType<typeof userEvent.setup>) {
  const fields: [string, string][] = [
    ['Ime podjetja', 'Nova trgovina'],
    ['Uradni naziv', 'Nova trgovina d.o.o.'],
    ['Matična številka', '7654321000'],
    ['Davčna številka', 'SI87654321'],
    ['E-pošta podjetja', 'info@nova.si'],
    ['Ulica in hišna številka', 'Slovenska 1'],
    ['Poštna številka', '1000'],
    ['Kraj', 'Ljubljana'],
  ];
  for (const [label, value] of fields) {
    await user.type(screen.getByLabelText(label), value);
  }
  await user.press(screen.getByRole('button', { name: 'Uporabi mojo trenutno lokacijo' }));
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

describe('Postani ponudnik ob registraciji', () => {
  it('prepozna željo iz podatkov ob registraciji', () => {
    expect(wantsBusinessSetup(makeUser({ wants_business: true }))).toBe(true);
    expect(wantsBusinessSetup(makeUser({ wants_business: false }))).toBe(false);
    expect(wantsBusinessSetup(makeUser({}))).toBe(false);
  });

  it('registracija pošlje željo, clearBusinessIntent pa jo pobriše', async () => {
    mockSupabase.auth.signUp.mockResolvedValue({
      data: { user: { id: 'u1', identities: [{}] }, session: null },
      error: null,
    });
    mockSupabase.auth.updateUser.mockResolvedValueOnce({ data: {}, error: null });

    await authRepository.signUp({
      email: 'a@b.si',
      password: 'Geslo123',
      firstName: 'A',
      lastName: 'B',
      wantsBusiness: true,
    });
    await authRepository.clearBusinessIntent();

    expect(mockSupabase.auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        options: { data: { first_name: 'A', last_name: 'B', wants_business: true } },
      })
    );
    expect(mockSupabase.auth.updateUser).toHaveBeenCalledWith({ data: { wants_business: false } });

    const error = { message: 'session expired' };
    mockSupabase.auth.updateUser.mockResolvedValueOnce({ data: {}, error });
    await expect(authRepository.clearBusinessIntent()).rejects.toBe(error);
  });

  it('brez želje se takoj prikaže profil', async () => {
    sessionHook.mockReturnValue({ user: makeUser({}), loading: false });
    await render(<ProfileTabScreen />);

    expect(screen.getByText('Moj profil')).toBeOnTheScreen();
  });

  it('po potrditvi računa odpre ustvarjanje podjetja, nato izbiro podjetja', async () => {
    const user = userEvent.setup();
    sessionHook.mockReturnValue({ user: makeUser({ wants_business: true }), loading: false });
    mockSupabase.auth.updateUser.mockResolvedValue({ data: {}, error: null });
    const register = jest
      .spyOn(businessRegistrationRepository, 'registerBusiness')
      .mockResolvedValue('b-new');
    await render(<ProfileTabScreen />);

    expect(screen.getByText('Ustvari svoje podjetje')).toBeOnTheScreen();
    await fillBusinessForm(user);
    await user.press(screen.getByRole('button', { name: 'Oddaj v preverjanje' }));

    expect(register).toHaveBeenCalled();
    expect(mockSupabase.auth.updateUser).toHaveBeenCalledWith({ data: { wants_business: false } });
    expect(mockRouter.navigate).toHaveBeenCalledWith({ pathname: '/provider', params: { picker: '1' } });
    expect(await screen.findByText('Moj profil')).toBeOnTheScreen();
  });

  it('korak lahko preskoči; če želje ni mogoče pobrisati, se vseeno nadaljuje', async () => {
    const user = userEvent.setup();
    sessionHook.mockReturnValue({ user: makeUser({ wants_business: true }), loading: false });
    mockSupabase.auth.updateUser.mockResolvedValue({ data: {}, error: { message: 'offline' } });
    await render(<ProfileTabScreen />);

    await user.press(
      screen.getByRole('button', { name: 'Preskoči, podjetje dodam pozneje v profilu' })
    );

    expect(mockSupabase.auth.updateUser).toHaveBeenCalled();
    expect(await screen.findByText('Moj profil')).toBeOnTheScreen();
    expect(mockRouter.navigate).not.toHaveBeenCalled();
  });
});

describe('selectedBusinessStorage', () => {
  it('shrani, prebere in pobriše izbrano podjetje po uporabniku', async () => {
    await selectedBusinessStorage.set('u1', 'b1');
    await selectedBusinessStorage.set('u2', 'b2');

    await expect(selectedBusinessStorage.get('u1')).resolves.toBe('b1');
    await expect(selectedBusinessStorage.get('u2')).resolves.toBe('b2');

    await selectedBusinessStorage.clear('u1');
    await expect(selectedBusinessStorage.get('u1')).resolves.toBeNull();
  });

  it('napake shrambe niso usodne', async () => {
    jest.spyOn(AsyncStorage, 'getItem').mockRejectedValue(new Error('full'));
    jest.spyOn(AsyncStorage, 'setItem').mockRejectedValue(new Error('full'));
    jest.spyOn(AsyncStorage, 'removeItem').mockRejectedValue(new Error('full'));

    await expect(selectedBusinessStorage.get('u1')).resolves.toBeNull();
    await expect(selectedBusinessStorage.set('u1', 'b1')).resolves.toBeUndefined();
    await expect(selectedBusinessStorage.clear('u1')).resolves.toBeUndefined();
  });
});
