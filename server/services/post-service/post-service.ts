import { postImages, posts, users } from '@db/schema';
import { asc, desc, eq, gte, ilike, inArray, lte, or, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { z } from 'zod';

import * as schema from '../../../db/schema';

interface CreatePostData {
  title: string;
  dealUrl: string;
  content: string;
  imageUrl?: string;
  userId: number;
  price: number;
  originalPrice: number;
  categorySlug: string;
  storeSlug: string;
  subCategorySlug?: string;
  currency: string;
  subtitle?: string;
}

interface PostImage {
  imageUrl: string;
  sequence: number;
  postId: number;
}

// Define a schema for the query parameters using Zod.
const getPostsSchema = z.object({
  q: z.string().optional(),
  page: z.preprocess(
    (val) => parseInt(String(val)) || 1,
    z.number().int().positive(),
  ),
  limit: z.preprocess(
    (val) => parseInt(String(val)) || 50,
    z.number().int().positive(),
  ),
  categories: z.preprocess((val) => {
    if (typeof val === 'string') {
      return val.split(',').map((cat) => cat.trim());
    }
    return val;
  }, z.array(z.string()).optional()),
  subCategories: z.preprocess((val) => {
    if (typeof val === 'string') {
      // Handle URL-encoded comma-separated string
      return decodeURIComponent(val)
        .split(',')
        .map((s) => s.trim())
        .filter((s) => s.length > 0);
    }
    return Array.isArray(val)
      ? (val as string[]).filter((s) => s.trim().length > 0)
      : [];
  }, z.array(z.string()).optional()),
  stores: z.preprocess(
    (val) =>
      typeof val === 'string'
        ? val.trim() === ''
          ? []
          : [val]
        : Array.isArray(val)
          ? (val as string[]).filter((s) => s.trim() !== '')
          : [],
    z.array(z.string()).optional(),
  ),
  datePosted: z.preprocess(
    (val) => (typeof val === 'string' && val === 'all' ? undefined : val),
    z.enum(['24h', '1w', '1m', '1y']).optional(),
  ),
  priceMin: z.preprocess(
    (val) => parseFloat(String(val)) || 0,
    z.number().nonnegative(),
  ),
  priceMax: z.preprocess(
    (val) => parseFloat(String(val)) || 10000,
    z.number().nonnegative(),
  ),
  discount: z.preprocess(
    (val) => parseFloat(String(val)) || 0,
    z.number().nonnegative(),
  ),
  sortOrder: z.string().optional(),
  statuses: z.preprocess(
    (val) =>
      typeof val === 'string'
        ? val.trim() === ''
          ? []
          : [val]
        : Array.isArray(val)
          ? (val as string[]).filter((s) => s.trim() !== '')
          : [],
    z.array(z.string()).optional(),
  ),
  currency: z.enum(['USD', 'CAD']).optional(),
});

// Recommended posts only need pagination parameters.
const recommendedPostsSchema = z.object({
  page: z.preprocess(
    (val) => parseInt(String(val)) || 1,
    z.number().int().positive(),
  ),
  limit: z.preprocess(
    (val) => parseInt(String(val)) || 50,
    z.number().int().positive(),
  ),
  currency: z.enum(['USD', 'CAD']),
});
type RecommendedPostsParams = z.infer<typeof recommendedPostsSchema>;

type GetPostsParams = z.infer<typeof getPostsSchema>;

interface GetPostsContext {
  isLoggedIn: boolean;
  user?: {
    id: number;
    categories?: string[]; // user's interested categories
  };
}

class PostService {
  private db: NodePgDatabase<typeof schema>;
  constructor(db: NodePgDatabase<typeof schema>) {
    this.db = db;
  }

  async getPosts(params: GetPostsParams, context: GetPostsContext) {
    // Validate and parse the input.
    const validated = getPostsSchema.parse(params);
    const page = validated.page;
    const limit = validated.limit;
    const offset = (page - 1) * limit;
    const q = validated.q;
    const categories = validated.categories || [];
    const subCategories = validated.subCategories || [];
    const stores = validated.stores || [];
    const datePosted = validated.datePosted;
    const priceMin = validated.priceMin;
    const priceMax = validated.priceMax;
    const discount = validated.discount;
    const sortOrder = validated.sortOrder || 'popularity_desc';
    const statuses = validated.statuses || [];
    const currency = validated.currency || 'USD';

    // Build filters.
    const postFilters: any[] = [];
    postFilters.push(eq(posts.currency, currency));

    if (categories.length) {
      postFilters.push(inArray(posts.categorySlug, categories));
    }
    if (subCategories.length) {
      // Use the drizzle-orm's inArray for proper SQL escaping
      postFilters.push(inArray(posts.subCategorySlug, subCategories));
    }
    if (stores.length) {
      postFilters.push(inArray(posts.storeSlug, stores));
    }
    if (statuses.length) {
      postFilters.push(
        inArray(posts.status, statuses as ('active' | 'expired')[]),
      );
    } else {
      postFilters.push(eq(posts.status, 'active'));
    }

    // Date filter.
    if (datePosted) {
      const now = new Date();
      let dateThreshold: Date | null = null;
      switch (datePosted) {
        case '24h':
          dateThreshold = new Date(now.setDate(now.getDate() - 1));
          break;
        case '1w':
          dateThreshold = new Date(now.setDate(now.getDate() - 7));
          break;
        case '1m':
          dateThreshold = new Date(now.setMonth(now.getMonth() - 1));
          break;
        case '1y':
          dateThreshold = new Date(now.setFullYear(now.getFullYear() - 1));
          break;
      }
      if (dateThreshold) {
        postFilters.push(gte(posts.createdAt, dateThreshold));
      }
    }

    // Price range filter.
    postFilters.push(gte(posts.price, sql`${priceMin}::numeric`));
    postFilters.push(lte(posts.price, sql`${priceMax}::numeric`));

    // Discount filter.
    if (discount > 0) {
      postFilters.push(
        gte(
          sql`((1 - (${posts.price} / ${posts.originalPrice})) * 100)`,
          discount,
        ),
      );
    }

    // Full-text search on title, content, and storeSlug.
    if (q) {
      postFilters.push(
        or(
          ilike(posts.title, `%${q}%`),
          ilike(posts.content, `%${q}%`),
          ilike(posts.storeSlug, `%${q}%`),
        ),
      );
    }

    // Determine the order-by clause.
    let orderByClause;
    if (sortOrder === 'popularity_desc') {
      orderByClause = desc(posts.votes);
    } else if (sortOrder === 'popularity_asc') {
      orderByClause = asc(posts.votes);
    } else if (sortOrder === 'newest') {
      orderByClause = desc(posts.createdAt);
    } else if (sortOrder === 'oldest') {
      orderByClause = asc(posts.createdAt);
    } else if (sortOrder === 'price_desc') {
      postFilters.push(gte(posts.price, sql`0.01::numeric`)); // Exclude posts with price null or 0.00
      orderByClause = desc(posts.price);
    } else if (sortOrder === 'price_asc') {
      postFilters.push(gte(posts.price, sql`0.01::numeric`)); // Exclude posts with price null or 0.00
      orderByClause = asc(posts.price);
    } else {
      orderByClause = desc(posts.votes);
    }

    // Execute the query with dependency injection.
    const allPosts = await this.db
      .select({
        id: posts.id,
        title: posts.title,
        content: posts.content,
        votes: posts.votes,
        voteAggregatedAt: posts.voteAggregatedAt,
        imageUrl: posts.imageUrl,
        dealUrl: posts.dealUrl,
        price: posts.price,
        originalPrice: posts.originalPrice,
        storeSlug: posts.storeSlug,
        categorySlug: posts.categorySlug,
        status: posts.status,
        expiredAt: posts.expiredAt,
        createdAt: posts.createdAt,
        updatedAt: posts.updatedAt,
        currency: posts.currency,
        edited: posts.edited,
        subtitle: posts.subtitle,
        foundBy: users.username,
        isOwner:
          context.isLoggedIn && context.user
            ? sql<boolean>`(${context.user.id} = ${posts.userId})`
            : sql<boolean>`false`,
        commentCount: sql<number>`(SELECT COUNT(*) FROM comments WHERE comments.post_id = posts.id)`,
        isBookmarked: context.isLoggedIn
          ? sql<boolean>`EXISTS (SELECT 1 FROM bookmarks WHERE bookmarks.post_id = posts.id AND bookmarks.user_id = ${context.user!.id})`
          : sql<boolean>`false`,
        userVote: context.isLoggedIn
          ? sql<number>`(SELECT value FROM votes WHERE votes.post_id = posts.id AND votes.user_id = ${context.user!.id})`
          : sql`0`,
        userVoteCreatedAt: context.isLoggedIn
          ? sql<string>`(SELECT created_at FROM votes WHERE votes.post_id = posts.id AND votes.user_id = ${context.user!.id})`
          : sql`0`,
        totalCount: sql<number>`COUNT(*) OVER()`,
      })
      .from(posts)
      .where(
        postFilters.length
          ? sql`${sql.join(postFilters, sql` AND `)}`
          : undefined,
      )
      .leftJoin(users, eq(posts.userId, users.id))
      .orderBy(orderByClause)
      .limit(limit)
      .offset(offset);

    // Extract the total count.
    const total = allPosts.length > 0 ? allPosts[0].totalCount : 0;
    return {
      posts: allPosts,
      total,
      page,
      limit,
    };
  }

  async getRecommendedPosts(
    params: RecommendedPostsParams,
    context: GetPostsContext,
  ) {
    const validated = recommendedPostsSchema.parse(params);
    const { page, limit, currency } = validated;
    const offset = (page - 1) * limit;

    // Always filter posts from the past 3 days.
    const now = new Date();
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    const postFilters: any[] = [
      gte(posts.createdAt, threeDaysAgo),
      eq(posts.status, 'active'),
      eq(posts.currency, currency),
    ];

    // If user is logged in and has categories, filter posts by those categories.
    if (context.isLoggedIn && context.user) {
      const [user] = await this.db
        .select()
        .from(users)
        .where(eq(users.id, context.user!.id))
        .limit(1);

      if (user.preferences && user.preferences.pinnedCategories) {
        postFilters.push(
          inArray(posts.categorySlug, user.preferences?.pinnedCategories),
        );
      }
    }

    // Order by top votes descending.
    const orderByClause = desc(posts.votes);

    const allPosts = await this.db
      .select({
        id: posts.id,
        title: posts.title,
        content: posts.content,
        votes: posts.votes,
        voteAggregatedAt: posts.voteAggregatedAt,
        imageUrl: posts.imageUrl,
        dealUrl: posts.dealUrl,
        price: posts.price,
        originalPrice: posts.originalPrice,
        storeSlug: posts.storeSlug,
        categorySlug: posts.categorySlug,
        status: posts.status,
        expiredAt: posts.expiredAt,
        createdAt: posts.createdAt,
        updatedAt: posts.updatedAt,
        currency: posts.currency,
        edited: posts.edited,
        subtitle: posts.subtitle,
        foundBy: users.username,
        isOwner:
          context.isLoggedIn && context.user
            ? sql<boolean>`(${context.user.id} = ${posts.userId})`
            : sql<boolean>`false`,
        commentCount: sql<number>`(SELECT COUNT(*) FROM comments WHERE comments.post_id = posts.id)`,
        isBookmarked: context.isLoggedIn
          ? sql<boolean>`EXISTS (SELECT 1 FROM bookmarks WHERE bookmarks.post_id = posts.id AND bookmarks.user_id = ${context.user!.id})`
          : sql<boolean>`false`,
        totalCount: sql<number>`COUNT(*) OVER()`,
        userVote: context.isLoggedIn
          ? sql<number>`(SELECT value FROM votes WHERE votes.post_id = posts.id AND votes.user_id = ${context.user!.id})`
          : sql`0`,
        userVoteCreatedAt: context.isLoggedIn
          ? sql<string>`(SELECT created_at FROM votes WHERE votes.post_id = posts.id AND votes.user_id = ${context.user!.id})`
          : sql`0`,
      })
      .from(posts)
      .where(sql`${sql.join(postFilters, sql` AND `)}`)
      .leftJoin(users, eq(posts.userId, users.id))
      .orderBy(orderByClause)
      .limit(limit)
      .offset(offset);

    const total = allPosts.length > 0 ? allPosts[0].totalCount : 0;
    return { posts: allPosts, total, page, limit };
  }

  async createPost(data: CreatePostData, images: PostImage[] = []) {
    const [post] = await this.db
      .insert(posts)
      .values({
        // @ts-expect-error [ROC-18]
        title: data.title,
        dealUrl: data.dealUrl,
        content: data.content,
        imageUrl: data.imageUrl,
        userId: data.userId,
        price: data.price,
        originalPrice: data.originalPrice,
        categorySlug: data.categorySlug,
        storeSlug: data.storeSlug,
        subCategorySlug: data.subCategorySlug,
        currency: data.currency,
        subtitle: data.subtitle ? data.subtitle : null,
      })
      .returning();

    if (images.length > 0) {
      const imagesWithPostId = images.map((img) => ({
        ...img,
        postId: post.id,
      }));
      await this.db.insert(postImages).values(imagesWithPostId);
    }

    return post;
  }
}

export {
  PostService,
  RecommendedPostsParams,
  GetPostsContext,
  recommendedPostsSchema,
  getPostsSchema,
};
