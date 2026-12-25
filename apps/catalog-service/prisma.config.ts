import { defineConfig } from 'prisma/config';
import dotenv from 'dotenv';

dotenv.config();

export default defineConfig({
  schema: 'prisma/',
  migrations: {
    path: 'prisma/migrations',
    // Runs with: npx prisma db seed (also triggered by prisma migrate reset/dev).
    seed: 'npx --no-install ts-node --transpile-only prisma/seed.ts',
  },
  datasource: { url: process.env.DATABASE_URL },
});
