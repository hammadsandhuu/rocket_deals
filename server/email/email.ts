import { pgBoss } from '@db/initialize';
import dotenv from 'dotenv';
import { cleanEnv, str } from 'envalid';
import nodemailer from 'nodemailer';
import SMTPTransport from 'nodemailer/lib/smtp-transport';

import { renderWeeklyDealsEmail } from './email-sender.tsx';

dotenv.config();

const env = cleanEnv(process.env, {
  EMAIL_SMTP_HOST: str(),
  EMAIL_SMTP_PORT: str(),
  EMAIL_SMTP_USER: str(),
  EMAIL_SMTP_PASSWORD: str(),
  DATABASE_URL: str(),
});

export const transporter = nodemailer.createTransport({
  host: env.EMAIL_SMTP_HOST,
  port: Number(env.EMAIL_SMTP_PORT),
  secure: false,
  auth: {
    user: env.EMAIL_SMTP_USER,
    pass: env.EMAIL_SMTP_PASSWORD,
  },
} as SMTPTransport.Options);

console.log('Initialized NodeMailer Transport for SMTP');

const boss = pgBoss;

async function startJobs() {
  await boss.start();

  await boss.createQueue('weekly-newsletter');

  await boss.schedule('weekly-newsletter', '*/15 * * * * *', {});

  boss.work('weekly-newsletter', async (_job) => {
    async function getWeeklyDeals() {
      return [
        {
          id: 1,
          title: 'Deal 1',
          url: 'https://example.com/deal1',
          price: 29.99,
        },
        {
          id: 2,
          title: 'Deal 2',
          url: 'https://example.com/deal2',
          price: 39.99,
        },
      ];
    }

    try {
      const deals = await getWeeklyDeals();
      const emailHtml = renderWeeklyDealsEmail(deals);

      await transporter.sendMail({
        from: 'your@email.com',
        to: 'recipient@example.com',
        subject: 'Weekly Best Deals',
        html: emailHtml,
      });
      console.log('Email Sent');
    } catch (error) {
      console.error(`Email Error: ${error}`);
    }
  });

  console.log('pg-boss email scheduled and workers started');
}

startJobs().catch((error) => {
  console.error('Error starting pg-boss jobs:', error);
});
