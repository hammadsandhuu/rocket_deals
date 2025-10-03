import crypto from 'crypto';
import { createServer, type Server } from 'http';
import { DeleteObjectCommand, PutObjectCommand } from '@aws-sdk/client-s3';
import {
  bookmarks,
  bugReports,
  commentReports,
  comments,
  commentVotes,
  postImages,
  postReports,
  postReviews,
  posts,
  storeRequests,
  stores,
  userPermissions,
  UserPreferences,
  users,
  votes,
  type InsertPostImage,
} from '@db/schema';
import { protectRoute } from '@kinde-oss/kinde-node-express';
import { Users } from '@kinde/management-api-js';
import { and, asc, desc, eq, inArray, sql } from 'drizzle-orm';
import type { Express } from 'express';
import multer from 'multer';

import { isMoreThanAMonthAgo } from './helpers/date-helpers';
import { canViewPost } from './helpers/role-permission-helpers';
import { userMiddleware } from './middleware/user-middleware';
import { registerModerationRoutes } from './routes/moderation.ts';
import { registerNotificationRoutes } from './routes/notification';
import { registerReportRoutes } from './routes/report.ts';
import { registerScoreRoutes } from './routes/score.ts';
import { registerStaffRoutes } from './routes/staff.ts';
import { registerStoreRoutes } from './routes/store.ts';
import { getPostsSchema } from './services/post-service';
import {
  GetPostsContext,
  recommendedPostsSchema,
} from './services/post-service/post-service.ts';

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (_, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only images are allowed'));
    }
  },
});

export function registerRoutes(app: Express): Server {
  // Register other route groups
  registerNotificationRoutes(app);
  registerScoreRoutes(app);
  registerStoreRoutes(app);
  registerStaffRoutes(app);
  registerModerationRoutes(app);
  registerReportRoutes(app);

  // URL Analysis endpoint
  app.post('/api/analyze-url', protectRoute, async (req, res, _next) => {
    const { url } = req.body;
    if (!url) {
      res.status(400).json({ message: 'URL is required' });
      return;
    }
    try {
      new URL(url); // Validate URL format
    } catch (_e) {
      res.status(400).json({ message: 'Invalid URL format' });
      return;
    }
    const analysis = await req.app.openAIService.analyzeUrl(url);
    console.log(analysis);
    if (analysis !== null) {
      res.json(JSON.parse(analysis));
    } else {
      res.json({});
    }
  });

  // Create a post with image uploads
  app.post(
    '/api/posts',
    protectRoute,
    userMiddleware,
    upload.array('images'),
    async (req, res, _next) => {
      if (!req.user?.username) {
        res
          .status(400)
          .json({ message: 'User name is required to submit posts' });
        return;
      }

      const jsonData = req.body.jsonData ? JSON.parse(req.body.jsonData) : null;
      if (!jsonData) {
        throw new Error('No jsonData was passed to the api: /api/posts');
      }

      if (!req.files || req.files.length === 0) {
        res.status(400).json({
          message: 'A post must have at least one image.',
        });
        return;
      }

      if (!req.app.categoryService.isCategorySlugValid(jsonData.categorySlug)) {
        throw new Error(`Category: ${jsonData.categorySlug} is not valid`);
      }

      if (
        jsonData.content &&
        app.profanityService.containsProfanity(jsonData.content)
      ) {
        res.status(400).json({
          message:
            'Post content contains profanity, please remove before posting',
        });
        return;
      }

      if (
        jsonData.title &&
        app.profanityService.containsProfanity(jsonData.title)
      ) {
        res.status(400).json({
          message:
            'Post title contains profanity, please remove before posting',
        });
        return;
      }

      const images: InsertPostImage[] = [];
      if (Array.isArray(req.files)) {
        for (let i = 0; i < req.files.length; i++) {
          const file = req.files[i];
          const fileExtension = file.originalname.split('.').pop();
          const fileName = `${crypto.randomUUID()}.${fileExtension}`;
          const bucketName = app.get('customSettings')['s3PostImagesBucket'];

          await app.objectStorage.send(
            new PutObjectCommand({
              Bucket: bucketName,
              Key: fileName,
              Body: file.buffer,
              ContentType: file.mimetype,
            }),
          );

          const s3Address = app.get('customSettings')['s3Address'];
          images.push({
            imageUrl: `${s3Address}/${bucketName}/${fileName}`,
            sequence: parseInt(req.body[`sequence_${i}`] || i.toString()),
            postId: 0,
          });
        }
      }

      // Convert empty price strings to null
      const price = jsonData.price === '' ? null : jsonData.price;
      const originalPrice =
        jsonData.originalPrice === '' ? null : jsonData.originalPrice;

      const post = await app.postService.createPost(
        {
          title: jsonData.title,
          dealUrl: jsonData.dealUrl,
          content: jsonData.content,
          imageUrl: images[0]?.imageUrl,
          userId: req.user!.id,
          price: price,
          originalPrice: originalPrice,
          categorySlug: jsonData.categorySlug,
          storeSlug: jsonData.storeSlug,
          subCategorySlug: jsonData.subCategorySlug,
          currency: jsonData.currency,
          subtitle: jsonData.subtitle,
        },
        images,
      );

      await app.notificationService.createNotification(
        req.user!.id,
        `/post/${post.id}`,
        `Your post ${post.title} has been received and is now being reviewed`,
      );

      await app.boss.send('deals-ai-review', {
        postId: post.id,
      });

      res.status(201).json(post);
    },
  );

  // Get all posts with complete data
  app.get('/api/posts', userMiddleware, async (req, res, _next) => {
    const queryParams = getPostsSchema.parse(req.query);
    const context: GetPostsContext = {
      isLoggedIn: req.isLoggedIn,
      user: req.user,
    };
    const result = await app.postService.getPosts(queryParams, context);
    res.json(result);
    return;
  });

  app.get('/api/posts/recommended', userMiddleware, async (req, res, _next) => {
    const queryParams = recommendedPostsSchema.parse(req.query);
    const context: GetPostsContext = {
      isLoggedIn: req.isLoggedIn,
      user: req.user, // assuming req.user includes a "categories" array when logged in
    };
    const result = await app.postService.getRecommendedPosts(
      queryParams,
      context,
    );
    res.json(result);
  });

  // Soft delete a post
  app.delete('/api/posts/:id', userMiddleware, async (req, res, _next) => {
    const postId = parseInt(req.params.id, 10);
    if (!req.isLoggedIn) {
      res.status(401).json({ message: 'Unauthorized' });
      return;
    }
    const [updatedPost] = await app.db
      .update(posts)
      .set({ status: 'deleted' })
      .where(eq(posts.id, postId))
      .returning();
    if (!updatedPost) {
      res.sendStatus(404);
      return;
    }
    res.json({ message: 'Post deleted successfully', post: updatedPost });
    return;
  });

  // Get single post with details
  app.get('/api/posts/:id', userMiddleware, async (req, res, _next) => {
    const postId = parseInt(req.params.id, 10);
    if (isNaN(postId)) {
      res.status(400).json({ message: 'Invalid post id' });
      return;
    }

    const post = await app.db.query.posts.findFirst({
      columns: {
        id: true,
        title: true,
        content: true,
        imageUrl: true,
        price: true,
        originalPrice: true,
        storeSlug: true,
        status: true,
        categorySlug: true,
        subCategorySlug: true,
        createdAt: true,
        expiredAt: true,
        dealUrl: true,
        votes: true,
        voteAggregatedAt: true,
        userId: true,
        currency: true,
        edited: true,
        subtitle: true,
      },
      where: eq(posts.id, postId),
      with: {
        user: {
          columns: {
            createdAt: true,
            username: true,
            deleted: true,
          },
        },
        images: {
          orderBy: [asc(postImages.sequence)],
        },
      },
    });

    if (!post) {
      res.sendStatus(404);
      return;
    }

    // Restrict access based on post status and user role
    if (!canViewPost(post.status, post.userId, req.user!)) {
      res
        .status(403)
        .json({ message: 'You are not authorized to access this post' });
      return;
    }

    // Fetch store info
    // @ts-expect-error: ROC-39
    post.store = await app.db.query.stores.findFirst({
      columns: {
        slug: true,
        name: true,
        iconUrl: true,
        description: true,
      },
      where: eq(stores.slug, post.storeSlug),
    });

    if (post.user && post.user.deleted) {
      post.user.username = 'deleted';
    }
    // @ts-expect-error: ROC-39
    post.isOwner = req.isLoggedIn && req.user?.id === post.userId;
    // @ts-expect-error: ROC-39
    delete post.userId;

    // If logged in, attach vote, bookmark, and report status
    if (req.isLoggedIn && req.user) {
      const userVote = await app.db.query.votes.findFirst({
        columns: { value: true, updatedAt: true },
        where: and(eq(votes.userId, req.user.id), eq(votes.postId, postId)),
      });

      // @ts-expect-error ROC-39
      post.userVote = userVote ? userVote.value : null;
      // @ts-expect-error ROC-39
      post.userVoteUpdatedAt = userVote ? userVote.updatedAt : null;

      const userBookmark = await app.db.query.bookmarks.findFirst({
        where: and(
          eq(bookmarks.userId, req.user.id),
          eq(bookmarks.postId, postId),
        ),
      });
      // @ts-expect-error ROC-39
      post.isBookmarked = Boolean(userBookmark);

      const userReport = await app.db.query.postReports.findFirst({
        where: and(
          eq(postReports.postId, postId),
          eq(postReports.reportedBy, req.user.id),
        ),
      });
      // @ts-expect-error ROC-39
      post.hasReported = Boolean(userReport);

      const latestPostReview = await app.db.query.postReviews.findFirst({
        where: eq(postReviews.postId, postId),
        orderBy: [desc(postReviews.createdAt)],
      });

      if (latestPostReview) {
        // @ts-expect-error ROC-189
        post.latestPostReview = {
          feedback: latestPostReview.feedback,
          reviewedAt: latestPostReview.createdAt,
        };
      }
    }
    res.json(post);
  });

  // Update post details
  app.patch(
    '/api/posts/:id',
    protectRoute,
    userMiddleware,
    upload.array('images'),
    async (req, res, _next) => {
      const jsonData = req.body.jsonData ? JSON.parse(req.body.jsonData) : null;
      if (!jsonData) {
        throw new Error('No jsonData was passed to the api: /api/posts/:id');
      }
      const postId = parseInt(req.params.id);
      const post = await app.db.query.posts.findFirst({
        where: eq(posts.id, postId),
        columns: { userId: true, status: true },
      });
      if (!post) {
        res.status(404).json({ message: 'Post not found' });
        return;
      }
      if (post.userId !== req.user!.id) {
        res.status(403).json({ message: 'Not authorized to update this post' });
        return;
      }

      // Fetch existing images for this post from the database.
      const existingImages = await app.db.query.postImages.findMany({
        where: eq(postImages.postId, postId),
      });

      // If no new files are uploaded and there are no existing images, throw an error.
      if (
        (!req.files || req.files.length === 0) &&
        existingImages.length === 0
      ) {
        res.status(400).json({
          message: 'A post must have at least one image.',
        });
        return;
      }

      const images: InsertPostImage[] = [];
      if (Array.isArray(req.files) && req.files.length > 0) {
        for (let i = 0; i < req.files.length; i++) {
          const file = req.files[i];
          const fileExtension = file.originalname.split('.').pop();
          const fileName = `${crypto.randomUUID()}.${fileExtension}`;
          const bucketName = app.get('customSettings')['s3PostImagesBucket'];

          await app.objectStorage.send(
            new PutObjectCommand({
              Bucket: bucketName,
              Key: fileName,
              Body: file.buffer,
              ContentType: file.mimetype,
            }),
          );
          const s3Address = app.get('customSettings')['s3Address'];
          images.push({
            imageUrl: `${s3Address}/${bucketName}/${fileName}`,
            sequence: parseInt(req.body[`sequence_${i}`] || i.toString()),
            postId: postId,
          });
        }
      }

      // Convert empty price strings to null
      const price = jsonData.price === '' ? null : jsonData.price;
      const originalPrice =
        jsonData.originalPrice === '' ? null : jsonData.originalPrice;

      const updatedPost = await app.db.transaction(async (tx) => {
        const [updatedPost] = await tx
          .update(posts)
          .set({
            title: jsonData.title,
            content: jsonData.content,
            price: price,
            originalPrice: originalPrice,
            dealUrl: jsonData.dealUrl,
            storeSlug: jsonData.storeSlug,
            categorySlug: jsonData.categorySlug,
            subCategorySlug: jsonData.subCategorySlug || null,
            subtitle: jsonData.subtitle || null,
            edited: post.status === 'active' ? true : false,
            updatedAt: sql`NOW()`,
          })
          .where(eq(posts.id, postId))
          .returning({
            id: posts.id,
            userId: posts.userId,
            title: posts.title,
            subtitle: posts.subtitle,
            content: posts.content,
            votes: posts.votes,
            voteAggregatedAt: posts.voteAggregatedAt,
            imageUrl: posts.imageUrl,
            dealUrl: posts.dealUrl,
            price: posts.price,
            originalPrice: posts.originalPrice,
            storeSlug: posts.storeSlug,
            categorySlug: posts.categorySlug,
            subCategorySlug: posts.subCategorySlug,
            status: posts.status,
            expiredAt: posts.expiredAt,
            createdAt: posts.createdAt,
            updatedAt: posts.updatedAt,
          });

        // If new images were uploaded, insert them and update the main image.
        if (images.length > 0) {
          await tx.insert(postImages).values(images);
          await tx
            .update(posts)
            .set({ imageUrl: images[0].imageUrl })
            .where(eq(posts.id, postId));
        }
        return updatedPost;
      });

      if (updatedPost.status === 'poster-review') {
        await app.boss.send('deals-ai-review', {
          postId: updatedPost.id,
          title: updatedPost.title,
          content: updatedPost.content,
          dealUrl: updatedPost.dealUrl,
          price: updatedPost.price,
          userId: req.user!.id,
        });
      }

      res.json(updatedPost);
      return;
    },
  );

  // Delete an image from a post
  app.delete(
    '/api/posts/:postId/images/:imageId',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const postId = parseInt(req.params.postId, 10);
      const imageId = parseInt(req.params.imageId, 10);
      const image = await app.db.query.postImages.findFirst({
        where: and(eq(postImages.id, imageId), eq(postImages.postId, postId)),
      });
      if (!image) {
        res.status(404).json({ message: 'Image not found' });
        return;
      }
      const imageUrlParts = image.imageUrl.split('/');
      const imageKey = imageUrlParts[imageUrlParts.length - 1];
      const bucketName = app.get('customSettings')['s3PostImagesBucket'];
      await app.objectStorage.send(
        new DeleteObjectCommand({
          Bucket: bucketName,
          Key: imageKey,
        }),
      );
      await app.db.delete(postImages).where(eq(postImages.id, imageId));
      res.json({ message: 'Image deleted successfully' });
      return;
    },
  );

  // Mark a post as expired
  app.patch(
    '/api/posts/:id/expire',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const postId = parseInt(req.params.id);
      const post = await app.db.query.posts.findFirst({
        where: eq(posts.id, postId),
        columns: { userId: true, title: true },
      });
      if (!post) {
        res.status(404).json({ message: 'Post not found' });
        return;
      }
      if (post.userId !== req.user!.id) {
        res.status(403).json({ message: 'Not authorized to expire this post' });
        return;
      }
      const [updatedPost] = await app.db
        .update(posts)
        .set({
          status: 'expired',
          expiredAt: sql`NOW()`,
        })
        .where(eq(posts.id, postId))
        .returning();
      await app.notificationService.createNotification(
        post.userId,
        `/post/${postId}`,
        `Your ${post.title} was marked as Expired`,
      );
      res.json(updatedPost);
      return;
    },
  );

  // Renew an expired post
  app.patch(
    '/api/posts/:id/renew',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const postId = parseInt(req.params.id);
      const post = await app.db.query.posts.findFirst({
        where: eq(posts.id, postId),
        columns: { userId: true },
      });
      if (!post) {
        res.status(404).json({ message: 'Post not found' });
        return;
      }
      if (post.userId !== req.user!.id) {
        res.status(403).json({ message: 'Not authorized to renew this post' });
        return;
      }
      const [updatedPost] = await app.db
        .update(posts)
        .set({
          status: 'active',
          expiredAt: null,
        })
        .where(eq(posts.id, postId))
        .returning();
      res.json(updatedPost);
      return;
    },
  );

  // Create a comment
  app.post(
    '/api/comments',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      if (!req.user?.username) {
        res
          .status(400)
          .json({ message: 'Must have a username to submit comments' });
        return;
      }
      if (req.body.content.length > 4000) {
        res.status(400).json({ message: 'Comment too long' });
        return;
      }
      if (app.profanityService.containsProfanity(req.body.content)) {
        res
          .status(400)
          .json({ message: 'Text contains profanity, please remove' });
        return;
      }
      const comment = await app.db
        .insert(comments)
        .values({
          content: req.body.content,
          postId: req.body.postId,
          userId: req.user!.id,
          parentId: req.body.parentId,
        })
        .returning();
      res.status(201).json(comment[0]);
      return;
    },
  );

  // Update a comment
  app.patch(
    '/api/comments/:id',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const commentId = parseInt(req.params.id, 10);
      const userId = req.user!.id;
      const { content } = req.body;
      if (!content || content.length > 4000) {
        res.status(400).json({ message: 'Invalid comment content' });
        return;
      }
      if (app.profanityService.containsProfanity(content)) {
        res
          .status(400)
          .json({ message: 'Text contains profanity, please remove' });
        return;
      }
      const [comment] = await app.db
        .select()
        .from(comments)
        .where(eq(comments.id, commentId))
        .limit(1);
      if (!comment) {
        res.status(404).json({ message: 'Comment not found' });
        return;
      }
      if (comment.userId !== userId) {
        res
          .status(403)
          .json({ message: 'Not authorized to update this comment' });
        return;
      }
      const [updatedComment] = await app.db
        .update(comments)
        .set({
          content: content,
          edited: true,
        })
        .where(eq(comments.id, commentId))
        .returning();
      res.json({
        message: 'Comment updated successfully',
        comment: updatedComment,
      });
      return;
    },
  );

  // Delete a comment
  app.delete(
    '/api/comments/:id',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const commentId = parseInt(req.params.id, 10);
      const userId = req.user!.id;
      const [comment] = await app.db
        .select()
        .from(comments)
        .where(eq(comments.id, commentId))
        .limit(1);
      if (!comment) {
        res.status(404).json({ message: 'Comment not found' });
        return;
      }
      if (comment.userId !== userId) {
        res
          .status(403)
          .json({ message: 'Not authorized to delete this comment' });
        return;
      }
      const [updatedComment] = await app.db
        .update(comments)
        .set({
          content: 'deleted',
          deleted: true,
        })
        .where(eq(comments.id, commentId))
        .returning();
      res.json({
        message: 'Comment deleted successfully',
        comment: updatedComment,
      });
      return;
    },
  );

  // Get comments for the authenticated user
  app.get(
    '/api/user/comments',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const userId = req.user!.id;
      const userComments = await app.db.query.comments.findMany({
        where: eq(comments.userId, userId),
        orderBy: [desc(comments.createdAt)],
        columns: {
          id: true,
          content: true,
          parentId: true,
          createdAt: true,
          votes: true,
        },
        with: {
          post: {
            columns: {
              title: true,
              id: true,
            },
          },
        },
      });
      res.json(userComments);
      return;
    },
  );

  // Get comments for a specific post
  app.get(
    '/api/posts/:id/comments',
    userMiddleware,
    async (req, res, _next) => {
      const postId = parseInt(req.params.id, 10);
      const postComments = await app.db
        .select({
          id: comments.id,
          content: comments.content,
          parentId: comments.parentId,
          createdAt: comments.createdAt,
          votes: comments.votes,
          deleted: comments.deleted,
          edited: comments.edited,
          isOwner:
            req.isLoggedIn && req.user
              ? sql<boolean>`(${req.user!.id} = ${comments.userId})`
              : sql<boolean>`false`,
          username: users.username,
          voteAggregatedAt: comments.voteAggregatedAt,
        })
        .from(comments)
        .leftJoin(users, eq(comments.userId, users.id))
        .where(eq(comments.postId, postId));

      if (req.isLoggedIn && req.user) {
        const commentIds = postComments.map((comment) => comment.id);
        const userVotes = await app.db.query.commentVotes.findMany({
          columns: {
            commentId: true,
            value: true,
            updatedAt: true,
          },
          where: and(
            eq(commentVotes.userId, req.user!.id),
            inArray(commentVotes.commentId, commentIds),
          ),
        });

        // Create a map of comment votes with their values and update times
        const commentVoteMap: Record<
          number,
          { value: number; updatedAt: string }
        > = userVotes.reduce(
          (acc, vote) => {
            acc[vote.commentId] = {
              value: vote.value,
              updatedAt: vote.updatedAt.toISOString(),
            };
            return acc;
          },
          {} as Record<number, { value: number; updatedAt: string }>,
        );

        const userReports = await app.db.query.commentReports.findMany({
          where: and(
            eq(commentReports.reportedBy, req.user!.id),
            inArray(commentReports.commentId, commentIds),
          ),
        });

        const reportMap: Record<number, boolean> = userReports.reduce(
          (acc, report) => {
            acc[report.commentId] = true;
            return acc;
          },
          {} as Record<number, boolean>,
        );

        postComments.forEach((comment) => {
          // @ts-expect-error: ROC-68
          comment.userVote = commentVoteMap[comment.id]?.value || null;
          // @ts-expect-error: ROC-184
          comment.hasReported = Boolean(reportMap[comment.id]);
          // @ts-expect-error: ROC-185
          comment.userVoteUpdatedAt =
            commentVoteMap[comment.id]?.updatedAt || null;
        });
      }
      res.json(postComments);
      return;
    },
  );

  // Vote on a post
  app.post(
    '/api/posts/:id/votes',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const postId = parseInt(req.params.id, 10);
      const existingVote = await app.db.query.votes.findFirst({
        where: and(eq(votes.postId, postId), eq(votes.userId, req.user!.id)),
      });

      if (existingVote) {
        if (existingVote.value === req.body.value) {
          const vote = await app.db
            .update(votes)
            .set({ value: 0, updatedAt: sql`NOW()` })
            .where(eq(votes.id, existingVote.id))
            .returning();
          res.json({ vote: vote[0], message: 'Vote removed' });
          return;
        } else {
          const updatedVote = await app.db
            .update(votes)
            .set({ value: req.body.value, updatedAt: sql`NOW()` })
            .where(eq(votes.id, existingVote.id))
            .returning();
          res.json({
            vote: updatedVote[0],
            message: `Updated Vote to ${req.body.value}`,
          });
          return;
        }
      } else {
        const vote = await app.db
          .insert(votes)
          .values({
            postId: postId,
            userId: req.user!.id,
            value: req.body.value,
          })
          .returning();
        res.status(201).json({
          vote: vote[0],
          message: `Submitted Vote with Value: ${req.body.value}`,
        });
        return;
      }
    },
  );

  // Vote on a comment
  app.post(
    '/api/comments/:id/votes',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const voteValue = parseInt(req.body.value);
      if (voteValue !== 1 && voteValue !== -1) {
        res.status(400).json({
          message: 'Invalid vote value. Allowed values are 1 and -1.',
        });
        return;
      }
      const commentId = parseInt(req.params.id);
      const userId = req.user!.id;
      const existingVote = await app.db.query.commentVotes.findFirst({
        where: and(
          eq(commentVotes.commentId, commentId),
          eq(commentVotes.userId, userId),
        ),
      });

      if (existingVote) {
        if (existingVote.value === voteValue) {
          const vote = await app.db
            .update(commentVotes)
            .set({ value: 0, updatedAt: sql`NOW()` })
            .where(eq(commentVotes.id, existingVote.id))
            .returning();
          res.json({ vote: vote[0], message: 'Vote removed' });
          return;
        } else {
          const updatedVote = await app.db
            .update(commentVotes)
            .set({ value: voteValue, updatedAt: sql`NOW()` })
            .where(eq(commentVotes.id, existingVote.id))
            .returning();
          res.json({
            vote: updatedVote[0],
            message: `Updated Vote to ${voteValue}`,
          });
          return;
        }
      } else {
        const vote = await app.db
          .insert(commentVotes)
          .values({
            value: voteValue,
            commentId,
            userId,
            updatedAt: sql`NOW()`,
          })
          .returning();
        res.status(201).json({ vote: vote[0], message: 'Recorded Vote' });
        return;
      }
    },
  );

  // Get user preferences
  app.get(
    '/api/user/preferences',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const [user] = await app.db
        .select()
        .from(users)
        .where(eq(users.id, req.user!.id))
        .limit(1);
      res.json(user.preferences);
    },
  );

  // Get the posts created by the user
  app.get(
    '/api/user/posts',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const post = await app.db.query.posts.findMany({
        where: eq(posts.userId, req.user!.id),
        orderBy: [desc(posts.createdAt)],
      });
      res.json(post);
    },
  );

  // Create or update a username
  app.patch(
    '/api/user/create-username',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const [user] = await app.db
        .select()
        .from(users)
        .where(eq(users.id, req.user!.id))
        .limit(1);

      if (
        user.usernameChangeDate &&
        !isMoreThanAMonthAgo(user.usernameChangeDate)
      ) {
        res.status(500).json({
          message: 'User name was edited in past month, you can not edit it',
        });
      }
      if (!req.body.username) {
        res.status(500).json({ message: 'No username passed in request' });
      }
      if (
        req.body.username &&
        app.profanityService.containsProfanity(req.body.username)
      ) {
        res.status(400).json({
          message: 'username contains profanity, please try another username',
        });
      }
      await app.db
        .update(users)
        .set({ username: req.body.username, usernameChangeDate: sql`NOW()` })
        .where(eq(users.id, req.user!.id))
        .returning();
      res.status(200).json({ message: 'Username created successfully' });
    },
  );

  // Update user preferences
  app.patch(
    '/api/user/preferences',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const [currentUser] = await app.db
        .select()
        .from(users)
        .where(eq(users.id, req.user!.id))
        .limit(1);

      const currentPreferences = currentUser.preferences || {
        layout: 'grid',
        theme: 'system',
        emailPreferences: {
          dealAlerts: true,
          newsletter: true,
          priceDrops: true,
        },
      };

      const updatedPreferences = {
        ...currentPreferences,
        ...req.body,
        emailPreferences: {
          ...currentPreferences.emailPreferences,
          ...(req.body.emailPreferences || {}),
        },
      };

      const [user] = await app.db
        .update(users)
        .set({ preferences: updatedPreferences })
        .where(eq(users.id, req.user!.id))
        .returning();
      res.json(user.preferences);
    },
  );

  // Bookmark endpoints
  app.post(
    '/api/bookmarks',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const [existing] = await app.db
        .select()
        .from(bookmarks)
        .where(
          and(
            eq(bookmarks.userId, req.user!.id),
            eq(bookmarks.postId, req.body.postId),
          ),
        )
        .limit(1);
      if (existing) {
        await app.db.delete(bookmarks).where(eq(bookmarks.id, existing.id));
        res.json({ bookmarked: false });
        return;
      }
      await app.db.insert(bookmarks).values({
        userId: req.user!.id,
        postId: req.body.postId,
      });
      res.json({ bookmarked: true });
    },
  );

  app.get(
    '/api/bookmarks',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const userBookmarks = await app.db.query.bookmarks.findMany({
        where: eq(bookmarks.userId, req.user!.id),
        with: {
          post: {
            columns: {
              id: true,
              title: true,
              content: true,
              votes: true,
              voteAggregatedAt: true,
              imageUrl: true,
              dealUrl: true,
              price: true,
              originalPrice: true,
              storeSlug: true,
              categorySlug: true,
              status: true,
              expiredAt: true,
              createdAt: true,
              updatedAt: true,
              currency: true,
            },
          },
        },
        orderBy: [desc(bookmarks.createdAt)],
      });
      res.json(
        userBookmarks.map((bookmark) => ({
          ...bookmark.post,
          isBookmarked: true,
        })),
      );
    },
  );

  // Get post images
  app.get('/api/posts/:id/images', async (req, res, _next) => {
    const images = await app.db.query.postImages.findMany({
      where: eq(postImages.postId, parseInt(req.params.id)),
      orderBy: [asc(postImages.sequence)],
    });
    res.json(images);
  });

  // Delete user account
  app.delete(
    '/api/user',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      if (!req.user) {
        res.status(401).json({ message: 'Unauthorized' });
        return;
      }
      const kindeId = req.user.kindeId;
      const userId = req.user.id;
      const defaultPreferences = {
        layout: 'grid',
        pagination: 'infinite',
        theme: 'system',
        emailPreferences: {
          dealAlerts: true,
          newsletter: true,
          priceDrops: true,
        },
        pinnedCategories: [],
        pinnedStores: [],
      } as UserPreferences;

      await app.db.transaction(async (tx) => {
        await Users.deleteUser({ id: kindeId });
        await Users.deleteUserSessions({ userId: kindeId });
        await tx
          .update(userPermissions)
          .set({ deleted: true })
          .where(eq(userPermissions.id, userId));
        await tx
          .update(users)
          .set({
            preferences: defaultPreferences,
            deleted: true,
            deletedAt: sql`NOW()`,
            email: sql`'deleted-' || NOW()`,
            kindeId: '',
          })
          .where(eq(users.id, userId))
          .returning();
      });
      res.redirect('/logout');
    },
  );

  // User analytics
  app.get(
    '/api/user/analytics',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      const userId = req.user!.id;
      const sharedDealsCount = await app.db
        .select({ count: sql<number>`COUNT(*)` })
        .from(posts)
        .where(eq(posts.userId, userId))
        .then((result) => result[0].count);
      const dealPointsCount = await app.db
        .select({ sum: sql<number>`SUM(${posts.votes})` })
        .from(posts)
        .where(eq(posts.userId, userId))
        .then((result) => result[0].sum || 0);
      const commentsCount = await app.db
        .select({ count: sql<number>`COUNT(*)` })
        .from(comments)
        .where(eq(comments.userId, userId))
        .then((result) => result[0].count);
      res.json({
        sharedDealsCount: sharedDealsCount,
        dealPointsCount: dealPointsCount,
        commentsCount: commentsCount,
        featuredDealsCount: 3, // Placeholder for now
      });
    },
  );

  app.post('/api/bug-report', userMiddleware, async (req, res) => {
    const { reportType, title, description } = req.body;

    // Validate required fields
    if (!reportType || !title || !description) {
      res.status(400).json({ message: 'Missing required fields' });
    }

    // Insert the bug report into the database.
    const [newReport] = await app.db
      .insert(bugReports)
      .values({
        userId: req.user ? req.user.id : null,
        reportType,
        title,
        description,
      })
      .returning();

    res.status(201).json({
      message: 'Bug report submitted successfully',
      data: newReport,
    });
  });

  // Create a store request
  app.post(
    '/api/store-requests',
    protectRoute,
    userMiddleware,
    async (req, res, _next) => {
      if (!req.user) {
        // This should theoretically not be hit due to protectRoute, but belts and suspenders
        res.status(401).json({ message: 'Unauthorized' });
        return;
      }

      const { name, url, description, currency } = req.body;

      // Validate required fields
      if (!name || !url || !description || !currency) {
        res.status(400).json({ message: 'Missing required fields' });
        return;
      }

      // Insert the store request into the database
      const [newRequest] = await app.db
        .insert(storeRequests)
        .values({
          userId: req.user.id,
          name,
          url,
          description,
          currency,
        })
        .returning();

      res.status(201).json({
        message: 'Store request submitted successfully',
        data: newRequest,
      });
    },
  );

  return createServer(app);
}
