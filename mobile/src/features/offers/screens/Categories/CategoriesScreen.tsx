
import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { Category } from '@/models/Category';
import { categoryRepository } from '@/data/repositories/categoryRepository';
import { CategoryCard } from '../../components/CategoryCard';

import { SearchBar } from '@/shared/components/SearchBar';
import { LoadingState } from '@/shared/components/LoadingState';
import { EmptyState } from '@/shared/components/EmptyState';

import { colors } from '@/theme/colors';
import { spacing } from '@/theme/spacing';
import { typography } from '@/theme/typography';

export default function CategoriesScreen() {

  const [categories, setCategories] = useState<Category[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');

  // Ob odprtju zaslona pridobimo kategorije.
  useEffect(() => {

    async function loadCategories() {
      try {
        const data = await categoryRepository.getAll();
        setCategories(data);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }

    loadCategories();

  }, []);

  // Filtriranje kategorij po nazivu.
  const filteredCategories = categories.filter(category =>
    category.name.toLowerCase().includes(search.toLowerCase())
  );

  // Klik na kategorijo.
  function openCategory(category: Category) {
  setSelectedCategory(category.name);
}

  if (loading) {
    return <LoadingState message="Nalaganje kategorij..." fullScreen />;
  }

  if (error) {
    return (
      <EmptyState
        title="Napaka"
        description="Kategorij ni bilo mogoče naložiti."
      />
    );
  }

  return (
    <SafeAreaView style={styles.container}>

      <ScrollView contentContainerStyle={styles.content}>

        <Text style={styles.logo}>BigDeal</Text>

        <Text style={styles.subtitle}>
          Več odkriješ. Manj zapraviš.
        </Text>

        <Text style={styles.heading}>
          Kaj iščeš danes?
        </Text>

        <SearchBar
          value={search}
          onChangeText={setSearch}
          placeholder="Išči kategorije"
        />

        <View style={styles.grid}>

          {filteredCategories.map(category => (

            <CategoryCard
              key={category.id}
              category={category}
              onPress={() => openCategory(category)}
            />

          ))}

        </View>

        {filteredCategories.length === 0 && (
          <EmptyState
            title="Ni rezultatov"
            description="Nobena kategorija ne ustreza iskanju."
          />
        )}
        {selectedCategory !== '' && (
            <Text>
                Izbrana kategorija: {selectedCategory}
            </Text>
        )}

      </ScrollView>

    </SafeAreaView>
  );
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: colors.background,
  },

  content: {
    padding: spacing.lg,
  },

  logo: {
    ...typography.sectionTitle,
    color: colors.primary,
  },

  subtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.xxxl,
  },

  heading: {
    ...typography.screenTitle,
    color: colors.text,
    marginBottom: spacing.lg,
  },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: spacing.md,
    marginTop: spacing.xl,
    paddingBottom: spacing.xxl,
  },

});
