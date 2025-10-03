import categoriesJSON from '../../../shared-data/categories.json';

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

export type SubCategory = {
  name: string;
  parentCategory: string;
  parentSlug: string;
};

class ClientCategoryService {
  slugMap: Record<string, CategorySlugMapValue>;
  categoryMap: Record<string, CategoryNameMapValue>;
  categories: Category[];
  subCategories: SubCategory[];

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

    // Create a flat list of subcategories with parent information
    this.subCategories = categoriesJSON.flatMap((category) =>
      category.subCategories.map((subCategoryName) => ({
        name: subCategoryName,
        parentCategory: category.name,
        parentSlug: category.slug,
      })),
    );
  }

  // Get all subcategories
  getAllSubCategories(): SubCategory[] {
    return this.subCategories;
  }

  // Search categories and subcategories
  searchCategories(query: string): {
    categories: Category[];
    subCategories: SubCategory[];
  } {
    const normalizedQuery = query.toLowerCase().trim();

    const matchingCategories = this.categories.filter((category) =>
      category.name.toLowerCase().includes(normalizedQuery),
    );

    const matchingSubCategories = this.subCategories.filter((subCategory) =>
      subCategory.name.toLowerCase().includes(normalizedQuery),
    );

    return {
      categories: matchingCategories,
      subCategories: matchingSubCategories,
    };
  }
}

export default new ClientCategoryService();
