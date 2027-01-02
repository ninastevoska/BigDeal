import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  providerOfferFormRepository,
  type OfferFormCategory,
  type OfferFormLocation,
} from '@/data/repositories/providerOfferFormRepository';
import {
  providerOfferPublishRepository,
  newOfferPublicationProgress,
  offerPublicationErrorMessage,
} from '@/data/repositories/providerOfferPublishRepository';
import { AppInput } from '@/shared/components/AppInput';
import { FormMessage } from '@/shared/components/FormMessage';
import {
  ImagePickerField,
  type SelectedImage,
} from '@/shared/components/ImagePickerField';
import { PrimaryButton } from '@/shared/components/PrimaryButton';
import { colors } from '@/theme/colors';
import { radius } from '@/theme/radius';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

type Props = {
  businessId: string;
  onPublishingChange?: (publishing: boolean) => void;
};

type PickupSlotInput = {
  id: number;
  date: string;
  startsAt: string;
  endsAt: string;
  maxReservations: string;
};

const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024;
const MAX_SLOTS = 10;

// Datum DD.MM.LLLL pretvori v YYYY-MM-DD. Neveljaven datum vrne null.
function parseDate(text: string): string | null {
  const match = /^(\d{1,2})\.(\d{1,2})\.(\d{4})\.?$/.exec(text.trim());
  if (!match) return null;

  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));

  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) return null;

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

// Čas HH:MM (24-urni zapis), na primer 09:30.
function isValidTime(text: string): boolean {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(text.trim());
  return Boolean(match);
}

// Cena v evrih -> centi. Dovoli zapis 4,50 ali 4.50.
function parsePrice(text: string): number | null {
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(text.trim());
  if (!match) return null;

  const cents = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
}

function parsePositiveInteger(text: string): number | null {
  if (!/^\d+$/.test(text.trim())) return null;
  const value = Number(text.trim());
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

function newSlot(id: number): PickupSlotInput {
  return { id, date: '', startsAt: '', endsAt: '', maxReservations: '' };
}

export default function ReservableOfferForm({ businessId, onPublishingChange }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [terms, setTerms] = useState('');
  const [originalPrice, setOriginalPrice] = useState('');
  const [discountedPrice, setDiscountedPrice] = useState('');
  const [totalQuantity, setTotalQuantity] = useState('');
  const [maxPerUser, setMaxPerUser] = useState('1');
  const [validFrom, setValidFrom] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [images, setImages] = useState<SelectedImage[]>([]);

  const [categories, setCategories] = useState<OfferFormCategory[]>([]);
  const [locations, setLocations] = useState<OfferFormLocation[]>([]);
  const [categoryId, setCategoryId] = useState('');
  const [locationId, setLocationId] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [validationMessage, setValidationMessage] = useState('');
  const [isValid, setIsValid] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [publishedId, setPublishedId] = useState<string | null>(null);
  const [draftId, setDraftId] = useState<string | null>(null);
  const progressRef = useRef(newOfferPublicationProgress());
  const locked = Boolean(draftId);

  const [slots, setSlots] = useState<PickupSlotInput[]>([newSlot(1)]);
  const [nextSlotId, setNextSlotId] = useState(2);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    setLoadError('');

    providerOfferFormRepository.getOptions(businessId)
      .then(({ categories: loadedCategories, locations: loadedLocations }) => {
        if (!mounted) return;
        setCategories(loadedCategories);
        setLocations(loadedLocations);
        setLocationId(loadedLocations.length === 1 ? loadedLocations[0].id : '');
      })
      .catch(() => {
        if (mounted) {
          setLoadError('Kategorij ali lokacij ni bilo mogoče naložiti. Poskusi odpreti obrazec znova.');
        }
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => { mounted = false; };
  }, [businessId]);

  function clearValidation() {
    setValidationMessage('');
    setIsValid(false);
  }

  function updateSlot(id: number, field: keyof Omit<PickupSlotInput, 'id'>, text: string) {
    setSlots((current) => current.map((slot) => (
      slot.id === id ? { ...slot, [field]: text } : slot
    )));
    clearValidation();
  }

  function addSlot() {
    if (slots.length >= MAX_SLOTS) return;
    setSlots((current) => [...current, newSlot(nextSlotId)]);
    setNextSlotId((id) => id + 1);
    clearValidation();
  }

  function removeSlot(id: number) {
    setSlots((current) => current.filter((slot) => slot.id !== id));
    clearValidation();
  }

  function validateForm() {
    setIsValid(false);
    const from = parseDate(validFrom);
    const until = parseDate(validUntil);
    const originalCents = parsePrice(originalPrice);
    const discountedCents = parsePrice(discountedPrice);
    const quantity = parsePositiveInteger(totalQuantity);
    const limitPerUser = parsePositiveInteger(maxPerUser);

    let error = '';

    if (title.trim().length < 3) {
      error = 'Naziv ponudbe mora imeti vsaj 3 znake.';
    } else if (description.trim().length < 10) {
      error = 'Opis mora imeti vsaj 10 znakov.';
    } else if (!categoryId) {
      error = 'Izberi kategorijo.';
    } else if (!locationId) {
      error = 'Izberi lokacijo podjetja.';
    } else if (originalCents === null || discountedCents === null) {
      error = 'Vnesi veljavni ceni v evrih, na primer 8,00 in 4,50.';
    } else if (discountedCents >= originalCents) {
      error = 'Znižana cena mora biti nižja od redne cene.';
    } else if (quantity === null) {
      error = 'Skupna količina mora biti pozitivno celo število.';
    } else if (limitPerUser === null || (quantity !== null && limitPerUser > quantity)) {
      error = 'Največja količina na kupca mora biti od 1 do skupne količine.';
    } else if (!from || !until) {
      error = 'Datuma vnesi v obliki DD.MM.LLLL (npr. 15.01.2027).';
    } else if (until < from) {
      error = 'Datum konca ne sme biti pred datumom začetka.';
    } else if (images.length === 0) {
      error = 'Dodaj vsaj eno fotografijo ponudbe.';
    } else if (slots.length === 0) {
      error = 'Dodaj vsaj en termin prevzema.';
    }

    // Termine preverimo šele, ko so ostala obvezna polja veljavna.
    if (!error && from && until) {
      const ranges: { start: string; end: string }[] = [];
      for (let index = 0; index < slots.length; index += 1) {
        const slot = slots[index];
        const day = parseDate(slot.date);
        const startTime = slot.startsAt.trim();
        const endTime = slot.endsAt.trim();

        if (!day || !isValidTime(startTime) || !isValidTime(endTime)) {
          error = `Termin ${index + 1}: datum mora biti DD.MM.LLLL, čas pa HH:MM.`;
          break;
        }
        if (endTime <= startTime) {
          error = `Termin ${index + 1}: konec prevzema mora biti po začetku istega dne.`;
          break;
        }
        if (day < from || day > until) {
          error = `Termin ${index + 1}: datum prevzema mora biti znotraj veljavnosti ponudbe.`;
          break;
        }
        if (slot.maxReservations.trim() !== '' && parsePositiveInteger(slot.maxReservations) === null) {
          error = `Termin ${index + 1}: omejitev rezervacij mora biti pozitivno celo število.`;
          break;
        }
        if (new Date(`${day}T${startTime}:00`).getTime() <= Date.now()) {
          error = `Termin ${index + 1}: začetek prevzema mora biti v prihodnosti.`;
          break;
        }

        // Zapis primeren za preverjanje vrstnega reda in prekrivanja terminov.
        ranges.push({ start: `${day}T${startTime}`, end: `${day}T${endTime}` });
      }

      if (!error) {
        const ordered = [...ranges].sort((a, b) => a.start.localeCompare(b.start));
        for (let i = 1; i < ordered.length; i += 1) {
          if (ordered[i].start < ordered[i - 1].end) {
            error = 'Termini prevzema se ne smejo prekrivati.';
            break;
          }
        }
      }

    }

    if (error) {
      setValidationMessage(error);
      return false;
    }
    setIsValid(true);
    setValidationMessage('');
    return true;
  }

  async function publishForm() {
    if (publishing || publishedId || !validateForm()) return;
    const from = parseDate(validFrom)!;
    const until = parseDate(validUntil)!;

    // Veljavnost vključuje ves zadnji dan. Lokalno časovno območje naprave
    // pretvorimo v UTC ISO zapis, ki ga sprejme Supabase TIMESTAMPTZ.
    const startsOn = new Date(`${from}T00:00:00`).toISOString();
    const expiresOn = new Date(`${until}T23:59:59`).toISOString();
    if (new Date(expiresOn).getTime() <= Date.now()) {
      setIsValid(false);
      setValidationMessage('Končni datum veljavnosti mora biti v prihodnosti.');
      return;
    }

    setPublishing(true);
    onPublishingChange?.(true);
    setValidationMessage('');
    try {
      const offerId = await providerOfferPublishRepository.publish(
        {
          type: 'RESERVABLE',
          businessId,
          locationId,
          categoryId,
          title,
          description,
          terms,
          originalPrice: parsePrice(originalPrice)! / 100,
          discountedPrice: parsePrice(discountedPrice)! / 100,
          totalQuantity: parsePositiveInteger(totalQuantity)!,
          maxQuantityPerUser: parsePositiveInteger(maxPerUser)!,
          validFrom: startsOn,
          validUntil: expiresOn,
          images,
          slots: slots.map((slot) => {
            const day = parseDate(slot.date)!;
            return {
              startsAt: new Date(`${day}T${slot.startsAt.trim()}:00`).toISOString(),
              endsAt: new Date(`${day}T${slot.endsAt.trim()}:00`).toISOString(),
              ...(slot.maxReservations.trim() === '' ? {} : {
                maxReservations: parsePositiveInteger(slot.maxReservations)!,
              }),
            };
          }),
        },
        progressRef.current,
        () => setDraftId(progressRef.current.offerId),
      );
      setPublishedId(offerId);
      setValidationMessage(`Ponudba je uspešno objavljena! ID: ${offerId}`);
      setIsValid(true);
    } catch (error) {
      const id = progressRef.current.offerId;
      setDraftId(id);
      setIsValid(false);
      setValidationMessage(
        offerPublicationErrorMessage(error) +
        (id ? ` Osnutek je shranjen (ID: ${id}). Podatkov ne spreminjaj; klikni »Poskusi znova«.` : ''),
      );
    } finally {
      setPublishing(false);
      onPublishingChange?.(false);
    }
  }

  return (
    <View style={styles.container}>
      <FormMessage
        type="info"
        message="Izpolni ponudbo in termine prevzema, nato klikni »Objavi ponudbo«. Objava zahteva potrjeno podjetje."
      />

      <View pointerEvents={locked || publishing || Boolean(publishedId) ? 'none' : 'auto'} style={locked ? styles.lockedFields : undefined}>
      <View style={styles.formFields}>
      <AppInput
        label="Naziv ponudbe *"
        placeholder="npr. Paket svežega peciva"
        value={title}
        onChangeText={(text) => { setTitle(text); clearValidation(); }}
        maxLength={120}
      />
      <AppInput
        label="Opis ponudbe *"
        placeholder="Opiši, kaj kupec dobi ..."
        value={description}
        onChangeText={(text) => { setDescription(text); clearValidation(); }}
        multiline
        numberOfLines={4}
        style={styles.multiline}
      />
      <AppInput
        label="Pogoji prevzema (neobvezno)"
        placeholder="npr. Ob prevzemu pokaži QR-kodo."
        value={terms}
        onChangeText={(text) => { setTerms(text); clearValidation(); }}
        multiline
        numberOfLines={3}
        style={styles.multiline}
      />

      <View style={styles.section}>
        <Text style={styles.heading}>Kategorija *</Text>
        {loading ? <Text style={styles.hint}>Nalaganje kategorij ...</Text> : null}
        {!loading && categories.length === 0 ? (
          <Text style={styles.error}>Trenutno ni razpoložljivih kategorij.</Text>
        ) : null}
        <View style={styles.choices}>
          {categories.map((category) => (
            <Pressable
              key={category.id}
              accessibilityRole="button"
              accessibilityState={{ selected: categoryId === category.id }}
              onPress={() => { setCategoryId(category.id); clearValidation(); }}
              style={[styles.chip, categoryId === category.id && styles.selectedChip]}
            >
              <Text style={[styles.chipText, categoryId === category.id && styles.selectedChipText]}>
                {category.name}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>Lokacija podjetja *</Text>
        {loading ? <Text style={styles.hint}>Nalaganje lokacij ...</Text> : null}
        {!loading && locations.length === 0 ? (
          <Text style={styles.error}>Podjetje nima aktivne lokacije.</Text>
        ) : null}
        <View style={styles.locationList}>
          {locations.map((location) => (
            <Pressable
              key={location.id}
              accessibilityRole="button"
              accessibilityState={{ selected: locationId === location.id }}
              onPress={() => { setLocationId(location.id); clearValidation(); }}
              style={[styles.location, locationId === location.id && styles.selectedChip]}
            >
              <Text style={[styles.locationName, locationId === location.id && styles.selectedChipText]}>
                {location.name}
              </Text>
              <Text style={[styles.hint, locationId === location.id && styles.selectedChipText]}>
                {location.streetAddress}, {location.city}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>

      {loadError ? <FormMessage type="error" message={loadError} /> : null}

      <View style={styles.section}>
        <Text style={styles.heading}>Cena in zaloga</Text>
        <View style={styles.twoColumns}>
          <View style={styles.column}>
            <AppInput
              label="Redna cena (€) *"
              placeholder="8,00"
              keyboardType="decimal-pad"
              value={originalPrice}
              onChangeText={(text) => { setOriginalPrice(text); clearValidation(); }}
            />
          </View>
          <View style={styles.column}>
            <AppInput
              label="Znižana cena (€) *"
              placeholder="4,50"
              keyboardType="decimal-pad"
              value={discountedPrice}
              onChangeText={(text) => { setDiscountedPrice(text); clearValidation(); }}
            />
          </View>
        </View>
        <Text style={styles.hint}>Popust se lahko kasneje samodejno izračuna iz obeh cen.</Text>
        <View style={styles.twoColumns}>
          <View style={styles.column}>
            <AppInput
              label="Skupna količina *"
              placeholder="20"
              keyboardType="number-pad"
              value={totalQuantity}
              onChangeText={(text) => { setTotalQuantity(text); clearValidation(); }}
            />
          </View>
          <View style={styles.column}>
            <AppInput
              label="Največ na kupca *"
              placeholder="1"
              keyboardType="number-pad"
              value={maxPerUser}
              onChangeText={(text) => { setMaxPerUser(text); clearValidation(); }}
            />
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>Veljavnost ponudbe</Text>
        <View style={styles.twoColumns}>
          <View style={styles.column}>
            <AppInput
              label="Velja od *"
              placeholder="01.01.2027"
              value={validFrom}
              onChangeText={(text) => { setValidFrom(text); clearValidation(); }}
              hint="DD.MM.LLLL"
            />
          </View>
          <View style={styles.column}>
            <AppInput
              label="Velja do *"
              placeholder="31.01.2027"
              value={validUntil}
              onChangeText={(text) => { setValidUntil(text); clearValidation(); }}
              hint="DD.MM.LLLL"
            />
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.heading}>Termini prevzema *</Text>
        <Text style={styles.hint}>
          Dodaj vsaj en prihodnji termin. Za vsak termin izberi datum ter uro začetka in konca istega dne.
        </Text>
        {slots.map((slot, index) => (
          <View key={slot.id} style={styles.slotCard}>
            <View style={styles.slotHeader}>
              <Text style={styles.slotTitle}>Termin {index + 1}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Odstrani termin ${index + 1}`}
                disabled={slots.length <= 1}
                onPress={() => removeSlot(slot.id)}
              >
                <Text style={[styles.removeText, slots.length <= 1 && styles.disabledText]}>
                  Odstrani
                </Text>
              </Pressable>
            </View>
            <AppInput
              label="Datum prevzema *"
              placeholder="15.01.2027"
              hint="DD.MM.LLLL"
              value={slot.date}
              onChangeText={(text) => updateSlot(slot.id, 'date', text)}
            />
            <View style={styles.twoColumns}>
              <View style={styles.column}>
                <AppInput
                  label="Od *"
                  placeholder="10:00"
                  value={slot.startsAt}
                  onChangeText={(text) => updateSlot(slot.id, 'startsAt', text)}
                  hint="HH:MM"
                />
              </View>
              <View style={styles.column}>
                <AppInput
                  label="Do *"
                  placeholder="12:00"
                  value={slot.endsAt}
                  onChangeText={(text) => updateSlot(slot.id, 'endsAt', text)}
                  hint="HH:MM"
                />
              </View>
            </View>
            <AppInput
              label="Največ rezervacij v terminu (neobvezno)"
              placeholder="npr. 10"
              keyboardType="number-pad"
              value={slot.maxReservations}
              onChangeText={(text) => updateSlot(slot.id, 'maxReservations', text)}
            />
          </View>
        ))}
        <PrimaryButton
          title="+ Dodaj termin prevzema"
          fullWidth
          disabled={slots.length >= MAX_SLOTS}
          onPress={addSlot}
        />
        <Text style={styles.hint}>Največ {MAX_SLOTS} terminov v enem vnosu.</Text>
      </View>

      <ImagePickerField
        title="Fotografije ponudbe *"
        value={images}
        onChange={(selected) => { setImages(selected); clearValidation(); }}
        maxImages={MAX_IMAGES}
        maxSize={MAX_IMAGE_SIZE}
      />
      <Text style={styles.hint}>
        Izberi slike iz galerije ali na telefonu klikni »Posnemi fotografijo«. Prva fotografija je naslovna.
      </Text>

      </View>
      </View>
      {locked && !publishedId ? (
        <FormMessage type="info" message="Osnutek je že ustvarjen. Da ponovitev ne bi podvojila ponudbe, je urejanje polj začasno zaklenjeno." />
      ) : null}

      {validationMessage ? (
        <FormMessage
          type={isValid ? 'success' : 'error'}
          message={validationMessage}
        />
      ) : null}

      <PrimaryButton
        title={publishedId ? 'Ponudba objavljena' : publishing ? 'Objavljam ...' : draftId ? 'Poskusi znova' : 'Objavi ponudbo'}
        fullWidth
        disabled={loading || Boolean(loadError) || Boolean(publishedId)}
        loading={publishing}
        onPress={() => { void publishForm(); }}
      />
      <Text style={styles.hint}>
        * Obvezno polje. Objavljena ponudba je vidna kupcem; ob neuspehu ostane osnutek.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.lg },
  formFields: { gap: spacing.lg },
  lockedFields: { opacity: 0.65 },
  section: { gap: spacing.sm },
  heading: { ...typography.bodySmall, fontWeight: '600', color: colors.text },
  hint: { ...typography.caption, color: colors.textSecondary },
  error: { ...typography.bodySmall, color: colors.error },
  multiline: { minHeight: 100, textAlignVertical: 'top' },
  twoColumns: { flexDirection: 'row', gap: spacing.sm },
  column: { flex: 1, minWidth: 0 },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    paddingHorizontal: spacing.md, paddingVertical: spacing.sm,
    backgroundColor: colors.surface, minHeight: 44, justifyContent: 'center',
  },
  chipText: { ...typography.bodySmall, color: colors.text },
  selectedChip: { backgroundColor: colors.primary, borderColor: colors.primary },
  selectedChipText: { color: colors.textInverse },
  locationList: { gap: spacing.sm },
  location: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.md,
    padding: spacing.md, backgroundColor: colors.surface, gap: spacing.xs,
  },
  locationName: { ...typography.bodySmall, fontWeight: '600', color: colors.text },
  slotCard: {
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg,
    backgroundColor: colors.surface, padding: spacing.md, gap: spacing.md,
  },
  slotHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  slotTitle: { ...typography.cardTitle, color: colors.primary },
  removeText: { ...typography.bodySmall, color: colors.error, fontWeight: '600' },
  disabledText: { color: colors.disabled },
});
