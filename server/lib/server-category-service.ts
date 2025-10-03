import categoriesJSON from '../../shared-data/categories.json';

type CategorySlugMapValue = {
  name: string;
  description: string;
  subCategories: string[];
};

type CategoryNameMapValue = {
  slug: string;
  description: string;
};

export type Category = {
  name: string;
  slug: string;
  description: string;
  subCategories: string[];
};

class ServerCategoryService {
  slugMap: Record<string, CategorySlugMapValue>;
  categoryMap: Record<string, CategoryNameMapValue>;
  categories: Category[];

  constructor() {
    // Convert array to a map where key = category.slug
    this.categories = categoriesJSON;
    this.slugMap = categoriesJSON.reduce(
      (map, category) => {
        map[category.slug] = {
          name: category.name,
          description: category.description,
          subCategories: category.subCategories,
        };
        return map;
      },
      {} as Record<string, CategorySlugMapValue>,
    );
    this.categoryMap = categoriesJSON.reduce(
      (acc, { slug, name, description, subCategories }) => {
        // @ts-expect-error figure out type later
        acc[name] = { slug, description, subCategories };
        return acc;
      },
      {},
    );
  }
}

export default new ServerCategoryService();
