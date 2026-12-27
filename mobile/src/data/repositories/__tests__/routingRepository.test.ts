import {
  beforeEach,
  describe,
  expect,
  it,
  jest,
} from '@jest/globals';

import { supabase } from '@/data/supabase/client';

import {
  createQueryBuilder,
} from '@/test-utils/supabaseMock';

import {
  routingRepository,
  type RouteRequest,
  type RouteResult,
} from '../routingRepository';

jest.mock('@/data/supabase/client', () => ({
  supabase: {
    rpc: jest.fn(),
    functions: {
      invoke: jest.fn(),
    },
  },
}));

type MockResponse = {
  data: unknown;
  error: unknown;
};

const mockSupabase = supabase as unknown as {
  rpc: jest.Mock<(...args: unknown[]) => unknown>;

  functions: {
    invoke: jest.Mock<
      (...args: unknown[]) => Promise<MockResponse>
    >;
  };
};

const request: RouteRequest = {
  start: {
    latitude: 46.558,
    longitude: 15.65,
  },
  destination: {
    latitude: 46.5547,
    longitude: 15.6459,
  },
  mode: 'walking',
};

const route: RouteResult = {
  coordinates: [
    request.start,
    request.destination,
  ],
  distanceMeters: 654,
  durationSeconds: 480,
};

beforeEach(() => {
  jest.resetAllMocks();
});

describe('routingRepository', () => {
  it('pridobi pot s pravilnimi parametri', async () => {
    mockSupabase.functions.invoke.mockResolvedValue({
      data: route,
      error: null,
    });

    await expect(
      routingRepository.getRoute(request)
    ).resolves.toEqual(route);

    expect(
      mockSupabase.functions.invoke
    ).toHaveBeenCalledWith('get-route', {
      body: request,
    });
  });

  it('zavrne neveljaven odgovor zalednega sistema', async () => {
    mockSupabase.functions.invoke.mockResolvedValue({
      data: {
        ...route,
        coordinates: [],
      },
      error: null,
    });

    await expect(
      routingRepository.getRoute(request)
    ).rejects.toThrow('ROUTING_UNAVAILABLE');
  });

  it('ustrezno obravnava napako pri izračunu poti', async () => {
    mockSupabase.functions.invoke.mockResolvedValue({
      data: null,
      error: new Error('Network error'),
    });

    await expect(
      routingRepository.getRoute(request)
    ).rejects.toThrow('ROUTING_UNAVAILABLE');
  });

  it('pridobi koordinate poslovalnice izbrane ponudbe', async () => {
    mockSupabase.rpc.mockReturnValue(
      createQueryBuilder({
        data: request.destination,
        error: null,
      })
    );

    await expect(
      routingRepository.getOfferDestination('offer-1')
    ).resolves.toEqual(request.destination);

    expect(mockSupabase.rpc).toHaveBeenCalledWith(
      'get_offer_route_destination',
      {
        p_offer_id: 'offer-1',
      }
    );
  });

  it('vrne null, če ciljna lokacija ni dostopna', async () => {
    mockSupabase.rpc.mockReturnValue(
      createQueryBuilder({
        data: null,
        error: null,
      })
    );

    await expect(
      routingRepository.getOfferDestination('offer-1')
    ).resolves.toBeNull();
  });
});