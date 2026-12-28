# Inventory API

Base address in development: `http://localhost:3000`. All JSON bodies use `Content-Type: application/json`.

## Accounts and the token

Every `/api/items` route needs a logged-in user. `register` and `login` answer with a token; send it with every item request:

```http
Authorization: Bearer <token>
```

| Method and path | Body | Success | Errors |
|---|---|---|---|
| `POST /api/auth/register` | `{ email, password }` | `201` `{ success, message, token, user }` | `400`, `409`, `429` |
| `POST /api/auth/login` | `{ email, password }` | `200` `{ success, token, user }` | `400`, `401`, `429` |

- `email` is trimmed and saved in lower case. `password` has at least 8 characters and at most 72 bytes, because bcrypt ignores the rest.
- `user` is `{ id, email }`. The password hash never leaves the server.
- The token is a JWT signed with HS256. It holds only the user id and expires after `JWT_EXPIRES_IN` (default 2 hours). Logging out means that the client forgets the token.
- After 10 failed requests to `/api/auth` in 15 minutes, the same address gets `429`.

## The item

| Field | Type | Rules |
|---|---|---|
| `id` | string (UUID) | made by the server, ignored if the client sends it |
| `userId` | string (UUID) | the owner, taken from the token, ignored if the client sends it |
| `name` | string | required, 1 to 100 characters |
| `serialNumber` | string | required, 5 to 20 characters: letters and digits, with single spaces or dashes between them, such as `AXB 124AXY`. Saved in capitals. Unique inside one user's inventory (upper and lower case count as the same) |
| `value` | number | required, 0 to 1000000000, at most 2 decimals. A JSON number, so `"399"` is refused |
| `category` | string | optional, at most 50 characters, saved as `"Other"` when missing or empty |
| `purchaseDate` | string or null | optional, a real date as `YYYY-MM-DD`, not in the future, saved as `null` when missing or empty |

An item saved before the serial number rule existed may keep its old number in a `PUT`. As soon as the number changes, it must follow the rule.

Texts are trimmed before they are checked and saved. Values are plain numbers; the client formats them with `Intl.NumberFormat`.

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

## Item endpoints

Users see and change only their own items. Without a valid token every `/api/items` route answers `401`; the table lists the other errors.

| Method and path | Body | Success | Errors |
|---|---|---|---|
| `GET /api/items` | none | `200` `{ success, items, count, totalValue }` | `400` |
| `GET /api/items/export.csv` | none | `200` CSV file | `400` |
| `GET /api/items/:id` | none | `200` `{ success, item }` | `400`, `403`, `404` |
| `POST /api/items` | item | `201` `{ success, message, item }` | `400`, `409`, `413` |
| `PUT /api/items/:id` | whole item | `200` `{ success, message, item }` | `400`, `403`, `404`, `409`, `413` |
| `DELETE /api/items/:id` | none | `200` `{ success, message, item }` (the deleted item) | `400`, `403`, `404` |
| `GET /api/health` | none | `200` `{ success, status: "ok" }` | |

`PUT` replaces the item: send every field, because a missing `category` or `purchaseDate` goes back to its default.

### Query parameters for the list and the CSV

All are optional and can be combined. An empty value (`?search=`) counts as missing.

| Parameter | Meaning |
|---|---|
| `search` | text found in the name or the serial number, upper and lower case are the same, at most 100 characters |
| `minValue`, `maxValue` | value range, both ends included. `minValue` greater than `maxValue` gives `400` |
| `sort` | `name`, `serialNumber` or `value`. Without it, items come in the order they were added |
| `order` | `asc` (default) or `desc`, used only together with `sort` |

Example: `GET /api/items?search=tv&minValue=100&maxValue=600&sort=value&order=desc`

`count` and `totalValue` describe the items in the response, after filtering.

### CSV export

`Content-Type: text/csv; charset=utf-8` and `Content-Disposition: attachment; filename=inventory.csv`. It has the three columns of the report in the project brief:

```csv
Name,Serial Number,Value
Xbox One,AXB 124AXY,$399.00
Samsung TV,S40AZBDE4,$599.99
```

The file starts with a UTF-8 byte order mark so Excel shows diacritics correctly. A text cell that starts with `=`, `+`, `-` or `@` gets a leading `'`, so a spreadsheet does not run it as a formula.

## Errors

```json
{
  "success": false,
  "message": "Please correct the highlighted fields.",
  "errors": { "value": "Value must be a number, for example 399.99." }
}
```

`message` is always present. `errors` maps a field or query parameter to its message, and is present for invalid fields, a duplicate serial number and an email that is already used.

| Code | When |
|---|---|
| `400` | invalid field, query parameter, id or malformed JSON |
| `401` | no token, a token that is not valid or has expired, or a wrong email or password |
| `403` | the item belongs to another account |
| `404` | no item with this id, or unknown route |
| `409` | another of your items already has this serial number, or the email already has an account |
| `413` | body larger than 100 KB |
| `429` | too many failed login or register attempts |
| `500` | unexpected server error |

## CORS

The server accepts browser requests from the origins in `CORS_ORIGIN` (default `http://localhost:5173`).
