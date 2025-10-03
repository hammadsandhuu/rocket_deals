import { pgBoss, pool } from '@db/initialize';
import * as schema from '@db/schema';
import { and, eq, gt, isNotNull, lt, sql } from 'drizzle-orm';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { validatePost } from 'server/lib/validate-post';
import { NotificationService } from 'server/services/notification-service';

const db: NodePgDatabase<typeof schema> = drizzle({ client: pool, schema });

const boss = pgBoss;

boss.on('error', (error) => console.error('pg-boss error:', error));

async function startJobs() {
  await boss.start();

  // Explicitly create queues for your jobs sequentially
  await boss.createQueue('comment-vote-update');
  await boss.createQueue('vote-update');
  await boss.createQueue('deals-expiry');
  await boss.createQueue('top-users');

  await boss.createQueue('create-notification');
  await boss.createQueue('deals-ai-review');

  // Schedule jobs   if they are not already scheduled.
  // Note: pg-boss will create or update the job schedule if needed.

  // 1. Comment Vote Update Job: Every 15 seconds.
  await boss.schedule('comment-vote-update', '*/15 * * * * *', {});

  // 2. Post Vote Update Job: Every 15 seconds.
  await boss.schedule('vote-update', '*/15 * * * * *', {});

  // 3. Deals Expiry Job: Daily at midnight.
  await boss.schedule('deals-expiry', '0 0 * * *', {});

  // 4. Top Users Job: Run hourly at the top of the hour.
  await boss.schedule('top-users', '*/15 * * * * *', {});

  // Subscribe (or "work") for each job.

  // Comment Vote Update Handler
  boss.work('comment-vote-update', async (_job) => {
    console.log('Running Comment Vote Update job via pg-boss');
    await db.transaction(async (tx) => {
      // Find comments that need vote updates.
      const toUpdate = await tx
        .select({
          commentId: schema.commentVotes.commentId,
          totalVotes: sql<number>`SUM(${schema.commentVotes.value})`.as(
            'total_votes',
          ),
        })
        .from(schema.commentVotes)
        .innerJoin(
          schema.comments,
          eq(schema.commentVotes.commentId, schema.comments.id),
        )
        .where(
          and(
            gt(schema.commentVotes.updatedAt, schema.comments.voteAggregatedAt),
          ),
        )
        .groupBy(schema.commentVotes.commentId)
        .limit(100);

      if (toUpdate.length === 0) {
        console.log('No comments to update');
        return;
      }

      for (const { commentId, totalVotes } of toUpdate) {
        await tx
          .update(schema.comments)
          .set({
            votes: sql`${totalVotes} + 1`, // Ensure at least 1 vote.
            voteAggregatedAt: sql`NOW()`,
          })
          .where(eq(schema.comments.id, commentId));
      }
      console.log(`Updated ${toUpdate.length} comments`);
    });
  });
  console.log('comment-vote-update registered and worker started');

  // Post Vote Update Handler
  boss.work('vote-update', async (_job) => {
    console.log('Running Post Vote Update job via pg-boss');
    await db.transaction(async (tx) => {
      const toUpdate = await tx
        .select({
          postId: schema.votes.postId,
          totalVotes: sql<number>`SUM(${schema.votes.value})`.as('total_votes'),
        })
        .from(schema.votes)
        .innerJoin(schema.posts, eq(schema.votes.postId, schema.posts.id))
        .where(and(gt(schema.votes.updatedAt, schema.posts.voteAggregatedAt)))
        .groupBy(schema.votes.postId)
        .limit(100);

      if (toUpdate.length === 0) {
        console.log('No votes to update');
        return;
      }

      for (const { postId, totalVotes } of toUpdate) {
        await tx
          .update(schema.posts)
          .set({
            votes: sql`${totalVotes} + 1`,
            voteAggregatedAt: sql`NOW()`,
          })
          .where(eq(schema.posts.id, postId));
      }
      console.log(`Updated ${toUpdate.length} posts`);
    });
  });
  console.log('vote-update registered and worker started');

  // Deals Expiry Job Handler
  boss.work('deals-expiry', async (_job) => {
    console.log('Running Deals Expiry job via pg-boss');
    await db.transaction(async (tx) => {
      console.log('Checking for expired posts...');
      const postsToExpire = await tx
        .select({ id: schema.posts.id })
        .from(schema.posts)
        .where(
          and(
            eq(schema.posts.status, 'active'),
            lt(schema.posts.createdAt, sql`NOW() - INTERVAL '7 days'`),
          ),
        );

      console.log(`Found ${postsToExpire.length} posts to expire`);
      if (postsToExpire.length === 0) {
        console.log('No posts to expire');
        return;
      }

      // Batch update for efficiency.
      const posts = await tx
        .update(schema.posts)
        .set({
          status: 'expired',
          expiredAt: sql`NOW()`,
        })
        .where(
          and(
            eq(schema.posts.status, 'active'),
            lt(schema.posts.createdAt, sql`NOW() - INTERVAL '7 days'`),
          ),
        )
        .returning();

      const notificationService = new NotificationService(db, boss);

      for (const post of posts) {
        await notificationService.createNotification(
          post.userId,
          `/post/${post.id}`,
          `Your post ${post.title} has expired`,
        );
      }

      console.log(`Expired ${postsToExpire.length} posts`);
    });
  });
  console.log('deals-expiry scheduled and worker started');

  // Work on the "top-users" job.
  boss.work('top-users', async (_job) => {
    try {
      // Use the current time as the target date (you can adjust this as needed)
      const targetDate = new Date().toISOString();
      console.log(
        `Running Top Users job for votes from posts/comments created on or before ${targetDate}`,
      );

      // Aggregate post votes per user and retrieve the username.
      const postsAggregates = await db
        .select({
          userId: schema.posts.userId,
          postPoints: sql<number>`SUM(${schema.posts.votes})`.as('postPoints'),
          username: schema.users.username,
        })
        .from(schema.posts)
        .innerJoin(schema.users, eq(schema.posts.userId, schema.users.id))
        .where(
          and(
            eq(schema.users.deleted, false),
            isNotNull(schema.users.username),
          ),
        )
        .groupBy(schema.posts.userId, schema.users.username);

      // Aggregate comment votes per user and retrieve the username.
      const commentsAggregates = await db
        .select({
          userId: schema.comments.userId,
          commentPoints: sql<number>`SUM(${schema.comments.votes})`.as(
            'commentPoints',
          ),
          username: schema.users.username,
        })
        .from(schema.comments)
        .innerJoin(schema.users, eq(schema.comments.userId, schema.users.id))
        .where(
          and(
            eq(schema.users.deleted, false),
            isNotNull(schema.users.username),
          ),
        )
        .groupBy(schema.comments.userId, schema.users.username);

      // Merge the aggregates in a map keyed by userId.
      const pointsByUser = new Map<
        number,
        { points: number; username: string }
      >();

      postsAggregates.forEach((row) => {
        // Ensure the aggregated value is treated as a number.
        pointsByUser.set(row.userId, {
          points: Number(row.postPoints),
          // @ts-expect-error username is defined, we set isNotNUll
          username: row.username,
        });
      });

      commentsAggregates.forEach((row) => {
        const current = pointsByUser.get(row.userId) || {
          points: 0,
          username: row.username,
        };
        pointsByUser.set(row.userId, {
          points: current.points + Number(row.commentPoints),
          // @ts-expect-error username is defined, we set isNotNUll
          username: current.username || row.username,
        });
      });

      // Convert the map into an array, filtering out any users with no username.
      const aggregated = Array.from(pointsByUser.entries())
        .map(([userId, { points, username }]) => ({ userId, points, username }))
        .filter((u) => u.username && u.username.trim().length > 0);

      // Sort descending by total points.
      aggregated.sort((a, b) => b.points - a.points);

      // Take the top 5 users.
      const top5 = aggregated.slice(0, 5);

      // Prepare leaderboard entries with rank.
      const leaderboardEntries = top5.map((entry, _) => ({
        userId: entry.userId,
        username: entry.username,
        points: entry.points,
      }));

      // Insert the leaderboard entries into the userLeaderboard table.
      await db.insert(schema.userLeaderboard).values(leaderboardEntries);

      console.log('Inserted leaderboard entries:');
      leaderboardEntries.forEach((entry) => {
        console.log(
          `User ${entry.userId} (${entry.username}) with ${entry.points} points`,
        );
      });
    } catch (error) {
      console.error('Error in top-users job:', error);
    }
  });

  console.log('Top Users job scheduled and worker started');

  boss.work('create-notification', async ([job]) => {
    const data = job.data;
    const [notification] = await db
      .insert(schema.userNotifications)
      // @ts-expect-error: ROC-121
      .values({ userId: data.userId, url: data.url, message: data.message })
      .returning();
    return notification;
  });

  boss.work('deals-ai-review', async ([job]) => {
    try {
      const data = job.data;

      const [post] = await db
        .select()
        .from(schema.posts)
        // @ts-expect-error: ROC-219
        .where(eq(schema.posts.id, data.postId))
        .limit(1);

      if (!post) {
        console.error('No post data provided for AI review');
        return null;
      }

      console.log(
        `Validating post: ${post.id} with title: ${post.title} and URL: ${post.dealUrl}`,
      );

      // Validate post with AI
      const { status, reason } = await validatePost(post);
      console.log(
        `AI Validation Result: Status = ${status}, Reason = ${reason || 'N/A'}`,
      );

      // Update post status in the database
      await db
        .update(schema.posts)
        .set({ status })
        .where(eq(schema.posts.id, post.id));

      // Prepare notification message based on status
      let message: string | null = null;

      if (status === 'poster-review') {
        message = `Your post needs some review. Please edit your post.`;

        // Update Feedback Table
        await db.insert(schema.postReviews).values({
          postId: post.id,
          feedback: reason || 'Post needs review',
          reviewedBy: 1,
          userId: post.userId,
        });

        await boss.send('create-notification', {
          userId: post.userId,
          url: `/edit-post/${post.id}`,
          message,
        });
        console.log(`Post ${post.id} requires user review. Notification sent.`);
        return;
      } else if (status === 'active') {
        message = `Great news! Your post "${post.title}" has been approved and is now live.`;
      } else if (status === 'staff-review') {
        message = `Your post "${post.title}" requires additional review, stay tuned`;
      }

      await boss.send('create-notification', {
        userId: post.userId,
        url: `/post/${post.id}`,
        message,
      });

      console.log(
        `Post ${post.id} processed successfully with status: ${status}`,
      );
    } catch (error) {
      console.error('Error in deals-ai-review worker:', error);
      throw error; // Ensure the error is logged and handled properly
    }
  });

  console.log('pg-boss jobs scheduled and workers started');
}

startJobs().catch((error) => {
  console.error('Error starting pg-boss jobs:', error);
});
