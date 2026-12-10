import { defineConfig, env } from 'prisma/config'

// `prisma generate` does not connect to the database. Build environments such
// as Northflank do not expose runtime secrets during install, so allow client
// generation without DATABASE_URL while keeping migrations strict.
const isGenerate = process.argv.includes('generate')

export default defineConfig({
  schema: './prisma/schema.prisma',
  migrations: {
    path: './prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  datasource: {
    url: isGenerate
      ? (process.env.DATABASE_URL ?? 'postgresql://build:build@localhost:5432/build')
      : env('DATABASE_URL'),
  },
})