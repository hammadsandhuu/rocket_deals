import * as schema from '@db/schema';
import { protectRoute } from '@kinde-oss/kinde-node-express';
import { and, desc, eq, ilike, sql } from 'drizzle-orm';
import { Express, Router } from 'express';
import { ROLES } from 'server/helpers/constants';
import authorize from 'server/middleware/authorize';
import { userMiddleware } from 'server/middleware/user-middleware';
import { z } from 'zod';

const getStoresSchema = z.object({
  search: z.string().optional(),
  currency: z.enum(['USD', 'CAD']).optional(),
  page: z.preprocess(
    (val) => parseInt(String(val)) || 1,
    z.number().int().positive(),
  ),
  limit: z.preprocess(
    (val) => parseInt(String(val)) || 10,
    z.number().int().positive(),
  ),
});

export function registerStoreRoutes(app: Express): void {
  const router = Router();

  // Create a new store - only owners and superusers
  router.post(
    '/',
    protectRoute,
    userMiddleware,
    authorize(ROLES.OWNER, ROLES.SUPER_USER),
    async (req, res, _next) => {
      const { slug, name, iconUrl, url, currency, description } = req.body;
      const result = await app.db
        .insert(schema.stores)
        .values({
          slug,
          name,
          iconUrl,
          url,
          currency,
          description,
        })
        .returning();
      res.status(201).json(result[0]);
    },
  );

  // Get all stores - public endpoint
  router.get('/', async (req, res, _next) => {
    // Validate and parse query parameters using Zod.
    const params = getStoresSchema.parse(req.query);
    const { search, currency, page, limit } = params;
    const offset = (page - 1) * limit;

    // Build filters array.
    const storeFilters: any[] = [];
    // Only include non-deleted stores.
    storeFilters.push(eq(schema.stores.deleted, false));
    // If a search term is provided, filter by store name using case-insensitive matching.
    if (search) {
      storeFilters.push(ilike(schema.stores.name, `%${search}%`));
    }
    // If a currency filter is provided, filter by currency.
    if (currency) {
      storeFilters.push(eq(schema.stores.currency, currency));
    }

    // Combine filters with the 'and' operator.
    const combinedFilters = storeFilters.length
      ? and(...storeFilters)
      : undefined;

    // Main query: apply filters.
    const stores = await app.db
      .select()
      .from(schema.stores)
      .where(combinedFilters)
      .orderBy(desc(schema.stores.createdAt))
      .limit(limit)
      .offset(offset);

    // Count query: get the total number of matching stores.
    const countResult = await app.db
      .select({ count: sql`COUNT(*)` })
      .from(schema.stores)
      .where(combinedFilters);
    const total = countResult[0].count;

    res.json({ stores, total, page, limit });
  });

  // Get a single store - public endpoint
  router.get('/:slug', async (req, res, _next) => {
    const { slug } = req.params;
    const [store] = await app.db
      .select()
      .from(schema.stores)
      .where(eq(schema.stores.slug, slug));
    if (!store) {
      res.status(404).json({ error: 'Store not found' });
    }
    res.json(store);
  });

  // Update a store - only owners and superusers
  router.put(
    '/:slug',
    protectRoute,
    userMiddleware,
    authorize(ROLES.OWNER, ROLES.SUPER_USER),
    async (req, res, _next) => {
      const { name, iconUrl, url, currency, description } = req.body;
      const { slug } = req.params as { slug: string };
      const result = await app.db
        .update(schema.stores)
        .set({
          name,
          iconUrl,
          url,
          currency,
          description,
          updatedAt: new Date(),
        })
        .where(eq(schema.stores.slug, slug))
        .returning();
      if (result.length === 0) {
        res.status(404).json({ error: 'Store not found' });
      }
      res.json(result[0]);
    },
  );

  // Soft-delete a store - only owners and superusers
  router.delete(
    '/:slug',
    protectRoute,
    userMiddleware,
    authorize(ROLES.OWNER, ROLES.SUPER_USER),
    async (req, res, _next) => {
      const { slug } = req.params;
      const result = await app.db
        .update(schema.stores)
        .set({
          deleted: true,
          deletedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(schema.stores.slug, slug))
        .returning();
      if (result.length === 0) {
        res.status(404).json({ error: 'Store not found' });
      }
      res.json({ message: 'Store deleted successfully' });
    },
  );

  app.use('/api/stores', router);
}
