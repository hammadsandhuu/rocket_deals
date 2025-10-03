import categories from '../../shared-data/categories.json' with { type: 'json' };

export type Category = {
  name: string;
  description: string;
  subCategories: string[];
};

export class CategoryService {
  slugMap: Record<string, Category>;

  constructor() {
    // Convert array to a map where key = category.slug
    this.slugMap = categories.reduce(
      (map, category) => {
        map[category.slug] = {
          name: category.name,
          description: category.description,
          subCategories: category.subCategories,
        };
        return map;
      },
      {} as Record<string, Category>,
    );
  }

  /**
   * Checks if a category slug is valid.
   * @param categorySlug - The slug to validate.
   * @returns true if valid, false otherwise.
   */
  isCategorySlugValid(categorySlug: string): boolean {
    return categorySlug in this.slugMap;
  }

  getCategoryMetadata(categorySlug: string): Category {
    return this.slugMap[categorySlug];
  }
}
