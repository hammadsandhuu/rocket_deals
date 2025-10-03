export interface Post {
  id: number;
  userId: number;
  title: string;
  content: string;
  votes: number;
  voteAggregatedAt: string; // ISO string or Date, adjust based on your parsing
  imageUrl: string;
  dealUrl: string;
  price: number;
  originalPrice: number;
  storeSlug: string;
  categorySlug: string;
  status: string;
  expiredAt: string | null; // ISO string, Date or null if no expiration
  createdAt: string; // ISO string or Date
  updatedAt: string; // ISO string or Date
  currency: string;
  commentCount: number;
  isBookmarked: boolean;
}

export interface PostsResponse {
  posts: Post[];
  total: number;
  page: number;
  limit: number;
}
