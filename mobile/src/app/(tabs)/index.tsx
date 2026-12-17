import { useState } from 'react';

import type { BuyerCategory } from '@/data/repositories/publicCatalogRepository';
import CategoriesScreen from '@/features/offers/screens/Categories/CategoriesScreen';
import OfferListScreen from '@/features/offers/screens/OfferList/OfferListScreen';

export default function HomeScreen() {
  const [selectedCategory, setSelectedCategory] = useState<BuyerCategory | null>(null);

  if (selectedCategory !== null) {
    return (
      <OfferListScreen
        category={selectedCategory}
        onBack={() => setSelectedCategory(null)}
      />
    );
  }

  return <CategoriesScreen onSelectCategory={setSelectedCategory} />;
}