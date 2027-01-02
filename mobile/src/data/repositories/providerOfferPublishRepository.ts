import { supabase } from '@/data/supabase/client';
import { offerImageRepository, type ImageUpload } from '@/data/repositories/offerImageRepository';

// Datoteke so že prebrane kot ArrayBuffer (ImagePickerField).
type PublicationImage =
  | { type: 'new'; image: ImageUpload }
  | { type: 'existing'; path: string };

type BaseOffer = {
  businessId: string;
  locationId: string;
  categoryId: string;
  title: string;
  description: string;
  terms: string;
  validFrom: string; // ISO timestamp
  validUntil: string; // ISO timestamp
  images: PublicationImage[];
};

type PromotionOffer = BaseOffer & {
  type: 'PROMOTION';
  discountPercentage: number;
};

type ReservableOffer = BaseOffer & {
  type: 'RESERVABLE';
  originalPrice: number; // EUR; npr. 8.50, ne centi
  discountedPrice: number; // EUR
  totalQuantity: number;
  maxQuantityPerUser: number;
  slots: {
    startsAt: string; // ISO timestamp
    endsAt: string;
    maxReservations?: number;
  }[];
};

export type OfferPublicationInput = PromotionOffer | ReservableOffer;

// Napredek hranimo v obrazcu, da ob napaki ponovitev ne naredi novega osnutka
// ali ponovno doda že shranjenih terminov. Ne živi pa prek zaprtja aplikacije.
export type OfferPublicationProgress = {
  offerId: string | null;
  uploadedPaths: string[];
  imagesAssigned: boolean;
  inventorySaved: boolean;
  slotsSaved: number;
  published: boolean;
};

export function newOfferPublicationProgress(): OfferPublicationProgress {
  return {
    offerId: null,
    uploadedPaths: [],
    imagesAssigned: false,
    inventorySaved: false,
    slotsSaved: 0,
    published: false,
  };
}

export function offerPublicationErrorMessage(error: unknown): string {
  const code = error instanceof Error ? error.message : '';
  const messages: Record<string, string> = {
    NOT_AUTHENTICATED: 'Za objavo ponudbe se prijavi.',
    FORBIDDEN: 'Nimaš dovoljenja za objavljanje ponudb.',
    BUSINESS_NOT_VERIFIED: 'Podjetje še ni potrjeno. Ponudba je lahko samo osnutek.',
    LOCATION_NOT_FOUND: 'Izbrana poslovalnica ni bila najdena.',
    CATEGORY_NOT_FOUND: 'Izbrana kategorija ni bila najdena.',
    OFFER_INCOMPLETE: 'Ponudbi manjkajo obvezni podatki. Preveri datume, opis in fotografije.',
    NO_PICKUP_SLOTS: 'Dodaj vsaj en prihodnji termin prevzema.',
    OFFER_EXPIRED: 'Datum veljavnosti ponudbe je potekel.',
    INVALID_PICKUP_SLOT: 'Termin prevzema ni veljaven.',
    VALIDATION_ERROR: 'Preveri vnesene podatke.',
  };
  return messages[code] ?? 'Shranjevanje ni uspelo. Preveri povezavo in poskusi znova.';
}

// Vse poslovne spremembe potekajo prek Supabase RPC funkcij.
// Vsak naslednji korak se izvrši samo, če je prejšnji uspel.
// V primeru neuspeha ustvarjeni zapis ostane DRAFT, nikoli ga ne označimo za ACTIVE.
export const providerOfferPublishRepository = {
  async publish(
    input: OfferPublicationInput,
    progress: OfferPublicationProgress,
    onProgress?: () => void,
  ): Promise<string> {
    if (progress.published && progress.offerId) return progress.offerId;

    const notify = () => onProgress?.();
    const baseArgs = {
      p_business_location_id: input.locationId,
      p_category_id: input.categoryId,
      p_title: input.title.trim(),
      p_description: input.description.trim(),
      p_terms: input.terms.trim(),
      p_valid_from: input.validFrom,
      p_valid_until: input.validUntil,
    };

    if (!progress.offerId) {
      const { data, error } = input.type === 'PROMOTION'
        ? await supabase.rpc('create_offer', {
            ...baseArgs,
            p_type: 'PROMOTION',
            p_discount_percentage: input.discountPercentage,
          })
        : await supabase.rpc('create_offer', {
            ...baseArgs,
            p_type: 'RESERVABLE',
            p_original_price: input.originalPrice,
            p_discounted_price: input.discountedPrice,
          });

      if (error) throw error;
      if (!data) throw new Error('DRAFT_ID_MISSING');
      progress.offerId = data;
      notify();
    }

    const offerId = progress.offerId;
    if (!offerId) throw new Error('DRAFT_ID_MISSING');

    // Ob ponovitvi ne naložimo še enkrat že uspešno naloženih slik.
    for (let i = progress.uploadedPaths.length; i < input.images.length; i += 1) {
      const selected = input.images[i];
      const path = selected.type === 'existing'
        ? selected.path
        : await offerImageRepository.uploadImage(input.businessId, offerId, selected.image);
      progress.uploadedPaths.push(path);
      notify();
    }

    if (!progress.imagesAssigned) {
      await offerImageRepository.setImages(offerId, progress.uploadedPaths);
      progress.imagesAssigned = true;
      notify();
    }

    if (input.type === 'RESERVABLE') {
      if (!progress.inventorySaved) {
        const { error } = await supabase.rpc('set_offer_inventory', {
          p_offer_id: offerId,
          p_total_quantity: input.totalQuantity,
          p_max_quantity_per_user: input.maxQuantityPerUser,
        });
        if (error) throw error;
        progress.inventorySaved = true;
        notify();
      }

      for (let i = progress.slotsSaved; i < input.slots.length; i += 1) {
        const slot = input.slots[i];
        const { error } = await supabase.rpc('add_pickup_slot', {
          p_offer_id: offerId,
          p_starts_at: slot.startsAt,
          p_ends_at: slot.endsAt,
          ...(slot.maxReservations === undefined ? {} : { p_max_reservations: slot.maxReservations }),
        });
        // Če je strežnik termin ustvaril, odgovor pa ni prišel do odjemalca,
        // lahko ponovitev vrne PICKUP_SLOT_EXISTS. Podatki so med ponovitvami zaklenjeni.
        if (error && error.message !== 'PICKUP_SLOT_EXISTS') throw error;
        progress.slotsSaved += 1;
        notify();
      }
    }

    const { error: publishError } = await supabase.rpc('set_offer_status', {
      p_offer_id: offerId,
      p_status: 'ACTIVE',
    });
    if (publishError) {
      // Možen je izgubljen odgovor, čeprav je strežnik status že spremenil.
      // V tem primeru preverimo dejansko stanje, preden pokažemo napako.
      const { data } = await supabase
        .from('offers')
        .select('status')
        .eq('id', offerId)
        .maybeSingle();
      if (data?.status !== 'ACTIVE') throw publishError;
    }

    progress.published = true;
    notify();
    return offerId;
  },
};
