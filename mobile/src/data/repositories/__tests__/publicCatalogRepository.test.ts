import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { supabase } from '@/data/supabase/client';
import { createQueryBuilder, type SupabaseMock } from '@/test-utils/supabaseMock';

import { publicCatalogRepository } from '../publicCatalogRepository';

jest.mock('@/data/supabase/client', () => ({
  supabase: {
    rpc: jest.fn(),
    from: jest.fn(),
    storage: { from: jest.fn() },
  },
}));

const mockSupabase = supabase as unknown as SupabaseMock;

function searchRow(overrides: Record<string, unknown> = {}) {
  return {
    offer_id: 'offer-1',
    type: 'RESERVABLE',
    title: 'Paket peciva',
    business_name: 'Pekarna Zlato Zrno',
    original_price: 8,
    discounted_price: 4,
    discount_percentage: 50,
    available_quantity: 12,
    image_path: 'business-1/pecivo.jpg',
    ...overrides,
  };
}

beforeEach(() => {
  jest.clearAllMocks();
});

describe('publicCatalogRepository.getCategories', () => {
  it('vrne aktivne kategorije z indeksom ikone', async () => {
    const builder = createQueryBuilder({
      data: [
        { id: 'c1', name: 'Hrana in pijača', slug: 'food-and-drinks', icon: 'utensils' },
        { id: 'c2', name: 'Moda in obutev', slug: 'fashion', icon: 'shirt' },
      ],
      error: null,
    });
    mockSupabase.from.mockReturnValue(builder);

    const categories = await publicCatalogRepository.getCategories();

    expect(mockSupabase.from).toHaveBeenCalledWith('categories');
    expect(builder.eq).toHaveBeenCalledWith('is_active', true);
    expect(builder.order).toHaveBeenCalledWith('sort_order');
    expect(categories.map((category) => category.iconIndex)).toEqual([0, 1]);
    expect(categories[0].slug).toBe('food-and-drinks');
  });

  it('posreduje napako zalednega sistema', async () => {
    mockSupabase.from.mockReturnValue(
      createQueryBuilder({ data: null, error: new Error('network') })
    );

    await expect(publicCatalogRepository.getCategories()).rejects.toThrow('network');
  });
});

describe('publicCatalogRepository.getOffers', () => {
  it('pokliče search_offers s filtri in prazno iskanje izpusti', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: [], error: null });

    await publicCatalogRepository.getOffers('food-and-drinks', '   ', 'PROMOTION');

    expect(mockSupabase.rpc).toHaveBeenCalledWith('search_offers', {
      p_category_slug: 'food-and-drinks',
      p_search: undefined,
      p_type: 'PROMOTION',
    });
  });

  it('obreže iskalni niz', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: [], error: null });

    await publicCatalogRepository.getOffers('food-and-drinks', '  kava ');

    expect(mockSupabase.rpc).toHaveBeenCalledWith(
      'search_offers',
      expect.objectContaining({ p_search: 'kava' })
    );
  });

  it('preslika vrstice in dodeli podpisane URL-je slik', async () => {
    mockSupabase.rpc.mockResolvedValue({
      data: [
        searchRow(),
        searchRow({ offer_id: 'offer-2', image_path: 'business-1/pecivo.jpg' }),
        searchRow({ offer_id: 'offer-3', type: 'PROMOTION', image_path: null, available_quantity: null }),
      ],
      error: null,
    });
    const createSignedUrls = jest.fn<(paths: string[], expiresIn: number) => Promise<unknown>>().mockResolvedValue({
      data: [{ signedUrl: 'https://signed/pecivo.jpg' }],
      error: null,
    });
    mockSupabase.storage.from.mockReturnValue({ createSignedUrls });

    const offers = await publicCatalogRepository.getOffers('food-and-drinks');

    // Ista pot se podpiše samo enkrat.
    expect(createSignedUrls).toHaveBeenCalledWith(['business-1/pecivo.jpg'], 3600);
    expect(offers).toHaveLength(3);
    expect(offers[0]).toEqual({
      id: 'offer-1',
      type: 'RESERVABLE',
      title: 'Paket peciva',
      businessName: 'Pekarna Zlato Zrno',
      originalPrice: 8,
      discountedPrice: 4,
      discountPercentage: 50,
      quantity: 12,
      imageUrl: 'https://signed/pecivo.jpg',
    });
    expect(offers[1].imageUrl).toBe('https://signed/pecivo.jpg');
    expect(offers[2].imageUrl).toBeNull();
    expect(offers[2].quantity).toBeNull();
  });

  it('napaka pri slikah ne prepreči prikaza ponudb', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: [searchRow()], error: null });
    mockSupabase.storage.from.mockReturnValue({
      createSignedUrls: jest.fn<() => Promise<unknown>>().mockResolvedValue({ data: null, error: new Error('not found') }),
    });

    const offers = await publicCatalogRepository.getOffers('food-and-drinks');

    expect(offers).toHaveLength(1);
    expect(offers[0].imageUrl).toBeNull();
  });

  it('brez slik ne kliče Storage', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: [searchRow({ image_path: null })], error: null });

    await publicCatalogRepository.getOffers('food-and-drinks');

    expect(mockSupabase.storage.from).not.toHaveBeenCalled();
  });

  it('posreduje napako iskanja', async () => {
    mockSupabase.rpc.mockResolvedValue({ data: null, error: new Error('rpc failed') });

    await expect(publicCatalogRepository.getOffers('food-and-drinks')).rejects.toThrow('rpc failed');
  });
});

describe('publicCatalogRepository.getById', () => {
  const future = (hours: number) => new Date(Date.now() + hours * 3_600_000).toISOString();
  const past = (hours: number) => new Date(Date.now() - hours * 3_600_000).toISOString();

  function offerRow(overrides: Record<string, unknown> = {}) {
    return {
      id: 'offer-1',
      type: 'RESERVABLE',
      title: 'Paket peciva',
      description: 'Opis',
      terms: null,
      discount_percentage: 50,
      original_price: 8,
      discounted_price: 4,
      currency: 'EUR',
      valid_until: future(48),
      image_path: null,
      inventory: { available_quantity: 5, max_quantity_per_user: 2 },
      pickup_slots: [
        { id: 'late', starts_at: future(26), ends_at: future(28), is_active: true },
        { id: 'inactive', starts_at: future(2), ends_at: future(4), is_active: false },
        { id: 'over', starts_at: past(5), ends_at: past(3), is_active: true },
        { id: 'early', starts_at: future(2), ends_at: future(4), is_active: true },
      ],
      location: {
        id: 'location-1',
        name: 'Pekarna Center',
        street_address: 'Glavni trg 5',
        city: 'Maribor',
        postal_code: '2000',
        country_code: 'SI',
        business: { id: 'business-1', name: 'Pekarna Zlato Zrno' },
      },
      ...overrides,
    };
  }

  it('vrne null, če ponudba ni javno dostopna', async () => {
    mockSupabase.from.mockReturnValue(createQueryBuilder({ data: null, error: null }));

    await expect(publicCatalogRepository.getById('offer-x')).resolves.toBeNull();
  });

  it('prikaže samo aktivne prihodnje termine, razvrščene po času', async () => {
    mockSupabase.from.mockReturnValue(createQueryBuilder({ data: offerRow(), error: null }));

    const offer = await publicCatalogRepository.getById('offer-1');

    expect(offer?.pickupSlots.map((slot) => slot.id)).toEqual(['early', 'late']);
  });

  it('preslika zalogo, naslov in podjetje', async () => {
    mockSupabase.from.mockReturnValue(createQueryBuilder({ data: offerRow(), error: null }));

    const offer = await publicCatalogRepository.getById('offer-1');

    expect(offer).toMatchObject({
      id: 'offer-1',
      businessId: 'business-1',
      businessName: 'Pekarna Zlato Zrno',
      city: 'Maribor',
      availableQuantity: 5,
      maxQuantityPerUser: 2,
      imageUrl: null,
    });
  });

  it('promocijska ponudba nima zaloge', async () => {
    mockSupabase.from.mockReturnValue(
      createQueryBuilder({
        data: offerRow({ type: 'PROMOTION', inventory: null, pickup_slots: [] }),
        error: null,
      })
    );

    const offer = await publicCatalogRepository.getById('offer-1');

    expect(offer?.availableQuantity).toBeNull();
    expect(offer?.pickupSlots).toEqual([]);
  });

  it('pridobi naslovno in dodatne fotografije v pravilnem vrstnem redu', async () => {
    mockSupabase.from.mockReturnValue(
      createQueryBuilder({
        data: offerRow({
          image_path: 'a.jpg',
          offer_images: [
            { image_path: 'c.jpg', sort_order: 3 },
            { image_path: 'b.jpg', sort_order: 2 },
          ],
        }),
        error: null,
      })
    );

    const createSignedUrls = jest
      .fn<(...args: unknown[]) => Promise<unknown>>()
      .mockResolvedValue({
        data: [
          { path: 'a.jpg', signedUrl: 'https://signed/a.jpg' },
          { path: 'b.jpg', signedUrl: 'https://signed/b.jpg' },
          { path: 'c.jpg', signedUrl: 'https://signed/c.jpg' },
        ],
        error: null,
      });

    mockSupabase.storage.from.mockReturnValue({
      createSignedUrls,
    });

    const offer =
      await publicCatalogRepository.getById('offer-1');

    expect(offer?.imageUrl).toBe('https://signed/a.jpg');

    expect(offer?.imageUrls).toEqual([
      'https://signed/a.jpg',
      'https://signed/b.jpg',
      'https://signed/c.jpg',
    ]);

    expect(mockSupabase.from).toHaveBeenCalledTimes(1);
    expect(createSignedUrls).toHaveBeenCalledTimes(1);
  });
});