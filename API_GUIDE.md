# Tuk Tuk Spot — API Guide (for Postman Testing)

Base URL (local): `http://localhost:5000/api`

Start the server first:
```powershell
cd "d:\WEB\Backend Devlopment\Tuk Tuk Spot\backend"
npm run dev
```

*(I'll update this file every time we add a real route or schema so you always have exact URLs, headers, and sample JSON bodies to test in Postman.)*

---

## Phase 1 Endpoints (Current Status)

| Method | Endpoint | Auth | Status Right Now | What It Returns |
| :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | **Working (`200`)** | Server status, env, DB status, uptime |
| `POST` | `/api/auth/register` | Public | Stub (`501`) | Phase 2 |
| `POST` | `/api/auth/login` | Public | Stub (`501`) | Phase 2 |
| `POST` | `/api/auth/logout` | Public | Stub (`501`) | Phase 2 |
| `POST` | `/api/auth/refresh` | Public | Stub (`501`) | Phase 2 |
| `GET` | `/api/auth/me` | Protected | Stub (`501`) | Phase 2 |
| `GET` | `/api/spots` | Public | Stub (`501`) | Phase 3 |
| `GET` | `/api/spots/:id` | Public | Stub (`501`) | Phase 3 |
| `POST` | `/api/spots` | Protected | Stub (`501`) | Phase 3 |
| `PATCH` | `/api/spots/:id` | Protected | Stub (`501`) | Phase 3 |
| `DELETE` | `/api/spots/:id` | Protected | Stub (`501`) | Phase 3 |
| `POST` | `/api/spots/:id/confirm` | Protected | Stub (`501`) | Phase 3 |
| `GET` | `/api/spots/:id/reviews` | Public | Stub (`501`) | Phase 4 |
| `POST` | `/api/spots/:id/reviews` | Protected | Stub (`501`) | Phase 4 |
| `DELETE` | `/api/reviews/:reviewId` | Protected | Stub (`501`) | Phase 4 |
| `POST` | `/api/spots/:id/reports` | Protected | Stub (`501`) | Phase 4 |
| `GET` | `/api/transit/stops` | Public | Stub (`501`) | Phase 5 |
| `GET` | `/api/transit/search` | Public | Stub (`501`) | Phase 5 |
| `GET` | `/api/admin/reports` | Admin | Stub (`501`) | Phase 4 |
| `PATCH` | `/api/admin/reports/:reportId` | Admin | Stub (`501`) | Phase 4 |
| `PATCH` | `/api/admin/users/:userId/ban` | Admin | Stub (`501`) | Phase 4 |

---

## Local Connection Status

- Frontend: `http://localhost:5173`; Vite proxies `/api/*` to the backend on port `5000`.
- `GET /api/health`: `200`; reports the current MongoDB connection state.
- Latest local run: MongoDB reported `connected` after the DNS fallback was added.
- `GET /api/spots` and `GET /api/auth/me`: `501` placeholders; those features are not implemented yet.
- Unknown API routes return `404`.

---

## Quick Test in Postman (Today)
1. **Health Check:** `GET http://localhost:5000/api/health` → Expect `200 OK` with `"status": "ok"` and `"database": "connected"` when MongoDB is available.
2. **Stub Route:** `GET http://localhost:5000/api/spots` → Expect `501` placeholder JSON.
3. **404 Test:** `GET http://localhost:5000/api/unknown` → Expect `404` JSON (`Route not found`).
