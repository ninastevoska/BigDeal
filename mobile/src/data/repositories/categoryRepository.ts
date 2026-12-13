import { mockStore } from '../mockStore';
import type { Category } from '@/models/Category';

export const categoryRepository = {

  async getAll(): Promise<Category[]> {
    return mockStore.getCategories();
  }

};
