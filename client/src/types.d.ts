export type Layout = 'grid' | 'list';
export type Theme =
  | 'light'
  | 'dark'
  | 'system'
  | 'latte'
  | 'frappe'
  | 'macchiato'
  | 'mocha'
  | 'rose-pine'
  | 'rose-pine-moon'
  | 'rose-pine-dawn'
  | 'solarized-dark';

export type PostStatuses =
  | 'ai-review'
  | 'poster-review'
  | 'active'
  | 'staff-review'
  | 'expired'
  | 'archived';

export type UserPreferences = {
  layout: Layout;
  theme: Theme;
  emailPreferences: {
    dealAlerts: boolean;
    newsletter: boolean;
    priceDrops: boolean;
  };
  pinnedCategories: string[];
  pinnedStores: string[];
};

export type DealFormValues = {
  dealUrl: string;
  title: string;
  content: string;
  price: string;
  originalPrice: string;
  storeSlug: string;
  categorySlug: string;
  subCategorySlug: string;
  imageFiles: File[];
  currency: string;
  subtitle: string;
};

export type PaginatedPost = {
  posts: Post[];
  total: number;
  page: number;
  limit: number;
};

export interface Comment {
  id: number;
  postId: number;
  content: string;
  createdAt: string;
  username: string;
  post: {
    id: number;
    title: string;
  };
  votes: number;
  parentId: number | null;
  replies: Comment[];
  userVote: number | null;
  deleted: boolean;
  edited: boolean;
  isOwner: boolean;
  hasReported: boolean;
  voteAggregatedAt: string;
  userVoteUpdatedAt: string | null;
}

export interface Post {
  id: number;
  title: string;
  content: string;
  votes: number;
  voteAggregatedAt: string; // ISO string or Date, adjust based on your parsing
  imageUrl: string;
  dealUrl: string;
  price?: number;
  originalPrice: number;
  storeSlug: string;
  categorySlug: string;
  status: PostStatuses;
  expiredAt: string | null; // ISO string, Date or null if no expiration
  createdAt: string; // ISO string or Date
  updatedAt: string; // ISO string or Date
  currency: string;
  commentCount?: number;
  isBookmarked: boolean;
  isOwner: boolean;
  edited: boolean;
  subtitle?: string;
  userVote: number | null;
  userVoteUpdatedAt: string | null; // ISO string or Date
  foundBy: string;
}

export interface PostImage {
  id: number;
  postId: number;
  imageUrl: string;
  sequence: number;
  createdAt: string;
}

export type SearchDateRanges = '24h' | '1w' | '1m' | '1y' | 'all';
export type SearchDiscountRanges = '' | '10' | '25' | '50' | '75';
export type PostStatuses = 'active' | 'expired' | 'deleted';

export type SortOrder =
  | 'popularity_desc'
  | 'popularity_asc'
  | 'newest'
  | 'oldest'
  | 'price_desc'
  | 'price_asc';

export interface SearchFilters {
  datePosted?: SearchDateRanges;
  discount?: SearchDiscountRanges;
  priceRange?: [number, number];
  categories?: string[];
  subCategories?: string[];
  stores?: string[];
  statuses?: PostStatuses[];
}

export type Currency = 'USD' | 'CAD';

export type Store = {
  slug: string;
  name: string;
  currency: Currency;
  url: string;
  iconUrl?: string;
  description: string;
};

export type PaginatedStore = {
  stores: Store[];
  total: number;
  page: number;
  limit: number;
};

export type Image = {
  id: number;
  imageUrl: string;
};
