import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const output = 'dist/.vercel/output'
const root = output + '/functions'
const endpoint = root + '/api/news.func'
const json = (file: string) => JSON.parse(readFileSync(file, 'utf8'))

assert.equal(json(output + '/config.json').version, 3)
assert.deepEqual(readdirSync(root), ['api'])
assert.deepEqual(readdirSync(root + '/api'), ['news.func'])
assert.deepEqual(
  readdirSync(endpoint).filter((file) => file.endsWith('.func')),
  [],
)
assert.ok(readFileSync(output + '/static/index.html', 'utf8').includes('data-text="brand"'))
assert.equal(json(endpoint + '/.vc-config.json').handler, 'handlers/news.js')
assert.deepEqual(readdirSync(endpoint + '/handlers'), ['news.js'])
const { default: handler } = await import('../' + endpoint + '/handlers/news.js')
assert.equal(typeof handler, 'function')
console.log('Build Output v3: /api/news is the only function and its handler imports successfully')
