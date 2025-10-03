import * as schema from '@db/schema';
import { desc, eq, sql } from 'drizzle-orm';
import { Express, Router } from 'express';

export function registerScoreRoutes(app: Express): void {
  const router = Router();

  router.get('/leaderboard', async (_req, res) => {
    const subQuery = sql`
      (SELECT MAX(${schema.userLeaderboard.createdAt})
       FROM "userLeaderboard")
    `;
    const leaderboard = await app.db
      .select({
        points: schema.userLeaderboard.points,
        createdAt: schema.userLeaderboard.createdAt,
        username: schema.userLeaderboard.username,
      })
      .from(schema.userLeaderboard)
      .where(eq(schema.userLeaderboard.createdAt, subQuery))
      .orderBy(desc(schema.userLeaderboard.points))
      .limit(5);

    res.json(leaderboard);
  });

  app.use('/api/scores', router);
}
