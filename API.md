# Inventory API

Base address in development: `http://localhost:3000`. All JSON bodies use `Content-Type: application/json`.

## The item

| Field | Type | Rules |
|---|---|---|
| `id` | string (UUID) | made by the server, ignored if the client sends it |
| `name` | string | required, 1 to 100 characters |
| `serialNumber` | string | required, 1 to 50 characters, unique (upper and lower case count as the same) |
| `value` | number | required, 0 to 1000000000, at most 2 decimals. A JSON number, so `"399"` is refused |
| `category` | string | optional, at most 50 characters, saved as `"Other"` when missing or empty |
| `purchaseDate` | string or null | optional, a real date as `YYYY-MM-DD`, not in the future, saved as `null` when missing or empty |

Texts are trimmed before they are checked and saved. Values are plain numbers; the client formats them with `Intl.NumberFormat`.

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

## Endpoints

| Method and path | Body | Success | Errors |
|---|---|---|---|
| `GET /api/items` | none | `200` `{ success, items, count, totalValue }` | `400` |
| `GET /api/items/export.csv` | none | `200` CSV file | `400` |
| `GET /api/items/:id` | none | `200` `{ success, item }` | `400`, `404` |
| `POST /api/items` | item | `201` `{ success, message, item }` | `400`, `409`, `413` |
| `PUT /api/items/:id` | whole item | `200` `{ success, message, item }` | `400`, `404`, `409`, `413` |
| `DELETE /api/items/:id` | none | `200` `{ success, message, item }` (the deleted item) | `400`, `404` |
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

`message` is always present. `errors` maps a field or query parameter to its message, and is present for invalid fields and for a duplicate serial number.

| Code | When |
|---|---|
| `400` | invalid field, query parameter, id or malformed JSON |
| `404` | no item with this id, or unknown route |
| `409` | another item already has this serial number |
| `413` | body larger than 100 KB |
| `500` | unexpected server error |

## CORS

The server accepts browser requests from the origins in `CORS_ORIGIN` (default `http://localhost:5173`).
