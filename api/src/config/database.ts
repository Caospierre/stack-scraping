import { Pool } from 'pg'

let pool: Pool | undefined

export function database() {
  const connectionString = process.env.DATABASE_URL
  if (!connectionString) throw new Error('DATABASE_URL is required')
  pool ??= new Pool({
    connectionString,
    max: 3,
    connectionTimeoutMillis: 10000,
    allowExitOnIdle: true,
  })
  return pool
}
