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

const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB na fotografijo

// Vrne YYYY-MM-DD samo, če je zapisan dejanski koledarski datum.
function parseSlovenianDate(text: string): string | null {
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
  ) {
    return null;
  }

  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export default function PromotionOfferForm({ businessId, onPublishingChange }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [terms, setTerms] = useState('');
  const [discount, setDiscount] = useState('');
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

  function validateForm() {
    setIsValid(false);
    let error = '';
    const percentage = Number(discount.replace(',', '.'));
    const from = parseSlovenianDate(validFrom);
    const until = parseSlovenianDate(validUntil);

    if (title.trim().length < 3) {
      error = 'Naziv ponudbe mora imeti vsaj 3 znake.';
    } else if (description.trim().length < 10) {
      error = 'Opis mora imeti vsaj 10 znakov.';
    } else if (!categoryId) {
      error = 'Izberi kategorijo.';
    } else if (!locationId) {
      error = 'Izberi lokacijo podjetja.';
    } else if (!Number.isInteger(percentage) || percentage < 1 || percentage > 99) {
      error = 'Vpiši celo število popusta med 1 in 99.';
    } else if (!from || !until) {
      error = 'Datuma vnesi v obliki DD.MM.LLLL (npr. 15.01.2027).';
    } else if (until < from) {
      error = 'Datum konca ne sme biti pred datumom začetka.';
    } else if (images.length === 0) {
      error = 'Dodaj vsaj eno fotografijo ponudbe.';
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
    const from = parseSlovenianDate(validFrom)!;
    const until = parseSlovenianDate(validUntil)!;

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
          type: 'PROMOTION',
          businessId,
          locationId,
          categoryId,
          title,
          description,
          terms,
          discountPercentage: Number(discount.replace(',', '.')),
          validFrom: startsOn,
          validUntil: expiresOn,
          images,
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
        message="Izpolni podatke, dodaj fotografije in klikni »Objavi ponudbo«. Objava zahteva potrjeno podjetje."
      />

      <View pointerEvents={locked || publishing || Boolean(publishedId) ? 'none' : 'auto'} style={locked ? styles.lockedFields : undefined}>
      <View style={styles.formFields}>
      <AppInput
        label="Naziv akcije *"
        placeholder="npr. 30 % popusta na kavo"
        value={title}
        onChangeText={(text) => { setTitle(text); clearValidation(); }}
        maxLength={120}
      />
      <AppInput
        label="Opis akcije *"
        placeholder="Opiši, kaj vključuje akcija ..."
        value={description}
        onChangeText={(text) => { setDescription(text); clearValidation(); }}
        multiline
        numberOfLines={4}
        style={styles.multiline}
      />
      <AppInput
        label="Pogoji akcije (neobvezno)"
        placeholder="npr. Velja samo ob osebnem obisku"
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

      <AppInput
        label="Odstotek popusta *"
        placeholder="npr. 30"
        keyboardType="numeric"
        value={discount}
        onChangeText={(text) => { setDiscount(text); clearValidation(); }}
        hint="Vpiši celo število od 1 do 99."
      />

      <View style={styles.dateFields}>
        <View style={styles.dateField}>
          <AppInput
            label="Velja od *"
            placeholder="01.01.2027"
            value={validFrom}
            onChangeText={(text) => { setValidFrom(text); clearValidation(); }}
            hint="DD.MM.LLLL"
          />
        </View>
        <View style={styles.dateField}>
          <AppInput
            label="Velja do *"
            placeholder="31.01.2027"
            value={validUntil}
            onChangeText={(text) => { setValidUntil(text); clearValidation(); }}
            hint="DD.MM.LLLL"
          />
        </View>
      </View>

      <ImagePickerField
        title="Fotografije akcije *"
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
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  chip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    minHeight: 44,
    justifyContent: 'center',
  },
  chipText: { ...typography.bodySmall, color: colors.text },
  selectedChip: { backgroundColor: colors.primary, borderColor: colors.primary },
  selectedChipText: { color: colors.textInverse },
  locationList: { gap: spacing.sm },
  location: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: spacing.md,
    backgroundColor: colors.surface,
    gap: spacing.xs,
  },
  locationName: { ...typography.bodySmall, fontWeight: '600', color: colors.text },
  dateFields: { flexDirection: 'row', gap: spacing.sm },
  dateField: { flex: 1, minWidth: 0 },
});
