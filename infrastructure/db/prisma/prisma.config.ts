import { defineConfig } from '@prisma/client';

export default defineConfig({
  schema: './infrastructure/db/prisma/schema.prisma',
  datasource: {
    url: process.env.DATABASE_URL,
  },
});
