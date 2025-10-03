import { and, desc, eq, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

import * as schema from '../../../db/schema';

export class ReportService {
  constructor(private db: NodePgDatabase<typeof schema>) {}

  async reportPost(reportedBy: number, postId: number, reason: string) {
    if (!reason) {
      return { status: 400, message: 'Reason for reporting is required.' };
    }

    const post = await this.db.query.posts.findFirst({
      where: eq(schema.posts.id, postId),
    });

    if (!post) {
      return { status: 400, message: 'Post not found.' };
    }

    const existingReport = await this.db.query.postReports.findFirst({
      where: and(
        eq(schema.postReports.postId, postId),
        eq(schema.postReports.reportedBy, reportedBy),
      ),
    });

    if (existingReport) {
      return {
        status: 400,
        message: 'You have already reported this post.',
      };
    }

    await this.db.insert(schema.postReports).values({
      reportedBy: reportedBy,
      postId: postId,
      reason: reason,
    });
    return { status: 201, message: 'Post reported successfully' };
  }

  async reportComment(reportedBy: number, commentId: number, reason: string) {
    if (!reason) {
      return { status: 400, message: 'Reason for reporting is required.' };
    }

    const comment = await this.db.query.comments.findFirst({
      where: eq(schema.comments.id, commentId),
    });

    if (!comment) {
      return { status: 400, message: 'Comment not found.' };
    }

    const existingReport = await this.db.query.commentReports.findFirst({
      where: and(
        eq(schema.commentReports.commentId, commentId),
        eq(schema.commentReports.reportedBy, reportedBy),
      ),
    });

    if (existingReport) {
      return {
        status: 400,
        message: 'You have already reported this comment.',
      };
    }

    await this.db.insert(schema.commentReports).values({
      reportedBy: reportedBy,
      commentId: commentId,
      postId: comment.postId,
      reason: reason,
    });
    return { status: 201, message: 'Comment reported successfully' };
  }

  async getReportedPosts(page: number = 1, limit: number = 10) {
    const offset = (page - 1) * limit;

    const reportedPosts = await this.db
      .select({
        reportId: schema.postReports.id,
        postId: schema.posts.id,
        postTitle: schema.posts.title,
        reason: schema.postReports.reason,
        reporterUsername: schema.users.username,
        createdAt: schema.postReports.createdAt,
      })
      .from(schema.postReports)
      .leftJoin(schema.posts, eq(schema.postReports.postId, schema.posts.id))
      .leftJoin(
        schema.users,
        eq(schema.postReports.reportedBy, schema.users.id),
      )
      .where(eq(schema.postReports.deleted, false))
      .limit(limit)
      .offset(offset)
      .orderBy(schema.postReports.createdAt);

    const totalCount = await this.db
      .select({ count: schema.postReports })
      .from(schema.postReports)
      .where(eq(schema.postReports.deleted, false));

    return {
      status: 200,
      reports: reportedPosts,
      currentPage: page,
      totalPages: Math.ceil(totalCount.length / limit),
      total: totalCount.length,
    };
  }

  async getReportedComments(page: number = 1, limit: number = 10) {
    const offset = (page - 1) * limit;

    const reportedComments = await this.db
      .select({
        postId: schema.posts.id,
        postTitle: schema.posts.title,
        content: schema.comments.content,
        reportId: schema.commentReports.id,
        commentId: schema.comments.id,
        reason: schema.commentReports.reason,
        reporterUsername: schema.users.username,
        createdAt: schema.commentReports.createdAt,
      })
      .from(schema.commentReports)
      .leftJoin(
        schema.comments,
        eq(schema.commentReports.commentId, schema.comments.id),
      )
      .leftJoin(
        schema.users,
        eq(schema.commentReports.reportedBy, schema.users.id),
      )
      .leftJoin(schema.posts, eq(schema.comments.postId, schema.posts.id))
      .where(eq(schema.commentReports.deleted, false))
      .limit(limit)
      .offset(offset)
      .orderBy(desc(schema.commentReports.createdAt));

    const totalCount = await this.db
      .select({ count: schema.commentReports })
      .from(schema.commentReports)
      .where(eq(schema.commentReports.deleted, false));

    return {
      status: 200,
      reports: reportedComments,
      currentPage: page,
      totalPages: Math.ceil(totalCount.length / limit),
      total: totalCount.length,
    };
  }

  async deleteReport(reportId: number, type: 'post' | 'comment') {
    const table = type === 'post' ? schema.postReports : schema.commentReports;

    const report = await (type === 'post'
      ? this.db.query.postReports.findFirst({
          where: eq(schema.postReports.id, reportId),
        })
      : this.db.query.commentReports.findFirst({
          where: eq(schema.commentReports.id, reportId),
        }));

    if (!report) {
      return { status: 404, message: `${type} report not found.` };
    }

    await this.db
      .update(table)
      .set({
        deleted: true,
        deletedAt: sql`NOW()`,
      })
      .where(eq(table.id, reportId));

    return { status: 200, message: `${type} report deleted successfully` };
  }

  async deleteAllReportsForPost(postId: number) {
    await this.db
      .update(schema.postReports)
      .set({
        deleted: true,
        deletedAt: sql`NOW()`,
      })
      .where(eq(schema.postReports.postId, postId));

    return {
      status: 200,
      message: 'All reports for this post have been deleted',
    };
  }

  async deleteAllReportsForComment(commentId: number) {
    await this.db
      .update(schema.commentReports)
      .set({
        deleted: true,
        deletedAt: sql`NOW()`,
      })
      .where(eq(schema.commentReports.commentId, commentId));

    return {
      status: 200,
      message: 'All reports for this comment have been deleted',
    };
  }
}
