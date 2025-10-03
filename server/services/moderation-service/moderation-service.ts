import { desc, eq, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

import * as schema from '../../../db/schema';
import { NotificationService } from '../notification-service';
import { ReportService } from '../report-service';

export class ModerationService {
  constructor(
    private db: NodePgDatabase<typeof schema>,
    private notificationService: NotificationService,
    private reportService: ReportService,
  ) {}

  async fetchPosts(
    page: number,
    pageSize: number,
    status?: string,
    sortBy?: string,
    sortOrder?: 'asc' | 'desc',
  ) {
    const offset = (page - 1) * pageSize;
    const baseQuery = this.db
      .select({
        id: schema.posts.id,
        title: schema.posts.title,
        status: schema.posts.status,
        price: schema.posts.price,
        currency: schema.posts.currency,
        createdAt: schema.posts.createdAt,
      })
      .from(schema.posts);

    const whereConditions = status
      ? eq(
          schema.posts.status,
          status as
            | 'active'
            | 'poster-review'
            | 'archived'
            | 'staff-review'
            | 'ai-review'
            | 'expired'
            | 'deleted',
        )
      : undefined;

    // Add sorting
    if (sortBy === 'createdAt') {
      baseQuery.orderBy(
        sortOrder === 'desc'
          ? desc(schema.posts.createdAt)
          : schema.posts.createdAt,
      );
    }

    const [posts, total] = await Promise.all([
      baseQuery.where(whereConditions).limit(pageSize).offset(offset),

      this.db
        .select({
          totalCount: sql`COUNT(DISTINCT ${schema.posts.id})`,
        })
        .from(schema.posts)
        .where(whereConditions),
    ]);

    return {
      posts: posts,
      total: total[0]?.totalCount ?? 0,
    };
  }

  async fetchComments(page: number, limit: number = 10) {
    const offset = (page - 1) * limit;
    const comments = await this.db
      .select({
        postId: schema.posts.id,
        commentId: schema.comments.id,
        content: schema.comments.content,
        commenter: schema.users.username,
        postTitle: schema.posts.title,
        postStatus: schema.posts.status,
        createdAt: schema.comments.createdAt,
      })
      .from(schema.comments)
      .leftJoin(schema.users, eq(schema.comments.userId, schema.users.id))
      .leftJoin(schema.posts, eq(schema.comments.postId, schema.posts.id))
      .limit(limit)
      .offset(offset)
      .orderBy(desc(schema.comments.createdAt));

    const totalCount = await this.db
      .select({ count: schema.comments })
      .from(schema.comments);

    return {
      status: 200,
      comments: comments,
      currentPage: page,
      totalPages: Math.ceil(totalCount.length / limit),
      total: totalCount.length,
    };
  }

  async updatePostStatus(
    postId: number,
    status: string,
    reason: string,
    reviewedBy: number,
  ) {
    const updatedPost = await this.db
      .update(schema.posts)
      .set({
        status: status as
          | 'deleted'
          | 'ai-review'
          | 'poster-review'
          | 'active'
          | 'staff-review'
          | 'expired'
          | 'archived',
      })
      .where(eq(schema.posts.id, postId))
      .returning();

    if (status === 'poster-review' && reason) {
      await this.db.insert(schema.postReviews).values({
        postId,
        feedback: reason,
        reviewedBy,
        userId: updatedPost[0].userId,
      });
      await this.notificationService.createNotification(
        updatedPost[0].userId,
        `/edit-post/${postId}`,
        `Your post ${updatedPost[0].title} has been reviewed, please see the feedback and edit your post`,
      );
    }

    if (status === 'active') {
      await this.notificationService.createNotification(
        updatedPost[0].userId,
        `/post/${postId}`,
        `Your post ${updatedPost[0].title} is now active`,
      );
    }

    // If the post is being archived, soft delete all reports for this post
    if (status === 'archived') {
      await this.reportService.deleteAllReportsForPost(postId);
      await this.notificationService.createNotification(
        updatedPost[0].userId,
        `/post/${postId}`,
        `Your post ${updatedPost[0].title} has been archived by moderators`,
      );
    }

    if (status === 'expired') {
      await this.notificationService.createNotification(
        updatedPost[0].userId,
        `/post/${postId}`,
        `Your post ${updatedPost[0].title} has expired`,
      );
    }
    return updatedPost[0];
  }

  async moderateComment(commentId: number) {
    // Get the comment to find the user who created it
    const comment = await this.db.query.comments.findFirst({
      where: eq(schema.comments.id, commentId),
      with: {
        post: true,
      },
    });

    if (!comment) {
      throw new Error('Comment not found');
    }

    // Clear the comment content (soft delete)
    const updatedComment = await this.db
      .update(schema.comments)
      .set({
        content: '[This comment has been removed by moderators]',
        deleted: true,
      })
      .where(eq(schema.comments.id, commentId))
      .returning();

    // Delete all reports for the comment
    await this.reportService.deleteAllReportsForComment(commentId);

    // Send notification to the comment author
    await this.notificationService.createNotification(
      comment.userId,
      `/post/${comment.postId}`,
      `Your comment on post "${comment.post.title}" has been removed by moderators`,
    );

    return updatedComment[0];
  }
}
