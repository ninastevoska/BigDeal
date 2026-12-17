import { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import type { BuyerCategory } from '@/data/repositories/publicCatalogRepository';

import { SearchBar } from '@/shared/components/SearchBar';
import { CategoryChip } from '@/shared/components/CategoryChip';
import { IconButton } from '@/shared/components/IconButton';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { radius } from '@/theme/radius';
import { typography } from '@/theme/typography';

import type {
  MapFilterValues,
  MapOfferFilter,
} from '../mapTypes';

import {
  DEFAULT_MAP_FILTERS,
  RADIUS_OPTIONS,
  formatDistance,
} from '../mapUtils';

type Props = {
  filters: MapFilterValues;
  categories: BuyerCategory[];
  onChange: (filters: MapFilterValues) => void;
};

const OFFER_TYPES: {
  value: MapOfferFilter;
  label: string;
}[] = [
  { value: 'ALL', label: 'Vse' },
  { value: 'RESERVABLE', label: 'Rezervacijske' },
  { value: 'PROMOTION', label: 'Promocijske' },
];

export default function MapFilters({
  filters,
  categories,
  onChange,
}: Props) {
  const [expanded, setExpanded] = useState(false);

  const hasAdvancedFilters =
    filters.categorySlug !== null ||
    filters.radiusMeters !== DEFAULT_MAP_FILTERS.radiusMeters;

  function updateFilters(values: Partial<MapFilterValues>) {
    onChange({
      ...filters,
      ...values,
    });
  }

  return (
    <View style={styles.container}>
      <View style={styles.searchRow}>
        <SearchBar
          value={filters.search}
          onChangeText={search => updateFilters({ search })}
          placeholder="Poišči ponudbo ali trgovino"
          style={styles.search}
        />

        <IconButton
          icon="sliders-horizontal"
          accessibilityLabel={
            expanded ? 'Zapri filtre' : 'Odpri filtre'
          }
          variant={
            expanded || hasAdvancedFilters
              ? 'primary'
              : 'surface'
          }
          selected={expanded}
          onPress={() => setExpanded(value => !value)}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {OFFER_TYPES.map(option => (
          <CategoryChip
            key={option.value}
            label={option.label}
            selected={filters.offerType === option.value}
            onPress={() =>
              updateFilters({ offerType: option.value })
            }
            style={styles.chip}
          />
        ))}
      </ScrollView>

      {expanded && (
        <View style={styles.advancedFilters}>
          <Text style={styles.label}>
            Kategorija
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipRow}
          >
            <CategoryChip
              label="Vse kategorije"
              selected={filters.categorySlug === null}
              onPress={() =>
                updateFilters({ categorySlug: null })
              }
              style={styles.chip}
            />

            {categories.map(category => (
              <CategoryChip
                key={category.id}
                label={category.name}
                selected={
                  filters.categorySlug === category.slug
                }
                onPress={() =>
                  updateFilters({
                    categorySlug: category.slug,
                  })
                }
                style={styles.chip}
              />
            ))}
          </ScrollView>

          <Text style={styles.label}>
            Iskalni radij
          </Text>

          <View style={styles.radiusOptions}>
            {RADIUS_OPTIONS.map(radiusMeters => (
              <CategoryChip
                key={radiusMeters}
                label={formatDistance(radiusMeters)}
                selected={
                  filters.radiusMeters === radiusMeters
                }
                onPress={() =>
                  updateFilters({ radiusMeters })
                }
                style={styles.chip}
              />
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.sm,
  },

  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },

  search: {
    flex: 1,
  },

  chipRow: {
    gap: spacing.sm,
    alignItems: 'center',
  },

  chip: {
    paddingHorizontal: spacing.md,
  },

  advancedFilters: {
    padding: spacing.md,
    gap: spacing.sm,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },

  label: {
    ...typography.bodySmall,
    color: colors.text,
    fontWeight: '600',
  },

  radiusOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
});
