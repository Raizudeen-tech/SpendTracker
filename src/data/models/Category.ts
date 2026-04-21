export type CategoryType = 'expense' | 'income';

export interface Category {
  id: number;
  name: string;
  color: string;
  icon: string;
  type: CategoryType;
  createdAt: string;
}

export interface CreateCategoryDTO {
  name: string;
  color: string;
  icon: string;
  type: CategoryType;
}

export interface UpdateCategoryDTO {
  id: number;
  name?: string;
  color?: string;
  icon?: string;
  type?: CategoryType;
}
