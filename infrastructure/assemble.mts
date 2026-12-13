import { execFileSync } from 'node:child_process'
import { copyFileSync, cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'

const output = 'dist/.vercel/output'
const endpoint = output + '/functions/api/news.func'
rmSync(output, { recursive: true, force: true })
mkdirSync(endpoint, { recursive: true })
cpSync('app/dist', output + '/static', { recursive: true })
writeFileSync(output + '/config.json', JSON.stringify({ version: 3 }))
writeFileSync(
  endpoint + '/.vc-config.json',
  JSON.stringify({
    runtime: 'nodejs24.x',
    handler: 'handlers/news.js',
    launcherType: 'Nodejs',
  }),
)
for (const name of [
  'handlers/news',
  'config/container',
  'config/database',
  'domain/stories',
  'adapters/scraping/HackerNews',
  'services/NewsService',
  'adapters/persistence/PostgresUsage',
]) {
  mkdirSync(endpoint + '/' + name.slice(0, name.lastIndexOf('/')), { recursive: true })
  copyFileSync('api/dist/src/' + name + '.js', endpoint + '/' + name + '.js')
}
for (const file of ['package.json', 'package-lock.json'])
  copyFileSync('api/' + file, endpoint + '/' + file)
execFileSync('npm', ['ci', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund'], {
  cwd: endpoint,
  stdio: 'inherit',
})
writeFileSync(endpoint + '/package.json', JSON.stringify({ type: 'module', private: true }))
rmSync(endpoint + '/package-lock.json')
