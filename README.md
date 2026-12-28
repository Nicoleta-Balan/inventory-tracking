# Inventory Tracking

Project 6, "Development of web systems". A web application that tracks personal inventory: each user has an account and a separate inventory, each item has a name, a serial number and an estimated value, and the inventory can be printed as an HTML report or exported as CSV.

> **Draft, 28 December 2026.** Server and client are described from their code. What is still marked **TO BE COMPLETED** depends on the team: the team's reasons and who did what. **(PDF)** marks what the project requirements ask for.

| | |
|---|---|
| Application | <https://inventory-tracking-p6.netlify.app> |
| API | <https://inventory-api-production-93da67f6.up.railway.app> (check: [/api/health](https://inventory-api-production-93da67f6.up.railway.app/api/health)) |
| Repository | <https://github.com/Nicoleta-Balan/inventory-tracking> |
| Presentation | Live, in class, on 12 January 2027 |
| Team | Nicoleta Balan, Nicolae Irimia |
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
| 6 | Data kept in a persistent file on the server (JSON, XML or YAML), read and written only through the Express API. MongoDB is accepted instead | Done: `server/data/items.json`, and `users.json` for the accounts |
| 7 | The value must be numeric; invalid input gets a user-friendly message | Done, in the client and on the server |
| 8 | Unique serial number: a duplicate returns 409 Conflict | Done; the message appears next to the serial number field. The team also has a rule for serial numbers: 5 to 20 characters: letters and digits, with single spaces or dashes between them, such as `AXB 124AXY` |
| 9 | Tailwind CSS, responsive on mobile and desktop | Done; checked at 375 px and desktop width |
| 10 | Sorting by name, serial number and value, in JavaScript | Done; the column headers ask the server, which sorts in JavaScript |
| 11 | Search by name, serial number and value range (example: $100 - $500) | Done |
| 12 | Published: React client on Netlify, Express API on Railway or Render, with a shareable link | Done: <https://inventory-tracking-p6.netlify.app> |

### Common baseline: mandatory

| # | Requirement (PDF) | Status |
|---|---|---|
| 13 | Node.js 24 LTS (minimum 22.12), Express 5, React 19 with Vite, React Router, Axios; npm with a committed `package-lock.json` | Done |
| 14 | Resources under `/api`, correct HTTP methods, one JSON format: `{ "success": true, ... }` or `{ "success": false, "message": "..." }` | Done |
| 15 | Server validation of params, query and body; codes 200/201/204, 400, 401, 403, 404, 409, 500; one central error-handling middleware | Done |
| 16 | `routes/`, `middleware/`, `services/`, and `data/` or `models/`; `app.js` exported separately from `server.js` | Done |
| 17 | Environment variables, helmet, CORS restricted to the frontend origins, size limit on `express.json` | Done |
| 18 | Passwords hashed with bcrypt and authentication with JWT. **Unclear for this project:** page 2 lists it as mandatory for all projects, page 15 lists it as a bonus for Project 6. It is built, so the project is covered in both cases | Done: `/register` and `/login` |
| 19 | Responsive layout; loading, error and empty states; accessible forms; client validation that mirrors the server | Done |
| 20 | GitHub repository, public or shared, with regular and meaningful commits from both team members | Repository is public; TO BE COMPLETED: commits from both members |
| 21 | At least 10 meaningful tests: Supertest for the API, Vitest and React Testing Library with mocked axios for the components | Done: 61 API tests, and 53 client tests, of which 22 are page tests with mocked axios |
| 22 | Commented and modular source code | Done |

### Optional, for additional points (up to 2)

| Challenge (PDF) | Status |
|---|---|
| Item photos, previewed with the FileReader API (2 MB maximum if uploaded with multer) | Not built |
| Import from JSON, XML or YAML files | Not built |
| Total at the bottom of the table, and items above a value threshold highlighted | Total done; highlighting not built |
| Bonus: charts by value, category or value range | Not built |
| Bonus: accounts with bcrypt and JWT, each user with their own inventory | Done |
| Bonus: PDF report | Not built. The printable report can be saved as PDF from the browser, but no pdfkit or jsPDF report exists |

## 2. Architecture

The client, the API and the data files exist. Online, the client is on Netlify and the API on Railway; locally both parts run on one computer.

```mermaid
flowchart LR
    U["Browser<br/>React client"] -- "HTML, JS, CSS" --> N["Netlify<br/>static files"]
    U -- "HTTPS + JSON (Axios)" --> E["Railway<br/>Express 5 API under /api"]
    E -- "read / write" --> D[("items.json, users.json<br/>on the server")]
```

| Component | Technology | Responsibility |
|---|---|---|
| Client | React 19.3.1, Vite 8.4.6, React Router 7.18.8, Axios 1.23.0, Tailwind CSS 4.3.5, lucide-react (icons), Inter (font) | pages, form checks, formatting; calls the API through `src/services/` |
| Server | Node.js, Express 5.3.0 | REST API under `/api`: accounts, validation, search, sorting, totals, CSV |
| Login | bcryptjs, jsonwebtoken, express-rate-limit | password hashes, tokens, limit on failed attempts |
| Data | JSON files, `server/data/items.json` and `users.json` | keep the items and accounts between restarts |

Path of a request on the server:

1. `app.js` applies helmet, CORS and `express.json`.
2. `middleware/requireLogin.js` checks the token and finds the user. Without a valid token the request stops here with 401.
3. `routes/items.js` matches the route.
4. `middleware/validate.js` checks the id, body or query using the rules in `validation/itemRules.js`, and stops invalid requests with 400.
5. `services/itemService.js` applies the business rules, such as the rule for serial numbers and their uniqueness, and lets users reach only their own items. `services/csvService.js` builds the CSV.
6. `data/jsonStore.js`, the only module that touches the files, reads or saves the data. Changes run one at a time, and each is written to a temporary file and then renamed, so a crash cannot leave a half-written file.
7. Any error goes to `middleware/errorHandler.js`, which answers in one JSON format.

How login works:

```mermaid
sequenceDiagram
    participant C as React client
    participant S as Express API
    participant F as users.json
    C->>S: POST /api/auth/login (email, password)
    S->>F: find the user with this email
    S->>S: bcrypt compares the password with the saved hash
    S-->>C: 200 with a signed token (JWT)
    C->>C: saves the token in localStorage
    C->>S: GET /api/items with "Authorization: Bearer token"
    S->>S: checks the signature and the expiry time
    S-->>C: only the items of this user
```

Registering is the same, except that the server first hashes the new password and saves the user. When a token has expired, the API answers 401 and the client opens the login page.

Security measures: helmet headers, CORS limited to the origins in `CORS_ORIGIN`, JSON bodies limited to 100 KB, server validation of every input, internal error details hidden from the client, protection against formulas in the CSV, passwords saved only as bcrypt hashes, signed tokens that expire, and a limit on failed logins.

## 3. Data model

Rules from `server/validation/itemRules.js` and `authRules.js`; the fields match the objects in `server/data/items.json` and `users.json`.

```mermaid
erDiagram
    USER ||--o{ ITEM : owns
    USER {
        string id PK "UUID made by the server"
        string email UK "lower case"
        string passwordHash "bcrypt, never sent to the client"
    }
    ITEM {
        string id PK "UUID made by the server"
        string userId FK "the owner"
        string name "1 to 100 characters"
        string serialNumber "5 to 20 characters, unique per user"
        number value "0 to 1000000000, at most 2 decimals"
        string category "Other when missing"
        string purchaseDate "YYYY-MM-DD or null"
    }
```

| Field | Required | Validation rule |
|---|---|---|
| `id` | made by the server | ignored if the client sends it |
| `userId` | made by the server | the logged-in user, ignored if the client sends it |
| `name` | yes | 1 to 100 characters |
| `serialNumber` | yes | 5 to 20 characters: letters and digits, with single spaces or dashes between them, such as `AXB 124AXY`. Small letters are changed to capitals. Unique inside one user's inventory; upper and lower case count as the same |
| `value` | yes | a JSON number from 0 to 1000000000, at most 2 decimals; the text `"399"` is refused |
| `category` | no | at most 50 characters; saved as `"Other"` when missing |
| `purchaseDate` | no | a real date, not in the future; saved as `null` when missing |

**The serial number rule is the team's own.** The PDF asks only for a unique serial number. Our rule keeps them all in capital letters and refuses other signs, double spaces and very short numbers, while both examples of the PDF (`AXB 124AXY`, `S40AZBDE4`) are accepted. An item saved before the rule existed can still be edited and may keep its old number; a changed number must follow the rule. The rule is `SERIAL_PATTERN` in `server/validation/itemRules.js` and in `client/src/utils/itemForm.js`.

Making `category` and `purchaseDate` optional is the team's choice: the PDF lists the fields but does not say which are required.

For an account, the email must look like `name@example.com`, and the password needs at least 8 characters and at most 72 bytes.

Data files: `server/data/items.json` starts empty, because every item needs an owner. It is not in `server/.gitignore`, so items added locally will appear as changes in Git. `server/data/users.json` is made when the first account is created, and is ignored by Git.

```json
{
  "id": "5b0c1a52-6a0e-4d0c-9d0f-0a4f4f0f7a11",
  "userId": "8e1f7c70-52a5-4a4e-9c0b-3d2b6f1f7a90",
  "name": "Xbox One",
  "serialNumber": "AXB 124AXY",
  "value": 399,
  "category": "Electronics",
  "purchaseDate": "2024-11-29"
}
```

## 4. REST API

Full details and examples are in [API.md](API.md). The routes match `server/app.js` and the files in `server/routes/`, and the codes below were checked with requests or tests on 28 December 2026.

| Method | Path | Body or parameters | Codes |
|---|---|---|---|
| POST | `/api/auth/register` | `email`, `password` | 201, 400, 409, 429 |
| POST | `/api/auth/login` | `email`, `password` | 200, 400, 401, 429 |
| GET | `/api/items` | query: `search`, `minValue`, `maxValue`, `sort`, `order` | 200, 400 |
| GET | `/api/items/export.csv` | same query parameters | 200 (`text/csv` attachment), 400 |
| GET | `/api/items/:id` | none | 200, 400, 403, 404 |
| POST | `/api/items` | `name`, `serialNumber`, `value`, `category`, `purchaseDate` | 201, 400, 409, 413 |
| PUT | `/api/items/:id` | the whole item | 200, 400, 403, 404, 409, 413 |
| DELETE | `/api/items/:id` | none | 200, 400, 403, 404 |
| GET | `/api/health` | none | 200 |

- Every `/api/items` route also returns 401 without a valid token in the `Authorization: Bearer <token>` header.
- `search` looks in the name and the serial number. `minValue` and `maxValue` are both included in the range.
- `sort` is `name`, `serialNumber` or `value`; `order` is `asc` or `desc`.
- The list response also has `count` and `totalValue`, calculated after filtering.
- `PUT` replaces the whole item, so a missing `category` or `purchaseDate` returns to its default.

Errors have the form `{ "success": false, "message": "...", "errors": { "field": "..." } }`, where `errors` is present for invalid fields, duplicate serial numbers and emails already used.

| Code | When |
|---|---|
| 400 | invalid field, parameter or id, or malformed JSON |
| 401 | not logged in, token expired or not valid, or wrong email or password |
| 403 | the item belongs to another account |
| 404 | no such item, or unknown route |
| 409 | another of the user's items has this serial number, or the email already has an account |
| 413 | body larger than 100 KB |
| 429 | more than 10 failed login or register attempts in 15 minutes |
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
| `/login` | `LoginPage` | log in |
| `/register` | `LoginPage` with `isNewAccount` | create an account |
| `/` | `InventoryPage` | summary, table with sorting, search, value range, total, delete with confirmation, CSV export |
| `/items/new` | `ItemFormPage` | add an item |
| `/items/:id/edit` | `ItemFormPage` | edit an item |
| `/report` | `ReportPage` | printable report with Name, Serial Number, Value and the total |
| any other | `NotFoundPage` | page not found |

- Every page except `/login`, `/register` and "page not found" opens only after login; `components/RequireLogin.jsx` sends other visitors to `/login`.
- `context/AuthProvider.jsx` keeps who is logged in and shares it with all components.
- Search and sorting are kept in the page address (for example `/?search=tv&sort=value`), so the table, the report and the CSV show the same items.
- The server does the searching and sorting; the client sends the settings.
- `src/utils/itemForm.js` repeats the server's rules, so mistakes are shown before anything is sent.

Pictures, with sample items: [login](screenshots/login.png), [table](screenshots/items.png), [phone](screenshots/items-phone.png), [form errors](screenshots/form-errors.png), [report](screenshots/report.png).

## 6. Installation

Needs Node.js 24 LTS (minimum 22.12) and npm.

**Server**

```bash
cd server
npm ci
cp .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

The last command prints a random key. Open `server/.env` in the editor and paste the key after `JWT_SECRET=`. This is needed once; without it the server stops with a message. Then start the server:

```bash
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

The first page is the login page. Choose "Create an account"; any email in the right form works, because no message is sent to it.

Port 5173 is fixed because the server allows that address. If it is taken, the client stops with an error instead of choosing another port. `npm run build` creates the version to publish in `client/dist`.

Check: ask someone outside the team to install the project using only this page. Every question they ask is a sentence missing here.

## 7. Environment variables

`.env` files are never committed or put in the zip. The `.env.example` files are.

| Variable | Where | Required | Role |
|---|---|---|---|
| `VITE_API_URL` | client | when published (default `http://localhost:3000`) | address of the API, without a final `/`. Public, and fixed when the client is built |
| `JWT_SECRET` | server | **yes** | secret key that signs the tokens, at least 32 characters. Use a different one online. Changing it logs everybody out |
| `JWT_EXPIRES_IN` | server | no (default `2h`) | how long a login lasts, for example `15m` or `1d` |
| `PORT` | server | no (default `3000`) | port the API listens on |
| `CORS_ORIGIN` | server | no (default `http://localhost:5173`) | frontend origins allowed to call the API, separated by commas, without a final `/` |
| `DATA_FILE` | server | no (default `./data/items.json`) | file that stores the items; relative paths start from `server/`. The accounts go in `users.json` in the same folder |
| `TRUST_PROXY` | server | no (default `0`) | `1` when the API runs behind the proxy of Render or Railway, so the limit on failed logins counts each visitor separately |

Anything starting with `VITE_` reaches the browser, so it must never contain a secret.

## 8. Tests

The PDF asks for at least 10 meaningful tests.

| Level | Command | Number of tests | Tools (PDF) |
|---|---|---|---|
| API | `cd server && npm run test:run` | 61: 42 for items, 19 for accounts | Vitest 5.1.2, Supertest 7.3.2 |
| Client | `cd client && npm test` | 53: 22 for pages, 31 for the functions in `src/utils` | Vitest 5.1.2, React Testing Library 16.3.3, mocked axios |

The API tests cover adding, editing and deleting, validation, the serial number rule, duplicates, search, sorting, the total, the CSV, CORS, unexpected errors, register, login, invalid tokens, and that one user cannot reach the items of another.

Last API run: 28 December 2026, all 61 passed on Node.js 22.24. Last client run: the same day and version, all 53 passed, and `npm run build` succeeded. Update these numbers if the tests change.

Checked in Chromium against the real server after login was added: register, login, wrong password, log out, separate inventories, adding, the CSV, the report page and a 375 px phone width. Checked before that and not repeated: adding, editing, deleting, error messages, sorting, search by serial number and value range, CSV, printing. Checked on the published version on 28 December 2026: the login page loads, inner addresses open directly, the API refuses requests without a login (401), and only the Netlify address is allowed by CORS. Checked in Chromium against the real server after the new design: adding items, serial number errors, editing an item with an old serial number, search, the CSV, printing, and widths of 320, 375 and 768 px. Not checked: Firefox and Safari.

## 9. Publishing

Published on 28 December 2026: client at <https://inventory-tracking-p6.netlify.app>, API at <https://inventory-api-production-93da67f6.up.railway.app>. Settings used:

| Part | Platform | Settings |
|---|---|---|
| Client | Netlify (named in the PDF for the React version) | base folder `client`; build command `npm run build`; publish folder `dist`; set `VITE_API_URL` before building. `client/public/_redirects` already makes inner pages survive a reload |
| API | Railway, with a 0.5 GB volume mounted at `/data` | folder `server`; start command `npm start`; `CORS_ORIGIN` set to the Netlify address; `DATA_FILE` pointing into the persistent volume, `/data/items.json` (`users.json` is saved next to it); `JWT_SECRET` set to a new random key; `TRUST_PROXY=1`. A new volume starts without accounts or items |

**Why Railway and not Render.** Render's free web services lose local file changes at every redeploy, restart or spin-down, and cannot attach a persistent disk ([Render](https://render.com/docs/free)). Railway lists volumes of 0.5 GB on its Free and Trial plans ([Railway](https://docs.railway.com/volumes/reference)). With JSON files, Railway with a volume is therefore the safer choice. The Railway account started on the free trial (30 days or $5 of use); after it ends, the API stops until the account moves to the Free plan or a paid one. Checked on 28 December 2026.

After publishing, create an account, add an item, restart the API, and check that you can still log in and see the item.

## 10. Technical decisions

Laboratory 9 records each decision with its context, alternatives and consequences. Complete these with the team's own reasons.

| Decision | Alternative | Consequence to be able to explain | Team's reason |
|---|---|---|---|
| Data in a file on the server | MongoDB with Mongoose | simple to install and read, but not safe with several server instances and has no transactions | TO BE COMPLETED |
| `app.js` separate from `server.js` (PDF) | one file, as in the labs | Supertest can test the API without opening a port | TO BE COMPLETED |
| Token kept in `localStorage`, as in Laboratory 6 | token in a cookie that scripts cannot read | simple, and survives a refresh, but a harmful script in the page could read it; that is why it expires | TO BE COMPLETED |
| A login lasts 2 hours | 15 minutes, as in Laboratory 6 | nobody is logged out in the middle of the presentation, but a stolen token works for longer | TO BE COMPLETED |
| Serial number unique per user | unique for the whole application | users do not affect each other and cannot find out what others own | TO BE COMPLETED |
| A rule for serial numbers: letters and digits, with single spaces or dashes | one fixed form such as `LAP-004217`, or any text | the examples of the PDF and most real serial numbers fit, but numbers do not all look alike, and a number with another sign, such as `/`, is refused | TO BE COMPLETED |
| Tailwind CSS (PDF) | plain CSS, as in the labs | styles sit next to the elements, with ready-made phone and print variants, but the class lists get long | TO BE COMPLETED |

## 11. Known limitations

- The JSON file works with one server instance only. Changes are queued inside one process, so two instances could overwrite each other.
- Emails are not confirmed, and a forgotten password cannot be reset.
- Logging out makes the browser forget the token, but a copied token works until it expires.
- Items saved by the first version, without login, have no owner and are not shown.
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
│       ├── components/         table, forms, summary, page header, search bar, dialog, CSV button, layout, RequireLogin
│       ├── context/            AuthProvider.jsx, AuthContext.js, useAuth.js: who is logged in
│       ├── hooks/              useItems.js, useDebouncedValue.js
│       ├── services/           itemsApi.js, authApi.js: requests to the API; session.js: saved login
│       ├── utils/              filters, formatting, item and login form rules, and utils.test.js
│       └── test/               test setup and the axios mock
└── server/                     Express API
    ├── server.js               reads the configuration and starts listening
    ├── app.js                  builds the Express application
    ├── routes/                 items.js, auth.js
    ├── middleware/             requireLogin.js, validate.js, errorHandler.js
    ├── validation/             itemRules.js, authRules.js
    ├── services/               itemService.js, authService.js, csvService.js
    ├── data/                   jsonStore.js, items.json (users.json appears with the first account)
    ├── utils/HttpError.js      error with an HTTP status
    ├── __tests__/              items.test.js, auth.test.js: API tests
    ├── .env.example
    └── package.json, package-lock.json, vitest.config.mjs
```

## 13. Who did what

| Student | Work |
|---|---|
| Nicoleta Balan | TO BE COMPLETED |
| Nicolae Irimia | TO BE COMPLETED |
