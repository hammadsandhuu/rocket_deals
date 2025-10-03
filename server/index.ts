import { GetBucketLocationCommand, S3Client } from '@aws-sdk/client-s3';
import { pgBoss, pool } from '@db/initialize';
import connectPgSimple from 'connect-pg-simple';
import dotenv from 'dotenv';
import { drizzle } from 'drizzle-orm/node-postgres';
import { cleanEnv, str } from 'envalid';
import express, { NextFunction, Response, type Request } from 'express';
import session from 'express-session';
import winston from 'winston';

import * as schema from '../db/schema';
import { setupAuth } from './auth';
import { loggingMiddleware } from './middleware/logging-middleware';
import { registerRoutes } from './routes';
import { CategoryService } from './services/category-service';
import { ModerationService } from './services/moderation-service';
import { NotificationService } from './services/notification-service';
import { OpenAIService } from './services/openai-service';
import { PostService } from './services/post-service';
import { ProfanityService } from './services/profanity-service';
import { ReportService } from './services/report-service';
import { StaffService } from './services/staff-service';
import { log, serveStatic, setupVite } from './vite';

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Logging middleware that captures response payload for API routes.
app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on('finish', () => {
    const duration = Date.now() - start;
    if (path.startsWith('/api')) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + '…';
      }
      log(logLine);
    }
  });

  next();
});

(async () => {
  dotenv.config();

  const env = cleanEnv(process.env, {
    ENVIRONMENT: str(),
    LOG_LEVEL: str({ default: 'info' }),
    BASE_URL: str(),
    SESSION_SECRET: str(),

    DATABASE_URL: str(),
    OPENAI_API_KEY: str(),
    S3_ACCESS_ENDPOINT: str(),
    S3_ACCESS_KEY_ID: str(),
    S3_SECRET_ACCESS_KEY: str(),
    S3_POST_IMAGES_BUCKET: str(),
    KINDE_AUTH_SECRET: str(),
    KINDE_ISSUER_BASE_URL: str(),
    KINDE_CLIENT_ID: str(),

    // Used by init() for Kinde Management API
    KINDE_DOMAIN: str(),
    KINDE_MANAGEMENT_CLIENT_ID: str(),
    KINDE_MANAGEMENT_CLIENT_SECRET: str(),
  });

  if (env.ENVIRONMENT !== 'local') {
    app.set('trust proxy', true);
  }

  const winstonLoggingConfig =
    env.ENVIRONMENT === 'local'
      ? {
          level: env.LOG_LEVEL,
          format: winston.format.cli(),
          transports: [new winston.transports.Console()],
        }
      : {
          level: env.LOG_LEVEL,
          format: winston.format.json(),
          transports: [new winston.transports.Console()],
        };

  const logger = winston.createLogger(winstonLoggingConfig);

  app.globalLogger = logger;

  logger.info(`Environment: ${env.ENVIRONMENT}`);

  const db = drizzle({ client: pool, schema });
  try {
    await db.execute('select 1');
  } catch (eb) {
    throw new Error(`Unable to Connect to database ${eb}`);
  }

  app.db = db;
  logger.info('Database Connection Initialized');

  try {
    await pgBoss.start();
  } catch (eb) {
    throw new Error(`Unable to Initialize pg-boss: ${eb}`);
  }

  app.boss = pgBoss;
  logger.info('pgBoss Initialized');

  const PgSession = connectPgSimple(session);
  app.use(
    session({
      store: new PgSession({
        pool: pool,
        tableName: 'session',
        createTableIfMissing: true,
      }),
      secret: env.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      cookie: {
        maxAge: 3 * 24 * 60 * 60 * 1000, // 3 days
        secure: env.ENVIRONMENT !== 'local',
      },
    }),
  );
  logger.info(`Initialized Session Store with PgSession`);

  setupAuth(
    app,
    env.KINDE_CLIENT_ID,
    env.KINDE_ISSUER_BASE_URL,
    env.KINDE_AUTH_SECRET,
    env.BASE_URL,
  );
  logger.info('Kinde Auth Initialized');

  const s3Client = new S3Client({
    region: 'us-east-1',
    endpoint: env.S3_ACCESS_ENDPOINT,
    credentials: {
      accessKeyId: env.S3_ACCESS_KEY_ID!,
      secretAccessKey: env.S3_SECRET_ACCESS_KEY!,
    },
    forcePathStyle: true,
  });
  try {
    await s3Client.send(
      new GetBucketLocationCommand({
        Bucket: env.S3_POST_IMAGES_BUCKET,
      }),
    );
  } catch (_e) {
    throw new Error(
      `Unable to connect to object storage: ${env.S3_ACCESS_ENDPOINT}`,
    );
  }

  app.objectStorage = s3Client;
  logger.info(`Object Storage Initialized @ ${env.S3_ACCESS_ENDPOINT}`);

  // Initialize our application services
  app.categoryService = new CategoryService();
  app.openAIService = new OpenAIService(env.OPENAI_API_KEY);
  app.notificationService = new NotificationService(app.db, app.boss);
  app.postService = new PostService(app.db);
  app.profanityService = new ProfanityService();
  app.staffService = new StaffService(app.db, app.notificationService);
  app.reportService = new ReportService(app.db);
  app.moderationService = new ModerationService(
    app.db,
    app.notificationService,
    app.reportService,
  );
  logger.info('Services Initialized');

  app.set('customSettings', {
    s3PostImagesBucket: env.S3_POST_IMAGES_BUCKET,
    s3Address: env.S3_ACCESS_ENDPOINT,
  });
  app.use(loggingMiddleware);
  const server = registerRoutes(app);
  logger.info('API routes registered');

  // Error-handling middleware for Express 5.
  app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || 'Internal Server Error';
    res.status(status).json({ message });
  });

  // Setup Vite in development or serve static files in production.
  if (app.get('env') === 'development') {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }

  const PORT = 8888;
  server.listen(PORT, '0.0.0.0');
  server.on('listening', () => {
    log(`serving on port ${PORT}`);
  });
  server.on('error', (err) => {
    throw err;
  });
})();
