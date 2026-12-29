# Tuk Tuk Spot — API Guide

Base URL (local): `http://localhost:5000/api`

Start the backend:
```powershell
cd "d:\WEB\Backend Devlopment\Tuk Tuk Spot\backend"
npm run dev
```

The local Vite frontend at `http://localhost:5173` proxies `/api/*` to this backend.

## Address Search

### `GET /api/spots/search?address=Hazratganj%2C%20Lucknow`

Public; no login is needed. Address and sector searches return active MongoDB spots within 5 km. City searches use the geocoder's map bounds and return every active spot in that area. You can also search coordinates directly:

The browser sends address submissions as `POST /api/spots/search` with a JSON body:

```json
{ "address": "Hazratganj, Lucknow" }
```

### `GET /api/spots/search?lat=28.4372&lng=77.0391&label=Your%20current%20location`

The browser uses `POST /api/spots/search` with JSON instead, so address/GPS values do not appear in the request URL or normal access log. Example body for coordinates:

```json
{
  "lat": 28.4372,
  "lng": 77.0391,
  "label": "Your current location"
}
```

Coordinates from **Use my location** and a selected address suggestion skip forward geocoding. Coordinates outside India are rejected. The GET form remains available for manual testing, but POST is preferred for personal address/location data.

Distance groups use the exact distance before display rounding:
- `nearby`: 0 through 3 km (red auto marker)
- `farther`: over 3 km through 5 km (orange auto marker)
- Results beyond 5 km are omitted.

Example response shape:
```json
{
  "success": true,
  "message": "1 spot found.",
  "data": {
    "query": "Hazratganj, Lucknow",
    "location": {
      "lat": 26.8475285,
      "lng": 80.9432003,
      "displayName": "Hazratganj, Lucknow, Uttar Pradesh, India",
      "scope": "radius"
    },
    "radiusKm": { "nearby": 3, "farther": 5 },
    "nearby": [
      {
        "id": "MongoDB document id",
        "name": "Demo Auto Stand, Hazratganj",
        "lat": 26.8475285,
        "lng": 80.9432003,
        "address": "Hazratganj, Lucknow, Uttar Pradesh",
        "city": "Lucknow",
        "isDemo": true,
        "distanceKm": 0,
        "radiusBand": "nearby"
      }
    ],
    "farther": [],
    "scope": "radius",
    "spots": [
      {
        "id": "MongoDB document id",
        "name": "Demo Auto Stand, Hazratganj",
        "lat": 26.8475285,
        "lng": 80.9432003,
        "address": "Hazratganj, Lucknow, Uttar Pradesh",
        "city": "Lucknow",
        "isDemo": true,
        "distanceKm": 0,
        "radiusBand": "nearby"
      }
    ],
    "source": "mongodb"
  }
}
```

For city-level searches, `data.scope` is `"city"` and `data.spots` contains all active spots in the returned bounds; the `nearby` and `farther` arrays are reserved for radius searches. A successful search with no spots returns HTTP 200, an empty `spots` array, and a clear message.

### `POST /api/spots/suggestions`

```json
{ "q": "Sector 37C" }
```

Returns up to five India-only suggestions after at least three characters. The UI waits briefly after typing, cancels outdated requests, and lets the user choose a suggestion; selected coordinates and city bounds are sent directly to the search endpoint. Known demo areas use verified OSM lookup coordinates; other queries use Photon.

Suggestions use [Photon](https://github.com/komoot/photon) through `src/services/photon.service.js` (public keyless demo endpoint, 4.5-second upstream timeout, 1-hour in-memory cache, and India-coordinate filtering). Its public server is suitable for this low-volume prototype but has no uptime/volume guarantee; configure `PHOTON_API_URL` to switch providers or self-host Photon for production. Local demo-place suggestions are answered without a network request.

Nominatim is retained only for a complete address submitted without selecting a suggestion. City results include their map bounds for city-wide searches. The frontend bounds a search to 10 seconds, and the backend geocoder times out at 7 seconds. Nominatim's public service explicitly prohibits autocomplete; do not use it for the typeahead. Its submitted searches are India-restricted, cached for 24 hours, serialized to at most one per 1.1 seconds per process, and rate-limited per IP. Follow the [Nominatim usage policy](https://operations.osmfoundation.org/policies/nominatim/) and configure a real `OSM_USER_AGENT` contact before production.

### `POST /api/spots/reverse`

```json
{ "lat": 28.46517, "lng": 77.03224 }
```

Reverse-geocodes an explicitly supplied India coordinate through Photon. It returns a readable place name or an explicit error. The browser can still search with the actual coordinates if place-name lookup is unavailable.

The database contains 21 persistent, idempotently seeded demo records: 10 across Gurugram (including three distinct Sector 37C points) and 11 distributed across Lucknow neighbourhoods. Coordinates are tied to named OSM locations/area lookups, but the **presence of an auto stand at a demo point is not verified**. Each record is marked `isDemo: true`.

Seed/reseed from `backend/`:
```powershell
npm run seed:demo
```

The script requires the existing `MONGO_URI`, creates the Spot model's GeoJSON and unique seed-key indexes, and upserts by stable `seedKey`; rerunning it updates the same 21 demo records instead of duplicating them. No map/geocoder API key is required. Photon and Nominatim are public OSM services with usage policies; configure the existing `PHOTON_API_URL`, `NOMINATIM_API_URL`, and a real production `OSM_USER_AGENT` as appropriate.

The **Use my location** button requests browser permission only after a click, reverse-geocodes the actual GPS coordinates, displays a distinct accuracy/pulsing marker, and searches the 5 km radius. Browser location access works on `localhost` or HTTPS and depends on the user granting permission. GPS coordinates are not stored.

## Authentication

Guests can search without an account. Public registration creates a `contributor`; request fields such as `role` are ignored. Admin accounts are never self-registered.

| Method | Endpoint | Purpose |
| :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Create a contributor account |
| `POST` | `/api/auth/login` | Sign in |
| `POST` | `/api/auth/logout` | Revoke the current session and clear cookies |
| `POST` | `/api/auth/refresh` | Rotate the refresh token and issue a new access token |
| `GET` | `/api/auth/me` | Return the authenticated user's safe profile |

Register body:
```json
{
  "name": "Example Contributor",
  "email": "contributor@example.com",
  "password": "use-a-unique-12-character-password"
}
```

Login body:
```json
{
  "email": "contributor@example.com",
  "password": "use-a-unique-12-character-password"
}
```

Passwords must be at least 12 characters and no more than 72 UTF-8 bytes. They are hashed with `bcryptjs` (12 rounds). Successful authentication sets HttpOnly `access_token` and `refresh_token` cookies; tokens are not returned in JSON or made available to frontend JavaScript. The access token defaults to 15 minutes; the refresh token defaults to 7 days and is rotated on refresh. Refresh tokens are stored as hashes. A login replaces the account's previous refresh session. Cookies use `SameSite=Lax`, `Secure` in production, and scoped paths.

For production, set different random `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` values with at least 32 characters. In local development, unchanged template placeholders are replaced with process-local random values; restarting the backend invalidates development sessions.

### Manually provision the first admin

1. Register the account normally, then confirm the account exists in the users collection.
2. In MongoDB Atlas Data Explorer or `mongosh`, set that existing user's role:
   ```javascript
   db.users.updateOne(
     { email: "admin@example.com" },
     { $set: { role: "admin" } }
   )
   ```
3. Sign in again so the account receives a fresh session. Never add a public admin-registration route.

All `/api/admin/*` routes already require a valid session and `role: "admin"`; their moderation handlers remain planned. Persistent spot search is implemented, while spot submission, reports, reviews, and moderation workflows remain planned.

## Other Current Endpoints

| Method | Endpoint | Auth | Current behavior |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Working; returns server/database status |
| `GET` | `/api/spots` | Public | Returns active MongoDB spots, including demo records |
| `GET/POST` | `/api/spots/suggestions` | Public | India-only Photon suggestions plus known demo locations |
| `POST` | `/api/spots/reverse` | Public | Reverse-geocodes a current-location coordinate |
| `GET/POST` | `/api/spots/search` | Public | City-bounds or 5 km MongoDB geospatial search |
| `GET` | `/api/spots/:id` | Public | Planned (`501`) |
| `POST` | `/api/spots` | Contributor/admin | Planned (`501`) |
| `PATCH` | `/api/spots/:id` | Contributor/admin | Planned (`501`) |
| `DELETE` | `/api/spots/:id` | Contributor/admin | Planned (`501`) |
| `GET` | `/api/admin/reports` | Admin | Protected; moderation handler planned (`501`) |

## Local Testing

1. From `backend/`, run `npm run seed:demo`, then start the backend with `npm run dev`. Start the frontend with `npm run dev` from `frontend/`.
2. Confirm city clusters appear. Search/select `Sector 37C, Gurugram`; the API should return 3 Sector 37C records and nearby records in its 5 km radius.
3. Search `Lucknow`; the map should fit the city bounds and show 11 spots across Lucknow.
4. Use **Use my location** (grant browser permission) and confirm a blue marker, accuracy radius, readable name, and radius search. Test permission denial separately.
5. Search an unseeded place or coordinates such as Mumbai; it should remain a successful location search with an empty `spots` array, not a route error.
6. Try an address where suggestions return no options and submit it; full-address Nominatim lookup remains available. Try a non-India address and confirm it is rejected.
5. Register, then call `/api/auth/me`; verify the JSON contains no token or password hash.
6. Test login, refresh, logout, and confirm `/api/auth/me` returns `401` after logout.
7. Confirm a contributor receives `403` from `/api/admin/reports`; promote a test account manually before testing admin access.

If the browser reports `Route not found: POST /api/spots/suggestions`, the running backend process is stale; stop that project process and restart it so it loads `src/routes/spots.routes.js`.

Automated backend tests: `npm test` from `/backend`.
