## Rocket Deals

Standalone Web Server that hosts Rocket Deals

- Express Backend
- PgBoss Worker + Scheduler
- React Frontend
- Postgres database
- S3 object storage
- Kinde Authentication

## Local Setup

### Set up Credentials

Copy environmental variables, visit bitwarden, openai, kinde to get these variables

`cp .env.example .env`

Install Global Dependencies

1. Install Homebrew on Macos and install the nvm homebrew package

2. Install the Node Version

`nvm install 22.11.0`

3. Install package manager

`npm -g install pnpm@10.2.1`

Install Dependencies

`pnpm install`

Build the containers

`docker compose build`

To start up DB and S3, and the async jobs

`docker compose up postgres minio async-jobs mailhog email-jobs`

Push the schema to the db
`pnpm db:push`

To start the dev server

`pnpm dev`

## Database

To clean the database and start fresh, just shut down your postgres container, and delete the volume.

Browse the database:

`pnpm db:studio`

To see data visit
[https://local.drizzle.studio](https://local.drizzle.studio)

Run these on initial start up, and when you make updates to the schema

Generate SQL migration files based on your Drizzle schema either upon declaration or on subsequent changes

`pnpm db:generate`

Apply generated SQL migration files to your database

`pnpm db:migrate`

push your Drizzle schema to database either upon declaration or on subsequent schema changes

`pnpm db:push`

## S3

You need to create the buckets for object storage,
I've created a handy script called `.scripts/create_bucket.sh` that you can call that just makes it for you.

- buckets: `post-images` (make the bucket with public access policy, you can change this in settings)

To view contents of the local s3 bucket, head to

[http://localhost:9001](localhost:9001)

Login with the admin and password in the `.env` file or the docker-compose.yaml\

## Database Migration Conflicts

It is common with multiple authors that migrations can cause merge conflicts, to solve this here are the high levels
steps

Recall that the schema.ts file is the source of truth, when you generate a migration file, it will look at the diff
between what is in the snapshot of the last migration, and the state of the schema.ts file - and then create migration
files to match the state of the schema.ts file.

#### Always make sure your changes are up to date before merging migration files

1. Revert your changes in the migrations folder, and have them match what is in main
   `git diff main -- migrations/ | git apply -R`

2. Commit this to your branch (this should get rid of your merge conflicts)

3. Fix any merge conflicts if any in the schema.ts file

4. Generate your migrations on top of the current main
   `pnpm run db:generate`

5. Double check that that all migrations are fine
   `pnpm run db:migrate`

6. Commit your new migrations files

7. Merge to main

# Deployment

Rocket Deals ships with a Helm Chart

- Managed Database
- Managed Object Storage
- BitWarden Secrets Manager
- Service for the Webserver
- Deployment for the Webserver (express)
- Deployment for the Worker Pods (pg-boss)
- Deployment for the Email Jobs (pg-boss + nodeMailer + ReactSSR)
