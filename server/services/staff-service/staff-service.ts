import { storeRequests, stores, userPermissions, users } from '@db/schema';
import { and, desc, eq, sql } from 'drizzle-orm';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

import * as schema from '../../../db/schema';
import { NotificationService } from '../notification-service';

// Define types for store creation data expected during approval
interface ApproveStoreData {
  slug: string;
  // iconUrl?: string; // Optional for now
}

export class StaffService {
  constructor(
    private db: NodePgDatabase<typeof schema>,
    private notificationService: NotificationService,
  ) {}

  async getUsers(page: number, limit: number, emailQuery: string) {
    const offset = (page - 1) * limit;
    const emailPattern = emailQuery ? `%${emailQuery}%` : '%';

    const usersList = await this.db.query.users.findMany({
      columns: { email: true, username: true },
      where: sql`${users.email} ILIKE ${emailPattern}`,
      with: {
        permissions: {
          columns: {
            id: true,
            isSuperUser: true,
            isModerator: true,
            isStaff: true,
          },
        },
      },
      limit,
      offset,
      orderBy: [desc(users.createdAt)],
    });

    const totalUsers = await this.db
      .select({ count: sql<number>`COUNT(*)` })
      .from(users)
      .where(sql`${users.email} ILIKE ${emailPattern}`)
      .then((result) => result[0].count);

    return { users: usersList, total: totalUsers };
  }

  async updateUserPermissions(email: string, permissions: object) {
    const user = await this.db.query.users.findFirst({
      where: eq(users.email, email),
      columns: { id: true },
    });

    if (!user) return null;

    return await this.db
      .update(userPermissions)
      .set(permissions)
      .where(eq(userPermissions.userId, user.id))
      .returning({
        isSuperUser: userPermissions.isSuperUser,
        isModerator: userPermissions.isModerator,
        isStaff: userPermissions.isStaff,
      });
  }

  async getPendingStoreRequests(page: number, limit: number) {
    const offset = (page - 1) * limit;

    const requests = await this.db.query.storeRequests.findMany({
      where: eq(storeRequests.status, 'pending'),
      with: {
        user: {
          columns: { username: true },
        },
      },
      limit,
      offset,
      orderBy: [desc(storeRequests.createdAt)],
    });

    const total = await this.db
      .select({ count: sql<number>`COUNT(*)` })
      .from(storeRequests)
      .where(eq(storeRequests.status, 'pending'))
      .then((result) => result[0].count);

    return { requests, total };
  }

  async approveStoreRequest(
    requestId: number,
    reviewerId: number,
    storeData: ApproveStoreData,
  ) {
    const request = await this.db.query.storeRequests.findFirst({
      where: eq(storeRequests.id, requestId),
    });

    if (!request || request.status !== 'pending') {
      throw new Error('Request not found or not pending');
    }

    // Basic slug validation (you might want more robust validation)
    if (!storeData.slug || !/^[a-z0-9-]+$/.test(storeData.slug)) {
      throw new Error(
        'Invalid slug format. Use lowercase letters, numbers, and hyphens.',
      );
    }

    // Check if slug already exists
    const existingStore = await this.db.query.stores.findFirst({
      where: eq(stores.slug, storeData.slug),
    });
    if (existingStore) {
      throw new Error(`Store slug "${storeData.slug}" already exists.`);
    }

    return await this.db.transaction(async (tx) => {
      // 1. Create the new store
      const [newStore] = await tx
        .insert(stores)
        .values({
          slug: storeData.slug,
          name: request.name,
          url: request.url,
          description: request.description,
          currency: request.currency,
          // iconUrl: storeData.iconUrl, // Add if implementing icon upload later
        })
        .returning();

      // 2. Update the request status
      const storeRequest = await tx
        .update(storeRequests)
        .set({
          status: 'approved',
          reviewedBy: reviewerId,
          reviewedAt: sql`NOW()`,
        })
        .where(eq(storeRequests.id, requestId))
        .returning();

      await this.notificationService.createNotification(
        storeRequest[0].userId,
        '/submit',
        `Your store request for ${storeRequest[0].name} has been approved, you can now add the store`,
      );

      return newStore;
    });
  }

  async rejectStoreRequest(requestId: number, reviewerId: number) {
    const request = await this.db.query.storeRequests.findFirst({
      where: and(
        eq(storeRequests.id, requestId),
        eq(storeRequests.status, 'pending'),
      ),
    });

    if (!request) {
      throw new Error('Request not found or not pending');
    }

    await this.notificationService.createNotification(
      request.userId,
      '/submit',
      `Your store request for ${request.name} has been rejected, try again`,
    );

    return await this.db
      .update(storeRequests)
      .set({
        status: 'rejected',
        reviewedBy: reviewerId,
        reviewedAt: sql`NOW()`,
      })
      .where(eq(storeRequests.id, requestId))
      .returning();
  }
}
