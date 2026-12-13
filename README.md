# Stack Scraping

A bilingual Hacker News explorer. The local Vite server serves the UI and the Node handler at the same origin. The server fetches public HTML directly and requires PostgreSQL in every environment.

## Run locally

Use Node 24 or newer, npm and a dedicated PostgreSQL database. Set DATABASE_URL in an ignored .env.local file at the repository root or export it to the server process. Do not use a VITE_ prefix or put credentials in app/. Use a TLS-enabled Neon connection for hosted environments. Run these commands from the root.

```sh
npm ci
npm --prefix api ci
npm --prefix app ci
npm run build
npm run migrate
npm run dev
```

Open http://127.0.0.1:5173/ with the port free. Internet access is required for the server to fetch the public Hacker News HTML.

## Verification

- `npm run test:backend` uses only the api installation and runs backend Vitest coverage after generating contracts.
- `npm run test:frontend` uses only the app installation and runs frontend Vitest coverage.
- `npm test` is a local shortcut for running both unit suites. Neither individual task runs the other suite or integration tests.
- `npm run typecheck:frontend` checks app source, tests and Vitest configuration in strict mode with the app installation alone. `npm run typecheck:backend` checks the API independently. `npm run typecheck:tools` checks root orchestration and cross-project scripts. `npm run typecheck` runs all three. `npm run build` compiles TypeScript and builds the static frontend. Static output requires a separate API handler.
- After migration, `npm run integration` starts a temporary HTTP server, substitutes fixture HTML for the upstream site and verifies all three responses against real PostgreSQL rows. This writes test rows, so use a dedicated test database. With the dev server running, `npm run browser` uses Playwright Core with locally installed Chrome to compare rendered rankings, filters, terminal output, languages and usage records. Run without other clients. Live rankings may change between requests.
- `npm run states` uses isolated Chrome responses for empty data, failures, retries and out-of-order completions. It sends no news requests to the server.

The API package generates declaration files under api/models/ from draft-07 api/schemas/ with json-schema-to-typescript before testing, type checking and building. Edit the schemas and run `npm run generate` to refresh declarations.

## API and boundaries

GET /api/news?filter=all returns a JSON object with timestamp (UTC ISO 8601), filter and stories. The stories array contains up to 30 entries with rank, title, points and comments. Each row with a valid Hacker News ID also carries a relative discussionPath, derived from the submission ID rather than its rank. Selecting the title opens a panel linking to that discussion. No URLs are stored in PostgreSQL or added to the CSV. Missing scores and comments become zero. The long filter selects titles over five words by descending comments. The short filter selects at most five words by descending points. Original rank breaks ties. Count each whitespace-separated token containing at least one letter or number once. Ignore standalone symbols. Internal punctuation does not split words such as Node.js, A/B or self-explained. “This is - a self-explained example” has five words.

The Vercel-style Node handler validates method and filter, resolves the query by symbol from the central Inversify container and delegates to a constructor-injected service. RxJS mergeMap sequences logging and fetching. A synchronous map runs the pure domain selection. The source adapter fetches the public homepage and parses paired rows with Cheerio. Changes to upstream HTML or availability can break extraction. Invalid filters return 400, unsupported methods 405 and service failures 502.

The X-Request-Timestamp response header carries the exact ISO timestamp passed to storage. The PostgreSQL adapter inserts one row into news_usage before each accepted fetch, including failed upstream attempts. The requested_at column is timestamptz(3) and stores the same UTC instant as the JSON timestamp. The filter column stores all, long or short. Each request generates its timestamp once. A missing DATABASE_URL or failed insert prevents the request from succeeding. There is no file fallback. Historical JSONL files stay ignored and are never read or migrated automatically.

## Project layout

The sibling TypeScript packages api/ and app/ own their dependencies, lockfiles, source and unit tests. Install either with npm ci inside its directory and run npm test independently. The root package orchestrates both builds and provides dependencies for cross-project browser checks. The root Vite configuration registers the backend middleware only for local development.

The API owns api/migrations/, api/schemas/, api/models/ and api/integration/. Its scripts use DATABASE_URL from the server process or the ignored root .env.local file. The frontend calls /api/news over HTTP and has no backend imports. Its MVC code lives in app/src/models/, views/ and controllers/. The presenter prepares display values, services handle HTTP and CSV, and language/ contains i18next setup and catalogs. See app/README.md for the matching test layout.

### API responsibilities

| Directory under api/src | Responsibility |
| --- | --- |
| handlers/ | HTTP endpoint and local route dispatch |
| services/ | Query orchestration |
| domain/ | Pure word counting, filtering and ordering |
| interfaces/ | Type-only ports for the query, source and store |
| adapters/scraping/ | Public HTML fetch and extraction |
| adapters/persistence/ | Parameterized PostgreSQL writes |
| config/ | Dependency wiring and database pool |
| scripts/ | Migration entry point |

## Unit test layout

Mirror each source path relative to its source root. Keep the exact basename and insert .test before the extension. Preserve nested directories without repeating src.

| Source | Unit test |
| --- | --- |
| api/src/services/NewsService.ts | api/tests/services/NewsService.test.ts |
| api/src/handlers/news.ts | api/tests/handlers/news.test.ts |
| api/src/handlers/local.ts | api/tests/handlers/local.test.ts |
| app/src/controllers/NewsController.ts | app/tests/controllers/NewsController.test.ts |
| app/index.html | app/tests/index.test.ts |

HTML is verified as a DOM fixture. Type declarations, data catalogs and static assets contain no executable logic. The api/integration/ HTTP-to-SQL tests and root integration/ browser and release checks stay outside both unit suites.

## Engineering rules

Keep interfaces and classes in separate files. Use self-explanatory code with comments only for interface documentation, using TSDoc for TypeScript. Each executable module has isolated tests with collaborators replaced using Vitest and ts-mockery Mock.of for typed doubles. Statements, lines, functions and branches must all reach 100% per executable file. Only declaration files have no runtime coverage. Integration checks run separately. See [frontend rules and UI behavior](app/README.md).

## Vercel build output

Run npm run build:release from the root. The assembler in infrastructure/ uses the [Vercel Build Output API](https://vercel.com/docs/build-output-api/primitives). It copies app/dist into dist/.vercel/output/static and packages the compiled handler and runtime dependencies in dist/.vercel/output/functions/api/news.func. The release check verifies that this is the only function and imports its handler. Test files, schemas, migrations, development middleware and local environment files are outside the runtime package. Deploy only this prebuilt output from dist/. Do not run source-based Vercel discovery on the repository root.

## CI and release

The workflow verifies pull requests targeting main or preparation and pushes to either branch. Backend and frontend type checks and unit coverage run in independent jobs with separate installations. A third job applies the migration twice and checks HTTP-to-SQL integration against disposable PostgreSQL 18. A fourth independent job runs both Playwright suites in headless Chrome with Vite, the real API and its own temporary PostgreSQL database. Only the upstream HTML is fixed for the main browser flow via a test-only Node preload. The recovery suite intercepts API responses. Type checking and the build require all four jobs. The build job audits all three lockfiles including development dependencies and fails on low or higher severity advisories. The API overrides css-what to 8.1.0 until Cheerio’s selector dependencies accept the patched release. It also pins encoding-sniffer 1.0.2 to replace the deprecated whatwg-encoding dependency. Recheck both overrides when upgrading Cheerio. The production job additionally requires the build. Pull requests have no deployment secrets.

After the first release, verify Neon connectivity and confirm that the three filters persist the exact response timestamp and filter in Neon. Keep VERCEL_TOKEN, VERCEL_ORG_ID and VERCEL_PROJECT_ID in GitHub Actions secrets. Keep DATABASE_URL in the Vercel server environment. Never commit environment files or expose database credentials to browser code.

Every push to main, including a merged pull request, automatically starts the production job after all checks pass. The Actions summary links to the deployment after a successful release. It assembles the prebuilt output on the runner, pulls the Vercel project settings, migrates the production database and deploys prebuilt output. Git-based Vercel deployments are disabled to avoid duplicate releases. No release job runs for pull requests or preparation pushes.
