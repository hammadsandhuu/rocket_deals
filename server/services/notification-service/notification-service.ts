import * as schema from '@db/schema';
import { and, desc, eq, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import PgBoss from 'pg-boss';

export type Notification = {
  id: number;
  userId: number;
  url: string;
  message: string;
  seen: boolean;
  createdAt: Date;
};

export class NotificationService {
  private db: NodePgDatabase<typeof schema>;
  private boss: PgBoss;

  constructor(db: NodePgDatabase<typeof schema>, boss: PgBoss) {
    this.db = db;
    this.boss = boss;
  }

  async getUserNotifications(
    userId: number,
    limit: number = 10,
    offset: number = 0,
    unreadOnly: boolean = false,
  ): Promise<Notification[]> {
    const conditions = [eq(schema.userNotifications.userId, userId)];
    if (unreadOnly) {
      conditions.push(eq(schema.userNotifications.seen, false));
    }
    return this.db
      .select()
      .from(schema.userNotifications)
      .where(and(...conditions))
      .orderBy(desc(schema.userNotifications.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async createNotification(
    userId: number,
    url: string,
    message: string,
  ): Promise<string | null> {
    return await this.boss.send('create-notification', {
      userId,
      url,
      message,
    });
  }

  async markNotificationSeen(notificationId: number): Promise<void> {
    await this.db
      .update(schema.userNotifications)
      .set({ seen: true })
      .where(eq(schema.userNotifications.id, notificationId));
  }

  async getTotalCount(
    userId: number,
    unreadOnly: boolean = false,
  ): Promise<number> {
    const conditions = [eq(schema.userNotifications.userId, userId)];
    if (unreadOnly) {
      conditions.push(eq(schema.userNotifications.seen, false));
    }

    const result = await this.db
      .select({ count: sql<number>`COUNT(*)` })
      .from(schema.userNotifications)
      .where(and(...conditions));

    return result[0]?.count || 0;
  }

  async markAllNotificationsAsSeen(userId: number): Promise<void> {
    await this.db
      .update(schema.userNotifications)
      .set({ seen: true })
      .where(eq(schema.userNotifications.userId, userId));
  }
}
