# Stack Scraping frontend

Follow the [root setup](../README.md) to install both packages and run the local server. From the root run `npm run test:frontend` or from app/ run `npm test` for isolated UI tests or npm run build for static assets.

## Design

Vite serves vanilla TypeScript with strict checking. Run npm run typecheck in app/ to check source, tests and Vitest configuration without the backend.

| Source under src/ | Responsibility |
| --- | --- |
| main.ts | Wire dependencies |
| models/NewsModel.ts | Keep the selected filter, rows and status and reject stale responses |
| models/RequestTrace.ts | Keep only the current request |
| models/contracts.d.ts | Define data and presentation types |
| controllers/NewsController.ts | Coordinate navigation, requests, language changes and export |
| views/NewsView.ts | Render DOM elements and delegate user events |
| presenters/NewsPresenter.ts | Format dates, labels and visible cells |
| services/NewsService.ts | Fetch same-origin news and capture response metadata |
| services/CsvReport.ts | Prepare and download escaped UTF-8 data |
| language/language.ts | Configure i18next and save the selected language |
| styles/style.css | Responsive presentation |

The server fetches, filters, sorts and records usage. A query immediately clears only the terminal. The table retains its previous rows during loading. The time element uses the JSON timestamp field from the same UTC instant as the PostgreSQL record. It displays the filter, local date, time, offset and browser time zone. Changing languages reformats the same instant. A stale completion cannot overwrite the current result. An empty response shows a zero count. After a failure select any query, including the active one, to retry.

The floating read-only terminal shows only the current GET, even if closed when it started. Its relative cURL is illustrative. It never executes a command. The body label indicates no request body. The terminal shows the HTTP status, pretty JSON, known API error codes or a localized fallback. No headers or raw exceptions are displayed. Text is inserted using textContent. Close with Escape, the toggle or the close button. No request history is persisted by the UI.

## Project testing rules

Keep HTML and views limited to rendering data and forwarding events with parameters. Controllers delegate queries to the injected service. Extract complex component logic into a separate class, test it directly and mock it in component tests (see NewsPresenter).

Each application module, including main.ts, and each HTML component, including index.html, needs its own isolated test file under tests/. Mock collaborators at module boundaries. View tests use jsdom button clicks, rendered DOM assertions and callback spies. Mirror src/ under tests/ without the src prefix. For example, src/services/CsvReport.ts maps to tests/services/CsvReport.test.ts. The HTML entry maps to tests/index.test.ts. Frontend tests mock requests and never import the backend. Run the root dev command for the same-origin API. Vitest enforces 100% statements, branches, functions and lines per file across all executable TypeScript under src/. The HTML structure is checked separately with jsdom.

## Code comments

Write self-explanatory code. Use comments only to document interfaces. Kotlin interfaces require standard KDoc. For an existing JavaScript interface, document its contract with JSDoc where applicable. Do not introduce interfaces solely for documentation.

## Languages

The header selector switches between English (default) and Spanish. i18next loads both bundled catalogs from src/language/en.json and src/language/es.json. The preference uses localStorage under stack-scraping.language. If storage is unavailable the selection lasts for the current page. The document language, tab title, accessible labels, status and article update together.

Language changes render the current result without repeating the query or logging another use. Always filter on the original title. Live titles remain in their original language. A future API row may add localizedTitles, for example `{"es":"Título traducido"}`. The presenter falls back to title for missing or empty translations. No translation service is called.

## CSV report

Download CSV saves the last completed, nonempty table in displayed order. Each row includes the API timestamp in ISO UTC, filter, original rank, title, points and comments. The browser builds a UTF-8 file with a BOM, localized column names, quoted fields, doubled internal quotes and an apostrophe before potential spreadsheet formulas. Export is disabled while loading or without results. Downloading uses no network request and leaves the usage log unchanged.
