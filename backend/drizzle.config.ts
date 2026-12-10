import { defineConfig } from 'drizzle-kit'

export default defineConfig({
  schema: './src/shared/database/schema/index.ts',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL ?? 'postgres://erp:erp@127.0.0.1:5432/erp',
  },
})