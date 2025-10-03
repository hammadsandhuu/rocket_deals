import { S3Client } from '@aws-sdk/client-s3';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import PgBoss from 'pg-boss';
import winston from 'winston';

import * as schema from '../db/schema';
import { RoleType } from './helpers/constants';
import { CategoryService } from './services/category-service';
import { ModerationService } from './services/moderation-service';
import { NotificationService } from './services/notification-service';
import { OpenAIService } from './services/openai-service';
import { PostService } from './services/post-service';
import { ProfanityService } from './services/profanity-service';
import { ReportService } from './services/report-service';
import { StaffService } from './services/staff-service';

type User = {
  family_name: string; // from kinde (runtime only, never stored)
  given_name: string; // from kinde (runtime only, never stored)
  givenName: string; // from kinde (runtime only, never stored)
  familyName: string; // from kinde (runtime only, never stored)
  email: string; // private, never shared
  username: string | null; // shared
  usernameChangeDate: Date | null;
  id: number;
  kindeId: string; // private, never shared
  createdAt: Date;
  profilePhotoUrl: string;
  isSuperUser: boolean;
  isModerator: boolean;
  isStaff: boolean;
  isOwner: boolean;
  role: RoleType;
};

declare global {
  namespace Express {
    interface Application {
      db: NodePgDatabase<typeof schema> & {
        $client: pg.Pool;
      };
      boss: PgBoss;
      objectStorage: S3Client;
      openAIService: OpenAIService;
      categoryService: CategoryService;
      notificationService: NotificationService;
      profanityService: ProfanityService;
      postService: PostService;
      globalLogger: winston.Logger;
      staffService: StaffService;
      moderationService: ModerationService;
      reportService: ReportService;
    }

    interface Request {
      user?: User;
      logger: winston.Logger;
      isLoggedIn: boolean;
    }
  }
}
