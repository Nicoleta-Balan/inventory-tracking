# Inventory Tracking

Project 6, "Development of web systems". A web application that tracks personal inventory: each item has a name, a serial number and an estimated value, and the inventory can be printed as an HTML report or exported as CSV.

> **Draft, 28 December 2026.** Server and client are described from their code. What is still marked **TO BE COMPLETED** depends on the team: names, addresses, the presentation, the team's reasons and who did what. **(PDF)** marks what the project requirements ask for.

| | |
|---|---|
| Application | TO BE COMPLETED: Netlify address |
| API | TO BE COMPLETED: Railway or Render address |
| Repository | TO BE COMPLETED: GitHub address |
| Presentation or video | TO BE COMPLETED |
| Team | Nicoleta (surname: ________), ____________________ |
| Group | ____ |

Contents: [1. Requirements](#1-requirements) · [2. Architecture](#2-architecture) · [3. Data model](#3-data-model) · [4. REST API](#4-rest-api) · [5. Pages](#5-pages) · [6. Installation](#6-installation) · [7. Environment variables](#7-environment-variables) · [8. Tests](#8-tests) · [9. Publishing](#9-publishing) · [10. Technical decisions](#10-technical-decisions) · [11. Known limitations](#11-known-limitations) · [12. Project structure](#12-project-structure) · [13. Who did what](#13-who-did-what)

## 1. Requirements

Source: `websys_projects_sdbis_2026.pdf`, pages 1-2 (all projects) and 14-15 (Project 6). Set **Status** to "done" only after checking it in the running application.

### Project 6: mandatory

| # | Requirement (PDF) | Status |
|---|---|---|
| 1 | Form for adding and editing items: name, serial number, estimated value, category, purchase date | Done: `/items/new` and `/items/:id/edit` |
| 2 | Inventory table with sorting, search and the total value | Done: `/` |
| 3 | Printable HTML report with Name, Serial Number and Value | Done: `/report` |
| 4 | CSV export with `Content-Type: text/csv` and `Content-Disposition: attachment` | Done |
| 5 | Values stored as numbers on the server, formatted on the client with `Intl.NumberFormat` | Done |
| 6 | Data kept in a persistent file on the server (JSON, XML or YAML), read and written only through the Express API. MongoDB is accepted instead | Done: `server/data/items.json` |
| 7 | The value must be numeric; invalid input gets a user-friendly message | Done, in the client and on the server |
| 8 | Unique serial number: a duplicate returns 409 Conflict | Done; the message appears next to the serial number field |
| 9 | Tailwind CSS, responsive on mobile and desktop | Done; checked at 375 px and desktop width |
| 10 | Sorting by name, serial number and value, in JavaScript | Done; the column headers ask the server, which sorts in JavaScript |
| 11 | Search by name, serial number and value range (example: $100 - $500) | Done |
| 12 | Published: React client on Netlify, Express API on Railway or Render, with a shareable link | Not published yet |

### Common baseline: mandatory

| # | Requirement (PDF) | Status |
|---|---|---|
| 13 | Node.js 24 LTS (minimum 22.12), Express 5, React 19 with Vite, React Router, Axios; npm with a committed `package-lock.json` | Done |
| 14 | Resources under `/api`, correct HTTP methods, one JSON format: `{ "success": true, ... }` or `{ "success": false, "message": "..." }` | Done |
| 15 | Server validation of params, query and body; codes 200/201/204, 400, 401, 403, 404, 409, 500; one central error-handling middleware | Done, except 401 and 403, which do not apply without login (see 18) |
| 16 | `routes/`, `middleware/`, `services/`, and `data/` or `models/`; `app.js` exported separately from `server.js` | Done |
| 17 | Environment variables, helmet, CORS restricted to the frontend origins, size limit on `express.json` | Done |
| 18 | Passwords hashed with bcrypt and authentication with JWT. **Unclear for this project:** page 2 lists it as mandatory for all projects, page 15 lists it as a bonus for Project 6. Ask the teacher | Not built |
| 19 | Responsive layout; loading, error and empty states; accessible forms; client validation that mirrors the server | Done |
| 20 | GitHub repository, public or shared, with regular and meaningful commits from both team members | TO BE COMPLETED: no repository yet in this folder |
| 21 | At least 10 meaningful tests: Supertest for the API, Vitest and React Testing Library with mocked axios for the components | Done: 34 API tests, and 33 client tests, of which 12 are page tests with mocked axios |
| 22 | Commented and modular source code | Done |

### Optional, for additional points (up to 2)

| Challenge (PDF) | Status |
|---|---|
| Item photos, previewed with the FileReader API (2 MB maximum if uploaded with multer) | Not built |
| Import from JSON, XML or YAML files | Not built |
| Total at the bottom of the table, and items above a value threshold highlighted | Total done; highlighting not built |
| Bonus: charts by value, category or value range | Not built |
| Bonus: accounts with bcrypt and JWT, each user with their own inventory | Not built |
| Bonus: PDF report | Not built. The printable report can be saved as PDF from the browser, but no pdfkit or jsPDF report exists |

## 2. Architecture

The client, the API and the data file exist. Netlify and Railway or Render show the planned publishing; locally both parts run on one computer.

```mermaid
flowchart LR
    U["Browser<br/>React client"] -- "HTML, JS, CSS" --> N["Netlify<br/>static files"]
    U -- "HTTPS + JSON (Axios)" --> E["Railway or Render<br/>Express 5 API under /api"]
    E -- "read / write" --> D[("Data file<br/>on the server")]
```

| Component | Technology | Responsibility |
|---|---|---|
| Client | React 19.3.1, Vite 8.4.6, React Router 7.18.8, Axios 1.23.0, Tailwind CSS 4.3.5 | pages, form checks, formatting; calls the API through `src/services/itemsApi.js` |
| Server | Node.js, Express 5.3.0 | REST API under `/api`: validation, search, sorting, totals, CSV |
| Data | JSON file, `server/data/items.json` | keeps the items between restarts |

Path of a request on the server:

1. `app.js` applies helmet, CORS and `express.json`.
2. `routes/items.js` matches the route.
3. `middleware/validate.js` checks the id, body or query using the rules in `validation/itemRules.js`, and stops invalid requests with 400.
4. `services/itemService.js` applies the business rules, such as the unique serial number. `services/csvService.js` builds the CSV.
5. `data/itemStore.js`, the only module that touches the file, reads or saves the data. Changes run one at a time, and each is written to a temporary file and then renamed, so a crash cannot leave a half-written file.
6. Any error goes to `middleware/errorHandler.js`, which answers in one JSON format.

Security measures: helmet headers, CORS limited to the origins in `CORS_ORIGIN`, JSON bodies limited to 100 KB, server validation of every input, internal error details hidden from the client, and protection against formulas in the CSV. There is no login.

## 3. Data model

Rules from `server/validation/itemRules.js`; the fields match the objects in `server/data/items.json`.

```mermaid
erDiagram
    ITEM {
        string id PK "UUID made by the server"
        string name "1 to 100 characters"
        string serialNumber UK "1 to 50 characters"
        number value "0 to 1000000000, at most 2 decimals"
        string category "Other when missing"
        string purchaseDate "YYYY-MM-DD or null"
    }
```

| Field | Required | Validation rule |
|---|---|---|
| `id` | made by the server | ignored if the client sends it |
| `name` | yes | 1 to 100 characters |
| `serialNumber` | yes | 1 to 50 characters, unique; upper and lower case count as the same |
| `value` | yes | a JSON number from 0 to 1000000000, at most 2 decimals; the text `"399"` is refused |
| `category` | no | at most 50 characters; saved as `"Other"` when missing |
| `purchaseDate` | no | a real date, not in the future; saved as `null` when missing |

Making `category` and `purchaseDate` optional is the team's choice: the PDF lists the fields but does not say which are required.

Data file: `server/data/items.json`, an array of items that starts with the two examples from the PDF. It is not in `server/.gitignore`, so items added locally will appear as changes in Git.

```json
{
  "id": "5b0c1a52-6a0e-4d0c-9d0f-0a4f4f0f7a11",
  "name": "Xbox One",
  "serialNumber": "AXB 124AXY",
  "value": 399,
  "category": "Electronics",
  "purchaseDate": "2024-11-29"
}
```

## 4. REST API

Full details and examples are in [API.md](API.md). The routes match `server/app.js` and `server/routes/items.js`, and the codes below were checked with requests or tests on 28 December 2026.

| Method | Path | Body or parameters | Codes |
|---|---|---|---|
| GET | `/api/items` | query: `search`, `minValue`, `maxValue`, `sort`, `order` | 200, 400 |
| GET | `/api/items/export.csv` | same query parameters | 200 (`text/csv` attachment), 400 |
| GET | `/api/items/:id` | none | 200, 400, 404 |
| POST | `/api/items` | `name`, `serialNumber`, `value`, `category`, `purchaseDate` | 201, 400, 409, 413 |
| PUT | `/api/items/:id` | the whole item | 200, 400, 404, 409, 413 |
| DELETE | `/api/items/:id` | none | 200, 400, 404 |
| GET | `/api/health` | none | 200 |

- `search` looks in the name and the serial number. `minValue` and `maxValue` are both included in the range.
- `sort` is `name`, `serialNumber` or `value`; `order` is `asc` or `desc`.
- The list response also has `count` and `totalValue`, calculated after filtering.
- `PUT` replaces the whole item, so a missing `category` or `purchaseDate` returns to its default.

Errors have the form `{ "success": false, "message": "...", "errors": { "field": "..." } }`, where `errors` is present for invalid fields and duplicate serial numbers.

| Code | When |
|---|---|
| 400 | invalid field, parameter or id, or malformed JSON |
| 404 | no such item, or unknown route |
| 409 | another item already has this serial number |
| 413 | body larger than 100 KB |
| 500 | unexpected server error |

To list the routes directly from the code, as in Laboratory 9:

```bash
grep -rnE "^\s*(app|[a-zA-Z]*[rR]outer)\.(get|post|put|patch|delete)\(" server \
  --include=*.js --exclude-dir=node_modules
```

A route inside a router is mounted under a prefix, so `router.get('/')` can really be `/api/items`.

## 5. Pages

| Path | Component | Purpose |
|---|---|---|
| `/` | `InventoryPage` | table with sorting, search, value range, total, delete with confirmation, CSV export |
| `/items/new` | `ItemFormPage` | add an item |
| `/items/:id/edit` | `ItemFormPage` | edit an item |
| `/report` | `ReportPage` | printable report with Name, Serial Number, Value and the total |
| any other | `NotFoundPage` | page not found |

- Search and sorting are kept in the page address (for example `/?search=tv&sort=value`), so the table, the report and the CSV show the same items.
- The server does the searching and sorting; the client sends the settings.
- `src/utils/itemForm.js` repeats the server's rules, so mistakes are shown before anything is sent.

Pictures, with sample items: [table](screenshots/items.png), [phone](screenshots/items-phone.png), [form errors](screenshots/form-errors.png), [report](screenshots/report.png).

## 6. Installation

Needs Node.js 24 LTS (minimum 22.12) and npm.

**Server**

```bash
cd server
npm ci
cp .env.example .env     # optional: every variable has a default
npm run dev              # http://localhost:3000, restarts when the code changes
```

Use `npm start` to run it without automatic restarts. To check it, open <http://localhost:3000/api/health>; the answer is `{"success":true,"status":"ok"}`.

**Client**, in a second terminal:

```bash
cd client
npm ci
cp .env.example .env     # optional: the default is http://localhost:3000
npm run dev              # http://localhost:5173
```

Port 5173 is fixed because the server allows that address. If it is taken, the client stops with an error instead of choosing another port. `npm run build` creates the version to publish in `client/dist`.

Check: ask someone outside the team to install the project using only this page. Every question they ask is a sentence missing here.

## 7. Environment variables

`.env` files are never committed or put in the zip. The `.env.example` files are.

| Variable | Where | Required | Role |
|---|---|---|---|
| `VITE_API_URL` | client | when published (default `http://localhost:3000`) | address of the API, without a final `/`. Public, and fixed when the client is built |
| `PORT` | server | no (default `3000`) | port the API listens on |
| `CORS_ORIGIN` | server | no (default `http://localhost:5173`) | frontend origins allowed to call the API, separated by commas, without a final `/` |
| `DATA_FILE` | server | no (default `./data/items.json`) | file that stores the items; relative paths start from `server/` |

Anything starting with `VITE_` reaches the browser, so it must never contain a secret.

## 8. Tests

The PDF asks for at least 10 meaningful tests.

| Level | Command | Number of tests | Tools (PDF) |
|---|---|---|---|
| API | `cd server && npm run test:run` | 34 | Vitest 5.1.2, Supertest 7.3.2 |
| Client | `cd client && npm test` | 33: 12 for pages, 21 for the functions in `src/utils` | Vitest 5.1.2, React Testing Library 16.3.3, mocked axios |

The API tests cover adding, editing and deleting, validation, duplicate serial numbers, search, sorting, the total, the CSV, CORS and unexpected errors.

Last API run: 28 December 2026, all 34 passed on Node.js 22.24. Last client run: the same day and version, all 33 passed, and `npm run build` succeeded. Update these numbers if the tests change.

Checked in Chromium against the real server: adding, editing, deleting, error messages, sorting, search by serial number and value range, CSV, printing, and a 375 px phone width. Not checked: Firefox, Safari and a published version.

## 9. Publishing

**Not published yet.**

| Part | Platform | Settings |
|---|---|---|
| Client | Netlify (named in the PDF for the React version) | base folder `client`; build command `npm run build`; publish folder `dist`; set `VITE_API_URL` before building. `client/public/_redirects` already makes inner pages survive a reload |
| API | Railway or Render | folder `server`; start command `npm start`; `CORS_ORIGIN` set to the Netlify address; `DATA_FILE` pointing into the persistent volume, for example `/data/items.json`. A new volume starts with an empty inventory |

**Choose the API platform with the data file in mind.** Render's free web services lose local file changes at every redeploy, restart or spin-down, and cannot attach a persistent disk ([Render](https://render.com/docs/free)). Railway lists volumes of 0.5 GB on its Free and Trial plans ([Railway](https://docs.railway.com/volumes/reference)). With a JSON file, Railway with a volume is therefore the safer choice. Checked on 28 December 2026.

After publishing, add an item, restart the API, and check that the item is still there.

## 10. Technical decisions

Laboratory 9 records each decision with its context, alternatives and consequences. Complete these with the team's own reasons.

| Decision | Alternative | Consequence to be able to explain | Team's reason |
|---|---|---|---|
| Data in a file on the server | MongoDB with Mongoose | simple to install and read, but not safe with several server instances and has no transactions | TO BE COMPLETED |
| `app.js` separate from `server.js` (PDF) | one file, as in the labs | Supertest can test the API without opening a port | TO BE COMPLETED |
| Tailwind CSS (PDF) | plain CSS, as in the labs | styles sit next to the elements, with ready-made phone and print variants, but the class lists get long | TO BE COMPLETED |

## 11. Known limitations

- The JSON file works with one server instance only. Changes are queued inside one process, so two instances could overwrite each other.
- There is no login: anyone who knows the API address can read and change the inventory.
- The CSV always shows values in US dollars and has only the three columns from the PDF.
- The table shows all matching items at once, without pages.
- Amounts are shown only in US dollars.

## 12. Project structure

What is in the folder now:

```text
inventory-app/
├── API.md                      full API description
├── README.md                   this document
├── screenshots/                pictures of the pages
├── client/                     React application
│   ├── index.html, vite.config.js, package.json, package-lock.json
│   ├── .env.example
│   ├── public/                 _redirects (Netlify), favicon.svg
│   └── src/
│       ├── main.jsx, App.jsx   start of the application and its routes
│       ├── config.js           API address, category suggestions
│       ├── pages/              one file per page, and pages.test.jsx
│       ├── components/         table, form, search bar, dialog, CSV button, layout
│       ├── hooks/              useItems.js, useDebouncedValue.js
│       ├── services/itemsApi.js  all requests to the API
│       ├── utils/              filters, formatting, form rules, and utils.test.js
│       └── test/               test setup and the axios mock
└── server/                     Express API
    ├── server.js               reads the configuration and starts listening
    ├── app.js                  builds the Express application
    ├── routes/items.js         routes under /api/items
    ├── middleware/             validate.js, errorHandler.js
    ├── validation/itemRules.js validation rules
    ├── services/               itemService.js, csvService.js
    ├── data/                   itemStore.js, items.json
    ├── utils/HttpError.js      error with an HTTP status
    ├── __tests__/items.test.js API tests
    ├── .env.example
    └── package.json, package-lock.json, vitest.config.mjs
```

## 13. Who did what

| Student | Work |
|---|---|
| Nicoleta | TO BE COMPLETED |
| ____________________ | TO BE COMPLETED |
