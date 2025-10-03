import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  decimal,
  foreignKey,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export type UserPreferences = {
  layout: 'grid' | 'list';
  pagination: 'infinite' | 'paged';
  theme: 'system' | 'light' | 'dark';
  emailPreferences: {
    dealAlerts: boolean;
    newsletter: boolean;
    priceDrops: boolean;
  };
  pinnedCategories: string[];
};

export const postStatuses = pgEnum('post_statuses', [
  'ai-review',
  'poster-review',
  'active',
  'staff-review',
  'expired',
  'archived',
  'deleted',
]);
export const currencies = pgEnum('currencies', ['USD', 'CAD']);
export const storeRequestStatuses = pgEnum('store_request_statuses', [
  'pending',
  'approved',
  'rejected',
]);

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    kindeId: text('kindeId'),
    email: text('email').unique(),
    username: varchar('username', { length: 30 }).unique(),
    preferences: jsonb('preferences')
      .$type<UserPreferences>()
      .default({
        layout: 'grid',
        pagination: 'infinite',
        theme: 'system',
        emailPreferences: {
          dealAlerts: true,
          newsletter: true,
          priceDrops: true,
        },
        pinnedCategories: [],
      }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    usernameChangeDate: timestamp('username_changed_date'),
    deleted: boolean('deleted').default(false),
    deletedAt: timestamp('deleted_at'),
  },
  (_table) => ({
    // The check constraint ensures that if username is not null,
    // it contains only letters, numbers, periods, and underscores.
    usernameRegexCheck: sql`CHECK ("username" IS NULL OR "username" ~ '^[A-Za-z0-9._]+$')`,
  }),
);

export const userPermissions = pgTable('userPermissions', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull()
    .unique(),
  isSuperUser: boolean('isSuperUser').default(false).notNull(),
  isModerator: boolean('isModerator').default(false).notNull(),
  isStaff: boolean('isStaff').default(false).notNull(),
  deleted: boolean('deleted').default(false).notNull(),
});

export const userNotifications = pgTable('userNotifications', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  url: text('url').notNull(),
  message: text('message').notNull(),
  seen: boolean('seen').default(false).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// DO NOT JOIN, this is purely for pulling statistics
export const userLeaderboard = pgTable('userLeaderboard', {
  id: serial('id').primaryKey(),
  userId: integer('user_id'),
  username: varchar('username'),
  points: integer('points').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const stores = pgTable('stores', {
  slug: text('slug').notNull().primaryKey().unique(),
  name: text('name').notNull(),
  iconUrl: text('icon_url'),
  url: text('url').notNull(),
  currency: currencies('currency').notNull(),
  description: text('description').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  deleted: boolean('deleted').default(false),
  deletedAt: timestamp('deleted_at'),
});

export const posts = pgTable('posts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  title: text('title').notNull(),
  subtitle: text('subtitle'),
  content: text('content').notNull(),
  votes: integer('votes').notNull().default(1),
  voteAggregatedAt: timestamp('vote_aggregated_at').defaultNow(),
  imageUrl: text('image_url').notNull(),
  dealUrl: text('deal_url').notNull(),
  price: decimal('price', { precision: 10, scale: 2 }),
  originalPrice: decimal('original_price', { precision: 10, scale: 2 }),
  storeSlug: text('store_slug')
    .notNull()
    .references(() => stores.slug),
  categorySlug: text('categorySlug').notNull(),
  subCategorySlug: text('subCategorySlug'),
  status: postStatuses('status').default('ai-review').notNull(),
  expiredAt: timestamp('expired_at'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  currency: currencies('currency').default('USD').notNull(),
  edited: boolean('edited').default(false),
});

export const postReviews = pgTable('postReviews', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  reviewedBy: integer('reviewed_by')
    .references(() => users.id)
    .notNull(),
  postId: integer('post_id')
    .references(() => posts.id)
    .notNull(),
  feedback: text('feedback').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const votes = pgTable(
  'votes',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id)
      .notNull(),
    postId: integer('post_id')
      .references(() => posts.id)
      .notNull(),
    value: integer('value').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => {
    return {
      uniqueUserPostVote: uniqueIndex('unique_user_post_vote').on(
        table.userId,
        table.postId,
      ),
    };
  },
);

export const comments = pgTable(
  'comments',
  {
    id: serial('id').primaryKey(),
    content: text('content').notNull(),
    votes: integer('votes').notNull().default(1),
    voteAggregatedAt: timestamp('vote_aggregated_at').defaultNow().notNull(),
    userId: integer('user_id')
      .references(() => users.id)
      .notNull(),
    deleted: boolean('deleted').default(false),
    edited: boolean('edited').default(false),
    postId: integer('post_id')
      .references(() => posts.id)
      .notNull(),
    parentId: integer('parent_id'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => {
    return {
      parentReference: foreignKey({
        columns: [table.parentId],
        foreignColumns: [table.id],
        name: 'comments_parent_id_fkey',
      }),
    };
  },
);

export const commentVotes = pgTable(
  'comment_votes',
  {
    id: serial('id').primaryKey(),
    userId: integer('user_id')
      .references(() => users.id)
      .notNull(),
    commentId: integer('comment_id')
      .references(() => comments.id)
      .notNull(),
    value: integer('value').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => {
    return {
      uniqueUserCommentVote: uniqueIndex('unique_user_comment_vote').on(
        table.userId,
        table.commentId,
      ),
    };
  },
);

export const bookmarks = pgTable('bookmarks', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  postId: integer('post_id')
    .references(() => posts.id)
    .notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// Add post images table
export const postImages = pgTable('post_images', {
  id: serial('id').primaryKey(),
  postId: integer('post_id')
    .references(() => posts.id)
    .notNull(),
  imageUrl: text('image_url').notNull(),
  sequence: integer('sequence').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
});

// Add post reports table
export const postReports = pgTable('post_reports', {
  id: serial('id').primaryKey(),
  reportedBy: integer('reported_by')
    .references(() => users.id)
    .notNull(),
  postId: integer('post_id')
    .references(() => posts.id)
    .notNull(),
  reason: text('reason').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  deleted: boolean('deleted').default(false),
  deletedAt: timestamp('deleted_at'),
});

// Add comment reports table
export const commentReports = pgTable('comment_reports', {
  id: serial('id').primaryKey(),
  reportedBy: integer('reported_by')
    .references(() => users.id)
    .notNull(),
  commentId: integer('comment_id')
    .references(() => comments.id)
    .notNull(),
  postId: integer('post_id')
    .references(() => posts.id)
    .notNull(),
  reason: text('reason').notNull(),
  createdAt: timestamp('created_at').defaultNow(),
  deleted: boolean('deleted').default(false),
  deletedAt: timestamp('deleted_at'),
});

export const bugReports = pgTable('bug_reports', {
  id: serial('id').primaryKey(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  userId: integer('user_id'),
  reportType: varchar('report_type', { length: 20 }).notNull(), // 'bug' or 'feature'
  title: text('title').notNull(),
  description: text('description').notNull(),
});

// Add store requests table
export const storeRequests = pgTable('store_requests', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  name: text('name').notNull(),
  url: text('url').notNull(),
  description: text('description').notNull(),
  currency: currencies('currency').notNull(),
  status: storeRequestStatuses('status').default('pending').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  reviewedBy: integer('reviewed_by').references(() => users.id),
  reviewedAt: timestamp('reviewed_at'),
});

// Update post relations to include images
export const postsRelations = relations(posts, ({ one, many }) => ({
  user: one(users, {
    fields: [posts.userId],
    references: [users.id],
  }),
  comments: many(comments),
  votes: many(votes),
  bookmarkedBy: many(bookmarks),
  images: many(postImages),
  store: one(stores, {
    fields: [posts.storeSlug],
    references: [stores.slug],
  }),
  review: one(postReviews, {
    fields: [posts.id],
    references: [postReviews.postId],
  }),
}));

export const storesRelations = relations(stores, ({ many }) => ({
  posts: many(posts),
}));

export const usersRelations = relations(users, ({ many }) => ({
  posts: many(posts),
  comments: many(comments),
  votes: many(votes),
  bookmarks: many(bookmarks),
  permissions: many(userPermissions),
  notifications: many(userNotifications),
}));

export const commentsRelations = relations(comments, ({ one, many }) => ({
  user: one(users, {
    fields: [comments.userId],
    references: [users.id],
  }),
  post: one(posts, {
    fields: [comments.postId],
    references: [posts.id],
  }),
  parent: one(comments, {
    fields: [comments.parentId],
    references: [comments.id],
  }),
  votes: many(commentVotes),
}));

export const votesRelations = relations(votes, ({ one }) => ({
  user: one(users, {
    fields: [votes.userId],
    references: [users.id],
  }),
  post: one(posts, {
    fields: [votes.postId],
    references: [posts.id],
  }),
}));

export const commentVotesRelations = relations(commentVotes, ({ one }) => ({
  user: one(users, {
    fields: [commentVotes.userId],
    references: [users.id],
  }),
  comment: one(comments, {
    fields: [commentVotes.commentId],
    references: [comments.id],
  }),
}));

export const bookmarksRelations = relations(bookmarks, ({ one }) => ({
  user: one(users, {
    fields: [bookmarks.userId],
    references: [users.id],
  }),
  post: one(posts, {
    fields: [bookmarks.postId],
    references: [posts.id],
  }),
}));
// Add relations for post images
export const postImagesRelations = relations(postImages, ({ one }) => ({
  post: one(posts, {
    fields: [postImages.postId],
    references: [posts.id],
  }),
}));

export const userNotificationsRelations = relations(
  userNotifications,
  ({ one }) => ({
    user: one(users, {
      fields: [userNotifications.userId],
      references: [users.id],
    }),
  }),
);

export const userPermissionsRelations = relations(
  userPermissions,
  ({ one }) => ({
    user: one(users, {
      fields: [userPermissions.userId],
      references: [users.id],
    }),
  }),
);

// Add relations for store requests
export const storeRequestsRelations = relations(storeRequests, ({ one }) => ({
  user: one(users, {
    fields: [storeRequests.userId],
    references: [users.id],
    relationName: 'requestedByUser',
  }),
  reviewer: one(users, {
    fields: [storeRequests.reviewedBy],
    references: [users.id],
    relationName: 'reviewedByUser',
  }),
}));

// Schemas
export const insertUserSchema = createInsertSchema(users);
export const selectUserSchema = createSelectSchema(users);
export const insertPostSchema = createInsertSchema(posts);
export const insertCommentSchema = createInsertSchema(comments);
export const insertVoteSchema = createInsertSchema(votes);
export const insertCommentVoteSchema = createInsertSchema(commentVotes);
export const insertBookmarkSchema = createInsertSchema(bookmarks);
export const insertPostReportsSchema = createInsertSchema(postReports);
export const insertStoresSchema = createInsertSchema(stores);
export const insertStoreRequestSchema = createInsertSchema(storeRequests);

// Types
export type InsertUser = typeof users.$inferInsert;
export type SelectUser = typeof users.$inferSelect;
export type InsertPost = typeof posts.$inferInsert;
export type SelectPost = typeof posts.$inferSelect;
export type InsertComment = typeof comments.$inferInsert;
export type SelectComment = typeof comments.$inferSelect;
export type InsertVote = typeof votes.$inferInsert;
export type SelectVote = typeof votes.$inferSelect;
export type InsertCommentVote = typeof commentVotes.$inferInsert;
export type SelectCommentVote = typeof commentVotes.$inferSelect;
export type InsertBookmark = typeof bookmarks.$inferInsert;
export type SelectBookmark = typeof bookmarks.$inferSelect;
export type InsertPostImage = typeof postImages.$inferInsert;
export type SelectPostImage = typeof postImages.$inferSelect;
export type InsertPostReport = typeof postReports.$inferInsert;
export type InsertStore = typeof stores.$inferInsert;
export type SelectStore = typeof stores.$inferSelect;
export type InsertStoreRequest = typeof storeRequests.$inferInsert;
export type SelectStoreRequest = typeof storeRequests.$inferSelect;
