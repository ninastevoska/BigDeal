import type { AppIconName } from '@/shared/components/AppIcon';

type CategoryTheme = {
  icon: AppIconName;
  background: string;
  foreground: string;
};

const categoryThemes: Record<string, CategoryTheme> = {
  'food-and-drinks': {
    icon: 'utensils',
    background: '#F4D9BD',
    foreground: '#87451E',
  },
  groceries: {
    icon: 'shopping-basket',
    background: '#DCE8BD',
    foreground: '#425E27',
  },
  fashion: {
    icon: 'shirt',
    background: '#E9D8ED',
    foreground: '#754783',
  },
  electronics: {
    icon: 'laptop',
    background: '#D9E1E9',
    foreground: '#41566C',
  },
  beauty: {
    icon: 'sparkles',
    background: '#F0D8DE',
    foreground: '#93465F',
  },
  sports: {
    icon: 'dumbbell',
    background: '#D3E5F0',
    foreground: '#315B83',
  },
  'home-and-garden': {
    icon: 'armchair',
    background: '#E9DFCE',
    foreground: '#735A38',
  },
  other: {
    icon: 'gift',
    background: '#CFE6DF',
    foreground: '#236654',
  },
};

const fallbackTheme: CategoryTheme = {
  icon: 'tag',
  background: '#E7EADF',
  foreground: '#34462F',
};

export function getCategoryTheme(slug: string): CategoryTheme {
  return categoryThemes[slug] ?? fallbackTheme;
}