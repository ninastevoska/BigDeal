import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

// Odjemalec se ustvari ob uvozu modula, zato ga vsak test naloži znova.
const mockCreateClient = jest.fn();
const mockStartAutoRefresh = jest.fn();
const mockStopAutoRefresh = jest.fn();

jest.mock('@supabase/supabase-js', () => ({
  createClient: (...args: unknown[]) => {
    mockCreateClient(...args);
    return { auth: { startAutoRefresh: mockStartAutoRefresh, stopAutoRefresh: mockStopAutoRefresh } };
  },
}));

jest.mock('@react-native-async-storage/async-storage', () => ({ default: { getItem: jest.fn() } }));
jest.mock('react-native-url-polyfill/auto', () => ({}));

const originalEnv = { ...process.env };

function loadClient() {
  let loaded: unknown;
  jest.isolateModules(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    loaded = require('../client');
  });
  return loaded as { supabase: unknown };
}

beforeEach(() => {
  jest.clearAllMocks();
});

afterEach(() => {
  process.env = { ...originalEnv };
});

describe('Supabase odjemalec', () => {
  it('brez nastavitev v .env.local javi jasno napako', () => {
    delete process.env.EXPO_PUBLIC_SUPABASE_URL;
    delete process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

    expect(() => loadClient()).toThrow('Supabase environment variables are missing.');
  });

  it('ustvari odjemalca z naslovom, javnim ključem in trajno sejo', () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321';
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';

    loadClient();

    expect(mockCreateClient).toHaveBeenCalledWith(
      'http://127.0.0.1:54321',
      'sb_publishable_test',
      expect.objectContaining({
        auth: expect.objectContaining({
          autoRefreshToken: true,
          persistSession: true,
        }),
      })
    );
  });

  it('na telefonu osvežuje sejo samo, ko je aplikacija aktivna', () => {
    process.env.EXPO_PUBLIC_SUPABASE_URL = 'http://127.0.0.1:54321';
    process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_test';

    let listener: ((state: string) => void) | undefined;
    jest.isolateModules(() => {
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { AppState } = require('react-native');
      jest.spyOn(AppState, 'addEventListener').mockImplementation(((_type: string, callback: (state: string) => void) => {
        listener = callback;
        return { remove: jest.fn() };
      }) as never);
      // eslint-disable-next-line @typescript-eslint/no-require-imports
      require('../client');
    });

    expect(listener).toBeDefined();
    listener?.('active');
    expect(mockStartAutoRefresh).toHaveBeenCalledTimes(1);
    listener?.('background');
    expect(mockStopAutoRefresh).toHaveBeenCalledTimes(1);
  });
});