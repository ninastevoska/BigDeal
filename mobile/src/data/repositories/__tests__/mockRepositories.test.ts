import { afterEach, beforeEach, describe, expect, it, jest } from '@jest/globals';

import type { mockStore as MockStore } from '../../mockStore';
import type { businessRepository as BusinessRepository } from '../businessRepository';
import type { categoryRepository as CategoryRepository } from '../categoryRepository';
import type { offerRepository as OfferRepository } from '../offerRepository';
import type { reservationRepository as ReservationRepository } from '../reservationRepository';

type Modules = {
  mockStore: typeof MockStore;
  offerRepository: typeof OfferRepository;
  reservationRepository: typeof ReservationRepository;
  businessRepository: typeof BusinessRepository;
  categoryRepository: typeof CategoryRepository;
};

// mockStore hrani podatke v pomnilniku modula, zato vsak test
// naloži sveže module in s tem začetne podatke iz JSON datotek.
function loadModules(): Modules {
  let modules: Modules | undefined;

  jest.isolateModules(() => {
    /* eslint-disable @typescript-eslint/no-require-imports -- isolateModules potrebuje require */
    modules = {
      mockStore: require('../../mockStore').mockStore,
      offerRepository: require('../offerRepository').offerRepository,
      reservationRepository: require('../reservationRepository').reservationRepository,
      businessRepository: require('../businessRepository').businessRepository,
      categoryRepository: require('../categoryRepository').categoryRepository,
    };
    /* eslint-enable @typescript-eslint/no-require-imports */
  });

  if (!modules) throw new Error('Modulov ni bilo mogoče naložiti.');
  return modules;
}

// Demo podatki veljajo novembra 2026.
const DURING_OFFERS = new Date('2026-11-20T10:00:00Z');

let m: Modules;

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(DURING_OFFERS);
  m = loadModules();
});

afterEach(() => {
  jest.useRealTimers();
});

describe('mockStore', () => {
  it('vrača kopije, zato sprememba rezultata ne spremeni shrambe', () => {
    const offers = m.mockStore.getOffers();
    offers[0].title = 'Spremenjeno';

    expect(m.mockStore.getOffers()[0].title).toBe('Paket svežega peciva');
  });

  it('obvesti naročnike o spremembah in jih po odjavi ne obvešča več', () => {
    const listener = jest.fn();
    const unsubscribe = m.mockStore.subscribe(listener);

    m.mockStore.updateOffer({ ...m.mockStore.getOffers()[0], title: 'Nov naziv' });
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    m.mockStore.updateOffer({ ...m.mockStore.getOffers()[0], title: 'Še en naziv' });
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('doda termin prevzema', () => {
    const before = m.mockStore.getPickupSlots().length;

    m.mockStore.addPickupSlot({
      id: 999,
      offerId: 1,
      startTime: '2026-11-29T10:00:00Z',
      endTime: '2026-11-29T11:00:00Z',
    });

    expect(m.mockStore.getPickupSlots()).toHaveLength(before + 1);
  });
});

describe('categoryRepository', () => {
  it('vrne vseh 8 kategorij', async () => {
    await expect(m.categoryRepository.getAll()).resolves.toHaveLength(8);
  });
});

describe('offerRepository', () => {
  it('vrne vse ponudbe', async () => {
    await expect(m.offerRepository.getAll()).resolves.toHaveLength(17);
  });

  it('filtrira aktivne ponudbe glede na trenutni čas', async () => {
    jest.setSystemTime(new Date('2026-11-18T10:00:00Z'));

    const offers = await m.offerRepository.getAll({ activeOnly: true });

    expect(offers.map((offer) => offer.id).sort((a, b) => a - b)).toEqual([1, 2, 6]);
  });

  it('filtrira po kategoriji, podjetju in vrsti', async () => {
    const food = await m.offerRepository.getAll({ categoryId: 1 });
    const bakery = await m.offerRepository.getAll({ businessId: 1 });
    const promotions = await m.offerRepository.getAll({ type: 'PROMOTION' });

    expect(food.length).toBeGreaterThan(0);
    expect(food.every((offer) => offer.categoryId === 1)).toBe(true);
    expect(bakery.map((offer) => offer.id).sort((a, b) => a - b)).toEqual([1, 5, 14, 16]);
    expect(promotions.every((offer) => offer.type === 'PROMOTION')).toBe(true);
  });

  it('išče po nazivu in opisu ne glede na velikost črk', async () => {
    const offers = await m.offerRepository.getAll({ search: '  KAVA ' });

    expect(offers.length).toBeGreaterThan(0);
    expect(
      offers.every((offer) =>
        `${offer.title} ${offer.description ?? ''}`.toLocaleLowerCase('sl-SI').includes('kava')
      )
    ).toBe(true);
  });

  it('vrne ponudbo po ID-ju ali null', async () => {
    await expect(m.offerRepository.getById(1)).resolves.toMatchObject({ id: 1 });
    await expect(m.offerRepository.getById(9999)).resolves.toBeNull();
  });

  it('ustvari novo ponudbo in zavrne podvojen ID', async () => {
    const offer = { ...(await m.offerRepository.getById(1))!, id: 100, title: 'Nova ponudba' };

    await m.offerRepository.create(offer);
    await expect(m.offerRepository.getById(100)).resolves.toMatchObject({ title: 'Nova ponudba' });
    await expect(m.offerRepository.create(offer)).rejects.toThrow('že obstaja');
  });

  it('posodobi obstoječo ponudbo in zavrne neobstoječo', async () => {
    const offer = (await m.offerRepository.getById(1))!;

    await m.offerRepository.update({ ...offer, title: 'Posodobljeno' });
    await expect(m.offerRepository.getById(1)).resolves.toMatchObject({ title: 'Posodobljeno' });
    await expect(m.offerRepository.update({ ...offer, id: 9999 })).rejects.toThrow('ne obstaja');
  });
});

describe('businessRepository', () => {
  it('vrne podjetja, podjetje po ID-ju in podjetja lastnika', async () => {
    await expect(m.businessRepository.getAll()).resolves.toHaveLength(6);
    await expect(m.businessRepository.getById(1)).resolves.toMatchObject({ name: 'Pekarna Zlato Zrno' });
    await expect(m.businessRepository.getById(9999)).resolves.toBeNull();

    const owned = await m.businessRepository.getByOwnerId(2);
    expect(owned.map((business) => business.name).sort()).toEqual(['Aktiv Sport', 'Moda Urban']);
  });

  it('išče po imenu, vrsti dejavnosti in naslovu', async () => {
    const results = await m.businessRepository.search('PEKARNA');

    expect(results.map((business) => business.id)).toEqual([1]);
    await expect(m.businessRepository.search('   ')).resolves.toHaveLength(6);
    await expect(m.businessRepository.search('ne-obstaja')).resolves.toEqual([]);
  });

  it('vrne ponudbe podjetja', async () => {
    const offers = await m.businessRepository.getOffers(1);

    expect(offers.every((offer) => offer.businessId === 1)).toBe(true);
    expect(offers).toHaveLength(4);
  });
});

describe('reservationRepository – branje', () => {
  it('vrne rezervacije po uporabniku, ponudbi, ID-ju in QR-žetonu', async () => {
    await expect(m.reservationRepository.getAll()).resolves.toHaveLength(9);
    await expect(m.reservationRepository.getByUserId(1)).resolves.toHaveLength(5);
    await expect(m.reservationRepository.getByOfferId(7)).resolves.toHaveLength(2);
    await expect(m.reservationRepository.getById(201)).resolves.toMatchObject({ status: 'COMPLETED' });
    await expect(m.reservationRepository.getById(9999)).resolves.toBeNull();
    await expect(m.reservationRepository.getByQrToken('BIGDEAL-DEMO-202')).resolves.toMatchObject({ id: 202 });
    await expect(m.reservationRepository.getByQrToken('NEVELJAVNO')).resolves.toBeNull();
  });
});

describe('reservationRepository.create', () => {
  const validInput = { userId: 1, offerId: 1, pickupSlotId: 102, quantity: 2 };

  it('ustvari rezervacijo in zmanjša zalogo', async () => {
    const reservation = await m.reservationRepository.create(validInput);

    expect(reservation).toMatchObject({
      id: 210,
      status: 'CONFIRMED',
      quantity: 2,
      unitOriginalPrice: 8,
      unitDiscountedPrice: 4,
      qrToken: 'BIGDEAL-DEMO-210',
      completedAt: null,
    });
    await expect(m.offerRepository.getById(1)).resolves.toMatchObject({ quantity: 10 });
  });

  it.each([
    ['neobstoječ uporabnik', { userId: 999 }, 'Uporabnik ne obstaja.'],
    ['neobstoječa ponudba', { offerId: 999 }, 'Ponudba ne obstaja.'],
    ['promocijska ponudba', { offerId: 2 }, 'Promocijskih ponudb ni mogoče rezervirati.'],
    ['količina 0', { quantity: 0 }, 'Količina mora biti pozitivno celo število.'],
    ['necela količina', { quantity: 1.5 }, 'Količina mora biti pozitivno celo število.'],
    ['premalo zaloge', { quantity: 13 }, 'Na voljo ni dovolj izdelkov za rezervacijo.'],
    ['neobstoječ termin', { pickupSlotId: 999 }, 'Termin prevzema ne obstaja.'],
    ['termin druge ponudbe', { pickupSlotId: 103 }, 'Izbrani termin ne pripada tej ponudbi.'],
    ['pretekel termin', { pickupSlotId: 101 }, 'Izbrani termin prevzema ni veljaven.'],
  ])('zavrne rezervacijo: %s', async (_label, override, message) => {
    await expect(
      m.reservationRepository.create({ ...validInput, ...override })
    ).rejects.toThrow(message);
  });

  it('zavrne rezervacijo izven obdobja veljavnosti ponudbe', async () => {
    jest.setSystemTime(new Date('2026-11-01T10:00:00Z'));

    await expect(m.reservationRepository.create(validInput)).rejects.toThrow(
      'Ponudba trenutno ni aktivna.'
    );
  });

  it('zavrne rezervacijo ponudbe brez cen', async () => {
    const offer = (await m.offerRepository.getById(1))!;
    await m.offerRepository.update({ ...offer, discountedPrice: null });

    await expect(m.reservationRepository.create(validInput)).rejects.toThrow(
      'Rezervacijska ponudba nima določenih cen.'
    );
  });
});

describe('reservationRepository.cancel', () => {
  it('prekliče potrjeno rezervacijo in vrne količino v zalogo', async () => {
    const before = (await m.offerRepository.getById(3))!.quantity ?? 0;

    const reservation = await m.reservationRepository.cancel(202);

    expect(reservation.status).toBe('CANCELLED');
    await expect(m.offerRepository.getById(3)).resolves.toMatchObject({ quantity: before + 1 });
  });

  it('zavrne preklic neobstoječe ali že zaključene rezervacije', async () => {
    await expect(m.reservationRepository.cancel(9999)).rejects.toThrow('Rezervacija ne obstaja.');
    await expect(m.reservationRepository.cancel(201)).rejects.toThrow(
      'Preklicati je mogoče samo potrjene rezervacije.'
    );
  });
});

describe('reservationRepository.complete', () => {
  it('potrdi prevzem v času termina', async () => {
    jest.setSystemTime(new Date('2026-11-25T09:00:00Z'));

    const reservation = await m.reservationRepository.complete('BIGDEAL-DEMO-202');

    expect(reservation.status).toBe('COMPLETED');
    expect(reservation.completedAt).toBe('2026-11-25T09:00:00.000Z');
  });

  it('zavrne prevzem izven termina', async () => {
    await expect(m.reservationRepository.complete('BIGDEAL-DEMO-202')).rejects.toThrow(
      'Prevzem ni mogoč zunaj izbranega termina.'
    );
  });

  it('zavrne neveljavno QR-kodo in že prevzeto rezervacijo', async () => {
    await expect(m.reservationRepository.complete('NEVELJAVNO')).rejects.toThrow(
      'QR-koda ni veljavna.'
    );
    await expect(m.reservationRepository.complete('BIGDEAL-DEMO-201')).rejects.toThrow(
      'Rezervacija ni več na voljo za prevzem.'
    );
  });
});