# Models (Phase 2)

Mongoose schemas will live here starting in Phase 2:
- `user.model.js` — accounts, hashed passwords, `role: "user" | "admin"`
- `spot.model.js` — auto/tuk-tuk stands with GeoJSON `2dsphere` index
- `review.model.js` — ratings/comments (unique per `{ spotId, userId }`)
- `report.model.js` — flagged fake/closed stands for admin review
- `transitCache.model.js` — cached Overpass bus stops with TTL index
