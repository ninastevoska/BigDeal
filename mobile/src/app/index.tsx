import { useState } from 'react';

import CategoriesScreen from '@/features/offers/screens/Categories/CategoriesScreen';
import OfferListScreen from '@/features/offers/screens/OfferList/OfferListScreen';

export default function HomeScreen() {

  const [categoryId, setCategoryId] = useState<number | null>(null);

  if (categoryId !== null) {
    return (
      <OfferListScreen
        categoryId={categoryId}
        onBack={() => setCategoryId(null)}
      />
    );
  }

  return (
    <CategoriesScreen onSelectCategory={setCategoryId} />
  );
}