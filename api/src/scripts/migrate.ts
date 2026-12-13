import { readFile } from 'node:fs/promises'
import { database } from '../config/database.js'

const pool = database()
try {
  await pool.query(await readFile('migrations/001_usage.sql', 'utf8'))
} finally {
  await pool.end()
}
